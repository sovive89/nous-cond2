"""Versioned Python Lambda invitation contract. No deployment is performed.
Assemble with preview.py only after verifying preview compatibility.
INVITE_HMAC_KEY_B64: base64 encoding of exactly 32 random bytes.
REAL_REDEEM_ENABLED defaults to false; enable only with a deployed session consumer.
"""
import base64
import hashlib
import hmac
import json
import os
import re
import secrets
import time
import unicodedata
import uuid
from urllib.parse import urlencode, urljoin
import boto3
from botocore.exceptions import ClientError

TOKEN_RE = re.compile(r'^[A-Za-z0-9_-]{43}$')
ID_RE = re.compile(r'^[A-Za-z0-9_-]{1,100}$')
SESSION_SECONDS = 1800

class APIError(Exception):
    def __init__(self, status, message):
        self.status, self.message = status, message

def valid_id(value):
    return isinstance(value, str) and bool(ID_RE.fullmatch(value))

# Same single-word contract used by invitation-engine.mjs. Do not infer a
# name from visitor registration, or normalize silently at redemption.
JS_WS = '\\u0009\\u000a\\u000b\\u000c\\u000d\\u0020\\u00a0\\u1680\\u2000\\u2001\\u2002\\u2003\\u2004\\u2005\\u2006\\u2007\\u2008\\u2009\\u200a\\u2028\\u2029\\u202f\\u205f\\u3000\\ufeff'

def expected_first_name(value):
    if not isinstance(value, str) or len(value.encode('utf-16-le', errors='surrogatepass')) // 2 > 150:
        return None
    word = value.strip(JS_WS)
    if not word or not unicodedata.category(word[0]).startswith('L'):
        return None
    if any(unicodedata.category(c)[0] not in ('L', 'M') and c not in "'’-" for c in word[1:]):
        return None
    return ''.join(c for c in unicodedata.normalize('NFD', word) if not unicodedata.category(c).startswith('M')).lower()

def digest(token):
    return hashlib.sha256(token.encode('ascii')).hexdigest()

def invitation_hash(secret, tenant, invitation_id, token):
    payload = json.dumps(['invitation', tenant, invitation_id, token], separators=(',', ':'), ensure_ascii=False)
    return hmac.new(secret, payload.encode('utf-8'), hashlib.sha256).hexdigest()

def load_key():
    raw = os.environ.get('INVITE_HMAC_KEY_B64', '')
    try:
        key = base64.b64decode(raw, validate=True)
    except (ValueError, base64.binascii.Error):
        raise RuntimeError('Invalid invitation key')
    if len(key) != 32:
        raise RuntimeError('Invitation key must be 32 bytes')
    return key

def invite_key(invitation_id):
    return {'pk': 'INVITE#' + invitation_id, 'sk': 'META'}

class DynamoStore:
    def __init__(self, table):
        self.table = table
    def member(self, subject, condo, unit):
        if not subject: return False
        row = self.table.get_item(Key={'pk': 'MEMBER#' + subject, 'sk': f'UNIT#{condo}#{unit}'}, ConsistentRead=True).get('Item', {})
        return row.get('status') == 'ACTIVE' and row.get('role') == 'RESIDENT'
    def create(self, item):
        self.table.put_item(Item=item, ConditionExpression='attribute_not_exists(pk)')
    def get(self, invitation_id):
        return self.table.get_item(Key=invite_key(invitation_id), ConsistentRead=True).get('Item')
    def revoke(self, invitation_id, subject, now):
        try:
            self.table.update_item(Key=invite_key(invitation_id),
                UpdateExpression='SET #status = :revoked, revoked_at = :now',
                ConditionExpression='#status = :active AND issuer = :issuer AND expires_at > :now',
                ExpressionAttributeNames={'#status': 'status'},
                ExpressionAttributeValues={':revoked': 'REVOKED', ':active': 'ACTIVE', ':issuer': subject, ':now': now})
        except ClientError as exc:
            if exc.response['Error']['Code'] != 'ConditionalCheckFailedException': raise
            raise APIError(409, 'conflict')
    def redeem(self, invitation_id, expected_hash, now, session_token, record):
        expiry = min(int(record['expires_at']), now + SESSION_SECONDS)
        session_item = {
            'pk': 'SESSION#' + digest(session_token), 'sk': 'META',
            'tenantId': record['condominium_id'], 'invitationId': invitation_id,
            'unitId': record['unit_id'], 'expires_at': expiry,
            'expectedFirstName': record['expectedFirstName'],
            'expiresAt': expiry * 1000, 'revokedAt': None,
            'status': 'ACTIVE', 'created_at': now,
        }
        boto3.client('dynamodb').transact_write_items(TransactItems=[
            {'Update': {'TableName': self.table.name, 'Key': {'pk': {'S': 'INVITE#' + invitation_id}, 'sk': {'S': 'META'}},
                'UpdateExpression': 'SET #status = :used, used_at = :now',
                'ConditionExpression': '#status = :active AND token_hash = :hash AND expires_at > :now AND expectedFirstName = :name AND authorizationConfirmed = :confirmed',
                'ExpressionAttributeNames': {'#status': 'status'},
                'ExpressionAttributeValues': {
                    ':used': {'S': 'USED'}, ':active': {'S': 'ACTIVE'},
                    ':hash': {'S': expected_hash}, ':now': {'N': str(now)},
                    ':name': {'S': record['expectedFirstName']}, ':confirmed': {'BOOL': True}}}},
            {'Put': {'TableName': self.table.name,
                'Item': {k: _attribute(v) for k, v in session_item.items()},
                'ConditionExpression': 'attribute_not_exists(pk)'}}
        ])
        return expiry

def _attribute(value):
    if value is None: return {'NULL': True}
    if isinstance(value, int): return {'N': str(value)}
    return {'S': value}

class Invites:
    def __init__(self, store, pwa_url, clock=time.time, secret=None, authorize_redeem=None):
        self.store, self.pwa_url, self.clock, self.secret = store, pwa_url, clock, secret
        self.authorize_redeem = authorize_redeem
    def key(self):
        return self.secret if self.secret is not None else load_key()
    def create(self, subject, data):
        condo, unit = data.get('condominium_id'), data.get('unit_id')
        hours, guests = data.get('valid_for_hours', 24), data.get('max_guests', 1)
        if not valid_id(condo) or not valid_id(unit) or type(hours) is not int or not 1 <= hours <= 168 or type(guests) is not int or not 1 <= guests <= 20:
            raise APIError(400, 'invalid_parameters')
        expected_name = expected_first_name(data.get('firstName'))
        if not expected_name or data.get('confirmed') is not True:
            raise APIError(400, 'first_name_and_authorization_required')
        if not self.store.member(subject, condo, unit): raise APIError(403, 'forbidden')
        now = int(self.clock())
        invitation_id = str(uuid.uuid4())
        token = secrets.token_urlsafe(32)
        item = dict(**invite_key(invitation_id), invite_id=invitation_id, condominium_id=condo, unit_id=unit,
                    issuer=subject, created_at=now, expires_at=now + 3600 * hours,
                    status='ACTIVE', max_guests=guests,
                    expectedFirstName=expected_name, authorizationConfirmed=True,
                    token_hash=invitation_hash(self.key(), condo, invitation_id, token))
        self.store.create(item)
        link = urljoin(self.pwa_url, '/convite') + '#' + urlencode({'id': invitation_id, 'token': token})
        return {'invite_id': invitation_id, 'expires_at': item['expires_at'], 'link': link, 'invitationId': invitation_id, 'expiresAt': item['expires_at'] * 1000, 'url': link, 'access_authorized': False}
    def checked(self, data):
        invitation_id, token = data.get('id', data.get('invitationId')), data.get('token')
        if not valid_id(invitation_id) or not isinstance(token, str) or not TOKEN_RE.fullmatch(token):
            raise APIError(404, 'invalid_invite')
        row = self.store.get(invitation_id)
        if not row or row.get('status') != 'ACTIVE' or int(row['expires_at']) <= int(self.clock()):
            raise APIError(404, 'invalid_invite')
        expected_name = row.get('expectedFirstName')
        if not expected_name or expected_first_name(expected_name) != expected_name or row.get('authorizationConfirmed') is not True:
            raise APIError(404, 'invalid_invite')
        expected = invitation_hash(self.key(), row['condominium_id'], invitation_id, token)
        if not hmac.compare_digest(row.get('token_hash', ''), expected):
            raise APIError(404, 'invalid_invite')
        return row, invitation_id, expected
    def validate(self, data):
        row, _, _ = self.checked(data)
        return {'valid': True, 'expires_at': int(row['expires_at']), 'max_guests': int(row['max_guests']), 'access_authorized': False}
    def revoke(self, subject, invitation_id):
        if not valid_id(invitation_id): raise APIError(404, 'not_found')
        row = self.store.get(invitation_id)
        if not row or row.get('issuer') != subject or not self.store.member(subject, row['condominium_id'], row['unit_id']):
            raise APIError(404, 'not_found')
        self.store.revoke(invitation_id, subject, int(self.clock()))
        return {'status': 'REVOKED'}
    def redeem(self, data):
        if os.environ.get('REAL_REDEEM_ENABLED') != 'true':
            raise APIError(503, 'registration_unavailable')
        if not callable(self.authorize_redeem):
            raise APIError(503, 'registration_unavailable')
        if self.authorize_redeem(data) is not True:
            raise APIError(403, 'invalid_invitation')
        row, invitation_id, expected = self.checked(data)
        now = int(self.clock())
        session_token = secrets.token_urlsafe(32)
        try:
            expiry = self.store.redeem(invitation_id, expected, now, session_token, row)
        except ClientError as exc:
            if exc.response['Error']['Code'] in ('TransactionCanceledException', 'ConditionalCheckFailedException'):
                raise APIError(403, 'invalid_invitation')
            raise
        cookie = f'__Host-nous_guest={session_token}; Path=/; Secure; HttpOnly; SameSite=Strict; Max-Age={max(0, expiry-now)}'
        return expiry, cookie

service = Invites(DynamoStore(boto3.resource('dynamodb').Table(os.environ['TABLE_NAME'])), os.environ['PWA_URL'])

def handler(event, context):
    def reply(status, data, cookie=None):
        headers = {'content-type': 'application/json', 'cache-control': 'no-store'}
        if cookie: headers['set-cookie'] = cookie
        return {'statusCode': status, 'headers': headers, 'body': json.dumps(data)}
    try:
        route = event.get('routeKey')
        subject = event.get('requestContext', {}).get('authorizer', {}).get('jwt', {}).get('claims', {}).get('sub')
        if route in ('POST /v1/invitations', 'POST /v1/invitations/{id}/revoke') and not subject:
            raise APIError(401, 'unauthorized')
        if route == 'POST /v1/invitations/{id}/revoke':
            return reply(200, service.revoke(subject, (event.get('pathParameters') or {}).get('id')))
        raw = event.get('body') or '{}'
        if len(raw) > 8192: raise APIError(413, 'payload_too_large')
        try:
            if event.get('isBase64Encoded'): raw = base64.b64decode(raw, validate=True).decode()
            data = json.loads(raw)
        except (ValueError, TypeError): raise APIError(400, 'invalid_json')
        if not isinstance(data, dict): raise APIError(400, 'invalid_json')
        if route == 'POST /v1/invitations': return reply(201, service.create(subject, data))
        if route == 'POST /v1/invitations/validate': return reply(200, service.validate(data))
        if route == 'POST /v1/invitations/redeem':
            expiry, cookie = service.redeem(data)
            return reply(200, {'expires_at': expiry, 'expiresAt': expiry * 1000, 'access_authorized': False}, cookie)
        return reply(404, {'error': 'not_found'})
    except APIError as exc: return reply(exc.status, {'error': exc.message})
    except Exception as exc:
        print(type(exc).__name__)
        return reply(500, {'error': 'internal_error'})

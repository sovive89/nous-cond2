"""Append to the existing atrio-access-invite-dev handler in the dev stack only.
No access to resident profiles, SMS, credentials, face images or door controls.
"""

_original_handler = handler
DEMO_ROUTE = 'POST /v1/invitations/demo'
REDEEM_ROUTE = 'POST /v1/invitations/redeem'
DEMO_LIFETIME = 15 * 60
SLOTS = 4096


def guest_response(status, **body):
    return {'statusCode': status,
            'headers': {'content-type': 'application/json', 'cache-control': 'no-store',
                        'referrer-policy': 'no-referrer'},
            'body': json.dumps({**body, 'access_authorized': False})}


def demo_key(key):
    # Bounded, separate partition. A collision never replaces an unexpired link.
    return {'pk': 'GUEST_DEMO#' + str(int(key[:8], 16) % SLOTS), 'sk': 'PREVIEW'}


def reserve(table, now):
    # One bounded counter per minute. Never retain IP addresses or user input.
    try:
        table.update_item(Key={'pk': 'GUEST_DEMO#LIMIT', 'sk': str((now // 60) % 2)},
            UpdateExpression='SET minute_id = :minute, hits = :one',
            ConditionExpression='attribute_not_exists(minute_id) OR minute_id < :minute',
            ExpressionAttributeValues={':minute': now // 60, ':one': 1})
    except ClientError as exc:
        if exc.response['Error']['Code'] != 'ConditionalCheckFailedException':
            raise
        table.update_item(Key={'pk': 'GUEST_DEMO#LIMIT', 'sk': str((now // 60) % 2)},
            UpdateExpression='ADD hits :one',
            ConditionExpression='minute_id = :minute AND hits < :maximum',
            ExpressionAttributeValues={':one': 1, ':minute': now // 60, ':maximum': 30})


def issue_demo(table, data, now):
    if set(data) != {'visitor', 'hours'} or data['visitor'] not in ('ana', 'bruno') or (
            type(data['hours']) is not int or data['hours'] not in (1, 4, 12, 24)):
        return guest_response(400, error='invalid_demo')
    try:
        reserve(table, now)
    except ClientError as exc:
        if exc.response['Error']['Code'] == 'ConditionalCheckFailedException':
            return guest_response(429, error='limit')
        raise
    for _ in range(4):
        token = secrets.token_urlsafe(32)
        key = digest(token)
        expiry = now + DEMO_LIFETIME
        try:
            table.put_item(Item={**demo_key(key), 'token_hash': key, 'until_ts': expiry,
                                 'visitor': data['visitor'], 'hours': data['hours'], 'issued': now},
                           ConditionExpression='attribute_not_exists(pk) OR until_ts <= :now',
                           ExpressionAttributeValues={':now': now})
            return guest_response(201, simulated=True, demo=token, expires_at=expiry, issued=now)
        except ClientError as exc:
            if exc.response['Error']['Code'] != 'ConditionalCheckFailedException':
                raise
    return guest_response(429, error='limit')


def redeem_demo(table, token, now):
    if not valid_id(token) or len(token) != 43:
        return guest_response(403, error='invalid_invitation')
    key = digest(token)
    try:
        row = table.update_item(Key=demo_key(key), UpdateExpression='SET used_ts = :now',
            ConditionExpression='token_hash = :hash AND attribute_not_exists(used_ts) AND until_ts > :now',
            ExpressionAttributeValues={':hash': key, ':now': now}, ReturnValues='ALL_NEW')['Attributes']
    except ClientError as exc:
        if exc.response['Error']['Code'] == 'ConditionalCheckFailedException':
            return guest_response(403, error='invalid_invitation')
        raise
    return guest_response(200, simulated=True, visitor=row['visitor'], hours=int(row['hours']),
                          issued=int(row['issued']), expires_at=int(row['until_ts']))


def handler(event, context):
    route = event.get('routeKey')
    if route not in (DEMO_ROUTE, REDEEM_ROUTE):
        return _original_handler(event, context)
    try:
        headers = {key.lower(): value for key, value in event.get('headers', {}).items()}
        if not os.environ.get('PREVIEW_ORIGIN') or headers.get('origin') != os.environ['PREVIEW_ORIGIN']:
            return guest_response(403, error='origin')
        if headers.get('content-type', '').split(';')[0].strip().lower() != 'application/json':
            return guest_response(415, error='content_type')
        raw = event.get('body') or '{}'
        if len(raw) > 4096:
            return guest_response(413, error='size')
        if event.get('isBase64Encoded'):
            raw = base64.b64decode(raw, validate=True).decode()
        data = json.loads(raw)
        if not isinstance(data, dict):
            return guest_response(400, error='invalid_json')
        now = int(time.time())
        if route == DEMO_ROUTE:
            return issue_demo(service.store.table, data, now)
        # The test token is accepted only in the demo partition. Never exchange
        # it for a session, or treat a validate-only result as a redemption.
        if set(data) == {'demo'}:
            return redeem_demo(service.store.table, data['demo'], now)
        if 'demo' in data or 'token' not in data:
            return guest_response(403, error='invalid_invitation')
        service.validate({'token': data['token']})
        # This deployment is preview-only. A real invitation remains unconsumed
        # until the protected registration service and its providers are mounted.
        return guest_response(503, error='registration_unavailable')
    except APIError:
        return guest_response(403, error='invalid_invitation')
    except (ValueError, TypeError):
        return guest_response(400, error='invalid_json')
    except Exception:
        return guest_response(503, error='service_unavailable')

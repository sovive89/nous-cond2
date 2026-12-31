import base64
import json
import os
import hashlib
import secrets
import time
from urllib.parse import quote
import boto3
from botocore.exceptions import ClientError

class APIError(Exception):
    def __init__(self,status,message):
        self.status,self.message=status,message

def digest(token):
    return hashlib.sha256(token.encode()).hexdigest()

def valid_id(value):
    return isinstance(value,str) and 0<len(value)<=100 and all(c.isascii() and (c.isalnum() or c in '-_') for c in value)

class Invites:
    def __init__(self,store,pwa_url,clock=time.time):
        self.store,self.pwa_url,self.clock=store,pwa_url,clock
    def create(self,subject,data):
        condo,unit=data.get('condominium_id'),data.get('unit_id')
        duration,guests=data.get('valid_for_hours',24),data.get('max_guests',1)
        if not valid_id(condo) or not valid_id(unit) or type(duration) is not int or not 1<=duration<=168 or type(guests) is not int or not 1<=guests<=20:
            raise APIError(400,'invalid_parameters')
        if not self.store.member(subject,condo,unit): raise APIError(403,'forbidden')
        token=secrets.token_urlsafe(32)
        key=digest(token)
        now=int(self.clock())
        item=dict(pk='INVITE#'+key,sk='META',invite_id=key,condominium_id=condo,unit_id=unit,issuer=subject,created_at=now,expires_at=now+3600*duration,status='ACTIVE',max_guests=guests)
        self.store.create(item)
        return {'invite_id':key,'expires_at':item['expires_at'],'link':self.pwa_url+'#invite='+quote(token,safe='')}
    def validate(self,data):
        token=data.get('token')
        if not isinstance(token,str) or len(token)!=43 or not valid_id(token): raise APIError(404,'invalid_invite')
        item=self.store.get(digest(token))
        if not item or item['status']!='ACTIVE' or int(item['expires_at'])<=int(self.clock()): raise APIError(404,'invalid_invite')
        return {'valid':True,'expires_at':int(item['expires_at']),'max_guests':int(item['max_guests']),'access_authorized':False}
    def revoke(self,subject,key):
        if not isinstance(key,str) or len(key)!=64 or any(c not in '0123456789abcdef' for c in key): raise APIError(404,'not_found')
        item=self.store.get(key)
        if not item or item['issuer']!=subject or not self.store.member(subject,item['condominium_id'],item['unit_id']): raise APIError(404,'not_found')
        self.store.revoke(key,subject,int(self.clock()))
        return {'status':'REVOKED'}

class DynamoStore:
    def __init__(self,table): self.table=table
    def member(self,subject,condo,unit):
        if not subject: return False
        row=self.table.get_item(Key={'pk':'MEMBER#'+subject,'sk':f'UNIT#{condo}#{unit}'},ConsistentRead=True).get('Item',{})
        return row.get('status')=='ACTIVE' and row.get('role')=='RESIDENT'
    def create(self,item):
        self.table.put_item(Item=item,ConditionExpression='attribute_not_exists(pk)')
    def get(self,key):
        return self.table.get_item(Key={'pk':'INVITE#'+key,'sk':'META'},ConsistentRead=True).get('Item')
    def revoke(self,key,subject,now):
        try:
            self.table.update_item(Key={'pk':'INVITE#'+key,'sk':'META'},UpdateExpression='SET #s = :rev, revoked_at = :now',ConditionExpression='issuer = :issuer AND #s = :active',ExpressionAttributeNames={'#s':'status'},ExpressionAttributeValues={':rev':'REVOKED',':now':now,':issuer':subject,':active':'ACTIVE'})
        except ClientError as exc:
            if exc.response['Error']['Code']!='ConditionalCheckFailedException': raise
            item=self.get(key)
            if not item or item.get('issuer')!=subject or item.get('status')!='REVOKED': raise APIError(409,'conflict')
service=Invites(DynamoStore(boto3.resource('dynamodb').Table(os.environ['TABLE_NAME'])),os.environ['PWA_URL'])

def handler(event,context):
    def reply(status,data):
        return {'statusCode':status,'headers':{'content-type':'application/json','cache-control':'no-store'},'body':json.dumps(data)}
    try:
        route=event.get('routeKey')
        subject=event.get('requestContext',{}).get('authorizer',{}).get('jwt',{}).get('claims',{}).get('sub')
        if route in ('POST /v1/invitations','POST /v1/invitations/{id}/revoke') and not subject: raise APIError(401,'unauthorized')
        if route=='POST /v1/invitations/{id}/revoke': return reply(200,service.revoke(subject,event.get('pathParameters',{}).get('id')))
        body=event.get('body') or '{}'
        if len(body)>8192: raise APIError(413,'payload_too_large')
        try:
            if event.get('isBase64Encoded'): body=base64.b64decode(body,validate=True).decode()
            data=json.loads(body)
        except (ValueError,TypeError): raise APIError(400,'invalid_json')
        if not isinstance(data,dict): raise APIError(400,'invalid_json')
        if route=='POST /v1/invitations': return reply(201,service.create(subject,data))
        if route=='POST /v1/invitations/validate': return reply(200,service.validate(data))
        return reply(404,{'error':'not_found'})
    except APIError as exc: return reply(exc.status,{'error':exc.message})
    except Exception as exc:
        print(type(exc).__name__)
        return reply(500,{'error':'internal_error'})

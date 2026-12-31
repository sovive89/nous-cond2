import json
import os
from pathlib import Path
import unittest
from concurrent.futures import ThreadPoolExecutor
from unittest.mock import patch
import boto3
from moto import mock_aws

BASE = Path(__file__).parents[1] / 'infra' / 'invitation_base.py'

@mock_aws
class InvitationContract(unittest.TestCase):
    def setUp(self):
        os.environ.update(AWS_DEFAULT_REGION='us-east-1', TABLE_NAME='test-invites',
            PWA_URL='https://example.test/', INVITE_HMAC_KEY_B64='QUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUE=')
        os.environ.pop('REAL_REDEEM_ENABLED', None)
        self.table = boto3.resource('dynamodb', region_name='us-east-1').create_table(
            TableName='test-invites', BillingMode='PAY_PER_REQUEST',
            KeySchema=[{'AttributeName':'pk','KeyType':'HASH'},{'AttributeName':'sk','KeyType':'RANGE'}],
            AttributeDefinitions=[{'AttributeName':k,'AttributeType':'S'} for k in ('pk','sk')])
        self.table.put_item(Item={'pk':'MEMBER#resident','sk':'UNIT#condo#unit','status':'ACTIVE','role':'RESIDENT'})
        self.env = {}
        exec(compile(BASE.read_text(), str(BASE), 'exec'), self.env)
        self.service = self.env['service']
        # Synthetic authorization hook only; production remains disconnected.
        self.service.authorize_redeem = lambda data: True
    def invite(self):
        result = self.service.create('resident', {'condominium_id':'condo','unit_id':'unit','firstName':'João','confirmed':True})
        from urllib.parse import parse_qs, urlparse
        params = parse_qs(urlparse(result['link']).fragment)
        return {'id': params['id'][0], 'token': params['token'][0]}
    def test_valid_and_wrong_token(self):
        data = self.invite()
        self.assertTrue(self.service.validate(data)['valid'])
        with self.assertRaises(self.env['APIError']): self.service.validate({**data,'token':'A'*43})
    def test_expired(self):
        data = self.invite()
        self.service.clock = lambda: 9999999999
        with self.assertRaises(self.env['APIError']): self.service.validate(data)
    def test_revoked(self):
        data = self.invite()
        self.service.revoke('resident', data['id'])
        with self.assertRaises(self.env['APIError']): self.service.validate(data)
    def test_disabled_keeps_invite(self):
        data = self.invite()
        with self.assertRaises(self.env['APIError']) as ctx: self.service.redeem(data)
        self.assertEqual(ctx.exception.status,503)
        self.assertEqual(self.service.store.get(data['id'])['status'],'ACTIVE')
    def test_redeem_and_reuse(self):
        os.environ['REAL_REDEEM_ENABLED']='true'
        data = self.invite()
        expiry,cookie = self.service.redeem(data)
        self.assertIn('HttpOnly; SameSite=Strict', cookie)
        self.assertEqual(self.service.store.get(data['id'])['status'],'USED')
        token = cookie.split(';')[0].split('=',1)[1]
        self.assertEqual(self.table.get_item(Key={'pk':'SESSION#'+self.env['digest'](token),'sk':'META'}).get('Item')['expectedFirstName'],'joao')
        with self.assertRaises(self.env['APIError']): self.service.redeem(data)
    def test_concurrent_redemption(self):
        # moto is a mock, not evidence of DynamoDB transaction isolation.
        os.environ['REAL_REDEEM_ENABLED']='true'
        data = self.invite()
        def attempt(_):
            try: self.service.redeem(data); return True
            except self.env['APIError']: return False
        with ThreadPoolExecutor(max_workers=2) as pool:
            results = list(pool.map(attempt, range(2)))
        self.assertEqual(results.count(True),1)

    def test_expected_name_and_confirmation(self):
        for name, confirmed in [('João Silva', True), ('', True), ('João', False), ('João', 'true')]:
            with self.assertRaises(self.env['APIError']):
                self.service.create('resident', {'condominium_id':'condo','unit_id':'unit','firstName':name,'confirmed':confirmed})
        data=self.invite()
        self.assertEqual(self.service.store.get(data['id'])['expectedFirstName'],'joao')
        self.table.update_item(Key={'pk':'INVITE#'+data['id'],'sk':'META'}, UpdateExpression='REMOVE expectedFirstName')
        with self.assertRaises(self.env['APIError']): self.service.validate(data)

    def test_missing_authorize_hook_fails_closed(self):
        os.environ['REAL_REDEEM_ENABLED']='true'
        self.service.authorize_redeem=None
        data=self.invite()
        with self.assertRaises(self.env['APIError']) as ctx: self.service.redeem(data)
        self.assertEqual(ctx.exception.status,503)
        self.assertEqual(self.service.store.get(data['id'])['status'],'ACTIVE')

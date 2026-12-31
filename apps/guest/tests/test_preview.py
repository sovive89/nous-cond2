import json
import os
from pathlib import Path
import unittest
from unittest.mock import patch
import boto3
from moto import mock_aws

ORIGIN = 'https://dev.example.test'


@mock_aws
class GuestFlow(unittest.TestCase):
    def setUp(self):
        os.environ.update(AWS_DEFAULT_REGION='us-east-1', PREVIEW_ORIGIN=ORIGIN,
                          PWA_URL=ORIGIN, TABLE_NAME='test-invitations')
        self.table = boto3.resource('dynamodb').create_table(
            TableName='test-invitations', BillingMode='PAY_PER_REQUEST',
            KeySchema=[dict(AttributeName='pk',KeyType='HASH'),dict(AttributeName='sk',KeyType='RANGE')],
            AttributeDefinitions=[dict(AttributeName=k,AttributeType='S') for k in ('pk','sk')])
        base = (Path(__file__).parents[1] / "infra" / "invitation_base.py").read_text()
        extra = (Path(__file__).parents[1]/'infra'/'preview.py').read_text()
        self.env = {}
        exec(compile(base+'\n'+extra, 'index.py', 'exec'), self.env)

    def call(self, endpoint, data, code, origin=ORIGIN):
        r=self.env['handler'](dict(routeKey='POST /v1/invitations'+endpoint, body=json.dumps(data),
            headers={'origin':origin,'content-type':'application/json'}),None)
        self.assertEqual(r['statusCode'],code,r)
        self.assertNotIn('cookies',r)
        return json.loads(r['body'])

    def issue(self):
        return self.call('/demo',dict(visitor='ana',hours=4),201)['demo']

    def test_flow(self):
        token=self.issue()
        d={'demo':token}
        self.call('/validate',{'token':token},404)
        self.call('/redeem',d,403,'https://wrong.example.test')
        self.call('/redeem',dict(d,token=token),403)
        out=self.call('/redeem',d,200)
        self.assertEqual(out['visitor'],'ana')
        self.assertIs(out['access_authorized'],False)
        self.assertNotIn(token,json.dumps(self.table.scan()['Items'],default=str))
        self.call('/redeem',d,403)

    def test_expiry(self):
        token=self.issue()
        with patch('time.time',return_value=4000000000):
            self.call('/redeem',{'demo':token},403)

    def test_scope_and_limits(self):
        self.call('',{},401)
        self.call('/demo',dict(visitor='ana',hours=4,cpf='ignored'),400)
        for _ in range(30):
            self.issue()
        self.call('/demo',dict(visitor='ana',hours=4),429)

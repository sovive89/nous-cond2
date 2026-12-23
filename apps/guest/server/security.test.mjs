import test from 'node:test';
import assert from 'node:assert/strict';
import { randomBytes } from 'node:crypto';
import * as s from './security.mjs';
const secret = randomBytes(32), now = 1_000_000;
function fixture() {
  const issued = s.issueInvitation({ secret, tenantId:'tenant-a', invitationId:'invite-a', expiresAt:now+3600_000, now });
  const redeemed = s.redeemInvitation({ secret, record:issued.record, token:issued.token, now });
  assert.ok(redeemed);
  return { issued, ...redeemed };
}
test('invitation is random, tenant-bound, expiring and single use', () => {
  const f=fixture();
  assert.notEqual(f.issued.token, f.issued.record.digest);
  assert.equal(s.redeemInvitation({secret, record:f.invitation, token:f.issued.token, now}),null);
  assert.equal(s.redeemInvitation({secret, record:{...f.issued.record, tenantId:'b'},token:f.issued.token,now}),null);
  assert.equal(s.redeemInvitation({secret, record:f.issued.record,token:f.issued.token,now:f.issued.record.expiresAt}),null);
});
test('session cookie and revocation', () => {
  const f=fixture();
  assert.ok(s.verifySession({secret,session:f.session,invitation:f.invitation,token:f.sessionToken,now}));
  assert.equal(s.verifySession({secret,session:f.session,invitation:s.revoke(f.invitation,now),token:f.sessionToken,now}),false);
  assert.match(s.sessionCookie(f.sessionToken,f.session.expiresAt,now),/Secure; HttpOnly; SameSite=Strict/);
});
test('OTP is bound to email/session and consumed on success', () => {
  const f=fixture(), o=s.issueOtp({secret,session:f.session,email:'A@EXAMPLE.COM',now});
  assert.match(o.code,/^\d{6}$/); assert.equal(o.email,'a@example.com');
  const wrong=s.verifyOtp({secret,session:f.session,record:o.record,email:'b@example.com',code:o.code,now});
  assert.equal(wrong.ok,false);
  const good=s.verifyOtp({secret,session:f.session,record:wrong.record,email:o.email,code:o.code,now});
  assert.equal(good.ok,true);
  assert.equal(s.verifyOtp({secret,session:f.session,record:good.record,email:o.email,code:o.code,now}).ok,false);
});
test('OTP expires and cumulative attempts cannot be reset by resending', () => {
  const f=fixture(), o=s.issueOtp({secret,session:f.session,email:'a@example.com',now});
  assert.equal(s.verifyOtp({secret,session:f.session,record:o.record,email:o.email,code:o.code,now:now+s.policy.otpMs}).ok,false);
  let record=o.record;
  for(let i=0;i<5;i++) record=s.verifyOtp({secret,session:f.session,record,email:o.email,code:'invalid',now}).record;
  assert.throws(()=>s.issueOtp({secret,session:f.session,email:'b@example.com',previous:record,now:now+60_000}));
});
test('resend cooldown and resend count enforced', () => {
  const f=fixture(), o=s.issueOtp({secret,session:f.session,email:'a@example.com',now});
  assert.throws(()=>s.issueOtp({secret,session:f.session,email:o.email,previous:o.record,now:now+1000}));
  const b=s.issueOtp({secret,session:f.session,email:o.email,previous:o.record,now:now+60_000});
  const c=s.issueOtp({secret,session:f.session,email:o.email,previous:b.record,now:now+120_000});
  assert.throws(()=>s.issueOtp({secret,session:f.session,email:o.email,previous:c.record,now:now+180_000}));
  assert.equal(s.verifyOtp({secret,session:f.session,record:b.record,email:o.email,code:o.code===b.code?'invalid':o.code,now:now+60_000}).ok,false);
});
test('rate limit blocks and resets', () => {
  let r=s.consumeRateLimit({limit:1,windowMs:1000,now}); assert.ok(r.allowed);
  r=s.consumeRateLimit({record:r.record,limit:1,windowMs:1000,now}); assert.equal(r.allowed,false);
  assert.ok(s.consumeRateLimit({record:r.record,limit:1,windowMs:1000,now:now+1000}).allowed);
});
test('Turnstile rejects wrong hostname and network failure', async () => {
  const args={secret:'test-only',token:'test-only',hostname:'guest.example.com',action:'redeem'};
  const mock=(hostname)=>async()=>({ok:true,json:async()=>({success:true,hostname,action:'redeem'})});
  assert.equal(await s.verifyTurnstile({...args,fetcher:mock(args.hostname)}),true);
  assert.equal(await s.verifyTurnstile({...args,fetcher:mock('evil.example.com')}),false);
  assert.equal(await s.verifyTurnstile({...args,fetcher:async()=>{throw new Error('offline')}}),false);
});
test('encryption authenticates tenant and detects modification', () => {
  const scope={tenantId:'a',recordId:'r',field:'cpf'};
  const payload=s.encryptSensitive({secret,plaintext:'test',scope,keyId:'k1'});
  assert.equal(s.decryptSensitive({secret,payload,scope}),'test');
  assert.throws(()=>s.decryptSensitive({secret,payload,scope:{...scope,tenantId:'b'}}));
  assert.throws(()=>s.decryptSensitive({secret,payload:{...payload,tag:Buffer.alloc(16).toString('base64url')},scope}));
});
test('access gate denies absent or cross-tenant provider results', () => {
  const f=fixture(), base={tenantId:'tenant-a',invitationId:'invite-a',expiresAt:now+10000,revokedAt:null};
  const args={invitation:f.invitation,email:{...base,verifiedAt:now},liveness:{...base,provider:'aws',status:'approved'},identity:{...base,provider:'serpro',status:'approved'},permission:{...base,startsAt:now,endsAt:now+10000},now};
  assert.equal(s.eligibleForProvisioning(args),true);
  assert.equal(s.eligibleForProvisioning({...args,identity:null}),false);
  assert.equal(s.eligibleForProvisioning({...args,identity:{...args.identity,tenantId:'b'}}),false);
  assert.equal(s.eligibleForProvisioning({...args,permission:{...args.permission,revokedAt:now}}),false);
});
test('audit payload excludes arbitrary secrets and personal fields', () => {
  const event=s.auditEvent({type:'otp.sent',tenantId:'a',invitationId:'b',outcome:'success',now,code:'123456',email:'a@example.com'});
  assert.deepEqual(Object.keys(event).sort(),['invitationId','outcome','tenantId','timestamp','type']);
});

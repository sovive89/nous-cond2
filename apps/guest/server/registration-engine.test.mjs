import test from 'node:test';
import assert from 'node:assert/strict';
import { randomBytes } from 'node:crypto';
import { createRegistrationEngine } from './registration-engine.mjs';

function fixture({ livenessResult = { status: 'SUCCEEDED', confidence: 95, approved: true } } = {}) {
  const record = { id: 'session-1', invitationId: 'invite-1', expectedFirstName: 'joao', stage: 'INVITED' };
  const secret = randomBytes(32);
  const sent = [];
  const requestedTokens = [];
  let matched = false;
  const engine = createRegistrationEngine({
    store: { withSession: async (_session, fn) => fn(record) },
    secret,
    email: { send: async (address, code) => sent.push({ address, code }) },
    identity: { matches: async (identity) => { matched = identity.name === 'João da Silva' && identity.cpf === '52998224725'; return matched; } },
    liveness: {
      create: async (token) => { requestedTokens.push(token); return `aws-session-${requestedTokens.length}`; },
      result: async () => livenessResult,
    },
  });
  return { engine, record, sent, requestedTokens, identityMatched: () => matched };
}

test('registration calls identity adapter after OTP and accepts backend liveness decision only', async () => {
  const f = fixture();
  const session = {invitationId:'invite-1',expectedFirstName:'joao'};
  await f.engine.registerEmail(session, {email:'visitor@example.test'});
  await f.engine.sendOTP(session, 'email');
  const code = f.sent[0].code;
  assert.equal((await f.engine.verifyOTP(session, 'email', code)).verified, true);
  await f.engine.register(session, {name:'João da Silva',cpf:'52998224725'});
  assert.equal((await f.engine.verifyIdentity(session)).verified, true);
  assert.equal(f.identityMatched(), true);
  assert.equal((await f.engine.startLiveness(session)).sessionId, 'aws-session-1');
  assert.match(f.requestedTokens[0], /^[a-f0-9]{64}$/);
  assert.deepEqual(await f.engine.finishLiveness(session), { status: 'SUCCEEDED', approved: true });
  assert.equal(f.record.stage, 'LIVENESS_COMPLETED');
  assert.equal(f.record.livenessResult.confidence, 95);
});

test('session cannot pass liveness when official result is below threshold or disapproved', async () => {
  const f = fixture({ livenessResult: { status: 'SUCCEEDED', confidence: 80, approved: false, referenceImageBytes:Buffer.from('/9j/4AAQSkZJRgABAQAAAQABAAD/2wBDAAoHBwgHBgoICAgLCgoLDhgQDg0NDh0VFhEYIx8lJCIfIiEmKzcvJik0KSEiMEExNDk7Pj4+JS5ESUM8SDc9Pjv/2wBDAQoLCw4NDhwQEBw7KCIoOzs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozv/wAARCAAIAAgDASIAAhEBAxEB/8QAHwAAAQUBAQEBAQEAAAAAAAAAAAECAwQFBgcICQoL/8QAtRAAAgEDAwIEAwUFBAQAAAF9AQIDAAQRBRIhMUEGE1FhByJxFDKBkaEII0KxwRVS0fAkM2JyggkKFhcYGRolJicoKSo0NTY3ODk6Q0RFRkdISUpTVFVWV1hZWmNkZWZnaGlqc3R1dnd4eXqDhIWGh4iJipKTlJWWl5iZmqKjpKWmp6ipqrKztLW2t7i5usLDxMXGx8jJytLT1NXW19jZ2uHi4+Tl5ufo6erx8vP09fb3+Pn6/8QAHwEAAwEBAQEBAQEBAQAAAAAAAAECAwQFBgcICQoL/8QAtREAAgECBAQDBAcFBAQAAQJ3AAECAxEEBSExBhJBUQdhcRMiMoEIFEKRobHBCSMzUvAVYnLRChYkNOEl8RcYGRomJygpKjU2Nzg5OkNERUZHSElKU1RVVldYWVpjZGVmZ2hpanN0dXZ3eHl6goOEhYaHiImKkpOUlZaXmJmaoqOkpaanqKmqsrO0tba3uLm6wsPExcbHyMnK0tPU1dbX2Nna4uPk5ebn6Onq8vP09fb3+Pn6/9oADAMBAAIRAxEAPwCSiiivHPaP/9k=','base64') } });
  const session = {invitationId:'invite-1',expectedFirstName:'joao'};
  await f.engine.registerEmail(session, {email:'visitor@example.test'});
  await f.engine.sendOTP(session, 'email');
  await f.engine.verifyOTP(session, 'email', f.sent[0].code);
  await f.engine.register(session, {name:'João da Silva',cpf:'52998224725'});
  await f.engine.verifyIdentity(session);
  await f.engine.startLiveness(session);
  assert.deepEqual(await f.engine.finishLiveness(session), { status: 'SUCCEEDED', approved: false });
  assert.equal(f.record.livenessResult.approved, false);
});

test('Face Liveness retries create fresh AWS sessions and stop after three attempts', async () => {
  const f = fixture({ livenessResult: { status: 'IN_PROGRESS', confidence: null, approved: false } });
  const session = {invitationId:'invite-1',expectedFirstName:'joao'};
  await f.engine.registerEmail(session, {email:'visitor@example.test'});
  await f.engine.sendOTP(session, 'email');
  await f.engine.verifyOTP(session, 'email', f.sent[0].code);
  await f.engine.register(session, {name:'João da Silva',cpf:'52998224725'});
  await f.engine.verifyIdentity(session);
  assert.equal((await f.engine.startLiveness(session)).sessionId, 'aws-session-1');
  assert.equal((await f.engine.startLiveness(session)).sessionId, 'aws-session-2');
  assert.equal((await f.engine.startLiveness(session)).sessionId, 'aws-session-3');
  assert.equal(new Set(f.requestedTokens).size, 3);
  await assert.rejects(f.engine.startLiveness(session), /invalid or expired/i);
});

test('registration rejects mismatched trusted name binding before providers',async()=>{
 const f=fixture();
 const input={name:'João da Silva',cpf:'52998224725',email:'visitor@example.test',expectedFirstName:'joao'};
 await assert.rejects(f.engine.register({invitationId:'invite-1',expectedFirstName:'maria'},input),/invalid or expired/i);
 assert.equal(f.record.stage,'INVITED'); assert.equal(f.identityMatched(),false);
});

test('reference JPEG appears only on approved first finish and never record or receipt',async()=>{
 const bytes=Buffer.from('/9j/4AAQSkZJRgABAQAAAQABAAD/2wBDAAoHBwgHBgoICAgLCgoLDhgQDg0NDh0VFhEYIx8lJCIfIiEmKzcvJik0KSEiMEExNDk7Pj4+JS5ESUM8SDc9Pjv/2wBDAQoLCw4NDhwQEBw7KCIoOzs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozv/wAARCAAIAAgDASIAAhEBAxEB/8QAHwAAAQUBAQEBAQEAAAAAAAAAAAECAwQFBgcICQoL/8QAtRAAAgEDAwIEAwUFBAQAAAF9AQIDAAQRBRIhMUEGE1FhByJxFDKBkaEII0KxwRVS0fAkM2JyggkKFhcYGRolJicoKSo0NTY3ODk6Q0RFRkdISUpTVFVWV1hZWmNkZWZnaGlqc3R1dnd4eXqDhIWGh4iJipKTlJWWl5iZmqKjpKWmp6ipqrKztLW2t7i5usLDxMXGx8jJytLT1NXW19jZ2uHi4+Tl5ufo6erx8vP09fb3+Pn6/8QAHwEAAwEBAQEBAQEBAQAAAAAAAAECAwQFBgcICQoL/8QAtREAAgECBAQDBAcFBAQAAQJ3AAECAxEEBSExBhJBUQdhcRMiMoEIFEKRobHBCSMzUvAVYnLRChYkNOEl8RcYGRomJygpKjU2Nzg5OkNERUZHSElKU1RVVldYWVpjZGVmZ2hpanN0dXZ3eHl6goOEhYaHiImKkpOUlZaXmJmaoqOkpaanqKmqsrO0tba3uLm6wsPExcbHyMnK0tPU1dbX2Nna4uPk5ebn6Onq8vP09fb3+Pn6/9oADAMBAAIRAxEAPwCSiiivHPaP/9k=','base64');
 const f=fixture({livenessResult:{status:'SUCCEEDED',confidence:95,approved:true,referenceImageBytes:bytes}});
 const session={invitationId:'invite-1',expectedFirstName:'joao'};
 await f.engine.registerEmail(session,{email:'visitor@example.test'});await f.engine.sendOTP(session,'email');await f.engine.verifyOTP(session,'email',f.sent[0].code);
 await f.engine.register(session,{name:'João da Silva',cpf:'52998224725'});await f.engine.verifyIdentity(session);await f.engine.startLiveness(session);
 const result=await f.engine.finishLiveness(session);assert.equal(result.approved,true);assert.ok(result.referenceImageJpegBase64);assert.equal(result.confidence,undefined);
 await assert.rejects(f.engine.finishLiveness(session),/invalid or expired/i);
 const receipt=await f.engine.receipt(session);assert.equal(receipt.referenceImageJpegBase64,undefined);assert.equal(receipt.access_authorized,false);
 assert.doesNotMatch(JSON.stringify(f.record),/referenceImage|base64/);
});

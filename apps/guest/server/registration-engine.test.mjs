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
  const session = 'opaque-session-cookie';
  await f.engine.register(session, { name: 'João da Silva', cpf: '529.982.247-25', gender: 'O', email: 'visitor@example.test' });
  await f.engine.sendOTP(session, 'email');
  const code = f.sent[0].code;
  assert.equal((await f.engine.verifyOTP(session, 'email', code)).verified, true);
  assert.equal((await f.engine.verifyIdentity(session)).verified, true);
  assert.equal(f.identityMatched(), true);
  assert.equal((await f.engine.startLiveness(session)).sessionId, 'aws-session-1');
  assert.match(f.requestedTokens[0], /^[a-f0-9]{64}$/);
  assert.deepEqual(await f.engine.finishLiveness(session), { status: 'SUCCEEDED', approved: true });
  assert.equal(f.record.stage, 'LIVENESS_COMPLETED');
  assert.equal(f.record.livenessResult.confidence, 95);
});

test('session cannot pass liveness when official result is below threshold or disapproved', async () => {
  const f = fixture({ livenessResult: { status: 'SUCCEEDED', confidence: 80, approved: false } });
  const session = 'opaque-session-cookie';
  await f.engine.register(session, { name: 'João da Silva', cpf: '52998224725', gender: 'O', email: 'visitor@example.test' });
  await f.engine.sendOTP(session, 'email');
  await f.engine.verifyOTP(session, 'email', f.sent[0].code);
  await f.engine.verifyIdentity(session);
  await f.engine.startLiveness(session);
  assert.deepEqual(await f.engine.finishLiveness(session), { status: 'SUCCEEDED', approved: false });
  assert.equal(f.record.livenessResult.approved, false);
});

test('Face Liveness retries create fresh AWS sessions and stop after three attempts', async () => {
  const f = fixture({ livenessResult: { status: 'IN_PROGRESS', confidence: null, approved: false } });
  const session = 'opaque-session-cookie';
  await f.engine.register(session, { name: 'João da Silva', cpf: '52998224725', gender: 'O', email: 'visitor@example.test' });
  await f.engine.sendOTP(session, 'email');
  await f.engine.verifyOTP(session, 'email', f.sent[0].code);
  await f.engine.verifyIdentity(session);
  assert.equal((await f.engine.startLiveness(session)).sessionId, 'aws-session-1');
  assert.equal((await f.engine.startLiveness(session)).sessionId, 'aws-session-2');
  assert.equal((await f.engine.startLiveness(session)).sessionId, 'aws-session-3');
  assert.equal(new Set(f.requestedTokens).size, 3);
  await assert.rejects(f.engine.startLiveness(session), /invalid or expired/i);
});

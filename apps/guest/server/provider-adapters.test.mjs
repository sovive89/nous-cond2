import test from 'node:test';
import assert from 'node:assert/strict';
import { createDataXIdentityProvider } from './datax-provider.mjs';
import { createAwsProviders } from './aws-providers.mjs';

test('DataX consulta CPF somente no servidor e aprova correspondência regular', async () => {
  let observed;
  const identity = createDataXIdentityProvider({
    apiKey: 'server-test-key',
    fetcher: async (url, options) => {
      observed = { url: String(url), options };
      return Response.json({ cpf: '52998224725', nome: 'JOAO DA SILVA', situacaoCadastral: 'REGULAR', falecido: false });
    },
  });
  assert.equal(await identity.matches({ name: 'João da Silva', cpf: '529.982.247-25' }), true);
  assert.equal(observed.url, 'https://api.datax.plus/v1/pessoas/52998224725');
  assert.equal(observed.options.headers['api-key'], 'server-test-key');
  assert.equal(observed.options.cache, 'no-store');
  assert.equal(observed.options.redirect, 'error');
});

test('DataX nega divergência de nome, CPF irregular ou falecido', async () => {
  const person = { cpf: '52998224725', nome: 'JOAO DA SILVA', situacaoCadastral: 'REGULAR', falecido: false };
  const make = (record) => createDataXIdentityProvider({ apiKey: 'server-test-key', fetcher: async () => Response.json(record) });
  assert.equal(await make(person).matches({ name: 'Maria Souza', cpf: '52998224725' }), false);
  assert.equal(await make({ ...person, situacaoCadastral: 'PENDENTE' }).matches({ name: 'João da Silva', cpf: '52998224725' }), false);
  assert.equal(await make({ ...person, falecido: true }).matches({ name: 'João da Silva', cpf: '52998224725' }), false);
  assert.equal(await make({ ...person, cpf: '11111111111' }).matches({ name: 'João da Silva', cpf: '52998224725' }), false);
});

test('DataX fails closed for missing credentials and provider errors without leaking CPF', async () => {
  const unconfigured = createDataXIdentityProvider({ apiKey: '' });
  await assert.rejects(unconfigured.matches({ name: 'João da Silva', cpf: '52998224725' }), /unavailable/i);
  const unavailable = createDataXIdentityProvider({ apiKey: 'server-test-key', fetcher: async () => new Response('{}', { status: 401 }) });
  await assert.rejects(unavailable.matches({ name: 'João da Silva', cpf: '52998224725' }), (error) => {
    assert.equal(error.code, 'DATAX_UNAVAILABLE');
    assert.doesNotMatch(error.message, /52998224725/);
    return true;
  });
});

test('AWS Face Liveness creates idempotent session and approves only official result above threshold', async () => {
  const calls = [];
  class CreateFaceLivenessSessionCommand { constructor(input) { this.input = input; } }
  class GetFaceLivenessSessionResultsCommand { constructor(input) { this.input = input; } }
  const client = { async send(command) {
    calls.push(command);
    if (command instanceof CreateFaceLivenessSessionCommand) return { SessionId: 'session-abc' };
    return { SessionId: command.input.SessionId, Status: 'SUCCEEDED', Confidence: 92 };
  } };
  const aws = createAwsProviders({
    ses: {}, rekognition: client,
    commands: { CreateFaceLivenessSessionCommand, GetFaceLivenessSessionResultsCommand },
    fromEmail: 'noreply@example.test', livenessThreshold: 90,
  });
  assert.equal(await aws.liveness.create('request-token-1'), 'session-abc');
  assert.equal(calls[0].input.ClientRequestToken, 'request-token-1');
  assert.deepEqual(await aws.liveness.result('session-abc'), { status: 'SUCCEEDED', confidence: 92, approved: true });
  await assert.rejects(aws.liveness.create(''), /idempotency/i);
});

test('AWS Face Liveness rejects mismatched result and validates configured threshold', async () => {
  class CreateFaceLivenessSessionCommand { constructor(input) { this.input = input; } }
  class GetFaceLivenessSessionResultsCommand { constructor(input) { this.input = input; } }
  const commands = { CreateFaceLivenessSessionCommand, GetFaceLivenessSessionResultsCommand };
  const client = { send: async () => ({ SessionId: 'other-session', Status: 'SUCCEEDED', Confidence: 99 }) };
  const aws = createAwsProviders({ ses: {}, rekognition: client, commands, fromEmail: 'noreply@example.test', livenessThreshold: 95 });
  await assert.rejects(aws.liveness.result('expected-session'), /mismatched/i);
  assert.throws(() => createAwsProviders({ ses: {}, rekognition: client, commands, fromEmail: 'noreply@example.test', livenessThreshold: 0 }), /threshold/i);
});

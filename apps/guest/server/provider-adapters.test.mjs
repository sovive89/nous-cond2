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

test('AWS reference bytes are transient only on approved authoritative result',async()=>{
 const bytes=Buffer.from('/9j/4AAQSkZJRgABAQAAAQABAAD/2wBDAAoHBwgHBgoICAgLCgoLDhgQDg0NDh0VFhEYIx8lJCIfIiEmKzcvJik0KSEiMEExNDk7Pj4+JS5ESUM8SDc9Pjv/2wBDAQoLCw4NDhwQEBw7KCIoOzs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozv/wAARCAAIAAgDASIAAhEBAxEB/8QAHwAAAQUBAQEBAQEAAAAAAAAAAAECAwQFBgcICQoL/8QAtRAAAgEDAwIEAwUFBAQAAAF9AQIDAAQRBRIhMUEGE1FhByJxFDKBkaEII0KxwRVS0fAkM2JyggkKFhcYGRolJicoKSo0NTY3ODk6Q0RFRkdISUpTVFVWV1hZWmNkZWZnaGlqc3R1dnd4eXqDhIWGh4iJipKTlJWWl5iZmqKjpKWmp6ipqrKztLW2t7i5usLDxMXGx8jJytLT1NXW19jZ2uHi4+Tl5ufo6erx8vP09fb3+Pn6/8QAHwEAAwEBAQEBAQEBAQAAAAAAAAECAwQFBgcICQoL/8QAtREAAgECBAQDBAcFBAQAAQJ3AAECAxEEBSExBhJBUQdhcRMiMoEIFEKRobHBCSMzUvAVYnLRChYkNOEl8RcYGRomJygpKjU2Nzg5OkNERUZHSElKU1RVVldYWVpjZGVmZ2hpanN0dXZ3eHl6goOEhYaHiImKkpOUlZaXmJmaoqOkpaanqKmqsrO0tba3uLm6wsPExcbHyMnK0tPU1dbX2Nna4uPk5ebn6Onq8vP09fb3+Pn6/9oADAMBAAIRAxEAPwCSiiivHPaP/9k=','base64');
 class GetFaceLivenessSessionResultsCommand {constructor(input){this.input=input}}
 const result=async response=>createAwsProviders({ses:{},rekognition:{send:async()=>response},commands:{GetFaceLivenessSessionResultsCommand},fromEmail:'test@example.test',livenessThreshold:90}).liveness.result('synthetic');
 const initial={SessionId:'synthetic',Status:'SUCCEEDED',Confidence:95};
 assert.deepEqual((await result({...initial,ReferenceImage:{Bytes:bytes}})).referenceImageBytes,bytes);
 for(const response of [{...initial,Confidence:89,ReferenceImage:{Bytes:bytes}},{...initial,Status:'FAILED',ReferenceImage:{Bytes:bytes}},{...initial,ReferenceImage:{S3Object:{Bucket:'test',Name:'x'}}},{...initial,ReferenceImage:{Bytes:new Uint8Array(256*1024+1)}}])assert.equal((await result(response)).referenceImageBytes,undefined);
});

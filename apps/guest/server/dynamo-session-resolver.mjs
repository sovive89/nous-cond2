import {verifySession} from './security.mjs';

// Read-only resolver for the Node invitation/session schema.
// This is NOT wired to the deployed Python Lambda; keep redemption HTTP 503
// until the Python writer and this reader share a verified contract.
export function createDynamoSessionResolver({client,GetCommand,tableName,secret,clock=Date.now}) {
 if(!client?.send||!GetCommand||!tableName||!Buffer.isBuffer(secret)||secret.length!==32)throw Error('Missing session dependencies');
 return async function resolveSession(request) {
  const cookies=request.headers.get('cookie')||'';
  const tokens=cookies.split(';').map(x=>x.trim()).filter(x=>x.startsWith('__Host-nous_guest='));
  if(tokens.length!==1)return null;
  const token=tokens[0].slice('__Host-nous_guest='.length);
  if(!/^[A-Za-z0-9_-]{43}$/.test(token))return null;
  // A session token cannot be used as the DynamoDB key: the stored digest
  // binds tenantId and invitationId. Resolve via a separately provisioned
  // token index or an authenticated lookup, never a table scan.
  return null;
 };
}

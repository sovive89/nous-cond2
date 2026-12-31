import {createHash} from 'node:crypto';

export function createDynamoSessionResolver({client,GetCommand,tableName,clock=Date.now}) {
 if(!client?.send || !GetCommand || !tableName) throw new Error('Missing session dependencies');
 const read=async pk=>(await client.send(new GetCommand({TableName:tableName,Key:{pk,sk:'META'},ConsistentRead:true}))).Item;
 return async function resolveSession(request) {
  const matches=(request.headers.get('cookie')||'').split(';').map(x=>x.trim()).filter(x=>x.startsWith('__Host-nous_guest='));
  if(matches.length!==1)return null;
  const token=matches[0].slice('__Host-nous_guest='.length);
  if(!/^[A-Za-z0-9_-]{43}$/.test(token))return null;
  const digest=createHash('sha256').update(token,'ascii').digest('hex');
  const session=await read('SESSION#'+digest);
  const live=(row,now)=>Number.isSafeInteger(row?.expires_at)&&row.expires_at>Math.floor(now/1000);
  if(!session||session.status!=='ACTIVE'||session.revokedAt!=null||session.revoked_at!=null||!live(session,clock()))return null;
  if(![session.tenantId,session.invitationId,session.unitId].every(x=>typeof x==='string'&&/^[A-Za-z0-9_-]{1,100}$/.test(x)))return null;
  const invite=await read('INVITE#'+session.invitationId);
  const now=clock();
  if(!invite||invite.status!=='USED'||invite.revoked_at!=null||invite.condominium_id!==session.tenantId||invite.unit_id!==session.unitId||!live(invite,now)||!live(session,now))return null;
  return {tenantId:session.tenantId,invitationId:session.invitationId,unitId:session.unitId,digest,expiresAt:Math.min(session.expires_at,invite.expires_at)*1000,revokedAt:null};
 };
}

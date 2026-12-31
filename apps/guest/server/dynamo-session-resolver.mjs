import {createHash} from 'node:crypto';
import {firstNameKey} from './invitation-engine.mjs';

// Both versioned Python and Node rows share a SHA-256 lookup of the opaque
// cookie. Never trust details provided in the request body.
export function createDynamoSessionResolver({client,GetCommand,tableName,clock=Date.now}) {
 if(!client?.send || !GetCommand || !tableName) throw new Error('Missing session dependencies');
 const read=async pk=>(await client.send(new GetCommand({TableName:tableName,Key:{pk,sk:'META'},ConsistentRead:true}))).Item;
 const scopeId=value=>typeof value==='string'&&/^[A-Za-z0-9_-]{1,100}$/.test(value);
 const expiry=(row,python)=>python ? (Number.isSafeInteger(row?.expires_at)?row.expires_at*1000:0) : (Number.isSafeInteger(row?.expiresAt)?row.expiresAt:0);
 return async function resolveSession(request) {
  const matches=(request.headers.get('cookie')||'').split(';').map(x=>x.trim()).filter(x=>x.startsWith('__Host-nous_guest='));
  if(matches.length!==1)return null;
  const token=matches[0].slice('__Host-nous_guest='.length);
  if(!/^[A-Za-z0-9_-]{43}$/.test(token))return null;
  const digest=createHash('sha256').update(token,'ascii').digest('hex');
  const session=await read('SESSION#'+digest);
  const python=session?.status==='ACTIVE' && Number.isSafeInteger(session.expires_at);
  if(!session||(!python&&session.lookupDigest!==digest)||session.revokedAt!=null||session.revoked_at!=null||expiry(session,python)<=clock())return null;
  if(![session.tenantId,session.invitationId,session.unitId].every(scopeId))return null;
  const invite=await read('INVITE#'+session.invitationId),now=clock();
  const used=python ? invite?.status==='USED' : Number.isSafeInteger(invite?.usedAt)&&invite.usedAt<=now;
  if(!invite||!used||invite.revoked_at!=null||invite.revokedAt!=null||
     (python?invite.condominium_id:invite.tenantId)!==session.tenantId||
     (python?invite.unit_id:invite.unitId)!==session.unitId||expiry(invite,python)<=now||expiry(session,python)<=now)return null;
  const expectedFirstName=session.expectedFirstName;
  if(!expectedFirstName || firstNameKey(expectedFirstName)!==expectedFirstName || invite.expectedFirstName!==expectedFirstName || invite.authorizationConfirmed!==true)return null;
  const visit={};
  if(!python && Number.isSafeInteger(invite.startsAt)&&Number.isSafeInteger(invite.endsAt)&&invite.endsAt>invite.startsAt){
    visit.startsAt=invite.startsAt;visit.endsAt=invite.endsAt;
    for(const key of ['unitLabel','hostLabel','address'])if(typeof invite.visit?.[key]==='string'&&invite.visit[key].length<=240)visit[key]=invite.visit[key];
  }
  return {id:digest,expectedFirstName,tenantId:session.tenantId,invitationId:session.invitationId,unitId:session.unitId,digest,expiresAt:Math.min(expiry(session,python),expiry(invite,python)),revokedAt:null,...(Object.keys(visit).length?{visit}:{})};
 };
}

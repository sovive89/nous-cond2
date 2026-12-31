// DynamoDB DocumentClient adapter. The pk/sk key convention is provisional:
// validate it against the Python Lambda writer before deploying.
import { createHash } from 'node:crypto';
export function createDynamoInvitationRedemption({client,commands,tableName,clock=Date.now,maxConflictRetries=2}) {
 if(!client?.send || !commands?.GetCommand || !commands?.TransactWriteCommand || !tableName) throw Error('Missing Dynamo dependencies');
 const send=(name,input)=>client.send(new commands[name](input));
 const isConflict=e=>e?.name==='TransactionConflictException'||(e?.name==='TransactionCanceledException'&&e.CancellationReasons?.some(r=>r.Code==='TransactionConflict'));
 const denied=e=>e?.name==='TransactionCanceledException'&&e.CancellationReasons?.[0]?.Code==='ConditionalCheckFailed'&&e.CancellationReasons?.slice(1).every(r=>r.Code==='None');
 return {
  async redeemAtomically(invitationId,transition) {
   if(typeof invitationId!=='string'||!/^[0-9a-f-]{36}$/.test(invitationId))return null;
   const Key={pk:'INVITE#'+invitationId,sk:'META'};
   for(let attempt=0;attempt<=maxConflictRetries;attempt++){
    const response=await send('GetCommand',{TableName:tableName,Key,ConsistentRead:true});
    const record=response.Item;
    if(!record||record.pk!==Key.pk||record.sk!==Key.sk)return null;
    const now=clock();
    const result=transition(record);
    if(!result)return null;
    const {invitation,session,sessionToken}=result;
    if(!Number.isSafeInteger(invitation?.usedAt)||invitation.usedAt>now||!Number.isSafeInteger(record.expiresAt)||record.expiresAt<=now||typeof record.digest!=='string'||!/^[a-f0-9]{64}$/.test(record.digest)||!session?.digest||!Number.isSafeInteger(session.expiresAt))throw Error('Invalid redemption transition');
    if(!record.expectedFirstName || record.authorizationConfirmed!==true || session.expectedFirstName!==record.expectedFirstName || session.unitId!==record.unitId)throw Error('Invalid invitation binding');
    const lookupDigest=createHash('sha256').update(sessionToken,'ascii').digest('hex');
    const sessionItem={...session,lookupDigest,pk:'SESSION#'+lookupDigest,sk:'META',expiresAtSeconds:Math.ceil(session.expiresAt/1000)};
    try {
     await send('TransactWriteCommand',{TransactItems:[
      {Update:{TableName:tableName,Key,UpdateExpression:'SET #used = :used, expiresAtSeconds = :ttl',
       ConditionExpression:'attribute_exists(pk) AND (attribute_not_exists(#used) OR #used = :null) AND #digest = :digest AND #expiry > :now AND (attribute_not_exists(#revoked) OR #revoked = :null) AND expectedFirstName = :name AND authorizationConfirmed = :confirmed AND unitId = :unit AND tenantId = :tenant',
       ExpressionAttributeNames:{'#used':'usedAt','#digest':'digest','#expiry':'expiresAt','#revoked':'revokedAt'},
       ExpressionAttributeValues:{':used':invitation.usedAt,':ttl':Math.ceil(record.expiresAt/1000),':null':null,':digest':record.digest,':now':now,':name':record.expectedFirstName,':confirmed':true,':unit':record.unitId,':tenant':record.tenantId}}},
      {Put:{TableName:tableName,Item:sessionItem,ConditionExpression:'attribute_not_exists(pk)'}}
     ]});
     return {sessionToken,expiresAt:session.expiresAt};
    }catch(error){
     if(denied(error))return null;
     if(isConflict(error)&&attempt<maxConflictRetries)continue;
     throw error;
    }
   }
   throw Error('Transaction conflict retry exhausted');
  }
 };
}

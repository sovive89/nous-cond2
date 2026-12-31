// DynamoDB DocumentClient adapter for a single-table invitation/session layout.
// Invitation PK/SK: pk = "INVITE#<uuid>", sk = "META"; session PK/SK: pk = "SESSION#<digest>", sk = "META".
// Table must have string partition key pk and sort key sk; TTL expiresAtSeconds is only for cleanup.
// This adapter is deliberately opt-in until the deployed Lambda/table schema is verified.
export function createDynamoInvitationRedemption({client,commands,tableName,clock=Date.now}) {
 if(!client?.send || !commands?.GetCommand || !commands?.TransactWriteCommand || !tableName) throw Error('Missing Dynamo dependencies');
 const send=(name,input)=>client.send(new commands[name](input));
 return {
  async redeemAtomically(invitationId,transition) {
   const Key={pk:'INVITE#'+invitationId,sk:'META'};
   const response=await send('GetCommand',{TableName:tableName,Key,ConsistentRead:true});
   const record=response.Item;
   if(!record || record.pk!==Key.pk || record.sk!==Key.sk) return null;
   const result=transition(record);
   if(!result) return null;
   const {invitation,session,sessionToken}=result;
   if(!session?.digest || !invitation || invitation.usedAt==null || !Number.isSafeInteger(invitation.usedAt)) throw Error('Invalid redemption transition');
   const sessionKey={pk:'SESSION#'+session.digest,sk:'META'};
   const updated={...invitation,...Key,expiresAtSeconds:Math.ceil(invitation.expiresAt/1000)};
   const sessionItem={...session,...sessionKey,expiresAtSeconds:Math.ceil(session.expiresAt/1000)};
   try {
    await send('TransactWriteCommand',{TransactItems:[
     {Put:{TableName:tableName,Item:updated,
       ConditionExpression:'attribute_exists(pk) AND #used = :unused AND #digest = :digest AND #expiry > :now AND (attribute_not_exists(#revoked) OR #revoked = :unused)',
       ExpressionAttributeNames:{'#used':'usedAt','#digest':'digest','#expiry':'expiresAt','#revoked':'revokedAt'},
       ExpressionAttributeValues:{':unused':null,':digest':record.digest,':now':clock()}}},
     {Put:{TableName:tableName,Item:sessionItem,ConditionExpression:'attribute_not_exists(pk)'}}
    ]});
   }catch(error){
    if(error?.name==='TransactionCanceledException' || error?.name==='ConditionalCheckFailedException') return null;
    throw error;
   }
   return {sessionToken,expiresAt:session.expiresAt};
  }
 };
}

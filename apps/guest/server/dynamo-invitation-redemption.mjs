// DynamoDB DocumentClient adapter for a single-table invitation/session layout.
// Invitation PK: id = "invite#<uuid>"; session PK: id = "session#<sha256 digest>".
// Table must have a string partition key named id and TTL on expiresAtSeconds.
// This adapter is deliberately opt-in until the deployed Lambda/table schema is verified.
export function createDynamoInvitationRedemption({client,commands,tableName,clock=Date.now}) {
 if(!client?.send || !commands?.GetCommand || !commands?.TransactWriteCommand || !tableName) throw Error('Missing Dynamo dependencies');
 const send=(name,input)=>client.send(new commands[name](input));
 return {
  async redeemAtomically(invitationId,transition) {
   const id='invite#'+invitationId;
   const response=await send('GetCommand',{TableName:tableName,Key:{id},ConsistentRead:true});
   const record=response.Item;
   if(!record || record.id!==id) return null;
   const result=transition(record);
   if(!result) return null;
   const {invitation,session,sessionToken}=result;
   if(!session?.digest || !invitation || invitation.usedAt==null || !Number.isSafeInteger(invitation.usedAt)) throw Error('Invalid redemption transition');
   const sessionId='session#'+session.digest;
   const updated={...invitation,id,expiresAtSeconds:Math.ceil(invitation.expiresAt/1000)};
   const sessionItem={...session,id:sessionId,expiresAtSeconds:Math.ceil(session.expiresAt/1000)};
   try {
    await send('TransactWriteCommand',{TransactItems:[
     {Put:{TableName:tableName,Item:updated,
       ConditionExpression:'attribute_exists(id) AND #used = :unused AND #digest = :digest AND #expiry > :now AND (attribute_not_exists(#revoked) OR #revoked = :unused)',
       ExpressionAttributeNames:{'#used':'usedAt','#digest':'digest','#expiry':'expiresAt','#revoked':'revokedAt'},
       ExpressionAttributeValues:{':unused':null,':digest':record.digest,':now':clock()}}},
     {Put:{TableName:tableName,Item:sessionItem,ConditionExpression:'attribute_not_exists(id)'}}
    ]});
   }catch(error){
    if(error?.name==='TransactionCanceledException' || error?.name==='ConditionalCheckFailedException') return null;
    throw error;
   }
   return {sessionToken,expiresAt:session.expiresAt};
  }
 };
}

// Dedicated registration table: partition key id (string), TTL expiresAtSeconds.
// resolveAuthorizedSession must validate cookie, invitation revocation and expiry.
// Lock is deliberately not auto-stolen: an ambiguous external provider call
// requires reconciliation before retry, avoiding duplicate email or biometric calls.
export function createDynamoRegistrationStore({client,commands,tableName,resolveAuthorizedSession,clock=Date.now,uuid}) {
 const send=(name,input)=>client.send(new commands[name](input));
 return {async withSession(session,fn){
 const auth=await resolveAuthorizedSession(session);
 if(!auth?.id||!auth.tenantId||!auth.invitationId||!auth.expectedFirstName||auth.expiresAt<=clock())throw new Error('Invalid session');
 const Key={id:auth.id},lock=uuid();
 try{
 await send('PutCommand',{TableName:tableName,Item:{...Key,tenantId:auth.tenantId,invitationId:auth.invitationId,expectedFirstName:auth.expectedFirstName,stage:'INVITED',expiresAtSeconds:Math.ceil(auth.expiresAt/1000)},ConditionExpression:'attribute_not_exists(id)'});
 }catch(e){if(e.name!=='ConditionalCheckFailedException')throw e;}
 const acquired=await send('UpdateCommand',{TableName:tableName,Key,UpdateExpression:'SET #lock = :lock',ConditionExpression:'attribute_exists(id) AND attribute_not_exists(#lock) AND expiresAtSeconds > :now',ExpressionAttributeNames:{'#lock':'lock'},ExpressionAttributeValues:{':lock':lock,':now':Math.floor(clock()/1000)},ReturnValues:'ALL_NEW'});
 const record=acquired.Attributes;
 if(!record||record.tenantId!==auth.tenantId||record.invitationId!==auth.invitationId||record.expectedFirstName!==auth.expectedFirstName){
  // A scope mismatch is a local authorization denial, not an ambiguous provider call.
  // Release our lock so the legitimate session can continue.
  await send('UpdateCommand',{TableName:tableName,Key,UpdateExpression:'REMOVE #lock',ConditionExpression:'#lock = :lock',ExpressionAttributeNames:{'#lock':'lock'},ExpressionAttributeValues:{':lock':lock}});
  throw new Error('Unavailable');
 }
 let output;
 try{output=await fn(record);}catch(e){
 if(e.safeToUnlock===true) await send('UpdateCommand',{TableName:tableName,Key,UpdateExpression:'REMOVE #lock',ConditionExpression:'#lock = :lock',ExpressionAttributeNames:{'#lock':'lock'},ExpressionAttributeValues:{':lock':lock}});
 // Leave lock for reconciliation if a provider may have performed an action.
 throw e;
 }
 const current=await resolveAuthorizedSession(session);
 if(!current||current.id!==auth.id||current.expiresAt<=clock())throw new Error('Session expired');
 delete record.lock;
 await send('PutCommand',{TableName:tableName,Item:record,ConditionExpression:'#lock = :lock',ExpressionAttributeNames:{'#lock':'lock'},ExpressionAttributeValues:{':lock':lock}});
 return output;
 }};
}

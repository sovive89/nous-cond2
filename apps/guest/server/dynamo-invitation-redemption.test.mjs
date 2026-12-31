import test from 'node:test';
import assert from 'node:assert/strict';
import {randomBytes,randomUUID} from 'node:crypto';
import {issueInvitation,redeemInvitation} from './security.mjs';
import {createDynamoInvitationRedemption} from './dynamo-invitation-redemption.mjs';

function fixture() {
 const now=1700000000000,secret=randomBytes(32),invitationId=randomUUID();
 const issued=issueInvitation({secret,tenantId:'demo',invitationId,now,expiresAt:now+60000});
 const initial={...issued.record,pk:'INVITE#'+invitationId,sk:'META',endsAt:now+60000,unitId:'unit-demo',expectedFirstName:'ana'};
 const items=new Map([[initial.pk,initial]]);
 let writes=0;
 class GetCommand {constructor(input){this.input=input}}
 class TransactWriteCommand {constructor(input){this.input=input}}
 const client={async send(command) {
  if(command instanceof GetCommand)return {Item:items.get(command.input.Key.pk)};
  if(command instanceof TransactWriteCommand){
   const [update,insert]=command.input.TransactItems;
   const old=items.get(update.Put.Item.pk);
   if(!old||old.usedAt!==null||old.revokedAt!=null||old.digest!==update.Put.ExpressionAttributeValues[':digest']||old.expiresAt<=now||items.has(insert.Put.Item.pk)){
    const e=Error('conflict');e.name='TransactionCanceledException';throw e;
   }
   items.set(update.Put.Item.pk,update.Put.Item);
   items.set(insert.Put.Item.pk,insert.Put.Item);
   writes++;return {};
  }
  throw Error('unexpected command');
 }};
 const adapter=createDynamoInvitationRedemption({client,commands:{GetCommand,TransactWriteCommand},tableName:'test',clock:()=>now});
 const transition=record=>{const result=redeemInvitation({secret,record,token:issued.token,now});return result&&record.endsAt>now?result:null};
 return {adapter,transition,items,initial,now,secret,issued,invitationId,getWrites:()=>writes};
}
test('valid invitation redeemed exactly once; only hashes persisted',async()=>{
 const f=fixture();
 const result=await f.adapter.redeemAtomically(f.invitationId,f.transition);
 assert.ok(result?.sessionToken);
 assert.equal(f.getWrites(),1);
 assert.ok(!JSON.stringify([...f.items.values()]).includes(f.issued.token));
 assert.ok(!JSON.stringify([...f.items.values()]).includes(result.sessionToken));
 assert.equal(await f.adapter.redeemAtomically(f.invitationId,f.transition),null);
});
test('expired invitation is denied',async()=>{
 const f=fixture();
 f.items.set(f.initial.pk,{...f.initial,expiresAt:f.now-1});
 assert.equal(await f.adapter.redeemAtomically(f.invitationId,f.transition),null);
 assert.equal(f.getWrites(),0);
});
test('two simultaneous redemptions have exactly one winner',async()=>{
 const f=fixture();
 const results=await Promise.all([f.adapter.redeemAtomically(f.invitationId,f.transition),f.adapter.redeemAtomically(f.invitationId,f.transition)]);
 assert.equal(results.filter(Boolean).length,1);
 assert.equal(f.getWrites(),1);
});

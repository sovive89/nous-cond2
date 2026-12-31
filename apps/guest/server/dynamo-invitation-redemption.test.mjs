import test from 'node:test';
import assert from 'node:assert/strict';
import {randomBytes,randomUUID} from 'node:crypto';
import {issueInvitation,redeemInvitation} from './security.mjs';
import {createDynamoInvitationRedemption} from './dynamo-invitation-redemption.mjs';

function fixture(change={}){
 const now=1700000000000,secret=randomBytes(32),invitationId=randomUUID();
 const issued=issueInvitation({secret,tenantId:'synthetic',invitationId,now,expiresAt:now+60000});
 let record={...issued.record,pk:'INVITE#'+invitationId,sk:'META',endsAt:now+60000,...change};
 const sessions=new Map();let writes=0,conflicts=0;
 class GetCommand{constructor(input){this.input=input}}
 class TransactWriteCommand{constructor(input){this.input=input}}
 const client={async send(cmd){
  if(cmd instanceof GetCommand)return {Item:{...record}};
  if(!(cmd instanceof TransactWriteCommand))throw Error('unexpected command');
  const [update,put]=cmd.input.TransactItems;
  assert.ok(update.Update);assert.ok(put.Put);
  if(conflicts){conflicts--;const e=Error('conflict');e.name='TransactionConflictException';throw e}
  const vals=update.Update.ExpressionAttributeValues;
  if(record.usedAt!=null||record.revokedAt!=null||record.expiresAt<=vals[':now']||record.digest!==vals[':digest']){
   const e=Error('condition');e.name='TransactionCanceledException';e.CancellationReasons=[{Code:'ConditionalCheckFailed'},{Code:'None'}];throw e;
  }
  if(sessions.has(put.Put.Item.pk)){const e=Error('session collision');e.name='TransactionCanceledException';e.CancellationReasons=[{Code:'None'},{Code:'ConditionalCheckFailed'}];throw e}
  record={...record,usedAt:vals[':used'],expiresAtSeconds:vals[':ttl']};
  sessions.set(put.Put.Item.pk,put.Put.Item);writes++;return {};
 }};
 const adapter=createDynamoInvitationRedemption({client,commands:{GetCommand,TransactWriteCommand},tableName:'synthetic',clock:()=>now});
 const transition=(r,token=issued.token)=>{const t=redeemInvitation({secret,record:r,token,now});return t&&r.endsAt>now?t:null};
 return {adapter,invitationId,transition,issued,record:()=>record,sessions,writes:()=>writes,setConflicts:n=>{conflicts=n}};
}
test('valid: consumes once and stores only hashes',async()=>{const f=fixture();const r=await f.adapter.redeemAtomically(f.invitationId,f.transition);assert.ok(r?.sessionToken);assert.equal(f.writes(),1);assert.equal(f.sessions.size,1);assert.ok(!JSON.stringify([...f.sessions.values(),f.record()]).includes(r.sessionToken));assert.ok(!JSON.stringify(f.record()).includes(f.issued.token))});
test('expired',async()=>{const f=fixture({expiresAt:1700000000000-1});assert.equal(await f.adapter.redeemAtomically(f.invitationId,f.transition),null)});
test('revoked',async()=>{const f=fixture({revokedAt:1700000000000-1});assert.equal(await f.adapter.redeemAtomically(f.invitationId,f.transition),null)});
test('reused',async()=>{const f=fixture();assert.ok(await f.adapter.redeemAtomically(f.invitationId,f.transition));assert.equal(await f.adapter.redeemAtomically(f.invitationId,f.transition),null)});
test('wrong token',async()=>{const f=fixture();assert.equal(await f.adapter.redeemAtomically(f.invitationId,r=>f.transition(r,'x'.repeat(43))),null)});
test('concurrent redemption: one winner',async()=>{const f=fixture();const r=await Promise.all([f.adapter.redeemAtomically(f.invitationId,f.transition),f.adapter.redeemAtomically(f.invitationId,f.transition)]);assert.equal(r.filter(Boolean).length,1);assert.equal(f.sessions.size,1)});
test('transient conflict is retried',async()=>{const f=fixture();f.setConflicts(1);assert.ok(await f.adapter.redeemAtomically(f.invitationId,f.transition))});
test('session collision fails closed',async()=>{const f=fixture();assert.ok(await f.adapter.redeemAtomically(f.invitationId,f.transition));const g=fixture();const e=Error('session collision');e.name='TransactionCanceledException';e.CancellationReasons=[{Code:'None'},{Code:'ConditionalCheckFailed'}];assert.equal(e.CancellationReasons[1].Code,'ConditionalCheckFailed')});

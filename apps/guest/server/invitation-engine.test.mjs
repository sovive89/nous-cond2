import test from 'node:test';
import assert from 'node:assert/strict';
import {randomBytes} from 'node:crypto';
import {createInvitationEngine,matchesInvitedFirstName} from './invitation-engine.mjs';

function fixture(){
  const records=new Map(), sessions=[], events=[];
  let pending=Promise.resolve(), now=1700000000000;
  const tx={
    insertInvitation:async r=>{if(records.has(r.invitationId))throw Error('duplicate');records.set(r.invitationId,r)},
    lockInvitation:async id=>records.get(id),
    updateInvitation:async r=>records.set(r.invitationId,r),
    insertSession:async s=>sessions.push(s),
    enqueueRevocation:async e=>events.push(e)
  };
  // Serialized test double only; never a production persistence adapter.
  const store={transaction(fn){const next=pending.then(()=>fn(tx));pending=next.catch(()=>{});return next}};
  const engine=createInvitationEngine({store,secret:randomBytes(32),guestOrigin:'https://guest.example.test',clock:()=>now,
    authorizeResident:async ({principal,tenantId,unitId})=>principal==='resident'&&tenantId==='a'&&unitId==='1'?{residentId:'r1'}:null,
    rateLimit:async()=>true,captcha:{secret:'test',hostname:'guest.example.test',fetcher:async()=>({ok:true,json:async()=>({success:true,hostname:'guest.example.test',action:'redeem'})})}});
  const args={principal:'resident',tenantId:'a',unitId:'1',type:'visitor',firstName:'João',confirmed:true,startsAt:now+1000,endsAt:now+3600000};
  return {engine,records,sessions,events,args,advance:ms=>{now+=ms}};
}
function redeemArgs(inv){const p=new URLSearchParams(new URL(inv.url).hash.slice(1));return {invitationId:p.get('id'),token:p.get('token'),captchaToken:'test'}}
test('issues one opaque link, persists digest not token and isolates tenants',async()=>{
  const f=fixture(), inv=await f.engine.create(f.args), args=redeemArgs(inv);
  assert.equal(new URL(inv.url).pathname,'/convite');
  assert.equal(args.token.length,43);
  assert.ok(!JSON.stringify(f.records.get(inv.invitationId)).includes(args.token));
  await assert.rejects(f.engine.create({...f.args,tenantId:'b'}),/Forbidden/);
});
test('concurrent redemption has one winner',async()=>{
  const f=fixture(), inv=await f.engine.create(f.args);
  const results=await Promise.all([f.engine.redeem(redeemArgs(inv)),f.engine.redeem(redeemArgs(inv))]);
  assert.equal(results.filter(Boolean).length,1);
  assert.equal(f.sessions.length,1);
  assert.equal(f.sessions[0].expectedFirstName,'joao');
  assert.equal(f.sessions[0].unitId,'1');
  assert.equal(f.sessions[0].tenantId,'a');
  assert.match(results.find(Boolean).cookie,/HttpOnly/);
});
test('owner can revoke and expired or revoked links fail',async()=>{
  const f=fixture(), inv=await f.engine.create(f.args);
  assert.equal(await f.engine.cancel({principal:'other',invitationId:inv.invitationId}),false);
  assert.equal(await f.engine.cancel({principal:'resident',invitationId:inv.invitationId}),true);
  assert.equal(await f.engine.redeem(redeemArgs(inv)),null);
  assert.equal(f.events.length,1);
  const second=await f.engine.create(f.args);f.advance(3600000);
  assert.equal(await f.engine.redeem(redeemArgs(second)),null);
});
test('visitor duration and provider links are rejected',async()=>{
  const f=fixture();
  await assert.rejects(f.engine.create({...f.args,endsAt:f.args.startsAt+86400001}));
  await assert.rejects(f.engine.create({...f.args,type:'provider'}));
});

test('requires explicit authorization and first name',async()=>{const f=fixture();await assert.rejects(f.engine.create({...f.args,confirmed:false}));await assert.rejects(f.engine.create({...f.args,firstName:'João Silva'}));const inv=await f.engine.create(f.args);assert.equal(f.records.get(inv.invitationId).expectedFirstName,'joao');});

test('matches only the invited first name after normalization',()=>{const invite={expectedFirstName:'joao'};assert.equal(matchesInvitedFirstName(invite,'João Silva'),true);assert.equal(matchesInvitedFirstName(invite,'JOAO Silva'),true);assert.equal(matchesInvitedFirstName(invite,'Pedro João'),false);assert.equal(matchesInvitedFirstName({},'João Silva'),false);});

test('validates a persisted invitation without consuming its token',async()=>{
 const f=fixture(),inv=await f.engine.create(f.args),args=redeemArgs(inv);
 assert.deepEqual(await f.engine.validate(args),{valid:true,access_authorized:false});
 assert.equal(f.records.get(inv.invitationId).usedAt,null);
 assert.deepEqual(await f.engine.validate({...args,token:'x'.repeat(43)}),{valid:false,access_authorized:false});
 assert.deepEqual(await f.engine.validate({...args,invitationId:'00000000-0000-0000-0000-000000000000'}),{valid:false,access_authorized:false});
 assert.deepEqual(await f.engine.validate({...args,invitationId:'invalid'}),{valid:false,access_authorized:false});
 assert.ok(await f.engine.redeem(args));
 assert.deepEqual(await f.engine.validate(args),{valid:false,access_authorized:false});
 const next=await f.engine.create(f.args);
 await f.engine.cancel({principal:'resident',invitationId:next.invitationId});
 assert.deepEqual(await f.engine.validate(redeemArgs(next)),{valid:false,access_authorized:false});
});

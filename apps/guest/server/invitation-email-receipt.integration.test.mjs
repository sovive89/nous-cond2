import test from 'node:test';
import assert from 'node:assert/strict';
import {randomBytes} from 'node:crypto';
import {createInvitationEngine} from './invitation-engine.mjs';
import {createRegistrationEngine} from './registration-engine.mjs';
import {createRegistrationRoutes} from './registration-routes.mjs';
import {createDynamoSessionResolver} from './dynamo-session-resolver.mjs';

// Synthetic integration fixture only. The real engines/routes are shared with
// the provider-backed runtime. Never mount this fixture on a public endpoint.
test('authenticated issuance through email OTP, identity and liveness to transient receipt',async()=>{
 const origin='https://guest.example.test',now=1700000000000;
 const invites=new Map(),sessions=new Map(),registrations=new Map(),mail=[];
 let queue=Promise.resolve(),providerCalls=0;
 const tx={
  insertInvitation:async r=>invites.set(r.invitationId,r),
  lockInvitation:async id=>invites.get(id),
  updateInvitation:async r=>invites.set(r.invitationId,r),
  insertSession:async s=>sessions.set(s.lookupDigest,s),
  enqueueRevocation:async()=>{},
 };
 const store={transaction(fn){const p=queue.then(()=>fn(tx));queue=p.catch(()=>{});return p}};
 const invitations=createInvitationEngine({store,secret:randomBytes(32),guestOrigin:origin,clock:()=>now,
  authorizeResident:async({principal,tenantId,unitId})=>principal==='resident-fixture'&&tenantId==='condo-fixture'&&unitId==='unit-fixture'?{residentId:'resident-fixture',hostLabel:'Anfitrião de teste',unitLabel:'Casa de teste',address:'Endereço fictício'}:null,
  rateLimit:async()=>true,captcha:{secret:'synthetic',hostname:'guest.example.test',fetcher:async()=>({ok:true,json:async()=>({success:true,hostname:'guest.example.test',action:'redeem'})})}});
 class GetCommand{constructor(input){this.input=input}}
 const client={send:async({input})=>({Item:input.Key.pk.startsWith('SESSION#')?sessions.get(input.Key.pk.slice(8)):invites.get(input.Key.pk.slice(7))})};
 const resolveSession=createDynamoSessionResolver({client,GetCommand,tableName:'synthetic',clock:()=>now});
 let cookie='';
 const engine=createRegistrationEngine({secret:randomBytes(32),clock:()=>now,store:{async withSession(session,fn){
  const current=await resolveSession(new Request(origin,{headers:{cookie}}));
  if(!current||current.id!==session.id)throw Error('Invalid synthetic session');
  if(!registrations.has(session.id))registrations.set(session.id,{id:session.id,tenantId:session.tenantId,invitationId:session.invitationId,expectedFirstName:session.expectedFirstName,stage:'INVITED'});
  return fn(registrations.get(session.id));
 }},email:{send:async(email,code)=>mail.push({email,code})},identity:{matches:async()=>{providerCalls++;return true}},liveness:{create:async()=> 'synthetic-liveness',result:async()=>({status:'SUCCEEDED',approved:true,confidence:99})}});
 const handle=createRegistrationRoutes({engine,invitations,resolveSession,origin,resolveResident:async req=>req.headers.get('x-test-resident')==='synthetic'?'resident-fixture':null,rateLimit:async()=>true});
 const req=(path,body={},resident=false)=>handle(new Request(origin+'/api/guest/'+path,{method:'POST',headers:{origin,'content-type':'application/json',cookie,...(resident?{'x-test-resident':'synthetic'}:{})},body:JSON.stringify(body)}),{});
 const ok=async(path,body={},status=200,resident=false)=>{const r=await req(path,body,resident);assert.equal(r.status,status);return r.json()};
 const args={tenantId:'condo-fixture',unitId:'unit-fixture',firstName:'Teste',confirmed:true,type:'visitor',startsAt:now,endsAt:now+600000};
 assert.equal((await req('invitations/create',args)).status,401);
 assert.ok((await req('invitations/create',{...args,tenantId:'other'},true)).status>=400);
 const first=await ok('invitations/create',args,201,true),second=await ok('invitations/create',args,201,true);
 assert.notEqual(first.url,second.url);assert.equal(first.access_authorized,false);assert.equal(invites.get(first.invitationId).expiresAtSeconds,Math.ceil(first.expiresAt/1000));
 const link=new URL(first.url);assert.equal(link.pathname,'/convite');
 const params=new URLSearchParams(link.hash.slice(1));
 const redemption={invitationId:params.get('id'),token:params.get('token'),captchaToken:'synthetic'};
 assert.equal((await ok('validate',redemption)).valid,true);
 const red=await req('redeem',redemption);assert.equal(red.status,200);assert.equal((await red.json()).access_authorized,false);
 cookie=red.headers.get('set-cookie').split(';')[0];assert.ok(cookie.startsWith('__Host-nous_guest='));assert.ok([...sessions.values()][0].expiresAtSeconds>now/1000);
 assert.equal((await req('redeem',redemption)).status,403);
 assert.ok((await req('register',{name:'Teste Exemplo',cpf:'11111111111'})).status>=400);
 assert.equal((await ok('register/email',{email:'visitor@example.test'})).stage,'EMAIL_PENDING');
 await ok('otp/send',{channel:'email'});assert.equal(mail.length,1);
 assert.equal((await ok('otp/verify',{channel:'email',code:mail[0].code})).stage,'EMAIL_VERIFIED');
 // Deterministic syntactically valid digits only, no person lookup.
 let cpf='123456789';for(const n of [9,10]){let sum=0;for(let i=0;i<n;i++)sum+=Number(cpf[i])*(n+1-i);cpf+=String((sum*10)%11%10);}
 assert.equal((await ok('register',{name:'Teste Exemplo',cpf})).stage,'REGISTERED_IDENTITY');
 assert.equal((await ok('identity/verify')).verified,true);assert.equal(providerCalls,1);
 assert.ok((await req('receipt')).status>=400);
 await ok('liveness/start'); await ok('liveness/finish');
 const receipt=await ok('receipt');
 assert.equal(receipt.stage,'COMPLETED');assert.equal(receipt.access_authorized,false);
 assert.equal(receipt.visit.address,'Endereço fictício');assert.equal(receipt.visit.durationSeconds,600);
 assert.deepEqual(await ok('receipt'),receipt);
 const record=[...registrations.values()][0];for(const k of ['cpf','email','name','gender','otp','livenessId'])assert.equal(record[k],undefined);
 await ok('invitations/revoke',{invitationId:first.invitationId},200,true);
 assert.equal((await req('receipt')).status,401);
});

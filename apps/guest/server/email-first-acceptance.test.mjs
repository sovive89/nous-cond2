import test from 'node:test';
import assert from 'node:assert/strict';
import {randomBytes} from 'node:crypto';
import {createRegistrationEngine} from './registration-engine.mjs';
import {createRegistrationRoutes} from './registration-routes.mjs';
import {policy} from './security.mjs';
import {createInvitationEngine} from './invitation-engine.mjs';

const origin='https://example.test';
// Deterministic fixture identifier with valid check digits, not a person's record.
const syntheticCPF=(()=>{let digits='123456789';for(const n of [9,10]){let total=0;for(let i=0;i<n;i++)total+=Number(digits[i])*(n+1-i);digits+=String((total*10)%11%10);}return digits;})();
const identityData={name:'Teste Exemplo',cpf:syntheticCPF};
function fixture({identityApproved=true,livenessApproved=true}={}){
 let now=1700000000000;
 const records=new Map(['a','b'].map(id=>[id,{id:'session-'+id,tenantId:'tenant-'+id,invitationId:'invite-'+id,expectedFirstName:'teste',stage:'INVITED',expiresAt:now+policy.sessionMs}]));
 const sent=[], identity=[], liveness=[];
 const authorization=id=>{const r=records.get(id);return r&&r.expiresAt>now&&r.revokedAt==null?r:null;};
 const engine=createRegistrationEngine({store:{withSession:async(session,fn)=>{const r=authorization(session.id);if(!r)throw Error('Invalid session');return fn(r);}},secret:randomBytes(32),
  email:{send:async(address,code)=>sent.push({address,code})},
  identity:{matches:async input=>{identity.push(input);return identityApproved;}},
  liveness:{create:async token=>{liveness.push(token);return 'synthetic-liveness';},result:async id=>{assert.equal(id,'synthetic-liveness');return {status:'SUCCEEDED',confidence:95,approved:livenessApproved};}},
  clock:()=>now});
 const handle=createRegistrationRoutes({engine,origin,rateLimit:async()=>true,resolveSession:async request=>{const id=request.headers.get('x-synthetic-session');return authorization(id)?{id,expectedFirstName:authorization(id).expectedFirstName,invitationId:authorization(id).invitationId,tenantId:authorization(id).tenantId}:null;}});
 const request=async(path,body={},id='a')=>{
  const response=await handle(new Request(origin+'/api/guest/'+path,{method:'POST',headers:{origin,'Content-Type':'application/json','x-synthetic-session':id},body:JSON.stringify(body)}),{});
  assert.equal(response.headers.get('cache-control'),'no-store');
  return {status:response.status,data:await response.json()};
 };
 return {request,records,sent,identity,liveness,advance:ms=>{now+=ms;}};
}
async function ok(f,path,body={},id='a'){
 const r=await f.request(path,body,id);assert.equal(r.status,200,path+': '+JSON.stringify(r.data));return r.data;
}
async function denied(f,path,body={},id='a'){
 const r=await f.request(path,body,id);
 assert.ok(r.status>=400,path+' must deny: '+JSON.stringify(r.data));
}
async function emailConfirmed(f,id='a'){
 assert.equal((await ok(f,'register/email',{email:id+'@example.test'},id)).stage,'EMAIL_PENDING');
 assert.equal((await ok(f,'otp/send',{channel:'email'},id)).sent,true);
 assert.equal((await ok(f,'otp/verify',{channel:'email',code:f.sent.at(-1).code},id)).verified,true);
}
test('direct endpoint bypass is denied at invitation and email-pending states',async()=>{
 const f=fixture();
 for(const path of ['register','identity/verify','liveness/start','liveness/finish','receipt'])await denied(f,path,path==='register'?identityData:{});
 const malicious=await f.request('register/email',{email:'a@example.test',...identityData,tenantId:'tenant-b'});
 if(malicious.status>=400)await ok(f,'register/email',{email:'a@example.test'});
 else assert.equal(malicious.data.stage,'EMAIL_PENDING');
 await ok(f,'otp/send',{channel:'email'});
 for(const path of ['register','identity/verify','liveness/start','liveness/finish','receipt'])await denied(f,path,path==='register'?identityData:{});
 const record=f.records.get('a');
 for(const field of ['cpf','name','gender'])assert.equal(record[field],undefined);
 assert.equal(record.tenantId,'tenant-a');
 assert.equal(f.identity.length,0);assert.equal(f.liveness.length,0);
});
test('email-only OTP is session-bound, expires, and cannot be replayed',async()=>{
 const f=fixture();
 await ok(f,'register/email',{email:'a@example.test'});
 await denied(f,'otp/send',{channel:'sms'});
 await ok(f,'otp/send',{channel:'email'});
 const code=f.sent.at(-1).code;
 await ok(f,'register/email',{email:'b@example.test'},'b');
 // Cross-tenant B has no own OTP; A's code never confirms B.
 const cross=await f.request('otp/verify',{channel:'email',code},'b');
 assert.ok(cross.status>=400||cross.data.verified===false);
 f.advance(policy.otpMs+1);
 const expiry=await f.request('otp/verify',{channel:'email',code});
 assert.ok(expiry.status>=400||expiry.data.verified===false);
 const g=fixture();await emailConfirmed(g);
 const replay=await g.request('otp/verify',{channel:'email',code:g.sent.at(-1).code});
 assert.ok(replay.status>=400||replay.data.verified===false);
 assert.equal(g.records.get('a').cpf,undefined);
});
test('approved ordered flow emits stable opaque receipt without physical authorization',async()=>{
 const f=fixture();
 await emailConfirmed(f);
 assert.equal((await ok(f,'register',identityData)).stage,'REGISTERED_IDENTITY');
 await denied(f,'liveness/start');
 assert.equal((await ok(f,'identity/verify')).verified,true);
 assert.equal(f.identity.length,1);
 await denied(f,'receipt');
 await ok(f,'liveness/start');
 await denied(f,'receipt');
 assert.equal((await ok(f,'liveness/finish')).approved,true);
 const receipt=await ok(f,'receipt');
 assert.equal(receipt.stage,'COMPLETED');assert.equal(receipt.access_authorized,false);
 assert.ok(typeof receipt.receiptId==='string'&&receipt.receiptId.length>=16);
 assert.deepEqual(Object.keys(receipt).sort(),['access_authorized','receiptId','stage']);
 assert.deepEqual(await ok(f,'receipt'),receipt);
 await denied(f,'receipt',{},'b');
 f.records.get('a').revokedAt=1700000000000;
 await denied(f,'receipt');
});
test('negative identity or liveness decisions block receipt',async()=>{
 const f=fixture({identityApproved:false});
 await emailConfirmed(f);await ok(f,'register',identityData);
 assert.equal((await ok(f,'identity/verify')).verified,false);
 await denied(f,'liveness/start');await denied(f,'receipt');assert.equal(f.liveness.length,0);
 const g=fixture({livenessApproved:false});
 await emailConfirmed(g);await ok(g,'register',identityData);await ok(g,'identity/verify');await ok(g,'liveness/start');
 assert.equal((await ok(g,'liveness/finish')).approved,false);
 await denied(g,'receipt');
});
test('real invitation engine through validate and redeem routes: one cookie, no gate authority',async()=>{
 const now=1700000000000, rows=new Map(), sessions=[];
 let queue=Promise.resolve();
 const tx={insertInvitation:async r=>rows.set(r.invitationId,r),lockInvitation:async id=>rows.get(id),updateInvitation:async r=>rows.set(r.invitationId,r),insertSession:async r=>sessions.push(r)};
 const invitations=createInvitationEngine({store:{transaction(fn){const p=queue.then(()=>fn(tx));queue=p.catch(()=>{});return p;}},
  authorizeResident:async ({principal,tenantId,unitId})=>principal==='synthetic'&&tenantId==='tenant-a'&&unitId==='unit-a'?{residentId:'resident-a'}:null,
  secret:randomBytes(32),guestOrigin:origin,rateLimit:async()=>true,clock:()=>now,
  captcha:{secret:'synthetic',hostname:'example.test',fetcher:async()=>({ok:true,json:async()=>({success:true,hostname:'example.test',action:'redeem'})})}});
 const invitation=await invitations.create({principal:'synthetic',tenantId:'tenant-a',unitId:'unit-a',type:'visitor',firstName:'Teste',confirmed:true,startsAt:now,endsAt:now+600000});
 const params=new URLSearchParams(new URL(invitation.url).hash.slice(1));
 const body={invitationId:params.get('id'),token:params.get('token'),captchaToken:'synthetic'};
 const handle=createRegistrationRoutes({engine:{},invitations,origin,rateLimit:async()=>true,resolveSession:async()=>null});
 const req=path=>handle(new Request(origin+'/api/guest/'+path,{method:'POST',headers:{origin,'content-type':'application/json'},body:JSON.stringify(body)}),{});
 assert.deepEqual(await (await req('validate')).json(),{valid:true,access_authorized:false});
 const redemption=await Promise.all([req('redeem'),req('redeem')]);
 assert.deepEqual(redemption.map(r=>r.status).sort(),[200,403]);
 const winner=redemption.find(r=>r.status===200);
 assert.match(winner.headers.get('set-cookie'),/HttpOnly/);
 assert.notEqual((await winner.json()).access_authorized,true);
 assert.equal(sessions.length,1);assert.equal(sessions[0].expectedFirstName,'teste');
 assert.deepEqual(await (await req('validate')).json(),{valid:false,access_authorized:false});
});
test('email binding survives adversarial change attempts after confirmation',async()=>{
 const f=fixture();
 await emailConfirmed(f);
 await denied(f,'register/email',{email:'changed@example.test'});
 const r=await f.request('register',{...identityData,email:'changed@example.test',tenantId:'tenant-b'});
 assert.ok(r.status>=400||r.data.stage==='REGISTERED_IDENTITY');
 assert.equal(f.records.get('a').email,'a@example.test');
 assert.equal(f.records.get('a').tenantId,'tenant-a');
});
test('incorrect invited name is rejected before identity provider is reached',async()=>{
 const f=fixture();await emailConfirmed(f);
 const r=await f.request('register',{...identityData,name:'Outra Pessoa'});
 if(r.status===200){
  const verification=await f.request('identity/verify');
  assert.ok(verification.status>=400||verification.data.verified===false);
 }
 assert.equal(f.identity.length,0);
 await denied(f,'liveness/start');await denied(f,'receipt');
});

test('deferred phone and DOB are not persisted or passed to DataX even via direct request',async()=>{
 const f=fixture();
 const extras={phone:'+5561990000000',birthDate:'1990-01-01',gender:'O'};
 const early=await f.request('register/email',{email:'a@example.test',...extras});
 if(early.status>=400)await ok(f,'register/email',{email:'a@example.test'});
 await ok(f,'otp/send',{channel:'email'});
 await ok(f,'otp/verify',{channel:'email',code:f.sent.at(-1).code});
 for(const field of Object.keys(extras))assert.equal(f.records.get('a')[field],undefined);
 const register=await f.request('register',{...identityData,...extras});
 if(register.status>=400)await ok(f,'register',identityData);
 for(const field of Object.keys(extras))assert.equal(f.records.get('a')[field],undefined);
 await ok(f,'identity/verify');
 assert.deepEqual(f.identity,[identityData]);
});

import test from 'node:test';
import {JSDOM} from 'jsdom';
import {readFileSync} from 'node:fs';
import assert from 'node:assert/strict';
import {randomBytes} from 'node:crypto';
import {createInvitationEngine} from './invitation-engine.mjs';
import {createRegistrationEngine} from './registration-engine.mjs';
import {createRegistrationRoutes} from './registration-routes.mjs';
import {createDynamoSessionResolver} from './dynamo-session-resolver.mjs';

// Synthetic integration fixture only. The real engines/routes are shared with
// the provider-backed runtime. Never mount this fixture on a public endpoint.
const syntheticJpeg=Buffer.from('/9j/4AAQSkZJRgABAQAAAQABAAD/2wBDAAoHBwgHBgoICAgLCgoLDhgQDg0NDh0VFhEYIx8lJCIfIiEmKzcvJik0KSEiMEExNDk7Pj4+JS5ESUM8SDc9Pjv/2wBDAQoLCw4NDhwQEBw7KCIoOzs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozv/wAARCAAIAAgDASIAAhEBAxEB/8QAHwAAAQUBAQEBAQEAAAAAAAAAAAECAwQFBgcICQoL/8QAtRAAAgEDAwIEAwUFBAQAAAF9AQIDAAQRBRIhMUEGE1FhByJxFDKBkaEII0KxwRVS0fAkM2JyggkKFhcYGRolJicoKSo0NTY3ODk6Q0RFRkdISUpTVFVWV1hZWmNkZWZnaGlqc3R1dnd4eXqDhIWGh4iJipKTlJWWl5iZmqKjpKWmp6ipqrKztLW2t7i5usLDxMXGx8jJytLT1NXW19jZ2uHi4+Tl5ufo6erx8vP09fb3+Pn6/8QAHwEAAwEBAQEBAQEBAQAAAAAAAAECAwQFBgcICQoL/8QAtREAAgECBAQDBAcFBAQAAQJ3AAECAxEEBSExBhJBUQdhcRMiMoEIFEKRobHBCSMzUvAVYnLRChYkNOEl8RcYGRomJygpKjU2Nzg5OkNERUZHSElKU1RVVldYWVpjZGVmZ2hpanN0dXZ3eHl6goOEhYaHiImKkpOUlZaXmJmaoqOkpaanqKmqsrO0tba3uLm6wsPExcbHyMnK0tPU1dbX2Nna4uPk5ebn6Onq8vP09fb3+Pn6/9oADAMBAAIRAxEAPwCSiiivHPaP/9k=','base64');
for(const imageCase of ['missing','synthetic','malicious'])test('actual PWA receipt with '+imageCase+' thumbnail via mocked providers',async()=>{
 const origin='https://localhost',now=Date.now();
 const invites=new Map(),sessions=new Map(),registrations=new Map(),mail=[];
 let queue=Promise.resolve(),providerCalls=0;const identityCalls=[];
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
  rateLimit:async()=>true,captcha:{secret:'synthetic',hostname:'localhost',fetcher:async()=>({ok:true,json:async()=>({success:true,hostname:'localhost',action:'redeem'})})}});
 class GetCommand{constructor(input){this.input=input}}
 const client={send:async({input})=>({Item:input.Key.pk.startsWith('SESSION#')?sessions.get(input.Key.pk.slice(8)):invites.get(input.Key.pk.slice(7))})};
 const resolveSession=createDynamoSessionResolver({client,GetCommand,tableName:'synthetic',clock:()=>now});
 let cookie='';
 const engine=createRegistrationEngine({secret:randomBytes(32),clock:()=>now,store:{async withSession(session,fn){
  const current=await resolveSession(new Request(origin,{headers:{cookie}}));
  if(!current||current.id!==session.id)throw Error('Invalid synthetic session');
  if(!registrations.has(session.id))registrations.set(session.id,{id:session.id,tenantId:session.tenantId,invitationId:session.invitationId,expectedFirstName:session.expectedFirstName,stage:'INVITED'});
  return fn(registrations.get(session.id));
 }},email:{send:async(email,code)=>mail.push({email,code})},identity:{matches:async data=>{identityCalls.push(data);providerCalls++;return true}},liveness:{create:async()=> 'synthetic-liveness',result:async()=>({status:'SUCCEEDED',approved:true,confidence:99,...(imageCase==='synthetic'?{referenceImageBytes:syntheticJpeg}:imageCase==='malicious'?{referenceImageBytes:Buffer.from('https://example.test/not-an-image')}: {})})}});
 const handle=createRegistrationRoutes({engine,invitations,resolveSession,origin,resolveResident:async req=>req.headers.get('x-test-resident')==='synthetic'?'resident-fixture':null,rateLimit:async()=>true});
 const req=(path,body={},resident=false)=>handle(new Request(origin+'/api/guest/'+path,{method:'POST',headers:{origin,'content-type':'application/json',cookie,...(resident?{'x-test-resident':'synthetic'}:{})},body:JSON.stringify(body)}),{});
 const ok=async(path,body={},status=200,resident=false)=>{const r=await req(path,body,resident);assert.equal(r.status,status);return r.json()};

 const args={tenantId:'condo-fixture',unitId:'unit-fixture',firstName:'Visitante',confirmed:true,type:'visitor',startsAt:now,endsAt:now+600000};
 const first=await ok('invitations/create',args,201,true);
 const source=readFileSync(new URL('../registration/fluxo.html',import.meta.url),'utf8');
 const html=source.replace('</head>','<meta name="guest-test-fixture" content="true"><meta name="guest-test-captcha" content="fake-server-approved"></head>');
 const {window}=new JSDOM(html,{url:first.url,runScripts:'outside-only'});
 const calls=[];let finalReceipt,finishResult;const created=[],revoked=[];
 window.URL.createObjectURL=blob=>{created.push(blob);return 'blob:https://localhost/synthetic-thumbnail';};
 window.URL.revokeObjectURL=url=>revoked.push(url);
 window.fetch=async(path,init)=>{
  assert.match(path,/^\/api\/guest\//);
  const name=path.split('/api/guest/')[1],body=JSON.parse(init.body);
  calls.push([name,body]);const response=await req(name,body);
  if(response.headers.get('set-cookie'))cookie=response.headers.get('set-cookie').split(';')[0];
  if(name==='receipt'&&response.ok)finalReceipt=await response.clone().json();
  if(name==='liveness/finish'&&response.ok)finishResult=await response.clone().json();
  return response;
 };
 window.eval(window.document.querySelector('script').textContent);
 const $=id=>window.document.getElementById(id),next=()=> $('next').onclick();
 assert.equal(window.location.hash,'');
 await next();await next();
 assert.ok($('guest-phone-fixture'));assert.ok($('guest-email-fixture'));
 const displayedPhone=$('guest-phone-fixture').value,displayedEmail=$('guest-email-fixture').value;
 assert.match($('view').textContent,/não será verificado|não será utilizado|uso futuro/i);
 assert.equal($('fixture-cpf'),null);assert.equal($('fixture-birth'),null);
 await next();
 assert.equal($('fixture-cpf'),null);assert.equal($('fixture-birth'),null);
 const contactRecord=[...registrations.values()][0];assert.equal(contactRecord.phone,undefined);assert.equal(contactRecord.birthDate,undefined);
 assert.deepEqual(calls.find(x=>x[0]==='register/email')[1],{email:displayedEmail});
 assert.equal(mail.length,1);
 $('otp-fixture').value='bad';await next();assert.equal($('fixture-cpf'),null);
 $('otp-fixture').value=mail[0].code;await next();
 assert.ok($('fixture-cpf'));assert.ok($('fixture-birth'));
 assert.equal($('contact-phone-readonly').value,displayedPhone);
 assert.equal($('contact-email-readonly').value,displayedEmail);
 assert.match($('view').textContent,/não verificad|não utilizad|uso futuro/i);
 await next();await next();await next();await next();
 assert.match($('view').textContent,/não libera|sem liberação automática|não capturada/i);
 assert.deepEqual(calls.map(x=>x[0]),['validate','redeem','register/email','otp/send','otp/verify','register','identity/verify','liveness/start','liveness/finish','receipt']);
 assert.deepEqual(Object.keys(calls.find(x=>x[0]==='register')[1]).sort(),['cpf','name']);
 const record=[...registrations.values()][0];
 for(const k of ['cpf','email','name','gender','otp','livenessId','phone','birthDate'])assert.equal(record[k],undefined);
 assert.equal(finalReceipt.access_authorized,false);assert.equal(finalReceipt.visit.durationSeconds,600);
 assert.equal(finalReceipt.referenceImageJpegBase64,undefined);
 assert.ok(!JSON.stringify([...registrations.values()]).includes(syntheticJpeg.toString('base64')));
 if(imageCase==='synthetic'){
  assert.equal(typeof finishResult.referenceImageJpegBase64,'string');
  assert.equal(created.length,1);assert.equal(created[0].type,'image/jpeg');
  assert.equal($('reference-photo').src,'blob:https://localhost/synthetic-thumbnail');
  assert.match($('reference-label').textContent,/sintética, não capturada/);
  window.dispatchEvent(new window.Event('pagehide'));assert.deepEqual(revoked,['blob:https://localhost/synthetic-thumbnail']);assert.equal($('reference-photo'),null);
 }else{
  assert.equal(finishResult.referenceImageJpegBase64,undefined);assert.equal(created.length,0);assert.equal($('reference-photo'),null);
  assert.match($('reference-label').textContent,/não capturada|indisponível/);
 }
 assert.equal(record.stage,'COMPLETED');assert.deepEqual(record.livenessResult,{approved:true});
 assert.equal(providerCalls,1);assert.deepEqual(Object.keys(identityCalls[0]).sort(),['cpf','name']);
 assert.equal(window.localStorage.length,0);assert.equal(window.sessionStorage.length,0);
 window.close();
});

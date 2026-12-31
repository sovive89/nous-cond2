import test from 'node:test';
import assert from 'node:assert/strict';
import {createRegistrationRoutes} from './registration-routes.mjs';

const origin='https://guest.example.test';
const request=(path,body,headers={})=>new Request(origin+'/api/guest/'+path,{
 method:'POST',headers:{origin,'content-type':'application/json',...headers},body:JSON.stringify(body)
});
function fixture(){
 const calls=[];
 const invitations={
  async validate(input){calls.push(['validate',input]);return {valid:input.invitationId==='allowed'&&input.token==='secret'};},
  async redeem(input){calls.push(['redeem',input]);return {expiresAt:Date.now()+60000,cookie:'__Host-nous_guest=opaque; Secure; HttpOnly; Path=/'};}
 };
 const engine={register:async()=>({stage:'REGISTERED'})};
 const handle=createRegistrationRoutes({engine,invitations,origin,rateLimit:async()=>true,resolveSession:async()=>null});
 return {handle,calls};
}
test('validate uses server-side invitation provider without a guest session',async()=>{
 const f=fixture();
 const response=await f.handle(request('validate',{invitationId:'allowed',token:'secret'}),{});
 assert.equal(response.status,200);
 assert.deepEqual(await response.json(),{valid:true,access_authorized:false});
 assert.equal(f.calls[0][0],'validate');
});
test('validate denies unknown invitation without disclosing a token or creating session',async()=>{
 const f=fixture();
 const response=await f.handle(request('validate',{invitationId:'unknown',token:'secret'}),{});
 assert.deepEqual(await response.json(),{valid:false,access_authorized:false});
 assert.equal(response.headers.get('set-cookie'),null);
});
test('cross-origin validate is forbidden',async()=>{
 const f=fixture();
 const response=await f.handle(request('validate',{invitationId:'allowed',token:'secret'},{origin:'https://attacker.example'}),{});
 assert.equal(response.status,403);
 assert.equal(f.calls.length,0);
});
test('registration without a verified session is rejected',async()=>{
 const f=fixture();
 const response=await f.handle(request('register',{name:'Visitor'}),{});
 assert.equal(response.status,401);
});

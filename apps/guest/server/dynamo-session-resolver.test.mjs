import test from 'node:test';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {createDynamoSessionResolver} from './dynamo-session-resolver.mjs';
const token='A'.repeat(43), hash=createHash('sha256').update(token).digest('hex');
const now=1700000000000;
function fixture(){
 const rows=new Map([
 ['SESSION#'+hash,{status:'ACTIVE',expectedFirstName:'joao',tenantId:'condo',unitId:'unit',invitationId:'invite',expires_at:now/1000+60}],
 ['INVITE#invite',{status:'USED',expectedFirstName:'joao',authorizationConfirmed:true,condominium_id:'condo',unit_id:'unit',expires_at:now/1000+120}]
 ]);
 class GetCommand{constructor(input){this.input=input}}
 const resolve=createDynamoSessionResolver({client:{send:async ({input})=>{assert.equal(input.ConsistentRead,true);return {Item:rows.get(input.Key.pk)}}},GetCommand,tableName:'test',clock:()=>now});
 const request=(cookie='__Host-nous_guest='+token)=>new Request('https://example.test',{headers:{cookie}});
 return {rows,resolve,request};
}
test('valid Python session',async()=>{const f=fixture();assert.equal((await f.resolve(f.request())).digest,hash);assert.equal((await f.resolve(f.request())).expectedFirstName,'joao')});
test('missing, malformed and duplicate cookies',async()=>{const f=fixture();for(const c of ['', 'x=y','__Host-nous_guest=bad','__Host-nous_guest='+token+'; __Host-nous_guest='+token])assert.equal(await f.resolve(f.request(c)),null)});
test('expired session',async()=>{const f=fixture();f.rows.get('SESSION#'+hash).expires_at=now/1000;assert.equal(await f.resolve(f.request()),null)});
test('revoked invitation',async()=>{const f=fixture();f.rows.get('INVITE#invite').status='REVOKED';assert.equal(await f.resolve(f.request()),null)});
test('tenant mismatch',async()=>{const f=fixture();f.rows.get('INVITE#invite').condominium_id='other';assert.equal(await f.resolve(f.request()),null)});
test('revoked session',async()=>{const f=fixture();f.rows.get('SESSION#'+hash).revokedAt=now;assert.equal(await f.resolve(f.request()),null)});

test('legacy/mismatched names and missing confirmation fail closed',async()=>{for(const [key,value] of [['expectedFirstName',null],['expectedFirstName','maria'],['authorizationConfirmed',false]]){const f=fixture();f.rows.get('INVITE#invite')[key]=value;assert.equal(await f.resolve(f.request()),null)}});

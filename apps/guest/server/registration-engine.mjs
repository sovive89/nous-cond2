import { randomInt, randomUUID, createHmac, timingSafeEqual } from 'node:crypto';
import { matchesInvitedFirstName } from './invitation-engine.mjs';
import { referenceImageJpegBase64 } from './liveness-reference.mjs';
import { normalizeEmail, policy } from './security.mjs';
const fail = () => { const error=new Error('Invalid or expired registration'); error.safeToUnlock=true; throw error; };
export function validCPF(cpf) {
 if (!/^\d{11}$/.test(cpf) || /^(\d)\1{10}$/.test(cpf)) return false;
 return [9,10].every(n => { let s=0; for(let i=0;i<n;i++) s+=Number(cpf[i])*(n+1-i); return ((s*10)%11)%10===Number(cpf[n]); });
}
// Dependencies: store.withSession must authenticate the redeemed invitation,
// check expiry/revocation and serialize mutations. Providers are server-only.
export function createRegistrationEngine({store, secret, email, identity, liveness, clock=Date.now}) {
 if (!Buffer.isBuffer(secret)||secret.length<32) throw new Error('Missing OTP key');
 const mac=(id,channel,code)=>createHmac('sha256',secret).update(JSON.stringify([id,channel,code])).digest('hex');
 const run=(session,fn)=>store.withSession(session,r=>{
  if(!session?.expectedFirstName || r.expectedFirstName!==session.expectedFirstName || r.invitationId!==session.invitationId) fail();
  return fn(r);
 });
 return {
 registerEmail(session,input) { return run(session,async r=>{
 if(!['INVITED','EMAIL_PENDING'].includes(r.stage)) fail();
 let mail; try{mail=normalizeEmail(input.email)}catch{fail();}
 if(r.stage==='EMAIL_PENDING'){
  if(r.email!==mail) fail(); // no address change or reset within this session
  return {stage:r.stage};
 }
 r.email=mail;r.stage='EMAIL_PENDING';r.otp={};
 return {stage:r.stage};
 }); },
 register(session,input) { return run(session,async r=>{
 if(r.stage!=='EMAIL_VERIFIED') fail();
 const name=String(input.name??'').trim(), cpf=String(input.cpf??'').replace(/[.\-]/g,'');
 if(name.length<3||name.length>160||!name.includes(' ')||!validCPF(cpf)) fail();
 Object.assign(r,{name,cpf,stage:'REGISTERED_IDENTITY'}); return {stage:r.stage};
 }); },
 sendOTP(session,channel) { return run(session,async r=>{
 if(channel!=='email'||r.stage!=='EMAIL_PENDING') fail();
 const now=clock(), old=r.otp[channel];
 if(old && (now-old.sentAt<policy.otpCooldownMs||old.sends>=policy.otpMaxSends||old.attempts>=policy.otpMaxAttempts)) fail();
 const code=String(randomInt(0,1000000)).padStart(6,'0');
 await email.send(r.email,code);
 r.otp[channel]={hash:mac(r.id,channel,code),sentAt:now,expiresAt:now+policy.otpMs,attempts:old?.attempts??0,sends:(old?.sends??0)+1}; return {sent:true};
 }); },
 verifyOTP(session,channel,code) { return run(session,async r=>{
 if(channel!=='email'||r.stage!=='EMAIL_PENDING') fail();
 const o=r.otp[channel]; if(!o||o.expiresAt<=clock()||o.attempts>=policy.otpMaxAttempts) return {verified:false};
 o.attempts++;
 if(typeof code!=='string'||!/^\d{6}$/.test(code)||! /^[a-f0-9]{64}$/.test(o.hash)||!timingSafeEqual(Buffer.from(o.hash,'hex'),Buffer.from(mac(r.id,channel,code),'hex'))) return {verified:false};
 delete r.otp[channel]; r.stage='EMAIL_VERIFIED'; return {verified:true,stage:r.stage};
 }); },
 verifyIdentity(session) { return run(session,async r=>{
 if(r.stage!=='REGISTERED_IDENTITY') fail();
 if((r.identityAttempts??0)>=3) fail(); r.identityAttempts=(r.identityAttempts??0)+1;
 if(!matchesInvitedFirstName(r,r.name)||!await identity.matches({name:r.name,cpf:r.cpf})) return {verified:false};
 delete r.email; delete r.name; delete r.cpf; delete r.gender; delete r.otp;
 r.stage='IDENTITY_VERIFIED'; return {verified:true,stage:r.stage};
 }); },
 startLiveness(session) { return run(session,async r=>{
 const retryable=r.stage==='LIVENESS_PENDING'||(r.stage==='LIVENESS_COMPLETED'&&r.livenessResult?.approved!==true);
 if(r.stage!=='IDENTITY_VERIFIED'&&!retryable) fail();
 if((r.livenessAttempts??0)>=3) fail();
 r.livenessAttempts=(r.livenessAttempts??0)+1;
 const clientRequestToken=mac(r.id,'liveness',`${r.invitationId}:${r.livenessAttempts}`);
 r.livenessId=await liveness.create(clientRequestToken); r.stage='LIVENESS_PENDING'; return {sessionId:r.livenessId};
 }); },
 finishLiveness(session) { return run(session,async r=>{
 if(r.stage!=='LIVENESS_PENDING') fail();
 const result=await liveness.result(r.livenessId);
 if(!['SUCCEEDED','FAILED','EXPIRED'].includes(result.status)) return {status:result.status};
 r.livenessResult={status:result.status,confidence:result.confidence??null,approved:result.status==='SUCCEEDED'&&result.approved===true}; r.stage='LIVENESS_COMPLETED';
 const thumbnail=r.livenessResult.approved?referenceImageJpegBase64(result.referenceImageBytes):null;
 return {status:r.livenessResult.status,approved:r.livenessResult.approved,...(thumbnail?{referenceImageJpegBase64:thumbnail}:{})};
 }); },
 receipt(session) { return run(session,async r=>{
 if(!['LIVENESS_COMPLETED','COMPLETED'].includes(r.stage)||r.livenessResult?.approved!==true) fail();
 if(!r.receiptId) r.receiptId=randomUUID();
 r.stage='COMPLETED';
 // Keep the approval and opaque receipt id only for the temporary session.
 delete r.email;delete r.name;delete r.cpf;delete r.gender;delete r.otp;delete r.livenessId;r.livenessResult={approved:true};
 const visit=session.visit;
 const metadata={};
 if(visit&&Number.isSafeInteger(visit.startsAt)&&Number.isSafeInteger(visit.endsAt)&&visit.endsAt>visit.startsAt){
  metadata.startsAt=visit.startsAt; metadata.endsAt=visit.endsAt;metadata.durationSeconds=Math.floor((visit.endsAt-visit.startsAt)/1000);
  for(const key of ['unitLabel','hostLabel','address']) if(typeof visit[key]==='string'&&visit[key].length<=240)metadata[key]=visit[key];
 }
 return {stage:r.stage,receiptId:r.receiptId,access_authorized:false,...(Object.keys(metadata).length?{visit:metadata}:{})};
 }); }
 };
}

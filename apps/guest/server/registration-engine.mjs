import { randomInt, createHmac, timingSafeEqual } from 'node:crypto';
const fail = () => { const error=new Error('Invalid or expired registration'); error.safeToUnlock=true; throw error; };
export function validCPF(cpf) {
 if (!/^\d{11}$/.test(cpf) || /^(\d)\1{10}$/.test(cpf)) return false;
 return [9,10].every(n => { let s=0; for(let i=0;i<n;i++) s+=Number(cpf[i])*(n+1-i); return ((s*10)%11)%10===Number(cpf[n]); });
}
// Dependencies: store.withSession must authenticate the redeemed invitation,
// check expiry/revocation and serialize mutations. Providers are server-only.
export function createRegistrationEngine({store, secret, sms, email, identity, liveness, clock=Date.now}) {
 if (!Buffer.isBuffer(secret)||secret.length<32) throw new Error('Missing OTP key');
 const mac=(id,channel,code)=>createHmac('sha256',secret).update(JSON.stringify([id,channel,code])).digest('hex');
 const run=(session,fn)=>store.withSession(session,fn);
 return {
 register(session,input) { return run(session,async r=>{
 if(r.stage && r.stage!=='INVITED') fail();
 const name=String(input.name??'').trim(), cpf=String(input.cpf??'').replace(/[.\-]/g,''), phone=String(input.phone??'').trim(), mail=String(input.email??'').trim();
 if(name.length<3||name.length>160||!name.includes(' ')||!validCPF(cpf)||!['M','F','O'].includes(input.gender)||!/^\+55\d{11}$/.test(phone)||mail.length>254||!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(mail)) fail();
 Object.assign(r,{name,cpf,phone,email:mail,gender:input.gender,stage:'REGISTERED',otp:{}}); return {stage:r.stage};
 }); },
 sendOTP(session,channel) { return run(session,async r=>{
 if(!['phone','email'].includes(channel)||r.stage!==(channel==='phone'?'REGISTERED':'PHONE_VERIFIED')) fail();
 const now=clock(), old=r.otp[channel];
 if(old && (now-old.sentAt<60000||old.sends>=5||old.attempts>=5)) fail();
 const code=String(randomInt(0,1000000)).padStart(6,'0');
 await (channel==='phone'?sms:email).send(r[channel],code);
 r.otp[channel]={hash:mac(r.id,channel,code),sentAt:now,expiresAt:now+300000,attempts:old?.attempts??0,sends:(old?.sends??0)+1}; return {sent:true};
 }); },
 verifyOTP(session,channel,code) { return run(session,async r=>{
 if(!['phone','email'].includes(channel)||r.stage!==(channel==='phone'?'REGISTERED':'PHONE_VERIFIED')) fail();
 const o=r.otp[channel]; if(!o||o.expiresAt<=clock()||o.attempts>=5) return {verified:false};
 o.attempts++;
 if(!/^\d{6}$/.test(code)||!timingSafeEqual(Buffer.from(o.hash,'hex'),Buffer.from(mac(r.id,channel,code),'hex'))) return {verified:false};
 delete r.otp[channel]; r.stage=channel==='phone'?'PHONE_VERIFIED':'EMAIL_VERIFIED'; return {verified:true,stage:r.stage};
 }); },
 verifyIdentity(session) { return run(session,async r=>{
 if(r.stage!=='EMAIL_VERIFIED') fail();
 if((r.identityAttempts??0)>=3) fail(); r.identityAttempts=(r.identityAttempts??0)+1;
 if(!await identity.matches({name:r.name,cpf:r.cpf})) return {verified:false};
 r.stage='IDENTITY_VERIFIED'; return {verified:true,stage:r.stage};
 }); },
 startLiveness(session) { return run(session,async r=>{
 if(r.stage!=='IDENTITY_VERIFIED') fail();
 r.livenessId=await liveness.create(); r.stage='LIVENESS_PENDING'; return {sessionId:r.livenessId};
 }); },
 finishLiveness(session) { return run(session,async r=>{
 if(r.stage!=='LIVENESS_PENDING') fail();
 const result=await liveness.result(r.livenessId);
 if(!['SUCCEEDED','FAILED','EXPIRED'].includes(result.status)) return {status:result.status};
 r.livenessResult={status:result.status,confidence:result.confidence??null}; r.stage='LIVENESS_COMPLETED'; return r.livenessResult;
 }); }
 };
}

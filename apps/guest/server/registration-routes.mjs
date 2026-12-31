// Mount behind HTTPS on the same origin as the guest page.
// resolveSession must validate the opaque HttpOnly cookie server-side.
export function createRegistrationRoutes({engine, invitations, resolveSession, origin, residentOrigin=origin, resolveResident, rateLimit}) {
 if(typeof rateLimit!=='function'||typeof resolveSession!=='function'||!origin)throw Error('Missing route security dependencies');
 const reply=(status,data,headers={})=>new Response(JSON.stringify(data),{status,headers:{'Content-Type':'application/json','Cache-Control':'no-store','Referrer-Policy':'no-referrer',...headers}});
 return async function handle(request,context) {
  if(request.method!=='POST') return reply(405,{error:'method'});
  const pathname=new URL(request.url).pathname;
  if(!pathname.startsWith('/api/guest/'))return reply(404,{error:'route'});
  const path=pathname.slice('/api/guest/'.length);
  const residentAction=path==='invitations/create'||path==='invitations/revoke';
  if(request.headers.get('origin')!==(residentAction?residentOrigin:origin)) return reply(403,{error:'origin'});
  if(request.headers.get('content-type')?.split(';')[0].trim().toLowerCase()!=='application/json') return reply(415,{error:'content_type'});
  try {
   if(!await rateLimit({request,context})) return reply(429,{error:'rate_limit'});
   const reader=request.body?.getReader(); if(!reader)return reply(400,{error:'body'});
   const decoder=new TextDecoder(); let raw='',size=0;
   try { for(;;){const {done,value}=await reader.read();if(done)break;size+=value.byteLength;if(size>8192){await reader.cancel();return reply(413,{error:'size'});}raw+=decoder.decode(value,{stream:true});}raw+=decoder.decode(); } finally {reader.releaseLock();}
   const body=JSON.parse(raw); if(!body||typeof body!=='object'||Array.isArray(body))return reply(400,{error:'body'});
   if(residentAction){
    if(typeof resolveResident!=='function')return reply(503,{error:'registration_unavailable'});
    const principal=await resolveResident(request,context);
    if(!principal)return reply(401,{error:'unauthorized'});
    if(path==='invitations/revoke'){
      const revoked=await invitations.cancel({principal,invitationId:body.invitationId});
      return revoked?reply(200,{revoked:true,access_authorized:false}):reply(403,{error:'forbidden'});
    }
    const {tenantId,unitId,type,startsAt,endsAt,firstName,confirmed}=body;
    const result=await invitations.create({principal,tenantId,unitId,type,startsAt,endsAt,firstName,confirmed});
    return reply(201,{...result,access_authorized:false});
   }
   if(path==='validate'){
    const r=await invitations.validate({invitationId:body.invitationId,token:body.token,requestContext:context});
    return reply(200,{valid:r?.valid===true,access_authorized:false});
   }
   if(path==='redeem'){
    const r=await invitations.redeem({invitationId:body.invitationId,token:body.token,captchaToken:body.captchaToken,requestContext:context});
    if(!r)return reply(403,{error:'invalid_invitation'});
    return reply(200,{expiresAt:r.expiresAt,access_authorized:false},{'Set-Cookie':r.cookie});
   }
   const session=await resolveSession(request);
   if(!session)return reply(401,{error:'session'});
   const actions={
    'register/email':()=>engine.registerEmail(session,{email:body.email}),
    'register':()=>engine.register(session,{name:body.name,cpf:body.cpf}),
    'otp/send':()=>engine.sendOTP(session,body.channel),
    'otp/verify':()=>engine.verifyOTP(session,body.channel,body.code),
    'identity/verify':()=>engine.verifyIdentity(session),
    'liveness/start':()=>engine.startLiveness(session),
    'liveness/finish':()=>engine.finishLiveness(session),
    'receipt':()=>engine.receipt(session)
   };
   if(!Object.hasOwn(actions,path))return reply(404,{error:'route'});
   return reply(200,await actions[path]());
  }catch(error){return reply(error instanceof SyntaxError||error?.safeToUnlock===true?400:503,{error:'registration_unavailable'});}
 };
}

// Mount behind HTTPS on the same origin as the guest page.
// resolveSession must validate the opaque HttpOnly cookie server-side.
export function createRegistrationRoutes({engine, invitations, resolveSession, origin, rateLimit}) {
 const reply=(status,data,headers={})=>new Response(JSON.stringify(data),{status,headers:{'Content-Type':'application/json','Cache-Control':'no-store',...headers}});
 return async function handle(request,context) {
  if(request.method!=='POST') return reply(405,{error:'method'});
  if(request.headers.get('origin')!==origin) return reply(403,{error:'origin'});
  if(!request.headers.get('content-type')?.startsWith('application/json')) return reply(415,{error:'content_type'});
  try {
   if(!await rateLimit({request,context})) return reply(429,{error:'rate_limit'});
   const reader=request.body?.getReader(); if(!reader)return reply(400,{error:'body'});
   const decoder=new TextDecoder(); let raw='',size=0;
   try { for(;;){const {done,value}=await reader.read();if(done)break;size+=value.byteLength;if(size>8192){await reader.cancel();return reply(413,{error:'size'});}raw+=decoder.decode(value,{stream:true});}raw+=decoder.decode(); } finally {reader.releaseLock();}
   const body=JSON.parse(raw); if(!body||typeof body!=='object'||Array.isArray(body))return reply(400,{error:'body'});
   const path=new URL(request.url).pathname.replace(/^\/api\/guest\//,'');
   if(path==='validate'){
    const r=await invitations.validate({invitationId:body.invitationId,token:body.token,requestContext:context});
    return reply(200,{valid:r?.valid===true,access_authorized:false});
   }
   if(path==='redeem'){
    const r=await invitations.redeem({...body,requestContext:context});
    if(!r)return reply(403,{error:'invalid_invitation'});
    if(typeof r.cookie!=='string'||!r.cookie.includes('HttpOnly')||!r.cookie.includes('Secure')||!r.cookie.includes('SameSite=')) return reply(503,{error:'session_cookie_unavailable'});
    return reply(200,{expiresAt:r.expiresAt,access_authorized:false},{'Set-Cookie':r.cookie});
   }
   const allowedPaths=new Set(['register','otp/send','otp/verify','identity/verify','liveness/start','liveness/finish']);
   if(!allowedPaths.has(path))return reply(404,{error:'route'});
   const session=await resolveSession(request);
   if(!session)return reply(401,{error:'session'});
   const actions={
    'register':()=>engine.register(session,body),
    'otp/send':()=>engine.sendOTP(session,body.channel),
    'otp/verify':()=>engine.verifyOTP(session,body.channel,body.code),
    'identity/verify':()=>engine.verifyIdentity(session),
    'liveness/start':()=>engine.startLiveness(session),
    'liveness/finish':()=>engine.finishLiveness(session)
   };
   if(!Object.hasOwn(actions,path))return reply(404,{error:'route'});
   return reply(200,await actions[path]());
  }catch(error){return reply(error instanceof SyntaxError||error?.safeToUnlock===true?400:503,{error:'registration_unavailable'});}
 };
}

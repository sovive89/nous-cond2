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
   const raw=await request.text(); if(raw.length>8192)return reply(413,{error:'size'});
   const body=JSON.parse(raw);
   const path=new URL(request.url).pathname.replace(/^\/api\/guest\//,'');
   if(path==='redeem'){
    const r=await invitations.redeem({...body,requestContext:context});
    if(!r)return reply(403,{error:'invalid_invitation'});
    return reply(200,{expiresAt:r.expiresAt},{'Set-Cookie':r.cookie});
   }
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
  }catch{return reply(400,{error:'registration_unavailable'});}
 };
}

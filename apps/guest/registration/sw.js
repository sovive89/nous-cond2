// Never cache visitor information, invitation tokens or API responses.
self.addEventListener('install',()=>self.skipWaiting());
self.addEventListener('activate',event=>event.waitUntil(self.clients.claim()));
self.addEventListener('fetch',event=>{if(event.request.method==='GET'&&event.request.mode==='navigate')event.respondWith(fetch(event.request).catch(()=>new Response('Sem conexão. Reconecte para continuar o cadastro.',{status:503,headers:{'Content-Type':'text/plain; charset=utf-8'}})));});
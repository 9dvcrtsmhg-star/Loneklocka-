const prefix='lk-live-'+self.registration.scope+'-',cache=prefix+'4.15';
self.addEventListener('install',event=>event.waitUntil((async()=>{
 const c=await caches.open(cache);
 await c.addAll(['./','./index.html','./app.js?v=415','./manifest.json','./icon.png','./icon512.png'].map(url=>new Request(new URL(url,self.registration.scope),{cache:'reload'})));
 await self.skipWaiting();
})()));
self.addEventListener('activate',event=>event.waitUntil((async()=>{
 for(let name of await caches.keys())if((name.startsWith(prefix)&&name!==cache)||name==='loneklocka-1')await caches.delete(name);
 await self.clients.claim();
})()));
self.addEventListener('fetch',event=>{
 let r=event.request;
 if(r.method!=='GET'||!r.url.startsWith(self.registration.scope))return;
 event.respondWith((async()=>{
 let c=await caches.open(cache);
 if(r.mode==='navigate'){
 try{let res=await fetch(r);if(res.ok)return res}catch{}
 return c.match('./index.html')
 }
 return await c.match(r)||fetch(r);
 })())
});

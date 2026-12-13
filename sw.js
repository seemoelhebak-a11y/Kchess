/* Kchess service worker: precache shell, network-first fetch with cache fallback */
const CACHE='kchess-v1';
const SHELL=['./','./index.html','./manifest.json','./icon.png'];
const EXTRA=['https://cdn.tailwindcss.com'];
self.addEventListener('install',e=>{
  e.waitUntil((async()=>{
    const c=await caches.open(CACHE);
    await Promise.all(SHELL.map(u=>c.add(u).catch(()=>{})));
    await Promise.all(EXTRA.map(u=>fetch(u,{mode:'no-cors'}).then(r=>c.put(u,r)).catch(()=>{})));
    self.skipWaiting();
  })());
});
self.addEventListener('activate',e=>{
  e.waitUntil((async()=>{
    for(const k of await caches.keys())if(k!==CACHE)await caches.delete(k);
    await self.clients.claim();
  })());
});
const NOCACHE=/(^|\.)lichess\.(org|ovh)$/;
self.addEventListener('fetch',e=>{
  const req=e.request,url=new URL(req.url);
  if(req.method!=='GET'||!/^https?:$/.test(url.protocol)||NOCACHE.test(url.hostname))return;
  e.respondWith((async()=>{
    const c=await caches.open(CACHE);
    try{
      const res=await fetch(req);
      if(res&&(res.ok||res.type==='opaque'))c.put(req,res.clone()).catch(()=>{});
      return res;
    }catch(err){
      const hit=await c.match(req,{ignoreSearch:true});
      if(hit)return hit;
      if(req.mode==='navigate'){const i=await c.match('./index.html')||await c.match('./');if(i)return i}
      return new Response('Offline',{status:503,statusText:'Offline'});
    }
  })());
});

/* TrainApp service worker — version: 3788d91a61 */
const VERSION='3788d91a61';
const APP_CACHE='trainapp-app-'+VERSION;
const IMG_CACHE='trainapp-img-v1';
const CORE=['./','index.html','manifest.webmanifest','icon-192.png','icon-512.png','apple-touch-icon.png'];
self.addEventListener('install',e=>{
  e.waitUntil(caches.open(APP_CACHE).then(c=>Promise.all(CORE.map(u=>c.add(new Request(u,{cache:'reload'}))))).then(()=>self.skipWaiting()));
});
self.addEventListener('activate',e=>{
  e.waitUntil(caches.keys().then(ks=>Promise.all(ks.filter(k=>k.startsWith('trainapp-app-')&&k!==APP_CACHE).map(k=>caches.delete(k)))).then(()=>self.clients.claim()));
});
async function trim(cache,max){const ks=await cache.keys();if(ks.length>max){for(let i=0;i<ks.length-max;i++)await cache.delete(ks[i]);}}
self.addEventListener('fetch',e=>{
  const req=e.request;
  if(req.method!=='GET')return;
  const url=new URL(req.url);
  // Animations des exercices (CDN) : cache d'abord, puis réseau, et on garde pour le hors-ligne
  if(url.hostname==='cdn.jsdelivr.net'){
    e.respondWith(caches.open(IMG_CACHE).then(async c=>{
      const hit=await c.match(req);if(hit)return hit;
      try{const r=await fetch(req);if(r&&(r.ok||r.type==='opaque')){c.put(req,r.clone());trim(c,600);}return r;}
      catch(err){return new Response('',{status:504});}
    }));
    return;
  }
  // Fichiers de l'appli : cache d'abord, réseau en secours
  if(url.origin===location.origin){
    e.respondWith(caches.open(APP_CACHE).then(async c=>{
      const hit=await c.match(req,{ignoreSearch:true})||(req.mode==='navigate'?await c.match('index.html'):null);
      if(hit)return hit;
      try{return await fetch(req);}catch(err){return new Response('Hors ligne',{status:503});}
    }));
  }
  // Supabase et le reste : réseau uniquement (pas d'interception)
});

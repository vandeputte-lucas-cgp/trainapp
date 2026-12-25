/* TrainApp service worker — version: a8093a9fef */
const VERSION='a8093a9fef';
const APP_CACHE='trainapp-app-'+VERSION;
const IMG_CACHE='trainapp-img-v1';
const CORE=['./','index.html','manifest.webmanifest','icon-192.png','icon-512.png','apple-touch-icon.png'];
const GIFS=["0251", "0257", "0276", "0289", "0290", "0292", "0293", "0294", "0295", "0296", "0297", "0298", "0299", "0300", "0301", "0302", "0303", "0304", "0305", "0306", "0307", "0308", "0309", "0310", "0313", "0334", "0361", "0391", "0472", "0499", "0518", "0520", "0521", "0523", "0528", "0529", "0533", "0534", "0535", "0536", "0538", "0541", "0542", "0548", "0549", "0550", "0551", "0552", "0553", "0554", "0613", "0630", "0631", "0643", "0652", "0659", "0662", "0664", "0669", "0690", "0710", "0721", "0794", "1160", "1167", "1271", "1326", "1346", "1362", "1363", "1365", "1366", "1368", "1373", "1374", "1377", "1403", "1405", "1418", "1422", "1424", "1428", "1437", "1459", "1460", "1471", "1494", "1511", "1512", "1576", "1585", "1587", "1604", "1653", "1654", "1678", "1685", "1686", "1688", "1742", "1760", "1761", "1774", "2137", "2329", "2567", "2571", "2808", "3013", "3119", "3132", "3221", "3222", "3239", "3360", "3433", "3470", "3544", "3561", "3636", "3639", "3663", "3665", "3671", "3672", "3769", "y01", "y02", "y03", "y04", "y05", "y06", "y07", "y08", "y09", "y10", "y11", "y12", "y13"];
self.addEventListener('install',e=>{
  e.waitUntil(caches.open(APP_CACHE).then(c=>Promise.all(CORE.map(u=>c.add(new Request(u,{cache:'reload'}))))).then(()=>self.skipWaiting()));
  // Animations intégrées : préchargées en arrière-plan pour le hors-ligne (sans bloquer l'installation)
  caches.open(IMG_CACHE).then(async c=>{for(const g of GIFS){try{if(!(await c.match('gifs/'+g+'.gif')))await c.add('gifs/'+g+'.gif');}catch(err){}}});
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
  // Animations locales : cache d'abord, puis réseau, et on garde
  if(url.origin===location.origin&&/\/gifs\/[^/]+\.gif$/.test(url.pathname)){
    e.respondWith(caches.open(IMG_CACHE).then(async c=>{
      const hit=await c.match(req);if(hit)return hit;
      try{const r=await fetch(req);if(r&&r.ok)c.put(req,r.clone());return r;}catch(err){return new Response('',{status:504});}
    }));
    return;
  }
  // Page principale : réseau d'abord (4 s max) pour avoir la dernière version, cache en secours hors-ligne
  if(url.origin===location.origin&&(req.mode==='navigate'||/\/(index\.html)?$/.test(url.pathname))){
    e.respondWith((async()=>{
      const c=await caches.open(APP_CACHE);
      try{
        const ctl=new AbortController();const to=setTimeout(()=>ctl.abort(),4000);
        const r=await fetch(req,{signal:ctl.signal,cache:'no-cache'});clearTimeout(to);
        if(r&&r.ok){c.put('index.html',r.clone());return r;}
      }catch(err){}
      return (await c.match('index.html'))||(await c.match('./'))||new Response('Hors ligne',{status:503});
    })());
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

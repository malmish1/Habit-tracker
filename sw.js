const CACHE='rytm-v17';
const ASSETS=['./','./index.html','./styles.css','./planner.css','./storage.js','./stats.js','./app.js','./manifest.webmanifest','./icons/icon.svg'];
const appAssets=new Set(ASSETS.map(path=>new URL(path,self.registration.scope).href));
self.addEventListener('install',event=>event.waitUntil((async()=>{
  const cache=await caches.open(CACHE);
  await cache.addAll(ASSETS.map(path=>new Request(new URL(path,self.registration.scope),{cache:'reload'})));
  await self.skipWaiting();
})()));
self.addEventListener('activate',event=>event.waitUntil((async()=>{
  const old=(await caches.keys()).filter(key=>/^rytm-v\d+$/.test(key)&&key!==CACHE);
  await self.clients.claim();
  await Promise.all(old.map(key=>caches.delete(key)));
})()));
self.addEventListener('fetch',event=>{
  const request=event.request,url=new URL(request.url);
  if(request.method!=='GET'||!url.href.startsWith(self.registration.scope))return;
  url.search='';url.hash='';
  const navigation=request.mode==='navigate';
  if(!navigation&&!appAssets.has(url.href))return;
  event.respondWith((async()=>{
    const cache=await caches.open(CACHE);
    try{
      const response=await fetch(request,{cache:'reload'});
      if(response.ok)await cache.put(url.href,response.clone());
      if(response.ok||!navigation||response.status<500)return response;
    }catch(error){
      if(!navigation)return (await cache.match(url.href))||Response.error();
    }
    return (await cache.match(url.href))||(await cache.match(new URL('./index.html',self.registration.scope)))||Response.error();
  })());
});

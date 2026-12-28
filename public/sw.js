const CACHE = 'work-to-income-v2-estimate';
const BASE = new URL(self.registration.scope).pathname;
self.addEventListener('install', event => {event.waitUntil(caches.open(CACHE).then(cache=>cache.add(BASE)));self.skipWaiting();});
self.addEventListener('activate', event => {event.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(key=>key.startsWith('work-to-income-')&&key!==CACHE).map(key=>caches.delete(key)))));self.clients.claim();});
self.addEventListener('fetch', event => {
 const url=new URL(event.request.url);
 if(event.request.method!=='GET'||url.origin!==self.location.origin||!url.pathname.startsWith(BASE))return;
 event.respondWith(fetch(event.request).then(response=>{
 if(response.ok){const copy=response.clone();event.waitUntil(caches.open(CACHE).then(cache=>cache.put(event.request,copy)));}
 return response;
 }).catch(async()=>await caches.match(event.request)||(event.request.mode==='navigate'?await caches.match(BASE):undefined)||Response.error()));
});

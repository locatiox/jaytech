// Nerika service worker: network-first for the site's own files, cached copy when offline.
const CACHE="nerika-auth-v1";
const SHELL=["./","index.html","auth.css","auth.js","shop.html","shop-gate.js","style.css","script.js","config.js","images/nerika-monogram.png","images/icon-192.png"];
self.addEventListener("install",e=>{e.waitUntil(caches.open(CACHE).then(c=>c.addAll(SHELL)).then(()=>self.skipWaiting()));});
self.addEventListener("activate",e=>{e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>x!==CACHE).map(x=>caches.delete(x)))).then(()=>self.clients.claim()));});
self.addEventListener("fetch",e=>{
  const r=e.request,u=new URL(r.url);
  if(r.method!=="GET"||u.origin!==location.origin||u.pathname.endsWith("admin.html")||u.pathname.endsWith("admin.js"))return; // Supabase + admin always go straight to the network
  e.respondWith(fetch(r).then(res=>{const copy=res.clone();caches.open(CACHE).then(c=>c.put(r,copy));return res;}).catch(()=>caches.match(r).then(m=>m||caches.match("index.html"))));
});

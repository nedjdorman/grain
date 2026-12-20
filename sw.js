const CACHE='grain-9e6b9a393cee',FONTS='grain-fonts';
const FILES=["index.html", "sample.jpg", "manifest.webmanifest", "icon-180.png", "icon-192.png", "icon-512.png"];
self.addEventListener('install',e=>{
 self.skipWaiting();
 e.waitUntil(caches.open(CACHE).then(c=>c.addAll(FILES.map(f=>new Request(f,{cache:'reload'})))));
});
self.addEventListener('activate',e=>e.waitUntil((async()=>{
 for(const k of await caches.keys())if(k.startsWith('grain-')&&k!==CACHE&&k!==FONTS)await caches.delete(k);
 await self.clients.claim();
})()));
// The page: newest version when online, the stored one when offline or slow.
async function page(){
 const cached=await (await caches.open(CACHE)).match('index.html');
 const net=fetch('index.html',{cache:'no-cache'}).then(r=>{if(!r.ok)throw new Error(r.status);return r});
 if(!cached)return net;
 net.catch(()=>{});
 const slow=new Promise(res=>setTimeout(()=>res(cached),3000));
 return Promise.race([net,slow]).catch(()=>cached);
}
async function font(req){
 const c=await caches.open(FONTS),hit=await c.match(req);
 if(hit)return hit;
 const r=await fetch(req);
 if(r.ok||r.type==='opaque')await c.put(req,r.clone());
 return r;
}
self.addEventListener('fetch',e=>{
 const u=new URL(e.request.url);
 if(e.request.method!=='GET')return;
 if(e.request.mode==='navigate')e.respondWith(page());
 else if(/^fonts\.(googleapis|gstatic)\.com$/.test(u.hostname))e.respondWith(font(e.request));
 else if(u.origin===location.origin)e.respondWith(caches.open(CACHE).then(c=>c.match(e.request)).then(r=>r||fetch(e.request)));
});

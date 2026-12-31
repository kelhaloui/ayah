const version='little-ayah-tv-190-phonics';
const base = self.registration.scope;
const start = new URL('./',base).href;
const exact = ['./', 'phonics-190.js', 'manifest.webmanifest', 'icon-192.png','icon-512.png'].map(p=>new URL(p,base).href);
self.addEventListener('install', e => e.waitUntil((async()=>{
  const cache = await caches.open(version);
  await cache.addAll(exact.map(url=>new Request(url,{cache:'reload'})));
  await self.skipWaiting();
})()));
self.addEventListener('activate', e => e.waitUntil((async()=>{
  for (const key of await caches.keys()) {
    if (key.startsWith('little-ayah-tv-') && key.indexOf('little-ayah-tv-app:') !== 0 && key !== version) await caches.delete(key);
  }
  await self.clients.claim();
})()));
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET') return;
  const link = new URL(e.request.url);
  link.search = '';
  const target = link.href === new URL('index.html',base).href ? start : link.href;
  if (!exact.includes(target)) return;
  e.respondWith((async()=>{
    const cache=await caches.open(version);
    if (target === start || target === new URL('phonics-190.js', base).href) {
      try {
        const response = await fetch(e.request);
        if (response.ok) {
          try { await cache.put(target, response.clone()); } catch (storageError) {}
          return response;
        }
      } catch (offline) {}
    }
    const saved=await cache.match(target);
    return saved || fetch(e.request);
  })());
});

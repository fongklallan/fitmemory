const CACHE = 'fitmemory-v2';
const LOCAL = ['./', 'index.html', 'manifest.webmanifest', 'icon-192.png', 'icon-512.png', 'apple-touch-icon.png'];
const REMOTE = [
  'https://cdn.tailwindcss.com/3.4.17',
  'https://unpkg.com/lucide@0.460.0/dist/umd/lucide.min.js',
  'https://cdn.jsdelivr.net/npm/chart.js@4.4.1/dist/chart.umd.min.js'
];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(async c => {
    await c.addAll(LOCAL);
    await Promise.all(REMOTE.map(u =>
      fetch(u, { mode: 'no-cors' }).then(r => c.put(u, r))));
  }).then(() => self.skipWaiting()));
});

self.addEventListener('activate', e => {
  e.waitUntil(caches.keys()
    .then(keys => Promise.all(keys.filter(k => k.startsWith('fitmemory-') && k !== CACHE).map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
});

// 本站檔案：先抓網路（更新立即生效），離線時用快取；CDN：先用快取
self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET' || new URL(req.url).hostname === 'api.github.com') return;
  const sameOrigin = new URL(req.url).origin === location.origin;
  const fromNet = () => fetch(req).then(res => {
    if (res.ok || res.type === 'opaque') {
      const copy = res.clone();
      caches.open(CACHE).then(c => c.put(req, copy));
    }
    return res;
  });
  e.respondWith(sameOrigin
    ? fromNet().catch(() => caches.match(req, { ignoreSearch: true }))
    : caches.match(req).then(hit => hit || fromNet()));
});

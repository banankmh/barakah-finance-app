
const CACHE = 'barakah-shell-v4-5';
const ASSETS = [
  './',
  './index.html',
  './style.css',
  './app.js',
  './supply-v4.js',
  './src/features/supply-orders/supply-edit-v42.js',
  './src/features/supply-orders/domain/concurrency.js',
  './src/features/supply-orders/domain/audit-diff.js',
  './src/features/supply-orders/supply-audit-v43.js',
  './src/features/supply-orders/domain/validation.js',
  './src/features/supply-orders/domain/profit.js',
  './src/features/supply-orders/domain/financial-summary.js',
  './src/features/supply-orders/financial-overview-v45.js',
  './manifest.webmanifest',
  './icon.svg'
];
self.addEventListener('install',e=>e.waitUntil(caches.open(CACHE).then(c=>c.addAll(ASSETS))));
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(k=>k!==CACHE).map(k=>caches.delete(k))))));
self.addEventListener('fetch',e=>{const u=new URL(e.request.url);if(u.origin!==location.origin||e.request.method!=='GET'||u.pathname.includes('/auth/')||u.pathname.includes('/rest/'))return;e.respondWith(fetch(e.request).then(r=>{if(r.ok)caches.open(CACHE).then(c=>c.put(e.request,r.clone()));return r}).catch(()=>caches.match(e.request)))});

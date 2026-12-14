
const CACHE = 'barakah-arabic-v491';
const ASSETS = [
  './',
  './index.html',
  './style.css',
  './src/features/ui/unified-navigation-v49.js',
  './src/features/ui/fixed-sidebar-v49.css',
  './src/features/ui/typography-v491.css',
  './app.js',
  './src/features/finance/reports-pagination-v48.js',
  './src/features/ui/simple-actions-v1.js',
  './src/features/ui/navigation-v1.js',
  './src/features/finance/banking-ui-v3.js',
  './src/features/finance/simple-home-v2.js',
  './src/features/finance/dashboard-review-v1.js',
  './src/features/finance/import-review.js',
  './supply-v4.js',
  './src/features/supply-orders/supply-edit-v42.js',
  './src/features/supply-orders/domain/concurrency.js',
  './src/features/supply-orders/domain/audit-diff.js',
  './src/features/supply-orders/supply-audit-v43.js',
  './src/features/supply-orders/domain/validation.js',
  './src/features/supply-orders/domain/profit.js',
  './src/features/finance/payment-link-validation.js',
  './src/features/finance/payment-link-v452.js',
  './src/features/supply-orders/domain/financial-summary.js',
  './src/features/supply-orders/domain/reconciliation.js',
  './src/features/supply-orders/financial-overview-v45.js',
  './manifest.webmanifest',
  './icon.svg'
];
self.addEventListener('install',e=>e.waitUntil(caches.open(CACHE).then(c=>c.addAll(ASSETS))));
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(k=>k!==CACHE).map(k=>caches.delete(k))))));
self.addEventListener('fetch',e=>{const u=new URL(e.request.url);if(u.origin!==location.origin||e.request.method!=='GET'||u.pathname.includes('/auth/')||u.pathname.includes('/rest/'))return;e.respondWith(fetch(e.request).then(r=>{if(r.ok)caches.open(CACHE).then(c=>c.put(e.request,r.clone()));return r}).catch(()=>caches.match(e.request)))});

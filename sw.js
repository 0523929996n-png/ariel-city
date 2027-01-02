// עבודה בלי רשת: קבצי המשחק מהרשת קודם (כדי לקבל עדכונים), ספריות וגופנים מהמטמון קודם
const CACHE = 'ariel-city-v17', CDN = ['www.gstatic.com', 'cdnjs.cloudflare.com', 'fonts.googleapis.com', 'fonts.gstatic.com'];
const ok = u => { const { origin, hostname } = new URL(u); return origin === location.origin || CDN.includes(hostname) };
self.addEventListener('install', e => e.waitUntil(caches.open(CACHE).then(c => c.addAll(['./', 'css/style.css', 'js/config.js', 'js/net.js', 'js/game.js', 'js/app.js', 'assets/splash.jpg', 'assets/icon-192.png', 'manifest.webmanifest'].map(u => new Request(u, { cache: 'reload' })))).then(() => skipWaiting())));
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(l => Promise.all(l.filter(k => k.startsWith('ariel-city-') && k !== CACHE).map(k => caches.delete(k)))).then(() => clients.claim())));
// הדף שולח את רשימת הקבצים שכבר נטענו לפני שה־worker התחיל לעבוד
self.addEventListener('message', e => { if (Array.isArray(e.data?.cache)) e.waitUntil(caches.open(CACHE).then(c => Promise.all(e.data.cache.filter(ok).map(async u => { if (!await c.match(u, { ignoreVary: true })) await c.add(u).catch(() => { }) })))) });
self.addEventListener('fetch', e => {
  const r = e.request; if (r.method !== 'GET' || !ok(r.url)) return;
  const net = async c => { const a = await (new URL(r.url).origin === location.origin ? fetch(r.url, { cache: 'no-cache' }) : fetch(r)); if (a.ok) await c.put(r, a.clone()); return a };
  e.respondWith(caches.open(CACHE).then(async c => {
    const hit = () => c.match(r, { ignoreVary: true });
    if (new URL(r.url).origin !== location.origin) return await hit() || net(c);
    try { return await net(c) } catch (x) { const h = await hit() || (r.mode === 'navigate' && await c.match('./')); if (h) return h; throw x }
  }));
});

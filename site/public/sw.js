// Keeps the public pages, the app shell and an offline page available.
// Pages go to the network first; the last good copy of the app is the offline fallback.
const CACHE = 'gauth-site-v2';
const SHELL = ['/offline.html', '/site/landing.css', '/site/theme.js', '/site/landing.js', '/site/icon.svg'];
self.addEventListener('install', (e) => e.waitUntil(caches.open(CACHE).then((c) => c.addAll(SHELL)).then(() => self.skipWaiting())));
self.addEventListener('activate', (e) => e.waitUntil(
  caches.keys().then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k)))).then(() => self.clients.claim())));
const put = (req, res) => { if (res.ok && res.type === 'basic') { const copy = res.clone(); caches.open(CACHE).then((c) => c.put(req, copy)); } return res; };
self.addEventListener('fetch', (e) => {
  const req = e.request;
  const url = new URL(req.url);
  if (req.method !== 'GET' || url.origin !== location.origin || url.pathname.startsWith('/api/')) return;
  if (req.mode === 'navigate') {
    const key = url.pathname;
    e.respondWith(fetch(req).then((res) => put(key, res))
      .catch(() => caches.match(key).then((hit) => hit || caches.match('/offline.html'))));
    return;
  }
  if (url.pathname.startsWith('/site/') || url.pathname.startsWith('/_next/static/')) {
    e.respondWith(caches.match(req).then((hit) => hit || fetch(req).then((res) => put(req, res))));
  }
});

/* «Подход» — офлайн-кеш. При каждом обновлении приложения меняйте VERSION. */
const VERSION = 'podhod-4.0.0';
const APP_JS = './app.js?v=d1d2abd05f'; // rewritten by tools/build.js
const ASSETS = [
  './',
  './index.html',
  APP_JS,
  './manifest.webmanifest',
  './icons/icon.svg',
  './icons/icon-192.png',
  './icons/icon-512.png',
  './icons/icon-maskable-512.png',
  './icons/apple-touch-icon.png',
  './fonts/oswald-cyrillic-wght-normal.woff2',
  './fonts/oswald-latin-wght-normal.woff2',
  './fonts/rubik-cyrillic-wght-normal.woff2',
  './fonts/rubik-latin-wght-normal.woff2',
  './fonts/martian-mono-cyrillic-wght-normal.woff2',
  './fonts/martian-mono-latin-wght-normal.woff2'
];
const MEDIA = ['./media/pullups.webm', './media/pullups.mp4'];
self.addEventListener('install', e => {
  e.waitUntil(caches.open(VERSION).then(async c => {
    await c.addAll(ASSETS.map(u => new Request(u, { cache:'reload' })));
    // A missing movie must not prevent the technique text/diagram or app from working offline.
    await Promise.allSettled(MEDIA.map(u => c.add(new Request(u, { cache:'reload' }))));
  }));
});
async function localMovie(req) {
  const c = await caches.open(VERSION), key = new Request(req.url);
  let res = await c.match(key);
  if (!res) {
    res = await fetch(key);
    if (!res.ok || res.status !== 200) return res;
    await c.put(key, res.clone()).catch(() => {});
  }
  const header = req.headers.get('Range');
  if (!header) return res;
  const bytes = await res.arrayBuffer(), size = bytes.byteLength, m = /^bytes=(\d*)-(\d*)$/i.exec(header);
  const headers = { 'Accept-Ranges':'bytes', 'Content-Type':res.headers.get('Content-Type') || (req.url.endsWith('.mp4') ? 'video/mp4' : 'video/webm') };
  if (!m || (!m[1] && !m[2])) return new Response(null, {status:416, headers:{...headers,'Content-Range':'bytes */'+size}});
  const start = m[1] ? Number(m[1]) : Math.max(0, size - Number(m[2]));
  const end = m[1] && m[2] ? Math.min(Number(m[2]), size - 1) : size - 1;
  if (!Number.isSafeInteger(start) || !Number.isSafeInteger(end) || start >= size || end < start)
    return new Response(null, {status:416, headers:{...headers,'Content-Range':'bytes */'+size}});
  return new Response(bytes.slice(start,end+1), {status:206, headers:{...headers,
    'Content-Range':'bytes '+start+'-'+end+'/'+size,'Content-Length':String(end-start+1)}})
}
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(k => k.startsWith('podhod-') && k !== VERSION).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener('message', e => { if (e.data === 'skip') self.skipWaiting(); });
self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin || !url.pathname.startsWith(new URL(self.registration.scope).pathname)) return;
  const ROOT = new URL('./', self.registration.scope).pathname;
  if (MEDIA.some(x => new URL(x, self.registration.scope).pathname === url.pathname)) {
    e.respondWith(localMovie(req));
    return;
  }
  if (req.mode === 'navigate' && (url.pathname === ROOT || url.pathname === ROOT + 'index.html')) { // other pages of the site (e.g. worker/) open as they are
    e.respondWith(caches.match('./index.html').then(r => r || fetch(req)));
    return;
  }
  e.respondWith(caches.match(req, { ignoreSearch: !url.pathname.endsWith('/app.js') }).then(r => r || fetch(req).then(res => {
    if (res && res.ok) { const copy = res.clone(); caches.open(VERSION).then(c => c.put(req, copy)); }
    return res;
  })));
});

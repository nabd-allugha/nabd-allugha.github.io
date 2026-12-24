/* sw.js — أوفلاين كامل: كل الصفحات والأصول متخزّنة، الصوت نت بس. نسخة 1890d38fb92e */
const V = "1890d38fb92e";
const CACHE = 'nabd-full-' + V;
importScripts('/assets/precache.js');
const P = (self.NABD_PRECACHE && self.NABD_PRECACHE.pages) || [];
const A = (self.NABD_PRECACHE && self.NABD_PRECACHE.assets) || [];
const AUDIO_RE = /\.(mp3|m4a|ogg|wav|aac|apk)$/i;

self.addEventListener('install', function (e) {
  e.waitUntil((async function () {
    const c = await caches.open(CACHE);
    const all = P.concat(A);
    /* دفعات: ٣٥ ملف في المرة عشان install ميفشلش على الشبكات البطيئة */
    for (let i = 0; i < all.length; i += 35) {
      const batch = all.slice(i, i + 35);
      await Promise.all(batch.map(function (u) {
        return c.add(new Request(u, { cache: 'reload' })).catch(function () {});
      }));
    }
    self.skipWaiting();
  })());
});

self.addEventListener('activate', function (e) {
  e.waitUntil((async function () {
    let ks = [];
    try { ks = await caches.keys(); } catch (err) {}
    const old = ks.filter(function (k) { return k !== CACHE; });
    await Promise.all(old.map(function (k) { return caches.delete(k); }));
    try { await self.clients.claim(); } catch (err) {}
    if (old.length) {
      try {
        const cs = await self.clients.matchAll({ type: 'window' });
        for (const cl of cs) { try { cl.navigate(cl.url); } catch (err) {} }
      } catch (err) {}
    }
  })());
});

function norm(u) {
  let p = u.pathname;
  if (p.endsWith('/index.html')) p = p.slice(0, -10);
  if (!p.endsWith('/') && !/\.[a-z0-9]+$/i.test(p)) p += '/';
  return p;
}

self.addEventListener('fetch', function (e) {
  const req = e.request;
  if (req.method !== 'GET') return;
  const u = new URL(req.url);
  if (u.origin !== self.location.origin) return;
  if (AUDIO_RE.test(u.pathname) || u.pathname.indexOf('/audio/') === 0) return; /* الصوت: نت بس */
  if (u.pathname === '/version.json' || u.pathname === '/sw.js') return;

  e.respondWith((async function () {
    const key = norm(u);
    const c = await caches.open(CACHE);
    let hit = await c.match(key).catch(function () { return null; });
    if (!hit) hit = await c.match(req, { ignoreSearch: true }).catch(function () { return null; });
    if (hit) return hit;
    try {
      const res = await fetch(req);
      if (res && res.status === 200 && res.type === 'basic') {
        try { await c.put(key, res.clone()); } catch (err) {}
      }
      return res;
    } catch (err) {
      if (req.mode === 'navigate') {
        const fb = (await c.match('/')) || (await c.match('/index.html'));
        if (fb) return fb;
      }
      return new Response('', { status: 504, statusText: 'offline' });
    }
  })());
});

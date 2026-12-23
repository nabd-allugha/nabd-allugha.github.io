/* مولّد وقت البناء — نسخة c299353d-6179c160-7d56a637-f70b4ad5-77f5e012 */
const V = "c299353d-6179c160-7d56a637-f70b4ad5-77f5e012";
const CACHE = 'nabd-' + V;
self.addEventListener('install', function () { self.skipWaiting(); });
self.addEventListener('activate', function (e) {
  e.waitUntil((async function () {
    var ks = [];
    try { ks = await caches.keys(); } catch (err) {}
    var old = ks.filter(function (k) { return k !== CACHE; });
    await Promise.all(old.map(function (k) { return caches.delete(k); }));
    try { await self.clients.claim(); } catch (err) {}
    /* ترقية من نسخة قديمة: نعيد تحميل النوافذ المفتوحة مرة واحدة عشان تاخد الجديد */
    if (old.length) {
      try {
        var cs = await self.clients.matchAll({ type: 'window' });
        for (var i = 0; i < cs.length; i++) { try { cs[i].navigate(cs[i].url); } catch (err) {} }
      } catch (err) {}
    }
  })());
});
self.addEventListener('fetch', function (e) {
  var req = e.request;
  if (req.method !== 'GET') return;
  var u = new URL(req.url);
  if (u.origin !== self.location.origin) return;
  if (u.pathname === '/version.json') {
    e.respondWith(fetch(req, { cache: 'no-store' }).catch(function () { return new Response('{}', { headers: { 'content-type': 'application/json' } }); }));
    return;
  }
  if (req.mode === 'navigate') {
    e.respondWith((async function () {
      try {
        var res = await fetch(req, { cache: 'reload' });
        try { var c = await caches.open(CACHE); await c.put('/', res.clone()); } catch (err) {}
        return res;
      } catch (err) {
        try {
          var c2 = await caches.open(CACHE);
          var hit = (await c2.match(req)) || (await c2.match('/'));
          if (hit) return hit;
        } catch (err2) {}
        return new Response('', { status: 504, statusText: 'offline' });
      }
    })());
    return;
  }
  if (u.pathname.indexOf('/assets/') === 0) {
    e.respondWith((async function () {
      try {
        var c = await caches.open(CACHE);
        var hit = await c.match(req);
        if (hit) return hit;
        var res = await fetch(req);
        try { await c.put(req, res.clone()); } catch (err) {}
        return res;
      } catch (err) { return fetch(req); }
    })());
  }
});

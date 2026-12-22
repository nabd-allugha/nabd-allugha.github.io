/* ملف بيولّد مع البناء: بيلغي نفسه ويمسح كل الكاش عند أي متصفح لسه محتفظ بالنسخة القديمة. */
const VERSION = "61f18058-5b9ac4fb-0ae633b7-eac63730";
self.addEventListener('install', function () { self.skipWaiting(); });
self.addEventListener('activate', function (e) {
  e.waitUntil((async function () {
    try {
      const ks = await caches.keys();
      await Promise.all(ks.map(function (k) { return caches.delete(k); }));
    } catch (err) {}
    try { await self.registration.unregister(); } catch (err) {}
  })());
});
self.addEventListener('fetch', function (e) {
  e.respondWith(fetch(e.request).catch(function () { return new Response('', { status: 504 }); }));
});

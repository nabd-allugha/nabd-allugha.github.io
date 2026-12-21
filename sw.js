const VERSION = "v765";
var ASSETS = [
  './',
  'index.html',
  'assets/style.min.css',
  'assets/data-core.min.js',
  'assets/quiz.min.js',
  'assets/cert.min.js',
  'assets/progress.min.js',
  'assets/sound.min.js',
  'assets/app.min.js',
  'manifest.webmanifest',
  'icons/icon-192.png',
  'icons/icon-512.png',
  'assets/fonts/NotoKufiArabic-Regular.woff2',
  'assets/fonts/NotoKufiArabic-Bold.woff2',
  'assets/fonts/NotoNaskhArabic-Regular.woff2',
  'assets/fonts/NotoNaskhArabic-Bold.woff2'
];

self.addEventListener('install', function (e) {
  e.waitUntil(
    caches.open(CACHE)
      .then(function (c) { return c.addAll(ASSETS); })
      .then(function () { return self.skipWaiting(); })
  );
});

self.addEventListener('activate', function (e) {
  e.waitUntil(
    caches.keys().then(function (keys) {
      return Promise.all(keys.filter(function (k) { return k !== CACHE; }).map(function (k) { return caches.delete(k); }));
    }).then(function () { return self.clients.claim(); })
  );
});

/* الشبكة الأول وبعدين الكاش: أي تعديل في الموقع بيوصل فورًا، ولو مفيش نت بيرجع للنسخة المحفوظة */
self.addEventListener('fetch', function (e) {
  var req = e.request;
  if (req.method !== 'GET') return;
  var url;
  try { url = new URL(req.url); } catch (err) { return; }
  if (url.origin !== location.origin) return;

  e.respondWith(
    fetch(req).then(function (res) {
      if (res && res.ok) {
        var copy = res.clone();
        caches.open(CACHE).then(function (c) { c.put(req, copy); });
      }
      return res;
    }).catch(function () {
      return caches.match(req).then(function (hit) {
        if (hit) return hit;
        if (req.mode === 'navigate') return caches.match('/index.html');
        return new Response('', { status: 504, statusText: 'offline' });
      });
    })
  );
});

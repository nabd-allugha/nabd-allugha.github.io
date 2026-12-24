/* sw.js — أوفلاين كامل: كل الصفحات والأصول متخزّنة، الصوت نت بس. نسخة 9878a6e93e9c */
const V = "9878a6e93e9c";
const CACHE = 'nabd-full-' + V;
importScripts('/assets/precache.js');
const P = (self.NABD_PRECACHE && self.NABD_PRECACHE.pages) || [];
const A = (self.NABD_PRECACHE && self.NABD_PRECACHE.assets) || [];
const AUDIO_RE = /\.(mp3|m4a|ogg|wav|aac|apk)$/i;

/* install خفيف (الأساسيات بس) → تفعيل فوري → تنزيل باقي المحتوى في الخلفية */
const CONC = 7;
const state = { done: 0, total: 0, ready: false, started: false };
const CORE_PAGES = ['/', '/araa/', '/notes/', '/games/', '/athkar/', '/me/', '/about/', '/contact/'];
const HEAVY = function (u) { return u.indexOf('/assets/d/') === 0; };
const CORE_ASSETS = A.filter(function (u) { return !HEAVY(u) && !/quiz.min.js/.test(u); });

function report() {
  self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then(function (cs) {
    for (var i = 0; i < cs.length; i++) { try { cs[i].postMessage({ nabd: 'precache', done: state.done, total: state.total, ready: state.ready, v: V }); } catch (e) {} }
  }).catch(function () {});
}

async function cacheCore() {
  const c = await caches.open(CACHE);
  const list = CORE_PAGES.concat(CORE_ASSETS);
  for (const u of list) {
    try { const r = await fetch(new Request(u, { cache: 'reload' })); if (r && r.ok) await c.put(u, r.clone()); } catch (e) {}
  }
}

async function downloadAll() {
  const c = await caches.open(CACHE);
  const all = P.concat(A);
  state.total = all.length;
  const todo = [];
  for (const u of all) {
    let have = null;
    try { have = await c.match(u); } catch (e) {}
    if (have) state.done++; else todo.push(u);
  }
  report();
  let i = 0;
  async function worker() {
    while (i < todo.length) {
      const u = todo[i++];
      for (let t = 0; t < 3; t++) {
        try {
          const r = await fetch(new Request(u, { cache: 'reload' }));
          if (r && r.ok) { try { await c.put(u, r.clone()); } catch (e) {} }
          break;
        } catch (err) { await new Promise(function (res) { setTimeout(res, 350 * (t + 1)); }); }
      }
      state.done++;
      if (state.done % 5 === 0 || state.done >= state.total) report();
    }
  }
  const ws = [];
  for (let k = 0; k < CONC; k++) ws.push(worker());
  await Promise.all(ws);
  state.ready = true;
  report();
}

function kick() {
  if (state.started) return;
  state.started = true;
  try { downloadAll().catch(function () { state.started = false; }); } catch (e) { state.started = false; }
}

self.addEventListener('message', function (e) {
  if (e.data && e.data.nabd === 'status' && e.source) {
    try { e.source.postMessage({ nabd: 'precache', done: state.done, total: state.total, ready: state.ready, v: V }); } catch (err) {}
    kick();
  }
});

self.addEventListener('install', function (e) {
  e.waitUntil((async function () {
    try { await cacheCore(); } catch (err) {}
    await self.skipWaiting();
  })());
});

self.addEventListener('activate', function (e) {
  e.waitUntil((async function () {
    let ks = [];
    try { ks = await caches.keys(); } catch (err) {}
    const old = ks.filter(function (k) { return k !== CACHE; });
    await Promise.all(old.map(function (k) { return caches.delete(k); }));
    try { await self.clients.claim(); } catch (err) {}
    /* أي رد متخزّن مش 200 (زي 404 قديم) يتشال */
    try {
      const c = await caches.open(CACHE);
      const kk = await c.keys();
      for (const rq of kk) { try { const r = await c.match(rq); if (!r || r.status !== 200) await c.delete(rq); } catch (err) {} }
    } catch (err) {}
    if (old.length) {
      try {
        const cs = await self.clients.matchAll({ type: 'window' });
        for (const cl of cs) { try { cl.navigate(cl.url); } catch (err) {} }
      } catch (err) {}
    }
    setTimeout(kick, 300);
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

  /* التنقّل: الشبكة الأول (بلا كاش) والكاش احتياطي وقت الأوفلاين بس — عشان أي 404 قديم متخزّن مايتخدمش */
  if (req.mode === 'navigate') {
    e.respondWith((async function () {
      try {
        const res = await fetch(new Request(req.url, { cache: 'no-store', credentials: 'same-origin' }));
        if (res && res.status === 200) { try { const c = await caches.open(CACHE); await c.put(norm(u), res.clone()); } catch (err) {} }
        return res;
      } catch (err) {
        try {
          const c = await caches.open(CACHE);
          const hit = (await c.match(norm(u))) || (await c.match(req, { ignoreSearch: true })) || (await c.match('/'));
          if (hit) return hit;
        } catch (err2) {}
        return new Response('', { status: 504, statusText: 'offline' });
      }
    })());
    return;
  }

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

/* sw.js — أوفلاين كامل: كل الصفحات والأصول متخزّنة، الصوت نت بس. نسخة 4c3b95f7d32d */
const V = "4c3b95f7d32d";
const CACHE = 'nabd-full-' + V;
importScripts('/assets/precache.js?v=' + V);
const P0 = (self.NABD_PRECACHE && self.NABD_PRECACHE.pages) || [];
const A0 = (self.NABD_PRECACHE && self.NABD_PRECACHE.assets) || [];
const norm1 = function (x) { return (typeof x === 'string') ? { u: x, r: '' } : x; };
const P = P0.map(norm1), A = A0.map(norm1);
const REV = {};
P.concat(A).forEach(function (e) { REV[e.u] = e.r; });
function withRev(u, res) {
  var r = REV[u];
  if (!r) return res;
  return res.blob().then(function (b) {
    return new Response(b, { status: 200, statusText: 'OK',
      headers: { 'content-type': res.headers.get('content-type') || 'text/html; charset=utf-8', 'x-rev': r } });
  }).catch(function () { return res; });
}
const AUDIO_RE = /\.(mp3|m4a|ogg|wav|aac|apk)$/i;

/* install خفيف (الأساسيات بس) → تفعيل فوري → تنزيل باقي المحتوى في الخلفية */
const CONC = 2;
const state = { done: 0, total: 0, ready: false, started: false, bytes: 0, redl: [] };
/* التنزيل بيقف لما يكون فيه تنقّل أو استخدام — صفحة المستخدم دايمًا الأولوية */
let quietUntil = 0;
function hold(ms) { quietUntil = Math.max(quietUntil, Date.now() + (ms || 5000)); }
const CORE_PAGES = ['/', '/araa/', '/notes/', '/games/', '/athkar/', '/me/', '/about/', '/contact/'];
const HEAVY = function (u) { return u.indexOf('/assets/d/') === 0 || u.indexOf('/assets/q/') === 0; };
/* فهرس البحث كبير (حوالي ١٫٢ ميجا) — مش في التنزيل الأول، بيتخزّن في الخلفية بعد كده */
const CORE_ASSETS = A.filter(function (e) { return !HEAVY(e.u) && !/quiz.min.js/.test(e.u) && e.u !== '/assets/search-index.min.js'; }).map(function (e) { return e.u; });

function report() {
  self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then(function (cs) {
    for (var i = 0; i < cs.length; i++) { try { cs[i].postMessage({ nabd: 'precache', done: state.done, total: state.total, ready: state.ready, v: V, bytes: state.bytes, redl: state.redl }); } catch (e) {} }
  }).catch(function () {});
}

async function cacheCore() {
  const c = await caches.open(CACHE);
  const list = CORE_PAGES.concat(CORE_ASSETS);
  for (const u of list) {
    try {
      const have = await c.match(u);
      /* نفس منطق البصمة: الأساسيات اللي متغيّرتش مش بتتنزّل تاني */
      if (have && (!REV[u] || have.headers.get('x-rev') === REV[u])) continue;
      const r = await fetch(new Request(u, { cache: 'reload' }));
      if (r && r.ok) { const rr = await withRev(u, r.clone()); await c.put(u, rr); }
    } catch (e) {}
  }
}

async function downloadAll() {
  const c = await caches.open(CACHE);
  const all = P.concat(A);
  state.total = all.length;
  const todo = [];
  for (const e of all) {
    let have = null;
    try { have = await c.match(e.u); } catch (e2) {}
    if (have && (!e.r || have.headers.get('x-rev') === e.r)) { state.done++; }
    else todo.push(e);
  }
  report();
  let i = 0;
  async function worker() {
    while (i < todo.length) {
      const e = todo[i++], u = e.u;
      for (let t = 0; t < 3; t++) {
        try {
          const r = await fetch(new Request(u, { cache: 'reload' }));
          if (r && r.ok) {
            try { const b = await r.clone().arrayBuffer(); state.bytes += b.byteLength; if (state.redl.length < 200) state.redl.push(u); } catch (e3) {}
            try { const res2 = await withRev(u, r.clone()); await c.put(u, res2); } catch (e4) { try { await c.put(u, r.clone()); } catch (e5) {} }
          }
          break;
        } catch (err) { await new Promise(function (res) { setTimeout(res, 350 * (t + 1)); }); }
      }
      state.done++;
      if (state.done % 5 === 0 || state.done >= state.total) report();
      /* فاصل صغير بين الملفات، ووقفة كاملة لو المستخدم بيتنقّل أو بيقرأ */
      await new Promise(function (res) { setTimeout(res, 120); });
      while (Date.now() < quietUntil) { await new Promise(function (res) { setTimeout(res, 400); }); }
    }
  }
  const ws = [];
  for (let k = 0; k < CONC; k++) ws.push(worker());
  await Promise.all(ws);
  state.ready = true;
  report();
}

/* التنزيل بيرجع promise — بنعلّقه على waitUntil عشان المتصفح ما يقفلش الـSW
   في نص التنزيل (ده اللي كان بيوقف التجهيز عند ~٣٦٩ ملف). */
let downloading = null;
function kick() {
  if (state.started) return downloading || Promise.resolve();
  state.started = true;
  try {
    downloading = downloadAll().catch(function () { state.started = false; }).then(function () { downloading = null; });
  } catch (e) { state.started = false; downloading = null; }
  return downloading || Promise.resolve();
}

let idleTimer = null;
self.addEventListener('message', function (e) {
  if (e.data && e.data.nabd === 'kick') { try { e.waitUntil(kick()); } catch (err) { kick(); } return; }
  if (e.data && e.data.nabd === 'status' && e.source) {
    try { e.source.postMessage({ nabd: 'precache', done: state.done, total: state.total, ready: state.ready, v: V, bytes: state.bytes, redl: state.redl }); } catch (err) {}
    /* مش بننزّل فورًا: بنستنى ١٢ ثانية بعد فتح الصفحة عشان ما نزاحمش الاستخدام */
    if (!state.started && !idleTimer) idleTimer = setTimeout(function () { idleTimer = null; kick(); }, 12000);
    try { e.waitUntil(kick()); } catch (err2) {}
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
    setTimeout(kick, 12000);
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
  /* أي طلب من الصفحة = المستخدم بيستخدم التطبيق: نوقف التنزيل الخلفي شوية */
  hold(req.mode === 'navigate' ? 6000 : 2500);
  const u = new URL(req.url);
  if (u.origin !== self.location.origin) return;
  if (AUDIO_RE.test(u.pathname) || u.pathname.indexOf('/audio/') === 0) return; /* الصوت: نت بس */
  if (u.pathname === '/version.json' || u.pathname === '/sw.js') return;

  /* التنقّل: الشبكة الأول (بلا كاش) والكاش احتياطي وقت الأوفلاين بس — عشان أي 404 قديم متخزّن مايتخدمش */
  if (req.mode === 'navigate') {
    e.respondWith((async function () {
      try {
        const res = await fetch(new Request(req.url, { cache: 'no-store', credentials: 'same-origin' }));
        if (res && res.status === 200) { try { const c = await caches.open(CACHE); const k = norm(u); const rr = await withRev(k, res.clone()); await c.put(k, rr); } catch (err) {} }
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
    /* مفتاح الكاش بيشمل ?v= عشان أي نسخة جديدة تبقى مفتاح جديد ومتخدمش رد قديم */
    const key = norm(u) + (u.search || '');
    const c = await caches.open(CACHE);
    let hit = await c.match(key).catch(function () { return null; });
    if (!hit) hit = await c.match(req).catch(function () { return null; });
    if (hit) return hit;
    try {
      const res = await fetch(req);
      if (res && res.status === 200 && res.type === 'basic') {
        try { const rr = await withRev(key, res.clone()); await c.put(key, rr); } catch (err) {}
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

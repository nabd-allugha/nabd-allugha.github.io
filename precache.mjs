/* يبني قائمة الـprecache + sw.js — يتشغّل في آخر البناء بعد ما كل الصفحات تتولّد */
import fs from 'fs';
import path from 'path';
import crypto from 'crypto';

const SKIP_DIRS = new Set(['_work', 'audio', 'node_modules', '.git', '.wrangler', '.netlify', 'icons-old', 'ota']);
const isAudio = (p) => /\.(mp3|m4a|ogg|wav|aac|apk)$/i.test(p) || p.startsWith('/audio/');
const pages = [];
const assets = [];

function walk(dir, urlBase) {
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, e.name);
    const url = urlBase + '/' + e.name;
    if (e.isDirectory()) {
      if (SKIP_DIRS.has(e.name)) continue;
      if (e.name === 'assets' || e.name === 'icons') { collect(full, url); continue; }
      walk(full, url);
    } else if (e.name === 'index.html') {
      pages.push(urlBase + '/');
    }
  }
}
function collect(dir, urlBase) {
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, e.name);
    const url = urlBase + '/' + e.name;
    if (e.isDirectory()) { collect(full, url); continue; }
    if (isAudio(url)) continue;
    if (/\.(py|mjs|map|orig|md)$/i.test(e.name)) continue;
    if (/\.js$/i.test(e.name) && !/\.min\.js$/i.test(e.name)) continue; /* المصدر مش لازم — الصفحات بتحمّل المضغوط */
    if (urlBase === '/assets/cert') continue; /* صور الشهادات للتحميل بس */
    if (/\.(jpg|jpeg|ttf)$/i.test(e.name)) continue; /* صور الخلفية والخطوط القديمة (فيه woff2) */
    assets.push(url);
  }
}
walk('.', '');
collect('assets', '/assets');
for (const f of fs.readdirSync('icons')) if (!isAudio(f)) assets.push('/icons/' + f);
assets.push('/manifest.webmanifest');
assets.push('/athkar.json');
pages.push('/');
const uniq = (a) => [...new Set(a)].sort();
/* quiz.min.js القديم (٨٥٨ كيلو) بقى مش مستخدم — البنك بقى شرائح assets/q، مش بننزّله أوفلاين */
const P = uniq(pages), A = uniq(assets).filter((u) => !isAudio(u) && u !== '/assets/quiz.min.js');
const size = (u) => { try { return fs.statSync('.' + u).size; } catch (e) { return 0; } };
const total = P.reduce((n, u) => n + size(u + 'index.html'), 0) + A.reduce((n, u) => n + size(u), 0);
/* بصمة الإصدار = مسارات + محتوى كل الملفات المخزّنة.
   كده أي تغيير في المحتوى بيولّد اسم كاش جديد وservice worker جديد،
   والتحديث بيحصل لوحده من غير ما نعتمد على سكربت الصفحة. */
const V = (function () {
  const h = crypto.createHash('sha256');
  h.update(P.join('|') + '\n' + A.join('|'));
  const files = P.map((u) => u + 'index.html').concat(A);
  for (const f of files) {
    h.update('\n' + f + ':');
    try { h.update(fs.readFileSync('.' + f)); } catch (e) { h.update('0'); }
  }
  return h.digest('hex').slice(0, 12);
})();
/* بصمة لكل ملف على حدة: بندوّل اللاحقة ?v=... من الـHTML عشان تغيير ملف واحد
   ميبوّظش بصمة ١٢٤٥ صفحة. البصمة هي اللي الـSW بيقارنها بالمخزّن. */
const revOf = (u) => {
  const h = crypto.createHash('sha256');
  const f = '.' + u + (u.endsWith('/') ? 'index.html' : '');
  try {
    let b = fs.readFileSync(f, 'utf8');
    if (u.endsWith('/')) b = b.replace(/\?v=[^"'\\s>]+/g, '');
    h.update(b);
  } catch (e) { h.update('0'); }
  return h.digest('hex').slice(0, 16);
};
const PR = P.map((u) => ({ u: u, r: revOf(u) }));
const AR = A.map((u) => ({ u: u, r: revOf(u) }));
fs.writeFileSync('assets/precache.js',
  'self.NABD_PRECACHE=' + JSON.stringify({ v: V, pages: PR, assets: AR }) + ';\n');
fs.writeFileSync('precache-stats.json', JSON.stringify({ v: V, pages: P.length, assets: A.length, bytes: total }));

const SW = `/* sw.js — أوفلاين كامل: كل الصفحات والأصول متخزّنة، الصوت نت بس. نسخة ${V} */
const V = ${JSON.stringify(V)};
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
const AUDIO_RE = /\\.(mp3|m4a|ogg|wav|aac|apk)$/i;

/* install خفيف (الأساسيات بس) → تفعيل فوري → تنزيل باقي المحتوى في الخلفية */
const CONC = 2;
const state = { done: 0, total: 0, ready: false, started: false, bytes: 0, redl: [] };
/* التنزيل بيقف لما يكون فيه تنقّل أو استخدام — صفحة المستخدم دايمًا الأولوية */
let quietUntil = 0;
function hold(ms) { quietUntil = Math.max(quietUntil, Date.now() + (ms || 5000)); }
const CORE_PAGES = ['/', '/araa/', '/notes/', '/games/', '/athkar/', '/me/', '/about/', '/contact/'];
const HEAVY = function (u) { return u.indexOf('/assets/d/') === 0 || u.indexOf('/assets/q/') === 0; };
/* فهرس البحث كبير (حوالي ١٫٢ ميجا) — مش في التنزيل الأول، بيتخزّن في الخلفية بعد كده */
const CORE_ASSETS = A.filter(function (e) { return !HEAVY(e.u) && !/quiz\.min\.js/.test(e.u) && e.u !== '/assets/search-index.min.js'; }).map(function (e) { return e.u; });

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
  if (!p.endsWith('/') && !/\\.[a-z0-9]+$/i.test(p)) p += '/';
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
`;
fs.writeFileSync('sw.js', SW);
console.log('precache: ' + P.length + ' صفحة · ' + A.length + ' أصل · ' + (total / 1048576).toFixed(2) + ' ميجا');

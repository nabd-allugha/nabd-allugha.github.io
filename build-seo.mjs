/* يبني صفحات HTML حقيقية لكل صف ودرس + sitemap.xml + robots.txt
   كل صفحة فيها المحتوى نفسه في الـHTML (مش سبا بس) عشان محركات البحث تقراه. */
import fs from 'fs';
import path from 'path';
import vm from 'vm';

import { SITE } from './site.mjs';
const BRAND = 'نبض اللغة العربية — الأستاذ تميم عبدالتواب';
const TODAY = new Date().toISOString().slice(0, 10);

const ctx = { window: {} };
vm.createContext(ctx);
vm.runInContext(fs.readFileSync('assets/data.js', 'utf8'), ctx);
vm.runInContext(fs.readFileSync('assets/quiz.js', 'utf8'), ctx);
const D = ctx.window.NABD;
const Q = ctx.window.NABD_QUIZ || {};
/* طبقة تعديلات الأستاذ من اللوحة */
import { applyLessons, applyVideos } from './lessons-overlay.mjs';
applyLessons(D);
applyVideos(D);
vm.runInContext(fs.readFileSync('assets/reviews.js', 'utf8'), ctx);
const RV = ctx.window.NABD_REVIEWS || {};

/* نصّ عنوان العمود — للموبايل: كل خانة بتعرض عنوانها */
function lblOf(x) { return String(x == null ? '' : x).replace(/##/g, '').replace(/<[^>]*>/g, '').trim(); }

const SEOI = {
  game: '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="7" width="18" height="10" rx="4"/><path d="M8 12h3M9.5 10.5v3M15.5 11h.01M17.5 13h.01"/></svg>',
  rate: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="m12 3.6 2.6 5.3 5.8.8-4.2 4.1 1 5.8L12 16.9l-5.2 2.7 1-5.8L3.6 9.7l5.8-.8z"/></svg>',
  pen: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 20h4L20 8l-4-4L4 16z"/></svg>',
  book: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 5.5A2.5 2.5 0 0 1 6.5 3H20v16H6.5A2.5 2.5 0 0 0 4 21.5z"/><path d="M4 18.5V5.5"/></svg>',
  share: '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="18" cy="5" r="2.6"/><circle cx="6" cy="12" r="2.6"/><circle cx="18" cy="19" r="2.6"/><path d="m8.3 10.8 7.4-4.3M8.3 13.2l7.4 4.3"/></svg>',
  medal: '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="9.5" r="5.2"/><path d="m8.6 14.2-1.1 6 4.5-2.3 4.5 2.3-1.1-6"/></svg>'
};
const mdP = (t) => {
  const x = String(t == null ? '' : t).trim();
  return /^#{2,4}\s/.test(x) ? '<h3 class="mh3">' + rich(x.replace(/^#{2,4}\s*/, '')) + '</h3>' : '<p>' + rich(t) + '</p>';
};
const esc = (s) => String(s == null ? '' : s)
  .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
  .replace(/"/g, '&quot;');

const AR = ['٠', '١', '٢', '٣', '٤', '٥', '٦', '٧', '٨', '٩'];
const ar = (n) => String(n).replace(/\d/g, (d) => AR[+d]);

const COUNT_FORMS = {
  game: ['لعبة واحدة', 'لعبتان', 'ألعاب', 'لعبة'],
  lesson: ['درس واحد', 'درسان', 'دروس', 'درس'],
  question: ['سؤال واحد', 'سؤالان', 'أسئلة', 'سؤال'],
  unit: ['وحدة واحدة', 'وحدتان', 'وحدات', 'وحدة'],
  cert: ['شهادة واحدة', 'شهادتان', 'شهادات', 'شهادة'],
  point: ['نقطة واحدة', 'نقطتان', 'نقاط', 'نقطة'],
  page: ['صفحة واحدة', 'صفحتان', 'صفحات', 'صفحة'],
  second: ['ثانية واحدة', 'ثانيتان', 'ثوانٍ', 'ثانية'],
  pound: ['جنيه واحد', 'جنيهان', 'جنيهات', 'جنيه'],
  'عنصر': ['عنصر واحد', 'عنصران', 'عناصر', 'عنصرًا']
};
const arCount = (n, kind) => {
  if (!Number(n)) return '';
  n = Number(n) || 0;
  const f = COUNT_FORMS[kind] || COUNT_FORMS.game;
  if (n === 1) return f[0];
  if (n === 2) return f[1];
  if (n <= 10) return ar(n) + ' ' + f[2];
  return ar(n) + ' ' + f[3];
};

const labelLines = (h) => {
  const re = /<span class="hl-k[^"]*">[^<]*<\/span>\s*[:：]/g;
  const m = h.match(re);
  if (!m || m.length < 2) return h;
  const parts = h.split(/(?=<span class="hl-k[^"]*">[^<]*<\/span>\s*[:：])/);
  let out = parts[0];
  for (let i = 1; i < parts.length; i++) {
    const prev = out.replace(/\s+$/, '');
    if (prev !== '' && !/<br>$/.test(prev)) {
      const waw = /\sو$/.test(prev);
      if (waw) out = out.replace(/\sو\s*$/, ' ');
      out += '<br>' + (waw ? 'وَ' : '');
    }
    out += parts[i];
  }
  return out;
};

const numLines = (h) => {
  const bits = h.split(/(?=\([٠-٩]{1,2}\))/);
  if (bits.length < 3) return labelLines(h);
  let out = bits[0];
  for (let i = 1; i < bits.length; i++) {
    const prev = out.replace(/\s+$/, '');
    const ch = prev.slice(-1);
    const head = bits[i].slice(0, 14);
    if (prev === '' || '.»؛؟!:>'.indexOf(ch) >= 0 || /^\([٠-٩]{1,2}\)\s*\*\*/.test(head)) out += '<br>';
    out += bits[i];
  }
  return labelLines(out);
};

const rich = (t) => numLines(esc(t)
  .replace(/\[([^\]]{1,80})\]\((https?:\/\/[^)\s]{1,300})\)/g, '<a href="$2" target="_blank" rel="noopener">$1</a>')
  .replace(/\*\*([^*]+)\*\*/g, '<span class="hl-k">$1</span>')
  .replace(/__([^_]+)__/g, '<span class="hl-e">$1</span>')
  .replace(/##([^#]+)##/g, '<span class="hl-m">$1</span>')
  .replace(/@@([^@]+)@@/g, '<span class="plbl">$1</span>')
  .replace(/~~([^~]+)~~/g, '<span class="jm-tag">$1</span>'));

/* نصّ سؤال أو خيار: نفس علامات التمييز (hl-k/hl-e) لكن من غير فواصل أسطر */
const qmd = (t) => esc(t)
  .replace(/\*\*([^*]+)\*\*/g, '<span class="hl-k">$1</span>')
  .replace(/__([^_]+)__/g, '<span class="hl-e">$1</span>')
  .replace(/##([^#]+)##/g, '<span class="hl-m">$1</span>')
  .replace(/@@([^@]+)@@/g, '<span class="plbl">$1</span>')
  .replace(/\*{1,2}/g, '');

const liParts = (t) => {
  const str = String(t == null ? '' : t);
  if (!/\s\*\s/.test(str)) return [str];
  const parts = str.split(/\s+\*\s+/).filter((x) => String(x).trim() !== '');
  if (parts.length < 2) return [str];
  if (/[:：]\s*$/.test(parts[0])) { parts[1] = parts[0].replace(/\s+$/, '') + ' ' + parts[1]; parts.shift(); }
  return parts;
};

/* «أصنع قاموسي»: خانات كتابة (نفس ماركب app.js) — القيم بتتحمّل من المتصفح */
const dictTable = (sec, gid, li) => {
  const rows = sec.table || [];
  let h = '<div class="lvocab dict" data-dict="' + esc(gid + ':' + li) + '"><div class="vhead"><span class="vhw">الكلمة</span><span class="vhm">المعنى</span></div>';
  rows.forEach((r, ri) => {
    h += '<div class="vrow">' +
      '<input class="vw din" type="text" data-k="w' + ri + '" placeholder="الكلمة" aria-label="الكلمة ' + (ri + 1) + '" autocomplete="off">' +
      '<input class="vm din" type="text" data-k="m' + ri + '" placeholder="المعنى" aria-label="المعنى ' + (ri + 1) + '" autocomplete="off">' +
      '</div>';
  });
  h += '<div class="dictbar"><button type="button" class="btn btn-sm" data-dict-save>حفظ</button>' +
    '<button type="button" class="btn btn-line btn-sm" data-dict-clear>مسح</button>' +
    '<span class="dictmsg" data-dict-msg hidden>اتحفظ ✓</span></div></div>';
  return h;
};

const normAr = (x) => String(x || '').replace(/[\u064B-\u0652\u0670\u0640]/g, '').replace(/[أإآٱ]/g, 'ا');
/* تطبيع نص السؤال للمقارنة بين الشكلين (مفتوح/اختيارات): تشكيل + همزات + ترقيم + ترقيم أول + بادئة قبل الشرطة + «ما» قبل معنى/مضاد */
const sqNorm = (x) => normAr(x)
  .replace(/[ىي]/g, 'ي').replace(/ة/g, 'ه')
  .replace(/[«»"'؟?:.،؛!,]/g, ' ')
  .replace(/\s+/g, ' ').trim()
  .replace(/^[\u0660-\u0669\d]+\s*[.)\-]\s*/, '')
  .replace(/^[^—]{1,24}—\s*/, '')
  .replace(/^ما\s+(?=(معني|مضاد|جمع|مفرد|مفرده|وزن|مصدر|فعل|اسم))/, '')
  .trim();
const boxesCard = (sec, gid, li) => {
  const heads = sec.dictHeads || [];
  const rr = sec.dictRows;
  let h = '<div class="lvocab dict dictbox" data-dict="' + esc(gid + ':' + li) + '">';
  heads.forEach((hh, hi) => {
    const n = (rr && rr.length) ? (rr[hi] || 1) : (rr || 3);
    h += '<div class="dgrp"><div class="dgh">' + esc(hh) + '</div>';
    for (let r = 0; r < n; r++) {
      h += '<input class="din" type="text" data-k="h' + hi + 'r' + r + '" placeholder="فكرة ' + (r + 1) + '" aria-label="' + esc(hh) + ' — فكرة ' + (r + 1) + '" autocomplete="off">';
    }
    h += '</div>';
  });
  h += '<div class="dictbar"><button type="button" class="btn btn-sm" data-dict-save>حفظ</button>' +
    '<button type="button" class="btn btn-line btn-sm" data-dict-clear>مسح</button>' +
    '<span class="dictmsg" data-dict-msg hidden>اتحفظ ✓</span></div></div>';
  return h;
};
const isVocab = (sec) => !!(sec && sec.table && sec.table.length && /مفردات|كلمات/.test(sec.h || ''));
const vocabTable = (sec, noGenericHead) => {
  const rows = sec.table || [];
  const hasX = rows.some((r) => r && r[2]);
  /* عنوان العمود التالت: افتراضي «مثال من الدرس»، ولو القسم عنده thirdHeaderByWord
     يتقرأ عنوان لكل كلمة (زي «المضاد») — نفس منطق الـrenderer في app.js */
  const thw = (sec.thirdHeaderByWord && typeof sec.thirdHeaderByWord === 'object') ? sec.thirdHeaderByWord : null;
  const headOf = (r) => {
    if (!thw || !r || !r[2]) return '';
    let v = thw[r[0]];
    if (v == null) {
      const k = Object.keys(thw).find((key) => String(key).trim() === String(r[0]).trim());
      if (k != null) v = thw[k];
    }
    return v ? String(v) : '';
  };
  const rowsWithX = rows.filter((r) => r && r[2]).length;
  const heads = rows.map(headOf).filter(Boolean);
  const uniq = heads.filter((v, i) => heads.indexOf(v) === i);
  const uniform = uniq.length === 1 && heads.length === rowsWithX;
  const colHead = uniform ? uniq[0] : 'مثال من الدرس';
  const mixed = !uniform && uniq.length > 0;
  const _dots2 = rows.length > 1 && rows.every((r) => /^[.\u2026\s\u0640]{3,}$/.test(String((r && r[1]) || '')));
  let _realHead = (sec.head && sec.head.length) ? sec.head : null;
  let h = '<div class="lvocab' + (hasX ? ' lv3' : '') + (_dots2 ? ' lvdots' : '') + '">' + (_realHead ? '<div class="vhead">' + _realHead.map(function (x) { return '<span class="vhm">' + esc(lblOf(x)) + '</span>'; }).join('') + '</div>' : (noGenericHead ? '' : '<div class="vhead"><span class="vhw">الكلمة</span><span class="vhm">المعنى</span>' +
    (hasX ? '<span class="vhx">' + esc(colHead) + '</span>' : '') + '</div>'));
  h += rows.map((r) => {
    const t = headOf(r);
    const lab = (mixed && t && t !== colHead) ? '<span class="vxh">' + esc(t) + '</span>' : '';
    return '<div class="vrow"><span class="vw">' + esc(r[0]) + '</span>' +
      '<span class="vm">' + esc(r[1]) + '</span>' +
      (r[2] ? '<span class="vx">' + lab + rich(r[2]) + '</span>' : '') + '</div>';
  }).join('');
  return h + '</div>';
};

const pageHTML = (p) => {
  const t = String(p || '').trim();
  if (!t) return '';
  const m = t.match(/^ص\s*(.*)$/);
  if (!m) return esc(t);
  return 'ص<bdi dir="ltr">' + esc(m[1].trim()) + '</bdi>';
};

const flat = (g) => {
  const out = [];
  g.units.forEach((u) => u.lessons.forEach((l) => out.push({ l, unit: u })));
  return out;
};
const ready = (g) => flat(g).filter((x) => x.l.content).length;

const template = fs.readFileSync('_template.html', 'utf8');

/* بصمة الملفات: كل نشر بيغيّر رقم النسخة فالمتصفح ميشوفش نسخة قديمة من الكاش */
import crypto from 'crypto';
const stamp = (f) => {
  try { return crypto.createHash('sha256').update(fs.readFileSync(f)).digest('hex').slice(0, 8); }
  catch (e) { return '0'; }
};
/* بنك الأسئلة بقى شرائح في assets/q — بصمة واحدة لكل الشرائح + خريطة المفاتيح */
const QDIR = 'assets/q';
const QFILES = fs.existsSync(QDIR) ? fs.readdirSync(QDIR).filter((f) => /\.min\.js$/.test(f)).sort() : [];
const VER_Q = (() => {
  const h = crypto.createHash('sha256');
  for (const f of QFILES) { h.update(f + ':'); h.update(fs.readFileSync(QDIR + '/' + f)); }
  return h.digest('hex').slice(0, 8);
})();
const QM = (() => {
  try {
    const c = { window: {} };
    vm.createContext(c);
    vm.runInContext(fs.readFileSync('assets/data-core.js', 'utf8'), c);
    return c.window.NABD_QM || {};
  } catch (e) { return {}; }
})();
/* مسار الصفحة → شرائح بنك الأسئلة اللي بتحتاجها */
function quizChunksFor(urlPath) {
  const p = String(urlPath || '');
  let m;
  if ((m = p.match(/^\/(p[1-6])\/lesson\/(\d+)\/$/))) return [m[1] + ':' + m[2], m[1] + ':lesson:' + m[2] + ':passage'];
  /* صفحة اختبار: بنك الاختبار (p6:test:N) + بنك الدرس اللي بيقع عليه الاختبار */
  if ((m = p.match(/^\/(p[1-6])\/tests\/(\d+)\/$/))) return [m[1] + ':test:' + m[2], m[1] + ':' + m[2], m[1] + ':lesson:' + m[2] + ':passage'];
  if ((m = p.match(/^\/(p[1-6])\/tests\/unit\/(\d+)\/$/))) return [m[1] + ':unit:' + m[2], m[1] + ':unit:' + m[2] + ':passage', m[1] + ':unit:' + m[2] + ':open'];
  if ((m = p.match(/^\/(p[1-6])\/tests\/final\/$/))) return [m[1] + ':final'];
  return [];
}
const VER_MF = stamp('manifest.webmanifest');
const VER_SH = stamp('icons/share.png');
const VER = { js: stamp('assets/app.min.js'), quiz: stamp('assets/quiz.min.js'), css: stamp('assets/style.min.css'),
  ex: stamp('assets/exercises.min.js'), excss: stamp('assets/exercises.min.css'), d: stamp('assets/data.js') };
const BUILD_ID = [VER.js, VER.css, VER.quiz, VER.ex, VER.d].join('-');
/* مفيش وقت جوه version.json: الوقت كان بيخلّي المانيفست يتغيّر من غير أي تغيير في المحتوى */
fs.writeFileSync('version.json', JSON.stringify({ v: BUILD_ID }));
const nowCairo = new Date().toLocaleString('en-GB', { timeZone: 'Africa/Cairo', year: 'numeric', month: '2-digit', day: '2-digit' }).split(',')[0].split('/');
const SW_SRC = `/* مولّد وقت البناء — نسخة ${BUILD_ID} */
const V = ${JSON.stringify(BUILD_ID)};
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
`;
fs.writeFileSync('sw.js', SW_SRC);
const BUILD_LABEL = nowCairo[2] + '.' + nowCairo[1] + '.' + nowCairo[0] + ' · ' + crypto.createHash('sha256').update(BUILD_ID).digest('hex').slice(0, 6);
const arWords = (n, kind) => {
  if (kind === 'dua') return n === 1 ? 'دعاء واحد' : (n === 2 ? 'دعاءان' : (n <= 10 ? ar(n) + ' أدعية' : ar(n) + ' دعاءً'));
  return n === 1 ? 'ذكر واحد' : (n === 2 ? 'ذكران' : (n <= 10 ? ar(n) + ' أذكار' : ar(n) + ' ذكرًا'));
};
const cacheBust = (h) => h
  .replace(/src="\/assets\/app\.min\.js"/g, 'src="/assets/app.min.js?v=' + VER.js + '"')
  .replace(/src="\/assets\/quiz\.min\.js"/g, 'src="/assets/quiz.min.js?v=' + VER.quiz + '"')
  .replace(/href="\/assets\/style\.min\.css"/g, 'href="/assets/style.min.css?v=' + VER.css + '"');
/* دروس عندها بيانات في محرّك التمارين التفاعلية: المحرّك بيعرضها، ومفيش عرض ساكن تحته */
const EX_KEYS = (() => {
  try {
    const src = fs.readFileSync('assets/exercises.min.js', 'utf8');
    return new Set((src.match(/["'](p[1-6]:\d+)["']\s*:/g) || []).map((m) => m.match(/p[1-6]:\d+/)[0]));
  } catch (e) { return new Set(); }
})();
/* التمارين التفاعلية: بتتحمّل في صفحات الدروس بس */
const withExercises = (html, urlPath) => {
  const _em = String(urlPath || '').match(/^\/p([1-6])\/lesson\/(\d+)\/$/);
  /* محرّك التمارين مالوش لازمة في درس مفيش له بيانات (EX_KEYS) — كان بيتحمّل ٦٢ كيلو في كل درس */
  if (!_em || !EX_KEYS.has('p' + _em[1] + ':' + _em[2])) return html;
  const tag = '  <script defer src="/assets/exercises.min.js?v=' + VER.ex + '"></script>\n';
  let out = html
    .replace('</head>', '  <link rel="stylesheet" href="/assets/exercises.min.css?v=' + VER.excss + '">\n</head>');
  /* السكربت بيتحمّل قبل app.min.js عشان الريندر يعرف الدروس اللي المحرّك بيعرضها */
  if (/<script defer src="\/assets\/app\.min\.js[^"]*"><\/script>/.test(out)) {
    out = out.replace(/([ \t]*<script defer src="\/assets\/app\.min\.js[^"]*"><\/script>)/, tag + '$1');
  } else {
    out = out.replace('</body>', tag + '</body>');
  }
  return out;
};

/* sw.js: SW حقيقي بيتولّد مع كل بناء — تنقّل من الشبكة، أصول متفيّمة من الكاش، وترقية ذاتية */
try { fs.writeFileSync('sw.js', SW_SRC); } catch (e) { console.log('sw: ' + e.message); }

/* حارس نافذة التحديث: أي عنصر id فيه nabdUpd يتشال فورًا قبل ما يترسم — inline في الـhead، مفيش مؤقت */
const UPDGUARD = `<script>(function(){function k(n){try{if(n&&n.nodeType===1&&n.id&&n.id.indexOf('nabdUpd')>-1)n.remove()}catch(e){}}
function scan(root){try{var a=root.querySelectorAll?root.querySelectorAll('[id*="nabdUpd"]'):[];for(var i=0;i<a.length;i++)k(a[i])}catch(e){}}
scan(document);
try{new MutationObserver(function(ms){for(var i=0;i<ms.length;i++){var ad=ms[i].addedNodes;for(var j=0;j<ad.length;j++){var n=ad[j];if(n&&n.nodeType===1){if(n.id&&n.id.indexOf('nabdUpd')>-1)k(n);else scan(n)}}}}).observe(document.documentElement,{childList:true,subtree:true})}catch(e){}})();</script>`;

const GUARD_PAGES = ['/', '/araa/', '/athkar/', '/reviews/', '/admin/'];
const GUARD = `<script>/* nabd-update-bar-guard: يشيل أي شريط تحديث ملزوق تحت الشاشة جوه التطبيق — النافذة #nabdUpd وشريط التنقل بيفضلوا */
(function(){try{if(location.hostname!=='appassets.androidplatform.net')return}catch(e){return}
var MARK=/نسخة جديدة|نسخه جديدة|إصدار جديد|اصدار جديد/,WORD=/التطبيق|تحديث/;
function killUpd(){try{var a=document.querySelectorAll('[id*="nabdUpd"]');for(var i=0;i<a.length;i++){try{a[i].remove()}catch(e){}}}catch(e){}}
function kill(el){try{if(!el||el.nodeType!==1)return;if(el.classList&&el.classList.contains('bottom-nav'))return;
var t=el.textContent||'';if(t.length>400)return;if(!MARK.test(t)||!WORD.test(t))return;
var cs=getComputedStyle(el);if(cs.position!=='fixed')return;
var r=el.getBoundingClientRect();if(r.height<=0||r.height>150)return;if(r.bottom<innerHeight-70)return;el.remove()}catch(e){}}
function sweep(){killUpd();try{var k=document.body.children;for(var i=k.length-1;i>=0;i--)kill(k[i]);
var c=document.querySelectorAll('[style*="bottom:0"],[style*="bottom: 0"],[data-update-bar],[class*="update"],[id*="update"],[id*="upd"]');
for(var j=0;j<c.length;j++)kill(c[j])}catch(e){}}
function boot(){sweep();try{var t=null;new MutationObserver(function(){if(t)return;t=setTimeout(function(){t=null;sweep()},200)}).observe(document.body,{childList:true,subtree:true,attributes:true,attributeFilter:['style','class']})}catch(e){}
/* الشريط بيتحقن بعد التحميل وبعد أي تحديث للـDOM — فنتفقّده كل ثانية كمان، مش مرة واحدة */
setTimeout(sweep,800);setTimeout(sweep,1500);setTimeout(sweep,3000);setTimeout(sweep,6000);
setInterval(sweep,1000);
document.addEventListener('scroll',sweep,{passive:true});window.addEventListener('resize',sweep)}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',boot);else boot();})();
</script>`;
/* ---------- فيديو الدرس (lazy) ----------
   مش بنحمّل أي iframe غير لما المستخدم يدوس: الصورة من i.ytimg.com بس.
   الإطار بيتبني وقت الضغط من youtube-nocookie (مفيش كوكيز إعلانات قبل التشغيل). */
function videoCard(id, label) {
  const u = 'https://www.youtube.com/watch?v=' + encodeURIComponent(id);
  return '<div class="viditem"><div class="card vidcard" data-yt="' + esc(id) + '">' +
    '<a class="vidplay" data-ytlink="1" href="' + u + '" target="_blank" rel="noopener" aria-label="شوف الشرح كامل على يوتيوب">' +
    '<img src="https://i.ytimg.com/vi/' + esc(id) + '/hqdefault.jpg" alt="" loading="lazy" width="480" height="360">' +
    '<span class="vidbtn" aria-hidden="true">\u25B6</span></a></div>' +
    '<a class="vidbar" data-ytlink="1" href="' + u + '" target="_blank" rel="noopener"><span>شوف الشرح كامل على يوتيوب</span>' +
    '<span class="vibico" aria-hidden="true">\u2197</span></a>' +
    (label ? '<p class="vidcap">' + esc(label) + '</p>' : '') + '</div>';
}
function videoSection(list) {
  return '<section class="section vidsec"><div class="section-head"><h2>فيديو الدرس</h2>' +
    '<span class="hint">' + esc(list.length > 1 ? (list.length + ' فيديوهات') : (list[0].t || 'شرح الدرس')) + '</span></div>' +
    list.map((v) => videoCard(v.id, v.t)).join('') + '</section>';
}
const VIDJS = `<script>/* nabd-lesson-video: الفيديو بيفتح بره — جوه التطبيق بننقّل الصفحة نفسها
   عشان الـWebView يسلّم الرابط لأندرويد (يوتيوب أب لو موجود، وإلا المتصفح). */
(function(){document.addEventListener('click',function(e){var t=e.target;while(t&&t!==document.body){if(t.hasAttribute&&t.hasAttribute('data-ytlink')){if(location.hostname==='appassets.androidplatform.net'){e.preventDefault();location.href=t.getAttribute('href');}return;}t=t.parentNode;}});})();
</script>`;
function page({ title, desc, urlPath, body, jsonld, noindex, verify }) {
  let html = cacheBust(template).replace(/@@BUILD_LABEL@@/g, BUILD_LABEL).replace(/@@MANIFEST_V@@/g, VER_MF).replace(/@@SHARE_V@@/g, VER_SH);
  html = html.replace(/@@BUILD_ID@@/g, BUILD_ID);
  if (html.indexOf('</head>') > -1) html = html.replace('</head>', UPDGUARD + '\n</head>');
  html = html.replace(/[ \t]*<script type="application\/ld\+json">[\s\S]*?<\/script>\s*/g, '');
  html = html.replace(/<title>[\s\S]*?<\/title>/, '<title>' + esc(title) + '</title>');
  html = html.replace(/<meta name="description" content="[^"]*">/,
    '<meta name="description" content="' + esc(desc) + '">');
  html = html.replace(/<link rel="canonical" href="[^"]*">/,
    '<link rel="canonical" href="' + SITE + urlPath + '">');
  html = html.replace(/<meta property="og:title" content="[^"]*">/,
    '<meta property="og:title" content="' + esc(title) + '">');
  html = html.replace(/<meta property="og:description" content="[^"]*">/,
    '<meta property="og:description" content="' + esc(desc) + '">');
  html = html.replace(/<meta property="og:url" content="[^"]*">/,
    '<meta property="og:url" content="' + SITE + urlPath + '">');
  var blocks = [org];
  if (jsonld) blocks.push(jsonld);
  /* نسخة ملفات الداتا (assets/d/*.js) — عشان تحديث المحتوى يبان فورًا وميتقريش من الكاش */
  html = html.replace('</head>', '<script>window.NABD_DV=' + JSON.stringify(VER.d) + ';</script>\n</head>');
  html = html.replace('</head>', '<script>window.NABD_QV=' + JSON.stringify(VER_Q) + ';</script>\n</head>');
  html = html.replace('</head>', '<script>window.__NABD_BUILD=' + JSON.stringify(BUILD_ID) + ';</script>\n</head>');
  if (verify) html = html.replace('</head>', '<meta name="google-site-verification" content="' + verify + '" />\n</head>');
  html = html.replace('</head>', blocks.map(function (b) {
    return '<script type="application/ld+json">' + JSON.stringify(b) + '</script>';
  }).join('\n') + '\n' + (noindex ? '<meta name="robots" content="noindex,follow">\n' : '') + '</head>');
  /* شريحة الدرس: الصفحة بتحمّل درسها بس بدل ملف الصف كله */
const LESSON_CHUNKS = (() => {
  const set = new Set();
  (D.grades || []).forEach((g) => {
    let i = 0;
    (g.units || []).forEach((u) => (u.lessons || []).forEach((l) => {
      if (l && l.content) set.add(g.id + ':' + i);
      i++;
    }));
  });
  return set;
})();
const _lm = String(urlPath || '').match(/^\/(p[1-6])\/lesson\/(\d+)\/$/);
if (_lm && LESSON_CHUNKS.has(_lm[1] + ':' + _lm[2])) {
  const tag = '<script defer src="/assets/d/' + _lm[1] + '-' + _lm[2] + '.min.js?v=' + VER.d + '"></script>\n';
  if (/<script defer src="\/assets\/app\.min\.js[^"]*"><\/script>/.test(html)) {
    html = html.replace(/([ \t]*<script defer src="\/assets\/app\.min\.js[^"]*"><\/script>)/, tag + '$1');
  }
}
/* بنك الأسئلة مقسّم: صفحة الدرس/الاختبار بتحمّل شريحتها بس (٣–٢٧ كيلو)، وأي صفحة تانية مفيش عندها بنك */
  const _qs = [...new Set(quizChunksFor(urlPath).map((k) => QM[k]).filter(Boolean))];
  if (_qs.length) {
    html = html.replace(/[ \t]*<script[^>]*src="\/assets\/quiz\.min\.js[^"]*"[^>]*><\/script>/,
      _qs.map((s2) => '<script defer src="/assets/q/' + s2 + '.min.js?v=' + VER_Q + '"></script>').join('\n'));
  } else {
    html = html.replace(/[ \t]*<script[^>]*src="\/assets\/quiz\.min\.js[^"]*"[^>]*><\/script>\s*/g, '');
  }
  html = html.replace(/<main id="app" tabindex="-1">[\s\S]*?<\/main>/,
    '<main id="app" tabindex="-1"><div class="view">' + body + '</div></main>');
  /* حارس شريط التحديث القديم: في الصفحات الخمس اللي بتفتح جوه التطبيق بس */
  if (GUARD && GUARD_PAGES.indexOf(urlPath) > -1) html = html.replace('</body>', GUARD + '\n</body>');
  if (html.indexOf('data-ytlink=') > -1) html = html.replace('</body>', VIDJS + '\n</body>');
  return withExercises(html, urlPath);
}

const org = {
  '@context': 'https://schema.org', '@type': 'EducationalOrganization',
  name: 'نبض اللغة العربية — الأستاذ تميم عبدالتواب', url: SITE + '/',
  founder: { '@type': 'Person', name: 'تميم عبدالتواب', jobTitle: 'مدرس اللغة العربية' },
  areaServed: 'EG', inLanguage: 'ar'
};

const urls = [];

/* ---------- الرئيسية ---------- */
const homeCards = D.grades.map((g) =>
  '<li><a href="/' + g.id + '/"><strong>' + esc(g.label) + '</strong> — ' +
  (ready(g) ? 'شرح ' + ar(ready(g)) + ' من ' + ar(flat(g).length) + ' دروس' : 'الشرح قيد الإعداد') + '</a></li>').join('');
const homeBody =
  '<section class="hero"><span class="eyebrow">نبض اللغة العربية</span>' +
  '<h1>الأستاذ تميم عبدالتواب</h1>' +
  '<p class="lead">شرح النحو والصرف وقراءة النصوص، على منهج وزارة التربية والتعليم ٢٠٢٦/٢٠٢٧ — من رابعة ابتدائي لتالتة إعدادي.</p></section>' +
  '<section class="section" id="homeSearchSec"><form class="card hsearch" id="homeSearch" role="search" onsubmit="return false">' +
  '<label class="hsearch-l" for="homeSearchInput">ابحث عن درس أو كلمة</label>' +
  '<div class="hsearch-row"><input id="homeSearchInput" class="hsearch-in" type="text" inputmode="search" autocomplete="off" enterkeyhint="search" placeholder="ابحث عن درس أو كلمة" aria-label="ابحث عن درس أو كلمة">' +
  '<button type="button" class="hsearch-x" data-hclear aria-label="مسح البحث" hidden>&times;</button></div>' +
  '<div id="homeSearchResults" class="hres" hidden></div></form></section>' +
  '<section class="section"><div class="section-head"><h2>الصفوف</h2></div><div class="card"><ul>' + homeCards + '</ul></div></section>' +
  '<section class="section"><div class="card"><h3>عن الموقع</h3><p>نبض اللغة العربية موقع الأستاذ تميم عبدالتواب: شرح كل درس من كتاب الوزارة، والقواعد النحوية والإملائية اللي معاه، وتدريبات تفاعلية على كل درس، وشهادة تقدير بعد كل تدريب.</p></div></section>' +
  '<section class="section" data-twcard hidden><div class="card twcard">' +
  '<p class="twhead">كلمة من الأستاذ تميم عبدالتواب</p>' +
  '<p class="twbody" data-twbody></p></div></section>' +
  '<section class="section" data-home-banner><div class="memo-banner">' +
  '<div class="mb-txt"><h3 data-cb-title>مذكرات المراجعة جاهزة</h3>' +
  '<p data-cb-line>خامسة ابتدائي وتالتة إعدادي — الشرح والأسئلة والإجابات</p></div>' +
  '<a class="btn btn-sm mb-btn" href="/notes/">اذهب للمذكرات</a></div></section>';
fs.writeFileSync('index.html', page({
  verify: 'tVCf2NSXA1VCKOBpUPOrMkKhfZKqUGyh1GN9fVkids0',
  title: 'نبض اللغة العربية — الأستاذ تميم عبدالتواب | شرح وتدريبات اللغة العربية',
  desc: 'شرح وتدريبات اللغة العربية على منهج وزارة التربية والتعليم ٢٠٢٦/٢٠٢٧ من رابعة ابتدائي لتالتة إعدادي، مع الأستاذ تميم عبدالتواب: شرح كل درس، قواعد نحوية وإملائية، وتدريبات تفاعلية بشهادة تقدير.',
  urlPath: '/', body: homeBody, jsonld: org
}));
urls.push(['/', '1.0']);

/* ---------- الصفوف ---------- */
const gradesBody = '<p class="crumbs"><a href="/">الرئيسية</a> / الصفوف</p><h1 class="page-title">الصفوف</h1>' +
  '<p class="page-sub">من رابعة ابتدائي لتالتة إعدادي — كل صف بوحدات كتاب الوزارة.</p><div class="card"><ul>' +
  D.grades.map((g) => '<li><a href="/' + g.id + '/">' + esc(g.label) + '</a> — ' + esc(g.stage) +
    (ready(g) ? ' · شرح وتدريب' : ' · الشرح قريب')).join('') + '</ul></div>';
fs.mkdirSync('grades',{recursive:true});
fs.writeFileSync('grades/index.html', page({
  title: 'الصفوف الدراسية — من رابعة ابتدائي لتالتة إعدادي | ' + BRAND,
  desc: 'صفوف اللغة العربية عند الأستاذ تميم عبدالتواب: رابعة وخامسة وسادسة ابتدائي، وأولى وتانية وتالتة إعدادي، كل صف بوحدات كتاب الوزارة ودروسه.',
  urlPath: '/grades/', body: gradesBody
}));
urls.push(['/grades/', '0.8']);

/* ---------- المذكرات والتواصل ---------- */
/* ---------- النماذج الاسترشادية (تالتة إعدادي) ---------- */
const MODELS = {
  grade: 'p3',
  on: true,
  title: 'النماذج الاسترشادية — تالتة إعدادي',
  count: 17,
  pages: 55,
  url: 'https://github.com/nabd-allugha/nabd-allugha.github.io/releases/download/models-p3-term1-v2/nabd-models-p3-term1-v2.pdf',
  /* النموذجان ١٦ و١٧ — ملفات مستقلة، الـ١٥ ملف بتاعهم ما اتغيّرش */
  extra: [
    { n: 16, name: 'النموذج الاسترشادي السادس عشر', pages: 3, withAnswers: true,
      url: 'https://github.com/nabd-allugha/nabd-allugha.github.io/releases/download/models-p3-term1/nabd-model-16.pdf' },
    { n: 17, name: 'النموذج الاسترشادي السابع عشر', pages: 2, withAnswers: false,
      url: 'https://github.com/nabd-allugha/nabd-allugha.github.io/releases/download/models-p3-term1/nabd-model-17.pdf' }
  ]
};
function modelsCard(g) {
  if (!MODELS.on || g.id !== MODELS.grade) return '';
  return '<div class="card"><h3>النماذج الاسترشادية</h3><p>PDF · ' + ar(MODELS.count) + ' نموذجًا · ' + ar(MODELS.pages) + ' صفحة · أسئلة بدون إجابات · مجانًا</p><p><a class="btn btn-sm" href="/' + g.id + '/models/" data-nospa>شوف النماذج ونزّلها</a></p></div>';
}
if (MODELS.on) {
  const mg = D.grades.find((x) => x.id === MODELS.grade);
  const mBody = '<p class="crumbs"><a href="/">الرئيسية</a> / <a href="/grades/">الصفوف</a> / <a href="/' + MODELS.grade + '/">' + esc(mg.label) + '</a> / النماذج</p>' +
    '<h1 class="page-title">' + esc(MODELS.title) + '</h1>' +
    '<p class="page-sub">' + ar(MODELS.count) + ' نموذجًا استرشاديًا على شكل امتحان الترم الأول · ' + ar(MODELS.pages) + ' صفحة · أسئلة بدون إجابات (النموذج ١٦ بالإجابة)</p>' +
    '<div class="quick">' +
      (mg.group ? '<a class="btn btn-sm" href="' + esc(mg.group) + '" rel="noopener"><span class="qico"><svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="9" cy="8.4" r="3.2"/><path d="M9 13c-3.6 0-6.2 2.2-6.2 5.4 0 .9.7 1.6 1.6 1.6h9.2c.9 0 1.6-.7 1.6-1.6C15.2 15.2 12.6 13 9 13z"/><circle cx="17.3" cy="9.5" r="2.5"/><path d="M17.3 13.5c2.9 0 4.9 1.8 4.9 4.3 0 .8-.6 1.4-1.4 1.4h-3.6c.3-2.3-.4-4.2-1.8-5.4.6-.2 1.2-.3 1.9-.3z"/></svg></span>جروب الصف</a>' : '') +
      '<a class="btn btn-line btn-sm" href="' + esc(D.links.telegram.url) + '" rel="noopener"><span class="qico"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M22.2 3.1 2.4 10.6c-.7.3-.7 1.3 0 1.6l4.7 1.6 1.7 5.1c.2.7 1.1.9 1.6.3l2.5-2.9 4.3 3.2c.6.4 1.4.1 1.6-.6l3.2-14.2c.2-.9-.6-1.7-1.8-1.6z"/></svg></span>التليجرام</a>' +
      (mg.book ? '<a class="btn btn-line btn-sm" href="' + esc(mg.book.url) + '" rel="noopener" download><span class="btn2i"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M11.2 6.1C9.4 4.9 7 4.4 4.4 4.4v13c2.6 0 5 .5 6.8 1.7z"/><path d="M12.8 6.1C14.6 4.9 17 4.4 19.6 4.4v13c-2.6 0-5 .5-6.8 1.7z"/></svg></span><span class="btn2l"><span class="btn2n">كتاب الوزارة</span><span class="btn2p">PDF</span></span></a>' : '') +
      '<a class="btn btn-line btn-sm" href="' + esc(MODELS.url) + '" rel="noopener" download><span class="btn2i"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 2.6h8.4v6.2H20v12.6H6z"/><path d="M14.6 2.6 20 8.8h-5.4z" style="fill:#4d6ba8"/><text x="13" y="17.4" text-anchor="middle" style="fill:#fff;font:700 5.6px Arial,Helvetica,sans-serif">PDF</text></svg></span><span class="btn2l"><span class="btn2n">النماذج الاسترشادية</span><span class="btn2p">PDF</span></span></a>' +
    '</div>' +
    '<section class="section" data-models="1"><div class="card lsec">' +
    '<h3>نزّل النماذج</h3>' +
    '<p>الملف كامل في PDF: ' + ar(MODELS.count) + ' نموذجًا على شكل امتحان الترم الأول.</p>' +
    '<p><a class="btn" href="' + esc(MODELS.url) + '" rel="noopener" download>نزّل النماذج (PDF)</a></p>' +
    '<p class="small">الملف بينزّل على جهازك، وتقدر تفتحه بأي قارئ PDF أو تطبعه.</p>' +
    '</div></section>' +
    '<div class="note"><span>النماذج من ١ لـ١٥ أسئلة بدون إجابات، والنموذج ١٦ بالإجابة.</span></div>' +
    '<section class="section" data-models-extra="1"><div class="card lsec">' +
    '<h3>النموذجان ١٦ و١٧</h3>' +
    '<p>النموذجان الجديدان، كل واحد في ملف لوحده.</p>' +
    MODELS.extra.map(function (m) {
      return '<p><a class="btn btn-sm" href="' + esc(m.url) + '" rel="noopener" download>' + esc(m.name) + ' (PDF)</a> ' +
        '<span class="small">' + (m.pages === 2 ? 'صفحتان' : ar(m.pages) + ' صفحات') + (m.withAnswers ? ' · بالإجابة' : '') + '</span></p>';
    }).join('') +
    '</div></section>';
  fs.mkdirSync(MODELS.grade + '/models', { recursive: true });
  fs.writeFileSync(MODELS.grade + '/models/index.html', page({
    title: MODELS.title + ' | ' + BRAND,
    desc: 'النماذج الاسترشادية لتالتة إعدادي من الأستاذ تميم عبدالتواب: ' + ar(MODELS.count) + ' نموذجًا على شكل امتحان الترم الأول، أسئلة بدون إجابات، والنموذج ١٦ بالإجابة، PDF.',
    urlPath: '/' + MODELS.grade + '/models/', body: mBody
  }));
  urls.push(['/' + MODELS.grade + '/models/', '0.7']);
}

fs.mkdirSync('notes',{recursive:true});
const orderUrl = (b) => D.links.whatsapp.url + '?text=' + encodeURIComponent(b.orderText || ('السلام عليكم أستاذ تميم، عايز أطلب مذكرة ' + b.title + ' — ' + b.grade + ' (' + ar(b.price) + ' جنيه).'));
const notesBody = '<p class="crumbs"><a href="/">الرئيسية</a> / المذكرات</p>' +
  '<h1 class="page-title">المذكرات والامتحانات</h1>' +
  '<p class="page-sub">مذكرات من إعداد الأستاذ، وامتحانات على اللي اتشرح.</p>' +
  '<div data-bk-list>' + (D.booklets || []).map((b) => {
    const pts = (b.points && b.points.length) ? '<ul class="memo-list" data-bk-points>' + b.points.map((x) => '<li>' + esc(x) + '</li>').join('') + '</ul>' : '';
    const price = b.priceText
      ? '<p class="price memo-price" data-bk-price>' + b.priceText.lines.map((x) => '<strong>' + esc(x) + '</strong>').join('') + '</p>'
      : (typeof b.price === 'number')
      ? '<p class="price" data-bk-price><strong>' + ar(b.price) + ' جنيه</strong><span class="small"> · ' + ar(b.pages) + ' صفحة</span></p>' +
        '<p class="small">' + esc((b.topics || []).join(' · ')) + '</p>' : '';
    const desc = b.desc ? '<p>' + esc(b.desc) + '</p>' : '';
    const ttl = b.points ? esc(b.title) : esc(b.title) + ' — ' + esc(b.grade);
    return '<section class="section" data-bk="' + esc(b.id) + '"><div class="card lsec"><div class="booklet">' +
      '<div class="cover" data-bk-cover><strong>' + esc(b.title) + '</strong><small>' + esc(b.grade) + '</small></div>' +
      '<div class="binfo"><h3 data-bk-title>' + ttl + '</h3>' + desc + pts + price +
      '<p><a class="btn btn-sm" href="' + orderUrl(b) + '" rel="noopener">اطلب المذكرة</a></p>' +
      '<p class="small paynote">الطلب والدفع مع الأستاذ على واتساب — مفيش دفع على الموقع.</p>' +
      '</div></div></div></section>';
  }).join('') + '</div>' +
  (MODELS.on ? '<section class="section" data-models-card="1"><div class="card lsec"><div class="booklet">' +
    '<div class="cover"><strong>النماذج الاسترشادية</strong><small>تالتة إعدادي · PDF</small></div>' +
    '<div class="binfo"><h3>' + esc(MODELS.title) + '</h3>' +
    '<p>' + ar(MODELS.count) + ' نموذجًا استرشاديًا على شكل امتحان الترم الأول، أسئلة بدون إجابات، والنموذج ١٦ بالإجابة.</p>' +
    '<p class="small">' + ar(MODELS.pages) + ' صفحة · PDF</p>' +
    '<p><a class="btn btn-sm" href="/' + MODELS.grade + '/models/" data-nospa>نزّل النماذج (مجانًا)</a></p>' +
    '</div></div></div></section>' : '') +
  '<div class="note" style="margin-top:14px"><span>للطلب أو للسؤال عن مذكرة صف تاني، كلّم الأستاذ على واتساب: ' +
  '<a href="' + D.links.whatsapp.url + '" rel="noopener" dir="ltr">' + esc(D.meta.phone) + '</a></span></div>';
fs.writeFileSync('notes/index.html', page({
  title: 'المذكرات والامتحانات | ' + BRAND,
  desc: 'مذكرات القواعد النحوية والإملائية وامتحانات اللغة العربية للأستاذ تميم عبدالتواب.',
  urlPath: '/notes/', body: notesBody
}));
urls.push(['/notes/', '0.5']);
/* ---------- الأذكار ---------- */
const ATHD = JSON.parse(fs.readFileSync('athkar.json','utf8'));
const ATH = ATHD.items;
const ATHG = ATHD.groups;
fs.mkdirSync('athkar',{recursive:true});
const aCard = (it) => '<article class="acard" data-aid="' + esc(it.id) + '">' +
  '<h3 class="atitle">' + esc(it.title) + '</h3>' +
  '<p class="atext">' + esc(it.text).replace(/\n/g,'<br>') + '</p>' +
  (it.virtue ? '<p class="avirtue">' + esc(it.virtue) + '</p>' : '') +
  '<div class="ameta"><span class="acount">' + esc(it.count) + '</span>' +
  '<button type="button" class="acbtn" data-acount="' + esc(it.id) + '"><span class="acnum" data-acnum="' + esc(it.id) + '">٠</span> عدّاد</button></div>' +
  '<p class="asrc">' + esc(it.src) + ' — ' + esc(it.ruling) + '</p></article>';
const aSection = (gr) => {
  var list = ATH.filter(function (x) { return x.g === gr.id; });
  return '<section class="section asection" data-agroup="' + esc(gr.id) + '">' +
    list.map(aCard).join('') + '</section>';
};
const athkarBody =
  '<p class="crumbs"><a href="/">الرئيسية</a> / أذكار</p>' +
  '<h1 class="page-title">أذكار</h1>' +
  '<p class="page-sub">أذكار الصباح والمساء والنوم وأدعية التوفيق وأدعية الامتحان والرقية الشرعية — الثابتة عن النبي ﷺ، بعدّاد بيحفظ تقدّمك على الجهاز.</p>' +
  '<div class="acards">' +
    ATHG.map(function (gr, gi) {
      var _cn = ATH.filter(function (x) { return x.g === gr.id; }).length;
      var _ct = _cn === 1 ? 'ذكر واحد' : (_cn === 2 ? 'ذكران' : (_cn <= 10 ? String(_cn) + ' أذكار' : String(_cn) + ' ذكرًا'));
      return '<a class="acardbtn" href="/athkar/' + esc(gr.id) + '/">' +
        '<span class="acb-n">' + String(gi + 1) + '</span>' +
        '<span class="acb-mid"><span class="acb-t">' + esc(gr.title) + '</span>' +
        '<span class="acb-c">' + _ct + '</span></span>' +
        '<span class="acb-a" aria-hidden="true">\u2039</span></a>';
    }).join('') +
  '</div>' +
  '<div class="note" style="margin-top:10px"><span>العدد بيتحفظ على الجهاز ده. لو مسحت بيانات المتصفح، العدّاد يبدأ من الأول.</span></div>' +
  '<script defer src="/assets/athkar.min.js"></script>';
ATHG.forEach(function (gr) {
  var _n = ATH.filter(function (x) { return x.g === gr.id; }).length;
  var _dir = 'athkar/' + gr.id;
  fs.mkdirSync(_dir, { recursive: true });
  fs.writeFileSync(_dir + '/index.html', page({
    title: gr.title + ' | ' + BRAND,
    desc: gr.title + ' الثابتة عن النبي ﷺ، بالنصّ كامل ورقم الحديث وحكمه، مع عدّاد يحفظ تقدّمك.',
    urlPath: '/' + _dir + '/',
    body: '<p class="crumbs"><a href="/">الرئيسية</a> / <a href="/athkar/" data-nospa="1">أذكار</a> / ' + esc(gr.title) + '</p>' +
      '<h1 class="page-title">' + esc(gr.title) + '</h1>' +

      '<div class="athkar-bar">' +
        '<input id="athkarSearch" class="athkar-search" type="search" placeholder="دوّر على ذكر…" aria-label="بحث في الأذكار">' +
      '</div>' +
      '<div data-athkar-static="1">' + aSection(gr) + '</div>' +
      '<p style="margin-top:14px"><a class="btn btn-line btn-sm" href="/athkar/" data-nospa="1">‹ كل الأقسام</a></p>' +
      '<div class="note" style="margin-top:6px"><span>العدد بيتحفظ على الجهاز ده. لو مسحت بيانات المتصفح، العدّاد يبدأ من الأول.</span></div>' +
      '<script defer src="/assets/athkar.min.js"></script>'
  }));
  urls.push(['/' + _dir + '/', '0.5']);
});
fs.writeFileSync('athkar/index.html', page({
  title: 'أذكار الصباح والمساء والنوم وأدعية التوفيق والامتحان والرقية الشرعية | ' + BRAND,
  desc: 'أذكار الصباح والمساء والنوم وأدعية التوفيق وأدعية الامتحان والرقية الشرعية الثابتة عن النبي ﷺ، بالنصّ كامل ورقم الحديث وحكمه، مع عدّاد يحفظ تقدّمك.',
  urlPath: '/athkar/', body: athkarBody
}));
urls.push(['/athkar/', '0.7']);
fs.mkdirSync('about',{recursive:true});
fs.writeFileSync('about/index.html', page({
  title: 'عن الأستاذ تميم عبدالتواب | نبض اللغة العربية',
  desc: 'الأستاذ تميم عبدالتواب، معلم اللغة العربية: خبرة في تدريس اللغة العربية للطلاب المصريين وغير المصريين، ورسالته في بناء الإنسان قبل نقل المعرفة.',
  urlPath: '/about/',
  body: '<p class="crumbs"><a href="/">الرئيسية</a> / عن الأستاذ</p><h1 class="page-title">الأستاذ تميم عبدالتواب | معلم اللغة العربية</h1><div class="card lsec">' +
    '<p>معلم لغة عربية، خريج كلية اللغة العربية بجامعة الأزهر الشريف بتقدير امتياز.</p>' +
    '<p>بدأ شغفي بالتدريس منذ الصغر، حيث كنت أجد متعتي في شرح الدروس لزملائي وتبسيط المعلومات لهم ومساعدتهم على فهم ما يصعب عليهم، حتى أصبح التعليم بالنسبة لي شغفًا ورغبة حقيقية قبل أن يكون مجالًا للعمل.</p>' +
    '<p>أمتلك خبرة في تدريس اللغة العربية لمدة 4 أعوام، من خلال التدريس المدرسي والدروس الخاصة والتعليم أونلاين، للطلاب المصريين وغير المصريين، حتى المرحلة الجامعية.</p>' +
    '<p>أعتمد في تدريسي على تبسيط المعلومة، والتدرج في الشرح من الأساسيات إلى المستويات المتقدمة، مع الاهتمام بالفهم والتطبيق والتدريب العملي، وربط القواعد النحوية بالشواهد القرآنية والأدبية والأمثلة الحياتية.</p>' +
    '<p>ولا أرى أن رسالة المعلم تقتصر على نقل المعرفة وتعليم المناهج، بل تمتد إلى بناء الإنسان وتشكيل وعيه وغرس القيم والأخلاق الحميدة في نفسه؛ لذلك أحرص على توجيه طلابي ونصحهم، وتنمية روح المسؤولية والاحترام وحب التعلم لديهم، إيمانًا مني بأن أثر المعلم الحقيقي لا يُقاس بما يتركه من معلومات فحسب، بل بما يتركه من أثر طيب في نفوس طلابه وشخصياتهم.</p>' +
    '<p>رسالتي: أن أجعل تعلم اللغة العربية تجربة ممتعة ومثمرة، وأن أساهم في بناء جيل يجمع بين العلم والأخلاق، ويمتلك المعرفة والوعي والثقة بالنفس، ويستطيع أن يحقق أفضل ما لديه.</p>' + '</div>'
}));
urls.push(['/about/', '0.6']);

fs.mkdirSync('contact',{recursive:true});
fs.writeFileSync('contact/index.html', page({
  title: 'تواصل وجروبات الصفوف | ' + BRAND,
  desc: 'تواصل مع الأستاذ تميم عبدالتواب على واتساب والتليجرام، وجروبات الواتساب لكل صف.',
  urlPath: '/contact/', body: '<p class="crumbs"><a href="/">الرئيسية</a> / تواصل</p><h1 class="page-title">تواصل</h1><p class="page-sub">واتساب: <a href="https://wa.me/201121212035">01121212035</a> · التليجرام: <a href="' + D.links.telegram.url + '">قناة الأستاذ</a></p>' +
    '<section class="section"><div class="section-head"><h2>تابع أستاذ تميم عبدالتواب</h2></div>' +
    '<ul class="contact-list"><li><a class="tap" href="/araa/">' +
    '<span class="cicon"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="m12 4 2.5 5.1 5.5.8-4 3.9 1 5.5-5-2.7-5 2.7 1-5.5-4-3.9 5.5-.8z"/></svg></span>' +
    '<span class="ctext"><strong>تقييمات الطلبة</strong><span>آراء اللي بيستخدموا التطبيق</span></span>' +
    '<span class="ext" aria-hidden="true">‹</span></a></li></ul></section>'
}));
urls.push(['/contact/', '0.5']);
/* ---------- صفحة الآراء /reviews/ ---------- */
fs.mkdirSync('reviews',{recursive:true});
const reviewsBody = `
<div data-reviews-static>
<p class="crumbs"><a href="/">الرئيسية</a> / الآراء</p>
<h1 class="page-title">اكتب رأيك</h1>
<p class="page-sub">رأيك في التطبيق يوصل للأستاذ على طول، وبيظهر هنا بعد الإرسال.</p>
<div class="card twcard" data-twcard hidden>
<p class="twhead">كلمة من الأستاذ تميم عبدالتواب</p>
<p class="twbody" data-twbody></p>
</div>
<form id="rf" class="rcard" novalidate>
  <label class="rlab" for="rname">اسمك (اختياري)</label>
  <input id="rname" class="rinput" maxlength="40" autocomplete="name" placeholder="طالب">
  <span class="rlab">تقييمك</span>
  <div class="rstars" id="rstars" role="radiogroup" aria-label="التقييم من خمس نجوم">
    <button type="button" class="rstar" data-s="1" aria-label="نجمة واحدة">&#9733;</button>
    <button type="button" class="rstar" data-s="2" aria-label="نجمتان">&#9733;</button>
    <button type="button" class="rstar" data-s="3" aria-label="ثلاث نجوم">&#9733;</button>
    <button type="button" class="rstar" data-s="4" aria-label="أربع نجوم">&#9733;</button>
    <button type="button" class="rstar" data-s="5" aria-label="خمس نجوم">&#9733;</button>
  </div>
  <label class="rlab" for="rtext">رأيك</label>
  <textarea id="rtext" class="rinput rta" maxlength="600" rows="4" placeholder="اكتب رأيك في التطبيق…"></textarea>
  <div class="rrow"><button type="submit" class="btn" id="rsub">إرسال الرأي</button><span class="rmsg" id="rmsg"></span></div>
</form>
<div id="rtw" class="rtwbox" hidden></div>
<div id="rfeat" class="rfeatbox" hidden></div>
<h2 class="rhead">آراء الطلبة</h2>
<div id="rlist" class="rlist"><p class="rempty">بنجيب الآراء…</p></div>
</div>
<script defer src="/assets/reviews-page.min.js"></script>
`;
fs.writeFileSync('reviews/index.html', page({
  title: 'اكتب رأيك | ' + BRAND,
  desc: 'اكتب رأيك في تطبيق نبض اللغة العربية واقرأ آراء الطلبة وردود الأستاذ تميم عبدالتواب.',
  urlPath: '/reviews/', body: reviewsBody
}));
urls.push(['/reviews/', '0.5']);
/* /araa/ = نفس صفحة الآراء (مسار جديد عشان أي كاش قديم على /reviews/) */
fs.mkdirSync('araa',{recursive:true});
fs.writeFileSync('araa/index.html', page({
  title: 'اكتب رأيك | ' + BRAND,
  desc: 'اكتب رأيك في تطبيق نبض اللغة العربية واقرأ آراء الطلبة وردود الأستاذ تميم عبدالتواب.',
  urlPath: '/araa/', body: reviewsBody
}));
urls.push(['/araa/', '0.5']);

/* ---------- لوحة الإدارة /admin/ (مش مربوطة في أي قايمة، ومش في sitemap) ---------- */
fs.mkdirSync('admin',{recursive:true});
const adminBody = `
<div data-admin-static>
<p class="crumbs"><a href="/">الرئيسية</a> / الإدارة</p>
<h1 class="page-title">الإدارة</h1>
<p class="rempty" id="abuild" style="margin:0 0 10px;font-size:12px">نسخة الصفحة: <bdi>@@ADMIN_STAMP@@</bdi></p>
<form id="lf" class="rcard alogin" novalidate>
  <label class="rlab" for="lpw">كلمة السر</label>
  <input id="lpw" class="rinput" type="password" autocomplete="current-password">
  <div class="rrow"><button type="submit" class="btn" id="lsub">دخول</button><span class="rmsg" id="lmsg"></span></div>
</form>
<p class="rempty" id="boot" hidden><span id="bootTxt">بندخل على حسابك…</span> <a href="#" id="retry" hidden>جرّب تاني</a></p>
<div id="panel" hidden>
<div class="card" id="stBox" style="margin:0 0 12px;background:#FDF2DC;border:1px solid #C9A227">
    <h3 class="rhead" style="margin-top:0">فتحات الموقع</h3>
    <div class="arow" style="gap:16px">
      <span class="rtext">النهاردة: <b id="stToday">—</b></span>
      <span class="rtext">آخر ٧ أيام: <b id="stWeek">—</b></span>
    </div>
    <p class="hint" style="margin:6px 0 0">من غير فتحات جهازك ومتصفحات الاختبار.</p>
  </div>
    <div class="arow" style="justify-content:space-between;margin:0 0 12px">
    <span class="rempty" id="count"></span>
    <button type="button" class="btn btn-line btn-sm" id="out">خروج</button>
  </div>
  <div class="atabs">
    <button type="button" class="atab on" data-tab="reviews">الآراء</button>
    <button type="button" class="atab" data-tab="content">المحتوى</button>
    <button type="button" class="atab" data-tab="pass">كلمة السر</button>
    <button type="button" class="atab" data-tab="lessons">الدروس</button>
  </div>
  <div class="rcard" id="twBox">
    <h3 style="margin:0 0 4px;font-size:15px">تعليق الأستاذ المباشر</h3>
    <p class="rempty" style="margin:0 0 8px">بينشر في صفحة الآراء باسم «الأستاذ تميم عبدالتواب» ويثبت فوق القايمة.</p>
    <textarea id="twText" class="rinput rta" rows="3" maxlength="600" placeholder="اكتب تعليقك…"></textarea>
    <div class="arow"><button type="button" class="btn btn-sm" id="twSave">انشر التعليق</button><span class="rmsg" id="twMsg"></span></div>
  </div>
  <div id="rvFilters" style="display:flex;flex-wrap:wrap;gap:8px;margin:0 0 10px"></div>
  <div id="alist" class="rlist"></div>
  <div id="lpanel" hidden>
    <div class="rcard">
      <h3 style="margin:0 0 6px;font-size:15px">الدروس</h3>
      <p class="rempty" style="margin:0 0 8px">كل درس على الموقع: تقدر تخفيه أو ترجّعه، وترفع له صورة أو PDF.</p>
      <input id="lq" class="rinput" placeholder="دوّر باسم الدرس أو الصف أو المفتاح (p4:5)…">
    </div>
    <div id="llist" class="rlist"></div>
  </div>
  <div id="cpanel" hidden>
    <div class="rcard">
      <h3 style="margin:0 0 4px;font-size:15px">إعلان الرئيسية</h3>
      <label class="rlab"><input type="checkbox" id="cbShow" checked> الإعلان ظاهر</label>
      <label class="rlab" for="cbTitle">العنوان</label>
      <input id="cbTitle" class="rinput" maxlength="60">
      <label class="rlab" for="cbLine">السطر</label>
      <input id="cbLine" class="rinput" maxlength="140">
    </div>
    <div class="rcard">
      <h3 style="margin:0 0 4px;font-size:15px">كلمة الأستاذ على الرئيسية</h3>
      <p class="rempty" style="margin:0 0 8px">بتظهر في كارت تحت «اختار صفك» في الصفحة الرئيسية. سيبها فاضية لو مش عايز الكارت يظهر.</p>
      <textarea id="twHome" class="rinput rta" rows="3" maxlength="600" placeholder="اكتب كلمتك…"></textarea>
    </div>
    <h3 class="rhead">المذكرات</h3>
    <div id="cbks"></div>
    <div class="arow" style="margin:14px 0"><button type="button" class="btn btn-line btn-sm" id="cAdd">+ إضافة مذكرة</button></div>
    <div class="arow"><button type="button" class="btn" id="cSave">حفظ المحتوى</button>
      <button type="button" class="btn btn-line" id="cUndo">تراجع</button>
      <span class="rmsg" id="cMsg"></span></div>
    <h3 class="rhead">معاينة</h3>
    <div id="cPrev" class="rlist"></div>
  </div>
  <div id="pBox" hidden>
    <div class="rcard">
      <h3 style="margin:0 0 4px;font-size:15px">تغيير كلمة السر</h3>
      <p class="rempty" style="margin:0 0 10px">اكتب كلمة السر الحالية، وبعدين الجديدة مرتين. باقي الأجهزة اللي داخلة بحسابك هتخرج لوحدها، والجهاز ده هيفضل داخل.</p>
      <label class="rlab" for="pwCur">كلمة السر الحالية</label>
      <input id="pwCur" class="rinput" type="password" autocomplete="current-password" dir="ltr">
      <label class="rlab" for="pwNew">كلمة السر الجديدة</label>
      <input id="pwNew" class="rinput" type="password" autocomplete="new-password" dir="ltr">
      <label class="rlab" for="pwNew2">تأكيد الجديدة</label>
      <input id="pwNew2" class="rinput" type="password" autocomplete="new-password" dir="ltr">
      <div class="arow"><button type="button" class="btn" id="pwSave">تغيير كلمة السر</button><span class="rmsg" id="pwMsg"></span></div>
      <p class="hint" style="margin:8px 0 0">٨ حروف على الأقل.</p>
    </div>
  </div>
</div>
<script>
(function(){
  var API_P='https://nabd-allugha.pages.dev/api/admin';
  var API_W='https://nabd-admin.nabd-allugha.workers.dev/adm/admin';
  /* مسار بديل على نفس الـWorker مش بيبدأ بـ/api/ — تطبيق الأندرويد بيعترض أي مسار /api/ */
  var API_A='https://nabd-admin.nabd-allugha.workers.dev/adm/admin';
  var APIK='nabd_admin_api';
  var KEY='nabd_admin_token';
  var lf=document.getElementById('lf'), lpw=document.getElementById('lpw'), lmsg=document.getElementById('lmsg'), lsub=document.getElementById('lsub');
  var panel=document.getElementById('panel'), alist=document.getElementById('alist'), cnt=document.getElementById('count');
  var boot=document.getElementById('boot'), bootTxt=document.getElementById('bootTxt'), retry=document.getElementById('retry');
  function tok(){ try{ return localStorage.getItem(KEY)||''; }catch(e){ return ''; } }
  function settok(t){ try{ if(t) localStorage.setItem(KEY,t); else localStorage.removeItem(KEY); }catch(e){} }
  function esc(s){ return String(s).replace(/[&<>"']/g,function(c){ return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]; }); }
  function starsHtml(n){ var s=''; for(var i=1;i<=5;i++) s+=(i<=n?'&#9733;':'&#9734;'); return s; }
  function fmt(ts){ try{ return new Date(ts).toLocaleDateString('ar-EG',{year:'numeric',month:'long',day:'numeric'}); }catch(e){ return ''; } }
  function apiOrder(body){
    /* الوكيل على workers.dev بيمرّر كل حاجة لـpages.dev وبيمسك الآراء على KV،
       ف هو المسار الأساسي للآراء. لكن المحتوى (content-*) لازم يروح لـpages.dev
       لأنه اللي بيكتب content.json على GitHub — وهو نفس المكان اللي الصفحة بتقرأ منه.
       (الـWorker بيكتب المحتوى في KV، والصفحة مش بتقرأ من هناك — فالتعديل كان بيضيع.) */
    var a=String((body&&body.action)||'');
    /* تسجيل الدخول وتغيير كلمة السر: الـWorker هو المرجع (KV) — مفيش pages.dev خالص */
    if(a==='login'||a==='change-password'||a.indexOf('lesson')===0) return [API_A];
    if(a.indexOf('content-')===0) return [API_P,API_W];
    return [API_W,API_P];
  }
  function post(url,body,withAuth){
    var ctl=(typeof AbortController!=='undefined')?new AbortController():null;
    var t=ctl?setTimeout(function(){ try{ctl.abort()}catch(e){} },8000):null;
    var h={'Content-Type':'application/json'};
    if(withAuth) h['Authorization']='Bearer '+tok();
    return fetch(url,{method:'POST',headers:h,body:JSON.stringify(body),signal:ctl?ctl.signal:undefined})
      .then(function(r){ return r.text().then(function(tx){ if(t) clearTimeout(t); var j=null; try{ j=JSON.parse(tx); }catch(e){ throw new Error('bad_json'); } return {ok:r.ok,j:j}; }); })
      .catch(function(e){ if(t) clearTimeout(t); throw e; });
  }
  function tryHosts(body,withAuth){
    /* بنجرّب المضيفين بالترتيب. لو واحد رجّع 401 بنكمّل على التاني قبل ما نقرر،
       عشان توكن الجلسة ما يتشالش من الجهاز بسبب رفض مؤقت من مضيف واحد. */
    var list=apiOrder(body), i=0, unauth=null;
    function next(){
      if(i>=list.length) return unauth?Promise.resolve(unauth):Promise.reject(new Error('all_hosts_failed'));
      var u=list[i++];
      return post(u,body,withAuth).then(function(o){
          if(!o.ok && o.j && o.j.error==='unauthorized'){ if(!unauth) unauth=o; return next(); }
          try{ localStorage.setItem(APIK, u===API_W?'w':'p'); }catch(e){}
          return o;
        })
        .catch(function(){ return next(); });
    }
    return next();
  }
  function call(body){ return tryHosts(body,true); }
  window.__NABD_CALL=call;
  function item(it){
    var hid=it.approved===false;
    var h='<div class="aitem" data-id="'+esc(it.id)+'">';
    h+='<div class="rname">'+esc(it.name||'طالب')+(hid?' <span class="rmsg err" style="display:inline">مخفي عن الموقع</span>':'')+'</div>';
    h+='<div class="rmeta"><span class="rst">'+starsHtml(it.stars|0)+'</span><span>'+esc(fmt(it.ts))+'</span></div>';
    h+='<p class="rtext">'+esc(it.text||'')+'</p>';
    h+='<textarea class="rinput rta" rows="2" maxlength="600" placeholder="اكتب ردّك…">'+esc(it.reply&&it.reply.text?it.reply.text:'')+'</textarea>';
    h+='<div class="arow"><button type="button" class="btn btn-sm js-save">حفظ الردّ</button>';
    if(it.reply&&it.reply.text) h+='<button type="button" class="btn btn-line btn-sm js-clear">شيل الردّ</button>';
    h+=hid
      ? '<button type="button" class="btn btn-line btn-sm js-show">إظهار على الموقع</button>'
      : '<button type="button" class="btn btn-line btn-sm js-hide">إخفاء من الموقع</button>';
    h+=it.featured
      ? '<button type="button" class="btn btn-sm js-feat">★ مميز — الغِ التمييز</button>'
      : '<button type="button" class="btn btn-line btn-sm js-feat">☆ خلّيه مميز</button>';
    h+='<button type="button" class="btn btn-danger btn-sm js-del">مسح الرأي</button><span class="rmsg js-m"></span></div>';
    h+='</div>';
    return h;
  }
  function errMsg(o){
    var e=(o&&o.j&&o.j.error)||'';
    if(e==='quota') return 'الحصة خلصت — الكتابة هترجع ٢ الصبح. جرّب بعد كده.';
    if(e==='unauthorized') return 'الجلسة انتهت — ادخل بكلمة السر تاني.';
    if(e==='kv_failed') return 'مشكلة في التخزين — جرّب تاني.';
    return 'ماحصلش — جرّب تاني';
  }
  function archItem(it){
    var h='<div class="aitem" data-aid="'+esc(it.id)+'">';
    h+='<div class="rname">'+esc(it.name||'طالب')+' <span class="rmsg" style="display:inline">— ممسوح '+esc(fmt(it.deletedAt||it.ts))+'</span></div>';
    h+='<div class="rmeta"><span class="rst">'+starsHtml(it.stars|0)+'</span><span>'+esc(fmt(it.ts))+'</span></div>';
    h+='<p class="rtext">'+esc(it.text||'')+'</p>';
    h+='<div class="arow"><button type="button" class="btn btn-line btn-sm js-rest">رجّعه</button><span class="rmsg js-am"></span></div>';
    h+='</div>';
    return h;
  }
  /* فلترة الآراء — نفس أسماء وشكل v584 (257bcde50f0) وبنفس الترتيب اللي طلبه الأستاذ */
  var FILTERS=[['all','الكل'],['feat','المميزة'],['noreply','من غير رد'],['replied','المردود عليها'],['hidden','مخفي'],['deleted','ممسوح']];
  var curF='all', ALL=[], ARCH=[];
  var fbar=document.getElementById('rvFilters');
  function chip(on){
    return 'style="font:inherit;font-size:13px;padding:8px 12px;border-radius:999px;cursor:pointer;white-space:nowrap;'+
      (on?'background:#203864;color:#fff;border:1px solid #203864;font-weight:700':'background:#fff;color:#203864;border:1px solid #C9A227')+'"';
  }
  function isHid(x){ return x.approved===false || x.hidden===true; }
  function fcounts(){
    return {
      all: ALL.length,
      feat: ALL.filter(function(x){ return x.featured===true; }).length,
      replied: ALL.filter(function(x){ return !!x.reply; }).length,
      noreply: ALL.filter(function(x){ return !x.reply; }).length,
      hidden: ALL.filter(isHid).length,
      deleted: ARCH.length
    };
  }
  function renderFilters(){
    if(!fbar) return;
    var c=fcounts();
    fbar.innerHTML=FILTERS.map(function(f){
      return '<button type="button" data-f="'+f[0]+'" '+(curF===f[0]?chip(true):chip(false))+'>'+f[1]+' ('+c[f[0]]+')</button>';
    }).join('');
    fbar.querySelectorAll('[data-f]').forEach(function(b){
      b.addEventListener('click',function(){ curF=b.getAttribute('data-f')||'all'; paint(); });
    });
  }
  function paint(){
    renderFilters();
    var show = (curF==='deleted') ? ARCH
      : (curF==='all') ? ALL
      : (curF==='feat') ? ALL.filter(function(x){ return x.featured===true; })
      : (curF==='replied') ? ALL.filter(function(x){ return !!x.reply; })
      : (curF==='noreply') ? ALL.filter(function(x){ return !x.reply; })
      : ALL.filter(isHid);
    if(curF==='deleted'){
      if(!show.length){ alist.innerHTML='<p class="rempty">مفيش آراء ممسوحة.</p>'; return; }
      alist.innerHTML='<h3 class="rhead">آراء ممسوحة (تقدر ترجّعها)</h3>'+show.map(archItem).join('');
      var an=alist.getElementsByClassName('aitem');
      for(var q=0;q<an.length;q++){ (function(n){
        var aid=n.getAttribute('data-aid'), am=n.querySelector('.js-am');
        n.querySelector('.js-rest').addEventListener('click',function(){
          call({action:'restore',id:aid}).then(function(o){
            if(o.ok&&o.j.ok){ load(); }
            else { am.className='rmsg js-am err'; am.textContent=errMsg(o); }
          }).catch(function(){ am.className='rmsg js-am err'; am.textContent='مشكلة اتصال'; });
        });
      })(an[q]); }
      return;
    }
    if(!show.length){ alist.innerHTML='<p class="rempty">'+(ALL.length?'مفيش آراء في الخانة دي.':'مفيش آراء لسه.')+'</p>'; return; }
    var h=''; for(var i=0;i<show.length;i++) h+=item(show[i]);
    alist.innerHTML=h;
    var nodes=alist.getElementsByClassName('aitem');
    for(var z=0;z<nodes.length;z++){ (function(n){
      var id=n.getAttribute('data-id'), ta=n.querySelector('textarea'), m=n.querySelector('.js-m');
      function cur_feat(x){ for(var q=0;q<ALL.length;q++) if(ALL[q].id===x) return !!ALL[q].featured; return false; }
      function say(t,err){ m.className='rmsg js-m'+(err?' err':' ok'); m.textContent=t; }
      n.querySelector('.js-save').addEventListener('click',function(){
        var v=(ta.value||'').trim(); if(!v){ say('اكتب الردّ الأول',1); return; }
        say('بنحفظ…');
        call({action:'reply',id:id,text:v}).then(function(o){ if(!o.ok||!o.j.ok){ say(errMsg(o),1); return; } say('اتحفظ'); load(); })
          .catch(function(){ say('مشكلة اتصال',1); });
      });
      var clr=n.querySelector('.js-clear');
      if(clr) clr.addEventListener('click',function(){ call({action:'unreply',id:id}).then(function(o){ if(o.ok&&o.j.ok) load(); else say(errMsg(o),1); }).catch(function(){ say('مشكلة اتصال',1); }); });
      var hb=n.querySelector('.js-hide');
      if(hb) hb.addEventListener('click',function(){ call({action:'approve',id:id,approved:false}).then(function(o){ if(o.ok&&o.j.ok) load(); else say(errMsg(o),1); }).catch(function(){ say('مشكلة اتصال',1); }); });
      var fb=n.querySelector('.js-feat');
      if(fb) fb.addEventListener('click',function(){ call({action:'featured',id:id,featured:!cur_feat(id)}).then(function(o){ if(o.ok&&o.j.ok) load(); else say(errMsg(o),1); }).catch(function(){ say('مشكلة اتصال',1); }); });
      var sb=n.querySelector('.js-show');
      if(sb) sb.addEventListener('click',function(){ call({action:'approve',id:id,approved:true}).then(function(o){ if(o.ok&&o.j.ok) load(); else say(errMsg(o),1); }).catch(function(){ say('مشكلة اتصال',1); }); });
      n.querySelector('.js-del').addEventListener('click',function(){
        if(!confirm('تمسح الرأي ده من القايمة؟ بيتحفظ في «ممسوحة» وتقدر ترجّعه.')) return;
        call({action:'delete',id:id}).then(function(o){ if(o.ok&&o.j.ok) load(); else alert(errMsg(o)); }).catch(function(){ alert('مشكلة اتصال'); });
      });
    })(nodes[z]); }
  }
  function render(items, archive){
    ALL=items||[]; ARCH=archive||[];
    /* تعليق الأستاذ: نعبّي خانته ونحفظ الـid عشان التعديل */
    (function(){
      var t=null; for(var i=0;i<ALL.length;i++) if(ALL[i] && ALL[i].teacher===true){ t=ALL[i]; break; }
      var ta=document.getElementById('twText'); if(!ta) return;
      ta.value = t ? (t.text||'') : '';
      ta.setAttribute('data-tid', t ? t.id : '');
    })();
    var hid=0, z;
    for(z=0;z<ALL.length;z++) if(isHid(ALL[z])) hid++;
    cnt.textContent='عدد الآراء: '+ALL.length+(hid?' (منهم '+hid+' مخفي)':'')+(ARCH.length?' · ممسوح ومحفوظ: '+ARCH.length:'');
    paint();
  }
  function load(){
    call({action:'list'}).then(function(o){
      if(!o.ok||!o.j.ok){
        if(o.j && o.j.error==='unauthorized'){ settok(''); showLogin('الجلسة انتهت — اكتب كلمة السر تاني',1); }
        else { showBootErr(); }
        return;
      }
      show(true); render(o.j.items||[], o.j.archive||[]);
    }).catch(function(){ if(tok()) showBootErr(); else showLogin('',0); });
  }
  function show(on){ panel.hidden=!on; lf.hidden=on; boot.hidden=true; }
  window.__NABD_LOAD=load;
  function showLogin(m,err){ panel.hidden=true; lf.hidden=false; boot.hidden=true; lmsg.className='rmsg'+(err?' err':''); lmsg.textContent=m||''; }
  function showBoot(){ panel.hidden=true; lf.hidden=true; boot.hidden=false; bootTxt.textContent='بندخل على حسابك…'; retry.hidden=true; }
  function showBootErr(){ panel.hidden=true; lf.hidden=true; boot.hidden=false; bootTxt.textContent='مش قادر أوصل للسيرفر.'; retry.hidden=false; }
  retry.addEventListener('click',function(e){ e.preventDefault(); showBoot(); load(); });
  lf.addEventListener('submit',function(e){
    e.preventDefault();
    var p=lpw.value||'';
    if(!p){ lmsg.className='rmsg err'; lmsg.textContent='اكتب كلمة السر'; return; }
    lsub.disabled=true; lmsg.className='rmsg'; lmsg.textContent='بندخل…';
    /* tryHosts بترجّع {ok,j} جاهزة — مش Response، فمفيش r.json() هنا */
    tryHosts({action:'login',password:p},false)
      .then(function(o){
        lsub.disabled=false;
        if(!o||!o.ok||!o.j||!o.j.ok){
          var ee=(o&&o.j&&o.j.error)||'';
          lmsg.className='rmsg err';
          lmsg.textContent = ee==='quota' ? 'الحصة خلصت — جرّب بعد ٢ الصبح' : (ee==='auth_unavailable' ? 'السيرفر مش متاح دلوقتي — جرّب بعد شوية' : 'كلمة السر غلط');
          return;
        }
        settok(o.j.token); try{ localStorage.setItem('nabd:adminUnlocked','1'); }catch(e){} lpw.value=''; lmsg.textContent=''; showBoot(); load();
      })
      .catch(function(){ lsub.disabled=false; lmsg.className='rmsg err'; lmsg.textContent='مش قادر أوصل للسيرفر — اتأكد من النت، واقفل الصفحة وافتحها تاني.'; });
  });
  document.getElementById('out').addEventListener('click',function(){ settok(''); try{ localStorage.removeItem('nabd:adminUnlocked'); }catch(e){} showLogin('',0); });
  (function(){
    var btn=document.getElementById('pwSave'); if(!btn) return;
    var c=document.getElementById('pwCur'), n1=document.getElementById('pwNew'), n2=document.getElementById('pwNew2'), m=document.getElementById('pwMsg');
    function say(t,err){ m.className='rmsg'+(err?' err':' ok'); m.textContent=t; }
    btn.addEventListener('click',function(){
      var cur=c.value||'', nw=n1.value||'', nw2=n2.value||'';
      if(!cur){ say('اكتب كلمة السر الحالية',1); return; }
      if(nw.length<8){ say('الجديدة لازم ٨ حروف على الأقل',1); return; }
      if(nw!==nw2){ say('التأكيد مش مطابق',1); return; }
      btn.disabled=true; say('بنغيّر…');
      call({action:'change-password', current:cur, next:nw}).then(function(o){
        btn.disabled=false;
        if(!o||!o.j){ say('مشكلة اتصال',1); return; }
        if(o.j.ok){
          c.value=''; n1.value=''; n2.value='';
          if(o.j.token){ settok(o.j.token); say('اتغيرت — الأجهزة التانية خرجت، والجهاز ده لسه داخل'); }
          else { settok(''); showLogin('كلمة السر اتغيرت — ادخل بالجديدة',0); }
          return;
        }
        var e=o.j.error;
        if(e==='bad_password'){ say('كلمة السر الحالية غلط',1); return; }
        if(e==='weak_password'){ say('الجديدة لازم ٨ حروف على الأقل',1); return; }
        if(e==='unauthorized'){ settok(''); showLogin('الجلسة انتهت — اكتب كلمة السر تاني',1); return; }
        if(e==='auth_unavailable'){ say('مش قادر أوصل للسيرفر — جرّب تاني',1); return; }
        if(e==='quota'){ say('الحصة خلصت — الكتابة هترجع ٢ الصبح',1); return; }
        say('ماحصلش — جرّب تاني',1);
      }).catch(function(){ btn.disabled=false; say('مشكلة اتصال',1); });
    });
  })();
  if(tok()){ showBoot(); load(); } else { show(false); }
})();
</script>
<script>
(function(){
  var KEY='nabd_admin_token', RVA='https://nabd-reviews.nabd-allugha.workers.dev';
  function tok(){ try{ return localStorage.getItem(KEY)||''; }catch(e){ return ''; } }
  function loadStats(){
    var box=document.getElementById('stBox'); if(!box) return;
    var t=tok(); if(!t) return;
    fetch(RVA+'/stats?days=7',{headers:{'Authorization':'Bearer '+t},cache:'no-store'})
      .then(function(r){ return r.json(); })
      .then(function(j){
        if(!j||!j.ok) return;
        var today=new Date(Date.now()+2*3600e3).toISOString().slice(0,10);
        var d=(j.byDay&&j.byDay[today])||{};
        var a=document.getElementById('stToday'), b=document.getElementById('stWeek');
        if(a) a.textContent=String(d.pageviews||0);
        if(b) b.textContent=String((j.totals&&j.totals.pageviews)||0);
      }).catch(function(){});
  }
  window.addEventListener('load',function(){ setTimeout(loadStats,1200); });
})();
</script>
<script>
(function(){
  var KEY='nabd_admin_token';
  function tok(){ try{ return localStorage.getItem(KEY)||''; }catch(e){ return ''; } }
  function call(body){
    if(window.__NABD_CALL) return window.__NABD_CALL(body);
    return fetch('https://nabd-allugha.pages.dev/api/admin',{method:'POST',headers:{'Content-Type':'application/json','Authorization':'Bearer '+tok()},body:JSON.stringify(body)})
      .then(function(r){ return r.json(); });
  }
  var msg=document.getElementById('cMsg'), cbks=document.getElementById('cbks'), prev=document.getElementById('cPrev');
  var tShow=document.getElementById('cbShow'), tTitle=document.getElementById('cbTitle'), tLine=document.getElementById('cbLine');
  var tWord=document.getElementById('twHome');
  var doc=null;
  function esc(s){ return String(s==null?'':s).replace(/[&<>"']/g,function(c){return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c];}); }
  function seed(){
    var D=window.NABD||{};
    return {banner:{show:true,title:'مذكرات المراجعة جاهزة',line:'خامسة ابتدائي وتالتة إعدادي — الشرح والأسئلة والإجابات'},
      booklets:(D.booklets||[]).map(function(b){
        var pw='',wi='';
        if(b.priceText&&b.priceText.lines&&b.priceText.lines.length){ pw=b.priceText.lines[0]||''; wi=b.priceText.lines[1]||''; }
        else if(typeof b.price==='number'){ pw=String(b.price)+' جنيه'; }
        return {id:b.id,show:true,title:b.title,subtitle:b.grade||'',points:(b.points||[]).slice(),priceWithout:pw,priceWith:wi,cover:'',pdf:''};
      })};
  }
  function row(b){
    var NL=String.fromCharCode(10);
    var d=document.createElement('div'); d.className='citem'; d.setAttribute('data-id',b.id||'');
    d.innerHTML='<div class="arow"><strong class="cb-name">'+esc(b.title||b.id||'مذكرة')+'</strong>'+
      '<label class="rlab" style="margin:0"><input type="checkbox" class="cb-show"'+(b.show!==false?' checked':'')+'> يظهر</label></div>'+
      '<label class="rlab">العنوان</label><input class="rinput cb-title" maxlength="90" value="'+esc(b.title)+'">'+
      '<label class="rlab">العنوان الفرعي</label><input class="rinput cb-sub" maxlength="60" value="'+esc(b.subtitle)+'">'+
      '<label class="rlab">البنود (سطر لكل بند)</label><textarea class="rinput rta cb-points" rows="4" maxlength="2000">'+esc((b.points||[]).join(NL))+'</textarea>'+
      '<div class="arow"><span style="flex:1 1 45%"><label class="rlab">بدون إجابات</label><input class="rinput cb-pw" maxlength="40" value="'+esc(b.priceWithout)+'"></span>'+
      '<span style="flex:1 1 45%"><label class="rlab">بالإجابات</label><input class="rinput cb-pi" maxlength="40" value="'+esc(b.priceWith)+'"></span></div>'+
      '<label class="rlab">صورة الغلاف (لينك)</label><input class="rinput cb-cover" dir="ltr" maxlength="300" value="'+esc(b.cover)+'">'+
      '<label class="rlab">ملف PDF (لينك)</label><input class="rinput cb-pdf" dir="ltr" maxlength="300" value="'+esc(b.pdf)+'">';
    return d;
  }
  function render(){
    if(!doc) return;
    if(tWord) tWord.value=(doc.teacherWord&&doc.teacherWord.text)?doc.teacherWord.text:'';
    tShow.checked = doc.banner.show !== false;
    tTitle.value = doc.banner.title || '';
    tLine.value = doc.banner.line || '';
    cbks.innerHTML='';
    doc.booklets.forEach(function(b){ cbks.appendChild(row(b)); });
    drawPrev();
  }
  function collect(){
    var bks=[];
    var nodes=cbks.querySelectorAll('.citem');
    for(var i=0;i<nodes.length;i++){
      var n=nodes[i];
      bks.push({
        id:n.getAttribute('data-id')||('bk'+Date.now()+i),
        show:n.querySelector('.cb-show').checked,
        title:n.querySelector('.cb-title').value.trim(),
        subtitle:n.querySelector('.cb-sub').value.trim(),
        points:n.querySelector('.cb-points').value.split(String.fromCharCode(10)).map(function(x){return x.trim();}).filter(Boolean),
        priceWithout:n.querySelector('.cb-pw').value.trim(),
        priceWith:n.querySelector('.cb-pi').value.trim(),
        cover:n.querySelector('.cb-cover').value.trim(),
        pdf:n.querySelector('.cb-pdf').value.trim()
      });
    }
    return {banner:{show:tShow.checked,title:tTitle.value.trim(),line:tLine.value.trim()},teacherWord:{text:(tWord?tWord.value.trim():'')},booklets:bks};
  }
  function drawPrev(){
    var d=collect(); var h='';
    if(d.banner.show!==false && (d.banner.title||d.banner.line)){
      h+='<div class="memo-banner"><div class="mb-txt"><h3>'+esc(d.banner.title)+'</h3><p>'+esc(d.banner.line)+'</p></div>'+
         '<a class="btn btn-sm mb-btn" href="#" onclick="return false">اذهب للمذكرات</a></div>';
    }
    d.booklets.forEach(function(b){
      if(b.show===false) return;
      h+='<div class="card"><div class="booklet"><div class="cover"><strong>'+esc(b.title)+'</strong><small>'+esc(b.subtitle)+'</small></div>'+
         '<div class="binfo"><h3>'+esc(b.title)+'</h3>'+
         (b.points.length?'<ul class="memo-list">'+b.points.map(function(x){return '<li>'+esc(x)+'</li>';}).join('')+'</ul>':'')+
         ((b.priceWithout||b.priceWith)?'<p class="price memo-price"><strong>'+esc(b.priceWithout)+'</strong><strong>'+esc(b.priceWith)+'</strong></p>':'')+
         '</div></div></div>';
    });
    prev.innerHTML=h || '<p class="rempty">مفيش محتوى للمعاينة.</p>';
  }
  function say(t,err){ msg.className='rmsg'+(err?' err':' ok'); msg.textContent=t; }
  cbks.addEventListener('input',drawPrev); cbks.addEventListener('change',drawPrev);
  [tTitle,tLine,tShow].forEach(function(el){ el.addEventListener('input',drawPrev); el.addEventListener('change',drawPrev); });
  document.getElementById('cAdd').addEventListener('click',function(){
    var d=collect(); d.booklets.push({id:'bk'+Date.now(),show:true,title:'مذكرة جديدة',subtitle:'',points:[],priceWithout:'',priceWith:'',cover:'',pdf:''});
    doc=d; render(); say('مذكرة جديدة اتضافت — اكتب بياناتها وبعدين احفظ');
  });
  document.getElementById('cSave').addEventListener('click',function(){
    if(!loadOk){ say('القراءة من السيرفر فشلت — الحفظ مقفول لحد ما القراءة تنجح. أعد تحميل الصفحة.',1); return; }
    var d=collect();
    var had=(doc&&doc.booklets)?doc.booklets.length:0;
    if(had && !d.booklets.length && !confirm('هتحفظ من غير أي مذكرة — القايمة هتفضى. متأكد؟')) return;
    say('بنحفظ…');
    call({action:'content-save',doc:d}).then(function(o){
      if(!o||!o.ok){
        if(o&&o.error==='empty_booklets'){ say('مرفوض: الحفظ كان هيمسح كل المذكرات.',1); return; }
        say('الحفظ ماحصلش — جرّب تاني',1); return;
      }
      doc=o.doc; render();
      say('اتحفظ ✓ — بيظهر على الموقع فورًا'+(o.undoSteps?' · نسخ للتراجع: '+o.undoSteps:''));
    }).catch(function(){ say('مشكلة اتصال',1); });
  });
  document.getElementById('cUndo').addEventListener('click',function(){
    call({action:'content-undo'}).then(function(o){
      if(!o||!o.ok){ say('مفيش حاجة نتراجع عنها',1); return; }
      doc=o.doc; loadOk=true; render();
      say('اترجعت النسخة اللي قبل آخر حفظ ✓'+(o.undoSteps?' · باقي '+o.undoSteps:''));
    }).catch(function(){ say('مشكلة اتصال',1); });
  });
  (function(){
    var b=document.getElementById('twSave'); if(!b) return;
    b.addEventListener('click',function(){
      var ta=document.getElementById('twText'), m=document.getElementById('twMsg');
      var v=(ta.value||'').trim();
      if(v.length<3){ m.className='rmsg err'; m.textContent='اكتب التعليق الأول'; return; }
      m.className='rmsg'; m.textContent='بنحفظ…';
      call({action:'comment-save', id: ta.getAttribute('data-tid')||'', text: v}).then(function(o){
        if(!o.ok||!o.j.ok){ m.className='rmsg err'; m.textContent='ماحصلش — جرّب تاني'; return; }
        m.className='rmsg ok'; m.textContent='اتنشر ✓ — ظاهر في صفحة الآراء'; (window.__NABD_LOAD||function(){})();
      }).catch(function(){ m.className='rmsg err'; m.textContent='مشكلة اتصال'; });
    });
  })();
  var tabs=document.querySelectorAll('.atab');
  for(var i=0;i<tabs.length;i++){ (function(t){ t.addEventListener('click',function(){
    for(var k=0;k<tabs.length;k++) tabs[k].className='atab'+(tabs[k]===t?' on':'');
    var tabName=t.getAttribute('data-tab');
    var isC=tabName==='content', isP=tabName==='pass', isL=tabName==='lessons';
    document.getElementById('cpanel').hidden=!isC;
    var lpn=document.getElementById('lpanel'); if(lpn) lpn.hidden=!isL;
    var pbox=document.getElementById('pBox'); if(pbox) pbox.hidden=!isP;
    document.getElementById('alist').hidden=isC||isP||isL;
    var rfb=document.getElementById('rvFilters'); if(rfb) rfb.hidden=isC||isP||isL;
    var twb=document.getElementById('twBox'); if(twb) twb.hidden=isC||isP||isL;
    document.querySelector('#panel .arow').style.display=(isC||isP||isL)?'none':'';
    if(isC) loadC();
    if(isL) loadL();
    if(isP){ var pmsg=document.getElementById('pwMsg'); if(pmsg){ pmsg.className='rmsg'; pmsg.textContent=''; } }
  }); })(tabs[i]); }
  /* ===== تاب الدروس ===== */
  var LESSONS=null, LSTATE=null;
  function esc2(t){ return String(t==null?'':t).replace(/[&<>"]/g,function(c){return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]}); }
  function loadL(){
    var box=document.getElementById('llist'); if(!box) return;
    if(LESSONS && LSTATE){ paintL(); return; }
    box.innerHTML='<p class="rempty">بنجهّز قايمة الدروس…</p>';
    var _src = window.__LESSONS_ADMIN ? Promise.resolve({lessons:window.__LESSONS_ADMIN}) : fetch('/assets/lessons-admin.json',{cache:'no-store'}).then(function(r){ return r.json(); });
    _src.then(function(j){
      LESSONS=(j&&j.lessons)||[];
      return call({action:'lessons-index'});
    }).then(function(o){
      LSTATE=(o&&o.j)||{};
      paintL();
    }).catch(function(){ box.innerHTML='<p class="rempty">مش قادر أجيب قايمة الدروس.</p>'; });
  }
  function paintL(){
    var box=document.getElementById('llist'); if(!box) return;
    var q=(document.getElementById('lq').value||'').trim();
    var pub=(LSTATE&&LSTATE.published)||{}, dr=(LSTATE&&LSTATE.drafts)||{};
    var rows=(LESSONS||[]).filter(function(x){ return !q || (x.title||'').indexOf(q)>-1 || (x.grade||'').indexOf(q)>-1 || (x.key||'').indexOf(q)>-1; });
    if(!rows.length){ box.innerHTML='<p class="rempty">مفيش نتايج.</p>'; return; }
    var byG={}; rows.forEach(function(x){ (byG[x.grade]=byG[x.grade]||[]).push(x); });
    var h='';
    Object.keys(byG).forEach(function(g){
      h+='<h3 class="rhead">'+esc2(g)+' ('+byG[g].length+')</h3>';
      byG[g].forEach(function(x){
        var st = x.hidden ? 'مخفي' : 'منشور';
        var extra = dr[x.key] ? ' · مسودة محفوظة' : (pub[x.key] ? ' · تعديل منشور' : '');
        h+='<div class="aitem" data-k="'+esc2(x.key)+'"><div class="rname">'+esc2(x.title)+
           ' <span class="rmsg" style="display:inline">'+esc2(x.key)+' — '+st+extra+'</span></div>'+
           '<div class="arow"><button type="button" class="btn btn-line btn-sm js-tog">'+(x.hidden?'إرجاع ونشر':'إخفاء')+'</button>'+
           '<label class="btn btn-line btn-sm" style="cursor:pointer;margin:0">رفع صورة/PDF<input type="file" class="js-up" accept="image/png,image/jpeg,image/webp,application/pdf" hidden></label>'+
           '<span class="rmsg js-lm"></span></div></div>';
      });
    });
    box.innerHTML=h;
    box.querySelectorAll('.js-tog').forEach(function(b){
      b.addEventListener('click',function(){
        var item=b.closest('.aitem'), k=item.getAttribute('data-k'), msg=item.querySelector('.js-lm');
        var hide=/إخفاء/.test(b.textContent);
        if(!confirm((hide?'إخفاء الدرس ':'إرجاع الدرس ')+k+' على الموقع؟')) return;
        b.disabled=true; msg.className='rmsg js-lm'; msg.textContent='بنفّذ…';
        call({action: hide?'lesson-hide':'lesson-show', key:k}).then(function(o){
          b.disabled=false;
          if(o&&o.ok&&o.j&&o.j.ok){ msg.textContent='اتنفّذ — البناء هيشتغل لوحده'; LESSONS=null; LSTATE=null; setTimeout(loadL,1200); }
          else { msg.className='rmsg js-lm err'; msg.textContent=errMsg(o); }
        }).catch(function(){ b.disabled=false; msg.className='rmsg js-lm err'; msg.textContent='مشكلة اتصال'; });
      });
    });
    box.querySelectorAll('.js-up').forEach(function(inp){
      inp.addEventListener('change',function(){
        var f=inp.files&&inp.files[0]; if(!f) return;
        var item=inp.closest('.aitem'), k=item.getAttribute('data-k'), msg=item.querySelector('.js-lm');
        if(f.size>12*1024*1024){ msg.className='rmsg js-lm err'; msg.textContent='الملف أكبر من ١٢ ميجا'; return; }
        msg.className='js-lm rmsg'; msg.textContent='بنرفع…';
        var rd=new FileReader();
        rd.onload=function(){
          var b64=String(rd.result||'').split(',')[1]||'';
          call({action:'upload', name:f.name, data:b64}).then(function(o){
            if(o&&o.ok&&o.j&&o.j.ok){
              msg.innerHTML='اترفع: <a href="'+esc2(o.j.url)+'" target="_blank" rel="noopener">'+esc2(o.j.url)+'</a>';
            } else { msg.className='rmsg js-lm err'; msg.textContent=(o&&o.j&&o.j.error)||'الرفع فشل'; }
          }).catch(function(){ msg.className='rmsg js-lm err'; msg.textContent='مشكلة اتصال'; });
        };
        rd.readAsDataURL(f);
      });
    });
  }
  (function(){ var lq=document.getElementById('lq'); if(lq) lq.addEventListener('input',function(){ if(LESSONS&&LSTATE) paintL(); }); })();
  var loaded=false, loadOk=false;
  function loadC(){
    if(loaded) return; loaded=true;
    call({action:'content-get'}).then(function(o){
      if(o&&o.ok){
        loadOk=true;
        doc=o.doc||seed();
        if(!doc.booklets||!doc.booklets.length){
          var s=seed();
          if(s.booklets&&s.booklets.length){
            doc.booklets=s.booklets;
            say('قايمة المذكرات كانت فاضية على السيرفر — عرضت المذكرات المبنية في الموقع. راجعها واحفظ لو عايزها تتثبت.');
          }
        }
      } else {
        loadOk=false; doc=seed();
        say('مش قادرين نجيب المحتوى من السيرفر — الحفظ مقفول لحد ما القراءة تنجح.',1);
      }
      render();
    }).catch(function(){ loadOk=false; doc=seed(); say('مشكلة اتصال — الحفظ مقفول لحد ما القراءة تنجح.',1); render(); });
  }
  window.NABD_loadContent=loadC;
})();
</script>
`;
fs.writeFileSync('admin/index.html', page({
  title: 'الإدارة | ' + BRAND,
  desc: 'لوحة إدارة آراء الطلبة.',
  urlPath: '/admin/', body: adminBody.replace('@@ADMIN_STAMP@@', crypto.createHash('sha256').update(adminBody).digest('hex').slice(0, 6)), noindex: true
}));



/* النصّ مش بيتكتب في الـHTML: بيتكتب ملف JSON في /listen/ وبيتحمّل بعد ما القفل يتفتح */
fs.mkdirSync('listen', { recursive: true });
const listenFile = (key) => '/listen/' + String(key).replace(/:/g, '-') + '.json';

/* مشغّل صوت مخصّص: زرار واحد واضح + شريط تقدّم + وقت (أزرار المتصفح الافتراضية بتطلع رمادية على الموبايل) */
const audioPlayer = (key, src, cls) => '<div class="laudio" data-laudio data-lkey="' + esc(key) + '">' +
  '<button type="button" class="btn btn-sm la-play' + (cls ? ' ' + cls : '') + '" data-la-play>شغّل التسجيل</button>' +
  '<input type="range" class="la-bar" data-la-bar min="0" max="1000" value="0" step="1" aria-label="موضع التسجيل">' +
  '<span class="la-time" data-la-time dir="ltr">٠:٠٠ / ٠:٠٠</span>' +
  '<span class="la-buf" data-la-buf hidden>بيحمّل…</span>' +
  '<span class="la-spd"><button type="button" class="la-spdbtn" data-la-spdbtn aria-label="سرعة التشغيل" aria-haspopup="true">١×</button>' +
    '<span class="la-spdmenu" data-la-spdmenu hidden>' +
      '<button type="button" data-la-spd="0.75">٠٫٧٥×</button>' +
      '<button type="button" data-la-spd="1">١×</button>' +
      '<button type="button" data-la-spd="1.25">١٫٢٥×</button>' +
      '<button type="button" data-la-spd="1.5">١٫٥×</button>' +
      '<button type="button" data-la-spd="2">٢×</button>' +
    '</span></span>' +
  '<audio preload="metadata" playsinline data-la-audio data-lkey="' + esc(key) + '" src="' + esc(src) + '"></audio>' +
  '<p class="small la-err" data-la-err hidden>التسجيل مش بيتحمّل على الشبكة دي. <a data-la-dl href="' + esc(src) + '" download>نزّل التسجيل</a> وشغّله من مشغّل التليفون، أو استعمل المشغّل تحت.</p>' +
  '</div>';

const listenCard = (key, paras, opt) => {
  const o = opt || {};
  const hint = o.hint || 'اسمع التسجيل الأول، وبعدها يفتح النصّ.';
  const label = o.label || 'اسمع الأول وأجب';
  const file = listenFile(key);
  fs.writeFileSync('.' + file, JSON.stringify((paras || []).map((t) => String(t))));
  return '<div class="card lsec llisten" data-llisten="' + esc(key) + '">' +
  '<p class="llisten-hint" data-llisten-hint>' + esc(hint) + '</p>' +
  '<button type="button" class="btn btn-sm" data-llisten-show disabled>' + esc(label) + '</button>' +
  '<div class="llisten-body" data-llisten-body data-src="' + esc(file) + '" hidden></div></div>';
};

/* ---------- صفحة كل صف + صفحة كل درس ---------- */
for (const g of D.grades) {
  const all = flat(g);
  const readyCount = ready(g);
  const unitsHtml = g.units.map((u) => {
    const rows = u.lessons.filter((l) => !l.hidden).map((l) => {
      const i = all.findIndex((x) => x.l === l);
      const head = '<strong>' + esc(l.title) + '</strong> <small>(' + esc(l.type) + ')</small>';
      return '<li>' + (l.content ? '<a href="/' + g.id + '/lesson/' + i + '/">' + head + '</a>' : head +
        ' <span class="lstat soon">قريب</span>') + '</li>';
    }).join('');
    return '<section class="section"><div class="section-head"><h2>' + esc(u.title) + '</h2></div><div class="card"><ul>' + rows + '</ul></div></section>';
  }).join('');

  const gradeBody = '<p class="crumbs"><a href="/">الرئيسية</a> / <a href="/grades/">الصفوف</a> / ' + esc(g.label || g.short) + '</p>' +
    '<h1 class="page-title">' + esc(g.label) + '</h1>' +
    '<p class="page-sub">' + esc(g.stage) + ' · ' + arCount(g.units.length,'unit') + ' · ' + arCount(all.length,'lesson') +
    (readyCount ? ' · شرح ' + ar(readyCount) + ' من ' + ar(all.length) + ' دروس' : ' · الشرح قيد الإعداد') + '</p>' +
    unitsHtml +
    '<div class="card"><h3>كتاب الوزارة</h3><p>' + esc(g.book ? g.book.title : 'كتاب اللغة العربية — ' + g.short + '، الترم الأول') + '</p></div>' +
    modelsCard(g);
  fs.mkdirSync(g.id, { recursive: true });
  fs.writeFileSync(g.id + '/index.html', page({
    title: g.label + ' — اللغة العربية الترم الأول | ' + BRAND,
    desc: g.label + ' عند الأستاذ تميم عبدالتواب: ' + ar(all.length) + ' درس على ' + ar(g.units.length) + ' وحدات من كتاب الوزارة' + (readyCount ? '، مع شرح وتدريبات تفاعلية.' : '، والشرح قيد الإعداد.'),
    urlPath: '/' + g.id + '/', body: gradeBody,
    jsonld: { '@context': 'https://schema.org', '@type': 'Course', name: g.label + ' — اللغة العربية', inLanguage: 'ar', provider: { '@type': 'Person', name: 'تميم عبدالتواب' }, url: SITE + '/' + g.id + '/' }
  }));
  urls.push(['/' + g.id + '/', '0.9']);

  [['games', 'ألعاب الصف', 'ألعاب تفاعلية على دروس ' + g.short + ' حسب مادة كل درس: توصيل المفردات، التصنيف، الترتيب، والتصويب، مع سبب لكل إجابة.'],
   ['tests', 'اختبارات الصف', 'التدريبات والأسئلة التفاعلية لصف ' + g.short + ': اختيار من متعدد، تصحيح فوري مع السبب، درجة، وإعادة، ومصدر وصفحة لكل سؤال.'],
   ['review', 'مراجعة الصف', 'مراجعة عامة على وحدات ' + g.short + ' وعلى المنهج كله، بأسئلة من كتاب الوزارة وكتاب التقييمات والأداءات.']].forEach(([slug, label, d]) => {
    fs.mkdirSync(g.id + '/' + slug, { recursive: true });
    fs.writeFileSync(g.id + '/' + slug + '/index.html', page({
      title: label + ' — ' + g.short + ' | ' + BRAND,
      desc: d,
      urlPath: '/' + g.id + '/' + slug + '/', body: gradeBody,
      jsonld: { '@context': 'https://schema.org', '@type': 'CollectionPage', name: label + ' — ' + g.short, inLanguage: 'ar', url: SITE + '/' + g.id + '/' + slug + '/' }
    }));
    urls.push(['/' + g.id + '/' + slug + '/', '0.6']);
  });

  all.forEach((cur, i) => {
    const l = cur.l, c = l.content;
    if (!c) return;
    /* درس مخفي من اللوحة: صفحته بتفضل موجودة بس بتقول إنه مش متاح، ومش في أي قائمة ولا خريطة موقع */
    if (l.hidden) {
      const dir = g.id + '/lesson/' + i;
      fs.mkdirSync(dir, { recursive: true });
      fs.writeFileSync(dir + '/index.html', page({
        title: 'الدرس مش متاح — ' + g.short + ' | ' + BRAND,
        desc: 'الدرس مش متاح حاليًا.',
        urlPath: '/' + dir + '/', noindex: true,
        body: '<p class="crumbs"><a href="/">الرئيسية</a> / <a href="/grades/">الصفوف</a> / <a href="/' + g.id + '/">' + esc(g.label || g.short) + '</a></p>' +
          '<h1 class="page-title">الدرس مش متاح دلوقتي</h1><p class="page-sub">الأستاذ راجع الدرس ده وهيرجع قريب إن شاء الله.</p>' +
          '<p><a class="btn btn-line" href="/' + g.id + '/">ارجع لصفحة ' + esc(g.short) + '</a></p>'
      }));
      return;
    }
    let body = '<p class="crumbs"><a href="/">الرئيسية</a> / <a href="/grades/">الصفوف</a> / <a href="/' + g.id + '/">' + esc(g.label || g.short) + '</a> / ' + esc(l.title) + '</p>' +
      '<h1 class="page-title">' + esc(l.title) + '</h1>' +
      '<p class="page-sub">' + esc(l.type) + ' · ' + esc(cur.unit.title) + (l.pages ? ' · ' + pageHTML(l.pages) : '') + '</p>';
    /* كل فيديو في القسم اللي بيخصه: مطابقة عنوان الفيديو مع عنوان القسم،
       واللي ملقاش قسم بيخصه يفضل في بلوك «فيديو الدرس» */
    const _vidsAll = ((c.videos && c.videos.length) ? c.videos : ((c.video && c.video.id) ? [c.video] : [])).filter((v) => v && v.id);
    const _vidFor = {}, _vidsRest = [];
    (function () {
      const vn = (x) => normAr(x).replace(/[\u0649\u064A]/g, '\u064A').replace(/\u0629/g, '\u0647')
        .replace(/[\u00AB\u00BB"'\u061F?:.\u060C\u061B!,]/g, ' ').replace(/\s+/g, ' ').trim();
      _vidsAll.forEach((v) => {
        const vt = vn(v.t); let kk = -1;
        if (v.sec) { (c.sections || []).forEach((sec, si) => { if (kk < 0 && vn(sec.h) === vn(v.sec)) kk = si; }); }
        if (vt.length >= 4) (c.sections || []).forEach((sec, si) => {
          if (kk > -1) return;
          const h = vn(sec.h);
          if (h && (h === vt || h.indexOf(vt) > -1 || vt.indexOf(h) > -1)) kk = si;
        });
        if (kk < 0 && /شرح/.test(vt)) (c.sections || []).forEach((sec, si) => {
          if (kk > -1) return;
          const h = vn(sec.h);
          if (/شرح/.test(h) && !/ملخص|تقييم|تدريب/.test(h)) kk = si;
        });
        if (kk > -1) { (_vidFor[kk] = _vidFor[kk] || []).push(v); } else { _vidsRest.push(v); }
      });
    })();
    if (_vidsRest.length) body += videoSection(_vidsRest);
    /* مفيش خانة اسم جوه الدرس: الاسم بييجي من البروفايل */
    if (c.goals && c.goals.length) {
      body += '<section class="section"><div class="section-head"><h2>أهداف الدرس</h2></div><div class="card lsec"><ul class="lgoal">' +
        c.goals.map((x) => '<li>' + rich(x) + '</li>').join('') + '</ul></div></section>';
    }
    const _am = (D.audioMap || {})[g.id + ':' + i] || {};
    const _secA = (c.sections || []).filter((x) => x.audio && !/-summary\.mp3$/.test(String(x.audio)) && !/بلاغة|التعبير الحقيقي/.test(normAr(x.h)))[0];
    const _ex = _am.sharh || c.audio || (_secA && _secA.audio);
    const _sm = _am.molakhas || c.audioSummary || ((c.sections || []).filter((x) => /-summary\.mp3$/.test(String(x.audio || '')))[0] || {}).audio;
    const _nh = _am.nahw || c.audioNahw || ((c.sections || []).filter((x) => /-nahw/.test(String(x.audio || '')))[0] || {}).audio;
    const _shSec = (c.sections || []).filter((x) => /شرح/.test(normAr(x.h)) && !/تقييم/.test(normAr(x.h)))[0];
    const _mlSec = (c.sections || []).filter((x) => /ملخص/.test(normAr(x.h)) && !/تقييم/.test(normAr(x.h)))[0];
    const _nhSec = (c.sections || []).filter((x) => /نحو/.test(normAr(x.h)) && !/تقييم/.test(normAr(x.h)))[0];
    const _shLbl = _shSec ? String(_shSec.h) : 'شرح النصّ';
    const _mlLbl = _mlSec ? String(_mlSec.h) : 'ملخص النصّ';
    const _nhLbl = _nhSec ? String(_nhSec.h) : 'القواعد النحوية';
    const _hasNahw = !!_nhSec;
    const _blSec = (c.sections || []).filter((x) => /بلاغة|التعبير الحقيقي/.test(normAr(x.h)) && !/تقييم/.test(normAr(x.h)))[0];
    const _bl = _blSec && _blSec.audio;
    const _topEx = _ex && !_shSec, _topSm = _sm && !_mlSec, _topNh = _nh && !_nhSec;
    if (_topEx || _topSm || _topNh || _bl) {
      body += '<section class="section"><div class="card lsec">' +
        (_topEx
          ? '<div class="auhead"><span class="aubadge full">شرح</span><span class="aulbl">' + esc(_shLbl) + '</span></div>' +
            audioPlayer('l:' + g.id + ':' + i, _ex)
          : '') +
        (_topSm
          ? '<div class="auhead sum"><span class="aubadge sum">ملخص</span><span class="aulbl">' + esc(_mlLbl) + '</span></div>' +
            audioPlayer('l:' + g.id + ':' + i + ':s', _sm, 'la-navy')
          : '') +
        (_topNh
          ? '<div class="auhead nahw"><span class="aubadge nahw">نحو</span><span class="aulbl">' + esc(_nhLbl) + '</span></div>' +
            audioPlayer('l:' + g.id + ':' + i + ':n', _nh, 'la-navy')
          : '') +
        (_bl
          ? '<div class="auhead"><span class="aubadge full">بلاغة</span><span class="aulbl">شرح البلاغة</span></div>' +
            audioPlayer('l:' + g.id + ':' + i + ':b', _bl, 'la-navy')
          : '') +
        (c.audioNote ? '<p class="audio-note">' + esc(c.audioNote) + '</p>' : '') + '</div></section>';
    }
    (c.sections || []).forEach((sec, si) => {
      if (/نصّ الاستماع|نص الاستماع|تفريغ التسجيل/.test(sec.h || '')) {
        const lparas = (sec.paras && sec.paras.length) ? sec.paras.slice() : (sec.list || []).slice();
        /* لا نصّ استماع في الكتاب: السكشن بيتشال بالكامل بدل زر بيكشف «مفيش نصّ» */
        if (!lparas.length || lparas.every((t) => /لا نضيف إلى الكتاب ما ليس فيه/.test(String(t)))) return;
        const _lp = (c.listenAudio || []).map((x, xi) =>
          '<div class="la2"><span class="la2l">' + esc(x.label) + '</span>' +
          audioPlayer('la:' + g.id + ':' + i + ':' + xi, x.src) + '</div>').join('');
        body += '<section class="section"><div class="section-head"><h2>نصّ الاستماع</h2></div>' +
          listenCard('l:' + g.id + ':' + i, lparas) + (_lp ? '<div class="laudio2">' + _lp + '</div>' : '') + '</section>';
        return;
      }
      /* «تدريبات»: بتتعرض من بيانات الدرس زي باقي الأقسام */
      if ((sec.h || '').trim() === 'تدريبات') {
        const hasContent = !!((sec.exercises && sec.exercises.length) || (sec.list && sec.list.length) ||
          (sec.free && sec.free.length) || (sec.table && sec.table.length) ||
          (sec.paras && sec.paras.length) || (sec.dictHeads && sec.dictHeads.length) || (sec.verses && sec.verses.length) ||
          (sec.rubric && sec.rubric.rows && sec.rubric.rows.length) || (sec.flow && sec.flow.length));
        if (!hasContent) return;                    /* مفيش محتوى خالص: القسم بيتشال بدل كارت فاضي */
        if (EX_KEYS.has(g.id + ':' + i)) {           /* محرّك التمارين التفاعلية بيركّب في الكارت ده */
          body += '<section class="section"><div class="section-head"><h2>تدريبات</h2></div><div class="card lsec"></div></section>';
          return;
        }
      }
      const isScript = !!sec.script;
      body += isScript
        ? '<section class="section"><details class="acc" open><summary class="section-head"><h2>' + esc(sec.h) + '</h2><span class="acc-ic" aria-hidden="true"></span></summary><div class="card lsec">'
        : '<section class="section"><div class="section-head"><h2>' + esc(sec.h) + '</h2></div><div class="card lsec">';
      if (_ex && sec === _shSec) body += '<div class="auhead"><span class="aubadge full">شرح</span><span class="aulbl">' + esc(_shLbl) + '</span></div>' + audioPlayer('l:' + g.id + ':' + i, _ex);
      if (_sm && sec === _mlSec) body += '<div class="auhead sum"><span class="aubadge sum">ملخص</span><span class="aulbl">' + esc(_mlLbl) + '</span></div>' + audioPlayer('l:' + g.id + ':' + i + ':s', _sm, 'la-navy');
      if (_nh && sec === _nhSec) body += '<div class="auhead nahw"><span class="aubadge nahw">نحو</span><span class="aulbl">' + esc(_nhLbl) + '</span></div>' + audioPlayer('l:' + g.id + ':' + i + ':n', _nh, 'la-navy');
      if (sec.verses) body += '<div class="lpoem">' + sec.verses.map((v) =>
        '<div class="vpair"><span class="vhalf">' + esc(v[0]) + '</span>' +
        (v[1] ? '<span class="vhalf">' + esc(v[1]) + '</span>' : '') + '</div>').join('') + '</div>';
      if (sec.blocks && sec.blocks.length) {
        /* كتل مرتّبة: فقرة/جدول/صورة بترتيبها زي الكتاب */
        sec.blocks.forEach((B) => {
          if (B.type === 'paragraph') body += '<p>' + rich(B.text).replace(/\n/g, '<br>') + '</p>';
          else if (B.type === 'table' && B.cols) {
            const _bhd = B.head && (B.rows || [])[0] ? B.rows[0] : null;
            body += '<div class="ltbl' + (_bhd ? ' hashead' : '') + '" style="--cols:' + B.cols + '">' + (B.rows || []).map((row, ri) =>
              '<div class="trow' + (B.head && ri === 0 ? ' head' : '') + '">' +
              Array.from({ length: B.cols }, (_, c) => '<span class="tcell"' + (_bhd && ri > 0 ? ' data-l="' + esc(lblOf(_bhd[c])) + '"' : '') + '>' + (row[c] ? rich(row[c]) : '') + '</span>').join('') +
              '</div>').join('') + '</div>';
          } else if (B.type === 'image' && B.src) {
            body += '<img src="' + esc(B.src) + '" alt="' + esc(B.alt || '') + '" loading="lazy" style="display:block;width:100%;max-width:100%;height:auto;margin:12px auto 0">';
          }
        });
      } else {
        (sec.paras || []).forEach((t) => { body += mdP(t); });
      }
      if (sec.list && sec.list.length) body += '<ul>' + sec.list.flatMap(liParts).map((t) => '<li>' + rich(t) + '</li>').join('') + '</ul>';
      if (sec.rubric && sec.rubric.rows && sec.rubric.rows.length) {
        const _cols = sec.rubric.cols || ['سأحاول مرّة أخرى', 'حقّقت الهدف', 'أظهرت تقدّمًا'];
        body += '<div class="lrubric" data-rubric="1"><div class="lr-row lr-head"><span class="lr-t">البند</span>' +
          _cols.map((c) => '<span class="lr-c">' + c + '</span>').join('') + '</div>' +
          sec.rubric.rows.map((t) => '<div class="lr-row"><span class="lr-t">' + rich(t) + '</span>' +
            _cols.map(() => '<span class="lr-c"><span class="lr-cell"></span></span>').join('') + '</div>').join('') + '</div>';
      }
      if (sec.dictHeads && sec.dictHeads.length) {
        body += boxesCard(sec, g.id, i);
      } else if (sec.table && /اصنع قاموسي/.test(normAr(sec.h))) {
        body += dictTable(sec, g.id, i);
      } else if (sec.table && isVocab(sec)) {
        body += vocabTable(sec);
      } else if (sec.table && (sec.cols || 0) >= 3) {
        const nc = sec.cols;
        const _hd2 = sec.head && sec.table[0] ? sec.table[0] : null;
        body += '<div class="ltbl' + (/أحسّن خطّي|أحسن خطي/.test(sec.h || '') ? ' khatt' : '') + (_hd2 ? ' hashead' : '') + '" style="--cols:' + nc + '">' + sec.table.map((r, ri) =>
          '<div class="trow' + (sec.head && ri === 0 ? ' head' : '') + '">' +
          Array.from({ length: nc }, (_, c) => '<span class="tcell"' + (_hd2 && ri > 0 ? ' data-l="' + esc(lblOf(_hd2[c])) + '"' : '') + '>' + (r[c] ? rich(r[c]) : '') + '</span>').join('') +
          '</div>').join('') + '</div>';
      } else if (sec.table) body += (/أحسّن خطّي|أحسن خطي/.test(sec.h || '') ? '<div class="khatt">' + vocabTable(sec, true) + '</div>' : vocabTable(sec, true));
      const _dupSet = new Set((sec.exercises || []).filter((x) => x && x.q).map((x) => sqNorm(x.q)));
      /* ترتيب مخصّص بين البنود التفاعلية والأسئلة المفتوحة (flow: e0/f1/…) */
      if (sec.flow && sec.flow.length) {
        let _n = 0;
        sec.flow.forEach((tok) => {
          const mm = /^([ef])(\d+)$/.exec(String(tok));
          if (!mm) return;
          if (mm[1] === 'e') {
            const it = (sec.exercises || [])[+mm[2]];
            if (!it) return;
            _n++;
            body += '<div class="sq"><p><strong>' + ar(_n) + '.</strong> ' + qmd(it.q) + '</p>' +
              ((it.o && it.o.length) ? '<ul>' + it.o.map((o) => '<li>' + qmd(o) + '</li>').join('') + '</ul>' : '') + '</div>';
          } else {
            const t = (sec.free || [])[+mm[2]];
            if (!t) return;
            if (t && typeof t === 'object' && t.q && _dupSet.has(sqNorm(t.q))) return;   /* نفس السؤال موجود كاختيارات → مرة واحدة */
            if (t && typeof t === 'object' && t.q) {
              body += '<div class="sq"><p>' + rich(t.q) + '</p>' +
                (t.open || !t.a ? '' : '<details class="acc"><summary>الإجابة النموذجية</summary><div class="bfree-ans">' + rich(t.a) + '</div></details>') + '</div>';
            } else body += '<p>' + rich(t) + '</p>';
          }
        });
      }
      /* مهام مفتوحة: سؤال + الإجابة النموذجية مقفولة */
      if (!(sec.flow && sec.flow.length) && sec.free && sec.free.length) {
        body += '<ul class="bfree-list">' + sec.free.filter((t) => !(t && typeof t === 'object' && t.q && _dupSet.has(sqNorm(t.q)))).map((t) => {
          if (t && typeof t === 'object' && t.q) {
            return '<li class="bfree-item"><div class="bfree-q">' + rich(t.q) + '</div>' +
              (t.open || !t.a ? '' : '<details class="acc"><summary>الإجابة النموذجية</summary><div class="bfree-ans">' + rich(t.a) + '</div></details>') + '</li>';
          }
          return '<li>' + rich(t) + '</li>';
        }).join('') + '</ul>';
      }
      /* تدريبات القسم: أسئلة اختيار من متعدد كما في الكتاب (التدريب التفاعلي على الصفحة نفسها) */
      if (!(sec.flow && sec.flow.length) && sec.exercises && sec.exercises.length) {
        body += sec.exercises.map((it, n) => '<div class="sq"><p><strong>' + ar(n + 1) + '.</strong> ' + qmd(it.q) + '</p>' +
          ((it.o && it.o.length) ? '<ul>' + it.o.map((o) => '<li>' + qmd(o) + '</li>').join('') + '</ul>' : '') + '</div>').join('');
      }
      if (_vidFor[si] && _vidFor[si].length) body += _vidFor[si].map((v) => videoCard(v.id, v.t)).join('');
      body += isScript ? '</div></details></section>' : '</div></section>';
    });
    const items = Q[g.id + ':' + i] || [];
    /* «الخطوة اللي بعد كده»: ٦ كروت في عمودين (نفس اللي في app.js) */
    {
      const ui = (g.units || []).indexOf(cur.unit);
      const unitTitle = (cur.unit && cur.unit.title) ? cur.unit.title : '';
      const exN = (function () { try { const E = (gctx.window.NABD_EX || {})[g.id + ':' + i]; return E ? E.length : 0; } catch (e) { return 0; } })();
      const card = (icon, t, sub, attrs) => {
        const tag = attrs.href ? 'a' : 'button type="button"';
        return '<' + tag + ' class="nscard' + (attrs.sec ? ' nsbtn' : '') + '"' +
          (attrs.href ? ' href="' + attrs.href + '"' : '') + (attrs.sec ? ' data-sec="' + attrs.sec + '"' : '') +
          (attrs.share ? ' data-sharelesson="1"' : '') + '>' +
          '<span class="nsi">' + icon + '</span><span class="nst"><b>' + esc(t) + '</b>' + (sub ? '<small>' + esc(sub) + '</small>' : '') + '</span></' + (attrs.href ? 'a' : 'button') + '>';
      };
      let cards = card(SEOI.game, 'الألعاب', '', { sec: 'game' });
      if (items && items.length) cards += card(SEOI.rate, 'اختبار الدرس', items.length + ' أسئلة', { sec: 'quiz' });
      if (exN) cards += card(SEOI.pen, 'أسئلة الدرس', exN + ' أسئلة على الدرس', { sec: 'exs' });
      if (ui > -1) cards += card(SEOI.book, 'اختبارات الوحدة', unitTitle, { href: '/#/grade/' + g.id + '/tests/unit/' + ui });
      cards += card(SEOI.medal, 'شهادة الدرس', 'بعد ما تخلص الدرس', { href: '/' + g.id + '/tests/' + i + '/' });
      cards += card(SEOI.share, 'شارك الدرس', 'ابعت لينك الدرس لحد', { share: 1 });
      body += '<section class="section nextstep"><div class="section-head"><h2>الخطوة اللي بعد كده</h2></div><div class="nsgrid">' + cards + '</div></section>';
    }

    if (items.length) {
      body += '<section class="section"><div class="section-head"><h2>تدريب على الدرس (' + arCount(items.length,'question') + ')</h2></div><div class="card lsec">' +
        items.map((it, k) => '<div class="sq"><p><strong>' + ar(k + 1) + '.</strong> ' + qmd(it.q) + '</p><ul>' +
          it.o.map((o) => '<li>' + qmd(o) + '</li>').join('') + '</ul></div>').join('') +
        '</div></section>' +
        /* حاوية التدريب التفاعلي — app.js بيركّب فيها الأسئلة من البنك */
        '<section class="section" id="quiz"><div class="section-head"><h2>تدريب تفاعلي</h2><span class="hint">' + arCount(items.length, 'question') + '</span></div>' +
        '<div class="card quiz" data-total="' + items.length + '"></div></section>';
    }
    const prev = i > 0 ? all[i - 1] : null, next = i < all.length - 1 ? all[i + 1] : null;
    body += '<a class="certcard" id="cert" href="/' + g.id + '/tests/' + i + '/" data-ccg="' + esc(g.id) + '" data-cci="' + i + '">' +
      '<span class="cc-medal" aria-hidden="true"><svg viewBox="0 0 24 24"><circle cx="12" cy="9.5" r="5.2"/><path d="m8.6 14.2-1.1 6 4.5-2.3 4.5 2.3-1.1-6"/></svg></span>' +
      '<span class="cc-txt"><b data-cctitle>شهادة الدرس</b><small data-ccsub>بعد ما تخلص الدرس</small></span></a>';
    body += '<div class="lessonnav">' +
      (prev && prev.l.content ? '<a class="btn btn-line btn-sm" href="/' + g.id + '/lesson/' + (i - 1) + '/">‹ ' + esc(prev.l.title) + '</a>' : '<span></span>') +
      (next && next.l.content ? '<a class="btn btn-line btn-sm" href="/' + g.id + '/lesson/' + (i + 1) + '/">' + esc(next.l.title) + ' ›</a>' : '<span></span>') + '</div>';

    const dir = g.id + '/lesson/' + i;
    fs.mkdirSync(dir, { recursive: true });
    fs.writeFileSync(dir + '/index.html', page({
      title: l.title + ' — ' + g.short + ' | ' + BRAND,
      desc: l.title + ' (' + l.type + ') من ' + cur.unit.title + ' — ' + g.label + (l.pages ? '، ' + l.pages : '') + ' — شرح الدرس وتدريبه التفاعلي مع الأستاذ تميم عبدالتواب.',
      urlPath: '/' + dir + '/', body,
      jsonld: { '@context': 'https://schema.org', '@type': 'LearningResource', name: l.title, inLanguage: 'ar', educationalLevel: g.label, learningResourceType: l.type, url: SITE + '/' + dir + '/', isPartOf: { '@type': 'Course', name: g.label + ' — اللغة العربية', url: SITE + '/' + g.id + '/' } }
    }));
    urls.push(['/' + dir + '/', '0.7']);
  });
}

/* ---------- صفحات التطبيق (خارج الفهرسة) ---------- */
[['me', 'حسابي وتقدّمي', 'تقدّمك في الدروس والتدريبات محفوظ على جهازك، وتقدر تكمل من حيث وقفت.'],
 ['book', 'احجز حصتك', 'احجز حصتك على واتساب مع الأستاذ تميم عبدالتواب.'],
 ['games', 'الألعاب التعليمية', 'ألعاب تعليمية على محتوى دروس اللغة العربية: توصيل، ذاكرة، تصنيف، اختار الصح، صح ولا غلط.']].forEach(function (x) {
  const slug = x[0], label = x[1], sub = x[2];
  fs.mkdirSync(slug, { recursive: true });
  let htmlOut = page({
    title: label + ' | ' + BRAND, desc: sub, urlPath: '/' + slug + '/', noindex: true,
    body: '<p class="crumbs"><a href="/">الرئيسية</a> / ' + esc(label) + '</p><h1 class="page-title">' + esc(label) + '</h1><p class="page-sub">' + esc(sub) + '</p>' +
      (slug === 'me' ? '<p class="admin-link"><a href="/admin/">الإدارة</a></p>' : '')
  });
  if (slug === 'games') htmlOut = htmlOut.replace('</head>', '<script src="/assets/gcounts.js"></script>\n</head>');
  fs.writeFileSync(slug + '/index.html', htmlOut);
  urls.push(['/' + slug + '/', '0.4']);
});

/* ---------- صفحات المراجعة: وحدة وحدة + المراجعة النهائية ---------- */
D.grades.forEach(function (g) {
  const rv = RV[g.id];
  if (!rv) return;
  Object.keys(rv).forEach(function (k) {
    const r = rv[k];
    if (!r) return;
    const slug = /^u(\d+)$/.test(k) ? String(parseInt(k.slice(1), 10) - 1) : (k === 'final' ? 'all' : k);
    const label = r.title || ('مراجعة ' + g.short);
    const dir = g.id + '/review/' + slug;
    let body = '<p class="crumbs"><a href="/">الرئيسية</a> / <a href="/grades/">الصفوف</a> / <a href="/' + g.id + '/">' + esc(g.short) + '</a> / ' + esc(label) + '</p>' +
      '<h1 class="page-title">' + esc(label) + '</h1>';
    if (r.summary) body += '<p class="page-sub">' + rich(r.summary) + '</p>';
    if (r.vocab && r.vocab.length) {
      body += '<section class="section"><div class="section-head"><h2>المفردات</h2></div><div class="card lsec"><div class="ltbl" style="--cols:2">' +
        r.vocab.map(function (p) {
          return '<div class="trow"><span class="tcell">' + esc(p[0]) + '</span><span class="tcell">' + esc(p[1]) + '</span></div>';
        }).join('') + '</div></div></section>';
    }
    if (r.texts && r.texts.length) {
      body += '<section class="section"><div class="section-head"><h2>نصوص الدرس</h2></div><div class="card lsec">' +
        r.texts.map(function (t) {
          return '<div class="rvitem"><p class="rvq"><strong>' + esc(t.title) + '</strong>' +
            ((t.type || t.pages) ? ' <span class="hint">' + esc([t.type, t.pages].filter(Boolean).join(' · ')) + '</span>' : '') + '</p>' +
            (t.main ? ('<p>' + rich(t.main).replace(/^#{2,4}\s*/, '') + '</p>') : '') +
            ((t.beauties && t.beauties.length) ? '<p class="hint">مواضع الجمال</p><ul>' + t.beauties.map(function (x) { return '<li>' + rich(x) + '</li>'; }).join('') + '</ul>' : '') + '</div>';
        }).join('') + '</div></section>';
    }
    if (r.rules && r.rules.length) {
      let inner = '';
      r.rules.forEach(function (ru) {
        (ru.paras || []).forEach(function (t) { inner += mdP(t); });
        if (ru.list) inner += '<ul>' + ru.list.flatMap(liParts).map(function (t) { return '<li>' + rich(t) + '</li>'; }).join('') + '</ul>';
      });
      body += '<section class="section"><div class="section-head"><h2>القواعد</h2></div><div class="card lsec">' + inner + '</div></section>';
    }
    if (r.spelling && r.spelling.length) {
      let spHtml = '';
      r.spelling.forEach(function (it) {
        spHtml += '<p><strong>' + esc(it.h) + '</strong>' + (it.page ? ' <span class="hint">' + esc(it.page) + '</span>' : '') + '</p>';
        if (it.paras && it.paras.length) spHtml += it.paras.map(function (t) { return '<p>' + rich(t) + '</p>'; }).join('');
        if (it.list && it.list.length) spHtml += '<ul>' + it.list.map(function (x) { return '<li>' + rich(x) + '</li>'; }).join('') + '</ul>';
      });
      body += '<section class="section"><div class="section-head"><h2>الإملاء</h2></div><div class="card lsec">' + spHtml + '</div></section>';
    }
    (r.exam || []).forEach(function (sec) {
      let exHtml = '';
      (sec.paras || []).forEach(function (t) { exHtml += mdP(t); });
      if (sec.note) exHtml += '<p class="hint">' + esc(sec.note) + '</p>';
      (sec.items || []).forEach(function (it, n) {
        exHtml += '<div class="rvitem"><p class="rvq"><strong>' + ar(n + 1) + '.</strong> ' + qmd(it.q) + '</p>' +
          ((it.o && it.o.length) ? '<ul>' + it.o.map(function (o) { return '<li>' + qmd(o) + '</li>'; }).join('') + '</ul>' : '') +
          ((it.model || it.a) ? '<details class="acc mini"><summary>الإجابة النموذجية</summary><p>' + rich(it.model || it.a) + '</p></details>' : '') + '</div>';
      });
      body += '<section class="section"><div class="section-head"><h2>' + esc(sec.h) + '</h2>' + (sec.book_page ? '<span class="hint">' + esc(sec.book_page) + '</span>' : '') + '</div><div class="card lsec">' + exHtml + '</div></section>';
    });
    if (r.mcq && r.mcq.length) {
      body += '<section class="section"><div class="section-head"><h2>أسئلة الاختيار من متعدد</h2></div><div class="card lsec">' +
        r.mcq.map(function (it, n) {
          return '<div class="sq"><p><strong>' + ar(n + 1) + '.</strong> ' + qmd(it.q) + '</p><ul>' +
            (it.o || []).map(function (o) { return '<li>' + qmd(o) + '</li>'; }).join('') + '</ul></div>';
        }).join('') + '</div></section>';
    }
    if (r.fill && r.fill.length) {
      body += '<section class="section"><div class="section-head"><h2>أكمل</h2></div><div class="card lsec">' +
        r.fill.map(function (it, n) { return '<div class="sq"><p><strong>' + ar(n + 1) + '.</strong> ' + qmd(it.q) + '</p></div>'; }).join('') +
        '</div></section>';
    }
    if (r.match && r.match.length) {
      body += '<section class="section"><div class="section-head"><h2>صِلْ كل كلمة بمعناها</h2></div><div class="card lsec">' +
        r.match.map(function (it) {
          return '<div class="sq"><p>' + qmd(it.q) + '</p><div class="ltbl" style="--cols:2">' +
            (it.pairs || []).map(function (p) {
              return '<div class="trow"><span class="tcell">' + esc(p[0]) + '</span><span class="tcell">' + esc(p[1]) + '</span></div>';
            }).join('') + '</div></div>';
        }).join('') + '</div></section>';
    }
    if (r.essay && r.essay.length) {
      body += '<section class="section"><div class="section-head"><h2>أسئلة مقالية</h2></div><div class="card lsec">' +
        r.essay.map(function (it, n) {
          return '<div class="sq"><p><strong>' + ar(n + 1) + '.</strong> ' + qmd(it.q) + '</p>' +
            (it.model ? '<p class="sqw">' + rich(it.model) + '</p>' : '') + '</div>';
        }).join('') + '</div></section>';
    }
    body += '<p class="bookcta"><a class="btn" href="/' + g.id + '/review/">كل مراجعات ' + esc(g.short) + '</a></p>';
    fs.mkdirSync(dir, { recursive: true });
    fs.writeFileSync(dir + '/index.html', page({
      title: label + ' — ' + g.short + ' | ' + BRAND,
      desc: (function () {
        const cs = String(r.summary || '').replace(/[|#*_]/g, ' ').replace(/\s+/g, ' ').trim();
        const sent = (cs.split(/\.\s/)[0] || cs).replace(/\s+\S*$/, '').slice(0, 120);
        const base = (label.indexOf(g.short) >= 0 || label.indexOf(g.label) >= 0) ? label : label + ' — ' + g.label;
        return base + (sent ? ' — ' + sent : '') + ' — مع الأستاذ تميم عبدالتواب.';
      })(),
      urlPath: '/' + dir + '/', body,
      jsonld: { '@context': 'https://schema.org', '@type': 'Quiz', name: label, inLanguage: 'ar', educationalLevel: g.label, url: SITE + '/' + dir + '/', isPartOf: { '@type': 'Course', name: g.label + ' — اللغة العربية', url: SITE + '/' + g.id + '/' } }
    }));
    urls.push(['/' + dir + '/', '0.6']);
  });
});


/* ---------- صفحات حقيقية للاختبارات والألعاب ---------- */
/* أسماء أنواع الألعاب من games.js نفسه */
const gctx = { window: { NABD: D, NABD_QUIZ: Q }, document: { querySelector: () => null, addEventListener: () => {}, createElement: () => ({ style: {}, appendChild: () => {} }), head: { appendChild: () => {} } }, navigator: {}, location: {}, localStorage: { getItem: () => null, setItem: () => {} }, console };
gctx.window.document = gctx.document;
vm.runInContext(fs.readFileSync('assets/games.js', 'utf8'), vm.createContext(gctx));
const GTYPES = {};
((gctx.window.NABD_GAMES && gctx.window.NABD_GAMES.types) || []).forEach((t) => { if (t && t.id) GTYPES[t.id] = t; });
const GINST = (gctx.window.NABD_GAMES && gctx.window.NABD_GAMES.instances) || (() => []);
/* أسئلة كل لعبة من نفس دوال التشغيل — الصفحة بتتعمل بس لو فيه ٤ عناصر أو أكتر */
const GAMEQ = {};
try {
  Object.keys(GTYPES).forEach((tid) => {
    (gctx.window.NABD_GAMES.instances(tid) || []).forEach((x) => {
      const Q = gctx.window.NABD_gamesQuestions ? gctx.window.NABD_gamesQuestions(tid, x.gid, x.idx) : [];
      if (!Q || Q.length < 2) return;
      /* ألعاب التصنيف/البلاغة: لازم ٤ خيارات مختلفة على الأقل وإلا اللعبة مش هتعرض إلا ٢ */
      GAMEQ[tid + "|" + x.gid + "|" + x.idx] = Q;
    });
  });
} catch (e) { console.log('GAMEQ: ' + e.message); }

/* ---------- أعداد الألعاب لكل نوع (وقت البناء) — صفحة /games/ بتحمّل data-core بدون content ---------- */
try {
  const GCOUNT = {};
  const storedCount = {};
  D.grades.forEach((g) => g.units.forEach((u) => u.lessons.forEach((l) => {
    ((l.content && l.content.games) || []).forEach((gm) => {
      if (gm && gm.type) storedCount[gm.type] = (storedCount[gm.type] || 0) + 1;
    });
  })));
  const pageCount = {};
  Object.keys(GAMEQ).forEach((k) => { const tid = k.split('|')[0]; pageCount[tid] = (pageCount[tid] || 0) + 1; });
  Object.keys(GTYPES).forEach((tid) => {
    let inst = 0;
    try { inst = (gctx.window.NABD_GAMES.instances(tid) || []).length; } catch (e) { inst = 0; }
    GCOUNT[tid] = Math.max(storedCount[tid] || 0, pageCount[tid] || 0, inst);
  });
  fs.writeFileSync('assets/gcounts.js', 'window.NABD_GAME_COUNTS=' + JSON.stringify(GCOUNT) + ';\n');
  global.__GCOUNT = { stored: storedCount, pages: pageCount, total: GCOUNT };
  console.log('GAME COUNTS: ' + JSON.stringify(GCOUNT));
  /* فهرس الألعاب لكل درس — عشان تبويب الألعاب يعرض العدد الحقيقي ووصلات الصفحات */
  try {
    const GINDEX = {};
    Object.keys(GAMEQ).forEach((k) => {
      const p = k.split('|'), tid = p[0], gid = p[1], idx = p[2];
      const key = gid + ':' + idx;
      if (!GINDEX[key]) GINDEX[key] = { n: 0, t: [] };
      GINDEX[key].n++;
      GINDEX[key].t.push(tid);
    });
    fs.writeFileSync('assets/gindex.js', 'window.NABD_GAME_INDEX=' + JSON.stringify(GINDEX) + ';\n');
    console.log('GAME INDEX: ' + Object.keys(GINDEX).length + ' درس');
  } catch (e) { console.log('GINDEX: ' + e.message); }
} catch (e) { console.log('GCOUNT: ' + e.message); }

const qList = (items) => items.map((it, k) => '<div class="sq"><p><strong>' + ar(k + 1) + '.</strong> ' + qmd(it.q) + '</p><ul>' +
  (it.o || []).map((o) => '<li>' + qmd(o) + '</li>').join('') + '</ul></div>').join('');

const passageBlock = (pass, key) => {
  if (!pass) return '';
  const paras = (Array.isArray(pass) ? pass : [pass]).filter((t) => t && String(t).trim());
  if (!paras.length) return '';
  /* قراءة متحرّرة: الكارت مفتوح من الأول، وعنوانه «القراءة المتحررة» */
  return '<section class="section"><div class="section-head"><h2>القراءة المتحررة</h2></div>' +
    '<div class="card lsec">' + paras.map((t, i) => '<p>' + qmd(String(t).replace(i === 0 ? /^القراءة المتحررة\s*[:：]\s*/ : /^$/, '')) + '</p>').join('') + '</div></section>';
};


/* ---------- هل اللعبة قابلة للتوليد للدرس ده؟ (نفس منطق games.js) ---------- */
const _bare = (t) => String(t || '').replace(/[\u064B-\u0652\u0670\u0640]/g, '').replace(/[\u0623\u0625\u0622]/g, '\u0627').replace(/\u0649/g, '\u064A').replace(/\u0629/g, '\u0647').replace(/\s+/g, '');
const _vocab = (l) => {
  const secs = (l && l.content && l.content.sections) || [];
  for (const s of secs) {
    const tb = s.table || [];
    if (tb.length < 4) continue;
    if (!/كلمات|قاموس|مفردات/.test(String(s.h || '').replace(/[\u064B-\u0652\u0670\u0640]/g, '').replace(/[\u0622\u0623\u0625\u0671]/g, '\u0627').replace(/\u0649/g, '\u064A').replace(/\u0629/g, '\u0647'))) continue;
    const rows = tb.filter((r) => r && r[0] && r[1] && String(r[0]).length <= 26);
    if (rows.length >= 4) return rows.map((r) => [String(r[0]), String(r[1])]);
  }
  return [];
};
const _paras = (l) => {
  const out = [];
  ((l && l.content && l.content.sections) || []).forEach((s) => (s.paras || []).forEach((t) => { if (String(t).length > 40) out.push(String(t)); }));
  return out;
};
const gameReady = (tid, l) => {
  if (!l) return true;
  /* ألعاب التصنيف/البلاغة: لو الدرس عنده أقل من ٤ تصنيفات مختلفة، اللعبة مش هتقدر تعرض ٤ خيارات مميزة */
  if (tid === 'sort' || tid === 'blgsort' || tid === 'blgpick') {
    const gd = ((l.content && l.content.games) || []).filter((x) => x && x.type === tid)[0];
    if (!gd) return true;
    const set = new Set();
    if (tid === 'blgpick') (gd.items || []).forEach((it) => { if (it && it.o && typeof it.a === 'number') set.add(String(it.o[it.a])); });
    else (gd.items || []).forEach((it) => { if (Array.isArray(it) && gd.buckets) set.add(String(gd.buckets[it[1]])); });
    return set.size >= 4;
  }
  if (tid === 'blank') {
    const v = _vocab(l), ps = _paras(l);
    let n = 0;
    ps.forEach((p) => v.forEach((row) => { const b = _bare(row[0]); if (b.length >= 3 && _bare(p).indexOf(b) >= 0) n++; }));
    return n >= 3;
  }
  if (tid === 'wordsearch') {
    const ws = _vocab(l).filter((r) => !/[\s\u00A0—–-]/.test(String(r[0]).trim()))
      .map((r) => _bare(r[0]).replace(/[^\u0621-\u064A]/g, '')).filter((w) => w.length >= 3 && w.length <= 9);
    return ws.length >= 4;
  }
  return true;
};

const gamePages = [];

D.grades.forEach((g) => {
  const all = flat(g);
  const crumbs = (tail) => '<p class="crumbs"><a href="/">الرئيسية</a> / <a href="/grades/">الصفوف</a> / <a href="/' + g.id + '/">' + esc(g.short) + '</a> / ' + tail + '</p>';

  /* اختبار كل درس */
  all.forEach((cur, i) => {
    const items = (g.id === 'p6' && Array.isArray(Q['p6:test:' + i]) && Q['p6:test:' + i].length) ? Q['p6:test:' + i] : Q[g.id + ':' + i];
    if (!Array.isArray(items) || !items.length) return;
    const dir = g.id + '/tests/' + i;
    const body = crumbs('<a href="/' + g.id + '/tests/">الاختبارات</a> / ' + esc(cur.l.title)) +
      '<h1 class="page-title">اختبار: ' + esc(cur.l.title) + '</h1>' +
      '<p class="page-sub">' + esc(cur.l.type) + ' · ' + esc(cur.unit.title) + ' · ' + arCount(items.length, 'question') + ' · شهادة تقدير من ٨٠٪</p>' +
      passageBlock(Q[g.id + ':lesson:' + i + ':passage'] || Q[g.id + ':unit:' + g.units.indexOf(cur.unit) + ':passage'], 'u:' + g.id + ':' + g.units.indexOf(cur.unit)) +
      '<section class="section"><div class="section-head"><h2>الأسئلة</h2></div><div class="card lsec">' + qList(items) +
      '<p><a class="btn btn-sm" href="/' + g.id + '/lesson/' + i + '/">ذاكر الدرس الأول</a></p></div></section>';
    fs.mkdirSync(dir, { recursive: true });
    fs.writeFileSync(dir + '/index.html', page({
      title: 'اختبار ' + cur.l.title + ' — ' + g.short + ' | ' + BRAND,
      desc: 'اختبار تفاعلي على درس «' + cur.l.title + '» (' + cur.l.type + ') من ' + cur.unit.title + ' — ' + g.label + ': ' + arCount(items.length, 'question') + ' بتصحيح فوري وسبب لكل إجابة وشهادة تقدير.',
      urlPath: '/' + dir + '/', body,
      jsonld: { '@context': 'https://schema.org', '@type': 'Quiz', name: 'اختبار ' + cur.l.title, inLanguage: 'ar', educationalLevel: g.label, url: SITE + '/' + dir + '/', isPartOf: { '@type': 'Course', name: g.label + ' — اللغة العربية', url: SITE + '/' + g.id + '/' } }
    }));
    urls.push(['/' + dir + '/', '0.5']);
  });

  /* اختبار كل وحدة */
  g.units.forEach((u, ui) => {
    const items = Q[g.id + ':unit:' + ui];
    if (!Array.isArray(items) || !items.length) return;
    const dir = g.id + '/tests/unit/' + ui;
    const body = crumbs('<a href="/' + g.id + '/tests/">الاختبارات</a> / ' + esc(u.title)) +
      '<h1 class="page-title">اختبار ' + esc(u.title) + '</h1>' +
      '<p class="page-sub">' + esc(g.label) + ' · ' + arCount(items.length, 'question') + ' · شهادة إتمام الوحدة من ٨٠٪</p>' +
      passageBlock(Q[g.id + ':unit:' + ui + ':passage'], 'u:' + g.id + ':' + ui) +
      '<section class="section"><div class="section-head"><h2>الأسئلة</h2></div><div class="card lsec">' + qList(items) + '</div></section>';
    fs.mkdirSync(dir, { recursive: true });
    fs.writeFileSync(dir + '/index.html', page({
      title: 'اختبار ' + u.title + ' — ' + g.short + ' | ' + BRAND,
      desc: 'اختبار شامل على ' + u.title + ' — ' + g.label + ': ' + arCount(items.length, 'question') + ' بتصحيح فوري وسبب لكل إجابة، وشهادة إتمام الوحدة من ٨٠٪.',
      urlPath: '/' + dir + '/', body,
      jsonld: { '@context': 'https://schema.org', '@type': 'Quiz', name: 'اختبار ' + u.title, inLanguage: 'ar', educationalLevel: g.label, url: SITE + '/' + dir + '/', isPartOf: { '@type': 'Course', name: g.label + ' — اللغة العربية', url: SITE + '/' + g.id + '/' } }
    }));
    urls.push(['/' + dir + '/', '0.5']);
  });

  /* الاختبار الشامل على المنهج */
  const finalItems = Q[g.id + ':final'];
  if (Array.isArray(finalItems) && finalItems.length >= 4) {
    const dir = g.id + '/tests/final';
    const body = crumbs('<a href="/' + g.id + '/tests/">الاختبارات</a> / الاختبار الشامل') +
      '<h1 class="page-title">الاختبار الشامل على المنهج كله</h1>' +
      '<p class="page-sub">' + esc(g.label) + ' · ' + arCount(finalItems.length, 'question') + ' · شهادة إتمام المنهج من ٨٠٪</p>' +
      '<section class="section"><div class="section-head"><h2>الأسئلة</h2></div><div class="card lsec">' + qList(finalItems) + '</div></section>';
    fs.mkdirSync(dir, { recursive: true });
    fs.writeFileSync(dir + '/index.html', page({
      title: 'الاختبار الشامل على المنهج كله — ' + g.short + ' | ' + BRAND,
      desc: 'الاختبار الشامل على منهج ' + g.label + ' كله: ' + arCount(finalItems.length, 'question') + ' على وحدات الترم الثلاثة، بتصحيح فوري وسبب لكل إجابة، وشهادة إتمام المنهج من ٨٠٪.',
      urlPath: '/' + dir + '/', body,
      jsonld: { '@context': 'https://schema.org', '@type': 'Quiz', name: 'الاختبار الشامل على المنهج كله', inLanguage: 'ar', educationalLevel: g.label, url: SITE + '/' + dir + '/', isPartOf: { '@type': 'Course', name: g.label + ' — اللغة العربية', url: SITE + '/' + g.id + '/' } }
    }));
    urls.push(['/' + dir + '/', '0.5']);
  }

  /* صفحة لكل لعبة */
  all.forEach((cur, i) => {
    const games = (cur.l.content && cur.l.content.games) || [];
    const seen = new Set();
    games.forEach((gm) => {
      const tid = gm && gm.type;
      if (!tid || seen.has(tid)) return;
      const payload = (gm.items || gm.pairs || gm.rows || gm.words || []);
      if (payload.length < 2) return;   /* اللعبة مش قابلة للتوليد — متعملش صفحة */
      /* لعبة الترتيب محتاجة قسم أبيات/فقرات قابل للترتيب، مش عناصر جاهزة */
      if (tid === 'order') {
        const secs = (cur.l.content && cur.l.content.sections) || [];
        if (!secs.some((s2) => s2.verses && s2.verses.length)) return;
      }
      seen.add(tid);
      const tname = (GTYPES[tid] && GTYPES[tid].name) || gm.title || 'لعبة';
      const dir = 'games/' + tid + '/' + g.id + '/' + i;
      const body = crumbs('<a href="/games/">الألعاب</a> / <a href="/games/' + tid + '/">' + esc(tname) + '</a> / ' + esc(cur.l.title)) +
        '<h1 class="page-title">' + esc(tname) + ' — ' + esc(cur.l.title) + '</h1>' +
        '<p class="page-sub">' + esc(g.label) + ' · ' + esc(cur.unit.title) + ' · ' + esc(cur.l.type) + '</p>' +
        '<section class="section"><div class="card lsec"><p>' + esc((gm.title || tname) + ' — لعبة تفاعلية على درس «' + cur.l.title + '» من ' + cur.unit.title + '.') + '</p>' +
        '<p><a class="btn" href="/games/' + tid + '/' + g.id + '/' + i + '/">ابدأ اللعبة</a></p></div></section>';
      fs.mkdirSync(dir, { recursive: true });
      fs.writeFileSync(dir + '/index.html', page({
        title: tname + ': ' + cur.l.title + ' — ' + g.short + ' | ' + BRAND,
        desc: tname + ' على درس «' + cur.l.title + '» من ' + cur.unit.title + ' — ' + g.label + '، لعبة تعليمية تفاعلية مع سبب لكل إجابة.',
        urlPath: '/' + dir + '/', body, noindex: true,
        jsonld: { '@context': 'https://schema.org', '@type': 'LearningResource', name: tname + ': ' + cur.l.title, inLanguage: 'ar', educationalLevel: g.label, learningResourceType: 'لعبة تعليمية', url: SITE + '/' + dir + '/', isPartOf: { '@type': 'Course', name: g.label + ' — اللغة العربية', url: SITE + '/' + g.id + '/' } }
      }));
      if (!GAMEQ[tid + '|' + g.id + '|' + i]) return;   /* مفيش صفحة متولّدة → متسجّلش لينك */
      gamePages.push({ tid, tname, gid: g.id, short: g.short, i, title: cur.l.title });
      urls.push(['/' + dir + '/', '0.3']);
    });
  });
});

/* صفحة فهرس لكل نوع لعبة */
Object.keys(GTYPES).forEach((tid) => {
  const t = GTYPES[tid];
  const seen = new Set();
  const rows = gamePages.filter((x) => { if (x.tid !== tid) return false; const k = x.gid + '/' + x.i; if (seen.has(k)) return false; seen.add(k); return true; });
  if (!rows.length) return;   /* نوع مفيهوش ولا لعبة على المحتوى الحالي — مش بنعمل صفحة فاضية */
  const body = '<p class="crumbs"><a href="/">الرئيسية</a> / <a href="/games/">الألعاب</a> / ' + esc(t.name) + '</p>' +
    '<h1 class="page-title">' + esc(t.name) + '</h1>' +
    '<p class="page-sub">' + esc(t.goal || '') + (t.stages ? ' — ' + esc(t.stages) : '') + ' · ' + arCount(rows.length, 'game') + '</p>' +
    '<section class="section"><div class="card">' + (rows.length ? '<ul>' + rows.map((r) =>
      '<li><a href="/games/' + r.tid + '/' + r.gid + '/' + r.i + '/">' + esc(r.title) + '</a> <small>(' + esc(r.short) + ')</small></li>').join('') + '</ul>'
      : '<p>اللعبة دي بتتولّد من مفردات الدرس، وبتتفتح من صفحة الدرس مباشرة.</p>') + '</div></section>';
  fs.mkdirSync('games/' + tid, { recursive: true });
  fs.writeFileSync('games/' + tid + '/index.html', page({
    title: t.name + ' — ألعاب تعليمية | ' + BRAND,
    desc: t.name + ': ' + (t.goal || '') + ' — ' + arCount(rows.length, 'game') + ' على دروس اللغة العربية من رابعة ابتدائي لتالتة إعدادي.',
    urlPath: '/games/' + tid + '/', body, noindex: true,
    jsonld: { '@context': 'https://schema.org', '@type': 'CollectionPage', name: t.name, inLanguage: 'ar', url: SITE + '/games/' + tid + '/' }
  }));

});


/* ---------- صفحات /pN/lessons/ + كل نسخ الألعاب اللي التطبيق بيربط عليها ---------- */
D.grades.forEach((g) => {
  const all = flat(g);
  const dir = g.id + '/lessons';
  const body = '<p class="crumbs"><a href="/">الرئيسية</a> / <a href="/grades/">الصفوف</a> / <a href="/' + g.id + '/">' + esc(g.short) + '</a> / الدروس</p>' +
    '<h1 class="page-title">دروس ' + esc(g.short) + '</h1>' +
    '<p class="page-sub">' + esc(g.label) + ' · ' + arCount(all.length, 'lesson') + '</p>' +
    g.units.map((u) => '<section class="section"><div class="section-head"><h2>' + esc(u.title) + '</h2></div><div class="card"><ul>' +
      u.lessons.map((l) => {
        const i = all.findIndex((x) => x.l === l);
        return '<li>' + (l.content ? '<a href="/' + g.id + '/lesson/' + i + '/">' + esc(l.title) + '</a>' : esc(l.title) + ' <span class="lstat soon">قريب</span>') + '</li>';
      }).join('') + '</ul></div></section>').join('');
  fs.mkdirSync(dir, { recursive: true });
  fs.writeFileSync(dir + '/index.html', page({
    title: 'دروس ' + g.short + ' — اللغة العربية | ' + BRAND,
    desc: 'كل دروس ' + g.label + ' في اللغة العربية: ' + arCount(all.length, 'lesson') + ' على ' + arCount(g.units.length, 'unit') + ' من كتاب الوزارة، مع شرح وتدريبات تفاعلية.',
    urlPath: '/' + dir + '/', body,
    jsonld: { '@context': 'https://schema.org', '@type': 'CollectionPage', name: 'دروس ' + g.short, inLanguage: 'ar', url: SITE + '/' + dir + '/' }
  }));
  urls.push(['/' + dir + '/', '0.6']);
});

/* صفحات اللعبة بتتولّد من games الموجودة فعلًا في الدرس فقط.
   أي نوع مش في الدرس بيطلع للطالب «اللعبة دي مش موجودة في الدرس»، فمش بنعملّه صفحة. */
Object.keys(GTYPES).forEach((tid) => {
  const t = GTYPES[tid];
  const inst = ((gctx.window.NABD_GAMES.instances(tid)) || []).filter((x) => GAMEQ[tid + '|' + x.gid + '|' + x.idx]);
  inst.forEach((x) => {
    const Q = GAMEQ[tid + '|' + x.gid + '|' + x.idx];
    const dir = 'games/' + tid + '/' + x.gid + '/' + x.idx;
    const body = '<p class="crumbs"><a href="/">الرئيسية</a> / <a href="/games/">الألعاب</a> / <a href="/games/' + tid + '/">' + esc(t.name) + '</a> / ' + esc(x.title) + '</p>' +
      '<h1 class="page-title">' + esc(t.name) + ' — ' + esc(x.title) + '</h1>' +
      '<p class="page-sub">' + esc(x.gshort) + ' · ' + esc(x.type || '') + ' · ' + esc(t.goal || '') + '</p>' +
      '<section class="section"><div class="card lsec"><p>' + esc(t.name + ' على درس «' + x.title + '» من ' + x.gshort + '.') + '</p>' +
      '<p><a class="btn" href="/games/' + tid + '/' + x.gid + '/' + x.idx + '/">ابدأ اللعبة</a></p></div></section>' +
      '<section class="section"><div class="section-head"><h2>محتوى اللعبة (' + arCount(Q.length, 'عنصر') + ')</h2></div><div class="card lsec"><ul>' +
      Q.map((it) => {
        /* عناصر بعض الألعاب نصوص عادية (زي ترتيب الأحداث) — بتتعرض كنصّ واحد بدل سطر فاضي */
        if (typeof it === 'string') return '<li>' + qmd(it) + '</li>';
        const q = String(it.q || ''), a = String(it.a || '');
        if (!q && !a) return '';
        return '<li>' + qmd(q) + (a ? ' → <strong>' + qmd(a) + '</strong>' : '') +
          (it.why ? ' <small>(' + qmd(String(it.why)) + ')</small>' : '') + '</li>';
      }).join('') + '</ul></div></section>';
    fs.mkdirSync(dir, { recursive: true });
    fs.writeFileSync(dir + '/index.html', page({
      title: t.name + ': ' + x.title + ' — ' + x.gshort + ' | ' + BRAND,
      desc: t.name + ' على درس «' + x.title + '» — ' + x.gshort + '. لعبة تعليمية تفاعلية مع سبب لكل إجابة.',
      urlPath: '/' + dir + '/', body, noindex: true,
      jsonld: { '@context': 'https://schema.org', '@type': 'LearningResource', name: t.name + ': ' + x.title, inLanguage: 'ar', educationalLevel: x.gshort, learningResourceType: 'لعبة تعليمية', url: SITE + '/' + dir + '/', isPartOf: { '@type': 'Course', name: x.gshort + ' — اللغة العربية', url: SITE + '/' + x.gid + '/' } }
    }));
    gamePages.push({ tid, tname: t.name, gid: x.gid, short: x.gshort, i: x.idx, title: x.title });
  });
});

/* مرحلة النوع: من توزيع الألعاب الفعلي على الصفوف (نفس اللي بيظهر في كارت صفحة الألعاب) */
function gstage(tid) {
  let prim = 0, prep = 0;
  gamePages.forEach((x) => { if (x.tid !== tid) return; if (/^p[456]$/.test(x.gid)) prim++; else prep++; });
  if (prim && prep) return 'كل الصفوف';
  if (prep) return 'إعدادي';
  if (prim) return 'ابتدائي';
  const t = GTYPES[tid];
  return (t && t.stages) || 'كل الصفوف';
}
/* ---------- فهارس أنواع الألعاب (بعد توليد صفحات الألعاب كلها) ---------- */
{
  const GICONS = (gctx.window.NABD_GAMES && gctx.window.NABD_GAMES.icons) || {};
  const UNIT_OF = {};
  D.grades.forEach((g) => { let gi = 0; g.units.forEach((u) => { u.lessons.forEach(() => { UNIT_OF[g.id + '/' + (gi++)] = u.title || ''; }); }); });
  const GORDER = {};
  D.grades.forEach((g, gi) => { GORDER[g.id] = gi; });
  const byType = {};
  gamePages.forEach((x) => { (byType[x.tid] = byType[x.tid] || []).push(x); });
  Object.keys(GTYPES).forEach((tid) => {
    const t = GTYPES[tid];
    const seenK = new Set();
    const rows = (byType[tid] || []).filter((x) => { const k = x.gid + '/' + x.i + '/' + (x.title || ''); if (seenK.has(k)) return false; seenK.add(k); return true; });
    rows.sort((a, b) => ((GORDER[a.gid] || 0) - (GORDER[b.gid] || 0)) || (a.i - b.i));
    const byGrade = {};
    rows.forEach((r) => { (byGrade[r.gid] = byGrade[r.gid] || []).push(r); });
    const secs = D.grades.map((g) => {
      const rr = byGrade[g.id] || [];
      if (!rr.length) return '';
      const fl = flat(g);
      return '<section class="gfam"><div class="gfam-head"><h2>' + esc(g.label || g.short) + '</h2><span>' + arCount(rr.length, 'lesson') + '</span></div><div class="glist">' +
        rr.map((r) => '<a class="grow tap" href="/games/' + r.tid + '/' + r.gid + '/' + r.i + '/"><b>' + esc(r.title) + '</b><span>' + esc((fl[r.i] && ((fl[r.i].l && fl[r.i].l.type) || fl[r.i].type)) || '') + '</span><i>›</i></a>').join('') +
        '</div></section>';
    }).join('');
    const body = '<p class="crumbs"><a href="/">الرئيسية</a> / <a href="/games/">الألعاب</a> / ' + esc(t.name) + '</p>' +
      '<h1 class="page-title">' + esc(t.name) + '</h1>' +
      '<p class="page-sub">' + esc(t.goal || '') + ' — ' + esc(gstage(tid)) + ' · ' + arCount(rows.length, 'game') + '</p>' +
      (secs || '<section class="section"><div class="card"><p>اللعبة دي بتتولّد من محتوى الدرس وبتتفتح من صفحة الدرس نفسها.</p><p><a class="btn" href="/grades/">اختار الصف</a></p></div></section>');
    fs.mkdirSync('games/' + tid, { recursive: true });
    fs.writeFileSync('games/' + tid + '/index.html', page({
      title: t.name + ' — ألعاب تعليمية | ' + BRAND,
      desc: t.name + ': ' + (t.goal || '') + ' — ' + arCount(rows.length, 'game') + ' على دروس اللغة العربية.',
      urlPath: '/games/' + tid + '/', body, noindex: true,
      jsonld: { '@context': 'https://schema.org', '@type': 'CollectionPage', name: t.name, inLanguage: 'ar', url: SITE + '/games/' + tid + '/' }
    }));
  });
}

/* ---------- فهارس الصفوف: الاختبارات / المراجعة / الألعاب + فهرس الألعاب ---------- */
{
  const crumbG = (g, tail) => '<p class="crumbs"><a href="/">الرئيسية</a> / <a href="/grades/">الصفوف</a> / <a href="/' + g.id + '/">' + esc(g.short) + '</a> / ' + tail + '</p>';

  /* أنواع إضافية بتيجي من محتوى الدروس (games[].type) ومش في GTYPES */
  const EXTRA = {};
  gamePages.forEach((x) => { if (!GTYPES[x.tid] && !EXTRA[x.tid]) EXTRA[x.tid] = { name: x.tname, goal: '' }; });
  const ALLTYPES = Object.assign({}, EXTRA, GTYPES);

  /* /games/ — الكروت بتتكتب في الـHTML وقت البناء: مفيش أي عدّ أو حالة بالجافاسكريبت */
  const GFAMILIES = (gctx.window.NABD_GAMES && gctx.window.NABD_GAMES.families) || [];
  const GTYPESARR = (gctx.window.NABD_GAMES && gctx.window.NABD_GAMES.types) || [];
  const GICONS2 = (gctx.window.NABD_GAMES && gctx.window.NABD_GAMES.icons) || {};
  const GCOUNTMAP = (global.__GCOUNT && global.__GCOUNT.total) || {};
  const stageOf = (tid) => {
    let prim = 0, prep = 0;
    gamePages.forEach((x) => { if (x.tid !== tid) return; if (/^p[456]$/.test(x.gid)) prim++; else prep++; });
    if (prim && prep) return 'كل الصفوف';
    if (prep) return 'إعدادي';
    if (prim) return 'ابتدائي';
    const t = GTYPES[tid];
    return (t && t.stages) || 'كل الصفوف';
  };
  const gnum = (n) => { const w = ['٠','١','٢','٣','٤','٥','٦','٧','٨','٩']; return String(n).split('').map((d) => w[+d]).join(''); };
  const gCountLabel = (n) => n === 0 ? 'قريب' : (n === 1 ? 'لعبة واحدة' : gnum(n) + ' لعبة');
  const hubChips = '<div class="gpfam-wrap" data-gpfam-wrap><div class="gpfam" data-gpfam><span class="gpfam-l">بالباب:</span>' +
    '<button type="button" class="gpchip on" data-fam="all">الكل</button>' +
    GFAMILIES.map((f) => '<button type="button" class="gpchip" data-fam="' + f.id + '">' + esc(f.name) + '</button>').join('') + '</div>' +
    '<span class="gpmore" aria-hidden="true"><svg viewBox="0 0 24 24"><path d="m14 7-5 5 5 5"/></svg></span></div>' +
    '<script>(function(){function s(){var f=document.querySelector("[data-gpfam]"),w=document.querySelector("[data-gpfam-wrap]");if(!f||!w)return;var e=f.scrollWidth-f.clientWidth;w.classList.toggle("at-end",Math.abs(f.scrollLeft)>=e-4);}s();var f=document.querySelector("[data-gpfam]");if(f){f.addEventListener("scroll",s,{passive:true});window.addEventListener("resize",s);}})();</script>';
  const hubSections = GFAMILIES.map((f) => {
    const ts = GTYPESARR.filter((t) => t.fam === f.id);
    if (!ts.length) return '';
    const cards = ts.map((t) => {
      const n = GCOUNTMAP[t.id] || 0;
      const soon = n === 0;
      return '<' + (soon ? 'div' : 'a') + ' class="gtcard' + (soon ? ' soon' : ' tap') + '"' +
        (soon ? '' : ' href="/games/' + t.id + '/" data-nospa="1"') +
        ' data-type="' + t.id + '" data-fam="' + f.id + '">' +
        '<span class="gtic">' + (GICONS2[t.icon] || GICONS2.target || '') + '</span>' +
        '<b class="gtname">' + esc(t.name) + '</b>' +
        '<span class="gtgoal">' + esc(t.goal) + '</span>' +
        '<span class="gtmeta">' + esc(stageOf(t.id)) + ' · ' + gCountLabel(n) + '</span>' +
        '</' + (soon ? 'div' : 'a') + '>';
    }).join('');
    return '<section class="gfam" data-fam-block="' + f.id + '"><div class="gfam-head"><h2>' + esc(f.name) + '</h2><span>' + esc(f.hint) + '</span></div><div class="gtgrid">' + cards + '</div></section>';
  }).join('');
  const hubStatic = '<div class="wrap gpage" data-games-static>' +
    '<p class="crumbs"><a href="/">الرئيسية</a> / الألعاب</p>' +
    '<h1 class="page-title">الألعاب</h1>' +
    '<p class="page-sub">ألعاب على محتوى الدروس نفسها — كل لعبة ليها هدف تعليمي مكتوب تحتها. اختار الباب اللي عايز تتدرّب عليه.</p>' +
    hubChips + hubSections + '</div>';

  /* فهرس لكل نوع إضافي */
  Object.keys(EXTRA).forEach((tid) => {
    const t = EXTRA[tid];
    const rows = gamePages.filter((x) => x.tid === tid);
    fs.mkdirSync('games/' + tid, { recursive: true });
    fs.writeFileSync('games/' + tid + '/index.html', page({
      title: t.name + ' — ألعاب تعليمية | ' + BRAND,
      desc: t.name + ': ' + arCount(rows.length, 'game') + ' على دروس اللغة العربية، مع سبب لكل إجابة.',
      urlPath: '/games/' + tid + '/', noindex: true,
      body: '<p class="crumbs"><a href="/">الرئيسية</a> / <a href="/games/">الألعاب</a> / ' + esc(t.name) + '</p>' +
        '<h1 class="page-title">' + esc(t.name) + '</h1>' +
        '<p class="page-sub">' + arCount(rows.length, 'game') + '</p>' +
        '<section class="section"><div class="card"><ul>' +
        rows.map((r) => '<li><a href="/games/' + r.tid + '/' + r.gid + '/' + r.i + '/">' + esc(r.title) + '</a> <small>(' + esc(r.short) + ')</small></li>').join('') +
        '</ul></div></section>',
      jsonld: { '@context': 'https://schema.org', '@type': 'CollectionPage', name: t.name, inLanguage: 'ar', url: SITE + '/games/' + tid + '/' }
    }));
  });
  const gamesIndexHtml = page({
    title: 'الألعاب التعليمية | ' + BRAND,
    desc: 'ألعاب تعليمية على محتوى دروس اللغة العربية: توصيل، ذاكرة، تصنيف، اختار الصح، صح ولا غلط.',
    urlPath: '/games/', noindex: true,
    body: hubStatic,
    jsonld: { '@context': 'https://schema.org', '@type': 'CollectionPage', name: 'الألعاب التعليمية', inLanguage: 'ar', url: SITE + '/games/' }
    });
  /* صفحة الألعاب: مش محتاجة سكربت الشهادات ولا سكربت الاستماع — بنشيلهم من الصفحة دي بس
     (الشهادات بتطلع من التدريبات والاختبارات، والاستماع مش موجود في الألعاب) */
  const gamesIndexTrimmed = gamesIndexHtml
    .replace(/[ \t]*<script[^>]*src="\/assets\/cert\.min\.js[^"]*"[^>]*><\/script>\s*/g, '')
    .replace(/[ \t]*<script[^>]*src="\/assets\/listen\.min\.js[^"]*"[^>]*><\/script>\s*/g, '');
  fs.writeFileSync('games/index.html', gamesIndexTrimmed.replace('</head>', '<script src="/assets/gcounts.js"></script>\n</head>'));

  D.grades.forEach((g) => {
    const all = flat(g);

    /* /pN/tests/ */
    const lessonTests = all.map((cur, i) => {
      const items = Q[g.id + ':' + i];
      if (!Array.isArray(items) || !items.length) return '';
      return '<li><a href="/' + g.id + '/tests/' + i + '/">' + esc(cur.l.title) + '</a> <small>(' + arCount(items.length, 'question') + ' · ' + esc(cur.l.type) + ')</small></li>';
    }).join('');
    const unitTests = g.units.map((u, ui) => {
      const items = Q[g.id + ':unit:' + ui];
      if (!Array.isArray(items) || !items.length) return '';
      return '<li><a href="/' + g.id + '/tests/unit/' + ui + '/">اختبار شامل: ' + esc(u.title) + '</a> <small>(' + arCount(items.length, 'question') + ')</small></li>';
    }).join('');
    const nLesson = all.filter((cur, i) => Array.isArray(Q[g.id + ':' + i]) && Q[g.id + ':' + i].length).length;
    const nUnit = g.units.filter((u, ui) => Array.isArray(Q[g.id + ':unit:' + ui]) && Q[g.id + ':unit:' + ui].length).length;
    const finalItems2 = Q[g.id + ':final'];
    const finalRow = (Array.isArray(finalItems2) && finalItems2.length >= 4)
      ? '<li><a href="/' + g.id + '/tests/final/">الاختبار الشامل على المنهج كله</a> <small>(' + arCount(finalItems2.length, 'question') + ')</small></li>' : '';
    fs.writeFileSync(g.id + '/tests/index.html', page({
      title: 'اختبارات الصف — ' + g.short + ' | ' + BRAND,
      desc: 'اختبارات ' + g.label + ': ' + ar(nLesson) + ' اختبار درس و' + ar(nUnit) + ' اختبار وحدة، بتصحيح فوري وسبب لكل إجابة وشهادة تقدير.',
      urlPath: '/' + g.id + '/tests/',
      body: crumbG(g, 'الاختبارات') +
        '<h1 class="page-title">اختبارات ' + esc(g.short) + '</h1>' +
        '<p class="page-sub">' + esc(g.label) + ' · ' + ar(nLesson) + ' اختبار درس · ' + ar(nUnit) + ' اختبار وحدة · تصحيح فوري وسبب لكل إجابة.</p>' +
        '<section class="section"><div class="section-head"><h2>اختبار كل درس</h2></div><div class="card"><ul>' + (lessonTests || '<li>قيد الإعداد</li>') + '</ul></div></section>' +
        '<section class="section"><div class="section-head"><h2>اختبار كل وحدة</h2></div><div class="card"><ul>' + (unitTests || '<li>قيد الإعداد</li>') + finalRow + '</ul></div></section>',
      jsonld: { '@context': 'https://schema.org', '@type': 'CollectionPage', name: 'اختبارات ' + g.short, inLanguage: 'ar', url: SITE + '/' + g.id + '/tests/' }
    }));

    /* /pN/review/ */
    const rv = RV[g.id] || {};
    const rvRows = Object.keys(rv).map((k) => {
      const r = rv[k];
      if (!r) return '';
      const slug = /^u(\d+)$/.test(k) ? String(parseInt(k.slice(1), 10) - 1) : (k === 'final' ? 'all' : k);
      return '<li><a href="/' + g.id + '/review/' + slug + '/">' + esc(r.title || ('مراجعة ' + g.short)) + '</a></li>';
    }).join('');
    fs.writeFileSync(g.id + '/review/index.html', page({
      title: 'مراجعة الصف — ' + g.short + ' | ' + BRAND,
      desc: 'مراجعة ' + g.label + ' على وحدات كتاب الوزارة وعلى المنهج كله: خلاصات وقواعد وأسئلة بنماذج إجابتها.',
      urlPath: '/' + g.id + '/review/',
      body: crumbG(g, 'المراجعة') +
        '<h1 class="page-title">مراجعة ' + esc(g.short) + '</h1>' +
        '<p class="page-sub">' + esc(g.label) + ' · مراجعة كل وحدة والمراجعة النهائية.</p>' +
        '<section class="section"><div class="card"><ul>' + (rvRows || '<li>قيد الإعداد</li>') + '</ul></div></section>',
      jsonld: { '@context': 'https://schema.org', '@type': 'CollectionPage', name: 'مراجعة ' + g.short, inLanguage: 'ar', url: SITE + '/' + g.id + '/review/' }
    }));

    /* /pN/games/<رقم الدرس>/ — المسار اللي التطبيق نفسه بيربط عليه (#/grade/pN/games/i) */
    all.forEach((cur, i) => {
      const rows = [...new Map(gamePages.filter((x) => x.gid === g.id && x.i === i).map((x) => [x.tid, x])).values()];
      if (!rows.length) return;
      const dir = g.id + '/games/' + i;
      fs.mkdirSync(dir, { recursive: true });
      fs.writeFileSync(dir + '/index.html', page({
        title: 'ألعاب درس ' + cur.l.title + ' — ' + g.short + ' | ' + BRAND,
        desc: 'ألعاب درس «' + cur.l.title + '» (' + cur.l.type + ') من ' + cur.unit.title + ' — ' + g.label + ': ' + arCount(rows.length, 'game') + ' على محتوى الدرس نفسه.',
        urlPath: '/' + dir + '/',
        body: crumbG(g, '<a href="/' + g.id + '/games/">الألعاب</a> / ' + esc(cur.l.title)) +
          '<h1 class="page-title">ألعاب: ' + esc(cur.l.title) + '</h1>' +
          '<p class="page-sub">' + esc(cur.l.type) + ' · ' + esc(cur.unit.title) + ' · ' + arCount(rows.length, 'game') + '</p>' +
          '<section class="section"><div class="card"><ul>' +
          rows.map((r) => '<li><a href="/games/' + r.tid + '/' + r.gid + '/' + r.i + '/">' + esc(r.tname) + '</a></li>').join('') +
          '</ul><p><a class="btn btn-sm" href="/' + g.id + '/lesson/' + i + '/">ذاكر الدرس الأول</a></p></div></section>',
        jsonld: { '@context': 'https://schema.org', '@type': 'CollectionPage', name: 'ألعاب درس ' + cur.l.title, inLanguage: 'ar', url: SITE + '/' + dir + '/' }
      }));
      urls.push(['/' + dir + '/', '0.5']);
    });

    /* /pN/games/ */
    const mine = [...new Map(gamePages.filter((x) => x.gid === g.id).map((x) => [x.tid + '|' + x.i, x])).values()];
    const byType = Object.keys(ALLTYPES).map((tid) => {
      const rows = mine.filter((x) => x.tid === tid);
      if (!rows.length) return '';
      return '<section class="section"><div class="section-head"><h2>' + esc(ALLTYPES[tid].name) + '</h2></div><div class="card"><ul>' +
        rows.map((r) => '<li><a href="/games/' + r.tid + '/' + r.gid + '/' + r.i + '/">' + esc(r.title) + '</a></li>').join('') +
        '</ul></div></section>';
    }).join('');
    fs.writeFileSync(g.id + '/games/index.html', page({
      title: 'ألعاب الصف — ' + g.short + ' | ' + BRAND,
      desc: 'ألعاب ' + g.label + ' على دروس اللغة العربية: ' + arCount(mine.length, 'game') + ' حسب مادة كل درس، مع سبب لكل إجابة.',
      urlPath: '/' + g.id + '/games/',
      body: crumbG(g, 'الألعاب') +
        '<h1 class="page-title">ألعاب ' + esc(g.short) + '</h1>' +
        '<p class="page-sub">' + esc(g.label) + ' · ' + arCount(mine.length, 'game') + ' على دروس الصف.</p>' +
        (byType || '<section class="section"><div class="card"><p>الألعاب بتتولّد من مفردات الدروس، وبتتفتح من صفحة الدرس مباشرة.</p></div></section>'),
      jsonld: { '@context': 'https://schema.org', '@type': 'CollectionPage', name: 'ألعاب ' + g.short, inLanguage: 'ar', url: SITE + '/' + g.id + '/games/' }
    }));
  });
}

/* أي صفحة موجودة على القرص ومش متسجلة في الـsitemap تتضاف تلقائيًا */
{
  const walk = (dir, acc) => {
    for (const name of fs.readdirSync(dir)) {
      const full = path.join(dir, name);
      const st = fs.statSync(full);
      if (st.isDirectory()) walk(full, acc);
      else if (name === 'index.html') acc.push('/' + path.relative('.', dir).split(path.sep).join('/') + (dir === '.' ? '' : '/'));
    }
    return acc;
  };
  const known = new Set(urls.map((u) => u[0]));
  let added = 0;
  for (const u of walk('.', [])) {
    const norm = u.replace(/^\./, '');
    if (!norm || known.has(norm) || norm === '/' || norm === '/200/' || norm.indexOf('/_') === 0) continue;
    urls.push([norm, '0.4']);
    known.add(norm);
    added++;
  }
  console.log('sitemap: اتضاف', added, 'صفحة من القرص');
}

/* ---------- sitemap + robots ---------- */
/* إزالة تكرار الروابط (نفس الصفحة ممكن تتضاف من أكتر من مكان) — الأولوية الأعلى تفوز */
/* لوحة الإدارة مش بتتسجل في الـsitemap */
for (let i = urls.length - 1; i >= 0; i--) if (urls[i][0] === '/admin/') urls.splice(i, 1);
const uniqUrls = [];
{
  const seen = new Map();
  urls.forEach(([u, p]) => {
    if (!seen.has(u)) { seen.set(u, p); uniqUrls.push([u, p]); }
    else if (parseFloat(p) > parseFloat(seen.get(u))) { seen.set(u, p); uniqUrls[uniqUrls.findIndex((x) => x[0] === u)][1] = p; }
  });
}
const sitemapEntry = ([u, p]) => '  <url><loc>' + SITE + u + '</loc><lastmod>' + TODAY + '</lastmod><changefreq>weekly</changefreq><priority>' + p + '</priority></url>';
const sitemapHead = '<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n';
const sitemap = sitemapHead + uniqUrls.map(sitemapEntry).join('\n') + '\n</urlset>\n';
fs.writeFileSync('sitemap.xml', sitemap);
/* نسخة تشخيصية لاختبار قراءة جوجل: أول ٥٠ رابط بنفس الصيغة بالظبط */
fs.writeFileSync('sitemap-ar.xml', sitemapHead + uniqUrls.slice(0, 50).map(sitemapEntry).join('\n') + '\n</urlset>\n');
fs.writeFileSync('robots.txt', 'User-agent: *\nAllow: /\n\nSitemap: ' + SITE + '/sitemap.xml\n');
/* 200.html = شل التطبيق، مش صفحة محتوى → noindex */
{
  const shell = fs.readFileSync('index.html', 'utf8');
  fs.writeFileSync('200.html', shell.replace('</head>', '<meta name="robots" content="noindex,follow">\n</head>'));
}
console.log('200.html مكتوب بـnoindex');
/* فهرس الدروس للوحة الإدارة: كل درس موجود على الموقع بعنوانه وصفّه وحالته.
   بيتولّد من الصفحات المبنية نفسها، فمفيش مصدر بيانات تاني يتعارض معاها. */
try {
  const LIDX = [];
  for (const g of (D.grades || [])) {
    const gdir = g.id;
    if (!fs.existsSync(gdir + '/lesson')) continue;
    for (const d of fs.readdirSync(gdir + '/lesson')) {
      if (!/^\d+$/.test(d)) continue;
      const f = gdir + '/lesson/' + d + '/index.html';
      if (!fs.existsSync(f)) continue;
      const h = fs.readFileSync(f, 'utf8');
      const t = (h.match(/<title>([^<]*)<\/title>/) || [])[1] || '';
      const title = t.split(' — ')[0].trim();
      LIDX.push({ key: g.id + ':' + d, grade: g.label || g.short || g.id, gid: g.id, i: Number(d), title, hidden: h.indexOf('الدرس مش متاح') > -1 });
    }
  }
  LIDX.sort((a, b) => (a.gid === b.gid ? a.i - b.i : a.gid < b.gid ? -1 : 1));
  fs.writeFileSync('assets/lessons-admin.json', JSON.stringify({ v: 1, count: LIDX.length, lessons: LIDX }) + '\n');
  try {
    const ap = 'admin/index.html';
    let ah = fs.readFileSync(ap, 'utf8');
    if (ah.indexOf('__LESSONS_ADMIN') < 0) {
      ah = ah.replace('</body>', '<script>window.__LESSONS_ADMIN=' + JSON.stringify(LIDX) + ';</script>\n</body>');
      fs.writeFileSync(ap, ah);
    }
  } catch (e) { console.log('lessons-inline: ' + e.message); }
  console.log('lessons-admin:', LIDX.length);
} catch (e) { console.log('lessons-admin: ' + e.message); }

console.log('pages:', uniqUrls.length, '| lessons with content:', uniqUrls.filter((u) => u[0].includes('/lesson/')).length);

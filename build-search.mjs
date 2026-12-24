/* يبني فهرس البحث (assets/search-index.min.js) من كل الدروس والمراجعات والمذكرات.
   الفهرس بيتحمّل في الصفحة عند أول بحث، فحجمه لازم يفضل صغير:
   كل صفحة بتتخزن كعنوان + نوع + لينك + كلماتها الفريدة من غير تشكيل. */
import fs from 'fs';
import zlib from 'zlib';

function load(file, key) {
  const src = fs.readFileSync(file, 'utf8');
  const w = {};
  new Function('window', src)(w);
  return w[key];
}

/* نفس تطبيع البحث اللي في assets/app.js — لازم يفضلوا متطابقين */
function norm(x) {
  return String(x || '')
    .replace(/[\u0610-\u061A\u064B-\u065F\u0670\u06D6-\u06ED\u0640]/g, '')
    .replace(/[أإآٱ]/g, 'ا').replace(/ى/g, 'ي').replace(/ة/g, 'ه')
    .replace(/[^\u0621-\u064Aa-zA-Z0-9\u0660-\u0669]+/g, ' ')
    .replace(/\s+/g, ' ').trim();
}

const SKIP_KEYS = new Set(['id', 'url', 'href', 'src', 'img', 'image', 'icon', 'color',
  'audio', 'audioNote', 'listenAudio', 'audioLink', 'audioMap', 'pages']);

function collect(v, out) {
  if (v == null) return;
  if (typeof v === 'string') {
    if (!/^https?:\/\//.test(v) && !/^\/[a-z]/i.test(v) && !/\.(mp3|m4a|ogg|wav|png|jpe?g|webp|svg)$/i.test(v)) out.push(v);
    return;
  }
  if (typeof v === 'number' || typeof v === 'boolean') { out.push(String(v)); return; }
  if (Array.isArray(v)) { for (const x of v) collect(x, out); return; }
  if (typeof v === 'object') {
    for (const k of Object.keys(v)) {
      if (SKIP_KEYS.has(k)) continue;
      collect(v[k], out);
    }
  }
}

function words(text) {
  const seen = new Set();
  const out = [];
  for (const w of norm(text).split(' ')) {
    if (!w || seen.has(w)) continue;
    seen.add(w);
    out.push(w);
  }
  return out.join(' ');
}

const D = load('assets/data.js', 'NABD');
const R = load('assets/reviews.js', 'NABD_REVIEWS');
const pages = [];

/* صفحة لكل صف: عنوان الصف + الكتاب + الوحدات */
(D.grades || []).forEach((g) => {
  const t = [];
  collect([g.label, g.short, g.stage, g.book && g.book.title], t);
  (g.units || []).forEach((u) => { t.push(u.title); (u.lessons || []).forEach((l) => t.push(l.title)); });
  pages.push([g.label, 'صفحة صف', '/' + g.id + '/', words(t.join(' '))]);
});

/* صفحة لكل درس: العنوان والنوع والصفحات والأهداف والشرح والمفردات والشاعر والقواعد والإملاء والألعاب */
(D.grades || []).forEach((g) => {
  let i = 0;
  (g.units || []).forEach((u) => {
    (u.lessons || []).forEach((l) => {
      const t = [l.title, l.type, u.title, g.label, g.short];
      collect(l.content, t);
      collect([l.author, l.grammar, l.spelling, l.speaking, l.writing], t);
      pages.push([l.title, g.short + ' · ' + (l.type || 'درس'), '/' + g.id + '/lesson/' + i + '/', words(t.join(' '))]);
      i++;
    });
  });
});

/* صفحة لكل مراجعة: المراجعة النهائية ومراجعة كل وحدة + أي مراجعة زيادة (shamela/exam) */
Object.keys(R || {}).forEach((gid) => {
  const g = (D.grades || []).find((x) => x.id === gid) || { short: gid };
  Object.keys(R[gid] || {}).forEach((k) => {
    const e = R[gid][k];
    if (!e || typeof e !== 'object') return;
    const sub = k === 'final' ? 'all' : (/^u\d+$/.test(k) ? String(parseInt(k.slice(1), 10) - 1) : k);
    const t = [e.title, g.label, g.short];
    collect(e, t);
    pages.push([e.title || 'مراجعة', 'مراجعة · ' + g.short, '/' + gid + '/review/' + sub + '/', words(t.join(' '))]);
  });
});

/* المذكرات */
(D.booklets || []).forEach((b) => {
  const t = [b.title, b.grade, 'مذكرة'];
  collect(b, t);
  pages.push([b.title + ' — ' + b.grade, 'مذكرة', '/notes/', words(t.join(' '))]);
});

const json = 'window.NABD_SEARCH={"v":1,"pages":' + JSON.stringify(pages) + '};\n';
fs.writeFileSync('assets/search-index.min.js', json);
const gz = zlib.gzipSync(Buffer.from(json)).length;
const wordsTotal = pages.reduce((n, p) => n + p[3].split(' ').length, 0);
console.log('✅ فهرس البحث: ' + pages.length + ' صفحة · ' + wordsTotal + ' كلمة · ' +
  (Buffer.byteLength(json) / 1024).toFixed(0) + ' كيلوبايت (مضغوط ' + (gz / 1024).toFixed(0) + ')');

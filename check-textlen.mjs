/* حارس النصوص: أي تعديل على quiz.js أو reviews.js ما يصغّرش أي نص موجود.
   بيقارن كل نص بآخر نسخة معتمدة محفوظة في _work/textlen-baseline.json */
import fs from 'fs';
import vm from 'vm';

const FILES = [['assets/quiz.js', 'NABD_QUIZ'], ['assets/reviews.js', 'NABD_REVIEWS']];
const BASE = '_work/textlen-baseline.json';

function load(file) {
  const ctx = { window: {} };
  vm.createContext(ctx);
  vm.runInContext(fs.readFileSync(file, 'utf8'), ctx);
  return ctx.window;
}
function strings(obj) {
  const out = new Map();
  (function walk(o, p) {
    if (typeof o === 'string') { out.set(p, o); return; }
    if (Array.isArray(o)) { o.forEach((x, i) => walk(x, p + '[' + i + ']')); return; }
    if (o && typeof o === 'object') { for (const k of Object.keys(o)) walk(o[k], p + '.' + k); }
  })(obj, '');
  return out;
}
const strip = (s) => s.replace(/[\u064B-\u0652\u0670\u0640]/g, '');

let baseline = {};
try { baseline = JSON.parse(fs.readFileSync(BASE, 'utf8')); } catch (e) { baseline = {}; }

let bad = [];
let total = 0;
for (const [file, name] of FILES) {
  const w = load(file);
  const cur = strings(w[name]);
  total += cur.size;
  const base = baseline[name] || {};
  for (const [k, v] of cur) {
    const b = base[k];
    if (typeof b === 'string' && strip(v).length < strip(b).length) {
      bad.push({ file, key: k, was: b.length, now: v.length });
    }
  }
}

if (bad.length) {
  console.error('❌ حارس النصوص: ' + bad.length + ' نصّ بقى أقصر من النسخة المعتمدة');
  for (const b of bad.slice(0, 10)) console.error('   ' + b.file + ' ' + b.key + ': ' + b.was + ' → ' + b.now);
  process.exit(1);
}
console.log('✅ حارس النصوص: ' + total + ' نصّ، مفيش أي نصّ قصّر');

/* تحديث الأساس بأي نصّ جديد أو أطول (بيتم بعد الفحص بس) */
const out = {};
for (const [file, name] of FILES) {
  const cur = strings(load(file)[name]);
  const merged = Object.assign({}, baseline[name] || {});
  for (const [k, v] of cur) if (!merged[k] || strip(v).length >= strip(merged[k]).length) merged[k] = v;
  out[name] = merged;
}
fs.mkdirSync('_work', { recursive: true });
fs.writeFileSync(BASE, JSON.stringify(out));

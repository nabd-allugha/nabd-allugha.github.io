/* يقسّم بيانات الموقع:
   - نواة خفيفة (data-core) + ملف لكل صف (assets/d/<id>)
   - بنك الأسئلة (quiz) لشرائح صغيرة: صفحة الدرس/الاختبار بتحمّل شريحتها بس
     + جدول أطوال (NABD_QC) وملف لكل مفتاح (NABD_QM) جوّه النواة */
import fs from 'fs';
import vm from 'vm';

const ctx = { window: {} };
vm.createContext(ctx);
vm.runInContext(fs.readFileSync('assets/data.js', 'utf8'), ctx);
const D = ctx.window.NABD;
/* طبقة تعديلات الأستاذ من اللوحة */
import { applyLessons, applyVideos } from './lessons-overlay.mjs';
applyLessons(D);
applyVideos(D);

/* ---------- بنك الأسئلة: تقسيم ---------- */
const qctx = { window: {} };
vm.createContext(qctx);
vm.runInContext(fs.readFileSync('assets/quiz.js', 'utf8'), qctx);
const Q = qctx.window.NABD_QUIZ || {};

/* مفتاح → اسم الشريحة */
function slugOf(key) {
  const m = key.match(/^(p[1-6]):(.+)$/);
  if (!m) return 'x-' + key.replace(/[^a-zA-Z0-9]+/g, '-');
  const gid = m[1], rest = m[2];
  let mm;
  if ((mm = rest.match(/^(\d+)$/))) return gid + '-' + mm[1];                 /* درس */
  if ((mm = rest.match(/^lesson:(\d+):passage$/))) return gid + '-' + mm[1];  /* نص درس = شريحة الدرس */
  if ((mm = rest.match(/^final$/))) return gid + '-final';
  if ((mm = rest.match(/^test:(\d+)$/))) return gid + '-test-' + mm[1];
  if ((mm = rest.match(/^unit:(\d+)(?::(passage|open))?$/))) return gid + '-unit-' + mm[1];
  return gid + '-' + rest.replace(/[^a-zA-Z0-9]+/g, '-');
}

const chunks = new Map(); /* slug → { keys: [], data: {} } */
const QC = {};            /* مفتاح → عدد الأسئلة */
const QM = {};            /* مفتاح → اسم الشريحة (الملف /assets/q/<slug>.min.js) */
Object.keys(Q).forEach((key) => {
  const slug = slugOf(key);
  if (!chunks.has(slug)) chunks.set(slug, { keys: [], data: {} });
  const c = chunks.get(slug);
  c.keys.push(key);
  c.data[key] = Q[key];
  QC[key] = Array.isArray(Q[key]) ? Q[key].length : 0;
  QM[key] = slug;
});

fs.mkdirSync('assets/q', { recursive: true });
/* مسح الشرائح القديمة عشان مفيش ملف يتيم يفضل متخزّن */
for (const f of fs.readdirSync('assets/q')) fs.unlinkSync('assets/q/' + f);
chunks.forEach((c, slug) => {
  fs.writeFileSync('assets/q/' + slug + '.min.js',
    'window.NABD_QUIZ=window.NABD_QUIZ||{};' +
    c.keys.map((k) => 'window.NABD_QUIZ[' + JSON.stringify(k) + ']=' + JSON.stringify(c.data[k]) + ';').join('') + '\n');
});

const core = JSON.parse(JSON.stringify(D));
core.grades = D.grades.map((g) => {
  const gg = JSON.parse(JSON.stringify(g));
  (gg.units || []).forEach((u) => (u.lessons || []).forEach((l) => {
    if (l.content) { delete l.content; l.c = 1; }
  }));
  return gg;
});
fs.writeFileSync('assets/data-core.js',
  'window.NABD = ' + JSON.stringify(core) + ';\n' +
  'window.NABD_QC = ' + JSON.stringify(QC) + ';\n' +
  'window.NABD_QM = ' + JSON.stringify(QM) + ';\n');

fs.mkdirSync('assets/d', { recursive: true });
/* مسح شرائح الدروس القديمة عشان مفيش ملف يتيم */
for (const f of fs.readdirSync('assets/d')) if (/^p[1-6]-\d+\.min\.js$/.test(f)) fs.unlinkSync('assets/d/' + f);
const lessonSizes = [];
D.grades.forEach((g) => {
  fs.writeFileSync('assets/d/' + g.id + '.js',
    'window.NABD_G = window.NABD_G || {}; window.NABD_G[' + JSON.stringify(g.id) + '] = ' + JSON.stringify(g) + ';\n');
  /* شريحة لكل درس: صفحة الدرس بتحمّل درسها بس بدل ملف الصف كله */
  let idx = 0;
  (g.units || []).forEach((u) => (u.lessons || []).forEach((l) => {
    if (l.content) {
      const body = 'window.NABD_L=window.NABD_L||{};window.NABD_L[' + JSON.stringify(g.id + ':' + idx) + ']=' +
        JSON.stringify({ gid: g.id, idx: idx, l: l }) + ';\n';
      fs.writeFileSync('assets/d/' + g.id + '-' + idx + '.min.js', body);
      lessonSizes.push(Buffer.byteLength(body));
    }
    idx++;
  }));
});

const kb = (p) => Math.round(fs.statSync(p).size / 1024) + 'K';
console.log('core ' + kb('assets/data-core.js') + ' · ' + D.grades.map((g) => g.id + ' ' + kb('assets/d/' + g.id + '.js')).join(' · '));
const qsizes = [...chunks.keys()].map((s) => fs.statSync('assets/q/' + s + '.min.js').size);
console.log('دروس: ' + lessonSizes.length + ' شريحة · المتوسط ' + Math.round(lessonSizes.reduce((a, b) => a + b, 0) / lessonSizes.length / 1024) +
  'K · الأكبر ' + Math.round(Math.max(...lessonSizes) / 1024) + 'K');
console.log('quiz: ' + chunks.size + ' شرائح · ' + kb('assets/quiz.js') + ' اتقسّمت · أكبر شريحة ' +
  Math.round(Math.max(...qsizes) / 1024) + 'K · المتوسط ' + Math.round(qsizes.reduce((a, b) => a + b, 0) / qsizes.length / 1024) + 'K');

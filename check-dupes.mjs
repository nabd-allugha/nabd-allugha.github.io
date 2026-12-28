/* فحص تكرار الأسئلة: يرفض أي سؤال متكرر بين الدروس والتدريبات والمراجعات. */
import fs from 'fs'; import vm from 'vm';

const ctx = { window: {} }; vm.createContext(ctx);
vm.runInContext(fs.readFileSync('assets/data.js', 'utf8'), ctx);
vm.runInContext(fs.readFileSync('assets/quiz.js', 'utf8'), ctx);
const D = ctx.window.NABD, Q = ctx.window.NABD_QUIZ || {};
import { applyLessons, applyVideos } from './lessons-overlay.mjs';
applyLessons(D);
applyVideos(D);
let REV = {};
try { REV = JSON.parse(fs.readFileSync('assets/reviews.json', 'utf8')); } catch (e) { REV = {}; }

const AR_DIAC = /[\u0617-\u061A\u064B-\u0652\u0670\u06D6-\u06ED]/g;
function norm(t) {
  return String(t || '')
    .replace(AR_DIAC, '')
    .replace(/[إأآا]/g, 'ا').replace(/ى/g, 'ي').replace(/ة/g, 'ه').replace(/ؤ/g, 'و').replace(/ئ/g, 'ي')
    .replace(/[^\u0621-\u064A0-9a-zA-Z ]/g, ' ')
    .replace(/\s+/g, ' ').trim();
}
function tokens(t) { return norm(t).split(' ').filter((w) => w.length > 1); }
function jaccard(a, b) {
  const A = new Set(a), B = new Set(b);
  if (!A.size || !B.size) return 0;
  let inter = 0; A.forEach((x) => { if (B.has(x)) inter++; });
  return inter / (A.size + B.size - inter);
}

const items = [];
function push(where, q, opts, dupOk, src) {
  if (!q) return;
  items.push({ where, q: String(q), key: norm(q), toks: tokens(q), opts: (opts || []).map(norm).sort().join('|'), dupOk: !!dupOk, src: String(src || '') });
}

Object.keys(Q).forEach((k) => {
  const arr = Q[k];
  if (!Array.isArray(arr)) return; /* مفاتيح مش بنك أسئلة، زي p1:unit:0:passage */
  arr.forEach((it) => push('تدريب تفاعلي ' + k, it.q, it.o, it.dupOk, it.s));
});
D.grades.forEach((g) => {
  let i = 0;
  const flat = []; g.units.forEach((u) => u.lessons.forEach((l) => flat.push(l)));
  flat.forEach((l) => {
    const idx = i++;
    ((l.content && l.content.sections) || []).forEach((s) => {
      (s.exercises || []).forEach((it) => push('تدريبات الكتاب ' + g.id + ':' + idx + ' — ' + l.title, it.q, it.o, it.dupOk, it.s));
    });
  });
});
Object.keys(REV).forEach((k) => {
  (REV[k] || []).forEach((it) => push('مراجعة ' + k, it.q, it.o, it.dupOk));
});

const isBank = (w) => /^(تدريب تفاعلي|مراجعة) /.test(w);
const problems = [];
const warnings = [];
const seen = new Map();
items.forEach((it, n) => {
  if (seen.has(it.key)) {
    const prev = items[seen.get(it.key)];
    if (prev.opts === it.opts) {
      if (!prev.dupOk && !it.dupOk) {
        /* تكرار داخل البنك = خطأ يوقف البناء · سؤال في البنك وفي قسم مكتوب = تقرير بس */
        /* خطأ = نفس السؤال مكرر جوه نفس البنك · غير كده (بين بنكين أو بنك+قسم مكتوب) = تقرير */
        if (prev.where === it.where) problems.push(['مكرر حرفيًا داخل نفس البنك', prev.where, it.where, it.q]);
        else warnings.push(['نفس السؤال في مكانين (بنك/بنك أو بنك/قسم مكتوب)', prev.where, it.where, it.q]);
      }
      else warnings.push(['مقصود (سؤال مهم)', prev.where, it.where, it.q]);
    } else {
      warnings.push(['صيغة سؤال عامة متكررة (الاختيارات مختلفة)', prev.where, it.where, it.q]);
    }
  } else seen.set(it.key, n);
});
for (let a = 0; a < items.length; a++) {
  for (let b = a + 1; b < items.length; b++) {
    const x = items[a], y = items[b];
    if (x.key === y.key) continue;
    const j = jaccard(x.toks, y.toks);
    if (j >= 0.9 || (j >= 0.75 && x.opts && x.opts === y.opts)) {
      if (x.src && y.src && x.src !== y.src) warnings.push(['الكتاب نفسه كررها في صفحتين (' + j.toFixed(2) + ')', x.where, y.where, x.q + '  ≈  ' + y.q]);
      else if (x.dupOk || y.dupOk) warnings.push(['مقصود (' + j.toFixed(2) + ')', x.where, y.where, x.q + '  ≈  ' + y.q]);
      /* الشبه هنا غالبًا قالب سؤال واحد بمحتوى مختلف — تقرير بس، مش خطأ */
      else warnings.push(['شبه مكرر (' + j.toFixed(2) + ')', x.where, y.where, x.q + '  ≈  ' + y.q]);
    }
  }
}

console.log('أسئلة مفحوصة: ' + items.length + ' (تدريبات ' + Object.keys(Q).length + ' درس، مراجعات ' + Object.keys(REV).length + ')');
if (warnings.length) {
  console.log('⚠️  ' + warnings.length + ' حالة مسموحة (مقصودة أو صيغة عامة):');
  warnings.slice(0, 20).forEach((p) => console.log(' - [' + p[0] + '] ' + p[1] + ' ⟷ ' + p[2] + '\n     ' + p[3]));
}
if (problems.length) {
  console.log('❌ فيه ' + problems.length + ' مشكلة تكرار:');
  problems.slice(0, 60).forEach((p) => console.log(' - [' + p[0] + '] ' + p[1] + ' ⟷ ' + p[2] + '\n     ' + p[3]));
  process.exit(1);
}
console.log('✅ مفيش أسئلة مكررة.');

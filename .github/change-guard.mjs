/* قفل تغيير: قبل النشر، أي صفحة/ملف قديم اتغيّر محتواه من غير ما يكون في قائمة مسموحة → النشر يترفض.
   المقارنة على «المحتوى الحقيقي» بعد تطبيع بصمة البناء (window.__NABD_BUILD) وتاريخ الفوتر
   و?v= ونسخ البيانات — فبناء عادي مبيتحسبش تغيير صفحة.
   الأساس: آخر كوميت منشور (HEAD). مفيش أي اعتماد على الشبكة أو KV.
   الاستخدام: node .github/change-guard.mjs [--allow /a.html,/b.html] [--since-git] [--soft] */
import fs from 'node:fs';
import { execFileSync } from 'node:child_process';
import { normHash } from './norm-hash.mjs';

const argv = process.argv.slice(2);
const SOFT = argv.includes('--soft');
const SINCE_GIT = argv.includes('--since-git');
const allow = new Set(['/version.json']);
for (let i = 0; i < argv.length; i++) if (argv[i] === '--allow' && argv[i + 1]) String(argv[i + 1]).split(',').forEach((p) => p && allow.add(p.trim()));

const git = (args) => { try { return execFileSync('git', args, { encoding: 'utf8', maxBuffer: 1 << 28 }); } catch (e) { return ''; } };
const headFile = (p) => { const b = execFileSync('bash', ['-c', 'git show HEAD:"$1" 2>/dev/null || true', '_', p.replace(/^\//, '')], { maxBuffer: 1 << 28 }); return b.length ? b : null; };

const manifest = JSON.parse(fs.readFileSync('ota/manifest.json', 'utf8'));
const files = manifest.files || {};

/* المسموح المشتق من التغييرات الفعلية (شغل الشجرة) — وأيضًا من آخر كوميت */
if (SINCE_GIT) {
  const st = git(['status', '--porcelain']);
  const wt = st.split('\n').map((l) => l.slice(3).trim()).filter(Boolean);
  const lastCommit = git(['diff', '--name-only', 'HEAD~1', 'HEAD']).split('\n').filter(Boolean);
  const touched = Array.from(new Set(wt.concat(lastCommit)));
  const t = touched.join('\n');
  if (/assets\/app\.js|assets\/app\.min\.js/.test(t)) allow.add('/assets/app.min.js');
  if (/assets\/games\.js|assets\/games\.min\.js/.test(t)) allow.add('/assets/games.min.js');
  if (/assets\/style\.css|assets\/style\.min\.css/.test(t)) allow.add('/assets/style.min.css');
  if (/build-seo\.mjs|_template\.html/.test(t)) Object.keys(files).forEach((p) => allow.add(p)); /* مولّد الصفحات: التغيير مقصود */
  if (/assets\/data\.js|assets\/d\/|assets\/quiz\.js/.test(t)) { allow.add('/assets/gindex.js'); allow.add('/assets/precache.js'); Object.keys(files).forEach((p) => { if (/^\/assets\/q\//.test(p)) allow.add(p); }); } /* البيانات اتغيرت: فهارس مولّدة */
  touched.forEach((f) => { const m = f.match(/^assets\/q\/(.+)$/); if (m) allow.add('/assets/q/' + m[1].replace(/\.js$/, '.min.js')); });
  console.log('الملفات اللي اتلمست: ' + (touched.length ? touched.slice(0, 8).join(', ') + (touched.length > 8 ? ' …' : '') : '—'));
}

const changed = [], removed = [], added = [];
for (const p of Object.keys(files)) {
  const disk = '.' + p;
  let cur = null;
  try { cur = normHash(fs.readFileSync(disk)); } catch (e) { cur = null; }
  const old = headFile(p);
  if (cur === null) { removed.push(p); continue; }
  if (old === null) { added.push(p); continue; }
  if (normHash(old) !== cur) changed.push(p);
}
for (const p of Object.keys(files)) { /* اللي اختفى من المانيفست الجديد */ }

/* ===== منع الفقدان: أي صفحة عدد عناصرها قل → رفض ===== */
function counts(html) {
  const c = (re) => (html.match(re) || []).length;
  return {
    'أسئلة': c(/class="[^"]*\b(sq|bfree-q)\b/g) + c(/data-bq="/g) + c(/data-free-show="/g),
    'أقسام': c(/<section\b/g),
    'جداول': c(/<table\b/g),
    'أشكال': c(/data-mmap/g) + c(/<svg\b/g),
  };
}
/* استثناءات الحذف: .github/deletions-allowed.json = [{path, item, reason}] — reason = نص كلام الأستاذ الحرفي */
let lossAllow = [];
try { lossAllow = JSON.parse(fs.readFileSync('.github/deletions-allowed.json', 'utf8')); } catch (e) { lossAllow = []; }
const lossAllowed = (file, item) => lossAllow.some((x) => x && (x.path === file || x.path === '*' ) && (x.item === item || x.item === '*'));

const lost = [];
for (const p of Object.keys(files)) {
  const old = headFile(p);
  if (!old) continue;
  let cur = null;
  try { cur = fs.readFileSync('.' + p, 'utf8'); } catch (e) { continue; }
  const a = counts(old.toString('utf8')), b = counts(cur);
  for (const k of Object.keys(a)) if (b[k] < a[k]) {
    const line = p + ' · ' + k + ' · ' + a[k] + ' ← ' + b[k];
    const ex = lossAllow.find((x) => x && (x.path === p || x.path === '*') && (x.item === k || x.item === '*'));
    if (ex) { console.log('⚠️ حذف بتعليم: ' + line + ' — التعليم: «' + ex.reason + '»'); } else lost.push(line);
  }
}

/* ===== منع الفقدان في ملفات البيانات (أسئلة الدروس بتترسم من assets/d و assets/q) ===== */
function dataCounts(code) {
  const sandbox = {};
  try {
    const fn = new Function('window', 'globalThis', code);
    fn(sandbox, sandbox);
  } catch (e) { return null; }
  let sections = 0, questions = 0;
  const L = sandbox.NABD_L || {};
  for (const key of Object.keys(L)) {
    const c = (L[key] && L[key].l && L[key].l.content) || {};
    const secs = c.sections || [];
    sections += secs.length;
    for (const sec of secs) {
      questions += (sec.free || []).filter((x) => x && (typeof x === 'string' ? x.trim() : x.q)).length;
      questions += (sec.exercises || []).filter((x) => x && (x.q || typeof x === 'string')).length;
      if (Array.isArray(sec.table)) questions += sec.table.filter((r) => Array.isArray(r) && r[1] && /\.\.\./.test(String(r[1]))).length;
    }
  }
  const Q = sandbox.NABD_QUIZ || {};
  for (const key of Object.keys(Q)) {
    const v = Q[key];
    if (Array.isArray(v)) questions += v.filter((x) => x && x.q).length;
    else if (v && Array.isArray(v.items)) questions += v.items.filter((x) => x && x.q).length;
  }
  return { 'أقسام': sections, 'أسئلة': questions };
}

const dataFiles = [];
for (const dir of ['assets/d', 'assets/q']) {
  let list = [];
  try { list = fs.readdirSync(dir).filter((f) => f.endsWith('.js')); } catch (e) { list = []; }
  for (const f of list) dataFiles.push(dir + '/' + f);
}
const dataLost = [];
for (const f of dataFiles) {
  const oldCode = git(['show', 'HEAD:' + f]);
  if (!oldCode) continue;
  let curCode = null;
  try { curCode = fs.readFileSync(f, 'utf8'); } catch (e) { continue; }
  const a = dataCounts(oldCode), b = dataCounts(curCode);
  if (!a || !b) continue;
  for (const k of Object.keys(a)) if (b[k] < a[k]) {
    const line = f + ' · ' + k + ' · ' + a[k] + ' ← ' + b[k];
    const ex = lossAllow.find((x) => x && (x.path === f || x.path === '*') && (x.item === k || x.item === '*'));
    if (ex) { console.log('⚠️ حذف بتعليم: ' + line + ' — التعليم: «' + ex.reason + '»'); } else dataLost.push(line);
  }
}

/* ملفات اختفت من المانيفست أو من القرص */
let headMan = {};
try { headMan = JSON.parse(git(['show', 'HEAD:ota/manifest.json']) || '{}').files || {}; } catch (e) { headMan = {}; }
const filesLost = [];
for (const p of Object.keys(headMan)) {
  if (p in files) continue;
  if (fs.existsSync('.' + p)) continue;   /* اتشال من المانيفست بس والملف لسه موجود — مش حذف */
  const ex = lossAllow.find((x) => x && (x.path === p || x.path === '*') && (x.item === 'ملف' || x.item === '*'));
  if (ex) console.log('⚠️ حذف بتعليم: ملف ' + p + ' — التعليم: «' + ex.reason + '»');
  else filesLost.push(p);
}

const bad = [];
for (const p of changed.concat(added).concat(removed)) if (!allow.has(p)) bad.push(p);

console.log('قفل التغيير (بعد التطبيع): اتغيّر ' + changed.length + ' · جديد ' + added.length + ' · اختفى ' + removed.length + ' · مسموح ' + allow.size);
if (changed.length + added.length + removed.length) console.log('  المتغيّر: ' + changed.slice(0, 12).join(' · ') + (changed.length > 12 ? ' …' : ''));
if (lost.length) {
  console.log((SOFT ? '⚠️' : '✗') + ' منع الفقدان: ' + lost.length + ' عنصر قل عدده:');
  lost.slice(0, 25).forEach((x) => console.log('   ' + x));
  if (!SOFT) process.exit(1);
} else {
  console.log('✓ منع الفقدان: مفيش أي عنصر قل عدده في أي صفحة');
}
if (dataLost.length) {
  console.log((SOFT ? '⚠️' : '✗') + ' منع الفقدان في ملفات البيانات (' + dataFiles.length + ' ملف): ' + dataLost.length + ' قل عدده:');
  dataLost.slice(0, 25).forEach((x) => console.log('   ' + x));
  if (!SOFT) process.exit(1);
} else {
  console.log('✓ منع الفقدان في البيانات: ' + dataFiles.length + ' ملف، مفيش سؤال ولا قسم قل عدده');
}
if (filesLost.length) {
  console.log((SOFT ? '⚠️' : '✗') + ' ملفات اختفت (' + filesLost.length + '): ' + filesLost.slice(0, 15).join(' · '));
  if (!SOFT) process.exit(1);
} else {
  console.log('✓ مفيش ملف اختفى');
}
if (bad.length) {
  console.log((SOFT ? '⚠️' : '✗') + ' تغييرات من غير طلب (' + bad.length + '): ' + bad.slice(0, 25).join(' · ') + (bad.length > 25 ? ' …' : ''));
  if (!SOFT) process.exit(1);
} else {
  console.log('✓ مفيش تغيير من غير طلب');
}

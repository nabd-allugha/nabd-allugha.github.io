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
  if (/assets\/style\.css|assets\/style\.min\.css/.test(t)) allow.add('/assets/style.min.css');
  if (/build-seo\.mjs|_template\.html/.test(t)) Object.keys(files).forEach((p) => allow.add(p)); /* مولّد الصفحات: التغيير مقصود */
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
const lost = [];
for (const p of Object.keys(files)) {
  const old = headFile(p);
  if (!old) continue;
  let cur = null;
  try { cur = fs.readFileSync('.' + p, 'utf8'); } catch (e) { continue; }
  const a = counts(old.toString('utf8')), b = counts(cur);
  for (const k of Object.keys(a)) if (b[k] < a[k]) lost.push(p + ' · ' + k + ' · ' + a[k] + ' ← ' + b[k]);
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
if (bad.length) {
  console.log((SOFT ? '⚠️' : '✗') + ' تغييرات من غير طلب (' + bad.length + '): ' + bad.slice(0, 25).join(' · ') + (bad.length > 25 ? ' …' : ''));
  if (!SOFT) process.exit(1);
} else {
  console.log('✓ مفيش تغيير من غير طلب');
}

/* قفل تغيير: قبل النشر، أي صفحة/ملف قديم اتغيّر من غير ما يكون في قائمة مسموحة → النشر يترفض.
   الاستخدام: node .github/change-guard.mjs [--allow /a.html,/b.html] [--since-git] [--soft] */
import fs from 'node:fs';
import { execFileSync } from 'node:child_process';

const TOK = process.env.CLOUDFLARE_API_TOKEN;
const ACC = '6404e2f3d7e87faf59141bffe4f4d1dd';
const NS = '6ee39e6b20ca4d93977c3ebd8f3eb144';
const argv = process.argv.slice(2);
const SOFT = argv.includes('--soft');
const SINCE_GIT = argv.includes('--since-git');
const allow = new Set(['/version.json']);
for (let i = 0; i < argv.length; i++) if (argv[i] === '--allow' && argv[i + 1]) String(argv[i + 1]).split(',').forEach((p) => p && allow.add(p.trim()));

const manifest = JSON.parse(fs.readFileSync('ota/manifest.json', 'utf8'));
const files = manifest.files || {};

/* الأساس: آخر مانيفست مدفوع على KV (__lastmanifest ولو مش موجود __manifest) */
let base = {};
if (TOK) {
  const get = async (k) => {
    const r = await fetch(`https://api.cloudflare.com/client/v4/accounts/${ACC}/storage/kv/namespaces/${NS}/values/${encodeURIComponent(k)}`, { headers: { Authorization: 'Bearer ' + TOK } });
    return r.ok ? await r.text() : null;
  };
  try {
    const lm = await get('site:__lastmanifest');
    if (lm) base = JSON.parse(lm) || {};
    if (!Object.keys(base).length) {
      const cm = await get('site:__manifest');
      if (cm) base = (JSON.parse(cm) || {}).files || {};
    }
  } catch (e) { base = {}; }
}

/* المسموح المشتق من الكوميت نفسه */
if (SINCE_GIT) {
  let touched = [];
  try { touched = execFileSync('git', ['diff', '--name-only', 'HEAD~1', 'HEAD'], { encoding: 'utf8' }).split('\n').filter(Boolean); } catch (e) { touched = []; }
  const t = touched.join('\n');
  if (/assets\/app\.js|assets\/app\.min\.js/.test(t)) allow.add('/assets/app.min.js');
  if (/assets\/style\.css|assets\/style\.min\.css/.test(t)) allow.add('/assets/style.min.css');
  if (/build-seo\.mjs|_template\.html/.test(t)) Object.keys(files).forEach((p) => allow.add(p)); /* مولّد الصفحات: التغيير مقصود */
  touched.forEach((f) => { const m = f.match(/^assets\/q\/(.+)$/); if (m) allow.add('/assets/q/' + m[1].replace(/\.js$/, '.min.js')); });
  console.log('الملفات اللي في الكوميت: ' + (touched.length ? touched.slice(0, 8).join(', ') + (touched.length > 8 ? ' …' : '') : '—'));
}

const changed = [], removed = [], added = [];
for (const p of Object.keys(files)) {
  if (!(p in base)) { added.push(p); continue; }
  if (base[p] !== files[p]) changed.push(p);
}
for (const p of Object.keys(base)) if (!(p in files)) removed.push(p);

const bad = [];
for (const p of changed.concat(added).concat(removed)) if (!allow.has(p)) bad.push(p);

console.log('قفل التغيير: اتغيّر ' + changed.length + ' · جديد ' + added.length + ' · اختفى ' + removed.length + ' · مسموح ' + allow.size);
if (bad.length) {
  console.log((SOFT ? '⚠️' : '✗') + ' تغييرات من غير طلب (' + bad.length + '): ' + bad.slice(0, 25).join(' · ') + (bad.length > 25 ? ' …' : ''));
  if (!SOFT) process.exit(1);
} else {
  console.log('✓ مفيش تغيير من غير طلب');
}

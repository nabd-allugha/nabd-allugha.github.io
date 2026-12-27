/* بصمة «المحتوى الحقيقي»: نفس الملف بعد شيل بصمة البناء والتاريخ و?v= ونسخ البيانات.
   الاستخدام:
     node .github/norm-hash.mjs --write          # يكتب .github/norm-manifest.json من ota/manifest.json
     node .github/norm-hash.mjs <path>           # يطبع بصمة ملف واحد
   الغرض: قفل التغيير يقارن المحتوى مش بصمة البناء، فالبناء العادي (اللي بيغيّر
   window.__NABD_BUILD وتاريخ الفوتر في كل صفحة) ميتحسبش «تغيير صفحة». */
import fs from 'node:fs';
import crypto from 'node:crypto';

export function normalize(s) {
  return String(s)
    .replace(/window\.__NABD_BUILD\s*=\s*"[^"]*"/g, 'window.__NABD_BUILD=""')
    .replace(/(<bdi data-build>)[^<]*(<\/bdi>)/g, '$1$2')
    .replace(/(\?v=)[0-9a-f]{6,}/g, '$1')
    .replace(/(window\.NABD_DV\s*=\s*")[^"]*"/g, '$1"')
    .replace(/(window\.NABD_QV\s*=\s*")[^"]*"/g, '$1"');
}

export function normHash(buf) {
  return crypto.createHash('sha256').update(normalize(buf)).digest('hex').slice(0, 16);
}

const isMain = (() => { try { return import.meta.url === 'file://' + fs.realpathSync(process.argv[1]); } catch (e) { return false; } })();
const argv = process.argv.slice(2);
if (isMain && argv[0] === '--write') {
  const man = JSON.parse(fs.readFileSync('ota/manifest.json', 'utf8'));
  const out = {};
  let n = 0;
  for (const p of Object.keys(man.files || {})) {
    const f = '.' + p;
    try { out[p] = normHash(fs.readFileSync(f)); n++; } catch (e) { out[p] = 'MISSING'; }
  }
  fs.writeFileSync('.github/norm-manifest.json', JSON.stringify({ v: man.v, count: n, files: out }, null, 0) + '\n');
  console.log('norm-manifest: ' + n + ' ملف · v=' + man.v);
} else if (isMain && argv[0]) {
  console.log(normHash(fs.readFileSync(argv[0])));
}

/* يجهّز قناة /ota/ من البناء: الواجهة + بنوك الأسئلة، ويكتب manifest جديد.
   الاستخدام: node .github/ota-prepare.mjs [--min-apk N] */
import fs from 'node:fs';
import crypto from 'node:crypto';

const UI = ['/index.html', '/araa/index.html', '/athkar/index.html', '/reviews/index.html', '/admin/index.html',
  '/assets/app.min.js', '/assets/style.min.css', '/assets/gindex.js', '/assets/reviews-list.json',
  '/assets/reviews-page.min.js', '/version.json',
  /* محرّك الألعاب وأصوله — قسم الألعاب جوه التطبيق */
  '/assets/games.min.js', '/assets/data-core.min.js', '/assets/cert.min.js', '/assets/progress.min.js',
  '/assets/listen.min.js', '/assets/sound.min.js'];

/* كل صفحات الألعاب: games/<type>/<grade>/<lesson>/index.html */
const GPAGES = [];
(function walk(dir) {
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    const p = dir + '/' + e.name;
    if (e.isDirectory()) walk(p);
    else if (e.name === 'index.html') GPAGES.push('/' + p);
  }
})('games');
GPAGES.sort();
const ai = process.argv.indexOf('--min-apk');
const MIN_APK = ai > -1 ? Number(process.argv[ai + 1]) : 14;

const sha1_16 = (b) => crypto.createHash('sha1').update(b).digest('hex').slice(0, 16);
/* بيانات الدروس: الألعاب والتدريبات بتقراها من هنا — من غيرها قسم الألعاب جوه التطبيق فاضي */
const ddir = 'assets/d';
const dfiles = fs.existsSync(ddir) ? fs.readdirSync(ddir).filter((f) => f.endsWith('.min.js')).sort() : [];
const qdir = 'assets/q';
const qfiles = fs.existsSync(qdir) ? fs.readdirSync(qdir).filter((f) => f.endsWith('.min.js')).sort() : [];
const all = [...UI, ...GPAGES, ...dfiles.map((f) => '/assets/d/' + f), ...qfiles.map((f) => '/assets/q/' + f)];

const files = {};
for (const p of all) {
  const src = p.slice(1);
  if (!fs.existsSync(src)) { console.error('MISSING ' + p); process.exit(1); }
  const buf = fs.readFileSync(src);
  const dst = 'ota' + p;
  fs.mkdirSync(dst.slice(0, dst.lastIndexOf('/')), { recursive: true });
  fs.writeFileSync(dst, buf);
  files[p] = sha1_16(buf);
}
const v = 'ota-' + crypto.createHash('sha1')
  .update(JSON.stringify(files, Object.keys(files).sort())).digest('hex').slice(0, 12);
const manifest = { v, minApk: MIN_APK, count: Object.keys(files).length, files };
fs.writeFileSync('ota/manifest.json', JSON.stringify(manifest, null, 1) + '\n');
console.log('ota manifest v=' + v + ' count=' + manifest.count + ' minApk=' + MIN_APK);

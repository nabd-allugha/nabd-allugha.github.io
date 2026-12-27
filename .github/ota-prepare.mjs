/* يجهّز قناة /ota/ من البناء: الواجهة + بنوك الأسئلة، ويكتب manifest جديد.
   الاستخدام: node .github/ota-prepare.mjs [--min-apk N] */
import fs from 'node:fs';
import crypto from 'node:crypto';

const UI = ['/index.html', '/araa/index.html', '/athkar/index.html', '/reviews/index.html', '/admin/index.html',
  '/assets/app.min.js', '/assets/style.min.css', '/assets/gindex.js', '/assets/reviews-list.json',
  '/assets/reviews-page.min.js', '/version.json'];
const ai = process.argv.indexOf('--min-apk');
const MIN_APK = ai > -1 ? Number(process.argv[ai + 1]) : 14;

const sha1_16 = (b) => crypto.createHash('sha1').update(b).digest('hex').slice(0, 16);
const qdir = 'assets/q';
const qfiles = fs.existsSync(qdir) ? fs.readdirSync(qdir).filter((f) => f.endsWith('.min.js')).sort() : [];
const all = [...UI, ...qfiles.map((f) => '/assets/q/' + f)];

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

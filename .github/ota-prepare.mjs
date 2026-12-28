/* يجهّز قناة /ota/ من البناء: الواجهة + بنوك الأسئلة، ويكتب manifest جديد.
   الاستخدام: node .github/ota-prepare.mjs [--min-apk N] */
import fs from 'node:fs';
import crypto from 'node:crypto';

/* صفحات الأذكار الفرعية: مش موجودة في نسخة الـAPK المدفونة (اتضافت بعد 1.12)،
   فلو مش في المزامنة بتطلع «not found» جوه التطبيق. */
const ATHKAR_SUB = ['/athkar/m/index.html', '/athkar/r/index.html', '/athkar/n/index.html',
  '/athkar/e/index.html', '/athkar/x/index.html', '/athkar/d/index.html'];
const UI = ['/index.html', '/araa/index.html', '/athkar/index.html', '/reviews/index.html', '/admin/index.html',
  ...ATHKAR_SUB,
  '/assets/app.min.js', '/assets/style.min.css', '/assets/gindex.js', '/assets/reviews-list.json',
  '/assets/reviews-page.min.js', '/version.json',
  /* فهرس الدروس اللي تاب «الدروس» بيقراه — من غيره التاب بيقول «مش قادر أجيب القايمة» جوه التطبيق */
  '/assets/lessons-admin.json',
  /* محرّك الألعاب وأصوله — قسم الألعاب جوه التطبيق */
  '/assets/games.min.js', '/assets/data-core.min.js', '/assets/cert.min.js', '/assets/progress.min.js',
  '/assets/listen.min.js', '/assets/sound.min.js'];

/* صفحات الألعاب الستاتيك مش في المانيفست: التطبيق SPA وبيرسم الألعاب من /assets/d + gindex،
   وأي ملف فاشل في المزامنة بيلغي المزامنة كلها. صفحات /games/* لسه منشورة على الموقع للـSEO. */
const GPAGES = [];

const ai = process.argv.indexOf('--min-apk');
const MIN_APK = ai > -1 ? Number(process.argv[ai + 1]) : 14;

const sha1_16 = (b) => crypto.createHash('sha1').update(b).digest('hex').slice(0, 16);
/* بيانات الدروس: الألعاب والتدريبات بتقراها من هنا — من غيرها قسم الألعاب جوه التطبيق فاضي */
/* ملفات الدروس /assets/d: مدمجة في الـAPK بنفس المسار، والمزامنة عندها all-or-nothing
   (أي ملف يفشل بيلغي كل حاجة) — و٥.٢٥ ميجا على اتصال ضعيف معناها إن المزامنة عمرها ما تخلص.
   فمش بنبعتها في المانيفست: التطبيق بيقراها من المدمج جوه الـAPK. */
/* ملفات دروس محددة اتغيّر محتواها ولازم توصل للتطبيق (استثناء بالاسم، مش الشجرة كلها) */
const EXTRA_D = ['p1-0', 'p1-8', 'p4-5', 'p4-6'].map((n) => n + '.min.js').filter((f) => fs.existsSync('assets/d/' + f));
const ddir = 'assets/d';
const dfiles = EXTRA_D;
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
/* v = هاش على محتوى files بس: مسار + هاش لكل ملف بترتيب ثابت.
   مفيش وقت ولا ترتيب عشوائي، فـv يفضل ثابت مهما اتعاد البناء بنفس المحتوى. */
const v = 'ota-' + crypto.createHash('sha1')
  .update(Object.keys(files).sort().map((p) => p + ':' + files[p]).join('\n'))
  .digest('hex').slice(0, 12);
const manifest = { v, minApk: MIN_APK, count: Object.keys(files).length, files };
fs.writeFileSync('ota/manifest.json', JSON.stringify(manifest, null, 1) + '\n');
console.log('ota manifest v=' + v + ' count=' + manifest.count + ' minApk=' + MIN_APK);

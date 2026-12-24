/* فحص النصوص المقطوعة في بيانات الموقع.
   السبب اللي بيخليه لازم: في ٢٣ ديسمبر ٢٠٢٦ (كوميت 9520e596) سكربت «أنّ»→«أنْ» استخدم
   تعبيرًا جشِعًا على ملف JSON سطر واحد، فبدل ما يستبدل «أَنَّ يَكُون» بـ«أَنْ يَكُون»
   مسح كل اللي قبل المطابقة، وبقى مكان الجملة كلمتين: «أَنْ يَكُون» / «أَنْ يَرِد».
   الفحص ده بيمنع النوع ده من الوصول للموقع تاني: أي نص باين إنه مقطوع بيوقف البناء.

   الاستخدام: node check-fragments.mjs        (يرجع ١ لو فيه مشكلة)
*/
import fs from 'fs';
import vm from 'vm';

const AR = '\\u0621-\\u064A';
const MARK = '\\u064B-\\u0652';
/* بصمة القطع: النص كله كلمتين، الأولى «أَنْ» والتانية كلمة واحدة */
const ORPHAN = new RegExp('^\\u0623\\u064E\\u0646\\u0652\\s+[\\u064A\\u062A\\u0646\\u0623][' + AR + MARK + ']*[.،؟!]?$');
const MIN_PASSAGE = 60;

const problems = [];
const add = (file, path, why, val) => problems.push({ file, path, why, val: String(val).slice(0, 90) });

function walk(file, node, path, field) {
  if (typeof node === 'string') {
    const t = node.trim();
    if (t && ORPHAN.test(t) && field !== 'o') add(file, path, 'جملة مقطوعة (أَنْ + كلمة)', t);
    return;
  }
  if (Array.isArray(node)) {
    /* اختيارات الإجابة: القصير مشروع لو كل الاختيارات قصيرة، ومقطوع لو إخوته جمل طويلة */
    if (field === 'o') {
      const lens = node.filter((x) => typeof x === 'string').map((x) => x.trim().length).sort((a, b) => a - b);
      const median = lens.length ? lens[Math.floor(lens.length / 2)] : 0;
      node.forEach((v, i) => {
        const t = String(v).trim();
        if (ORPHAN.test(t) && median >= 40 && t.length < median * 0.4) {
          add(file, path + '[' + i + ']', 'اختيار مقطوع (باقي الاختيارات جمل طويلة)', t);
        }
      });
      return;
    }
    node.forEach((v, i) => walk(file, v, path + '[' + i + ']', field));
    return;
  }
  if (node && typeof node === 'object') {
    for (const k of Object.keys(node)) {
      if (k.endsWith(':passage')) {
        const v = node[k];
        const joined = (Array.isArray(v) ? v.join(' ') : String(v)).trim();
        if (joined.length < MIN_PASSAGE) add(file, path + '.' + k, 'مقطع أقصر من ' + MIN_PASSAGE + ' حرف', joined);
        walk(file, v, path + '.' + k, '');
        continue;
      }
      walk(file, node[k], path + '.' + k, k === 'o' ? 'o' : '');
    }
  }
}

const files = [
  ['assets/quiz.js', 'NABD_QUIZ'],
  ['assets/reviews.js', 'NABD_REVIEWS'],
  ['assets/data.js', 'NABD'],
];
for (const [file, key] of files) {
  if (!fs.existsSync(file)) continue;
  const ctx = { window: {} };
  vm.createContext(ctx);
  vm.runInContext(fs.readFileSync(file, 'utf8'), ctx);
  walk(file, ctx.window[key], '', '');
}

if (problems.length) {
  console.error('✗ نصوص مقطوعة: ' + problems.length);
  for (const p of problems) console.error('  - ' + p.file + ' ' + p.path + ' — ' + p.why + ' :: ' + p.val);
  process.exit(1);
}
console.log('✓ مفيش نصوص مقطوعة');

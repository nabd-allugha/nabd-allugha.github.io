// حارس المحتوى المعتمد: يوقف البناء لو نصّ معتمد اختفى أو رجع تطويل/فراغ
import fs from 'node:fs';
const REQUIRED = [
  ['بند النص الشعري — أبيات «عندما أكبر»', 'عِنْدَمَا أَكْبُرُ أَرْجُو'],
  ['سؤال «يُحَقِّقُ الشّاعِرُ حُلْمَهُ»', 'يُحَقِّقُ الشّاعِرُ حُلْمَهُ'],
  ['إملاء الوحدة الأولى', 'بالعلم والعمل يصل الإنسان للنجاح'],
  ['إملاء الوحدة الثانية', 'الكرامة تعني أن يحترم الإنسان نفسه'],
  ['إملاء الوحدة الثالثة', 'حُماة البيئة'],
];
const FORBIDDEN = [['تطويل زيادة في «بلادي»', 'بِـلَادِي']];
/* المقارنة بتتجاهل التشكيل والتطويل، عشان تشكيل نصّ معتمد ما يوقفش البناء */
const strip = (s) => s.replace(/[\u064B-\u0652\u0670\u0640]/g, '');
let bad = 0;
const dataPath = 'assets/data.js';
if (!fs.existsSync(dataPath)) { console.error('❌ حارس المحتوى: مفيش assets/data.js'); process.exit(1); }
const dataSrc = fs.readFileSync(dataPath, 'utf8');
for (const [name, needle] of REQUIRED) {
  if (!strip(dataSrc).includes(strip(needle))) { console.error(`❌ حارس المحتوى: ناقص في data.js — ${name}`); bad++; }
}
for (const [name, needle] of FORBIDDEN) {
  if (dataSrc.includes(needle)) { console.error(`❌ حارس المحتوى: ممنوع في data.js — ${name}`); bad++; }
}
// رابعة ما ينفعش يبقى فيها نصّ إملاء «لم يُفرَّغ»
try {
  const i = dataSrc.indexOf('window.NABD');
  const start = dataSrc.indexOf('=', i) + 1;
  let depth = 0, end = -1;
  for (let k = start; k < dataSrc.length; k++) {
    const c = dataSrc[k];
    if (c === '"') { k++; while (k < dataSrc.length && dataSrc[k] !== '"') { if (dataSrc[k] === '\\') k++; k++; } continue; }
    if (c === '{' || c === '[') depth++;
    else if (c === '}' || c === ']') { depth--; if (depth === 0) { end = k + 1; break; } }
  }
  if (end < 0) throw new Error('نهاية JSON مش واضحة');
  const data = JSON.parse(dataSrc.slice(start, end));
  if (JSON.stringify(data.grades[0]).includes('نصّ الإملاء يُملى شفهيًّا')) {
    console.error('❌ حارس المحتوى: رابعة فيها إملاء «لم يُفرَّغ»'); bad++;
  }
} catch (e) { console.error('❌ حارس المحتوى: مش قادر أقرا data.js — ' + e.message); bad++; }
// الملف المولّد لازم يحتوي نفس النصوص
for (const f of ['assets/d/p4.js', 'assets/d/p4.min.js']) {
  if (!fs.existsSync(f)) continue;
  const src = fs.readFileSync(f, 'utf8');
  for (const [name, needle] of REQUIRED) {
    if (!strip(src).includes(strip(needle))) { console.error(`❌ حارس المحتوى: ناقص في ${f} — ${name}`); bad++; }
  }
}
if (bad) { console.error('البناء اتوقف: محتوى معتمد اتغيّر أو رجع. راجع data.js قبل النشر.'); process.exit(1); }
console.log(`✅ حارس المحتوى: ${REQUIRED.length} نصّ معتمد موجود في data.js وفي p4، صفر ممنوعات`);

/* يرجّع النصوص المقطوعة في assets/quiz.js و assets/reviews.js من نصّها الكامل.
   الكوميت اللي قطّعها: 9520e596 (٢٣ ديسمبر ٢٠٢٦) — سكربت «أنّ»→«أنْ» بتعبير جشِع مسح كل
   اللي قبل المطابقة. النص الكامل مأخوذ من الكوميت اللي قبله (b2a70601).

   بيشتغل بالمحتوى مش بالفهرس: بيدوّر على النص المقطوع نفسه في الملف، فلو عناصر اتشالت من
   وسط المصفوفات والفهارس اتزحلقت، بيلاقيه برضه. ولو النص اتصلّح قبل كده بيسيبه (آمن يتشغّل
   أكتر من مرة).

   الاستخدام:
     node apply-fragment-fix.mjs             # معاينة بس (dry-run)
     node apply-fragment-fix.mjs --apply     # يكتب الملفات
*/
import fs from 'fs';
import vm from 'vm';
import path from 'path';

const MANIFEST = path.join(path.dirname(new URL(import.meta.url).pathname), 'fragments-fix.json');
const APPLY = process.argv.includes('--apply');
const items = JSON.parse(fs.readFileSync(MANIFEST, 'utf8')).items;

const parsePath = (p) => { const out = []; const re = /^([^.\[]+)|\.([^.\[]+)|\[(\d+)\]/g; let m; while ((m = re.exec(p))) out.push(m[1] !== undefined ? m[1] : (m[2] !== undefined ? m[2] : Number(m[3]))); return out; };
const getPath = (o, parts) => { let c = o; for (const p of parts) { if (c == null) return undefined; c = c[p]; } return c; };
const setPath = (o, parts, v) => { let c = o; for (let i = 0; i < parts.length - 1; i++) { if (c[parts[i]] == null) c[parts[i]] = typeof parts[i + 1] === 'number' ? [] : {}; c = c[parts[i]]; } c[parts[parts.length - 1]] = v; };

/* كل مواضع نص معيّن في الشجرة */
function findString(node, target, pathStr, out) {
  if (typeof node === 'string') { if (node === target) out.push(pathStr); return; }
  if (Array.isArray(node)) { node.forEach((v, i) => findString(v, target, pathStr + '[' + i + ']', out)); return; }
  if (node && typeof node === 'object') { for (const k of Object.keys(node)) findString(node[k], target, pathStr + '.' + k, out); }
}

const byFile = {};
for (const it of items) { (byFile[it.file] = byFile[it.file] || []).push(it); }

const stats = { ok: 0, fixed: 0, locatedByContent: 0, added: 0, unresolved: [] };
for (const [file, list] of Object.entries(byFile)) {
  if (!fs.existsSync(file)) { stats.unresolved.push({ file, why: 'الملف مش موجود' }); continue; }
  const ctx = { window: {} }; vm.createContext(ctx); vm.runInContext(fs.readFileSync(file, 'utf8'), ctx);
  const root = ctx.window[list[0].key];
  for (const it of list) {
    const parts = parsePath(it.path);
    const cur = getPath(root, parts);
    if (cur === it.restored) { stats.ok++; continue; }               /* متصلّح خلاص */
    if (cur === it.fragment) {                                       /* مكانه زي ما هو */
      if (APPLY) setPath(root, parts, it.restored);
      stats.fixed++; continue;
    }
    if (cur === undefined && /:passage(\[0\])?$/.test(it.path)) {
      /* مفتاح اتشال بالكامل (الناشر شاله في v487) — نرجّعه في ترتيبه */
      if (APPLY) {
        const base = it.path.replace(/:passage(\[0\])?$/, '');
        const rebuilt = {}; let placed = false;
        for (const k of Object.keys(root)) { if (!placed && k === base) { rebuilt[base + ':passage'] = [it.restored]; placed = true; } rebuilt[k] = root[k]; }
        if (!placed) rebuilt[base + ':passage'] = [it.restored];
        for (const k of Object.keys(root)) delete root[k];
        for (const k of Object.keys(rebuilt)) root[k] = rebuilt[k];
      }
      stats.added++; continue;
    }
    /* الفهارس اتزحلقت: ندوّر على النص المقطوع بالمحتوى */
    const hits = [];
    findString(root, it.fragment, '', hits);
    let target = null;
    if (hits.length === 1) target = hits[0];
    else if (hits.length > 1) {
      /* ترجيح ببصمة المحتوى: نعدّ نصوص الأب اللي بتطابق اللي متسجّل من الأصل */
      const sib = it.siblings || [];
      const scoreOf = (h) => {
        const parts = parsePath(h);
        const parent = getPath(root, parts.slice(0, -1));
        const vals = [];
        const pushStr = (v) => { if (typeof v === 'string') vals.push(String(v).slice(0, 120)); };
        if (Array.isArray(parent)) parent.forEach((v, i) => { if (i !== parts[parts.length - 1]) pushStr(v); });
        else if (parent && typeof parent === 'object') {
          for (const k of Object.keys(parent)) { if (k === parts[parts.length - 1]) continue; const v = parent[k]; if (Array.isArray(v)) v.forEach(pushStr); else pushStr(v); }
        }
        return sib.filter((x) => vals.includes(x)).length;
      };
      const scored = hits.map((h) => ({ h, score: scoreOf(h) })).sort((a, b) => b.score - a.score);
      if (scored[0].score > 0 && scored[0].score > (scored[1] ? scored[1].score : -1)) target = scored[0].h;
    }
    if (!target) { stats.unresolved.push({ file, path: it.path, fragment: it.fragment, hits: hits.length }); continue; }
    if (APPLY) setPath(root, parsePath(target), it.restored);
    stats.locatedByContent++;
  }
  if (APPLY) fs.writeFileSync(file, 'window.' + list[0].key + '=' + JSON.stringify(root) + ';');
}

console.log(APPLY ? '— اتطبّق —' : '— معاينة (dry-run) —');
console.log('متصلّح قبل كده: ' + stats.ok);
console.log('مكانه زي ما هو: ' + stats.fixed);
console.log('اتلقى بالمحتوى بعد زحلقة: ' + stats.locatedByContent);
console.log('مفتاح مقطوع اتشال ورجع: ' + stats.added);
console.log('مش اتلقى: ' + stats.unresolved.length);
for (const u of stats.unresolved) console.log('  ! ' + JSON.stringify(u));
if (!APPLY) console.log('\n(مفيش كتابة. شغّله بـ --apply عشان يكتب.)');

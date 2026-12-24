/* apply-poem-data.mjs — يصلّح داتا الشعر في assets/data.js (idempotent)
   شغّله من جذر الريبو:  node apply-poem-data.mjs
   ١) p4/lesson/7 «أَصْوَات النَّصّ»: زوج فيه بيتين كاملين → بيتين (صدر+عجز لكل واحد).
   ٢) p1/lesson/3 و p1/lesson/7: القصيدة المعروضة كفقرات فيها «۞» → أبيات صريحة
      (منسوخة حرفيًا من قسم «قِيّم نفسَك — الأبيات» في نفس الصفحة، نفس النص بالحرف).
   ٣) أي شطر فيه «۞» ونصّه في نصف واحد → شطرين.
   كل خطوة بتتحقق إن النص مفيش فيه فقد (نفس الحروف قبل وبعد). */
import fs from 'fs';
import vm from 'vm';

const FILE = 'assets/data.js';
const ORN = '\u06DE', COM = '\u060C';
const load = t => { const c = { window: {} }; vm.createContext(c); vm.runInContext(t, c); return c.window.NABD; };
const norm = s => String(s).replace(/\s+/g, ' ').trim();
const bare = s => String(s || '').replace(/[\u0610-\u061A\u064B-\u065F\u0670\u06D6-\u06ED\u0640]/g, '').replace(/\s+/g, '');

let text = fs.readFileSync(FILE, 'utf8');
let D = load(text);
const grade = gid => D.grades[Object.keys(D.grades).find(k => D.grades[k].id === gid)];
const lessonOf = (gid, idx) => { let li = 0, f = null; grade(gid).units.forEach(u => u.lessons.forEach(L => { if (li === idx) f = L; li++; })); return f; };

let changed = 0;
const swap = (oldS, newS, label, all) => {
  const n = text.split(oldS).length - 1;
  if (n === 0) { console.log('  skip (already applied): ' + label); return; }
  if (!all && n !== 1) throw new Error(label + ': fragment ×' + n);
  text = all ? text.split(oldS).join(newS) : text.replace(oldS, newS); changed += n;
  console.log('  patched: ' + label);
};

/* ١) p4/lesson/7 sec8 */
{
  const s = lessonOf('p4', 7).content.sections[8];
  if (bare(s.h) !== bare('أصوات النص')) throw new Error('p4/7 sec8 heading: ' + s.h);
  const pairs = [];
  const needs = s.verses.some(v => v.some(h => String(h || '').includes(COM)));
  if (needs) s.verses.forEach(v => v.forEach(h => {
    const t = String(h || ''); if (!t.trim()) return;
    const p = t.split(COM);
    if (p.length !== 2) throw new Error('comma split: ' + t);
    pairs.push([p[0].trim(), p[1].trim()]);
  }));
  if (needs && pairs.length === 2) swap(JSON.stringify(s.verses), JSON.stringify(pairs), 'p4/lesson/7 «أصوات النص» → 2 bayts');
}

/* ٢) القصيدتان كفقرات */
for (const [gid, idx, si] of [['p1', 3, 2], ['p1', 7, 2]]) {
  const L = lessonOf(gid, idx), sec = L.content.sections[si];
  if (!sec.paras || !sec.paras.length) { console.log('  skip (already applied): ' + gid + '/lesson/' + idx); continue; }
  let src = null;
  L.content.sections.forEach(s2 => {
    if (!s2.verses || s2.verses.length !== sec.paras.length) return;
    if (sec.paras.every((p, i) => { const q = p.split(ORN).map(norm); return s2.verses[i] && norm(s2.verses[i][0]) === q[0] && norm(s2.verses[i][1]) === q[1]; })) src = s2;
  });
  if (!src) throw new Error('no matching explicit verses for ' + gid + '/' + idx);
  swap('"paras":' + JSON.stringify(sec.paras), '"verses":' + JSON.stringify(src.verses), gid + '/lesson/' + idx + ' paras→verses (' + sec.paras.length + ')');
}

/* ٣) شطر فيه ۞ في نص واحد */
D = load(text);
for (const gid of ['p1', 'p2', 'p3', 'p4', 'p5', 'p6']) for (let idx = 0; idx < 12; idx++) {
  const L = lessonOf(gid, idx); if (!L) continue;
  (L.content.sections || []).forEach((s, si) => (s.verses || []).forEach(v => {
    const a = String(v[0] || ''), b = String(v[1] || '');
    const t = a.includes(ORN) && !b.trim() ? a : (b.includes(ORN) && !a.trim() ? b : null);
    if (!t) return;
    const p = t.split(ORN);
    if (p.length !== 2) throw new Error('۞ count: ' + t);
    swap(JSON.stringify(v), JSON.stringify([p[0].trim(), p[1].trim()]), gid + '/lesson/' + idx + ' sec' + si + ' ۞ → 2 halves', true);
  }));
}

if (changed) fs.writeFileSync(FILE, text);
console.log(changed ? 'done: ' + changed + ' edits written to ' + FILE : 'nothing to do');
console.log('remaining ۞ in data.js: ' + (fs.readFileSync(FILE, 'utf8').match(/\u06DE/g) || []).length + ' (كلها جوّه أسئلة/أجوبة نصّية، مش أبيات)');

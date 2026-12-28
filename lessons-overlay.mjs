/* طبقة الدروس اللي الأستاذ بيحرّرها من اللوحة — بتتطبق على NABD وقت البناء بس.
   المصدر: content/lessons.json (بيتكتب لما يدوس «اعتماد ونشر» بنفسه).
   ملف data.js بتاع الوزارة ما بيتلمسش خالص — التعديل طبقة فوقه، وتقدر ترجع بأي وقت. */
import fs from 'fs';
export const LESSONS_FILE = 'content/lessons.json';

export function readLessonsDoc() {
  try { return JSON.parse(fs.readFileSync(LESSONS_FILE, 'utf8')); }
  catch (e) { return { v: 1, overrides: {}, added: [] }; }
}

/* title/type/pages بيقروا من الدرس نفسه في القوايم، وباقي المحتوى جوه content */
const TOP = ['title', 'type', 'pages', 'source'];
const IN = ['title', 'type', 'pages', 'goals', 'sections', 'audio', 'audioNote', 'videos'];

function copy(L, rec) {
  TOP.forEach((f) => { if (rec[f] !== undefined) L[f] = rec[f]; });
  const hasIn = IN.some((f) => rec[f] !== undefined);
  if (!hasIn) return;
  if (!L.content) L.content = {};
  IN.forEach((f) => { if (rec[f] !== undefined) L.content[f] = rec[f]; });
}

/* بترجّع فهرس { "p4:5": lessonObj } بعد التطبيق */
export function applyLessons(D, doc) {
  doc = doc || readLessonsDoc();
  const ov = (doc && doc.overrides) || {};
  const added = (doc && Array.isArray(doc.added)) ? doc.added : [];
  const grades = D.grades || [];
  const index = {};
  grades.forEach((g) => {
    let n = 0;
    (g.units || []).forEach((u) => {
      (u.lessons || []).forEach((L) => { index[g.id + ':' + n] = L; n++; });
    });
  });
  Object.keys(ov).forEach((k) => {
    const rec = ov[k] || {}, L = index[k];
    if (!L) return;
    if (rec.hidden) { L.hidden = true; return; }
    delete L.hidden;
    copy(L, rec);
  });
  /* الدروس المضافة بتتحط آخر الصف (آخر وحدة) — عشان أرقام الدروس القديمة ما تتزحلقش
     وروابطها (/p4/lesson/5/) وقناة التحديث تفضل زي ما هي. */
  added.forEach((a) => {
    if (!a || !a.grade) return;
    const g = grades.find((x) => x.id === a.grade);
    if (!g || !g.units || !g.units.length) return;
    const u = g.units[g.units.length - 1];
    u.lessons = u.lessons || [];
    const L = { id: a.key || ('n-' + (a.title || '').slice(0, 8)), added: true };
    copy(L, a);
    u.lessons.push(L);
    index[a.grade + ':' + (Object.keys(index).length ? countGrade(grades, a.grade) - 1 : 0)] = L;
  });
  return index;
}

function countGrade(grades, gid) {
  let n = 0;
  const g = grades.find((x) => x.id === gid);
  if (!g) return 0;
  (g.units || []).forEach((u) => { n += (u.lessons || []).length; });
  return n;
}


/* فيديوهات القناة المطابقة بالمنهج: ملف منفصل عن تحرير الأستاذ في اللوحة.
   كل فيديو معاه «sec» = عنوان القسم في الصفحة اللي بيتحط جواه. */
export function applyVideos(D) {
  let doc;
  try { doc = JSON.parse(fs.readFileSync('content/videos.json', 'utf8')); } catch (e) { return; }
  const map = (doc && doc.videos) || {};
  Object.keys(map).forEach((key) => {
    const parts = key.split(':');
    const gid = parts[0], idx = +parts[1];
    const g = (D.grades || []).filter((x) => x.id === gid)[0];
    if (!g) return;
    let i = 0;
    (g.units || []).forEach((u) => (u.lessons || []).forEach((l) => {
      if (i !== idx) { i++; return; }
      i++;
      if (!l.content) l.content = {};
      const cur = l.content.videos || (l.content.video ? [l.content.video] : []);
      const add = map[key].filter((v) => !cur.some((x) => x.id === v.id));
      l.content.videos = cur.concat(add);
    }));
  });
}

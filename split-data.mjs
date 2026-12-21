/* يقسّم بيانات الموقع: نواة خفيفة (data-core) + ملف لكل صف (assets/d/<id>) */
import fs from 'fs';
import vm from 'vm';

const ctx = { window: {} };
vm.createContext(ctx);
vm.runInContext(fs.readFileSync('assets/data.js', 'utf8'), ctx);
const D = ctx.window.NABD;

const core = JSON.parse(JSON.stringify(D));
core.grades = D.grades.map((g) => {
  const gg = JSON.parse(JSON.stringify(g));
  (gg.units || []).forEach((u) => (u.lessons || []).forEach((l) => {
    if (l.content) { delete l.content; l.c = 1; }
  }));
  return gg;
});
fs.writeFileSync('assets/data-core.js', 'window.NABD = ' + JSON.stringify(core) + ';\n');

fs.mkdirSync('assets/d', { recursive: true });
D.grades.forEach((g) => {
  fs.writeFileSync('assets/d/' + g.id + '.js',
    'window.NABD_G = window.NABD_G || {}; window.NABD_G[' + JSON.stringify(g.id) + '] = ' + JSON.stringify(g) + ';\n');
});

const kb = (p) => Math.round(fs.statSync(p).size / 1024) + 'K';
console.log('core ' + kb('assets/data-core.js') + ' · ' + D.grades.map((g) => g.id + ' ' + kb('assets/d/' + g.id + '.js')).join(' · '));

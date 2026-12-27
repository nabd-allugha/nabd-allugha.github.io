/* نسخة كاملة من البناء المنشور: تاج git لكل نشرة + الاحتفاظ بآخر ٢٠ بس.
   الاستخدام: node .github/backup.mjs [--keep 20] [--push] */
import fs from 'node:fs';
import { execFileSync } from 'node:child_process';

const argv = process.argv.slice(2);
const keepIdx = argv.indexOf('--keep');
const KEEP = keepIdx > -1 ? Number(argv[keepIdx + 1]) || 20 : 20;
const PUSH = argv.includes('--push');
const run = (cmd, args) => execFileSync(cmd, args, { encoding: 'utf8' }).trim();

const manifest = JSON.parse(fs.readFileSync('ota/manifest.json', 'utf8'));
const tag = 'v-' + manifest.v;
try {
  run('git', ['rev-parse', '-q', '--verify', 'refs/tags/' + tag]);
  console.log('التاج موجود بالفعل: ' + tag);
} catch (e) {
  run('git', ['tag', '-a', tag, '-m', 'نشرة ' + manifest.v + ' — ' + manifest.count + ' ملف']);
  console.log('اتعمل تاج: ' + tag);
}
if (PUSH) {
  try { run('git', ['push', '-q', 'origin', 'refs/tags/' + tag]); console.log('اتدفع التاج'); } catch (e) { console.log('⚠️ دفع التاج فشل: ' + String(e.message).slice(0, 120)); }
}

/* الاحتفاظ بآخر KEEP نسخة */
const all = run('git', ['tag', '--list', 'v-ota-*', '--sort=creatordate']).split('\n').filter(Boolean);
const old = all.slice(0, Math.max(0, all.length - KEEP));
for (const t of old) {
  try { run('git', ['tag', '-d', t]); if (PUSH) run('git', ['push', '-q', 'origin', ':refs/tags/' + t]); } catch (e) {}
}
console.log('نسخ محفوظة: ' + Math.min(all.length, KEEP) + (old.length ? ' — اتمسح ' + old.length + ' قديمة' : ''));

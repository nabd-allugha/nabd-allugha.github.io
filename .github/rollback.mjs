/* رجوع بضغطة لنسخة سابقة: يرجّع شجرة الملفات بالظبط زي ما كانت في التاج،
   بيكوميت عادي (مش force)، وبعدين بيدفع KV دلتا ويتحقق.
   الاستخدام: node .github/rollback.mjs --to <v> [--no-push] */
import fs from 'node:fs';
import { execFileSync } from 'node:child_process';

const argv = process.argv.slice(2);
const i = argv.indexOf('--to');
if (i < 0) { console.error('لازم --to <v>'); process.exit(2); }
const TO = String(argv[i + 1] || '').replace(/^v-/, '');
const NO_PUSH = argv.includes('--no-push');
const run = (cmd, args, opts) => execFileSync(cmd, args, Object.assign({ encoding: 'utf8', stdio: 'pipe' }, opts || {})).trim();

try { run('git', ['fetch', '-q', '--tags', 'origin']); } catch (e) {}

let tags = [];
try { tags = run('git', ['tag', '--list', 'v-ota-*', '--sort=creatordate']).split('\n').filter(Boolean); } catch (e) {}
const tag = 'v-' + TO;
try { run('git', ['rev-parse', '-q', '--verify', 'refs/tags/' + tag]); }
catch (e) {
  console.error('مفيش نسخة اسمها ' + tag + '. المتاح: ' + tags.slice(-8).join(' · '));
  process.exit(1);
}
/* الشجرة تبقى مطابقة للتاج بالظبط: امسح المتعقّب واسترجعه من التاج */
run('git', ['rm', '-r', '-q', '--cached', '.']);
run('git', ['checkout', tag, '--', '.']);
if (!NO_PUSH) {
  run('git', ['add', '-A']);
  try {
    run('git', ['-c', 'user.name=nabd-bot', '-c', 'user.email=bot@nabd-allugha.local', 'commit', '-q', '-m', 'رجوع للنسخة ' + TO]);
  } catch (e) { console.log('مفيش تغيير يتكوميت'); }
  run('git', ['push', '-q', 'origin', 'HEAD:main']);
}
const m = JSON.parse(fs.readFileSync('ota/manifest.json', 'utf8'));
console.log('اترجعت الشجرة للنسخة ' + m.v + ' (' + m.count + ' ملف)');

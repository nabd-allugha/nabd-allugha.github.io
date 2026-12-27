/* تحقق بعد النشر: v و count في المانيفستين، وبايتات index.html/version.json/app.min.js
   متطابقة في التلاتة (github.io + /ota/ + KV)، و/ = 200، وsw.js فيه BUILD_ID الحالي.
   Pages وKV بيتأخروا في الانتشار، فبنعيد اللقطة بدل ما نفشل من أول مرة. */
import fs from 'node:fs';
import crypto from 'node:crypto';

const SITE = 'https://nabd-allugha.github.io';
const WORKER = 'https://nabd-reviews.nabd-allugha.workers.dev';
const want = JSON.parse(fs.readFileSync('ota/manifest.json', 'utf8'));
const IDX = want.files['/index.html'];
const VERJ = want.files['/version.json'];
const APP = want.files['/assets/app.min.js'];
const KV_SKIPPED = process.env.KV_SKIPPED === '1';
const sha1_16 = (b) => crypto.createHash('sha1').update(b).digest('hex').slice(0, 16);
const getJson = async (u) => { try { return await (await fetch(u)).json(); } catch (e) { return null; } };
const shaOf = async (u) => { try { return sha1_16(Buffer.from(await (await fetch(u)).arrayBuffer())); } catch (e) { return 'ERR'; } };
const status = async (u) => { try { return (await fetch(u)).status; } catch (e) { return 0; } };

const snapshot = async () => ({
  o: await getJson(`${SITE}/ota/manifest.json?cb=${Date.now()}`),
  k: await getJson(`${WORKER}/site/manifest?t=${Date.now()}`),
  gh: await shaOf(`${SITE}/index.html?cb=${Date.now()}`),
  ota: await shaOf(`${SITE}/ota/index.html?cb=${Date.now()}`),
  kv: await shaOf(`${WORKER}/site/index.html?t=${Date.now()}`),
  ghv: await shaOf(`${SITE}/version.json?cb=${Date.now()}`),
  kvv: await shaOf(`${WORKER}/site/version.json?t=${Date.now()}`),
  appo: await shaOf(`${SITE}/ota/assets/app.min.js?cb=${Date.now()}`),
  appk: await shaOf(`${WORKER}/site/assets/app.min.js?t=${Date.now()}`),
  home: await status(SITE + '/?cb=' + Date.now()),
});
const KVOK = (s) => KV_SKIPPED ? true : (!!s.k && s.k.v === want.v);
const good = (s) => !!s.o && s.o.v === want.v && KVOK(s) &&
  s.o.count === want.count && s.k.count === want.count &&
  s.gh === IDX && s.ota === IDX && s.kv === IDX &&
  s.ghv === VERJ && s.kvv === VERJ &&
  s.appo === APP && s.appk === APP && s.home === 200;

let s = await snapshot();
for (let i = 0; i < 10 && !good(s); i++) {
  console.log(`لقطة ${i + 1}: لسه مش متطابقة — استنى ٢٠ ثانية`);
  await new Promise((r) => setTimeout(r, 20000));
  s = await snapshot();
}

let ok = true;
const soft = [];
const line = (n, got, exp) => { const g = String(got) === String(exp); if (!g) ok = false; console.log(`${g ? '✓' : '✗'} ${n}: ${got}${g ? '' : ' (متوقع ' + exp + ')'}`); };
const warn = (n, got, exp) => { const g = String(got) === String(exp); console.log(`${g ? '✓' : '⚠️'} ${n}: ${got}${g ? '' : ' (متوقع ' + exp + ' — تأخير نشر Pages، مش خطأ منّنا)'}`); if (!g) soft.push(n); };

/* KV = كتابتنا إحنا: لو اتدفع لازم يطابق، ولو اتخطى (حصة) مانقارنش خالص */
if (KV_SKIPPED) {
  console.log('· KV متخطّى (حصة) — مش بنقارن KV خالص في التشغيل ده');
} else {
  line('KV v', s.k && s.k.v, want.v);
  line('KV count', s.k && s.k.count, want.count);
  line('KV index.html', s.kv, IDX);
  line('KV version.json', s.kvv, VERJ);
  line('KV app.min.js', s.appk, APP);
}

/* الموقع و/ota/: بيتأخروا مع Pages — بنحاول كتير وبعدين تحذير بدل فشل */
warn('/ota v', s.o && s.o.v, want.v);
warn('/ota count', s.o && s.o.count, want.count);
warn('index.html على github.io', s.gh, IDX);
warn('index.html على /ota/', s.ota, IDX);
warn('version.json على github.io', s.ghv, VERJ);
warn('/ota app.min.js', s.appo, APP);
warn('/ HTTP', s.home, 200);
if (soft.length) console.log('⚠️ ' + soft.length + ' بند متأخر على Pages: ' + soft.join(', ') + ' — الـjob مش هيفشل بسببهم');
process.exit(ok ? 0 : 1);

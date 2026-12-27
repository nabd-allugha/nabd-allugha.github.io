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
const good = (s) => !!s.o && !!s.k && s.o.v === want.v && s.k.v === want.v &&
  s.o.count === want.count && s.k.count === want.count &&
  s.gh === IDX && s.ota === IDX && s.kv === IDX &&
  s.ghv === VERJ && s.kvv === VERJ &&
  s.appo === APP && s.appk === APP && s.home === 200;

let s = await snapshot();
for (let i = 0; i < 20 && !good(s); i++) {
  console.log(`لقطة ${i + 1}: لسه مش متطابقة — استنى ٨ ثواني`);
  await new Promise((r) => setTimeout(r, 8000));
  s = await snapshot();
}

let ok = true;
const line = (n, got, exp) => { const g = String(got) === String(exp); if (!g) ok = false; console.log(`${g ? '✓' : '✗'} ${n}: ${got}${g ? '' : ' (متوقع ' + exp + ')'}`); };
const KV_SKIPPED = process.env.KV_SKIPPED === '1';
if (KV_SKIPPED) {
  /* الحصة خلصت: القناة سايبة على نسختها القديمة (متسقة مع نفسها) — ما بنفشلش الـjob بسبب ده */
  console.log('⚠️ KV متأخر عن الموقع (حصة KV خلصت) — التحقق على github.io و/ota/ بس');
  s = await snapshot();
}
line('/ota v', s.o && s.o.v, want.v);
if (KV_SKIPPED) { console.log('· /site v (متخطّي): ' + (s.k && s.k.v)); } else { line('/site v', s.k && s.k.v, want.v); }
line('/ota count', s.o && s.o.count, want.count);
line('/site count', s.k && s.k.count, want.count);
line('v واحد في التلاتة', (s.o && s.o.v) === want.v && (KV_SKIPPED || (s.k && s.k.v) === want.v), true);
line('index.html على github.io', s.gh, IDX);
line('index.html على /ota/', s.ota, IDX);
if (KV_SKIPPED) { console.log('· index.html على KV (متخطّي): ' + s.kv); } else { line('index.html على KV', s.kv, IDX); }
line('version.json على github.io', s.ghv, VERJ);
if (KV_SKIPPED) { console.log('· version.json على KV (متخطّي): ' + s.kvv); } else { line('version.json على KV', s.kvv, VERJ); }
line('/ota app.min.js', s.appo, APP);
line('/site app.min.js', s.appk, APP);
line('/ HTTP', s.home, 200);
/* sw.js بيتولّد من precache.mjs (V = هاش قائمة الـprecache، مش BUILD_ID) — نقارن البايتات */
const swLocal = sha1_16(fs.readFileSync('sw.js'));
let swLive = '';
for (let i = 0; i < 8; i++) {
  swLive = await shaOf(`${SITE}/sw.js?cb=${Date.now()}`);
  if (swLive === swLocal) break;
  await new Promise((r) => setTimeout(r, 8000));
}
line('sw.js على github.io', swLive, swLocal);
process.exit(ok ? 0 : 1);

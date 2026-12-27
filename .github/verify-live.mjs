/* تحقق بعد النشر: v و count في المانيفستين، بصمة app.min.js في المكانين، و200 على الرئيسية. */
import fs from 'node:fs';
import crypto from 'node:crypto';

const SITE = 'https://nabd-allugha.github.io';
const WORKER = 'https://nabd-reviews.nabd-allugha.workers.dev';
const want = JSON.parse(fs.readFileSync('ota/manifest.json', 'utf8'));
const sha1_16 = (b) => crypto.createHash('sha1').update(b).digest('hex').slice(0, 16);
const getJson = async (u) => { try { return await (await fetch(u)).json(); } catch (e) { return null; } };
const shaOf = async (u) => { try { return sha1_16(Buffer.from(await (await fetch(u)).arrayBuffer())); } catch (e) { return 'ERR'; } };

for (let i = 0; i < 40; i++) {
  const o = await getJson(`${SITE}/ota/manifest.json?cb=${Date.now()}`);
  const k = await getJson(`${WORKER}/site/manifest?t=${Date.now()}`);
  if (o && k && o.v === want.v && k.v === want.v) break;
  await new Promise((r) => setTimeout(r, 8000));
}
let ok = true;
const line = (n, got, exp) => { const g = String(got) === String(exp); if (!g) ok = false; console.log(`${g ? '✓' : '✗'} ${n}: ${got}${g ? '' : ' (متوقع ' + exp + ')'}`); };
const o = await getJson(`${SITE}/ota/manifest.json?cb=${Date.now()}`);
const k = await getJson(`${WORKER}/site/manifest?t=${Date.now()}`);
line('/ota v', o && o.v, want.v);
line('/ota count', o && o.count, want.count);
line('/site v', k && k.v, want.v);
line('/site count', k && k.count, want.count);
line('/ota app.min.js', await shaOf(`${SITE}/ota/assets/app.min.js?cb=${Date.now()}`), want.files['/assets/app.min.js']);
line('/site app.min.js', await shaOf(`${WORKER}/site/assets/app.min.js?t=${Date.now()}`), want.files['/assets/app.min.js']);
const home = await fetch(SITE + '/?cb=' + Date.now()).then((r) => r.status).catch(() => 0);
line('/ HTTP', home, 200);
/* التلاتة لازم يخدموا نفس بايتات البناء بالظبط */
line('index.html على github.io', await shaOf(`${SITE}/index.html?cb=${Date.now()}`), want.files['/index.html']);
line('index.html على /ota/', await shaOf(`${SITE}/ota/index.html?cb=${Date.now()}`), want.files['/index.html']);
line('index.html على KV', await shaOf(`${WORKER}/site/index.html?t=${Date.now()}`), want.files['/index.html']);
line('version.json على github.io', await shaOf(`${SITE}/version.json?cb=${Date.now()}`), want.files['/version.json']);
line('version.json على KV', await shaOf(`${WORKER}/site/version.json?t=${Date.now()}`), want.files['/version.json']);
const buildId = JSON.parse(fs.readFileSync('version.json', 'utf8')).v;
const swTxt = await fetch(`${SITE}/sw.js?cb=${Date.now()}`).then((r) => r.text()).catch(() => '');
line('sw.js فيه BUILD_ID الحالي', swTxt.includes(JSON.stringify(buildId)), true);
line('v واحد في التلاتة', [o && o.v, k && k.v, want.v].every((x) => x === want.v), true);
process.exit(ok ? 0 : 1);

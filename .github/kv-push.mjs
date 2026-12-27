/* يدفع قناة /ota/ على KV: الملفات base64، والمانيفست خام آخر حاجة.
   حماية الحصة: لو الـworkflow اشتغل أكتر من ٦ مرات النهاردة، مايدفعش KV ويطبع تحذير.
   البيئة المطلوبة: CLOUDFLARE_API_TOKEN، GITHUB_TOKEN (بيتوفّر تلقائيًا)، GITHUB_REPOSITORY */
import fs from 'node:fs';
import crypto from 'node:crypto';

const TOK = process.env.CLOUDFLARE_API_TOKEN;
const GH = process.env.GITHUB_TOKEN;
const REPO = process.env.GITHUB_REPOSITORY || 'nabd-allugha/nabd-allugha.github.io';
const ACC = '6404e2f3d7e87faf59141bffe4f4d1dd';
const DRY = process.argv.includes('--dry-run');
const NS = '6ee39e6b20ca4d93977c3ebd8f3eb144';
const MAX_RUNS = 6;

if (!TOK) { console.error('CLOUDFLARE_API_TOKEN مش موجود في الأسرار'); process.exit(1); }

/* حماية الحصة: عدد تشغيلات النهاردة */
let runs = 0;
try {
  const since = new Date(); since.setUTCHours(0, 0, 0, 0);
  const r = await fetch(`https://api.github.com/repos/${REPO}/actions/runs?created=%3E%3D${since.toISOString()}&per_page=100`,
    { headers: { Authorization: 'Bearer ' + GH, Accept: 'application/vnd.github+json' } });
  const j = await r.json();
  runs = (j.workflow_runs || []).filter((x) => /publish/i.test(x.name || x.path || '')).length;
} catch (e) { runs = 0; }
console.log('تشغيلات النهاردة: ' + runs);
const skipKv = (why) => {
  console.log('⚠️ ' + why + ' — مش هدفع KV، والقناة سايبة على نسختها القديمة (متسقة مع نفسها).');
  if (process.env.GITHUB_ENV) fs.appendFileSync(process.env.GITHUB_ENV, 'KV_SKIPPED=1\n');
  process.exit(0);
};
/* حارس عدد التشغيلات اتشال: مع الدلتا النشرة بتكلف ~٤ كتابات، والحماية الحقيقية هي فحص الحصة تحت */

const manifest = JSON.parse(fs.readFileSync('ota/manifest.json', 'utf8'));
const put = async (key, body) => {
  const r = await fetch(`https://api.cloudflare.com/client/v4/accounts/${ACC}/storage/kv/namespaces/${NS}/values/${encodeURIComponent(key)}`,
    { method: 'PUT', headers: { Authorization: 'Bearer ' + TOK, 'Content-Type': 'application/octet-stream' }, body });
  if (!r.ok) { console.error('FAIL ' + key + ' ' + r.status + ' ' + (await r.text()).slice(0, 200)); process.exit(1); }
};
const del = async (key) => {
  const r = await fetch(`https://api.cloudflare.com/client/v4/accounts/${ACC}/storage/kv/namespaces/${NS}/values/${encodeURIComponent(key)}`,
    { method: 'DELETE', headers: { Authorization: 'Bearer ' + TOK } });
  if (!r.ok) { console.error('FAIL delete ' + key + ' ' + r.status + ' ' + (await r.text()).slice(0, 200)); process.exit(1); }
};
const getRaw = async (key) => {
  const r = await fetch(`https://api.cloudflare.com/client/v4/accounts/${ACC}/storage/kv/namespaces/${NS}/values/${encodeURIComponent(key)}`,
    { headers: { Authorization: 'Bearer ' + TOK } });
  if (r.status === 404) return null;
  if (!r.ok) { console.error('FAIL read ' + key + ' ' + r.status); process.exit(1); }
  return await r.text();
};

const LAST_KEY = 'site:__lastmanifest';
let last = {}, lastSrc = LAST_KEY;
try { last = JSON.parse(await getRaw(LAST_KEY) || '{}') || {}; } catch (e) { last = {}; }
if (!Object.keys(last).length) {
  /* أول نشرة بعد التغيير: مفيش __lastmanifest — بنستخدم files اللي في site:__manifest */
  try {
    const cur = JSON.parse(await getRaw('site:__manifest') || 'null');
    if (cur && cur.files) { last = cur.files; lastSrc = 'site:__manifest'; }
  } catch (e) {}
}
if (DRY) {
  const files0 = manifest.files || {};
  const changed0 = Object.keys(files0).filter((k) => last[k] !== files0[k]);
  const removed0 = Object.keys(last).filter((k) => !(k in files0));
  const lastChanged0 = JSON.stringify(files0, Object.keys(files0).sort()) !== JSON.stringify(last, Object.keys(last).sort());
  for (const p of changed0) {
    const h = crypto.createHash('sha1').update(fs.readFileSync('ota' + p)).digest('hex').slice(0, 16);
    if (h !== files0[p]) console.log('LOCAL_HASH_MISMATCH ' + p);
  }
  console.log('delta(dry): changed=' + changed0.length + ' [' + changed0.join(', ') + '] removed=' + removed0.length + ' writes=' + (changed0.length + removed0.length + (lastChanged0 ? 1 : 0) + 1) + ' src=' + lastSrc + ' v=' + manifest.v + ' count=' + manifest.count);
  process.exit(0);
}

/* فحص الحصة قبل أي كتابة: كتابة جزئية بتسيب القناة مش متسقة */
let probe = null, pbody = '';
for (let i = 0; i < 3; i++) {
  probe = await fetch(`https://api.cloudflare.com/client/v4/accounts/${ACC}/storage/kv/namespaces/${NS}/values/${encodeURIComponent('site:__quota_probe')}`,
    { method: 'PUT', headers: { Authorization: 'Bearer ' + TOK, 'Content-Type': 'application/octet-stream' }, body: Buffer.from('1') });
  if (probe.ok) break;
  pbody = (await probe.text()).slice(0, 200);
  if (probe.status !== 429) break;
  await new Promise((r) => setTimeout(r, 20000));
}
if (!probe.ok) {
  const quota = probe.status === 429 || /10048|free usage limit/i.test(pbody);
  skipKv((quota ? 'حصة KV اليومية خلصت (' + probe.status + ')' : 'KV مش راضي يكتب (' + probe.status + ')') + ' ' + pbody);
}

/* ===== دفع دلتا: بنكتب بس اللي اتغيّر، وبنمسح بس اللي اختفى ===== */
const files = manifest.files || {};
const changed = Object.keys(files).filter((k) => last[k] !== files[k]);
const removed = Object.keys(last).filter((k) => !(k in files));
let writes = 0;
for (const p of changed) {
  const buf = fs.readFileSync('ota' + p);
  const h = crypto.createHash('sha1').update(buf).digest('hex').slice(0, 16);
  if (h !== files[p]) { console.error('LOCAL_HASH_MISMATCH ' + p); process.exit(1); }
  await put('site:' + p, buf.toString('base64'));
  writes++;
}
for (const p of removed) { await del('site:' + p); writes++; }
const lastChanged = JSON.stringify(files, Object.keys(files).sort()) !== JSON.stringify(last, Object.keys(last).sort());
if (lastChanged) { await put(LAST_KEY, Buffer.from(JSON.stringify(files))); writes++; }
/* المانيفست آخر حاجة دايمًا */
await put('site:__manifest', Buffer.from(JSON.stringify(manifest)));
writes++;
console.log('delta: changed=' + changed.length + ' removed=' + removed.length + ' writes=' + writes + ' v=' + manifest.v + ' count=' + manifest.count);

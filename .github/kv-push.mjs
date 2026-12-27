/* يدفع قناة /ota/ على KV: الملفات base64، والمانيفست خام آخر حاجة.
   حماية الحصة: لو الـworkflow اشتغل أكتر من ٦ مرات النهاردة، مايدفعش KV ويطبع تحذير.
   البيئة المطلوبة: CLOUDFLARE_API_TOKEN، GITHUB_TOKEN (بيتوفّر تلقائيًا)، GITHUB_REPOSITORY */
import fs from 'node:fs';
import crypto from 'node:crypto';

const TOK = process.env.CLOUDFLARE_API_TOKEN;
const GH = process.env.GITHUB_TOKEN;
const REPO = process.env.GITHUB_REPOSITORY || 'nabd-allugha/nabd-allugha.github.io';
const ACC = '6404e2f3d7e87faf59141bffe4f4d1dd';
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
if (runs > MAX_RUNS) skipKv('أكتر من ' + MAX_RUNS + ' تشغيل النهاردة');

const manifest = JSON.parse(fs.readFileSync('ota/manifest.json', 'utf8'));
const put = async (key, body) => {
  const r = await fetch(`https://api.cloudflare.com/client/v4/accounts/${ACC}/storage/kv/namespaces/${NS}/values/${encodeURIComponent(key)}`,
    { method: 'PUT', headers: { Authorization: 'Bearer ' + TOK, 'Content-Type': 'application/octet-stream' }, body });
  if (!r.ok) { console.error('FAIL ' + key + ' ' + r.status + ' ' + (await r.text()).slice(0, 200)); process.exit(1); }
};
/* فحص الحصة قبل أي كتابة: كتابة جزئية بتسيب القناة مش متسقة، فبنسأل بمفتاح صغير الأول */
let probe = null, body = '';
for (let i = 0; i < 3; i++) {
  probe = await fetch(`https://api.cloudflare.com/client/v4/accounts/${ACC}/storage/kv/namespaces/${NS}/values/${encodeURIComponent('site:__quota_probe')}`,
    { method: 'PUT', headers: { Authorization: 'Bearer ' + TOK, 'Content-Type': 'application/octet-stream' }, body: Buffer.from('1') });
  if (probe.ok) break;
  body = (await probe.text()).slice(0, 200);
  if (probe.status !== 429) break;
  await new Promise((r) => setTimeout(r, 20000));
}
if (!probe.ok) {
  const quota = probe.status === 429 || /10048|free usage limit/i.test(body);
  skipKv((quota ? 'حصة KV اليومية خلصت (' + probe.status + ')' : 'KV مش راضي يكتب (' + probe.status + ')') + ' ' + body);
}
let n = 0;
for (const p of Object.keys(manifest.files)) {
  const buf = fs.readFileSync('ota' + p);
  const h = crypto.createHash('sha1').update(buf).digest('hex').slice(0, 16);
  if (h !== manifest.files[p]) { console.error('HASH_MISMATCH ' + p); process.exit(1); }
  await put('site:' + p, Buffer.from(buf.toString('base64')));
  n++;
}
console.log('اتدفع ' + n + ' ملف على KV');
await put('site:__manifest', fs.readFileSync('ota/manifest.json'));   /* خام JSON — آخر حاجة */
console.log('site:__manifest اتدفع');

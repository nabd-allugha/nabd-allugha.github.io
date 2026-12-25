import { json, preflight, clean, newId, readAll, mutate, MAX_ITEMS } from './_lib.js';

export async function onRequestOptions({ request }) {
  return preflight(request.headers.get('Origin'));
}

export async function onRequestGet({ request, env }) {
  const origin = request.headers.get('Origin');
  try {
    const { items } = await readAll(env);
    const pub = items
      .filter((x) => x && x.approved !== false)
      .sort((a, b) => (b.ts || 0) - (a.ts || 0))
      .map((x) => ({ id: x.id, name: x.name || '', stars: x.stars | 0, text: x.text || '', ts: x.ts || 0, reply: x.reply || null, featured: x.featured === true, teacher: x.teacher === true }));
    return json({ ok: true, count: pub.length, items: pub }, 200, origin);
  } catch (e) {
    return json({ ok: false, error: 'read_failed' }, 503, origin);
  }
}

export async function onRequestPost({ request, env }) {
  const origin = request.headers.get('Origin');
  let b;
  try { b = await request.json(); } catch (e) { return json({ ok: false, error: 'bad_json' }, 400, origin); }
  const name = clean(b.name, 40);
  const text = clean(b.text, 600);
  const stars = parseInt(b.stars, 10);
  if (!text || text.length < 3) return json({ ok: false, error: 'text_short' }, 400, origin);
  if (!(stars >= 1 && stars <= 5)) return json({ ok: false, error: 'stars_range' }, 400, origin);
  if (b.hp) return json({ ok: false, error: 'rejected' }, 400, origin);
  /* مفيش قيد زمني بين الآراء: نفس الشخص يبعت كذا رأي ورا بعض.
     الحارس الوحيد: نفس النص بالحرف (بعد trim وتوحيد المسافات وتجاهل التشكيل) خلال ٣٠ ثانية. */
  const norm = (t) => String(t || '').replace(/[\u064B-\u0652\u0670\u0640]/g, '').replace(/\s+/g, ' ').trim();
  const ip = request.headers.get('CF-Connecting-IP') || '';
  /* cid = معرّف الجهاز للرأي: يمنع التكرار لما التطبيق يعيد الإرسال من الطابور */
  const cid = clean(b.cid, 60);
  const item = { id: newId(), name: name || 'طالب', stars: stars, text: text, ts: Date.now(), approved: true, reply: null };
  if (cid) item.cid = cid;
  try {
    const { items: cur } = await readAll(env);
    if (cid) {
      const same = (cur || []).find((x) => x && x.cid === cid);
      if (same) return json({ ok: true, item: same, already: true }, 200, origin);
    }
    const dup = (cur || []).some((x) => x && norm(x.text) === norm(text) && (Date.now() - (x.ts || 0)) < 30 * 1000);
    if (dup) return json({ ok: false, error: 'duplicate' }, 409, origin);
  } catch (e) { /* لو القراءة فشلت، نكمل عادي */ }
  if (ip) item.ip = ip.slice(0, 8);
  try {
    await mutate(env, (items, archive) => {
      const next = [item].concat(items);
      /* لو زاد عن الحد، الأقدم بيتنقل للأرشيف مش بيتشال */
      const over = next.splice(MAX_ITEMS);
      const arch = over.concat(archive).slice(0, MAX_ITEMS);
      return { items: next, archive: arch, item: item };
    }, 'reviews: add');
    return json({ ok: true, item: item }, 201, origin);
  } catch (e) {
    return json({ ok: false, error: 'write_failed' }, 503, origin);
  }
}

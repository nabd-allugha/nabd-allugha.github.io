import { json, preflight, clean, readAll, mutate, readJson, writeJson } from './_lib.js';

const TTL = 90 * 24 * 3600 * 1000;

function b64url(s) { return btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, ''); }
function unb64url(s) { return atob(s.replace(/-/g, '+').replace(/_/g, '/')); }

async function hmac(secret, msg) {
  const k = await crypto.subtle.importKey('raw', new TextEncoder().encode(secret), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
  const sig = await crypto.subtle.sign('HMAC', k, new TextEncoder().encode(msg));
  return btoa(String.fromCharCode(...new Uint8Array(sig))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

async function checkPassword(password, stored) {
  const parts = String(stored || '').split('$');
  if (parts.length !== 4) return false;
  const iter = parseInt(parts[1], 10), salt = parts[2], want = parts[3];
  const key = await crypto.subtle.importKey('raw', new TextEncoder().encode(String(password || '')), 'PBKDF2', false, ['deriveBits']);
  const bits = await crypto.subtle.deriveBits(
    { name: 'PBKDF2', salt: Uint8Array.from(atob(salt), (c) => c.charCodeAt(0)), iterations: iter, hash: 'SHA-256' },
    key, 256
  );
  const got = btoa(String.fromCharCode(...new Uint8Array(bits)));
  if (got.length !== want.length) return false;
  let diff = 0;
  for (let i = 0; i < got.length; i++) diff |= got.charCodeAt(i) ^ want.charCodeAt(i);
  return diff === 0;
}

async function auth(request, env) {
  const h = request.headers.get('Authorization') || '';
  const tok = h.replace(/^Bearer\s+/i, '');
  const dot = tok.lastIndexOf('.');
  if (dot < 1) return false;
  const payload = tok.slice(0, dot), sig = tok.slice(dot + 1);
  const want = await hmac(env.ADMIN_SECRET || 'x', payload);
  if (want !== sig) return false;
  try {
    const j = JSON.parse(unb64url(payload));
    return j && j.exp > Date.now();
  } catch (e) { return false; }
}

export async function onRequestOptions({ request }) { return preflight(request.headers.get('Origin')); }

export async function onRequestPost(ctx) {
  try { return await handle(ctx); } catch (e) { return new Response(JSON.stringify({ok:false,error:'server_error'}), {status:500, headers:{'content-type':'application/json; charset=utf-8','access-control-allow-origin':ctx.request.headers.get('Origin')||'*'}}); }
}
async function handle({ request, env }) {
  const origin = request.headers.get('Origin');
  let b;
  try { b = await request.json(); } catch (e) { return json({ ok: false, error: 'bad_json' }, 400, origin); }
  const action = b.action;

  if (action === 'login') {
    if (!env.ADMIN_HASH) return json({ ok: false, error: 'no_admin' }, 500, origin);
    const ok = await checkPassword(b.password, env.ADMIN_HASH);
    if (!ok) { await new Promise((r) => setTimeout(r, 400)); return json({ ok: false, error: 'bad_password' }, 401, origin); }
    const payload = b64url(JSON.stringify({ r: 'admin', exp: Date.now() + TTL }));
    const sig = await hmac(env.ADMIN_SECRET || 'x', payload);
    return json({ ok: true, token: payload + '.' + sig }, 200, origin);
  }

  if (!(await auth(request, env))) return json({ ok: false, error: 'unauthorized' }, 401, origin);

  if (action === 'list') {
    try {
      const { items } = await readAll(env);
      return json({ ok: true, items: items.sort((a, c) => (c.ts || 0) - (a.ts || 0)) }, 200, origin);
    } catch (e) { return json({ ok: false, error: 'read_failed' }, 503, origin); }
  }

  if (action === 'reply') {
    const id = clean(b.id, 40), text = clean(b.text, 600);
    if (!id) return json({ ok: false, error: 'no_id' }, 400, origin);
    if (!text) return json({ ok: false, error: 'no_text' }, 400, origin);
    try {
      const out = await mutate(env, (items) => {
        const i = items.findIndex((x) => x.id === id);
        if (i < 0) return { done: false };
        items[i].reply = { text: text, ts: Date.now() };
        return { items: items, item: items[i] };
      }, 'reviews: reply');
      if (!out || out.done === false) return json({ ok: false, error: 'not_found' }, 404, origin);
      return json({ ok: true, item: out.item }, 200, origin);
    } catch (e) { return json({ ok: false, error: 'write_failed' }, 503, origin); }
  }

  if (action === 'unreply') {
    const id = clean(b.id, 40);
    try {
      const out = await mutate(env, (items) => {
        const i = items.findIndex((x) => x.id === id);
        if (i < 0) return { done: false };
        items[i].reply = null;
        return { items: items, item: items[i] };
      }, 'reviews: unreply');
      if (!out || out.done === false) return json({ ok: false, error: 'not_found' }, 404, origin);
      return json({ ok: true, item: out.item }, 200, origin);
    } catch (e) { return json({ ok: false, error: 'write_failed' }, 503, origin); }
  }

  if (action === 'delete') {
    const id = clean(b.id, 40);
    try {
      const out = await mutate(env, (items) => {
        const next = items.filter((x) => x.id !== id);
        if (next.length === items.length) return { done: false };
        return { items: next, deleted: id };
      }, 'reviews: delete');
      if (!out || out.done === false) return json({ ok: false, error: 'not_found' }, 404, origin);
      return json({ ok: true, deleted: id }, 200, origin);
    } catch (e) { return json({ ok: false, error: 'write_failed' }, 503, origin); }
  }


  if (action === 'content-get') {
    try {
      const { doc } = await readJson(env, 'content.json');
      return json({ ok: true, v: (doc && doc.v) || 0, doc: (doc && doc.doc) || null, prev: (doc && doc.prev) || null }, 200, origin);
    } catch (e) { return json({ ok: false, error: 'read_failed' }, 503, origin); }
  }

  if (action === 'content-save' || action === 'content-undo') {
    try {
      const cur = await readJson(env, 'content.json');
      const curDoc = (cur.doc && cur.doc.doc) || null;
      let next = null;
      if (action === 'content-save') {
        const d = b.doc;
        if (!d || typeof d !== 'object') return json({ ok: false, error: 'bad_doc' }, 400, origin);
        const banner = d.banner || {};
        const bks = Array.isArray(d.booklets) ? d.booklets.slice(0, 30) : [];
        next = {
          banner: {
            show: banner.show !== false,
            title: clean(banner.title, 60),
            line: clean(banner.line, 140)
          },
          teacherWord: { text: clean((d.teacherWord && d.teacherWord.text) || '', 600) },
          booklets: bks.map(function (x) {
            return {
              id: clean(x.id, 40).replace(/[^a-zA-Z0-9_-]/g, '') || ('bk' + Date.now()),
              show: x.show !== false,
              title: clean(x.title, 90),
              subtitle: clean(x.subtitle, 60),
              points: (Array.isArray(x.points) ? x.points : []).slice(0, 12).map(function (p) { return clean(p, 160); }).filter(Boolean),
              priceWithout: clean(x.priceWithout, 40),
              priceWith: clean(x.priceWith, 40),
              cover: clean(x.cover, 300),
              pdf: clean(x.pdf, 300)
            };
          })
        };
      } else {
        if (!cur.doc || !cur.doc.prev) return json({ ok: false, error: 'nothing_to_undo' }, 400, origin);
        next = cur.doc.prev;
      }
      const payload = { v: Date.now(), doc: next, prev: action === 'content-save' ? curDoc : ((cur.doc && cur.doc.doc) || null) };
      await writeJson(env, 'content.json', payload, cur.sha, action === 'content-save' ? 'content: save' : 'content: undo');
      return json({ ok: true, v: payload.v, doc: payload.doc }, 200, origin);
    } catch (e) { return json({ ok: false, error: 'write_failed' }, 503, origin); }
  }

  return json({ ok: false, error: 'unknown_action' }, 400, origin);
}

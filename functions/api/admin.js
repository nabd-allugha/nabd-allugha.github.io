import { json, preflight, clean, newId, readAll, mutate, readJson, writeJson, MAX_ITEMS } from './_lib.js';

const TTL = 90 * 24 * 3600 * 1000;
const HIST_MAX = 10;

/* ================= كلمة السر: KV هو المصدر، وADMIN_HASH هو الـfallback =================
   مشروع Pages في حساب Cloudflare تاني غير الـKV، فمفيش binding مباشر.
   الـWorker (nabd-admin) هو اللي شايل KV، والصفحة بتسأله عن حالة كلمة السر.
   الترتيب في الاتنين واحد: KV (admin:hash) الأول، وبعده ADMIN_HASH. */
const WORKER_API = 'https://nabd-admin.nabd-allugha.workers.dev/api/admin';

async function sha256hex(s) {
  const d = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(String(s || '')));
  return Array.from(new Uint8Array(d)).map(function (b) { return ('0' + b.toString(16)).slice(-2); }).join('');
}
async function tagOf(hash) { return hash ? (await sha256hex(hash)).slice(0, 12) : ''; }

async function pwState(env) {
  let st = null;
  try {
    const r = await fetch(WORKER_API, {
      method: 'POST', headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ action: 'pw-tag' })
    });
    if (r.ok) {
      const j = await r.json();
      if (j && j.ok) st = { ok: true, has: !!j.has, tag: j.has ? String(j.tag || '') : await tagOf(env.ADMIN_HASH) };
    }
  } catch (e) { st = null; }
  if (!st) return { ok: false, has: false, tag: await tagOf(env.ADMIN_HASH) };  /* مش قادرين نسأل الـWorker — بنرفض بدل ما نقبل كلمة سر قديمة */
  return st;
}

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
  if (dot < 1) return 0;
  const payload = tok.slice(0, dot), sig = tok.slice(dot + 1);
  const want = await hmac(env.ADMIN_SECRET || 'x', payload);
  if (want !== sig) return 0;
  let j = null;
  try { j = JSON.parse(unb64url(payload)); } catch (e) { return 0; }
  if (!(j && j.exp > Date.now())) return 0;
  /* بصمة كلمة السر: أي جلسة اتعملت قبل تغيير كلمة السر بتبقى لاغية */
  const st = await pwState(env);
  if (!st.ok) return -1;   /* مش قادرين نسأل الـWorker — مش بنطرد الجلسة، بنرجّع 503 */
  if (j.v) return j.v === st.tag ? 1 : 0;
  return st.has ? 0 : 1;   /* توكن قديم من غير بصمة: مقبول بس طول ما كلمة السر ما اتغيرتش */
}

/* تاريخ التراجع: بيقبل الشكل القديم (نسخة واحدة) والجديد (لستة) */
function hist(p) {
  if (Array.isArray(p)) return p.filter((x) => x && typeof x === 'object');
  if (p && typeof p === 'object') return [p];
  return [];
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
    const st = await pwState(env);
    if (!st.ok) return json({ ok: false, error: 'auth_unavailable' }, 503, origin);
    let ok = false;
    if (st.has) {
      /* كلمة السر اتغيّرت من اللوحة: الـWorker هو المرجع */
      try {
        const r = await fetch(WORKER_API, {
          method: 'POST', headers: { 'content-type': 'application/json' },
          body: JSON.stringify({ action: 'pw-check', password: String(b.password == null ? '' : b.password) })
        });
        if (!r.ok) return json({ ok: false, error: 'auth_unavailable' }, 503, origin);
        const j = await r.json();
        ok = !!(j && j.ok);
      } catch (e) { return json({ ok: false, error: 'auth_unavailable' }, 503, origin); }
    } else {
      if (!env.ADMIN_HASH) return json({ ok: false, error: 'no_admin' }, 500, origin);
      ok = await checkPassword(b.password, env.ADMIN_HASH);
    }
    if (!ok) { await new Promise((r) => setTimeout(r, 400)); return json({ ok: false, error: 'bad_password' }, 401, origin); }
    const payload = b64url(JSON.stringify({ r: 'admin', exp: Date.now() + TTL, v: st.tag }));
    const sig = await hmac(env.ADMIN_SECRET || 'x', payload);
    return json({ ok: true, token: payload + '.' + sig }, 200, origin);
  }

  const astat = await auth(request, env);
  if (astat !== 1) return json({ ok: false, error: astat === 0 ? 'unauthorized' : 'auth_unavailable' }, astat === 0 ? 401 : 503, origin);

  /* تغيير كلمة السر من اللوحة — الكتابة على KV بتحصل في الـWorker، والصفحة بتوكّل عليه */
  if (action === 'change-password') {
    const next = (typeof b.next === 'string') ? b.next : '';
    const current = (typeof b.current === 'string') ? b.current : '';
    if (next.length < 8) return json({ ok: false, error: 'weak_password', min: 8 }, 400, origin);
    if (!current) return json({ ok: false, error: 'bad_password' }, 401, origin);
    try {
      const r = await fetch(WORKER_API, {
        method: 'POST',
        headers: { 'content-type': 'application/json', 'Authorization': request.headers.get('Authorization') || '' },
        body: JSON.stringify({ action: 'change-password', current: current, next: next })
      });
      const j = await r.json().catch(function () { return null; });
      if (!j) return json({ ok: false, error: 'auth_unavailable' }, 503, origin);
      return json(j, r.status, origin);
    } catch (e) { return json({ ok: false, error: 'auth_unavailable' }, 503, origin); }
  }

  if (action === 'list') {
    try {
      const { items, archive } = await readAll(env);
      const sorted = items.slice().sort((a, c) => (c.ts || 0) - (a.ts || 0));
      const arch = archive.slice().sort((a, c) => (c.deletedAt || 0) - (a.deletedAt || 0)).slice(0, 50);
      const published = sorted.filter((x) => x && x.approved !== false).length;
      return json({
        ok: true,
        items: sorted,
        archive: arch,
        counts: { total: sorted.length, published: published, hidden: sorted.length - published, archived: archive.length }
      }, 200, origin);
    } catch (e) { return json({ ok: false, error: 'read_failed' }, 503, origin); }
  }

  if (action === 'approve') {
    const id = clean(b.id, 40);
    const approved = b.approved !== false;
    if (!id) return json({ ok: false, error: 'no_id' }, 400, origin);
    try {
      const out = await mutate(env, (items, archive) => {
        const i = items.findIndex((x) => x.id === id);
        if (i < 0) return { done: false };
        items[i].approved = approved;
        items[i].hiddenAt = approved ? null : Date.now();
        return { items: items, archive: archive, item: items[i] };
      }, approved ? 'reviews: show' : 'reviews: hide');
      if (!out || out.done === false) return json({ ok: false, error: 'not_found' }, 404, origin);
      return json({ ok: true, item: out.item }, 200, origin);
    } catch (e) { return json({ ok: false, error: 'write_failed' }, 503, origin); }
  }

  if (action === 'reply') {
    const id = clean(b.id, 40), text = clean(b.text, 600);
    if (!id) return json({ ok: false, error: 'no_id' }, 400, origin);
    if (!text) return json({ ok: false, error: 'no_text' }, 400, origin);
    try {
      const out = await mutate(env, (items, archive) => {
        const i = items.findIndex((x) => x.id === id);
        if (i < 0) return { done: false };
        items[i].reply = { text: text, ts: Date.now() };
        return { items: items, archive: archive, item: items[i] };
      }, 'reviews: reply');
      if (!out || out.done === false) return json({ ok: false, error: 'not_found' }, 404, origin);
      return json({ ok: true, item: out.item }, 200, origin);
    } catch (e) { return json({ ok: false, error: 'write_failed' }, 503, origin); }
  }

  if (action === 'unreply') {
    const id = clean(b.id, 40);
    try {
      const out = await mutate(env, (items, archive) => {
        const i = items.findIndex((x) => x.id === id);
        if (i < 0) return { done: false };
        items[i].reply = null;
        return { items: items, archive: archive, item: items[i] };
      }, 'reviews: unreply');
      if (!out || out.done === false) return json({ ok: false, error: 'not_found' }, 404, origin);
      return json({ ok: true, item: out.item }, 200, origin);
    } catch (e) { return json({ ok: false, error: 'write_failed' }, 503, origin); }
  }

  /* المسح بقى نَقل لأرشيف الممسوح — مش حذف نهائي */
  if (action === 'delete') {
    const id = clean(b.id, 40);
    try {
      const out = await mutate(env, (items, archive) => {
        const i = items.findIndex((x) => x.id === id);
        if (i < 0) return { done: false };
        const gone = items.splice(i, 1)[0];
        gone.deletedAt = Date.now();
        const arch = [gone].concat(archive).slice(0, MAX_ITEMS);
        return { items: items, archive: arch, deleted: id };
      }, 'reviews: delete');
      if (!out || out.done === false) return json({ ok: false, error: 'not_found' }, 404, origin);
      return json({ ok: true, deleted: id }, 200, origin);
    } catch (e) { return json({ ok: false, error: 'write_failed' }, 503, origin); }
  }

  if (action === 'purge') {
    /* مسح نهائي من الأرشيف (مش بيرجع) */
    const id = clean(b.id, 40);
    try {
      const out = await mutate(env, (items, archive) => {
        const i = archive.findIndex((x) => x.id === id);
        if (i < 0) return { done: false };
        archive.splice(i, 1);
        return { items: items, archive: archive, purged: id };
      }, 'reviews: purge');
      if (!out || out.done === false) return json({ ok: false, error: 'not_found' }, 404, origin);
      return json({ ok: true, purged: id }, 200, origin);
    } catch (e) { return json({ ok: false, error: 'write_failed' }, 503, origin); }
  }

  if (action === 'comment-save') {
    /* تعليق مباشر من الأستاذ: بيتحفظ كعنصر في نفس reviews.json بعلامة teacher */
    const text = clean(b.text, 600);
    const id = clean(b.id, 40);
    if (!text || text.length < 3) return json({ ok: false, error: 'text_short' }, 400, origin);
    try {
      const out = await mutate(env, (items, archive) => {
        if (id) {
          const it = items.find((x) => x.id === id && x.teacher === true);
          if (!it) return { done: false };
          it.text = text; it.ts = Date.now();
          return { items: items, archive: archive, item: it };
        }
        const it = { id: newId(), teacher: true, name: 'الأستاذ تميم عبدالتواب', stars: 5, text: text, ts: Date.now(), approved: true, reply: null };
        return { items: [it].concat(items), archive: archive, item: it };
      }, 'reviews: comment');
      if (!out || out.done === false) return json({ ok: false, error: 'not_found' }, 404, origin);
      return json({ ok: true, item: out.item }, 200, origin);
    } catch (e) { return json({ ok: false, error: 'write_failed' }, 503, origin); }
  }

  if (action === 'featured') {
    /* تمييز رأي: featured:true — بيظهر في قسم «آراء مميزة» فوق القايمة */
    const id = clean(b.id, 40);
    const on = b.featured !== false;
    try {
      const out = await mutate(env, (items, archive) => {
        const it = items.find((x) => x.id === id);
        if (!it) return { done: false };
        if (on) it.featured = true; else delete it.featured;
        return { items: items, archive: archive, item: it };
      }, 'reviews: featured');
      if (!out || out.done === false) return json({ ok: false, error: 'not_found' }, 404, origin);
      return json({ ok: true, item: out.item }, 200, origin);
    } catch (e) { return json({ ok: false, error: 'write_failed' }, 503, origin); }
  }

  if (action === 'restore') {
    const id = clean(b.id, 40);
    try {
      const out = await mutate(env, (items, archive) => {
        const i = archive.findIndex((x) => x.id === id);
        if (i < 0) return { done: false };
        const back = archive.splice(i, 1)[0];
        delete back.deletedAt;
        const next = [back].concat(items).slice(0, MAX_ITEMS);
        return { items: next, archive: archive, restored: id };
      }, 'reviews: restore');
      if (!out || out.done === false) return json({ ok: false, error: 'not_found' }, 404, origin);
      return json({ ok: true, restored: id }, 200, origin);
    } catch (e) { return json({ ok: false, error: 'write_failed' }, 503, origin); }
  }


  if (action === 'content-get') {
    try {
      const { doc } = await readJson(env, 'content.json');
      const h = hist(doc && doc.prev);
      return json({ ok: true, v: (doc && doc.v) || 0, doc: (doc && doc.doc) || null, undoSteps: h.length }, 200, origin);
    } catch (e) { return json({ ok: false, error: 'read_failed' }, 503, origin); }
  }

  if (action === 'content-save' || action === 'content-undo') {
    try {
      const cur = await readJson(env, 'content.json');
      const curDoc = (cur.doc && cur.doc.doc) || null;
      const history = hist(cur.doc && cur.doc.prev);
      let next = null, newHist = history;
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
        /* حماية: ما ينفعش حفظ يفضّي كل المذكرات فوق نسخة فيها مذكرات، إلا بطلب صريح */
        const had = (curDoc && Array.isArray(curDoc.booklets)) ? curDoc.booklets.length : 0;
        if (had && !next.booklets.length && b.force !== true) {
          return json({ ok: false, error: 'empty_booklets', had: had }, 409, origin);
        }
        newHist = curDoc ? [curDoc].concat(history).slice(0, HIST_MAX) : history;
      } else {
        if (!history.length) return json({ ok: false, error: 'nothing_to_undo' }, 400, origin);
        next = history[0];
        newHist = history.slice(1);
      }
      const payload = { v: Date.now(), doc: next, prev: newHist };
      await writeJson(env, 'content.json', payload, cur.sha, action === 'content-save' ? 'content: save' : 'content: undo');
      return json({ ok: true, v: payload.v, doc: payload.doc, undoSteps: newHist.length }, 200, origin);
    } catch (e) { return json({ ok: false, error: 'write_failed' }, 503, origin); }
  }

  return json({ ok: false, error: 'unknown_action' }, 400, origin);
}

var __defProp = Object.defineProperty;
var __name = (target, value) => __defProp(target, "name", { value, configurable: true });
var UP = "https://nabd-allugha.pages.dev/api/admin";
var CORS = {
  "access-control-allow-origin": "*",
  "access-control-allow-methods": "GET,POST,OPTIONS",
  "access-control-allow-headers": "Content-Type,Authorization",
  "access-control-max-age": "86400",
  "cache-control": "no-store"
};
var J = Object.assign({ "content-type": "application/json; charset=utf-8" }, CORS);
var jout =  __name((o, s) => new Response(JSON.stringify(o), { status: s || 200, headers: J }), "jout");
var OK =  new Map();
var PW_KEY = "admin:hash";
var ENV = null;
async function sha256hex(s) {
  const d = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(String(s || "")));
  return Array.from(new Uint8Array(d)).map((b) => ("0" + b.toString(16)).slice(-2)).join("");
}
async function pwTagOf(h) {
  return h ? (await sha256hex(h)).slice(0, 12) : "";
}
async function pwGet() {
  try { return (ENV && ENV.KV) ? (await ENV.KV.get(PW_KEY)) || "" : ""; } catch (e) { return ""; }
}
async function pwCheck(password, stored) {
  const parts = String(stored || "").split("$");
  if (parts.length !== 4) return false;
  const iter = parseInt(parts[1], 10), salt = parts[2], want = parts[3];
  const key = await crypto.subtle.importKey("raw", new TextEncoder().encode(String(password || "")), "PBKDF2", false, ["deriveBits"]);
  const bits = await crypto.subtle.deriveBits(
    { name: "PBKDF2", salt: Uint8Array.from(atob(salt), (c) => c.charCodeAt(0)), iterations: iter, hash: "SHA-256" },
    key, 256
  );
  const got = btoa(String.fromCharCode(...new Uint8Array(bits)));
  if (got.length !== want.length) return false;
  let diff = 0;
  for (let i = 0; i < got.length; i++) diff |= got.charCodeAt(i) ^ want.charCodeAt(i);
  return diff === 0;
}
async function pwMake(password, iterations) {
  const iter = parseInt(iterations, 10) > 0 ? parseInt(iterations, 10) : 1e5;
  const saltBytes = crypto.getRandomValues(new Uint8Array(16));
  const salt = btoa(String.fromCharCode(...saltBytes));
  const key = await crypto.subtle.importKey("raw", new TextEncoder().encode(String(password)), "PBKDF2", false, ["deriveBits"]);
  const bits = await crypto.subtle.deriveBits({ name: "PBKDF2", salt: saltBytes, iterations: iter, hash: "SHA-256" }, key, 256);
  return "pbkdf2$" + iter + "$" + salt + "$" + btoa(String.fromCharCode(...new Uint8Array(bits)));
}
async function pwTagOk(tok) {
  const h = await pwGet();
  if (!h) return true;
  const dot = String(tok || "").lastIndexOf(".");
  if (dot < 1) return false;
  let j = null;
  try { j = JSON.parse(atob(tok.slice(0, dot).replace(/-/g, "+").replace(/_/g, "/"))); } catch (e) { return false; }
  return !!(j && j.v === await pwTagOf(h));
}
async function localTokOk(tok) {
  try {
    const h = await pwGet();
    if (!h) return false;
    const dot = String(tok || "").lastIndexOf(".");
    if (dot < 1) return false;
    const j = JSON.parse(atob(String(tok).slice(0, dot).replace(/-/g, "+").replace(/_/g, "/")));
    if (!j || j.r !== "admin") return false;
    if (j.v !== await pwTagOf(h)) return false;
    if (j.exp && Number(j.exp) < Date.now()) return false;
    return true;
  } catch (e) { return false; }
}
__name(localTokOk, "localTokOk");
async function pwLoginToken(password) {
  try {
    const r = await fetch(UP, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ action: "login", password: String(password == null ? "" : password) }) });
    const j = await r.json().catch(() => null);
    if (r.status === 200 && j && j.token) return j.token;
  } catch (e) { }
  return "";
}
async function pwLoginOk(password) {
  try {
    const r = await fetch(UP, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ action: "login", password: String(password == null ? "" : password) }) });
    return r.status === 200;
  } catch (e) { return false; }
}
async function pwChange(env, b) {
  const next = String(b.next == null ? "" : b.next);
  if (next.length < 8) return jout({ ok: false, error: "weak_password", min: 8 }, 400);
  const current = String(b.current == null ? "" : b.current);
  const cur = await pwGet();
  const ok = cur ? await pwCheck(current, cur) : await pwLoginOk(current);
  if (!ok) {
    await new Promise((r) => setTimeout(r, 400));
    return jout({ ok: false, error: "bad_password" }, 401);
  }
  const iter = cur ? cur.split("$")[1] || "100000" : "100000";
  const nh = await pwMake(next, iter);
  try { await env.KV.put(PW_KEY, nh); } catch (e) { return jout({ ok: false, error: "kv_failed" }, 503); }
  const nt = await pwLoginToken(next);
  if (nt) OK.set(nt, Date.now() + 5 * 60 * 1e3);
  return jout({ ok: true, token: nt, rotated: true });
}
async function tokenOk(tok) {
  if (!tok) return 0;
  const now = Date.now();
  const hit = OK.get(tok);
  if (hit && hit > now) return await pwTagOk(tok) ? 1 : 0;
  if (await localTokOk(tok)) { OK.set(tok, now + 5 * 60 * 1e3); return 1; }
  try {
    const r = await fetch(UP, { method: "POST", headers: { "content-type": "application/json", "Authorization": "Bearer " + tok }, body: JSON.stringify({ action: "list" }) });
    if (r.status === 200) {
      OK.set(tok, now + 5 * 60 * 1e3);
      return await pwTagOk(tok) ? 1 : 0;
    }
    if (r.status === 401) {
      OK.delete(tok);
      return 0;
    }
    return -1;
  } catch (e) {
    return -1;
  }
}
__name(tokenOk, "tokenOk");
function norm(it) {
  const o = Object.assign({}, it);
  if (typeof o.reply === "string") o.reply = o.reply.trim() ? { text: o.reply.trim(), ts: 0 } : null;
  if (o.reply && typeof o.reply === "object" && !o.reply.text) o.reply = null;
  if (typeof o.approved !== "boolean") o.approved = o.hidden !== true;
  return o;
}
__name(norm, "norm");
async function all(env, prefix) {
  const out = [];
  let cursor;
  do {
    const page = await env.KV.list({ prefix, cursor });
    for (const k of page.keys) {
      const v = await env.KV.get(k.name, "json");
      if (v) out.push({ key: k.name, item: v });
    }
    cursor = page.list_complete ? null : page.cursor;
  } while (cursor);
  return out;
}
__name(all, "all");
async function findKey(env, prefix, id) {
  const rows = await all(env, prefix);
  const hit = rows.find((r) => r.item && r.item.id === id);
  return hit || null;
}
__name(findKey, "findKey");
var clamp =  __name((s, n) => String(s == null ? "" : s).trim().slice(0, n), "clamp");
async function proxy(body, auth) {
  const h = new Headers({ "content-type": "application/json" });
  if (auth) h.set("Authorization", auth);
  let r;
  try {
    r = await fetch(UP, { method: "POST", headers: h, body });
  } catch (e) {
    return jout({ ok: false, error: "upstream_unreachable" }, 502);
  }
  let txt = "";
  try {
    txt = await r.text();
  } catch (e) {
    txt = "";
  }
  return new Response(txt, { status: r.status, headers: J });
}
__name(proxy, "proxy");
var KV_ACTIONS = ["list", "reply", "unreply", "approve", "featured", "delete", "restore", "comment-save", "content-get", "content-save", "content-undo", "change-password", "lessons-index", "lesson-save", "lesson-discard", "lesson-publish", "lesson-hide", "lesson-show", "lesson-unpublish"];
var clean =  __name((s, n) => String(s == null ? "" : s).replace(/[\u0000-\u001f]/g, " ").trim().slice(0, n), "clean");
function sanitize(d) {
  const banner = d && d.banner || {};
  const bks = d && Array.isArray(d.booklets) ? d.booklets.slice(0, 30) : [];
  return {
    banner: { show: banner.show !== false, title: clean(banner.title, 60), line: clean(banner.line, 140) },
    teacherWord: { text: clean(d && d.teacherWord && d.teacherWord.text || "", 600) },
    booklets: bks.map((x) => ({
      id: clean(x.id, 40).replace(/[^a-zA-Z0-9_-]/g, "") || "bk" + Date.now(),
      show: x.show !== false,
      title: clean(x.title, 90),
      subtitle: clean(x.subtitle, 60),
      points: (Array.isArray(x.points) ? x.points : []).slice(0, 12).map((p) => clean(p, 160)).filter(Boolean),
      priceWithout: clean(x.priceWithout, 40),
      priceWith: clean(x.priceWith, 40),
      cover: clean(x.cover, 300),
      pdf: clean(x.pdf, 300)
    }))
  };
}
__name(sanitize, "sanitize");
async function contentHandler(env, action, b) {
  let cur = null;
  try {
    cur = await env.KV.get("content:doc", "json");
  } catch (e) {
    cur = null;
  }
  const curDoc = cur && cur.doc || null;
  const history = cur && Array.isArray(cur.prev) ? cur.prev : [];
  if (action === "content-get") {
    return jout({ ok: true, v: cur && cur.v || 0, doc: curDoc, undoSteps: history.length });
  }
  let next = null, newHist = history;
  if (action === "content-save") {
    if (!b.doc || typeof b.doc !== "object") return jout({ ok: false, error: "bad_doc" }, 400);
    next = sanitize(b.doc);
    const had = curDoc && Array.isArray(curDoc.booklets) ? curDoc.booklets.length : 0;
    if (had && !next.booklets.length && b.force !== true) return jout({ ok: false, error: "empty_booklets", had }, 409);
    newHist = curDoc ? [curDoc].concat(history).slice(0, 5) : history;
  } else {
    if (!history.length) return jout({ ok: false, error: "nothing_to_undo" }, 400);
    next = history[0];
    newHist = history.slice(1);
  }
  const payload = { v: Date.now(), doc: next, prev: newHist };
  await env.KV.put("content:doc", JSON.stringify(payload));
  return jout({ ok: true, v: payload.v, doc: payload.doc, undoSteps: newHist.length });
}
__name(contentHandler, "contentHandler");
async function commentHandler(env, b) {
  const text = clean(b.text, 600);
  const id = clean(b.id, 40);
  if (text.length < 3) return jout({ ok: false, error: "text_short" }, 400);
  if (id) {
    const hit = await findKey(env, "review:", id);
    if (!hit || !hit.item || hit.item.teacher !== true) return jout({ ok: false, error: "not_found" }, 404);
    const it2 = norm(hit.item);
    it2.text = text;
    it2.ts = Date.now();
    await env.KV.put(hit.key, JSON.stringify(it2));
    return jout({ ok: true, item: it2 });
  }
  const now = Date.now();
  const it = { id: "tw" + now.toString(36), teacher: true, name: "\u0627\u0644\u0623\u0633\u062A\u0627\u0630 \u062A\u0645\u064A\u0645 \u0639\u0628\u062F\u0627\u0644\u062A\u0648\u0627\u0628", stars: 5, text, ts: now, approved: true, reply: null };
  await env.KV.put("review:" + now + ":" + it.id, JSON.stringify(it));
  return jout({ ok: true, item: it });
}
__name(commentHandler, "commentHandler");
var GH_REPO = "nabd-allugha/nabd-allugha.github.io";
var GH_FILE = "content/lessons.json";
var GH_BRANCH = "main";
function ghH(env) {
  return { Authorization: "Bearer " + env.GITHUB_TOKEN, Accept: "application/vnd.github+json", "User-Agent": "nabd-admin", "content-type": "application/json" };
}
function b64e(str) {
  var bytes = new TextEncoder().encode(str), s = "";
  for (var i = 0; i < bytes.length; i++) s += String.fromCharCode(bytes[i]);
  return btoa(s);
}
function b64d(str) {
  var bin = atob(String(str || "").replace(/\s/g, "")), bytes = new Uint8Array(bin.length);
  for (var i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
  return new TextDecoder().decode(bytes);
}
async function ghGetLessons(env) {
  if (!env.GITHUB_TOKEN) return { doc: null, sha: null, noToken: true };
  var r = await fetch("https://api.github.com/repos/" + GH_REPO + "/contents/" + GH_FILE + "?ref=" + GH_BRANCH, { headers: ghH(env) });
  if (r.status === 404) return { doc: null, sha: null };
  if (!r.ok) throw new Error("gh read " + r.status);
  var j = await r.json(), doc = null;
  try { doc = JSON.parse(b64d(j.content)); } catch (e) { doc = null; }
  return { doc: doc, sha: j.sha };
}
async function ghPutLessons(env, doc, sha, message) {
  var body = { message: message, content: b64e(JSON.stringify(doc, null, 1)), branch: GH_BRANCH };
  if (sha) body.sha = sha;
  var r = await fetch("https://api.github.com/repos/" + GH_REPO + "/contents/" + GH_FILE, { method: "PUT", headers: ghH(env), body: JSON.stringify(body) });
  if (!r.ok) throw new Error("gh write " + r.status);
  return true;
}
var DK = "lesson:draft:";
async function lessonsIndex(env) {
  var out = { ok: true, drafts: {}, published: {}, added: [], noToken: !env.GITHUB_TOKEN };
  try {
    var l = await env.KV.list({ prefix: DK });
    for (var i = 0; i < l.keys.length; i++) {
      var k = l.keys[i].name.slice(DK.length), v = await env.KV.get(l.keys[i].name);
      try { out.drafts[k] = JSON.parse(v); } catch (e) {}
    }
  } catch (e) {}
  try {
    var g = await ghGetLessons(env);
    if (g.doc) { out.published = g.doc.overrides || {}; out.added = g.doc.added || []; }
  } catch (e) { out.ghError = String(e.message || e); }
  return jout(out, 200);
}
async function lessonSave(env, b) {
  var key = String(b.key || ""), rec = b.rec || null;
  if (!key || !rec) return jout({ ok: false, error: "bad_lesson" }, 400);
  rec.savedAt = Date.now();
  await env.KV.put(DK + key, JSON.stringify(rec));
  return jout({ ok: true, saved: key }, 200);
}
async function lessonDiscard(env, b) {
  var key = String(b.key || "");
  if (key) await env.KV.delete(DK + key);
  return jout({ ok: true }, 200);
}
async function lessonPublish(env, b) {
  var key = String(b.key || "");
  if (!key) return jout({ ok: false, error: "bad_lesson" }, 400);
  var recRaw = await env.KV.get(DK + key);
  if (!recRaw) return jout({ ok: false, error: "no_draft" }, 404);
  var rec = JSON.parse(recRaw);
  if (!env.GITHUB_TOKEN) return jout({ ok: false, error: "no_github_token" }, 503);
  var g = await ghGetLessons(env);
  var doc = g.doc || { v: 1, overrides: {}, added: [] };
  doc.overrides = doc.overrides || {};
  doc.added = Array.isArray(doc.added) ? doc.added : [];
  delete rec.savedAt;
  if (rec.added) {
    doc.added = doc.added.filter(function (x) { return x.key !== key; });
    var a = {}; for (var k in rec) a[k] = rec[k];
    a.key = key; doc.added.push(a); delete doc.overrides[key];
  } else {
    delete rec.added; rec.publishedAt = Date.now();
    var cur = doc.overrides[key] || {};
    for (var k2 in rec) cur[k2] = rec[k2];
    doc.overrides[key] = cur;
  }
  doc.updatedAt = Date.now();
  await ghPutLessons(env, doc, g.sha, "نشر درس: " + key + " (باعتماد الأستاذ)");
  await env.KV.delete(DK + key);
  return jout({ ok: true, published: key, build: true }, 200);
}
async function lessonFlag(env, b, action) {
  var key = String(b.key || "");
  if (!key) return jout({ ok: false, error: "bad_lesson" }, 400);
  if (!env.GITHUB_TOKEN) return jout({ ok: false, error: "no_github_token" }, 503);
  var g = await ghGetLessons(env);
  var doc = g.doc || { v: 1, overrides: {}, added: [] };
  doc.overrides = doc.overrides || {};
  doc.added = Array.isArray(doc.added) ? doc.added : [];
  if (action === "lesson-unpublish") {
    doc.added = doc.added.filter(function (x) { return x.key !== key; });
    delete doc.overrides[key];
  } else {
    var hide = action === "lesson-hide";
    var isAdded = doc.added.some(function (x) { return x.key === key; });
    if (isAdded) doc.added = doc.added.map(function (x) { return x.key === key ? Object.assign({}, x, { hidden: hide }) : x; });
    else doc.overrides[key] = Object.assign({}, doc.overrides[key] || {}, { hidden: hide });
  }
  doc.updatedAt = Date.now();
  await ghPutLessons(env, doc, g.sha, (action === "lesson-hide" ? "إخفاء درس: " : action === "lesson-show" ? "إرجاع درس: " : "إلغاء نشر درس: ") + key);
  return jout({ ok: true, build: true }, 200);
}
var index_default = {
  async fetch(req, env) {
    try {
      return await handle(req, env);
    } catch (e) {
      return jout({ ok: false, error: "exception", msg: String(e && e.stack || e).slice(0, 300) }, 500);
    }
  }
};
async function handle(req, env) {
  ENV = env;
  const u = new URL(req.url);
  if (req.method === "OPTIONS") return new Response(null, { status: 204, headers: CORS });
  if (u.pathname === "/") return jout({ ok: true, service: "nabd-admin", store: "kv" }, 200);
  if (req.method === "GET" && u.pathname.indexOf("/f/") === 0) {
    const k = "file:" + u.pathname.slice(3);
    let raw = "";
    try { raw = (await env.KV.get(k)) || ""; } catch (e) { raw = ""; }
    if (!raw) return new Response("not found", { status: 404, headers: { "cache-control": "no-store" } });
    const dot = k.lastIndexOf(".");
    const ext = dot > 0 ? k.slice(dot + 1).toLowerCase() : "";
    const MIME = { png: "image/png", jpg: "image/jpeg", jpeg: "image/jpeg", webp: "image/webp", gif: "image/gif", pdf: "application/pdf", svg: "image/svg+xml" };
    const bin = Uint8Array.from(atob(raw), (c) => c.charCodeAt(0));
    return new Response(bin, { headers: { "content-type": MIME[ext] || "application/octet-stream", "cache-control": "public, max-age=31536000, immutable", "access-control-allow-origin": "*" } });
  }
  if (u.pathname !== "/api/admin" && u.pathname !== "/adm/admin" && u.pathname !== "/adm") return jout({ ok: false, error: "not_found" }, 404);
  if (req.method !== "POST") return jout({ ok: false, error: "method_not_allowed" }, 405);
  let raw = "";
  try {
    raw = await req.text();
  } catch (e) {
    raw = "";
  }
  let b;
  try {
    b = JSON.parse(raw);
  } catch (e) {
    return jout({ ok: false, error: "bad_json" }, 400);
  }
  const action = String(b.action || "");
  if (action === "pw-tag") {
    const h = await pwGet();
    return jout({ ok: true, has: !!h, tag: h ? await pwTagOf(h) : "" });
  }
  if (action === "pw-check") {
    const h = await pwGet();
    if (!h) return jout({ ok: false, has: false });
    const ok = await pwCheck(b.password, h);
    if (!ok) await new Promise((r) => setTimeout(r, 400));
    return jout({ ok: ok, has: true, tag: await pwTagOf(h) });
  }
  if (action === "upload") {
    const tok = (req.headers.get("Authorization") || "").replace(/^Bearer\s+/i, "").trim();
    const tstat = await tokenOk(tok);
    if (tstat !== 1) return jout({ ok: false, error: tstat === 0 ? "unauthorized" : "auth_unavailable" }, tstat === 0 ? 401 : 503);
    const b64 = String(b.data || "");
    const name = String(b.name || "file");
    if (!b64) return jout({ ok: false, error: "no_data" }, 400);
    let bin;
    try { bin = Uint8Array.from(atob(b64), (c) => c.charCodeAt(0)); } catch (e) { return jout({ ok: false, error: "bad_data" }, 400); }
    if (bin.length > 12 * 1024 * 1024) return jout({ ok: false, error: "too_big", maxMB: 12 }, 413);
    const ext = (name.indexOf(".") > -1 ? name.slice(name.lastIndexOf(".") + 1) : "").toLowerCase().replace(/[^a-z0-9]/g, "").slice(0, 5);
    const okExt = ["png", "jpg", "jpeg", "webp", "gif", "pdf", "svg"];
    if (okExt.indexOf(ext) < 0) return jout({ ok: false, error: "bad_type", allowed: okExt }, 415);
    const h = (await sha256hex(b64)).slice(0, 20);
    const key = "file:" + h + "." + ext;
    try { await env.KV.put(key, b64); } catch (e) { return jout({ ok: false, error: "kv_failed" }, 503); }
    const origin = "https://nabd-admin.nabd-allugha.workers.dev";
    return jout({ ok: true, url: origin + "/f/" + h + "." + ext, key: h + "." + ext, bytes: bin.length }, 200);
  }
  if (action === "login") {
    const h = await pwGet();
    if (!h) return proxy(raw, req.headers.get("Authorization"));
    const ok = await pwCheck(b.password, h);
    if (!ok) { await new Promise((r) => setTimeout(r, 400)); return jout({ ok: false, error: "bad_password" }, 401); }
    const tag = await pwTagOf(h);
    const payload = btoa(JSON.stringify({ r: "admin", exp: Date.now() + 30 * 24 * 3600 * 1e3, v: tag })).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
    const tok = payload + "." + tag;
    OK.set(tok, Date.now() + 5 * 60 * 1e3);
    return jout({ ok: true, token: tok });
  }
  if (!KV_ACTIONS.includes(action)) return proxy(raw, req.headers.get("Authorization"));
  const tok = (req.headers.get("Authorization") || "").replace(/^Bearer\s+/i, "").trim();
  const tstat = await tokenOk(tok);
  if (tstat !== 1) return jout({ ok: false, error: tstat === 0 ? "unauthorized" : "auth_unavailable" }, tstat === 0 ? 401 : 503);
  try {
    if (action === "change-password") {
      return await pwChange(env, b);
    }
    if (action === "lessons-index") return await lessonsIndex(env);
    if (action === "lesson-save") return await lessonSave(env, b);
    if (action === "lesson-discard") return await lessonDiscard(env, b);
    if (action === "lesson-publish") return await lessonPublish(env, b);
    if (action === "lesson-hide" || action === "lesson-show" || action === "lesson-unpublish") return await lessonFlag(env, b, action);
    if (action === "content-get" || action === "content-save" || action === "content-undo") {
      return await contentHandler(env, action, b);
    }
    if (action === "comment-save") {
      return await commentHandler(env, b);
    }
    if (action === "list") {
      const items = (await all(env, "review:")).map((r) => norm(r.item)).sort((a, c) => (c.ts || 0) - (a.ts || 0));
      const arch = (await all(env, "archive:")).map((r) => norm(r.item)).sort((a, c) => (c.deletedAt || c.ts || 0) - (a.deletedAt || a.ts || 0)).slice(0, 50);
      return jout({ ok: true, items, archive: arch, counts: { total: items.length, archived: arch.length } });
    }
    const id = clamp(b.id, 60);
    if (!id) return jout({ ok: false, error: "no_id" }, 400);
    const hit = await findKey(env, "review:", id);
    if (!hit) return jout({ ok: false, error: "not_found" }, 404);
    const it = norm(hit.item);
    if (action === "reply") {
      const text = clamp(b.text, 600);
      if (!text) return jout({ ok: false, error: "no_text" }, 400);
      it.reply = { text, ts: Date.now() };
    } else if (action === "unreply") {
      it.reply = null;
    } else if (action === "approve") {
      it.approved = b.approved !== false;
      it.hidden = !it.approved;
    } else if (action === "featured") {
      it.featured = !!b.featured;
    } else if (action === "delete") {
      it.deletedAt = Date.now();
      await env.KV.put("archive:" + (it.ts || Date.now()) + ":" + it.id, JSON.stringify(it));
      await env.KV.delete(hit.key);
      return jout({ ok: true, archived: it.id });
    }
    await env.KV.put(hit.key, JSON.stringify(it));
    return jout({ ok: true, item: it });
  } catch (e) {
    return jout({ ok: false, error: "kv_failed" }, 503);
  }
}
__name(handle, "handle");
export {
  index_default as default
};

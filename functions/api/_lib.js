/* مكتبة مشتركة: CORS + قراءة/كتابة ملف الآراء على فرع reviews-data في ريبو الموقع */
export const REPO = 'nabd-allugha/nabd-allugha.github.io';
export const BRANCH = 'reviews-data';
export const FILE = 'reviews.json';
export const MAX_ITEMS = 400;
const ORIGINS = ['https://nabd-allugha.github.io', 'https://nabd-allugha.pages.dev', 'https://appassets.androidplatform.net'];

export function cors(origin) {
  const ok = ORIGINS.includes(origin) ? origin : ORIGINS[0];
  return {
    'Access-Control-Allow-Origin': ok,
    'Access-Control-Allow-Methods': 'GET,POST,OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type,Authorization',
    'Access-Control-Max-Age': '86400',
    'Vary': 'Origin'
  };
}
export function json(data, status, origin) {
  return new Response(JSON.stringify(data), {
    status: status || 200,
    headers: Object.assign({ 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' }, cors(origin))
  });
}
export function preflight(origin) {
  return new Response(null, { status: 204, headers: cors(origin) });
}
const b64enc = (str) => { const b = new TextEncoder().encode(str); let s = ''; for (const x of b) s += String.fromCharCode(x); return btoa(s); };
const b64dec = (s) => new TextDecoder().decode(Uint8Array.from(atob(String(s).replace(/\s/g, '')), (c) => c.charCodeAt(0)));

function ghHeaders(env) {
  return {
    'Authorization': 'Bearer ' + env.GITHUB_TOKEN,
    'Accept': 'application/vnd.github+json',
    'User-Agent': 'nabd-allugha-reviews',
    'X-GitHub-Api-Version': '2022-11-28'
  };
}

/* قراءة كل الآراء + المحفوظ الممسوح + sha الملف */
export async function readAll(env) {
  if (!env.GITHUB_TOKEN) {
    const r = await fetch('https://raw.githubusercontent.com/' + REPO + '/' + BRANCH + '/' + FILE + '?t=' + Date.now(), { cf: { cacheTtl: 0 } });
    if (!r.ok) return { items: [], archive: [], sha: null };
    const j = await r.json();
    return {
      items: Array.isArray(j.items) ? j.items : [],
      archive: Array.isArray(j.archive) ? j.archive : [],
      sha: null
    };
  }
  const r = await fetch('https://api.github.com/repos/' + REPO + '/contents/' + FILE + '?ref=' + BRANCH, { headers: ghHeaders(env) });
  if (r.status === 404) return { items: [], archive: [], sha: null };
  if (!r.ok) throw new Error('gh read ' + r.status);
  const j = await r.json();
  let data = { items: [] };
  try { data = JSON.parse(b64dec(j.content)); } catch (e) { data = { items: [] }; }
  return {
    items: Array.isArray(data.items) ? data.items : [],
    archive: Array.isArray(data.archive) ? data.archive : [],
    sha: j.sha
  };
}

/* كتابة الملف على الفرع — الممسوح بيتحفظ في archive بدل ما يضيع */
export async function writeAll(env, items, sha, message, archive) {
  const body = {
    message: message || 'reviews: update',
    content: b64enc(JSON.stringify({ items: items, archive: Array.isArray(archive) ? archive : [] }, null, 1)),
    branch: BRANCH
  };
  if (sha) body.sha = sha;
  const r = await fetch('https://api.github.com/repos/' + REPO + '/contents/' + FILE, {
    method: 'PUT', headers: ghHeaders(env), body: JSON.stringify(body)
  });
  if (!r.ok) throw new Error('gh write ' + r.status + ' ' + (await r.text()).slice(0, 200));
  return true;
}

/* تعديل بمعالجة تعارض مرة واحدة */
export async function mutate(env, fn, message) {
  for (let attempt = 0; attempt < 3; attempt++) {
    const { items, archive, sha } = await readAll(env);
    const out = fn(items, archive);
    if (!out || out.done === false) return out;
    try {
      await writeAll(env, out.items, sha, message, out.archive !== undefined ? out.archive : archive);
      return out;
    }
    catch (e) { if (attempt === 2) throw e; await new Promise((r) => setTimeout(r, 300)); }
  }
}

export function clean(s, max) {
  return String(s == null ? '' : s).replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, '').replace(/\s+/g, ' ').trim().slice(0, max);
}
export function newId() {
  return Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
}


/* قراءة/كتابة أي ملف JSON على فرع البيانات (نفس التوكن) */
export async function readJson(env, file) {
  if (!env.GITHUB_TOKEN) return { doc: null, sha: null };
  const r = await fetch('https://api.github.com/repos/' + REPO + '/contents/' + file + '?ref=' + BRANCH, { headers: ghHeaders(env) });
  if (r.status === 404) return { doc: null, sha: null };
  if (!r.ok) throw new Error('gh read ' + r.status);
  const j = await r.json();
  let doc = null;
  try { doc = JSON.parse(b64dec(j.content)); } catch (e) { doc = null; }
  return { doc: doc, sha: j.sha };
}

export async function writeJson(env, file, doc, sha, message) {
  const body = {
    message: message || 'content: update',
    content: b64enc(JSON.stringify(doc, null, 1)),
    branch: BRANCH
  };
  if (sha) body.sha = sha;
  const r = await fetch('https://api.github.com/repos/' + REPO + '/contents/' + file, {
    method: 'PUT', headers: ghHeaders(env), body: JSON.stringify(body)
  });
  if (!r.ok) throw new Error('gh write ' + r.status);
  return true;
}

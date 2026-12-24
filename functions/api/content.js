import { json, preflight, readJson } from './_lib.js';

export async function onRequestOptions({ request }) { return preflight(request.headers.get('Origin')); }

export async function onRequestGet({ request, env }) {
  const origin = request.headers.get('Origin');
  try {
    const { doc } = await readJson(env, 'content.json');
    const body = doc && doc.doc ? { v: doc.v || 0, doc: doc.doc } : { v: 0, doc: null };
    return json(body, 200, origin);
  } catch (e) {
    return json({ v: 0, doc: null }, 200, origin);   /* الفشل ما بيكسرش الصفحة — الموقع بيرجع للقيم المبنية */
  }
}

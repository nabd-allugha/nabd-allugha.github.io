/* مزامنة محتوى التطبيق (١.٣): بيولّد content-manifest.json
   فيه بصمة نسخة + بصمة sha1 لكل ملف محتوى، عشان التطبيق ينزّل المتغيّر بس. */
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';

const ROOT = process.cwd();
const OUT = 'content-manifest.json';
const SKIP_DIRS = new Set(['node_modules', '.git', '.wrangler', '.netlify', '.surge', '_work', 'functions', 'audio', 'admin']);
const SKIP_EXT = new Set(['.mjs', '.py', '.map', '.apk', '.zip', '.orig', '.keystore']);
const KEEP_EXT = new Set(['.html', '.js', '.json', '.css', '.webmanifest', '.svg', '.woff2']);

const files = {};
function walk(dir) {
  for (const name of fs.readdirSync(dir)) {
    if (name.startsWith('.')) continue;
    const full = path.join(dir, name);
    const rel = '/' + path.relative(ROOT, full).split(path.sep).join('/');
    const st = fs.statSync(full);
    if (st.isDirectory()) {
      if (SKIP_DIRS.has(name)) continue;
      walk(full);
      continue;
    }
    const ext = path.extname(name).toLowerCase();
    if (SKIP_EXT.has(ext) || !KEEP_EXT.has(ext)) continue;
    if (rel === '/' + OUT) continue;
    files[rel] = crypto.createHash('sha1').update(fs.readFileSync(full)).digest('hex').slice(0, 16);
  }
}
walk(ROOT);

const v = crypto.createHash('sha1').update(JSON.stringify(files)).digest('hex').slice(0, 12);
fs.writeFileSync(OUT, JSON.stringify({ v, count: Object.keys(files).length, files }) + '\n');
console.log('manifest: v=' + v + ' · ' + Object.keys(files).length + ' ملف');

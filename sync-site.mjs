/* يزامن الدومين من site.mjs إلى الأماكن اللي مش بتستوردها (assets/app.js و _template.html) */
import fs from 'fs';
import { SITE } from './site.mjs';

const DOMAINS = /https:\/\/nabd-allugha\.(surge\.sh|netlify\.app|pages\.dev|web\.app|firebaseapp\.com)/g;

let a = fs.readFileSync('assets/app.js', 'utf8');
const before = a;
a = a.replace(/var SITE = '[^']*';/, "var SITE = '" + SITE + "';");
if (a !== before) fs.writeFileSync('assets/app.js', a);

let t = fs.readFileSync('_template.html', 'utf8');
const t0 = t;
t = t.replace(DOMAINS, SITE);
if (t !== t0) fs.writeFileSync('_template.html', t);

console.log('sync-site: ' + SITE);

#!/bin/sh
set -e
node sync-site.mjs
for f in data listen reviews quiz sound cert progress app games; do
  [ -f "assets/$f.js" ] && npx --yes esbuild "assets/$f.js" --minify --charset=utf8 --outfile="assets/$f.min.js" >/dev/null 2>&1
done
[ -f assets/style.css ] && npx --yes esbuild assets/style.css --minify --charset=utf8 --outfile=assets/style.min.css >/dev/null 2>&1
node split-data.mjs
node build-search.mjs
for f in assets/data-core.js assets/d/p1.js assets/d/p2.js assets/d/p3.js assets/d/p4.js assets/d/p5.js assets/d/p6.js; do [ -f "$f" ] && npx --yes esbuild "$f" --minify --charset=utf8 --outfile="${f%.js}.min.js" >/dev/null 2>&1; done
node check-textlen.mjs
node check-fragments-a0b2d87e.mjs
node check-dupes.mjs
node check-approved.mjs
# حارس شرائح الأذكار: صف أول ٣ (الصباح/المساء/النوم) + صف تاني ٢ (التوفيق/الامتحان)
if ! grep -q ".atabs .atab{flex:0 0 calc((100% - 20px)/3);min-width:0}" assets/style.css || ! grep -q ".atabs .atab:nth-child(4),.atabs .atab:nth-child(5){flex:0 0 calc((100% - 20px)/3)}" assets/style.css; then
  echo "✗ قاعدة شرائح الأذكار (صفين) مش موجودة في assets/style.css — البناء اتوقف"; exit 1
fi
rm -rf games listen   # صفحات الألعاب/الاستماع بتتولّد من جديد — من غير مسح بتفضل نسخ قديمة
node build-seo.mjs
node precache.mjs
node gen-manifest.mjs
cp index.html 200.html
echo "✅ البناء تم (الفحص + الصفحات + 200.html + الملفات المضغوطة)"
# قناة التحديث: المانيفست يتولّد بعد البناء عشان البصمات تطابق الملفات المنشورة
node .github/ota-prepare.mjs --min-apk 14
# مزامنة التطبيق بتقرا /content-manifest.json — وكان بيحوي ٢٦٧٠ ملف (فوق ٥ ميجا)،
# والمزامنة عند التطبيق كل-أو-لا-شيء، فكانت عمرها ما بتخلص والجهاز يفضل على النسخة القديمة.
# فبقى نفس قائمة /ota/ المختارة (الواجهة + بنوك الأسئلة) = مزامنة بتنتهي في ثواني.
node -e "
const fs=require('fs'),crypto=require('crypto');
const o=JSON.parse(fs.readFileSync('ota/manifest.json','utf8'));
try{fs.copyFileSync('content-manifest.json','content-manifest.full.json')}catch(e){}
const files=Object.assign({},o.files);
/* صفحات الدروس والصفوف: التطبيق بيخدمها من نسخته المحفوظة (المدمج في الـAPK) —
   ولو مش في المزامنة، الدرس بيفضل بنسخة الـAPK القديمة حتى لو باقي الموقع اتحدّث. */
let n=0;
for(const g of ['p1','p2','p3','p4','p5','p6']){
  const gp=g+'/index.html';
  if(fs.existsSync(gp)){ files['/'+gp]=crypto.createHash('sha1').update(fs.readFileSync(gp)).digest('hex').slice(0,16); n++; }
  const ld=g+'/lesson';
  if(!fs.existsSync(ld)) continue;
  for(const d of fs.readdirSync(ld)){
    const f=ld+'/'+d+'/index.html';
    if(!fs.existsSync(f)) continue;
    files['/'+f]=crypto.createHash('sha1').update(fs.readFileSync(f)).digest('hex').slice(0,16); n++;
  }
}
const v='sync-'+crypto.createHash('sha1').update(Object.keys(files).sort().map(k=>k+':'+files[k]).join('\n')).digest('hex').slice(0,12);
fs.writeFileSync('content-manifest.json',JSON.stringify({v,count:Object.keys(files).length,files})+String.fromCharCode(10));
console.log('app-sync manifest = '+v+' · '+Object.keys(files).length+' ملف (منهم '+n+' صفحة درس/صف)');
"

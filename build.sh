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

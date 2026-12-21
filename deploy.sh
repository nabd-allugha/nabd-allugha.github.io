#!/bin/sh
# بناء + نشر نبض اللغة العربية على نيتفلاي — مصدر واحد واستثناءات ثابتة
set -e
SITE="${NETLIFY_SITE_ID:-d17790b2-c242-4af7-b51e-68a3403ce265}"
cd "$(dirname "$0")"
./build.sh || true                       # بيرجّع 1 على شبه-التكرار، مش خطأ
node build-seo.mjs
cp index.html 200.html
STAGE=$(mktemp -d)
rsync -a \
  --exclude .git --exclude .surge --exclude node_modules \
  --exclude _work --exclude tmp --exclude shots \
  --exclude 'shot-*.html' --exclude 'tblcheck*.html' \
  --exclude 'build*.sh' --exclude 'build*.mjs' \
  --exclude _test.html --exclude compare-cert.html --exclude cert-preview.html \
  --exclude firebase.json --exclude CNAME \
  --exclude MIGRATION.md --exclude deploy.sh --exclude seo --exclude 'shot-*.html' \
  ./ "$STAGE"/
npx --yes netlify-cli deploy --prod --dir="$STAGE" --site="$SITE"
echo "STAGE=$STAGE"

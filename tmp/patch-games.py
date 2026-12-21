import io, sys

p = 'assets/games.js'
s = io.open(p, encoding='utf-8').read()
orig = s

TYPES_ANCHOR = "    { id: 'cause', name: 'الحدث ونتيجته', fam: 'write', icon: 'scale', goal: 'ربط الفكرة بنتيجتها في النصّ', stages: 'إعدادي' }\n  ];"
assert s.count(TYPES_ANCHOR) == 1, 'types anchor'
NEW_TYPES = (
    "    { id: 'cause', name: 'الحدث ونتيجته', fam: 'write', icon: 'scale', goal: 'ربط الفكرة بنتيجتها في النصّ', stages: 'إعدادي' },\n"
    "    { id: 'blgpick', name: 'البلاغة: نوع الصورة', fam: 'balagha', icon: 'target', goal: 'يميّز التشبيه والتعبير المجازي في عبارات من الدروس', stages: 'إعدادي' },\n"
    "    { id: 'blgsort', name: 'البلاغة: تشبيه ولا مجاز؟', fam: 'balagha', icon: 'grid', goal: 'يصنّف الصورة البلاغية في بابها', stages: 'إعدادي' },\n"
    "    { id: 'blgmatch', name: 'البلاغة: صورة ومعناها', fam: 'balagha', icon: 'link', goal: 'يربط الصورة البلاغية بما توحي به', stages: 'إعدادي' }\n"
    "  ];"
)
s = s.replace(TYPES_ANCHOR, NEW_TYPES)

assert s.count("  var PENDING = { cause: 1 };") == 1, 'pending'
s = s.replace("  var PENDING = { cause: 1 };", "  var PENDING = {};")

# build Q for the new types inside gameData branch
Q_ANCHOR = "      if (tid === 'sort') Q = (gd.items || []).map(function (it) { return { q: it[0], a: gd.buckets[it[1]], why: it[2] }; });"
assert s.count(Q_ANCHOR) == 1, 'q anchor'
Q_ADD = Q_ANCHOR + (
    "\n      if (tid === 'cause' || tid === 'blgmatch') Q = (gd.pairs || []).map(function (p) { return { q: p[0], a: p[1], why: p[2] || '' }; });"
    "\n      if (tid === 'blgsort') Q = (gd.items || []).map(function (it) { return { q: it[0], a: gd.buckets[it[1]], why: it[2] || '' }; });"
    "\n      if (tid === 'blgpick') Q = (gd.items || []).map(function (it) { return { q: it.q, opts: it.o, a: it.a, why: it.w || '' }; });"
)
s = s.replace(Q_ANCHOR, Q_ADD)

# prompt wording in drawChoose
P_ANCHOR = "      stage.innerHTML = '<p class=\"gq2\">' + (tid === 'spell' ? 'اختار الكلمة اللي معناها: ' + esc(q.q) : 'اختار اللي يوصّل لـ: ' + esc(q.q)) + '</p><div class=\"gopts\">' +"
assert s.count(P_ANCHOR) == 1, 'prompt anchor'
P_NEW = ("      var ask = 'اختار اللي يوصّل لـ: ';\n"
         "      if (tid === 'spell') ask = 'اختار الكلمة اللي معناها: ';\n"
         "      else if (tid === 'cause') ask = 'الحدث ده نتيجته إيه؟ ';\n"
         "      else if (tid === 'blgmatch') ask = 'الصورة دي توحي بإيه؟ ';\n"
         "      else if (tid === 'blgsort') ask = 'صنّف الصورة: ';\n"
         "      stage.innerHTML = '<p class=\"gq2\">' + ask + esc(q.q) + '</p><div class=\"gopts\">' +")
s = s.replace(P_ANCHOR, P_NEW)

# dispatch
D_ANCHOR = "    else if (tid === 'match' || tid === 'memory' || tid === 'speed' || tid === 'sort') drawChoose();"
assert s.count(D_ANCHOR) == 1, 'dispatch anchor'
D_NEW = D_ANCHOR + ("\n    else if (tid === 'cause' || tid === 'blgmatch' || tid === 'blgsort') drawChoose();"
                    "\n    else if (tid === 'blgpick') drawMcq();")
s = s.replace(D_ANCHOR, D_NEW)

assert s != orig
io.open(p, 'w', encoding='utf-8').write(s)
print('patched games.js')

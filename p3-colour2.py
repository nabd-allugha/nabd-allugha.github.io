#!/usr/bin/env python3
# p3: تلوين «ما تحته خطّ» في نصوص الأقسام (كلمة كلمة، مطابقة كلمة كاملة، مرة واحدة بس)
import json, re, sys

DRY = '--dry' in sys.argv
PATH = '/downloads/nabd-site/assets/data.js'
s = open(PATH, encoding='utf-8').read()
i = s.index('window.NABD=')
data, end = json.JSONDecoder().raw_decode(s[i + len('window.NABD='):])
head, tail = s[:i + len('window.NABD=')], s[i + len('window.NABD=') + end:]
g = [x for x in data['grades'] if x['id'] == 'p3'][0]

TASH = re.compile(r'[\u064B-\u0652\u0670\u0640]')
AR = re.compile(r'[\u0621-\u064A]')

def norm_map(text):
    out, idx = [], []
    for pos, ch in enumerate(text):
        if TASH.match(ch):
            continue
        c = ch
        if c in 'أإآٱ':
            c = 'ا'
        elif c == 'ى':
            c = 'ي'
        elif c == 'ة':
            c = 'ه'
        out.append(c)
        idx.append(pos)
    return ''.join(out), idx

def whole_hits(text, target):
    nt, idx = norm_map(text)
    ntg = norm_map(target)[0]
    res, k = [], nt.find(ntg)
    while k >= 0:
        b = nt[k - 1] if k > 0 else ' '
        a = nt[k + len(ntg)] if k + len(ntg) < len(nt) else ' '
        if not AR.match(b) and not AR.match(a):
            res.append((idx[k], idx[k + len(ntg) - 1] + 1))
        k = nt.find(ntg, k + 1)
    return res

def L(n):
    k = 0
    for u in g['units']:
        for l in u['lessons']:
            k += 1
            if k == n:
                return l
    raise SystemExit('no lesson %d' % n)

# (درس, قسم, [كلمات من الإجابة])
JOBS = [
    (2, 12, ['صاحب', 'المحب', 'المواقف', 'القادر']),
    (2, 13, ['صاحب', 'المحب', 'المواقف', 'القادر']),
    (3, 17, ['فلا يستغني عمن يستشيرهم من خلصائه في بعض أمره', 'البيئة', 'المحافظ', 'فعله']),
    (3, 18, ['فلا يستغني عمن يستشيرهم من خلصائه في بعض أمره', 'البيئة', 'المحافظ', 'فعله']),
    (6, 13, ['مبدع', 'مبني', 'المجتهد', 'معارف', 'المستقبل']),
    (7, 14, ['محب', 'فهما', 'قادرا', 'منظم']),
    (11, 23, ['توفير مصادر ري دائمة', 'مجتمع', 'قوي']),
]

report = []
for (n, si, words) in JOBS:
    sec = L(n)['content']['sections'][si]
    paras = sec.get('paras')
    if not paras:
        report.append((n, si, 'NO PARAS', 0))
        continue
    blob = '\n'.join(paras)
    spans = []
    for w in words:
        hs = whole_hits(blob, w)
        if len(hs) == 1:
            spans.append(hs[0])
        else:
            report.append((n, si, 'SKIP %s (hits=%d)' % (w, len(hs)), 0))
    if not spans:
        continue
    spans.sort(reverse=True)
    for (st, en) in spans:
        blob = blob[:st] + '##' + blob[st:en] + '##' + blob[en:]
    sec['paras'] = blob.split('\n')
    # صياغة السؤال
    for f in sec.get('free', []):
        q = f.get('q', '')
        nq = q
        if 'ما تحته خط' in nq:
            nq = nq.replace('ما تحته خطّ', 'العبارة الملوّنة').replace('ما تحته خط', 'العبارة الملوّنة')
        if 'أعرِبْ ما تحته خطّ' in q or 'أعرب ما تحته خط' in q:
            nq = nq.replace('العبارة الملوّنة', 'الكلمات الملوّنة')
        if nq != q:
            f['q'] = nq
    report.append((n, si, 'COLORED %d' % len(spans), len(spans)))

for r in report:
    print(r)
if not DRY:
    open(PATH, 'w', encoding='utf-8').write(head + json.dumps(data, ensure_ascii=False, separators=(',', ':')) + tail)
    print('written')

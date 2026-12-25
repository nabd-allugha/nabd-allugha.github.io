#!/usr/bin/env python3
# p3: تلوين «ما تحته خطّ» جوّه نصوص الأقسام، بالكلمات اللي في الإجابات.
# وضع التجربة: --dry لطباعة الخطة بس.
import json, re, sys

DRY = '--dry' in sys.argv
PATH = '/downloads/nabd-site/assets/data.js'
s = open(PATH, encoding='utf-8').read()
i = s.index('window.NABD=')
data, end = json.JSONDecoder().raw_decode(s[i + len('window.NABD='):])
head, tail = s[:i + len('window.NABD=')], s[i + len('window.NABD=') + end:]
g = [x for x in data['grades'] if x['id'] == 'p3'][0]

TASH = re.compile(r'[\u064B-\u0652\u0670\u0640]')
def norm(t):
    t = TASH.sub('', t or '')
    return re.sub(r'[أإآٱ]', 'ا', t).replace('ى', 'ي').replace('ة', 'ه')

def find_in(text, target):
    """يرجّع النسخة الأصلية من target زي ما هي في النص (بمقارنة مطبَّعة) أو None"""
    nt, ng = norm(text), norm(target)
    k = nt.find(ng)
    if k < 0:
        return None
    # مطابقة المواضع بين المطبَّع والأصل
    idx = []
    for pos, ch in enumerate(text):
        if TASH.match(ch):
            continue
        idx.append(pos)
    if len(idx) != len(nt):
        return None
    start = idx[k]
    stop = idx[k + len(ng) - 1] + 1
    return text[start:stop]

items = []   # (lesson_no, sec_idx, kind, free_idx, targets)
n = 0
for u in g['units']:
    for l in u['lessons']:
        n += 1
        for si, sec in enumerate((l.get('content') or {}).get('sections', [])):
            for fi, f in enumerate(sec.get('free', [])):
                q = f.get('q', '')
                nq = norm(q)
                if 'تحته خط' not in nq and 'تحتها خط' not in nq and 'تحتهما خط' not in nq:
                    continue
                a = str(f.get('a', ''))
                kind = 'irab' if ('اعرب' in nq or 'اعراب' in nq) else 'alaqa'
                targets = []
                if kind == 'irab':
                    # الكلمات في الإجابة قبل النقطتين
                    for part in re.split(r'[·•]|,\s', a):
                        m = re.match(r'\s*[«"]?([^\s:«»"]+)', part.strip())
                        if m:
                            w = m.group(1).strip('«»"')
                            if w and len(norm(w)) > 2 and norm(w) not in ('اجابه', 'مؤكده', 'الملون'):
                                targets.append(w)
                else:
                    for m in re.finditer(r'«([^»]{3,120})»', a):
                        targets.append(m.group(1))
                items.append((n, si, kind, fi, targets, sec))

print('items:', len(items))
plan = []
for (n, si, kind, fi, targets, sec) in items:
    texts = list(sec.get('paras') or []) + list(sec.get('list') or [])
    if not texts:
        plan.append((n, si, fi, kind, 'NO TEXT', targets))
        continue
    blob = '\n'.join(texts)
    hits, miss = [], []
    for t in targets:
        got = find_in(blob, t)
        (hits if got else miss).append(got or t)
    plan.append((n, si, fi, kind, hits, miss))

for p in plan:
    print(p[0], 'sec[%d]' % p[1], 'free[%d]' % p[2], p[3], '| hits:', p[4], '| miss:', p[5])

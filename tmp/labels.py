# -*- coding: utf-8 -*-
import io, json, re

P = 'assets/data.js'
src = io.open(P, encoding='utf-8').read()
head, body = src.split('=', 1)
body = body.strip()
d = json.loads(body[:-1])

WHITELIST = set([
    'الفكرة العامة', 'الفكرة', 'البطل', 'الموقف', 'القرار', 'النتيجة', 'الدرس المستفاد',
    'النشأة', 'العمل الفدائي', 'الشجاعة', 'بعد النكسة', 'بعد النصر', 'الفكرة الرئيسة',
    'الشخصيات', 'الزمان', 'المكان', 'الحدث', 'العقدة', 'الحل', 'الهدف', 'المقدمة',
    'الموضوع', 'الخاتمة', 'الرأي', 'الدليل', 'السبب', 'الأثر', 'النتائج', 'القيم',
])

SKIP_H = ('الشرح', 'النحو', 'الإملاء', 'التعبير', 'تدريبات')
CAND = re.compile(r'^(?:\*\*)?([\u0621-\u064A][\u0621-\u064A\s]{0,24}?)\s*[:：](?:\*\*)?\s+(?=\S)')

# pass 1: collect candidates
cands = {}
targets = []
for g in d['grades']:
    for ui, u in enumerate(g.get('units') or []):
        for li, l in enumerate(u.get('lessons') or []):
            c = l.get('content') or {}
            for si, s in enumerate(c.get('sections') or []):
                h = s.get('h') or ''
                if not ('ملخص' in h or 'شرح' in h):
                    continue
                if any(h.startswith(k) for k in SKIP_H):
                    continue
                for pi, p in enumerate(s.get('paras') or []):
                    targets.append((s, pi))
                    t = p.strip()
                    if '@@' in t or '«' in t:
                        continue
                    m = CAND.match(t)
                    if not m:
                        continue
                    lab = m.group(1).strip()
                    if len(lab.split()) > 3:
                        continue
                    cands[lab] = cands.get(lab, 0) + 1

keep = {k for k, n in cands.items() if n >= 3 or k in WHITELIST}
print('kept labels:', sorted(keep))
print('rejected:', sorted(set(cands) - keep))

changed = []
for s, pi in targets:
    p = s['paras'][pi]
    t = p.strip()
    if '@@' in t or '«' in t:
        continue
    m = CAND.match(t)
    if not m:
        continue
    lab = m.group(1).strip()
    if lab not in keep:
        continue
    rest = t[m.end():]
    if len(rest) < 20:
        continue
    s['paras'][pi] = '@@' + lab + '@@ ' + rest
    changed.append(lab)

print('paragraphs changed:', len(changed))
out = head + '=' + json.dumps(d, ensure_ascii=False, indent=1) + ';\n'
io.open(P, 'w', encoding='utf-8').write(out)

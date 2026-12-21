# -*- coding: utf-8 -*-
"""Inject جماليات sections + blgmatch + cause games into data.js from a JSON spec.

spec: {"p4": {"0": {"blg": [[quote, comment], ...], "cause": [[event, result], ...]}, ...}}
Existing non-empty جماليات sections are preserved; games of the same type are replaced.
"""
import io, json, sys, re

P = '/downloads/nabd-site/assets/data.js'
spec = json.load(io.open(sys.argv[1], encoding='utf-8'))
s = io.open(P, encoding='utf-8').read()
head, body = s.split('=', 1)
d = json.loads(body.strip()[:-1])

SEC = 'الجماليات في النصّ'
stats = []
for g in d['grades']:
    gid = g['id']
    if gid not in spec:
        continue
    idx = 0
    for u in g['units']:
        for l in u['lessons']:
            key = str(idx)
            if key in spec[gid]:
                sp = spec[gid][key]
                c = l.setdefault('content', {})
                secs = c.setdefault('sections', [])
                blg = sp.get('blg') or []
                cau = sp.get('cause') or []
                if blg:
                    paras = ['«%s»: %s' % (q, a) for q, a in blg]
                    tgt = None
                    for s2 in secs:
                        if re.search('جمال', s2.get('h', '')):
                            tgt = s2
                            break
                    if tgt is None:
                        secs.append({'h': SEC, 'paras': paras})
                    elif not tgt.get('paras'):
                        tgt['paras'] = paras
                games = c.setdefault('games', [])
                if blg:
                    games = [x for x in games if x.get('type') != 'blgmatch']
                    games.append({'type': 'blgmatch',
                                  'title': 'لعبة البلاغة: صورة من الدرس ومعناها',
                                  'pairs': [[q, a] for q, a in blg]})
                rel = sp.get('rel') or []
                if rel:
                    games = [x for x in games if x.get('type') != 'rel']
                    games.append({'type': 'rel',
                                  'title': 'لعبة العلاقات بين الجمل',
                                  'items': rel})
                if cau:
                    games = [x for x in games if x.get('type') != 'cause']
                    games.append({'type': 'cause',
                                  'title': 'الحدث ونتيجته في الدرس',
                                  'pairs': [[q, a] for q, a in cau]})
                c['games'] = games
                stats.append('%s:%s %s blg=%d cause=%d rel=%d' % (gid, key, l.get('title', '')[:24], len(blg), len(cau), len(rel)))
            idx += 1

io.open(P, 'w', encoding='utf-8').write(head + '=' + json.dumps(d, ensure_ascii=False, indent=1) + ';\n')
print('\n'.join(stats) if stats else 'nothing injected')

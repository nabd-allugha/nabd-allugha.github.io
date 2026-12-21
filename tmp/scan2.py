# -*- coding: utf-8 -*-
import io,json
s=io.open('assets/data.js',encoding='utf-8').read()
d=json.loads(s.split('=',1)[1].strip()[:-1])
tot=0; per={}
for g in d['grades']:
    for u in g['units']:
        for l in u['lessons']:
            c=l.get('content') or {}
            for si,sec in enumerate(c.get('sections') or []):
                blob=json.dumps(sec,ensure_ascii=False)
                if '………' in blob or '.....' in blob:
                    tot+=1
                    print(f"{g['id']:4} {l['title'][:26]:28} s{si:2} {sec['h'][:34]}")
                    per[g['id']]=per.get(g['id'],0)+1
print('TOTAL',tot,per)

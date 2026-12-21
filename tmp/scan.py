# -*- coding: utf-8 -*-
import io,json
s=io.open('assets/data.js',encoding='utf-8').read()
d=json.loads(s.split('=',1)[1].strip()[:-1])
for g in d['grades']:
    for u in g['units']:
        for li,l in enumerate(u['lessons']):
            c=l.get('content') or {}
            for si,sec in enumerate(c.get('sections') or []):
                t=sec.get('table'); lst=sec.get('list')
                if t and len(t)>4:
                    print(f"{g['id']} {l['title'][:28]:30} s{si} TABLE rows={len(t)} h={sec['h'][:40]} first={t[1][:2] if len(t)>1 else ''}")
                if lst and len(lst)>5:
                    print(f"{g['id']} {l['title'][:28]:30} s{si} LIST n={len(lst)} h={sec['h'][:40]} first={lst[0][:40]}")

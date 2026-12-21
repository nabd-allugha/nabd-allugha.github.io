# -*- coding: utf-8 -*-
import io,json
s=io.open('assets/data.js',encoding='utf-8').read()
d=json.loads(s.split('=',1)[1].strip()[:-1])
tot_sec=0; free_sec=0; dot_sec=0
for g in d['grades']:
    for u in g['units']:
        for l in u['lessons']:
            c=l.get('content') or {}
            fs=0; ds=0
            for sec in c.get('sections') or []:
                tot_sec+=1
                if 'free' in sec and sec['free']:
                    fs+=1
                    if '………' in json.dumps(sec['free'],ensure_ascii=False): ds+=1
            free_sec+=fs; dot_sec+=ds
            if fs: print(f"{g['id']} {l['title'][:30]:32} secs={len(c.get('sections') or [])} free={fs} dots={ds}")
print('TOTAL sections',tot_sec,'free',free_sec,'free-with-dots',dot_sec)

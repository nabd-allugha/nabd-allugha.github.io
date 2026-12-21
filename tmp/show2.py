# -*- coding: utf-8 -*-
import io,json
s=io.open('assets/data.js',encoding='utf-8').read()
d=json.loads(s.split('=',1)[1].strip()[:-1])
def walk(x,path=''):
    if isinstance(x,str):
        if '………' in x: yield path,x
    elif isinstance(x,list):
        for i,v in enumerate(x): yield from walk(v,f'{path}[{i}]')
    elif isinstance(x,dict):
        for k,v in x.items(): yield from walk(v,f'{path}.{k}')
skip={('حرفتك بين يديك',4),('حرفتك بين يديك',7),('حرفتك بين يديك',9),('حرفتك بين يديك',10),('مستقبل مصر في الزراعة',4),('مستقبل مصر في الزراعة',11),('مستقبل مصر في الزراعة',13),('اصنع بيدك مجدك',11)}
for g in d['grades']:
    for u in g['units']:
        for l in u['lessons']:
            c=l.get('content') or {}
            for si,sec in enumerate(c.get('sections') or []):
                hits=list(walk(sec))
                if not hits: continue
                if (l['title'],si) in skip: continue
                print('='*8,g['id'],l['title'],si,sec['h'],'| hits',len(hits))
                print('   keys:',sorted(set(p.split('[')[0] for p,_ in hits))[:6])
                print('   sample:',hits[0][1][:120].replace('\n',' / '))

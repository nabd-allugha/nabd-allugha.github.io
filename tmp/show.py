# -*- coding: utf-8 -*-
import io,json
s=io.open('assets/data.js',encoding='utf-8').read()
d=json.loads(s.split('=',1)[1].strip()[:-1])
want={'بطولات مصرية','شباب اليوم.. صناع الغد','اصنع قرارك','سرّ القوّة والنجاح'}
for g in d['grades']:
    for u in g['units']:
        for l in u['lessons']:
            c=l.get('content') or {}
            for si,sec in enumerate(c.get('sections') or []):
                blob=json.dumps(sec,ensure_ascii=False)
                if '………' in blob:
                    print('='*10,g['id'],l['title'],si,sec['h'])
                    for p in (sec.get('paras') or [])[:4]: print('  P:',p[:160])
                    for x in (sec.get('list') or [])[:6]: print('  L:',x[:160])
                    for r in (sec.get('table') or [])[:8]: print('  T:',[str(c2)[:100] for c2 in r])
                    for e in (sec.get('exercises') or [])[:4]: print('  E:',str(e)[:160])

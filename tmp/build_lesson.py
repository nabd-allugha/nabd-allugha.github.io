# -*- coding: utf-8 -*-
"""Build one lesson: python3 tmp/build_lesson.py <gid> <index> <spec.json>"""
import io,json,sys
gid,idx,spec_path=sys.argv[1],int(sys.argv[2]),sys.argv[3]
spec=json.load(io.open(spec_path,encoding='utf-8'))
P='assets/data.js'
s=io.open(P,encoding='utf-8').read(); head,body=s.split('=',1)
d=json.loads(body.strip()[:-1])
target=None; i=0
for g in d['grades']:
    if g['id']!=gid: continue
    for u in g['units']:
        for l in u['lessons']:
            if i==idx: target=l
            i+=1
assert target is not None, 'lesson not found'
c=target.setdefault('content',{})
c['type']=spec.get('type',c.get('type','نصّ قراءة'))
c['goals']=spec.get('goals') or c.get('goals') or []
c['sections']=spec['sections']
c['games']=spec.get('games') or []
io.open(P,'w',encoding='utf-8').write(head+'='+json.dumps(d,ensure_ascii=False,indent=1)+';\n')
# quiz
Q='assets/quiz.js'
qs=io.open(Q,encoding='utf-8').read(); qh,qb=qs.split('=',1)
q=json.loads(qb.strip()[:-1])
ex=[e for s2 in spec['sections'] for e in (s2.get('exercises') or [])]
q[gid+':'+str(idx)]=ex
io.open(Q,'w',encoding='utf-8').write(qh+'='+json.dumps(q,ensure_ascii=False,indent=1)+';\n')
print('built',gid,idx,target['title'],'| sections',len(spec['sections']),'| quiz',len(ex),'| games',len(c['games']))

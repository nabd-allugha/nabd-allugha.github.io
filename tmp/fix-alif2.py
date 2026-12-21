# -*- coding: utf-8 -*-
import io, json
P='assets/data.js'
s=io.open(P,encoding='utf-8').read()
head,body=s.split('=',1)
d=json.loads(body.strip()[:-1])
G={g['id']:g for g in d['grades']}
secs=G['p3']['units'][0]['lessons'][1]['content']['sections']
for x in secs:
    if x['h'].startswith('الشرح: الألف'): x['h']='الشرح: الألف اللينة'
    if x['h'].startswith('أمثلة سريعة'):
        x['h']='أمثلة سريعة'
        x['table']=[
         ["الكلمة","الحيلة ← الكتابة"],
         ["عَصَا","عَصَوَان ← أصلها واو ← تُكتب ا"],
         ["فَتَى","فَتَيَان ← أصلها ياء ← تُكتب ى"],
         ["مُسْتَشْفَى","فوق ثلاثية وقبل الألف ساكن ← ى"]
        ]
io.open(P,'w',encoding='utf-8').write(head+'='+json.dumps(d,ensure_ascii=False,indent=1)+';\n')
print('ok')

#!/usr/bin/env python3
# رابعة: تلوين الكلمة المستهدفة في ٤ بنود «تحته خط» + صياغة «الكلمة/الكلمتان الملوّنة»
import json

PATH = '/downloads/nabd-site/assets/data.js'
s = open(PATH, encoding='utf-8').read()
i = s.index('window.NABD=')
data, end = json.JSONDecoder().raw_decode(s[i + len('window.NABD='):])
head, tail = s[:i + len('window.NABD=')], s[i + len('window.NABD=') + end:]
g = [x for x in data['grades'] if x['id'] == 'p4'][0]

def L(n):
    k = 0
    for u in g['units']:
        for l in u['lessons']:
            k += 1
            if k == n:
                return l
    raise SystemExit('no lesson %d' % n)

def rep(item, field, old, new):
    v = item[field]
    assert v.count(old) == 1, ('count=%d %r' % (v.count(old), old[:50]))
    item[field] = v.replace(old, new)

n = 0

# ١) L2 — نوع الكلمة التي تحتها خط
f = L(2)['content']['sections'][10]['free'][5]
rep(f, 'q', 'الْإِصْرَار يُمَكِّنُنَا من تَحْقِيق الْأَهْدَاف.', 'الْإِصْرَار ##يُمَكِّنُنَا## من تَحْقِيق الْأَهْدَاف.')
rep(f, 'q', '(حَدِّد نَوْع الْكَلِمَة الَّتِي تَحْتَهَا خَطّ)', '(حَدِّدْ نَوْعَ الْكَلِمَةِ الْمُلَوَّنَةِ)')
n += 1

# ٢) L7 — علامة إعراب الكلمة
f = L(7)['content']['sections'][8]['free'][1]
rep(f, 'q', '«العَامِلُ مَاهِرٌ» — أَضَعُ عَلَامَةَ إِعْرَابِ الكَلِمَةِ الَّتِي تَحْتَهَا خَطٌّ.',
    '«العَامِلُ ##مَاهِرٌ##» — أَضَعُ عَلَامَةَ إِعْرَابِ الكَلِمَةِ الْمُلَوَّنَةِ.')
n += 1

# ٣) L10 — تصويب ما تحته خط
f = L(10)['content']['sections'][8]['free'][1]
rep(f, 'q', 'أُصَوِّبُ مَا تَحْتَهُ خَطٌّ فِي الجُمْلَةِ: «العَامِلَانِ مُتَعَاوِنٌ».',
    'أُصَوِّبُ الْكَلِمَةَ الْمُلَوَّنَةَ فِي الجُمْلَةِ: «العَامِلَانِ ##مُتَعَاوِنٌ##».')
n += 1

# ٤) L10 — المثنّى (تمرين)
e = L(10)['content']['sections'][8]['exercises'][9]
rep(e, 'q', '«الْحَدِيقَتَانِ مُزْهِرَتَانِ» — مَا تَحْتَهُ خَطٍّ:',
    '«##الْحَدِيقَتَانِ## ##مُزْهَرَتَانِ##» — الْكَلِمَتَانِ الْمُلَوَّنَتَانِ:')
n += 1

open(PATH, 'w', encoding='utf-8').write(head + json.dumps(data, ensure_ascii=False, separators=(',', ':')) + tail)
print('items updated:', n)

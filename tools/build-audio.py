#!/usr/bin/env python3
"""Build business-math/audio manifests + chapter pages. usage: build-audio.py SEGDIR [ready-file]"""
import json,re,sys,os,glob
seg=sys.argv[1]; ready=set(open(sys.argv[2]).read().split()) if len(sys.argv)>2 and os.path.exists(sys.argv[2]) else set()
BASE='https://ipjdzvnoomdbfkyxtett.supabase.co/storage/v1/object/public/audio/audio/business-math'
out='business-math/audio'
names={'c1':('1','الفصل الأول'),'c2':('2','الفصل الثاني'),'c4':('4','الفصل الرابع'),'c5':('5','الفصل الخامس'),'c6':('6','الفصل السادس')}
def kind(t):
    if t.startswith('الإجابة النموذجية'): return 'سؤال مقالي'
    if t.startswith('الإجابة: صح') or t.startswith('الإجابة: خطأ'): return 'صح أو خطأ'
    return 'سؤال'
chs=[]
for c,(n,label) in names.items():
    items=[]
    for f in sorted(glob.glob(f'{seg}/bu-{c}-*.txt')):
        i=os.path.basename(f)[:-4]; t=open(f,encoding='utf-8').read().strip()
        m=re.search(r'الشرح:\s*(.*)',t,re.S); body=(m.group(1) if m else t)
        title=re.sub(r'\s+',' ',body)[:70]
        items.append({'id':i,'n':int(i.split('-')[2]),'kind':kind(t),'title':title,'text':t,'url':f'{BASE}/ch{n}/{i}.mp3','ready':i in ready})
    json.dump({'chapter':n,'label':label,'count':len(items),'segments':items},open(f'{out}/manifest-ch{n}.json','w'),ensure_ascii=False,separators=(',',':'))
    chs.append((n,label,len(items)))
tpl=open('tools/audio-page.tpl.html',encoding='utf-8').read()
nav=''.join(f'<a href="ch{n}.html" data-n="{n}">{l}</a>' for n,l,_ in chs)
for n,l,k in chs:
    open(f'{out}/ch{n}.html','w',encoding='utf-8').write(tpl.replace('{{N}}',n).replace('{{LABEL}}',l).replace('{{NAV}}',nav))
json.dump([{'chapter':n,'label':l,'count':k} for n,l,k in chs],open(f'{out}/index.json','w'),ensure_ascii=False)
print(chs)

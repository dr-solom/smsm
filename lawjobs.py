import json,re,sys

GREEK={'β':'بيتا','μ':'ميو','Σ':'سيجما','Δ':'دلتا','π':'باي','α':'ألفا','σ':'سيجما','λ':'لامدا','θ':'ثيتا','Ω':'أوميجا','≤':' أصغر من أو يساوي ','≥':' أكبر من أو يساوي ','≠':' لا يساوي ','√':' جذر ','∞':' ما لا نهاية ','′':"'"}
SUB={'₀':'0','₁':'1','₂':'2','₃':'3','₄':'4','₅':'5','₆':'6','₇':'7','₈':'8','₉':'9'}

def norm(s):
    s=str(s)
    for k,v in SUB.items(): s=s.replace(k,' '+v)
    for k,v in GREEK.items(): s=s.replace(k,v)
    s=s.replace('²',' تربيع ').replace('³',' تكعيب ')
    s=s.replace('·',' في ').replace('×',' في ').replace('*',' في ')
    s=s.replace('÷',' على ').replace('/',' على ')
    s=s.replace('−',' ناقص ').replace('–',' ناقص ')
    s=s.replace('+',' زائد ')
    s=s.replace('=',' يساوي ')
    s=s.replace('%',' بالميه ')
    s=s.replace('<',' أصغر من ').replace('>',' أكبر من ')
    s=s.replace('(',' ').replace(')',' ').replace('[',' ').replace(']',' ').replace('{',' ').replace('}',' ')
    s=s.replace('"',' ').replace('«',' ').replace('»',' ')
    s=s.replace('_',' ').replace('⇒',' يعني ').replace('→',' يعني ').replace('←',' ')
    s=re.sub(r'(?<=\d)\s*-\s*(?=\d)',' ناقص ',s)
    s=s.replace('-',' ')
    s=re.sub(r'[ \t]+',' ',s)
    s=re.sub(r'\s+([،.:])',r'\1',s)
    s=re.sub(r'\.{2,}','.',s)
    s=re.sub(r'،\s*،','،',s)
    return s.strip()

def build(book):
    d=json.load(open(f'{book}/study-audio/laws.json'))
    rows=[]
    for ch in sorted(d,key=lambda c:int(c[2:])):
        for e in d[ch]:
            def t(x):
                x=norm(x)
                return x.rstrip('.، ').strip()
            f=t(' وكمان '.join(e['f']))
            sym=t('، '.join(f"{s[0]} يعني {s[1]}" for s in e['sym']))
            use=t(e['use'])
            q=t(e['ex']['q']); work=t('، '.join(e['ex']['work'])); a=t(e['ex']['a'])
            txt=f"القانون: {f} . الرموز: {sym}. امتى تستخدمه: {use}. مثال: {q}. الخطوات: {work}. النتيجة: {a}."
            txt=re.sub(r'\s+',' ',txt)
            txt=re.sub(r'([؟!])\s*\.', r'\1', txt)
            txt=re.sub(r'\.\s*\.', '.', txt)
            rows.append((e['id']+'-law','law',txt))
    return rows

if __name__=='__main__':
    for book in sys.argv[1:]:
        rows=build(book)
        p=f'/downloads/smsm-{book}-laws-jobs.tsv'
        with open(p,'w') as fh:
            for r in rows: fh.write('\t'.join(r)+'\n')
        print(book, len(rows), p)
        bad=[r for r in rows if re.search(r'[=÷×−+\[\]()<>]', r[2])]
        print('  leftover math chars in', len(bad), 'rows')
        for b in bad[:2]: print('   !', b[0], b[2][:200])

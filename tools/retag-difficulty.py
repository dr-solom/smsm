#!/usr/bin/env python3
"""Retag question difficulty (q.d) by content signals instead of question type.

Previously every tf was d=1, mcq d=2, essay d=3, so picking "easy" yielded
only true/false, "medium" only MCQ and essay was always hard. This script
scores each question from its text/options/model answer and rewrites d in
every shard, then recomputes dcounts in each book's index.json.

Heuristic (documented honestly in the commit message):
  shared hard signals : negation/exception phrasing, "أي مما يلي/كل ما سبق",
                        calculation (digits/formulas), compare/analyze verbs
  tf   : base easy; subtle swap (why mentions العكس/وليس), figures or long
         compound statements -> medium; double negation -> hard
  mcq  : base medium; direct definition recall with distinct options -> easy;
         "كل ما سبق" option, similar distractors, scenario length, calc -> hard
  essay: define/list verbs or short model answer -> easy; explain -> medium;
         compare/analyze/justify or long structured model answer -> hard
"""
import json, glob, os, re, sys

BANKS = os.path.join(os.path.dirname(__file__), '..', 'banks')

NEG = ['ليس ', 'ليست ', 'ليسوا ', 'لا يُعد', 'لا تُعد', 'لا يعد ', 'لا تعد ',
       'لا تعتبر', 'لا تُعتبر', 'ما عدا', 'عدا ', 'كل ما يلي عدا', 'باستثناء',
       'غير صحيح', 'غير صحيحة', 'خطأ في', 'لا ينطبق']
ANY_OF = ['أي مما يلي', 'أي مما سبق', 'أيٌّ مما يلي', 'أي مما يأتي', 'كل ما سبق',
          'جميع ما سبق', 'كل ما تقدم', 'كل الإجابات']
COMPARE = ['قارن', 'الفرق بين', 'وضّح الفرق', 'وضح الفرق', 'فرّق بين', 'فرق بين',
           'ميّز بين', 'ميز بين']
ANALYZE = ['حلّل', 'حلل', 'ناقش', 'علّل', 'علل ', 'فسّر', 'فسر ', 'اشرح بالتفصيل',
           'وضّح بالتفصيل', 'وضح بالتفصيل', 'بأمثلة', 'طبّق', 'طبق ',
           'أوجد ', 'احسب', 'استنتج', 'قيّم', 'قيم ', 'اشرح']
RECALL = ['عرّف', 'عرف ', 'ما هو ', 'ما هي ', 'ما المقصود', 'اذكر', 'عدّد', 'عدد ',
          'ماذا يقصد', 'ما تعريف', 'من هو', 'من هي']

def has_any(t, pats):
    return any(p in t for p in pats)

def has_calc(t):
    # digits doing math work, not a lone chapter/point reference
    return bool(re.search(r'\d+\s*[%×x+\-*/=]\s*\d|\d+\s*(جنيه|وحدة|%)', t)) or ('=' in t and re.search(r'\d', t))

HARD_CALC = ['∞', 'ما لا نهاية', '÷', '√', 'الجذر', '^', 'عندما x ≥', 'عندما x ≤',
             'مشترطة', 'مجموع متمم']

def calc_hard(t):
    # limits at infinity, rational/factoring forms, roots, piecewise are the
    # genuinely hard ones; plain polynomial evaluation is routine work
    return has_any(t, HARD_CALC)

def opt_similarity(opts):
    # distractors that share long common prefixes are harder to tell apart
    if not opts or len(opts) < 2:
        return False
    opts = [o for o in opts if o]
    mx = 0
    for i in range(len(opts)):
        for j in range(i + 1, len(opts)):
            a, b = opts[i], opts[j]
            k = 0
            while k < min(len(a), len(b)) and a[k] == b[k]:
                k += 1
            mx = max(mx, k)
    return mx >= 12

def tag(q):
    k = q.get('k')
    t = q.get('q') or ''
    why = q.get('why') or ''
    opts = [o for o in (q.get('o') or []) if o]
    neg = has_any(t, NEG)
    anyof = has_any(t, ANY_OF)
    calc = has_calc(t) or (k == 'mcq' and sum(1 for o in opts if re.search(r'\d', o)) >= 3)

    if k == 'tf':
        score = 1
        subtle = ('العكس' in why) or ('وليس' in why) or ('الصحيح' in why and a_is_false(q))
        if subtle or re.search(r'\d', t) or len(t) > 120:
            score = 2
        if neg and a_is_false(q):
            score = 3 if (t.count('لا') + t.count('ليس')) >= 2 else 2
        if len(t) > 190:
            score = max(score, 2)
        return score

    if k == 'mcq':
        score = 2
        direct = has_any(t, RECALL) or t.rstrip().endswith(('هو:', 'هي:', 'هو', 'هي')) or len(t) < 55
        if direct and not neg and not anyof and not calc and not opt_similarity(opts):
            score = 1
        if neg or anyof or has_any(t, COMPARE + ANALYZE) or opt_similarity(opts) or (calc and calc_hard(t)):
            score = 3
        elif calc:
            score = max(score, 2)
        if len(t) > 170:
            score = max(score, 3 if (neg or (calc and calc_hard(t))) else 2)
        return score

    if k == 'essay':
        model = q.get('model') or ''
        score = 2
        if has_any(t, RECALL) and not has_any(t, COMPARE + ANALYZE):
            score = 1
        if has_any(t, COMPARE + ANALYZE) or (calc and calc_hard(t)):
            score = 3
        elif calc:
            score = max(score, 2)
        if len(model) > 700 or model.count('\n') >= 6:
            score = max(score, 3)
        elif len(model) > 350:
            score = max(score, 2)
        return score

    return q.get('d') or 2

def a_is_false(q):
    opts = q.get('o') or []
    a = q.get('a')
    if a is None or a >= len(opts):
        return False
    return 'خطأ' in (opts[a] or '') or 'غلط' in (opts[a] or '')

def main():
    books = [d for d in sorted(os.listdir(BANKS)) if os.path.isdir(os.path.join(BANKS, d))]
    grand = {}
    for book in books:
        bdir = os.path.join(BANKS, book)
        idx_path = os.path.join(bdir, 'index.json')
        if not os.path.exists(idx_path):
            continue
        idx = json.load(open(idx_path, encoding='utf-8'))
        dist = {}
        for ch in idx.get('chapters', []):
            shard = ch.get('shard')
            if not shard:
                continue
            sp = os.path.join(bdir, shard)
            if not os.path.exists(sp):
                continue
            data = json.load(open(sp, encoding='utf-8'))
            dc = {'1': {'tf': 0, 'mcq': 0, 'essay': 0},
                  '2': {'tf': 0, 'mcq': 0, 'essay': 0},
                  '3': {'tf': 0, 'mcq': 0, 'essay': 0}}
            changed = 0
            for q in data.get('questions', []):
                nd = tag(q)
                if nd != q.get('d'):
                    changed += 1
                q['d'] = nd
                dc[str(nd)][q['k']] = dc[str(nd)].get(q['k'], 0) + 1
                dist[(q['k'], nd)] = dist.get((q['k'], nd), 0) + 1
            if changed:
                with open(sp, 'w', encoding='utf-8') as f:
                    json.dump(data, f, ensure_ascii=False, separators=(',', ':'))
            ch['dcounts'] = dc
        with open(idx_path, 'w', encoding='utf-8') as f:
            json.dump(idx, f, ensure_ascii=False, separators=(',', ':'))
        grand[book] = dist
        print(f"== {book}")
        for (k, d), n in sorted(dist.items()):
            print(f"  {k:5} d={d}: {n}")
    return 0

if __name__ == '__main__':
    sys.exit(main())

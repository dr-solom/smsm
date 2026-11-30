import fs from 'fs';
const book = process.argv[2] || 'business-math';
const enrichPath = `banks-src/${book}/enrich.json`;
const enrich = JSON.parse(fs.readFileSync(enrichPath, 'utf8'));
const paras = JSON.parse(fs.readFileSync(`banks-src/${book}/paras.json`, 'utf8'));
const src = JSON.parse(fs.readFileSync(`banks-src/${book}/source.json`, 'utf8'));

// clear every previously auto-matched quote; keep nothing that is not re-earned below
for (const k of Object.keys(enrich)) { delete enrich[k].src; delete enrich[k].srcWeak; }

const AR = /[\u064B-\u0652\u0670\u0640]/g;
const norm = (s) => String(s || '').replace(AR, '').replace(/[أإآٱ]/g, 'ا').replace(/ى/g, 'ي').replace(/ة/g, 'ه')
  .replace(/[٠-٩]/g, d => String('٠١٢٣٤٥٦٧٨٩'.indexOf(d)));
const STOP = new Set(('من في ما لا الى علي عن مع هذا هذه ذلك هو هي هم ان او ثم قد كان تكون عند عندما حيث بين بعد قبل كل ايضا كما لكن بل حتي اي يوجد توجد ليس ليست التي الذي الذين وهو وهي به بها له لها فيه فيها عليه عليها الي ده دي ايه ازاي لماذا كيف هل نعم ولا وكان انه فان وان كانت سوف تم يتم غير دون الا فقط جدا اكثر اقل كذلك هناك هنا').split(/\s+/).map(norm));
const toks = (s) => norm(s).split(/[^\w\u0600-\u06FF]+/).filter(w => w && w.length > 2 && !STOP.has(w));

// concept -> {test on question, pick on sentence}
const CONCEPTS = [
  { id: 'leastSquares', test: /المربعات الصغرى/, pick: /المربعات الصغرى|m̂|تقدير الميل/ },
  { id: 'stdErr', test: /الخطأ المعياري/, pick: /الخطأ المعياري/ },
  { id: 'regression', test: /ŷ|الانحدار/, pick: /ŷ|الانحدار|التنبؤ/ },
  { id: 'distance', test: /المسافة بين/, pick: /المسافة/ },
  { id: 'cramer', test: /كرامر/, pick: /كرامر/ },
  { id: 'minor', test: /المحددة الصغرى|المرافق/, pick: /الصغرى|المرافق/ },
  { id: 'area', test: /مساحة المثلث/, pick: /مساحة|المساحة/ },
  { id: 'detProps', test: /ضربنا كل عناصر صف|بدّلنا صفين|تبديل صفين/, pick: /صف|المحددة/ },
  { id: 'detSign', test: /إشارة العنصر/, pick: /الإشارة|إشارة/ },
  { id: 'detZero', test: /تساوي صفر/, pick: /صفر/ },
  { id: 'det3', test: /الرتبة الثالثة|الصفوف \(|الصف الأول/, pick: /فك|المحددة/ },
  { id: 'det2', test: /قيمة المحددة|المحددة \|/, pick: /المحددة|a × d|ad/ },
  { id: 'elasticity', test: /مرونة/, pick: /المرونة/ },
  { id: 'secondDeriv', test: /المشتقة الثانية/, pick: /المشتقة الثانية|الثانية/ },
  { id: 'productRule', test: /\)\(/, pick: /الضرب|ضرب/ },
  { id: 'quotientRule', test: /÷/, pick: /القسمة|قسمة/ },
  { id: 'maxmin', test: /تعظّم|تعظم|تدنّي|تدني/, pick: /تعظيم|تدني|الدنيا|العظمي/ },
  { id: 'marginal', test: /الحدية|الحدي/, pick: /الحدية|الحدي/ },
  { id: 'derivative', test: /مشتقة|المشتقة|f'/, pick: /المشتقة|مشتقة/ },
  { id: 'infSum', test: /اللانهائية/, pick: /اللانهائية|لانهائي/ },
  { id: 'geoSum', test: /مجموع.*الهندسية|الهندسية.*مجموع/, pick: /المجموع|مجموع/ },
  { id: 'arithSum', test: /مجموع/, pick: /المجموع|مجموع/ },
  { id: 'index', test: /ترتيب الحد/, pick: /الحد النوني|الترتيب|الحد/ },
  { id: 'geoTerm', test: /الهندسية/, pick: /الحد النوني|الأساس|الهندسية/ },
  { id: 'arithTerm', test: /العددية/, pick: /الحد النوني|الأساس|العددية/ },
  { id: 'depreciation', test: /القسط الثابت|تُستهلك|الاستهلاك/, pick: /القسط|الاستهلاك/ },
  { id: 'growth', test: /عدد سكان|ينمو/, pick: /النمو|ينمو/ },
  { id: 'breakeven', test: /التعادل/, pick: /التعادل/ },
  { id: 'equilibrium', test: /التوازن/, pick: /التوازن|العرض|الطلب/ },
  { id: 'profit', test: /الربح/, pick: /الربح/ },
  { id: 'revenue', test: /الإيراد/, pick: /الإيراد/ },
  { id: 'totalCost', test: /التكلفة الكلية|التكاليف الثابتة|تكلفتها الثابتة|تكاليف ثابتة/, pick: /التكلفة|التكاليف/ },
  { id: 'costFn', test: /دالة التكلفة/, pick: /دالة التكلفة|التكلفة/ },
  { id: 'lineEq', test: /معادلة الخط المستقيم المار/, pick: /معادلة الخط|نقطتين/ },
  { id: 'intercept', test: /عندما x = 0|الجزء المقطوع/, pick: /المقطوع|الثابت/ },
  { id: 'slope', test: /ميل/, pick: /الميل/ },
];

const chapterSentences = {};
for (const c of paras.chapters) {
  const all = [];
  for (const p of c.paragraphs || []) {
    for (const s of String(p).split(/(?<=[.!?؟])\s+|\n+/).map(x => x.trim())) {
      if (s.length < 20 || s.length > 300) continue;
      if (toks(s).length < 3) continue;
      all.push(s);
    }
  }
  chapterSentences[c.n] = all;
}

const nrm = (s) => String(s || '').replace(/[\u064B-\u065F\u0640]/g, '').replace(/[إأآا]/g, 'ا').replace(/ى/g, 'ي').replace(/ة/g, 'ه').replace(/\s+/g, ' ').trim();
const seenKeys = new Set(); const seqByCh = new Map();
for (const q of src.questions) {
  const chN = Number(q.ch) || 0;
  if (!src.chapters.some(c => c.n === chN)) continue;
  const key = nrm(q.q);
  if (seenKeys.has(key)) continue;
  seenKeys.add(key);
  const seq = (seqByCh.get(chN) || 0) + 1; seqByCh.set(chN, seq);
  q.id = `${book.slice(0,2)}-c${chN}-${String(seq).padStart(4, '0')}`;
}

let filled = 0, none = 0;
const byConcept = {};
for (const q of src.questions) {
  if (!q.id) continue;
  const e = enrich[q.id] || {};
  const qt = new Set(toks(q.q));
  const sents = chapterSentences[q.ch] || [];
  let chosen = null;
  for (const c of CONCEPTS) {
    if (!c.test.test(q.q)) continue;
    let best = null, bestScore = 0;
    for (const s of sents) {
      if (!c.pick.test(s)) continue;
      const st = new Set(toks(s));
      let sc = 0;
      for (const t of qt) if (st.has(t)) sc++;
      sc = sc / Math.sqrt(1 + st.size / 10);
      if (sc > bestScore) { bestScore = sc; best = s; }
    }
    if (best) { chosen = { s: best, c: c.id }; break; }
  }
  if (chosen) { e.src = chosen.s; enrich[q.id] = e; filled++; byConcept[chosen.c] = (byConcept[chosen.c] || 0) + 1; }
  else none++;
}
fs.writeFileSync(enrichPath, JSON.stringify(enrich, null, 1), 'utf8');
console.log(JSON.stringify({ book, filled, none, byConcept }));

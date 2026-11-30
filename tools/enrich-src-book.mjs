import fs from 'fs';
const book = process.argv[2] || 'business-math';
const bookPath = process.argv[3] || '/tmp/bm-book3.txt';
const THRESH = Number(process.argv[4] || 0.34);
const enrichPath = `banks-src/${book}/enrich.json`;
const enrich = JSON.parse(fs.readFileSync(enrichPath, 'utf8'));
const src = JSON.parse(fs.readFileSync(`banks-src/${book}/source.json`, 'utf8'));
const raw = fs.readFileSync(bookPath, 'utf8');

// page-marked text: [[p<idx>|<printed>]] then lines
const sents = [];
let page = '', printed = '';
for (const line of raw.split('\n')) {
  const m = line.match(/^\[\[p(\d+)\|([^\]]*)\]\]$/);
  if (m) { page = m[1]; printed = m[2] || m[1]; continue; }
  const t = line.trim();
  if (!t) continue;
  for (const part of t.split(/(?<=[.؟!])\s+/)) {
    const s = part.trim();
    if (s.length < 40 || s.length > 380) continue;
    if (!/[\u0621-\u064a]{6,}/.test(s)) continue;
    if (/طارق العرباني|راندا|هبة عرشي|رياضيات الأعمال|كلية التجارة|جامعة دمياط|شعبة المحاسبة/.test(s)) continue;
    sents.push({ s, page: printed });
  }
}
console.log('candidate sentences:', sents.length);

const nrm = (s) => String(s || '').replace(/[\u064B-\u065F\u0640]/g, '')
  .replace(/[إأآٱ]/g, 'ا').replace(/ى/g, 'ي').replace(/ة/g, 'ه')
  .replace(/[٠-٩]/g, d => String('٠١٢٣٤٥٦٧٨٩'.indexOf(d)))
  .replace(/\s+/g, ' ').trim();
const letters = (s) => s.replace(/[^\u0621-\u064A0-9]/g, '');
function bigrams(s) { const t = letters(s); const out = new Map(); for (let i = 0; i < t.length - 1; i++) { const g = t.slice(i, i + 2); out.set(g, (out.get(g) || 0) + 1); } return out; }
function dice(a, b) { let inter = 0, total = 0; for (const [g, c] of a) { total += c; const d = b.get(g); if (d) inter += Math.min(c, d); } for (const [, c] of b) total += c; return total ? (2 * inter) / total : 0; }



const CONCEPT_HINTS = [
  [/كرامر/, /كرامر/], [/المحدده الصغرى|المرافق/, /الصغرى|المرافق/], [/مساحه المثلث/, /مساحه/],
  [/الرتبه الثالثه|الصفوف \(|الصف الاول/, /فك|المحدده/], [/قيمه المحدده|المحدده \|/, /المحدده|محدد/],
  [/ضربنا كل عناصر صف|بدلنا صفين|تبديل صفين|صفين متساويين/, /صف|المحدده/], [/اشاره العنصر/, /اشاره/],
  [/المربعات الصغرى/, /المربعات الصغرى/], [/الخطا المعياري/, /الخطا المعياري/],
  [/ŷ|الانحدار/, /الانحدار|التنبؤ|المربعات/], [/المسافه بين/, /المسافه/],
  [/معادله الخط المستقيم المار/, /الخط المستقيم|الميل/], [/عندما x = 0|الجزء المقطوع/, /المقطوع|الثابت/],
  [/ميل/, /الميل/], [/داله التكلفه/, /داله التكلفه|التكلفه/], [/التعادل/, /التعادل/],
  [/التوازن/, /التوازن|العرض|الطلب/], [/الربح/, /الربح/], [/الايراد/, /الايراد/],
  [/التكلفه الكليه|التكاليف الثابته|تكلفتها الثابته|تكاليف ثابته|تكلفتها المتغيره|تكلفه متغيره/, /التكلفه|التكاليف/],
  [/اللانهائيه/, /لانهائي|اللانهائيه/], [/ترتيب الحد/, /الحد النوني|الترتيب/], [/مجموع/, /المجموع|مجموع/],
  [/هندسيه/, /الهندسيه|هندسي/], [/عدديه|متتابعه/, /العدديه|متتابعه|متواليه/],
  [/نهايه|النهايه|اتصال|قاعده/, /النهايه|نهايه|الاتصال/], [/المشتقه الثانيه/, /الثانيه|المشتقه/],
  [/تعظم|تدني/, /تعظيم|الدنيا|العظمى|تعظم/], [/÷/, /القسمه/], [/مرونه/, /المرونه/],
  [/الحديه|الحدي/, /الحديه|الحدي/], [/مشتقه|المشتقه|f'/, /المشتقه|مشتق/],
  [/القسط الثابت|تستهلك/, /الاستهلاك|القسط/], [/عدد سكان|ينمو/, /النمو|ينمو/],
];


// ---- IDF-weighted token cosine (rare terms dominate) ----
const STOP = new Set(['في','من','على','الى','إلى','عن','مع','هو','هي','هذا','هذه','ذلك','التي','الذي','التى','ان','أن','إن','كان','كانت','يكون','ما','لا','لم','قد','كل','بين','او','أو','و','ثم','اذا','إذا','عند','عندما','كما','حيث','لكن','بل','حتى','اي','أي','بعض','غير','بعد','قبل','حول','خلال','ضد','نحو','ايضا','أيضا','فان','فإن','ومن','وفي','علي','على']);
const norm = (s) => nrm(s).replace(/[^\u0621-\u064a0-9 ]/g,' ');
function toks(s){
  return norm(s).split(/\s+/).map(w=>{
    if(/^\d/.test(w)) return w.replace(/,/g,'');
    if(w.length>3 && w.startsWith('ال')) w=w.slice(2);
    if(w.length>3 && (w.startsWith('و')||w.startsWith('ب')||w.startsWith('ل')||w.startsWith('ك'))) w=w.slice(1);
    if(w.length>3 && w.endsWith('ها')) w=w.slice(0,-2);
    if(w.length>3 && w.endsWith('ه')) w=w.slice(0,-1);
    return w;
  }).filter(w=>w.length>2 && !STOP.has(w));
}
const df = new Map();
const sentToks = sents.map(o=>{ const t=toks(o.s); const uniq=new Set(t); for(const w of uniq) df.set(w,(df.get(w)||0)+1); return t; });
const N = sents.length;
const idf = (w)=> Math.log((N+1)/((df.get(w)||0)+1))+0.3;
function vec(t){ const m=new Map(); for(const w of t){ m.set(w,(m.get(w)||0)+1); } return m; }
const sentVec = sentToks.map(t=>{ const m=vec(t); let norm=0; for(const [w,c] of m){ const v=c*idf(w); m.set(w,v); norm+=v*v; } norm=Math.sqrt(norm)||1; for(const [w,v] of m) m.set(w,v/norm); return m; });
function cosine(a,b){ let s=0; for(const [w,v] of a){ const u=b.get(w); if(u) s+=v*u; } return s; }

const seenKeys = new Set(); const seqByCh = new Map();
for (const q of src.questions) {
  const chN = Number(q.ch) || 0;
  if (!src.chapters.some(c => c.n === chN)) continue;
  const key = nrm(q.q);
  if (seenKeys.has(key)) continue;
  seenKeys.add(key);
  const seq = (seqByCh.get(chN) || 0) + 1; seqByCh.set(chN, seq);
  q.id = `${book.slice(0, 2)}-c${chN}-${String(seq).padStart(4, '0')}`;
}

let filled = 0, none = 0; const scores = []; const samples = [];
for (const q of src.questions) {
  if (!q.id) continue;
  const e = enrich[q.id] || {};
  delete e.src; delete e.srcPage; delete e.srcScore; delete e.srcTerms;
  const qt = toks(q.q);
  const qm = vec(qt); let qn2 = 0;
  for (const [w, c] of qm) { const v = c * idf(w); qm.set(w, v); qn2 += v * v; }
  qn2 = Math.sqrt(qn2) || 1; for (const [w, v] of qm) qm.set(w, v / qn2);
  const qnums = new Set((nrm(q.q).match(/\d[\d,]*(?:\.\d+)?/g) || []).map(x => x.replace(/,/g, '')));
  const qrare = [...new Set(qt)].filter(w => idf(w) >= 1.2);
  let best = -1, bestScore = 0, bestOverlap = 0;
  for (let i = 0; i < sents.length; i++) {
    const overlap = qrare.filter(w => sentVec[i].has(w)).length;
    if (qrare.length >= 2 && overlap < 2) continue;
    let sc = cosine(qm, sentVec[i]);
    if (qnums.size) {
      const snums = new Set((nrm(sents[i].s).match(/\d[\d,]*(?:\.\d+)?/g) || []).map(x => x.replace(/,/g, '')));
      let hits = 0; for (const n of qnums) if (snums.has(n)) hits++;
      sc += 0.08 * Math.min(hits, 2);
    }
    if (sc > bestScore) { bestScore = sc; best = i; bestOverlap = overlap; }
  }
  if (best >= 0 && bestScore >= THRESH) {
    e.src = sents[best].s; e.srcPage = sents[best].page; e.srcScore = Math.round(bestScore * 100) / 100; e.srcTerms = bestOverlap;
    enrich[q.id] = e; filled++; scores.push(bestScore);
    if (samples.length < 500) samples.push({ id: q.id, sc: e.srcScore, ov: bestOverlap, q: nrm(q.q).slice(0, 100), s: e.src, p: e.srcPage });
  } else { enrich[q.id] = e; none++; }
}
scores.sort((a, b) => a - b);
fs.writeFileSync(enrichPath, JSON.stringify(enrich, null, 1), 'utf8');
fs.writeFileSync('/tmp/srcbook-samples.json', JSON.stringify(samples, null, 1), 'utf8');
console.log(JSON.stringify({ thresh: THRESH, filled, none, min: scores[0], median: scores[Math.floor(scores.length / 2)], max: scores[scores.length - 1] }));

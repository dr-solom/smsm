import fs from 'fs';
const book = process.argv[2] || 'business-math';
const bookPath = process.argv[3] || '/tmp/bm-book3.txt';
const TOPN = Number(process.argv[4] || 3);
const raw = fs.readFileSync(bookPath, 'utf8');
const sents = [];
let page = '';
for (const line of raw.split('\n')) {
  const m = line.match(/^\[\[p(\d+)\|([^\]]*)\]\]$/);
  if (m) { page = m[2] || m[1]; continue; }
  const t = line.trim();
  if (!t) continue;
  for (const part of t.split(/(?<=[.؟!])\s+/)) {
    const s = part.trim();
    if (s.length < 30 || s.length > 380) continue;
    if (!/[\u0621-\u064a]{6,}/.test(s)) continue;
    if (/طارق العرباني|راندا|هبة عرشي|رياضيات الأعمال|كلية التجارة|جامعة دمياط|شعبة المحاسبة/.test(s)) continue;
    sents.push({ s, page });
  }
}
const CONCEPTS = [
  ['المشتقة الثانية', /المشتقة الثانية/], ['التعظيم والتدني', /تعظّم|تعظم|تدنّي|تدني/],
  ['قاعدة الضرب', /\)\(/], ['قاعدة القسمة', /÷/], ['المرونة', /مرونة/],
  ['التكلفة/الإيراد الحدي', /الحدية|الحدي/], ['المجموع اللانهائي', /اللانهائية/],
  ['ترتيب الحد', /ترتيب الحد/], ['مجموع متوالية', /مجموع/], ['المتوالية الهندسية', /هندسية/],
  ['المتوالية العددية', /عددية|متتابعة/], ['النهايات', /نهاية|النهاية|اتصال|قاعدة/],
  ['المشتقة', /مشتقة|المشتقة|f'/], ['المربعات الصغرى', /المربعات الصغرى/],
  ['الخطأ المعياري', /الخطأ المعياري/], ['الانحدار والتنبؤ', /ŷ|الانحدار/],
  ['المسافة بين نقطتين', /المسافة بين/], ['معادلة الخط من نقطتين', /معادلة الخط المستقيم المار/],
  ['الجزء المقطوع', /عندما x = 0|الجزء المقطوع/], ['الميل', /ميل/], ['دالة التكلفة', /دالة التكلفة/],
  ['نقطة التعادل', /التعادل/], ['توازن العرض والطلب', /التوازن/], ['الربح والخسارة', /الربح/],
  ['الإيراد', /الإيراد/], ['التكلفة الكلية', /التكلفة الكلية|التكاليف الثابتة|تكلفتها الثابتة|تكاليف ثابتة|تكلفتها المتغيرة|تكلفة متغيرة/],
  ['قاعدة كرامر', /كرامر/], ['مساحة المثلث', /مساحة المثلث/], ['المحددة الصغرى والمرافق', /المحددة الصغرى|المرافق/],
  ['إشارة العناصر', /إشارة العنصر/], ['خواص المحددات', /ضربنا كل عناصر صف|بدّلنا صفين|تبديل صفين|صفين متساويين/],
  ['المحددات رتبة 3', /الرتبة الثالثة|الصفوف \(|الصف الأول/], ['المحددات رتبة 2', /قيمة المحددة|المحددة \|/],
  ['الاستهلاك', /القسط الثابت|تُستهلك/], ['النمو الهندسي', /عدد سكان|ينمو/],
];
// keyword sets per concept, from the concept name + question stems
const AR = /[\u064B-\u0652\u0670\u0640]/g;
const nrm = (s) => String(s || '').replace(AR, '').replace(/[أإآٱ]/g, 'ا').replace(/ى/g, 'ي').replace(/ة/g, 'ه').replace(/\s+/g, ' ').trim();
const STOP = new Set(['في','من','على','الى','إلى','عن','مع','هو','هي','هذا','هذه','التي','الذي','ان','أن','كان','ما','لا','كل','بين','او','أو','و','ثم','اذا','عند','عندما','كما','حيث','بل','اي','أي','بعض','غير','بعد','قبل']);
function toks(s){ return nrm(s).replace(/[^\u0621-\u064a0-9 ]/g,' ').split(/\s+/).map(w=>{ if(/^\d/.test(w))return w; if(w.length>3&&w.startsWith('ال'))w=w.slice(2); if(w.length>3&&(w.startsWith('و')||w.startsWith('ب')||w.startsWith('ل')))w=w.slice(1); if(w.length>3&&w.endsWith('ه'))w=w.slice(0,-1); return w;}).filter(w=>w.length>2&&!STOP.has(w)); }
const df=new Map(); const st=sents.map(o=>toks(o.s));
for(const t of st) for(const w of new Set(t)) df.set(w,(df.get(w)||0)+1);
const N=sents.length; const idf=w=>Math.log((N+1)/((df.get(w)||0)+1))+0.3;
function score(qt,i){ const sv=new Set(st[i]); let s=0, ov=0; for(const w of new Set(qt)){ if(sv.has(w)){ s+=idf(w); ov++; } } return [s/Math.sqrt(new Set(qt).size||1), ov]; }
const out={};
for(const [name,re] of CONCEPTS){
  const scored=sents.map((o,i)=>({i,sc:score(toks(name),i)[0],hit:re.test(o.s)})).filter(x=>x.hit);
  scored.sort((a,b)=>b.sc-a.sc);
  out[name]=scored.slice(0,TOPN).map(x=>({s:sents[x.i].s,page:sents[x.i].page,sc:Math.round(x.sc*100)/100}));
}
fs.writeFileSync('/tmp/quote-cands.json',JSON.stringify(out,null,1),'utf8');
for(const [k,v] of Object.entries(out)){ console.log('## '+k); v.forEach((x,i)=>console.log(`  ${i+1}. [p${x.page}] ${x.s.slice(0,230)}`)); }

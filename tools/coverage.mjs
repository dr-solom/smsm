import fs from 'fs';
const book = process.argv[2] || 'business-math';
const src = JSON.parse(fs.readFileSync(`banks-src/${book}/source.json`, 'utf8'));
const paras = JSON.parse(fs.readFileSync(`banks-src/${book}/paras.json`, 'utf8'));

const AR = /[\u064B-\u0652\u0670\u0640]/g;
const norm = (s) => String(s || '').replace(AR, '').replace(/[أإآٱ]/g, 'ا').replace(/ى/g, 'ي').replace(/ة/g, 'ه').replace(/\s+/g, ' ').trim();

const CONCEPTS = [
  ['المشتقة الثانية', /المشتقة الثانية/],
  ['التعظيم والتدني', /تعظّم|تعظم|تدنّي|تدني/],
  ['قاعدة الضرب', /\)\(/],
  ['قاعدة القسمة', /÷/],
  ['المرونة', /مرونة/],
  ['التكلفة/الإيراد الحدي', /الحدية|الحدي/],
  ['المجموع اللانهائي', /اللانهائية/],
  ['ترتيب الحد', /ترتيب الحد/],
  ['مجموع متوالية', /مجموع/],
  ['المتوالية الهندسية', /هندسية/],
  ['المتوالية العددية', /عددية|متتابعة/],
  ['النهايات', /نهاية|النهاية|اتصال|قاعدة/],
  ['المشتقة', /مشتقة|المشتقة|f'/],
  ['المربعات الصغرى', /المربعات الصغرى/],
  ['الخطأ المعياري', /الخطأ المعياري/],
  ['الانحدار والتنبؤ', /ŷ|الانحدار/],
  ['المسافة بين نقطتين', /المسافة بين/],
  ['معادلة الخط من نقطتين', /معادلة الخط المستقيم المار/],
  ['الجزء المقطوع', /عندما x = 0|الجزء المقطوع/],
  ['الميل', /ميل/],
  ['دالة التكلفة', /دالة التكلفة/],
  ['نقطة التعادل', /التعادل/],
  ['توازن العرض والطلب', /التوازن/],
  ['الربح والخسارة', /الربح/],
  ['الإيراد', /الإيراد/],
  ['التكلفة الكلية', /التكلفة الكلية|التكاليف الثابتة|تكلفتها الثابتة|تكاليف ثابتة|تكلفتها المتغيرة|تكلفة متغيرة/],
  ['قاعدة كرامر', /كرامر/],
  ['مساحة المثلث', /مساحة المثلث/],
  ['المحددة الصغرى والمرافق', /المحددة الصغرى|المرافق/],
  ['إشارة العناصر', /إشارة العنصر/],
  ['خواص المحددات', /ضربنا كل عناصر صف|بدّلنا صفين|تبديل صفين|صفين متساويين/],
  ['المحددات رتبة 3', /الرتبة الثالثة|الصفوف \(|الصف الأول/],
  ['المحددات رتبة 2', /قيمة المحددة|المحددة \|/],
  ['الاستهلاك', /القسط الثابت|تُستهلك/],
  ['النمو الهندسي', /عدد سكان|ينمو/],
];

const chapters = {};
for (const q of src.questions) {
  const ch = Number(q.ch) || 0;
  const c = chapters[ch] = chapters[ch] || { total: 0, tf: 0, mcq: 0, essay: 0, concepts: {}, unclassified: 0, seen: new Map(), dupes: 0 };
  c.total++; c[q.type] = (c[q.type] || 0) + 1;
  const key = norm(q.q);
  if (c.seen.has(key)) { c.dupes++; continue; }
  c.seen.set(key, 1);
  let hit = null;
  for (const [name, re] of CONCEPTS) if (re.test(q.q)) { hit = name; break; }
  if (hit) c.concepts[hit] = (c.concepts[hit] || 0) + 1;
  else { c.unclassified++; if (process.env.UNCL) console.log('UNCL ch' + ch, '|', q.type, '|', q.q.slice(0, 90)); }
}

const lines = [`# تقرير التغطية — ${book}`, ''];
let gaps = 0;
for (const ch of Object.keys(chapters).sort((a, b) => a - b)) {
  const c = chapters[ch];
  const info = paras.chapters.find(p => p.n === Number(ch)) || {};
  lines.push(`## الفصل ${ch} — ${info.label || ''} (${info.title || ''})`);
  lines.push(`إجمالي الأسئلة: ${c.total} (صح/خطأ ${c.tf}، اختيار ${c.mcq}، مقالي ${c.essay}) — مكرر: ${c.dupes} — بدون تصنيف: ${c.unclassified}`);
  const entries = Object.entries(c.concepts).sort((a, b) => b[1] - a[1]);
  for (const [k, v] of entries) lines.push(`- ${k}: ${v}`);
  const missing = CONCEPTS.map(x => x[0]).filter(n => !c.concepts[n] && (info.topics || []).some(t => norm(t).includes(norm(n).slice(0, 6)) || norm(n).includes(norm(t).slice(0, 6))));
  if (missing.length) { lines.push(`- **مفاهيم في منهج الفصل بدون أسئلة:** ${missing.join('، ')}`); gaps += missing.length; }
  lines.push('');
}
fs.writeFileSync(`/tmp/coverage-${book}.md`, lines.join('\n'), 'utf8');
console.log(lines.join('\n'));
console.log('concept gaps:', gaps);

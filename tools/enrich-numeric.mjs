import fs from 'fs';
const book = process.argv[2] || 'business-math';
const only = process.argv[3] || '';
const enrichPath = `banks-src/${book}/enrich.json`;
const enrich = fs.existsSync(enrichPath) ? JSON.parse(fs.readFileSync(enrichPath, 'utf8')) : {};
const num = (s) => {
  if (s == null) return null;
  const t = String(s).replace(/[,٬\s]/g, '').replace(/[٠-٩]/g, d => '٠١٢٣٤٥٦٧٨٩'.indexOf(d)).replace(/جنيه|نسمة|سنة|حدا|حدًا|حد/g, '').trim();
  if (/^-?\d+(\.\d+)?$/.test(t)) return Number(t);
  const m = t.match(/^(-?\d+(?:\.\d+)?)\s*\/\s*(\d+(?:\.\d+)?)$/);
  if (m) return Number(m[1]) / Number(m[2]);
  return null;
};
const fmt = (x) => (Math.abs(x - Math.round(x)) < 1e-9 ? String(Math.round(x)) : String(Math.round(x * 1000) / 1000));
const ar = (s) => (s || '').replace(/[٠-٩]/g, d => '٠١٢٣٤٥٦٧٨٩'.indexOf(d)).replace(/[−–]/g, '-');

// returns array of {v, why} candidate mistakes for a question, or null if unknown pattern
function pattern(q) {
  const t = ar(q.q);
  const N = '(-?[\\d,]+(?:\\.\\d+)?(?:/\\d+)?)';
  const geo = /هندس/.test(t);
  let m;
  if (!geo && (m = t.match(new RegExp('حدها الأول\\s*' + N + '\\s*وأساسها\\s*' + N + '[\\s\\S]{0,40}?الحد رقم\\s*' + N)))) {
    const a = num(m[1]), d = num(m[2]), n = num(m[3]), v = a + (n - 1) * d;
    return { correct: v, cands: [
      { v: a + n * d, why: 'حسبت n × الأساس من غير ما تنقص 1 من n' },
      { v: a + (n - 1), why: 'نسيت تضرب (n − 1) في الأساس' },
      { v: d * (n - 1), why: 'نسيت تجمع الحد الأول' },
      { v: a + (n + 1) * d, why: 'زودت 1 في (n − 1)' },
      { v: a + (n - 1) * d + d, why: 'زوّدت أساس زيادة' },
      { v: a + (n - 1) * d - d, why: 'نقصت أساس زيادة' },
      { v: a * (n - 1) + d, why: 'ضربت الحد الأول في (n − 1) بدل الأساس' },
      { v: a - (n - 1) * d, why: 'طرحت بدل ما تجمع' },
      { v: a + (n - 2) * d, why: 'نقصت 1 زيادة في (n − 1)' },
    ], rule: 'الحد النوني = الحد الأول + (n − 1) × الأساس' };
  }
  if (!geo && (m = t.match(new RegExp('الحد رقم\\s*' + N + '\\s*في المتوالية العددية[\\s\\S]{0,60}?حدها الأول\\s*' + N + '\\s*وأساسها\\s*' + N)))) {
    const n = num(m[1]), a = num(m[2]), d = num(m[3]), v = a + (n - 1) * d;
    return { correct: v, cands: [
      { v: a + n * d, why: 'حسبت n × الأساس من غير ما تنقص 1 من n' },
      { v: a + (n - 1), why: 'نسيت تضرب (n − 1) في الأساس' },
      { v: d * (n - 1), why: 'نسيت تجمع الحد الأول' },
      { v: a + (n + 1) * d, why: 'زودت 1 في (n − 1)' },
      { v: a + (n - 1) * d + d, why: 'زوّدت أساس زيادة' },
      { v: a + (n - 1) * d - d, why: 'نقصت أساس زيادة' },
      { v: a * (n - 1) + d, why: 'ضربت الحد الأول في (n − 1) بدل الأساس' },
      { v: a + (n - 2) * d, why: 'نقصت 1 زيادة في (n − 1)' },
    ], rule: 'الحد النوني = الحد الأول + (n − 1) × الأساس' };
  }
  if (geo && !/مجموع/.test(t) && (m = t.match(new RegExp('حدها الأول\\s*' + N + '\\s*وأساسها\\s*' + N + '[\\s\\S]{0,40}?الحد رقم\\s*' + N)))) {
    const a = num(m[1]), r = num(m[2]), n = num(m[3]), v = a * Math.pow(r, n - 1);
    return { correct: v, cands: [
      { v: a * Math.pow(r, n), why: 'استخدمت الأساس^n بدل الأساس^(n−1)' },
      { v: Math.pow(r, n - 1), why: 'نسيت تضرب في الحد الأول' },
      { v: a * Math.pow(r, n - 2), why: 'نقصت أس زيادة' },
      { v: a * (n - 1) * r, why: 'ضربت في (n − 1) بدل ما ترفع الأساس للأس' },
      { v: a + (n - 1) * r, why: 'استخدمت صيغة المتوالية العددية بدل الهندسية' },
      { v: v + 1, why: 'قريبة من الناتج لكن بزيادة 1' },
      { v: v - 1, why: 'قريبة من الناتج لكن بنقص 1' },
    ], rule: 'الحد النوني = الحد الأول × الأساس^(n − 1)' };
  }
  if (geo && /مجموع/ && /لانهائي/.test(t) && (m = t.match(new RegExp('حدها الأول\\s*' + N + '\\s*وأساسها\\s*' + N)))) {
    const a = num(m[1]), r = num(m[2]), v = a / (1 - r);
    return { correct: v, cands: [
      { v: a * (1 - r), why: 'ضربت في (1 − الأساس) بدل ما تقسم عليه' },
      { v: a / (1 + r), why: 'جمعت في المقام بدل ما تطرح' },
      { v: a, why: 'ده الحد الأول بس مش المجموع' },
      { v: a / r, why: 'قسمت على الأساس بدل (1 − الأساس)' },
    ], rule: 'المجموع = الحد الأول ÷ (1 − الأساس) لأن |الأساس| < 1' };
  }
  if (geo && /مجموع/ && (m = t.match(new RegExp('مجموع أول\\s*' + N + '\\s*حد[\\s\\S]{0,60}?من المتوالية الهندسية[\\s\\S]{0,40}?حدها الأول\\s*' + N + '\\s*وأساسها\\s*' + N)))) {
    const n = num(m[1]), a = num(m[2]), r = num(m[3]);
    const v = a * (Math.pow(r, n) - 1) / (r - 1);
    return { correct: v, cands: [
      { v: a * Math.pow(r, n), why: 'ده الحد الأخير بس مش المجموع' },
      { v: Math.pow(r, n) - 1, why: 'نسيت تضرب في الحد الأول وتقسم على (الأساس − 1)' },
      { v: a * (Math.pow(r, n) - 1), why: 'نسيت تقسم على (الأساس − 1)' },
      { v: a * (Math.pow(r, n + 1) - 1) / (r - 1), why: 'استخدمت الأساس^(n+1) بدل الأساس^n' },
      { v: a * n * r, why: 'حسبتها كأنها متوالية عددية' },
      { v: v * 2, why: 'ضربت في 2 زيادة' },
      { v: a * (Math.pow(r, n) - 1) / r, why: 'قسمت على الأساس بدل (الأساس − 1)' },
    ], rule: 'المجموع = الحد الأول × (الأساس^n − 1) ÷ (الأساس − 1)' };
  }
  if (!geo && /مجموع/ && (m = t.match(new RegExp('مجموع أول\\s*' + N + '\\s*حد[\\s\\S]{0,60}?من المتوالية العددية[\\s\\S]{0,40}?حدها الأول\\s*' + N + '\\s*وأساسها\\s*' + N)))) {
    const n = num(m[1]), a = num(m[2]), d = num(m[3]);
    const last = a + (n - 1) * d, v = (n / 2) * (a + last);
    return { correct: v, cands: [
      { v: n * (a + last), why: 'نسيت تقسم على 2' },
      { v: v + last, why: 'زوّدت الحد الأخير زيادة' },
      { v: last, why: 'ده الحد الأخير بس مش المجموع' },
      { v: n * a, why: 'ضربت عدد الحدود في الحد الأول بس' },
      { v: (n / 2) * (2 * a + n * d), why: 'استخدمت n بدل (n − 1) في صيغة المجموع' },
      { v: v / 2, why: 'قسمت على 2 مرتين' },
      { v: v * 2, why: 'ضربت في 2 زيادة' },
      { v: (n / 2) * (a + last) - last, why: 'نقصت الحد الأخير' },
    ], rule: 'المجموع = (n ÷ 2) × (الحد الأول + الحد الأخير)' };
  }
  if (!geo && (m = t.match(new RegExp('في المتوالية\\s*' + N + '\\s*[،,]\\s*' + N + '[\\s\\S]{0,60}?ترتيب الحد الذي قيمته\\s*' + N)))) {
    const a = num(m[1]), b = num(m[2]), val = num(m[3]), d = b - a, v = (val - a) / d + 1;
    return { correct: v, cands: [
      { v: v - 1, why: 'نسيت تجمع 1 في آخر الخطوة' },
      { v: v + 1, why: 'زودت 1 زيادة' },
      { v: (val - a) / d, why: 'ده (n − 1) مش n' },
      { v: val, why: 'ده قيمة الحد نفسها مش ترتيبه' },
      { v: d, why: 'ده الأساس مش الترتيب' },
    ], rule: 'الترتيب = (القيمة − الحد الأول) ÷ الأساس + 1' };
  }
  if ((m = t.match(new RegExp('آلة قيمتها\\s*' + N + '\\s*جنيه[\\s\\S]{0,80}?على\\s*' + N + '\\s*سنوات[\\s\\S]{0,60}?بداية السنة\\s*' + N)))) {
    const cost = num(m[1]), years = num(m[2]), k = num(m[3]), dep = cost / years, v = cost - (k - 1) * dep;
    return { correct: v, cands: [
      { v: cost - k * dep, why: 'خصمت استهلاك k سنة بدل (k − 1)' },
      { v: (k - 1) * dep, why: 'ده مجمع الاستهلاك مش القيمة الدفترية' },
      { v: cost, why: 'ده السعر الأصلي قبل أي استهلاك' },
      { v: dep, why: 'ده الاستهلاك السنوي مش القيمة' },
      { v: v + 1, why: 'قريبة من الناتج لكن بزيادة 1' },
    ], rule: 'القيمة في بداية السنة k = التكلفة − (k − 1) × الاستهلاك السنوي' };
  }
  if ((m = t.match(new RegExp('عدد سكان مدينة\\s*' + N + '\\s*نسمة[\\s\\S]{0,80}?بمعدل\\s*' + N + '\\s*%[\\s\\S]{0,80}?بعد\\s*' + N + '\\s*سنوات')))) {
    const K = num(m[1]), r = num(m[2]) / 100, n = num(m[3]), v = Math.round(K * Math.pow(1 + r, n));
    return { correct: v, cands: [
      { v: Math.round(K * Math.pow(1 + r, n + 1)), why: 'استخدمت سنة زيادة' },
      { v: Math.round(K * Math.pow(1 + r, n - 1)), why: 'نقصت سنة' },
      { v: Math.round(K * (1 + r * n)), why: 'حسبت النمو خطي بدل ما ترفع للأس' },
      { v: K, why: 'ده العدد الحالي قبل النمو' },
      { v: Math.round(K * (1 + r * (n + 1))), why: 'حسبت النمو خطي وكمان سنة زيادة' },
    ], rule: 'العدد بعد n سنة = K × (1 + r)^n' };
  }
  return null;
}
let filled = 0, skipped = 0;
for (const file of fs.readdirSync(`banks/${book}`)) {
  if (!/^ch\d+\.json$/.test(file)) continue;
  if (only && file !== only) continue;
  const shard = JSON.parse(fs.readFileSync(`banks/${book}/${file}`, 'utf8'));
  for (const q of shard.questions) {
    if (q.k !== 'mcq' || !q.o) continue;
    const e = enrich[q.id] || {};
    if (e.wrong && e.wrong.some(Boolean)) continue;
    const p = pattern(q);
    if (!p) { skipped++; continue; }
    const correctNum = num(q.o[q.a]);
    if (correctNum == null || Math.abs(correctNum - p.correct) > Math.max(0.02, Math.abs(p.correct) * 0.005)) { skipped++; continue; }
    const wrong = q.o.map((opt, i) => {
      if (i === q.a) return '';
      const v = num(opt);
      if (v == null) return `«${opt}» مش إجابة عددية صحيحة للسؤال؛ ${p.rule} = ${fmt(p.correct)}.`;
      const c = p.cands.find(c => Math.abs(c.v - v) < Math.max(0.02, Math.abs(c.v) * 0.002));
      if (c) return `«${opt}» ناتجة من إنك ${c.why}؛ ${p.rule} = ${fmt(p.correct)}.`;
      return `«${opt}» مش ناتج الحساب؛ ${p.rule} = ${fmt(p.correct)}.`;
    });
    e.wrong = wrong;
    enrich[q.id] = e;
    filled++;
  }
}
fs.writeFileSync(enrichPath, JSON.stringify(enrich, null, 1), 'utf8');
console.log(JSON.stringify({ book, filled, skipped }));

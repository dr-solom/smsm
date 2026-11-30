import fs from 'fs';
const book = process.argv[2] || 'business-math';
const only = process.argv[3] || '';
const enrichPath = `banks-src/${book}/enrich.json`;
const enrich = fs.existsSync(enrichPath) ? JSON.parse(fs.readFileSync(enrichPath, 'utf8')) : {};

const DIG = '٠١٢٣٤٥٦٧٨٩';
const SUB = '₀₁₂₃₄₅₆₇₈₉';
const norm = (s) => String(s == null ? '' : s)
  .replace(/[٠-٩]/g, d => String(DIG.indexOf(d)))
  .replace(/²/g, '^2').replace(/³/g, '^3').replace(/⁴/g, '^4').replace(/⁵/g, '^5')
  .replace(/[₀-₉]/g, d => String(SUB.indexOf(d)))
  .replace(/[−–—]/g, '-').replace(/[×✕]/g, '*').replace(/[÷]/g, '/')
  .replace(/[٬،]/g, ',').replace(/\u200f|\u200e/g, '');
const numOf = (s) => {
  if (s == null) return null;
  let t = norm(s).replace(/[,٬\s]/g, '').replace(/(جنيه|نسمة|وحدة|سنة|حدا|حدًا|حد|%|≈|\+|خسارة)/g, '').trim();
  if (/^-?\d+(\.\d+)?$/.test(t)) return Number(t);
  if (/^صفر$/.test(t)) return 0;
  let m = t.match(/^(-?\d+(?:\.\d+)?)\s*\/\s*(\d+(?:\.\d+)?)$/);
  if (m) return Number(m[1]) / Number(m[2]);
  return null;
};
const fmt = (x) => {
  if (x == null || Number.isNaN(x)) return '?';
  if (Math.abs(x - Math.round(x)) < 1e-9) return Math.round(x).toLocaleString('en-US');
  return String(Math.round(x * 10000) / 10000);
};
const close = (a, b, tol = 0.011) => a != null && b != null && !Number.isNaN(a) && Math.abs(a - b) <= Math.max(tol, Math.abs(b) * 0.004);

/* ---------- polynomial ---------- */
function parsePoly(s) {
  let t = norm(s).replace(/\s+/g, '').replace(/\*/g, '').replace(/^\(|\)$/g, '');
  t = t.replace(/[a-zA-Z][a-zA-Z0-9]*/g, 'Q');
  if (!t || /[/()]/.test(t)) return null;
  t = t.replace(/-/g, '+-');
  const p = {};
  for (const raw of t.split('+').filter(Boolean)) {
    let term = raw, sign = 1;
    if (term.startsWith('-')) { sign = -1; term = term.slice(1); }
    let power = 0;
    const pm = term.match(/Q(?:\^(\d+))?/);
    if (pm) { power = pm[1] ? Number(pm[1]) : 1; term = term.replace(/Q(?:\^\d+)?/, ''); }
    else if (/Q/.test(term)) return null;
    let coef = term === '' ? 1 : Number(term.replace(/,/g, ''));
    if (Number.isNaN(coef)) return null;
    p[power] = (p[power] || 0) + sign * coef;
  }
  return p;
}
const polyKey = (p) => Object.keys(p).filter(k => Math.abs(p[k]) > 1e-9).sort((a, b) => a - b).map(k => k + ':' + (Math.round(p[k] * 1e6) / 1e6)).join('|');
function polyStr(p) {
  const ks = Object.keys(p).map(Number).filter(k => Math.abs(p[k]) > 1e-9).sort((a, b) => b - a);
  if (!ks.length) return '0';
  return ks.map((k, i) => {
    const c = p[k], a = Math.abs(c);
    const cs = (k === 0) ? fmt(a) : (Math.abs(a - 1) < 1e-12 ? '' : fmt(a));
    const vs = k === 0 ? '' : (k === 1 ? 'Q' : 'Q^' + k);
    return (i === 0 ? (c < 0 ? '-' : '') : (c < 0 ? ' − ' : ' + ')) + cs + vs;
  }).join('');
}
const dPoly = (p) => { const q = {}; for (const k of Object.keys(p)) { const n = Number(k); if (n > 0) q[n - 1] = (q[n - 1] || 0) + p[k] * n; } return q; };
const evalPoly = (p, x) => Object.keys(p).reduce((s, k) => s + p[k] * Math.pow(x, Number(k)), 0);
const scalePoly = (p, k) => { const q = {}; for (const key of Object.keys(p)) q[key] = p[key] * k; return q; };

/* ---------- matrices ---------- */
const det2 = (a, b, c, d) => a * d - b * c;
function det3(m) {
  return m[0][0] * det2(m[1][1], m[1][2], m[2][1], m[2][2])
    - m[0][1] * det2(m[1][0], m[1][2], m[2][0], m[2][2])
    + m[0][2] * det2(m[1][0], m[1][1], m[2][0], m[2][1]);
}
function parseMat3(t) {
  let m = t.match(/\[([^\]]+)\]/);
  if (!m) m = t.match(/\|([^|]+;[^|]+;[^|]+)\|/);
  if (!m) return null;
  const nums = m[1].split(/[;\s]+/).filter(Boolean).map(Number);
  if (nums.length !== 9 || nums.some(n => Number.isNaN(n))) return null;
  return [[nums[0], nums[1], nums[2]], [nums[3], nums[4], nums[5]], [nums[6], nums[7], nums[8]]];
}

/* ---------- patterns ---------- */
function pattern(q) {
  const t = norm(q.q);
  let m;

  /* ===== matrices / determinants ===== */

  if (/إشارة العنصر/.test(t) && (m = t.match(/a(\d)(\d)/))) {
    const i = +m[1], j = +m[2];
    const sign = (i + j) % 2 === 0 ? '+' : '-';
    const canon = (o) => (/إشارة\s*\+/.test(norm(o)) ? '+' : (/إشارة\s*-/.test(norm(o)) ? '-' : 'x'));
    return { correct: sign, exactStr: true, canon,
      cands: [{ v: sign === '+' ? '-' : '+', why: `الإشارة بتتحدد بـ (−1)^(i+j)، و(${i}+${j}) = ${i + j}` }],
      rule: `الإشارة = (−1)^(${i}+${j}) = ${sign === '+' ? '+' : '−'}` };
  }
  const M = parseMat3(t);
  if (M) {
    const pos = t.match(/الصف\s*(\d)\s*والعمود\s*(\d)/) || t.match(/للعنصر\s*a(\d)(\d)/);
    const wantMinor = /المحددة الصغرى/.test(t);
    const wantCof = /المرافق/.test(t);
    if ((wantMinor || wantCof) && pos) {
      const i = +pos[1] - 1, j = +pos[2] - 1;
      const sub = M.filter((_, r) => r !== i).map(r => r.filter((_, c) => c !== j));
      const mn = sub[0][0] * sub[1][1] - sub[0][1] * sub[1][0];
      const cof = ((i + j) % 2 === 0 ? 1 : -1) * mn;
      return { correct: wantCof ? cof : mn, cands: [
        { v: wantCof ? mn : cof, why: wantCof ? 'نسيت إشارة (−1)^(i+j)' : 'حسبت العامل المرافق بدل المحددة الصغرى' },
        { v: -mn, why: 'عكست الإشارة' },
        { v: sub[0][0] * sub[1][1] + sub[0][1] * sub[1][0], why: 'جمعت الضربين بدل ما تطرح' },
      ], rule: `${wantCof ? 'العامل المرافق' : 'المحددة الصغرى'} بحذف الصف ${i + 1} والعمود ${j + 1} = ${fmt(wantCof ? cof : mn)}` };
    }
    if (/إشارة العنصر/.test(t)) {
      const sm = t.match(/a(\d)(\d)/);
      const i = +sm[1], j = +sm[2];
      const sign = (i + j) % 2 === 0 ? '+' : '-';
      const correctStr = sign === '+' ? 'إشارة +' : 'إشارة -';
      return { correct: sign, exactStr: true, canon: (o) => (/إشارة\s*\+/.test(norm(o)) ? '+' : (/إشارة\s*-/.test(norm(o)) ? '-' : 'x')),
        cands: [{ v: sign === '+' ? '-' : '+', why: 'الإشارة بتتحدد بـ (−1)^(i+j) و(i+j) هنا ' + (i + j) }],
        rule: `الإشارة = (−1)^(${i}+${j}) = ${sign === '+' ? '+' : '−'}` };
    }
    const v = det3(M);
    return { correct: v, cands: [
      { v: -v, why: 'عكست إشارة الناتج' },
      { v: M[0][0] * M[1][1] * M[2][2] + M[0][1] * M[1][2] * M[2][0] + M[0][2] * M[1][0] * M[2][1], why: 'جمعت الحدود الموجبة بس ونسيت الحدود السالبة' },
      { v: M[0][0] * M[1][1] * M[2][2], why: 'حسبت القطر الرئيسي بس' },
    ], rule: `المحددة بفك الصف الأول = ${fmt(v)}` };
  }

  if ((m = t.match(/\|(-?\d+)\s+(-?\d+)\s*;\s*(-?\d+)\s+(-?\d+)\|/))) {
    const [a, b, c, d] = [+m[1], +m[2], +m[3], +m[4]];
    const v = det2(a, b, c, d);
    return { correct: v, cands: [
      { v: a * d + b * c, why: 'جمعت الضربين بدل ما تطرح' },
      { v: a * b - c * d, why: 'ضربت في اتجاه غلط' },
      { v: -v, why: 'عكست الإشارة' },
      { v: a + d, why: 'جمعت عناصر القطر بدل ما تضربهم' },
    ], rule: `المحددة = (${a} × ${d}) − (${b} × ${c}) = ${fmt(v)}` };
  }
  if ((m = t.match(/\|(-?\d+)\s+(-?\d+)\|\s*;\s*\|(-?\d+)\s+(-?\d+)\|/))) {
    const [a, b, c, d] = [+m[1], +m[2], +m[3], +m[4]];
    const v = det2(a, b, c, d);
    return { correct: v, cands: [
      { v: a * d + b * c, why: 'جمعت الضربين بدل ما تطرح (a·d − b·c)' },
      { v: a * b - c * d, why: 'ضربت في اتجاه غلط' },
      { v: -v, why: 'عكست الإشارة' },
      { v: a + d, why: 'جمعت عناصر القطر بدل ما تضربهم' },
    ], rule: `المحددة = (${a} × ${d}) − (${b} × ${c}) = ${fmt(v)}` };
  }
  if ((m = t.match(/صفها الأول\s*\((-?\d+),\s*(-?\d+)\)[\s\S]{0,30}?صفها الثاني\s*\((-?\d+),\s*(-?\d+)\)/))) {
    const [a, b, c, d] = [+m[1], +m[2], +m[3], +m[4]];
    const v = det2(a, b, c, d);
    return { correct: v, cands: [
      { v: a * d + b * c, why: 'جمعت الضربين بدل ما تطرح' },
      { v: -v, why: 'عكست الإشارة' },
      { v: a * b - c * d, why: 'ضربت في اتجاه غلط' },
    ], rule: `المحددة = (${a} × ${d}) − (${b} × ${c}) = ${fmt(v)}` };
  }
  if ((m = t.match(/ذات الصفوف\s*\(([^)]+)\)\s*و\s*\(([^)]+)\)\s*و\s*\(([^)]+)\)/))) {
    const rows = [m[1], m[2], m[3]].map(r => r.split(/[,\s]+/).filter(Boolean).map(Number));
    if (rows.every(r => r.length === 3 && r.every(n => !Number.isNaN(n)))) {
      const v = det3(rows);
      return { correct: v, cands: [
        { v: -v, why: 'عكست إشارة الناتج' },
        { v: rows[0][0] * rows[1][1] * rows[2][2] + rows[0][1] * rows[1][2] * rows[2][0] + rows[0][2] * rows[1][0] * rows[2][1], why: 'جمعت الحدود الموجبة بس ونسيت الحدود السالبة' },
        { v: rows[0][0] * rows[1][1] * rows[2][2], why: 'حسبت القطر الرئيسي بس' },
      ], rule: `المحددة بفك الصف الأول = ${fmt(v)}` };
    }
  }
  if ((m = t.match(/الصف الأول\s*\(([^)]+)\)[^)]*الصف الثاني\s*\(([^)]+)\)[^)]*الصف الثالث\s*\(([^)]+)\)/))) {
    const rows = [m[1], m[2], m[3]].map(r => r.split(/[,\s]+/).filter(Boolean).map(Number));
    if (rows.every(r => r.length === 3 && r.every(n => !Number.isNaN(n)))) {
      const v = det3(rows);
      return { correct: v, cands: [
        { v: -v, why: 'عكست إشارة الناتج' },
        { v: rows[0][0] * rows[1][1] * rows[2][2] + rows[0][1] * rows[1][2] * rows[2][0] + rows[0][2] * rows[1][0] * rows[2][1], why: 'جمعت الحدود الموجبة بس ونسيت الحدود السالبة' },
      ], rule: `المحددة بفك الصف الأول = ${fmt(v)}` };
    }
  }
  if ((m = t.match(/مساحة المثلث[\s\S]{0,60}?\((-?\d+),\s*(-?\d+)\)[\s\S]{0,20}?\((-?\d+),\s*(-?\d+)\)[\s\S]{0,20}?\((-?\d+),\s*(-?\d+)\)/))) {
    const [x1, y1, x2, y2, x3, y3] = [+m[1], +m[2], +m[3], +m[4], +m[5], +m[6]];
    const det = x1 * (y2 - y3) - x2 * (y1 - y3) + x3 * (y1 - y2);
    const v = Math.abs(det) / 2;
    return { correct: v, cands: [
      { v: Math.abs(det), why: 'نسيت تقسم على 2' },
      { v: v + 1, why: 'قريبة من الناتج لكن بزيادة 1' },
      { v: v - 1, why: 'قريبة من الناتج لكن بنقص 1' },
    ], rule: 'المساحة = ½ × |محددة إحداثيات الرؤوس| = ' + fmt(v) };
  }
  if ((m = t.match(/(\d*)\s*x\s*\+\s*(\d*)\s*y\s*=\s*(-?\d+)\s*(?:,|و)\s*(\d*)\s*x\s*\+\s*(\d*)\s*y\s*=\s*(-?\d+)/))) {
    const cf = (s) => (s === '' ? 1 : Number(s));
    const [a1, b1, c1, a2, b2, c2] = [cf(m[1]), cf(m[2]), +m[3], cf(m[4]), cf(m[5]), +m[6]];
    const D = det2(a1, b1, a2, b2), Dx = det2(c1, b1, c2, b2), Dy = det2(a1, c1, a2, c2);
    const wantY = /قيمة y/.test(t);
    const v = wantY ? Dy / D : Dx / D;
    return { correct: v, cands: [
      { v: wantY ? Dx / D : Dy / D, why: wantY ? 'حسبت x بدل y' : 'حسبت y بدل x' },
      { v: -v, why: 'عكست الإشارة' },
      { v: D, why: 'ده قيمة المحددة D نفسها مش قيمة المتغير' },
      { v: wantY ? Dy : Dx, why: 'ده بسط كرامر قبل القسمة على D' },
    ], rule: `D = ${fmt(D)}، و${wantY ? 'Dy' : 'Dx'} = ${fmt(wantY ? Dy : Dx)}، فالقيمة = ${fmt(v)}` };
  }
  if ((m = t.match(/\|A\|\s*=\s*(-?\d+)[\s\S]{0,80}?ضربنا كل عناصر صف واحد[\s\S]{0,40}?في\s*(-?\d+)/))) {
    const D = +m[1], k = +m[2], v = D * k;
    return { correct: v, cands: [
      { v: D * k * k, why: 'ضربت في k مرتين (ضرب صف واحد يضرب المحددة في k مرة واحدة)' },
      { v: D, why: 'ده قيمة المحددة قبل الضرب' },
      { v: D + k, why: 'جمعت بدل ما تضرب' },
      { v: D * Math.pow(k, 3), why: 'ضربت في k لكل عنصر (ده لو ضربت المصفوفة كلها)' },
    ], rule: `ضرب صف واحد في k يضرب المحددة في k، فتصبح ${fmt(v)}` };
  }
  if ((m = t.match(/محددة مصفوفة تساوي\s*(-?\d+)[\s\S]{0,40}?بدّلنا صفين/))) {
    const D = +m[1], v = -D;
    return { correct: v, cands: [
      { v: D, why: 'تبديل صفين بيغيّر الإشارة، فالقيمة مش هتفضل زي ما هي' },
      { v: 0, why: 'التبديل مش بيصفّر المحددة، بس بيقلب إشارتها' },
      { v: D * 2, why: 'ضربت في 2 بدل ما تعكس الإشارة' },
    ], rule: `تبديل صفين يغيّر إشارة المحددة: ${fmt(v)}` };
  }
  if ((m = t.match(/D\s*=\s*(-?\d+)[\s\S]{0,40}?Dz\s*=\s*(-?\d+)/))) {
    const D = +m[1], Dz = +m[2], v = Dz / D;
    return { correct: v, cands: [
      { v: -v, why: 'عكست الإشارة' },
      { v: Dz, why: 'ده Dz قبل القسمة على D' },
      { v: D, why: 'ده D نفسها' },
    ], rule: `z = Dz ÷ D = ${fmt(Dz)} ÷ ${fmt(D)} = ${fmt(v)}` };
  }

  /* ===== calculus ===== */
  const atQ = t.match(/عند\s*(?:Q|L)\s*=\s*(-?\d+)/);
  const k = atQ ? +atQ[1] : null;
  const fx = t.match(/(?:TC|TR|f|π)\(Q\)\s*=\s*(.+?)(?=,\s|\.\s|\sفما|\sما\s|$)/) || t.match(/TC\s*=\s*(.+?)(?=,\s|\.\s|\sفما|\sما\s|$)/) || t.match(/π\s*=\s*(.+?)(?=,\s|\.\s|\sفما|\sما\s|$)/);
  if (fx) {
    const expr = fx[1].trim().replace(/[؟?.\s]+$/, '');
    const isSecond = /المشتقة الثانية/.test(t);
    const isMC = /التكلفة الحدية/.test(t);
    const isMR = /الإيراد الحدي/.test(t);
    const isMinMax = /تدنّي|تدنِّي|تعظّم|تعظم/.test(t);
    // quotient rule
    let qm = expr.match(/^\((-?\d+)Q\s*\+\s*(-?\d+)\)\s*\/\s*\((-?\d+)Q\s*\+\s*(-?\d+)\)$/);
    if (qm) {
      const [a, b, c, d] = [+qm[1], +qm[2], +qm[3], +qm[4]];
      const numr = a * d - b * c;
      const parseOpt = (o) => {
        const s = norm(o).replace(/\s+/g, '');
        const mm = s.match(/^(-?[\d.]+)\/\((-?\d*)Q\+(-?\d+)\)(\^2)?$/);
        if (!mm) return null;
        return { n: Number(mm[1]), c: mm[2] === '' ? 1 : Number(mm[2]), d: Number(mm[3]), sq: !!mm[4] };
      };
      return { correct: numr, exactQuot: true, parseOpt, den: { c, d },
        cands: [
          { test: (o) => o.n === numr && !o.sq, why: 'نسيت تربّع المقام' },
          { test: (o) => o.n === -numr && o.sq, why: 'عكست الإشارة في البسط' },
          { test: (o) => o.n === a * d + b * c && o.sq, why: 'جمعت بدل ما تطرح في بسط قاعدة القسمة' },
        ],
        rule: `بقاعدة القسمة: البسط = (${a}×${d}) − (${b}×${c}) = ${numr}، والمقام = (${c}Q + ${d})²` };
    }
    // product rule
    let pm = expr.match(/^\((-?\d+)Q\s*\+\s*(-?\d+)\)\((-?\d+)Q\s*\+\s*(-?\d+)\)$/);
    if (pm) {
      const [a, b, c, d] = [+pm[1], +pm[2], +pm[3], +pm[4]];
      const correct = { 1: 2 * a * c, 0: a * d + b * c };
      const cands = [
        { key: polyKey({ 1: a * c, 0: a * d + b * c }), why: 'ضربت المشتقتين في بعض بدل قاعدة الضرب' },
        { key: polyKey({ 1: a * d + b * c, 0: 0 }), why: 'نسيت الحد الثابت (a×d + b×c)' },
        { key: polyKey({ 1: a * c, 0: b * d }), why: 'ضربت الحدود في بعض بدل الاشتقاق' },
        { key: polyKey({ 1: 2 * a * c, 0: a * c }), why: 'خلطت معاملات القاعدة' },
      ];
      return { correct: polyKey(correct), exactPoly: true, cands,
        rule: `بقاعدة الضرب: (مشتقة الأولى × الثانية) + (الأولى × مشتقة الثانية) = ${polyStr(correct)}` };
    }
    const p = parsePoly(expr);
    if (p) {
      const d1 = dPoly(p);
      if (isMinMax) {
        const q0 = -(d1[0] || 0) / (d1[1] || 1);
        return { correct: q0, cands: [
          { v: Math.abs(d1[0] || 0), why: 'ده الحد الثابت في المشتقة مش قيمة Q' },
          { v: q0 * 2, why: 'قسمت على 2 زيادة' },
          { v: q0 / 2, why: 'نسيت تقسم على 2' },
          { v: 0, why: 'Q = 0 مش بيصفّر المشتقة هنا' },
        ], rule: `نشتق ونساوي بالصفر: ${polyStr(d1)} = 0، فتكون Q = ${fmt(q0)}` };
      }
      if (isSecond) {
        const d2 = dPoly(d1);
        return { correct: polyKey(d2), exactPoly: true, cands: [
          { key: polyKey(d1), why: 'ده المشتقة الأولى مش الثانية' },
          { key: polyKey({ ...d2, 0: 0 }), why: 'نسيت الحد الثابت' },
        ], rule: `المشتقة الأولى = ${polyStr(d1)}، والثانية = ${polyStr(d2)}` };
      }
      if (k != null) {
        const v = evalPoly(d1, k);
        const cands = [
          { v: evalPoly(p, k), why: 'عوّضت في الدالة نفسها بدل مشتقتها' },
          { v: evalPoly(d1, k) - (d1[0] || 0), why: 'نسيت الحد الثابت في المشتقة' },
          { v: evalPoly(p, k) * k, why: 'ضربت قيمة الدالة في Q بدل ما تشتق' },
          { v: evalPoly(d1, k) + (d1[0] || 0), why: 'زوّدت الحد الثابت في المشتقة مرتين' },
        ];
        const label = isMR ? 'MR' : (isMC ? 'MC' : 'المشتقة');
        return { correct: v, cands, rule: `${label} = ${polyStr(d1)}، وعند القيمة المعطاة تساوي ${fmt(v)}` };
      }
      const cands = [
        { key: polyKey(p), why: 'ده نفس الدالة مش مشتقتها' },
        { key: polyKey({ ...p, 0: 0 }), why: 'نسيت إن مشتقة الثابت = صفر' },
        { key: polyKey(Object.fromEntries(Object.keys(p).filter(x => +x > 0).map(x => [+x - 1, p[x]]))), why: 'نسيت تضرب المعامل في الأس' },
        { key: polyKey(Object.fromEntries(Object.keys(p).filter(x => +x > 0).map(x => [+x, p[x] * +x]))), why: 'نسيت تنقص الأس واحد بعد الضرب' },
        { key: polyKey(Object.fromEntries(Object.keys(p).filter(x => +x > 0).map(x => [+x - 1, -p[x] * +x]))), why: 'عكست إشارة المشتقة' },
      ];
      return { correct: polyKey(d1), exactPoly: true, cands, rule: `المشتقة = ${polyStr(d1)}` };
    }
  }
  // demand P = a - bQ -> MR at Q
  if ((m = t.match(/الطلب P\s*=\s*(-?\d+)\s*-\s*(-?\d*(?:\.\d+)?)Q[\s\S]{0,80}?عند Q\s*=\s*(-?\d+)/))) {
    const bb2 = (m[2] === '' || m[2] === '-') ? Number(m[2] + '1') : +m[2];
    const a = +m[1], b = bb2, kk = +m[3], v = a - 2 * b * kk;
    return { correct: v, cands: [
      { v: a - b * kk, why: 'ده السعر عند Q دي، مش الإيراد الحدي' },
      { v: a * kk - b * kk * kk, why: 'ده الإيراد الكلي مش الحدي' },
      { v: a, why: 'ده الحد الثابت في دالة الطلب' },
    ], rule: `TR = ${a}Q − ${b}Q²، وMR = ${a} − ${2 * b}Q = ${fmt(v)} عند Q = ${kk}` };
  }
  // production Q(L)
  if ((m = t.match(/Q\(L\)\s*=\s*(-?\d+)L\s*-\s*(-?\d+(?:\.\d+)?)L\^?2?[\s\S]{0,80}?عند L\s*=\s*(-?\d+)/))) {
    const bb2 = (m[2] === '' || m[2] === '-') ? Number(m[2] + '1') : +m[2];
    const a = +m[1], b = bb2, kk = +m[3], v = a - 2 * b * kk;
    return { correct: v, cands: [
      { v: a - b * kk, why: 'نسيت تضرب معامل L² في 2' },
      { v: a * kk - b * kk * kk, why: 'ده الإنتاج الكلي مش الإنتاجية الحدية' },
      { v: a, why: 'ده معامل L في الدالة' },
    ], rule: `MP = ${a} − ${2 * b}L = ${fmt(v)} عند L = ${kk}` };
  }

  /* ===== business ===== */
  if ((m = t.match(/y\s*=\s*(-?\d+)x\s*\+\s*(-?\d+)[\s\S]{0,40}?عندما x\s*=\s*0/))) {
    const mm = +m[1], b = +m[2], v = b;
    return { correct: v, cands: [
      { v: b + mm, why: 'زوّدت الميل كأن x = 1' },
      { v: mm, why: 'ده الميل مش قيمة y عند x = 0' },
      { v: 0, why: 'عند x = 0 قيمة y هي الجزء المقطوع مش صفر' },
    ], rule: `عند x = 0 تصبح y = b = ${fmt(v)}` };
  }
  if ((m = t.match(/ميل[\s\S]{0,40}?\((-?\d+),\s*(-?\d+)\)\s*و\s*\((-?\d+),\s*(-?\d+)\)/))) {
    const [x1, y1, x2, y2] = [+m[1], +m[2], +m[3], +m[4]];
    const dy = y2 - y1, dx = x2 - x1, v = dy / dx;
    return { correct: v, cands: [
      { v: -v, why: 'عكست الإشارة (خدت الفرق بالعكس)' },
      { v: dy, why: 'ده فرق y بس، من غير ما تقسم على فرق x' },
      { v: dx, why: 'ده فرق x مش الميل' },
      { v: dy * dx, why: 'ضربت الفرقين بدل ما تقسم' },
      { v: 1 / v, why: 'قلبت الكسر (dx ÷ dy)' },
    ], rule: `الميل = (y₂ − y₁) ÷ (x₂ − x₁) = ${fmt(dy)} ÷ ${fmt(dx)} = ${fmt(v)}` };
  }
  if ((m = t.match(/ميل الخط المستقيم\s*(-?\d*)x\s*\+\s*(-?\d*)y\s*=\s*(-?\d+)/))) {
    const a = (m[1] === '' || m[1] === '-') ? Number(m[1] + '1') : +m[1], b = (m[2] === '' || m[2] === '-') ? Number(m[2] + '1') : +m[2], v = -a / b;
    return { correct: v, cands: [
      { v: a / b, why: 'نسيت الإشارة السالبة' },
      { v: -b / a, why: 'قلبت الكسر' },
      { v: +m[3] / b, why: 'ده الجزء المقطوع مش الميل' },
    ], rule: `نكتب y = (${m[3]} − ${a}x) ÷ ${b}، فالميل = −${a} ÷ ${b} = ${fmt(v)}` };
  }
  if ((m = t.match(/معادلة الخط المستقيم المار بالنقطتين\s*\((-?\d+),\s*(-?\d+)\)\s*و\s*\((-?\d+),\s*(-?\d+)\)/))) {
    const [x1, y1, x2, y2] = [+m[1], +m[2], +m[3], +m[4]];
    const mm = (y2 - y1) / (x2 - x1), bb = y1 - mm * x1;
    const toPoly = (o) => parsePoly(String(o).replace(/^\s*(y|C(\(x\))?)\s*=\s*/, ''));
    return { correct: polyKey({ 1: mm, 0: bb }), exactPoly: true, toPoly, cands: [
      { key: polyKey({ 1: mm, 0: 0 }), why: 'نسيت الجزء المقطوع b' },
      { key: polyKey({ 1: mm, 0: bb + 1 }), why: 'غلطة حساب في b' },
      { key: polyKey({ 1: mm, 0: bb - 1 }), why: 'غلطة حساب في b' },
      { key: polyKey({ 1: mm + 1, 0: bb }), why: 'غلطة حساب في الميل' },
    ], rule: `الميل = ${fmt(mm)} والجزء المقطوع = ${fmt(bb)}، فالمعادلة y = ${fmt(mm)}x ${bb >= 0 ? '+' : '−'} ${fmt(Math.abs(bb))}` };
  }
  if ((m = t.match(/عند إنتاج\s*([\d,]+)\s*وحدة كانت التكلفة\s*([\d,]+)\s*جنيه[\s\S]{0,60}?عند إنتاج\s*([\d,]+)\s*وحدة أصبحت\s*([\d,]+)/))) {
    const q1 = numOf(m[1]), c1 = numOf(m[2]), q2 = numOf(m[3]), c2 = numOf(m[4]);
    const mm = (c2 - c1) / (q2 - q1), bb = c1 - mm * q1;
    const toPoly = (o) => parsePoly(String(o).replace(/^\s*(C(\(x\))?|y)\s*=\s*/, ''));
    return { correct: polyKey({ 1: mm, 0: bb }), exactPoly: true, toPoly, cands: [
      { key: polyKey({ 1: mm, 0: 0 }), why: 'نسيت التكاليف الثابتة (الجزء المقطوع)' },
      { key: polyKey({ 1: 1 / mm, 0: bb }), why: 'قلبت الميل' },
      { key: polyKey({ 1: mm, 0: c1 }), why: 'استخدمت تكلفة أول نقطة كجزء مقطوع من غير حساب' },
    ], rule: `الميل = (${fmt(c2)} − ${fmt(c1)}) ÷ (${fmt(q2)} − ${fmt(q1)}) = ${fmt(mm)}، والثابتة = ${fmt(bb)}` };
  }
  if ((m = t.match(/العرض y\s*=\s*(-?\d*)x\s*\+\s*(-?\d+)[\s\S]{0,60}?الطلب y\s*=\s*(-?\d+)\s*-\s*(-?\d*)x/))) {
    const cfn = (x) => (x === '' || x === '-' ? Number(x + '1') : +x);
    const a1 = cfn(m[1]), b1 = +m[2], c1 = +m[3], d1 = cfn(m[4]);
    const x = (c1 - b1) / (a1 + d1), y = a1 * x + b1;
    const wantQ = /كمية التوازن/.test(t);
    const v = wantQ ? x : y;
    return { correct: v, cands: [
      { v: wantQ ? y : x, why: wantQ ? 'ده سعر التوازن مش الكمية' : 'ده كمية التوازن مش السعر' },
      { v: c1, why: 'ده الحد الثابت في دالة الطلب' },
      { v: b1, why: 'ده الحد الثابت في دالة العرض' },
      { v: (c1 - b1) / (a1 - d1), why: 'طرحت معاملات x بدل ما تجمعها' },
    ], rule: `بمساواة العرض والطلب: x = ${fmt(x)} وy = ${fmt(y)}` };
  }
  if ((m = t.match(/سعر بيع الوحدة\s*([\d,]+)\s*جنيه[\s\S]{0,60}?بيع\s*([\d,]+)\s*وحدة/))) {
    const p = numOf(m[1]), qn = numOf(m[2]), v = p * qn;
    return { correct: v, cands: [
      { v: p + qn, why: 'جمعت السعر والكمية بدل ما تضرب' },
      { v: p, why: 'ده سعر الوحدة مش الإيراد الكلي' },
      { v: qn, why: 'ده عدد الوحدات مش الإيراد' },
      { v: v + 1, why: 'قريبة من الناتج لكن بزيادة 1' },
    ], rule: `الإيراد = السعر × الكمية = ${fmt(p)} × ${fmt(qn)} = ${fmt(v)}` };
  }
  if ((m = t.match(/التكاليف الثابتة\s*([\d,]+)\s*جنيه[\s\S]{0,80}?المتغيرة للوحدة\s*([\d,]+)\s*جنيه[\s\S]{0,60}?عند إنتاج\s*([\d,]+)\s*وحدة/))) {
    const fc = numOf(m[1]), vc = numOf(m[2]), qn = numOf(m[3]), v = fc + vc * qn;
    return { correct: v, cands: [
      { v: fc + vc, why: 'جمعت الثابتة والمتغيرة من غير ما تضرب في الكمية' },
      { v: vc * qn, why: 'نسيت تجمع التكاليف الثابتة' },
      { v: fc, why: 'ده التكاليف الثابتة بس' },
      { v: fc * vc * qn, why: 'ضربت الثابتة في المتغيرة في الكمية' },
      { v: v + 1, why: 'قريبة من الناتج لكن بزيادة 1' },
    ], rule: `التكلفة الكلية = الثابتة + (المتغيرة × الكمية) = ${fmt(v)}` };
  }
  if ((m = t.match(/تكلفتها الثابتة\s*([\d,]+)\s*جنيه[\s\S]{0,80}?المتغيرة للوحدة\s*([\d,]+)\s*جنيه[\s\S]{0,60}?تبيع الوحدة بـ\s*([\d,]+)\s*جنيه[\s\S]{0,60}?بيع\s*([\d,]+)\s*وحدة/))) {
    const fc = numOf(m[1]), vc = numOf(m[2]), p = numOf(m[3]), qn = numOf(m[4]);
    const v = (p - vc) * qn - fc;
    const signed = (opt) => { const n = numOf(opt); if (n == null) return null; return /خسارة/.test(norm(opt)) ? -n : n; };
    return { correct: v, signed, cands: [
      { v: (p - vc) * qn, why: 'نسيت تطرح التكاليف الثابتة' },
      { v: -v, why: 'عكست الإشارة' },
      { v: p * qn, why: 'ده الإيراد الكلي مش الربح' },
      { v: p * qn - vc * qn, why: 'حسبت هامش المساهمة قبل خصم التكاليف الثابتة' },
      { v: v + 1, why: 'قريبة من الناتج لكن بزيادة 1' },
    ], rule: `الربح = (السعر − المتغيرة) × الكمية − الثابتة = ${fmt(v)}` };
  }
  if ((m = t.match(/تكاليف ثابتة\s*([\d,]+)\s*جنيه[\s\S]{0,60}?سعر بيع الوحدة\s*([\d,]+)\s*جنيه[\s\S]{0,60}?المتغيرة للوحدة\s*([\d,]+)\s*جنيه[\s\S]{0,40}?كمية التعادل/))) {
    const fc = numOf(m[1]), p = numOf(m[2]), vc = numOf(m[3]), v = fc / (p - vc);
    return { correct: v, cands: [
      { v: fc / p, why: 'قسمت على سعر البيع بدل هامش المساهمة (السعر − المتغيرة)' },
      { v: fc / vc, why: 'قسمت على التكلفة المتغيرة بدل هامش المساهمة' },
      { v: v + 10, why: 'قريبة من الناتج لكن بزيادة 10' },
      { v: fc, why: 'ده التكاليف الثابتة مش كمية التعادل' },
    ], rule: `كمية التعادل = الثابتة ÷ (السعر − المتغيرة) = ${fmt(v)}` };
  }
  if ((m = t.match(/التعادل عند إنتاج وبيع\s*([\d,]+)\s*وحدة[\s\S]{0,80}?الثابتة\s*([\d,]+)\s*جنيه[\s\S]{0,60}?المتغيرة للوحدة\s*([\d,]+)\s*جنيه[\s\S]{0,40}?سعر البيع/))) {
    const qn = numOf(m[1]), fc = numOf(m[2]), vc = numOf(m[3]), v = vc + fc / qn;
    return { correct: v, cands: [
      { v: fc / qn, why: 'ده نصيب الوحدة من التكاليف الثابتة بس' },
      { v: vc, why: 'ده التكلفة المتغيرة للوحدة بس' },
      { v: v + 10, why: 'قريبة من الناتج لكن بزيادة 10' },
      { v: (fc + vc) / qn, why: 'جمعت المتغيرة في البسط بدل ما تضربها في الكمية' },
    ], rule: `سعر التعادل = المتغيرة + (الثابتة ÷ الكمية) = ${fmt(v)}` };
  }
  if ((m = t.match(/ŷ\s*=\s*(-?\d+(?:\.\d+)?)\s*\+\s*(-?\d+(?:\.\d+)?)x[\s\S]{0,60}?عند x\s*=\s*(-?\d+)/))) {
    const a = +m[1], b = +m[2], x = +m[3], v = a + b * x;
    return { correct: v, cands: [
      { v: a * x + b, why: 'بدّلت مكان a وb' },
      { v: b * x, why: 'نسيت تجمع الحد الثابت a' },
      { v: a, why: 'ده الحد الثابت مش القيمة المتوقعة' },
      { v: (a + b) * x, why: 'جمعت a وb قبل ما تضرب في x' },
    ], rule: `ŷ = ${a} + ${b} × ${x} = ${fmt(v)}` };
  }
  if ((m = t.match(/المسافة بين النقطتين\s*\((-?\d+),\s*(-?\d+)\)\s*و\s*\((-?\d+),\s*(-?\d+)\)/))) {
    const [x1, y1, x2, y2] = [+m[1], +m[2], +m[3], +m[4]];
    const d2 = Math.pow(x2 - x1, 2) + Math.pow(y2 - y1, 2), v = Math.sqrt(d2);
    return { correct: v, cands: [
      { v: d2, why: 'ده مربع المسافة، نسيت تأخذ الجذر' },
      { v: Math.abs(x2 - x1) + Math.abs(y2 - y1), why: 'جمعت الفرقين بدل ما تربّعهم وتجمع' },
      { v: v + 1, why: 'قريبة من الناتج لكن بزيادة 1' },
      { v: v - 1, why: 'قريبة من الناتج لكن بنقص 1' },
    ], rule: `المسافة = √[(x₂ − x₁)² + (y₂ − y₁)²] = ${fmt(v)}` };
  }
  if ((m = t.match(/TC\s*=\s*(-?\d+)x\s*\+\s*(-?\d+)[\s\S]{0,60}?عند إنتاج\s*(\d+)\s*وحدة/))) {
    const a = +m[1], b = +m[2], x = +m[3], v = a * x + b;
    return { correct: v, cands: [
      { v: a * x, why: 'نسيت تجمع الحد الثابت' },
      { v: a + x + b, why: 'جمعت بدل ما تضرب' },
      { v: a + b, why: 'ده معامل الدالة مش قيمتها عند الكمية' },
      { v: v + 10, why: 'قريبة من الناتج لكن بزيادة 10' },
    ], rule: `TC = ${a} × ${x} + ${b} = ${fmt(v)}` };
  }
  if ((m = t.match(/الطلب\s*Q\s*=\s*(-?\d+)\s*-\s*(-?\d*)P[\s\S]{0,80}?عند\s*P\s*=\s*(-?\d+)/))) {
    const a = +m[1], b = (m[2] === '' || m[2] === '-') ? Number(m[2] + '1') : +m[2], P = +m[3];
    const Q = a - b * P, e = (-b) * (P / Q);
    const type = Math.abs(Math.abs(e) - 1) < 1e-9 ? 'متكافئ' : (Math.abs(e) > 1 ? 'مرن' : 'غير مرن');
    const canon = (o) => {
      const s2 = norm(o).replace(/\s+/g, '');
      const nm = s2.match(/(-?[\d.]+)/);
      const val = nm ? Math.round(Number(nm[1]) * 100) / 100 : null;
      const tp = /غيرمرن/.test(s2) ? 'غير مرن' : (/متكافئ/.test(s2) ? 'متكافئ' : (/مرن/.test(s2) ? 'مرن' : '?'));
      return val + '|' + tp;
    };
    return { correct: (Math.round(e * 100) / 100) + '|' + type, exactStr: true, canon, cands: [
      { v: (Math.round(Math.abs(e) * 100) / 100) + '|' + type, why: 'نسيت الإشارة السالبة (المرونة السعرية دايمًا سالبة)' },
      { v: (Math.round(e * 100) / 100) + '|' + (type === 'مرن' ? 'غير مرن' : 'مرن'), why: 'الحكم على نوع الطلب غلط: لازم تقارن |e| بـ 1' },
      { v: (-b).toFixed(2) + '|' + type, why: 'ده dQ/dP بس، من غير ما تضرب في (P ÷ Q)' },
    ], rule: `المرونة = (dQ/dP) × (P ÷ Q) = (−${b}) × (${P} ÷ ${Q}) = ${fmt(e)}، و|e| ${Math.abs(e) > 1 ? '>' : '<'} 1 فالطلب ${type}` };
  }
  if ((m = t.match(/f\(x\)\s*=\s*(.+?)\s*[،,]?\s*فما قيمة f['\u2019\u02BC]?\((\d+)\)/))) {
    const p = parsePoly(m[1].replace(/[؟?.\s]+$/, ''));
    if (p) {
      const d = dPoly(p), n = +m[2], v = evalPoly(d, n);
      return { correct: v, cands: [
        { v: evalPoly(p, n), why: 'عوّضت في الدالة نفسها بدل مشتقتها' },
        { v: evalPoly(d, n) - (d[0] || 0), why: 'نسيت الحد الثابت في المشتقة' },
        { v: v + 2, why: 'غلطة حساب في التعويض' },
        { v: v - 2, why: 'غلطة حساب في التعويض' },
      ], rule: `f'(x) = ${polyStr(d)}، وعند x = ${n} تساوي ${fmt(v)}` };
    }
  }
  if (/كمية التعادل/.test(t)) {
    const fcM = t.match(/(?:التكاليف الثابتة|تكاليفها الثابتة|تكاليف ثابتة|الثابتة)\s*([\d,]+)/);
    const pM = t.match(/(?:سعر بيع الوحدة|سعرها|سعر بيع|سعر)\s*([\d,]+)/);
    const vcM = t.match(/(?:المتغيرة للوحدة|تكلفة متغيرة|المتغيرة)\s*([\d,]+)/);
    if (fcM && pM && vcM) {
      const fc = numOf(fcM[1]), p2 = numOf(pM[1]), vc = numOf(vcM[1]), v = fc / (p2 - vc);
      return { correct: v, cands: [
        { v: fc / p2, why: 'قسمت على سعر البيع بدل هامش المساهمة' },
        { v: fc / vc, why: 'قسمت على التكلفة المتغيرة بدل هامش المساهمة' },
        { v: v + 10, why: 'قريبة من الناتج لكن بزيادة 10' },
        { v: fc, why: 'ده التكاليف الثابتة مش كمية التعادل' },
      ], rule: `كمية التعادل = الثابتة ÷ (السعر − المتغيرة) = ${fmt(v)}` };
    }
  }
  if (/التكلفة الكلية عند إنتاج/.test(t)) {
    const qM = t.match(/إنتاج\s*([\d,]+)\s*وحدة/);
    const fcM = t.match(/التكاليف الثابتة\s*([\d,]+)/);
    const vcM = t.match(/المتغيرة[^\d]{0,20}([\d,]+)/);
    if (qM && fcM && vcM) {
      const qn = numOf(qM[1]), fc = numOf(fcM[1]), vc = numOf(vcM[1]), v = fc + vc * qn;
      return { correct: v, cands: [
        { v: fc + vc, why: 'جمعت الثابتة والمتغيرة من غير ما تضرب في الكمية' },
        { v: vc * qn, why: 'نسيت تجمع التكاليف الثابتة' },
        { v: fc, why: 'ده التكاليف الثابتة بس' },
        { v: v + 28, why: 'غلطة حساب في الجمع' },
      ], rule: `التكلفة الكلية = ${fmt(fc)} + (${fmt(vc)} × ${fmt(qn)}) = ${fmt(v)}` };
    }
  }


  // least squares slope from data pairs
  if (/المربعات الصغرى/.test(t)) {
    const pairs = [...t.matchAll(/\((-?\d+(?:\.\d+)?),\s*(-?\d+(?:\.\d+)?)\)/g)].map(mm => [+mm[1], +mm[2]]);
    if (pairs.length >= 3) {
      const n = pairs.length;
      const sx = pairs.reduce((a, p) => a + p[0], 0), sy = pairs.reduce((a, p) => a + p[1], 0);
      const sxy = pairs.reduce((a, p) => a + p[0] * p[1], 0), sx2 = pairs.reduce((a, p) => a + p[0] * p[0], 0);
      const num = sxy - (sx * sy) / n, den = sx2 - (sx * sx) / n;
      const v = num / den;
      const r3 = (x) => Math.round(x * 1000) / 1000;
      return { correct: r3(v), cands: [
        { v: r3(-v), why: 'عكست الإشارة (بسط أو مقام بالعكس)' },
        { v: r3(den / num), why: 'قلبت الكسر (المقام ÷ البسط)' },
        { v: r3((sy - v * sx) / n), why: 'ده الجزء المقطوع b̂ مش الميل' },
        { v: r3((sx * sy) / n), why: 'غلطة في طرح (Σx Σy)/n' },
      ], rule: `m̂ = [Σxy − (ΣxΣy)/n] ÷ [Σx² − (Σx)²/n] = ${fmt(num)} ÷ ${fmt(den)} = ${fmt(v)}` };
    }
  }
  // standard error of estimate
  if (/الخطأ المعياري للتقدير/.test(t) && (m = t.match(/\(y\s*-\s*ŷ\)\^?2?\s*=\s*([\d.]+)/))) {
    const sse = +m[1];
    const nm = t.match(/n\s*=\s*(\d+)/);
    const n = nm ? +nm[1] : null;
    if (n) {
      const v = Math.sqrt(sse / (n - 2));
      return { correct: Math.round(v * 1000) / 1000, cands: [
        { v: Math.round(Math.sqrt(sse / n) * 1000) / 1000, why: 'قسمت على n بدل (n − 2)' },
        { v: Math.round(sse / (n - 2) * 1000) / 1000, why: 'نسيت تأخذ الجذر التربيعي' },
        { v: Math.round(Math.sqrt(sse) * 1000) / 1000, why: 'نسيت تقسم على درجات الحرية' },
      ], rule: `الخطأ المعياري = √[Σ(y − ŷ)² ÷ (n − 2)] = √[${sse} ÷ ${n - 2}] = ${fmt(v)}` };
    }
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
    if (process.env.DBGID === q.id) console.log('PAT', p ? JSON.stringify({ c: p.correct, rule: p.rule, exact: !!p.exact, exactPoly: !!p.exactPoly, exactStr: !!p.exactStr, exactQuot: !!p.exactQuot }) : 'NULL', '| Q:', q.q.slice(0, 90));
    if (!p) { if (process.env.DBG) console.log(q.id, 'NULL'); skipped++; continue; }
    const correctStr = String(q.o[q.a]);
    const toPoly = p.toPoly || ((o) => parsePoly(String(o)));
    let ok = false;
    if (p.exactPoly) { const cp = toPoly(correctStr); ok = !!cp && polyKey(cp) === p.correct; }
    else if (p.exactStr) ok = p.canon(correctStr) === p.correct;
    else if (p.exactQuot) { const o = p.parseOpt(correctStr); ok = !!o && o.n === p.correct && o.c === p.den.c && o.d === p.den.d && o.sq; }
    else { const cv = p.signed ? p.signed(correctStr) : numOf(correctStr); ok = close(cv, p.correct); }
    if (!ok) { if (process.env.DBG) console.log(q.id, 'OKFAIL', JSON.stringify(p.correct).slice(0, 50), '| got', correctStr); skipped++; continue; }
    const wrong = q.o.map((opt, i) => {
      if (i === q.a) return '';
      if (p.exactPoly) {
        const op = toPoly(opt);
        const c = (p.cands || []).find(c => op && polyKey(op) === c.key);
        return c ? `«${opt}» ناتجة من إنك ${c.why}؛ ${p.rule}.` : `«${opt}» مش ناتجة من الاشتقاق الصح؛ ${p.rule}.`;
      }
      if (p.exactQuot) {
        const o = p.parseOpt(opt);
        const c = o && (p.cands || []).find(c => c.test(o));
        return c ? `«${opt}» ناتجة من إنك ${c.why}؛ ${p.rule}.` : `«${opt}» مش ناتجة من قاعدة القسمة الصح؛ ${p.rule}.`;
      }
      if (p.exactStr) {
        const c = (p.cands || []).find(c => p.canon(String(c.v)) === p.canon(opt));
        return c ? `«${opt}» غلط لأن ${c.why}؛ ${p.rule}.` : `«${opt}» غلط؛ ${p.rule}.`;
      }
      const n = p.signed ? p.signed(opt) : numOf(opt);
      if (n == null) {
        const c = (p.cands || []).find(c => norm(String(c.v)) === norm(opt));
        return c ? `«${opt}» ناتجة من إنك ${c.why}؛ ${p.rule}.` : `«${opt}» مش ناتج الحساب الصح؛ ${p.rule}.`;
      }
      const c = (p.cands || []).find(c => close(n, typeof c.v === 'number' ? c.v : numOf(String(c.v))));
      return c ? `«${opt}» ناتجة من إنك ${c.why}؛ ${p.rule}.` : `«${opt}» مش ناتج الحساب الصح؛ ${p.rule}.`;
    });
    e.wrong = wrong;
    enrich[q.id] = e;
    filled++;
  }
}
fs.writeFileSync(enrichPath, JSON.stringify(enrich, null, 1), 'utf8');
console.log(JSON.stringify({ book, filled, skipped }));

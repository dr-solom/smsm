/* SMSM — آلة حاسبة منسدلة جوه صفحات الامتحانات (الكتب السبعة).
   زر صغير تحت على الشمال، بيفتح لوحة فيها العمليات اللي المنهج محتاجها:
   جمع وطرح وضرب وقسمة، أقواس، نسب مئوية، أسس وجذور، مقلوب، ln و log، ذاكرة،
   ونتيجة بالبسط والمقام لو الناتج كسر نضيف. مفيش build step — ملف واحد. */
(function () {
  'use strict';

  var STORE = 'smsm-calc-v1';
  var MAXHIST = 6;

  /* ---------- الحالة ---------- */
  var S = { expr: '', out: '', err: false, frac: null, mem: 0, hist: [], open: false, mini: false, done: false };
  try {
    var saved = JSON.parse(localStorage.getItem(STORE) || 'null');
    if (saved && typeof saved === 'object') {
      if (typeof saved.mem === 'number' && isFinite(saved.mem)) S.mem = saved.mem;
      if (Array.isArray(saved.hist)) S.hist = saved.hist.slice(0, MAXHIST).filter(function (h) { return h && typeof h.e === 'string' && typeof h.r === 'string'; });
      if (saved.open === true) S.open = true;
      if (saved.mini === true) S.mini = true;
    }
  } catch (e) {}
  function save() {
    try { localStorage.setItem(STORE, JSON.stringify({ mem: S.mem, hist: S.hist.slice(0, MAXHIST), open: S.open, mini: S.mini })); } catch (e) {}
  }

  /* ---------- تنسيق الأرقام ---------- */
  function fmt(v) {
    if (v == null || !isFinite(v)) return 'مش متاح';
    if (v === 0) return '0';
    var a = Math.abs(v);
    if (a >= 1e12 || a < 1e-9) {
      return v.toExponential(6).replace(/\.?0+e/, 'e').replace('e+', 'e');
    }
    var r = Math.round(v * 1e10) / 1e10;
    var s = String(r);
    if (s.indexOf('e') >= 0) return s;
    var neg = s.charAt(0) === '-';
    if (neg) s = s.slice(1);
    var p = s.split('.');
    if (p[0].length >= 5) p[0] = p[0].replace(/\B(?=(\d{3})+(?!\d))/g, ',');
    return (neg ? '−' : '') + p[0] + (p[1] ? '.' + p[1] : '');
  }
  function plain(v) {
    if (!isFinite(v)) return '';
    var r = Math.round(v * 1e10) / 1e10;
    return String(r);
  }
  function gcd(a, b) { a = Math.abs(a); b = Math.abs(b); while (b) { var t = a % b; a = b; b = t; } return a; }
  function asFrac(v) {
    if (v == null || !isFinite(v) || Number.isInteger(v)) return null;
    var neg = v < 0, x = Math.abs(v);
    for (var q = 2; q <= 9999; q++) {
      var p = Math.round(x * q);
      if (!p) continue;
      if (Math.abs(p / q - x) <= 1e-9 && gcd(p, q) === 1) return { p: neg ? -p : p, q: q };
    }
    return null;
  }

  /* ---------- الحساب ---------- */
  var ERR = {};
  function tokenize(src) {
    var s = String(src).replace(/\s+/g, ''), i = 0, out = [], c;
    while (i < s.length) {
      c = s.charAt(i);
      if (c >= '0' && c <= '9' || c === '.') {
        var j = i, dots = 0;
        while (j < s.length && (s.charAt(j) >= '0' && s.charAt(j) <= '9' || s.charAt(j) === '.')) { if (s.charAt(j) === '.') dots++; j++; }
        if (dots > 1) throw ERR;
        out.push({ t: 'num', v: parseFloat(s.slice(i, j)) });
        i = j;
      } else if (s.slice(i, i + 2) === 'ln') { out.push({ t: 'fn', v: 'ln' }); i += 2; }
      else if (s.slice(i, i + 3) === 'log') { out.push({ t: 'fn', v: 'log' }); i += 3; }
      else if (s.charAt(i) === '√') { out.push({ t: 'fn', v: 'sqrt' }); i += 1; }
      else if (s.slice(i, i + 2) === '⁻¹') { out.push({ t: 'post', v: 'inv' }); i += 2; }
      else if (s.charAt(i) === '²') { out.push({ t: 'post', v: 'sq' }); i += 1; }
      else if (s.charAt(i) === '%') { out.push({ t: 'post', v: 'pct' }); i += 1; }
      else if ('+−-×÷*/^'.indexOf(s.charAt(i)) >= 0) {
        var op = s.charAt(i);
        if (op === '-') op = '−';
        if (op === '*') op = '×';
        if (op === '/') op = '÷';
        out.push({ t: 'op', v: op });
        i += 1;
      } else if (s.charAt(i) === '(') { out.push({ t: 'lp' }); i += 1; }
      else if (s.charAt(i) === ')') { out.push({ t: 'rp' }); i += 1; }
      else throw ERR;
    }
    return out;
  }
  function evaluate(src) {
    var toks = tokenize(src), k = 0;
    if (!toks.length) throw ERR;
    function peek() { return toks[k]; }
    function next() { return toks[k++]; }
    function isOp(v) { var t = peek(); return t && t.t === 'op' && t.v === v; }
    function expr() {
      var L = term();
      for (;;) {
        if (isOp('+') || isOp('−')) {
          var op = next().v, R = term();
          L = { v: R.pct ? (op === '+' ? L.v + L.v * R.v : L.v - L.v * R.v) : (op === '+' ? L.v + R.v : L.v - R.v), pct: false };
        } else break;
      }
      return L;
    }
    function term() {
      var L = factor();
      for (;;) {
        var t = peek();
        if (t && t.t === 'op' && (t.v === '×' || t.v === '÷')) {
          var op = next().v, R = factor();
          L = { v: op === '×' ? L.v * R.v : L.v / R.v, pct: false };
        } else if (t && (t.t === 'num' || t.t === 'lp' || t.t === 'fn')) {
          var R2 = factor();
          L = { v: L.v * R2.v, pct: false };
        } else break;
      }
      return L;
    }
    function factor() {
      var t = peek();
      if (t && t.t === 'op' && (t.v === '−' || t.v === '+')) {
        var op = next().v, R = factor();
        return { v: op === '−' ? -R.v : R.v, pct: R.pct };
      }
      var L = postfix();
      if (isOp('^')) { next(); var E = factor(); L = { v: Math.pow(L.v, E.v), pct: false }; }
      return L;
    }
    function postfix() {
      var L = primary();
      for (;;) {
        var t = peek();
        if (!t || t.t !== 'post') break;
        next();
        if (t.v === 'sq') L = { v: L.v * L.v, pct: false };
        else if (t.v === 'inv') L = { v: 1 / L.v, pct: false };
        else L = { v: L.v / 100, pct: true };
      }
      return L;
    }
    function primary() {
      var t = next();
      if (!t) throw ERR;
      if (t.t === 'num') return { v: t.v, pct: false };
      if (t.t === 'lp') {
        var e = expr();
        if (peek() && peek().t === 'rp') next();
        return { v: e.v, pct: false };
      }
      if (t.t === 'fn') {
        if (peek() && peek().t === 'lp') next();
        var a = expr().v;
        if (peek() && peek().t === 'rp') next();
        if (t.v === 'sqrt') return { v: Math.sqrt(a), pct: false };
        if (t.v === 'ln') return { v: Math.log(a), pct: false };
        return { v: Math.log(a) / Math.LN10, pct: false };
      }
      throw ERR;
    }
    var res = expr();
    if (k < toks.length) throw ERR;
    return res.v;
  }

  /* ---------- ضغط الأزرار ---------- */
  var OPS = ['+', '−', '×', '÷', '^'];
  function endsWithOp() {
    var e = S.expr;
    if (!e) return false;
    var last = e.slice(-2) === '⁻¹' ? '⁻¹' : e.slice(-1);
    return OPS.indexOf(last) >= 0 || last === '(' || last === '%' || last === '²' || last === '⁻¹';
  }
  function insert(txt) {
    if (S.done) {
      // بعد النتيجة: رقم جديد يبدأ حساب جديد، وعلامة عملية تكمّل على الناتج
      if (/^[0-9.]$/.test(txt) || txt === '√(' || txt === 'ln(' || txt === 'log(') { S.expr = ''; }
      else { S.expr = plain(lastValue) === '' ? '' : plain(lastValue); }
      S.done = false;
    }
    if (txt === '.') {
      var tail = /[0-9.]*$/.exec(S.expr)[0];
      if (tail.indexOf('.') >= 0) return;
      if (!tail) txt = '0.';
    }
    if (OPS.indexOf(txt) >= 0) {
      if (!S.expr) { if (txt !== '−') return; }
      else if (endsWithOp()) {
        if (txt === '−') { S.expr += txt; return; }
        // يبدّل العملية الأخيرة بدل ما يكدّسها
        S.expr = S.expr.slice(0, -1) + txt; return;
      }
    }
    S.expr += txt;
  }
  var lastValue = null;
  function back() {
    var e = S.expr;
    if (!e) return;
    var cuts = ['log(', 'ln(', '⁻¹', '√(', '²', '%'];
    for (var i = 0; i < cuts.length; i++) {
      if (e.slice(-cuts[i].length) === cuts[i]) { S.expr = e.slice(0, -cuts[i].length); return; }
    }
    S.expr = e.slice(0, -1);
  }
  function negate() {
    var e = S.expr.trim();
    if (!e) { S.expr = '−'; return; }
    if (e.slice(0, 2) === '−(' && e.slice(-1) === ')') S.expr = e.slice(2, -1);
    else S.expr = '−(' + e + ')';
    S.done = false;
  }
  function currentValue() {
    try { return evaluate(S.expr); } catch (e) { return null; }
  }
  function equals() {
    if (!S.expr.trim()) return;
    var v;
    try { v = evaluate(S.expr); } catch (e) { v = null; }
    if (v == null || !isFinite(v)) {
      S.err = true; S.out = 'مش متاح'; S.frac = null;
      paint(); return;
    }
    S.err = false; S.out = fmt(v); S.frac = asFrac(v); lastValue = v; S.done = true;
    S.hist.unshift({ e: S.expr, r: fmt(v) });
    S.hist = S.hist.slice(0, MAXHIST);
    save(); paint();
  }
  function live() {
    // معاينة الناتج وانت بتكتب
    var v = null;
    if (S.expr.trim()) { try { v = evaluate(S.expr); } catch (e) { v = null; } }
    if (v != null && isFinite(v)) { S.err = false; S.out = fmt(v); S.frac = null; }
    else if (!S.expr.trim()) { S.out = ''; S.err = false; S.frac = null; }
    paint();
  }
  function press(a) {
    if (a === 'AC') { S.expr = ''; S.out = ''; S.err = false; S.frac = null; S.done = false; lastValue = null; paint(); return; }
    if (a === 'back') { back(); S.done = false; live(); return; }
    if (a === 'neg') { negate(); live(); return; }
    if (a === '=') { equals(); return; }
    if (a === 'MC') { S.mem = 0; save(); paint(); return; }
    if (a === 'MR') { if (S.mem) { insert(plain(S.mem)); live(); } return; }
    if (a === 'M+' || a === 'M−') {
      var v = currentValue();
      if (v == null && S.done && lastValue != null) v = lastValue;
      if (v != null && isFinite(v)) { S.mem += a === 'M+' ? v : -v; save(); paint(); }
      return;
    }
    insert(a);
    live();
  }

  /* ---------- الرسم ---------- */
  var KEYS = [
    [{ k: 'AC', a: 'AC', c: 'ac' }, { k: '⌫', a: 'back' }, { k: '(', a: '(' }, { k: ')', a: ')' }],
    [{ k: '%', a: '%', c: 'fn' }, { k: 'x²', a: '²', c: 'fn' }, { k: 'xʸ', a: '^', c: 'fn' }, { k: '√', a: '√(', c: 'fn' }],
    [{ k: '7', a: '7' }, { k: '8', a: '8' }, { k: '9', a: '9' }, { k: '÷', a: '÷', c: 'op' }],
    [{ k: '4', a: '4' }, { k: '5', a: '5' }, { k: '6', a: '6' }, { k: '×', a: '×', c: 'op' }],
    [{ k: '1', a: '1' }, { k: '2', a: '2' }, { k: '3', a: '3' }, { k: '−', a: '−', c: 'op' }],
    [{ k: '0', a: '0' }, { k: '.', a: '.' }, { k: '±', a: 'neg', c: 'fn' }, { k: '+', a: '+', c: 'op' }],
    [{ k: '1/x', a: '⁻¹', c: 'fn' }, { k: 'ln', a: 'ln(', c: 'fn' }, { k: 'log', a: 'log(', c: 'fn' }, { k: '=', a: '=', c: 'eq' }]
  ];

  function el(tag, cls, txt) {
    var n = document.createElement(tag);
    if (cls) n.className = cls;
    if (txt != null) n.textContent = txt;
    return n;
  }

  var ICON = '<svg viewBox="0 0 24 24" width="17" height="17" aria-hidden="true" focusable="false" style="display:block">' +
    '<rect x="4.3" y="2.3" width="15.4" height="19.4" rx="2.6" fill="none" stroke="currentColor" stroke-width="1.7"/>' +
    '<rect x="7.2" y="5.4" width="9.6" height="3.2" rx="0.9" fill="currentColor" opacity=".85"/>' +
    '<circle cx="8.7" cy="12" r="1" fill="currentColor"/><circle cx="12" cy="12" r="1" fill="currentColor"/><circle cx="15.3" cy="12" r="1" fill="currentColor"/>' +
    '<circle cx="8.7" cy="15.4" r="1" fill="currentColor"/><circle cx="12" cy="15.4" r="1" fill="currentColor"/><circle cx="15.3" cy="15.4" r="1" fill="currentColor"/>' +
    '<circle cx="8.7" cy="18.8" r="1" fill="currentColor"/><circle cx="12" cy="18.8" r="1" fill="currentColor"/><circle cx="15.3" cy="18.8" r="1" fill="currentColor"/></svg>';

  var fab, panel, exprEl, valEl, frNum, frDen, frBox, memVal, histEl, minBtn;

  function build() {
    fab = el('button', 'smsm-calc-fab');
    fab.type = 'button';
    fab.setAttribute('aria-label', 'آلة حاسبة');
    fab.setAttribute('aria-expanded', 'false');
    var fico = el('span', 'smsm-calc-ico');
    fico.innerHTML = ICON;
    fab.appendChild(fico);
    fab.appendChild(el('span', null, 'آلة حاسبة'));

    panel = el('div', 'smsm-calc');
    panel.setAttribute('role', 'dialog');
    panel.setAttribute('aria-label', 'آلة حاسبة');
    panel.hidden = true;

    var head = el('div', 'smsm-calc-head');
    var t = el('div', 'smsm-calc-title');
    var tico = el('span', 'smsm-calc-ico');
    tico.innerHTML = ICON;
    t.appendChild(tico);
    t.appendChild(el('span', null, 'آلة حاسبة'));
    t.appendChild(el('small', null, 'وانت بتحل'));
    var btns = el('div', 'smsm-calc-hbtns');
    minBtn = el('button', 'smsm-calc-x', '—');
    minBtn.type = 'button'; minBtn.setAttribute('aria-label', 'صغّر الآلة الحاسبة');
    var x = el('button', 'smsm-calc-x', '✕');
    x.type = 'button'; x.setAttribute('aria-label', 'اقفل الآلة الحاسبة');
    btns.appendChild(minBtn); btns.appendChild(x);
    head.appendChild(t); head.appendChild(btns);

    var disp = el('div', 'smsm-calc-disp');
    disp.setAttribute('dir', 'ltr');
    exprEl = el('div', 'smsm-calc-expr');
    var outRow = el('div', 'smsm-calc-out');
    frBox = el('div', 'smsm-calc-fr');
    frNum = el('span', 'num'); frDen = el('span', 'den');
    frBox.appendChild(frNum); frBox.appendChild(frDen);
    valEl = el('div', 'smsm-calc-val', '0');
    outRow.appendChild(frBox); outRow.appendChild(valEl);
    disp.appendChild(exprEl); disp.appendChild(outRow);

    var mem = el('div', 'smsm-calc-mem');
    mem.setAttribute('dir', 'ltr');
    memVal = el('span', 'smsm-calc-memv', 'M');
    ['MC', 'MR', 'M+', 'M−'].forEach(function (m) {
      var b = el('button', null, m); b.type = 'button';
      b.setAttribute('aria-label', m === 'MC' ? 'امسح الذاكرة' : m === 'MR' ? 'استدعي الذاكرة' : m === 'M+' ? 'ضيف للذاكرة' : 'اطرح من الذاكرة');
      b.addEventListener('click', function (ev) { ev.stopPropagation(); press(m); });
      mem.appendChild(b);
    });
    mem.appendChild(memVal);

    var keys = el('div', 'smsm-calc-keys');
    keys.setAttribute('dir', 'ltr');
    KEYS.forEach(function (row) {
      row.forEach(function (k) {
        var b = el('button', 'smsm-calc-k' + (k.c ? ' ' + k.c : ''), k.k);
        b.type = 'button';
        b.setAttribute('data-a', k.a);
        b.addEventListener('click', function (ev) { ev.stopPropagation(); press(k.a); });
        keys.appendChild(b);
      });
    });

    histEl = el('div', 'smsm-calc-hist');
    histEl.setAttribute('dir', 'ltr');

    panel.appendChild(head);
    panel.appendChild(disp);
    panel.appendChild(mem);
    panel.appendChild(keys);
    panel.appendChild(histEl);

    x.addEventListener('click', function (ev) { ev.stopPropagation(); toggle(false); });
    minBtn.addEventListener('click', function (ev) { ev.stopPropagation(); setMini(!S.mini); });
    panel.addEventListener('click', function (ev) { ev.stopPropagation(); });
    panel.addEventListener('keydown', function (ev) { ev.stopPropagation(); });

    fab.addEventListener('click', function (ev) { ev.stopPropagation(); toggle(); });

    document.body.appendChild(fab);
    document.body.appendChild(panel);
    paint();
  }

  function setMini(on) {
    S.mini = !!on;
    panel.className = 'smsm-calc' + (S.mini ? ' mini' : '');
    minBtn.textContent = S.mini ? '+' : '—';
    minBtn.setAttribute('aria-label', S.mini ? 'كبّر الآلة الحاسبة' : 'صغّر الآلة الحاسبة');
    save();
  }

  function toggle(force) {
    var want = force == null ? !S.open : !!force;
    S.open = want;
    panel.hidden = !want;
    fab.setAttribute('aria-expanded', want ? 'true' : 'false');
    if (want) setMini(S.mini);
    if (want) { live(); }
    save();
  }

  function paint() {
    if (!panel) return;
    exprEl.textContent = S.expr || ' ';
    if (S.err) {
      valEl.textContent = S.out || 'مش متاح';
      valEl.className = 'smsm-calc-val err';
    } else {
      valEl.textContent = S.out === '' ? '0' : S.out;
      valEl.className = 'smsm-calc-val';
    }
    if (S.frac) {
      frNum.textContent = String(S.frac.p);
      frDen.textContent = String(S.frac.q);
      frBox.className = 'smsm-calc-fr on';
    } else { frBox.className = 'smsm-calc-fr'; }
    if (S.mem) { memVal.textContent = 'M ' + fmt(S.mem); memVal.className = 'smsm-calc-memv on'; }
    else { memVal.textContent = 'M'; memVal.className = 'smsm-calc-memv'; }
    histEl.textContent = '';
    S.hist.forEach(function (h) {
      var b = el('button', 'smsm-calc-h', h.e + ' = ' + h.r);
      b.type = 'button';
      b.title = 'استخدم الناتج';
      b.addEventListener('click', function (ev) {
        ev.stopPropagation();
        var v = h.r.replace(/,/g, '').replace('−', '-');
        S.done = false;
        insert(v);
        live();
      });
      histEl.appendChild(b);
    });
  }

  /* ---------- الكيبورد ---------- */
  document.addEventListener('keydown', function (ev) {
    if (!S.open || panel.hidden) return;
    var tag = (ev.target && ev.target.tagName) || '';
    if (/^(INPUT|TEXTAREA|SELECT)$/.test(tag) && !panel.contains(ev.target)) return;
    var k = ev.key, a = null;
    if (/^[0-9]$/.test(k)) a = k;
    else if (k === '.' || k === ',') a = '.';
    else if (k === '+') a = '+';
    else if (k === '-') a = '−';
    else if (k === '*' || k === 'x' || k === 'X') a = '×';
    else if (k === '/') a = '÷';
    else if (k === '^') a = '^';
    else if (k === '%') a = '%';
    else if (k === '(') a = '(';
    else if (k === ')') a = ')';
    else if (k === 'Enter' || k === '=') a = '=';
    else if (k === 'Backspace') a = 'back';
    else if (k === 'Escape') { toggle(false); ev.preventDefault(); return; }
    else if (k === 'Delete') a = 'AC';
    if (!a) return;
    ev.preventDefault();
    press(a);
  }, true);

  /* ---------- التشغيل ---------- */
  function start() {
    if (document.querySelector('.smsm-calc-fab')) return;
    if (!document.getElementById('smsm-exam') && !/\/exams\/?$/.test(location.pathname)) return;
    build();
    if (S.open) toggle(true);
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start);
  else start();
})();

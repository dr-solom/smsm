/* v=4: الشرطة العادية - بقت جزء من اللف (السالب كان بيقلب: 15- بدل -15)، والإحداثيات (9, 4) والنِّسب 100:20 بقت بتتلفّ LTR.
/* تصحيح اتجاه المعادلات اللي جوه جُمل عربية في صفحات الشرح والامتحانات (الكتب السبعة).
   في رياضيات الأعمال كمان: ترتيب مثال (12) زي الكتاب المطبوع، ومثال (13) في سطر LTR لوحده.
   الـ bundles المترجمة مش بنلمسها — كل حاجة بتتظبط بعد الرسم على الـ DOM. */
(function () {
  var BOOK = /\/smsm\/([\w-]+)\/(?:study|exams)/.exec(location.pathname);
  BOOK = BOOK ? BOOK[1] : '';
  var BOOKS = ['business-math', 'accounting', 'microeconomics', 'legal', 'computer-applications', 'org-behavior', 'management'];
  if (BOOKS.indexOf(BOOK) < 0) return;

  var DIGIT = /[0-9\u0660-\u0669\u06F0-\u06F9]/;
  var OPER = /[=\/\u00F7\u00D7+\u2212\-:,;\u061B]/;          // = / ÷ × + − - : , (الشرطة والنقطتين والفاصلة عشان السالب والإحداثيات والنِّسب)
  var SUP = '\u00B2\u00B3\u00B9\u2070-\u209F';
  var RUN = new RegExp('[A-Za-z0-9' + SUP + '\u0391-\u03C9\u221E\u2212\u00D7\u00F7\u00B7()\\[\\]{}.,;:+\-/=\u061B\u221A\u2264\u2265<>^%\u0660-\u0669\u06F0-\u06F9 ]+', 'g');
  var START_OK = new RegExp('[A-Za-z0-9\\u0391-\\u03C9' + SUP + '(\-]');
  var END_OK = new RegExp('[A-Za-z0-9\\u0391-\\u03C9' + SUP + ')%]');
  var ELL = /(\.{2,}|\u2026)\s*$/;
  var SKIP = '[dir="ltr"],bdi,bdo,code,pre,style,script,svg,input,textarea,select,option,.bm-m,.bm-mb,.bfx-panel,.lc-card,.btoc,.btoc-fab';

  var dirCache = new WeakMap();
  function isRtl(parent) {
    var v = dirCache.get(parent);
    if (v === undefined) {
      v = window.getComputedStyle(parent).direction === 'rtl';
      dirCache.set(parent, v);
    }
    return v;
  }
  function countOf(s, ch) {
    var n = 0;
    for (var i = 0; i < s.length; i++) if (s.charAt(i) === ch) n++;
    return n;
  }
  // يطلّع المعادلة من نص طويل: يشيل الأطراف الغريبة ويوازن الأقواس
  function core(raw, start, str) {
    var a = 0, b = raw.length, ell = false;
    var e = ELL.exec(raw);
    if (e) { ell = true; b = e.index + e[1].length; }
    while (a < b && /\s/.test(raw.charAt(a))) a++;
    while (a < b && !START_OK.test(raw.charAt(a))) a++;
    if (!ell) while (b > a && !END_OK.test(raw.charAt(b - 1))) b--;
    while (b > a && /\s/.test(raw.charAt(b - 1))) b--;
    var body = raw.slice(a, b);
    if (!body) return null;
    var open = countOf(body, '('), close = countOf(body, ')');
    while (close > open) {
      if (a > 0 && str.charAt(start + a - 1) === '(') { a--; open++; body = '(' + body; break; }
      if (body.charAt(body.length - 1) === ')') { body = body.slice(0, -1); b--; close--; }
      else break;
    }
    while (open > close) {
      if (body.charAt(0) === '(') { body = body.slice(1); a++; open--; }
      else break;
    }
    body = body.replace(/\s+$/, '');
    if (body.length < 2) return null; // قصر ٢ حرف عشان السالب القصير زي -3
    if (!DIGIT.test(body)) return null;
  // يتلفّ لو فيه عملية، أو رقمين ورا بعض بمسافة (صفوف مصفوفة زي 4  5 جوه | |)
  if (!OPER.test(body) && !/[0-9\u0660-\u0669\u06F0-\u06F9]\s+[0-9\u0660-\u0669\u06F0-\u06F9]/.test(body)) return null;
    return { start: start + a, end: start + b, core: body };
  }

  // يلفّ كل معادلة جوه جملة عربية في <bdi dir="ltr"> عشان ترتيبها ما يتقلبش
  function wrapTextNode(node) {
    var s = node.nodeValue;
    if (!s || !DIGIT.test(s)) return false;
    var parent = node.parentNode;
    if (!parent || parent.nodeType !== 1) return false;
    if (parent.closest(SKIP)) return false;

    var hits = [], m;
    RUN.lastIndex = 0;
    while ((m = RUN.exec(s))) {
      var h = core(m[0], m.index, s);
      if (h) hits.push(h);
    }
    if (!hits.length) return false;
    if (!isRtl(parent)) return false;

    var pieces = [], last = 0;
    for (var i = 0; i < hits.length; i++) {
      var it = hits[i];
      pieces.push(document.createTextNode(s.slice(last, it.start)));
      var bdi = document.createElement('bdi');
      bdi.dir = 'ltr';
      bdi.setAttribute('data-bx', '1');
      bdi.textContent = it.core;
      pieces.push(bdi);
      last = it.end;
    }
    pieces.push(document.createTextNode(s.slice(last)));
    var frag = document.createDocumentFragment();
    for (var k = 0; k < pieces.length; k++) frag.appendChild(pieces[k]);
    parent.replaceChild(frag, node);
    return true;
  }

  function isolate(root) {
    if (!root || !root.querySelectorAll) return;
    var nodes = [], walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, null);
    while (walker.nextNode()) {
      var n = walker.currentNode;
      if (n.nodeValue && DIGIT.test(n.nodeValue)) nodes.push(n);
    }
    for (var i = 0; i < nodes.length; i++) {
      try { wrapTextNode(nodes[i]); } catch (e) {}
    }
  }

  // مثال (13): المعادلة كلها — ومعاها "= 2" — في سطر LTR لوحده زي الكتاب
  function fix13() {
    if (BOOK !== 'business-math') return;
    var ps = document.querySelectorAll('p:not([data-bmfix])');
    for (var i = 0; i < ps.length; i++) {
      var p = ps[i], t = p.textContent || '';
      if (t.indexOf('مثال (13)') < 0 || t.indexOf('m = (8') < 0) continue;
      p.setAttribute('data-bmfix', '13');
      var par = p.parentNode;
      if (!par) continue;
      var head = document.createElement('p');
      var b = p.querySelector('b');
      if (b) head.appendChild(b);
      head.appendChild(document.createTextNode(' النقطتان (1,2) و (4,8):'));
      var eq = document.createElement('div');
      eq.className = 'bm-mb';
      eq.dir = 'ltr';
      eq.textContent = 'm = (8 \u2212 2) / (4 \u2212 1) = 2';
      var tail = document.createElement('p');
      tail.textContent = 'يعني الخط يرتفع وحدتين على المحور الرأسي لكل وحدة على الأفقي.';
      par.insertBefore(head, p);
      par.insertBefore(eq, p);
      par.insertBefore(tail, p);
      par.removeChild(p);
    }
  }

  // مثال (12): البسط والمقام بترتيب الكتاب المطبوع 130,000 − 155,000 على 100 − 150
  function fix12() {
    if (BOOK !== 'business-math') return;
    var bs = document.querySelectorAll('div.bm-mb');
    for (var i = 0; i < bs.length; i++) {
      var blk = bs[i];
      if (!/155,000/.test(blk.textContent || '')) continue;
      var n = blk.querySelector('.bm-fn-n'), d = blk.querySelector('.bm-fn-d');
      if (!n || !d) continue;
      if ((n.textContent || '').replace(/\s+/g, ' ').trim().indexOf('130,000') === 0) continue;
      n.textContent = '130,000 \u2212 155,000';
      d.textContent = '100 \u2212 150';
    }
  }

  var pending = false;
  function run() {
    if (pending) return;
    pending = true;
    setTimeout(function () {
      pending = false;
      try { fix13(); } catch (e) {}
      try { fix12(); } catch (e) {}
      try { isolate(document.body); } catch (e) {}
    }, 60);
  }

  // شريط «إزاي بتتقرا الأرقام» فوق صفحات الشرح
  function injectNote() {
    if (!/\/study\//.test(location.pathname)) return;
    if (document.getElementById('sm-numnote')) return;
    var root = document.getElementById('root');
    if (!root || !root.parentNode) return;
    var d = document.createElement('div');
    d.id = 'sm-numnote';
    d.className = 'exm-numnote';
    d.dir = 'rtl';
    var s1 = document.createElement('span');
    s1.textContent = '\u{1F4D6} الأرقام والمعادلات وصفوف المصفوفات بتتعرض بنفس ترتيب الكتاب بالظبط: من الشمال لليمين زي ما هي مطبوعة. مثال: ';
    var ex = document.createElement('bdi');
    ex.dir = 'ltr';
    ex.textContent = '(1, 5, 4)';
    var s2 = document.createElement('span');
    s2.textContent = ' يعني 1 وبعدين 5 وبعدين 4.';
    d.appendChild(s1); d.appendChild(ex); d.appendChild(s2);
    root.parentNode.insertBefore(d, root);
  }

  function start() {
    try { injectNote(); } catch (e) {}
    run();
    new MutationObserver(run).observe(document.body, { subtree: true, childList: true, characterData: true });
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start);
  else start();
})();

/* SMSM video links: adds "شوف شرح الفيديو" under a chapter title when that chapter has a video on «شرح سمسم»,
   and opens the chapter named in ?go=<chapter title> (used by the video site's "افتح الفصل في الكتاب" button). */
(function () {
  'use strict';
  if (window.__vlLoaded) return; window.__vlLoaded = true;
  var VIDEO_SITE = 'https://dr-solom.github.io/sharh-smsm/';
  var BOOK = (location.pathname.match(/\/smsm\/([^\/]+)\/study/) || [])[1] || '';
  var MAP = {
    'business-math': { 'معادلة الخط المستقيم': 'business-math/ch1/', 'المحددات': 'business-math/ch2/', 'المتواليات': 'business-math/ch4/', 'النهايات': 'business-math/ch5/', 'التفاضل وتطبيقاته': 'business-math/ch6/' },
    'management': { 'التخطيط': 'management/ch4/', 'التنظيم': 'management/ch5/', 'الرقابة': 'management/ch7/', 'التوجيه': 'management/ch6/', 'مدارس الفكر الإداري': 'management/ch8/', 'المتغيرات البيئية': 'management/ch3/', 'مراحل تطور الإدارة': 'management/ch2/', 'مفهوم الإدارة': 'management/ch1/' },
    'org-behavior': { 'الرضا الوظيفي': 'org-behavior/ch3/', 'ثقافة المنظمة': 'org-behavior/ch4/', 'الدافعية': 'org-behavior/ch2/', 'مدخل إلى السلوك التنظيمي': 'org-behavior/ch1/' },
    'legal': { 'محل الحق': 'law/ch5/', 'ماهية القانون': 'law/ch1/', 'مصادر الحق': 'law/ch6/', 'استعمال الحق وانقضاؤه': 'law/ch7/', 'مصادر القانون': 'law/ch2/', 'أشخاص الحق': 'law/ch4/', 'ماهية الحق وأنواعه': 'law/ch3/' },
    'accounting': { 'الإطار المفاهيمي للمحاسبة المالية': 'accounting/b1-c2/', 'ماهية المحاسبة المالية وأهدافها': 'accounting/b1-c1/', 'نظرية القيد المزدوج وتحليل العمليات المالية': 'accounting/b1-c3/', 'المعالجة المحاسبية لمعاملات رأس المال': 'accounting/b2-c1/', 'المعالجة المحاسبية للأصول الثابتة': 'accounting/b2-c2/', 'المعالجة المحاسبية لمعاملات البضاعة': 'accounting/b2-c3/', 'المعالجة المحاسبية للمصروفات والإيرادات الأخرى': 'accounting/b2-c4/', 'تبويب الحسابات': 'accounting/b3-c1/', 'تلخيص الحسابات وتصحيح الأخطاء': 'accounting/b3-c2/', 'العرض: إعداد القوائم المالية': 'accounting/b3-c3/', 'المعالجة المحاسبية لمعاملات الأوراق التجارية': 'accounting/b2-c5/', 'معادلة الخط المستقيم': 'business-math/ch1/' },
    'microeconomics': { 'مستلزمات استثمار الوقت': 'microeconomics/p2-ch6/', 'فقر الوقت وفقر الاقتصاد': 'microeconomics/p2-ch7/', 'نظام الإنتاج في الوقت المحدد JIT': 'microeconomics/p2-ch5/', 'النماذج والنظريات والتطورات الحديثة': 'microeconomics/p2-ch4/', 'مفاهيم أساسية': 'microeconomics/p1-ch1/', 'المرونة': 'microeconomics/p1-ch3/', 'الاحتكار التام': 'microeconomics/p1-ch9/', 'اقتصاديات الوقت: المفهوم والحكم والخصائص': 'microeconomics/p2-ch3/', 'ماهية إدارة الوقت وأهميتها': 'microeconomics/p2-ch2/', 'ماهية الوقت وأهميته وكيفية قياسه': 'microeconomics/p2-ch1/', 'المنافسة الكاملة': 'microeconomics/p1-ch8/', 'نظرية تكاليف الإنتاج': 'microeconomics/p1-ch6/', 'نظرية الإنتاج': 'microeconomics/p1-ch5/', 'تحليل سلوك المستهلك': 'microeconomics/p1-ch4/', 'الإيرادات وتوازن المنتج وأشكال السوق': 'microeconomics/p1-ch7/', 'الطلب والعرض والتوازن': 'microeconomics/p1-ch2/' }
  };
  var map = MAP[BOOK] || {};
  var SLUGS = {"microeconomics":{"p1-ch1":{"p":0,"n":"1","t":"مفاهيم أساسية"},"p1-ch2":{"p":0,"n":"2","t":"الطلب والعرض والتوازن"},"p1-ch3":{"p":0,"n":"3","t":"المرونة"},"p1-ch4":{"p":0,"n":"4","t":"تحليل سلوك المستهلك"},"p1-ch5":{"p":0,"n":"5","t":"نظرية الإنتاج"},"p1-ch6":{"p":0,"n":"6","t":"نظرية تكاليف الإنتاج"},"p1-ch7":{"p":0,"n":"7","t":"الإيرادات وتوازن المنتج وأشكال السوق"},"p1-ch8":{"p":0,"n":"8","t":"المنافسة الكاملة"},"p1-ch9":{"p":0,"n":"9","t":"الاحتكار التام"},"p2-ch1":{"p":1,"n":"1","t":"ماهية الوقت وأهميته وكيفية قياسه"},"p2-ch2":{"p":1,"n":"2","t":"ماهية إدارة الوقت وأهميتها"},"p2-ch3":{"p":1,"n":"3","t":"اقتصاديات الوقت: المفهوم والحكم والخصائص"},"p2-ch4":{"p":1,"n":"4","t":"النماذج والنظريات والتطورات الحديثة"},"p2-ch5":{"p":1,"n":"5","t":"نظام الإنتاج في الوقت المحدد JIT"},"p2-ch6":{"p":1,"n":"6","t":"مستلزمات استثمار الوقت"},"p2-ch7":{"p":1,"n":"7","t":"فقر الوقت وفقر الاقتصاد"}},"accounting":{"b1-c1":{"p":0,"n":"1","t":"ماهية المحاسبة المالية وأهدافها"},"b1-c2":{"p":0,"n":"2","t":"الإطار المفاهيمي للمحاسبة المالية"},"b1-c3":{"p":0,"n":"3","t":"نظرية القيد المزدوج وتحليل العمليات المالية"},"b2-c1":{"p":1,"n":"1","t":"المعالجة المحاسبية لمعاملات رأس المال"},"b2-c2":{"p":1,"n":"2","t":"المعالجة المحاسبية للأصول الثابتة"},"b2-c3":{"p":1,"n":"3","t":"المعالجة المحاسبية لمعاملات البضاعة"},"b2-c4":{"p":1,"n":"4","t":"المعالجة المحاسبية للمصروفات والإيرادات الأخرى"},"b2-c5":{"p":1,"n":"5","t":"المعالجة المحاسبية لمعاملات الأوراق التجارية"},"b3-c1":{"p":2,"n":"1","t":"تبويب الحسابات"},"b3-c2":{"p":2,"n":"2","t":"تلخيص الحسابات وتصحيح الأخطاء"},"b3-c3":{"p":2,"n":"3","t":"العرض: إعداد القوائم المالية"}},"legal":{"s1-b1":{"p":0,"n":"1","t":"ماهية القانون"},"s1-b2":{"p":0,"n":"2","t":"مصادر القانون"},"s2-b1":{"p":1,"n":"1","t":"ماهية الحق وأنواعه"},"s2-b2":{"p":1,"n":"2","t":"أشخاص الحق"},"s2-b3":{"p":1,"n":"3","t":"محل الحق"},"s2-b4":{"p":1,"n":"4","t":"مصادر الحق"},"s2-b5":{"p":1,"n":"5","t":"استعمال الحق وانقضاؤه"}},"management":{"ch1":{"p":null,"n":"1","t":"مفهوم الإدارة"},"ch2":{"p":null,"n":"2","t":"مراحل تطور الإدارة"},"ch3":{"p":null,"n":"3","t":"المتغيرات البيئية"},"ch4":{"p":null,"n":"4","t":"التخطيط"},"ch5":{"p":null,"n":"5","t":"التنظيم"},"ch6":{"p":null,"n":"6","t":"التوجيه"},"ch7":{"p":null,"n":"7","t":"الرقابة"},"ch8":{"p":null,"n":"8","t":"مدارس الفكر الإداري"}},"computer-applications":{"b1-ch1":{"p":0,"n":"1","t":"الاقتصاد الرقمي"},"b1-ch2":{"p":0,"n":"2","t":"التجارة الإلكترونية"},"b1-ch3":{"p":0,"n":"3","t":"أساسيات استخدام E-views"},"b1-ch4":{"p":0,"n":"4","t":"برنامج Microsoft Office"},"b2-ch1":{"p":1,"n":"1","t":"الإنترنت والأعمال الإلكترونية"},"b2-ch2":{"p":1,"n":"2","t":"التجارة الإلكترونية"},"b2-ch3":{"p":1,"n":"3","t":"نماذج الأعمال الإلكترونية"},"b2-ch4":{"p":1,"n":"4","t":"بناء الموقع الإلكتروني"}},"business-math":{"ch1":{"p":null,"n":"1","t":"معادلة الخط المستقيم"},"ch2":{"p":null,"n":"2","t":"المحددات"},"ch4":{"p":null,"n":"4","t":"المتواليات"},"ch5":{"p":null,"n":"5","t":"النهايات"},"ch6":{"p":null,"n":"6","t":"التفاضل وتطبيقاته"}},"org-behavior":{"ch1":{"p":null,"n":"1","t":"مدخل إلى السلوك التنظيمي"},"ch2":{"p":null,"n":"2","t":"الدافعية"},"ch3":{"p":null,"n":"3","t":"الرضا الوظيفي"},"ch4":{"p":null,"n":"4","t":"ثقافة المنظمة"}}};
  var SL = SLUGS[BOOK] || {};
  /* توجيه بالمفتاح (slug) للمواد اللي فيها فصول بنفس العنوان: المفتاح هنا يغلب مطابقة العنوان. */
  var SLMAP = { 'computer-applications': { 'b1-ch2': 'computer-applications/b1-ch2/', 'b1-ch3': 'computer-applications/b1-ch3/', 'b2-ch1': 'computer-applications/b2-ch1/', 'b1-ch4': 'computer-applications/b1-ch4/', 'b2-ch2': 'computer-applications/b2-ch2/', 'b2-ch3': 'computer-applications/b2-ch3/' } };
  var byTitle = {}; for (var _s in SL) byTitle[norm(SL[_s].t)] = _s;
  function arNum(x) {
    var d = '٠١٢٣٤٥٦٧٨٩', out = '', i, c;
    for (i = 0; i < x.length; i++) { c = d.indexOf(x.charAt(i)); out += c >= 0 ? String(c) : x.charAt(i); }
    return out;
  }
  function activePart() {
    var ps = partButtons(), i;
    for (i = 0; i < ps.length; i++) { if (/(^|\s)on(\s|$)/.test(ps[i].className || '')) return i; }
    return -1;
  }
  function slugUrl(t) {
    var m = SLMAP[BOOK]; if (!m) return '';
    var n = norm(t), k = byTitle[n], s, i, cand = [];
    var num = arNum(((t || '').match(/(?:الفصل|الباب)\s*([0-9\u0660-\u0669]{1,2})/) || [])[1] || '');
    var pi = activePart();
    if (num && pi >= 0) cand.push('b' + (pi + 1) + '-ch' + num);
    if (k) cand.push(k);
    if (!k) { for (s in byTitle) { if (n && n.length > 4 && (n.indexOf(s) >= 0 || s.indexOf(n) >= 0)) { cand.push(byTitle[s]); break; } } }
    for (i = 0; i < cand.length; i++) { if (m[cand[i]]) return m[cand[i]]; }
    return '';
  }
  var mnorm = {}; for (var _k in map) mnorm[norm(_k)] = map[_k];
  var sleep = function (ms) { return new Promise(function (r) { setTimeout(r, ms); }); };
  function txt(e) { return (e.textContent || '').replace(/\s+/g, ' ').trim(); }
  function root() { return document.getElementById('root') || document.body; }

  function currentTitle() {
    var h = root().querySelector('h2.mc-chtitle') || root().querySelector('h2');
    return h ? txt(h) : '';
  }
  function toks(t) {
    return norm(t).replace(/[^\u0600-\u06FF0-9A-Za-z ]/g, ' ').split(/\s+/).filter(Boolean).map(function (w) { return w.replace(/^\u0627\u0644/, '').replace(/^\u0644\u0644/, ''); });
  }
  function tokMatch(a, b) {
    var A = toks(a), B = toks(b);
    if (!A.length || !B.length) return false;
    var small = A.length <= B.length ? A : B, big = A.length <= B.length ? B : A;
    if (small.length < 2) return small.length === 1 && small[0].length >= 4 && !!set[small[0]];
    var set = {}; big.forEach(function (w) { set[w] = 1; });
    return small.every(function (w) { return set[w]; });
  }
  function score(a, b) {
    var A = toks(a), B = toks(b), set = {}; B.forEach(function (w) { set[w] = 1; });
    var n = 0; A.forEach(function (w) { if (set[w]) n++; });
    return n;
  }
  function urlFor(t) {
    var n = norm(t), k, best = null, bestLen = 0, bestScore = -1;
    if (mnorm[n]) return mnorm[n];
    for (k in mnorm) {
      if (n.indexOf(k) >= 0 && k.length > bestLen) { bestLen = k.length; best = mnorm[k]; }
    }
    if (best) return best;
    for (k in mnorm) {
      if (!tokMatch(k, t)) continue;
      var sc = score(k, t);
      if (sc > bestScore) { bestScore = sc; best = mnorm[k]; }
    }
    return best;
  }
  function same(a, b) {
    return a === b || (a.length > 6 && b.length > 6 && (a.indexOf(b) >= 0 || b.indexOf(a) >= 0)) || tokMatch(a, b);
  }
  function place() {
    var t = currentTitle(), url = slugUrl(t) || urlFor(t);
    var old = root().querySelector('.vl-wrap');
    if (!url) { if (old) old.remove(); return; }
    var head = root().querySelector('header.mc-chhead') || (root().querySelector('h2') || {}).parentNode;
    if (!head || !head.parentNode) return;
    if (old && old.getAttribute('data-t') === t && old.previousSibling === head) return;
    if (old) old.remove();
    var wrap = document.createElement('div'); wrap.className = 'vl-wrap'; wrap.setAttribute('data-t', t);
    var a = document.createElement('a'); a.className = 'vl-btn'; a.href = VIDEO_SITE + url; a.target = '_blank'; a.rel = 'noopener';
    a.textContent = '🎬 شوف شرح الفيديو';
    wrap.appendChild(a);
    head.parentNode.insertBefore(wrap, head.nextSibling);
  }
  function chapterButtons() {
    return Array.prototype.slice.call(root().querySelectorAll('button')).filter(function (b) { return b.offsetParent && !b.closest('.btoc') && /^\d{1,2}\s*\D/.test(txt(b)) && !/^(الجزء|الباب|القسم|الكتاب)/.test(txt(b)); });
  }
  function partButtons() {
    return Array.prototype.slice.call(root().querySelectorAll('button')).filter(function (b) {
      if (!b.offsetParent || b.closest('.btoc')) return false;
      if (/(^|\s)cs-book(\s|$)/.test(b.className || '')) return true;
      return /^(الجزء|الباب|القسم|الكتاب)/.test(txt(b)) || /(الجزء|الباب|القسم|الكتاب)\s*$/.test(txt(b));
    });
  }
  function norm(t) {
    return (t || '').replace(/[\u064B-\u0652\u0670\u0640]/g, '').replace(/[\u0623\u0625\u0622]/g, '\u0627').replace(/\s+/g, ' ').trim();
  }
  function bestChap(title) {
    var t = norm(title);
    var cands = chapterButtons().map(function (b) {
      var bt = norm(txt(b).replace(/^\d{1,2}\s*/, ''));
      return { b: b, t: bt, exact: bt === t, ok: bt === t || tokMatch(bt, title), score: score(bt, title) };
    }).filter(function (c) { return c.ok; });
    if (!cands.length) return null;
    cands.sort(function (x, y) { if (x.exact !== y.exact) return x.exact ? -1 : 1; return y.score - x.score; });
    return cands[0].b;
  }
  function findChap(title) { return bestChap(title); }
  async function waitChap(title, ms) {
    var end = Date.now() + ms;
    for (;;) {
      var b = findChap(title);
      if (b) return b;
      if (Date.now() >= end) return null;
      await sleep(200);
    }
  }
  function headHas(title) {
    var cur = norm(currentTitle()), t = norm(title);
    if (!cur || !t) return false;
    return cur === t || cur.indexOf(t) >= 0 || t.indexOf(cur) >= 0 || tokMatch(cur, t);
  }
  function chaptersInView() {
    return chapterButtons().map(function (b) {
      var raw = txt(b), m = raw.match(/^\d{1,2}/);
      return { b: b, n: m ? m[0] : '', t: norm(raw.replace(/^\d{1,2}\s*/, '')) };
    });
  }
  async function waitReady(ms) {
    var end = Date.now() + ms;
    while (Date.now() < end) {
      if (chapterButtons().length || partButtons().length) return true;
      await sleep(300);
    }
    return false;
  }
  async function openSlug(slug) {
    var m = SL[slug];
    if (!m) return false;
    var nParts = partButtons().length, views = [null];
    for (var i = 0; i < nParts; i++) views.push(i);
    for (var v = 0; v < views.length; v++) {
      if (views[v] !== null) {
        var ps = partButtons();
        if (!ps[views[v]]) continue;
        ps[views[v]].click(); await sleep(850);
      }
      var cands = chaptersInView().filter(function (c) { return c.n === m.n; }), pick = null, best = -1;
      cands.forEach(function (c) { var sc = score(c.t, m.t); if (sc > best) { best = sc; pick = c; } });
      if (!pick) continue;
      pick.b.click(); await sleep(850);
      if (headHas(m.t)) return true;
    }
    return headHas(m.t);
  }
  async function goName(title) {
    var ps = partButtons(), tries = ps.length ? ps.length : 1;
    for (var i = 0; i < tries; i++) {
      if (ps.length) { ps[i].click(); await sleep(850); }
      var b = bestChap(title);
      if (b) {
        b.click(); await sleep(800);
        if (headHas(txt(b).replace(/^\d{1,2}\s*/, '')) || headHas(title)) return true;
      }
    }
    return headHas(title);
  }
  async function go(q) {
    await waitReady(15000);
    var ok = false;
    if (SL[q]) ok = await openSlug(q);
    else ok = await goName(q);
    if (ok) { var h = root().querySelector('h2'); if (h) h.scrollIntoView({ block: 'start' }); }
  }
  var st = document.createElement('style');
  st.textContent = '.vl-wrap{margin:10px 0 4px}.vl-btn{display:inline-block;padding:9px 16px;border:2px solid #2a2118;border-radius:8px;background:#1f6b4f;color:#fff;font-weight:800;text-decoration:none;box-shadow:3px 3px 0 #2a2118}.vl-btn:active{transform:translate(2px,2px);box-shadow:1px 1px 0 #2a2118}';
  document.head.appendChild(st);
  var tm = null;
  new MutationObserver(function () { clearTimeout(tm); tm = setTimeout(place, 150); }).observe(document.documentElement, { childList: true, subtree: true });
  place();
  var q = new URLSearchParams(location.search).get('go');
  if (q) go(q);
})();

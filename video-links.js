/* SMSM video links: adds "شوف شرح الفيديو" under a chapter title when that chapter has a video on «شرح سمسم»,
   and opens the chapter named in ?go=<chapter title> (used by the video site's "افتح الفصل في الكتاب" button). */
(function () {
  'use strict';
  if (window.__vlLoaded) return; window.__vlLoaded = true;
  var VIDEO_SITE = 'https://dr-solom.github.io/sharh-smsm/';
  var BOOK = (location.pathname.match(/\/smsm\/([^\/]+)\/study/) || [])[1] || '';
  var MAP = {
    'management': { 'مراحل تطور الإدارة': 'management/ch2/', 'مفهوم الإدارة': 'management/ch1/' },
    'org-behavior': { 'الرضا الوظيفي': 'org-behavior/ch3/', 'ثقافة المنظمة': 'org-behavior/ch4/', 'الدافعية': 'org-behavior/ch2/', 'مدخل إلى السلوك التنظيمي': 'org-behavior/ch1/' },
    'microeconomics': { 'مستلزمات استثمار الوقت': 'microeconomics/p2-ch6/', 'فقر الوقت وفقر الاقتصاد': 'microeconomics/p2-ch7/', 'نظام الإنتاج في الوقت المحدد JIT': 'microeconomics/p2-ch5/', 'النماذج والنظريات والتطورات الحديثة': 'microeconomics/p2-ch4/', 'مفاهيم أساسية': 'microeconomics/p1-ch1/', 'المرونة': 'microeconomics/p1-ch3/', 'الاحتكار التام': 'microeconomics/p1-ch9/', 'اقتصاديات الوقت: المفهوم والحكم والخصائص': 'microeconomics/p2-ch3/', 'ماهية إدارة الوقت وأهميتها': 'microeconomics/p2-ch2/', 'ماهية الوقت وأهميته وكيفية قياسه': 'microeconomics/p2-ch1/', 'المنافسة الكاملة': 'microeconomics/p1-ch8/', 'نظرية تكاليف الإنتاج': 'microeconomics/p1-ch6/', 'نظرية الإنتاج': 'microeconomics/p1-ch5/', 'تحليل سلوك المستهلك': 'microeconomics/p1-ch4/', 'الإيرادات وتوازن المنتج وأشكال السوق': 'microeconomics/p1-ch7/', 'الطلب والعرض والتوازن': 'microeconomics/p1-ch2/' }
  };
  var map = MAP[BOOK] || {};
  var mnorm = {}; for (var _k in map) mnorm[norm(_k)] = map[_k];
  var sleep = function (ms) { return new Promise(function (r) { setTimeout(r, ms); }); };
  function txt(e) { return (e.textContent || '').replace(/\s+/g, ' ').trim(); }
  function root() { return document.getElementById('root') || document.body; }

  function currentTitle() {
    var h = root().querySelector('h2.mc-chtitle') || root().querySelector('h2');
    return h ? txt(h) : '';
  }
  function toks(t) {
    return norm(t).replace(/[^\u0600-\u06FF0-9A-Za-z ]/g, ' ').split(/\s+/).filter(Boolean).map(function (w) { return w.replace(/^\u0627\u0644/, ''); });
  }
  function tokMatch(a, b) {
    var A = toks(a), B = toks(b);
    if (!A.length || !B.length) return false;
    var small = A.length <= B.length ? A : B, big = A.length <= B.length ? B : A;
    if (small.length < 2) return false;
    var set = {}; big.forEach(function (w) { set[w] = 1; });
    return small.every(function (w) { return set[w]; });
  }
  function urlFor(t) {
    var n = norm(t);
    if (mnorm[n]) return mnorm[n];
    var best = null, bestLen = 0;
    for (var k in mnorm) {
      if (n.indexOf(k) >= 0 || k.indexOf(n) >= 0) return mnorm[k];
      if (tokMatch(k, t)) { var L = toks(k).length; if (L > bestLen) { bestLen = L; best = mnorm[k]; } }
    }
    return best;
  }
  function same(a, b) {
    return a === b || (a.length > 6 && b.length > 6 && (a.indexOf(b) >= 0 || b.indexOf(a) >= 0)) || tokMatch(a, b);
  }
  function place() {
    var t = currentTitle(), url = urlFor(t);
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
    return Array.prototype.slice.call(root().querySelectorAll('button')).filter(function (b) { return b.offsetParent && !b.closest('.btoc') && /^(الجزء|الباب|القسم|الكتاب)/.test(txt(b)); });
  }
  function norm(t) {
    return (t || '').replace(/[\u064B-\u0652\u0670\u0640]/g, '').replace(/[\u0623\u0625\u0622]/g, '\u0627').replace(/\s+/g, ' ').trim();
  }
  function findChap(title) {
    var t = norm(title);
    return chapterButtons().filter(function (b) { return same(norm(txt(b).replace(/^\d{1,2}\s*/, '')), t); })[0];
  }
  async function waitChap(title, ms) {
    var end = Date.now() + ms;
    for (;;) {
      var b = findChap(title);
      if (b) return b;
      if (Date.now() >= end) return null;
      await sleep(200);
    }
  }
  async function go(title) {
    var t = norm(title), end = Date.now() + 20000, turns = 0;
    while (Date.now() < end) {
      if (same(norm(currentTitle()), t)) break;
      var b = findChap(title);
      if (!b) {
        var ps = partButtons();
        if (ps.length) { ps[turns % ps.length].click(); turns++; await sleep(700); }
        else await sleep(300);
        continue;
      }
      b.click();
      await sleep(600);
    }
    if (same(norm(currentTitle()), t)) { var h = root().querySelector('h2'); if (h) h.scrollIntoView({ block: 'start' }); }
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

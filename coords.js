/* ضبط اتجاه الأرقام والمعادلات في النص العربي (RTL):
   1) الأزواج الرقمية (x ، y) بتتعزل LTR عشان تظهر الأول x وبعده y زي الكتاب.
   2) أي مقطع رياضي ASCII فيه = أو ÷ أو × أو − بيتعزل LTR، لأن العربي بيقلب ترتيب
      الطرح والكسر: (13 − 4) ÷ (12 − 9) كانت تظهر (4 − 13) ÷ (9 − 12).
   الاتنين بيشتغلوا على النص الجاهز والمتحقون بعد كده (MutationObserver). */
(function () {
  var PAIR = /\(\s*(-?\d[\d,.\u066B\u066C]*)\s*[،,;]\s*(-?\d[\d,.\u066B\u066C]*)\s*\)/g;
  var SKIP = { SCRIPT: 1, STYLE: 1, TEXTAREA: 1, INPUT: 1, CODE: 1, PRE: 1, SVG: 1 };
  var MATHTOK = /^[A-Za-z0-9\u03C0\u00B2\u00B3\u2032\u0027^=+\u00F7\u00D7\u2212\u2013\/()\[\].,%*_\-]+$/;
  var OPS = /[=\u00F7\u00D7\u2212\u2013]/;

  function blocked(node) {
    var p = node.parentNode;
    while (p && p !== document.body) {
      if (SKIP[p.tagName]) return true;
      if (p.tagName === 'BDI' && p.getAttribute('dir') === 'ltr') return true;
      if (p.getAttribute && p.getAttribute('dir') === 'ltr') return true;
      p = p.parentNode;
    }
    return false;
  }

  /* ---------- 1) الأزواج (x ، y) ---------- */
  function wrapPair(node) {
    var text = node.nodeValue;
    if (!text || text.indexOf('(') < 0) return;
    PAIR.lastIndex = 0;
    if (!PAIR.test(text)) return;
    var frag = document.createDocumentFragment(), last = 0, m;
    PAIR.lastIndex = 0;
    while ((m = PAIR.exec(text)) !== null) {
      if (m.index > last) frag.appendChild(document.createTextNode(text.slice(last, m.index)));
      var b = document.createElement('bdi');
      b.setAttribute('dir', 'ltr');
      b.style.unicodeBidi = 'isolate';
      b.style.display = 'inline-block';
      b.textContent = m[0];
      frag.appendChild(b);
      last = m.index + m[0].length;
    }
    if (last === 0) return;
    if (last < text.length) frag.appendChild(document.createTextNode(text.slice(last)));
    node.parentNode.replaceChild(frag, node);
  }

  /* ---------- 2) المقاطع الرياضية ---------- */
  function isOpTok(v) { return /^[=+\u00F7\u00D7\u2212\u2013\/*\-]+$/.test(v); }
  function isMathTok(v) { return MATHTOK.test(v) && /[A-Za-z0-9]/.test(v); }
  function wrapMath(node) {
    var text = node.nodeValue;
    if (!text || text.length < 3 || !OPS.test(text)) return;
    var re = /\S+/g, toks = [], m;
    while ((m = re.exec(text)) !== null) toks.push([m.index, m.index + m[0].length, m[0]]);
    if (!toks.length) return;
    var spans = [], i = 0;
    while (i < toks.length) {
      if (isMathTok(toks[i][2])) {
        var j = i;
        var last = i;
        while (j + 1 < toks.length && (isMathTok(toks[j + 1][2]) || isOpTok(toks[j + 1][2]))) {
          j++;
          if (isMathTok(toks[j][2])) last = j;
        }
        j = last;
        var s = toks[i][0], e = toks[j][1], v = text.slice(s, e);
        if (OPS.test(v) && /\d/.test(v) && (/=/.test(v) || j > i)) {
          while (e > s && /[.،:;]/.test(text.charAt(e - 1))) e--;
          if (e - s > 2) spans.push([s, e]);
        }
        i = j + 1;
      } else i++;
    }
    for (var k = spans.length - 1; k >= 0; k--) {
      var rg = document.createRange();
      try {
        rg.setStart(node, spans[k][0]);
        rg.setEnd(node, spans[k][1]);
        var b = document.createElement('bdi');
        b.setAttribute('dir', 'ltr');
        b.style.unicodeBidi = 'isolate';
        rg.surroundContents(b);
      } catch (err) {}
    }
  }

  function scan(root, fn) {
    if (!root) return;
    var walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, {
      acceptNode: function (n) {
        if (!n.nodeValue || n.nodeValue.length < 3) return NodeFilter.FILTER_REJECT;
        return blocked(n) ? NodeFilter.FILTER_REJECT : NodeFilter.FILTER_ACCEPT;
      }
    });
    var nodes = [], n;
    while ((n = walker.nextNode())) nodes.push(n);
    nodes.forEach(fn);
  }

  var pending = false;
  function runAll(root) {
    scan(root, wrapMath);
    scan(root, wrapPair);
  }
  function schedule(root) {
    if (pending) return;
    pending = true;
    setTimeout(function () {
      pending = false;
      try { runAll(root || document.body); } catch (e) {}
    }, 120);
  }
  function boot() {
    runAll(document.body);
    new MutationObserver(function (muts) {
      for (var i = 0; i < muts.length; i++) {
        if (muts[i].type === 'childList' && muts[i].addedNodes.length) { schedule(document.body); return; }
      }
    }).observe(document.body, { childList: true, subtree: true });
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();
})();

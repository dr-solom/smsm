/* الإحداثيات والأزواج الرقمية: العربي بيلف ترتيب الأرقام جوه الأقواس، فبنعزلها LTR
   عشان (x ، y) تظهر زي ما هي في الكتاب: الأول x وبعده y من الشمال لليمين. */
(function () {
  var PAIR = /\(\s*(-?\d[\d,.\u066B\u066C]*)\s*[،,;]\s*(-?\d[\d,.\u066B\u066C]*)\s*\)/g;
  var SKIP = { SCRIPT: 1, STYLE: 1, TEXTAREA: 1, INPUT: 1, CODE: 1, PRE: 1, SVG: 1 };
  function wrap(node) {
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
  function scan(root) {
    if (!root) return;
    var walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, {
      acceptNode: function (n) {
        var p = n.parentNode;
        while (p && p !== document.body) {
          if (SKIP[p.tagName] || (p.tagName === 'BDI' && p.getAttribute('dir') === 'ltr')) return NodeFilter.FILTER_REJECT;
          p = p.parentNode;
        }
        return NodeFilter.FILTER_ACCEPT;
      }
    });
    var nodes = [], n;
    while ((n = walker.nextNode())) nodes.push(n);
    nodes.forEach(wrap);
  }
  function boot() {
    scan(document.body);
    new MutationObserver(function (muts) {
      muts.forEach(function (mu) {
        if (mu.type === 'childList') {
          [].forEach.call(mu.addedNodes, function (a) {
            if (a.nodeType === 1) scan(a); else if (a.nodeType === 3) wrap(a);
          });
        }
      });
    }).observe(document.body, { childList: true, subtree: true });
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();
})();

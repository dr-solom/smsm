/* "اختبر نفسك" under each study topic. The compiled study bundles are not touched.
   Questions come from the book's own bank (tf/mcq), matched to the topic by overlap with the topic's own text;
   data: /smsm/<book>/study-audio/selftest.json  { T: {topic title -> topic id}, t: {topic id -> [questions]} } */
(function () {
  var BOOK = (/\/smsm\/([\w-]+)\/study/.exec(location.pathname) || [])[1]; if (!BOOK || BOOK === 'org-behavior') return;   // OB already has it natively
  var D = null, busy = false;
  var css = document.createElement('style');
  css.textContent = '.st-btn{display:inline-flex;align-items:center;gap:6px;margin:6px 8px 2px;padding:6px 14px;border:2px solid currentColor;border-radius:999px;background:transparent;color:inherit;font:inherit;font-size:14px;font-weight:700;cursor:pointer}' +
    '.st-panel{margin:10px 0;padding:12px;border:2px dashed currentColor;border-radius:14px;direction:rtl;text-align:right}.st-intro{font-size:14px;opacity:.8;margin:0 0 10px}' +
    '.st-q{margin:0 0 14px;padding:0 0 12px;border-bottom:1px solid rgba(128,128,128,.3)}.st-q:last-of-type{border-bottom:0}.st-qt{font-weight:700;line-height:1.7;margin:0 0 8px}' +
    '.st-o{display:flex;align-items:center;gap:8px;width:100%;box-sizing:border-box;margin:6px 0;padding:10px 12px;border:2px solid currentColor;border-radius:12px;background:transparent;color:inherit;font:inherit;text-align:right;cursor:pointer;line-height:1.6}' +
    '.st-o[disabled]{cursor:default}.st-o.ok{background:rgba(31,107,79,.18);border-color:#1f6b4f}.st-o.no{background:rgba(176,86,60,.18);border-color:#b0563c}' +
    '.st-o i{font-style:normal;font-weight:800;min-width:1.2em}.st-why{margin:8px 0 0;padding:8px 10px;border-radius:10px;background:rgba(128,128,128,.12);line-height:1.7;font-size:14px}.st-sc{font-weight:800;margin:6px 0 0}';
  document.head.appendChild(css);
  function titleOf(card) {
    var h = card.querySelector('h3'); if (!h) return '';
    var c = h.cloneNode(true); c.querySelectorAll('.bm-n,.bm-pg,.mc-num').forEach(function (x) { x.remove(); });
    return (c.textContent || '').replace(/\s+/g, ' ').trim();
  }
  var MATH = /[A-Za-z0-9\u2212\-+\u00d7\u00f7=().,\/\u00b2\u00b3\u2074\u2075\u207f\u207b\u00b9\u00b7|;:\u2192\u2080-\u2089 ]*[0-9A-Za-z][A-Za-z0-9\u2212\-+\u00d7\u00f7=().,\/\u00b2\u00b3\u2074\u2075\u207f\u207b\u00b9\u00b7|;:\u2192\u2080-\u2089 ]*/g;
  function bdNode(s) { var f = document.createDocumentFragment(), last = 0, m; MATH.lastIndex = 0; s = String(s);
    while ((m = MATH.exec(s))) { var c = m[0].replace(/^[\s:;,.|]+/, '').replace(/[\s:;,.]+$/, ''); if (!c || !/[0-9A-Za-z]/.test(c)) continue; var at = m.index + m[0].indexOf(c);
      f.appendChild(document.createTextNode(s.slice(last, at))); var b = document.createElement('bdi'); b.setAttribute('dir', 'ltr'); b.textContent = c; f.appendChild(b); last = at + c.length; }
    f.appendChild(document.createTextNode(s.slice(last))); return f; }
  function put(el, s, on) { if (!on) { el.appendChild(document.createTextNode(s)); return; } el.appendChild(bdNode(s)); }
  function build(qs, panel) {
    panel.innerHTML = ''; var done = 0, right = 0;
    var intro = document.createElement('p'); intro.className = 'st-intro'; intro.textContent = 'جاوب على ' + (qs.length === 1 ? 'سؤال' : qs.length + ' أسئلة') + ' من الشرح اللي فات.'; panel.appendChild(intro);
    var sc = document.createElement('div'); sc.className = 'st-sc'; sc.style.display = 'none';
    qs.forEach(function (q) {
      var box = document.createElement('div'); box.className = 'st-q';
      var t = document.createElement('p'); t.className = 'st-qt'; put(t, q.q, /^gx-/.test(q.id)); box.appendChild(t);
      var why = document.createElement('div'); why.className = 'st-why'; why.style.display = 'none';
      var btns = [];
      q.o.forEach(function (o, i) {
        var b = document.createElement('button'); b.type = 'button'; b.className = 'st-o';
        var ic = document.createElement('i'); ic.setAttribute('aria-hidden', 'true'); ic.textContent = ''; b.appendChild(ic);
        put(b, o, /^gx-/.test(q.id)); btns.push([b, ic]);
        b.addEventListener('click', function () {
          btns.forEach(function (p) { p[0].disabled = true; });
          var ok = i === q.a; done++; if (ok) right++;
          b.classList.add(ok ? 'ok' : 'no'); ic.textContent = ok ? '✓' : '✗';
          if (!ok) { var c = btns[q.a]; c[0].classList.add('ok'); c[1].textContent = '✓'; }
          var w = (!ok && q.k !== 'tf' && q.wrong && q.wrong[i]) ? q.wrong[i] + ' ' : '';
          why.textContent = ''; put(why, (ok ? 'صح. ' : 'غلط. ') + w + q.why, /^gx-/.test(q.id)); why.style.display = '';
          if (done === qs.length) { sc.textContent = 'جاوبت ' + right + ' من ' + qs.length + ' صح.'; sc.style.display = ''; }
        });
        box.appendChild(b);
      });
      box.appendChild(why); panel.appendChild(box);
    });
    panel.appendChild(sc);
  }
  function apply() {
    if (!D || busy) return; busy = true;
    try {
      document.querySelectorAll('.bm-topic, .mc-card').forEach(function (card) {
        if (card.querySelector('.st-btn')) return;
        var sid = D.T[titleOf(card)]; var qs = sid && D.t[sid]; if (!qs || !qs.length) return;
        var b = document.createElement('button'); b.type = 'button'; b.className = 'st-btn'; b.textContent = 'اختبر نفسك'; b.setAttribute('aria-expanded', 'false');
        var panel = document.createElement('div'); panel.className = 'st-panel'; panel.style.display = 'none';
        b.addEventListener('click', function (e) {
          e.stopPropagation();
          var open = panel.style.display === 'none';
          if (open && !panel.firstChild) build(qs, panel);
          panel.style.display = open ? '' : 'none'; b.textContent = open ? 'اقفل الاختبار' : 'اختبر نفسك'; b.setAttribute('aria-expanded', open ? 'true' : 'false');
        });
        var bar = card.querySelector('.bm-tbar');
        if (bar) { bar.appendChild(b); bar.parentNode.insertBefore(panel, bar.nextSibling); return; }
        var simple = card.querySelector('.bm-simple, .mc-cs'); var reveal = card.querySelector('.bm-reveal');
        var row = document.createElement('div'); row.style.cssText = 'display:flex;flex-wrap:wrap;gap:4px;margin:6px 0'; row.appendChild(b);
        var after = card.querySelector('.cs-tutor, .mc-playrow') || simple; if (!after) return;
        after.parentNode.insertBefore(row, after.nextSibling); row.parentNode.insertBefore(panel, row.nextSibling);
      });
    } finally { busy = false; }
  }
  function start() {
    fetch('/smsm/' + BOOK + '/study-audio/selftest.json?v=5').then(function (r) { return r.json(); }).then(function (j) {
      D = j; apply(); var pend = false;
      new MutationObserver(function () { if (pend) return; pend = true; setTimeout(function () { pend = false; apply(); }, 150); }).observe(document.getElementById('root') || document.body, { childList: true, subtree: true });
    }).catch(function () {});
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start); else start();
})();

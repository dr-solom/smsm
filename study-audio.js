/* Adds play buttons to the business-math study page (compiled bundle is not touched).
   Clip key: audio/business-math-study/ch<N>/ch<N>-s<NN>-<simple|detailed>.mp3 ; ready ids: business-math/study-audio/ready.json */
(function () {
  var BOOK = /\/smsm\/([\w-]+)\/study/.exec(location.pathname); BOOK = BOOK ? BOOK[1] : 'business-math';
  var BASE = 'https://ipjdzvnoomdbfkyxtett.supabase.co/storage/v1/object/public/audio/audio/' + BOOK + '-study/';
  var HEADS = null, READY = null, cur = null, curBtn = null, obs = null, busy = false;
  var css = document.createElement('style');
  css.textContent = '.bm-play{display:inline-flex;align-items:center;gap:6px;margin:6px 8px 2px;padding:5px 12px;border:1px solid currentColor;border-radius:999px;background:transparent;color:inherit;font:inherit;font-size:14px;font-weight:700;cursor:pointer;opacity:.9}.bm-play[data-on="1"]{background:rgba(31,107,79,.15)}';
  document.head.appendChild(css);
  function chapter() {
    var mh = document.querySelector('.mc-chhead'); if (mh && HEADS) { var tt = (mh.innerText || mh.textContent).replace(/\s+/g, ' ').trim(); return HEADS[tt] || 0; }
    if (HEADS) { var hd = document.querySelector('.bm-head'); var t = hd ? hd.textContent.replace(/\s+/g, ' ').trim() : ''; for (var k in HEADS) if (t.indexOf(k) === 0) return HEADS[k]; return 0; }
    var h = document.querySelector('.bm-head .bm-bignum'); var n = h ? parseInt(h.textContent, 10) : 0; return n > 0 ? n : 0; }
  function stop() { if (cur) { try { cur.pause(); } catch (e) {} } if (curBtn) { curBtn.dataset.on = '0'; curBtn.textContent = curBtn.dataset.lbl; } cur = null; curBtn = null; }
  function mk(id, kind) {
    var b = document.createElement('button'); b.type = 'button'; b.className = 'bm-play'; b.dataset.id = id;
    b.dataset.lbl = kind === 'simple' ? '🔊 اسمع الشرح المبسط' : '🔊 اسمع الشرح التفصيلي'; b.textContent = b.dataset.lbl;
    b.addEventListener('click', function (e) {
      e.stopPropagation();
      if (curBtn === b) { stop(); return; }
      stop();
      var m = /^ch(\d+)-/.exec(id); cur = new Audio(BASE + 'ch' + m[1] + '/' + id + '.mp3'); curBtn = b; b.dataset.on = '1'; b.textContent = '⏹ إيقاف';
      cur.onended = stop; cur.onerror = function () { stop(); };
      cur.play().catch(function () { stop(); });
    });
    return b;
  }
  function apply() {
    if (!READY || busy) return; busy = true;
    try {
      var ch = chapter();
      if (ch && document.querySelector('.mc-card')) document.querySelectorAll('.mc-card').forEach(function (card, idx) {
        var sid = 'ch' + ch + '-s' + (idx + 1 < 10 ? '0' : '') + (idx + 1), cs = card.querySelector('.mc-cs'); if (!cs) return;
        var row = card.querySelector('.mc-playrow'), want = ['simple', 'detailed'].filter(function (k) { return READY[sid + '-' + k]; });
        if (!want.length) return;
        if (row && row.dataset.k === sid + ':' + want.join()) return;
        if (row) row.remove();
        row = document.createElement('div'); row.className = 'mc-playrow'; row.dataset.k = sid + ':' + want.join(); row.style.cssText = 'display:flex;flex-wrap:wrap;gap:4px;margin:4px 0';
        want.forEach(function (k) { row.appendChild(mk(sid + '-' + k, k)); });
        cs.parentNode.insertBefore(row, cs.nextSibling);
      });
      if (ch) document.querySelectorAll('.bm-topic').forEach(function (t) {
        var n = parseInt((t.querySelector('.bm-n') || {}).textContent, 10); if (!n) return;
        var sid = 'ch' + ch + '-s' + (n < 10 ? '0' : '') + n;
        [['simple', '.bm-simple'], ['detailed', '.bm-detail']].forEach(function (p) {
          var box = t.querySelector(p[1]); var id = sid + '-' + p[0];
          if (!box || !READY[id]) return;
          var old = box.querySelector('.bm-play');
          if (old && old.dataset.id === id) return;
          if (old) old.remove();
          var b = mk(id, p[0]); var tag = box.querySelector('.bm-tag');
          if (tag && tag.nextSibling) box.insertBefore(b, tag.nextSibling); else box.appendChild(b);
        });
      });
    } finally { busy = false; }
  }
  function start() {
    fetch('/smsm/' + BOOK + '/study-audio/ready.json', { cache: 'no-cache' }).then(function (r) { return r.json(); }).then(function (j) {
      READY = {}; HEADS = j.heads || null; (j.ids || []).forEach(function (i) { READY[i] = 1; });
      apply(); var pend = false;
      obs = new MutationObserver(function () { if (pend) return; pend = true; setTimeout(function () { pend = false; apply(); }, 120); });
      obs.observe(document.getElementById('root') || document.body, { childList: true, subtree: true });
    }).catch(function () {});
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start); else start();
})();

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

  /* ---- tutor caption bar: shows the text being read while a clip plays. Sentence changes follow the audio's playback position proportionally to sentence length, so they are approximate, not word-aligned. ---- */
  var CAP = { el: null, audio: null, sents: [], w: [], timer: 0 };
  (function () {
    var st = document.createElement('style');
    st.textContent = '#sa-cap{position:fixed;left:8px;right:8px;top:calc(6px + env(safe-area-inset-top,0px));z-index:50;display:none;direction:rtl;background:var(--paper,#fdf6e3);color:var(--ink,#2b2118);border:2px solid var(--ink,#2b2118);border-radius:14px;box-shadow:0 4px 0 rgba(0,0,0,.25);padding:8px 10px;max-height:34vh;overflow:auto;font-family:inherit}#sa-cap[data-on="1"]{display:block}#sa-cap .sa-row{display:flex;align-items:center;gap:8px}#sa-cap .sa-av{flex:0 0 40px;width:40px;height:40px;border-radius:50%;border:2px solid var(--ink,#2b2118);background:#fff;display:flex;align-items:center;justify-content:center;font-size:22px;overflow:hidden}#sa-cap[data-play="1"] .sa-av{animation:sa-p 1.2s ease-in-out infinite}@keyframes sa-p{50%{transform:scale(1.07)}}@media (prefers-reduced-motion:reduce){#sa-cap[data-play="1"] .sa-av{animation:none}}#sa-cap .sa-t{flex:1;min-width:0}#sa-cap .sa-h{font-size:12px;font-weight:800;opacity:.75;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}#sa-cap .sa-s{font-size:16px;line-height:1.7;font-weight:700;margin-top:2px}#sa-cap .sa-b{height:6px;border:1.5px solid var(--ink,#2b2118);border-radius:99px;margin-top:6px;overflow:hidden;background:#fff}#sa-cap .sa-b i{display:block;height:100%;width:0;background:var(--green,#1f6b4f)}#sa-cap button{flex:0 0 auto;min-width:44px;min-height:44px;border:2px solid var(--ink,#2b2118);border-radius:10px;background:#fff;color:inherit;font:inherit;font-size:16px;font-weight:800;cursor:pointer}#sa-cap{padding:4px 8px;max-height:none;overflow:visible;border-radius:12px;border-width:1.5px;box-shadow:0 2px 0 rgba(0,0,0,.2)}#sa-cap .sa-row{gap:6px}#sa-cap .sa-av{flex:0 0 28px;width:28px;height:28px;font-size:16px;border-width:1.5px}#sa-cap .sa-h{display:none}#sa-cap .sa-s{font-size:14px;line-height:1.4;margin-top:0;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}#sa-cap .sa-b{height:4px;margin-top:3px}#sa-cap button{min-width:40px;min-height:40px;font-size:15px;border-radius:9px}#sa-cap[data-min="1"]{left:auto;right:auto;width:auto;top:calc(6px + env(safe-area-inset-top,0px));left:8px;padding:3px 4px}#sa-cap[data-min="1"] .sa-av,#sa-cap[data-min="1"] .sa-t,#sa-cap[data-min="1"] .sa-mn{display:none}#sa-cap .sa-ex{display:none}#sa-cap[data-min="1"] .sa-ex{display:inline-block}';
    document.head.appendChild(st);
    var s2 = document.createElement('style'); s2.textContent = '#sa-cap .sa-av{flex:0 0 44px;width:44px;height:44px;background:var(--paper,#fbf6e6)}#sa-cap .sa-av svg{display:block}#sa-cap .sa-av svg .fig,#sa-cap .sa-av svg .eyes-open{animation-play-state:paused}#sa-cap[data-play="1"] .sa-av svg .fig,#sa-cap[data-play="1"] .sa-av svg .eyes-open{animation-play-state:running}#sa-cap[data-play="1"] .sa-av{animation:sa-bob 1.1s ease-in-out infinite}@keyframes sa-bob{50%{transform:translateY(-2px) scale(1.05)}}@media (prefers-reduced-motion:reduce){#sa-cap[data-play="1"] .sa-av{animation:none}}'; document.head.appendChild(s2);
  })();
  function capEnsure() {
    if (CAP.el) return CAP.el;
    var d = document.createElement('div'); d.id = 'sa-cap'; d.setAttribute('role', 'status');
    d.innerHTML = '<div class="sa-row"><div class="sa-av" aria-hidden="true">🎓</div><div class="sa-t"><div class="sa-h"></div><div class="sa-s" aria-live="off"></div><div class="sa-b"><i></i></div></div><button type="button" class="sa-pp" aria-label="إيقاف مؤقت">⏸</button><button type="button" class="sa-mn" aria-label="تصغير">▾</button><button type="button" class="sa-ex" aria-label="تكبير">▴</button><button type="button" class="sa-x" aria-label="إغلاق">✕</button></div>';
    document.body.appendChild(d);
    d.querySelector('.sa-pp').addEventListener('click', function () { var a = CAP.audio; if (!a) return; if (a.paused) a.play().catch(function () {}); else a.pause(); });
    d.querySelector('.sa-x').addEventListener('click', function () { stop(); }); d.querySelector('.sa-mn').addEventListener('click', function () { d.dataset.min = '1'; capPad(); }); d.querySelector('.sa-ex').addEventListener('click', function () { d.dataset.min = '0'; capPad(); });
    CAP.el = d; return d;
  }
  function capSplit(t) { return (t || '').replace(/\s+/g, ' ').trim().split(/(?<=[.!؟?۔:])\s+/).filter(function (x) { return x.length > 1; }); }
  function capTick() {
    var a = CAP.audio, d = CAP.el; if (!a || !d) return;
    var dur = a.duration, t = a.currentTime, f = dur > 0 ? Math.min(1, t / dur) : 0;
    d.querySelector('.sa-b i').style.width = Math.round(f * 100) + '%';
    if (CAP.sents.length) { var tot = CAP.w.reduce(function (x, y) { return x + y; }, 0), acc = 0, i = 0; for (; i < CAP.sents.length - 1; i++) { acc += CAP.w[i]; if (f * tot < acc) break; } if (CAP.idx !== i) { CAP.idx = i; d.querySelector('.sa-s').textContent = CAP.sents[i]; capPad(); } }
    d.querySelector('.sa-pp').textContent = a.paused ? '▶' : '⏸'; d.querySelector('.sa-pp').setAttribute('aria-label', a.paused ? 'كمّل' : 'إيقاف مؤقت'); d.dataset.play = a.paused ? '0' : '1';
  }
  function capStart(audio, title, kind, text) {
    var d = capEnsure(); CAP.audio = audio; CAP.sents = capSplit(text); CAP.w = CAP.sents.map(function (x) { return x.length; }); CAP.idx = -1;
    d.querySelector('.sa-h').textContent = 'SMSM بيشرحلك' + (title ? ' · ' + title : '') + (kind === 'simple' ? ' (مبسط)' : ' (تفصيلي)');
    d.querySelector('.sa-s').textContent = CAP.sents.length ? '' : 'بيقرأ الشرح...';
    d.dataset.min = '0'; d.dataset.on = '1'; d.dataset.play = '1'; clearInterval(CAP.timer); CAP.timer = setInterval(capTick, 250); capPad();
    if (!d.querySelector('.sa-av svg')) { var av = d.querySelector('.sa-av'); (window.__saFig = window.__saFig || fetch('/smsm/acct-fig.svg?v=1').then(function (r) { return r.text(); })).then(function (t) { if (av.querySelector('svg')) return; av.innerHTML = t; var sv = av.querySelector('svg'); if (sv) { sv.setAttribute('viewBox', '35 0 130 130'); sv.style.width = '100%'; sv.style.height = '100%'; } }).catch(function () {}); }
    capTick();
  }
  var SEGS = {};
  function capLoad(id, audio) {   // the real spoken text comes from the study-audio JSON of that chapter
    var m = /^ch(\d+)-/.exec(id); if (!m) return;
    var go = function (segs) { var x = segs[id]; if (!x || CAP.audio !== audio) return; var t = String(x.text || '').replace(/^\s*[-•]\s+/gm, ''); CAP.sents = capSplit(t); CAP.w = CAP.sents.map(function (q) { return q.length; }); CAP.idx = -1; if (x.title) CAP.el.querySelector('.sa-h').textContent = 'SMSM بيشرحلك · ' + String(x.title).slice(0, 60) + (x.kind === 'simple' ? ' (مبسط)' : ' (تفصيلي)'); capTick(); };
    if (SEGS[m[1]]) return go(SEGS[m[1]]);
    fetch('/smsm/' + BOOK + '/study-audio/ch' + m[1] + '.json').then(function (r) { return r.json(); }).then(function (j) { var o = {}; (j.segments || []).forEach(function (x) { o[x.id] = x; }); SEGS[m[1]] = o; go(o); }).catch(function () {});
  }
  function capStop() { clearInterval(CAP.timer); CAP.audio = null; if (CAP.el) { CAP.el.dataset.on = '0'; CAP.el.dataset.play = '0'; } document.body.style.paddingTop = ''; }
  function capPad() { if (!CAP.el) return; document.body.style.paddingTop = CAP.el.dataset.on === '1' ? (CAP.el.getBoundingClientRect().height + 20) + 'px' : ''; }
  window.addEventListener('resize', function () { capPad(); });
  function capText(b) {
    var box = b.closest('.bm-simple, .bm-detail, .mc-cs, .mc-full'), card = b.closest('.bm-topic, .mc-card'), kind = b.dataset.id.slice(-6) === 'simple' ? 'simple' : 'detailed', t = '', ttl = '';
    if (card) { var h = card.querySelector('h3, .mc-ct'); ttl = h ? (h.textContent || '').replace(/\s+/g, ' ').trim().slice(0, 60) : '';
      var sel = card.matches('.mc-card') ? (kind === 'simple' ? '.mc-cs' : '.mc-full') : (kind === 'simple' ? '.bm-simple' : '.bm-detail'); var src = card.querySelector(sel); if (src) { var c = src.cloneNode(true); c.querySelectorAll('button,.bm-tag,.mc-playrow,.bm-play').forEach(function (x) { x.remove(); }); t = c.innerText || c.textContent || ''; } }
    return { title: ttl, text: t, kind: kind };
  }
  function stop() { if (cur) { try { cur.pause(); } catch (e) {} } if (curBtn) { curBtn.dataset.on = '0'; curBtn.textContent = curBtn.dataset.lbl; } cur = null; curBtn = null; capStop(); }
  function mk(id, kind) {
    var b = document.createElement('button'); b.type = 'button'; b.className = 'bm-play'; b.dataset.id = id;
    b.dataset.lbl = kind === 'simple' ? '🔊 اسمع الشرح المبسط' : '🔊 اسمع الشرح التفصيلي'; b.textContent = b.dataset.lbl;
    b.addEventListener('click', function (e) {
      e.stopPropagation();
      if (curBtn === b) { stop(); return; }
      stop();
      var m = /^ch(\d+)-/.exec(id); cur = new Audio(BASE + 'ch' + m[1] + '/' + id + '.mp3'); curBtn = b; b.dataset.on = '1'; b.textContent = '⏹ إيقاف';
      var ct = capText(b); capStart(cur, ct.title, ct.kind, ct.text); capLoad(id, cur);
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

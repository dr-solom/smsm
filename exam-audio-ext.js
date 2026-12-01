/* Immediate answer feedback + question audio for the compiled exam pages
   (org-behavior, computer-applications; harmless elsewhere).
   Touches no compiled bundle and never changes the app's own marking or scoring:
   it reads the question text, looks it up in that book's bank, and renders its own
   feedback panel under the options. Audio appears only when the clip exists in
   ready-q.json, so a book with no generated clips shows feedback but no play button. */
(function () {
  var m = /\/smsm\/([\w-]+)\/exam/.exec(location.pathname); if (!m) return;
  var BOOK = m[1];
  var BASE = 'https://ipjdzvnoomdbfkyxtett.supabase.co/storage/v1/object/public/audio/audio/' + BOOK + '/';
  var MAP = null, READY = {}, loading = false, cur = null, curBtn = null;

  function norm(t) {
    return String(t || '').replace(/[\u064B-\u0652\u0640]/g, '').replace(/[إأآا]/g, 'ا')
      .replace(/ى/g, 'ي').replace(/ة/g, 'ه').replace(/[أإآ]/g, 'ا')
      .replace(/[٠-٩]/g, function (d) { return String('٠١٢٣٤٥٦٧٨٩'.indexOf(d)); })
      .replace(/\s+/g, ' ').trim();
  }
  function clipUrl(id) { var c = /-c(\d+)-/.exec(id); return c ? BASE + 'ch' + c[1] + '/' + id + '.mp3' : ''; }

  function style() {
    if (document.getElementById('exa-css')) return;
    var s = document.createElement('style'); s.id = 'exa-css';
    s.textContent = [
      '.exa-fb{margin:10px 0 4px;padding:10px 12px;border:2px solid #2b2118;border-radius:12px;background:#fdf6e3;color:#2b2118;font-size:15px;line-height:1.75}',
      '.exa-fb.ok{border-color:#1f6b4f;background:rgba(31,107,79,.10)}',
      '.exa-fb.no{border-color:#a4482c;background:rgba(164,72,44,.10)}',
      '.exa-fb h5{margin:0 0 6px;font-size:15px;font-weight:800}',
      '.exa-fb p{margin:4px 0 0}',
      '.exa-play{display:inline-flex;align-items:center;gap:6px;margin:8px 0 0;padding:5px 12px;border:1px solid currentColor;border-radius:999px;background:transparent;color:inherit;font:inherit;font-size:14px;font-weight:700;cursor:pointer;opacity:.9}',
      '.exa-play[data-on="1"]{background:rgba(31,107,79,.15)}'
    ].join('');
    document.head.appendChild(s);
  }

  function stop() {
    if (cur) { try { cur.pause(); } catch (e) {} }
    if (curBtn) { curBtn.dataset.on = '0'; curBtn.textContent = curBtn.dataset.lbl; }
    cur = null; curBtn = null;
  }
  function playBtn(id) {
    var b = document.createElement('button');
    b.type = 'button'; b.className = 'exa-play'; b.dataset.lbl = '🔊 اسمع الشرح'; b.textContent = b.dataset.lbl;
    b.addEventListener('click', function (e) {
      e.stopPropagation(); e.preventDefault();
      if (curBtn === b) { stop(); return; }
      stop();
      var u = clipUrl(id); if (!u) return;
      cur = new Audio(u); curBtn = b; b.dataset.on = '1'; b.textContent = '⏹ إيقاف';
      cur.onended = stop; cur.onerror = stop;
      try { cur.play().catch(stop); } catch (e2) { stop(); }
    });
    return b;
  }

  /* ---- bank lookup: text -> question, duplicate-safe ---- */
  function load() {
    if (MAP || loading) return; loading = true;
    fetch('/smsm/' + BOOK + '/study-audio/ready-q.json', { cache: 'no-cache' })
      .then(function (r) { return r.ok ? r.json() : null; })
      .then(function (j) { (j && j.ids || []).forEach(function (i) { READY[i] = 1; }); })
      .catch(function () {})
      .then(function () { return fetch('/smsm/banks/' + BOOK + '/index.json', { cache: 'no-cache' }); })
      .then(function (r) { return r.ok ? r.json() : null; })
      .then(function (ix) {
        if (!ix) { loading = false; return; }
        var list = (ix.chapters || []).filter(function (c) { return c.shard; });
        return Promise.all(list.map(function (c) {
          return fetch('/smsm/banks/' + BOOK + '/' + c.shard, { cache: 'no-cache' })
            .then(function (r) { return r.json(); }).catch(function () { return { questions: [] }; });
        })).then(function (shards) {
          var map = {}, dup = {};
          shards.forEach(function (s) {
            (s.questions || []).forEach(function (q) {
              if (!q || !q.id || !q.q) return;
              var k = norm(q.q);
              if (map[k] && map[k].id !== q.id) dup[k] = 1; else map[k] = q;
            });
          });
          Object.keys(dup).forEach(function (k) { delete map[k]; });  /* ambiguous: fail closed */
          MAP = map; loading = false; style(); scan();
        });
      }).catch(function () { loading = false; });
  }

  /* ---- exam mode: immediate feedback under the options ---- */
  function optionIndex(card, opt) {
    var opts = Array.prototype.slice.call(card.querySelectorAll('.ox-opt'));
    return opts.indexOf(opt);
  }
  function feedback(card, q, chosen) {
    var old = card.querySelector('.exa-fb'); if (old) old.parentNode.removeChild(old);
    var a = (typeof q.a === 'number') ? q.a : -1;
    if (a < 0) return;                       /* essay or unknown key: no judgement */
    var right = (chosen === a);
    var box = document.createElement('div');
    box.className = 'exa-fb ' + (right ? 'ok' : 'no');
    var h = document.createElement('h5');
    h.textContent = right ? '✓ إجابة صحيحة' : '✕ إجابة غلط — الصح: ' + String((q.o || [])[a] || '').slice(0, 120);
    box.appendChild(h);
    var why = q.why || (q.wrong && q.wrong[chosen]) || '';
    if (why) { var p = document.createElement('p'); p.textContent = String(why).replace(/\s+/g, ' ').trim(); box.appendChild(p); }
    box.dataset.qid = q.id;
    if (READY[q.id]) box.appendChild(playBtn(q.id));
    var anchor = card.querySelector('.ox-opt:last-of-type');
    var row = card.querySelector('.ox-row');
    if (row && row.parentNode === card) card.insertBefore(box, row); else card.appendChild(box);
    return box;
  }
  document.addEventListener('click', function (e) {
    var opt = e.target && e.target.closest ? e.target.closest('.ox-opt') : null;
    if (!opt) return;
    var card = opt.closest('.ox-card'); if (!card) return;
    if (card.querySelector('.ox-why')) return;      /* review mode: the app already shows it */
    load(); if (!MAP) return;
    var qEl = card.querySelector('.ox-q'); if (!qEl) return;
    var q = MAP[norm(qEl.textContent)]; if (!q) return;
    var idx = optionIndex(card, opt); if (idx < 0) return;
    setTimeout(function () { feedback(card, q, idx); }, 30);
  }, true);

  /* ---- review mode: audio inside the app's own explanation block ---- */
  var QTEXT = '.ox-q, .ex-q-text';           /* org-behavior markup, computer-applications markup */
  var WHY = '.ox-why, .ex-explain';          /* their own explanation blocks */
  function scan() {
    if (!MAP) return;
    /* a panel left over from the previous question must never sit under a new one */
    document.querySelectorAll('.exa-fb').forEach(function (f) {
      var card = f.closest('.ox-card') || f.parentNode;
      var qEl = card ? card.querySelector(QTEXT) : null;
      var q = qEl ? MAP[norm(qEl.textContent)] : null;
      if (!q || q.id !== f.dataset.qid) { if (f.parentNode) f.parentNode.removeChild(f); }
    });
    /* audio inside whichever explanation block that page uses; computer-applications already shows
       its own answer and explanation right after an answer, so nothing is added there but sound */
    document.querySelectorAll(WHY).forEach(function (w) {
      if (w.dataset.exa) return;
      var scope = w.closest('.ox-card, .ex-q') || w.parentNode;
      var qEl = scope ? scope.querySelector(QTEXT) : null; if (!qEl) return;
      var q = MAP[norm(qEl.textContent)]; if (!q) return;
      w.dataset.exa = q.id;
      if (READY[q.id]) w.appendChild(playBtn(q.id));
    });
  }
  function boot() { style(); load(); new MutationObserver(function () { scan(); }).observe(document.body, { childList: true, subtree: true }); }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot); else boot();
})();

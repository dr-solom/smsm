/* Question audio for the compiled exam pages (org-behavior, computer-applications, legal, management).
   Touches no compiled bundle: it maps the visible question text back to its bank id and adds a play
   button only when that id's clip exists in ready-q.json, so a book with no generated clips shows nothing. */
(function () {
  var m = /\/smsm\/([\w-]+)\/exam/.exec(location.pathname); if (!m) return;
  var BOOK = m[1];
  var BASE = 'https://ipjdzvnoomdbfkyxtett.supabase.co/storage/v1/object/public/audio/audio/' + BOOK + '/';
  var MAP = null, cur = null, curBtn = null;
  function norm(t) {
    return String(t || '').replace(/[\u064B-\u0652\u0640]/g, '').replace(/[إأآا]/g, 'ا')
      .replace(/ى/g, 'ي').replace(/ة/g, 'ه').replace(/\s+/g, ' ').trim();
  }
  function clipUrl(id) { var c = /-c(\d+)-/.exec(id); return c ? BASE + 'ch' + c[1] + '/' + id + '.mp3' : ''; }
  function style() {
    var s = document.createElement('style');
    s.textContent = '.exa-play{display:inline-flex;align-items:center;gap:6px;margin:6px 0 2px;padding:5px 12px;border:1px solid currentColor;border-radius:999px;background:transparent;color:inherit;font:inherit;font-size:14px;font-weight:700;cursor:pointer;opacity:.9}.exa-play[data-on="1"]{background:rgba(31,107,79,.15)}';
    document.head.appendChild(s);
  }
  function stop() {
    if (cur) { try { cur.pause(); } catch (e) {} }
    if (curBtn) { curBtn.dataset.on = '0'; curBtn.textContent = curBtn.dataset.lbl; }
    cur = null; curBtn = null;
  }
  function mkBtn(id) {
    var b = document.createElement('button');
    b.type = 'button'; b.className = 'exa-play'; b.dataset.lbl = '🔊 اسمع الشرح'; b.textContent = b.dataset.lbl;
    b.addEventListener('click', function (e) {
      e.stopPropagation(); e.preventDefault();
      if (curBtn === b) { stop(); return; }
      stop();
      var u = clipUrl(id); if (!u) return;
      cur = new Audio(u); curBtn = b; b.dataset.on = '1'; b.textContent = '⏹ إيقاف';
      cur.onended = stop; cur.onerror = stop;
      cur.play().catch(stop);
    });
    return b;
  }
  function scan() {
    if (!MAP) return;
    /* the explanation block (.ox-why) is what appears after answering, right or wrong:
       put the button there so the audio never shows without its written explanation */
    document.querySelectorAll('.ox-why').forEach(function (w) {
      if (w.dataset.exa) return;
      var card = w.closest('.ox-card') || w.parentNode;
      var q = card ? card.querySelector('.ox-q') : null;
      if (!q) return;
      var id = MAP[norm(q.textContent)];
      if (!id) return;
      w.dataset.exa = id;
      var b = mkBtn(id);
      w.appendChild(b);
    });
  }
  fetch('/smsm/' + BOOK + '/study-audio/ready-q.json', { cache: 'no-cache' })
    .then(function (r) { return r.ok ? r.json() : null; })
    .then(function (j) {
      var ids = (j && j.ids) || [];
      if (!ids.length) return;                       /* no question clips for this book yet */
      var want = {}; ids.forEach(function (i) { want[i] = 1; });
      var chs = {}; ids.forEach(function (i) { var c = /-c(\d+)-/.exec(i); if (c) chs[c[1]] = 1; });
      return fetch('/smsm/banks/' + BOOK + '/index.json', { cache: 'no-cache' }).then(function (r) { return r.json(); })
        .then(function (ix) {
          var list = (ix.chapters || []).filter(function (c) { return chs[String(c.n)] && c.shard; });
          return Promise.all(list.map(function (c) {
            return fetch('/smsm/banks/' + BOOK + '/' + c.shard, { cache: 'no-cache' })
              .then(function (r) { return r.json(); }).catch(function () { return { questions: [] }; });
          })).then(function (shards) {
            MAP = {};
            shards.forEach(function (s) {
              (s.questions || []).forEach(function (q) {
                if (!q.id || !want[q.id] || !q.q) return;
                var k = norm(q.q);
                /* two bank questions can share the same text: never pick one of them silently */
                MAP[k] = (MAP[k] === undefined) ? q.id : (MAP[k] === q.id ? q.id : 'AMBIG');
              });
            });
            Object.keys(MAP).forEach(function (k) { if (MAP[k] === 'AMBIG') delete MAP[k]; });
            style(); scan();
            new MutationObserver(scan).observe(document.body, { childList: true, subtree: true });
          });
        });
    }).catch(function () {});
})();

/* SMSM book table of contents (فهرس الكتاب)
   Injected feature: floating 📑 button on study pages.
   Opens a panel with chapters + topics harvested live from the book app.
   Tapping a topic drives the book's own chapter buttons and scrolls to it. */
(function () {
  'use strict';
  if (window.__btocLoaded) return; window.__btocLoaded = true;

  var sleep = function (ms) { return new Promise(function (r) { setTimeout(r, ms); }); };
  function root() { return document.getElementById('root') || document.body; }
  function txt(e) { return (e.textContent || '').replace(/\s+/g, ' ').trim(); }
  function cleanTopic(t) { return t.replace(/^\d{1,2}\s*[.\-–]?\s*/, ''); }
  function chapNum(h2) { var m = h2.match(/الفصل\s*([0-9٠-٩]+)/); if (!m) return null; return parseInt(m[1].replace(/[٠-٩]/g, function (d) { return '٠١٢٣٤٥٦٧٨٩'.indexOf(d); }), 10); }

  function navButtons() {
    var all = Array.prototype.slice.call(root().querySelectorAll('button')).filter(function (b) {
      if (!b.offsetParent) return false;
      if (b.closest('.btoc') || b.closest('.btoc-fab')) return false;
      return true;
    });
    var parts = all.filter(function (b) { return b.classList.contains('cs-book'); });
    var chaps = all.filter(function (b) { return b.classList.contains('bm-chap'); });
    if (!parts.length && !chaps.length) {
      parts = all.filter(function (b) { return /الباب|الجزء/.test(txt(b)); });
      chaps = all.filter(function (b) { return /^\d{1,2}\s*\D/.test(txt(b)) && !/الباب|الجزء/.test(txt(b)); });
    }
    return { parts: parts, chapters: chaps };
  }
  function currentPart() {
    var nb = navButtons();
    var on = nb.parts.find(function (b) { return b.classList.contains('on'); });
    return on ? txt(on) : null;
  }
  function leadingNum(t) { var m = t.match(/^\s*(\d{1,2})/); return m ? parseInt(m[1], 10) : null; }

  async function waitChange(prevH2, prevH3) {
    for (var w = 0; w < 15; w++) {
      await sleep(100);
      var h2el = root().querySelector('h2');
      var h2 = h2el ? txt(h2el) : '';
      var h3el = root().querySelector('h3');
      var h3 = h3el ? txt(h3el) : '';
      if (h2 !== prevH2 || h3 !== prevH3) return;
    }
  }

  function partInfo(btn) {
    var sm = btn.querySelector('small'); var sub = sm ? txt(sm) : '';
    var c = btn.cloneNode(true); var s2 = c.querySelector('small'); if (s2) s2.remove();
    return { title: txt(c), sub: sub };
  }
  function readChapter() {
    var h2el = root().querySelector('h2');
    var topics = Array.prototype.slice.call(root().querySelectorAll('h3')).map(txt).filter(Boolean);
    return { ch: h2el ? txt(h2el) : '', topics: topics };
  }
  async function pick(btn) {
    if (btn.classList.contains('on')) return;
    var a0 = root().querySelector('h2'), a1 = root().querySelector('h3');
    btn.click(); await waitChange(a0 ? txt(a0) : '', a1 ? txt(a1) : ''); await sleep(200);
  }
  /* harvest: walks the book's own navigation. Parts (cs-book buttons, when the book has them) -> chapters (bm-chap buttons) -> topics (h3). Nothing is invented: a book without part buttons yields chapters only. */
  async function harvest() {
    var out = [];
    var nb0 = navButtons();
    if (!nb0.chapters.length && !nb0.parts.length) {
      var one = readChapter();
      if (one.ch && one.topics.length) out.push({ ch: one.ch, partIdx: -1, chIdx: -1, part: null, topics: one.topics });
      return out;
    }
    var nParts = nb0.parts.length;
    var infos = nb0.parts.map(partInfo);
    for (var p = 0; p < Math.max(nParts, 1); p++) {
      if (nParts) { var pb = navButtons().parts[p]; if (!pb) break; await pick(pb); }
      var nCh = navButtons().chapters.length;
      if (!nCh) { var r0 = readChapter(); if (r0.ch) out.push({ ch: r0.ch, partIdx: p, chIdx: -1, part: nParts ? infos[p] : null, topics: r0.topics }); continue; }
      var rows = [], seen = {};
      var cur = readChapter();   // the chapter the part opens on (it can be a cancelled one whose button is hidden)
      for (var c = 0; c < nCh; c++) {
        var cb = navButtons().chapters[c]; if (!cb) break;
        await pick(cb);
        var r = readChapter(); seen[r.ch] = 1;
        rows.push({ ch: r.ch, partIdx: nParts ? p : -1, chIdx: c, part: nParts ? infos[p] : null, topics: r.topics, btn: txt(cb) });
      }
      if (cur.ch && !seen[cur.ch] && cur.topics.length) { rows.push({ ch: cur.ch, partIdx: nParts ? p : -1, chIdx: -1, part: nParts ? infos[p] : null, topics: cur.topics }); }
      if (rows.every(function (x) { return chapNum(x.ch) != null; })) rows.sort(function (a, b) { return chapNum(a.ch) - chapNum(b.ch); });
      rows.forEach(function (x) { out.push(x); });
    }
    return out;
  }

  async function goTo(entry, topicRaw) {
    closePanel();
    await sleep(150);
    if (entry.partIdx >= 0) { var pb = navButtons().parts[entry.partIdx]; if (pb) await pick(pb); }
    if (entry.chIdx >= 0) { var cb = navButtons().chapters[entry.chIdx]; if (cb) await pick(cb); }
    var hs = Array.prototype.slice.call(root().querySelectorAll('h3'));
    var tgt = hs.find(function (h) { return txt(h) === topicRaw; }) ||
              hs.find(function (h) { return cleanTopic(txt(h)) === cleanTopic(topicRaw); });
    if (tgt) {
      tgt.scrollIntoView({ block: 'start', behavior: 'smooth' });
      tgt.classList.add('btoc-flash');
      setTimeout(function () { tgt.classList.remove('btoc-flash'); }, 2600);
    }
  }

  var panel = null, fab = null, busy = false, cache = null;

  function closePanel() { if (panel) { panel.remove(); panel = null; } document.body.style.overflow = ''; }

  function renderPanel(data) {
    panel.innerHTML = '';
    var head = document.createElement('div'); head.className = 'btoc-head';
    var h1 = root().querySelector('h1');
    head.innerHTML = '<div class="btoc-title">📑 فهرس الكتاب' + (h1 ? '<span class="btoc-sub">' + txt(h1) + '</span>' : '') + '</div>';
    var x = document.createElement('button'); x.className = 'btoc-close'; x.type = 'button'; x.textContent = '✕'; x.setAttribute('aria-label', 'قفل الفهرس');
    x.onclick = closePanel; head.appendChild(x); panel.appendChild(head);
    var body = document.createElement('div'); body.className = 'btoc-body'; panel.appendChild(body);
    if (!data.length) {
      body.innerHTML = '<p class="btoc-empty">معلش، ملقتش فهرس واضح في الصفحة دي. جرب من صفحة شرح الكتاب.</p>';
      return;
    }
    function topicRows(entry, host) {
      entry.topics.forEach(function (t) {
        var row = document.createElement('button'); row.type = 'button'; row.className = 'btoc-topic';
        var disp = cleanTopic(t);
        var m = disp.match(/^(.*\S)\s*\(?\s*ص\s*([0-9٠-٩]+\s*[-–]\s*[0-9٠-٩]+|[0-9٠-٩]+)\s*\)?\s*$/);
        var ti = document.createElement('span'); ti.className = 'btoc-t';
        ti.textContent = m ? m[1].replace(/\(\s*$/, '') : disp;
        row.appendChild(ti);
        if (m) {
          var pg = document.createElement('span'); pg.className = 'btoc-pg'; pg.dir = 'rtl';
          pg.appendChild(document.createTextNode('ص '));
          var bd = document.createElement('bdo'); bd.dir = 'ltr';
          bd.textContent = m[2].replace(/\s+/g, '');
          pg.appendChild(bd);
          row.appendChild(pg);
        }
        row.onclick = function () { goTo(entry, t); };
        host.appendChild(row);
      });
    }
    function chapterNode(entry, open) {
      var det = document.createElement('details'); det.className = 'btoc-ch'; if (open) det.open = true;
      var name = entry.ch;
      if (entry.part) {   // drop a prefix that only repeats the part's own label (display only; the name itself is untouched)
        var pm = entry.part.title.match(/^(الباب|الجزء|القسم)\s+\S+/), nm = name.match(/^(الباب|الجزء|القسم)\s+\S+/);
        if (pm && nm && pm[0] === nm[0]) { var rest = name.slice(nm[0].length).replace(/^\s*:?\s*/, ''); if (rest) name = rest; }
      }
      var cancelled = /ملغي/.test(entry.ch) ? ' <span class="btoc-off">(ملغي)</span>' : '';
      var sum = document.createElement('summary');
      sum.innerHTML = '<span>' + name.replace(/</g, '&lt;') + cancelled + '</span><span class="btoc-count">' + entry.topics.length + ' موضوع</span>';
      det.appendChild(sum); topicRows(entry, det); return det;
    }
    var hasParts = data.some(function (e) { return e.part; });
    if (!hasParts) { data.forEach(function (entry, idx) { body.appendChild(chapterNode(entry, idx === 0)); }); return; }
    var groups = [];
    data.forEach(function (e) { var g = groups[groups.length - 1]; if (!g || g.idx !== e.partIdx) { g = { idx: e.partIdx, part: e.part, list: [] }; groups.push(g); } g.list.push(e); });
    groups.forEach(function (g, gi) {
      var pd = document.createElement('details'); pd.className = 'btoc-pd'; if (gi === 0) pd.open = true;
      var ps = document.createElement('summary');
      var tot = g.list.reduce(function (a, e) { return a + e.topics.length; }, 0);
      var title = g.part ? g.part.title : '';
      ps.innerHTML = '<span class="btoc-pt"><b>' + title.replace(/</g, '&lt;') + '</b>' + (g.part && g.part.sub ? '<small>' + g.part.sub.replace(/</g, '&lt;') + '</small>' : '') + '</span><span class="btoc-count">' + g.list.length + ' فصل · ' + tot + ' موضوع</span>';
      pd.appendChild(ps);
      var inner = document.createElement('div'); inner.className = 'btoc-pin';
      g.list.forEach(function (e, i) { inner.appendChild(chapterNode(e, gi === 0 && i === 0)); });
      pd.appendChild(inner); body.appendChild(pd);
    });
  }

  async function openPanel() {
    if (busy) return; busy = true;
    if (panel) { closePanel(); busy = false; return; }
    panel = document.createElement('div'); panel.className = 'btoc';
    panel.innerHTML = '<div class="btoc-loading">بنجهّز فهرس الكتاب…</div>';
    document.body.appendChild(panel); document.body.style.overflow = 'hidden';
    try {
      if (!cache) cache = await harvest();
      renderPanel(cache);
    } catch (e) {
      panel.innerHTML = '<div class="btoc-loading">حصلت مشكلة في تجهيز الفهرس. اقفل وافتح تاني.</div>';
    }
    busy = false;
  }

  function init() {
    if (!root()) return;
    fab = document.createElement('button');
    fab.type = 'button'; fab.className = 'btoc-fab'; fab.textContent = '📑';
    fab.setAttribute('aria-label', 'فهرس الكتاب');
    fab.onclick = openPanel;
    document.body.appendChild(fab);
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', function () { setTimeout(init, 800); });
  else setTimeout(init, 800);
})();

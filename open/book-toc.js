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

  async function harvest() {
    var out = [];
    var nb0 = navButtons();
    if (!nb0.chapters.length && !nb0.parts.length) {
      var h2f = root().querySelector('h2');
      var tps = Array.prototype.slice.call(root().querySelectorAll('h3')).map(txt).filter(Boolean);
      if (h2f && tps.length) out.push({ ch: txt(h2f), num: chapNum(txt(h2f)), part: null, partLabel: null, btn: null, topics: tps });
      return out;
    }
    var seenH2 = {}; var tried = {}; var part = currentPart(); var lastBtn = null;
    if (!part) { var fp = navButtons().parts[0]; if (fp) part = txt(fp); }
    for (var i = 0; i < 60; i++) {
      var h2el = root().querySelector('h2');
      var h2 = h2el ? txt(h2el) : null;
      var key = h2;
      if (h2 && !seenH2[key]) {
        seenH2[key] = 1;
        var topics = Array.prototype.slice.call(root().querySelectorAll('h3')).map(txt).filter(Boolean);
        var pm = part ? (part.match(/الباب\s*\S+|الجزء\s*\S+/) || [null])[0] : null;
        out.push({ ch: h2, num: chapNum(h2), part: part, partLabel: pm, btn: lastBtn, topics: topics });
      }
      var nb2 = navButtons();
      var cand = nb2.chapters.find(function (b) { return !tried[txt(b)]; }) ||
                 nb2.parts.find(function (b) { return !tried[txt(b)]; });
      if (!cand) break;
      var t = txt(cand); tried[t] = 1;
      if (/الباب|الجزء/.test(t)) { part = t; lastBtn = null; }
      else { lastBtn = t; }
      var pH2 = h2 || ''; var h3el0 = root().querySelector('h3'); var pH3 = h3el0 ? txt(h3el0) : '';
      cand.click();
      await waitChange(pH2, pH3);
      await sleep(150);
    }
    return out;
  }

  function findChapterButton(entry) {
    var btns = navButtons().chapters;
    if (entry.btn) {
      var exact = btns.find(function (b) { return txt(b) === entry.btn; });
      if (exact) return exact;
    }
    if (entry.num != null) {
      return btns.find(function (b) { return leadingNum(txt(b)) === entry.num; }) || null;
    }
    return null;
  }

  async function goTo(entry, topicRaw) {
    closePanel();
    await sleep(150);
    if (entry.part && txt((navButtons().parts.find(function(b){return b.classList.contains('on');}))||{textContent:''}) !== entry.part) {
      var pb = navButtons().parts.find(function (b) { return txt(b) === entry.part; });
      if (pb) { var a0=root().querySelector('h2'),a1=root().querySelector('h3'); pb.click(); await waitChange(a0?txt(a0):'', a1?txt(a1):''); await sleep(150); }
    }
    var cb = findChapterButton(entry);
    if (cb) { var b0=root().querySelector('h2'),b1=root().querySelector('h3'); cb.click(); await waitChange(b0?txt(b0):'', b1?txt(b1):''); await sleep(200); }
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
    data.forEach(function (entry, idx) {
      var det = document.createElement('details'); det.className = 'btoc-ch';
      if (idx === 0) det.open = true;
      var sum = document.createElement('summary');
      var cancelled = /ملغي/.test(entry.ch) ? ' <span class="btoc-off">(ملغي)</span>' : '';
      var partChip = entry.partLabel ? '<span class="btoc-part">' + entry.partLabel + '</span> ' : '';
      sum.innerHTML = '<span>' + partChip + entry.ch.replace(/</g, '&lt;') + cancelled + '</span><span class="btoc-count">' + entry.topics.length + ' موضوع</span>';
      det.appendChild(sum);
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
        det.appendChild(row);
      });
      body.appendChild(det);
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

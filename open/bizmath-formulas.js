/* رياضيات الأعمال: شرح مفصل للقوانين تحت كل موضوع (الـ bundle المترجم مش بنلمسه).
   البيانات: business-math/study-audio/formulas.json — لكل موضوع: القانون، معنى كل رمز، امتى نستخدمه، ومثال محلول. */
(function () {
  var BOOK = /\/smsm\/([\w-]+)\/study/.exec(location.pathname);
  BOOK = BOOK ? BOOK[1] : 'business-math';
  if (BOOK !== 'business-math') return;
  var DATA = null, busy = false, done = 0;

  var css = document.createElement('style');
  css.textContent = [
    '.bfx-btn{display:inline-flex;align-items:center;gap:6px;margin:8px 8px 4px 0;padding:6px 14px;border:1.5px solid currentColor;border-radius:999px;background:transparent;color:inherit;font:inherit;font-size:14px;font-weight:800;cursor:pointer;opacity:.92}',
    '.bfx-btn[data-open="1"]{background:rgba(31,107,79,.14)}',
    '.bfx-panel{margin:8px 0 6px;border:1.5px solid rgba(42,33,24,.35);border-radius:14px;background:#fff;padding:12px 14px;direction:rtl}',
    '.bfx-h{font-weight:900;font-size:15px;margin:0 0 8px}',
    '.bfx-f{direction:ltr;text-align:left;font-family:ui-monospace,Menlo,Consolas,monospace;font-size:15px;line-height:1.9;background:#fbf6e6;border:1.5px dashed rgba(31,107,79,.5);border-radius:10px;padding:8px 10px;margin:0 0 10px;overflow-x:auto;white-space:pre-wrap}',
    '.bfx-sub{font-weight:900;font-size:13px;color:#1f6b4f;margin:10px 0 4px}',
    '.bfx-sym{margin:0;padding:0;list-style:none}',
    '.bfx-sym li{display:flex;gap:8px;align-items:flex-start;padding:3px 0;font-size:14px;line-height:1.6}',
    '.bfx-sym b{direction:ltr;min-width:44px;color:#1f6b4f;font-family:ui-monospace,Menlo,Consolas,monospace}',
    '.bfx-use{font-size:14px;line-height:1.7;margin:0}',
    '.bfx-ex{background:rgba(251,246,230,.75);border-radius:10px;padding:8px 10px;margin-top:8px}',
    '.bfx-q{font-size:14px;font-weight:800;line-height:1.7;margin:0 0 6px}',
    '.bfx-w{margin:0;padding:0 18px 0 0;list-style:none}',
    '.bfx-w li{font-size:13.5px;line-height:1.9;padding:2px 0;direction:ltr;text-align:left;font-family:ui-monospace,Menlo,Consolas,monospace}',
    '.bfx-a{font-size:14px;font-weight:800;line-height:1.7;margin:6px 0 0;color:#1f6b4f}'
  ].join('');
  document.head.appendChild(css);

  function norm(s) {
    return String(s || '')
      .replace(/[\u064B-\u0652\u0670\u0640]/g, '')
      .replace(/[أإآ]/g, 'ا').replace(/ى/g, 'ي').replace(/ة/g, 'ه')
      .replace(/\s+/g, ' ').trim();
  }
  var BY = null;
  function index() {
    if (BY) return BY;
    BY = [];
    Object.keys(DATA).forEach(function (ch) {
      (DATA[ch] || []).forEach(function (e) { BY.push({ ch: ch, e: e, k: norm(e.t) }); });
    });
    return BY;
  }
  function find(title) {
    var t = norm(title);
    if (!t) return null;
    var list = index(), best = null;
    for (var i = 0; i < list.length; i++) {
      var k = list[i].k;
      if (!k) continue;
      if (t === k || t.indexOf(k) === 0 || k.indexOf(t) === 0 || t.indexOf(k) >= 0) {
        if (!best || k.length > best.k.length) best = list[i];
      }
    }
    return best;
  }
  function el(tag, cls, text) {
    var n = document.createElement(tag);
    if (cls) n.className = cls;
    if (text != null) n.textContent = text;
    return n;
  }

  /* صوت القانون: يظهر بس لو الشرح الصوتي اتعمل ونزل في ready-law.json */
  var LAWS = null;
  function lawId(hit) { return hit.e.id ? hit.e.id + '-law' : null; }
  function addAudio(box, hit) {
    var id = lawId(hit); if (!id || !LAWS || !LAWS[id]) return;
    var ch = hit.e.ch || '';
    var b = el('button', 'bfx-btn', '🔊 اسمع القانون');
    b.type = 'button';
    b.style.marginRight = '8px';
    b.addEventListener('click', function (e) {
      e.stopPropagation();
      try {
        var a = new Audio('https://ipjdzvnoomdbfkyxtett.supabase.co/storage/v1/object/public/audio/audio/business-math-study/' + ch + '/' + id + '.mp3');
        a.play().catch(function () {});
      } catch (_) {}
    });
    box.appendChild(b);
  }
  function build(entry, panel, hit) {
    panel.innerHTML = '';
    panel.appendChild(el('p', 'bfx-h', 'القانون بالتفصيل: ' + entry.t));
    var abox = el('div'); panel.appendChild(abox);
    var f = el('div', 'bfx-f');
    f.textContent = (entry.f || []).join('\n');
    panel.appendChild(f);
    if (entry.sym && entry.sym.length) {
      panel.appendChild(el('div', 'bfx-sub', 'كل رمز معناه إيه'));
      var ul = el('ul', 'bfx-sym');
      entry.sym.forEach(function (s) {
        var li = document.createElement('li');
        li.appendChild(el('b', null, s[0]));
        li.appendChild(el('span', null, s[1]));
        ul.appendChild(li);
      });
      panel.appendChild(ul);
    }
    if (entry.use) {
      panel.appendChild(el('div', 'bfx-sub', 'امتى تستخدمه'));
      panel.appendChild(el('p', 'bfx-use', entry.use));
    }
    if (entry.ex) {
      panel.appendChild(el('div', 'bfx-sub', 'مثال محلول خطوة بخطوة'));
      var box = el('div', 'bfx-ex');
      box.appendChild(el('p', 'bfx-q', entry.ex.q || ''));
      var ol = el('ul', 'bfx-w');
      (entry.ex.work || []).forEach(function (w) { ol.appendChild(el('li', null, w)); });
      box.appendChild(ol);
      box.appendChild(el('p', 'bfx-a', entry.ex.a || ''));
      panel.appendChild(box);
    }
    addAudio(abox, hit);
  }
  function apply() {
    if (!DATA || busy) return; busy = true;
    try {
      document.querySelectorAll('.bm-topic').forEach(function (card) {
        if (card.querySelector('.bfx-btn')) return;
        var h = card.querySelector('h3');
        var title = h ? (h.innerText || h.textContent) : '';
        var hit = find(title);
        if (!hit) return;
        var btn = el('button', 'bfx-btn', '📐 القوانين بالتفصيل');
        btn.type = 'button';
        btn.setAttribute('aria-expanded', 'false');
        var panel = el('div', 'bfx-panel');
        panel.style.display = 'none';
        btn.addEventListener('click', function (e) {
          e.stopPropagation();
          var open = panel.style.display === 'none';
          if (open && !panel.firstChild) build(hit.e, panel, hit);
          panel.style.display = open ? '' : 'none';
          btn.setAttribute('data-open', open ? '1' : '0');
          btn.setAttribute('aria-expanded', open ? 'true' : 'false');
          btn.textContent = open ? '✕ اقفل القوانين' : '📐 القوانين بالتفصيل';
        });
        var anchor = card.querySelector('.bm-simple') || h;
        if (anchor && anchor.parentNode) {
          anchor.parentNode.insertBefore(btn, anchor.nextSibling);
          anchor.parentNode.insertBefore(panel, btn.nextSibling);
        } else {
          card.appendChild(btn); card.appendChild(panel);
        }
        done++;
      });
    } catch (e) { console.warn('bizmath formulas', e); }
    busy = false;
  }
  function start() {
    fetch('/smsm/business-math/study-audio/formulas.json?v=1')
      .then(function (r) { return r.json(); })
      .then(function (j) {
        DATA = j || {};
        fetch('/smsm/business-math/study-audio/ready-law.json?v=1').then(function (r) { return r.ok ? r.json() : null; }).then(function (k) { LAWS = (k && k.ids) ? {} : null; if (k && k.ids) k.ids.forEach(function (i) { LAWS[i] = 1; }); apply(); }).catch(function () {});
        apply();
        new MutationObserver(function () { apply(); }).observe(document.body, { subtree: true, childList: true });
      })
      .catch(function (e) { console.warn('bizmath formulas data', e); });
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start);
  else start();
})();

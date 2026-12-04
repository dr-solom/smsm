/* كروت القوانين بالتفصيل لكل الكتب اللي عندها <book>/study-audio/laws.json.
   رياضيات الأعمال ليها سكربتها bizmath-formulas.js. البيانات: لكل موضوع: القانون، معنى كل رمز، امتى نستخدمه، ومثال محلول. */
(function () {
  var m = /\/smsm\/([\w-]+)\/study/.exec(location.pathname);
  var BOOK = m ? m[1] : null;
  if (!BOOK || BOOK === 'business-math') return;
  var AUDIO = 'https://ipjdzvnoomdbfkyxtett.supabase.co/storage/v1/object/public/audio/audio/' + BOOK + '-study/';
  var DATA = null, busy = false, done = 0;

  var css = document.createElement('style');
  css.textContent = [
    '.lc-btn{display:inline-flex;align-items:center;gap:6px;margin:8px 8px 4px 0;padding:6px 14px;border:1.5px solid currentColor;border-radius:999px;background:transparent;color:inherit;font:inherit;font-size:14px;font-weight:800;cursor:pointer;opacity:.92}',
    '.lc-btn[data-open="1"]{background:rgba(31,107,79,.14)}',
    '.lc-panel{margin:8px 0 6px;border:1.5px solid rgba(42,33,24,.35);border-radius:14px;background:#fff;padding:12px 14px;direction:rtl}',
    '.lc-h{font-weight:900;font-size:15px;margin:0 0 8px}',
    '.lc-f{font-family:ui-monospace,Menlo,Consolas,monospace;font-size:15px;line-height:1.9;background:#fbf6e6;border:1.5px dashed rgba(31,107,79,.5);border-radius:10px;padding:8px 10px;margin:0 0 10px;overflow-x:auto;white-space:pre-wrap}',
    '.lc-sub{font-weight:900;font-size:13px;color:#1f6b4f;margin:10px 0 4px}',
    '.lc-sym{margin:0;padding:0;list-style:none}',
    '.lc-sym li{display:flex;gap:8px;align-items:flex-start;padding:3px 0;font-size:14px;line-height:1.6}',
    '.lc-sym b{direction:ltr;min-width:44px;color:#1f6b4f;font-family:ui-monospace,Menlo,Consolas,monospace}',
    '.lc-fa{font-family:inherit;font-size:15px;line-height:1.9;white-space:normal;direction:rtl;text-align:right}',
    '.lc-an{direction:rtl;min-width:0;flex:0 0 32%;font-family:inherit;font-weight:900;color:#1f6b4f}',
    '.lc-sym b.lc-an{direction:rtl;font-family:inherit;font-size:15px;line-height:1.7;color:#1f6b4f;font-weight:900;flex:0 0 32%;min-width:0;white-space:normal;text-align:right}',
    '.lc-cond{margin:0;padding:0 18px 0 0;font-size:14px;line-height:1.7;list-style:disc}',
    '.lc-use{font-size:14px;line-height:1.7;margin:0}',
    '.lc-ex{background:rgba(251,246,230,.75);border-radius:10px;padding:8px 10px;margin-top:8px}',
    '.lc-q{font-size:14px;font-weight:800;line-height:1.7;margin:0 0 6px}',
    '.lc-w{margin:0;padding:0 18px 0 0;list-style:none}',
    '.lc-w li{font-size:13.5px;line-height:1.9;padding:2px 0}',
    '.lc-a{font-size:14px;font-weight:800;line-height:1.7;margin:6px 0 0;color:#1f6b4f}'
  ].join('');
  document.head.appendChild(css);

  function norm(s) {
    return String(s || '')
      .replace(/[\u064B-\u0652\u0670\u0640]/g, '')
      .replace(/[أإآ]/g, 'ا').replace(/ى/g, 'ي').replace(/ة/g, 'ه')
      /* رقم الموضوع في أول العنوان + الإشارة للصفحة (ص ٢١٥ -٢١٦) مش جزء من العنوان */
      .replace(/^\s*[0-9\u0660-\u0669]+\s+/, ' ')
      .replace(/\(?\s*ص\s*[\u0660-\u0669\s\-\u2013\u2014و]*\)?/g, ' ')
      .replace(/[\-\u2013\u2014_()\[\]:.,،؛;]/g, ' ')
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
    var b = el('button', 'lc-btn', '🔊 اسمع القانون');
    b.type = 'button';
    b.style.marginRight = '8px';
    b.addEventListener('click', function (e) {
      e.stopPropagation();
      try {
        var a = new Audio(AUDIO + ch + '/' + id + '.mp3');
        a.play().catch(function () {});
      } catch (_) {}
    });
    box.appendChild(b);
  }
  var AR = /[\u0600-\u06FF]/;
  var RUN = /[A-Za-z0-9_=+\u2212\u00D7\u00F7<>][^\u0600-\u06FF]*[A-Za-z0-9_%]|[A-Za-z0-9_]/g;
  /* سطر فيه عربي: اتجاه RTL، وكل مقطع لاتيني/رياضي معزول LTR عشان ترتيبه يفضل زي ما هو */
  function line(tag, text, cls, whole) {
    var n = document.createElement(tag);
    if (cls) n.className = cls;
    if (whole || !AR.test(text) || !/[=+<>\u2212\u00D7\u00F7\u21D2]/.test(text)) { n.appendChild(block(text)); return n; }
    /* سطر فيه عربي ورياضة: جملة عربية طويلة = سطر RTL كامل. المعادلة = بلوك LTR، وأي كلمة أو كلمتين عربي ملزوقين بيها بيتعزلوا جواه */
    var OP = /[=+<>\u2212\u00D7\u00F7\u21D2]/;
    var raw = text.split(/([\u0600-\u06FF][\u0600-\u06FF\s\u060C\u061B\u061F\u066B]*)/).filter(function (p) { return p && p.trim(); });
    var P = raw.map(function (p) { return { ar: AR.test(p), s: p }; });
    /* علامات الترقيم اللي في أول جزء لاتيني تروح لآخر جزء عربي قبله */
    for (var i = 1; i < P.length; i++) {
      if (!P[i].ar && P[i - 1].ar) {
        var mm = P[i].s.match(/^\s*([:\u061B\u060C,;.]+)\s*/);
        if (mm) { P[i - 1].s = P[i - 1].s.replace(/\s+$/, '') + mm[1]; P[i].s = P[i].s.slice(mm[0].length); }
      }
    }
    P = P.filter(function (p) { return p.s.trim(); });
    function words(x) { return x.trim().split(/\s+/).length; }
    function mathy(p) { return !p.ar && OP.test(p.s); }
    /* سطر عربي طويل فيه أرقام ومعادلة قصيرة: يفضل سطر واحد RTL، والمعادلة معزولة جواه (مش سطر لوحدها) */
    var arWords = 0, runs = [];
    P.forEach(function (q) { if (q.ar) arWords += words(q.s); else runs.push(q.s); });
    var hasDigit = runs.some(function (x) { return /[0-9\u0660-\u0669]/.test(x); });
    var shortRuns = runs.every(function (x) { return x.trim().split(/\s+/).length <= 6; });
    if (arWords >= 4 && hasDigit && shortRuns) {
      var one = document.createElement('div'); one.style.direction = 'rtl'; one.style.textAlign = 'right'; one.style.lineHeight = '1.8';
      P.forEach(function (q) {
        if (q.ar) one.appendChild(document.createTextNode(q.s));
        else { var bd = document.createElement('bdi'); bd.setAttribute('dir', 'ltr'); bd.style.unicodeBidi = 'isolate'; bd.textContent = q.s.trim(); one.appendChild(document.createTextNode(' ')); one.appendChild(bd); one.appendChild(document.createTextNode(' ')); }
      });
      n.appendChild(one); return n;
    }
    var out = [], k = 0;
    while (k < P.length) {
      var p = P[k];
      if (p.ar && words(p.s) > 2 || (!p.ar && !mathy(p))) {
        /* نص عربي عادي، المتغيرات المفردة جواه معزولة */
        var d = document.createElement('div'); d.style.direction = 'rtl'; d.style.textAlign = 'right';
        while (k < P.length && (P[k].ar ? words(P[k].s) > 2 || !(k + 1 < P.length && mathy(P[k + 1])) && !(k > 0 && mathy(P[k - 1])) : !mathy(P[k]))) {
          if (P[k].ar) d.appendChild(document.createTextNode(P[k].s));
          else { var m = P[k].s.match(/^(\s*)(.*?)(\s*)$/); if (m[1]) d.appendChild(document.createTextNode(m[1])); var bd = document.createElement('bdi'); bd.setAttribute('dir', 'ltr'); bd.style.unicodeBidi = 'isolate'; bd.textContent = m[2]; d.appendChild(bd); if (m[3]) d.appendChild(document.createTextNode(m[3])); }
          k++;
        }
        if (d.childNodes.length) out.push(d); else k++;
        continue;
      }
      /* سطر معادلة: يجمع الأجزاء الرياضية والكلمات العربي القصيرة اللي بينها */
      var e = document.createElement('div'); e.style.direction = 'ltr'; e.style.textAlign = 'left'; e.style.unicodeBidi = 'isolate';
      while (k < P.length && (mathy(P[k]) || (P[k].ar && words(P[k].s) <= 2))) {
        if (P[k].ar) { var bi = document.createElement('bdi'); bi.setAttribute('dir', 'rtl'); bi.style.unicodeBidi = 'isolate'; bi.textContent = P[k].s.trim(); e.appendChild(document.createTextNode(' ')); e.appendChild(bi); e.appendChild(document.createTextNode(' ')); }
        else e.appendChild(document.createTextNode(P[k].s.trim()));
        k++;
      }
      out.push(e);
    }
    out.forEach(function (x) { x.style.lineHeight = '1.8'; n.appendChild(x); });
    return n;
  }
  function block(text) {
    var d = document.createElement('div');
    if (!AR.test(text)) {
      d.style.direction = 'ltr'; d.style.textAlign = 'left'; d.style.unicodeBidi = 'isolate'; d.textContent = text; return d;
    }
    d.style.direction = 'rtl'; d.style.textAlign = 'right'; d.textContent = text;
    return d;
  }
  function build(entry, panel, hit) {
    panel.innerHTML = '';
    panel.appendChild(el('p', 'lc-h', 'القانون بالتفصيل: ' + entry.t));
    var abox = el('div'); panel.appendChild(abox);
    if (entry.fl) panel.appendChild(el('div', 'lc-sub', entry.fl));
    var anyAr = (entry.f || []).some(function (x) { return /[\u0600-\u06FF]/.test(x); });
    var f = el('div', 'lc-f' + (entry.fl || anyAr ? ' lc-fa' : ''));
    (entry.f || []).forEach(function (t) { f.appendChild(line('div', t, null, true)); });
    panel.appendChild(f);
    if (entry.sym && entry.sym.length) {
      panel.appendChild(el('div', 'lc-sub', entry.sl || 'كل رمز معناه إيه'));
      var ul = el('ul', 'lc-sym');
      entry.sym.forEach(function (s) {
        var li = document.createElement('li');
        var bb = el('b', null, s[0]);
        if (entry.sl || /[\u0600-\u06FF]/.test(s[0])) bb.className = 'lc-an';
        li.appendChild(bb);
        li.appendChild(el('span', null, s[1]));
        ul.appendChild(li);
      });
      panel.appendChild(ul);
    }
    if (entry.cond && entry.cond.length) {
      panel.appendChild(el('div', 'lc-sub', entry.cl || 'شروطها'));
      var cu = el('ul', 'lc-cond');
      entry.cond.forEach(function (c) { var li = document.createElement('li'); li.appendChild(block(c)); cu.appendChild(li); });
      panel.appendChild(cu);
    }
    if (entry.use) {
      panel.appendChild(el('div', 'lc-sub', 'امتى تستخدمه'));
      panel.appendChild(el('p', 'lc-use', entry.use));
    }
    if (entry.ex) {
      panel.appendChild(el('div', 'lc-sub', 'مثال محلول خطوة بخطوة'));
      var box = el('div', 'lc-ex');
      box.appendChild(el('p', 'lc-q', entry.ex.q || ''));
      var ol = el('ul', 'lc-w');
      (entry.ex.work || []).forEach(function (w) { ol.appendChild(line('li', w)); });
      box.appendChild(ol);
      box.appendChild(el('p', 'lc-a', entry.ex.a || ''));
      panel.appendChild(box);
    }
    addAudio(abox, hit);
  }
  function apply() {
    if (!DATA || busy) return; busy = true;
    try {
      var cards = [], seen = [];
      document.querySelectorAll('h3').forEach(function (h) {
        var el = h.parentElement, card = null;
        while (el && el !== document.body) {
          var c = (el.className || '') + '';
          if (/(^|\s)(bm-topic|[\w-]+-card|[\w-]+-topic)(\s|$)/.test(c)) { card = el; break; }
          el = el.parentElement;
        }
        if (card && seen.indexOf(card) < 0) { seen.push(card); cards.push([card, h]); }
      });
      cards.forEach(function (pair) {
        var card = pair[0], h = pair[1];
        if (card.querySelector('.lc-btn')) return;
        var title = h ? (h.innerText || h.textContent) : '';
        var hit = find(title);
        if (!hit) return;
        var btn = el('button', 'lc-btn', '📐 القوانين بالتفصيل');
        btn.type = 'button';
        btn.setAttribute('aria-expanded', 'false');
        var panel = el('div', 'lc-panel');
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
        var anchor = card.querySelector('.mc-cs, .bm-simple, .ac-cs, p') || h;
        if (anchor && anchor.parentNode) {
          anchor.parentNode.insertBefore(btn, anchor.nextSibling);
          anchor.parentNode.insertBefore(panel, btn.nextSibling);
        } else {
          card.appendChild(btn); card.appendChild(panel);
        }
        done++;
      });
    } catch (e) { console.warn('law cards', e); }
    busy = false;
  }
  function start() {
    fetch('/smsm/' + BOOK + '/study-audio/laws.json?v=24', { cache: 'no-store' })
      .then(function (r) {
        if (!r || !r.ok) throw new Error('no laws.json for this book');
        return r.json();
      })
      .then(function (j) {
        DATA = j || {};
        fetch('/smsm/' + BOOK + '/study-audio/ready-law.json?v=8', { cache: 'no-store' }).then(function (r) { return r.ok ? r.json() : null; }).then(function (k) { LAWS = (k && k.ids) ? {} : null; if (k && k.ids) k.ids.forEach(function (i) { LAWS[i] = 1; }); apply(); }).catch(function () {});
        apply();
        new MutationObserver(function () { apply(); }).observe(document.body, { subtree: true, childList: true });
      })
      .catch(function (e) { console.warn('law cards data', e); });
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start);
  else start();
})();

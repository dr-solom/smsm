/* SMSM exam engine — hand-written, no build step.
   Loads banks/<book>/index.json + chapter shards on demand, assembles an exam,
   logs every answer to qlog through the log_answers RPC, shows the book-grounded
   explanation (why the right answer is right, why each wrong one is wrong) and
   plays the explanation audio when the chapter audio is available. */
(function () {
  'use strict';
  var SCRIPT = document.currentScript;
  var BOOK = (SCRIPT && SCRIPT.getAttribute('data-book')) || '';
  var BASE = '/smsm/';
  var root = document.getElementById('smsm-exam');
  if (!root) { root = document.createElement('div'); root.id = 'smsm-exam'; document.body.appendChild(root); }
  var sb = null, ME = null, IDX = null;
  var CX = {};                 // excluded chapter ids
  var HIST = {};               // qhash -> row
  var SHARDS = {};             // chapter id -> questions
  var FIG = {};                // chapter id -> extra chart questions (banks/<book>/figs.json)
  var FIGLOADED = null;
  var AUD = { el: null, key: '', manifest: {}, file: '', id: '' };
  // Books with one mp3 per question (file name = question id), stored in Supabase Storage.
  var CLIP = { 'business-math': 'https://dr-solom.github.io/smsm-audio-books/business-math/', 'accounting': 'https://dr-solom.github.io/smsm-audio-books/accounting/' };
  ['legal', 'microeconomics', 'management', 'org-behavior', 'computer-applications'].forEach(function (b) { CLIP[b] = 'https://dr-solom.github.io/smsm-audio-books/' + b + '/'; });
  var GATED = { accounting: 1, legal: 1, microeconomics: 1, management: 1, 'org-behavior': 1, 'computer-applications': 1, 'business-math': 1 }, RQ = null;   // gated books show the button only for clips listed in ready-q.json
  var NOESSAY = { legal: 1 };   // books whose real exam has no essay questions: hide the type and never pick essays
  function clipUrl(q) { var m = /-c(\d+)-\d+$/.exec(q.id || ''); return m && CLIP[BOOK] ? CLIP[BOOK] + 'ch' + m[1] + '/' + q.id + '.mp3' : ''; }
  function audioBtn(ch, q) {
    if (CLIP[BOOK] && (!q.why || !clipUrl(q))) return null;
    if (GATED[BOOK] && !(RQ && RQ[q.id])) return null;
    return el('button', { class: 'exm-btn light small exm-audio', text: '🔊 اسمع الشرح', onclick: function () { audioFor(ch, q); } });
  }
  /* teacher figure that reacts to the answer: celebrates when right, shrugs when wrong (same acct-fig as the study pages) */
  var FIGP = null;
  (function () { var st = document.createElement('style'); st.textContent = '.exm-fbhead{display:flex;align-items:center;gap:12px}.exm-fbhead h3{margin:0}.exm-fig{flex:0 0 64px;width:64px;height:80px}.exm-fig svg{display:block;width:100%;height:100%}.exm-fig.ok{animation:exm-hop .6s ease-in-out 3}.exm-fig.bad{animation:exm-sway 1.3s ease-in-out 2}@keyframes exm-hop{40%{transform:translateY(-9px)}}@keyframes exm-sway{25%{transform:rotate(-5deg)}75%{transform:rotate(5deg)}}@media (prefers-reduced-motion:reduce){.exm-fig.ok,.exm-fig.bad{animation:none}}'; document.head.appendChild(st); })();
  (function () { var st2 = document.createElement('style'); st2.textContent = '.exm-figbox{margin:12px 0 4px;padding:8px 6px 2px;border:2px solid rgba(42,33,24,.32);border-radius:12px;background:#fffdf4;direction:ltr;overflow:hidden}.exm-figbox svg{display:block;width:100%;height:auto;max-width:100%}.exm-figbox text{font-family:inherit}.exm-figcap{margin:4px 2px 8px;font-size:12.5px;color:#6b5f4a;text-align:center;direction:rtl}'; document.head.appendChild(st2); })();
  function figBox(q) {
    if (!q || !q.fig || String(q.fig).indexOf('<svg') !== 0) return null;
    var d = el('div', { class: 'exm-figbox', html: q.fig });
    d.setAttribute('role', 'group');
    if (q.figAlt) d.setAttribute('aria-label', q.figAlt);
    return d;
  }
  function figEl(ok) {
    var d = document.createElement('div'); d.className = 'exm-fig ' + (ok ? 'ok' : 'bad'); d.setAttribute('aria-hidden', 'true');
    try { (FIGP = FIGP || fetch(BASE + 'acct-fig.svg?v=1').then(function (r) { return r.text(); })).then(function (t) {
      d.innerHTML = t; var sv = d.querySelector('svg'); if (!sv) return; sv.setAttribute('viewBox', '20 0 160 250');
      var mood = ok ? 'celebrate' : 'oops', pose = ok ? 'thumbsup' : 'shrug';
      [].forEach.call(sv.querySelectorAll('[data-m]'), function (n) { n.style.display = n.getAttribute('data-m') === mood ? 'inline' : 'none'; });
      [].forEach.call(sv.querySelectorAll('[data-p]'), function (n) { n.style.display = n.getAttribute('data-p') === pose ? 'inline' : 'none'; });
      [].forEach.call(sv.querySelectorAll('[data-h]'), function (n) { n.style.display = n.getAttribute('data-h') === pose ? 'inline' : 'none'; });
    }).catch(function () {}); } catch (e) {}
    return d;
  }
  var Q = [];                  // pending log rows
  var ST = { view: 'home', sel: {}, count: 20, diff: 0, types: { tf: true, mcq: true, essay: true }, run: null, last: null };

  /* ---------- saved run (resume) ---------- */
  function RUNKEY() { return 'smsm-run-' + BOOK; }
  function ansList(R) {
    var out = [];
    R.res.forEach(function (r, i) { if (r) out.push({ q: R.list[i].q, ch: R.list[i].ch, correct: !!r.k }); });
    return out;
  }
  function doneCount(R) { var n = 0; R.res.forEach(function (r) { if (r) n++; }); return n; }
  function saveRun() {
    if (!ST.run) return;
    try {
      var R = ST.run, res = [], dr = [];
      R.res.forEach(function (r, i) { if (r) res.push([i, r.p == null ? -1 : r.p, r.k ? 1 : 0]); });
      var D = R.drafts || {};
      Object.keys(D).forEach(function (k) { if (!R.res[k] && D[k] && String(D[k]).trim()) dr.push([Number(k), D[k]]); });
      localStorage.setItem(RUNKEY(), JSON.stringify({
        v: 2, label: R.label, started: R.started,
        list: R.list.map(function (x) { return { q: x.q.id, c: x.ch.id }; }),
        res: res, i: R.i || 0, dr: dr, savedAt: Date.now()
      }));
    } catch (e) {}
  }
  function loadSavedRun() {
    try {
      var s = JSON.parse(localStorage.getItem(RUNKEY()) || 'null');
      if (!(s && (s.v === 1 || s.v === 2) && s.list && s.list.length)) return null;
      if (s.v === 1) { s.res = (s.answers || []).map(function (a, i) { return [i, -1, a.k ? 1 : 0]; }); s.i = s.res.length; }
      var map = {}, keep = [];
      s.list.forEach(function (it, i) { if (!CX[it.c]) { map[i] = keep.length; keep.push(it); } });
      var res = [];
      (s.res || []).forEach(function (r) { if (map[r[0]] != null) res.push([map[r[0]], r[1], r[2]]); });
      var drs = [];
      (s.dr || []).forEach(function (d) { if (map[d[0]] != null) drs.push([map[d[0]], d[1]]); });
      s.dr = drs;
      var ci = map[s.i || 0]; if (ci == null) ci = 0;
      s.list = keep; s.res = res; s.i = ci; s.v = 2;
      return keep.length ? s : null;
    } catch (e) { return null; }
  }
  window.addEventListener('pagehide', function () { try { saveRun(); } catch (e) {} });
  document.addEventListener('visibilitychange', function () { if (document.hidden) { try { saveRun(); } catch (e) {} } });
  function clearSavedRun() { try { localStorage.removeItem(RUNKEY()); } catch (e) {} }
  function exmConfirm(msg, okText) {
    return new Promise(function (resolve) {
      var box = el('div', { class: 'exm-card', style: 'max-width:360px;width:92%;box-shadow:0 10px 40px rgba(0,0,0,.3)' });
      box.appendChild(el('div', { text: msg, style: 'white-space:pre-line;font-weight:700;line-height:1.9' }));
      var ok = el('button', { class: 'exm-btn small', text: okText || 'موافق' });
      var no = el('button', { class: 'exm-btn light small', text: 'إلغاء' });
      box.appendChild(el('div', { class: 'exm-row', style: 'margin-top:14px' }, [ok, no]));
      var ov = el('div', { style: 'position:fixed;inset:0;background:rgba(0,0,0,.45);display:flex;align-items:center;justify-content:center;z-index:99999' }, [box]);
      function done(v) { ov.remove(); resolve(v); }
      ok.addEventListener('click', function () { done(true); });
      no.addEventListener('click', function () { done(false); });
      ov.addEventListener('click', function (e) { if (e.target === ov) done(false); });
      document.body.appendChild(ov);
    });
  }
  function resumeSaved(s) {
    var chapById = {}; IDX.chapters.forEach(function (c) { chapById[c.id] = c; });
    var need = {}; s.list.forEach(function (x) { need[x.c] = 1; });
    var ids = Object.keys(need).filter(function (cid) { return chapById[cid]; });
    Promise.all(ids.map(function (cid) { return loadShard(chapById[cid]); })).then(function () {
      var byId = {}; ids.forEach(function (cid) { SHARDS[cid].forEach(function (q) { byId[q.id] = { q: q, ch: chapById[cid] }; }); });
      var list = [], nmap = {};
      s.list.forEach(function (x, i) { if (byId[x.q]) { nmap[i] = list.length; list.push(byId[x.q]); } });
      if (!list.length) { clearSavedRun(); toast('مش قادر أسترجع الامتحان المحفوظ.'); renderHome(); return; }
      var res = new Array(list.length).fill(null);
      (s.res || []).forEach(function (r) { if (nmap[r[0]] != null) res[nmap[r[0]]] = { p: r[1] < 0 ? null : r[1], k: !!r[2] }; });
      var ci = nmap[s.i || 0]; if (ci == null) ci = 0;
      var drafts = {};
      (s.dr || []).forEach(function (d) { if (nmap[d[0]] != null && !res[nmap[d[0]]]) drafts[nmap[d[0]]] = d[1]; });
      ST.run = { list: list, i: ci, res: res, drafts: drafts, started: s.started || Date.now(), label: s.label || 'امتحان محفوظ' };
      if (doneCount(ST.run) >= list.length) { ST.view = 'done'; clearSavedRun(); finishExam(); return; }
      ST.view = 'run';
      renderRun();
    }, function () { toast('مش قادر أحمّل بنك الأسئلة. جرّب تاني.'); });
  }
  if (NOESSAY[BOOK]) ST.types.essay = false;

  function $(s, r) { return (r || document).querySelector(s); }
  function el(tag, attrs, kids) {
    var e = document.createElement(tag);
    if (attrs) for (var k in attrs) {
      if (k === 'class') e.className = attrs[k];
      else if (k === 'text') e.textContent = attrs[k];
      else if (k === 'html') e.innerHTML = attrs[k];
      else if (k.slice(0, 2) === 'on') e.addEventListener(k.slice(2), attrs[k]);
      else if (attrs[k] !== null && attrs[k] !== undefined) e.setAttribute(k, attrs[k]);
    }
    (kids || []).forEach(function (c) { if (c != null && c !== false) e.appendChild(typeof c === 'string' ? document.createTextNode(c) : c); });
    return e;
  }
  /* تلميحات القوانين: وسوم خاصة في نصوص الخطوات — [[...]] تشغيل LTR للأرقام والرموز، {{بسط/مقام}} كسر مكدس. */
  function appendMarked(node, s) {
    /* اعزل مقاطع الرياضيات في سطر مش موسوم: كلمات العربي (حرفين+) تفضل نص RTL، والمقاطع الرياضية (فيها رموز/أرقام/لاتيني/حروف عربي مفردة كمتغيرات) تتلف LTR strict. */
    if (s.indexOf('[[') < 0 && s.indexOf('{{') < 0) {
      s = s.split(/([\u0600-\u06FF]{2,})/).map(function (p, i) {
        if (i % 2 === 1) return p; /* كلمة عربي */
        if (/[=^|\u00D7\u00F7+\u2212\u2190\u221A\u03C0\u2080-\u2089\u00B9\u00B2\u00B3]|[A-Za-z]|[0-9]/.test(p)) return '[[' + p + ']]';
        return p;
      }).join('');
    }
    var re = /\[\[([\s\S]+?)\]\]|\{\{([\s\S]+?)\}\}/g, last = 0, m;
    while ((m = re.exec(s))) {
      if (m.index > last) node.appendChild(document.createTextNode(s.slice(last, m.index)));
      if (m[1] != null) {
        var b = document.createElement('bdo'); b.dir = 'ltr'; b.style.unicodeBidi = 'isolate-override'; b.textContent = m[1]; node.appendChild(b);
      } else {
        var fracTxt = parts.join('/');
        var fracAr = /[\u0600-\u06FF]/.test(fracTxt);
        var frac = document.createElement('span'); frac.className = 'exm-frac'; frac.dir = fracAr ? 'rtl' : 'ltr'; frac.style.unicodeBidi = fracAr ? 'isolate' : 'isolate-override';
        var parts = m[2].split('/');
        var upDir = /[\u0600-\u06FF]/.test(parts[0]);
        var dnTxt = parts.slice(1).join('/');
        var dnDir = /[\u0600-\u06FF]/.test(dnTxt);
        var up = document.createElement('span'); up.className = 'exm-frac-t'; up.dir = upDir ? 'rtl' : 'ltr'; up.style.unicodeBidi = upDir ? 'isolate' : 'isolate-override'; up.textContent = parts[0];
        var dn = document.createElement('span'); dn.className = 'exm-frac-b'; dn.dir = dnDir ? 'rtl' : 'ltr'; dn.style.unicodeBidi = dnDir ? 'isolate' : 'isolate-override'; dn.textContent = dnTxt;
        frac.appendChild(up); frac.appendChild(dn); node.appendChild(frac);
      }
      last = re.lastIndex;
    }
    if (last < s.length) node.appendChild(document.createTextNode(s.slice(last)));
  }
  function toast(t) {
    var d = el('div', { class: 'smx sm-toast', text: t, style: 'position:fixed;z-index:2147483600;bottom:18px;right:18px;padding:10px 16px;background:#2a2118;color:#fff;border-radius:10px;font-weight:700;max-width:80vw' });
    document.body.appendChild(d); setTimeout(function () { d.remove(); }, 2800);
  }
  function norm(s) { return String(s == null ? '' : s).replace(/[\u064B-\u065F\u0640]/g, '').replace(/\s+/g, ' ').trim(); }
  function hash(s) { var h1 = 0xdeadbeef, h2 = 0x41c6ce57; for (var i = 0; i < s.length; i++) { var c = s.charCodeAt(i); h1 = Math.imul(h1 ^ c, 2654435761); h2 = Math.imul(h2 ^ c, 1597334677); } h1 = Math.imul(h1 ^ (h1 >>> 16), 2246822507) ^ Math.imul(h2 ^ (h2 >>> 13), 3266489909); h2 = Math.imul(h2 ^ (h2 >>> 16), 2246822507) ^ Math.imul(h1 ^ (h1 >>> 13), 3266489909); return (4294967296 * (2097151 & h2) + (h1 >>> 0)).toString(36); }
  function qh(q) { return hash(BOOK + '|' + norm(q.q)); }
  function pct(a, b) { return b ? Math.round(100 * a / b) : 0; }
  function diffLabel(d) { return d === 1 ? 'سهل' : d === 2 ? 'متوسط' : 'صعب'; }

  /* ---------- data ---------- */
  function getJSON(url) {
    return fetch(url, { cache: 'no-cache' }).then(function (r) { if (!r.ok) throw new Error('HTTP ' + r.status); return r.json(); });
  }
  function loadIndex() {
    if (IDX) return Promise.resolve(IDX);
    var rq = GATED[BOOK] ? getJSON(BASE + BOOK + '/study-audio/ready-q.json').then(function (j) { RQ = {}; (j.ids || []).forEach(function (i) { RQ[i] = 1; }); }, function () { RQ = {}; }) : Promise.resolve();
    return rq.then(function () { return getJSON(BASE + 'banks/' + BOOK + '/index.json?v=20261203k'); }).then(function (j) { IDX = j; return j; });
  }
  function loadShard(ch) {
    if (SHARDS[ch.id]) return Promise.resolve(SHARDS[ch.id]);
    if (!ch.shard) { SHARDS[ch.id] = (FIG[ch.id] || []).slice(); return Promise.resolve(SHARDS[ch.id]); }
    return getJSON(BASE + 'banks/' + BOOK + '/' + ch.shard).then(function (j) {
      SHARDS[ch.id] = (j.questions || []).concat(FIG[ch.id] || []);
      return SHARDS[ch.id];
    });
  }
  /* أسئلة الرسوم البيانية: ملف إضافي جنب بنك الأسئلة، بيتضم لأسئلة كل فصل من غير ما يتغير البنك الأصلي */
  function loadFigs() {
    if (FIGLOADED) return FIGLOADED;
    FIGLOADED = getJSON(BASE + 'banks/' + BOOK + '/figs.json?v=20261210b').then(function (j) {
      var chs = (j && j.chapters) || {};
      Object.keys(chs).forEach(function (cid) { FIG[cid] = (chs[cid] || []).filter(function (q) { return q && q.id && q.q; }); });
      figCounts();
      return FIG;
    }, function () { return FIG; });
    return FIGLOADED;
  }
  function figCounts() {
    if (!IDX || !IDX.chapters) return;
    IDX.chapters.forEach(function (c) {
      var arr = FIG[c.id] || [];
      if (!arr.length) return;
      c.counts = c.counts || { tf: 0, mcq: 0, essay: 0, all: 0 };
      c.dcounts = c.dcounts || {};
      arr.forEach(function (q) {
        var k = q.k === 'tf' ? 'tf' : (q.k === 'essay' ? 'essay' : 'mcq'), d = String(q.d || 2);
        c.counts[k] = (c.counts[k] || 0) + 1;
        c.counts.all = (c.counts.all || 0) + 1;
        c.dcounts[d] = c.dcounts[d] || { tf: 0, mcq: 0, essay: 0 };
        c.dcounts[d][k] = (c.dcounts[d][k] || 0) + 1;
      });
    });
  }
  function loadCurriculum() {
    return sb.from('curriculum_state').select('item_id,excluded').eq('book', BOOK).then(function (r) {
      CX = {};
      (r.data || []).forEach(function (row) { if (row.excluded) CX[row.item_id] = true; });
      return CX;
    }, function () { return CX; });
  }
  function loadHistory() {
    if (!ME) return Promise.resolve({});
    return sb.from('qlog').select('qhash,chapter,chapter_label,correct,wrong_times,right_times,last_at,q_text').eq('user_id', ME.id).order('last_at', { ascending: false }).limit(1000).then(function (r) {
      HIST = {};
      (r.data || []).forEach(function (row) { HIST[row.qhash] = row; });
      return HIST;
    }, function () { return {}; });
  }

  /* ---------- logging ---------- */
  function queueLog(item) {
    Q.push(item);
    try { var old = JSON.parse(localStorage.getItem('smsm-q2') || '[]'); old.push(item); localStorage.setItem('smsm-q2', JSON.stringify(old.slice(-200))); } catch (e) {}
    flush();
  }
  var flushing = false;
  function flush() {
    if (flushing || !Q.length || !sb) return;
    flushing = true;
    var batch = Q.slice(0, 40);
    sb.rpc('log_answers', { items: batch }).then(function (r) {
      flushing = false;
      if (!r.error) { Q.splice(0, batch.length); try { localStorage.setItem('smsm-q2', JSON.stringify(Q)); } catch (e) {} if (Q.length) setTimeout(flush, 300); }
      else setTimeout(flush, 15000);
    }, function () { flushing = false; });
  }
  function logAnswer(q, chapter, correct, examLabel) {
    var h = qh(q);
    queueLog({ h: h, s: IDX.title || BOOK, e: (examLabel || '').slice(0, 190), q: q.q.slice(0, 1400), x: (q.why || '').slice(0, 2400), c: !!correct, ch: chapter.id, cl: chapter.label, d: q.d || 2, k: q.k, id: q.id });
    HIST[h] = { qhash: h, chapter: chapter.id, chapter_label: chapter.label, correct: correct, wrong_times: (HIST[h] ? HIST[h].wrong_times : 0) + (correct ? 0 : 1), right_times: (HIST[h] ? HIST[h].right_times : 0) + (correct ? 1 : 0) };
  }

  /* ---------- audio ---------- */
  function audioFor(ch, q) {
    if (CLIP[BOOK]) {
      var u = clipUrl(q); if (!u) { toast('مفيش صوت للسؤال ده.'); return; }
      if (AUD.el) { try { AUD.el.pause(); } catch (e) {} AUD.el.ontimeupdate = null; }
      AUD.el = new Audio(u); AUD.key = ''; AUD.id = q.id;
      AUD.el.play().catch(function () { toast('مش قادر أشغّل الصوت.'); });
      return;
    }
    if (!ch || !ch.shard) return;
    var key = BOOK + '/' + ch.shard;
    var go = function () {
      var seg = AUD.manifest[q.id];
      if (!seg) { toast('الصوت لسه بيتجهّز للفصل ده.'); return; }
      if (!AUD.el) { AUD.el = new Audio(); AUD.el.preload = 'none'; }
      if (AUD.key !== key) { AUD.el.src = BASE + 'banks/' + BOOK + '/audio/' + AUD.manifest.__file; AUD.key = key; }
      AUD.el.currentTime = seg[0] / 1000;
      AUD.id = q.id; AUD.end = seg[1] / 1000;
      AUD.el.ontimeupdate = function () { if (AUD.el.currentTime >= AUD.end) { AUD.el.pause(); } };
      AUD.el.play().catch(function () { toast('مش قادر أشغّل الصوت.'); });
    };
    if (AUD.key === key) return go();
    getJSON(BASE + 'banks/' + BOOK + '/audio/' + ch.shard).then(function (m) { AUD.manifest = m.seg || {}; AUD.manifest.__file = m.file; AUD.key = key; go(); }, function () { toast('الصوت لسه بيتجهّز للفصل ده.'); });
  }

  /* ---------- views ---------- */
  function clear() { root.innerHTML = ''; }
  function shell(kids) {
    var w = el('div', { class: 'exm-wrap' }, kids);
    clear(); root.appendChild(w); return w;
  }
  function header(sub) {
    function navLink(href, text) {
      var a = el('a', { class: 'exm-btn light small', href: href, text: text });
      a.addEventListener('click', function (e) {
        if (ST.view !== 'run' || !ST.run) return;
        e.preventDefault();
        saveRun();
        exmConfirm('لسه بتعمل امتحان. تقدمك هيتحفظ وتقدر تكمله من نفس السؤال في أي وقت.\nتخرج دلوقتي؟', 'أخرج').then(function (ok2) { if (ok2) location.href = href; });
      });
      return a;
    }
    return el('div', { class: 'exm-head' }, [
      el('div', {}, [el('h1', { text: IDX.title }), el('p', { text: sub })]),
      el('div', { class: 'exm-row' }, [
        navLink(BASE + 'mistakes/', 'أخطائي'),
        navLink(BASE + BOOK + '/study/', 'الشرح'),
        navLink(BASE, 'الرئيسية')
      ])
    ]);
  }

  function renderHome() {
    var live = IDX.chapters.filter(function (c) { return !CX[c.id]; });
    var totalQ = live.reduce(function (a, c) { return a + c.counts.all; }, 0);
    var seen = Object.keys(HIST).length;
    var kids = [header('امتحان بيتجمّع من بنك أسئلة الكتاب كل مرة، بأسئلة مش متكررة وتغطية لكل فكرة.')];
    kids.push(numReadNote());
    var saved = loadSavedRun();
    if (saved) {
      var doneN = (saved.res || []).length;
      kids.push(el('div', { class: 'exm-card', style: 'border:2px solid #1f6b4f' }, [
        el('div', { class: 'exm-row', style: 'justify-content:space-between' }, [
          el('div', {}, [
            el('h2', { text: 'عندك امتحان لسه مكملتش' }),
            el('div', { class: 'exm-muted', text: 'جاوبت على ' + doneN + ' من ' + saved.list.length + ' سؤال · واقف عند سؤال ' + ((saved.i || 0) + 1) + ' · الامتحان وتقدمه محفوظين على الجهاز ده' })
          ]),
          el('button', { class: 'exm-btn', text: 'كمّل من حيث وقفت', onclick: function () { resumeSaved(saved); } })
        ]),
        el('div', { class: 'exm-row', style: 'margin-top:10px' }, [
          el('button', { class: 'exm-btn light small', text: 'ابدأ امتحان جديد بدله', onclick: function () {
            exmConfirm('ده هيمسح الامتحان المحفوظ وتقدمه. متأكد؟', 'امسح وابدأ من جديد').then(function (ok2) { if (ok2) { clearSavedRun(); ST.view = 'builder'; renderBuilder(); } });
          } })
        ])
      ]));
    }
    kids.push(el('div', { class: 'exm-card' }, [
      el('div', { class: 'exm-row', style: 'justify-content:space-between' }, [
        el('div', {}, [
          el('h2', { text: 'امتحان جديد' }),
          el('div', { class: 'exm-muted', text: totalQ + ' سؤال متاح في ' + live.length + ' فصل · حلّيت ' + seen + ' سؤال قبل كده' })
        ]),
        el('button', { class: 'exm-btn', text: 'ابدأ', onclick: function () { ST.view = 'builder'; renderBuilder(); } })
      ]),
      el('div', { class: 'exm-row', style: 'margin-top:10px' }, [
        el('button', { class: 'exm-btn light small', text: 'تقريري حسب الفصل', onclick: function () { ST.view = 'report'; renderReport(); } })
      ])
    ]));
    var list = el('div', { class: 'exm-card' }, [el('h2', { text: 'الفصول' })]);
    IDX.chapters.forEach(function (c) {
      var answered = 0, right = 0;
      Object.keys(HIST).forEach(function (k) { var r = HIST[k]; if (r.chapter === c.id) { answered++; if (r.correct) right++; } });
      list.appendChild(el('div', { class: 'exm-ch' + (CX[c.id] ? ' cx' : '') }, [
        el('div', { style: 'flex:1;min-width:180px' }, [
          el('div', { style: 'font-weight:800' }, [String(c.n) + '. ' + c.label]),
          el('div', { class: 'n', text: (c.counts.all ? c.counts.all + ' سؤال · ' : 'مفيش أسئلة لسه · ') + (answered ? 'حلّيت ' + answered + ' · صح ' + pct(right, answered) + '%' : 'لسه ما حلّتش') })
        ]),
        CX[c.id] ? el('span', { class: 'exm-chip r', text: 'ملغي من المنهج' }) : null,
        el('div', { class: 'exm-tags' }, [
          c.counts.tf ? el('span', { class: 'exm-chip', text: 'صح/غلط ' + c.counts.tf }) : null,
          c.counts.mcq ? el('span', { class: 'exm-chip b', text: 'اختيار ' + c.counts.mcq }) : null,
          c.counts.essay ? el('span', { class: 'exm-chip g', text: 'مقالي ' + c.counts.essay }) : null
        ])
      ]));
    });
    kids.push(list);
    shell(kids);
  }

  function typeCount(c) {
    var n = 0;
    var dc = ST.diff && c.dcounts ? c.dcounts[String(ST.diff)] : null;
    if (ST.types.tf) n += (dc ? dc.tf : c.counts.tf) || 0;
    if (ST.types.mcq) n += (dc ? dc.mcq : c.counts.mcq) || 0;
    if (ST.types.essay && !NOESSAY[BOOK]) n += (dc ? dc.essay : c.counts.essay) || 0;
    return n;
  }
  function poolTotal() {
    var t = 0;
    IDX.chapters.forEach(function (c) { if (ST.sel[c.id] === false || (CX[c.id] && ST.sel[c.id] !== true)) return; t += typeCount(c); });
    return t;
  }

  // شريط صغير ظاهر: الأرقام بتتقرا من الشمال لليمين
  function numReadNote() {
    return el('div', { class: 'exm-numnote' }, [
      el('span', { text: '📖 الأرقام والمعادلات وصفوف المصفوفات بتتعرض بنفس ترتيب الكتاب بالظبط: من الشمال لليمين زي ما هي مطبوعة. مثال: ' }),
      el('bdi', { dir: 'ltr', text: '(1, 5, 4)' }),
      el('span', { text: ' يعني 1 وبعدين 5 وبعدين 4.' })
    ]);
  }

  function renderBuilder() {
    var kids = [header('اختار الفصول وعدد الأسئلة، والسؤال بيتجمّع لوحده.')];
    var box = el('div', { class: 'exm-card' }, [el('h2', { text: 'إعداد الامتحان' })]);
    box.appendChild(numReadNote());
    var chCbs = [];
    var chBox = el('div');
    /* picker numbers follow the syllabus (study pages), not the question bank's running numbers */
    function dispN(n) {
      if (BOOK === 'microeconomics') return n > 7 ? n - 7 : n;
      if (BOOK === 'accounting') return n > 8 ? n - 8 : n > 3 ? n - 3 : n;
      if (BOOK === 'legal') return n > 2 ? n - 2 : n;
      return n;
    }
    function chRow(c, lbl) {
      var cx = !!CX[c.id];
      var avail = typeCount(c);
      if (ST.sel[c.id] === undefined) ST.sel[c.id] = !cx;
      var cb = el('input', { type: 'checkbox' });
      cb.checked = avail > 0 && ST.sel[c.id] !== false;
      cb.disabled = !avail;
      cb.addEventListener('change', function () { ST.sel[c.id] = cb.checked; refreshCountSel(); if (cb._sync) cb._sync(); });
      chCbs.push({ c: c, cb: cb });
      return (el('div', { class: 'exm-ch' + (cb.checked ? ' on' : '') + (cx ? ' cx' : ''), style: avail ? null : 'opacity:.45' }, [
        el('label', {}, [cb, lbl || (String(dispN(c.n)) + '. ' + c.label), cx ? el('span', { class: 'exm-chip r', text: 'ملغي من المنهج', style: 'margin-inline-start:8px' }) : null]),
        el('span', { class: 'n', text: avail + ' سؤال' })
      ]));
    }
    var PARTS = {"accounting": {"1": "الباب الأول: الإطار النظري", "2": "الباب الأول: الإطار النظري", "3": "الباب الأول: الإطار النظري", "4": "الباب الثاني: المعالجة المحاسبية للمعاملات", "5": "الباب الثاني: المعالجة المحاسبية للمعاملات", "6": "الباب الثاني: المعالجة المحاسبية للمعاملات", "7": "الباب الثاني: المعالجة المحاسبية للمعاملات", "8": "الباب الثاني: المعالجة المحاسبية للمعاملات", "9": "الباب الثالث: التبويب والتلخيص والعرض", "10": "الباب الثالث: التبويب والتلخيص والعرض", "11": "الباب الثالث: التبويب والتلخيص والعرض"}, "legal": {"1": "القسم الأول: نظرية القانون", "2": "القسم الأول: نظرية القانون", "3": "القسم الثاني: نظرية الحق", "4": "القسم الثاني: نظرية الحق", "5": "القسم الثاني: نظرية الحق", "6": "القسم الثاني: نظرية الحق", "7": "القسم الثاني: نظرية الحق"}, "computer-applications": {"1": "قسم إدارة الأعمال: الكتاب الثاني", "2": "قسم إدارة الأعمال: الكتاب الثاني", "3": "قسم إدارة الأعمال: الكتاب الثاني", "4": "قسم إدارة الأعمال: الكتاب الثاني", "5": "قسم إدارة الأعمال: الكتاب الثاني", "9": "قسم إدارة الأعمال: الكتاب الثاني", "6": "قسم الاقتصاد: الكتاب الأول", "7": "قسم الاقتصاد: الكتاب الأول", "8": "قسم الاقتصاد: الكتاب الأول", "10": "قسم الاقتصاد: الكتاب الأول"}, "microeconomics": {"1": "الجزء الثاني: اقتصاديات إدارة الوقت", "2": "الجزء الثاني: اقتصاديات إدارة الوقت", "3": "الجزء الثاني: اقتصاديات إدارة الوقت", "4": "الجزء الثاني: اقتصاديات إدارة الوقت", "5": "الجزء الثاني: اقتصاديات إدارة الوقت", "6": "الجزء الثاني: اقتصاديات إدارة الوقت", "7": "الجزء الثاني: اقتصاديات إدارة الوقت", "8": "الجزء الأول: مبادئ الاقتصاد الجزئي", "9": "الجزء الأول: مبادئ الاقتصاد الجزئي", "10": "الجزء الأول: مبادئ الاقتصاد الجزئي", "11": "الجزء الأول: مبادئ الاقتصاد الجزئي", "12": "الجزء الأول: مبادئ الاقتصاد الجزئي", "13": "الجزء الأول: مبادئ الاقتصاد الجزئي", "14": "الجزء الأول: مبادئ الاقتصاد الجزئي", "15": "الجزء الأول: مبادئ الاقتصاد الجزئي", "16": "الجزء الأول: مبادئ الاقتصاد الجزئي"}};

    var CURR = { 'computer-applications': {
      lbl: { 1: '1. الإنترنت والأعمال الإلكترونية', 2: '2. التجارة الإلكترونية', 3: '3. نماذج الأعمال الإلكترونية', 6: '2. التجارة الإلكترونية', 7: '3. E-views', 8: '4. Office', 4: 'مراجعة (1): أسئلة إضافية على الفصول 1 إلى 3', 5: 'مراجعة (2): أسئلة إضافية على الفصول 1 إلى 3', 9: 'امتحان شامل على الفصول 1 إلى 3', 10: 'امتحان شامل على الفصول 2 إلى 4 (موضوعي)' },
      ord: { 6: 2, 7: 3, 8: 4, 10: 9, 1: 1, 2: 2, 3: 3, 4: 5, 5: 6, 9: 7 },
      ph: [{ part: 'قسم الاقتصاد: الكتاب الأول', o: 1, t: '1. الاقتصاد الرقمي' }, { part: 'قسم إدارة الأعمال: الكتاب الثاني', o: 4, t: '4. بناء الموقع الإلكتروني' }],
      cnt: 4 },
      'org-behavior': {
      lbl: { 4: '1. مدخل: المصطلحات', 5: '1. مدخل: تطور الفكر الإداري', 1: '1 و 2. مدخل + الدافعية (مراجعة مشتركة)', 6: '2. الدافعية: النظريات', 7: '2. الدافعية: الدوافع والحوافز', 8: '3. الرضا الوظيفي: نظريات الرضا (1)', 9: '3. الرضا الوظيفي: نظريات الرضا (2)', 2: '3. الرضا الوظيفي: مراجعة الفصل', 10: '4. ثقافة المنظمة: أبعاد الثقافة', 3: '4. ثقافة المنظمة: مراجعة الفصل', 15: '5. اتخاذ القرار', 16: '6. التمكين', 17: '7. الإبداعية', 18: '8. الأداء والمواطنة', 19: '9. القيادة', 20: '10. الاتصالات', 21: '11. موضوعات متقدمة' },
      ord: { 4: 1.1, 5: 1.2, 1: 1.5, 6: 2.1, 7: 2.2, 8: 3.1, 9: 3.2, 2: 3.3, 10: 4.1, 3: 4.2, 15: 5, 16: 6, 17: 7, 18: 8, 19: 9, 20: 10, 21: 11 } } };
    var cur = CURR[BOOK];
    function phRow(h) { return el('div', { class: 'exm-ch cx', style: 'opacity:.55' }, [el('label', {}, [el('input', { type: 'checkbox', disabled: 'disabled' }), h.t, el('span', { class: 'exm-chip r', text: 'ملغي من المنهج', style: 'margin-inline-start:8px' })]), el('span', { class: 'n', text: 'مفيش أسئلة' })]); }
    var pm = PARTS[BOOK];
    if (pm && IDX.chapters.every(function (c) { return pm[String(c.n)]; })) {
      var order = [], groups = {};
      IDX.chapters.forEach(function (c) { var p = pm[String(c.n)]; if (!groups[p]) { groups[p] = []; order.push(p); } groups[p].push(c); });
      var rank = { 'الأول': 1, 'الثاني': 2, 'الثالث': 3, 'الرابع': 4 };
      function pr(p) { var m = /(الأول|الثاني|الثالث|الرابع)/.exec(p); return m ? rank[m[1]] : 99; }
      order.sort(function (x, y) { return pr(x) - pr(y); });
      order.forEach(function (p) {
        var d = el('details', { class: 'exm-part', open: 'open' });
        var pcb = el('input', { type: 'checkbox' });
        var cnt = el('span', { class: 'n' });
        d.appendChild(el('summary', {}, [el('label', { onclick: function (ev) { ev.stopPropagation(); } }, [pcb, p]), cnt]));
        var inner = el('div', { class: 'exm-part-body' });
        var mine = [];
        if (cur) {
          var items = groups[p].map(function (c) { return { o: cur.ord[c.n], c: c }; }).concat(cur.ph.filter(function (h) { return h.part === p; }).map(function (h) { return { o: h.o, h: h }; }));
          items.sort(function (a, b) { return a.o - b.o; });
          items.forEach(function (it) { inner.appendChild(it.h ? phRow(it.h) : chRow(it.c, cur.lbl[it.c.n])); });
        } else groups[p].forEach(function (c) { inner.appendChild(chRow(c)); });
        d.appendChild(inner);
        function sync() {
          var rows = chCbs.filter(function (x) { return groups[p].indexOf(x.c) >= 0 && !x.cb.disabled; });
          var on = rows.filter(function (x) { return x.cb.checked; }).length;
          pcb.checked = rows.length > 0 && on === rows.length;
          pcb.indeterminate = on > 0 && on < rows.length;
          cnt.textContent = (cur ? cur.cnt : groups[p].length) + ' فصول';
        }
        chCbs.forEach(function (x) { if (groups[p].indexOf(x.c) >= 0) x.cb._sync = sync; });
        pcb.addEventListener('change', function () {
          chCbs.forEach(function (x) { if (groups[p].indexOf(x.c) >= 0 && !x.cb.disabled) { x.cb.checked = pcb.checked; ST.sel[x.c.id] = pcb.checked; x.cb.parentNode.parentNode.classList.toggle('on', pcb.checked); } });
          refreshCountSel(); sync();
        });
        sync();
        chBox.appendChild(d);
      });
    } else {
      var flat = IDX.chapters.slice();
      if (cur && cur.ord) flat.sort(function (x, y) { return (cur.ord[x.n] || 99) - (cur.ord[y.n] || 99); });
      flat.forEach(function (c) { chBox.appendChild(chRow(c, cur && cur.lbl && cur.lbl[c.n])); });
    }
    box.appendChild(chBox);
    var countSel = el('select', { class: 'exm-btn light small', style: 'min-height:38px;padding:2px 10px' });
    var opts = [10, 15, 20, 30, 40, 50];
    function refreshCountSel() {
      var total = poolTotal();
      var enabled = opts.filter(function (n) { return n <= total; });
      if (!enabled.length) enabled = [opts[0]];
      if (enabled.indexOf(ST.count) < 0) ST.count = enabled[enabled.length - 1];
      countSel.innerHTML = '';
      opts.forEach(function (n) { var o = el('option', { value: n, text: n + ' سؤال' }); if (enabled.indexOf(n) < 0) o.disabled = true; if (n === ST.count) o.selected = true; countSel.appendChild(o); });
    }
    refreshCountSel();
    countSel.addEventListener('change', function () { ST.count = Number(countSel.value); });
    var diffSel = el('select', { class: 'exm-btn light small', style: 'min-height:38px;padding:2px 10px' });
    [['0', 'كل المستويات'], ['1', 'سهل بس'], ['2', 'متوسط بس'], ['3', 'صعب بس']].forEach(function (p) { var o = el('option', { value: p[0], text: p[1] }); if (Number(p[0]) === ST.diff) o.selected = true; diffSel.appendChild(o); });
    diffSel.addEventListener('change', function () { ST.diff = Number(diffSel.value); renderBuilder(); });
    box.appendChild(el('div', { class: 'exm-row', style: 'margin-top:12px' }, [countSel, diffSel]));
    var typeBox = el('div', { class: 'exm-row', style: 'margin-top:10px' });
    [['tf', 'صح / غلط'], ['mcq', 'اختيار من متعدد'], ['essay', 'مقالي']].forEach(function (t) {
      if (t[0] === 'essay' && NOESSAY[BOOK]) return;
      var cb = el('input', { type: 'checkbox' }); cb.checked = ST.types[t[0]] !== false;
      cb.addEventListener('change', function () { ST.types[t[0]] = cb.checked; renderBuilder(); });
      typeBox.appendChild(el('label', { class: 'exm-chip', style: 'padding:6px 10px;cursor:pointer' }, [cb, ' ' + t[1]]));
    });
    box.appendChild(el('div', { class: 'exm-muted', style: 'margin-top:10px', text: 'نوع الأسئلة' }));
    box.appendChild(typeBox);
    box.appendChild(el('div', { class: 'exm-row', style: 'margin-top:14px' }, [
      el('button', { class: 'exm-btn', text: 'يلا نبدأ', onclick: startExam }),
      el('button', { class: 'exm-btn light', text: 'رجوع', onclick: function () { ST.view = 'home'; renderHome(); } })
    ]));
    kids.push(box);
    shell(kids);
  }

  function pick(pool, n) {
    var unseen = pool.filter(function (x) { return !HIST[qh(x.q)]; });
    var wrong = pool.filter(function (x) { var r = HIST[qh(x.q)]; return r && !r.correct; });
    var rest = pool.filter(function (x) { var r = HIST[qh(x.q)]; return r && r.correct; });
    var out = [];
    var src = unseen.length >= n ? unseen : unseen.concat(wrong).concat(rest);
    for (var i = src.length - 1; i > 0; i--) { var j = Math.floor(Math.random() * (i + 1)); var t = src[i]; src[i] = src[j]; src[j] = t; }
    return src.slice(0, n);
  }

  function startExam() {
    var chosen = IDX.chapters.filter(function (c) { return ST.sel[c.id] !== false && (!CX[c.id] || ST.sel[c.id] === true) && typeCount(c) > 0; });
    if (!chosen.length) { toast('اختار فصل واحد على الأقل.'); return; }
    Promise.all(chosen.map(loadShard)).then(function (lists) {
      var pool = [];
      chosen.forEach(function (c, i) { lists[i].forEach(function (q) { pool.push({ q: q, ch: c }); }); });
      pool = pool.filter(function (x) { return ST.types[x.q.k] !== false && (!ST.diff || x.q.d === ST.diff); });
      if (!pool.length) { toast('مفيش أسئلة بالمواصفات دي. غيّر الاختيار.'); renderBuilder(); return; }
      var want = Math.min(ST.count, pool.length);
      var tfs = pool.filter(function (x) { return x.q.k === 'tf'; });
      var mcqs = pool.filter(function (x) { return x.q.k === 'mcq'; });
      var ess = pool.filter(function (x) { return x.q.k === 'essay'; });
      var nTf = Math.min(tfs.length, Math.round(want * 0.4));
      var nMcq = Math.min(mcqs.length, Math.round(want * 0.5));
      var nEs = Math.min(ess.length, Math.max(0, want - nTf - nMcq));
      var picked = [].concat(pick(tfs, nTf), pick(mcqs, nMcq), pick(ess, nEs));
      if (picked.length < want) {
        var used = new Set(picked.map(function (x) { return x.q.id; }));
        var extra = pool.filter(function (x) { return !used.has(x.q.id); });
        picked = picked.concat(pick(extra, want - picked.length));
      }
      /* خلي فيه سؤال رسم بياني واحد على الأقل لو الفصول المختارة فيها رسوم */
      if (want >= 3 && picked.length) {
        var figPool = pool.filter(function (x) { return x.q && x.q.fig; });
        var hasFig = picked.some(function (x) { return x.q && x.q.fig; });
        if (figPool.length && !hasFig) {
          var fq = pick(figPool, 1)[0];
          var slot = -1, zz;
          if (fq) {
            for (zz = picked.length - 1; zz >= 0; zz--) { if (!(picked[zz].q && picked[zz].q.fig) && picked[zz].q.k === fq.q.k) { slot = zz; break; } }
            if (slot < 0) for (zz = picked.length - 1; zz >= 0; zz--) { if (!(picked[zz].q && picked[zz].q.fig)) { slot = zz; break; } }
            if (slot >= 0) picked[slot] = fq;
          }
        }
      }
      for (var i = picked.length - 1; i > 0; i--) { var j = Math.floor(Math.random() * (i + 1)); var t = picked[i]; picked[i] = picked[j]; picked[j] = t; }
      ST.run = { list: picked, i: 0, res: new Array(picked.length).fill(null), drafts: {}, started: Date.now(), label: 'امتحان تلقائي · ' + chosen.length + ' فصل' };
      ST.view = 'run';
      saveRun();
      renderRun();
    }, function () { toast('مش قادر أحمّل بنك الأسئلة. جرّب تاني.'); });
  }

  function renderRun() {
    var R = ST.run; if (!R) { renderHome(); return; }
    var cur = R.list[R.i];
    var q = cur.q, ch = cur.ch;
    var kids = [header('سؤال ' + (R.i + 1) + ' من ' + R.list.length)];
    var bar = el('div', { class: 'exm-prog' }, [el('i', { style: 'width:' + pct(doneCount(R), R.list.length) + '%' })]);
    kids.push(bar);
    var card = el('div', { class: 'exm-card' });
    card.appendChild(el('div', { class: 'exm-row', style: 'justify-content:space-between' }, [
      el('div', { class: 'exm-tags' }, [
        el('span', { class: 'exm-chip', text: 'الفصل ' + ch.n }),
        el('span', { class: 'exm-chip b', text: q.k === 'tf' ? 'صح / غلط' : q.k === 'mcq' ? 'اختيار من متعدد' : 'مقالي' }),
        el('span', { class: 'exm-chip', text: 'صعوبة: ' + diffLabel(q.d) })
      ]),
      el('button', { class: 'exm-btn light small', text: 'إنهاء', onclick: function () {
        tryFinish();
      } })
    ]));
    card.appendChild(el('div', { class: 'exm-q', text: q.q }));
    var figb = figBox(q); if (figb) card.appendChild(figb);
    var hintBox = el('div', { class: 'exm-hint', style: 'display:none' });
    var hintBtn = el('button', { class: 'exm-btn light small exm-hint-btn', text: '💡 تلميح', onclick: function () {
      var open = hintBox.style.display !== 'none';
      if (open) { hintBox.style.display = 'none'; hintBtn.textContent = '💡 تلميح'; return; }
      if (!hintBox.firstChild) {
        if (q.hint) hintBox.appendChild(el('div', { class: 'exm-hint-law', text: 'الطريقة: ' + q.hint }));
        var law = null, rl = null;
        if (/\d/.test(q.q || '')) {
          if (ch.rules) {
            for (var ri = 0; ri < ch.rules.length && !law; ri++) {
              var cand = ch.rules[ri];
              for (var ki = 0; ki < cand.k.length; ki++) {
                if (cand.k[ki] === '' || (q.q || '').indexOf(cand.k[ki]) > -1) { law = cand.f; rl = cand; break; }
              }
            }
          } else if (ch.formula) law = ch.formula;
        }
        if (law) hintBox.appendChild(el('div', { class: 'exm-hint-law', text: 'القانون: ' + law }));
        if (rl && rl.steps && rl.steps.length) {
          var st = el('ol', { class: 'exm-hint-steps' });
          rl.steps.forEach(function (s) { var li = el('li'); appendMarked(li, s); st.appendChild(li); });
          hintBox.appendChild(st);
        }
        if (rl && rl.ex) {
          var exb = el('div', { class: 'exm-hint-ex' });
          var exq = el('p', { class: 'exm-hint-exq' }); appendMarked(exq, 'مثال سريع: ' + rl.ex.q); exb.appendChild(exq);
          (rl.ex.w || []).forEach(function (w) { var wd = el('div', { class: 'exm-hint-exw' }); appendMarked(wd, w); exb.appendChild(wd); });
          var exa = el('p', { class: 'exm-hint-exa' }); appendMarked(exa, 'إجابة المثال: ' + rl.ex.a); exb.appendChild(exa);
          hintBox.appendChild(exb);
        }
        var ref = 'المعلومة دي من موضوع: ' + (ch.label || ('الفصل ' + ch.n)) + ' (الفصل ' + ch.n + ')';
        if (q.srcPage) ref += ' — راجع صفحة ' + q.srcPage + ' في الكتاب';
        hintBox.appendChild(el('div', { class: 'exm-hint-topic', text: ref }));
      }
      hintBox.style.display = '';
      hintBtn.textContent = 'إخفاء التلميح';
    } });
    var hintRowKids = [hintBtn];
    var seqs = (q.q || '').match(/\[[^\]\n]*\d[^\]\n]*\]|\([^()\n]*\d *,[^()\n]*\)|\|[^|\n]*\d[^|\n]*\|/g);
    seqs = seqs ? seqs.filter(function (s) { return /[,;]/.test(s) || /\d\s+\d/.test(s); }) : [];
    var noteBox = null, noteBtn = null;
    if (seqs.length) {
      var ORD = ['الأول', 'التاني', 'التالت', 'الرابع', 'الخامس'];
      noteBox = el('div', { class: 'exm-hint', style: 'display:none' });
      seqs.slice(0, 4).forEach(function (s) {
        var inner = s.replace(/^[\[(|]/, '').replace(/[\])|]$/, '');
        if (inner.indexOf(';') > -1) {
          inner.split(';').forEach(function (row, ri) {
            var t = row.trim(); if (!t) return;
            var line = el('div', { class: 'exm-readnote-line' });
            line.appendChild(el('span', { text: 'الصف ' + (ORD[ri] || (ri + 1)) + ': ' }));
            line.appendChild(el('bdi', { dir: 'ltr', text: t }));
            noteBox.appendChild(line);
          });
        } else {
          var line2 = el('div', { class: 'exm-readnote-line' });
          line2.appendChild(el('bdi', { dir: 'ltr', text: s }));
          noteBox.appendChild(line2);
        }
      });
      noteBox.appendChild(el('div', { class: 'exm-readnote-foot', text: 'الأرقام والصفوف بتتقرا من الشمال لليمين، زي ما هي مكتوبة بالظبط.' }));
      noteBtn = el('button', { class: 'exm-btn light small', text: '📖 ترتيب القراءة', onclick: function () {
        var o = noteBox.style.display !== 'none';
        noteBox.style.display = o ? 'none' : '';
        noteBtn.textContent = o ? '📖 ترتيب القراءة' : 'إخفاء ترتيب القراءة';
      } });
      hintRowKids.push(noteBtn);
    }
    card.appendChild(el('div', { class: 'exm-row', style: 'margin-top:6px' }, hintRowKids));
    card.appendChild(hintBox);
    if (noteBox) card.appendChild(noteBox);
    var fb = el('div');
    var answered = false;

    function showFeedback(correct, picked, restore) {
      if (answered) return; answered = true;
      var f = el('div', { class: 'exm-fb ' + (correct ? 'ok' : 'bad') }, [
        el('div', { class: 'exm-fbhead' }, [figEl(correct), el('h3', { text: correct ? 'إجابة صح' : 'إجابة غلط' })])
      ]);
      if (q.why) f.appendChild(el('div', { class: 'why', text: q.why }));
      if (q.wrong && q.wrong.length) {
        var ul = el('ul', { class: 'wlist' });
        var opts = q.o || [];
        q.wrong.forEach(function (w, idx) {
          if (!w) return;
          if (q.k !== 'essay' && idx === q.a) return;
          var label = opts[idx] !== undefined ? '«' + opts[idx] + '»: ' : '';
          ul.appendChild(el('li', { text: label + w }));
        });
        if (ul.children.length) {
          f.appendChild(el('div', { class: 'exm-muted', style: 'font-weight:800;margin-top:8px', text: 'ليه الإجابات التانية غلط' }));
          f.appendChild(ul);
        }
      }
      if (q.src) f.appendChild(el('div', { class: 'srcq', text: 'من الكتاب' + (q.srcPage ? ' (ص ' + q.srcPage + ')' : '') + ': «' + q.src + '»' }));
      f.appendChild(el('div', { class: 'exm-row', style: 'margin-top:10px' }, [
        audioBtn(ch, q),
        el('button', { class: 'exm-btn small', text: R.i + 1 < R.list.length ? 'السؤال اللي بعده' : 'خلّص الامتحان', onclick: next })
      ]));
      fb.innerHTML = ''; fb.appendChild(f);
      if (!restore) {
        R.res[R.i] = { p: picked == null ? null : picked, k: !!correct };
        if (R.drafts) delete R.drafts[R.i];
        saveRun();
        logAnswer(q, ch, correct, R.label);
        refreshNav();
      }
    }

    function go(j) {
      if (j < 0 || j >= R.list.length) return;
      R.i = j; saveRun(); renderRun();
      try { window.scrollTo(0, 0); } catch (e) {}
    }
    function tryFinish() {
      var left = R.list.length - doneCount(R);
      if (!left) { finishExam(); return; }
      exmConfirm('لسه ' + left + ' سؤال ما اتحلّوش، ومش هيتحسبوا في النتيجة. تخلّص دلوقتي ولا ترجع تحلّهم؟', 'خلّص الامتحان').then(function (ok2) { if (ok2) finishExam(); });
    }
    function next() {
      if (R.i + 1 < R.list.length) go(R.i + 1); else tryFinish();
    }
    var navBox = el('div');
    function refreshNav() {
      navBox.innerHTML = '';
      var last = R.i + 1 >= R.list.length;
      var gridOpen = navBox._open;
      navBox.appendChild(el('div', { class: 'exm-nav' }, [
        el('button', { class: 'exm-btn light small', text: '→ السابق', disabled: R.i === 0 ? 'disabled' : null, onclick: function () { go(R.i - 1); } }),
        el('button', { class: 'exm-btn light small', text: gridOpen ? 'اقفل القائمة' : 'الأسئلة ' + doneCount(R) + '/' + R.list.length, onclick: function () { navBox._open = !navBox._open; refreshNav(); } }),
        el('button', { class: 'exm-btn light small', text: last ? 'خلّص الامتحان' : 'التالي ←', onclick: next })
      ]));
      if (gridOpen) {
        var g = el('div', { class: 'exm-grid' });
        R.list.forEach(function (x, j) {
          var r = R.res[j];
          g.appendChild(el('button', { class: 'exm-gq' + (r ? (r.k ? ' ok' : ' bad') : '') + (j === R.i ? ' cur' : ''), text: String(j + 1), onclick: function () { go(j); } }));
        });
        navBox.appendChild(g);
        navBox.appendChild(el('div', { class: 'exm-muted', style: 'margin-top:6px;font-size:13px', text: 'أخضر = صح · أحمر = غلط · رمادي = لسه ما اتحلّش. تقدر تروح لأي سؤال وترجع.' }));
      }
    }

    if (q.k === 'essay') {
      var ta = el('textarea', { class: 'exm-essay', placeholder: 'اكتب إجابتك هنا…' });
      R.drafts = R.drafts || {};
      if (!R.res[R.i] && R.drafts[R.i]) ta.value = R.drafts[R.i];
      ta.addEventListener('input', function () {
        if (answered) return;
        if (ta.value.trim()) R.drafts[R.i] = ta.value; else delete R.drafts[R.i];
        saveRun();
      });
      card.appendChild(ta);
      card.appendChild(el('div', { class: 'exm-row', style: 'margin-top:10px' }, [
        el('button', { class: 'exm-btn', text: 'شوف الإجابة النموذجية', onclick: function () {
          var box = el('div', { class: 'exm-fb ok', style: 'margin-top:12px' }, [el('h3', { text: 'الإجابة النموذجية' })]);
          if (q.model) box.appendChild(el('div', { class: 'why', text: q.model }));
          if (q.points && q.points.length) {
            var ul = el('ul', { class: 'wlist' });
            q.points.forEach(function (p) { ul.appendChild(el('li', { style: 'border-color:#1f6b4f;background:rgba(31,107,79,.06)', text: p })); });
            box.appendChild(el('div', { class: 'exm-muted', style: 'font-weight:800', text: 'نقاط لازم تكون كتبتها' }));
            box.appendChild(ul);
          }
          box.appendChild(el('div', { class: 'exm-row', style: 'margin-top:10px' }, [
            audioBtn(ch, q),
            el('button', { class: 'exm-btn small', text: 'جبتها صح', onclick: function () { showFeedback(true); } }),
            el('button', { class: 'exm-btn red small', text: 'جبتها غلط', onclick: function () { showFeedback(false); } })
          ]));
          fb.innerHTML = ''; fb.appendChild(box);
        } })
      ]));
    } else {
      var opts = q.o || [];
      opts.forEach(function (o, idx) {
        var b = el('button', { class: 'exm-opt', text: o });
        b.addEventListener('click', function () {
          if (answered) return;
          var correct = idx === q.a;
          Array.prototype.forEach.call(card.querySelectorAll('.exm-opt'), function (x, i2) {
            x.classList.remove('sel');
            if (i2 === q.a) { x.classList.add('ok'); x.appendChild(el('span', { class: 'mark', text: '✓' })); }
            if (i2 === idx && !correct) { x.classList.add('bad'); x.appendChild(el('span', { class: 'mark', text: '✕' })); }
          });
          showFeedback(correct, idx);
        });
        card.appendChild(b);
      });
    }
    card.appendChild(fb);
    var prev = R.res[R.i];
    if (prev) {
      if (q.k !== 'essay' && prev.p != null) {
        Array.prototype.forEach.call(card.querySelectorAll('.exm-opt'), function (x, i2) {
          if (i2 === q.a) { x.classList.add('ok'); x.appendChild(el('span', { class: 'mark', text: '✓' })); }
          if (i2 === prev.p && !prev.k) { x.classList.add('bad'); x.appendChild(el('span', { class: 'mark', text: '✕' })); }
        });
      }
      showFeedback(prev.k, prev.p, true);
    }
    refreshNav();
    kids.push(navBox);
    kids.push(card);
    shell(kids);
  }

  function finishExam() {
    var R = ST.run;
    if (!R) { renderHome(); return; }
    clearSavedRun();
    var A = ansList(R);
    var total = A.length, right = A.filter(function (a) { return a.correct; }).length;
    ST.last = { total: total, right: right, answers: A.slice() };
    ST.view = 'done';
    var kids = [header('نتيجة الامتحان')];
    var card = el('div', { class: 'exm-card' }, [
      el('h2', { text: right + ' صح من ' + total }),
      el('div', { class: 'exm-muted', text: 'النسبة ' + pct(right, total) + '% · الوقت ' + Math.max(1, Math.round((Date.now() - R.started) / 60000)) + ' دقيقة' })
    ]);
    var byCh = {};
    A.forEach(function (a) { var k = a.ch.id; byCh[k] = byCh[k] || { label: a.ch.label, n: 0, r: 0 }; byCh[k].n++; if (a.correct) byCh[k].r++; });
    var tb = el('table', { class: 'exm-table' }, [el('tr', {}, [el('th', { text: 'الفصل' }), el('th', { text: 'أسئلة' }), el('th', { text: 'صح' }), el('th', { text: 'النسبة' })])]);
    Object.keys(byCh).forEach(function (k) { var v = byCh[k]; tb.appendChild(el('tr', {}, [el('td', { text: v.label }), el('td', { text: String(v.n) }), el('td', { text: String(v.r) }), el('td', { text: pct(v.r, v.n) + '%' })])); });
    card.appendChild(tb);
    card.appendChild(el('div', { class: 'exm-row', style: 'margin-top:14px' }, [
      el('button', { class: 'exm-btn', text: 'امتحان تاني', onclick: function () { ST.run = null; ST.view = 'builder'; renderBuilder(); } }),
      el('button', { class: 'exm-btn light', text: 'راجع أخطاءك', onclick: function () { ST.view = 'review'; renderReview(); } }),
      el('button', { class: 'exm-btn light', text: 'تقريري', onclick: function () { ST.view = 'report'; renderReport(); } })
    ]));
    kids.push(card);
    shell(kids);
  }

  function renderReview() {
    var L = ST.last;
    var kids = [header('مراجعة إجابات الامتحان')];
    var wrong = (L ? L.answers : []).filter(function (a) { return !a.correct; });
    var card = el('div', { class: 'exm-card' }, [el('h2', { text: 'اللي غلطت فيه (' + wrong.length + ')' })]);
    if (!wrong.length) card.appendChild(el('div', { class: 'exm-empty', text: 'مفيش أخطاء في الامتحان ده. تمام.' }));
    wrong.forEach(function (a) {
      var q = a.q;
      card.appendChild(el('div', { style: 'margin-top:12px;padding-top:12px;border-top:1px dashed rgba(42,33,24,.3)' }, [
        el('div', { class: 'exm-tags' }, [el('span', { class: 'exm-chip', text: a.ch.label }), el('span', { class: 'exm-chip b', text: q.k === 'tf' ? 'صح/غلط' : q.k === 'mcq' ? 'اختيار' : 'مقالي' })]),
        el('div', { class: 'exm-q', text: q.q }),
        figBox(q),
        q.why ? el('div', { class: 'why', text: q.why, style: 'padding:8px 12px;border-inline-start:4px solid #1f6b4f;background:rgba(31,107,79,.08)' }) : null,
        q.src ? el('div', { class: 'srcq', text: 'من الكتاب' + (q.srcPage ? ' (ص ' + q.srcPage + ')' : '') + ': «' + q.src + '»' }) : null,
        el('div', { class: 'exm-row', style: 'margin-top:8px' }, [audioBtn(a.ch, q)])
      ]));
    });
    card.appendChild(el('div', { class: 'exm-row', style: 'margin-top:14px' }, [el('button', { class: 'exm-btn light', text: 'رجوع', onclick: function () { ST.view = 'done'; finishExam(); } })]));
    kids.push(card);
    shell(kids);
  }

  function renderReport() {
    var kids = [header('تقريري حسب الفصل')];
    var card = el('div', { class: 'exm-card' }, [el('h2', { text: 'أدائي في كل فصل' })]);
    var rows = {};
    Object.keys(HIST).forEach(function (k) {
      var r = HIST[k];
      if (!r.chapter) return;
      var key = r.chapter;
      rows[key] = rows[key] || { label: r.chapter_label || key, n: 0, right: 0, wrong: 0 };
      rows[key].n++; if (r.correct) rows[key].right++; else rows[key].wrong++;
    });
    var tb = el('table', { class: 'exm-table' }, [el('tr', {}, [el('th', { text: 'الفصل' }), el('th', { text: 'حلّيت' }), el('th', { text: 'صح' }), el('th', { text: 'النسبة' }), el('th', { text: 'أخطاء مفتوحة' })])]);
    var any = false;
    IDX.chapters.forEach(function (c) {
      var r = rows[c.id]; if (!r) return; any = true;
      tb.appendChild(el('tr', {}, [
        el('td', { text: c.label + (CX[c.id] ? ' (ملغي)' : '') }),
        el('td', { text: String(r.n) }),
        el('td', { text: String(r.right) }),
        el('td', { text: pct(r.right, r.n) + '%' }),
        el('td', { text: String(r.wrong) })
      ]));
    });
    if (!any) card.appendChild(el('div', { class: 'exm-empty', text: 'لسه ما حلّتش أسئلة. ابدأ امتحان وبعدها التقرير هيبان هنا.' }));
    else card.appendChild(tb);
    card.appendChild(el('div', { class: 'exm-row', style: 'margin-top:14px' }, [
      el('button', { class: 'exm-btn light', text: 'رجوع', onclick: function () { ST.view = 'home'; renderHome(); } }),
      el('a', { class: 'exm-btn light', href: BASE + 'mistakes/', text: 'كل أخطائي' })
    ]));
    kids.push(card);
    shell(kids);
  }

  /* ---------- boot ---------- */
  function boot() {
    var tries = 0;
    (function wait() {
      var api = window.__smsmApi;
      if (!api || !api.me()) {
        if (++tries > 100) { root.innerHTML = '<div class="exm-wrap"><div class="exm-empty">مش قادر أحمّل الحساب. اعمل تحديث للصفحة.</div></div>'; return; }
        return setTimeout(wait, 150);
      }
      sb = api.sb; ME = api.me();
      Promise.all([loadIndex(), loadCurriculum(), loadHistory()]).then(function () { return loadFigs(); }).then(function () {
        // الفصول الملغية من المنهج: علم cancelled في بنك الأسئلة + حالة المنهج من الحساب
        (IDX.chapters || []).forEach(function (c) { if (c.cancelled) CX[c.id] = true; });
        ST.view = 'home';
        renderHome();
      }, function () {
        root.innerHTML = '<div class="exm-wrap"><div class="exm-empty">مش قادر أحمّل بنك الأسئلة. جرّب تحديث الصفحة.</div></div>';
      });
      document.addEventListener('visibilitychange', function () { if (document.hidden) flush(); });
      window.addEventListener('pagehide', flush);
      try { var pend = JSON.parse(localStorage.getItem('smsm-q2') || '[]'); if (pend.length) { Q = pend; flush(); } } catch (e) {}
    })();
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot); else boot();
})();


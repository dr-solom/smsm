/* SMSM loading skeleton. Loaded synchronously in <head> on every page. Same look as the app's native skeleton.
   Safety: it never intercepts touches (pointer-events:none), is removed on load+ready, on bfcache restore, and by a hard timer. */
(function () {
  if (window.__smSkel) return; window.__smSkel = 1;
  var d = document, root = d.documentElement, node = null, gone = false, loaded = false, ready = false;
  root.classList.add('smsm-pre');
  var preSt = d.createElement('style'); preSt.id = 'smsm-pre-css';
  preSt.textContent = 'html.smsm-pre body>*:not(#smsm-skel):not(.smx){display:none!important}';
  root.appendChild(preSt);   /* content stays hidden until smsm-app removes smsm-pre after an auth decision */
  var css = '#smsm-skel{position:fixed;inset:0;z-index:2147483000;background:#fbf6e6;pointer-events:none;overflow:hidden;opacity:1;transition:opacity .2s ease}' +
    '#smsm-skel.o{opacity:0}#smsm-skel .w{padding:16px;max-width:760px;margin:0 auto;animation:smskp .85s ease-in-out infinite alternate}' +
    '#smsm-skel i{display:block;background:#e6dcbc;border-radius:10px}#smsm-skel .c{border-radius:50%;width:46px;height:46px;flex:none;margin-inline-end:12px}' +
    '#smsm-skel .r{display:flex;align-items:center;margin-bottom:22px}#smsm-skel .r div{flex:1}' +
    '@keyframes smskp{from{opacity:.55}to{opacity:1}}@media(prefers-reduced-motion:reduce){#smsm-skel .w{animation:none}}';
  function row(w2) { return '<div class="r"><i class="c"></i><div><i style="height:14px;margin-bottom:8px"></i><i style="height:12px;width:' + w2 + 'px"></i></div></div>'; }
  function show() {
    if (gone || node) return;
    var st = d.createElement('style'); st.id = 'smsm-skel-css'; st.textContent = css;
    node = d.createElement('div'); node.id = 'smsm-skel'; node.setAttribute('aria-hidden', 'true');
    node.innerHTML = '<div class="w"><i style="height:56px;margin-bottom:18px"></i>' + row(140) +
      '<i style="height:150px;margin-bottom:14px"></i><i style="height:150px;margin-bottom:14px"></i>' + row(120) +
      '<i style="height:150px;margin-bottom:14px"></i><div style="display:flex;margin-top:4px"><i style="flex:1;height:42px;margin-inline-end:10px"></i><i style="flex:1;height:42px"></i></div></div>';
    root.appendChild(st); root.appendChild(node);
  }
  function kill() {
    gone = true;
    var n = node, s = d.getElementById('smsm-skel-css');
    if (n) n.classList.add('o');
    setTimeout(function () { try { if (n && n.parentNode) n.parentNode.removeChild(n); if (s && s.parentNode) s.parentNode.removeChild(s); } catch (e) {} node = null; }, 260);   /* removed even if the transition never ends */
  }
  function maybe() { if (loaded && ready && !gone) setTimeout(kill, 60); }
  window.addEventListener('load', function () { loaded = true; setTimeout(function () { ready = ready || !!d.getElementById('smsm-gate') || false; maybe(); }, 0); });
  window.addEventListener('smsm:ready', function () { ready = true; maybe(); });
  window.addEventListener('pageshow', function (e) { if (e.persisted) { gone = true; var n = d.getElementById('smsm-skel'); if (n && n.parentNode) n.parentNode.removeChild(n); } });
  setTimeout(function () { if (!gone) kill(); }, 6000);     /* hard cap: never longer than 6 s, whatever happens */
  setTimeout(function () { if (loaded && !gone) kill(); }, 3500);   /* page is loaded but the app never signalled: still go */
  show();
})();

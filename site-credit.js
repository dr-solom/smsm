/* Made by Dr. Islam Al-Zuhairi - footer credit (SMSM) */
(function () {
  if (window.__smsmCredit) return;
  window.__smsmCredit = 1;
  var CLS = 'smsm-credit';
  var CSSID = 'smsm-credit-css';
  var CSS = '.smsm-credit{display:block;flex:0 0 auto;width:100%;box-sizing:border-box;margin:0;padding:30px 16px calc(34px + env(safe-area-inset-bottom,0px));text-align:center;direction:ltr;background:transparent;font-family:"Segoe UI",Tahoma,system-ui,-apple-system,sans-serif;font-size:12px;font-weight:600;letter-spacing:.07em;color:#6b5f4a;line-height:1.6;text-shadow:0 1px 0 rgba(251,246,230,.85);}.smsm-credit:before{content:"";display:block;width:46px;margin:0 auto 12px;border-top:1px solid rgba(42,33,24,.22);}.smsm-credit .n{color:#2a2118;font-weight:700;}';
  function ensureStyle() {
    if (document.getElementById(CSSID) || !document.head) return;
    var s = document.createElement('style');
    s.id = CSSID;
    s.textContent = CSS;
    document.head.appendChild(s);
  }
  var foot = null;
  function makeFoot() {
    foot = document.createElement('footer');
    foot.className = CLS;
    foot.setAttribute('role', 'contentinfo');
    foot.innerHTML = '<span>Made by <span class="n">Dr. Islam Al-Zuhairi</span></span>';
  }
  function pickHost() {
    var best = null, bestH = 0;
    var all = document.body ? document.body.getElementsByTagName('*') : [];
    for (var i = 0; i < all.length; i++) {
      var el = all[i];
      if (el === foot) continue;
      var cs = window.getComputedStyle(el);
      if ((cs.overflowY === 'auto' || cs.overflowY === 'scroll') && el.scrollHeight > el.clientHeight + 50) {
        if (el.scrollHeight > bestH) { bestH = el.scrollHeight; best = el; }
      }
    }
    return best || document.body;
  }
  function place() {
    if (!document.body) return;
    ensureStyle();
    if (!foot) makeFoot();
    var host = pickHost();
    if (!host) return;
    if (foot.parentNode !== host || host.lastElementChild !== foot) host.appendChild(foot);
  }
  var t = null;
  function soon() { clearTimeout(t); t = setTimeout(place, 250); }
  function boot() {
    place();
    [300, 900, 1800, 3200, 6000].forEach(function (ms) { setTimeout(place, ms); });
    window.addEventListener('load', place);
    window.addEventListener('resize', soon);
    if (window.MutationObserver) new MutationObserver(soon).observe(document.body, { childList: true, subtree: true });
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();
})();

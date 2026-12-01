/* SMSM PWA: registers the service worker and shows an install button
   when the browser offers one (Android/Chrome). Hidden if already
   installed or if the student dismissed it before. */
(function () {
  if ('serviceWorker' in navigator) {
    window.addEventListener('load', function () {
      navigator.serviceWorker.register('/smsm/sw.js', { scope: '/smsm/' }).catch(function () {});
    });
  }

  var deferred = null;
  var DISMISS_KEY = 'smsm-pwa-dismissed';

  function installed() {
    return (window.matchMedia && window.matchMedia('(display-mode: standalone)').matches)
      || window.navigator.standalone === true;
  }

  function makeBtn() {
    if (document.getElementById('smsm-install')) return;
    var b = document.createElement('button');
    b.id = 'smsm-install';
    b.type = 'button';
    b.textContent = '📲 ثبّت تطبيق SMSM';
    b.setAttribute('style', [
      'position:fixed', 'bottom:16px', 'inset-inline-start:16px', 'z-index:9999',
      'background:#1f6b4f', 'color:#fff', 'border:none', 'border-radius:999px',
      'padding:10px 18px', 'font-size:15px', 'font-family:inherit',
      'box-shadow:0 4px 14px rgba(0,0,0,.25)', 'cursor:pointer'
    ].join(';'));
    b.addEventListener('click', function () {
      if (!deferred) { b.remove(); return; }
      deferred.prompt();
      deferred.userChoice.finally(function () { deferred = null; b.remove(); });
    });
    // small dismiss affordance: long-press / right-click hides it for good
    b.addEventListener('contextmenu', function (e) {
      e.preventDefault();
      try { localStorage.setItem(DISMISS_KEY, '1'); } catch (e2) {}
      b.remove();
    });
    document.body.appendChild(b);
  }

  window.addEventListener('beforeinstallprompt', function (e) {
    e.preventDefault();
    if (installed()) return;
    try { if (localStorage.getItem(DISMISS_KEY)) return; } catch (e2) {}
    deferred = e;
    if (document.readyState === 'loading') {
      document.addEventListener('DOMContentLoaded', makeBtn);
    } else {
      makeBtn();
    }
  });

  window.addEventListener('appinstalled', function () {
    deferred = null;
    var b = document.getElementById('smsm-install');
    if (b) b.remove();
  });
})();

/* Clarvix: "Log in" button (HE כניסה / EN Log in / ES Entrar / AR دخول) that goes to the Clarvix One owner panel.
   Added to every HTML page on clarvix.net with <script src="/clarvix-login.js?v=1" defer></script>.
   Pages that draw their own button mark it with data-clx-login (the home and /one do); otherwise a slim top bar is added.
   It never runs inside the demo iframes. External file only: no inline code (CSP). */
(function () {
  'use strict';
  if (window.top !== window.self) return;
  var HREF = 'https://one.clarvix.net/crm';
  var LABELS = { he: 'כניסה', en: 'Log in', es: 'Entrar', ar: 'دخول' };
  function lang() { return (document.documentElement.lang || 'en').slice(0, 2).toLowerCase(); }
  function label() { return LABELS[lang()] || LABELS.en; }
  function init() {
    if (document.querySelector('[data-clx-login]')) return;
    var link = document.createElement('link');
    link.rel = 'stylesheet';
    link.href = '/clarvix-login.css?v=1';
    document.head.appendChild(link);
    var bar = document.createElement('div');
    bar.className = 'clx-topbar';
    var a = document.createElement('a');
    a.className = 'clx-login';
    a.href = HREF;
    a.setAttribute('data-clx-login', 'topbar');
    a.textContent = label();
    a.addEventListener('click', function () {
      try { if (typeof window.gtag === 'function') window.gtag('event', 'login_click', { placement: 'topbar', language: lang() }); } catch (e) {}
    });
    bar.appendChild(a);
    document.body.insertBefore(bar, document.body.firstChild);
    new MutationObserver(function () { a.textContent = label(); }).observe(document.documentElement, { attributes: true, attributeFilter: ['lang'] });
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
})();

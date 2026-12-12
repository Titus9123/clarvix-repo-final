/* Clarvix SmartQuote demo — GA4 (G-P4R22F19B8). Self-hosted loader so the page keeps script-src without 'unsafe-inline'. */
(function () {
  var ID = 'G-P4R22F19B8';
  window.dataLayer = window.dataLayer || [];
  window.gtag = function () { window.dataLayer.push(arguments); };
  window.gtag('js', new Date());
  window.gtag('config', ID);
  window.sqTrack = function (name, params) { try { window.gtag('event', name, params || {}); } catch (e) {} };
  var s = document.createElement('script'); s.async = true; s.src = 'https://www.googletagmanager.com/gtag/js?id=' + ID;
  (document.head || document.documentElement).appendChild(s);
})();

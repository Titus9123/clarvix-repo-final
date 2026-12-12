/* Clarvix catalog and demos — GA4 (G-P4R22F19B8). External loader so pages keep working without inline bootstrap. */
(function () {
  var ID = 'G-P4R22F19B8';
  window.dataLayer = window.dataLayer || [];
  window.gtag = function () { window.dataLayer.push(arguments); };
  window.gtag('js', new Date());
  window.gtag('config', ID);
  var s = document.createElement('script');
  s.async = true;
  s.src = 'https://www.googletagmanager.com/gtag/js?id=' + ID;
  (document.head || document.documentElement).appendChild(s);
})();

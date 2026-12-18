(function () {
  'use strict';
  function lang() { return document.documentElement.lang === 'en' ? 'en' : 'he'; }
  function track(name, params) {
    try { if (typeof window.gtag === 'function') window.gtag('event', name, params || {}); } catch (err) {}
  }

  // mobile menu
  var toggle = document.querySelector('.nav-toggle');
  var menu = document.getElementById('mobileMenu');
  if (toggle && menu) {
    toggle.addEventListener('click', function () {
      var open = menu.hasAttribute('hidden');
      if (open) menu.removeAttribute('hidden'); else menu.setAttribute('hidden', '');
      toggle.setAttribute('aria-expanded', open ? 'true' : 'false');
    });
    menu.querySelectorAll('a').forEach(function (a) {
      a.addEventListener('click', function () { menu.setAttribute('hidden', ''); toggle.setAttribute('aria-expanded', 'false'); });
    });
  }

  // demo tabs: the iframes are same-origin copies of the demos (/demos/live/embed, /demos/whatsapp/embed)
  var tabs = Array.prototype.slice.call(document.querySelectorAll('.demo-tab'));
  var openLink = document.querySelector('.demo-open');
  var mock = '';
  try { if (new URLSearchParams(location.search).get('mock') === '1') mock = '1'; } catch (err) {}
  function withMock(src) { return mock ? src + (src.indexOf('?') < 0 ? '?' : '&') + 'mock=1' : src; }
  var near = !('IntersectionObserver' in window); // iframes load only once the demo section is near the viewport
  function loadFrame(panel) {
    if (!panel) return;
    var f = panel.querySelector('iframe');
    if (near && f && !f.getAttribute('src')) f.setAttribute('src', withMock(f.getAttribute('data-src')));
  }
  function select(name, focus, silent) {
    tabs.forEach(function (t) {
      var on = t.getAttribute('data-tab') === name;
      t.setAttribute('aria-selected', on ? 'true' : 'false');
      t.setAttribute('tabindex', on ? '0' : '-1');
      var panel = document.getElementById(t.getAttribute('aria-controls'));
      if (!panel) return;
      if (on) { panel.removeAttribute('hidden'); loadFrame(panel); if (focus) t.focus(); } else panel.setAttribute('hidden', '');
    });
    if (openLink) openLink.setAttribute('href', withMock(openLink.getAttribute(name === 'reception' ? 'data-reception-href' : 'data-quote-href')));
    if (!silent) track('one_demo_tab', { tab: name, language: lang() });
  }
  tabs.forEach(function (t, i) {
    t.addEventListener('click', function () { select(t.getAttribute('data-tab'), false); });
    t.addEventListener('keydown', function (e) {
      var j = null;
      var rtl = document.documentElement.dir === 'rtl';
      if (e.key === 'ArrowRight') j = rtl ? i - 1 : i + 1;
      else if (e.key === 'ArrowLeft') j = rtl ? i + 1 : i - 1;
      if (j !== null && tabs[(j + tabs.length) % tabs.length]) { e.preventDefault(); select(tabs[(j + tabs.length) % tabs.length].getAttribute('data-tab'), true); }
    });
  });
  if (!tabs.length) return;
  var initial = location.hash === '#reception' || location.hash === '#demo-reception' ? 'reception' : 'quote';
  select(initial, false, true);
  var section = document.getElementById('demo');
  if (!near && section) {
    var io = new IntersectionObserver(function (entries) {
      if (entries.some(function (e) { return e.isIntersecting; })) {
        io.disconnect();
        near = true;
        loadFrame(document.querySelector('.demo-panel:not([hidden])'));
      }
    }, { rootMargin: '600px 0px' });
    io.observe(section);
  }

  // GA4 events (gtag from ga4.js; guarded)
  document.addEventListener('click', function (e) {
    var el = e.target && e.target.closest ? e.target.closest('[data-track]') : null;
    if (!el) return;
    track(el.getAttribute('data-track'), { placement: el.getAttribute('data-placement') || undefined, language: lang(), destination: el.getAttribute('href') || undefined });
  });
  document.querySelectorAll('#faq details').forEach(function (d) {
    d.addEventListener('toggle', function () {
      if (d.open) track('one_faq_open', { question: (d.querySelector('summary') || d).textContent.trim().slice(0, 80), language: lang() });
    });
  });
  document.querySelectorAll('.langs a').forEach(function (a) {
    a.addEventListener('click', function () { track('one_language_change', { language: a.getAttribute('hreflang') }); });
  });
})();

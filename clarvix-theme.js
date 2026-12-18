/* Clarvix theme toggle + fixed brand watermark (restored from the original Clarvix landing, style.css "GLOBAL LOGO WATERMARK"). */
(function () {
  var KEY = 'clarvix-theme';
  var root = document.documentElement;
  function saved() { try { var s = localStorage.getItem(KEY); return s === 'light' || s === 'dark' ? s : 'dark'; } catch (e) { return 'dark'; } }
  var L = {
    he: { light: 'מעבר למצב בהיר', dark: 'מעבר למצב כהה' },
    es: { light: 'Cambiar a modo claro', dark: 'Cambiar a modo oscuro' },
    en: { light: 'Switch to light mode', dark: 'Switch to dark mode' }
  };
  function apply(next) {
    root.setAttribute('data-theme', next);
    var meta = document.querySelector('meta[name="theme-color"]');
    if (meta) meta.setAttribute('content', next === 'light' ? '#fbf5e8' : '#04081a');
    var btn = document.getElementById('themeToggle');
    if (btn) {
      var lang = (root.lang || 'en').slice(0, 2).toLowerCase();
      var t = L[lang] || L.en;
      btn.setAttribute('aria-label', next === 'light' ? t.dark : t.light);
      btn.setAttribute('aria-pressed', next === 'light' ? 'true' : 'false');
      btn.setAttribute('title', next === 'light' ? t.dark : t.light);
    }
  }
  apply(saved());
  var SVG_C = '<svg viewBox="0 0 200 250" xmlns="http://www.w3.org/2000/svg" fill="none" stroke="currentColor" stroke-width="24" stroke-linejoin="miter" stroke-miterlimit="10" stroke-linecap="square" focusable="false"><path d="M 100 5 L 195 65 L 115 125 L 195 185 L 100 245 L 5 185 L 5 65 Z"/></svg>';
  var SVG_T = '<svg class="theme-icon theme-icon-sun" viewBox="0 0 24 24" aria-hidden="true" focusable="false"><circle cx="12" cy="12" r="4"></circle><path d="M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M4.93 19.07l1.41-1.41M17.66 6.34l1.41-1.41"></path></svg>' +
    '<svg class="theme-icon theme-icon-moon" viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M21 12.79A8.5 8.5 0 1 1 11.21 3 6.7 6.7 0 0 0 21 12.79Z"></path></svg>';
  function mount() {
    if (!document.querySelector('.brand-watermark')) {
      var d = document.createElement('div');
      d.className = 'brand-watermark';
      d.setAttribute('aria-hidden', 'true');
      d.innerHTML = SVG_C;
      document.body.insertBefore(d, document.body.firstChild);
    }
    if (!document.getElementById('themeToggle')) {
      var host = document.querySelector('.nav-actions') || document.querySelector('header .langs') ||
        document.querySelector('header.hdr .wrap') || document.querySelector('header.top') || document.querySelector('header');
      if (host) {
        var b = document.createElement('button');
        b.type = 'button';
        b.className = 'theme-toggle';
        b.id = 'themeToggle';
        b.innerHTML = SVG_T;
        if (host.classList.contains('hdr') || host.tagName === 'HEADER' && !host.classList.contains('top') && !host.classList.contains('nav')) {
          var g = host.querySelector('.grow');
          if (g && g.nextSibling) host.insertBefore(b, g.nextSibling); else host.appendChild(b);
        } else if (host.classList.contains('nav-actions')) {
          host.insertBefore(b, host.firstChild);
        } else {
          host.appendChild(b);
        }
      }
    }
    var btn = document.getElementById('themeToggle');
    if (btn && !btn.getAttribute('data-bound')) {
      btn.setAttribute('data-bound', '1');
      btn.addEventListener('click', function () {
        var cur = root.getAttribute('data-theme') === 'light' ? 'light' : 'dark';
        var next = cur === 'light' ? 'dark' : 'light';
        apply(next);
        try { localStorage.setItem(KEY, next); } catch (e) {}
      });
    }
    apply(saved());
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', mount); else mount();
  window.addEventListener('storage', function (e) { if (e.key === KEY) apply(saved()); });
})();

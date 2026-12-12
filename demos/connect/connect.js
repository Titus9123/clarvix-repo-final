(function () {
  'use strict';
  var copy = {
    he: {
      on: 'נתק',
      off: 'חבר לקריאה בלבד',
      healthOn: 'מחובר · קריאה בלבד',
      healthOff: 'לא מחובר',
      summary: function (n) { return n + ' ערוצים מחוברים לקריאה בלבד'; }
    },
    en: {
      on: 'Disconnect',
      off: 'Connect read-only',
      healthOn: 'Connected · read-only',
      healthOff: 'Not connected',
      summary: function (n) { return n + ' channels connected, read-only'; }
    }
  };
  var lang = 'he';

  function paint() {
    var dict = copy[lang];
    document.documentElement.lang = lang;
    document.documentElement.dir = lang === 'he' ? 'rtl' : 'ltr';
    document.querySelectorAll('[data-en]').forEach(function (el) {
      if (!el.dataset.he) el.dataset.he = el.textContent;
      el.textContent = lang === 'en' ? el.dataset.en : el.dataset.he;
    });
    document.querySelectorAll('[data-lang]').forEach(function (btn) {
      btn.setAttribute('aria-pressed', btn.getAttribute('data-lang') === lang ? 'true' : 'false');
    });
    var connected = 0;
    document.querySelectorAll('[data-channel]').forEach(function (art) {
      var on = art.querySelector('.health').getAttribute('data-state') === 'on';
      if (on) connected += 1;
      art.querySelector('.label').textContent = on ? dict.on : dict.off;
      art.querySelector('.health').textContent = on ? dict.healthOn : dict.healthOff;
      art.querySelector('.connect').setAttribute('aria-pressed', on ? 'true' : 'false');
    });
    document.getElementById('summary').textContent = dict.summary(connected);
  }

  function setState(art, on) {
    var pick = art.querySelector('.pick');
    art.querySelector('.health').setAttribute('data-state', on ? 'on' : 'off');
    art.classList.toggle('is-selected', on || pick.checked);
    if (!on && !pick.checked) art.classList.remove('is-selected');
    paint();
  }

  document.querySelectorAll('[data-channel]').forEach(function (art) {
    var pick = art.querySelector('.pick');
    pick.addEventListener('change', function () {
      art.classList.toggle('is-selected', pick.checked || art.querySelector('.health').getAttribute('data-state') === 'on');
      if (!pick.checked) setState(art, false);
      else paint();
    });
    art.querySelector('.connect').addEventListener('click', function () {
      var on = art.querySelector('.health').getAttribute('data-state') === 'on';
      if (on) {
        setState(art, false);
      } else {
        pick.checked = true;
        art.classList.add('is-selected');
        setState(art, true);
      }
    });
  });

  document.querySelectorAll('[data-lang]').forEach(function (btn) {
    btn.addEventListener('click', function () {
      lang = btn.getAttribute('data-lang') === 'en' ? 'en' : 'he';
      paint();
    });
  });

  paint();
})();

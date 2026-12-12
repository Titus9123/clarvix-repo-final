(function () {
  'use strict';

  var titles = {
    he: 'קטלוג המוצרים של Clarvix | הצעות מחיר, קבלה ו-CRM לעסקים בישראל',
    en: 'Clarvix product catalog | quoting, reception and CRM for Israeli businesses'
  };
  var descriptions = {
    he: 'קטלוג מוצרי Clarvix לעסקים בישראל: SmartQuote, ReviewReply, קבלה בוואטסאפ, CRM, מסמכים, בוט לידים, מגדל בקרה ו-Connect. מחירי SmartQuote סופיים ללא מע״מ.',
    en: 'Clarvix product catalog for Israeli businesses: SmartQuote, ReviewReply, WhatsApp reception, CRM, documents, a lead bot, Control Tower and Connect. SmartQuote prices are final and exclude VAT.'
  };

  function stored() {
    try { return localStorage.getItem('clarvix-catalog-lang'); } catch (err) { return null; }
  }
  function persist(lang) {
    try { localStorage.setItem('clarvix-catalog-lang', lang); } catch (err) {}
  }
  function apply(lang) {
    if (lang !== 'en') lang = 'he';
    document.documentElement.lang = lang;
    document.documentElement.dir = lang === 'he' ? 'rtl' : 'ltr';
    document.querySelectorAll('[data-en]').forEach(function (el) {
      if (!el.dataset.he) el.dataset.he = el.textContent;
      el.textContent = lang === 'en' ? el.dataset.en : el.dataset.he;
    });
    document.querySelectorAll('[data-en-placeholder]').forEach(function (el) {
      if (!el.dataset.hePlaceholder) el.dataset.hePlaceholder = el.getAttribute('placeholder') || '';
      el.setAttribute('placeholder', lang === 'en' ? el.dataset.enPlaceholder : el.dataset.hePlaceholder);
    });
    document.querySelectorAll('[data-en-aria]').forEach(function (el) {
      if (!el.dataset.heAria) el.dataset.heAria = el.getAttribute('aria-label') || '';
      el.setAttribute('aria-label', lang === 'en' ? el.dataset.enAria : el.dataset.heAria);
    });
    document.querySelectorAll('[data-en-href]').forEach(function (el) {
      if (!el.dataset.heHref) el.dataset.heHref = el.getAttribute('href');
      el.setAttribute('href', lang === 'en' ? el.dataset.enHref : el.dataset.heHref);
    });
    document.title = titles[lang];
    var desc = document.querySelector('meta[name="description"]');
    if (desc) desc.setAttribute('content', descriptions[lang]);
    document.querySelectorAll('[data-lang]').forEach(function (btn) {
      btn.setAttribute('aria-pressed', btn.getAttribute('data-lang') === lang ? 'true' : 'false');
    });
    var sourceLanguage = document.querySelector('input[name="source_language"]');
    if (sourceLanguage) sourceLanguage.value = lang;
    var languages = document.querySelector('input[name="languages"]');
    if (languages) languages.value = lang;
    persist(lang);
  }

  var initial = 'he';
  try {
    if (new URLSearchParams(location.search).get('lang') === 'en' || stored() === 'en') initial = 'en';
  } catch (err) { initial = 'he'; }
  apply(initial);

  document.querySelectorAll('[data-lang]').forEach(function (btn) {
    btn.addEventListener('click', function () { apply(btn.getAttribute('data-lang')); });
  });

  var toggle = document.querySelector('.nav-toggle');
  var menu = document.getElementById('mobileMenu');
  if (toggle && menu) {
    toggle.addEventListener('click', function () {
      var open = menu.hasAttribute('hidden');
      if (open) menu.removeAttribute('hidden');
      else menu.setAttribute('hidden', '');
      toggle.setAttribute('aria-expanded', open ? 'true' : 'false');
    });
    menu.querySelectorAll('a').forEach(function (link) {
      link.addEventListener('click', function () {
        menu.setAttribute('hidden', '');
        toggle.setAttribute('aria-expanded', 'false');
      });
    });
  }

  document.querySelectorAll('.clarvix-public-scan-form').forEach(function (form) {
    form.addEventListener('submit', async function (e) {
      e.preventDefault();
      var payload = Object.fromEntries(new FormData(form).entries());
      if (payload.company) return;
      try {
        var res = await fetch(form.action, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload)
        });
        if (!res.ok) throw new Error('Request failed');
        form.hidden = true;
        var ok = form.parentElement.querySelector('.clarvix-public-scan-success');
        if (ok) ok.hidden = false;
      } catch (err) {
        window.location.href = form.dataset.mailto;
      }
    });
  });
})();

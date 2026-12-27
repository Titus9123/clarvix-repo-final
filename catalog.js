(function () {
  'use strict';

  var titles = {
    he: 'קטלוג המוצרים של Clarvix | הצעות מחיר, קבלה ו-CRM לעסקים בישראל',
    en: 'Clarvix product catalog | quoting, reception and CRM for Israeli businesses'
  };
  var descriptions = {
    he: 'קטלוג מוצרי Clarvix לעסקים בישראל: Clarvix One, ReviewReply, CRM, מגדל בקרה ו-Connect. הדגמות חיות בדפדפן.',
    en: 'Clarvix product catalog for Israeli businesses: Clarvix One, ReviewReply, CRM, Control Tower and Connect. Live demos in the browser.'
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

  // GA4 events (gtag comes from ga4.js; guarded so a blocked script never breaks the page).
  function track(name, params) {
    try { if (typeof window.gtag === 'function') window.gtag('event', name, params || {}); } catch (err) {}
  }
  document.addEventListener('click', function (e) {
    var el = e.target && e.target.closest ? e.target.closest('[data-track], #products .card a') : null;
    if (!el) return;
    var lang = document.documentElement.lang === 'en' ? 'en' : 'he';
    if (el.hasAttribute('data-track')) {
      track(el.getAttribute('data-track'), { placement: el.getAttribute('data-placement') || undefined, language: lang });
    } else {
      var card = el.closest('.card');
      track('showroom_catalog_click', { product: card ? card.id : undefined, destination: el.getAttribute('href') || undefined, language: lang });
    }
  });
  document.querySelectorAll('[data-lang]').forEach(function (btn) {
    btn.addEventListener('click', function () { track('showroom_language_change', { language: btn.getAttribute('data-lang') }); });
  });

  document.querySelectorAll('.clarvix-public-scan-form').forEach(function (form) {
    var status = form.parentElement.querySelector('.clarvix-public-scan-status');
    function absoluteUrl(value) {
      try { return value ? new URL(value, form.action).href : ''; } catch (err) { return ''; }
    }
    function renderStatus(text, href, label) {
      if (!status) return;
      status.hidden = false;
      status.textContent = text;
      if (href) {
        var link = document.createElement('a');
        link.href = href;
        link.textContent = label;
        link.target = '_blank';
        link.rel = 'noopener noreferrer';
        status.appendChild(document.createTextNode(' '));
        status.appendChild(link);
      }
    }
    function poll(scanStatusUrl, reportUrl) {
      var attempts = 0;
      var timer = window.setInterval(async function () {
        attempts += 1;
        if (attempts > 40) return window.clearInterval(timer);
        try {
          var res = await fetch(scanStatusUrl, { headers: { 'Accept': 'application/json' } });
          if (!res.ok) return;
          var data = await res.json();
          if (data.report_ready) {
            window.clearInterval(timer);
            renderStatus(document.documentElement.lang === 'en' ? 'Your PDF report is ready:' : 'הדוח שלך מוכן:', reportUrl, document.documentElement.lang === 'en' ? 'Download the PDF' : 'הורדת PDF');
          }
        } catch (err) {
          // A transient status failure must not submit the form again.
        }
      }, 5000);
    }
    form.addEventListener('submit', async function (e) {
      e.preventDefault();
      var payload = Object.fromEntries(new FormData(form).entries());
      if (payload.company) return;
      var submit = form.querySelector('button[type="submit"]');
      if (submit) submit.disabled = true;
      try {
        var res = await fetch(form.action, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload)
        });
        var data = await res.json().catch(function () { return {}; });
        if (!res.ok || !data.ok) throw new Error(data.error || 'Request failed');
        form.hidden = true;
        var ok = form.parentElement.querySelector('.clarvix-public-scan-success');
        if (ok) ok.hidden = false;
        var statusUrl = absoluteUrl(data.status_url);
        var reportUrl = absoluteUrl(data.report_url);
        renderStatus((document.documentElement.lang === 'en' ? 'Scan accepted. ID: ' : 'הסריקה התקבלה. מזהה: ') + (data.scan_id || ''), statusUrl, document.documentElement.lang === 'en' ? 'Open status' : 'פתיחת סטטוס');
        if (statusUrl && reportUrl) poll(statusUrl, reportUrl);
      } catch (err) {
        renderStatus(document.documentElement.lang === 'en' ? 'We could not confirm the automated intake. Please contact us on WhatsApp and do not resubmit.' : 'לא ניתן לאשר את הקליטה האוטומטית. פנו אלינו בוואטסאפ ואל תשלחו שוב.', '', '');
      } finally {
        if (submit) submit.disabled = false;
      }
    });
  });
})();

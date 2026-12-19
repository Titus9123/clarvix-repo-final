/* Clarvix AdWatch unified lead form & checkout hook handler */
(function () {
  'use strict';

  var WA_PHONE = '972534377718';

  function initNav() {
    var nav = document.getElementById('navbar');
    if (nav) {
      var onScroll = function () {
        if (window.scrollY > 8) nav.classList.add('scrolled');
        else nav.classList.remove('scrolled');
      };
      window.addEventListener('scroll', onScroll, { passive: true });
      onScroll();
    }
    var btn = document.querySelector('.nav-toggle');
    var menu = document.getElementById('mobileMenu');
    if (btn && menu) {
      btn.addEventListener('click', function () {
        var open = menu.classList.toggle('open');
        btn.setAttribute('aria-expanded', open ? 'true' : 'false');
        menu.hidden = !open;
      });
      menu.querySelectorAll('a').forEach(function (a) {
        a.addEventListener('click', function () {
          menu.classList.remove('open');
          menu.hidden = true;
          btn.setAttribute('aria-expanded', 'false');
        });
      });
    }
  }

  function initTierButtons() {
    var planSelect = document.getElementById('adwatch-plan');
    var formSection = document.getElementById('contact-form');
    document.querySelectorAll('[data-checkout-plan], [data-select-plan]').forEach(function (el) {
      el.addEventListener('click', function (e) {
        var href = el.getAttribute('href') || '';
        // If PD wired a real external checkout URL (iCount/PayPal), let it navigate normally
        if (href && new RegExp('^https?://', 'i').test(href)) return;
        e.preventDefault();
        var plan = el.getAttribute('data-checkout-plan') || el.getAttribute('data-select-plan') || 'public_scan';
        if (planSelect) planSelect.value = plan;
        if (formSection) formSection.scrollIntoView({ behavior: 'smooth', block: 'start' });
        var nameInput = document.getElementById('adwatch-name');
        if (nameInput) setTimeout(function () { nameInput.focus(); }, 350);
      });
    });
  }

  function initForm() {
    var form = document.getElementById('adwatch-lead-form');
    if (!form) return;
    var statusEl = document.getElementById('adwatch-form-status');
    var submitBtn = form.querySelector('button[type="submit"]');

    form.addEventListener('submit', async function (e) {
      e.preventDefault();
      var fd = new FormData(form);
      var payload = {
        name: String(fd.get('name') || '').trim(),
        email: String(fd.get('email') || '').trim(),
        website: String(fd.get('website') || '').trim(),
        plan: String(fd.get('plan') || 'public_scan').trim(),
        notes: String(fd.get('notes') || '').trim(),
        company: String(fd.get('company') || '').trim(),
        lang: (document.documentElement.lang || 'en').slice(0, 2).toLowerCase(),
        pageUrl: window.location.href
      };
      if (payload.company) return; // honeypot

      var webhookUrl = (form.dataset.webhookUrl || '').trim();
      var msgOk = form.dataset.msgSuccess || 'Request received. We will follow up shortly.';
      var msgWa = form.dataset.msgWhatsapp || 'Opening WhatsApp with your request details...';

      if (webhookUrl) {
        if (submitBtn) submitBtn.disabled = true;
        try {
          var res = await fetch(webhookUrl, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(payload)
          });
          if (!res.ok) throw new Error('Webhook HTTP ' + res.status);
          if (statusEl) {
            statusEl.textContent = msgOk;
            statusEl.hidden = false;
          }
          form.reset();
          return;
        } catch (err) {
          // Fall through to WhatsApp fallback cleanly
        } finally {
          if (submitBtn) submitBtn.disabled = false;
        }
      }

      var lines = [
        'Clarvix AdWatch (' + payload.lang.toUpperCase() + ')',
        'Plan: ' + payload.plan,
        'Name: ' + payload.name,
        'Email: ' + payload.email,
        'Website: ' + payload.website
      ];
      if (payload.notes) lines.push('Notes: ' + payload.notes);
      var waUrl = 'https://wa.me/' + WA_PHONE + '?text=' + encodeURIComponent(lines.join('\n'));
      if (statusEl) {
        statusEl.textContent = msgWa;
        statusEl.hidden = false;
      }
      window.open(waUrl, '_blank', 'noopener,noreferrer');
    });
  }

  function boot() {
    initNav();
    initTierButtons();
    initForm();
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();
})();

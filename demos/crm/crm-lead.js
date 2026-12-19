'use strict';
(function () {
  var WA_PHONE = '972534377718';

  function initNav() {
    var navbar = document.getElementById('navbar');
    var toggle = document.querySelector('.nav-toggle');
    var menu = document.getElementById('mobileMenu');
    if (navbar) {
      var onScroll = function () { navbar.classList.toggle('scrolled', window.scrollY > 18); };
      onScroll();
      window.addEventListener('scroll', onScroll, { passive: true });
    }
    if (toggle && menu) {
      toggle.addEventListener('click', function () {
        var open = !menu.hidden;
        menu.hidden = open;
        toggle.setAttribute('aria-expanded', open ? 'false' : 'true');
      });
      menu.querySelectorAll('a').forEach(function (a) {
        a.addEventListener('click', function () {
          menu.hidden = true;
          toggle.setAttribute('aria-expanded', 'false');
        });
      });
    }
  }

  function initCheckoutButtons() {
    var formSection = document.getElementById('signup-form');
    var nameInput = document.getElementById('crm-name');
    document.querySelectorAll('[data-checkout-plan]').forEach(function (btn) {
      btn.addEventListener('click', function (ev) {
        var checkoutUrl = (btn.dataset.checkoutUrl || '').trim();
        if (checkoutUrl) {
          ev.preventDefault();
          window.open(checkoutUrl, '_blank', 'noopener,noreferrer');
          return;
        }
        if (formSection) {
          ev.preventDefault();
          formSection.scrollIntoView({ behavior: 'smooth', block: 'start' });
          if (nameInput) setTimeout(function () { nameInput.focus(); }, 350);
        }
      });
    });
  }

  function initForm() {
    var form = document.getElementById('crm-lead-form');
    if (!form) return;
    var statusEl = document.getElementById('crm-form-status');
    var submitBtn = form.querySelector('button[type="submit"]');

    form.addEventListener('submit', async function (ev) {
      ev.preventDefault();
      var fd = new FormData(form);
      var payload = {
        product: 'clarvix_business_crm',
        plan: 'crm_monthly',
        name: String(fd.get('name') || '').trim(),
        business: String(fd.get('business') || '').trim(),
        email: String(fd.get('email') || '').trim(),
        phone: String(fd.get('phone') || '').trim(),
        notes: String(fd.get('notes') || '').trim(),
        company: String(fd.get('company') || '').trim(),
        lang: (document.documentElement.lang || 'en').slice(0, 2).toLowerCase(),
        pageUrl: window.location.href
      };
      if (payload.company) return;

      var webhookUrl = (form.dataset.webhookUrl || '').trim();
      var msgOk = form.dataset.msgSuccess || 'Request received. We will follow up shortly.';
      var msgWa = form.dataset.msgWhatsapp || 'Opening WhatsApp with your details...';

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
          // Graceful WhatsApp fallback
        } finally {
          if (submitBtn) submitBtn.disabled = false;
        }
      }

      var lines = [
        'Clarvix Business CRM (' + payload.lang.toUpperCase() + ')',
        'Plan: ' + payload.plan,
        'Name: ' + payload.name,
        'Business: ' + payload.business,
        'Email: ' + payload.email
      ];
      if (payload.phone) lines.push('Phone: ' + payload.phone);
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
    initCheckoutButtons();
    initForm();
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();
})();

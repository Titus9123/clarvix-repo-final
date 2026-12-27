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

  function pollScan(statusUrl, reportUrl, statusEl, successMessage) {
    var attempts = 0;
    var timer = window.setInterval(async function () {
      attempts += 1;
      if (attempts > 40) return window.clearInterval(timer);
      try {
        var res = await fetch(statusUrl, { headers: { 'Accept': 'application/json' } });
        if (!res.ok) return;
        var data = await res.json();
        if (data.report_ready && statusEl) {
          statusEl.textContent = successMessage + ' The report is ready: ';
          var link = document.createElement('a');
          link.href = reportUrl;
          link.textContent = 'Download the PDF';
          link.target = '_blank';
          link.rel = 'noopener noreferrer';
          statusEl.appendChild(link);
          window.clearInterval(timer);
        }
      } catch (_) {
        // A transient status failure must not submit the form again.
      }
    }, 15000);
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
          var data = await res.json().catch(function () { return {}; });
          if (!res.ok || !data.ok) throw new Error(data.error || ('API HTTP ' + res.status));
          var reportHref = data.report_url ? new URL(data.report_url, webhookUrl).href : '';
          var statusHref = data.status_url ? new URL(data.status_url, webhookUrl).href : '';
          if (statusEl) {
            statusEl.textContent = msgOk + (data.scan_id ? ' Scan ID: ' + data.scan_id + '. ' : '');
            if (statusHref) statusEl.textContent += 'Status: ' + statusHref + '. ';
            if (reportHref) statusEl.textContent += 'The report link will be delivered when the scan is ready.';
          var checkout = data.payment && data.payment.checkout_url;
          if (statusEl && checkout && /^https:\/\/app\.icount\.co\.il\//.test(checkout)) {
            statusEl.appendChild(document.createTextNode(' '));
            var pay = document.createElement('a');
            pay.href = checkout;
            pay.rel = 'noopener noreferrer';
            pay.textContent = 'Continue to secure payment';
            statusEl.appendChild(pay);
          }
            statusEl.hidden = false;
          }
          if (data.scan_id && statusHref) pollScan(statusHref, reportHref, statusEl, msgOk);
          form.reset();
          return;
        } catch (err) {
          // Do not open WhatsApp automatically: a timeout can mean the lead was
          // accepted already, and an automatic fallback would create a duplicate.
          if (statusEl) {
            statusEl.textContent = 'We could not confirm the automated intake. Please do not resubmit; contact us on WhatsApp if you need immediate help.';
            statusEl.hidden = false;
          }
          return;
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

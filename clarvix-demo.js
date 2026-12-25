/* Clarvix interactive demos (client-side, no sign-up, nothing is sent anywhere).
   <div class="clv-demo" data-demo="one"></div>     -> quote chat: type a message or send a photo (EN copy is SMS/MMS).
   <div class="clv-demo" data-demo="reviews"></div> -> write a review (or pick a sample) and get an automatic reply. */
(function () {
  'use strict';
  var root = document.documentElement;
  function lang() { var l = (root.lang || 'en').slice(0, 2).toLowerCase(); return (l === 'he' || l === 'es') ? l : 'en'; }
  var T = {
    one: {
      he: { title: 'נסו בעצמכם: שיחת וואטסאפ לדוגמה', hint: 'כתבו הודעה או שלחו תמונה כדי לנסות', ph: 'כתבו הודעה כלקוח…', send: 'שליחה', photo: 'שליחת תמונה', sample: '📷 שליחת תמונה לדוגמה', biz: 'העסק שלך', online: 'מקוון · תגובה אוטומטית', you: 'לקוח',
        chips: ['כמה עולה לנקות ספה של 3 מושבים?', 'יש לכם תור מחר?', 'מה שעות הפתיחה?'],
        hello: 'שלום! 👋 אני העונה האוטומטי של העסק. כתבו מה צריך או שלחו תמונה של הספה, ואחזיר הצעת מחיר.',
        photoCap: 'היי, אפשר הצעת מחיר לניקוי הספה הזאת?', photoGot: 'קיבלתי את התמונה 👍 נראה כמו ספה פינתית מבד. מאיזה בד היא, והאם יש כתמים קשים?',
        askSize: 'בשמחה! 📸 אפשר לשלוח תמונה של הספה? ובינתיים: כמה מושבים יש לה?',
        qFabric: 'תודה! מאיזה חומר הריפוד: בד, מיקרופייבר או עור?', qStains: 'והאם יש כתמים קשים?',
        quote: 'הצעת מחיר: {item} {price} + טיפול בכתמים {stain} = {total} (מחיר סופי, לפי המחירון של העסק). מתי נוח לכם?',
        approved: '✅ בעל העסק מאשר את ההצעה בלחיצה אחת מהנייד',
        appt: 'בשמחה! יש תור פנוי מחר ב-10:00 או ב-16:30. מה מתאים לכם?', hours: 'אנחנו פתוחים בימים א׳-ה׳ בין 8:00 ל-19:00. רוצים לקבוע תור?',
        fallback: 'תודה על ההודעה! כדי לתת הצעת מחיר מדויקת, שלחו תמונה 📷 או כתבו מה צריך לנקות (למשל: ספה פינתית עם כתמים).',
        items: { corner: 'ספה פינתית', two: 'ספה דו-מושבית', three: 'ספה תלת-מושבית', mattress: 'מזרן זוגי', carpet: 'שטיח (3 מ״ר)', chair: 'כורסה' },
        cur: '₪', prices: { corner: 520, two: 280, three: 360, mattress: 300, carpet: 180, chair: 150 }, stain: 60, yes: ['כן', 'יש'], opts: ['בד', 'מיקרופייבר', 'עור'], stainsOpts: ['כן, יש כתמים', 'לא, אין כתמים'] },
      en: { title: 'Try it yourself: sample SMS / MMS chat', hint: 'Type a text or send a photo — same as iPhone Messages or Android', ph: 'Text as the customer…', send: 'Send', photo: 'Send a photo', sample: '📷 Send a sample photo', biz: 'Your business', online: 'SMS · automatic reply', you: 'customer',
        chips: ['How much to clean a 3-seat sofa?', 'Do you have an appointment tomorrow?', 'What are your opening hours?'],
        hello: 'Hi! 👋 This is the automatic text assistant for this business. Tell me what you need or send a photo of your sofa, and I will text you a quote.',
        photoCap: 'Hi, can I get a quote to clean this sofa?', photoGot: 'Got the photo 👍 It looks like a fabric corner sofa. What fabric is it, and are there any heavy stains?',
        askSize: 'Sure! 📸 Can you text a photo of the sofa? Meanwhile: how many seats does it have?',
        qFabric: 'Thanks! What is the upholstery made of: fabric, microfiber or leather?', qStains: 'And are there any heavy stains?',
        quote: 'Quote: {item} {price} + stain treatment {stain} = {total} (final price, from the business price list). When suits you?',
        approved: '✅ The owner approves the quote in one tap from the phone',
        appt: 'Sure! There is a free slot tomorrow at 10:00 or 16:30. Which one suits you?', hours: 'We are open Monday to Friday, 8:00 to 19:00. Would you like to book an appointment?',
        fallback: 'Thanks for your text! To give an exact quote, send a photo 📷 or tell me what needs cleaning (for example: corner sofa with stains).',
        items: { corner: 'Corner sofa', two: '2-seat sofa', three: '3-seat sofa', mattress: 'Double mattress', carpet: 'Carpet (3 m²)', chair: 'Armchair' },
        cur: '$', prices: { corner: 140, two: 80, three: 100, mattress: 85, carpet: 50, chair: 40 }, stain: 25, yes: ['yes', 'yeah'], opts: ['Fabric', 'Microfiber', 'Leather'], stainsOpts: ['Yes, there are stains', 'No stains'] },
      es: { title: 'Pruébalo tú mismo: chat de WhatsApp de ejemplo', hint: 'Escribe un mensaje o sube una foto para probar', ph: 'Escribe un mensaje como cliente…', send: 'Enviar', photo: 'Enviar una foto', sample: '📷 Enviar una foto de ejemplo', biz: 'Tu negocio', online: 'en línea · respuesta automática', you: 'cliente',
        chips: ['¿Cuánto cuesta limpiar un sofá de 3 plazas?', '¿Tienen cita mañana?', '¿Cuál es el horario?'],
        hello: '¡Hola! 👋 Soy la respuesta automática de este negocio. Cuéntame qué necesitas o envía una foto de tu sofá y te mando un presupuesto.',
        photoCap: 'Hola, ¿me das un presupuesto para limpiar este sofá?', photoGot: 'Recibí la foto 👍 Parece un sofá esquinero de tela. ¿De qué tela es? ¿Tiene manchas fuertes?',
        askSize: '¡Claro! 📸 ¿Puedes enviar una foto del sofá? Mientras tanto: ¿cuántas plazas tiene?',
        qFabric: '¡Gracias! ¿De qué material es el tapizado: tela, microfibra o cuero?', qStains: '¿Y tiene manchas fuertes?',
        quote: 'Presupuesto: {item} {price} + tratamiento de manchas {stain} = {total} (precio final, según la lista de precios del negocio). ¿Cuándo te viene bien?',
        approved: '✅ El dueño aprueba el presupuesto con un toque desde el móvil',
        appt: '¡Claro! Hay hueco mañana a las 10:00 o a las 16:30. ¿Cuál te viene mejor?', hours: 'Abrimos de lunes a viernes de 8:00 a 19:00. ¿Quieres reservar una cita?',
        fallback: '¡Gracias por tu mensaje! Para darte un presupuesto exacto, envía una foto 📷 o dime qué hay que limpiar (por ejemplo: sofá esquinero con manchas).',
        items: { corner: 'Sofá esquinero', two: 'Sofá de 2 plazas', three: 'Sofá de 3 plazas', mattress: 'Colchón doble', carpet: 'Alfombra (3 m²)', chair: 'Sillón' },
        cur: '$', prices: { corner: 140, two: 80, three: 100, mattress: 85, carpet: 50, chair: 40 }, stain: 25, yes: ['si', 'sí'], opts: ['Tela', 'Microfibra', 'Cuero'], stainsOpts: ['Sí, tiene manchas', 'No tiene manchas'] }
    },
    reviews: {
      he: { title: 'נסו בעצמכם: תגובה אוטומטית לביקורת', hint: 'כתבו ביקורת או בחרו ביקורת לדוגמה כדי לנסות', ph: 'כתבו כאן ביקורת כלקוח…', gen: 'קבלו תגובה אוטומטית', stars: 'כוכבים', samples: 'ביקורות לדוגמה:', biz: 'בית קפה שכונתי', replyLbl: 'תגובה אוטומטית',
        sampleList: [{ n: 'דניאל כ.', s: 2, t: 'חיכינו 25 דקות לארוחת בוקר פשוטה בשבת. האוכל היה בסדר, אבל ההמתנה ארוכה מדי.' }, { n: 'מיה ל.', s: 5, t: 'שירות מעולה והשקשוקה מדהימה. נחזור בקרוב!' }, { n: 'יוסי ב.', s: 1, t: 'חייבו אותי פעמיים על הקפה ואף אחד לא רצה לעזור.' }],
        pos: 'תודה רבה{n} על הביקורת ועל המילים החמות! שמחים שנהניתם, ונשמח לראות אתכם שוב בקרוב.', neg: 'תודה{n} שסיפרתם לנו, ואנחנו מצטערים על החוויה. זה לא הסטנדרט שאנחנו רוצים לתת, ונשמח שתיצרו איתנו קשר כדי שנוכל לתקן את זה.', short: 'כתבו ביקורת קצרה (לפחות כמה מילים) כדי לראות את התגובה.' },
      en: { title: 'Try it yourself: automatic reply to a review', hint: 'Write a review or pick a sample review to try', ph: 'Write a review as a customer…', gen: 'Get the automatic reply', stars: 'Stars', samples: 'Sample reviews:', biz: 'Neighbourhood café', replyLbl: 'Automatic reply',
        sampleList: [{ n: 'Daniel K.', s: 2, t: 'Waited 25 minutes for a simple breakfast on Saturday. Food was fine but the wait was too long.' }, { n: 'Lucía M.', s: 5, t: 'Excellent service and the shakshuka was delicious. We will come back soon!' }, { n: 'Carlos P.', s: 1, t: 'They charged me twice for the coffee and nobody wanted to help.' }],
        pos: 'Thank you so much{n} for your review and your kind words! We are glad you enjoyed it and hope to see you again soon.', neg: 'Thank you{n} for telling us, and we are sorry about your experience. This is not the standard we want to give, and we would love you to contact us so we can make it right.', short: 'Write a short review (at least a few words) to see the reply.' },
      es: { title: 'Pruébalo tú mismo: respuesta automática a una reseña', hint: 'Escribe una reseña o elige una reseña de ejemplo para probar', ph: 'Escribe una reseña como cliente…', gen: 'Ver la respuesta automática', stars: 'Estrellas', samples: 'Reseñas de ejemplo:', biz: 'Cafetería de barrio', replyLbl: 'Respuesta automática',
        sampleList: [{ n: 'Daniel K.', s: 2, t: 'Esperamos 25 minutos por un desayuno sencillo un sábado. La comida estaba bien, pero la espera fue demasiado larga.' }, { n: 'Lucía M.', s: 5, t: 'Excelente servicio y la shakshuka buenísima. ¡Volveremos pronto!' }, { n: 'Carlos P.', s: 1, t: 'Me cobraron dos veces el café y nadie quiso ayudarme.' }],
        pos: '¡Muchas gracias{n} por tu reseña y tus palabras! Nos alegra que lo hayas disfrutado y esperamos verte pronto.', neg: 'Gracias{n} por contárnoslo y sentimos mucho tu experiencia. No es el nivel que queremos ofrecer, y nos encantaría que nos contactaras para poder solucionarlo.', short: 'Escribe una reseña corta (al menos unas palabras) para ver la respuesta.' }
    }
  };
  var NEG = /\b(cold|rude|wait|waited|waiting|slow|dirty|terrible|awful|bad|worst|horrible|disappoint\w*|never|twice|charged twice)\b|\b(fr[ií]o|groser\w*|espera\w*|esperamos|lent[oa]s?|suci[oa]s?|mal[oa]?s?|fatal|nunca|cobraron)\b|(היה קר|אוכל קר|קר מדי|לא אדיב|חיכינו|חיכיתי|איטי|מלוכלך|גרוע|נורא|אכזב|פעמיים|לא רצה)/i;
  function el(tag, cls, text) { var e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; }
  function money(t, n) { return t.cur === '$' ? '$' + n : n + ' ₪'; }
  function timeNow() { var d = new Date(); return ('0' + d.getHours()).slice(-2) + ':' + ('0' + d.getMinutes()).slice(-2); }

  function buildOne(host) {
    var L = lang(), t = T.one[L];
    host.innerHTML = '';
    host.appendChild(el('h3', 'clv-demo-title', t.title));
    host.appendChild(el('p', 'clv-demo-hint', t.hint));
    var phone = el('div', 'clv-phone');
    var head = el('div', 'clv-phone-head');
    head.appendChild(el('span', 'clv-avatar', '🛋️'));
    var ht = el('span', 'clv-phone-title'); ht.appendChild(el('b', '', t.biz)); ht.appendChild(el('small', '', t.online)); head.appendChild(ht);
    phone.appendChild(head);
    var chat = el('div', 'clv-chat'); chat.setAttribute('role', 'log'); chat.setAttribute('aria-live', 'polite');
    phone.appendChild(chat);
    var chips = el('div', 'clv-chips');
    phone.appendChild(chips);
    var form = el('form', 'clv-compose'); form.setAttribute('autocomplete', 'off');
    var file = el('input', 'clv-file'); file.type = 'file'; file.accept = 'image/*'; file.setAttribute('aria-label', t.photo); file.tabIndex = -1;
    var cam = el('button', 'clv-cam', '📷'); cam.type = 'button'; cam.setAttribute('aria-label', t.photo); cam.title = t.photo;
    var inp = el('input', 'clv-input'); inp.type = 'text'; inp.maxLength = 300; inp.placeholder = t.ph; inp.setAttribute('aria-label', t.ph); inp.setAttribute('enterkeyhint', 'send');
    var send = el('button', 'clv-send', '➤'); send.type = 'submit'; send.setAttribute('aria-label', t.send);
    form.appendChild(cam); form.appendChild(inp); form.appendChild(send); form.appendChild(file);
    phone.appendChild(form);
    host.appendChild(phone);
    var sample = el('button', 'clv-sample', t.sample); sample.type = 'button';
    host.appendChild(sample);

    var state = { step: 'start', item: 'corner', photo: false };
    function scroll() { chat.scrollTop = chat.scrollHeight; }
    function bubble(kind, text, img) {
      var b = el('div', 'clv-msg ' + kind);
      if (img) { var im = document.createElement('img'); im.src = img; im.alt = ''; im.className = 'clv-photo'; b.appendChild(im); }
      if (text) b.appendChild(el('span', 'clv-text', text));
      b.appendChild(el('span', 'clv-time', timeNow()));
      chat.appendChild(b); scroll(); return b;
    }
    function setChips(list) {
      chips.innerHTML = '';
      (list || []).forEach(function (c) { var b = el('button', 'clv-chip', c); b.type = 'button'; b.addEventListener('click', function () { bubble('out', c); handle(c); }); chips.appendChild(b); });
    }
    function bot(text, delay, after) { var typing = el('div', 'clv-msg in clv-typing', '•••'); chat.appendChild(typing); scroll(); setTimeout(function () { typing.remove(); bubble('in', text); if (after) after(); }, delay || 700); }
    function detectItem(s) {
      if (/(פינת|corner|esquin|rincon|rinc)/i.test(s)) return 'corner';
      if (/(מזרן|mattress|colch)/i.test(s)) return 'mattress';
      if (/(שטיח|carpet|rug|alfombra)/i.test(s)) return 'carpet';
      if (/(כורס|armchair|sill[oó]n)/i.test(s)) return 'chair';
      if (/(2|דו|two|dos)\s*-?\s*(מושב|seat|plaza)/i.test(s)) return 'two';
      if (/(3|תלת|three|tres)\s*-?\s*(מושב|seat|plaza)/i.test(s)) return 'three';
      return null;
    }
    function quote() {
      var price = t.prices[state.item], total = price + t.stain;
      var txt = t.quote.replace('{item}', t.items[state.item]).replace('{price}', money(t, price)).replace('{stain}', money(t, t.stain)).replace('{total}', money(t, total));
      bot(txt, 900, function () { chat.appendChild(el('div', 'clv-note', t.approved)); scroll(); state.step = 'done'; setChips(t.chips); });
    }
    function handle(raw) {
      var s = (raw || '').trim(); if (!s) return;
      var it = detectItem(s); if (it) state.item = it;
      if (state.step === 'fabric') {
        state.step = 'stains'; bot(t.qStains, 600, function () { setChips(t.stainsOpts); }); return;
      }
      if (state.step === 'stains') { setChips([]); quote(); return; }
      if (/(תור|appointment|book|cita|reserv)/i.test(s)) { bot(t.appt); return; }
      if (/(שעות|פתוח|hours|open|horario|abr)/i.test(s)) { bot(t.hours); return; }
      if (it || /(ספ|sofa|couch|ניקוי|clean|limpi|מחיר|price|cost|cuanto|cuánto|כמה)/i.test(s)) {
        state.step = 'fabric'; bot(it ? t.qFabric : t.askSize, 700, function () { setChips(it ? t.opts : t.chips.slice(0, 1).concat(L === 'he' ? ['ספה פינתית', 'ספה תלת-מושבית'] : (L === 'es' ? ['Sofá esquinero', 'Sofá de 3 plazas'] : ['Corner sofa', '3-seat sofa']))); });
        return;
      }
      bot(t.fallback);
    }
    function sendPhoto(src) {
      bubble('out', t.photoCap, src);
      state.photo = true; state.item = 'corner'; state.step = 'fabric';
      bot(t.photoGot, 1000, function () { setChips(t.opts); });
    }
    form.addEventListener('submit', function (e) { e.preventDefault(); var v = inp.value.trim(); if (!v) { inp.focus(); return; } inp.value = ''; bubble('out', v); setChips([]); handle(v); });
    cam.addEventListener('click', function () { file.click(); });
    file.addEventListener('change', function () {
      var f = file.files && file.files[0]; if (!f) return;
      var rd = new FileReader(); rd.onload = function () { sendPhoto(String(rd.result)); file.value = ''; }; rd.readAsDataURL(f);
    });
    sample.addEventListener('click', function () { sendPhoto((location.hostname === 'clarvix.net' ? '' : 'https://clarvix.net') + '/demos/smartquote/sofa-sample.jpg'); });
    bubble('in', t.hello);
    setChips(t.chips);
  }

  function buildReviews(host) {
    var L = lang(), t = T.reviews[L];
    host.innerHTML = '';
    host.appendChild(el('h3', 'clv-demo-title', t.title));
    host.appendChild(el('p', 'clv-demo-hint', t.hint));
    var card = el('div', 'clv-rv');
    var lab = el('div', 'clv-rv-samples-label', t.samples); card.appendChild(lab);
    var samples = el('div', 'clv-chips'); card.appendChild(samples);
    var row = el('div', 'clv-rv-row');
    var selLab = el('label', 'clv-rv-label', t.stars); selLab.htmlFor = 'clvRvStars' + Math.random().toString(36).slice(2, 7);
    var sel = el('select', 'clv-rv-stars'); sel.id = selLab.htmlFor;
    [5, 4, 3, 2, 1].forEach(function (n) { var o = el('option', '', '★'.repeat(n) + '☆'.repeat(5 - n)); o.value = String(n); sel.appendChild(o); });
    row.appendChild(selLab); row.appendChild(sel); card.appendChild(row);
    var ta = el('textarea', 'clv-rv-text'); ta.rows = 3; ta.maxLength = 600; ta.placeholder = t.ph; ta.setAttribute('aria-label', t.ph); ta.dir = 'auto';
    card.appendChild(ta);
    var btn = el('button', 'clv-rv-btn', t.gen); btn.type = 'button'; card.appendChild(btn);
    var out = el('div', 'clv-rv-reply'); out.setAttribute('aria-live', 'polite'); out.hidden = true; card.appendChild(out);
    host.appendChild(card);
    var name = '';
    function reply(text, stars, who) {
      text = (text || '').trim();
      if (text.length < 5) { out.hidden = false; out.textContent = t.short; ta.focus(); return; }
      var neg = stars <= 3 || NEG.test(text);
      var n = who ? (L === 'he' ? ' ' + who.split(' ')[0] : ', ' + who.split(' ')[0]) : '';
      var full = (neg ? t.neg : t.pos).replace('{n}', n) + '\n' + t.biz;
      out.hidden = false; out.innerHTML = '';
      out.appendChild(el('b', 'clv-rv-reply-lbl', t.replyLbl));
      var body = el('span', 'clv-rv-reply-text clv-typing', ''); out.appendChild(body);
      var i = 0; var iv = setInterval(function () { i += 3; body.textContent = full.slice(0, i); if (i >= full.length) { clearInterval(iv); body.classList.remove('clv-typing'); } }, 16);
    }
    t.sampleList.forEach(function (s) {
      var b = el('button', 'clv-chip', '★'.repeat(s.s) + ' ' + s.n); b.type = 'button'; b.title = s.t;
      b.addEventListener('click', function () { ta.value = s.t; sel.value = String(s.s); name = s.n; reply(s.t, s.s, s.n); });
      samples.appendChild(b);
    });
    btn.addEventListener('click', function () { reply(ta.value, parseInt(sel.value, 10) || 5, ''); });
  }

  function mount() {
    var nodes = document.querySelectorAll('.clv-demo');
    for (var i = 0; i < nodes.length; i++) {
      var h = nodes[i]; if (h.getAttribute('data-mounted')) continue; h.setAttribute('data-mounted', '1');
      if (h.getAttribute('data-demo') === 'reviews') buildReviews(h); else buildOne(h);
    }
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', mount); else mount();
  if (window.MutationObserver) { try { new MutationObserver(mount).observe(document.documentElement, {childList: true, subtree: true}); } catch (e) {} }
})();

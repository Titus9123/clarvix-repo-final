(() => {
  'use strict';
  const chat = document.querySelector('#chat');
  const quick = document.querySelector('#quick');
  const form = document.querySelector('#composer');
  const input = document.querySelector('#input');
  const editor = document.querySelector('#editor');
  const cards = document.querySelector('#cards');
  const scoreEl = document.querySelector('#score');
  const bandEl = document.querySelector('#score-band');
  const questions = [
    { id: 'business', type: 'choice', prompt: 'איזה סוג עסק פונה אליכם?', choices: [
      { label: 'קליניקה פרטית', points: 20 },
      { label: 'חנות אונליין', points: 18 },
      { label: 'שירות לבית', points: 16 },
      { label: 'משרד או שירות מקצועי', points: 14 },
      { label: 'אחר', points: 8 }
    ]},
    { id: 'name', type: 'text', prompt: 'איך קוראים לאיש הקשר?', points: 12, min: 2 },
    { id: 'phone', type: 'text', prompt: 'מה מספר הטלפון לחזרה? אפשר מספר לדוגמה.', points: 12, min: 6 },
    { id: 'budget', type: 'choice', prompt: 'מה תקציב השיווק החודשי בערך?', choices: [
      { label: 'מתחת ל-₪2,000', points: 8 },
      { label: '₪2,000–8,000', points: 16 },
      { label: 'מעל ₪8,000', points: 24 },
      { label: 'עדיין לא יודע', points: 6 }
    ]},
    { id: 'urgency', type: 'choice', prompt: 'מתי חשוב להתחיל?', choices: [
      { label: 'מיידי', points: 25 },
      { label: 'החודש', points: 18 },
      { label: 'ברבעון הקרוב', points: 10 },
      { label: 'רק בודקים', points: 4 }
    ]},
    { id: 'need', type: 'text', prompt: 'במשפט: מה הליד צריך שתפתרו?', points: 10, min: 12 }
  ];
  let answers = {};
  let history = [];
  let step = 0;
  let finished = false;
  let currentBubble = null;

  const now = () => new Date().toLocaleTimeString('he-IL', { hour: '2-digit', minute: '2-digit' });
  function add(who, text) {
    const bubble = document.createElement('div');
    bubble.className = 'bubble ' + who;
    const msg = document.createElement('span');
    msg.className = 'msg';
    msg.textContent = text;
    const time = document.createElement('span');
    time.className = 'time';
    time.textContent = now();
    bubble.append(msg, time);
    chat.appendChild(bubble);
    chat.scrollTop = chat.scrollHeight;
    return bubble;
  }
  function band(n) {
    if (!Object.keys(answers).length && n === 0) return { label: 'ממתין', cls: '' };
    if (n >= 70) return { label: 'חם', cls: 'band-hot' };
    if (n >= 40) return { label: 'פושר', cls: 'band-warm' };
    return { label: 'קר', cls: 'band-cold' };
  }
  function score() {
    let total = 0;
    questions.forEach(q => {
      const val = answers[q.id];
      if (!val) return;
      if (q.type === 'choice') {
        const hit = (q.choices || []).find(c => c.label === val);
        total += hit ? Number(hit.points) || 0 : 4;
      } else {
        total += String(val).trim().length >= (q.min || 2) ? Number(q.points) || 0 : 4;
      }
    });
    return Math.max(0, Math.min(100, Math.round(total)));
  }
  function refreshScore() {
    const n = score();
    const b = band(n);
    scoreEl.textContent = String(n);
    scoreEl.dataset.score = String(n);
    bandEl.textContent = b.label;
    bandEl.className = b.cls;
  }
  function snapshot() {
    const n = score();
    return {
      name: answers.name || 'ליד ללא שם',
      phone: answers.phone || '—',
      business: answers.business || '—',
      score: n,
      band: band(n).label,
      summary: questions.filter(q => answers[q.id]).map(q => q.prompt + ': ' + answers[q.id]).join(' · ')
    };
  }
  function cardEl(item) {
    const card = document.createElement('article');
    card.className = 'lead-card';
    const title = document.createElement('strong');
    title.textContent = item.name + ' · ' + item.score;
    const meta = document.createElement('div');
    meta.textContent = item.band + ' · ' + item.phone + ' · ' + item.business;
    const summary = document.createElement('p');
    summary.textContent = item.summary;
    card.append(title, meta, summary);
    return card;
  }
  function renderCrm() {
    cards.replaceChildren();
    if (Object.keys(answers).length) {
      const active = cardEl(snapshot());
      active.id = 'active-lead';
      cards.append(active);
    }
    history.forEach(item => cards.append(cardEl(item)));
  }
  function renderQuick(q) {
    quick.replaceChildren();
    const choices = finished ? [{ label: 'שיחה חדשה' }] : (q && q.type === 'choice' ? q.choices : []);
    choices.forEach(choice => {
      const button = document.createElement('button');
      button.type = 'button';
      button.textContent = choice.label;
      button.addEventListener('click', () => {
        if (finished || choice.label === 'שיחה חדשה') reset(true);
        else answer(choice.label);
      });
      quick.append(button);
    });
  }
  function ask() {
    const q = questions[step];
    if (!q) {
      finished = true;
      currentBubble = add('bot', 'תודה. הליד נשמר בלוח הדמו עם הציון. אפשר לפתוח שיחה חדשה.');
      renderQuick(null);
      renderCrm();
      return;
    }
    currentBubble = add('bot', q.prompt);
    renderQuick(q);
  }
  function answer(text) {
    const q = questions[step];
    const clean = String(text || '').trim();
    if (!q || !clean) return;
    add('user', clean);
    answers[q.id] = clean;
    step += 1;
    refreshScore();
    renderCrm();
    ask();
  }
  function field(labelText, node) {
    const wrap = document.createElement('label');
    wrap.append(document.createTextNode(labelText), node);
    return wrap;
  }
  function renderEditor() {
    editor.replaceChildren();
    questions.forEach((q, index) => {
      const box = document.createElement('fieldset');
      const legend = document.createElement('legend');
      legend.textContent = 'שאלה ' + (index + 1);
      const prompt = document.createElement('input');
      prompt.type = 'text';
      prompt.className = 'q-prompt';
      prompt.value = q.prompt;
      prompt.setAttribute('aria-label', 'ניסוח שאלה ' + (index + 1));
      prompt.addEventListener('input', () => {
        q.prompt = prompt.value;
        if (!finished && questions[step] === q && currentBubble) {
          const msg = currentBubble.querySelector('.msg');
          if (msg) msg.textContent = q.prompt || '…';
        }
        renderCrm();
      });
      box.append(legend, field('ניסוח', prompt));
      if (q.type === 'choice') {
        q.choices.forEach(choice => {
          const row = document.createElement('div');
          row.className = 'choice-row';
          const labelInput = document.createElement('input');
          labelInput.type = 'text';
          labelInput.className = 'q-choice';
          labelInput.value = choice.label;
          labelInput.addEventListener('input', () => {
            const prev = choice.label;
            choice.label = labelInput.value;
            if (answers[q.id] === prev) answers[q.id] = choice.label;
            if (!finished) renderQuick(questions[step]);
            refreshScore();
            renderCrm();
          });
          const points = document.createElement('input');
          points.type = 'number';
          points.className = 'q-points';
          points.value = String(choice.points);
          points.addEventListener('input', () => {
            choice.points = Number(points.value) || 0;
            refreshScore();
            renderCrm();
          });
          row.append(labelInput, points);
          box.append(row);
        });
      } else {
        const points = document.createElement('input');
        points.type = 'number';
        points.className = 'q-points';
        points.value = String(q.points);
        points.addEventListener('input', () => {
          q.points = Number(points.value) || 0;
          refreshScore();
          renderCrm();
        });
        box.append(field('נקודות', points));
      }
      if (questions.length > 1) {
        const remove = document.createElement('button');
        remove.type = 'button';
        remove.className = 'secondary';
        remove.textContent = 'הסרת שאלה';
        remove.addEventListener('click', () => {
          questions.splice(index, 1);
          delete answers[q.id];
          if (step > index) step -= 1;
          if (step >= questions.length) step = questions.length;
          finished = step >= questions.length && questions.length > 0 && Object.keys(answers).length > 0 ? finished : false;
          renderEditor();
          refreshScore();
          renderCrm();
          if (!finished) renderQuick(questions[step]);
        });
        box.append(remove);
      }
      editor.append(box);
    });
  }
  function reset(archive) {
    if (archive && Object.keys(answers).length) history.unshift(snapshot());
    answers = {};
    step = 0;
    finished = false;
    chat.replaceChildren();
    add('bot', 'שלום, אני בוט הסינון של Clarvix. כמה שאלות קצרות, וציון הליד מתעדכן תוך כדי שיחה.');
    ask();
    refreshScore();
    renderCrm();
  }
  form.addEventListener('submit', event => {
    event.preventDefault();
    const text = input.value;
    input.value = '';
    if (finished) return;
    answer(text);
  });
  document.querySelector('#reset').addEventListener('click', () => reset(true));
  document.querySelector('#add-question').addEventListener('click', () => {
    questions.push({ id: 'q' + Date.now(), type: 'text', prompt: 'שאלה נוספת', points: 8, min: 2 });
    renderEditor();
  });
  renderEditor();
  reset(false);
  window.ClarvixLeadBot = { questions, score, answers: () => answers };
})();

'use strict';
(function () {
  var lang = (document.documentElement.lang || 'he').slice(0, 2).toLowerCase();
  if (lang !== 'he' && lang !== 'en' && lang !== 'es') lang = 'en';

  var I18N = {
    he: {
      locale: 'he-IL',
      currency: 'ILS',
      key: 'clarvix.crm.demo.v2.he',
      stages: {
        new: 'פנייה חדשה',
        contact: 'נוצר קשר',
        proposal: 'הצעת מחיר',
        won: 'נסגר בהצלחה',
        lost: 'לא הבשיל'
      },
      sources: ['WhatsApp', 'אתר', 'הפניה', 'טלפון'],
      owners: ['נועה', 'דניאל', 'משרד'],
      defaultSource: 'אתר',
      defaultOwner: 'משרד',
      defaultPhone: '050-0000000',
      metrics: ['כל הפניות', 'עסקאות פתוחות', 'שווי צבר פתוח', 'עסקאות שנסגרו'],
      noBusiness: 'ללא עסק',
      ownerPrefix: 'אחראי: ',
      leadDetails: 'פרטי פנייה',
      detailsBtn: 'פרטים',
      newLeadTitle: 'פנייה חדשה',
      stageAria: 'שלב עסקה',
      noLeadsInCol: 'אין פניות',
      noRecords: 'לא נמצאו רשומות',
      noDate: 'ללא תאריך',
      openFollowUp: 'מעקב פתוח',
      completeTask: 'סיום משימה',
      historyHeading: 'היסטוריית פעילות',
      historyCreated: 'פנייה נוצרה במערכת',
      historyStage: 'שלב עודכן: ',
      historyTaskDone: 'משימה הושלמה: ',
      toastStage: 'שלב העסקה עודכן',
      toastTaskDone: 'המשימה הושלמה',
      toastSaved: 'הפנייה נשמרה',
      toastStorage: 'השמירה בדפדפן אינה זמינה',
      toastSim: 'פניית WhatsApp מדומה התקבלה',
      toastReset: 'ההדגמה אופסה',
      confirmDelete: 'למחוק את הפנייה?',
      confirmReset: 'לאפס את כל נתוני ההדגמה?',
      simNamePrefix: 'לקוח הדגמה ',
      simBusiness: 'עסק לדוגמה',
      simTask: 'לחזור לפנייה',
      simNote: 'נוצר בהדמיית WhatsApp בלבד',
      simHistory: 'התקבלה פנייה מדומה מוואטסאפ',
      seedNote: 'נתוני הדגמה בלבד',
      seedTask: 'לחזור ללקוח',
      csvHeaders: ['שם', 'עסק', 'טלפון', 'מקור', 'שווי', 'שלב', 'אחראי', 'משימה', 'תאריך'],
      csvFile: 'clarvix-crm-he.csv',
      seed: [
        ['דנה כהן', 'סטודיו דנה', 'WhatsApp', 2500, 'new', 'נועה', '050-0000001'],
        ['יוסי לוי', 'לוי שירותים', 'אתר', 4800, 'contact', 'דניאל', '050-0000002'],
        ['מיכל אלון', 'קליניקה לדוגמה', 'הפניה', 3200, 'proposal', 'נועה', '050-0000003'],
        ['אורי ברק', 'ברק פתרונות', 'WhatsApp', 1800, 'won', 'דניאל', '050-0000004'],
        ['רוני גל', 'גל עיצוב', 'טלפון', 900, 'lost', 'משרד', '050-0000005'],
        ['שירה אור', 'אור ייעוץ', 'אתר', 6200, 'proposal', 'משרד', '050-0000006']
      ]
    },
    en: {
      locale: 'en-US',
      currency: 'USD',
      key: 'clarvix.crm.demo.v2.en',
      stages: {
        new: 'New lead',
        contact: 'Contacted',
        proposal: 'Proposal sent',
        won: 'Closed won',
        lost: 'Not a fit'
      },
      sources: ['WhatsApp', 'Website', 'Referral', 'Phone'],
      owners: ['Maya', 'Daniel', 'Office'],
      defaultSource: 'Website',
      defaultOwner: 'Office',
      defaultPhone: '+1-555-0100',
      metrics: ['Total leads', 'Open deals', 'Open pipeline', 'Closed won'],
      noBusiness: 'No company',
      ownerPrefix: 'Owner: ',
      leadDetails: 'Lead details',
      detailsBtn: 'Details',
      newLeadTitle: 'New lead',
      stageAria: 'Deal stage',
      noLeadsInCol: 'No leads',
      noRecords: 'No matching records',
      noDate: 'No due date',
      openFollowUp: 'Open follow-up',
      completeTask: 'Complete task',
      historyHeading: 'Activity history',
      historyCreated: 'Lead created in workspace',
      historyStage: 'Stage updated: ',
      historyTaskDone: 'Task completed: ',
      toastStage: 'Deal stage updated',
      toastTaskDone: 'Task marked complete',
      toastSaved: 'Lead saved',
      toastStorage: 'Browser storage is unavailable',
      toastSim: 'Simulated WhatsApp lead received',
      toastReset: 'Demo data reset',
      confirmDelete: 'Delete this lead?',
      confirmReset: 'Reset all demo data?',
      simNamePrefix: 'Sample Lead ',
      simBusiness: 'Sample Company',
      simTask: 'Follow up with lead',
      simNote: 'Created via simulated WhatsApp intake',
      simHistory: 'Simulated WhatsApp inquiry received',
      seedNote: 'Sample demo data only',
      seedTask: 'Call client back',
      csvHeaders: ['Name', 'Company', 'Phone', 'Source', 'Value', 'Stage', 'Owner', 'Task', 'Due Date'],
      csvFile: 'clarvix-crm-en.csv',
      seed: [
        ['Claire Bennett', 'Bennett Design Studio', 'WhatsApp', 1250, 'new', 'Maya', '+1-555-0101'],
        ['David Morales', 'Northside Dental Clinic', 'Website', 2400, 'contact', 'Daniel', '+1-555-0102'],
        ['Hannah Brooks', 'Brooks Home Services', 'Referral', 1800, 'proposal', 'Maya', '+1-555-0103'],
        ['Lucas Reed', 'Reed Consulting Group', 'WhatsApp', 950, 'won', 'Daniel', '+1-555-0104'],
        ['Sofia Patel', 'Brightline Interiors', 'Phone', 600, 'lost', 'Office', '+1-555-0105'],
        ['Owen Carter', 'Carter Wellness Center', 'Website', 3100, 'proposal', 'Office', '+1-555-0106']
      ]
    },
    es: {
      locale: 'es-ES',
      currency: 'USD',
      key: 'clarvix.crm.demo.v2.es',
      stages: {
        new: 'Nuevo lead',
        contact: 'Contactado',
        proposal: 'Propuesta enviada',
        won: 'Cerrado ganado',
        lost: 'No avanzó'
      },
      sources: ['WhatsApp', 'Web', 'Referido', 'Teléfono'],
      owners: ['Laura', 'Diego', 'Oficina'],
      defaultSource: 'Web',
      defaultOwner: 'Oficina',
      defaultPhone: '+1-555-0100',
      metrics: ['Total de leads', 'Tratos abiertos', 'Pipeline abierto', 'Cerrados ganados'],
      noBusiness: 'Sin empresa',
      ownerPrefix: 'Responsable: ',
      leadDetails: 'Detalles del lead',
      detailsBtn: 'Detalles',
      newLeadTitle: 'Nuevo lead',
      stageAria: 'Etapa del trato',
      noLeadsInCol: 'Sin leads',
      noRecords: 'No se encontraron registros',
      noDate: 'Sin fecha',
      openFollowUp: 'Seguimiento abierto',
      completeTask: 'Completar tarea',
      historyHeading: 'Historial de actividad',
      historyCreated: 'Lead creado en el sistema',
      historyStage: 'Etapa actualizada: ',
      historyTaskDone: 'Tarea completada: ',
      toastStage: 'Etapa actualizada',
      toastTaskDone: 'Tarea marcada como completada',
      toastSaved: 'Lead guardado',
      toastStorage: 'El almacenamiento del navegador no está disponible',
      toastSim: 'Lead simulado de WhatsApp recibido',
      toastReset: 'Datos de demo restablecidos',
      confirmDelete: '¿Eliminar este lead?',
      confirmReset: '¿Restablecer todos los datos de la demo?',
      simNamePrefix: 'Cliente Demo ',
      simBusiness: 'Empresa de ejemplo',
      simTask: 'Responder consulta',
      simNote: 'Creado mediante simulación de WhatsApp',
      simHistory: 'Consulta simulada recibida por WhatsApp',
      seedNote: 'Datos ficticios de demostración',
      seedTask: 'Devolver llamada al cliente',
      csvHeaders: ['Nombre', 'Empresa', 'Teléfono', 'Origen', 'Valor', 'Etapa', 'Responsable', 'Tarea', 'Fecha'],
      csvFile: 'clarvix-crm-es.csv',
      seed: [
        ['Camila Herrera', 'Estudio Herrera', 'WhatsApp', 1250, 'new', 'Laura', '+1-555-0101'],
        ['Mateo Vargas', 'Clínica Norte', 'Web', 2400, 'contact', 'Diego', '+1-555-0102'],
        ['Valentina Cruz', 'Servicios Cruz', 'Referido', 1800, 'proposal', 'Laura', '+1-555-0103'],
        ['Sebastián Navarro', 'Consultora Navarro', 'WhatsApp', 950, 'won', 'Diego', '+1-555-0104'],
        ['Lucía Mendoza', 'Interiores Mendoza', 'Teléfono', 600, 'lost', 'Oficina', '+1-555-0105'],
        ['Andrés Silva', 'Centro Bienestar Silva', 'Web', 3100, 'proposal', 'Oficina', '+1-555-0106']
      ]
    }
  };

  var T = I18N[lang];
  var STAGES = T.stages;
  var STAGE_VARS = ['var(--stage-new)', 'var(--stage-contact)', 'var(--stage-proposal)', 'var(--stage-won)', 'var(--stage-lost)'];
  var $ = function (id) { return document.getElementById(id); };
  var money = function (n) {
    return new Intl.NumberFormat(T.locale, { style: 'currency', currency: T.currency, maximumFractionDigits: 0 }).format(n);
  };
  var today = function () { return new Date().toLocaleDateString('en-CA'); };

  function seed() {
    return T.seed.map(function (a, i) {
      return {
        id: 'demo-' + i,
        name: a[0],
        business: a[1],
        source: a[2],
        value: a[3],
        stage: a[4],
        owner: a[5],
        phone: a[6],
        note: T.seedNote,
        task: i < 3 ? T.seedTask : '',
        due: i < 3 ? today() : '',
        history: [{ text: T.historyCreated, at: new Date().toISOString() }],
        created: new Date().toISOString()
      };
    });
  }

  function load() {
    try {
      var d = JSON.parse(localStorage.getItem(T.key));
      if (Array.isArray(d) && d.every(function (x) {
        return x && typeof x.id === 'string' && typeof x.name === 'string' &&
          Object.prototype.hasOwnProperty.call(STAGES, x.stage) &&
          Array.isArray(x.history) && Number.isFinite(x.value);
      })) return d;
    } catch (e) {}
    return seed();
  }

  var leads = load();
  var tab = 'pipeline';
  var editing = null;
  var timer;

  function save() {
    try { localStorage.setItem(T.key, JSON.stringify(leads)); }
    catch (e) { toast(T.toastStorage); }
  }

  function toast(text) {
    var box = $('toast');
    if (!box) return;
    box.textContent = text;
    box.classList.add('visible');
    clearTimeout(timer);
    timer = setTimeout(function () { box.classList.remove('visible'); }, 3000);
  }

  function el(tag, text, cls) {
    var e = document.createElement(tag);
    if (text !== undefined) e.textContent = text;
    if (cls) e.className = cls;
    return e;
  }

  function button(text, fn, cls) {
    var b = el('button', text, cls || 'crm-btn-sec');
    b.type = 'button';
    b.addEventListener('click', fn);
    return b;
  }

  function stageSelect(value, fn) {
    var s = el('select');
    s.setAttribute('aria-label', T.stageAria);
    Object.keys(STAGES).forEach(function (k) {
      var o = el('option', STAGES[k]);
      o.value = k;
      s.append(o);
    });
    s.value = value;
    if (fn) s.onchange = function () { fn(s.value); };
    return s;
  }

  function changeStage(l, v) {
    if (l.stage === v) return;
    l.stage = v;
    l.history.unshift({ text: T.historyStage + STAGES[v], at: new Date().toISOString() });
    save();
    render();
    toast(T.toastStage);
  }

  function filtered() {
    var q = ($('search').value || '').trim().toLowerCase();
    var s = $('source').value;
    return leads.filter(function (l) {
      return (s === 'all' || l.source === s) &&
        [l.name, l.business, l.phone, l.owner, l.note].join(' ').toLowerCase().includes(q);
    });
  }

  function render() {
    var open = leads.filter(function (l) { return l.stage !== 'won' && l.stage !== 'lost'; });
    var metrics = [
      [T.metrics[0], leads.length],
      [T.metrics[1], open.length],
      [T.metrics[2], money(open.reduce(function (a, l) { return a + l.value; }, 0))],
      [T.metrics[3], money(leads.filter(function (l) { return l.stage === 'won'; }).reduce(function (a, l) { return a + l.value; }, 0))]
    ];
    $('metrics').replaceChildren.apply($('metrics'), metrics.map(function (pair) {
      var d = el('div', undefined, 'crm-metric');
      d.append(el('small', pair[0]), el('strong', String(pair[1])));
      return d;
    }));

    var c = $('content');
    c.replaceChildren();
    var list = filtered();

    if (tab === 'pipeline') {
      var wrap = el('div', undefined, 'crm-board-wrap');
      var board = el('div', undefined, 'crm-board');
      Object.keys(STAGES).forEach(function (k, i) {
        var col = el('section', undefined, 'crm-column');
        col.style.setProperty('--stage', STAGE_VARS[i]);
        var group = list.filter(function (l) { return l.stage === k; });
        var h = el('h4');
        h.append(el('span', STAGES[k]), el('span', String(group.length), 'crm-count'));
        col.append(h);
        group.forEach(function (l) {
          var d = el('article', undefined, 'crm-lead-card');
          d.append(
            el('h5', l.name),
            el('div', l.business || T.noBusiness, 'crm-muted'),
            el('div', money(l.value), 'crm-money'),
            el('span', l.source, 'crm-pill'),
            el('p', T.ownerPrefix + l.owner, 'crm-muted'),
            button(T.leadDetails, function () { edit(l); }),
            stageSelect(l.stage, function (v) { changeStage(l, v); })
          );
          col.append(d);
        });
        if (!group.length) col.append(el('p', T.noLeadsInCol, 'crm-empty'));
        board.append(col);
      });
      wrap.append(board);
      c.append(wrap);
    } else {
      var rows = el('div', undefined, 'crm-list-view');
      var items = tab === 'tasks'
        ? list.filter(function (l) { return l.task; }).sort(function (a, b) { return (a.due || '9999').localeCompare(b.due || '9999'); })
        : list;
      items.forEach(function (l) {
        var row = el('article', undefined, 'crm-list-row');
        var title = el('div');
        title.append(el('strong', tab === 'tasks' ? l.task : l.name), el('span', tab === 'tasks' ? l.name : l.business, 'crm-muted'));
        row.append(
          title,
          el('span', tab === 'tasks' ? (l.due || T.noDate) : l.phone),
          el('span', l.owner),
          el('span', tab === 'tasks' ? T.openFollowUp : STAGES[l.stage], 'crm-pill')
        );
        row.append(tab === 'tasks'
          ? button(T.completeTask, function () {
              l.history.unshift({ text: T.historyTaskDone + l.task, at: new Date().toISOString() });
              l.task = '';
              l.due = '';
              save();
              render();
              toast(T.toastTaskDone);
            })
          : button(T.detailsBtn, function () { edit(l); }));
        rows.append(row);
      });
      if (!items.length) rows.append(el('div', T.noRecords, 'crm-empty'));
      c.append(rows);
    }
  }

  var form = $('leadForm');
  var field = function (n) { return form.elements.namedItem(n); };

  function edit(l, source) {
    editing = l ? l.id : null;
    form.reset();
    $('editorTitle').textContent = l ? T.leadDetails : T.newLeadTitle;
    var base = l || {
      name: '',
      business: '',
      phone: T.defaultPhone,
      source: source || T.defaultSource,
      value: 0,
      stage: 'new',
      owner: T.defaultOwner,
      task: '',
      due: '',
      note: ''
    };
    ['name', 'business', 'phone', 'source', 'value', 'stage', 'owner', 'task', 'due', 'note'].forEach(function (n) {
      field(n).value = base[n] !== undefined && base[n] !== null ? base[n] : '';
    });
    $('delete').hidden = !l;
    $('history').replaceChildren();
    if (l) {
      $('history').append(el('h4', T.historyHeading));
      l.history.forEach(function (h) {
        var d = el('div', undefined, 'crm-history-item');
        d.append(el('div', h.text), el('small', new Date(h.at).toLocaleString(T.locale)));
        $('history').append(d);
      });
    }
    $('editor').showModal();
  }

  function createId() {
    if (globalThis.crypto && typeof globalThis.crypto.randomUUID === 'function') {
      return globalThis.crypto.randomUUID();
    }
    return Date.now() + '-' + Math.random().toString(36).slice(2);
  }

  form.onsubmit = function (e) {
    e.preventDefault();
    var old = leads.find(function (l) { return l.id === editing; });
    var data = Object.fromEntries(new FormData(form));
    data.name = String(data.name || '').trim();
    if (!data.name) { field('name').focus(); return; }
    var interaction = String(data.interaction || '').trim();
    delete data.interaction;
    data.value = Number(data.value) || 0;
    var history = old ? old.history.slice() : [{ text: T.historyCreated, at: new Date().toISOString() }];
    if (old && old.stage !== data.stage) {
      history.unshift({ text: T.historyStage + STAGES[data.stage], at: new Date().toISOString() });
    }
    if (interaction) {
      history.unshift({ text: interaction, at: new Date().toISOString() });
    }
    var lead = Object.assign({}, old || { id: createId(), created: new Date().toISOString() }, data, { history: history });
    leads = old ? leads.map(function (l) { return l.id === old.id ? lead : l; }) : [lead].concat(leads);
    save();
    $('editor').close();
    render();
    toast(T.toastSaved);
  };

  $('stageSelect').replaceChildren.apply($('stageSelect'), Array.from(stageSelect('new').children));
  $('add').onclick = function () { edit(); };
  $('close').onclick = function () { $('editor').close(); };
  $('delete').onclick = function () {
    if (editing && confirm(T.confirmDelete)) {
      leads = leads.filter(function (l) { return l.id !== editing; });
      save();
      $('editor').close();
      render();
    }
  };
  $('simulate').onclick = function () {
    var l = {
      id: createId(),
      name: T.simNamePrefix + (leads.length + 1),
      business: T.simBusiness,
      phone: T.defaultPhone,
      source: 'WhatsApp',
      value: 0,
      stage: 'new',
      owner: T.defaultOwner,
      task: T.simTask,
      due: today(),
      note: T.simNote,
      created: new Date().toISOString(),
      history: [{ text: T.simHistory, at: new Date().toISOString() }]
    };
    leads.unshift(l);
    save();
    $('search').value = '';
    $('source').value = 'all';
    render();
    toast(T.toastSim);
  };
  $('crmTabs').addEventListener('click', function (e) {
    var b = e.target.closest('button[data-tab]');
    if (!b) return;
    tab = b.dataset.tab;
    Array.from($('crmTabs').querySelectorAll('button')).forEach(function (x) {
      x.classList.toggle('active', x === b);
      x.setAttribute('aria-pressed', String(x === b));
    });
    render();
  });
  $('search').oninput = render;
  $('source').onchange = render;
  $('reset').onclick = function () {
    if (confirm(T.confirmReset)) {
      leads = seed();
      save();
      $('search').value = '';
      $('source').value = 'all';
      render();
      toast(T.toastReset);
    }
  };

  function csvCell(v) {
    var s = String(v !== undefined && v !== null ? v : '');
    if (/^[\s\uFEFF]*[=+\-@\t\r\n]/.test(s)) s = "'" + s;
    return '"' + s.replace(/"/g, '""') + '"';
  }

  $('export').onclick = function () {
    var rows = [T.csvHeaders].concat(filtered().map(function (l) {
      return [l.name, l.business, l.phone, l.source, l.value, STAGES[l.stage], l.owner, l.task, l.due];
    }));
    var url = URL.createObjectURL(new Blob(['\uFEFF' + rows.map(function (r) { return r.map(csvCell).join(','); }).join('\r\n')], { type: 'text/csv;charset=utf-8' }));
    var a = el('a');
    a.href = url;
    a.download = T.csvFile;
    a.click();
    setTimeout(function () { URL.revokeObjectURL(url); }, 1000);
  };

  render();
})();

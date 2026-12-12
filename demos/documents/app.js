'use strict';
const $ = id => document.getElementById(id);
const el = (tag, text, cls) => {
  const n = document.createElement(tag);
  if (text !== undefined) n.textContent = text;
  if (cls) n.className = cls;
  return n;
};
const samples = [
  { id: 's1', supplier: 'אופק ציוד משרדי (דוגמה)', number: 'DEMO-1042', date: '2026-11-18', description: 'ציוד משרדי', net: 1250, vat: 225, total: 1475, missing: [], issue: false },
  { id: 's2', supplier: 'גל שירותי מחשוב (דוגמה)', number: 'DEMO-1088', date: '2026-11-20', description: 'שירותי מחשוב', net: 2400, vat: 432, total: 2832, missing: ['number'], issue: false },
  { id: 's3', supplier: 'אור תחזוקה (דוגמה)', number: 'DEMO-1110', date: '2026-11-22', description: 'תחזוקה חודשית', net: 800, vat: 144, total: 944, missing: [], issue: true }
];
const labels = { supplier: 'שם ספק', number: 'מספר חשבונית', date: 'תאריך', description: 'תיאור', net: 'סכום לפני מע״מ', vat: 'מע״מ', total: 'סכום לתשלום' };
const keys = Object.keys(labels);
const money = n => new Intl.NumberFormat('he-IL', { style: 'currency', currency: 'ILS' }).format(Number(n) || 0);
const STORAGE = 'clarvix.documents.v1';
let records = [];
try {
  const v = JSON.parse(localStorage.getItem(STORAGE) || '[]');
  if (Array.isArray(v)) records = v.filter(r => r && keys.every(k => typeof r[k] === 'string' || typeof r[k] === 'number'));
} catch (err) { records = []; }
let draft = null;
let selected = samples[0];
let lastFile = null;

function persist() {
  try { localStorage.setItem(STORAGE, JSON.stringify(records)); }
  catch (err) { $('message').textContent = 'לא ניתן לשמור בדפדפן זה'; }
}
function note(s) { $('message').textContent = s; }
function metrics() {
  const values = [
    ['מסמכי דוגמה', samples.length],
    ['ממתין לבדיקה', draft ? 1 : 0],
    ['מסמכים מאושרים', records.length],
    ['סכום מאושר', money(records.reduce((s, r) => s + Number(r.total), 0))]
  ];
  $('metrics').replaceChildren(...values.map(([l, v]) => {
    const x = el('div', undefined, 'metric');
    x.append(el('small', l), el('strong', String(v)));
    return x;
  }));
}
function invoice() {
  const x = $('invoice');
  x.replaceChildren(el('small', selected.upload ? 'קובץ מקומי · לא הועלה לשרת' : 'מסמך פיקטיבי · לא לשימוש חשבונאי'), el('h3', selected.upload ? 'חילוץ מקומי' : 'חשבונית מס — דוגמה'), el('p', selected.supplier || ''));
  for (const k of ['number', 'date', 'description', 'net', 'vat', 'total']) {
    const line = el('div', undefined, 'line' + (k === 'total' ? ' total' : ''));
    const value = selected[k];
    line.append(el('span', labels[k]), el('span', typeof value === 'number' ? money(value) : String(value ?? '')));
    x.append(line);
  }
}
function warnings() {
  if (!draft) return [];
  const out = [];
  for (const k of keys) if (String(draft[k] ?? '').trim() === '') out.push('שדה חסר: ' + labels[k]);
  for (const k of ['net', 'vat', 'total']) {
    if (String(draft[k] ?? '').trim() === '') continue;
    if (!Number.isFinite(Number(draft[k])) || Number(draft[k]) < 0) out.push('סכום לא תקין: ' + labels[k]);
  }
  if (String(draft.net).trim() !== '' && String(draft.vat).trim() !== '' && String(draft.total).trim() !== '') {
    if (Math.abs(Number(draft.net) + Number(draft.vat) - Number(draft.total)) > 0.011) out.push('הסכום לתשלום אינו תואם לסכום לפני מע״מ בתוספת מע״מ.');
  }
  if (records.some(r => r.supplier.trim() === String(draft.supplier).trim() && r.number.trim() === String(draft.number).trim())) out.push('חשבונית עם אותו ספק ומספר כבר אושרה.');
  return out;
}
function validate() {
  const w = warnings();
  const box = $('validation');
  if (!box) return;
  box.className = w.length ? 'warning' : 'ok';
  box.replaceChildren(...(w.length ? w : ['כל הבדיקות הבסיסיות עברו. יש להשוות למסמך המקור.']).map(t => el('div', t)));
  $('approve').disabled = w.length > 0;
}
function review() {
  const x = $('review');
  x.replaceChildren();
  $('stage').textContent = draft ? (draft.simulated ? 'הדמיית OCR' : 'ממתין לבדיקה') : 'ממתין לחילוץ';
  if (!draft) {
    x.append(el('div', 'בחרו חשבונית לדוגמה, או גררו קובץ לחילוץ מקומי.', 'empty'));
    metrics();
    return;
  }
  x.append(el('p', draft.simulated
    ? 'לא נמצא טקסט קריא בקובץ. השדות מולאו כהדמיית OCR מקומית ואפשר לערוך אותם.'
    : 'תוצאת חילוץ · אפשר לתקן כל שדה לפני אישור.'));
  const fields = el('div', undefined, 'fields');
  for (const k of keys) {
    const f = el('div', undefined, 'field');
    const l = el('label', labels[k]);
    const i = el('input');
    i.id = 'field-' + k;
    l.htmlFor = i.id;
    i.type = k === 'date' ? 'date' : ['net', 'vat', 'total'].includes(k) ? 'number' : 'text';
    if (i.type === 'number') { i.min = '0'; i.step = '0.01'; }
    i.value = draft[k];
    i.addEventListener('input', () => { draft[k] = i.type === 'number' && i.value !== '' ? Number(i.value) : i.value; selected[k] = draft[k]; validate(); invoice(); });
    f.append(l, i);
    fields.append(f);
  }
  x.append(fields);
  const v = el('div');
  v.id = 'validation';
  v.setAttribute('aria-live', 'polite');
  x.append(v);
  const actions = el('div', undefined, 'actions');
  const a = el('button', 'אישור ושמירה');
  a.id = 'approve';
  a.onclick = () => {
    if (!draft || warnings().length) return;
    records.unshift({ ...draft, id: Date.now() + '-' + Math.random().toString(36).slice(2), approvedAt: new Date().toISOString() });
    draft = null;
    persist();
    review();
    list();
    note('החשבונית אושרה ונשמרה בדפדפן.');
    tab('records');
  };
  const c = el('button', 'ביטול', 'secondary');
  c.onclick = () => { draft = null; review(); note('הבדיקה בוטלה'); };
  actions.append(a, c);
  x.append(actions);
  validate();
  metrics();
}
function list() {
  const q = $('search').value.trim().toLowerCase();
  const x = $('list');
  x.replaceChildren();
  const visible = records.filter(r => (r.supplier + ' ' + r.number).toLowerCase().includes(q));
  if (!visible.length) x.append(el('div', 'אין מסמכים להצגה', 'empty'));
  for (const r of visible) {
    const row = el('div', undefined, 'record');
    const info = el('div');
    info.append(el('strong', r.supplier), el('small', r.number + ' · ' + r.date + ' · ' + money(Number(r.total))));
    const details = el('details');
    details.append(el('summary', 'פרטי מסמך'));
    for (const k of keys) details.append(el('div', labels[k] + ': ' + r[k]));
    row.append(info, details);
    x.append(row);
  }
  $('export').disabled = !records.length;
  $('exportJson').disabled = !records.length;
}
function tab(t) {
  for (const k of ['process', 'records']) $(k).hidden = k !== t;
  document.querySelectorAll('[data-tab]').forEach(b => {
    b.classList.toggle('active', b.dataset.tab === t);
    b.setAttribute('aria-pressed', String(b.dataset.tab === t));
  });
  if (t === 'records') list();
}
function csvCell(v) {
  let s = String(v ?? '');
  if (/^[\s\u0000-\u001f]*[=+\-@]/.test(s) || /^[\t\r\n]/.test(s)) s = "'" + s;
  return '"' + s.replaceAll('"', '""') + '"';
}
function download(name, body, type) {
  const url = URL.createObjectURL(new Blob([body], { type }));
  const a = el('a');
  a.href = url;
  a.download = name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
function unescapePdf(s) {
  return s.replace(/\\n/g, '\n').replace(/\\r/g, '').replace(/\\t/g, ' ').replace(/\\\(/g, '(').replace(/\\\)/g, ')').replace(/\\\\/g, '\\');
}
function pdfLiterals(s) {
  const out = [];
  const re = /\((?:\\.|[^\\)]){1,800}\)/g;
  let m;
  while ((m = re.exec(s))) out.push(unescapePdf(m[0].slice(1, -1)));
  return out.join('\n');
}
async function inflateLatin1(latin) {
  if (typeof DecompressionStream === 'undefined') return '';
  const bytes = new Uint8Array(latin.length);
  for (let i = 0; i < latin.length; i++) bytes[i] = latin.charCodeAt(i) & 255;
  try {
    const ds = new DecompressionStream('deflate');
    const stream = new Blob([bytes]).stream().pipeThrough(ds);
    return await new Response(stream).text();
  } catch (err) { return ''; }
}
async function extractPdfText(buf) {
  const raw = new TextDecoder('latin1').decode(buf);
  let text = pdfLiterals(raw);
  const parts = raw.split('stream');
  for (let i = 1; i < parts.length; i++) {
    if (!/FlateDecode/.test(parts[i - 1].slice(-500))) continue;
    let body = parts[i];
    const end = body.indexOf('endstream');
    if (end > 0) body = body.slice(0, end);
    body = body.replace(/^[\r\n]+/, '').replace(/[\r\n]+$/, '');
    const inflated = await inflateLatin1(body);
    if (inflated) text += '\n' + pdfLiterals(inflated) + '\n' + inflated;
  }
  return text;
}
function grab(src, patterns) {
  for (const re of patterns) {
    const m = src.match(re);
    if (m && m[1] && m[1].trim()) return m[1].trim().slice(0, 140);
  }
  return '';
}
function moneyOf(src, patterns) {
  const raw = grab(src, patterns);
  if (!raw) return '';
  const n = raw.replace(/[^\d.,-]/g, '').replace(/,(?=\d{3}\b)/g, '').replace(',', '.');
  const v = Number(n);
  return Number.isFinite(v) ? v : '';
}
function normalizeDate(date, file) {
  if (/^\d{4}-\d{2}-\d{2}$/.test(date)) return date;
  if (/^\d{1,2}[./]\d{1,2}[./]\d{2,4}$/.test(date)) {
    const p = date.split(/[./]/);
    let d = p[0];
    let mo = p[1];
    let y = p[2];
    if (y.length === 2) y = '20' + y;
    return y + '-' + mo.padStart(2, '0') + '-' + d.padStart(2, '0');
  }
  const stamp = file && file.lastModified ? new Date(file.lastModified) : new Date();
  return stamp.toISOString().slice(0, 10);
}
function parseInvoiceText(text, file) {
  const src = String(text || '').replace(/\u0000/g, ' ');
  const useful = /ספק|חשבונית|invoice|מע״מ|מע"מ|total|סה״כ|סה"כ|subtotal|נטו/i.test(src);
  const supplier = grab(src, [/(?:שם הספק|ספק|supplier|vendor|מאת)\s*[:\-]\s*(.+)/i]);
  const number = grab(src, [/(?:מספר חשבונית|חשבונית|invoice(?:\s*(?:no\.?|number))?)\s*[:#\-]?\s*([A-Za-z0-9\-\/]{3,})/i]);
  const description = grab(src, [/(?:תיאור|עבור|description|item)\s*[:\-]\s*(.+)/i]);
  const net = moneyOf(src, [/(?:לפני מע[״"']מ|נטו|subtotal|net)\s*[:\-]?\s*([0-9][0-9.,]*)/i]);
  const vat = moneyOf(src, [/(?:מע[״"']מ|vat)\s*[:\-]?\s*([0-9][0-9.,]*)/i]);
  const total = moneyOf(src, [/(?:סה״כ|סה"כ|לתשלום|total|amount due)\s*[:\-]?\s*([0-9][0-9.,]*)/i]);
  const baseName = String((file && file.name) || 'document').replace(/\.[^.]+$/, '').replace(/[_-]+/g, ' ').trim();
  const date = normalizeDate(grab(src, [/(?:תאריך|date)\s*[:\-]?\s*(\d{4}-\d{2}-\d{2}|\d{1,2}[./]\d{1,2}[./]\d{2,4})/i]), file);
  if (!useful && !supplier && !number && net === '' && total === '') {
    return {
      supplier: baseName || 'מסמך שהועלה',
      number: ((file && file.name || '').match(/\d{3,}/) || ['LOCAL-1001'])[0],
      date,
      description: 'הדמיית OCR מקומית · ערכו את השדות לפני אישור',
      net: 1000,
      vat: 180,
      total: 1180,
      simulated: true
    };
  }
  return {
    supplier: supplier || baseName || 'מסמך שהועלה',
    number: number || 'LOCAL-1001',
    date,
    description: description || 'חילוץ מקומי',
    net,
    vat,
    total,
    simulated: false
  };
}
async function textFromFile(file, buf) {
  const type = file.type || '';
  const name = file.name || '';
  if (type === 'application/pdf' || /\.pdf$/i.test(name)) return extractPdfText(buf);
  if (type.startsWith('image/')) {
    const latin = new TextDecoder('latin1').decode(buf);
    const utf = new TextDecoder('utf-8', { fatal: false }).decode(buf);
    return /ספק|invoice|חשבונית/.test(utf) ? utf : latin;
  }
  return new TextDecoder('utf-8', { fatal: false }).decode(buf);
}
async function ingest(file) {
  if (!file) return;
  lastFile = file;
  note('סורק את הקובץ בדפדפן…');
  const buf = await file.arrayBuffer();
  const preview = $('preview');
  preview.replaceChildren();
  if ((file.type || '').startsWith('image/')) {
    const img = el('img');
    img.alt = 'תצוגה מקומית של הקובץ';
    img.src = URL.createObjectURL(file);
    preview.append(img);
  } else {
    preview.append(el('p', file.name + ' · ' + Math.max(1, Math.round(file.size / 1024)) + ' KB · נשאר בדפדפן'));
  }
  const text = await textFromFile(file, buf);
  const parsed = parseInvoiceText(text, file);
  draft = parsed;
  selected = { id: 'upload', upload: true, missing: [], issue: false, ...parsed };
  invoice();
  review();
  note(parsed.simulated ? 'הדמיית OCR הושלמה. ערכו את השדות ואז אשרו.' : 'החילוץ המקומי הושלם. אפשר לערוך כל שדה.');
}
function loadSample(sample) {
  selected = sample;
  lastFile = null;
  draft = null;
  const preview = $('preview');
  if (preview) preview.replaceChildren();
  const input = $('file');
  if (input) input.value = '';
  invoice();
  review();
}
function extractSample() {
  if (selected && selected.upload && lastFile) { ingest(lastFile); return; }
  draft = Object.fromEntries(keys.map(k => [k, selected.missing.includes(k) ? '' : selected[k]]));
  draft.simulated = false;
  if (selected.issue) draft.total = selected.total + 20;
  review();
  note('נתוני הדוגמה נטענו לבדיקה');
}

$('export').onclick = () => {
  const csv = '\ufeff' + [keys.map(k => csvCell(labels[k])).join(','), ...records.map(r => keys.map(k => csvCell(r[k])).join(','))].join('\r\n');
  download('clarvix-invoices.csv', csv, 'text/csv;charset=utf-8');
  note('קובץ CSV נוצר');
};
$('exportJson').onclick = () => {
  download('clarvix-invoices.json', JSON.stringify(records, null, 2), 'application/json');
  note('קובץ JSON נוצר');
};
for (const s of samples) {
  const o = el('option', s.number + ' — ' + s.supplier);
  o.value = s.id;
  $('sample').append(o);
}
$('sample').onchange = () => {
  loadSample(samples.find(s => s.id === $('sample').value) || samples[0]);
  note('');
};
$('extract').onclick = extractSample;
$('search').oninput = list;
document.querySelectorAll('[data-tab]').forEach(b => b.onclick = () => tab(b.dataset.tab));
$('reset').onclick = () => {
  if (!confirm('לאפס את נתוני ההדגמה בדפדפן?')) return;
  records = [];
  draft = null;
  lastFile = null;
  selected = samples[0];
  $('sample').value = selected.id;
  $('search').value = '';
  const input = $('file');
  if (input) input.value = '';
  persist();
  loadSample(selected);
  tab('process');
  note('ההדגמה אופסה');
};
const drop = $('drop');
const fileInput = $('file');
if (fileInput) fileInput.addEventListener('change', () => { if (fileInput.files && fileInput.files[0]) ingest(fileInput.files[0]); });
if (drop) {
  ['dragenter', 'dragover'].forEach(type => drop.addEventListener(type, e => { e.preventDefault(); drop.classList.add('hot'); }));
  ['dragleave', 'drop'].forEach(type => drop.addEventListener(type, e => { e.preventDefault(); drop.classList.remove('hot'); }));
  drop.addEventListener('drop', e => {
    const file = e.dataTransfer && e.dataTransfer.files && e.dataTransfer.files[0];
    if (file) ingest(file);
  });
}
window.ClarvixDocuments = { ingest, samples, parseInvoiceText };
invoice();
review();
tab('process');

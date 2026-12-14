import * as CFG from "./config.js?v=1.13.3";
import { STR } from "./i18n.js?v=1.13.3";
import { createClient, ApiError } from "./adapter.js?v=1.13.3";
import { createClock } from "./clock.js?v=1.13.3";
import { initAnalytics, track } from "./analytics.js?v=1.13.3";
import { createTelemetry, moduleOf, normalizeIsraeliPhone } from "./telemetry.js?v=1.13.3";
import { PRESETS, PRESET_ORDER, customDefaults } from "./presets.js?v=1.13.3";
import { fmtCountdown, timeLabel, dayLabel, dateStr } from "./time.js?v=1.13.3";
import { calculateV2, applyVat, quoteVat, DEFAULT_VAT_RATE } from "./pricing.js?v=1.13.3";

// ---------------------------------------------------------------- setup
const qs = new URLSearchParams(location.search);
const BASE = CFG.apiBase(location.search);
const clock = createClock(BASE === "mock" ? qs.get("now") : null);
const client = createClient(CFG, clock, BASE);
const S = {
  lang: qs.get("lang") === "en" ? "en" : qs.get("lang") === "he" ? "he" : (localStorage.getItem("clarvix-catalog-lang") === "en" ? "en" : "he"),
  view: "pick", changing: false, busy: false, biz: null, msgs: [], lastSeq: 0, quota: null, leads: [], reminders: [], apts: [],
  tab: "customer", expired: false, runIndex: 1, completed: false, ownerEdit: {}, expiryChecked: false,
  vatMode: "exempt", vatRate: DEFAULT_VAT_RATE, // Ronda 5: owner VAT setting of the current session
};
if (client.kind === "mock") window.__clarvixDemo = { clock, client, state: S };
const t = (k) => (STR[S.lang] && STR[S.lang][k]) || STR.he[k] || k;
const loc = (x) => (x && typeof x === "object" ? x[S.lang] || x.he : x || "");
const money = (n) => "₪" + Number(n).toLocaleString("en-US", { maximumFractionDigits: 2 });
// Ronda 5: VAT amounts are integer shekels (contract), with thousands separator.
const moneyInt = (n) => "₪" + Math.round(Number(n)).toLocaleString("en-US");
const vatPct = (r) => String(Math.round((r ?? DEFAULT_VAT_RATE) * 100) / 100);
const vatOn = () => S.vatMode === "vat_added";
// Quotes from a backend without VAT fields get a local snapshot of the setting in force when they are first seen,
// so quotes created before a toggle keep their VAT mode (contract: snapshot per quote).
const vatSnaps = new Map();
function stampVat(q) {
  if (!q || !q.quote_id) return q;
  const bm = q.breakdown && q.breakdown.vat_mode;
  const hasApi = q.vat_mode === "exempt" || q.vat_mode === "vat_added" || bm === "exempt" || bm === "vat_added";
  if (hasApi) return q;
  if (!vatSnaps.has(q.quote_id)) vatSnaps.set(q.quote_id, { vat_mode: S.vatMode, vat_rate: S.vatRate });
  q._vat_snapshot = vatSnaps.get(q.quote_id);
  return q;
}
function stampAll() {
  for (const m of S.msgs) if (m.quote) stampVat(m.quote);
  for (const l of S.leads) for (const q of l.quotes || []) stampVat(q);
}
const utm = () => { const o = {}; for (const k of ["utm_source", "utm_medium", "utm_campaign"]) if (qs.get(k)) o[k] = qs.get(k).slice(0, 60); return o; };

function h(tag, attrs, ...kids) {
  const el = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs || {})) {
    if (v === null || v === undefined || v === false) continue;
    if (k === "class") el.className = v;
    else if (k === "text") el.textContent = v;
    else if (k.startsWith("on") && typeof v === "function") el.addEventListener(k.slice(2), v);
    else if (k === "value") el.value = v;
    else if (k === "checked") el.checked = !!v;
    else el.setAttribute(k, v === true ? "" : v);
  }
  for (const c of kids.flat(Infinity)) if (c !== null && c !== undefined && c !== false) el.append(c instanceof Node ? c : document.createTextNode(String(c)));
  return el;
}
const $ = (sel, root = document) => root.querySelector(sel);
const root = $("#app");

function toast(msg, kind = "err") {
  const box = $("#toast");
  box.textContent = msg; box.className = "toast show " + kind;
  clearTimeout(toast._t); toast._t = setTimeout(() => { box.className = "toast"; }, 4200);
}
function handleErr(e) {
  if (e instanceof ApiError) {
    if (sessionGone(e)) return showExpired();
    let m = S.lang === "he" ? e.message_he : e.message_en;
    if (e.code === "QUOTA_EXCEEDED" && e.details && e.details[0]) m += " (" + (t("q_" + e.details[0].field) !== "q_" + e.details[0].field ? t("q_" + e.details[0].field) : e.details[0].field) + ")";
    if (e.retry_after) m += " · " + (S.lang === "he" ? "נסו שוב בעוד " : "retry in ") + fmtCountdown(e.retry_after);
    if (e.quota) S.quota = e.quota, renderQuota();
    toast(m);
  } else { console.error(e); toast(t("errGeneric")); }
}
function fireEvents(evs) {
  for (const ev of evs || []) {
    const key = ev.name === "demo_complete" ? "complete-" + S.runIndex : ev.name === "demo_start" ? "start-" + (client.id || "") : null;
    trackMapped(ev.name, ev.params, key);
    if (ev.name === "demo_complete" && !S.completed) { S.completed = true; renderCompleteBanner(); }
  }
}
// actions are serialized (queued), never dropped: a fast second tap waits for the first one to finish
let queue = Promise.resolve();
function act(fn) {
  const run = async () => {
    S.busy = true; document.body.classList.add("busy");
    try { return await fn(); } catch (e) { handleErr(e); } finally { S.busy = false; document.body.classList.remove("busy"); }
  };
  const p = queue.then(run, run);
  queue = p.catch(() => {});
  return p;
}

// ---------------------------------------------------------------- language
function applyLang() {
  document.documentElement.lang = S.lang;
  document.documentElement.dir = S.lang === "he" ? "rtl" : "ltr";
  document.title = t("docTitle");
  localStorage.setItem("clarvix-catalog-lang", S.lang);
  client.setLang(S.lang);
}
async function toggleLang() {
  S.lang = S.lang === "he" ? "en" : "he";
  applyLang();
  trackMapped("demo_step", { step_name: "lang_change", language: S.lang });
  renderHeader();
  if (S.view === "demo" && client.id) {
    await act(async () => { const r = await client.messages(0); S.msgs = r.messages; S.lastSeq = r.last_seq; });
    renderDemo();
  } else render();
}

// ---------------------------------------------------------------- header / footer
function renderHeader() {
  const hd = $("#hdr");
  hd.replaceChildren(
    h("a", { class: "brand", href: "https://clarvix.net/", "aria-label": "Clarvix One" },
      h("img", { class: "mark", src: "assets/clarvix-mark.svg", alt: "Clarvix", width: 34, height: 42 }),
      h("span", { class: "brand-txt" }, h("span", { class: "eyebrow" }, t("brandEyebrow")), h("strong", {}, "Clarvix One"))),
    h("div", { class: "hdr-actions" },
      client.kind === "mock" ? h("span", { class: "mock-badge", title: "DEMO_API_BASE = mock" }, t("mock")) : null,
      h("a", { class: "btn ghost sm", href: CFG.WHATSAPP_URL, target: "_blank", rel: "noopener", "data-testid": "wa-link", onclick: () => trackMapped("whatsapp_click", { location: "header", language: S.lang, preset: (S.biz && S.biz.preset_id) || "none" }) }, t("whatsapp")),
      h("button", { class: "btn ghost sm", "data-testid": "lang-toggle", onclick: toggleLang, "aria-label": "language" }, t("langBtn"))));
  $("#ftr").replaceChildren(h("p", {}, t("demoNote")), h("p", { "data-testid": "vat-note" }, vatOn() ? t("vatNoteAdded").replace("{rate}", vatPct(S.vatRate)) : t("vatNote")));
}

// ---------------------------------------------------------------- picker
function render() {
  renderHeader();
  queueMicrotask(renderTsMsg);
  if (S.view === "demo") return renderDemo();
  if (S.view === "custom") return renderCustom();
  root.replaceChildren(
    h("section", { class: "hero" }, h("h1", {}, t("title")), h("p", { class: "sub" }, t("subtitle"))),
    h("h2", { class: "pick-title" }, t("pick")),
    h("div", { class: "presets" },
      PRESET_ORDER.map((id) => {
        const p = PRESETS[id];
        return h("button", { class: "preset", "data-testid": "preset-" + id, onclick: () => startDemo(id) },
          h("span", { class: "preset-ico", "aria-hidden": "true" }, { moving: "🚚", cleaning: "🛋️", gardening: "🌿", painting: "🎨", reception: "📅" }[id]),
          h("strong", {}, loc(p.name)), h("span", { class: "muted" }, loc(p.tagline)), h("span", { class: "muted xs" }, loc(p.business.name)));
      }),
      h("button", { class: "preset custom", "data-testid": "preset-custom", onclick: () => { S.view = "custom"; render(); } },
        h("span", { class: "preset-ico", "aria-hidden": "true" }, "✨"), h("strong", {}, t("customTitle")), h("span", { class: "muted" }, t("customDesc")))),
    h("p", { class: "muted center" }, t("demoNote")));
}

// ---------------------------------------------------------------- custom business
function renderCustom() {
  const d = customDefaults();
  const svcRow = (s) => h("div", { class: "row svc" },
    h("input", { class: "in", "data-f": "name", placeholder: t("svcName"), value: s ? loc(s.name) : "", maxlength: 40, required: true }),
    h("select", { class: "in", "data-f": "model" }, ["per_unit", "per_item", "per_m2", "per_room", "flat"].map((m) => h("option", { value: m, selected: s && s.pricing_model === m ? true : null }, t("m_" + m)))),
    h("input", { class: "in num", "data-f": "price", type: "number", min: 0, max: 100000, step: 1, value: s ? s.price : 100, "aria-label": t("price") }),
    h("button", { type: "button", class: "btn ghost sm", onclick: (e) => e.target.closest(".row").remove() }, "✕"));
  const faqRow = () => h("div", { class: "row faq" },
    h("input", { class: "in", "data-f": "q", placeholder: t("faqQ"), maxlength: 120 }),
    h("input", { class: "in", "data-f": "a", placeholder: t("faqA"), maxlength: 400 }),
    h("button", { type: "button", class: "btn ghost sm", onclick: (e) => e.target.closest(".row").remove() }, "✕"));
  const svcBox = h("div", { class: "rows", "data-testid": "custom-services" }, d.services.map(svcRow));
  const faqBox = h("div", { class: "rows" }, faqRow());
  const timeIn = (f, v) => h("input", { class: "in time", type: "time", "data-f": f, value: v, step: 900 });
  const form = h("form", { class: "card custom-form", "data-testid": "custom-form", onsubmit: (e) => { e.preventDefault(); submitCustom(form); } },
    h("h2", {}, t("customTitle")),
    h("label", {}, t("bizName"), h("input", { class: "in", name: "name", required: true, maxlength: 40, value: loc(d.name), "data-testid": "custom-name" })),
    h("label", {}, t("color"), h("input", { class: "in color", name: "color", type: "color", value: d.brand_color })),
    h("fieldset", {}, h("legend", {}, t("services")), svcBox, h("button", { type: "button", class: "btn ghost sm", onclick: () => svcBox.children.length < 6 && svcBox.append(svcRow()) }, t("addService"))),
    h("fieldset", {}, h("legend", {}, t("faq")), faqBox, h("button", { type: "button", class: "btn ghost sm", onclick: () => faqBox.children.length < 5 && faqBox.append(faqRow()) }, t("addFaq"))),
    h("fieldset", {}, h("legend", {}, t("hours")),
      h("div", { class: "row" }, h("span", { class: "lbl" }, t("sunThu")), timeIn("wk_open", "08:00"), "–", timeIn("wk_close", "18:00")),
      h("div", { class: "row" }, h("span", { class: "lbl" }, t("fri")), timeIn("fr_open", "08:00"), "–", timeIn("fr_close", "12:00")),
      h("label", {}, t("slot"), h("select", { class: "in", name: "slot" }, [15, 20, 30, 45, 60, 90, 120].map((m) => h("option", { value: m, selected: m === 60 ? true : null }, String(m)))))),
    h("fieldset", { class: "mods" }, h("legend", {}, t("modules")),
      ["quote", "reception", "booking", "missed_call"].map((m) => h("label", { class: "chk" }, h("input", { type: "checkbox", name: "mod_" + m, checked: true }), t("mod_" + m)))),
    h("div", { class: "row end" }, h("button", { type: "button", class: "btn ghost", onclick: () => { S.view = S.changing ? "pick" : "pick"; render(); } }, t("back")),
      h("button", { type: "submit", class: "btn primary", "data-testid": "custom-create" }, t("create"))));
  root.replaceChildren(form);
}
function submitCustom(form) {
  const d = customDefaults();
  const name = form.elements.name.value.trim().slice(0, 40);
  const services = [...form.querySelectorAll(".row.svc")].map((r, i) => {
    const model = $("[data-f=model]", r).value;
    return { id: "svc_" + (i + 1), name: { he: $("[data-f=name]", r).value.trim() || "שירות " + (i + 1), en: $("[data-f=name]", r).value.trim() || "Service " + (i + 1) },
      pricing_model: model, unit_label: { he: t("m_" + model), en: STR.en["m_" + model] }, price: Math.max(0, Number($("[data-f=price]", r).value) || 0), max_quantity: model === "per_m2" ? 2000 : 100 };
  });
  const faq = [...form.querySelectorAll(".row.faq")].map((r) => ({ q: $("[data-f=q]", r).value.trim(), a: $("[data-f=a]", r).value.trim() })).filter((x) => x.q && x.a)
    .map((x) => ({ question: x.q, answer: x.a, keywords: x.q.toLowerCase().split(/[^\p{L}\p{N}]+/u).filter((w) => w.length > 2).slice(0, 8) }));
  const tv = (f) => $("[data-f=" + f + "]", form).value;
  const wk = [{ open: tv("wk_open"), close: tv("wk_close") }], fr = tv("fr_open") && tv("fr_close") ? [{ open: tv("fr_open"), close: tv("fr_close") }] : [];
  const modules = {}; for (const m of ["quote", "reception", "booking", "missed_call"]) modules[m] = form.elements["mod_" + m].checked;
  const custom = { ...d, name: { he: name, en: name }, brand_color: form.elements.color.value, services, faq, modules,
    hours: { sun: wk, mon: wk, tue: wk, wed: wk, thu: wk, fri: fr, sat: [] }, slot_minutes: Number(form.elements.slot.value),
    missed_call_templates: { in_hours: { he: "שלום! ראינו שהתקשרתם ל״" + name + "״ ולא הספקנו לענות. נחזור אליכם בקרוב, ואפשר להמשיך כאן:", en: "Hi! We saw you called “" + name + "” and couldn't pick up. We'll call back soon; you can also continue here:" },
      after_hours: { he: "שלום, ראינו שהתקשרתם ל״" + name + "״. אנחנו סגורים כרגע ונחזור אליכם {next_open}. רוצים לקבוע תור עכשיו?", en: "Hi, we saw you called “" + name + "”. We're closed now and will call back {next_open}. Want to book now?" } } };
  startDemo(null, custom);
}

// ---------------------------------------------------------------- Turnstile (required on POST /sessions, fail-closed)
// Explicit render into a persistent container (#ts-wrap, outside #app so re-renders never destroy the widget).
// Tokens are single-use: every consumed or rejected token triggers turnstile.reset() for a fresh one.
const TS = { key: null, id: null, token: null, waiters: [], loaded: null, failed: false };
const tsErr = (reason) => new ApiError(403, { error: { code: "TURNSTILE_FAILED", message_he: STR.he.tsFailed, message_en: STR.en.tsFailed, details: [{ field: "turnstile", reason: String(reason || "widget_error") }] } });
function tsFail(reason) { TS.failed = true; for (const x of TS.waiters.splice(0)) x.rej(tsErr(reason)); }
async function tsKey() {
  let k = CFG.turnstileSiteKey(BASE);
  if (CFG.isPlaceholderKey(k)) { try { const st = await client.status(); if (!CFG.isPlaceholderKey(st.turnstile_site_key)) k = st.turnstile_site_key; } catch { /* status unavailable */ } }
  return CFG.isPlaceholderKey(k) ? null : k;
}
function tsInit() {
  if (TS.loaded) return TS.loaded;
  ensureTsWrap();
  TS.loaded = (async () => {
    TS.key = await tsKey();
    if (!TS.key) throw new Error("site_key_missing");
    if (!window.turnstile) await new Promise((res, rej) => { const s = document.createElement("script"); s.src = CFG.TURNSTILE_SCRIPT; s.async = true; s.defer = true; s.onload = res; s.onerror = () => rej(new Error("script_blocked")); document.head.appendChild(s); });
    TS.id = window.turnstile.render("#ts-widget", {
      sitekey: TS.key, language: S.lang, action: "demo_session", theme: "light", "refresh-expired": "auto",
      callback: (tok) => { TS.failed = false; const w = TS.waiters.shift(); if (w) w.res(tok); else TS.token = tok; },
      "error-callback": (code) => { tsFail(code); return true; },
      "expired-callback": () => { TS.token = null; },
      "timeout-callback": () => { TS.token = null; tsFail("timeout"); },
    });
  })();
  TS.loaded.catch((e) => { TS.loaded = null; tsFail(e.message); });
  return TS.loaded;
}
function tsReset() { TS.token = null; TS.failed = false; if (TS.id != null && window.turnstile) { try { window.turnstile.reset(TS.id); } catch { /* widget gone */ } } }
async function turnstileToken() {
  try { await tsInit(); } catch (e) { throw tsErr(e.message); }
  if (TS.token) { const t0 = TS.token; TS.token = null; return t0; }
  if (TS.failed) tsReset();
  return new Promise((res, rej) => {
    const w = { res, rej }; TS.waiters.push(w);
    setTimeout(() => { const i = TS.waiters.indexOf(w); if (i >= 0) { TS.waiters.splice(i, 1); rej(tsErr("timeout")); } }, 60000);
  });
}
function showTsError(retry) { S.tsError = { retry }; renderTsMsg(); }
function renderTsMsg() {
  const wrap = $("#ts-wrap"); if (!wrap) return;
  wrap.classList.toggle("hidden", S.view === "demo");
  const box = $("#ts-msg");
  if (!S.tsError) { box.replaceChildren(); return; }
  box.replaceChildren(h("div", { class: "ts-error", role: "alert", "data-testid": "ts-error" },
    h("span", {}, "🛡️ " + t("tsFailed")),
    h("button", { class: "btn primary sm", "data-testid": "ts-retry", onclick: () => { const r = S.tsError && S.tsError.retry; S.tsError = null; tsReset(); renderTsMsg(); if (r) r(); else tsInit(); } }, t("tsRetry"))));
}
function ensureTsWrap() {
  if ($("#ts-wrap")) return;
  root.after(h("div", { id: "ts-wrap", class: "ts-wrap", "data-testid": "turnstile" }, h("p", { class: "muted xs" }, t("tsNote")), h("div", { id: "ts-widget" }), h("div", { id: "ts-msg" })));
}

// ---------------------------------------------------------------- start / change / reset
async function startDemo(presetId, custom) {
  await act(async () => {
    if (S.changing && client.id) {
      if (custom) await client.setBusiness({ custom }); else await client.setBusiness({ preset_id: presetId });
      S.changing = false;
    } else {
      let s;
      try {
        const token = await turnstileToken();
        s = await client.start({ turnstile_token: token, lang: S.lang, preset_id: presetId || undefined, source: utm() });
        S.tsError = null; tsReset();
      } catch (e) {
        if (e && e.code === "TURNSTILE_FAILED") { tsReset(); showTsError(() => startDemo(presetId, custom)); return; }
        throw e;
      }
      fireEvents(s.events);
      if (custom) await client.setBusiness({ custom });
      S.runIndex = s.run.index; S.vatMode = "exempt"; S.vatRate = DEFAULT_VAT_RATE; vatSnaps.clear();
    }
    trackMapped("demo_step", { step_name: custom ? "business_configured" : "preset_selected", step_index: 1, preset: presetId || "custom", language: S.lang });
    await loadAll(true);
    S.view = "demo"; S.completed = false; S.expired = false;
    render();
  });
}
async function loadAll(full) {
  const b = await client.business();
  S.biz = b; S.quota = b.quota;
  if (b.settings && (b.settings.vat_mode === "exempt" || b.settings.vat_mode === "vat_added")) { S.vatMode = b.settings.vat_mode; if (typeof b.settings.vat_rate === "number") S.vatRate = b.settings.vat_rate > 0 && b.settings.vat_rate < 1 ? b.settings.vat_rate * 100 : b.settings.vat_rate; }
  if (full) { const r = await client.messages(0); S.msgs = r.messages; S.lastSeq = r.last_seq; S.quota = r.quota; }
  await refreshOwner();
}
async function syncChat() {
  const r = await client.messages(S.lastSeq);
  for (const m of r.messages) if (!S.msgs.some((x) => x.seq === m.seq)) S.msgs.push(m);
  S.lastSeq = r.last_seq; S.quota = r.quota;
  stampAll();
  renderChat(); renderQuota();
  // Ronda 6: new chat messages (e.g. a new quote) must also refresh the owner panel.
  if (r.messages.length) refreshOwner().catch(() => {});
}
async function refreshOwner() {
  const [l, rem, ap] = await Promise.all([client.leads(), client.reminders().catch(() => ({ reminders: [] })), client.appointments().catch(() => ({ appointments: [] }))]);
  S.leads = l.leads; S.quota = l.quota || S.quota; S.reminders = rem.reminders; S.apts = ap.appointments;
  stampAll();
  renderOwner(); renderQuota();
}
async function doReset() {
  await act(async () => {
    const s = await client.reset();
    S.runIndex = s.run.index; S.quota = s.quota; S.completed = false; S.ownerEdit = {};
    S.msgs = []; S.lastSeq = 0;
    await loadAll(true);
    renderDemo();
  });
}
async function doChange() {
  await act(async () => {
    const s = await client.reset();
    S.runIndex = s.run.index; S.quota = s.quota; S.completed = false;
    S.changing = true; S.view = "pick"; render();
  });
}

// ---------------------------------------------------------------- demo layout
function renderDemo() {
  const b = S.biz.config;
  document.documentElement.style.setProperty("--brand", b.brand_color || "#0F766E");
  root.replaceChildren(
    h("div", { class: "qbar", id: "qbar" }),
    h("div", { class: "tabs", role: "tablist" },
      h("button", { role: "tab", class: "tab" + (S.tab === "customer" ? " on" : ""), "data-testid": "tab-customer", onclick: () => setTab("customer") }, "💬 " + t("customer")),
      h("button", { role: "tab", class: "tab" + (S.tab === "owner" ? " on" : ""), "data-testid": "tab-owner", onclick: () => setTab("owner") }, "🧑‍💼 " + t("owner"), h("span", { class: "dot", id: "owner-dot" }))),
    h("div", { class: "split", "data-tab": S.tab, id: "split" },
      h("section", { class: "pane customer", "aria-label": t("customer") },
        h("div", { class: "phone" },
          h("div", { class: "wa-head" }, h("span", { class: "avatar" }, (loc(b.name) || "?").slice(0, 1)), h("div", {}, h("strong", {}, loc(b.name)), h("span", { class: "xs" }, "WhatsApp · demo"))),
          h("div", { class: "chat", id: "chat", "data-testid": "chat-log", "aria-live": "polite" }),
          h("form", { class: "composer", onsubmit: (e) => { e.preventDefault(); sendText(); } },
            h("input", { id: "chat-input", class: "in", "data-testid": "chat-input", placeholder: t("placeholder"), maxlength: 300, autocomplete: "off" }),
            h("button", { class: "btn primary", "data-testid": "chat-send", type: "submit", "aria-label": t("send") }, "➤"))),
        h("div", { class: "tools card" }, h("strong", {}, t("tools")),
          b.modules.missed_call ? [h("button", { class: "btn ghost sm", "data-testid": "mc-in_hours", onclick: () => missedCall("in_hours") }, t("mcIn")),
            h("button", { class: "btn ghost sm", "data-testid": "mc-after_hours", onclick: () => missedCall("after_hours") }, t("mcOut"))] : null,
          b.modules.booking ? h("button", { class: "btn ghost sm", "data-testid": "fire-next", onclick: fireNext }, t("fireNext")) : null)),
      h("section", { class: "pane owner", id: "owner", "aria-label": t("owner") })),
    h("div", { id: "complete" }));
  renderQuota(); renderChat(true); renderOwner();
  if (S.completed) renderCompleteBanner();
}
function setTab(tab) { S.tab = tab; const sp = $("#split"); if (sp) sp.dataset.tab = tab; document.querySelectorAll(".tab").forEach((x) => x.classList.toggle("on", x.dataset.testid === "tab-" + tab)); if (tab === "owner") { $("#owner-dot") && $("#owner-dot").classList.remove("on"); if (client.id && !S.expired) refreshOwner().catch(() => {}); } }

function renderQuota() {
  const bar = $("#qbar"); if (!bar || !S.quota) return;
  const q = S.quota;
  const c = (k) => h("span", { class: "q" + (q[k].remaining === 0 ? " out" : ""), "data-testid": "quota-" + k }, t("q_" + k) + " ", h("b", {}, q[k].used + "/" + q[k].limit));
  const left = Math.max(0, Math.round((Date.parse(q.expires_at) - clock.now()) / 1000));
  const md = (S.biz && S.biz.config.modules) || {};
  const counters = ["interactions"].concat(md.quote ? ["photos_selected", "quotes"] : [], md.missed_call ? ["missed_calls"] : [], md.booking ? ["bookings"] : [], ["runs"]).map(c);
  bar.replaceChildren(
    h("span", { class: "q ttl" + (left < 300 ? " warn" : ""), "data-testid": "ttl" }, "⏱ ", h("b", { id: "ttl-val" }, fmtCountdown(left))),
    ...counters,
    h("span", { class: "grow" }),
    h("button", { class: "btn ghost sm", "data-testid": "reset-btn", onclick: doReset, disabled: q.runs.remaining === 0 ? true : null }, t("reset")),
    h("button", { class: "btn ghost sm", "data-testid": "change-btn", onclick: doChange, disabled: q.runs.remaining === 0 ? true : null }, t("change")),
    h("button", { class: "btn primary sm", "data-testid": "cta-trial", onclick: () => openLeads("quota_bar") }, t("leadTitle")));
}
setInterval(() => {
  if (S.view !== "demo" || !S.quota || S.expired) return;
  const left = Math.max(0, Math.round((Date.parse(S.quota.expires_at) - clock.now()) / 1000));
  const el = $("#ttl-val"); if (el) el.textContent = fmtCountdown(left);
  // Ronda 6: when the countdown reaches 0, check the session ONCE. Before, this ran every second and kept
  // calling GET /sessions/{id} on an expired session when the error was not SESSION_EXPIRED (e.g. 401/404).
  if (left <= 0 && !S.expiryChecked) { S.expiryChecked = true; act(() => client.refresh()); }
}, 1000);
// Ronda 6: a session that is gone (401 unauthorized, 404 not found, 410 expired) ends the demo: stop polling and timers.
function sessionGone(e) { return e instanceof ApiError && ([401, 404, 410].includes(e.status) || e.code === "SESSION_EXPIRED" || e.code === "UNAUTHORIZED" || e.code === "NOT_FOUND"); }

// ---------------------------------------------------------------- chat rendering
function renderChat(full) {
  const box = $("#chat"); if (!box) return;
  if (full) box.replaceChildren();
  const have = new Set([...box.children].map((c) => Number(c.dataset.seq)));
  for (const m of S.msgs) if (!have.has(m.seq)) box.append(renderMsg(m));
  // only the newest form / picker stays active
  const forms = box.querySelectorAll(".qform"); forms.forEach((f, i) => f.classList.toggle("stale", i < forms.length - 1));
  box.scrollTop = box.scrollHeight;
}
function bubble(m, ...kids) {
  return h("div", { class: "msg " + m.role + " k-" + m.kind, "data-seq": m.seq, "data-testid": "msg-" + m.kind },
    h("div", { class: "bub" }, m.role === "owner" ? h("span", { class: "who" }, "🧑‍💼 " + t("owner")) : null, kids, h("span", { class: "time" }, timeLabel(Date.parse(m.created_at)))));
}
const textEl = (txt) => txt ? h("p", { class: "txt" }, txt) : null;
function buttonsEl(m) {
  if (!m.buttons || !m.buttons.length) return null;
  return h("div", { class: "qr" }, m.buttons.map((b) => h("button", { class: "qrb", "data-testid": "btn-" + b.id, onclick: () => sendPayload("quick_reply", b.id) }, b.title)));
}
function renderMsg(m) {
  switch (m.kind) {
    case "list": return bubble(m, textEl(m.text), h("div", { class: "list" }, m.list.rows.map((r) => h("button", { class: "row-btn", "data-testid": "row-" + r.id, onclick: () => sendPayload("list_reply", r.id) }, r.title))));
    case "photo_picker": return bubble(m, textEl(m.text), photoPicker(m), buttonsEl(m));
    case "quote_form": return bubble(m, quoteForm(m));
    case "quote_card": return bubble(m, textEl(vatMsgText(m)), quoteCard(m.quote), buttonsEl(m));
    case "slot_picker": return bubble(m, textEl(m.text), h("div", { class: "slots" }, m.slots.map((s) => h("button", { class: "slot", "data-testid": "slot-option", "data-slot": s.slot_id, onclick: () => sendSlot(s.slot_id) }, s.label))), buttonsEl(m));
    default: return bubble(m, textEl(m.text), buttonsEl(m));
  }
}
function photoPicker(m) {
  const sel = new Set();
  const photos = (S.biz.photos || []).filter((p) => m.photo_picker.photo_ids.includes(p.photo_id));
  const btn = h("button", { class: "btn primary sm", "data-testid": "send-photos", disabled: true, onclick: () => act(async () => { const r = await client.send({ type: "photo_select", photo_ids: [...sel] }); afterSend(r); }) }, t("sendPhotos"));
  const grid = h("div", { class: "gallery" }, photos.map((p) => {
    const card = h("button", { class: "ph", "data-testid": "photo-" + p.photo_id, "aria-pressed": "false", title: loc(p.alt), onclick: () => {
      if (sel.has(p.photo_id)) sel.delete(p.photo_id); else if (sel.size < m.photo_picker.max_select) sel.add(p.photo_id);
      card.setAttribute("aria-pressed", String(sel.has(p.photo_id))); btn.disabled = sel.size === 0;
    } }, h("img", { src: p.thumb_url, alt: loc(p.alt), loading: "lazy", width: 160, height: 120 }), h("span", { class: "cap" }, loc(p.alt)));
    return card;
  }));
  return h("div", {}, grid, h("div", { class: "row between" }, h("span", { class: "xs muted" }, t("sample") + " · " + t("maxPhotos")), btn));
}

// ---------------------------------------------------------------- quote form (quote_inputs)
function stepper(value, { min = 0, max = 100000, step = 1, testid, onChange }) {
  const inp = h("input", { class: "in num", type: "number", value, min, max, step, "data-testid": testid, inputmode: "decimal" });
  const clamp = (v) => Math.min(max, Math.max(min, v));
  inp.addEventListener("input", () => onChange(Number(inp.value)));
  const bump = (d) => { inp.value = String(clamp((Number(inp.value) || 0) + d)); onChange(Number(inp.value)); };
  return h("span", { class: "stepper" }, h("button", { type: "button", class: "stp", onclick: () => bump(-step), "aria-label": "-" }, "−"), inp, h("button", { type: "button", class: "stp", onclick: () => bump(step), "aria-label": "+" }, "+"));
}
// Ronda 6: some API labels already carry the unit ("מרחק (ק״מ)") — don't append it twice.
function fieldLabel(f) {
  const label = String(loc(f.label) ?? "");
  if (!f.unit) return label;
  const u = String(loc(f.unit) ?? "").trim();
  if (!u || label.includes("(" + u + ")") || label.trim().endsWith(u)) return label;
  return label + " (" + u + ")";
}
// Ronda 6: unit next to a quantity > 1 in plural (the API service unit_label is singular, e.g. "יחידה").
const UNIT_PLURAL = { "יחידה": "יחידות", "פריט": "פריטים", "חדר": "חדרים", "ארגז": "ארגזים", "מושב": "מושבים", "חלון": "חלונות", "item": "items", "unit": "units", "room": "rooms", "box": "boxes", "seat": "seats", "window": "windows" };
function unitForQty(u, qty) {
  const s = u === undefined || u === null ? "" : String(loc(u) ?? "");
  if (!(Number(qty) > 1)) return s;
  return UNIT_PLURAL[s.trim()] || s;
}
function segmented(options, value, testidBase, onChange) {
  const wrap = h("span", { class: "seg" });
  for (const o of options) {
    const b = h("button", { type: "button", class: "segb" + (o.value === value ? " on" : ""), "data-testid": testidBase + "-" + o.value, onclick: () => { wrap.querySelectorAll(".segb").forEach((x) => x.classList.remove("on")); b.classList.add("on"); onChange(o.value); } }, loc(o.label));
    wrap.append(b);
  }
  return wrap;
}
function quoteForm(m) {
  const schema = m.quote_form.schema, cfg = S.biz.config;
  const st = JSON.parse(JSON.stringify(m.quote_form.prefill || { lines: [], job: {} }));
  st.job = st.job || {};
  const hasCond = (schema.line_fields || []).some((f) => f.id === "condition");
  const condField = (schema.line_fields || []).find((f) => f.id === "condition");
  const live = h("div", { class: "live", "data-testid": "live-price" });
  const linesBox = h("div", { class: "lines" });
  let timer;
  const values = () => ({ lines: st.lines.map((l) => { const o = { service_id: l.service_id, quantity: Number(l.quantity) }; if (hasCond && l.condition) o.condition = l.condition; return o; }), job: st.job });
  const recalc = () => { clearTimeout(timer); timer = setTimeout(async () => {
    // client-side preview with the exact JS mirror of calculate_v2 (no preview endpoint in the day-1 backend)
    try { const b = calculateV2(cfg, values(), schema); live.replaceChildren(t("live") + " ", h("b", {}, b.total === null ? t("needsReview") : vatOn() ? moneyInt(applyVat(b.total, "vat_added", S.vatRate).total) + " (" + t("inclVatShort").replace("{rate}", vatPct(S.vatRate)) + ")" : money(b.total))); live.classList.remove("bad"); }
    catch (e) { live.textContent = (S.lang === "he" ? "בדקו את הנתונים" : "Check the inputs") + (e && e.field ? " (" + e.field + ")" : ""); live.classList.add("bad"); }
  }, 120); };
  const drawLines = () => {
    linesBox.replaceChildren(...[...st.lines.map((l, i) => {
      const svc = cfg.services.find((s) => s.id === l.service_id) || cfg.services[0];
      return h("div", { class: "line", "data-testid": "line-" + i },
        h("select", { class: "in", "data-testid": "line-" + i + "-service", "aria-label": t("service"), onchange: (e) => { l.service_id = e.target.value; drawLines(); recalc(); } },
          cfg.services.map((s) => h("option", { value: s.id, selected: s.id === l.service_id ? true : null }, loc(s.name)))),
        h("span", { class: "qty" }, stepper(l.quantity, { min: svc.min_quantity || 1, max: svc.max_quantity || 100000, step: 1, testid: "line-" + i + "-qty", onChange: (v) => { l.quantity = v; recalc(); } }), h("span", { class: "xs muted", "data-testid": "line-" + i + "-unit" }, unitForQty(svc.unit_label, l.quantity))),
        hasCond && !svc.manual_review ? segmented(condField.options, l.condition || condField.default, "line-" + i + "-cond", (v) => { l.condition = v; recalc(); }) : null,
        st.lines.length > 1 ? h("button", { type: "button", class: "btn ghost xs", onclick: () => { st.lines.splice(i, 1); drawLines(); recalc(); } }, t("remove")) : null);
    }), st.lines.length < (schema.max_lines || 5) ? h("button", { type: "button", class: "btn ghost sm", "data-testid": "add-line", onclick: () => { st.lines.push({ service_id: cfg.services[0].id, quantity: cfg.services[0].min_quantity || 1 }); drawLines(); recalc(); } }, t("addLine")) : null].filter(Boolean));
  };
  const jobBox = h("div", { class: "job" }, (schema.job_fields || []).map((f) => {
    let ctl;
    const v = st.job[f.id] !== undefined ? st.job[f.id] : f.default;
    if (f.type === "integer" || f.type === "number") ctl = stepper(v ?? 0, { min: f.min ?? 0, max: f.max ?? 100000, step: f.step || 1, testid: "job-" + f.id, onChange: (x) => { st.job[f.id] = x; recalc(); } });
    else if (f.type === "boolean") ctl = segmented([{ value: true, label: { he: t("yes"), en: t("yes") } }, { value: false, label: { he: t("no"), en: t("no") } }], v, "job-" + f.id, (x) => { st.job[f.id] = x; recalc(); });
    else if (f.type === "enum") ctl = segmented(f.options, v, "job-" + f.id, (x) => { st.job[f.id] = x; recalc(); });
    else if (f.type === "multi_enum") { st.job[f.id] = Array.isArray(v) ? [...v] : []; ctl = h("span", { class: "chips" }, f.options.map((o) => h("label", { class: "chip" }, h("input", { type: "checkbox", "data-testid": "job-" + f.id + "-" + o.value, checked: st.job[f.id].includes(o.value) ? true : null, onchange: (e) => { const a = st.job[f.id]; if (e.target.checked) a.push(o.value); else a.splice(a.indexOf(o.value), 1); recalc(); } }), loc(o.label)))); }
    return h("div", { class: "field" }, h("span", { class: "lbl" }, fieldLabel(f)), ctl);
  }));
  drawLines(); recalc();
  return h("div", { class: "qform", "data-testid": "quote-form" }, linesBox, jobBox, live,
    h("button", { class: "btn primary block", "data-testid": "quote-submit", onclick: () => act(async () => { const r = await client.send({ type: "quote_inputs", values: values() }); afterSend(r); }) }, t("getQuote")));
}

// ---------------------------------------------------------------- quote card
// 1.13.1: lines[].condition_label comes localized from the API. Show it as-is; if the line has no condition_label
// (API 1.13.0), fall back to the local translation of the enum, and show nothing when there is no condition.
function condText(l) {
  if (typeof l.condition_label === "string" && l.condition_label.trim()) return l.condition_label;
  if (!l.condition || l.condition === "standard") return "";
  const k = "cond_" + l.condition, v = t(k);
  return v === k ? "" : v;
}
// 1.13.1: appointment status / reminder type / reminder state in the owner list, translated (never the raw enum).
function enumText(prefix, v) {
  if (!v) return "";
  const k = prefix + v, s = t(k);
  return s === k ? "" : s;
}
// Readable date + time in Asia/Jerusalem (never a raw ISO string).
function whenText(isoStr) {
  const ms = Date.parse(isoStr);
  if (!Number.isFinite(ms)) return "";
  return dayLabel(dateStr(ms), S.lang) + " · " + timeLabel(ms);
}
function vatMsgText(m) {
  const v = m.quote ? quoteVat(m.quote, S.vatMode, S.vatRate) : null;
  if (!v || v.vat_mode !== "vat_added" || !m.text) return m.text;
  const pct = vatPct(v.vat_rate);
  return m.text.replace("עוסק פטור · ללא מע״מ", "כולל מע״מ " + pct + "%").replace("VAT-exempt dealer · no VAT", "incl. " + pct + "% VAT");
}
function quoteCard(q) {
  if (!q) return null;
  const b = q.breakdown;
  const rows = [];
  for (const l of b.lines) rows.push(h("tr", {}, h("td", {}, loc(l.name) + " × " + l.quantity + (() => { const svc = (S.biz && S.biz.config.services || []).find((s) => s.id === l.service_id); const u = l.unit_label || (svc && svc.unit_label); return u ? " " + loc(u) : ""; })() + (condText(l) ? " · " + condText(l) : "")), h("td", {}, l.manual_review ? t("needsReview") : money(l.line_total))));
  if (b.surcharges.length || b.extras.length || b.minimum_adjustment) rows.push(h("tr", { class: "sub" }, h("td", {}, t("subtotal")), h("td", {}, money(b.subtotal))));
  for (const s of b.surcharges) rows.push(h("tr", {}, h("td", {}, loc(s.name), s.basis ? h("span", { class: "xs muted" }, " (" + s.basis + ")") : null), h("td", {}, "+" + money(s.amount))));
  for (const e of b.extras) rows.push(h("tr", {}, h("td", {}, loc(e.name)), h("td", {}, "+" + money(e.amount))));
  if (b.minimum_adjustment) rows.push(h("tr", {}, h("td", {}, t("minimum") + " (" + money(b.minimum_charge) + ")"), h("td", {}, "+" + money(b.minimum_adjustment))));
  const finalShown = q.final_amount ?? b.total;
  const edited = q.final_amount !== null && q.final_amount !== undefined && q.final_amount !== b.total;
  const vq = quoteVat(q, S.vatMode, S.vatRate);
  const apiHasVatRows = (b.lines || []).some((l) => l && (l.kind === "vat" || l.type === "vat")) || b.vat_lines_rendered === true;
  if (vq && vq.vat_mode === "vat_added" && finalShown !== null && !apiHasVatRows) {
    const pct = vatPct(vq.vat_rate);
    return h("div", { class: "qcard vat-added", "data-testid": "quote-card" },
      h("div", { class: "row between" }, h("strong", {}, "#" + q.quote_id.slice(-6)), h("span", { class: "chip st-" + q.status, "data-testid": "quote-status" }, t("st_" + q.status))),
      h("table", { class: "bd" }, h("tbody", {}, rows)),
      h("div", { class: "row between", "data-testid": "vat-before" }, h("span", {}, t("beforeVat")), h("span", {}, money(vq.subtotal_before_vat))),
      h("div", { class: "row between", "data-testid": "vat-amount" }, h("span", {}, t("vatLine").replace("{rate}", pct)), h("span", {}, "+" + moneyInt(vq.vat_amount))),
      h("div", { class: "row between total", "data-testid": "vat-total" }, h("span", {}, t("inclVat")), h("b", { "data-testid": "quote-total" }, moneyInt(vq.total))),
      h("p", { class: "vat", "data-testid": "vat-label" }, t("inclVatShort").replace("{rate}", pct)));
  }
  return h("div", { class: "qcard", "data-testid": "quote-card" },
    h("div", { class: "row between" }, h("strong", {}, "#" + q.quote_id.slice(-6)), h("span", { class: "chip st-" + q.status, "data-testid": "quote-status" }, t("st_" + q.status))),
    h("table", { class: "bd" }, h("tbody", {}, rows)),
    edited ? h("div", { class: "row between strike" }, h("span", {}, t("total")), h("s", {}, money(b.total))) : null,
    h("div", { class: "row between total" }, h("span", {}, edited || ["approved", "overridden", "accepted"].includes(q.status) ? t("final") : t("total")), h("b", { "data-testid": "quote-total" }, finalShown === null ? t("needsReview") : money(finalShown))),
    b.manual_review.required && q.final_amount === null ? h("p", { class: "xs warn" }, t("manual")) : null,
    h("p", { class: "vat", "data-testid": "vat-label" }, loc(b.vat.label)));
}

// ---------------------------------------------------------------- sending
function afterSend(r) {
  if (!r) return;
  S.pollUntil = clock.now() + 90000;
  for (const m of r.messages || []) if (!S.msgs.some((x) => x.seq === m.seq)) S.msgs.push(m);
  if (r.last_seq) S.lastSeq = Math.max(S.lastSeq, r.last_seq);
  if (r.quota) S.quota = r.quota;
  fireEvents(r.events);
  renderChat(); renderQuota();
  refreshOwner().catch(handleErr);
  if ((r.messages || []).some((m) => m.kind === "quote_card" && m.quote && m.quote.status === "pending_review")) { const d = $("#owner-dot"); if (d && S.tab !== "owner") d.classList.add("on"); }
}
function sendText() {
  const inp = $("#chat-input"); const txt = inp.value.trim(); if (!txt) return;
  act(async () => { const r = await client.send({ type: "text", text: txt }); inp.value = ""; afterSend(r); });
}
function sendPayload(type, id) { act(async () => afterSend(await client.send({ type, payload_id: id }))); }
function sendSlot(id) { act(async () => afterSend(await client.send({ type: "slot_select", slot_id: id }))); }
function missedCall(sc) {
  S.pollUntil = clock.now() + 90000;
  act(async () => { const r = await client.missedCall(sc); fireEvents(r.events); S.quota = r.quota || S.quota; await syncChat(); await refreshOwner(); setTab("customer"); });
}
function fireNext() {
  const next = S.reminders.find((x) => x.state === "scheduled");
  if (!next) return toast(S.lang === "he" ? "קבעו תור קודם, ואז אפשר לשלוח תזכורת." : "Book an appointment first, then send a reminder.", "info");
  fireReminder(next.reminder_id);
}
function fireReminder(rid) { act(async () => { const r = await client.fire(rid); fireEvents(r.events); await syncChat(); await refreshOwner(); }); }

// ---------------------------------------------------------------- owner CRM
function renderOwner() {
  const box = $("#owner"); if (!box) return;
  const b = S.biz.config;
  const leadsCard = h("div", { class: "card" }, h("h3", {}, t("leads") + " ", h("span", { class: "xs muted" }, t("ownerSub"))),
    S.leads.length ? S.leads.map(leadView) : h("p", { class: "muted", "data-testid": "no-leads" }, t("noLeads")));
  const aptCard = b.modules.booking ? h("div", { class: "card" }, h("h3", {}, t("apts")),
    S.apts.length ? h("ul", { class: "apts" }, S.apts.map((a) => h("li", { "data-testid": "apt-item", class: "st-" + a.status }, ["📅 " + whenText(a.starts_at), loc(a.service), enumText("as_", a.status)].filter(Boolean).join(" · ")))) : h("p", { class: "muted" }, t("noApts")),
    S.reminders.length ? [h("h4", {}, t("reminders")), h("ul", { class: "rems" }, S.reminders.map((r) => h("li", { "data-testid": "rem-" + r.reminder_type },
      h("div", { class: "row between" }, h("strong", {}, [enumText("rt_", r.reminder_type), whenText(r.due_at)].filter(Boolean).join(" · ")), h("span", { class: "chip" }, r.state === "fired" ? t("fired") : r.state === "scheduled" ? t("scheduled") : enumText("rs_", r.state))),
      h("p", { class: "xs" }, loc(r.rendered_text)),
      r.state === "scheduled" ? h("button", { class: "btn ghost sm", "data-testid": "fire-" + r.reminder_type, onclick: () => fireReminder(r.reminder_id) }, t("fireNow")) : null)))] : null) : null;
  const vatCard = h("div", { class: "card vat-settings", "data-testid": "vat-settings" },
    h("h3", {}, t("vatSetting")),
    h("div", { class: "seg", role: "group", "aria-label": t("vatSetting") },
      h("button", { type: "button", class: "segb" + (S.vatMode === "exempt" ? " on" : ""), "data-testid": "vat-exempt", "aria-pressed": String(S.vatMode === "exempt"), onclick: () => setVatMode("exempt") }, t("vatExempt")),
      h("button", { type: "button", class: "segb" + (S.vatMode === "vat_added" ? " on" : ""), "data-testid": "vat-added", "aria-pressed": String(S.vatMode === "vat_added"), onclick: () => setVatMode("vat_added") }, t("vatAdded").replace("{rate}", vatPct(S.vatRate)))),
    h("p", { class: "xs muted" }, t("vatSettingHint")));
  box.replaceChildren(...[vatCard, leadsCard, aptCard].filter(Boolean));
}
// Ronda 5: owner toggles VAT. PATCH /sessions/{id}/settings {vat_mode}; if the backend does not support it yet, the local mirror is used.
function setVatMode(mode) {
  if (mode === S.vatMode) return;
  act(async () => {
    const r = await client.patchSettings({ vat_mode: mode });
    S.vatMode = r && (r.vat_mode === "vat_added" || r.vat_mode === "exempt") ? r.vat_mode : mode;
    if (r && typeof r.vat_rate === "number") S.vatRate = r.vat_rate > 0 && r.vat_rate < 1 ? r.vat_rate * 100 : r.vat_rate;
    S.vatLocal = !r; // backend without settings: snapshot new quotes locally
    // 1.13.2: the API records vat_mode_change itself and returns it in events[]; only send it from the front if it did not.
    if (!(r && Array.isArray(r.events) && r.events.some((e) => (e && (e.type || e.name)) === "vat_mode_change"))) TEL.vatModeChange(S.vatMode);
    await syncChat();
    await refreshOwner();
    renderHeader();
    // Re-render only quote-card messages (each keeps its own snapshot); the open quote form keeps the customer's inputs.
    const chat = $("#chat");
    if (chat) for (const m of S.msgs) {
      if (m.kind !== "quote_card") continue;
      const node = chat.querySelector('[data-seq="' + m.seq + '"]');
      if (node) node.replaceWith(renderMsg(m));
    }
    const f = [...document.querySelectorAll(".qform")].pop();
    const inp = f && f.querySelector("input"); if (inp) inp.dispatchEvent(new Event("input"));
  });
}
function leadView(l) {
  // Ronda 6: show all quotes of the lead, newest first, whatever order the API returns them in.
  const quotes = [...(l.quotes || [])].sort((x, y) => (Date.parse(y.created_at) || 0) - (Date.parse(x.created_at) || 0));
  const kids = leadHead(l);
  for (const q of quotes) kids.push(...ownerQuoteBlock(q));
  return h("div", { class: "lead", "data-testid": "lead-item" }, kids);
}
function leadHead(l) {
  const kids = [h("div", { class: "row between" }, h("strong", {}, "👤 " + l.label), h("span", { class: "chip ls-" + l.status, "data-testid": "lead-status" }, t("ls_" + l.status)))];
  if (l.photo_ids && l.photo_ids.length) kids.push(h("div", { class: "thumbs" }, h("span", { class: "xs muted" }, t("photosFrom") + ":"), l.photo_ids.map((id) => { const p = (S.biz.photos || []).find((x) => x.photo_id === id); return p ? h("img", { src: p.thumb_url, alt: loc(p.alt), width: 56, height: 42 }) : null; })));
  if (l.appointment) kids.push(h("p", { class: "xs" }, "📅 " + whenText(l.appointment.starts_at)));
  return kids;
}
function ownerQuoteBlock(q) {
  const kids = [];
  if (q) {
    kids.push(quoteCard(q));
    if (["pending_review", "sent"].includes(q.status)) {
      const ed = S.ownerEdit[q.quote_id] || {};
      const price = h("input", { class: "in num", type: "number", min: 1, max: 1000000, step: 1, "data-testid": "owner-price", value: ed.price ?? (q.final_amount ?? q.breakdown.total ?? "") });
      const notes = h("input", { class: "in", "data-testid": "owner-notes", maxlength: 500, placeholder: t("notes"), value: ed.notes ?? q.owner_notes ?? "" });
      price.addEventListener("input", () => { S.ownerEdit[q.quote_id] = { ...(S.ownerEdit[q.quote_id] || {}), price: price.value }; });
      notes.addEventListener("input", () => { S.ownerEdit[q.quote_id] = { ...(S.ownerEdit[q.quote_id] || {}), notes: notes.value }; });
      const patch = async () => {
        const body = {};
        const pv = price.value === "" ? null : Number(price.value);
        if (pv !== null && pv !== (q.final_amount ?? q.breakdown.total)) body.final_amount = pv;
        if (notes.value !== (q.owner_notes || "")) body.owner_notes = notes.value;
        if (Object.keys(body).length) await client.patchQuote(q.quote_id, body);
      };
      kids.push(h("div", { class: "owner-edit" },
        h("label", {}, t("editPrice"), price), h("label", {}, t("notes"), notes),
        h("div", { class: "row" },
          h("button", { class: "btn ghost sm", "data-testid": "owner-save", onclick: () => act(async () => { await patch(); delete S.ownerEdit[q.quote_id]; toast(t("saved"), "ok"); await refreshOwner(); }) }, t("save")),
          h("button", { class: "btn primary sm", "data-testid": "owner-approve", onclick: () => act(async () => { await patch(); const r = await client.approve(q.quote_id); delete S.ownerEdit[q.quote_id]; fireEvents(r.events); await syncChat(); await refreshOwner(); }) }, t("approve")),
          h("button", { class: "btn ghost sm danger", "data-testid": "owner-reject", onclick: () => act(async () => { await client.reject(q.quote_id, notes.value || undefined); await syncChat(); await refreshOwner(); }) }, t("reject")))));
    }
  }
  return kids;
}

// ---------------------------------------------------------------- completion / convert / expiry
function renderFeedbackLater() { setTimeout(renderFeedback, 0); }
function renderCompleteBanner() {
  const c = $("#complete"); if (!c) return;
  renderFeedbackLater();
  c.replaceChildren(h("div", { class: "banner", "data-testid": "complete-banner" }, h("span", {}, t("complete")), h("button", { class: "btn primary", onclick: () => openLeads("complete_banner") }, t("leadTitle"))));
}
function openConvert(location) {
  if (!client.id || S.expired) { const u = new URL(CFG.SIGNUP_URL); u.searchParams.set("lang", S.lang); u.searchParams.set("utm_source", "clarvix.net"); u.searchParams.set("utm_medium", "demo"); u.searchParams.set("utm_campaign", "demo_" + ((S.biz && S.biz.preset_id) || "none")); u.searchParams.set("utm_content", location); trackMapped("cta_trial_click", { location, language: S.lang }); window.__lastSignupUrl = u.href; window.location.assign(u.href); return; }
  const consent = h("input", { type: "checkbox", "data-testid": "consent" });
  const dlg = h("dialog", { class: "dlg", "data-testid": "convert-dialog" },
    h("h3", {}, t("cvTitle")),
    h("label", { class: "chk" }, consent, h("span", {}, t("cvConsent"), " ", h("a", { href: CFG.PRIVACY_URL, target: "_blank", rel: "noopener" }, t("privacy")))),
    h("div", { class: "row end" }, h("button", { class: "btn ghost", onclick: () => dlg.close() }, t("cancel")),
      h("button", { class: "btn primary", "data-testid": "convert-go", onclick: () => act(async () => {
        if (!consent.checked) return toast(t("consentRequired"), "info");
        const r = await client.convert({ consent_retain_config: true, lang: S.lang, location });
        fireEvents(r.events);
        window.__lastSignupUrl = r.signup_url;
        dlg.close();
        window.location.assign(r.signup_url);
      }) }, t("cvGo"))));
  dlg.addEventListener("close", () => dlg.remove());
  document.body.append(dlg); dlg.showModal();
}
function showExpired() {
  S.expired = true;
  S.pollUntil = 0;
  if (client.session) client.session = null; // no further session calls (polling, countdown check)
  try { TEL.stop(); } catch { /* telemetry may not be initialised yet */ }
  if ($("#expired")) return;
  const ov = h("div", { class: "overlay", id: "expired", "data-testid": "expired" }, h("div", { class: "card" },
    h("h2", {}, t("expired")), h("p", {}, t("expiredDesc")),
    h("div", { class: "row center" },
      h("button", { class: "btn primary", onclick: () => openLeads("expired") }, t("leadTitle")),
      h("button", { class: "btn ghost", "data-testid": "new-demo", onclick: () => { ov.remove(); S.view = "pick"; S.biz = null; S.msgs = []; S.expired = false; S.expiryChecked = false; client.session = null; render(); } }, t("newDemo")))));
  document.body.append(ov);
  ov.querySelector(".card").append(feedbackBox());
}

// ---------------------------------------------------------------- polling (HttpAdapter): chat updates every 2.5 s, only while waiting
setInterval(() => {
  if (client.kind !== "http" || S.view !== "demo" || S.expired || S.busy || document.hidden || !client.id || !(S.pollUntil > clock.now())) return;
  syncChat().catch((e) => { if (sessionGone(e)) showExpired(); /* other polling errors stay silent */ });
}, 2500);


// ---------------------------------------------------------------- 1.13.0: events, feedback, leads form
const TEL = createTelemetry({ base: BASE, adapter: client.a, getSessionId: () => client.id, getModule: (preset) => (S.biz && S.biz.config) ? moduleOf(S.biz.config) : (preset && PRESETS[preset] ? moduleOf(PRESETS[preset].business) : "none") });
window.__demoTelemetry = TEL;
const _track = track;
// every GA4 event is mirrored to POST /events when it has a 1.13.0 counterpart (fire-and-forget)
function trackMapped(name, params, key) { _track(name, params, key); TEL.fromGa4(name, params || {}); }

const FB = { done: false, choice: null };
function feedbackBox() {
  const box = h("div", { class: "fb", "data-testid": "feedback" });
  if (FB.done) { box.append(h("p", { class: "fb-thanks", role: "status", "data-testid": "feedback-thanks" }, t("fbThanks"))); return box; }
  const comment = h("textarea", { class: "in fb-comment", maxlength: 280, rows: 2, "data-testid": "feedback-comment", placeholder: t("fbComment"), "aria-label": t("fbComment") });
  const send = () => { TEL.feedback(FB.choice, comment.value.trim()); FB.done = true; renderFeedback(); };
  const opts = h("div", { class: "fb-opts", role: "group", "aria-label": t("fbAsk") },
    ["yes", "maybe", "no"].map((v) => h("button", { type: "button", class: "btn ghost sm fb-opt" + (FB.choice === v ? " on" : ""), "aria-pressed": FB.choice === v ? "true" : "false", "data-testid": "feedback-" + v,
      onclick: () => { FB.choice = v; renderFeedback(); } }, t("fb_" + v))));
  box.append(h("span", { class: "fb-ask" }, t("fbAsk")), opts);
  if (FB.choice) box.append(h("div", { class: "fb-more" }, comment, h("button", { type: "button", class: "btn primary sm", "data-testid": "feedback-send", onclick: send }, t("fbSend"))));
  return box;
}
function renderFeedback() {
  const c = $("#complete"); if (!c) return;
  const old = c.querySelector('[data-testid="feedback"]'); if (old) old.remove();
  if (S.completed || S.expired) c.append(feedbackBox());
}

// Leads form Turnstile: its own widget, rendered when the dialog opens, so the token is fresh and single-use.
const LTS = { id: null, token: null, waiters: [], failed: false };
function leadTsReset() { LTS.token = null; LTS.failed = false; if (LTS.id != null && window.turnstile) { try { window.turnstile.reset(LTS.id); } catch { /* gone */ } } }
async function leadTsRender() {
  LTS.id = null; LTS.token = null; LTS.failed = false; LTS.waiters = [];
  try { await tsInit(); } catch { /* script may still load below */ }
  if (!window.turnstile || !TS.key) { LTS.failed = true; return; }
  LTS.id = window.turnstile.render("#lead-ts", {
    sitekey: TS.key, language: S.lang, action: "demo_lead", theme: "light", "refresh-expired": "auto",
    callback: (tok) => { LTS.failed = false; const w = LTS.waiters.shift(); if (w) w.res(tok); else LTS.token = tok; },
    "error-callback": () => { LTS.failed = true; for (const w of LTS.waiters.splice(0)) w.rej(new Error("ts")); return true; },
    "expired-callback": () => { LTS.token = null; },
  });
}
function leadTsToken() {
  if (LTS.token) { const x = LTS.token; LTS.token = null; return Promise.resolve(x); }
  if (LTS.failed || LTS.id == null) return Promise.reject(new Error("ts"));
  return new Promise((res, rej) => { LTS.waiters.push({ res, rej }); setTimeout(() => rej(new Error("ts_timeout")), 60000); });
}

function openLeads(loc) {
  trackMapped("cta_trial_click", { location: loc, language: S.lang });
  const fld = (id, label, input) => h("label", { class: "lf-field", for: "lf-" + id }, h("span", {}, label), input, h("small", { class: "lf-err", id: "lf-err-" + id, "data-testid": "lead-err-" + id, role: "alert" }));
  const name = h("input", { id: "lf-name", class: "in", "data-testid": "lead-name", maxlength: 80, autocomplete: "name" });
  const btype = h("select", { id: "lf-btype", class: "in", "data-testid": "lead-btype" }, h("option", { value: "" }, t("leadChoose")),
    PRESET_ORDER.map((id) => h("option", { value: id }, PRESETS[id].name[S.lang] || PRESETS[id].name.he)), h("option", { value: "other" }, t("leadOther")));
  const bother = h("input", { id: "lf-bother", class: "in", "data-testid": "lead-bother", maxlength: 60, placeholder: t("leadOtherPh") });
  const otherWrap = h("div", { class: "lf-other hidden" }, bother);
  btype.addEventListener("change", () => otherWrap.classList.toggle("hidden", btype.value !== "other"));
  const phone = h("input", { id: "lf-phone", class: "in", type: "tel", inputmode: "tel", dir: "ltr", "data-testid": "lead-phone", maxlength: 20, autocomplete: "tel", placeholder: "050-123-4567" });
  const interest = h("select", { id: "lf-interest", class: "in", "data-testid": "lead-interest" },
    h("option", { value: "" }, t("leadChoose")), h("option", { value: "quote" }, t("leadQuote")), h("option", { value: "reception" }, t("leadReception")), h("option", { value: "both" }, t("leadBoth")));
  const consent = h("input", { id: "lf-consent", type: "checkbox", "data-testid": "lead-consent" });
  const msg = h("div", { class: "lf-msg", "data-testid": "lead-msg", role: "alert" });
  const submit = h("button", { type: "submit", class: "btn primary", "data-testid": "lead-submit" }, t("leadSend"));
  const setErr = (id, txt) => { const e = $("#lf-err-" + id); if (e) e.textContent = txt || ""; };
  const form = h("form", { class: "lf", novalidate: true, "data-testid": "lead-form" },
    fld("name", t("leadName"), name),
    fld("btype", t("leadBtype"), btype), otherWrap,
    fld("phone", t("leadPhone"), phone),
    fld("interest", t("leadInterest"), interest),
    h("div", { class: "lf-consent" }, h("label", { class: "chk" }, consent, h("span", {}, t("leadConsent"), " ", h("a", { href: CFG.PRIVACY_URL, target: "_blank", rel: "noopener", "data-testid": "lead-privacy" }, t("privacy")))),
      h("small", { class: "lf-err", id: "lf-err-consent", "data-testid": "lead-err-consent", role: "alert" })),
    h("div", { id: "lead-ts", class: "lead-ts", "data-testid": "lead-turnstile" }),
    msg,
    h("div", { class: "row end" },
      h("button", { type: "button", class: "btn ghost", "data-testid": "lead-secondary", onclick: () => { dlg.close(); openConvert(loc + "_signup"); } }, t("leadSecondary")),
      submit));
  const dlg = h("dialog", { class: "dlg lead-dlg", "data-testid": "lead-dialog", "aria-labelledby": "lf-title" },
    h("div", { class: "lf-head" }, h("h3", { id: "lf-title" }, t("leadTitle")), h("button", { type: "button", class: "btn ghost sm", "data-testid": "lead-close", "aria-label": t("close"), onclick: () => dlg.close() }, "✕")),
    h("p", { class: "muted" }, t("leadSub")), form);
  let busy = false;
  form.addEventListener("submit", async (e) => {
    e.preventDefault();
    if (busy) return;
    ["name", "btype", "phone", "interest", "consent"].forEach((k) => setErr(k, "")); msg.textContent = "";
    let ok = true;
    const nm = name.value.trim();
    if (nm.length < 2) { setErr("name", t("leadErrName")); ok = false; }
    let bt = btype.value;
    if (!bt) { setErr("btype", t("leadErrBtype")); ok = false; }
    else if (bt === "other") { bt = bother.value.trim(); if (bt.length < 2) { setErr("btype", t("leadErrOther")); ok = false; } }
    else bt = (PRESETS[bt].name[S.lang] || PRESETS[bt].name.he);
    const ph = normalizeIsraeliPhone(phone.value);
    if (!ph) { setErr("phone", t("leadErrPhone")); ok = false; }
    if (!interest.value) { setErr("interest", t("leadErrInterest")); ok = false; }
    if (!consent.checked) { setErr("consent", t("leadErrConsent")); ok = false; }
    if (!ok) return;
    busy = true; submit.disabled = true;
    try {
      let tok;
      try { tok = await leadTsToken(); } catch { msg.textContent = t("tsFailed"); leadTsReset(); return; }
      try {
        await TEL.lead({ name: nm, business_type: bt, whatsapp_phone: ph, module_interest: interest.value, consent: true, turnstile_token: tok });
      } catch (err) {
        leadTsReset(); // token consumed: get a fresh one for the retry
        msg.textContent = err && err.code === "TURNSTILE_FAILED" ? t("tsFailed") : err && err.code === "VALIDATION_ERROR" ? t("leadErrGeneric") : t("leadErrApi");
        return;
      }
      leadTsReset();
      dlg.replaceChildren(h("div", { class: "lf-success", "data-testid": "lead-success", role: "status" }, h("h3", {}, t("leadOkTitle")), h("p", {}, t("leadOkText")),
        h("div", { class: "row end" }, h("button", { type: "button", class: "btn primary", "data-testid": "lead-done", onclick: () => dlg.close() }, t("close")))));
    } finally { busy = false; submit.disabled = false; }
  });
  dlg.addEventListener("close", () => { if (LTS.id != null && window.turnstile) { try { window.turnstile.remove(LTS.id); } catch { /* gone */ } } LTS.id = null; dlg.remove(); });
  document.body.append(dlg); dlg.showModal();
  leadTsRender();
}

// ---------------------------------------------------------------- boot
initAnalytics();
applyLang();
render();
ensureTsWrap();
if (BASE === "mock" && qs.get("ts_fail")) client.a.failTurnstile = Number(qs.get("ts_fail")) || 1; // test hook
tsInit().catch(() => {}); // eager: token is usually ready before the first click
trackMapped("demo_step", { step_name: "view", step_index: 0, language: S.lang });

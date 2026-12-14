// MockAdapter: in-browser implementation of the MUST endpoints of DEMO_API.md (v1), with the backend decisions of 2026-12-14:
// 10 customer messages/session, 1 session per IP every 30 min, 300 sessions/day, TTL 30 min with purge.
// Same deterministic pricing (pricing.js = calculate_v2). No AI: unmatched free text degrades to the menu (like the real backend without AI).
import { calculateV2, PricingError, applyVat, normalizeVatMode, DEFAULT_VAT_RATE } from "./pricing.js?v=1.13.3";
import { PRESETS, PRESET_ORDER, GENERIC_QUOTE_INPUTS } from "./presets.js?v=1.13.3";
import { iso, dateStr, addDays, dowOf, DOW_KEYS, hm, localToMs, parts, dayLabel, timeLabel, hoursText } from "./time.js?v=1.13.3";

export class ApiError extends Error {
  constructor(status, body) {
    super(body.error.code);
    this.status = status;
    Object.assign(this, body.error);
  }
}
const MSG = {
  VALIDATION_ERROR: ["הנתונים אינם תקינים.", "Some data is invalid."],
  UNAUTHORIZED: ["אין הרשאה לסשן הזה.", "Not authorized for this session."],
  NOT_FOUND: ["לא נמצא.", "Not found."],
  CONFLICT: ["הפעולה לא אפשרית במצב הנוכחי.", "This action isn't possible right now."],
  MODULE_DISABLED: ["המודול הזה לא פעיל בעסק.", "This module is disabled for this business."],
  SESSION_EXPIRED: ["הדמו הסתיים (30 דקות). אפשר להתחיל דמו חדש.", "The demo ended (30 minutes). You can start a new one."],
  QUOTA_EXCEEDED: ["הגעתם למגבלת הדמו.", "You reached the demo limit."],
  RATE_LIMITED: ["יותר מדי בקשות. נסו שוב בעוד רגע.", "Too many requests. Try again shortly."],
  DAILY_CAP_REACHED: ["הדמו מלא להיום. נסו מחר או דברו איתנו בוואטסאפ.", "The demo is full today. Try tomorrow or message us on WhatsApp."],
  TURNSTILE_FAILED: ["בדיקת האבטחה לא עברה. נסו שוב.", "The security check didn't pass. Please try again."],
};
const L = (he, en) => ({ he, en });
const rnd = (n) => { const a = new Uint8Array(n); crypto.getRandomValues(a); return Array.from(a, (b) => b.toString(16).padStart(2, "0")).join(""); };
const clone = (o) => JSON.parse(JSON.stringify(o));
export const MOCK_LIMITS = { ttl_seconds: 1800, runs: 3, free_text_messages: 10, interactions: 10, photos_selected: 3, quotes: 3, missed_calls: 2, bookings: 3,
  ip_session_interval_seconds: 1800, daily_sessions: 300 };
const PII = [/\+?\d[\d\s-]{7,}\d/g, /[\w.+-]+@[\w-]+\.[\w.]+/g];
const DENY = /cctv|security\s*camera|surveillance|מצלמות?\s*אבטחה|מצלמ/i;

export class MockAdapter {
  constructor({ clock, samplesBase = "samples/", storage = globalThis.localStorage, latencyMs = 120 } = {}) {
    this.kind = "mock";
    this.clock = clock || { now: () => Date.now() };
    this.samplesBase = samplesBase;
    this.storage = storage;
    this.latency = latencyMs;
    this.lang = "he";
    this.s = null; // server-side state of the one session
    this.manifest = null;
  }
  setLang(l) { this.lang = l === "en" ? "en" : "he"; }
  now() { return this.clock.now(); }
  _err(status, code, details, retry_after = null) {
    const [he, en] = MSG[code] || ["שגיאה", "Error"];
    const body = { error: { code, message_he: he, message_en: en, retry_after, request_id: "req_" + rnd(6), details: details || [] } };
    if (this.s && code === "QUOTA_EXCEEDED") body.error.quota = this._quota();
    throw new ApiError(status, body);
  }
  async _wait() { if (this.latency) await new Promise((r) => setTimeout(r, this.latency)); }
  async _photos() {
    if (!this.manifest) {
      const r = await fetch(this.samplesBase + "manifest.json");
      this.manifest = await r.json();
    }
    return this.manifest;
  }
  _photoOut(p) { return { photo_id: p.photo_id, url: new URL(this.samplesBase + p.file, location.href).href, thumb_url: new URL(this.samplesBase + p.thumb, location.href).href, alt: p.alt, analysis: p.analysis }; }

  // ---------------- meta / presets (public)
  async getStatus() {
    await this._wait();
    const day = this._daily();
    return { open: day.n < MOCK_LIMITS.daily_sessions, reason: day.n < MOCK_LIMITS.daily_sessions ? null : "daily_cap", turnstile_site_key: "1x00000000000000000000AA", ttl_seconds: 1800, ai_enabled: false, api_version: "v1" };
  }
  async listPresets() {
    await this._wait();
    return { presets: PRESET_ORDER.map((id) => { const p = PRESETS[id]; return { id, name: p.name, tagline: p.tagline, modules: p.business.modules, has_photos: p.has_photos, example_business_name: p.business.name }; }) };
  }
  async getPreset(id) {
    await this._wait();
    const p = PRESETS[id];
    if (!p) this._err(404, "NOT_FOUND", [{ field: "preset_id", reason: "unknown" }]);
    return clone({ id, name: p.name, business: p.business, quote_inputs: p.quote_inputs, bot_questions: p.bot_questions });
  }
  async listPresetPhotos(id) {
    if (!PRESETS[id]) this._err(404, "NOT_FOUND");
    const m = await this._photos();
    return { photos: (m.presets[id] || []).slice(0, 3).map((p) => this._photoOut(p)) };
  }

  // ---------------- limits
  _daily() {
    const key = "clarvix-demo-mock-daily", today = dateStr(this.now());
    let d = null;
    try { d = JSON.parse(this.storage.getItem(key) || "null"); } catch { d = null; }
    if (!d || d.day !== today) d = { day: today, n: 0 };
    return d;
  }
  _quota() {
    const s = this.s, c = (k) => ({ limit: s.limits[k], used: s.used[k], remaining: Math.max(0, s.limits[k] - s.used[k]) });
    return { expires_at: iso(s.expires), seconds_left: Math.max(0, Math.round((s.expires - this.now()) / 1000)),
      runs: c("runs"), free_text_messages: c("free_text_messages"), interactions: c("interactions"), photos_selected: c("photos_selected"),
      quotes: c("quotes"), missed_calls: c("missed_calls"), bookings: c("bookings") };
  }
  _use(k, n = 1) {
    if (this.s.used[k] + n > this.s.limits[k]) this._err(429, "QUOTA_EXCEEDED", [{ field: k, reason: "session_counter" }]);
    this.s.used[k] += n;
  }
  _check(sessionId) {
    if (!this.s || (sessionId && sessionId !== this.s.session_id)) this._err(401, "UNAUTHORIZED");
    if (this.now() >= this.s.expires) { this._purge(); this._err(410, "SESSION_EXPIRED"); }
  }
  _purge() { this.s = null; } // TTL purge: everything of the sandbox disappears

  // ---------------- session
  async createSession({ turnstile_token, lang = "he", preset_id, source } = {}) {
    await this._wait();
    const day = this._daily();
    if (day.n >= MOCK_LIMITS.daily_sessions) this._err(503, "DAILY_CAP_REACHED", [], 3600);
    const ipKey = "clarvix-demo-mock-ip";
    const last = Number(this.storage.getItem(ipKey) || 0);
    const wait = Math.ceil((last + MOCK_LIMITS.ip_session_interval_seconds * 1000 - this.now()) / 1000);
    if (last && wait > 0) this._err(429, "QUOTA_EXCEEDED", [{ field: "ip", reason: "ip_session_interval" }], wait);
    // Turnstile is required (fail-closed), like the real backend. "fail" or failTurnstile>0 simulate a siteverify rejection.
    this.lastTurnstileToken = turnstile_token || null;
    if (!turnstile_token || turnstile_token === "fail" || (this.failTurnstile > 0 && this.failTurnstile--)) this._err(403, "TURNSTILE_FAILED");
    this.setLang(lang);
    const created = this.now();
    this.s = { session_id: "ds_" + rnd(8), token: "dsk_mock_" + rnd(16), created, expires: created + MOCK_LIMITS.ttl_seconds * 1000, lang: this.lang,
      limits: { ...MOCK_LIMITS }, used: { runs: 1, free_text_messages: 0, interactions: 0, photos_selected: 0, quotes: 0, missed_calls: 0, bookings: 0 },
      preset_id: null, business: null, quote_inputs: null, utm: source || {}, run: null };
    this._newRun(1);
    day.n++;
    this.storage.setItem("clarvix-demo-mock-daily", JSON.stringify(day));
    this.storage.setItem(ipKey, String(created));
    const out = { ...this._sessionOut(), token: this.s.token, token_type: "Bearer", events: [{ name: "demo_start", params: { preset: preset_id || "none", language: this.lang } }] };
    if (preset_id) await this.putBusiness(this.s.session_id, { preset_id }, true);
    out.preset_id = this.s.preset_id;
    return out;
  }
  _newRun(index) {
    this.s.run = { index, state: this.s.business ? "active" : "configuring", seq: this.s.run ? this.s.run.seq : 0, messages: [], quotes: [], appointments: [], reminders: [], missed: [],
      photos: new Set(), lead: null, ctx: {}, customerMsgs: 0 };
  }
  _sessionOut() {
    const s = this.s;
    return { session_id: s.session_id, created_at: iso(s.created), expires_at: iso(s.expires), lang: s.lang, preset_id: s.preset_id, run: { index: s.run.index, state: s.run.state }, quota: this._quota() };
  }
  async getSession(id) { await this._wait(); this._check(id); return this._sessionOut(); }
  async deleteSession(id) { await this._wait(); this._check(id); this._purge(); return null; }
  async resetRun(id) {
    await this._wait(); this._check(id);
    this._use("runs");
    this._newRun(this.s.run.index + 1);
    if (this.s.business) this._greet();
    return this._sessionOut();
  }

  // ---------------- business
  _businessOut() {
    const s = this.s;
    return { preset_id: s.preset_id, config: clone(s.business), quote_inputs: clone(s.quote_inputs), modules_effective: clone(s.business.modules), photos: s.photos || [], quota: this._quota(), settings: this.getSettingsOut() };
  }
  async getBusiness(id) { await this._wait(); this._check(id); if (!this.s.business) this._err(404, "NOT_FOUND"); return this._businessOut(); }
  async putBusiness(id, body, internal = false) {
    if (!internal) await this._wait();
    this._check(id);
    if (this.s.run.customerMsgs > 0) this._err(409, "CONFLICT", [{ field: "run", reason: "run_started" }]);
    let cfg, qi, presetId = null;
    if (body && body.preset_id) {
      const p = PRESETS[body.preset_id];
      if (!p) this._err(400, "VALIDATION_ERROR", [{ field: "preset_id", reason: "unknown" }]);
      cfg = Object.assign(clone(p.business), body.overrides || {});
      qi = clone(p.quote_inputs); presetId = p.id;
    } else if (body && body.custom) {
      cfg = clone(body.custom);
      qi = body.quote_inputs_template && PRESETS[body.quote_inputs_template] ? clone(PRESETS[body.quote_inputs_template].quote_inputs) : clone(GENERIC_QUOTE_INPUTS);
    } else this._err(400, "VALIDATION_ERROR", [{ field: "body", reason: "preset_id_or_custom_required" }]);
    this._validateConfig(cfg);
    if (!cfg.modules.quote) qi = null;
    this.s.business = cfg; this.s.quote_inputs = qi; this.s.preset_id = presetId;
    this.s.photos = presetId ? (await this.listPresetPhotos(presetId)).photos : [];
    this.s.run.state = "active";
    this.s.run.messages = [];
    this._greet();
    return this._businessOut();
  }
  _validateConfig(c) {
    const det = [];
    const txt = JSON.stringify([c.name, c.services, c.faq, c.menu, c.appointment_services]);
    if (DENY.test(txt)) det.push({ field: "config", reason: "content_not_allowed" });
    if (!c.name || !(c.name.he || c.name.en)) det.push({ field: "name", reason: "required" });
    if (c.brand_color && !/^#[0-9a-fA-F]{6}$/.test(c.brand_color)) det.push({ field: "brand_color", reason: "invalid" });
    if (!c.modules) det.push({ field: "modules", reason: "required" });
    if ((c.services || []).length > 12) det.push({ field: "services", reason: "too_many" });
    if ((c.faq || []).length > 15) det.push({ field: "faq", reason: "too_many" });
    (c.services || []).forEach((s, i) => {
      if (!/^[a-z][a-z0-9_]{1,30}$/.test(s.id || "")) det.push({ field: "services[" + i + "].id", reason: "invalid" });
      const p = s.price ?? s.price_min;
      if (!s.manual_review && !(typeof p === "number" && p >= 0 && p <= 100000)) det.push({ field: "services[" + i + "].price", reason: "out_of_range" });
    });
    if (c.modules && c.modules.quote && !(c.services || []).length) det.push({ field: "services", reason: "required_for_quote" });
    if (c.modules && c.modules.booking && !c.modules.reception) c.modules.reception = true;
    if (det.length) this._err(400, "VALIDATION_ERROR", det);
  }

  // ---------------- chat internals
  _msg(role, kind, text, extra = {}) {
    const r = this.s.run;
    r.seq++;
    const m = { message_id: "m_" + r.seq, seq: r.seq, role, kind, created_at: iso(this.now()), textL: text, ...extra };
    r.messages.push(m);
    return m;
  }
  _pick(x) { return x && typeof x === "object" && "he" in x ? x[this.lang] || x.he : x; }
  _out(m) {
    const o = { message_id: m.message_id, seq: m.seq, role: m.role, kind: m.kind, created_at: m.created_at, lang: this.lang, text: m.textL ? this._pick(m.textL) : null };
    if (m.buttons) o.buttons = m.buttons.map((b) => ({ id: b.id, title: this._pick(b.title) }));
    if (m.list) o.list = { button_label: this._pick(m.list.button_label), rows: m.list.rows.map((r) => ({ id: r.id, title: this._pick(r.title), description: r.description ? this._pick(r.description) : undefined })) };
    if (m.slots) o.slots = m.slots.map((s) => ({ slot_id: s.slot_id, starts_at: s.starts_at, label: s.label }));
    for (const k of ["photo_picker", "quote_form", "meta"]) if (m[k]) o[k] = clone(m[k]);
    if (m.quote_id) o.quote = this._quoteOut(this._findQuote(m.quote_id), m.snapshot);
    if (m.appointment_id) o.appointment = this._aptOut(this.s.run.appointments.find((a) => a.appointment_id === m.appointment_id));
    if (m.reminder_id) o.reminder = this._remOut(this.s.run.reminders.find((x) => x.reminder_id === m.reminder_id));
    return o;
  }
  _name() { return this._pick(this.s.business.name); }
  _menuRows() {
    const md = this.s.business.modules;
    return (this.s.business.menu || []).filter((x) => (x.action !== "start_quote" || md.quote) && (x.action !== "start_booking" || md.booking) && (x.action !== "faq" || (this.s.business.faq || []).length))
      .slice(0, 10).map((x) => ({ id: x.id, title: x.title }));
  }
  _menuMsg() { return this._msg("bot", "list", L("במה אפשר לעזור?", "How can we help?"), { list: { button_label: L("תפריט", "Menu"), rows: this._menuRows() }, meta: { source: "menu" } }); }
  _greet() {
    const n = this.s.business.name;
    this._msg("bot", "text", L("שלום! 👋 כאן העוזר הדיגיטלי של " + n.he + ". זו שיחת דמו: שום הודעה לא נשלחת באמת.", "Hi! 👋 This is the digital assistant of " + n.en + ". Demo chat: nothing is actually sent."), { meta: { source: "template" } });
    this._menuMsg();
  }
  _lead() {
    const r = this.s.run;
    if (!r.lead) r.lead = { lead_id: "ld_" + r.index + "_" + rnd(3), status: "new", last: this.now(), photo_ids: [], answers: [] };
    r.lead.last = this.now();
    return r.lead;
  }
  _findQuote(id) { return this.s.run.quotes.find((q) => q.quote_id === id); }
  // 1.13.1 API mirror: condition_label and basis localized per the request language (Accept-Language).
  _localizeBreakdown(b, inputs) {
    const he = this.lang !== "en";
    const COND = { light: ["קל", "Light"], standard: ["רגיל", "Standard"], moderate: ["בינוני", "Moderate"], heavy: ["קשה", "Heavy"] };
    const fmtN = (n) => (Number.isInteger(n) ? n.toLocaleString("en-US") : n.toFixed(2));
    for (const l of b.lines || []) {
      if (l.condition && COND[l.condition]) l.condition_label = COND[l.condition][he ? 0 : 1];
      else delete l.condition_label;
    }
    const cfg = (this.s.business && this.s.business.surcharges) || [];
    const job = (inputs && inputs.job) || {};
    for (const s of b.surcharges || []) {
      const sc = cfg.find((x) => x.id === s.id);
      if (!sc) continue;
      if (sc.type === "fixed") s.basis = "₪" + fmtN(sc.amount);
      else if (sc.type === "percent") s.basis = sc.amount + (he ? "% מ-₪" : "% of ₪") + fmtN(b.subtotal);
      else if (sc.type === "per_unit") {
        const units = Math.max(0, Number(job[sc.input] || 0) - (sc.free_units || 0));
        s.basis = fmtN(units) + " × ₪" + fmtN(sc.amount);
        if (typeof sc.cap === "number" && s.amount >= sc.cap) s.basis += he ? " (עד ₪" + fmtN(sc.cap) + ")" : " (max ₪" + fmtN(sc.cap) + ")";
      }
    }
    return b;
  }
  _quoteOut(q, snap) {
    if (!q) return null;
    const o = { quote_id: q.quote_id, status: snap ? snap.status : q.status, created_at: q.created_at, inputs: clone(q.inputs), photo_ids: [...q.photo_ids], breakdown: this._localizeBreakdown(clone(q.breakdown), q.inputs),
      final_amount: snap ? snap.final_amount : q.final_amount, owner_notes: q.owner_notes };
    // Ronda 5: VAT snapshot taken when the quote was created (contract confirmed by PD).
    const v = applyVat(o.final_amount ?? o.breakdown.total ?? null, q.vat_mode || "exempt", q.vat_rate ?? DEFAULT_VAT_RATE);
    Object.assign(o, { subtotal_before_vat: v.subtotal_before_vat, vat_mode: v.vat_mode, vat_rate: v.vat_rate, vat_amount: v.vat_amount, total: v.total });
    // 1.13.2 API shape: the same fields inside breakdown (breakdown.total includes VAT).
    Object.assign(o.breakdown, { subtotal_before_vat: v.subtotal_before_vat, vat_mode: v.vat_mode, vat_rate: v.vat_rate, vat_amount: v.vat_amount });
    if (v.vat_mode === "vat_added" && v.total !== null) o.breakdown.total_before_vat = v.subtotal_before_vat;
    return o;
  }
  _vatMode() { return normalizeVatMode(this.s && this.s.settings && this.s.settings.vat_mode); }
  // PATCH /sessions/{id}/settings {vat_mode}: demo sandbox setting. Applies to quotes created from now on.
  async patchSettings(id, body) {
    await this._wait(); this._check(id);
    if (!body || !["exempt", "vat_added"].includes(body.vat_mode)) this._err(400, "VALIDATION_ERROR", [{ field: "vat_mode", reason: "invalid_option" }]);
    this.s.settings = { ...(this.s.settings || {}), vat_mode: body.vat_mode };
    this.record("/events", { session_id: this.s.session_id, type: "vat_mode_change", step: body.vat_mode });
    return { ...this.getSettingsOut(), events: [{ type: "vat_mode_change", step: body.vat_mode }] };
  }
  async getSettings(id) { await this._wait(); this._check(id); return this.getSettingsOut(); }
  getSettingsOut() { return { vat_mode: this._vatMode(), vat_rate: DEFAULT_VAT_RATE }; }
  _photoSuggest(ids) {
    const photos = this.s.photos.filter((p) => ids.includes(p.photo_id));
    const order = ["light", "standard", "moderate", "heavy"];
    const byS = new Map();
    for (const p of photos) for (const l of p.analysis.suggested_inputs.lines) {
      const cur = byS.get(l.service_id) || { service_id: l.service_id, quantity: 0 };
      cur.quantity += l.quantity;
      if (l.condition && (!cur.condition || order.indexOf(l.condition) > order.indexOf(cur.condition))) cur.condition = l.condition;
      byS.set(l.service_id, cur);
    }
    const lines = [...byS.values()].filter((l) => this.s.business.services.some((s) => s.id === l.service_id)).slice(0, 5);
    const job = {};
    for (const f of (this.s.quote_inputs || {}).job_fields || []) if (f.default !== undefined) job[f.id] = clone(f.default);
    return { lines, job, photos };
  }
  _form(prefill, fromIds) {
    return this._msg("bot", "quote_form", null, { quote_form: { schema: clone(this.s.quote_inputs), prefill, from_photo_ids: fromIds } });
  }
  _requireModule(m) { if (!this.s.business.modules[m]) this._err(409, "MODULE_DISABLED", [{ field: "module", reason: m }]); }

  // ---------------- chat endpoint
  async sendMessage(id, body) {
    await this._wait();
    this._check(id);
    const s = this.s, r = s.run;
    if (!s.business) this._err(409, "CONFLICT", [{ field: "business", reason: "not_configured" }]);
    if (!body || !body.client_msg_id) this._err(400, "VALIDATION_ERROR", [{ field: "client_msg_id", reason: "required" }]);
    const dup = r.messages.find((m) => m.client_msg_id === body.client_msg_id);
    if (dup) return this._chatOut(r.messages.filter((m) => m.seq >= dup.seq), [], false);
    // every customer message counts against the 10-message session limit; typed text also against free_text_messages
    if (body.type === "text") {
      const t = String(body.text || "").trim();
      if (!t || t.length > 300) this._err(400, "VALIDATION_ERROR", [{ field: "text", reason: t ? "too_long" : "required" }]);
      if (s.used.interactions >= s.limits.interactions) this._err(429, "QUOTA_EXCEEDED", [{ field: "interactions", reason: "session_counter" }]);
      if (s.used.free_text_messages >= s.limits.free_text_messages) this._err(429, "QUOTA_EXCEEDED", [{ field: "free_text_messages", reason: "session_counter" }]);
    }
    this._use("interactions");
    if (body.type === "text") s.used.free_text_messages++;
    const start = r.seq + 1, events = [], warnings = [];
    let degraded = false;
    r.customerMsgs++;
    this._lead();
    const echo = (txt) => { const m = this._msg("customer", "text", txt); m.client_msg_id = body.client_msg_id; return m; };
    try {
      switch (body.type) {
        case "text": {
          let t = String(body.text).trim(), red = t;
          for (const re of PII) red = red.replace(re, "•••");
          if (red !== t) warnings.push("PII_REDACTED");
          echo(L(red, red));
          degraded = this._routeText(red, events);
          if (degraded) warnings.push("AI_UNAVAILABLE");
          break;
        }
        case "quick_reply": case "list_reply": {
          const label = this._labelFor(body.payload_id);
          echo(label);
          this._action(body.payload_id, events);
          break;
        }
        case "photo_select": {
          this._requireModule("quote");
          const ids = Array.isArray(body.photo_ids) ? [...new Set(body.photo_ids)] : [];
          if (ids.length < 1 || ids.length > 3) this._err(400, "VALIDATION_ERROR", [{ field: "photo_ids", reason: "1_to_3" }]);
          if (ids.some((x) => !s.photos.some((p) => p.photo_id === x))) this._err(404, "NOT_FOUND", [{ field: "photo_ids", reason: "unknown_photo" }]);
          const newOnes = ids.filter((x) => !r.photos.has(x));
          if (r.photos.size + newOnes.length > s.limits.photos_selected) this._err(429, "QUOTA_EXCEEDED", [{ field: "photos_selected", reason: "session_counter" }]);
          newOnes.forEach((x) => r.photos.add(x));
          s.used.photos_selected = r.photos.size;
          echo(L("📷 " + ids.length + " תמונות", "📷 " + ids.length + " photo(s)"));
          const sug = this._photoSuggest(ids);
          r.lead.photo_ids = [...r.photos];
          const sum = (lang) => sug.lines.map((l) => l.quantity + " × " + this.s.business.services.find((x) => x.id === l.service_id).name[lang]).join(", ");
          this._msg("bot", "text", L("בתמונות זיהינו: " + sum("he") + ". (ניתוח שהוכן מראש לתמונות הדוגמה). אפשר לתקן ולהשלים:", "In the photos we found: " + sum("en") + ". (Analysis prepared in advance for the sample photos.) Adjust and complete:"), { meta: { source: "engine" } });
          this._form({ lines: sug.lines, job: sug.job }, ids);
          events.push({ name: "demo_step", params: { step_name: "photos_selected", step_index: 3 } });
          break;
        }
        case "quote_inputs": {
          this._requireModule("quote");
          if (r.quotes.length >= s.limits.quotes) this._err(429, "QUOTA_EXCEEDED", [{ field: "quotes", reason: "session_counter" }]);
          let b;
          try { b = calculateV2(s.business, body.values, s.quote_inputs); }
          catch (e) { if (e instanceof PricingError) this._err(400, "VALIDATION_ERROR", [{ field: e.field, reason: e.reason }]); throw e; }
          s.used.quotes++;
          echo(L("שלחתי את הפרטים", "Sent my details"));
          const manual = b.manual_review.required;
          const status = s.business.auto_send && !manual ? "sent" : "pending_review";
          const q = { quote_id: "q_" + rnd(6), status, created_at: iso(this.now()), inputs: clone(body.values), photo_ids: [...r.photos], breakdown: b, final_amount: status === "sent" ? b.total : null, owner_notes: "", vat_mode: this._vatMode(), vat_rate: DEFAULT_VAT_RATE };
          r.quotes.push(q);
          r.lead.status = "quoted";
          const txt = manual ? L("קיבלנו! חלק מהפריטים דורשים בדיקה של בעל העסק, הוא יאשר מחיר סופי.", "Got it! Some items need the owner's review; they'll confirm a final price.")
            : status === "sent" ? L("הנה הצעת המחיר שלכם:", "Here is your quote:") : L("קיבלנו! ההצעה ממתינה לאישור בעל העסק.", "Got it! The quote is waiting for the owner's approval.");
          const m = this._msg("bot", "quote_card", txt, { quote_id: q.quote_id, snapshot: { status, final_amount: q.final_amount }, meta: { source: "engine" } });
          if (status === "sent") m.buttons = [{ id: "accept_" + q.quote_id, title: L("מאשר/ת ✔", "Accept ✔") }];
          events.push({ name: "demo_step", params: { step_name: "quote_calculated", step_index: 4 } });
          break;
        }
        case "quote_accept": echo(L("מאשר/ת ✔", "Accept ✔")); this._action("accept_" + body.quote_id, events); break;
        case "slot_select": echo(L("🕒 " + this._slotLabel(body.slot_id), "🕒 " + this._slotLabel(body.slot_id))); this._bookFromChat(body.slot_id, events); break;
        default: this._err(400, "VALIDATION_ERROR", [{ field: "type", reason: "unknown" }]);
      }
    } catch (e) {
      // roll back the echo/counters on error so the UI state stays consistent
      r.messages = r.messages.filter((m) => m.seq < start); r.seq = start - 1; r.customerMsgs--;
      s.used.interactions--; if (body.type === "text") s.used.free_text_messages--;
      throw e;
    }
    return this._chatOut(r.messages.filter((m) => m.seq >= start), events, degraded, warnings);
  }
  _chatOut(msgs, events, degraded, warnings = []) {
    return { messages: msgs.map((m) => this._out(m)), last_seq: this.s.run.seq, degraded: !!degraded, warnings, events: events.map((e) => ({ name: e.name, params: { preset: this.s.preset_id || "custom", language: this.lang, run_index: this.s.run.index, ...e.params } })), quota: this._quota() };
  }
  async listMessages(id, after = 0) {
    await this._wait(); this._check(id);
    return { messages: this.s.run.messages.filter((m) => m.seq > after).map((m) => this._out(m)), last_seq: this.s.run.seq, quota: this._quota() };
  }
  _labelFor(pid) {
    const r = this.s.run;
    for (let i = r.messages.length - 1; i >= 0; i--) {
      const m = r.messages[i];
      const b = (m.buttons || []).find((x) => x.id === pid) || ((m.list && m.list.rows) || []).find((x) => x.id === pid);
      if (b) return typeof b.title === "object" ? b.title : L(b.title, b.title);
    }
    this._err(400, "VALIDATION_ERROR", [{ field: "payload_id", reason: "not_offered" }]);
  }
  _routeText(t, events) {
    const low = t.toLowerCase();
    const words = new Set(low.split(/[^\p{L}\p{N}]+/u).filter(Boolean));
    for (const f of this.s.business.faq || []) {
      const keys = (f.keywords || []).concat([f.question]).map((k) => k.toLowerCase());
      if (keys.some((k) => words.has(k) || low.includes(k))) { this._msg("bot", "text", L(f.answer, f.answer), { meta: { source: "faq" } }); return false; }
    }
    const has = (arr) => arr.some((k) => low.includes(k));
    if (has(["תור", "לקבוע", "פגישה", "book", "appointment", "schedule"]) && this.s.business.modules.booking) { this._action("menu_book", events); return false; }
    if (has(["הצעה", "מחיר", "כמה עולה", "quote", "price", "cost"]) && this.s.business.modules.quote) { this._action("menu_quote", events); return false; }
    if (has(["שעות", "פתוח", "hours", "open"])) { this._action("menu_hours", events); return false; }
    if (has(["נציג", "בן אדם", "human", "person", "agent"])) { this._action("menu_human", events); return false; }
    // No match: the real backend may ask the AI router (budget permitting). The mock has no AI -> deterministic fallback.
    this._msg("bot", "text", L("לא הבנתי עד הסוף 🙂 אפשר לבחור מהתפריט:", "I didn't fully get that 🙂 Please pick from the menu:"), { meta: { source: "template", degraded: true } });
    this._menuMsg();
    return true;
  }
  _action(pid, events) {
    const s = this.s, r = s.run, b = s.business;
    if (pid === "menu_main") return this._menuMsg();
    if (pid === "menu_quote" || pid === "start_quote") {
      this._requireModule("quote");
      if (s.photos.length) {
        this._msg("bot", "photo_picker", L("בחרו 1–3 תמונות מהגלריה (תמונות דוגמה) ונכין הצעת מחיר מדויקת:", "Pick 1–3 photos from the gallery (sample photos) and we'll prepare an exact quote:"),
          { photo_picker: { photo_ids: s.photos.map((p) => p.photo_id), max_select: 3 }, buttons: [{ id: "quote_manual", title: L("בלי תמונות", "Without photos") }] });
      } else this._action("quote_manual", events);
      return;
    }
    if (pid === "quote_manual") {
      this._requireModule("quote");
      const job = {};
      for (const f of (s.quote_inputs || {}).job_fields || []) if (f.default !== undefined) job[f.id] = clone(f.default);
      this._msg("bot", "text", L("מלאו את הפרטים ותקבלו מחיר מדויק:", "Fill in the details to get an exact price:"));
      return this._form({ lines: [{ service_id: b.services[0].id, quantity: b.services[0].min_quantity || 1 }], job }, []);
    }
    if (pid.startsWith("accept_")) {
      const q = this._findQuote(pid.slice(7));
      if (!q) this._err(404, "NOT_FOUND", [{ field: "quote_id", reason: "unknown" }]);
      if (!["approved", "overridden", "sent"].includes(q.status)) this._err(409, "CONFLICT", [{ field: "quote", reason: "not_approved" }]);
      q.status = "accepted"; r.lead.status = "accepted";
      this._msg("bot", "buttons", L("מעולה, ההצעה אושרה! 🎉 רוצים לקבוע מועד?", "Great, the quote is accepted! 🎉 Want to schedule a date?"), { buttons: b.modules.booking ? [{ id: "menu_book", title: L("קביעת מועד", "Schedule") }] : [{ id: "menu_main", title: L("תפריט", "Menu") }] });
      events.push({ name: "demo_step", params: { step_name: "quote_accepted", step_index: 6 } });
      return;
    }
    if (pid === "menu_book" || pid === "start_booking" || pid === "day_next" || pid === "apt_change" || pid === "rem_resched") {
      this._requireModule("booking");
      if (pid === "apt_change" || pid === "rem_resched") {
        const a = this._activeApt();
        if (!a) return this._msg("bot", "text", L("אין תור פעיל לשינוי.", "There's no active appointment to change."));
        r.ctx.rescheduleId = a.appointment_id;
      } else if (pid !== "day_next") r.ctx.rescheduleId = null;
      const from = pid === "day_next" && r.ctx.offerDay ? addDays(r.ctx.offerDay, 1) : dateStr(this.now());
      const day = this._nextOpenDay(from);
      if (!day) return this._msg("bot", "text", L("אין זמנים פנויים בשבועיים הקרובים.", "No free slots in the next two weeks."));
      r.ctx.offerDay = day;
      const opts = this._slots(day).filter((x) => x.available).slice(0, 6);
      return this._msg("bot", "slot_picker", L("זמנים פנויים ל" + dayLabel(day, "he") + ":", "Free times on " + dayLabel(day, "en") + ":"),
        { slots: opts.map((o) => ({ slot_id: o.slot_id, starts_at: o.starts_at, label: timeLabel(Date.parse(o.starts_at)) })), buttons: [{ id: "day_next", title: L("יום אחר", "Another day") }] });
    }
    if (pid === "apt_cancel" || pid === "rem_cancel") {
      const a = this._activeApt();
      if (!a) return this._msg("bot", "text", L("אין תור פעיל לביטול.", "There's no active appointment to cancel."));
      this._cancel(a);
      return this._msg("bot", "text", L("התור בוטל. אפשר לקבוע תור חדש מהתפריט.", "The appointment was cancelled. You can book again from the menu."));
    }
    if (pid === "rem_confirm") {
      const a = this._activeApt();
      return this._msg("bot", "text", a ? L("תודה! התור אושר ✔ נתראה " + dayLabel(dateStr(a.start), "he") + " ב-" + timeLabel(a.start) + ".", "Thanks! Appointment confirmed ✔ See you " + dayLabel(dateStr(a.start), "en") + " at " + timeLabel(a.start) + ".") : L("תודה!", "Thanks!"));
    }
    if (pid === "menu_hours") return this._msg("bot", "text", L("שעות הפעילות:\n" + hoursText(b.hours || {}, "he"), "Opening hours:\n" + hoursText(b.hours || {}, "en")), { meta: { source: "template" } });
    if (pid === "menu_faq") return this._msg("bot", "list", L("שאלות נפוצות:", "Frequently asked:"), { list: { button_label: L("שאלות", "Questions"), rows: (b.faq || []).slice(0, 10).map((f, i) => ({ id: "faq_" + i, title: L(f.question.slice(0, 24), f.question.slice(0, 24)) })) } });
    if (pid.startsWith("faq_")) { const f = (b.faq || [])[+pid.slice(4)]; return this._msg("bot", "text", f ? L(f.answer, f.answer) : L("—", "—"), { meta: { source: "faq" } }); }
    if (pid === "menu_human") {
      r.lead.answers.push({ question: "human", answer: "requested" });
      return this._msg("bot", "text", L("רשמנו את הבקשה ונציג יחזור אליכם. (בדמו לא נשלחת הודעה אמיתית.)", "We logged your request and a person will get back to you. (No real message is sent in the demo.)"), { meta: { source: "template" } });
    }
    this._err(400, "VALIDATION_ERROR", [{ field: "payload_id", reason: "unknown" }]);
  }

  // ---------------- reception internals
  _busy(ds, minutes) { const [y, m, d] = ds.split("-").map(Number); return (d * 7 + Math.floor(minutes / 30) * 3 + m) % 5 === 0; }
  _slots(ds, service) {
    const b = this.s.business, w = (b.hours || {})[DOW_KEYS[dowOf(ds)]] || [], len = b.slot_minutes || 30, out = [];
    const [y, mo, d] = ds.split("-").map(Number);
    const taken = new Set(this.s.run.appointments.filter((a) => a.status === "confirmed" || a.status === "pending").map((a) => a.start));
    for (const win of w) for (let t = hm(win.open); t + len <= hm(win.close); t += len) {
      const st = localToMs(y, mo, d, (t / 60) | 0, t % 60);
      const id = "slt_" + ds.replace(/-/g, "") + "T" + String((t / 60) | 0).padStart(2, "0") + String(t % 60).padStart(2, "0");
      const available = st > this.now() + 30 * 60000 && !this._busy(ds, t) && !taken.has(st);
      out.push({ slot_id: id, starts_at: iso(st), ends_at: iso(st + len * 60000), available, _ms: st });
    }
    return out;
  }
  _nextOpenDay(from) { for (let i = 0; i < 14; i++) { const ds = addDays(from, i); if (this._slots(ds).some((x) => x.available)) return ds; } return null; }
  _parseSlot(slotId) {
    const m = /^slt_(\d{4})(\d{2})(\d{2})T(\d{2})(\d{2})$/.exec(slotId || "");
    if (!m) this._err(400, "VALIDATION_ERROR", [{ field: "slot_id", reason: "invalid" }]);
    const ds = m[1] + "-" + m[2] + "-" + m[3];
    const slot = this._slots(ds).find((x) => x.slot_id === slotId);
    if (!slot) this._err(409, "CONFLICT", [{ field: "slot_id", reason: "slot_not_available" }]);
    return slot;
  }
  _slotLabel(id) { const m = /^slt_(\d{4})(\d{2})(\d{2})T(\d{2})(\d{2})$/.exec(id || ""); return m ? (+m[3]) + "." + (+m[2]) + " " + m[4] + ":" + m[5] : "?"; }
  _activeApt() { return [...this.s.run.appointments].reverse().find((a) => a.status === "confirmed"); }
  _aptOut(a) { return a && { appointment_id: a.appointment_id, starts_at: iso(a.start), ends_at: iso(a.end), service: a.service, status: a.status, calendar: "sandbox" }; }
  _remOut(x) {
    if (!x) return null;
    const a = this.s.run.appointments.find((y) => y.appointment_id === x.appointment_id);
    const when = (lang) => (x.reminder_type === "24h" ? (lang === "he" ? "מחר" : "tomorrow") : (lang === "he" ? "היום" : "today")) + (lang === "he" ? " בשעה " : " at ") + timeLabel(a.start);
    const n = this.s.business.name;
    return { reminder_id: x.reminder_id, appointment_id: x.appointment_id, reminder_type: x.reminder_type, due_at: iso(x.due), state: x.state, sent_at: x.sent ? iso(x.sent) : null,
      rendered_text: { he: "תזכורת: יש לכם תור " + when("he") + " ב״" + n.he + "״ (" + this._pick.call({ lang: "he" }, a.service) + "). מאשרים?", en: "Reminder: you have an appointment " + when("en") + " at “" + n.en + "” (" + a.service.en + "). Confirm?" } };
  }
  _scheduleReminders(a) {
    const r = this.s.run;
    r.reminders = r.reminders.filter((x) => x.appointment_id !== a.appointment_id || x.state === "fired");
    for (const [type, h] of [["24h", 24], ["2h", 2]])
      r.reminders.push({ reminder_id: "rem_" + rnd(16), appointment_id: a.appointment_id, reminder_type: type, due: a.start - h * 3600000, state: "scheduled", sent: null });
  }
  _cancel(a) {
    a.status = "cancelled";
    this.s.run.reminders.forEach((x) => { if (x.appointment_id === a.appointment_id && x.state === "scheduled") x.state = "cancelled"; });
  }
  _createApt(slotId, serviceName) {
    this._requireModule("booking");
    const slot = this._parseSlot(slotId);
    if (!slot.available) this._err(409, "CONFLICT", [{ field: "slot_id", reason: "slot_taken" }]);
    this._use("bookings");
    const svc = (this.s.business.appointment_services || [])[0] || L("פגישה", "Appointment");
    const a = { appointment_id: "apt_" + rnd(16), start: slot._ms, end: Date.parse(slot.ends_at), service: serviceName ? L(serviceName, serviceName) : svc, status: "confirmed" };
    this.s.run.appointments.push(a);
    this._scheduleReminders(a);
    if (this.s.run.lead) this.s.run.lead.status = "booked";
    return a;
  }
  _reschedule(a, slotId) {
    const slot = this._parseSlot(slotId);
    if (!slot.available) this._err(409, "CONFLICT", [{ field: "slot_id", reason: "slot_taken" }]);
    this._use("bookings");
    a.start = slot._ms; a.end = Date.parse(slot.ends_at);
    this._scheduleReminders(a);
    return a;
  }
  _bookFromChat(slotId, events) {
    const r = this.s.run;
    let a, txt;
    if (r.ctx.rescheduleId) {
      a = r.appointments.find((x) => x.appointment_id === r.ctx.rescheduleId && x.status === "confirmed");
      if (!a) this._err(409, "CONFLICT", [{ field: "appointment", reason: "not_changeable" }]);
      this._reschedule(a, slotId); r.ctx.rescheduleId = null;
      txt = ["התור הועבר ל", "Appointment moved to "];
    } else { a = this._createApt(slotId); txt = ["התור נקבע ל", "Booked for "]; events.push({ name: "demo_step", params: { step_name: "slot_booked", step_index: 7 } }); events.push({ name: "demo_complete", params: { step_name: "slot_booked" } }); }
    this._msg("bot", "appointment_card", L(txt[0] + dayLabel(dateStr(a.start), "he") + " בשעה " + timeLabel(a.start) + " ✔", txt[1] + dayLabel(dateStr(a.start), "en") + " at " + timeLabel(a.start) + " ✔"),
      { appointment_id: a.appointment_id, buttons: [{ id: "apt_change", title: L("שינוי תור", "Reschedule") }, { id: "apt_cancel", title: L("ביטול", "Cancel") }] });
    return a;
  }

  // ---------------- owner
  _leadOut() {
    const r = this.s.run, l = r.lead;
    if (!l) return null;
    const apt = this._activeApt();
    return { lead_id: l.lead_id, label: this.lang === "he" ? "לקוח דמו" : "Demo customer", status: l.status, last_activity_at: iso(l.last), photo_ids: [...r.photos],
      photo_analysis: this.s.photos.filter((p) => r.photos.has(p.photo_id)).map((p) => p.analysis), answers: clone(l.answers),
      quotes: [...r.quotes].reverse().map((q) => this._quoteOut(q)), appointment: apt ? this._aptOut(apt) : null };
  }
  async listLeads(id) { await this._wait(); this._check(id); const l = this._leadOut(); return { leads: l ? [l] : [], quota: this._quota() }; }
  async getLead(id, leadId) { await this._wait(); this._check(id); const l = this._leadOut(); if (!l || l.lead_id !== leadId) this._err(404, "NOT_FOUND"); return l; }
  _ownerQuote(qid) { const q = this._findQuote(qid); if (!q) this._err(404, "NOT_FOUND", [{ field: "quote_id", reason: "unknown" }]); return q; }
  async patchQuote(id, qid, body) {
    await this._wait(); this._check(id);
    const q = this._ownerQuote(qid);
    if (!["pending_review", "sent"].includes(q.status)) this._err(409, "CONFLICT", [{ field: "status", reason: "not_editable" }]);
    if (!body || (body.final_amount === undefined && body.owner_notes === undefined)) this._err(400, "VALIDATION_ERROR", [{ field: "body", reason: "empty" }]);
    if (body.final_amount !== undefined) {
      const v = Number(body.final_amount);
      if (!Number.isFinite(v) || v <= 0 || v > 1000000) this._err(400, "VALIDATION_ERROR", [{ field: "final_amount", reason: "out_of_range" }]);
      q.final_amount = Math.floor(v * 100 + 0.5) / 100;
    }
    if (body.owner_notes !== undefined) q.owner_notes = String(body.owner_notes).slice(0, 500);
    return this._quoteOut(q);
  }
  async approveQuote(id, qid) {
    await this._wait(); this._check(id);
    const q = this._ownerQuote(qid);
    if (!["pending_review", "sent"].includes(q.status)) this._err(409, "CONFLICT", [{ field: "status", reason: "not_approvable" }]);
    if (q.final_amount === null && q.breakdown.total === null) this._err(409, "CONFLICT", [{ field: "final_amount", reason: "needs_final_price" }]);
    if (q.final_amount === null) q.final_amount = q.breakdown.total;
    q.status = q.final_amount === q.breakdown.total ? "approved" : "overridden";
    this.s.run.lead.status = "approved";
    const vq = applyVat(q.final_amount, q.vat_mode || "exempt", q.vat_rate ?? DEFAULT_VAT_RATE);
    const withVat = vq.vat_mode === "vat_added";
    const amt = "₪" + (withVat ? vq.total : q.final_amount).toLocaleString("en-US");
    const m = this._msg("owner", "quote_card", withVat
      ? L("ההצעה אושרה: " + amt + " מחיר סופי, כולל מע״מ " + vq.vat_rate + "%.", "Quote approved: " + amt + " final price, incl. " + vq.vat_rate + "% VAT.")
      : L("ההצעה אושרה: " + amt + " מחיר סופי, עוסק פטור · ללא מע״מ.", "Quote approved: " + amt + " final price, VAT-exempt dealer · no VAT."),
      { quote_id: q.quote_id, snapshot: { status: q.status, final_amount: q.final_amount }, buttons: [{ id: "accept_" + q.quote_id, title: L("מאשר/ת ✔", "Accept ✔") }], meta: { source: "owner" } });
    const ev = [{ name: "demo_step", params: { step_name: "owner_approved", step_index: 5 } }, { name: "demo_complete", params: { step_name: "owner_approved" } }];
    return { quote: this._quoteOut(q), chat_message: this._out(m), events: this._chatOut([], ev, false).events, quota: this._quota() };
  }
  async rejectQuote(id, qid, body) {
    await this._wait(); this._check(id);
    const q = this._ownerQuote(qid);
    if (!["pending_review", "sent"].includes(q.status)) this._err(409, "CONFLICT", [{ field: "status", reason: "not_rejectable" }]);
    q.status = "rejected"; q.owner_notes = (body && body.reason) || q.owner_notes;
    this.s.run.lead.status = "rejected";
    this._msg("owner", "notice", L("בעל העסק יחזור אליכם לגבי ההצעה.", "The owner will get back to you about the quote."), { meta: { source: "template" } });
    return this._quoteOut(q);
  }

  // ---------------- reception endpoints
  async listSlots(id, date) {
    await this._wait(); this._check(id); this._requireModule("booking");
    if (!/^\d{4}-\d{2}-\d{2}$/.test(date || "")) this._err(400, "VALIDATION_ERROR", [{ field: "date", reason: "invalid" }]);
    const slots = this._slots(date).map(({ _ms, ...x }) => x);
    return { date, timezone: "Asia/Jerusalem", open: slots.length > 0, slots };
  }
  async listAppointments(id) { await this._wait(); this._check(id); return { appointments: this.s.run.appointments.map((a) => this._aptOut(a)) }; }
  async createAppointment(id, body) {
    await this._wait(); this._check(id);
    const a = this._createApt(body && body.slot_id, body && body.service);
    const m = this._msg("bot", "appointment_card", L("התור נקבע ל" + dayLabel(dateStr(a.start), "he") + " בשעה " + timeLabel(a.start) + " ✔", "Booked for " + dayLabel(dateStr(a.start), "en") + " at " + timeLabel(a.start) + " ✔"),
      { appointment_id: a.appointment_id, buttons: [{ id: "apt_change", title: L("שינוי תור", "Reschedule") }, { id: "apt_cancel", title: L("ביטול", "Cancel") }] });
    return { appointment: this._aptOut(a), reminders: this._rems(a), chat_message: this._out(m), events: this._chatOut([], [{ name: "demo_step", params: { step_name: "slot_booked" } }, { name: "demo_complete", params: { step_name: "slot_booked" } }]).events, quota: this._quota() };
  }
  _rems(a) { return this.s.run.reminders.filter((x) => x.appointment_id === a.appointment_id && x.state !== "cancelled").map((x) => this._remOut(x)); }
  _aptOr404(aid) { const a = this.s.run.appointments.find((x) => x.appointment_id === aid); if (!a) this._err(404, "NOT_FOUND"); return a; }
  async rescheduleAppointment(id, aid, body) {
    await this._wait(); this._check(id);
    const a = this._aptOr404(aid);
    if (a.status !== "confirmed") this._err(409, "CONFLICT", [{ field: "status", reason: "not_changeable" }]);
    this._reschedule(a, body && body.slot_id);
    return { appointment: this._aptOut(a), reminders: this._rems(a), quota: this._quota() };
  }
  async cancelAppointment(id, aid) {
    await this._wait(); this._check(id);
    const a = this._aptOr404(aid);
    if (a.status !== "confirmed") this._err(409, "CONFLICT", [{ field: "status", reason: "not_changeable" }]);
    this._cancel(a);
    return { appointment: this._aptOut(a), reminders: [], quota: this._quota() };
  }
  async listReminders(id) { await this._wait(); this._check(id); return { reminders: this.s.run.reminders.filter((x) => x.state !== "cancelled").map((x) => this._remOut(x)) }; }
  async fireReminder(id, rid) {
    await this._wait(); this._check(id);
    const x = this.s.run.reminders.find((y) => y.reminder_id === rid);
    if (!x) this._err(404, "NOT_FOUND");
    if (x.state !== "scheduled") this._err(409, "CONFLICT", [{ field: "state", reason: x.state }]);
    x.state = "fired"; x.sent = this.now();
    const ro = this._remOut(x);
    const m = this._msg("bot", "reminder", ro.rendered_text, { reminder_id: x.reminder_id, buttons: [{ id: "rem_confirm", title: L("מאשר/ת", "Confirm") }, { id: "rem_resched", title: L("לשנות", "Reschedule") }, { id: "rem_cancel", title: L("לבטל", "Cancel") }] });
    return { reminder: this._remOut(x), chat_message: this._out(m), events: this._chatOut([], [{ name: "demo_step", params: { step_name: "reminder_fired" } }]).events };
  }
  _isOpen(ms) {
    const p = parts(ms), w = (this.s.business.hours || {})[DOW_KEYS[p.dow]] || [], t = p.hh * 60 + p.mm;
    return w.some((x) => t >= hm(x.open) && t < hm(x.close));
  }
  _nextOpen(ms) {
    for (let i = 0; i < 8; i++) {
      const ds = addDays(dateStr(ms), i), w = (this.s.business.hours || {})[DOW_KEYS[dowOf(ds)]] || [];
      const [y, m, d] = ds.split("-").map(Number);
      for (const x of w) { const st = localToMs(y, m, d, (hm(x.open) / 60) | 0, hm(x.open) % 60); if (st > ms) return st; }
    }
    return null;
  }
  async triggerMissedCall(id, body) {
    await this._wait(); this._check(id); this._requireModule("missed_call");
    const sc = (body && body.scenario) || "auto";
    if (!["auto", "in_hours", "after_hours"].includes(sc)) this._err(400, "VALIDATION_ERROR", [{ field: "scenario", reason: "invalid" }]);
    this._use("missed_calls");
    let at = this.now();
    if (sc === "in_hours" && !this._isOpen(at)) at = this._nextOpen(at) + 5 * 60000;
    if (sc === "after_hours" && this._isOpen(at)) {
      // first closed minute after now
      let t = at; for (let i = 0; i < 48 * 4 && this._isOpen(t); i++) t += 15 * 60000; at = t + 30 * 60000;
    }
    const open = this._isOpen(at);
    const tpl = this.s.business.missed_call_templates || {};
    let text;
    if (open) text = tpl.in_hours;
    else {
      const no = this._nextOpen(at);
      const nd = dateStr(no), today = dateStr(at), tomorrow = addDays(today, 1);
      const he = (nd === today ? "היום" : nd === tomorrow ? "מחר" : dayLabel(nd, "he")) + " ב-" + timeLabel(no);
      const en = (nd === today ? "today" : nd === tomorrow ? "tomorrow" : "on " + dayLabel(nd, "en")) + " at " + timeLabel(no);
      text = { he: tpl.after_hours.he.replace("{next_open}", he), en: tpl.after_hours.en.replace("{next_open}", en) };
    }
    const md = this.s.business.modules;
    const buttons = [md.booking && { id: "menu_book", title: L("קביעת תור", "Book") }, { id: "menu_main", title: L("תפריט", "Menu") }, { id: "menu_human", title: L("נציג", "Person") }].filter(Boolean).slice(0, 3);
    this._lead();
    const task = { task_id: "call_" + rnd(16), at, open };
    this.s.run.missed.push(task);
    const m = this._msg("bot", "missed_call_notice", text, { buttons, meta: { source: "template" } });
    return { task_id: task.task_id, simulated_at: iso(at), hours_state: open ? "in_hours" : "after_hours", caller_label: "+972-50-000-0000", callback_task_created: !open,
      chat_message: this._out(m), events: this._chatOut([], [{ name: "demo_step", params: { step_name: "missed_call_triggered" } }]).events, quota: this._quota() };
  }

  // ---------------- conversion
  async convert(id, body, signupUrl) {
    await this._wait(); this._check(id);
    if (!body || body.consent_retain_config !== true) this._err(400, "VALIDATION_ERROR", [{ field: "consent_retain_config", reason: "required" }]);
    const code = "hf_mock_" + rnd(16);
    const u = new URL(signupUrl);
    const utm = Object.assign({ utm_source: "clarvix.net", utm_medium: "demo", utm_campaign: "demo_" + (this.s.preset_id || "custom"), utm_content: body.location || "cta" }, this.s.utm || {});
    u.searchParams.set("handoff", code);
    u.searchParams.set("lang", body.lang || this.lang);
    for (const [k, v] of Object.entries(utm)) if (v) u.searchParams.set(k, v);
    return { signup_url: u.href, handoff_expires_at: iso(this.now() + 72 * 3600000),
      carried: ["name", "services", "prices", "surcharges", "extras", "faq", "menu", "hours", "modules", "brand_color", "vat_mode"],
      not_carried: ["chat", "leads", "quotes", "appointments", "photos", "ip", "user_agent"],
      events: [{ name: "cta_trial_click", params: { preset: this.s.preset_id || "custom", language: this.lang, location: body.location || "cta" } }] };
  }
  async previewQuote(id, values) {
    this._check(id);
    try { return calculateV2(this.s.business, values, this.s.quote_inputs); }
    catch (e) { if (e instanceof PricingError) this._err(400, "VALIDATION_ERROR", [{ field: e.field, reason: e.reason }]); throw e; }
  }

  // ---------------- 1.13.0: events / feedback / leads (mock mirror)
  // Recorded in memory and exposed on window.__mockApi for the e2e tests. ?api_fail=events,feedback,leads simulates server failures.
  record(path, body) {
    this.api = this.api || { events: [], feedback: [], leads: [] };
    const k = path.replace("/", "");
    const fail = new URLSearchParams(location.search).get("api_fail") || "";
    if (fail.split(",").includes(k)) throw new Error("mock_api_failure");
    if (k === "events") {
      // 1.13.2 contract: only demo_open may omit session_id; other types need a live session. Props: session_id, type, module, step, demo_id.
      if (!body || (!body.session_id && body.type !== "demo_open") || Object.keys(body).some((k) => !["session_id", "type", "module", "step", "demo_id"].includes(k)) || !["demo_open", "module_selected", "step_reached", "quote_shown", "appointment_booked", "demo_completed", "cta_clicked", "vat_mode_change"].includes(body.type)) this._err(400, "VALIDATION_ERROR");
      this.api.events.push(body);
    } else if (k === "feedback") {
      if (!body || !body.session_id || !["yes", "maybe", "no"].includes(body.useful) || (body.comment && body.comment.length > 280)) this._err(400, "VALIDATION_ERROR");
      this.api.feedback.push(body);
    }
    if (typeof window !== "undefined") window.__mockApi = this.api;
    return { ok: true };
  }
  async submitLead(body) {
    await this._wait();
    this.api = this.api || { events: [], feedback: [], leads: [] };
    const fail = new URLSearchParams(location.search).get("api_fail") || "";
    if (fail.split(",").includes("leads")) { const e = new Error("NETWORK"); e.code = "NETWORK"; throw e; }
    const b = body || {};
    const det = [];
    if (!b.name || String(b.name).trim().length < 2) det.push({ field: "name", reason: "required" });
    if (!b.business_type || String(b.business_type).trim().length < 2) det.push({ field: "business_type", reason: "required" });
    if (!/^\+972[2-9]\d{7,8}$/.test(String(b.whatsapp_phone || ""))) det.push({ field: "whatsapp_phone", reason: "invalid" });
    if (!["quote", "reception", "both"].includes(b.module_interest)) det.push({ field: "module_interest", reason: "invalid" });
    if (b.consent !== true) det.push({ field: "consent", reason: "required" });
    if (det.length) this._err(400, "VALIDATION_ERROR", det);
    this.lastLeadTurnstileToken = b.turnstile_token || null;
    if (!b.turnstile_token || (this.failTurnstile > 0 && this.failTurnstile--)) this._err(403, "TURNSTILE_FAILED");
    (this._leadTokens = this._leadTokens || new Set()).add(b.turnstile_token);
    this.api.leads.push({ ...b, turnstile_token: "[token]" });
    if (typeof window !== "undefined") window.__mockApi = this.api;
    return { ok: true, lead_id: "dl_" + rnd(8) };
  }
}

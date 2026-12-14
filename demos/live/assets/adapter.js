// One interface, two backends. Switch with DEMO_API_BASE in config.js ("mock" or the real base URL).
import { MockAdapter, ApiError } from "./mock.js?v=1.13.3";
export { ApiError };

export class HttpAdapter {
  constructor(base) { this.kind = "http"; this.base = base.replace(/\/$/, ""); this.token = null; this.lang = "he"; }
  setLang(l) { this.lang = l; }
  async _req(method, path, body, { auth = true, idem = false } = {}) {
    const headers = { "Accept": "application/json", "Accept-Language": this.lang };
    if (body !== undefined) headers["Content-Type"] = "application/json";
    if (auth && this.token) headers["Authorization"] = "Bearer " + this.token;
    if (idem) headers["Idempotency-Key"] = crypto.randomUUID();
    let res;
    try { res = await fetch(this.base + path, { method, headers, body: body === undefined ? undefined : JSON.stringify(body), mode: "cors", credentials: "omit" }); }
    catch (e) { throw new ApiError(0, { error: { code: "INTERNAL", message_he: "אין חיבור לשרת הדמו.", message_en: "Can't reach the demo server.", retry_after: 10, request_id: "-", details: [] } }); }
    if (res.status === 204) return null;
    let data = null;
    try { data = await res.json(); } catch { data = null; }
    if (!res.ok) {
      if (!data || !data.error) data = { error: { code: res.status === 429 ? "RATE_LIMITED" : "INTERNAL", message_he: "שגיאה בשרת.", message_en: "Server error.", retry_after: Number(res.headers.get("Retry-After")) || null, request_id: res.headers.get("X-Request-Id") || "-", details: [] } };
      throw new ApiError(res.status, data);
    }
    return data;
  }
  getStatus() { return this._req("GET", "/status", undefined, { auth: false }); }
  listPresets() { return this._req("GET", "/presets", undefined, { auth: false }); }
  getPreset(id) { return this._req("GET", "/presets/" + encodeURIComponent(id), undefined, { auth: false }); }
  listPresetPhotos(id) { return this._req("GET", "/presets/" + encodeURIComponent(id) + "/photos", undefined, { auth: false }); }
  async createSession(body) { const r = await this._req("POST", "/sessions", body, { auth: false, idem: true }); this.token = r.token; return r; }
  getSession(id) { return this._req("GET", "/sessions/" + id); }
  deleteSession(id) { return this._req("DELETE", "/sessions/" + id); }
  resetRun(id) { return this._req("POST", "/sessions/" + id + "/reset"); }
  getBusiness(id) { return this._req("GET", "/sessions/" + id + "/business"); }
  putBusiness(id, body) { return this._req("PUT", "/sessions/" + id + "/business", body); }
  sendMessage(id, body) { return this._req("POST", "/sessions/" + id + "/chat/messages", body); }
  listMessages(id, after = 0) { return this._req("GET", "/sessions/" + id + "/chat/messages?after_seq=" + after); }
  // POST /quote/preview is NOT in the day-1 backend: live previews are computed client-side with pricing.js.
  listLeads(id) { return this._req("GET", "/sessions/" + id + "/owner/leads"); }
  getLead(id, leadId) { return this._req("GET", "/sessions/" + id + "/owner/leads/" + encodeURIComponent(leadId)); }
  patchQuote(id, qid, body) { return this._req("PATCH", "/sessions/" + id + "/owner/quotes/" + qid, body); }
  approveQuote(id, qid) { return this._req("POST", "/sessions/" + id + "/owner/quotes/" + qid + "/approve"); }
  rejectQuote(id, qid, body) { return this._req("POST", "/sessions/" + id + "/owner/quotes/" + qid + "/reject", body || {}); }
  listSlots(id, date) { return this._req("GET", "/sessions/" + id + "/slots?date=" + encodeURIComponent(date)); }
  listAppointments(id) { return this._req("GET", "/sessions/" + id + "/appointments"); }
  createAppointment(id, body) { return this._req("POST", "/sessions/" + id + "/appointments", body, { idem: true }); }
  rescheduleAppointment(id, aid, body) { return this._req("PATCH", "/sessions/" + id + "/appointments/" + aid, body); }
  cancelAppointment(id, aid) { return this._req("DELETE", "/sessions/" + id + "/appointments/" + aid); }
  listReminders(id) { return this._req("GET", "/sessions/" + id + "/reminders"); }
  fireReminder(id, rid) { return this._req("POST", "/sessions/" + id + "/reminders/" + rid + "/fire-now"); }
  triggerMissedCall(id, body) { return this._req("POST", "/sessions/" + id + "/missed-call", body); }
  convert(id, body) { return this._req("POST", "/sessions/" + id + "/convert", body); }
  // Ronda 5 (confirmed contract): PATCH /sessions/{id}/settings {vat_mode: "exempt" | "vat_added"}.
  patchSettings(id, body) { return this._req("PATCH", "/sessions/" + id + "/settings", body); }
}

// Session-bound client used by the UI: same calls for both adapters, session id handled here.
export class DemoClient {
  constructor(adapter, { signupUrl }) { this.a = adapter; this.signupUrl = signupUrl; this.session = null; }
  get kind() { return this.a.kind; }
  setLang(l) { this.a.setLang(l); }
  get id() { return this.session && this.session.session_id; }
  status() { return this.a.getStatus(); }
  presets() { return this.a.listPresets(); }
  preset(id) { return this.a.getPreset(id); }
  photos(id) { return this.a.listPresetPhotos(id); }
  async start(body) { this.session = await this.a.createSession(body); return this.session; }
  async refresh() { const s = await this.a.getSession(this.id); this.session = { ...this.session, ...s }; return s; }
  async end() { await this.a.deleteSession(this.id); this.session = null; }
  reset() { return this.a.resetRun(this.id); }
  business() { return this.a.getBusiness(this.id); }
  // Resolves null when the backend does not support settings yet (404/405/501): the UI then uses the local mirror.
  async patchSettings(body) {
    if (typeof this.a.patchSettings !== "function") return null;
    try { return await this.a.patchSettings(this.id, body); }
    catch (e) { if (e && [404, 405, 501].includes(e.status)) return null; throw e; }
  }
  setBusiness(body) { return this.a.putBusiness(this.id, body); }
  send(body) { return this.a.sendMessage(this.id, { client_msg_id: "c-" + crypto.randomUUID().slice(0, 12), ...body }); }
  messages(after) { return this.a.listMessages(this.id, after); }
  leads() { return this.a.listLeads(this.id); }
  lead(lid) { return this.a.getLead(this.id, lid); }
  patchQuote(qid, body) { return this.a.patchQuote(this.id, qid, body); }
  approve(qid) { return this.a.approveQuote(this.id, qid); }
  reject(qid, reason) { return this.a.rejectQuote(this.id, qid, { reason }); }
  slots(date) { return this.a.listSlots(this.id, date); }
  appointments() { return this.a.listAppointments(this.id); }
  book(slot_id) { return this.a.createAppointment(this.id, { slot_id }); }
  reschedule(aid, slot_id) { return this.a.rescheduleAppointment(this.id, aid, { slot_id }); }
  cancel(aid) { return this.a.cancelAppointment(this.id, aid); }
  reminders() { return this.a.listReminders(this.id); }
  fire(rid) { return this.a.fireReminder(this.id, rid); }
  missedCall(scenario) { return this.a.triggerMissedCall(this.id, { scenario }); }
  convert(body) { return this.a.kind === "mock" ? this.a.convert(this.id, body, this.signupUrl) : this.a.convert(this.id, body); }
}

export function createClient(cfg, clock, base = cfg.DEMO_API_BASE) {
  const adapter = base === "mock" ? new MockAdapter({ clock, samplesBase: cfg.SAMPLES_BASE }) : new HttpAdapter(base);
  return new DemoClient(adapter, { signupUrl: cfg.SIGNUP_URL });
}

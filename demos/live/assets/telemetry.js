// Demo API 1.13.0: events, feedback, leads. Same API base and CORS as the rest of the demo API.
// Events and feedback are fire-and-forget: never awaited by the UI, every error is swallowed silently.

export const EVENT_TYPES = ["demo_open", "module_selected", "step_reached", "quote_shown", "appointment_booked", "demo_completed", "cta_clicked", "vat_mode_change"];

// Existing GA4 event -> 1.13.0 event type. Returns null when the GA4 event has no 1.13.0 counterpart.
export function mapGa4(name, p = {}) {
  const step = p.step_name || "";
  if (name === "demo_step" && step === "view") return { type: "demo_open", step: "view" };
  if (name === "demo_start" || (name === "demo_step" && (step === "preset_selected" || step === "business_configured"))) return { type: "module_selected", step: step || "session_started" };
  if (name === "demo_step" && (step === "quote_calculated" || step === "quote_shown")) return { type: "quote_shown", step };
  if ((name === "demo_step" && (step === "slot_booked" || step === "appointment_booked")) || name === "appointment_booked") return { type: "appointment_booked", step: step || "slot_booked" };
  if (name === "demo_complete") return { type: "demo_completed", step: step || "complete" };
  if (name === "cta_trial_click") return { type: "cta_clicked", step: p.location || "cta" };
  if (name === "demo_step" && step) return { type: "step_reached", step };
  return null;
}

export function moduleOf(cfg) {
  const m = (cfg && cfg.modules) || null;
  if (!m) return "none";
  const q = !!m.quote, r = !!(m.booking || m.reception || m.missed_call || m.faq);
  return q && r ? "both" : q ? "quote" : r ? "reception" : "none";
}

export const SID_RX = /^[A-Za-z0-9_-]{6,64}$/;
const clean = (v, max) => (v === undefined || v === null ? undefined : String(v).replace(/[^A-Za-z0-9_.:\-]/g, "_").slice(0, max));

export function createTelemetry({ base, adapter, getSessionId, getModule }) {
  const sent = new Set();
  let stopped = false; // set after a session event gets 404/410
  const log = (window.__demoApiCalls = window.__demoApiCalls || []);
  // Ronda 6: only whitelisted types and props {session_id, type, module, step}. session_id only when it is a live demo id.
  function buildBody(type, step, preset) {
    if (!EVENT_TYPES.includes(type)) return null;
    const sid = getSessionId();
    const live = typeof sid === "string" && SID_RX.test(sid);
    if (!live && type !== "demo_open") return null; // every type except demo_open needs a live session
    const body = { type };
    if (live) body.session_id = sid;
    const module = clean(getModule(preset), 40);
    if (module) body.module = module;
    const st = clean(step || type, 64);
    if (st) body.step = st;
    return body;
  }
  function fire(path, body, isSessionEvent) {
    log.push({ path, body });
    if (base === "mock") { try { adapter.record(path, body); } catch { /* silent */ } return; }
    try {
      fetch(base.replace(/\/$/, "") + path, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body), keepalive: true, mode: "cors", credentials: "omit" })
        .then((res) => { if (isSessionEvent && (res.status === 404 || res.status === 410)) stopped = true; })
        .catch(() => {});
    } catch { /* silent */ }
  }
  function sendEvent(type, step, preset, dedupe) {
    try {
      if (stopped) return;
      const body = buildBody(type, step, preset);
      if (!body) return;
      if (dedupe) {
        const key = body.type + "|" + (body.step || "") + "|" + (body.session_id || "");
        if (sent.has(key)) return;
        sent.add(key);
      }
      fire("/events", body, !!body.session_id);
    } catch { /* silent */ }
  }
  return {
    // at most one event per type+step per session
    event(type, step, preset) { sendEvent(type, step, preset, true); },
    // Ronda 5: sent every time the owner uses the VAT toggle (not deduplicated). step = the new vat_mode.
    vatModeChange(mode, preset) { sendEvent("vat_mode_change", mode, preset, false); },
    stop() { stopped = true; },
    fromGa4(name, params) { const m = mapGa4(name, params); if (m) this.event(m.type, m.step, params && params.preset); },
    feedback(useful, comment) {
      const body = { session_id: getSessionId(), useful };
      if (comment) body.comment = String(comment).slice(0, 280);
      fire("/feedback", body);
    },
    // Leads: awaited so the form can show friendly errors (validation), but never blocks the demo itself.
    async lead(body) {
      log.push({ path: "/leads", body });
      if (base === "mock") return adapter.submitLead(body);
      let res;
      try { res = await fetch(base.replace(/\/$/, "") + "/leads", { method: "POST", headers: { "Content-Type": "application/json", Accept: "application/json" }, body: JSON.stringify(body), mode: "cors", credentials: "omit" }); }
      catch { const e = new Error("NETWORK"); e.code = "NETWORK"; throw e; }
      if (!res.ok) { let d = null; try { d = await res.json(); } catch { /* ignore */ } const e = new Error((d && d.error && d.error.code) || "HTTP_" + res.status); e.code = e.message; e.status = res.status; throw e; }
      try { return await res.json(); } catch { return {}; }
    },
  };
}

// Israeli phone -> +972XXXXXXXXX (mobile 05X = 10 digits with leading 0; landlines 9 digits with leading 0). Returns "" if invalid.
export function normalizeIsraeliPhone(raw) {
  let s = String(raw || "").replace(/[\s().\-־]/g, "");
  if (s.startsWith("+972")) s = "0" + s.slice(4);
  else if (s.startsWith("00972")) s = "0" + s.slice(5);
  else if (s.startsWith("972")) s = "0" + s.slice(3);
  if (/^5\d{8}$/.test(s)) s = "0" + s;
  if (/^05\d{8}$/.test(s)) return "+972" + s.slice(1);
  if (/^0[2-489]\d{7}$/.test(s)) return "+972" + s.slice(1);
  return "";
}

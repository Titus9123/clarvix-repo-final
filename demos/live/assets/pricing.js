// Clarvix pricing engine v2 (calculate_v2). Mirrors DEMO_API.md section 4 exactly.
// Shared by the MockAdapter and the unit tests; the backend implements the same algorithm in app/pricing.py.
// Pure, synchronous, deterministic. No DOM, no network.

export const ENGINE = Object.freeze({ name: "smartquote-pricing", version: "2.0" });
export const DEFAULT_CONDITION_MULTIPLIERS = Object.freeze({ light: 1, standard: 1, moderate: 1.1, heavy: 1.25 });
export const CONDITIONS = ["light", "standard", "moderate", "heavy"];
export const VAT_LABEL = Object.freeze({
  exempt: { he: "עוסק פטור · ללא מע״מ", en: "VAT-exempt dealer · no VAT" },
  included: { he: "המחיר כולל מע״מ", en: "VAT included" },
  added: { he: "בתוספת מע״מ", en: "VAT added" },
});

export class PricingError extends Error {
  constructor(field, reason) { super(field + ": " + reason); this.field = field; this.reason = reason; this.code = "VALIDATION_ERROR"; }
}

// pricing._round2 in Python: floor(n*100 + 0.5) / 100
export function round2(n) { return Math.floor(n * 100 + 0.5) / 100; }

// pricing.pick_price in Python
export function pickPrice(low, high, condition) {
  const c = CONDITIONS.includes(condition) ? condition : "standard";
  if (c === "heavy") return round2(high);
  if (c === "moderate") {
    const mid = Math.floor((low + high) / 2 / 10 + 0.5) * 10;
    return round2(Math.min(Math.max(mid, low), high));
  }
  return round2(low);
}

export function evalCondition(cond, ctx) {
  if (!cond) return true;
  const v = ctx[cond.input];
  let ok;
  switch (cond.op) {
    case "eq": ok = v === cond.value; break;
    case "neq": ok = v !== cond.value; break;
    case "gt": ok = Number(v) > cond.value; break;
    case "gte": ok = Number(v) >= cond.value; break;
    case "lt": ok = Number(v) < cond.value; break;
    case "lte": ok = Number(v) <= cond.value; break;
    case "in": ok = Array.isArray(cond.value) && cond.value.includes(v); break;
    default: throw new PricingError("applies_when", "unknown_op");
  }
  if (ok && Array.isArray(cond.and)) ok = cond.and.every((c) => evalCondition(c, ctx));
  return ok;
}

const fmt = (n) => (Number.isInteger(n) ? n.toLocaleString("en-US") : n.toFixed(2));

// Normalize job values: apply schema defaults, reject unknown keys, check ranges/enums.
export function normalizeJob(job, schema) {
  const out = {};
  const fields = (schema && schema.job_fields) || [];
  const known = new Set(fields.map((f) => f.id));
  for (const k of Object.keys(job || {})) if (!known.has(k)) throw new PricingError("job." + k, "unknown_field");
  for (const f of fields) {
    let v = job && Object.prototype.hasOwnProperty.call(job, f.id) ? job[f.id] : f.default;
    if (v === undefined || v === null) { if (f.required) throw new PricingError("job." + f.id, "required"); continue; }
    if (f.type === "integer" || f.type === "number") {
      v = Number(v);
      if (!Number.isFinite(v) || (f.type === "integer" && !Number.isInteger(v))) throw new PricingError("job." + f.id, "invalid_number");
      if ((f.min !== undefined && v < f.min) || (f.max !== undefined && v > f.max)) throw new PricingError("job." + f.id, "out_of_range");
    } else if (f.type === "boolean") {
      if (typeof v !== "boolean") throw new PricingError("job." + f.id, "invalid_boolean");
    } else if (f.type === "enum") {
      if (!(f.options || []).some((o) => o.value === v)) throw new PricingError("job." + f.id, "invalid_option");
    } else if (f.type === "multi_enum") {
      if (!Array.isArray(v) || v.some((x) => !(f.options || []).some((o) => o.value === x))) throw new PricingError("job." + f.id, "invalid_option");
      v = [...new Set(v)].sort();
    }
    out[f.id] = v;
  }
  return out;
}

export function normalizeInputs(values, config, schema) {
  if (!values || !Array.isArray(values.lines) || values.lines.length < 1) throw new PricingError("lines", "required");
  const maxLines = (schema && schema.max_lines) || 5;
  if (values.lines.length > maxLines) throw new PricingError("lines", "too_many");
  const svc = new Map((config.services || []).map((s) => [s.id, s]));
  const lines = values.lines.map((l, i) => {
    const s = svc.get(l.service_id);
    if (!s) throw new PricingError("lines[" + i + "].service_id", "unknown_service");
    const q = Number(l.quantity);
    if (!Number.isFinite(q) || q <= 0 || q > 100000) throw new PricingError("lines[" + i + "].quantity", "out_of_range");
    if ((s.min_quantity !== undefined && q < s.min_quantity) || (s.max_quantity !== undefined && q > s.max_quantity))
      throw new PricingError("lines[" + i + "].quantity", "out_of_range");
    const line = { service_id: s.id, quantity: q };
    if (l.condition !== undefined && l.condition !== null) {
      if (!CONDITIONS.includes(l.condition)) throw new PricingError("lines[" + i + "].condition", "invalid_option");
      line.condition = l.condition;
    }
    return line;
  });
  return { lines, job: normalizeJob(values.job || {}, schema) };
}

// The engine. config = BusinessConfig, values = QuoteInputsValues, schema = QuoteInputsSchema (for job defaults/validation).
export function calculateV2(config, values, schema) {
  const inputs = normalizeInputs(values, config, schema);
  const mult = Object.assign({}, DEFAULT_CONDITION_MULTIPLIERS, config.condition_multipliers || {});
  const svc = new Map((config.services || []).map((s) => [s.id, s]));
  const reasons = [];
  // 1-2. lines
  const lines = inputs.lines.map((l) => {
    const s = svc.get(l.service_id);
    const cond = l.condition || null;
    let unit = 0, m = 1, manual = false;
    if (s.manual_review) { manual = true; reasons.push("manual_service:" + s.id); }
    else if (typeof s.price_min === "number" && typeof s.price_max === "number") unit = pickPrice(s.price_min, s.price_max, cond || "standard");
    else { m = cond ? mult[cond] : 1; unit = round2((s.price || 0) * m); }
    const qty = s.pricing_model === "flat" ? 1 : l.quantity;
    const total = manual ? 0 : round2(unit * qty);
    return { service_id: s.id, name: s.name, pricing_model: s.pricing_model, quantity: l.quantity, unit_label: s.unit_label || null,
      condition: cond, condition_multiplier: m, unit_price: manual ? 0 : unit, line_total: total, manual_review: manual };
  });
  // 3. subtotal
  const subtotal = round2(lines.reduce((a, l) => a + l.line_total, 0));
  // 4. surcharges (percent always on the lines subtotal, never compounded)
  const surcharges = [];
  for (const sc of config.surcharges || []) {
    if (!evalCondition(sc.applies_when, inputs.job)) continue;
    let amount = 0, basis = "";
    if (sc.type === "fixed") { amount = sc.amount; basis = "₪" + fmt(sc.amount); }
    else if (sc.type === "percent") { amount = round2(subtotal * sc.amount / 100); basis = sc.amount + "% × ₪" + fmt(subtotal); }
    else if (sc.type === "per_unit") {
      const units = Math.max(0, Number(inputs.job[sc.input] || 0) - (sc.free_units || 0));
      amount = round2(units * sc.amount);
      basis = fmt(units) + " × ₪" + fmt(sc.amount);
      if (typeof sc.cap === "number" && amount > sc.cap) { amount = sc.cap; basis += " (max ₪" + fmt(sc.cap) + ")"; }
    } else throw new PricingError("surcharges." + sc.id, "unknown_type");
    if (amount > 0) surcharges.push({ id: sc.id, name: sc.name, basis, amount });
  }
  const surcharges_total = round2(surcharges.reduce((a, s) => a + s.amount, 0));
  // 5. extras
  const chosen = new Set(inputs.job.extras || []);
  const qtySum = inputs.lines.reduce((a, l) => a + l.quantity, 0);
  const extras = (config.extras || []).filter((e) => chosen.has(e.id)).map((e) => ({
    id: e.id, name: e.name, amount: round2(e.per === "line_quantity" ? e.price * qtySum : e.price),
  }));
  const extras_total = round2(extras.reduce((a, e) => a + e.amount, 0));
  // 6. minimum
  const base = round2(subtotal + surcharges_total + extras_total);
  const minimum_charge = config.minimum_charge || 0;
  const minimum_adjustment = round2(Math.max(0, minimum_charge - base));
  // 7. total + VAT
  const manualRequired = reasons.length > 0;
  const total = manualRequired ? null : round2(base + minimum_adjustment);
  const mode = config.vat_mode || "exempt";
  const rate = mode === "exempt" ? 0 : (typeof config.vat_rate === "number" ? config.vat_rate : 0.18);
  let vatAmount = 0, totalWithVat = total;
  if (total !== null && mode === "included") vatAmount = round2(total - total / (1 + rate));
  if (total !== null && mode === "added") { vatAmount = round2(total * rate); totalWithVat = round2(total + vatAmount); }
  return {
    currency: "ILS", engine: { ...ENGINE }, lines, surcharges, extras,
    subtotal, surcharges_total, extras_total, minimum_charge, minimum_adjustment, total,
    vat: { mode, rate, amount: vatAmount, total_with_vat: totalWithVat, label: VAT_LABEL[mode] },
    manual_review: { required: manualRequired, reasons },
    calc_hash: "sha256:" + sha256(canonical({ engine: ENGINE.version, config: pricingSnapshot(config), inputs })),
  };
}

// ---------------------------------------------------------------- Ronda 5: owner VAT toggle (contract confirmed by PD)
// Session setting vat_mode = "exempt" (default) | "vat_added". vat_rate is a percentage (default 18, range 0-30; fixed at 18 in the demo).
// VAT is applied at the END, over everything (lines + surcharges + extras + minimum, or the owner's edited final price).
// Amounts are rounded to an integer shekel, half up. Output fields (quote response): subtotal_before_vat, vat_mode, vat_rate, vat_amount,
// total (includes VAT). With "exempt": vat_amount 0 and total === subtotal_before_vat (identical to the previous behaviour).
export const VAT_MODES = ["exempt", "vat_added"];
export const DEFAULT_VAT_RATE = 18;
export function roundShekel(n) { return Math.floor(n + 0.5 + 1e-9); }
export function normalizeVatMode(m) { return m === "vat_added" ? "vat_added" : "exempt"; }
// Accepts a rate as percentage (18) or, defensively, as a fraction (0.18).
export function normalizeVatRate(r) {
  if (typeof r !== "number" || !Number.isFinite(r)) return DEFAULT_VAT_RATE;
  const pct = r > 0 && r < 1 ? r * 100 : r;
  return Math.min(30, Math.max(0, pct));
}
export function applyVat(amountBeforeVat, vat_mode, vat_rate = DEFAULT_VAT_RATE) {
  const mode = normalizeVatMode(vat_mode);
  if (amountBeforeVat === null || amountBeforeVat === undefined) return { subtotal_before_vat: null, vat_mode: mode, vat_rate: mode === "exempt" ? 0 : normalizeVatRate(vat_rate), vat_amount: 0, total: null };
  const before = amountBeforeVat;
  if (mode === "exempt") return { subtotal_before_vat: before, vat_mode: "exempt", vat_rate: 0, vat_amount: 0, total: before };
  const rate = normalizeVatRate(vat_rate);
  const vat = roundShekel(before * rate / 100);
  return { subtotal_before_vat: before, vat_mode: "vat_added", vat_rate: rate, vat_amount: vat, total: round2(before + vat) };
}
// Reads the VAT view of a quote response. Uses the API fields when present (contract), otherwise the local mirror
// with the snapshot stored on the quote, otherwise fallbackMode (current setting) for compatibility with the API without VAT.
export function quoteVat(q, fallbackMode = "exempt", fallbackRate = DEFAULT_VAT_RATE) {
  if (!q) return null;
  const b = q.breakdown || {};
  // Ronda 6: the 1.13.2 API puts the VAT snapshot inside breakdown; earlier shapes put it on the quote.
  // Read each field from either place (breakdown first), never mix in the business' current setting when the quote has a snapshot.
  const pick = (k) => (b[k] !== undefined && b[k] !== null ? b[k] : q[k] !== undefined ? q[k] : undefined);
  let apiMode = pick("vat_mode");
  if (apiMode === undefined && q.vat && VAT_MODES.includes(q.vat.mode)) apiMode = q.vat.mode;
  const apiSub = pick("subtotal_before_vat");
  const apiVat = pick("vat_amount");
  // breakdown.total may include VAT (1.13.2) — it is never used as "before VAT".
  const base = q.final_amount ?? (b.total_before_vat ?? null) ?? (apiMode === "vat_added" ? null : b.total) ?? null;
  if (apiMode !== undefined && (apiVat !== undefined || apiSub !== undefined || apiMode === "exempt")) {
    const mode = normalizeVatMode(apiMode);
    if (mode === "exempt") {
      const sub = apiSub ?? q.final_amount ?? b.total ?? null;
      return { subtotal_before_vat: sub, vat_mode: "exempt", vat_rate: 0, vat_amount: 0, total: sub, source: "api" };
    }
    let sub = apiSub;
    let vat = apiVat;
    // "total" incl. VAT: prefer whichever of quote.total / breakdown.total equals subtotal + VAT.
    const cands = [q.total, b.total].filter((x) => x !== undefined && x !== null);
    let total = cands.find((x) => sub !== undefined && sub !== null && vat !== undefined && vat !== null && Math.abs(x - (sub + vat)) < 0.01);
    if (total === undefined) total = q.total ?? (b.total_before_vat !== undefined ? b.total : undefined);
    if (sub === undefined || sub === null) {
      if (total !== undefined && total !== null && vat !== undefined) sub = round2(total - vat);
      else sub = base;
    }
    if (vat === undefined || vat === null) vat = sub === null ? 0 : applyVat(sub, mode, pick("vat_rate")).vat_amount;
    if (total === undefined || total === null) total = sub === null ? null : round2(sub + vat);
    return { subtotal_before_vat: sub, vat_mode: mode, vat_rate: normalizeVatRate(pick("vat_rate")), vat_amount: vat, total, source: "api" };
  }
  const before = q.final_amount ?? b.total ?? null;
  const snap = q._vat_snapshot;
  const mode = snap ? snap.vat_mode : fallbackMode;
  const rate = snap ? snap.vat_rate : fallbackRate;
  return { ...applyVat(before, mode, rate), source: "mirror" };
}

export function pricingSnapshot(c) {
  return { currency: "ILS", vat_mode: c.vat_mode || "exempt", vat_rate: c.vat_rate ?? 0.18, minimum_charge: c.minimum_charge || 0,
    condition_multipliers: Object.assign({}, DEFAULT_CONDITION_MULTIPLIERS, c.condition_multipliers || {}),
    services: c.services || [], surcharges: c.surcharges || [], extras: c.extras || [] };
}

// Canonical JSON = Python json.dumps(obj, sort_keys=True, separators=(",", ":"), ensure_ascii=False)
// (backend must emit integral floats as ints, e.g. 650 not 650.0, to get the same hash).
export function canonical(v) {
  if (v === null || typeof v !== "object") return JSON.stringify(v);
  if (Array.isArray(v)) return "[" + v.map(canonical).join(",") + "]";
  return "{" + Object.keys(v).filter((k) => v[k] !== undefined).sort().map((k) => JSON.stringify(k) + ":" + canonical(v[k])).join(",") + "}";
}

// Minimal synchronous SHA-256 (UTF-8).
export function sha256(str) {
  const K = [0x428a2f98,0x71374491,0xb5c0fbcf,0xe9b5dba5,0x3956c25b,0x59f111f1,0x923f82a4,0xab1c5ed5,0xd807aa98,0x12835b01,0x243185be,0x550c7dc3,0x72be5d74,0x80deb1fe,0x9bdc06a7,0xc19bf174,0xe49b69c1,0xefbe4786,0x0fc19dc6,0x240ca1cc,0x2de92c6f,0x4a7484aa,0x5cb0a9dc,0x76f988da,0x983e5152,0xa831c66d,0xb00327c8,0xbf597fc7,0xc6e00bf3,0xd5a79147,0x06ca6351,0x14292967,0x27b70a85,0x2e1b2138,0x4d2c6dfc,0x53380d13,0x650a7354,0x766a0abb,0x81c2c92e,0x92722c85,0xa2bfe8a1,0xa81a664b,0xc24b8b70,0xc76c51a3,0xd192e819,0xd6990624,0xf40e3585,0x106aa070,0x19a4c116,0x1e376c08,0x2748774c,0x34b0bcb5,0x391c0cb3,0x4ed8aa4a,0x5b9cca4f,0x682e6ff3,0x748f82ee,0x78a5636f,0x84c87814,0x8cc70208,0x90befffa,0xa4506ceb,0xbef9a3f7,0xc67178f2];
  const bytes = new TextEncoder().encode(str);
  const l = bytes.length, nBlocks = ((l + 9 + 63) >> 6);
  const w = new Uint32Array(nBlocks * 16);
  for (let i = 0; i < l; i++) w[i >> 2] |= bytes[i] << (24 - (i % 4) * 8);
  w[l >> 2] |= 0x80 << (24 - (l % 4) * 8);
  w[nBlocks * 16 - 1] = l * 8; w[nBlocks * 16 - 2] = Math.floor(l / 0x20000000);
  let h = [0x6a09e667,0xbb67ae85,0x3c6ef372,0xa54ff53a,0x510e527f,0x9b05688c,0x1f83d9ab,0x5be0cd19];
  const W = new Uint32Array(64);
  const r = (x, n) => (x >>> n) | (x << (32 - n));
  for (let b = 0; b < nBlocks; b++) {
    for (let t = 0; t < 16; t++) W[t] = w[b * 16 + t];
    for (let t = 16; t < 64; t++) {
      const s0 = r(W[t-15],7) ^ r(W[t-15],18) ^ (W[t-15] >>> 3), s1 = r(W[t-2],17) ^ r(W[t-2],19) ^ (W[t-2] >>> 10);
      W[t] = (W[t-16] + s0 + W[t-7] + s1) >>> 0;
    }
    let [a, bb, c, d, e, f, g, hh] = h;
    for (let t = 0; t < 64; t++) {
      const S1 = r(e,6) ^ r(e,11) ^ r(e,25), ch = (e & f) ^ (~e & g), t1 = (hh + S1 + ch + K[t] + W[t]) >>> 0;
      const S0 = r(a,2) ^ r(a,13) ^ r(a,22), mj = (a & bb) ^ (a & c) ^ (bb & c), t2 = (S0 + mj) >>> 0;
      hh = g; g = f; f = e; e = (d + t1) >>> 0; d = c; c = bb; bb = a; a = (t1 + t2) >>> 0;
    }
    h = [h[0]+a, h[1]+bb, h[2]+c, h[3]+d, h[4]+e, h[5]+f, h[6]+g, h[7]+hh].map((x) => x >>> 0);
  }
  return h.map((x) => x.toString(16).padStart(8, "0")).join("");
}

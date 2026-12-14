// Asia/Jerusalem time helpers (DST-safe via Intl). Shared by the mock and the UI.
export const TZ = "Asia/Jerusalem";
export const DOW_KEYS = ["sun", "mon", "tue", "wed", "thu", "fri", "sat"];
const DOW_EN = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
const DOW_HE = ["ראשון", "שני", "שלישי", "רביעי", "חמישי", "שישי", "שבת"];
const dtf = new Intl.DateTimeFormat("en-US", { timeZone: TZ, hourCycle: "h23", year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", second: "2-digit", weekday: "short" });
const pad = (n) => String(n).padStart(2, "0");
export function parts(ms) {
  const o = {};
  for (const p of dtf.formatToParts(new Date(ms))) o[p.type] = p.value;
  return { y: +o.year, m: +o.month, d: +o.day, hh: +o.hour % 24, mm: +o.minute, ss: +o.second, dow: ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].indexOf(o.weekday) };
}
export function offsetMin(ms) {
  const p = parts(ms);
  return Math.round((Date.UTC(p.y, p.m - 1, p.d, p.hh, p.mm, p.ss) - Math.floor(ms / 1000) * 1000) / 60000);
}
export function localToMs(y, m, d, hh, mm) {
  const guess = Date.UTC(y, m - 1, d, hh, mm);
  let ms = guess - offsetMin(guess) * 60000;
  const off2 = offsetMin(ms);
  ms = guess - off2 * 60000;
  return ms;
}
export function iso(ms) {
  const p = parts(ms), off = offsetMin(ms), a = Math.abs(off);
  return p.y + "-" + pad(p.m) + "-" + pad(p.d) + "T" + pad(p.hh) + ":" + pad(p.mm) + ":" + pad(p.ss) + (off >= 0 ? "+" : "-") + pad((a / 60) | 0) + ":" + pad(a % 60);
}
export function dateStr(ms) { const p = parts(ms); return p.y + "-" + pad(p.m) + "-" + pad(p.d); }
export function addDays(ds, n) {
  const [y, m, d] = ds.split("-").map(Number);
  const t = new Date(Date.UTC(y, m - 1, d + n));
  return t.getUTCFullYear() + "-" + pad(t.getUTCMonth() + 1) + "-" + pad(t.getUTCDate());
}
export function dowOf(ds) { const [y, m, d] = ds.split("-").map(Number); return new Date(Date.UTC(y, m - 1, d)).getUTCDay(); }
export function hm(s) { const [h, m] = s.split(":").map(Number); return h * 60 + m; }
export function dayLabel(ds, lang) {
  const [, m, d] = ds.split("-");
  const w = dowOf(ds);
  return lang === "he" ? "יום " + DOW_HE[w] + " " + (+d) + "." + (+m) : DOW_EN[w] + " " + (+d) + "/" + (+m);
}
export function timeLabel(ms) { const p = parts(ms); return pad(p.hh) + ":" + pad(p.mm); }
export function hoursText(hours, lang) {
  const out = [];
  for (let i = 0; i < 7; i++) {
    const w = hours[DOW_KEYS[i]] || [];
    const name = lang === "he" ? DOW_HE[i] : DOW_EN[i];
    out.push(name + ": " + (w.length ? w.map((x) => x.open + "–" + x.close).join(", ") : (lang === "he" ? "סגור" : "closed")));
  }
  return out.join("\n");
}
export function fmtCountdown(sec) { sec = Math.max(0, Math.floor(sec)); return pad((sec / 60) | 0) + ":" + pad(sec % 60); }

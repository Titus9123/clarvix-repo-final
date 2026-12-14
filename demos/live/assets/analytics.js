// GA4 only on *.clarvix.net hosts (no inline script; gtag.js is the only third-party JS besides Turnstile).
import { GA4_ID } from "./config.js?v=1.13.2";
window.__demoEvents = window.__demoEvents || [];
let ready = false;
export function initAnalytics() {
  if (!/(^|\.)clarvix\.net$/.test(location.hostname)) return;
  window.dataLayer = window.dataLayer || [];
  window.gtag = function () { window.dataLayer.push(arguments); };
  window.gtag("js", new Date());
  window.gtag("config", GA4_ID);
  const s = document.createElement("script");
  s.async = true; s.src = "https://www.googletagmanager.com/gtag/js?id=" + GA4_ID;
  document.head.appendChild(s);
  ready = true;
}
const once = new Set();
export function track(name, params = {}, dedupeKey) {
  if (dedupeKey) { if (once.has(dedupeKey)) return; once.add(dedupeKey); }
  const clean = {};
  for (const [k, v] of Object.entries(params)) if (["string", "number", "boolean"].includes(typeof v)) clean[k] = typeof v === "string" ? v.slice(0, 100) : v;
  window.__demoEvents.push({ name, params: clean });
  if (ready && window.gtag) window.gtag("event", name, clean);
}

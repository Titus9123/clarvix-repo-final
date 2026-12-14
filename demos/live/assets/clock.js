// Mockable clock. In mock mode tests can do window.__clarvixDemo.clock.advance(ms) or load the page with ?now=<ISO>.
export function createClock(startIso) {
  let offset = 0;
  if (startIso) { const t = Date.parse(startIso); if (Number.isFinite(t)) offset = t - Date.now(); }
  return { now: () => Date.now() + offset, advance(ms) { offset += ms; }, set(ms) { offset = ms - Date.now(); } };
}

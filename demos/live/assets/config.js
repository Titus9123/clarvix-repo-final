// The only switches. Production uses the real backend (HttpAdapter); ?mock=1 forces the MockAdapter.
export const REAL_API_BASE = "https://smartquote.clarvix.net/api/demo/v1"; // day-1 host (Productos Digitales); CORS allows clarvix.net only
export const DEMO_API_BASE = REAL_API_BASE;     // "mock" | REAL_API_BASE (production default)
export function apiBase(search = location.search) { return new URLSearchParams(search).get("mock") === "1" ? "mock" : DEMO_API_BASE; }
export const SIGNUP_URL = "https://smartquote.clarvix.net/signup";
// Cloudflare Turnstile is REQUIRED by POST /sessions (fail-closed). Replace the placeholder with the real site key at deploy
// (if left as placeholder, the app falls back to GET /status → turnstile_site_key).
export const TURNSTILE_SITE_KEY = "0x4AAAAAAGvG8uCSYGPzBDKc";
// Cloudflare's official always-pass test key: used automatically in mock mode (?mock=1) and in the tests.
export const TURNSTILE_TEST_SITE_KEY = "1x00000000000000000000AA";
export const TURNSTILE_SCRIPT = "https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit";
export function turnstileSiteKey(base) { return base === "mock" ? TURNSTILE_TEST_SITE_KEY : TURNSTILE_SITE_KEY; }
export const isPlaceholderKey = (k) => !k || k.startsWith("__");
export const GA4_ID = "G-P4R22F19B8";
export const PRIVACY_URL = "https://clarvix.net/privacy";
export const WHATSAPP_URL = "https://wa.me/972534377718";
export const SAMPLES_BASE = "samples/";        // gallery + manifest.json, swap for real photos later

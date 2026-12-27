const ES_COUNTRIES = new Set([
  "AR", "BO", "CL", "CO", "CR", "CU", "DO", "EC", "ES", "GQ",
  "GT", "HN", "MX", "NI", "PA", "PE", "PR", "PY", "SV", "UY", "VE",
]);
const VALID_LANGS = new Set(["he", "en", "es"]);
const COOKIE_NAME = "clv_lang";

// Search crawlers must always receive each URL's own canonical HTML.
// Never silently swap another language's body under a different URL for bots.
const BOT_UA = /(?:googlebot|bingbot|slurp|duckduckbot|baiduspider|yandex(?:bot|images)|facebot|ia_archiver|semrushbot|ahrefsbot|mj12bot|dotbot|petalbot|applebot|chrome-lighthouse|bytespider|sogou|exabot|facebookexternalhit|twitterbot|linkedinbot|embedly|quora link preview|showyoubot|outbrain|pinterest|redditbot|slackbot|vkshare|w3c_validator|whatsapp|telegrambot)/i;

function parseCookie(header, name) {
  if (!header) return null;
  for (const part of header.split(";")) {
    const idx = part.indexOf("=");
    if (idx === -1) continue;
    if (part.slice(0, idx).trim() === name) {
      const val = part.slice(idx + 1).trim().toLowerCase();
      return VALID_LANGS.has(val) ? val : null;
    }
  }
  return null;
}

function langFromAcceptLanguage(header) {
  if (!header) return null;
  const items = header.split(",").map((part) => {
    const [tag, ...params] = part.trim().split(";");
    let q = 1;
    for (const p of params) {
      const m = p.trim().match(/^q=([0-9.]+)$/);
      if (m) q = parseFloat(m[1]);
    }
    return { tag: (tag || "").toLowerCase().split("-")[0], q: Number.isFinite(q) ? q : 0 };
  }).sort((a, b) => b.q - a.q);

  for (const { tag, q } of items) {
    if (q <= 0) continue;
    if (tag === "he" || tag === "iw") return "he";
    if (tag === "es") return "es";
    if (tag === "en") return "en";
  }
  return null;
}

function detectGeoLang(request) {
  const country = (request.headers.get("CF-IPCountry") || (request.cf && request.cf.country) || "").toUpperCase();
  if (country && country.length === 2 && country !== "XX" && country !== "T1") {
    if (country === "IL") return "he";
    if (ES_COUNTRIES.has(country)) return "es";
    return "en";
  }
  return langFromAcceptLanguage(request.headers.get("Accept-Language")) || "en";
}

function isSearchBot(request) {
  const ua = request.headers.get("User-Agent") || "";
  if (BOT_UA.test(ua)) return true;
  // Cloudflare bot management, when present
  try {
    if (request.cf && request.cf.botManagement && request.cf.botManagement.verifiedBot) return true;
  } catch (_) { /* ignore */ }
  return false;
}

function langCookieHeader(lang) {
  return COOKIE_NAME + "=" + lang + "; Path=/; Max-Age=31536000; SameSite=Lax; Secure";
}

function targetPathFor(baseRoute, lang) {
  if (baseRoute === "/") return lang === "he" ? "/" : "/" + lang;
  if (baseRoute === "/demos/crm") return lang === "he" ? "/demos/crm/" : "/demos/crm/" + lang;
  return lang === "he" ? baseRoute : "/" + lang + baseRoute;
}

function baseRouteOf(pathname) {
  const p = pathname.replace(/\/+$/, "") || "/";
  // /he.html is handled by _redirects (301 -> /); do not treat it as a geo-swap base.
  if (p === "/" || p === "/index.html" || p === "/he") return "/";
  if (p === "/one" || p === "/one.html") return "/one";
  if (p === "/reviews" || p === "/reviews.html") return "/reviews";
  if (p === "/demos/crm" || p === "/demos/crm/index.html") return "/demos/crm";
  return null;
}

function redirectToLang(url, destPath, lang) {
  const dest = new URL(destPath, url.origin);
  // Drop ?lang= after resolving to a clean language URL.
  for (const key of [...dest.searchParams.keys()]) {
    if (key.toLowerCase() === "lang") dest.searchParams.delete(key);
  }
  // Preserve other query params from the original request.
  url.searchParams.forEach((value, key) => {
    if (key.toLowerCase() === "lang") return;
    if (!dest.searchParams.has(key)) dest.searchParams.set(key, value);
  });
  return new Response(null, {
    status: 302,
    headers: {
      Location: dest.pathname + dest.search + dest.hash,
      "Set-Cookie": langCookieHeader(lang),
      "Cache-Control": "private, no-store",
      Vary: "CF-IPCountry, Accept-Language, Cookie",
      "X-Clarvix-Lang": lang,
    },
  });
}

async function route(context) {
  const { request, env, next } = context;
  if (request.method !== "GET" && request.method !== "HEAD") {
    return next();
  }

  const url = new URL(request.url);
  const path = url.pathname;
  const cleanPath = path.replace(/\/+$/, "") || "/";
  const bot = isSearchBot(request);

  // Document Processor was removed from the catalog; old links redirect to catalog home.
  if (cleanPath === "/demos/documents" || path.startsWith("/demos/documents/")) {
    return Response.redirect(new URL("/" + url.search, url.origin).toString(), 301);
  }

  // Lead Bot was removed from the catalog; old links land on Clarvix One.
  if (cleanPath === "/demos/lead-bot" || path.startsWith("/demos/lead-bot/")) {
    return Response.redirect(new URL("/one" + url.search, url.origin).toString(), 301);
  }

  // AdTech AI service pages: free geo-language on /adtech-ai (IL -> he, ES countries -> es, others -> en).
  // Explicit language URLs (/adtech-ai-es, /adtech-ai-he, /adtech-ai-ar) are never redirected.
  // Bots always get the default English asset at /adtech-ai (canonical for that URL).
  {
    const adtechMap = { "/adtech-ai": "auto", "/adtech-ai.html": "auto", "/adtech-ai-en": "en", "/adtech-ai-en.html": "en" };
    const mode = adtechMap[cleanPath];
    if (mode) {
      const adtechAsset = { he: "/adtech-ai-he.html", es: "/adtech-ai-es.html", en: "/adtech-ai.html" };
      const q = (url.searchParams.get("lang") || "").toLowerCase();
      const cookieLang = parseCookie(request.headers.get("Cookie"), COOKIE_NAME);
      let lang;
      if (VALID_LANGS.has(q)) {
        lang = q;
      } else if (bot || mode === "en") {
        lang = "en";
      } else {
        lang = cookieLang || detectGeoLang(request);
      }
      const assetResp = await env.ASSETS.fetch(new Request(new URL(adtechAsset[lang], url.origin).toString(), {
        method: request.method,
        headers: request.headers,
      }));
      const out = new Response(assetResp.body, assetResp);
      if (VALID_LANGS.has(q)) out.headers.set("Set-Cookie", langCookieHeader(q));
      out.headers.set("Vary", "CF-IPCountry, Accept-Language, Cookie");
      out.headers.set("Cache-Control", "private, no-store");
      out.headers.set("X-Clarvix-Lang", lang);
      return out;
    }
  }

  if (cleanPath === "/he" || cleanPath === "/he/one" || cleanPath === "/he/reviews" || cleanPath === "/demos/crm/he" || cleanPath === "/demos/crm/he.html") {
    const dest = cleanPath === "/he" ? "/" : (cleanPath.startsWith("/demos/crm/") ? "/demos/crm/" : cleanPath.slice(3));
    return new Response(null, {
      status: 302,
      headers: {
        Location: dest + url.search,
        "Set-Cookie": langCookieHeader("he"),
        "Cache-Control": "private, no-store",
        Vary: "CF-IPCountry, Accept-Language, Cookie",
      },
    });
  }

  // Explicit ?lang= on a known route: redirect humans (and bots) to the clean language URL.
  // Never fetch another locale's HTML under the current URL.
  const qLang = (url.searchParams.get("lang") || "").toLowerCase();
  if (VALID_LANGS.has(qLang)) {
    const base = baseRouteOf(path)
      || (cleanPath === "/en" || cleanPath === "/es" ? "/" : null)
      || (cleanPath === "/en/one" || cleanPath === "/es/one" ? "/one" : null)
      || (cleanPath === "/en/reviews" || cleanPath === "/es/reviews" ? "/reviews" : null)
      || (cleanPath === "/demos/crm/en" || cleanPath === "/demos/crm/en.html" || cleanPath === "/demos/crm/es" || cleanPath === "/demos/crm/es.html" ? "/demos/crm" : null);
    if (base) {
      return redirectToLang(url, targetPathFor(base, qLang), qLang);
    }
  }

  // Explicit language paths: serve that path's own HTML; set language cookie only.
  if (cleanPath === "/en" || cleanPath === "/en.html" || cleanPath.startsWith("/en/") || cleanPath === "/demos/crm/en" || cleanPath === "/demos/crm/en.html") {
    const resp = await next();
    const out = new Response(resp.body, resp);
    out.headers.append("Set-Cookie", langCookieHeader("en"));
    return out;
  }
  if (cleanPath === "/es" || cleanPath === "/es.html" || cleanPath.startsWith("/es/") || cleanPath === "/demos/crm/es" || cleanPath === "/demos/crm/es.html") {
    const resp = await next();
    const out = new Response(resp.body, resp);
    out.headers.append("Set-Cookie", langCookieHeader("es"));
    return out;
  }

  const base = baseRouteOf(path);
  if (!base) {
    return next();
  }

  // Crawlers always get the URL's own canonical HTML (Hebrew for /, /one, /reviews).
  if (bot) {
    const resp = await next();
    const out = new Response(resp.body, resp);
    out.headers.set("Vary", "CF-IPCountry, Accept-Language, Cookie");
    out.headers.set("Cache-Control", "private, no-store");
    out.headers.set("X-Clarvix-Lang", "he");
    return out;
  }

  const cookieLang = parseCookie(request.headers.get("Cookie"), COOKIE_NAME);
  const lang = cookieLang || detectGeoLang(request);

  if (lang === "he") {
    const resp = await next();
    const out = new Response(resp.body, resp);
    out.headers.set("Vary", "CF-IPCountry, Accept-Language, Cookie");
    out.headers.set("Cache-Control", "private, no-store");
    out.headers.set("X-Clarvix-Lang", "he");
    return out;
  }

  // Humans without an explicit language path: clean redirect to /en or /es (preserve Vary).
  // Do not return mismatched canonical HTML under the Hebrew URL.
  return redirectToLang(url, targetPathFor(base, lang), lang);
}

// Clarvix AdWatch landings: Meta and Google tracking are out of scope. Responses built by this
// middleware do not receive the path rules in _headers, so set the AdWatch CSP here as well.
const ADWATCH_PATHS = new Set(["/adtech-ai", "/adtech-ai.html", "/adtech-ai-en", "/adtech-ai-en.html", "/adtech-ai-es", "/adtech-ai-es.html", "/adtech-ai-he", "/adtech-ai-he.html", "/adtech-ai-ar", "/adtech-ai-ar.html"]);
const ADWATCH_CSP = "default-src 'self'; base-uri 'self'; object-src 'none'; frame-ancestors 'none'; form-action 'self' https://api.clarvix.net; script-src 'self' https://static.cloudflareinsights.com; style-src 'self' 'unsafe-inline' https://fonts.googleapis.com; font-src 'self' data: https://fonts.gstatic.com; img-src 'self' data:; connect-src 'self' https://api.clarvix.net https://cloudflareinsights.com; frame-src 'none'; worker-src 'self' blob:; upgrade-insecure-requests";

export async function onRequest(context) {
  const response = await route(context);
  const path = new URL(context.request.url).pathname.replace(/\/+$/, "") || "/";
  if (!ADWATCH_PATHS.has(path) || !response || (response.status >= 300 && response.status < 400)) return response;
  const out = new Response(response.body, response);
  out.headers.set("Content-Security-Policy", ADWATCH_CSP);
  return out;
}

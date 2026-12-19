const ES_COUNTRIES = new Set([
  "AR", "BO", "CL", "CO", "CR", "CU", "DO", "EC", "ES", "GQ",
  "GT", "HN", "MX", "NI", "PA", "PE", "PR", "PY", "SV", "UY", "VE",
]);
const VALID_LANGS = new Set(["he", "en", "es"]);
const COOKIE_NAME = "clv_lang";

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

function langCookieHeader(lang) {
  return COOKIE_NAME + "=" + lang + "; Path=/; Max-Age=31536000; SameSite=Lax; Secure";
}

function targetPathFor(baseRoute, lang) {
  if (baseRoute === "/") return lang === "he" ? "/" : "/" + lang;
  if (baseRoute === "/demos/crm") return lang === "he" ? "/demos/crm/" : "/demos/crm/" + lang;
  return lang === "he" ? baseRoute : "/" + lang + baseRoute;
}

function assetPathFor(baseRoute, lang) {
  if (baseRoute === "/") {
    if (lang === "en") return "/en.html";
    if (lang === "es") return "/es.html";
    return "/index.html";
  }
  if (baseRoute === "/demos/crm") {
    if (lang === "en") return "/demos/crm/en.html";
    if (lang === "es") return "/demos/crm/es.html";
    return "/demos/crm/index.html";
  }
  if (lang === "en") return "/en" + baseRoute + ".html";
  if (lang === "es") return "/es" + baseRoute + ".html";
  return baseRoute + ".html";
}

function baseRouteOf(pathname) {
  const p = pathname.replace(/\/+$/, "") || "/";
  if (p === "/" || p === "/index.html" || p === "/he" || p === "/he.html") return "/";
  if (p === "/one" || p === "/one.html") return "/one";
  if (p === "/reviews" || p === "/reviews.html") return "/reviews";
  if (p === "/demos/crm" || p === "/demos/crm/index.html") return "/demos/crm";
  return null;
}

export async function onRequest(context) {
  const { request, env, next } = context;
  if (request.method !== "GET" && request.method !== "HEAD") {
    return next();
  }

  const url = new URL(request.url);
  const path = url.pathname;
  const cleanPath = path.replace(/\/+$/, "") || "/";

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
  {
    const adtechMap = { "/adtech-ai": "auto", "/adtech-ai.html": "auto", "/adtech-ai-en": "en", "/adtech-ai-en.html": "en" };
    const mode = adtechMap[cleanPath];
    if (mode) {
      const adtechAsset = { he: "/adtech-ai-he.html", es: "/adtech-ai-es.html", en: "/adtech-ai.html" };
      const q = (url.searchParams.get("lang") || "").toLowerCase();
      const cookieLang = parseCookie(request.headers.get("Cookie"), COOKIE_NAME);
      const lang = VALID_LANGS.has(q) ? q : (mode === "en" ? (cookieLang && cookieLang !== "he" && cookieLang !== "es" ? "en" : "en") : (cookieLang || detectGeoLang(request)));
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

  const qLang = (url.searchParams.get("lang") || "").toLowerCase();
  if (VALID_LANGS.has(qLang)) {
    const base = baseRouteOf(path)
      || (cleanPath === "/en" || cleanPath === "/es" ? "/" : null)
      || (cleanPath === "/en/one" || cleanPath === "/es/one" ? "/one" : null)
      || (cleanPath === "/en/reviews" || cleanPath === "/es/reviews" ? "/reviews" : null)
      || (cleanPath === "/demos/crm/en" || cleanPath === "/demos/crm/en.html" || cleanPath === "/demos/crm/es" || cleanPath === "/demos/crm/es.html" ? "/demos/crm" : null);
    if (base) {
      const assetUrl = new URL(assetPathFor(base, qLang), url.origin);
      const assetResp = await env.ASSETS.fetch(new Request(assetUrl.toString(), {
        method: request.method,
        headers: request.headers,
      }));
      const out = new Response(assetResp.body, assetResp);
      out.headers.set("Set-Cookie", langCookieHeader(qLang));
      out.headers.set("Vary", "CF-IPCountry, Accept-Language, Cookie");
      out.headers.set("Cache-Control", "private, no-store");
      out.headers.set("X-Clarvix-Lang", qLang);
      return out;
    }
  }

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

  const assetUrl = new URL(assetPathFor(base, lang), url.origin);
  const assetResp = await env.ASSETS.fetch(new Request(assetUrl.toString(), {
    method: request.method,
    headers: request.headers,
  }));
  const out = new Response(assetResp.body, assetResp);
  out.headers.set("Vary", "CF-IPCountry, Accept-Language, Cookie");
  out.headers.set("Cache-Control", "private, no-store");
  out.headers.set("X-Clarvix-Lang", lang);
  return out;
}

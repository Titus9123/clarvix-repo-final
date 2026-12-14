# site-draft: Clarvix One rename + live demo logo (DRAFT, not pushed)

Base: `Titus9123/clarvix-repo-final` main @ 627ad81 ("Live demo: self-host Heebo font"). Local clone only: no push, no remote branch, no PR.

## Files changed
| File | Change |
|---|---|
| `index.html` | Catalog cards "01 · SmartQuote" and "03 · Smart Reception" merged into one **"01 · Clarvix One"** card (white-label for any business: photo quotes for any trade, chatbot, appointments, reminders, missed-call reply). Buttons: live demo `/demos/live/`, product page `/demos/smartquote/`, reception demo `/demos/whatsapp/`, live product `https://smartquote.clarvix.net/`. Remaining cards renumbered 02–08. Meta/OG/Twitter descriptions: SmartQuote → Clarvix One (WhatsApp reception dropped as a separate product). JSON-LD ItemList: 9 → 8 items, first item "Clarvix One". Footer link "SmartQuote" → "Clarvix One" (`/demos/live/`). No prices on the home page. |
| `catalog.js` | EN/HE meta descriptions: SmartQuote → Clarvix One. |
| `llms.txt` | Product 1 → Clarvix One with the white-label description and links to `/demos/live/`, `/demos/smartquote/`, `/demos/whatsapp/`; old "3. Smart Reception" entry removed; list renumbered. Prices ₪149/₪299 kept as before. |
| `sitemap.xml` | Added `/demos/live/`; added hreflang alternates (he, en `?lang=en`, x-default) for `/demos/live/`, `/demos/smartquote/`, `/demos/whatsapp/`. URLs unchanged, no redirects. |
| `demos/smartquote/index.html` | Title, meta description, OG/Twitter, JSON-LD names → Clarvix One, repositioned for any business; hreflang alternates added; hero eyebrow/h1/lead, noscript, CTA title; new buttons to `/demos/live/`; classic-demo button label shortened. URLs/hosts unchanged. |
| `demos/smartquote/smartquote-demo.js` | i18n (he/en/ar/es): eyebrow, h1, heroP, ctaTitle, ctaClassic, waMsg, docTitle → Clarvix One / any business; new `ctaLive` string. Plan note: EN said "Prices in USD" and ES "Precios en USD" → final ILS prices with the עוסק פטור label. |
| `demos/smartquote/classic/index.html` | Title/meta/OG/Twitter and header "CLARVIX · SMARTQUOTE" → Clarvix One classic demo. |
| `demos/whatsapp/index.html` | Title/meta/OG/Twitter → "Clarvix One"; header brand "Legal Reception" → "One"; footer "Legal Reception" → "Clarvix One"; hreflang alternates added. Page body still shows the law-office scenario ("קבלה משפטית", "CLARVIX LEGAL · v2.0") — left as is, see open points. |
| `demos/whatsapp/admin/index.html` | Title/meta/OG/Twitter "Smart Reception" → "Clarvix One". |
| `demos/live/` | Synced with `../live/` including the real Clarvix logo header (`assets/clarvix-mark.svg` added, same file as `/assets/clarvix-mark.svg?v=clarvix2`) and "Clarvix One" titles. Kept the repo's own `heebo.css`, `fonts/` and the real `TURNSTILE_SITE_KEY` in `config.js`. hreflang alternates added. |
| `scripts/verify-catalog.js` | ItemList expectation 9 → 8, asserts "Clarvix One" and no old names in the catalog, `/demos/live/` added to sitemap and link checks. |

Not changed: `_redirects` (no redirects added), `_headers`, product URLs, API hosts.

## Checks
- `node scripts/verify-catalog.js`: passed.
- Local link/asset check over the 6 touched pages: 0 broken references.
- Rules: 0 prices (₪) on the home page; no Shura, no CCTV/cameras (only the demo's forbidden-words denylist in `demos/live/assets/mock.js`).
- `scripts/validate_clarvix_i18n.py` could not run: it hard-codes `/root/work/clarvix-repo-final`.
- Known, pre-existing: `/demos/smartquote/` at 390 px has horizontal overflow (scrollWidth 664) — identical before and after this change.
- `/demos/whatsapp/` ignores `?lang=en` (stays Hebrew); pre-existing behavior.

## git diff --stat (acumulado)
```
catalog.js                          |  4 +--
 demos/live/assets/app.js            |  4 ++-
 demos/live/assets/clarvix-mark.svg  |  3 ++
 demos/live/assets/demo.css          |  8 +++++-
 demos/live/assets/i18n.js           |  8 +++---
 demos/live/index.html               |  9 ++++--
 demos/smartquote/classic/index.html | 14 ++++-----
 demos/smartquote/index.html         | 31 +++++++++++---------
 demos/smartquote/smartquote-demo.js | 17 +++++------
 demos/whatsapp/admin/index.html     |  8 +++---
 demos/whatsapp/index.html           | 19 +++++++------
 index.html                          | 57 +++++++++++++++++--------------------
 llms.txt                            | 24 ++++++++--------
 scripts/verify-catalog.js           |  8 ++++--
 sitemap.xml                         | 15 ++++++++--
 15 files changed, 131 insertions(+), 98 deletions(-)
```
Full patch: `/workspace/showroom-demos-draft/site-draft.patch`.

## Ronda 2 (14 dic 2026) — solo borrador, sin push ni publicación

### A. Páginas de demo del sitio
- **/demos/whatsapp/**: se quitó el escenario de despacho jurídico ("קבלה משפטית", "CLARVIX LEGAL", "משרד עורכי דין כהן ושות׳"). Ahora es una recepción genérica de **Clarvix One** para cualquier negocio, con el negocio ficticio **סטודיו נווה (דמו) / Neve Studio (demo)**. El menú del chat ofrece: preguntas frecuentes (horario, dirección de ejemplo, estacionamiento), el menú del negocio, reserva de cita (pide día/hora y teléfono, confirma y manda un recordatorio simulado al día siguiente) y devolución de llamada. La respuesta a llamada perdida sigue en el simulador. También se actualizaron la bandeja ("תיבת העסק"), ajustes, onboarding, la demo guiada y el admin (/demos/whatsapp/admin/), que comparte el almacenamiento. La clave de localStorage pasó a clarvix-reception-v1.
- **?lang=en** ya funciona en /demos/whatsapp/: inglés LTR; hebreo RTL por defecto. En inglés el nombre del negocio se muestra como "Neve Studio (demo)".
- **/demos/smartquote/ a 390 px**: el desbordamiento horizontal (scrollWidth 664) venía de la regla v1.6.1 ".plans{grid-template-columns:repeat(4,1fr)}", declarada después de la regla móvil y que dejaba 4 columnas de planes en el teléfono (las tarjetas .plan se salían hasta left −118). Se añadió al final del CSS una regla móvil que pone los planes en una columna. Ahora scrollWidth = 390 en he y en.
- **Cabeceras de /demos/smartquote/ y /demos/whatsapp/**: usan la composición real del showroom (clarvix-mark.svg 34×42 + dos líneas: eyebrow + **Clarvix One**). El texto es idéntico en he/en y solo cambia de lado. Se quitó el style= inline del logo de smartquote. En whatsapp, a 420 px o menos se oculta el enlace "← לקטלוג" para que la cabecera quepa (antes desbordaba a 472 px).

### B. Endpoints 1.13.0 en live/ y site-draft/demos/live/ (mismo código; se conservan la clave real de Turnstile y Heebo del sitio)
- Nuevo assets/telemetry.js.
- **POST /events** {session_id, type, module, step}: fire-and-forget con fetch keepalive, todos los errores se ignoran y nunca bloquea la UI. Máximo un evento por type+step por sesión. Se mapea desde los eventos GA4 existentes: view→demo_open; demo_start / preset_selected / business_configured→module_selected; quote_calculated→quote_shown; slot_booked→appointment_booked; demo_complete→demo_completed; cta_trial_click→cta_clicked; el resto de demo_step→step_reached. module = quote / reception / both / none.
- **POST /feedback** {session_id, useful: yes|maybe|no, comment? ≤280}: aparece un toque discreto al final del demo (banner de fin y pantalla de expiración): "עזר לכם? כן / אולי / לא" / "Was this helpful? Yes / Maybe / No", con comentario opcional y estado de agradecimiento. Los errores son silenciosos.
- **POST /leads**: el CTA final ahora dice "נסו בחינם עם העסק שלכם / Try it free with your business" y abre un diálogo que se puede cerrar y no bloquea el demo.
  - Campos: nombre; tipo de negocio (presets + "otro" con texto libre); teléfono de WhatsApp (formato israelí, se normaliza a +972); interés (quote / reception / both); casilla de consentimiento obligatoria.
  - Texto visible junto a la casilla, he/en: "הפרטים שלכם משמשים רק כדי ליצור איתכם קשר בנוגע ל-Clarvix One, נשמרים לכל היותר 12 חודשים ונמחקים לפי בקשה." / "Your details are used only to contact you about Clarvix One, kept for at most 12 months, and deleted on request." Enlace a https://clarvix.net/privacy. El demo solo tiene he/en.
  - Turnstile propio en el diálogo: token nuevo para cada envío y reinicio tras cada uso.
  - Errores amables en he/en (validación, consentimiento, Turnstile, fallo de API). Estado de éxito.
  - El botón existente de "registro con handoff" queda como opción secundaria.
- **MockAdapter**: se añadieron record() y submitLead() con validación. ?api_fail=events,feedback,leads simula fallos.
- **e2e**: 6 pruebas nuevas (eventos + dedupe, fallo silencioso de eventos, feedback he con fallo silencioso, feedback en a 390, formulario de leads con validación/consentimiento/éxito/cierre/secundario, fallo de API de leads en en). El test del flujo moving ahora pasa por la opción secundaria para llegar al handoff.

### Privacidad y CSP
- Sección **"Demo leads"** añadida a privacy-policy-he.html (nueva §10), privacy-policy.html (§11) y privacy-policy-es.html (§11).
  - Qué se guarda: nombre, tipo de negocio y número de WhatsApp.
  - Conservación: 12 meses.
  - Analítica anónima del demo: 90 días.
  - Sesiones del demo: se borran a los 30 minutos.
  - Borrado: por WhatsApp https://wa.me/972534377718 o por el email existente del sitio, contact@clarvix.net.
- scripts/verify-catalog.js: las páginas de privacidad estaban en la lista de "preservadas" y CHANGES.md no estaba permitido. Se actualizó para permitir estos cambios pedidos.
- **_headers /demos/live/***: ya cumplía. connect-src incluye https://smartquote.clarvix.net; script-src y frame-src incluyen https://challenges.cloudflare.com; los dominios de GA4 siguen permitidos (googletagmanager, google-analytics, analytics.google.com, doubleclick). No se cambió.

### Nota
- https://clarvix.net/privacy hoy devuelve el HTML del catálogo (fallback), no la política. Conviene revisar el redirect antes de publicar.
- _redirects: /privacy y /privacy/ → /privacy-policy-he.html (301), /en/privacy → /privacy-policy.html. Antes /privacy devolvía el catálogo.
- _headers: /demos/live/* con Cache-Control: no-cache (revalida por ETag). Los módulos JS no llevan versión y con max-age=14400 los visitantes que volvían veían el JS viejo (sin feedback ni leads).

## Ronda 3 (14 dic 2026) — solo borrador, sin push ni publicación

### Bug 3 — atributo duplicado
- /demos/whatsapp/: `#backCatalog` tenía `class` dos veces (`class="ghost" ... class="ghost back-catalog"`); el navegador se quedaba con el primero y perdía `back-catalog` (el enlace no se ocultaba a ≤420 px). Ahora: `<a id="backCatalog" class="ghost back-catalog" href="https://clarvix.net/">`.
- Escaneo con parser de los 122 HTML del sitio: era el único atributo duplicado.

### Bug 4 — restos de "Legal" en /demos/whatsapp/admin/
- Cabecera: composición real de Clarvix (clarvix-mark.svg + "Clarvix · reception demo" + **Clarvix One**). "CLARVIX LEGAL · ADMINISTRATION" → "CLARVIX ONE · ADMINISTRATION".
- Nombre del negocio: **סטודיו נווה (דמו)** / **Neve Studio (demo)**, igual que la página de recepción. Textos "מרכז הפעילות של המשרד" / "תיבת המשרד" sustituidos por textos genéricos del negocio ("מרכז הפעילות של העסק" / "תיבת העסק", en inglés "Business activity center").
- admin/enhancements.js reescrito: idioma desde `?lang=` → `clarvix-reception-v1` → he; diccionarios he/en; traducción de textos dinámicos en inglés; el cambio de idioma guarda y recarga para volver limpio a hebreo. Se dejó de usar la clave antigua clarvix-legal-v2.
- admin/admin.js: ids `lawyer1/2` → `staff1/2`; al guardar en inglés se vuelven a guardar los valores en hebreo (negocio, días, mensaje de llamada perdida, nombres del equipo).
- /demos/whatsapp/app.js: `?lang=en|he` se guarda en localStorage para que el admin herede el idioma.
- Cabecera de /demos/whatsapp/ a ≤400 px: el bloque del logo + EN/Reset no cabían en una fila y las acciones salían de la barra fija de 66 px. Regla móvil: una sola fila y composición algo más compacta. Cache bump `styles.css?v=6`, `app.js?v=6`, `admin.js?v=2.4`, `admin/enhancements.js?v=4`.
- Restos "Law Firms / משרדי עורכי דין": solo en template.html, texts.json, i18n.js y herramientas de generación (extract_dict.js, inject_he.js, reconstruct_template.js). No se tocaron en esta ronda; decidir si se limpian.

### Bug 5 — CSP
- _headers, regla global: se añadió `https://analytics.google.com` a connect-src (el comodín `*.analytics.google.com` no cubre el host sin subdominio). El resto ya estaba: www.google.com, stats.g.doubleclick.net, *.google-analytics.com, *.analytics.google.com, cloudflareinsights.com en connect-src y static.cloudflareinsights.com en script-src. Comprobado con `wrangler pages dev`: GA4 envía a analytics.google.com/g/collect y stats.g.doubleclick.net sin errores de CSP.
- La regla /demos/live/* (con Cache-Control: no-cache) no se cambió.

### Versión de assets del demo en vivo (1.13.1)
- Los navegadores que ya tenían el JS viejo (max-age=14400, módulos sin versión) seguían mostrando la cabecera antigua con logo-dot; no-cache no sirve para una copia ya guardada. Ahora todas las URLs llevan `?v=1.13.1`: index.html (assets/app.js, assets/demo.css, heebo.css), todos los imports relativos entre módulos y las fuentes woff2 de heebo.css.
- Nuevo `demos/live/bump-version.py` (copia idéntica en ../live/): `python3 bump-version.py 1.13.2` para la próxima release y `python3 bump-version.py --check` para verificar. Idempotente.
- ../live/ (fuera de site-draft, no entra en este patch) recibió la misma versión y el mismo script; documentado en ../live/README.md.

### Otros
- scripts/verify-catalog.js: se añadieron los 3 redirects de privacidad de la ronda 2 (/privacy, /privacy/ → /privacy-policy-he.html; /en/privacy → /privacy-policy.html).

## Ronda 4 (14 dic 2026): compatibilidad con la API 1.13.1. Solo borrador, sin push ni publicación

Cambios aplicados igual en `demos/live/` y en `../live/`. Las dos carpetas tienen el mismo código salvo la site key de Turnstile.

### Demo en vivo (assets/app.js, i18n.js, mock.js)
- **Líneas de la cotización**: se muestra `lines[].condition_label`, que la API 1.13.1 ya manda traducido. Si no viene (API 1.13.0), se usa la traducción local del enum (`cond_light/standard/moderate/heavy` en i18n.js). Si la línea no tiene condición, no se muestra nada. El enum en crudo (`moderate`, etc.) ya no aparece nunca. En el fallback se mantiene el comportamiento anterior de no mostrar "standard".
- **basis de los recargos**: se concatena tal cual, porque ahora llega traducido según Accept-Language. No había ningún "מ-" fijo en el código. Si `basis` viene vacío, no se pintan los paréntesis.
- **Accept-Language**: el adaptador HTTP ya lo mandaba en todas las peticiones con el idioma del demo (he/en), y `applyLang()` lo actualiza al cambiar de idioma. No hizo falta cambiar nada. El mock también usa su idioma actual.
- **label del lead**: ya se usaba `l.label` directamente, y la API lo manda traducido. Sin cambios.
- **Lista del dueño**: el estado de la cita (confirmed, scheduled, pending, cancelled, completed, no_show, rescheduled) y el tipo de recordatorio (day_before, hour_before, 24h, 2h, 1h, same_day) se traducen con claves nuevas en i18n.js (he/en). Un valor desconocido no se muestra en crudo. Las fechas y horas usan `dayLabel`/`timeLabel` de time.js mediante `whenText()`, que nunca muestra un ISO crudo. Las fechas ya se formateaban así; se unificó en el helper.
- **mock.js**: `_quoteOut` añade `condition_label` traducido y genera `basis` traducido: en he "10% מ-₪2,620", en en "10% of ₪2,620", y "(עד ₪…)" / "(max ₪…)". Se calcula al responder, así que sigue el idioma actual.
- **e2e**: 3 pruebas nuevas.
  - EN: condition_label "Moderate", basis "10% of ₪", ninguna letra hebrea en las líneas de la cotización, "Confirmed" y "Day before" en la lista del dueño, sin fechas ISO.
  - HE: sin light/standard/moderate/heavy/confirmed/scheduled/day_before ni fechas ISO en las líneas ni en la lista del dueño, y condition_label "בינוני".
  - Compatibilidad con 1.13.0: se simula una respuesta sin condition_label y se comprueba que sale la traducción local y no el enum.
- Versión de assets: sigue en `?v=1.13.1` (`bump-version.py --check` OK en las dos carpetas).

### Archivos internos con "Law Firms" en la raíz
- `template.html`, `texts.json`, `i18n.js`, `extract_dict.js`, `inject_he.js` y `reconstruct_template.js` se sirven públicamente. Se comprobó con rg que ninguna página ni script publicado los usa. Solo los usan las herramientas Node `build_html.js` / `extract_trans.js` y documentos en docs/. `demos/live/assets/i18n.js` es otro archivo y no se toca.
- Los archivos siguen en el repo, pero ya no se sirven:
  - `.assetsignore` no sirve aquí: solo funciona en Workers static assets, y `wrangler pages deploy` / Cloudflare Pages no lo leen.
  - Las reglas 404 de `_redirects` tampoco sirven: Cloudflare Pages no admite reescrituras 404 ("Rewrites (other status codes) ❌"). En local, wrangler las marca como "invalid redirect rule".
  - Por eso se añadieron en `_redirects` reglas **301 hacia `/`** para `/template.html`, `/template` (la URL sin extensión, que también respondía 200), `/texts.json`, `/i18n.js`, `/extract_dict.js`, `/inject_he.js` y `/reconstruct_template.js`. Comprobado con `wrangler pages dev`: las 7 devuelven 301 a `/` y ya no aparece "Law Firms".
- scripts/verify-catalog.js: las 7 reglas nuevas se añadieron a `expectedRedirects`.

## Ronda 5 (14 dic 2026): el dueño puede añadir IVA del 18 %. Solo local, sin push ni publicación

Pedido de Albert: "Hay solo que agregar la opción para el dueño de agregar iva del 18% al precio". Base: origin/main `023d077` (ya incluye las rondas 1–4). Aplicado igual en `demos/live/` y en `../live/`.

Contrato **confirmado por Productos Digitales**: ajuste `vat_mode` = `"exempt"` (por defecto) | `"vat_added"`; `vat_rate` 18 (0–30, fijo en 18 en el demo); IVA al final sobre todo; la cotización añade `subtotal_before_vat`, `vat_mode`, `vat_rate`, `vat_amount`, `total` (con IVA), con snapshot por cotización; `PATCH /api/demo/v1/sessions/{demo_id}/settings {"vat_mode"}`; evento `vat_mode_change`. Documentado en `../DEMO_API.md` §16 y `../demo-api.openapi.yaml` (fuera de site-draft, no entran en este patch).

- **pricing.js**: `applyVat()`, `quoteVat()` (usa los campos de la API si vienen; si no, el espejo local), `roundShekel()` (half-up). `calculateV2` no cambia. Tests nuevos: exento sin cambios; 3,324 → IVA 598, total 3,922; redondeos (184.5 → 185); snapshot y campos API/fallback.
- **Panel del dueño**: tarjeta "מע״מ" con "עוסק פטור / עוסק מורשה (מע״מ 18%)" (en: "VAT-exempt dealer / VAT-registered dealer (18% VAT)"). Llama a `PATCH …/settings`; si el backend responde 404/405/501, sigue con el espejo local. Envía `vat_mode_change` (sin deduplicar) en cada cambio.
- **Cotización con IVA**: "סה״כ לפני מע״מ", "מע״מ 18%", "סה״כ כולל מע״מ", etiqueta "כולל מע״מ 18%" (en sus equivalentes). Importes de IVA en shekels enteros con separador de miles. La vista previa del formulario muestra el total con IVA. Pie: "כל המחירים בש״ח · עוסק מורשה · כולל מע״מ 18%". El mensaje de aprobación dice "כולל מע״מ 18%" en lugar de "עוסק פטור · ללא מע״מ".
- **Snapshot**: las cotizaciones creadas antes del cambio conservan su modo. En el mock se guarda al crear la cotización; si la API no devuelve los campos, el front guarda un snapshot local la primera vez que ve cada cotización.
- **mock.js**: implementa `patchSettings`/`getSettings`, expone `settings` en el negocio, añade los campos de IVA a la cotización y acepta `vat_mode_change` en eventos.
- **Supuestos**: el IVA se calcula sobre el importe final mostrado, incluido el precio editado por el dueño (ese precio se interpreta como importe antes de IVA). `vat_rate` se devuelve como porcentaje (18). Si llegara como fracción (0.18), el front lo normaliza. Los campos antiguos `breakdown.vat` no cambian.
- **e2e**: 2 pruebas nuevas (he y en): interruptor, pie, snapshot de la cotización anterior, evento, nueva cotización con IVA y vuelta a exento.

## Ronda 6 — QA de producción 1.13.2 (local, sin push) · versión de assets 1.13.3

Aplicado en `site-draft/demos/live` y `/workspace/showroom-demos-draft/live`.

### Arreglado en el front
- **Polling / sesión caducada**: el polling de chat es cada **2,5 s** (antes un navegador sondeaba cada 1 s una sesión caducada). Ante 401/404/410 o `SESSION_EXPIRED` se muestra "demo terminada", se detiene el polling, se anula la sesión y se detiene la telemetría. El chequeo del contador al llegar a 0 se hace **una sola vez** (`expiryChecked`); antes se repetía cada segundo si el error no era SESSION_EXPIRED.
- **Telemetría** (`telemetry.js`): solo tipos `demo_open, module_selected, step_reached, quote_shown, appointment_booked, demo_completed, cta_clicked, vat_mode_change`; solo props `session_id, type, module, step` (module ≤40, step ≤64); sin sesión solo `demo_open`; deja de enviar si un evento de sesión recibe 404/410. **Regresión corregida**: la reescritura dejó `sid()` sin definir en `feedback()` (ReferenceError al enviar feedback); ahora usa `getSessionId()`.
- **PATCH /settings**: envía `Authorization: Bearer` (igual que el resto de rutas de sesión). Si la respuesta trae `events` con `vat_mode_change`, el front no lo duplica.
- **Bug 1 — doble IVA en la tarjeta**: `quoteVat` ahora lee cada campo (`subtotal_before_vat`, `vat_mode`, `vat_rate`, `vat_amount`, `total`) del `breakdown` o de la cotización (fusionando ambos) y usa los valores de la API tal cual; `breakdown.total` nunca se usa como "antes de IVA". "total" se elige entre `quote.total`/`breakdown.total` como el que coincide con subtotal+IVA. Ver triage: en 1.13.2 de producción `quoteVat` solo miraba campos de primer nivel.
- **Bug 2 — snapshot por cotización**: `stampVat` considera también `breakdown.vat_mode`; una cotización con snapshot `exempt` se muestra exenta aunque el negocio esté ahora en `vat_added`. Si la API no devuelve el snapshot en accept/approve, es backend (ver triage).
- **Bug 3 — panel del dueño**: el panel mostraba solo `quotes[0]`; ahora lista **todas** las cotizaciones del lead, la más nueva primero (orden independiente del orden de la API). Además el panel se refresca cuando el polling trae mensajes nuevos y al abrir la pestaña del dueño.
- **Bug 4 — "מרחק (ק״מ) (ק״מ)"**: la etiqueta de la API ya incluye la unidad; `fieldLabel()` no la añade otra vez.
- **Bug 6 — unidad singular junto a cantidad > 1**: el editor pluraliza unidades conocidas (יחידה→יחידות, פריט→פריטים, חדר→חדרים, ארגז→ארגזים, item→items…) cuando la cantidad es > 1.
- Versionado: `python3 bump-version.py 1.13.3` en ambas carpetas; `--check` OK.

### Triage (front / backend)
| # | Bug | Lado | Evidencia |
|---|-----|------|-----------|
| 1 | Doble IVA en tarjeta | **Front** | 1.13.2 prod: `quoteVat` leía solo `q.vat_mode`/`q.vat_amount` de primer nivel; si la API 1.13.2 manda el snapshot dentro de `breakdown`, caía al espejo local y aplicaba 18% sobre `final_amount`/`breakdown.total` (ya con IVA): 2.006 → +361 → 2.367. Si PD confirma que esos campos vienen en primer nivel con los valores correctos (1700/306/2006), entonces habría que revisar el backend. |
| 2 | Cotización exenta muestra IVA después | **Front** (si accept/approve devuelven el snapshot) / **Backend** si no lo devuelven | `stampVat` solo miraba `q.vat_mode` de primer nivel; sin él guardaba el ajuste *actual* del negocio como snapshot. El texto "כולל מע״מ 18%" en EN viene de `vatMsgText`, que sustituye la frase hebrea cuando la burbuja es texto guardado en hebreo (ver bug 7). PD: confirmar que `vat_mode`/`vat_rate` snapshot vuelven en las respuestas de accept y approve (chat y owner/leads). |
| 3 | Panel no lista #529452 | **Front** (parcial) | `leadView` usaba `l.quotes[0]` y el polling no refrescaba el panel. Si `owner/leads` no devuelve la cotización nueva, es backend: PD debe verificar la respuesta de `GET /sessions/{id}/owner/leads`. |
| 4 | Unidad duplicada en distancia | **Front** | `presets/moving` devuelve `label: "מרחק (ק״מ)"` y `unit: "ק״מ"`; `app.js` concatenaba `" (" + unit + ")"`. |
| 5 | "ל-יום שלישי" | **Backend** | El texto del `slot_picker` lo genera el servidor; el mock dice "זמנים פנויים ל" + día (sin guion ni "הנה"). PD: "הנה זמנים פנויים ליום שלישי 15.12:". |
| 6 | "יחידה" singular | **Front** (visualización) | `presets/moving`: `unit_label` de `disassembly`/`heavy_item` = "יחידה" (singular); el editor mostraba `svc.unit_label` sin pluralizar. |
| 7 | Burbujas en hebreo tras cambiar a EN | **Backend** (casi todo) | El front pinta `m.text`, `buttons[].title` y `l.label` tal cual llegan; al cambiar idioma vuelve a pedir `GET chat/messages`. El mock traduce al vuelo (`textL`), producción devuelve texto guardado en el idioma de creación. PD: enviar `msg_key` + params, o `text`/`title` en ambos idiomas (`{he, en}`), para saludo, instrucciones, fotos, resumen de análisis, "שלחתי את הפרטים", "קיבלנו!", líneas de IVA, aprobación, "אישור ✔", "אישרתם", oferta de cita, horarios, "התור נקבע", botones "שינוי תור"/"ביטול", lead "לקוח דמו", "פגישת ייעוץ". |
| 8 | 400 "csrf-header absent" en POST /events | **Backend** (probable) | El front nunca envía cabecera CSRF (todos los POST /events llevan solo `Content-Type: application/json`), y el preflight de prod permite solo `Authorization, Content-Type, Idempotency-Key`: una cabecera CSRF sería bloqueada por CORS. Hoy POST /events sin esa cabecera → 201. |

### Tests
- pricing: 22/22 · e2e mock: 21/21 (nuevos R6 he/en: etiqueta de distancia, plural de unidad, panel con ambas cotizaciones, sin doble IVA, snapshot exento) · r6 unit: 4/4 (whitelist telemetría, solo demo_open sin sesión, feedback con session_id, Bearer en PATCH).
- El test 1.13.0 de eventos se ajustó al contrato: `demo_open` puede ir sin `session_id`.

Capturas: `/workspace/showroom-demos-draft/site-draft-screens-e/` (tarjeta con IVA he 1440/390, en 1440).


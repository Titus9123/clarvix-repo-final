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

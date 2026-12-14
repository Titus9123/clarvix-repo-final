(function () {
'use strict';
var LANGS = ['he', 'en', 'ar', 'es'];
var DIRS = { he: 'rtl', en: 'ltr', ar: 'rtl', es: 'ltr' };
var LOCS = { he: 'he-IL', en: 'en-GB', ar: 'ar-u-nu-latn', es: 'es-ES' };
var lang = 'he';
var LKEY = 'clarvix.sqwl.lang.s'; // v1.9: Hebrew by default; ?lang= or a choice made in this session only
try { var qLang = new URLSearchParams(location.search).get('lang'), sLang = sessionStorage.getItem(LKEY);
  if (LANGS.indexOf(qLang) >= 0) { lang = qLang; sessionStorage.setItem(LKEY, qLang); } else if (LANGS.indexOf(sLang) >= 0) lang = sLang; } catch (e) {}
var li = function () { return LANGS.indexOf(lang); };
var L = function (a) { return typeof a === 'string' ? a : (a[li()] || a[1]); };
var $ = function (s, r) { return (r || document).querySelector(s); };
var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
function h(tag, props) {
  var e = document.createElement(tag);
  if (props) for (var k in props) {
    var v = props[k];
    if (k === 'class') e.className = v;
    else if (k === 'text') e.textContent = v;
    else if (k.indexOf('on') === 0) e.addEventListener(k.slice(2), v);
    else if (v === true) e.setAttribute(k, '');
    else if (v !== false && v != null) e.setAttribute(k, v);
  }
  for (var i = 2; i < arguments.length; i++) {
    var c = arguments[i];
    if (Array.isArray(c)) c.forEach(function (x) { if (x != null) e.append(x); });
    else if (c != null) e.append(c);
  }
  return e;
}
var money = function (n) { return '\u2066₪' + Math.round(n).toLocaleString('en-US') + '\u2069'; };
var moneyEl = function (n) { return h('span', { class: 'money', text: '₪' + Math.round(n).toLocaleString('en-US') }); };

/* ---------- UI strings [he, en, ar, es] ---------- */
var T = {
  brandEyebrow: ['Clarvix · דף המוצר', 'Clarvix · product page', 'Clarvix · صفحة المنتج', 'Clarvix · página del producto'],
  skip: ['דלגו לתוכן', 'Skip to content', 'تخطَّ إلى المحتوى', 'Saltar al contenido'],
  back: ['← כל ההדגמות', '← All demos', '← كل العروض', '← Todas las demos'],
  eyebrow: ["דמו חי · פלטפורמה במיתוג שלכם לכל עסק","Live demo · white-label platform for any business","عرض حي · منصة بعلامتكم لأي عمل","Demo en vivo · plataforma con tu marca para cualquier negocio"],
  h1: ["Clarvix One: הצעות מחיר מתמונות, צ׳טבוט, תורים ותזכורות בוואטסאפ לכל עסק","Clarvix One: photo quotes, chatbot, appointments and reminders on WhatsApp for any business","Clarvix One: عروض أسعار من الصور، روبوت محادثة، مواعيد وتذكيرات عبر واتساب لأي عمل","Clarvix One: presupuestos por foto, chatbot, citas y recordatorios por WhatsApp para cualquier negocio"],
  heroP: ["לקוח שולח תמונות בוואטסאפ, הבוט שואל שאלות קצרות ומחשב מחיר מהמחירון שלכם — בלי AI שממציא מחירים. אותו עוזר עונה על שאלות, קובע תורים, שולח תזכורות ומחזיר הודעה לשיחות שלא נענו. אתם מאשרים בלחיצה מה-CRM בנייד, עם הלוגו והצבעים שלכם. נסו הכול כאן, בזמן אמת.","A customer sends photos on WhatsApp, the bot asks a few short questions and prices the job from your own price list — no AI inventing prices. The same assistant answers questions, books appointments, sends reminders and replies to missed calls. You approve in one tap from the mobile CRM, with your logo and colors. Try it all here, live.","يرسل الزبون صورًا عبر واتساب، فيسأل البوت أسئلة قصيرة ويحسب السعر من قائمة أسعاركم — دون ذكاء اصطناعي يخترع الأسعار. المساعد نفسه يجيب على الأسئلة ويحجز المواعيد ويرسل التذكيرات ويرد على المكالمات الفائتة. توافقون بنقرة من الـCRM على الهاتف، بشعاركم وألوانكم. جرّبوا كل شيء هنا مباشرة.","El cliente envía fotos por WhatsApp, el bot hace unas preguntas cortas y calcula el precio con tu propia tarifa — sin IA que invente precios. El mismo asistente responde preguntas, agenda citas, envía recordatorios y contesta llamadas perdidas. Apruebas con un toque desde el CRM móvil, con tu logo y colores. Pruébalo todo aquí, en vivo."],
  ctaTry: ['נסו את הדמו ↓', 'Try the live demo ↓', 'جرّب العرض ↓', 'Prueba la demo ↓'],
  ctaWa: ['דברו איתנו בוואטסאפ', 'Talk to us on WhatsApp', 'تحدثوا معنا على واتساب', 'Hablemos por WhatsApp'],
  safe: ['סימולציה בדפדפן בלבד — לא נשלחות הודעות אמיתיות ושום מידע לא יוצא מהמכשיר שלכם.', 'Browser-only simulation — no real messages are sent and nothing leaves your device.', 'محاكاة داخل المتصفح فقط — لا تُرسل رسائل حقيقية ولا يغادر أي شيء جهازكم.', 'Simulación solo en el navegador: no se envían mensajes reales y nada sale de tu dispositivo.'],
  nav1: ['1 · סטודיו מותג', '1 · Brand Studio', '1 · استوديو العلامة', '1 · Estudio de marca'],
  nav2: ['2 · וואטסאפ + CRM חי', '2 · Live WhatsApp + CRM', '2 · واتساب + CRM مباشر', '2 · WhatsApp + CRM en vivo'],
  nav3: ['3 · פורטל "העסק שלי"', '3 · “My Business” portal', '3 · بوابة «عملي»', '3 · Portal «Mi negocio»'],
  nav4: ['4 · מחירים', '4 · Plans', '4 · الخطط', '4 · Planes'],
  aTitle: ['סטודיו מותג חי', 'Live White-Label Brand Studio', 'استوديو العلامة التجارية المباشر', 'Estudio de marca white-label en vivo'],
  aSub: ['בחרו עסק לדוגמה או הקלידו את השם, הסלוגן והצבעים שלכם — הטלפון וה-CRM למטה משתנים באותו רגע.', 'Pick a sample business or type your own name, tagline and colors — the phone and the CRM below change instantly.', 'اختاروا عملاً تجريبياً أو اكتبوا اسمكم وشعاركم وألوانكم — يتغير الهاتف والـ CRM أدناه فوراً.', 'Elige un negocio de ejemplo o escribe tu nombre, lema y colores: el teléfono y el CRM de abajo cambian al instante.'],
  aPreset: ['עסקים לדוגמה', 'Sample businesses', 'أعمال تجريبية', 'Negocios de ejemplo'],
  aYours: ['המותג שלכם', 'Your brand', 'علامتكم', 'Tu marca'],
  aName: ['שם העסק', 'Business name', 'اسم العمل', 'Nombre del negocio'],
  aTag: ['סלוגן', 'Tagline', 'الشعار النصي', 'Lema'],
  aColP: ['צבע ראשי', 'Primary color', 'اللون الأساسي', 'Color principal'],
  aColA: ['צבע הדגשה', 'Accent color', 'لون التمييز', 'Color de acento'],
  aLogo: ['העלאת לוגו (אופציונלי, נשאר בדפדפן שלכם)', 'Upload a logo (optional, stays in your browser)', 'رفع شعار (اختياري، يبقى في متصفحكم)', 'Sube un logo (opcional, se queda en tu navegador)'],
  aClearLogo: ['הסרת לוגו', 'Remove logo', 'إزالة الشعار', 'Quitar logo'],
  aReset: ['איפוס לעסק לדוגמה', 'Reset to sample', 'إعادة للنموذج', 'Restablecer ejemplo'],
  aKit: ['ערכת המותג שנוצרת אוטומטית', 'Brand kit generated automatically', 'حزمة العلامة تُنشأ تلقائياً', 'Kit de marca generado automáticamente'],
  aTab: ['לשונית דפדפן + פאביקון', 'Browser tab + favicon', 'تبويب المتصفح + أيقونة', 'Pestaña + favicon'],
  aPwa: ['אייקון אפליקציה (PWA)', 'App icon (PWA)', 'أيقونة التطبيق (PWA)', 'Icono de app (PWA)'],
  aUi: ['כפתורים וצבעים', 'Buttons & colors', 'الأزرار والألوان', 'Botones y colores'],
  aBtnP: ['ראשי', 'Primary', 'أساسي', 'Principal'], aBtnA: ['הדגשה', 'Accent', 'تمييز', 'Acento'], aBtnO: ['מתאר', 'Outline', 'محيط', 'Contorno'],
  aMini: ['כותרת הלקוח', 'Customer-facing header', 'ترويسة العميل', 'Cabecera del cliente'],
  aSee: ['↓ גללו למטה כדי לראות את הטלפון וה-CRM עם המותג הזה.', '↓ Scroll down to see the phone and the CRM wearing this brand.', '↓ مرّروا للأسفل لرؤية الهاتف والـ CRM بهذه العلامة.', '↓ Baja para ver el teléfono y el CRM con esta marca.'],
  bTitle: ['סימולציית וואטסאפ + CRM ממותג, זה לצד זה', 'WhatsApp quoting simulation + branded CRM, side by side', 'محاكاة عروض واتساب + CRM بعلامتكم جنباً إلى جنب', 'Simulación de cotización por WhatsApp + CRM de marca, lado a lado'],
  bSub: ['בחרו תרחיש לקוח או כתבו הודעה משלכם. הבוט שואל, מחשב מחיר מדויק ופותח ליד חדש ב-CRM — ואתם מאשרים בלחיצה.', 'Pick a customer scenario or type your own message. The bot asks, calculates an exact price and opens a lead in the CRM — you approve in one tap.', 'اختاروا سيناريو عميل أو اكتبوا رسالتكم. يسأل البوت ويحسب سعراً دقيقاً ويفتح عميلاً محتملاً في الـ CRM — وأنتم توافقون بنقرة.', 'Elige un escenario o escribe tu mensaje. El bot pregunta, calcula un precio exacto y abre un lead en el CRM; tú lo apruebas con un toque.'],
  bPick: ['תרחישי לקוח', 'Customer scenarios', 'سيناريوهات العميل', 'Escenarios de cliente'],
  bCustom: ['או כתבו הודעת לקוח משלכם', 'Or type your own customer message', 'أو اكتبوا رسالة عميل بأنفسكم', 'O escribe tu propio mensaje de cliente'],
  bSend: ['שלחו', 'Send', 'إرسال', 'Enviar'],
  bAuto: ['שליחה אוטומטית בלי אישור בעלים', 'Auto-send without owner approval', 'إرسال تلقائي دون موافقة المالك', 'Enviar automáticamente sin aprobación del dueño'],
  bReplay: ['↻ הפעלה מחדש', '↻ Replay', '↻ إعادة', '↻ Repetir'],
  bPhone: ['📱 הטלפון של הלקוח · וואטסאפ', '📱 Customer’s phone · WhatsApp', '📱 هاتف العميل · واتساب', '📱 Teléfono del cliente · WhatsApp'],
  bCrm: ['🧑‍💼 ה-CRM הנייד של בעל העסק', '🧑‍💼 Owner’s mobile CRM', '🧑‍💼 CRM المالك على الجوال', '🧑‍💼 CRM móvil del dueño'],
  bOnline: ['עוזר חכם · מקוון', 'Smart assistant · online', 'مساعد ذكي · متصل', 'Asistente inteligente · en línea'],
  bVerified: ['✓ עסק מאומת', '✓ Business', '✓ نشاط موثّق', '✓ Negocio'],
  bType: ['הקלידו הודעה', 'Type a message', 'اكتب رسالة', 'Escribe un mensaje'],
  bPh: ['למשל: ספה פינתית עם כתמים', 'e.g. corner sofa with stains', 'مثلاً: كنب زاوية مع بقع', 'p. ej. sofá esquinero con manchas'],
  pwaBadge: ['📲 אפליקציה', '📲 App', '📲 تطبيق', '📲 App'],
  kLeads: ['לידים', 'Leads', 'عملاء محتملون', 'Leads'], kValue: ['הצעות שנשלחו', 'Quotes sent', 'عروض مُرسلة', 'Cotizaciones enviadas'],
  tLeads: ['לידים', 'Leads', 'العملاء', 'Leads'], tPrices: ['מחירון', 'Prices', 'الأسعار', 'Precios'], tBrand: ['המותג', 'Brand', 'العلامة', 'Marca'], tWa: ['וואטסאפ', 'WhatsApp', 'واتساب', 'WhatsApp'], tBiz: ['העסק שלי', 'My business', 'عملي', 'Mi negocio'],
  cTitle: ['פורטל הלקוח: “העסק שלי”', 'Client portal: “My Business”', 'بوابة العميل: «عملي»', 'Portal del cliente: «Mi negocio»'],
  cSub: ["מחירון, מותג, חיבור וואטסאפ ונתוני הבוט. ערכו מחירים, הוסיפו או מחקו שירותים ותוספות, והצ׳אט וה-CRM מתעדכנים מיד. התוכנית והחיוב מוצגים בפאנל קבוע, למידע בלבד.", "Price list, brand, WhatsApp connection and bot stats. Edit prices, add or remove services and extras, and the chat and CRM update instantly. Plan and billing are shown in a fixed, information-only panel.", "قائمة الأسعار والعلامة وربط واتساب وإحصاءات البوت. عدّلوا الأسعار وأضيفوا أو احذفوا خدمات وإضافات، فيتحدّث الدردشة والـCRM فورًا. الباقة والفوترة معروضتان في لوحة ثابتة للعلم فقط.", "Precios, marca, conexión de WhatsApp y estadísticas del bot. Edita precios, añade o quita servicios y extras, y el chat y el CRM se actualizan al instante. El plan y la facturación se muestran en un panel fijo, solo informativo."],
  cFeat: ['מה בעל העסק עושה לבד', 'What the owner does on their own', 'ما يفعله المالك بنفسه', 'Lo que hace el dueño por su cuenta'],
  f1: ['מחירון משלו — עריכה, הוספה ומחיקה בכל רגע', 'Own tariffs — edit, add and remove at any time', 'تعرفة خاصة — تعديل وإضافة وحذف في أي وقت', 'Tarifas propias: editar, añadir y borrar cuando quiera'],
  f2: ['לוגו וצבעים משלו — פאביקון ואייקוני האפליקציה נוצרים אוטומטית', 'Own logo & colors — favicon and app icons regenerate automatically', 'شعار وألوان خاصة — الأيقونات تُنشأ تلقائياً', 'Logo y colores propios: favicon e iconos se regeneran solos'],
  f3: ['חיבור וואטסאפ בלחיצה — מספר ייעודי או וואטסאפ עסקי קיים', '1-tap WhatsApp connection — dedicated number or existing WhatsApp Business', 'ربط واتساب بنقرة — رقم مخصص أو واتساب بزنس الحالي', 'Conexión de WhatsApp en un toque: número dedicado o WhatsApp Business actual'],
  f4: ["פאנל קבוע “התוכנית והחיוב” — תוכנית, סטטוס, מחיר סופי ותאריכים, לקריאה בלבד", "Fixed “Plan & billing” panel — plan, status, final price and dates, read-only", "لوحة ثابتة “الباقة والفوترة” — الباقة والحالة والسعر النهائي والتواريخ، للعرض فقط", "Panel fijo “Plan y facturación” — plan, estado, precio final y fechas, solo lectura"],
  f5: ["שינוי תוכנית או ביטול — בהודעת וואטסאפ אחת ל-Clarvix, בלי טפסים", "Plan change or cancellation — one WhatsApp message to Clarvix, no forms", "تغيير الباقة أو الإلغاء — برسالة واتساب واحدة إلى Clarvix، بلا نماذج", "Cambio de plan o cancelación — un WhatsApp a Clarvix, sin formularios"],
  f6: ['CRM כאפליקציה בנייד (PWA) — בלי חנות אפליקציות', 'Installable mobile CRM (PWA) — no app store needed', 'CRM يُثبَّت كتطبيق (PWA) — بدون متجر تطبيقات', 'CRM móvil instalable (PWA), sin tienda de apps'],
  f7: ['ממשק רב-לשוני עם תמיכה מלאה ב-RTL', 'Multilingual interface with full RTL support', 'واجهة متعددة اللغات مع دعم كامل لـ RTL', 'Interfaz multilingüe con soporte completo RTL'],
  pTitle: ['תוכניות שקופות', 'Transparent plans', 'خطط شفافة', 'Planes transparentes'],
  pSub: ['14 ימי ניסיון חינם, אחר כך חודשי או שנתי. ביטול בלחיצה.', '14-day free trial, then monthly or yearly. Cancel in one tap.', 'تجربة مجانية 14 يوماً ثم شهري أو سنوي. إلغاء بنقرة.', 'Prueba gratuita de 14 días, luego mensual o anual. Cancela con un toque.'],
  cycM: ['חודשי', 'Monthly', 'شهري', 'Mensual'], cycY: ['שנתי (חוסכים)', 'Yearly (save)', 'سنوي (توفير)', 'Anual (ahorra)'],
  pNote: ['המחירים בש״ח הם מחירים סופיים (עוסק פטור · ללא מע״מ). הניסיון ל-14 יום חינם וללא כרטיס אשראי. פרטי ההקמה והחיבור לוואטסאפ עסקי נקבעים מול Clarvix.', 'Prices in ILS are final (VAT-exempt dealer · no VAT). 14-day free trial, no credit card. Setup and business WhatsApp connection details are agreed with Clarvix.', 'الأسعار بالشيكل نهائية (بدون إضافة ضريبة). التجربة 14 يومًا مجانًا وبدون بطاقة ائتمان. يُتفق مع Clarvix على تفاصيل التجهيز وربط واتساب العمل.', 'Los precios en ILS son finales (עוסק פטור · sin IVA). Prueba gratis de 14 días, sin tarjeta de crédito. Los detalles de implantación y conexión del WhatsApp del negocio se acuerdan con Clarvix.'],
  ctaTitle: ["רוצים את Clarvix One עם המותג שלכם?","Want Clarvix One under your own brand?","تريدون Clarvix One بعلامتكم؟","¿Quieres Clarvix One con tu marca?"],
  ctaText: ['נקים לכם גרסה ממותגת, נחבר את הוואטסאפ של העסק ונעביר אתכם למחירון משלכם — תוך זמן קצר. כתבו לנו בוואטסאפ.', 'We set up a branded version, connect your business WhatsApp and load your own price list — quickly. Message us on WhatsApp.', 'نجهّز لكم نسخة بعلامتكم ونربط واتساب عملكم ونحمّل قائمة أسعاركم — بسرعة. راسلونا على واتساب.', 'Preparamos tu versión con marca, conectamos el WhatsApp de tu negocio y cargamos tu lista de precios, rápido. Escríbenos por WhatsApp.'],
  ctaClassic: ["הדמו הקלאסי","Classic demo","العرض الكلاسيكي","Demo clásica"],
  ctaLive: ['הדמו החי של Clarvix One', 'Clarvix One live demo', 'العرض الحي لـ Clarvix One', 'Demo en vivo de Clarvix One'],
  footer: ['Clarvix Solutions · הדגמה בדפדפן בלבד. שמות העסקים, הלקוחות והמחירים הם לדוגמה.', 'Clarvix Solutions · browser-only demo. Business names, customers and prices are samples.', 'Clarvix Solutions · عرض داخل المتصفح فقط. أسماء الأعمال والعملاء والأسعار أمثلة.', 'Clarvix Solutions · demo solo en el navegador. Los nombres, clientes y precios son ejemplos.'],
  waMsg: ["היי Clarvix, ראיתי את הדמו של Clarvix One ואשמח לשמוע עוד.","Hi Clarvix, I saw the Clarvix One demo and I'd like to know more.","مرحبًا Clarvix، شاهدت عرض Clarvix One وأود معرفة المزيد.","Hola Clarvix, vi la demo de Clarvix One y quiero saber más."],
  photoTitle: ["📷 נסו עם תמונה, כמו לקוח אמיתי","📷 Try it with a photo, like a real customer","📷 جرّبوا بصورة، مثل زبون حقيقي","📷 Pruébalo con una foto, como un cliente real"],
  photoBtn: ["שליחת תמונת ספה לדוגמה","Send a sample sofa photo","إرسال صورة كنبة نموذجية","Enviar una foto de sofá de ejemplo"],
  photoUp: ["העלאת תמונה משלכם","Upload your own photo","رفع صورة خاصة بكم","Subir tu propia foto"],
  photoNote: ["בדמו הזיהוי מהתמונה מדומה, והתמונה נשארת בדפדפן שלכם בלבד.","In the demo the photo recognition is simulated, and the photo never leaves your browser.","في العرض يكون التعرف على الصورة محاكاة، وتبقى الصورة في متصفحكم فقط.","En la demo el reconocimiento de la foto es simulado y la foto no sale de tu navegador."],
  photoMsg: ["היי, אפשר הצעת מחיר לניקוי הספה הזאת? יש עליה כמה כתמים","Hi, can I get a quote to clean this sofa? It has a few stains","مرحباً، ممكن عرض سعر لتنظيف هذه الكنبة؟ عليها بعض البقع","Hola, ¿me das un presupuesto para limpiar este sofá? Tiene algunas manchas"],
  photoSeen: ["שלום! כאן העוזר החכם של {biz} 👋 קיבלתי את התמונה: נראית ספה פינתית עם כתמים. כדי לתת מחיר מדויק, שאלה קצרה: ","Hi! This is the smart assistant of {biz} 👋 Got your photo: it looks like a corner sofa with stains. To give you an exact price, a quick question: ","أهلاً! أنا المساعد الذكي لـ {biz} 👋 وصلت الصورة: تبدو كنبة زاوية مع بقع. لأعطيك سعراً دقيقاً، سؤال سريع: ","¡Hola! Soy el asistente inteligente de {biz} 👋 Recibí tu foto: parece un sofá esquinero con manchas. Para darte un precio exacto, una pregunta rápida: "],
  photoAlt: ["תמונת ספה ששלח הלקוח","Sofa photo sent by the customer","صورة كنبة أرسلها الزبون","Foto del sofá enviada por el cliente"],
  photoBig: ["התמונה גדולה מדי (עד 5MB).","The photo is too large (max 5 MB).","الصورة كبيرة جداً (حتى 5MB).","La foto es demasiado grande (máx. 5 MB)."],
  photoBad: ["זה לא קובץ תמונה.","That is not an image file.","هذا ليس ملف صورة.","No es un archivo de imagen."],
  docTitle: ["Clarvix One: הצעות מחיר מתמונות, צ׳טבוט, תורים ותזכורות בוואטסאפ לכל עסק | Clarvix","Clarvix One: photo quotes, chatbot, appointments and reminders on WhatsApp for any business | Clarvix","Clarvix One: عروض أسعار من الصور، روبوت محادثة، مواعيد وتذكيرات عبر واتساب لأي عمل | Clarvix","Clarvix One: presupuestos por foto, chatbot, citas y recordatorios por WhatsApp para cualquier negocio | Clarvix"],
  ariaLang: ["שפה","Language","اللغة","Idioma"],
  ariaNav: ["ניווט בדמו","Demo sections","أقسام العرض","Secciones de la demo"],
  ariaPhone: ["סימולציית צ׳אט וואטסאפ","WhatsApp chat simulation","محاكاة محادثة واتساب","Simulación de chat de WhatsApp"],
  ariaCrm: ["CRM בנייד","Mobile CRM","CRM على الهاتف","CRM móvil"],
  ariaCycle: ["מחזור חיוב","Billing cycle","دورة الفوترة","Ciclo de facturación"],
  ariaPresets: ["סוג עסק לדוגמה","Sample business type","نوع العمل النموذجي","Tipo de negocio de ejemplo"],
  ariaScn: ["תרחישי לקוח","Customer scenarios","سيناريوهات العميل","Escenarios de cliente"],
  logoBig: ['הקובץ גדול מדי (מקסימום 400KB).', 'File too large (max 400KB).', 'الملف كبير جداً (الحد 400KB).', 'Archivo demasiado grande (máx. 400KB).'],
  logoBad: ['יש לבחור קובץ תמונה.', 'Please choose an image file.', 'اختاروا ملف صورة.', 'Elige un archivo de imagen.'],
  logoOk: ['הלוגו הוחל — רק בדפדפן שלכם.', 'Logo applied — only in your browser.', 'تم تطبيق الشعار — في متصفحكم فقط.', 'Logo aplicado, solo en tu navegador.'],
  cust1: ['היי, אשמח להצעת מחיר ל: ', 'Hi, I’d like a quote for: ', 'مرحباً، أريد عرض سعر لـ: ', 'Hola, quisiera una cotización para: '],
  intro: ['שלום! כאן העוזר החכם של {biz} 👋 כדי לתת מחיר מדויק, שאלה קצרה: ', 'Hi! This is the smart assistant of {biz} 👋 To give you an exact price, a quick question: ', 'أهلاً! أنا المساعد الذكي لـ {biz} 👋 لأعطيك سعراً دقيقاً، سؤال سريع: ', '¡Hola! Soy el asistente inteligente de {biz} 👋 Para darte un precio exacto, una pregunta rápida: '],
  thanks2: ['תודה! ועוד שאלה אחרונה: ', 'Thanks! One last question: ', 'شكراً! وسؤال أخير: ', '¡Gracias! Una última pregunta: '],
  calc: ['מחשב את המחיר לפי המחירון… ⏳', 'Calculating from the price list… ⏳', 'أحسب السعر من قائمة الأسعار… ⏳', 'Calculando según la lista de precios… ⏳'],
  pendingMsg: ['הצעת המחיר שלך מוכנה ✅ {biz} מאשר אותה ושולח אליך בעוד רגע.', 'Your quote is ready ✅ {biz} is giving it a final check and will send it in a moment.', 'عرض السعر جاهز ✅ {biz} يراجعه ويرسله لك بعد لحظات.', 'Tu cotización está lista ✅ {biz} la revisa y te la envía en un momento.'],
  manualMsg: ['הפריט הזה דורש בדיקה אישית 🔍 העברתי את הפרטים ל-{biz} והם יחזרו אליך עם מחיר סופי בקרוב.', 'This item needs a personal look 🔍 I passed your details to {biz}; they’ll come back with a final price shortly.', 'هذا البند يحتاج إلى فحص شخصي 🔍 مرّرت التفاصيل إلى {biz} وسيعودون إليك بسعر نهائي قريباً.', 'Este artículo requiere revisión personal 🔍 Pasé tus datos a {biz}, que te dará un precio final enseguida.'],
  quoteHead: ['הצעת מחיר · {biz}', 'Quote · {biz}', 'عرض سعر · {biz}', 'Cotización · {biz}'],
  total: ['סה״כ', 'Total', 'المجموع', 'Total'],
  minNote: ['כולל השלמה למחיר ביקור מינימום', 'Includes minimum visit fee', 'يشمل الحد الأدنى للزيارة', 'Incluye la tarifa mínima de visita'],
  fixedNote: ['מחיר סופי לפי המחירון — בלי הפתעות', 'Final price from the price list — no surprises', 'سعر نهائي حسب القائمة — دون مفاجآت', 'Precio final según la lista — sin sorpresas'],
  manualLine: ['בדיקה ידנית — מחיר שנקבע ע״י הבעלים', 'Manual review — price set by the owner', 'فحص يدوي — السعر يحدده المالك', 'Revisión manual: precio fijado por el dueño'],
  bookBtn: ['לאישור ושיבוץ ביקור', 'Confirm & book a visit', 'تأكيد وحجز زيارة', 'Confirmar y reservar visita'],
  noMatch: ['לא זיהיתי פריט מהמחירון. נסו למשל: ', 'I couldn’t match an item from the price list. Try for example: ', 'لم أتعرف على بند من قائمة الأسعار. جرّبوا مثلاً: ', 'No reconocí ningún artículo de la lista. Prueba, por ejemplo: '],
  sysStart: ['שיחה חדשה · היום', 'New conversation · today', 'محادثة جديدة · اليوم', 'Nueva conversación · hoy'],
  stPending: ['ממתין לאישור', 'Awaiting approval', 'بانتظار الموافقة', 'Pendiente de aprobar'],
  stManual: ['בדיקה ידנית', 'Manual review', 'فحص يدوي', 'Revisión manual'],
  stSent: ['הצעה נשלחה', 'Quote sent', 'أُرسل العرض', 'Cotización enviada'],
  alert: ['🔔 התראת וואטסאפ נשלחה לבעלים', '🔔 WhatsApp alert sent to owner', '🔔 تنبيه واتساب أُرسل للمالك', '🔔 Aviso de WhatsApp enviado al dueño'],
  approve: ['✓ אישור ושליחת הצעה', '✓ Approve & send quote', '✓ موافقة وإرسال العرض', '✓ Aprobar y enviar cotización'],
  setPrice: ['✎ קביעת מחיר ושליחה: ', '✎ Set price & send: ', '✎ تحديد السعر وإرسال: ', '✎ Fijar precio y enviar: '],
  sentOk: ['✓ ההצעה נשלחה ללקוח', '✓ Quote delivered to the customer', '✓ أُرسل العرض للعميل', '✓ Cotización entregada al cliente'],
  manualNeeded: ['נדרש מחיר ידני', 'Manual price needed', 'السعر يدوي', 'Precio manual'],
  fromTxt: ['החל מ-', 'from ', 'ابتداءً من ', 'desde '],
  toast: ['🔔 וואטסאפ ← בעלים: ליד חדש מ-', '🔔 WhatsApp → owner: new lead from ', '🔔 واتساب ← المالك: عميل جديد من ', '🔔 WhatsApp → dueño: nuevo lead de '],
  now: ['עכשיו', 'Just now', 'الآن', 'Ahora'], earlier: ['לפני שעה', '1h ago', 'قبل ساعة', 'hace 1 h'],
  ptPrices: ['מחירון', 'Price list', 'قائمة الأسعار', 'Precios'], ptBrand: ['המותג שלי', 'My brand', 'علامتي', 'Mi marca'], ptWa: ['וואטסאפ', 'WhatsApp', 'واتساب', 'WhatsApp'], ptBiz: ['העסק שלי', 'My business', 'عملي', 'Mi negocio'],
  prIntro: ['ערכו מחיר — הצעות חדשות בסימולציה ישתמשו בו מיד.', 'Edit a price — new quotes in the simulation use it immediately.', 'عدّلوا سعراً — العروض الجديدة في المحاكاة تستخدمه فوراً.', 'Edita un precio: las nuevas cotizaciones de la simulación lo usan al instante.'],
  prM2: ['₪ למ״ר', '₪ per m²', '₪ للمتر²', '₪ por m²'], prPc: ['₪ ליחידה', '₪ each', '₪ للوحدة', '₪ c/u'], prManual: ['בדיקה ידנית', 'Manual review', 'فحص يدوي', 'Revisión manual'],
  prExtras: ['תוספות', 'Extras', 'إضافات', 'Extras'], prMin: ['מינימום לביקור', 'Minimum visit', 'الحد الأدنى للزيارة', 'Visita mínima'],
  brIntro: ['הצבעים, השם והלוגו שבחרתם בסטודיו מוחלים על ה-CRM, האפליקציה והפאביקון.', 'The colors, name and logo you chose in the Studio apply to the CRM, the app and the favicon.', 'الألوان والاسم والشعار الذين اخترتموها في الاستوديو تُطبَّق على الـ CRM والتطبيق والأيقونة.', 'Los colores, nombre y logo elegidos en el Estudio se aplican al CRM, la app y el favicon.'],
  brEdit: ['עריכה בסטודיו ↑', 'Edit in the Studio ↑', 'تعديل في الاستوديو ↑', 'Editar en el Estudio ↑'],
  waIntro: ['בדקו את הבוט על מספר הבדיקה, ואם אהבתם — חברו את המספר של העסק בלחיצה אחת.', 'Test the bot on the demo number, and when you like it connect your business number in one tap.', 'جرّبوا البوت على رقم الاختبار، وإن أعجبكم اربطوا رقم عملكم بنقرة.', 'Prueba el bot con el número de prueba y, si te gusta, conecta el número de tu negocio con un toque.'],
  waS0: ['מצב בדיקה', 'Test mode', 'وضع الاختبار', 'Modo prueba'], waS1: ['נשלחה בקשה', 'Requested', 'تم الطلب', 'Solicitado'], waS2: ['מחובר ✓', 'Connected ✓', 'متصل ✓', 'Conectado ✓'],
  waPhone: ['מספר וואטסאפ של העסק', 'Business WhatsApp number', 'رقم واتساب العمل', 'Número de WhatsApp del negocio'],
  waType: ['סוג המספר', 'Number type', 'نوع الرقم', 'Tipo de número'], waTypeA: ['מספר ייעודי חדש', 'New dedicated number', 'رقم مخصص جديد', 'Número dedicado nuevo'], waTypeB: ['וואטסאפ עסקי קיים', 'Existing WhatsApp Business', 'واتساب بزنس الحالي', 'WhatsApp Business actual'],
  waBtn: ['חיבור הוואטסאפ שלי', 'Connect my WhatsApp', 'ربط واتساب الخاص بي', 'Conectar mi WhatsApp'],
  waBad: ['נא להזין מספר תקין.', 'Please enter a valid number.', 'أدخلوا رقماً صحيحاً.', 'Introduce un número válido.'],
  waDone: ['בהדגמה החיבור מדומה. במציאות Clarvix מפעילה את המספר מולכם ובעל העסק מקבל התראה כשהבוט פעיל.', 'In this demo the connection is simulated. In real life Clarvix activates the number with you and the owner is notified when the bot goes live.', 'في العرض الاتصال محاكى. في الواقع تفعّل Clarvix الرقم معكم ويصل المالك إشعار عند تشغيل البوت.', 'En la demo la conexión es simulada. En la vida real Clarvix activa el número contigo y el dueño recibe un aviso cuando el bot está activo.'],
  bzPlan: ['תוכנית', 'Plan', 'الخطة', 'Plan'], bzCycle: ['מחזור חיוב', 'Billing cycle', 'دورة الفوترة', 'Ciclo de facturación'], bzNext: ['תשלום הבא', 'Next payment', 'الدفعة القادمة', 'Próximo pago'],
  bzMethod: ['אמצעי תשלום', 'Payment method', 'طريقة الدفع', 'Método de pago'], bzPaid: ['שולם עד היום', 'Paid to date', 'المدفوع حتى الآن', 'Pagado hasta hoy'], bzBal: ['יתרה', 'Balance', 'الرصيد', 'Saldo'],
  bzPrice: ['מחיר', 'Price', 'السعر', 'Precio'],
  bzOk: ['מעודכן ✓', 'Up to date ✓', 'مسدّد ✓', 'Al día ✓'], bzCust: ['לקוחות שהשתמשו בבוט', 'Customers using the bot', 'عملاء استخدموا البوت', 'Clientes que usaron el bot'], bzQuotes: ['הצעות מחיר החודש', 'Quotes this month', 'عروض هذا الشهر', 'Cotizaciones este mes'], bzVal: ['שווי משוער', 'Estimated value', 'القيمة التقديرية', 'Valor estimado'],
  bzCard: ['כרטיס •••• 4242 (דוגמה)', 'Card •••• 4242 (sample)', 'بطاقة •••• 4242 (مثال)', 'Tarjeta •••• 4242 (ejemplo)'],
  billTitle: ["התוכנית והחיוב","Plan & billing","الباقة والفوترة","Plan y facturación"],
  billRO: ["מידע בלבד","Information only","للعلم فقط","Solo informativo"],
  billStatus: ["סטטוס","Status","الحالة","Estado"], billActive: ["פעיל ✓","Active ✓","فعّال ✓","Activo ✓"],
  billTrial: ["ניסיון חינם (14 יום)","Free trial (14 days)","تجربة مجانية (14 يومًا)","Prueba gratis (14 días)"],
  billRenew: ["חידוש הבא","Next renewal","التجديد القادم","Próxima renovación"],
  billInfo: ["שינוי תוכנית, מחזור חיוב או ביטול נעשים מול Clarvix בוואטסאפ — אין כאן כפתורי עריכה.","Plan or billing-cycle changes and cancellation are handled with Clarvix on WhatsApp — there are no edit buttons here.","يتم تغيير الباقة أو دورة الفوترة أو الإلغاء مع Clarvix عبر واتساب — لا توجد أزرار تعديل هنا.","Los cambios de plan o de ciclo y la cancelación se gestionan con Clarvix por WhatsApp — aquí no hay botones de edición."],
  billWa: ["לשינוי תוכנית — דברו איתנו בוואטסאפ","Change plan — chat with us on WhatsApp","لتغيير الباقة — تواصلوا معنا عبر واتساب","Cambiar de plan — escríbenos por WhatsApp"],
  billWaMsg: ["היי Clarvix, אני רוצה לשנות את התוכנית של","Hi Clarvix, I’d like to change the plan for","مرحباً Clarvix، أود تغيير باقة","Hola Clarvix, quiero cambiar el plan de"],
  bzCancel: ['ביטול השירות', 'Cancel service', 'إلغاء الخدمة', 'Cancelar servicio'],
  bzCancelled: ['השירות לא יתחדש. הוא נשאר פעיל עד ', 'The service will not renew. It stays active until ', 'لن تُجدَّد الخدمة. تبقى فعالة حتى ', 'El servicio no se renovará. Sigue activo hasta el '],
  bzReact: ['הפעלה מחדש', 'Reactivate', 'إعادة التفعيل', 'Reactivar'],
  month: ['חודש', 'month', 'شهر', 'mes'], year: ['שנה', 'year', 'سنة', 'año'],
  planTrial: ['ניסיון', 'Trial', 'تجريبي', 'Prueba'], planStarter: ['Starter', 'Starter', 'Starter', 'Starter'], planPro: ['Pro', 'Pro', 'Pro', 'Pro'], planEnterprise: ['ארגוני', 'Enterprise', 'المؤسسات', 'Empresa'],
  login: ['כניסה', 'Log in', 'تسجيل الدخول', 'Iniciar sesión'],
  trialCta: ['התחל 14 ימי ניסיון חינם', 'Start 14-day free trial', 'ابدأ تجربة 14 يومًا مجانًا', 'Empezar 14 días gratis'],
  entCta: ['דברו איתנו', 'Talk to us', 'تحدثوا معنا', 'Habla con nosotros'],
  customPrice: ['מחיר מותאם אישית', 'Custom pricing', 'سعر مخصص', 'Precio a medida'],
  days14: ['14 ימים', '14 days', '14 يوماً', '14 días'], popular: ['פופולרי', 'Popular', 'الأكثر طلباً', 'Popular'],
  pickPlan: ['דברו איתנו על התוכנית', 'Talk to us about this plan', 'تحدثوا معنا عن هذه الخطة', 'Habla con nosotros de este plan'],
  tr1: ['14 ימי ניסיון חינם, ללא כרטיס אשראי', '14 days free, no credit card', 'تجربة مجانية 14 يومًا، بدون بطاقة ائتمان', '14 días gratis, sin tarjeta de crédito'], tr2: ['CRM מלא במיתוג אישי ועורך מחירון', 'Full white-label CRM + tariff editor', 'CRM كامل بهويتكم التجارية ومحرر الأسعار', 'CRM completo con tu marca + editor de tarifas'], tr3: ['בדיקת הצעות מחיר עם AI ותמונות', 'AI + photo quote testing', 'تجربة عروض الأسعار بالذكاء الاصطناعي والصور', 'Prueba de cotizaciones con IA y fotos'],
  st1: ['משתמש אחד (בעל העסק)', '1 user (owner)', 'مستخدم واحد (صاحب العمل)', '1 usuario (dueño)'], st2: ['מספר וואטסאפ אחד משלכם', '1 own WhatsApp number', 'رقم واتساب واحد خاص بكم', '1 número de WhatsApp propio'], st3: ['עד 200 הצעות מחיר עם AI ותמונות בחודש', 'Up to 200 AI + photo quotes / month', 'حتى 200 عرض سعر بالذكاء الاصطناعي والصور شهريًا', 'Hasta 200 cotizaciones con IA y fotos / mes'],
  st4: ['CRM לנייד במיתוג אישי (לוגו וצבעים)', 'White-label mobile CRM (logo & colors)', 'CRM للهاتف بهويتكم التجارية (الشعار والألوان)', 'CRM móvil con tu marca (logo y colores)'], st5: ['מחירון לעריכה עצמית', 'Editable tariffs', 'قائمة أسعار قابلة للتعديل', 'Tarifas editables'], st6: ['4 שפות (עברית, ערבית, אנגלית, ספרדית)', '4 languages (HE/AR/EN/ES)', '4 لغات (العبرية، العربية، الإنجليزية، الإسبانية)', '4 idiomas (HE/AR/EN/ES)'],
  pr1: ['כל מה שב-Starter', 'Everything in Starter', 'كل ما في Starter', 'Todo lo de Starter'], pr2: ['כמה משתמשים / טכנאים לעסק', 'Multiple users / technicians per business', 'عدة مستخدمين / فنيين لكل عمل', 'Varios usuarios / técnicos por negocio'], pr3: ['הצעות מחיר ללא הגבלה', 'Unlimited quotes', 'عروض أسعار غير محدودة', 'Cotizaciones ilimitadas'],
  pr4: ['מעקב אוטומטי אחרי הצעות שלא נענו', 'Automated follow-ups for unanswered quotes', 'متابعة تلقائية لعروض الأسعار التي لم يُرد عليها', 'Seguimientos automáticos de cotizaciones sin respuesta'], pr5: ['דוחות וייצוא', 'Reports & export', 'تقارير وتصدير', 'Reportes y exportación'], pr6: ['תמיכה בעדיפות', 'Priority support', 'دعم بأولوية', 'Soporte prioritario'],
  en1: ['מחיר מותאם אישית', 'Custom pricing', 'سعر مخصص', 'Precio a medida'], en2: ['ריבוי סניפים / מותגים', 'Multi-branch / multi-brand', 'فروع / علامات تجارية متعددة', 'Varias sucursales / marcas'], en3: ['אינטגרציות CRM / ERP / n8n', 'CRM / ERP / n8n integrations', 'تكامل مع CRM / ERP / n8n', 'Integraciones CRM / ERP / n8n'], en4: ['הטמעה ייעודית', 'Dedicated onboarding', 'إعداد وتدريب مخصص', 'Onboarding dedicado'],
  saveY: ['חיסכון של ', 'Save ', 'وفّروا ', 'Ahorra ']
};
var tx = function (k) { var a = T[k]; return a ? L(a) : k; };

/* ---------- Presets ---------- */
var NAMES = [['דנה ל.', 'Dana L.', 'Dana L.', 'Dana L.'], ['יוסי מ.', 'Yossi M.', 'Yossi M.', 'Yossi M.'], ['נועה כ.', 'Noa K.', 'Noa K.', 'Noa K.'], ['אמיר ס.', 'Amir S.', 'Amir S.', 'Amir S.']];
var PRESETS = [
{ id: 'sofa', name: 'קלין ספה', p: '#5b47d6', a: '#a7f3d0',
  tag: ["ניקוי ספות, ריפודים, שטיחים ומזרנים עד הבית","Sofa, upholstery, carpet & mattress cleaning at your door","تنظيف الكنب والمفروشات والسجاد والفرشات حتى باب بيتكم","Limpieza de sofás, tapizados, alfombras y colchones a domicilio"],
  desc: ["ניקוי ספות, ריפודים, שטיחים ומזרנים","Sofa, upholstery, carpet & mattress cleaning","تنظيف كنب ومفروشات وسجاد وفرشات","Limpieza de sofás, tapizados, alfombras y colchones"],
  min: 250, manualFee: 780,
  svc: [
    { id: 'sofa2', n: ['ספה דו-מושבית', '2-seat sofa', 'أريكة مقعدين', 'Sofá de 2 plazas'], price: 290, kw: ['דו מושב', 'דו-מושב', '2 seat', '2-seat', 'two seat', 'مقعدين', '2 plazas', 'dos plazas'] },
    { id: 'sofa3', n: ['ספה תלת-מושבית', '3-seat sofa', 'أريكة 3 مقاعد', 'Sofá de 3 plazas'], price: 390, kw: ['תלת', '3 seat', '3-seat', 'three seat', '3 مقاعد', 'ثلاث', '3 plazas', 'tres plazas'] },
    { id: 'corner', n: ['ספה פינתית', 'Corner sofa', 'أريكة زاوية', 'Sofá esquinero'], price: 520, kw: ['פינת', 'corner', 'زاوية', 'ركن', 'esquin'] },
    { id: 'carpet', n: ['שטיח (למ״ר)', 'Carpet (per m²)', 'سجاد (للمتر²)', 'Alfombra (por m²)'], price: 45, unit: 'm2', kw: ['שטיח', 'carpet', 'rug', 'سجاد', 'سجادة', 'alfombra', 'tapete'] },
    { id: 'armchair', n: ["כורסה","Armchair","كنبة فردية (فوتيه)","Sillón"], price: 150, kw: ["כורס","armchair","فوتيه","كنبة فردية","sillón","sillon","butaca"] },
    { id: 'chair', n: ["כיסא אוכל מרופד","Upholstered dining chair","كرسي سفرة منجد","Silla de comedor tapizada"], price: 45, kw: ["כיסא","כיסאות","כסא","כסאות"," chair","كرسي","كراسي","silla"] },
    { id: 'mat1', n: ["מזרן יחיד","Single mattress","فرشة مفردة","Colchón individual"], price: 180, kw: ["מזרן יחיד","מזרון יחיד","single mattress","فرشة مفردة","colchón individual","colchon individual"] },
    { id: 'mat2', n: ["מזרן זוגי","Double mattress","فرشة مزدوجة","Colchón doble"], price: 290, kw: ["מזרן","מזרון","mattress","فرشة","مرتبة","colchón","colchon"] },
    { id: 'leather', n: ['ספת עור', 'Leather sofa', 'أريكة جلد', 'Sofá de cuero'], price: 0, manual: true, kw: ['עור', 'leather', 'جلد', 'cuero', 'piel'] }
  ],
  ext: [
    { id: 'stains', n: ['כתמים קשים', 'Heavy stains', 'بقع صعبة', 'Manchas difíciles'], price: 90, kw: ['כתם', 'כתמים', 'stain', 'بقع', 'بقعة', 'mancha'] },
    { id: 'protect', n: ['הגנה על הבד', 'Fabric protection', 'حماية القماش', 'Protección de tela'], price: 120, kw: ['הגנה', 'protect', 'حماية', 'protec'] }
  ],
  generic: { id: 'sofa3', kw: ['ספה', 'sofa', 'sofá', 'كنب', 'أريكة', 'couch'] },
  drop: { leather: ['sofa2', 'sofa3', 'corner'], mat1: ['mat2'] },
  q1: ['איזה סוג בד יש לספה? (בד / מיקרופייבר / עור)', 'What fabric is it? (fabric / microfiber / leather)', 'ما نوع القماش؟ (قماش / مايكروفايبر / جلد)', '¿Qué tipo de tela es? (tela / microfibra / cuero)'],
  q2: ['באיזו עיר ובאיזו קומה? יש מעלית?', 'Which city and floor? Is there an elevator?', 'في أي مدينة وأي طابق؟ هل يوجد مصعد؟', '¿En qué ciudad y piso? ¿Hay ascensor?'],
  a1: [['בד רגיל', 'Regular fabric', 'قماش عادي', 'Tela normal'], ['עור', 'Leather', 'جلد', 'Cuero']],
  a2: ['אשדוד, קומה 3, יש מעלית', 'Ashdod, 3rd floor, elevator', 'أسدود، الطابق 3، يوجد مصعد', 'Ashdod, 3.º piso, con ascensor'],
  ex: ['ספה פינתית עם כתמים', 'corner sofa with stains', 'أريكة زاوية مع بقع', 'sofá esquinero con manchas'],
  scn: [
    { n: ['ספה תלת-מושבית רגילה', 'Standard 3-seat sofa', 'أريكة 3 مقاعد عادية', 'Sofá de 3 plazas estándar'], items: [['sofa3', 1]], ext: [], a1: 0 },
    { n: ['פינתית + כתמים קשים + הגנה', 'Corner sofa + heavy stains + protection', 'زاوية + بقع صعبة + حماية', 'Esquinero + manchas + protección'], items: [['corner', 1]], ext: ['stains', 'protect'], a1: 0 },
    { n: ['ספת עור → בדיקה ידנית', 'Leather sofa → manual review', 'أريكة جلد ← فحص يدوي', 'Sofá de cuero → revisión manual'], items: [['leather', 1]], ext: [], a1: 1 },
    { n: ['מעורב: ספה + שטיח 12 מ״ר', 'Mixed: sofa + 12 m² carpet', 'مختلط: أريكة + سجاد 12 م²', 'Mixto: sofá + alfombra 12 m²'], items: [['sofa3', 1], ['carpet', 12]], ext: [], a1: 0 },
    { n: ["ספה + 2 כורסאות + מזרן זוגי","Sofa + 2 armchairs + double mattress","كنبة + 2 فوتيه + فرشة مزدوجة","Sofá + 2 sillones + colchón doble"], items: [['sofa3', 1], ['armchair', 2], ['mat2', 1]], ext: [], a1: 0 },
    { n: ["6 כיסאות אוכל + מזרן יחיד","6 dining chairs + single mattress","6 كراسي سفرة + فرشة مفردة","6 sillas de comedor + colchón individual"], items: [['chair', 6], ['mat1', 1]], ext: [], a1: 0 }
  ] },
{ id: 'coolplus', name: 'קור-פלוס מיזוג', p: '#0f5cc0', a: '#38bdf8',
  tag: ['התקנה ותיקון מזגנים · שירות באותו יום', 'AC installation & repair · same-day service', 'تركيب وصيانة المكيفات · خدمة في نفس اليوم', 'Instalación y reparación de aire acondicionado · el mismo día'],
  desc: ['התקנה ותיקון מזגנים', 'AC installation & repair', 'تركيب وصيانة مكيفات', 'Instalación y reparación de A/A'],
  min: 150, manualFee: 480,
  svc: [
    { id: 'clean', n: ['ניקוי מזגן עילי', 'Split AC deep clean', 'تنظيف مكيف سبليت', 'Limpieza profunda de split'], price: 180, kw: ['ניקוי', 'clean', 'تنظيف', 'limpie', 'limpia'] },
    { id: 'install', n: ['התקנת מזגן עילי', 'Split AC installation', 'تركيب مكيف سبليت', 'Instalación de split'], price: 650, kw: ['התקנ', 'install', 'تركيب', 'instal'] },
    { id: 'gas', n: ['מילוי גז', 'Gas refill', 'تعبئة غاز', 'Recarga de gas'], price: 350, kw: ['גז', 'gas', 'غاز'] },
    { id: 'move', n: ['פירוק והתקנה מחדש', 'Remove & reinstall', 'فك وإعادة تركيب', 'Desmontaje y reinstalación'], price: 850, kw: ['פירוק', 'relocat', 'move', 'نقل', 'mudanza', 'trasl'] },
    { id: 'fault', n: ['תקלה במערכת מרכזית / VRF', 'Central / VRF fault', 'عطل في نظام مركزي / VRF', 'Avería en sistema central / VRF'], price: 0, manual: true, kw: ['תקל', 'fault', 'repair', 'broken', 'תיקון', 'عطل', 'تصليح', 'avería', 'averia', 'repar', 'vrf', 'central', 'מרכזי'] }
  ],
  ext: [
    { id: 'urgent', n: ['הגעה באותו יום', 'Same-day arrival', 'وصول في نفس اليوم', 'Llegada el mismo día'], price: 120, flat: true, kw: ['דחוף', 'urgent', 'today', 'היום', 'عاجل', 'urgente', 'hoy'] },
    { id: 'height', n: ['עבודה בגובה / פיגום', 'Work at height / scaffold', 'عمل على ارتفاع / سقالة', 'Trabajo en altura / andamio'], price: 150, flat: true, kw: ['גובה', 'פיגום', 'height', 'ladder', 'scaffold', 'ارتفاع', 'altura', 'andamio'] }
  ],
  generic: { id: 'clean', kw: ['מזגן', 'ac ', 'a/c', 'air con', 'مكيف', 'aire'] },
  drop: { fault: ['clean', 'install', 'gas', 'move'] },
  q1: ['איזה סוג מזגן יש לך ומה המותג / כוחות סוס?', 'What type of AC do you have, and which brand / HP?', 'ما نوع المكيف وما الماركة / القدرة؟', '¿Qué tipo de A/A tienes y de qué marca / CV?'],
  q2: ['באיזו כתובת וקומה? יש גישה נוחה לחלון או למרפסת?', 'What address and floor? Is there easy access to the window or balcony?', 'ما العنوان والطابق؟ هل الوصول إلى النافذة أو الشرفة سهل؟', '¿Qué dirección y piso? ¿Hay fácil acceso a la ventana o al balcón?'],
  a1: [['מזגן עילי 1.5 כ״ס, מותג מוכר', 'Split 1.5 HP, well-known brand', 'سبليت 1.5 حصان، ماركة معروفة', 'Split de 1,5 CV, marca conocida'], ['מערכת מרכזית שמפסיקה לקרר', 'Central system that stopped cooling', 'نظام مركزي توقف عن التبريد', 'Sistema central que dejó de enfriar']],
  a2: ['באר שבע, קומה 2, גישה נוחה', 'Beer Sheva, 2nd floor, easy access', 'بئر السبع، الطابق 2، وصول سهل', 'Beer Sheva, 2.º piso, acceso fácil'],
  ex: ['ניקוי מזגן ומילוי גז', 'clean AC and gas refill', 'تنظيف مكيف وتعبئة غاز', 'limpiar A/A y recargar gas'],
  scn: [
    { n: ['ניקוי מזגן עילי', 'Split AC deep clean', 'تنظيف مكيف سبليت', 'Limpieza de split'], items: [['clean', 1]], ext: [], a1: 0 },
    { n: ['התקנת 2 מזגנים + הגעה באותו יום', 'Install 2 ACs + same-day', 'تركيب مكيفين + نفس اليوم', 'Instalar 2 A/A + mismo día'], items: [['install', 2]], ext: ['urgent'], a1: 0 },
    { n: ['תקלה במערכת מרכזית → בדיקה ידנית', 'Central system fault → manual review', 'عطل نظام مركزي ← فحص يدوي', 'Avería central → revisión manual'], items: [['fault', 1]], ext: [], a1: 1 },
    { n: ['מעורב: ניקוי + מילוי גז', 'Mixed: clean + gas refill', 'مختلط: تنظيف + غاز', 'Mixto: limpieza + recarga de gas'], items: [['clean', 1], ['gas', 1]], ext: [], a1: 0 }
  ] },
{ id: 'shine', name: 'שיין פרו דיטיילינג', p: '#0d9488', a: '#fbbf24',
  tag: ['דיטיילינג לרכב — מגיעים אליכם', 'Mobile car detailing — we come to you', 'تنظيف وتلميع السيارات — نصلكم أينما كنتم', 'Detailing de coches a domicilio'],
  desc: ['דיטיילינג לרכב', 'Mobile auto detailing', 'تفصيل سيارات متنقل', 'Detailing de coches móvil'],
  min: 300, manualFee: 2400,
  svc: [
    { id: 'sedan', n: ['דיטיילינג פנים · רכב פרטי', 'Interior detailing · sedan', 'تنظيف داخلي · سيارة عائلية', 'Detailing interior · turismo'], price: 450, kw: ['פנים', 'interior', 'داخل', 'sedan', 'סדאן'] },
    { id: 'suv', n: ['דיטיילינג פנים · SUV / ג׳יפ', 'Interior detailing · SUV', 'تنظيف داخلي · SUV', 'Detailing interior · SUV'], price: 550, kw: ['suv', 'ג׳יפ', 'גיפ', 'jeep', 'دفع رباعي'] },
    { id: 'polish', n: ['פוליש ושעווה חיצוני', 'Exterior polish & wax', 'تلميع وشمع خارجي', 'Pulido y cera exterior'], price: 380, kw: ['פוליש', 'polish', 'שעווה', 'wax', 'تلميع', 'pulido'] },
    { id: 'full', n: ['חבילה מלאה פנים + חוץ', 'Full package inside + out', 'باقة كاملة داخل + خارج', 'Paquete completo interior + exterior'], price: 790, kw: ['מלא', 'full', 'complete', 'كامل', 'completo'] },
    { id: 'ceramic', n: ['ציפוי קרמי', 'Ceramic coating', 'طلاء سيراميك', 'Recubrimiento cerámico'], price: 0, manual: true, kw: ['קרמי', 'ceramic', 'سيراميك', 'cerámic', 'ceramic'] }
  ],
  ext: [
    { id: 'pet', n: ['שיער חיות / כתמים קשים', 'Pet hair / heavy stains', 'شعر حيوانات / بقع صعبة', 'Pelo de mascota / manchas'], price: 150, flat: true, kw: ['חיות', 'כלב', 'חתול', 'pet', 'dog', 'cat', 'شعر', 'mascota', 'perro', 'כתם', 'stain'] },
    { id: 'lights', n: ['שחזור פנסים', 'Headlight restoration', 'ترميم المصابيح', 'Restauración de faros'], price: 120, flat: true, kw: ['פנס', 'headlight', 'lights', 'مصابيح', 'faros'] }
  ],
  generic: { id: 'sedan', kw: ['רכב', 'car', 'سيارة', 'coche', 'auto'] },
  drop: { full: ['sedan', 'suv', 'polish'], ceramic: ['polish'], suv: ['sedan'] },
  q1: ['איזה דגם רכב ושנתון? ומה מצב הפנים?', 'Which car model and year? And how is the interior?', 'ما طراز السيارة وسنة الصنع؟ وما حالة الداخل؟', '¿Qué modelo y año de coche? ¿Y cómo está el interior?'],
  q2: ['איפה הרכב חונה? יש גישה לחשמל ולמים?', 'Where is the car parked? Is there access to power and water?', 'أين تقف السيارة؟ هل يتوفر كهرباء وماء؟', '¿Dónde está aparcado? ¿Hay acceso a electricidad y agua?'],
  a1: [['מאזדה 3 ‏2021, פנים במצב סביר', 'Mazda 3 2021, interior in fair shape', 'مازدا 3 موديل 2021، الداخل بحالة مقبولة', 'Mazda 3 2021, interior en estado aceptable'], ['טסלה חדשה, רוצים הגנה ארוכת טווח', 'New Tesla, want long-term protection', 'تسلا جديدة، نريد حماية طويلة الأمد', 'Tesla nuevo, quiero protección a largo plazo']],
  a2: ['חניון תת-קרקעי, יש חשמל ומים', 'Underground garage, power and water available', 'موقف تحت الأرض، يوجد كهرباء وماء', 'Garaje subterráneo, con luz y agua'],
  ex: ['פוליש וחבילה מלאה', 'full package and polish', 'باقة كاملة وتلميع', 'paquete completo y pulido'],
  scn: [
    { n: ['דיטיילינג פנים לרכב פרטי', 'Interior detail · sedan', 'تنظيف داخلي لسيارة عائلية', 'Detailing interior · turismo'], items: [['sedan', 1]], ext: [], a1: 0 },
    { n: ['חבילה מלאה + שיער חיות', 'Full package + pet hair', 'باقة كاملة + شعر حيوانات', 'Paquete completo + pelo de mascota'], items: [['full', 1]], ext: ['pet'], a1: 0 },
    { n: ['ציפוי קרמי → בדיקה ידנית', 'Ceramic coating → manual review', 'طلاء سيراميك ← فحص يدوي', 'Cerámico → revisión manual'], items: [['ceramic', 1]], ext: [], a1: 1 },
    { n: ['מעורב: SUV פנים + פוליש + פנסים', 'Mixed: SUV interior + polish + headlights', 'مختلط: داخلي SUV + تلميع + مصابيح', 'Mixto: SUV interior + pulido + faros'], items: [['suv', 1], ['polish', 1]], ext: ['lights'], a1: 0 }
  ] }
];
var PLANS = [
  { id: 'trial', name: 'planTrial', ils: { m: 0, y: 0 }, usd: { m: 0, y: 0 }, feats: ['tr1', 'tr2', 'tr3'] },
  { id: 'starter', name: 'planStarter', ils: { m: 149, y: 1490 }, usd: { m: 39, y: 390 }, hot: true, feats: ['st1', 'st2', 'st3', 'st4', 'st5', 'st6'] },
  { id: 'pro', name: 'planPro', ils: { m: 299, y: 2990 }, usd: { m: 79, y: 790 }, feats: ['pr1', 'pr2', 'pr3', 'pr4', 'pr5', 'pr6'] },
  { id: 'enterprise', name: 'planEnterprise', custom: true, feats: ['en1', 'en2', 'en3', 'en4'] }
];
var SIGNUP_URL = 'https://smartquote.clarvix.net/signup';
/* v1.9 analytics (GA4 via ga.js) + UTM/lang hand-over to sign-up */
var UTM_KEYS = ['utm_source', 'utm_medium', 'utm_campaign', 'utm_term', 'utm_content'];
var ATTR = (function () { var a = {}; try { var q = new URLSearchParams(location.search); UTM_KEYS.forEach(function (k) { var v = q.get(k); if (v) a[k] = v.slice(0, 100); });
  if (Object.keys(a).length) sessionStorage.setItem('clarvix.sq.attr', JSON.stringify(a)); else a = JSON.parse(sessionStorage.getItem('clarvix.sq.attr') || '{}') || {}; } catch (e) {}
  if (!a.utm_source) { a.utm_source = 'clarvix.net'; a.utm_medium = a.utm_medium || 'referral'; a.utm_campaign = a.utm_campaign || 'smartquote_demo'; }
  return a; })();
function signupUrl() { var q = new URLSearchParams(); UTM_KEYS.forEach(function (k) { if (ATTR[k]) q.set(k, ATTR[k]); }); q.set('lang', lang); return SIGNUP_URL + '?' + q.toString(); }
function track(name, params) { try { if (window.sqTrack) window.sqTrack(name, Object.assign({ language: lang, preset: S.preset ? S.preset.id : '' }, params || {})); } catch (e) {} }
function linkLoc(a) { var s = a.closest('section,header,footer'); return s ? (s.id || String(s.className).split(' ')[0] || s.tagName.toLowerCase()) : 'page'; }
var useUsd = function () { return lang === 'en' || lang === 'es'; };
var planCur = function (p) { return useUsd() ? p.usd : p.ils; };
var planMoney = function (n) { return useUsd() ? '$' + Math.round(n).toLocaleString('en-US') : money(n); };
var planMoneyEl = function (n) { return h('span', { class: 'money', text: planMoney(n) }); };


/* ---------- v2.0 strings: functional no-login trial ---------- */
Object.assign(T, {
  nav2: ['2 · צ׳אט וואטסאפ + CRM חי', '2 · Live WhatsApp chat + CRM', '2 · محادثة واتساب + CRM مباشر', '2 · Chat de WhatsApp + CRM en vivo'],
  nav5: ['3 · שאלות ותשובות הבוט', '3 · Bot questions & answers', '3 · أسئلة وأجوبة البوت', '3 · Preguntas y respuestas del bot'],
  nav3: ['4 · פורטל “העסק שלי”', '4 · “My business” portal', '4 · بوابة “عملي”', '4 · Portal “Mi negocio”'],
  nav4: ['5 · מחירים', '5 · Pricing', '5 · الأسعار', '5 · Precios'],
  safe: ['ניסיון מלא בלי הרשמה ובלי כרטיס אשראי. הכול רץ בדפדפן שלכם: לא נשלחות הודעות אמיתיות, והשינויים נשמרים רק במכשיר הזה.', 'A full trial with no sign-up and no card. Everything runs in your browser: no real messages are sent and your changes are saved only on this device.', 'تجربة كاملة بدون تسجيل وبدون بطاقة. كل شيء يعمل في متصفحكم: لا تُرسل رسائل حقيقية وتُحفظ التغييرات على هذا الجهاز فقط.', 'Prueba completa sin registro y sin tarjeta. Todo funciona en tu navegador: no se envían mensajes reales y los cambios se guardan solo en este dispositivo.'],
  bTitle: ['נסו את המוצר: צ׳אט וואטסאפ אמיתי + CRM, בלי הרשמה', 'Try the product: a real WhatsApp chat + CRM, no sign-up', 'جرّبوا المنتج: محادثة واتساب حقيقية + CRM بدون تسجيل', 'Prueba el producto: chat de WhatsApp real + CRM, sin registro'],
  bSub: ['אתם הלקוח: כתבו בחופשיות, בחרו תשובה מהירה או שלחו תמונה של ספה. הבוט שואל את השאלות שהגדרתם אחת-אחת, מחשב מחיר מהמחירון שלכם והליד נכנס ל-CRM, ושם אתם מאשרים ושולחים בלחיצה.', 'You are the customer: type freely, tap a quick reply or send a sofa photo. The bot asks your configured questions one by one, prices the job from your price list and the lead lands in the CRM, where you approve and send in one tap.', 'أنتم الزبون: اكتبوا بحرية أو اختاروا ردًا سريعًا أو أرسلوا صورة كنبة. يطرح البوت أسئلتكم واحدًا تلو الآخر ويحسب السعر من قائمة أسعاركم، ويصل العميل إلى الـCRM حيث توافقون وترسلون بنقرة.', 'Tú eres el cliente: escribe libremente, toca una respuesta rápida o envía una foto de un sofá. El bot hace tus preguntas una a una, calcula el precio con tu tarifa y el lead entra al CRM, donde apruebas y envías con un toque.'],
  bPick: ['הודעות לקוח לדוגמה (לחיצה פותחת שיחה חדשה)', 'Sample customer messages (tap to start a new chat)', 'رسائل زبون نموذجية (انقر لبدء محادثة)', 'Mensajes de ejemplo (toca para iniciar un chat)'],
  bReplay: ['↺ שיחה חדשה עם לקוח בדיקה', '↺ New chat with a test customer', '↺ محادثة جديدة مع زبون تجريبي', '↺ Nuevo chat con un cliente de prueba'],
  bType: ['כתבו הודעה כלקוח…', 'Type a message as the customer…', 'اكتبوا رسالة كزبون…', 'Escribe como cliente…'],
  chatSend: ['שליחה', 'Send', 'إرسال', 'Enviar'],
  chatPhotoAria: ['שליחת תמונה', 'Send a photo', 'إرسال صورة', 'Enviar una foto'],
  chipPhoto: ['📷 שליחת תמונה לדוגמה', '📷 Send a sample photo', '📷 إرسال صورة نموذجية', '📷 Enviar foto de ejemplo'],
  cSub: ["מחירון, מותג, חיבור וואטסאפ ונתוני הבוט. ערכו מחירים, הוסיפו או מחקו שירותים ותוספות, והצ׳אט וה-CRM מתעדכנים מיד. התוכנית והחיוב מוצגים בפאנל קבוע, למידע בלבד.", "Price list, brand, WhatsApp connection and bot stats. Edit prices, add or remove services and extras, and the chat and CRM update instantly. Plan and billing are shown in a fixed, information-only panel.", "قائمة الأسعار والعلامة وربط واتساب وإحصاءات البوت. عدّلوا الأسعار وأضيفوا أو احذفوا خدمات وإضافات، فيتحدّث الدردشة والـCRM فورًا. الباقة والفوترة معروضتان في لوحة ثابتة للعلم فقط.", "Precios, marca, conexión de WhatsApp y estadísticas del bot. Edita precios, añade o quita servicios y extras, y el chat y el CRM se actualizan al instante. El plan y la facturación se muestran en un panel fijo, solo informativo."],
  prIntro: ['כל המחירים בש״ח, סופיים וללא מע״מ (עוסק פטור). ערכו, הוסיפו או מחקו: הצ׳אט וה-CRM משתמשים בזה מיד.', 'All prices in ₪, final, no VAT (VAT-exempt dealer). Edit, add or delete: the chat and the CRM use it right away.', 'كل الأسعار بالشيكل، نهائية وبدون ضريبة. عدّلوا أو أضيفوا أو احذفوا: تستخدمها المحادثة والـCRM فورًا.', 'Todos los precios en ₪, finales y sin IVA (exento). Edita, añade o elimina: el chat y el CRM lo usan al momento.'],
  prName: ['שם', 'Name', 'الاسم', 'Nombre'], prUnit: ['תמחור', 'Pricing', 'التسعير', 'Tarificación'],
  prAddSvc: ['+ הוספת שירות', '+ Add service', '+ إضافة خدمة', '+ Añadir servicio'],
  prAddExt: ['+ הוספת תוספת', '+ Add extra', '+ إضافة خدمة إضافية', '+ Añadir extra'],
  prPerJob: ['לעבודה', 'per job', 'لكل عمل', 'por trabajo'], prPerItem: ['לכל פריט', 'per item', 'لكل قطعة', 'por pieza'],
  prNewSvc: ['שירות חדש', 'New service', 'خدمة جديدة', 'Servicio nuevo'], prNewExt: ['תוספת חדשה', 'New extra', 'إضافة جديدة', 'Extra nuevo'],
  prReset: ['↺ איפוס מחירון', '↺ Reset price list', '↺ إعادة ضبط الأسعار', '↺ Restaurar tarifa'],
  vatNote: ['מחיר סופי · עוסק פטור · ללא מע״מ', 'Final price · VAT-exempt dealer · no VAT', 'سعر نهائي · معفى من الضريبة', 'Precio final · exento de IVA'],
  qaGreet: ['שלום! כאן העוזר החכם של {biz} 👋 במה נוכל לעזור? כתבו בחופשיות (למשל: “{ex}”) או שלחו תמונה 📷', 'Hi! This is the smart assistant of {biz} 👋 How can we help? Write freely (e.g. “{ex}”) or send a photo 📷', 'أهلاً! أنا المساعد الذكي لـ {biz} 👋 كيف نساعدكم؟ اكتبوا بحرية (مثلاً: “{ex}”) أو أرسلوا صورة 📷', '¡Hola! Soy el asistente inteligente de {biz} 👋 ¿En qué te ayudamos? Escribe libremente (p. ej. “{ex}”) o envía una foto 📷'],
  qaPhoto: ['קיבלתי את התמונה 👍 נראה כמו {item}. כמה שאלות קצרות ונחשב מחיר מדויק.', 'Got the photo 👍 Looks like: {item}. A few short questions and we’ll calculate an exact price.', 'وصلت الصورة 👍 يبدو أنها: {item}. بعض الأسئلة القصيرة ونحسب سعرًا دقيقًا.', 'Recibí la foto 👍 Parece: {item}. Unas preguntas cortas y calculamos un precio exacto.'],
  qaNoMatch: ['לא בטוח שהבנתי מה צריך 🙂 בחרו מהרשימה או כתבו למשל: “{ex}”', 'Not sure what you need 🙂 Pick from the list or write e.g. “{ex}”', 'لست متأكدًا مما تحتاجونه 🙂 اختاروا من القائمة أو اكتبوا مثلاً: “{ex}”', 'No estoy seguro de qué necesitas 🙂 Elige de la lista o escribe p. ej. “{ex}”'],
  qaRetry: ['לא בטוח שהבנתי 🙂 אפשר לבחור אחת מהאפשרויות:', 'Not sure I got that 🙂 Please pick one of the options:', 'لم أفهم تمامًا 🙂 اختاروا أحد الخيارات:', 'No estoy seguro de haberlo entendido 🙂 Elige una opción:'],
  qaSummary: ['תודה! זה הסיכום:\n{lines}\nסה״כ: {total} (מחיר סופי, ללא מע״מ)\nההצעה {id} עברה לאישור של {biz} ותישלח אליכם בדקות הקרובות.', 'Thanks! Here is the summary:\n{lines}\nTotal: {total} (final price, no VAT)\nQuote {id} is with {biz} for approval and will reach you in a few minutes.', 'شكرًا! هذا الملخص:\n{lines}\nالمجموع: {total} (سعر نهائي، بدون ضريبة)\nالعرض {id} بانتظار موافقة {biz} وسيصلكم خلال دقائق.', '¡Gracias! Este es el resumen:\n{lines}\nTotal: {total} (precio final, sin IVA)\nLa cotización {id} está pendiente de aprobación de {biz} y te llegará en unos minutos.'],
  qaManual: ['תודה! חלק מהעבודה דורש בדיקה אישית 🔍 {biz} יחזור אליכם עם מחיר סופי בקרוב (הצעה {id}).', 'Thanks! Part of the job needs a personal review 🔍 {biz} will get back to you with a final price soon (quote {id}).', 'شكرًا! جزء من العمل يحتاج فحصًا شخصيًا 🔍 سيعود إليكم {biz} بسعر نهائي قريبًا (العرض {id}).', '¡Gracias! Parte del trabajo requiere revisión personal 🔍 {biz} te enviará el precio final pronto (cotización {id}).'],
  qaApproval: ['✅ הצעת המחיר {id} אושרה: {total} (מחיר סופי, ללא מע״מ). נתאם מועד?', '✅ Your quote {id} is confirmed: {total} (final price, no VAT). Shall we schedule it?', '✅ تم تأكيد عرض السعر {id}: {total} (سعر نهائي، بدون ضريبة). هل ننسّق موعدًا؟', '✅ Tu cotización {id} está confirmada: {total} (precio final, sin IVA). ¿Coordinamos la fecha?'],
  qaBooked: ['מעולה, תודה! 📅 {biz} יחזור אליכם עוד היום לתיאום מועד.', 'Great, thank you! 📅 {biz} will contact you today to schedule.', 'رائع، شكرًا! 📅 سيتواصل معكم {biz} اليوم لتحديد موعد.', '¡Genial, gracias! 📅 {biz} te contactará hoy para agendar.'],
  qaHuman: ['קיבלתי 🙏 העברתי את ההודעה ל-{biz}, יחזרו אליכם בקרוב.', 'Got it 🙏 I passed your message to {biz}; they’ll get back to you soon.', 'تم 🙏 نقلت رسالتكم إلى {biz} وسيعودون إليكم قريبًا.', 'Recibido 🙏 Le pasé tu mensaje a {biz}; te responderán pronto.'],
  qMat: ['מאיזה חומר הריפוד? בד או עור (או דמוי עור)?', 'What is the upholstery made of? Fabric or leather (or faux leather)?', 'ما نوع التنجيد؟ قماش أم جلد (أو جلد صناعي)؟', '¿De qué material es el tapizado? ¿Tela o cuero (o polipiel)?'],
  oFabric: ['בד', 'Fabric', 'قماش', 'Tela'], oMicro: ['מיקרופייבר', 'Microfiber', 'مايكروفايبر', 'Microfibra'], oLeather: ['עור / דמוי עור', 'Leather / faux leather', 'جلد / جلد صناعي', 'Cuero / polipiel'],
  rLeather: ['ריפוד עור דורש בדיקה של בעל העסק, ונחזור עם מחיר מדויק.', 'Leather needs a check by the owner; we’ll come back with an exact price.', 'الجلد يحتاج فحصًا من صاحب العمل، وسنعود بسعر دقيق.', 'El cuero requiere revisión del dueño; volveremos con un precio exacto.'],
  qCond: ['מה המצב: ניקוי רענון רגיל, או כתמים קשים / ריח של חיות?', 'What is the condition: a regular refresh, or heavy stains / pet odor?', 'ما الحالة: تنظيف عادي، أم بقع صعبة / رائحة حيوانات؟', '¿Cuál es el estado: limpieza normal, o manchas difíciles / olor a mascotas?'],
  oRegular: ['רענון רגיל', 'Regular refresh', 'تنظيف عادي', 'Limpieza normal'], oStains: ['כתמים קשים', 'Heavy stains', 'بقع صعبة', 'Manchas difíciles'], oOdor: ['ריח של חיות / שתן', 'Pet / urine odor', 'رائحة حيوانات / بول', 'Olor a mascotas / orina'],
  rStains: ['נטפל בכתמים בטיפול ייעודי 👍', 'We’ll treat the stains with a dedicated process 👍', 'سنعالج البقع بعلاج مخصص 👍', 'Trataremos las manchas con un proceso especial 👍'],
  rOdor: ['נשתמש בטיפול אנזימטי לנטרול ריחות 🐾', 'We’ll use an enzyme treatment to neutralize odors 🐾', 'سنستخدم علاجًا إنزيميًا لإزالة الروائح 🐾', 'Usaremos un tratamiento enzimático contra olores 🐾'],
  qProt: ['רוצים גם הגנה נגד כתמים (אימפרגנציה)?', 'Would you also like stain protection (impregnation)?', 'هل تريدون أيضًا حماية من البقع؟', '¿Quieres también protección antimanchas?'],
  oProtYes: ['כן, להוסיף הגנה', 'Yes, add protection', 'نعم، أضيفوا الحماية', 'Sí, añadir protección'], oNo: ['לא, תודה', 'No, thanks', 'لا، شكرًا', 'No, gracias'],
  qExtras: ['להוסיף אחת מהתוספות?', 'Would you like to add an extra?', 'هل تريدون إضافة خدمة إضافية؟', '¿Quieres añadir algún extra?'],
  rManual: ['זה דורש בדיקה של בעל העסק, ונחזור עם מחיר מדויק.', 'This needs a check by the owner; we’ll come back with an exact price.', 'هذا يحتاج فحصًا من صاحب العمل، وسنعود بسعر دقيق.', 'Esto requiere revisión del dueño; volveremos con un precio exacto.'],
  odorExt: ['נטרול ריחות (חיות / שתן)', 'Odor removal (pets / urine)', 'إزالة الروائح (حيوانات / بول)', 'Eliminación de olores (mascotas / orina)'],
  custApprove: ['✅ מאשר/ת, בואו נתאם', '✅ Approve, let’s schedule', '✅ موافق، لننسّق موعدًا', '✅ Acepto, coordinemos'],
  custAsk: ['❓ יש לי שאלה', '❓ I have a question', '❓ لدي سؤال', '❓ Tengo una pregunta'],
  crmNew: ['+ לקוח בדיקה חדש', '+ New test customer', '+ زبون تجريبي جديد', '+ Nuevo cliente de prueba'],
  crmReset: ['↺ איפוס הסשן', '↺ Reset session', '↺ إعادة ضبط الجلسة', '↺ Reiniciar sesión'],
  crmBack: ['→ חזרה ללידים', '← Back to leads', '→ العودة إلى العملاء', '← Volver a los leads'],
  crmAmount: ['סכום ההצעה (₪, סופי ללא מע״מ)', 'Quote amount (₪, final, no VAT)', 'مبلغ العرض (₪، نهائي بدون ضريبة)', 'Importe (₪, final, sin IVA)'],
  crmNotes: ['הערות פנימיות', 'Internal notes', 'ملاحظات داخلية', 'Notas internas'],
  crmStatus: ['סטטוס', 'Status', 'الحالة', 'Estado'],
  crmHistory: ['היסטוריית השיחה', 'Conversation history', 'سجل المحادثة', 'Historial de la conversación'],
  crmOpenChat: ['פתיחת השיחה בטלפון', 'Open this chat on the phone', 'فتح المحادثة في الهاتف', 'Abrir este chat en el teléfono'],
  crmApproveSend: ['✓ אישור ושליחה ללקוח', '✓ Approve & send', '✓ موافقة وإرسال', '✓ Aprobar y enviar'],
  crmEmpty: ['עדיין אין לידים. כתבו בצ׳אט כלקוח כדי ליצור ליד.', 'No leads yet. Chat as a customer to create one.', 'لا يوجد عملاء بعد. تحدثوا كزبون لإنشاء عميل.', 'Aún no hay leads. Escribe en el chat como cliente para crear uno.'],
  crmPhoto: ['תמונה מהלקוח', 'Customer photo', 'صورة الزبون', 'Foto del cliente'],
  crmNeedPrice: ['נדרש מחיר: הקלידו סכום ואז אשרו', 'Price needed: enter an amount, then approve', 'مطلوب سعر: أدخلوا المبلغ ثم وافقوا', 'Falta el precio: escribe el importe y aprueba'],
  crmOpenLead: ['פתיחה וקביעת מחיר', 'Open & set price', 'فتح وتحديد السعر', 'Abrir y fijar precio'],
  crmLines: ['פירוט ההצעה', 'Quote breakdown', 'تفاصيل العرض', 'Desglose'],
  st_new: ['חדש · ממתין לאישור', 'New · awaiting approval', 'جديد · بانتظار الموافقة', 'Nuevo · pendiente'],
  st_review: ['חדש · דורש מחיר', 'New · needs a price', 'جديد · يحتاج سعرًا', 'Nuevo · falta precio'],
  st_sent: ['הצעה נשלחה', 'Quote sent', 'تم إرسال العرض', 'Enviada'],
  st_approved: ['אושר ע״י הלקוח', 'Approved by customer', 'وافق الزبون', 'Aprobada por el cliente'],
  st_scheduled: ['נקבע מועד', 'Scheduled', 'تم تحديد موعد', 'Agendada'],
  st_closed: ['סגור', 'Closed', 'مغلق', 'Cerrada'],
  kValue: ['שווי הצעות שנשלחו', 'Value of sent quotes', 'قيمة العروض المرسلة', 'Valor enviado'],
  toastSent: ['✅ ההצעה נשלחה ללקוח בוואטסאפ', '✅ Quote sent to the customer on WhatsApp', '✅ تم إرسال العرض للزبون عبر واتساب', '✅ Cotización enviada al cliente por WhatsApp'],
  toastCust: ['🎉 הלקוח אישר את ההצעה', '🎉 The customer approved the quote', '🎉 وافق الزبون على العرض', '🎉 El cliente aprobó la cotización'],
  qaTitle: ['שאלות ותשובות הבוט', 'Bot questions & answers', 'أسئلة وأجوبة البوت', 'Preguntas y respuestas del bot'],
  qaSub: ['עריכת שיחת הבוט: מה הבוט אומר, אילו שאלות הוא שואל ובאיזה סדר, אילו תשובות הלקוח יכול לבחור ומה כל תשובה מוסיפה למחיר. השינויים נשמרים בדפדפן ונכנסים לצ׳אט מיד.', 'Edit the bot conversation: what it says, which questions it asks and in what order, which answers the customer can pick and what each answer adds to the price. Changes are saved in your browser and go live in the chat instantly.', 'عدّلوا محادثة البوت: ماذا يقول، وما الأسئلة وبأي ترتيب، وما الإجابات المتاحة للزبون وما تضيفه كل إجابة إلى السعر. تُحفظ التغييرات في المتصفح وتظهر في المحادثة فورًا.', 'Edita la conversación del bot: qué dice, qué preguntas hace y en qué orden, qué respuestas puede elegir el cliente y cuánto suma cada una al precio. Los cambios se guardan en tu navegador y entran al chat al instante.'],
  qaTest: ['▶ בדוק בצ׳אט עכשיו', '▶ Test in the chat now', '▶ جرّب في المحادثة الآن', '▶ Probar en el chat ahora'],
  qaReset: ['↺ איפוס לברירת מחדל', '↺ Restore defaults', '↺ استعادة الافتراضي', '↺ Restaurar valores por defecto'],
  qaMsgs: ['הודעות הבוט', 'Bot messages', 'رسائل البوت', 'Mensajes del bot'],
  qaGreetL: ['ברכת פתיחה', 'Opening greeting', 'تحية الافتتاح', 'Saludo inicial'],
  qaPhotoL: ['תגובה כשהלקוח שולח תמונה', 'Reply when the customer sends a photo', 'الرد عند إرسال صورة', 'Respuesta cuando el cliente envía una foto'],
  qaNoMatchL: ['כשהבוט לא מזהה מה צריך', 'When the bot can’t tell what is needed', 'عندما لا يتعرف البوت على المطلوب', 'Cuando el bot no reconoce lo que se necesita'],
  qaRetryL: ['כשהתשובה לא ברורה', 'When an answer is unclear', 'عندما تكون الإجابة غير واضحة', 'Cuando una respuesta no es clara'],
  qaSummaryL: ['הודעת סיכום / הצעת מחיר', 'Summary / quote message', 'رسالة الملخص / العرض', 'Mensaje de resumen / cotización'],
  qaManualL: ['כשנדרשת בדיקה ידנית', 'When a manual review is needed', 'عند الحاجة إلى فحص يدوي', 'Cuando hace falta revisión manual'],
  qaApprovalL: ['הודעת אישור (נשלחת כשמאשרים ב-CRM)', 'Approval message (sent when you approve in the CRM)', 'رسالة الموافقة (تُرسل عند الموافقة في الـCRM)', 'Mensaje de aprobación (se envía al aprobar en el CRM)'],
  qaBookedL: ['כשהלקוח מאשר את ההצעה', 'When the customer accepts the quote', 'عندما يوافق الزبون على العرض', 'Cuando el cliente acepta la cotización'],
  qaHumanL: ['הודעה חופשית אחרי ההצעה', 'Free-text message after the quote', 'رسالة حرة بعد العرض', 'Mensaje libre después de la cotización'],
  qaVars: ['משתנים: {biz} שם העסק · {lines} פירוט · {total} סה״כ · {id} מס׳ הצעה · {item} הפריט בתמונה · {ex} דוגמה', 'Variables: {biz} business name · {lines} breakdown · {total} total · {id} quote no. · {item} item in the photo · {ex} example', 'المتغيرات: {biz} اسم العمل · {lines} التفاصيل · {total} المجموع · {id} رقم العرض · {item} القطعة في الصورة · {ex} مثال', 'Variables: {biz} negocio · {lines} desglose · {total} total · {id} n.º de cotización · {item} objeto de la foto · {ex} ejemplo'],
  qaQs: ['שאלות הבוט (לפי הסדר)', 'Bot questions (in order)', 'أسئلة البوت (بالترتيب)', 'Preguntas del bot (en orden)'],
  qaQ: ['שאלה', 'Question', 'سؤال', 'Pregunta'], qaOn: ['פעילה', 'Active', 'مفعّل', 'Activa'],
  qaUp: ['הזזה למעלה', 'Move up', 'تحريك للأعلى', 'Subir'], qaDown: ['הזזה למטה', 'Move down', 'تحريك للأسفل', 'Bajar'], qaDel: ['מחיקה', 'Delete', 'حذف', 'Eliminar'],
  qaText: ['טקסט השאלה', 'Question text', 'نص السؤال', 'Texto de la pregunta'],
  qaOpts: ['תשובות אפשריות (כפתורי תשובה מהירה)', 'Possible answers (quick-reply buttons)', 'الإجابات المحتملة (أزرار رد سريع)', 'Respuestas posibles (botones rápidos)'],
  qaFree: ['אין תשובות מוגדרות: הלקוח עונה בטקסט חופשי.', 'No answers set: the customer replies in free text.', 'لا توجد إجابات: يرد الزبون بنص حر.', 'Sin respuestas: el cliente contesta con texto libre.'],
  qaLabel: ['תשובה', 'Answer', 'الإجابة', 'Respuesta'], qaKw: ['מילות מפתח (מופרדות בפסיק)', 'Keywords (comma-separated)', 'كلمات مفتاحية (مفصولة بفواصل)', 'Palabras clave (separadas por comas)'],
  qaReply: ['תגובת הבוט (לא חובה)', 'Bot reply (optional)', 'رد البوت (اختياري)', 'Respuesta del bot (opcional)'],
  qaPrice: ['השפעה על המחיר', 'Price effect', 'التأثير على السعر', 'Efecto en el precio'],
  qaPriceNone: ['ללא שינוי במחיר', 'No price change', 'بدون تغيير', 'Sin cambio de precio'], qaPriceFixed: ['תוספת קבועה (₪)', 'Fixed add-on (₪)', 'إضافة ثابتة (₪)', 'Suplemento fijo (₪)'],
  qaFromTariff: ['מהמחירון: ', 'From price list: ', 'من قائمة الأسعار: ', 'De la tarifa: '],
  qaManualOpt: ['מעביר לבדיקה ידנית', 'Sends to manual review', 'يحوّل إلى فحص يدوي', 'Envía a revisión manual'],
  qaAddOpt: ['+ הוספת תשובה', '+ Add answer', '+ إضافة إجابة', '+ Añadir respuesta'], qaAddQ: ['+ הוספת שאלה', '+ Add question', '+ إضافة سؤال', '+ Añadir pregunta'],
  qaNewQ: ['שאלה חדשה?', 'New question?', 'سؤال جديد؟', '¿Pregunta nueva?'], qaNewOpt: ['תשובה חדשה', 'New answer', 'إجابة جديدة', 'Respuesta nueva'],
  qaSavedNote: ['נשמר אוטומטית בדפדפן הזה', 'Saved automatically in this browser', 'يُحفظ تلقائيًا في هذا المتصفح', 'Se guarda automáticamente en este navegador'],
  qaResetDone: ['שוחזרו ברירות המחדל ✓', 'Defaults restored ✓', 'تمت استعادة الافتراضي ✓', 'Valores por defecto restaurados ✓']
});

/* ---------- State (v2.0: functional no-login trial, persisted in localStorage) ---------- */
var REDUCED = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
var SKEY = 'clarvix.sq.demo.v3';
try { localStorage.removeItem('clarvix.sq.demo.v2'); } catch (e) {}
var S = { preset: PRESETS[0], cfgs: {}, cfg: null, auto: false, leads: [], active: null, runs: 0, seq: 10, view: null,
  tab: 'prices', cycle: 'm', cancelled: false, wa: 0, waPhone: '', waType: 'a', waErr: false, nextDate: new Date(Date.now() + 18 * 864e5),
  toastT: 0, waT: 0, saveT: 0, trk: {} };
var DIGITS = ['4821', '1937', '6502', '7714'];
var clone = function (v) { return JSON.parse(JSON.stringify(v)); };
var uid = function (p) { return p + Math.random().toString(36).slice(2, 8); };
var wait = function (ms) { return REDUCED ? 30 : ms; };
function cfg() { return S.cfg; }
function svcById(id) { return cfg().svc.filter(function (s) { return s.id === id; })[0]; }
function extById(id) { return cfg().ext.filter(function (s) { return s.id === id; })[0]; }
function bizName() { return cfg().name || S.preset.name; }
function tagText() { return cfg().tag != null ? cfg().tag : L(S.preset.tag); }
function initial() { var c = Array.from((bizName() || '?').trim())[0]; return c ? c.toUpperCase() : '?'; }
function ink(hex) {
  var m = /^#?([0-9a-f]{6})$/i.exec(hex || ''); if (!m) return '#ffffff';
  var n = parseInt(m[1], 16), c = [(n >> 16) & 255, (n >> 8) & 255, n & 255].map(function (v) { v /= 255; return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); });
  return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2] > 0.4 ? '#10303a' : '#ffffff';
}
function trackOnce(name, params, key) { var k = name + ':' + (key || ''), now = Date.now(); if (S.trk[k] && now - S.trk[k] < 4000) return; S.trk[k] = now; track(name, params); }

/* ---------- Default configuration per preset (brand, price list, bot Q&A) ---------- */
function O(label, kw, extra) { return Object.assign({ id: uid('o'), label: clone(label), kw: (kw || []).slice(), reply: '', ext: '', fixed: false, price: 0, manual: false }, extra || {}); }
function defaultQA(p) {
  var qa = { greet: clone(T.qaGreet), photo: clone(T.qaPhoto), noMatch: clone(T.qaNoMatch), retry: clone(T.qaRetry), summary: clone(T.qaSummary),
    manual: clone(T.qaManual), approval: clone(T.qaApproval), booked: clone(T.qaBooked), human: clone(T.qaHuman) };
  if (p.id === 'sofa') qa.questions = [
    { id: 'mat', on: true, text: clone(T.qMat), opts: [O(T.oFabric, ['בד', 'fabric', 'قماش', 'tela']), O(T.oMicro, ['מיקרו', 'micro', 'مايكرو']),
      O(T.oLeather, ['עור', 'leather', 'جلد', 'cuero', 'piel'], { manual: true, reply: clone(T.rLeather) })] },
    { id: 'cond', on: true, text: clone(T.qCond), opts: [O(T.oRegular, ['רגיל', 'רענון', 'regular', 'normal', 'عادي']),
      O(T.oStains, ['כתם', 'כתמים', 'stain', 'بقع', 'بقعة', 'mancha'], { ext: 'stains', reply: clone(T.rStains) }),
      O(T.oOdor, ['ריח', 'שתן', 'odor', 'smell', 'urine', 'رائحة', 'olor', 'orina'], { ext: 'odor', reply: clone(T.rOdor) })] },
    { id: 'prot', on: true, text: clone(T.qProt), opts: [O(T.oProtYes, ['הגנה', 'אימפרג', 'כן', 'yes', 'protect', 'حماية', 'نعم', 'protec', 'sí'], { ext: 'protect' }), O(T.oNo, ['לא', 'no ', 'لا'])] },
    { id: 'loc', on: true, text: clone(p.q2), opts: [] }];
  else qa.questions = [
    { id: 'q1', on: true, text: clone(p.q1), opts: [O(p.a1[0], []), O(p.a1[1], [], { manual: true, reply: clone(T.rManual) })] },
    { id: 'extras', on: true, text: clone(T.qExtras), opts: p.ext.map(function (e) { return O(e.n, e.kw, { ext: e.id }); }).concat([O(T.oNo, ['לא', 'no ', 'لا'])]) },
    { id: 'loc', on: true, text: clone(p.q2), opts: [] }];
  return qa;
}
function defaultTariff(p) {
  var t = { min: p.min, manualFee: p.manualFee,
    svc: p.svc.map(function (s) { return { id: s.id, n: clone(s.n), price: s.price, unit: s.manual ? 'manual' : (s.unit === 'm2' ? 'm2' : 'pc'), kw: s.kw.slice() }; }),
    ext: p.ext.map(function (e) { return { id: e.id, n: clone(e.n), price: e.price, per: 'job', kw: e.kw.slice() }; }) };
  if (p.id === 'sofa' && !t.ext.some(function (e) { return e.id === 'odor'; }))
    t.ext.push({ id: 'odor', n: clone(T.odorExt), price: 120, per: 'job', kw: ['ריח', 'שתן', 'odor', 'smell', 'urine', 'رائحة', 'olor', 'orina'] });
  return t;
}
function defaultBrand(p) { return { name: p.name, tag: null, p: p.p, a: p.a, logo: null }; }
function defaultCfg(p) {
  var c = Object.assign({ v: 2 }, defaultBrand(p), defaultTariff(p), { qa: defaultQA(p) });
  c.photoItem = p.id === 'sofa' ? 'corner' : p.svc[0].id;
  return c;
}
function validCfg(c) { return c && c.v === 2 && Array.isArray(c.svc) && Array.isArray(c.ext) && c.qa && Array.isArray(c.qa.questions); }

/* ---------- Persistence ---------- */
function persist() { clearTimeout(S.saveT); S.saveT = setTimeout(saveNow, 200); }
function saveNow() {
  var data = { v: 2, preset: S.preset.id, cfgs: S.cfgs, leads: S.leads, active: S.active, seq: S.seq, runs: S.runs, auto: S.auto };
  var rep = function (k, v) { return k === 'q' ? undefined : v; };
  try { localStorage.setItem(SKEY, JSON.stringify(data, rep)); }
  catch (e) { try { localStorage.setItem(SKEY, JSON.stringify(data, function (k, v) { if (k === 'q') return undefined; if ((k === 'photo' || k === 'logo') && typeof v === 'string' && v.indexOf('data:') === 0) return null; return v; })); } catch (e2) {} }
}
function restore() {
  try {
    var d = JSON.parse(localStorage.getItem(SKEY) || 'null'); if (!d || d.v !== 2) return false;
    var p = PRESETS.filter(function (x) { return x.id === d.preset; })[0]; if (!p) return false;
    S.cfgs = {}; Object.keys(d.cfgs || {}).forEach(function (k) { if (validCfg(d.cfgs[k])) S.cfgs[k] = d.cfgs[k]; });
    S.preset = p; S.cfg = S.cfgs[p.id] || (S.cfgs[p.id] = defaultCfg(p));
    S.leads = Array.isArray(d.leads) ? d.leads : []; S.seq = d.seq || 10; S.runs = d.runs || 0; S.auto = !!d.auto;
    if (d.active) { var same = S.leads.filter(function (l) { return l.id === d.active.id; })[0]; S.active = same || d.active; }
    return true;
  } catch (e) { return false; }
}

/* ---------- Pricing ---------- */
function kws(s) { var a = (s.kw || []).map(function (k) { return String(k).toLowerCase(); }); if (typeof s.n === 'string' && s.n.trim()) a.push(s.n.toLowerCase().trim()); return a.filter(function (k) { return k.trim().length >= 2; }); }
var WORDNUM = { 'שני': 2, 'שתי': 2, 'שתיים': 2, 'שלוש': 3, 'שלושה': 3, 'ארבע': 4, 'ארבעה': 4, 'two': 2, 'three': 3, 'four': 4, 'dos': 2, 'tres': 3, 'cuatro': 4, 'اثنين': 2, 'ثلاث': 3, 'أربع': 4 };
function numNear(t, list, m2) {
  for (var i = 0; i < list.length; i++) {
    var k = list[i], at = t.indexOf(k); if (at < 0) continue;
    var before = t.slice(Math.max(0, at - 12), at), m = /(\d+)[^\d]{0,4}$/.exec(before);
    if (m) return parseInt(m[1], 10);
    var w = before.trim().split(/\s+/).pop() || ''; w = w.replace(/^ו-?/, '');
    if (WORDNUM[w]) return WORDNUM[w];
    if (m2) { var a = /^[^\d]{0,10}?(\d+)/.exec(t.slice(at + k.length, at + k.length + 16)); if (a) return parseInt(a[1], 10); }
  }
  return 0;
}
function parseMsg(text) {
  var C = cfg(), t = ' ' + String(text || '').toLowerCase() + ' ';
  var found = C.svc.filter(function (s) { return kws(s).some(function (k) { return t.indexOf(k) >= 0; }); }).map(function (s) { return s.id; });
  var P = S.preset, fam = P.id === 'sofa' ? ['sofa2', 'sofa3', 'corner', 'leather'] : P.svc.map(function (s) { return s.id; });
  if (P.generic && svcById(P.generic.id) && P.generic.kw.some(function (k) { return t.indexOf(k) >= 0; }) && !found.some(function (id) { return fam.indexOf(id) >= 0; })) found.unshift(P.generic.id);
  Object.keys(P.drop || {}).forEach(function (k) { if (found.indexOf(k) >= 0) found = found.filter(function (x) { return x === k || P.drop[k].indexOf(x) < 0; }); });
  if (!found.length) return null;
  var items = found.map(function (id) {
    var d = svcById(id), m2 = d.unit === 'm2', list = kws(d); if (P.generic && id === P.generic.id) list = list.concat(P.generic.kw);
    var q = numNear(t, list, m2);
    return [id, m2 ? Math.min(q || 10, 300) : Math.min(Math.max(q || 1, 1), 20)];
  });
  var ext = C.ext.filter(function (e) { return kws(e).some(function (k) { return t.indexOf(k) >= 0; }); }).map(function (e) { return e.id; });
  return { items: items, ext: ext };
}
function calc(items, extIds, adds, manual) {
  var C = cfg(), lines = [], sub = 0, man = !!manual, pieces = 0;
  (items || []).forEach(function (it) {
    var d = svcById(it[0]), q = it[1]; if (!d) return;
    if (d.unit === 'manual') { man = true; lines.push({ name: L(d.n) + (q > 1 ? ' × ' + q : ''), amt: null }); return; }
    var amt = Number(d.price) * q; sub += amt; if (d.unit !== 'm2') pieces += q;
    lines.push({ name: L(d.n) + (d.unit === 'm2' ? ' × ' + q + ' m²' : (q > 1 ? ' × ' + q : '')), amt: amt });
  });
  (extIds || []).forEach(function (id) { // v2.0: extras are charged once per job unless set "per item" (fixes stains × every chair)
    var e = extById(id); if (!e) return;
    var mult = e.per === 'item' ? Math.max(1, pieces) : 1, amt = Number(e.price) * mult; sub += amt;
    lines.push({ name: L(e.n) + (mult > 1 ? ' × ' + mult : ''), amt: amt });
  });
  (adds || []).forEach(function (a) { sub += Number(a.amt) || 0; lines.push({ name: a.label, amt: Number(a.amt) || 0 }); });
  var total = sub, minApplied = false;
  if (!man && sub < Number(C.min || 0)) { total = Number(C.min); minApplied = true; }
  return { lines: lines, sub: sub, total: total, manual: man, minApplied: minApplied };
}
function newQid() { var a = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789', s = 'Q'; for (var i = 0; i < 6; i++) s += a[Math.floor(Math.random() * a.length)]; return s; }
function leadTotal(l) { return l.amount != null ? Number(l.amount) : (l.res ? l.res.total : 0); }
function fill(tpl, l, extra) {
  var lines = l && l.res ? l.res.lines.map(function (ln) { return '• ' + ln.name + (ln.amt == null ? '' : ' — ' + money(ln.amt)); }).join('\n') : '';
  var map = Object.assign({ biz: bizName(), ex: L(S.preset.ex), id: l && l.qid ? l.qid : '', total: l && l.res ? money(leadTotal(l)) : '', lines: lines, item: '' }, extra || {});
  return String(tpl || '').replace(/\{(biz|ex|id|total|lines|item)\}/g, function (m, k) { return map[k]; });
}

/* ---------- Brand ---------- */
function applyBrand() {
  var C = cfg(), r = document.documentElement.style;
  r.setProperty('--bp', C.p); r.setProperty('--bpi', ink(C.p)); r.setProperty('--ba', C.a); r.setProperty('--bai', ink(C.a));
  $$('.js-logo').forEach(function (el) { el.textContent = ''; if (C.logo) el.append(h('img', { src: C.logo, alt: '' })); else el.textContent = initial(); });
  $$('.js-biz').forEach(function (el) { el.textContent = bizName(); });
  $('#tabTitle').textContent = bizName() + ' · CRM';
  $('#miniTag').textContent = tagText(); $('#crmTag').textContent = tagText();
}
function syncInputs() { var C = cfg(); $('#bizName').value = C.name; $('#bizTag').value = tagText(); $('#colP').value = C.p; $('#colA').value = C.a; $('#bizName').placeholder = S.preset.name; $('#autoApprove').checked = S.auto; }
function loadPreset(p) {
  S.preset = p; S.cfg = S.cfgs[p.id] || (S.cfgs[p.id] = defaultCfg(p));
  S.leads = seeds(); S.view = null; newSession(); renderAll(); $('#logoMsg').textContent = ''; persist();
}

/* ---------- Sessions / leads ---------- */
function partsText(sc) { return sc.items.filter(function (it) { return svcById(it[0]); }).map(function (it) { var d = svcById(it[0]); return L(d.n) + (it[1] > 1 ? ' × ' + it[1] : ''); }).concat(sc.ext.filter(extById).map(function (id) { return L(extById(id).n); })).join(', '); }
function seeds() {
  var out = [];
  [1, 0].forEach(function (i, k) {
    var sc = S.preset.scn[i]; if (!sc) return;
    var l = { id: ++S.seq, qid: newQid(), nameIdx: k ? 2 : 1, msgs: [], stage: 'sent', items: sc.items, ext: sc.ext, adds: [], answers: [], texts: [], manual: false, quoted: true, old: true, notes: '', at: Date.now() - (k + 1) * 3600e3 };
    l.res = calc(sc.items, sc.ext, [], false); l.amount = l.res.total; l.status = k ? 'scheduled' : 'closed';
    l.msgs = [{ from: 'me', text: tx('cust1') + partsText(sc) }, { from: 'bot', text: fill(L(cfg().qa.summary), l) }, { from: 'bot', text: fill(L(cfg().qa.approval), l) }];
    out.push(l);
  });
  return out;
}
function greetMsgs() { return [{ from: 'sys', text: tx('sysStart') }, { from: 'bot', text: fill(L(cfg().qa.greet), null) }]; }
function svcChips() {
  var list = cfg().svc.filter(function (s) { return s.unit !== 'manual'; }).slice(0, 4).map(function (s) { return { kind: 'svc', id: s.id, label: L(s.n) }; });
  return list.concat([{ kind: 'photo', label: tx('chipPhoto') }]);
}
function newSession() {
  var n = S.runs++ % 4;
  var l = { id: ++S.seq, qid: null, nameIdx: n, msgs: greetMsgs(), stage: 'items', items: [], ext: [], adds: [], answers: [], texts: [], manual: false, quoted: false, status: null, notes: '', photo: null, qOrder: [], qi: 0, retried: false };
  l.chips = svcChips(); S.active = l; renderChat(); persist(); return l;
}
function resetSession() { S.leads = seeds(); S.view = null; newSession(); renderCrm(); persist(); track('demo_session_reset', {}); }
function pushTyping() { var c = $('#chat'); var el = h('div', { class: 'bub bot typing' }, h('i'), h('i'), h('i')); c.append(el); c.scrollTop = c.scrollHeight; return el; }
function botSay(l, msg, ms) {
  l.q = (l.q || Promise.resolve()).then(function () {
    return new Promise(function (res) {
      var t = l === S.active && $('#chat') ? pushTyping() : null;
      setTimeout(function () {
        if (t) t.remove();
        msg.from = 'bot'; l.msgs.push(msg); if (msg.chips) l.chips = msg.chips;
        if (l === S.active) renderChat();
        if (S.view === l.id) renderCrm();
        persist(); res();
      }, wait(ms || 750));
    });
  });
  return l.q;
}
function curQ(l) {
  var qs = cfg().qa.questions;
  while (l.qi < l.qOrder.length) { var id = l.qOrder[l.qi], q = qs.filter(function (x) { return x.id === id && x.on !== false; })[0]; if (q) return q; l.qi++; }
  return null;
}
function kwList(o) { return (o.kw || []).map(function (k) { return String(k).toLowerCase(); }).filter(function (k) { return k.trim().length >= 2; }); }
function matchOpt(q, text) {
  var tt = String(text || '').toLowerCase().trim(), t = ' ' + tt + ' '; if (!tt) return -1;
  if (/^\d+$/.test(tt)) { var n = parseInt(tt, 10); if (n >= 1 && n <= q.opts.length) return n - 1; }
  for (var j = 0; j < q.opts.length; j++) { var lab = L(q.opts[j].label).toLowerCase().trim(); if (lab && (tt === lab || t.indexOf(' ' + lab + ' ') >= 0 || (tt.length >= 2 && lab.indexOf(tt) >= 0))) return j; }
  for (var k = 0; k < q.opts.length; k++) { if (kwList(q.opts[k]).some(function (w) { return t.indexOf(w) >= 0; })) return k; }
  return -1;
}
function autoOpt(q, all) {
  var t = ' ' + String(all || '').toLowerCase() + ' '; if (!all) return -1;
  for (var j = 0; j < q.opts.length; j++) { var o = q.opts[j]; if (!(o.ext || (o.fixed && o.price) || o.manual)) continue; if (kwList(o).some(function (w) { return w.trim().length >= 3 && t.indexOf(w) >= 0; })) return j; }
  return -1;
}
function optChips(q) { return q.opts.map(function (o, j) { return { kind: 'opt', oi: j, label: L(o.label) }; }); }
function addExt(l, id) { if (id && extById(id) && l.ext.indexOf(id) < 0) l.ext.push(id); }
function applyAnswer(l, q, o, text) {
  l.answers.push({ q: L(q.text), a: o ? L(o.label) : text });
  if (!o) return;
  if (o.ext) addExt(l, o.ext);
  if (o.fixed && Number(o.price)) l.adds.push({ label: L(o.label), amt: Number(o.price) });
  if (o.manual) l.manual = true;
}
function askNext(l, prefix) {
  l.stage = 'q';
  for (;;) {
    var q = curQ(l);
    if (!q) { if (prefix) botSay(l, { text: prefix }); return finalize(l); }
    var a = autoOpt(q, l.texts.join(' '));
    if (a >= 0) { applyAnswer(l, q, q.opts[a], ''); l.qi++; continue; }
    botSay(l, { text: (prefix ? prefix + '\n' : '') + fill(L(q.text), l), chips: optChips(q) });
    return;
  }
}
function finalize(l) {
  l.res = calc(l.items, l.ext, l.adds, l.manual);
  l.amount = l.res.manual ? null : l.res.total; l.status = 'new'; l.quoted = true; l.qid = l.qid || newQid(); l.at = Date.now(); l.isNew = true; l.stage = 'done';
  if (S.leads.indexOf(l) < 0) S.leads.unshift(l);
  var C = cfg();
  botSay(l, { text: fill(L(l.res.manual ? C.qa.manual : C.qa.summary), l) }, 1000).then(function () {
    showToast(tx('toast') + L(NAMES[l.nameIdx]) + ' — ' + l.res.lines.map(function (x) { return x.name; }).join(' · '));
    renderCrm();
    if (S.auto && !l.res.manual) setTimeout(function () { approve(l.id, 'auto'); }, wait(700));
  });
  track('demo_quote_generated', { source: l.photo ? 'photo' : 'chat', value: l.res.manual ? 0 : l.res.total, currency: 'ILS', manual: !!l.res.manual, questions: l.answers.length });
}
function isYes(text) { return /(^|\s)(כן|מאשר|מאשרת|אישור|מעולה|ok|okay|yes|approve|confirm|موافق|نعم|sí|si|acepto|vale)(\s|$|[!.,])/i.test(String(text || '')); }
function custSend(input) {
  var l = S.active || newSession();
  var text = input.text != null ? String(input.text) : (input.chip ? input.chip.label : '');
  if (input.photo) l.msgs.push({ from: 'me', photo: input.photo, text: tx('photoMsg') }); else l.msgs.push({ from: 'me', text: text });
  l.chips = []; renderChat(); persist();
  var qa = cfg().qa;
  if (l.stage === 'items') {
    if (input.photo) {
      var it = svcById(cfg().photoItem) || cfg().svc.filter(function (s) { return s.unit !== 'manual'; })[0];
      l.photo = input.photo; l.items = it ? [[it.id, 1]] : []; l.texts.push(tx('photoMsg'));
      if (input.kind) track('demo_photo_simulated', { photo: input.kind });
      l.qOrder = qa.questions.filter(function (q) { return q.on !== false; }).map(function (q) { return q.id; }); l.qi = 0;
      return askNext(l, fill(L(qa.photo), l, { item: it ? L(it.n) : '' }));
    }
    var p = input.chip && input.chip.kind === 'svc' ? { items: [[input.chip.id, svcById(input.chip.id) && svcById(input.chip.id).unit === 'm2' ? 10 : 1]], ext: [] } : parseMsg(text);
    l.texts.push(text);
    if (!p) { botSay(l, { text: fill(L(qa.noMatch), l), chips: svcChips() }); return; }
    l.items = p.items; p.ext.forEach(function (id) { addExt(l, id); });
    l.qOrder = qa.questions.filter(function (q) { return q.on !== false; }).map(function (q) { return q.id; }); l.qi = 0;
    return askNext(l, '');
  }
  if (l.stage === 'q') {
    var q = curQ(l); if (!q) return finalize(l);
    var oi = input.chip && input.chip.kind === 'opt' ? input.chip.oi : matchOpt(q, text);
    if (q.opts.length && oi < 0 && !l.retried) { l.retried = true; botSay(l, { text: fill(L(qa.retry), l), chips: optChips(q) }); return; }
    l.retried = false;
    var o = oi >= 0 ? q.opts[oi] : null;
    applyAnswer(l, q, o, text); l.qi++;
    return askNext(l, o && L(o.reply || '') ? fill(L(o.reply), l) : '');
  }
  if ((input.chip && input.chip.kind === 'approve') || (l.status === 'sent' && isYes(text))) return customerAccept(l);
  l.unread = true; botSay(l, { text: fill(L(qa.human), l) }); renderCrm();
}
function sendPhoto(src, kind) { if (!S.active || S.active.stage !== 'items' || S.active.msgs.some(function (m) { return m.from === 'me'; })) newSession(); custSend({ photo: src, kind: kind }); }
function approve(id, src) {
  var l = S.leads.filter(function (x) { return x.id === id; })[0];
  if (!l || l.status !== 'new') return false;
  if (l.amount == null || l.amount === '' || isNaN(Number(l.amount))) { S.view = l.id; renderCrm(); var m = $('#crmMsg'); if (m) m.textContent = tx('crmNeedPrice'); var a = $('#leadAmount'); if (a) a.focus(); return false; }
  l.amount = Number(l.amount); l.status = 'sent'; l.isNew = false; l.stage = 'sent';
  var card = { head: fill(tx('quoteHead'), l), lines: l.res.lines, total: l.amount, note: tx('vatNote') };
  botSay(l, { text: fill(L(cfg().qa.approval), l), card: card, chips: [{ kind: 'approve', label: tx('custApprove') }, { kind: 'ask', label: tx('custAsk') }] }, 600);
  renderCrm(); showToast(tx('toastSent'));
  track('demo_quote_approved', { value: l.amount, currency: 'ILS', via: src || 'crm' });
  if (S.tab === 'biz') renderPortal();
  persist(); return true;
}
function customerAccept(l) {
  l.status = 'approved'; l.chips = [];
  botSay(l, { text: fill(L(cfg().qa.booked), l) }).then(function () { showToast(tx('toastCust')); renderCrm(); });
  track('demo_customer_accepted', { value: leadTotal(l) });
}

/* ---------- Chat rendering ---------- */
function cardEl(c) {
  return h('div', { class: 'qcard' }, h('div', { class: 'qh', text: c.head }),
    h('div', { class: 'qb' }, c.lines.map(function (ln) { return h('div', { class: 'qline' }, h('span', { text: ln.name }), ln.amt == null ? h('span', { text: '—' }) : moneyEl(ln.amt)); }),
      h('div', { class: 'qtotal' }, h('span', { text: tx('total') }), moneyEl(c.total)), h('div', { class: 'qnote', text: c.note })));
}
function msgEl(m) {
  if (m.from === 'sys') return h('div', { class: 'bub sys', text: m.text });
  if (m.photo) return h('div', { class: 'bub me photo' }, h('img', { src: m.photo, alt: tx('photoAlt'), width: '220', height: '165' }), m.text ? h('span', { text: m.text }) : null);
  if (m.card) return h('div', { class: 'bub bot' }, h('div', { text: m.text }), cardEl(m.card));
  return h('div', { class: 'bub ' + (m.from === 'me' ? 'me' : 'bot'), text: m.text });
}
function renderChat() {
  var c = $('#chat'); if (!c) return; c.textContent = '';
  var l = S.active; if (l) l.msgs.forEach(function (m) { c.append(msgEl(m)); });
  c.scrollTop = c.scrollHeight; renderChips();
}
function renderChips() {
  var box = $('#chips'); if (!box) return; box.textContent = '';
  var chips = (S.active && S.active.chips) || [];
  chips.forEach(function (ch, i) { box.append(h('button', { type: 'button', 'data-ci': String(i), text: ch.label })); });
  box.hidden = !chips.length;
}

/* ---------- CRM ---------- */
var STATUSES = ['new', 'sent', 'approved', 'scheduled', 'closed'];
function stLabel(l) { return l.status === 'new' && l.amount == null ? tx('st_review') : tx('st_' + l.status); }
function fmtTime(ts) { try { return new Intl.DateTimeFormat(LOCS[lang], { hour: '2-digit', minute: '2-digit' }).format(new Date(ts)); } catch (e) { return ''; } }
function quoted() { return S.leads.filter(function (l) { return l.quoted; }); }
function updateKpis() {
  var list = quoted(), v = 0; list.forEach(function (l) { if (l.status !== 'new') v += leadTotal(l); });
  $('#kLeads').textContent = String(list.length); $('#kValue').textContent = '₪' + Math.round(v).toLocaleString('en-US');
}
function leadCard(l) {
  var actions = null;
  if (l.status === 'new') actions = h('div', { class: 'lead-actions' }, l.amount == null
    ? h('button', { type: 'button', class: 'alt', 'data-open': String(l.id), text: tx('crmOpenLead') })
    : h('button', { type: 'button', 'data-approve': String(l.id), text: tx('approve') }));
  return h('div', { class: 'lead' + (l.isNew ? ' new' : ''), 'data-open': String(l.id), role: 'button', tabindex: '0' },
    h('div', { class: 'lead-top' },
      h('div', null, h('div', { class: 'lead-name', text: L(NAMES[l.nameIdx]) }), h('div', { class: 'lead-meta' }, h('span', { class: 'money', text: l.qid || '' }), ' · ' + (l.old ? tx('earlier') : fmtTime(l.at)) + (l.photo ? ' · 📷' : ''))),
      h('span', { class: 'status st-' + l.status + (l.amount == null && l.status === 'new' ? ' st-review' : ''), text: stLabel(l) })),
    h('div', { class: 'lead-items', text: l.res ? l.res.lines.map(function (x) { return x.name; }).join(' · ') : '' }),
    h('div', { class: 'lead-price' }, l.amount == null ? tx('manualNeeded') : moneyEl(leadTotal(l))), actions);
}
function leadDetail(l) {
  var amt = h('input', { type: 'number', id: 'leadAmount', min: '0', max: '999999', inputmode: 'numeric', value: l.amount == null ? '' : String(l.amount) });
  amt.addEventListener('input', function () { l.amount = amt.value === '' ? null : Math.max(0, Number(amt.value) || 0); updateKpis(); persist(); });
  var notes = h('textarea', { id: 'leadNotes', rows: '2' }); notes.value = l.notes || '';
  notes.addEventListener('input', function () { l.notes = notes.value; persist(); });
  var sel = h('select', { id: 'leadStatus' }, STATUSES.map(function (s) { return h('option', { value: s, text: tx('st_' + s) }); })); sel.value = l.status;
  sel.addEventListener('change', function () { l.status = sel.value; l.isNew = false; track('demo_lead_status_change', { status: sel.value }); renderCrm(); persist(); });
  var hist = h('div', { class: 'crm-hist' }, l.msgs.filter(function (m) { return m.from !== 'sys'; }).map(function (m) {
    return h('div', { class: 'hm ' + (m.from === 'me' ? 'me' : 'bot') }, m.photo ? h('img', { src: m.photo, alt: tx('crmPhoto'), width: '64', height: '48' }) : null, h('span', { text: (m.from === 'me' ? '👤 ' : '🤖 ') + (m.text || '') }));
  }));
  return h('div', { class: 'lead-detail' },
    h('button', { type: 'button', class: 'linkbtn', 'data-back': '1', text: tx('crmBack') }),
    h('div', { class: 'lead-top' }, h('div', null, h('div', { class: 'lead-name', text: L(NAMES[l.nameIdx]) }), h('div', { class: 'lead-meta' }, h('span', { class: 'money', text: '+972 5•-•••-' + DIGITS[l.nameIdx] + ' · ' + (l.qid || '') }))), h('span', { class: 'status st-' + l.status, text: stLabel(l) })),
    l.photo ? h('img', { class: 'lead-photo', src: l.photo, alt: tx('crmPhoto'), width: '220', height: '165' }) : null,
    h('h4', { text: tx('crmLines') }), h('div', { class: 'qb' }, (l.res ? l.res.lines : []).map(function (ln) { return h('div', { class: 'qline' }, h('span', { text: ln.name }), ln.amt == null ? h('span', { text: '—' }) : moneyEl(ln.amt)); })),
    h('label', { for: 'leadAmount', text: tx('crmAmount') }), amt,
    h('label', { for: 'leadStatus', text: tx('crmStatus') }), sel,
    h('label', { for: 'leadNotes', text: tx('crmNotes') }), notes,
    h('p', { class: 'hint warn', id: 'crmMsg', role: 'status' }),
    h('div', { class: 'lead-actions' }, l.status === 'new' ? h('button', { type: 'button', id: 'leadApprove', 'data-approve': String(l.id), text: tx('crmApproveSend') }) : null,
      h('button', { type: 'button', class: 'alt', 'data-openchat': String(l.id), text: tx('crmOpenChat') })),
    h('h4', { text: tx('crmHistory') }), hist);
}
function renderCrm() {
  var tools = $('#crmTools');
  if (tools) { tools.textContent = ''; tools.append(h('button', { type: 'button', 'data-crm': 'new', text: tx('crmNew') }), h('button', { type: 'button', 'data-crm': 'reset', text: tx('crmReset') })); }
  var body = $('#crmBody'); if (!body) return; body.textContent = '';
  var l = S.view != null ? S.leads.filter(function (x) { return x.id === S.view; })[0] : null;
  if (l) body.append(leadDetail(l));
  else { var list = quoted(); if (!list.length) body.append(h('p', { class: 'hint', text: tx('crmEmpty') })); list.slice(0, 12).forEach(function (x) { body.append(leadCard(x)); }); }
  updateKpis();
}
function showToast(text) { var t = $('#toast'); t.textContent = text; t.classList.add('show'); clearTimeout(S.toastT); S.toastT = setTimeout(function () { t.classList.remove('show'); }, 3200); }

/* ---------- Bot Q&A editor ---------- */
function qaEdited(action, rerender) { persist(); if (rerender) renderQA(); var st = $('#qaStatus'); if (st) st.textContent = tx('qaSavedNote'); trackOnce('demo_bot_qa_edited', { action: action }, action); }
function miniBtn(sym, label, fn, dis) { return h('button', { type: 'button', class: 'mini', 'aria-label': label, title: label, disabled: !!dis, onclick: fn, text: sym }); }
function optRow(q, o, j) {
  var lab = h('input', { type: 'text', maxlength: '60', value: L(o.label), 'aria-label': tx('qaLabel'), 'data-opt': 'label' }); lab.addEventListener('input', function () { o.label = lab.value; qaEdited('edit_answer'); });
  var kw = h('input', { type: 'text', maxlength: '160', value: (o.kw || []).join(', '), 'aria-label': tx('qaKw'), placeholder: tx('qaKw') }); kw.addEventListener('input', function () { o.kw = kw.value.split(',').map(function (s) { return s.trim().toLowerCase(); }).filter(Boolean); qaEdited('edit_keywords'); });
  var rep = h('input', { type: 'text', maxlength: '200', value: L(o.reply || ''), 'aria-label': tx('qaReply'), placeholder: tx('qaReply'), 'data-opt': 'reply' }); rep.addEventListener('input', function () { o.reply = rep.value; qaEdited('edit_reply'); });
  var sel = h('select', { 'aria-label': tx('qaPrice'), 'data-opt': 'price' }, h('option', { value: '', text: tx('qaPriceNone') }),
    cfg().ext.map(function (e) { return h('option', { value: 'ext:' + e.id, text: tx('qaFromTariff') + L(e.n) + ' (+₪' + e.price + ')' }); }), h('option', { value: 'fixed', text: tx('qaPriceFixed') }));
  sel.value = o.ext && extById(o.ext) ? 'ext:' + o.ext : (o.fixed ? 'fixed' : '');
  sel.addEventListener('change', function () { var v = sel.value; o.ext = v.indexOf('ext:') === 0 ? v.slice(4) : ''; o.fixed = v === 'fixed'; if (!o.fixed) o.price = 0; qaEdited('edit_price', true); });
  var price = null;
  if (o.fixed) { price = h('input', { type: 'number', min: '0', max: '99999', value: String(o.price || 0), 'aria-label': tx('qaPriceFixed'), 'data-opt': 'amount' }); price.addEventListener('input', function () { o.price = Math.max(0, Math.min(99999, Number(price.value) || 0)); qaEdited('edit_price'); }); }
  var man = h('input', { type: 'checkbox' }); man.checked = !!o.manual; man.addEventListener('change', function () { o.manual = man.checked; qaEdited('edit_manual'); });
  return h('div', { class: 'qa-opt', 'data-o': String(j) },
    h('div', { class: 'qa-opt-row' }, h('span', { class: 'qa-num', text: String(j + 1) }), lab, miniBtn('✕', tx('qaDel'), function () { q.opts.splice(j, 1); qaEdited('delete_answer', true); })),
    h('div', { class: 'qa-opt-grid' }, kw, rep, sel, price, h('label', { class: 'check small' }, man, h('span', { text: tx('qaManualOpt') }))));
}
function qCard(q, i, qs) {
  var cb = h('input', { type: 'checkbox', 'data-q-on': String(i) }); cb.checked = q.on !== false;
  cb.addEventListener('change', function () { q.on = cb.checked; qaEdited('toggle_question', true); });
  var ti = h('input', { type: 'text', maxlength: '200', value: L(q.text), 'aria-label': tx('qaText'), 'data-qtext': String(i) });
  ti.addEventListener('input', function () { q.text = ti.value; qaEdited('edit_question'); });
  var ol = h('div', { class: 'qa-opts' });
  if (!q.opts.length) ol.append(h('p', { class: 'hint', text: tx('qaFree') }));
  q.opts.forEach(function (o, j) { ol.append(optRow(q, o, j)); });
  var move = function (d) { return function () { var k = i + d; if (k < 0 || k >= qs.length) return; var x = qs[i]; qs[i] = qs[k]; qs[k] = x; qaEdited('move_question', true); }; };
  return h('div', { class: 'qa-q' + (q.on === false ? ' off' : ''), 'data-q': String(i) },
    h('div', { class: 'qa-qhead' }, h('b', { text: tx('qaQ') + ' ' + (i + 1) }), h('label', { class: 'check small' }, cb, h('span', { text: tx('qaOn') })),
      h('span', { class: 'qa-tools' }, miniBtn('↑', tx('qaUp'), move(-1), i === 0), miniBtn('↓', tx('qaDown'), move(1), i === qs.length - 1), miniBtn('✕', tx('qaDel'), function () { qs.splice(i, 1); qaEdited('delete_question', true); }))),
    h('label', { text: tx('qaText') }), ti, h('div', { class: 'qa-sub', text: tx('qaOpts') }), ol,
    h('button', { type: 'button', class: 'btn btn-ghost btn-sm', 'data-addopt': String(i), text: tx('qaAddOpt'), onclick: function () { q.opts.push(O(tx('qaNewOpt'), [])); qaEdited('add_answer', true); } }));
}
function renderQA() {
  var box = $('#qaEditor'); if (!box) return; box.textContent = '';
  var qa = cfg().qa;
  box.append(h('div', { class: 'qa-actions' },
    h('button', { type: 'button', class: 'btn btn-primary', id: 'qaTest', text: tx('qaTest'), onclick: qaTest }),
    h('button', { type: 'button', class: 'btn btn-ghost', id: 'qaReset', text: tx('qaReset'), onclick: qaReset }),
    h('span', { class: 'hint', id: 'qaStatus', role: 'status', text: tx('qaSavedNote') })));
  var grid = h('div', { class: 'qa-grid' });
  var msgs = h('div', { class: 'panel qa-msgs' }, h('h3', { text: tx('qaMsgs') }), h('p', { class: 'hint', text: tx('qaVars') }));
  [['greet', 'qaGreetL'], ['photo', 'qaPhotoL'], ['noMatch', 'qaNoMatchL'], ['retry', 'qaRetryL'], ['summary', 'qaSummaryL'], ['manual', 'qaManualL'], ['approval', 'qaApprovalL'], ['booked', 'qaBookedL'], ['human', 'qaHumanL']].forEach(function (f) {
    var ta = h('textarea', { id: 'qa_' + f[0], rows: f[0] === 'summary' ? '5' : '2', maxlength: '600' }); ta.value = L(qa[f[0]]);
    ta.addEventListener('input', function () { qa[f[0]] = ta.value; qaEdited('edit_message_' + f[0]); });
    msgs.append(h('label', { for: 'qa_' + f[0], text: tx(f[1]) }), ta);
  });
  var qsBox = h('div', { class: 'panel qa-qs' }, h('h3', { text: tx('qaQs') }));
  qa.questions.forEach(function (q, i) { qsBox.append(qCard(q, i, qa.questions)); });
  qsBox.append(h('button', { type: 'button', class: 'btn btn-ghost', id: 'qaAddQ', text: tx('qaAddQ'), onclick: function () {
    qa.questions.push({ id: uid('q'), on: true, text: tx('qaNewQ'), opts: [O(tx('qaNewOpt'), [])] }); qaEdited('add_question', true); } }));
  grid.append(qsBox, msgs); box.append(grid);
}
function qaTest() { track('demo_bot_qa_test', {}); newSession(); var s = $('#sim'); if (s && s.scrollIntoView) s.scrollIntoView({ behavior: REDUCED ? 'auto' : 'smooth' }); var i = $('#chatMsg'); if (i) i.focus({ preventScroll: true }); }
function qaReset() { cfg().qa = defaultQA(S.preset); qaEdited('reset', true); var st = $('#qaStatus'); if (st) st.textContent = tx('qaResetDone'); newSession(); }

/* ---------- Renderers ---------- */
function renderPresets() {
  var box = $('#presets'); box.textContent = '';
  PRESETS.forEach(function (p) {
    box.append(h('button', { type: 'button', 'aria-pressed': S.preset === p ? 'true' : 'false', onclick: function () { if (S.preset !== p) loadPreset(p); } },
      h('span', { class: 'sw' }, h('i', { style: 'background:' + p.p }), h('i', { style: 'background:' + p.a })),
      h('span', null, h('b', { text: p.name }), h('small', { text: L(p.desc) }))));
  });
}
function renderScenarios() {
  var box = $('#scenarios'); box.textContent = '';
  S.preset.scn.forEach(function (sc, i) {
    var txt = partsText(sc); if (!txt) return;
    box.append(h('button', { type: 'button', 'data-sc': String(i), onclick: function () { newSession(); custSend({ text: tx('cust1') + txt }); } }, h('span', { text: L(sc.n) })));
  });
}
function renderFeat() { var ul = $('#featList'); ul.textContent = ''; ['f1', 'f2', 'f3', 'f4', 'f5', 'f6', 'f7'].forEach(function (k) { ul.append(h('li', { text: tx(k) })); }); }
function fmtDate(d) { try { return new Intl.DateTimeFormat(LOCS[lang], { day: 'numeric', month: 'long', year: 'numeric' }).format(d); } catch (e) { return d.toDateString(); } }
function setTab(t) { S.tab = t; renderPortal(); }
function tariffEdited(rerender) { persist(); renderScenarios(); renderQA(); if (rerender) renderPortal(); trackOnce('demo_tariff_edited', {}, 't'); }
function renderTariff(pn) {
  var C = cfg();
  pn.append(h('p', { class: 'hint', text: tx('prIntro') }));
  C.svc.forEach(function (s, i) {
    var nm = h('input', { type: 'text', maxlength: '50', value: L(s.n), 'aria-label': tx('prName'), 'data-svc-name': s.id });
    nm.addEventListener('input', function () { s.n = nm.value; persist(); });
    nm.addEventListener('change', function () { tariffEdited(false); });
    var unit = h('select', { 'aria-label': tx('prUnit'), 'data-svc-unit': s.id }, h('option', { value: 'pc', text: tx('prPc') }), h('option', { value: 'm2', text: tx('prM2') }), h('option', { value: 'manual', text: tx('prManual') }));
    unit.value = s.unit; unit.addEventListener('change', function () { s.unit = unit.value; tariffEdited(true); });
    var pr = h('input', { type: 'number', min: '0', max: '99999', inputmode: 'numeric', value: String(s.price), 'aria-label': L(s.n), 'data-svc-price': s.id, disabled: s.unit === 'manual' });
    pr.addEventListener('input', function () { s.price = Math.max(0, Math.min(99999, Number(pr.value) || 0)); tariffEdited(false); });
    pn.append(h('div', { class: 'prow edit' }, nm, unit, pr, miniBtn('✕', tx('qaDel'), function () { C.svc.splice(i, 1); tariffEdited(true); })));
  });
  pn.append(h('button', { type: 'button', class: 'btn btn-ghost btn-sm', id: 'addSvc', text: tx('prAddSvc'), onclick: function () { C.svc.push({ id: uid('s'), n: tx('prNewSvc'), price: 100, unit: 'pc', kw: [] }); tariffEdited(true); } }));
  pn.append(h('h3', { text: tx('prExtras') }));
  C.ext.forEach(function (e, i) {
    var nm = h('input', { type: 'text', maxlength: '50', value: L(e.n), 'aria-label': tx('prName'), 'data-ext-name': e.id });
    nm.addEventListener('input', function () { e.n = nm.value; persist(); }); nm.addEventListener('change', function () { tariffEdited(false); });
    var per = h('select', { 'aria-label': tx('prUnit'), 'data-ext-per': e.id }, h('option', { value: 'job', text: tx('prPerJob') }), h('option', { value: 'item', text: tx('prPerItem') }));
    per.value = e.per || 'job'; per.addEventListener('change', function () { e.per = per.value; tariffEdited(false); });
    var pr = h('input', { type: 'number', min: '0', max: '99999', inputmode: 'numeric', value: String(e.price), 'aria-label': L(e.n), 'data-ext-price': e.id });
    pr.addEventListener('input', function () { e.price = Math.max(0, Math.min(99999, Number(pr.value) || 0)); tariffEdited(false); });
    pn.append(h('div', { class: 'prow edit' }, nm, per, pr, miniBtn('✕', tx('qaDel'), function () { C.ext.splice(i, 1); tariffEdited(true); })));
  });
  pn.append(h('button', { type: 'button', class: 'btn btn-ghost btn-sm', id: 'addExt', text: tx('prAddExt'), onclick: function () { C.ext.push({ id: uid('e'), n: tx('prNewExt'), price: 50, per: 'job', kw: [] }); tariffEdited(true); } }));
  var minInp = h('input', { type: 'number', min: '0', max: '99999', inputmode: 'numeric', 'aria-label': tx('prMin'), value: String(C.min), id: 'minOrder' });
  minInp.addEventListener('input', function () { C.min = Math.max(0, Math.min(99999, Number(minInp.value) || 0)); tariffEdited(false); });
  pn.append(h('div', { class: 'prow' }, h('span', { text: tx('prMin') }), h('span', null, h('small', { class: 'hint', text: '₪ ' }), minInp)));
  pn.append(h('p', { class: 'hint', text: tx('vatNote') }), h('button', { type: 'button', class: 'btn btn-ghost btn-sm', id: 'resetTariff', text: tx('prReset'), onclick: function () { Object.assign(C, defaultTariff(S.preset)); tariffEdited(true); } }));
}
function renderPortal() {
  var tabs = $('#ptabs'); if (!tabs) return; tabs.textContent = '';
  [['prices', 'ptPrices'], ['brand', 'ptBrand'], ['wa', 'ptWa'], ['biz', 'ptBiz']].forEach(function (t) {
    tabs.append(h('button', { type: 'button', role: 'tab', 'aria-selected': S.tab === t[0] ? 'true' : 'false', onclick: function () { setTab(t[0]); }, text: tx(t[1]) }));
  });
  var pn = $('#ppanel'); pn.textContent = ''; var C = cfg();
  if (S.tab === 'prices') renderTariff(pn);
  else if (S.tab === 'brand') {
    pn.append(h('p', { class: 'hint', text: tx('brIntro') }),
      h('div', { class: 'sw-row' }, h('span', { class: 'logo-s js-logo' }), h('i', { style: 'background:' + C.p }), h('i', { style: 'background:' + C.a }), h('b', { class: 'js-biz' })),
      h('p', { class: 'hint', text: tagText() }),
      h('button', { type: 'button', class: 'btn btn-ghost', onclick: function () { var e = $('#studio'); if (e.scrollIntoView) e.scrollIntoView({ behavior: REDUCED ? 'auto' : 'smooth' }); $('#bizName').focus({ preventScroll: true }); }, text: tx('brEdit') }));
    applyBrand();
  } else if (S.tab === 'wa') {
    var steps = h('div', { class: 'steps' }, [0, 1, 2].map(function (i) { return h('span', { class: S.wa === i ? 'on' : '', text: tx('waS' + i) }); }));
    pn.append(h('p', { class: 'hint', text: tx('waIntro') }), steps);
    if (S.wa < 2) {
      var ph = h('input', { type: 'tel', id: 'waPhone', placeholder: '05X-XXX-XXXX', inputmode: 'tel', maxlength: '20', value: S.waPhone, disabled: S.wa === 1 });
      ph.addEventListener('input', function () { S.waPhone = ph.value; });
      var sel = h('select', { id: 'waType', 'aria-label': tx('waType'), disabled: S.wa === 1 }, h('option', { value: 'a', text: tx('waTypeA') }), h('option', { value: 'b', text: tx('waTypeB') }));
      sel.value = S.waType; sel.addEventListener('change', function () { S.waType = sel.value; });
      pn.append(h('label', { for: 'waPhone', text: tx('waPhone') }), ph, h('label', { for: 'waType', text: tx('waType') }), sel);
      if (S.waErr) pn.append(h('p', { class: 'hint warn', role: 'alert', text: tx('waBad') }));
      pn.append(h('div', { class: 'biz-actions' }, h('button', { type: 'button', class: 'btn btn-wa', disabled: S.wa === 1, text: tx('waBtn'), onclick: connectWa })));
    } else pn.append(h('p', { class: 'hint ok', text: tx('waDone') }));
  } else {
    var sentSum = 0; quoted().forEach(function (l) { if (l.status !== 'new' && !l.old) sentSum += leadTotal(l); });
    var cell = function (k, v) { return h('div', null, h('span', { text: tx(k) }), v); };
    var nNew = quoted().filter(function (l) { return !l.old; }).length;
    pn.append(h('div', { class: 'bizgrid' }, cell('bzCust', h('b', { text: String(41 + nNew) })), cell('bzQuotes', h('b', { text: String(58 + nNew) })),
      cell('bzVal', h('b', null, moneyEl(31400 + sentSum))), cell('bzBal', h('b', { class: 'ok', text: tx('bzOk') }))),
      h('p', { class: 'hint', text: tx('billInfo') }));
  }
  renderBilling();
}
/* v2.1: plan & billing is a fixed, read-only information panel (no cycle / plan / cancel controls) */
function renderBilling() {
  var el = $('#billingPanel'); if (!el) return; el.textContent = '';
  var DAY = 864e5, last = new Date(S.nextDate.getTime() - 30 * DAY), tStart = new Date(last.getTime() - 14 * DAY), price = planCur(PLANS[1]).m;
  var cell = function (k, v, sub) { var d = h('div', null, h('span', { text: tx(k) }), v); if (sub) d.append(h('small', { text: sub })); return d; };
  var bizEl = $('.js-biz'), biz = (bizEl && bizEl.textContent) || S.preset.name;
  var wa = 'https://wa.me/972534377718?text=' + encodeURIComponent(tx('billWaMsg') + ' ' + biz + ' (Starter)');
  el.append(
    h('div', { class: 'bill-head' }, h('h3', { id: 'h-bill', text: '📦 ' + tx('billTitle') }), h('span', { class: 'bill-ro', text: '🔒 ' + tx('billRO') })),
    h('div', { class: 'bizgrid billgrid' },
      cell('bzPlan', h('b', { text: 'Starter' })), cell('billStatus', h('b', { class: 'ok', text: tx('billActive') })),
      cell('bzCycle', h('b', { text: tx('cycM') })), cell('bzPrice', h('b', null, planMoneyEl(price), ' / ' + tx('month')), tx('vatNote')),
      cell('billTrial', h('b', { text: fmtDate(tStart) + ' – ' + fmtDate(last) })), cell('billRenew', h('b', { text: fmtDate(S.nextDate) })),
      cell('bzMethod', h('b', { text: tx('bzCard') })), cell('bzPaid', h('b', null, planMoneyEl(price)), tx('bzOk'))),
    h('p', { class: 'hint', text: tx('billInfo') }),
    h('a', { class: 'btn btn-wa', id: 'billWa', href: wa, target: '_blank', rel: 'noopener noreferrer', text: '💬 ' + tx('billWa') }));
}
function connectWa() {
  var digits = (S.waPhone || '').replace(/\D/g, '');
  if (digits.length < 8) { S.waErr = true; renderPortal(); return; }
  S.waErr = false; S.wa = 1; renderPortal();
  clearTimeout(S.waT); S.waT = setTimeout(function () { S.wa = 2; renderPortal(); }, REDUCED ? 100 : 1500);
}
function renderPlans() {
  var g = $('#planGrid'); g.textContent = '';
  PLANS.forEach(function (p) {
    var free = p.id === 'trial', ent = !!p.custom, cur = ent ? null : planCur(p), price = ent ? 0 : cur[S.cycle];
    var title = h('h3', { text: tx(p.name) }); if (p.hot) title.append(h('span', { class: 'badge', text: tx('popular') }));
    var sub = free || ent ? '' : (S.cycle === 'y' ? tx('saveY') + planMoney(cur.m * 12 - cur.y) : '');
    var priceEl = ent ? h('div', { class: 'pr custom', text: tx('customPrice') })
      : h('div', { class: 'pr' }, planMoneyEl(free ? 0 : price), h('small', { text: free ? ' / ' + tx('days14') : ' / ' + (S.cycle === 'm' ? tx('month') : tx('year')) }));
    var cta = ent
      ? h('a', { class: 'btn btn-ghost', href: 'https://wa.me/972534377718?text=' + encodeURIComponent(tx('waMsg') + ' (' + tx(p.name) + ')'), target: '_blank', rel: 'noopener noreferrer', text: tx('entCta') })
      : h('a', { class: 'btn ' + (p.hot ? 'btn-primary' : 'btn-ghost') + ' js-signup', href: signupUrl(), text: tx('trialCta') });
    var wa = ent ? null : h('a', { class: 'plan-wa', href: 'https://wa.me/972534377718?text=' + encodeURIComponent(tx('waMsg') + ' (' + tx(p.name) + ')'), target: '_blank', rel: 'noopener noreferrer', text: tx('pickPlan') });
    g.append(h('div', { class: 'plan' + (p.hot ? ' hot' : '') }, title, priceEl, h('div', { class: 'sub', text: sub }), h('ul', null, p.feats.map(function (k) { return h('li', { text: tx(k) }); })), cta, wa));
  });
}
function renderStatic() {
  document.documentElement.lang = lang; document.documentElement.dir = DIRS[lang];
  $$('[data-i]').forEach(function (el) { el.textContent = tx(el.getAttribute('data-i')); });
  $$('[data-i-aria]').forEach(function (el) { el.setAttribute('aria-label', tx(el.getAttribute('data-i-aria'))); });
  $$('a[href^="https://smartquote.clarvix.net/signup"]').forEach(function (a) { a.href = signupUrl(); });
  $$('.js-wa').forEach(function (a) { a.href = 'https://wa.me/972534377718?text=' + encodeURIComponent(tx('waMsg')); });
  $$('[data-lang]').forEach(function (b) { b.setAttribute('aria-pressed', b.getAttribute('data-lang') === lang ? 'true' : 'false'); });
  $$('[data-cycle]').forEach(function (b) { b.setAttribute('aria-pressed', b.getAttribute('data-cycle') === S.cycle ? 'true' : 'false'); });
  var cm = $('#chatMsg'); if (cm) cm.placeholder = tx('bType');
  document.title = tx('docTitle');
}
function renderAll() { renderStatic(); renderPresets(); renderScenarios(); renderFeat(); renderPlans(); renderPortal(); renderBilling(); renderQA(); renderCrm(); renderChat(); syncInputs(); applyBrand(); }
function setLang(l) {
  if (LANGS.indexOf(l) < 0 || l === lang) return;
  lang = l; try { sessionStorage.setItem(LKEY, l); } catch (e) {}
  track('demo_lang_change', {});
  if (S.active && !S.active.msgs.some(function (m) { return m.from === 'me'; })) { S.active.msgs = greetMsgs(); S.active.chips = svcChips(); }
  renderAll();
}
function setCycle(c) { S.cycle = c; $$('[data-cycle]').forEach(function (b) { b.setAttribute('aria-pressed', b.getAttribute('data-cycle') === c ? 'true' : 'false'); }); renderPlans(); if (S.tab === 'biz') renderPortal(); }

/* ---------- Events ---------- */
document.addEventListener('click', function (e) {
  var t = e.target; if (!(t instanceof Element)) return;
  var ln = t.closest('a[href]'); if (ln) { var hr = ln.getAttribute('href') || '';
    if (hr.indexOf('smartquote.clarvix.net/signup') >= 0) track('demo_to_signup_click', { link_location: linkLoc(ln) });
    else if (hr.indexOf('wa.me/') >= 0) track('whatsapp_click', { link_location: linkLoc(ln) });
    else if (hr.indexOf('smartquote.clarvix.net/crm') >= 0) track('login_click', { link_location: linkLoc(ln) }); }
  var lb = t.closest('[data-lang]'); if (lb) { setLang(lb.getAttribute('data-lang')); return; }
  var cb = t.closest('[data-cycle]'); if (cb) { setCycle(cb.getAttribute('data-cycle')); return; }
  var chip = t.closest('#chips [data-ci]'); if (chip) { var ch = S.active && S.active.chips[Number(chip.getAttribute('data-ci'))]; if (!ch) return; if (ch.kind === 'photo') sendPhoto('sofa-sample.jpg', 'sample'); else custSend({ text: ch.label, chip: ch }); return; }
  if (!t.closest('#crm')) return;
  var ab = t.closest('[data-approve]'); if (ab) { approve(Number(ab.getAttribute('data-approve')), 'crm'); return; }
  var oc = t.closest('[data-openchat]'); if (oc) { var lead = S.leads.filter(function (x) { return x.id === Number(oc.getAttribute('data-openchat')); })[0]; if (lead) { S.active = lead; lead.unread = false; renderChat(); persist(); } return; }
  if (t.closest('[data-back]')) { S.view = null; renderCrm(); return; }
  var tool = t.closest('[data-crm]'); if (tool) { if (tool.getAttribute('data-crm') === 'new') { newSession(); track('demo_new_session', {}); } else resetSession(); return; }
  var op = t.closest('[data-open]'); if (op) { var id = Number(op.getAttribute('data-open')), L2 = S.leads.filter(function (x) { return x.id === id; })[0]; if (L2) { L2.isNew = false; S.view = id; renderCrm(); } }
});
$('#bizName').addEventListener('input', function (e) { cfg().name = e.target.value.trim(); applyBrand(); persist(); });
$('#bizTag').addEventListener('input', function (e) { cfg().tag = e.target.value; applyBrand(); persist(); });
$('#colP').addEventListener('input', function (e) { cfg().p = e.target.value; applyBrand(); persist(); if (S.tab === 'brand') renderPortal(); });
$('#colA').addEventListener('input', function (e) { cfg().a = e.target.value; applyBrand(); persist(); if (S.tab === 'brand') renderPortal(); });
$('#logoFile').addEventListener('change', function (e) {
  var f = e.target.files && e.target.files[0], msg = $('#logoMsg'); if (!f) return;
  if (f.type.indexOf('image/') !== 0) { msg.textContent = tx('logoBad'); return; }
  if (f.size > 400 * 1024) { msg.textContent = tx('logoBig'); return; }
  var fr = new FileReader();
  fr.onload = function () { var r = String(fr.result); if (r.indexOf('data:image/') === 0) { cfg().logo = r; applyBrand(); persist(); msg.textContent = tx('logoOk'); } };
  fr.readAsDataURL(f);
});
$('#clearLogo').addEventListener('click', function () { cfg().logo = null; $('#logoFile').value = ''; $('#logoMsg').textContent = ''; applyBrand(); persist(); });
$('#resetBrand').addEventListener('click', function () { $('#logoFile').value = ''; Object.assign(cfg(), defaultBrand(S.preset)); syncInputs(); applyBrand(); persist(); });
$('#chatForm').addEventListener('submit', function (e) { e.preventDefault(); var inp = $('#chatMsg'), v = inp.value.trim(); if (!v) return; inp.value = ''; custSend({ text: v.slice(0, 200) }); });
$('#chatPhoto').addEventListener('click', function () { $('#photoFile').click(); });
$('#autoApprove').addEventListener('change', function (e) { S.auto = e.target.checked; persist(); });
$('#photoSample').addEventListener('click', function () { $('#photoMsg').textContent = tx('photoNote'); sendPhoto('sofa-sample.jpg', 'sample'); });
$('#photoUpBtn').addEventListener('click', function () { $('#photoFile').click(); });
$('#photoFile').addEventListener('change', function (e) {
  var f = e.target.files && e.target.files[0], msg = $('#photoMsg'); if (!f) return;
  if (f.type.indexOf('image/') !== 0) { msg.textContent = tx('photoBad'); return; }
  if (f.size > 5 * 1024 * 1024) { msg.textContent = tx('photoBig'); return; }
  var fr = new FileReader();
  fr.onload = function () { var r = String(fr.result); if (r.indexOf('data:image/') === 0) { msg.textContent = tx('photoNote'); sendPhoto(r, 'upload'); } };
  fr.readAsDataURL(f); e.target.value = '';
});
$('#replay').addEventListener('click', function () { newSession(); track('demo_new_session', {}); });

/* ---------- Init ---------- */
if (!restore()) { S.cfg = S.cfgs[S.preset.id] = defaultCfg(S.preset); S.leads = seeds(); }
if (!S.active) newSession();
renderAll();
window.__sqDemo = { S: S, cfg: cfg, calc: calc, parseMsg: parseMsg, custSend: custSend, approve: approve, newSession: newSession, saveNow: saveNow, SKEY: SKEY };
})();

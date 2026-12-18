/* Clarvix ReviewReply demo - browser-only, CSP-safe (no inline handlers) */
(function () {
  'use strict';
  var WA = 'https://wa.me/972534377718';
  var DIRS = { he: 'rtl', ar: 'rtl', en: 'ltr', es: 'ltr' };
  var TONES = ['warm', 'pro', 'concise'];

  var T = {
    he: {
      docTitle: 'Clarvix ReviewReply · מענה חכם לביקורות Google', skip: 'דלגו לסימולטור', back: '← כל ההדגמות',
      eyebrow: 'Clarvix ReviewReply · מענה חכם לביקורות Google Maps',
      h1: 'אף ביקורת בגוגל<br><em>לא נשארת בלי מענה.</em>',
      heroP: 'כל ביקורת 5★ הופכת לאמון ול-SEO מקומי, וכל תלונה של 1–3★ מטופלת ברוגע — עם תשובה מוכנה ואישור בלחיצה אחת בוואטסאפ. בלי אפליקציה חדשה ובלי לשבת לכתוב.',
      ctaTry: 'לנסות את הסימולטור', ctaWa: 'בדיקת Google Maps חינם בוואטסאפ',
      trust1: '5 שפות בזיהוי אוטומטי · HE/AR/EN/ES/RU', trust2: 'אישורים ישירות בוואטסאפ · בלי אפליקציה חדשה', trust3: '2 מצבים · Copilot זמין היום + אוטומטי מלא',
      safe: 'הדגמה בדפדפן בלבד: התשובות נוצרות מקומית, שום דבר לא מתפרסם בגוגל ושום מידע לא נשלח.',
      nav1: 'סימולטור', nav2: 'בודק ביקורות', nav3: 'מחשבון חיסכון', nav4: 'מחירים',
      simTitle: 'סימולטור ReviewReply', simSub: 'בחרו סוג עסק, מצב עבודה וטון. לחצו על ביקורת כדי לראות את תשובת הבעלים ואת הודעת הוואטסאפ — והפעילו את הכפתורים.',
      lblVertical: 'סוג העסק', v_dental: 'מרפאת שיניים', v_garage: 'מוסך', v_cleaning: 'ניקוי ספות ושטיחים', v_restaurant: 'מסעדה',
      lblMode: 'מצב עבודה', modeCop: 'Copilot · וואטסאפ בלחיצה', modeCopD: 'הבוט מזהה ביקורת חדשה ושולח לבעלים תשובה מוכנה להדבקה + קישור ישיר לגוגל. עובד מיד, בלי Google API.',
      modeAuto: 'אוטומטי · 4–5★ אוטו / 1–3★ אישור', modeAutoD: 'ביקורות 4–5★ מקבלות מענה שמתפרסם אוטומטית. 1–3★ שולחות התראה מיידית בוואטסאפ עם אישור / עריכה / הסלמה.',
      lblTone: 'טון התשובה', tone_warm: 'חם וידידותי', tone_pro: 'מקצועי', tone_concise: 'קצר ולעניין',
      feedTitle: 'ביקורות חדשות ב-Google Maps', feedHint: 'לחצו על ביקורת לתצוגה חיה', reset: 'איפוס הדמו', answered: 'נענו {a}/{t}',
      gTitle: 'תצוגת Google Maps', ownerResp: 'תגובה מהבעלים', justNow: 'עכשיו', draft: 'טיוטה — עדיין לא מופיע בגוגל', detected: 'שפה שזוהתה',
      waTitle: 'הוואטסאפ של בעל העסק', waOnline: 'מחובר',
      st_published: 'פורסם אוטומטית ✓', st_pending: 'ממתין לאישור בוואטסאפ', st_ready: 'מוכן להעתקה בוואטסאפ', st_copied: 'הועתק ✓ · להדביק בגוגל', st_approved: 'אושר ופורסם ✓', st_ownerpub: 'פורסם ע״י הבעלים ✓', st_escalated: 'הועבר למנהל · עוד לא פורסם', st_editing: 'בעריכה…',
      wa_new: '⭐ ביקורת חדשה ב-Google · {b}', wa_cop: 'הנה תשובה מוכנה. העתיקו, פתחו את הקישור והדביקו — 5 שניות:', wa_auto: '✅ פרסמתי תשובה אוטומטית (4–5★). אין צורך בפעולה:', wa_pend: '⚠️ ביקורת {s}★ — לא פרסמתי. הצעת תשובה לאישור:',
      btn_approve: '✅ אישור ופרסום', btn_edit: '✏️ עריכה', btn_save: '💾 שמירה ופרסום', btn_escalate: '📞 הסלמה למנהל', btn_copy: '📋 העתקת תשובה', btn_open: '🔗 פתיחה בגוגל ופרסום', btn_regen: '🔄 טון אחר', regenTo: 'טון חדש',
      testTitle: 'בדקו ביקורת משלכם', testSub: 'הדביקו ביקורת אמיתית (עברית, ערבית, אנגלית או ספרדית), בחרו כוכבים וקבלו תשובה מותאמת מיד — מחושב בדפדפן, בלי עלות API.',
      lblBiz: 'שם העסק', phBiz: 'למשל: מספרת שירן', lblName: 'שם הכותב/ת (אופציונלי)', lblStars: 'דירוג', lblText: 'טקסט הביקורת', phText: 'הדביקו כאן ביקורת…', quick: 'דוגמאות מהירות:', btnGen: '✨ יצירת תשובה',
      outEmpty: 'התשובה המותאמת תופיע כאן', errEmpty: 'כתבו או הדביקו ביקורת קודם', defBiz: 'העסק שלי', defName: 'דנה',
      act_auto: 'במצב אוטומטי: יתפרסם מיד', act_wa: 'במצב אוטומטי: יישלח לאישורכם בוואטסאפ', topicLbl: 'נושא שזוהה', tp_wait: 'זמן המתנה', tp_price: 'מחיר', tp_staff: 'יחס הצוות', tp_none: 'כללי', copied: 'התשובה הועתקה',
      calcTitle: 'מחשבון ביקורות ללא מענה', calcSub: 'הזיזו את הסליידרים וראו כמה זמן חוזר אליכם ואיזה מסלול מתאים.',
      lblMonthly: 'ביקורות חדשות בחודש', lblBacklog: 'ביקורות ישנות ללא מענה', lblMin: 'דקות לכתיבת תשובה טובה', calcNote: 'הערכה בלבד: שיעור המענה הנוכחי מחושב לפי כ-6 חודשי ביקורות.',
      oHours: 'שעות שנחסכות בחודש', oBacklog: 'שעות לניקוי הצבר (חד-פעמי)', oRate: 'שיעור מענה משוער', oRec: 'המסלול המומלץ', hUnit: 'ש׳', recAddon: '+ ניקוי צבר חד-פעמי (₪149)',
      priceTitle: 'מחירים שקופים · מחיר סופי', priceSub: 'כל המחירים בשקלים הם מחיר סופי — בלי תוספות ובלי הפתעות.', final: 'מחיר סופי', perMonth: '/ חודש', oneTime: 'חד-פעמי', popular: 'הכי פופולרי', addonTag: 'תוספת', planCta: 'לבחור במסלול בוואטסאפ',
      p_cop: 'Copilot', p_auto: 'אוטומטי', p_multi: 'רב-סניפי / סוכנות', p_addon: 'ניקוי צבר ביקורות',
      f_cop: ['התראת וואטסאפ על כל ביקורת חדשה', 'תגובה אוטומטית מוכנה להעתקה והדבקה ב-5 שניות', 'עברית · ערבית · אנגלית · ספרדית · רוסית', 'טון מותאם למותג שלכם', 'זמין להפעלה היום'],
      f_auto: ['פרסום אוטומטי לביקורות 4–5★', 'אישור בלחיצה בוואטסאפ לביקורות 1–3★', 'טון וכללים מותאמים אישית', 'סיכום חודשי'],
      f_multi: ['עד 5 סניפים ב-Google Business', 'התראות וואטסאפ מרוכזות', 'דוח מוניטין חודשי', 'תמיכה בעדיפות'],
      d_addon: 'מענה מקצועי לעד 50 ביקורות ישנות שנשארו בלי תשובה ב-Google Maps.',
      ctaTitle: 'כמה ביקורות מחכות לכם בלי מענה?', ctaP: 'שלחו לנו את שם העסק בוואטסאפ ונחזור עם בדיקת Google Maps חינם: ביקורות ללא מענה, שיעור מענה והמלצה.',
      footer: 'Clarvix Solutions · הדגמה מקומית בדפדפן · כל המחירים הם מחיר סופי.',
      waMsg: 'שלום Clarvix, אשמח לבדיקת Google Maps חינם: כמה ביקורות לא נענו בעסק שלי? (ReviewReply)',
      waPlan: 'שלום Clarvix, מעוניין/ת במסלול ReviewReply {p}. אשמח לפרטים ולבדיקת Google Maps חינם.',
      ago: ['לפני שעה', 'לפני 3 שעות', 'אתמול', 'לפני יומיים', 'לפני 4 ימים']
    },
    en: {
      docTitle: 'Clarvix ReviewReply · Smart Google review replies', skip: 'Skip to simulator', back: '← All demos',
      eyebrow: 'Clarvix ReviewReply · Smart replies to Google Maps reviews',
      h1: 'Never leave a Google review<br><em>unanswered again.</em>',
      heroP: 'Turn every 5★ review into local SEO and trust, and handle 1–3★ complaints calmly — with a ready reply and one-tap approval on WhatsApp. No new app, no writing time.',
      ctaTry: 'Try the interactive demo', ctaWa: 'Free Google Maps audit on WhatsApp',
      trust1: '5 languages auto-detected · HE/AR/EN/ES/RU', trust2: 'WhatsApp-native approvals · no new app to learn', trust3: '2 modes · Copilot ready today + Full Auto',
      safe: 'Browser-only demo: replies are generated locally, nothing is posted to Google and no data is sent.',
      nav1: 'Simulator', nav2: 'Review tester', nav3: 'ROI calculator', nav4: 'Pricing',
      simTitle: 'ReviewReply simulator', simSub: 'Pick a business type, mode and tone. Click any review to see the owner reply and the WhatsApp message — and try the buttons.',
      lblVertical: 'Business type', v_dental: 'Dental clinic', v_garage: 'Auto garage', v_cleaning: 'Sofa & carpet cleaning', v_restaurant: 'Restaurant',
      lblMode: 'Mode', modeCop: 'Copilot · 1-tap WhatsApp', modeCopD: 'The bot detects a new review and sends the owner a ready-to-paste reply + direct Google link. Works immediately, no Google API.',
      modeAuto: 'Automatic · 4–5★ auto / 1–3★ approval', modeAutoD: '4–5★ reviews get a reply published automatically. 1–3★ trigger an instant WhatsApp alert with Approve / Edit / Escalate.',
      lblTone: 'Reply tone', tone_warm: 'Warm & friendly', tone_pro: 'Professional', tone_concise: 'Concise',
      feedTitle: 'New Google Maps reviews', feedHint: 'Click a review for a live preview', reset: 'Reset demo', answered: '{a}/{t} answered',
      gTitle: 'Google Maps preview', ownerResp: 'Response from the owner', justNow: 'just now', draft: 'Draft — not visible on Google yet', detected: 'Detected language',
      waTitle: "Owner's WhatsApp", waOnline: 'online',
      st_published: 'Published automatically ✓', st_pending: 'Pending WhatsApp approval', st_ready: 'Ready to copy in WhatsApp', st_copied: 'Copied ✓ · paste in Google', st_approved: 'Approved & published ✓', st_ownerpub: 'Published by owner ✓', st_escalated: 'Escalated to manager · not posted yet', st_editing: 'Editing…',
      wa_new: '⭐ New Google review · {b}', wa_cop: "Here's a ready reply. Copy, open the link and paste — 5 seconds:", wa_auto: '✅ Reply published automatically (4–5★). No action needed:', wa_pend: '⚠️ {s}★ review — not posted. Suggested reply for approval:',
      btn_approve: '✅ Approve & publish', btn_edit: '✏️ Edit', btn_save: '💾 Save & publish', btn_escalate: '📞 Escalate', btn_copy: '📋 Copy reply', btn_open: '🔗 Open in Google & post', btn_regen: '🔄 Regenerate tone', regenTo: 'New tone',
      testTitle: 'Test your own review', testSub: 'Paste a real review (Hebrew, Arabic, English or Spanish), choose the stars and get a tailored reply instantly — computed in your browser, zero API cost.',
      lblBiz: 'Business name', phBiz: 'e.g. Shiran Hair Studio', lblName: 'Reviewer name (optional)', lblStars: 'Rating', lblText: 'Review text', phText: 'Paste a review here…', quick: 'Quick samples:', btnGen: '✨ Generate reply',
      outEmpty: 'The tailored reply will appear here', errEmpty: 'Type or paste a review first', defBiz: 'My Business', defName: 'Dana',
      act_auto: 'In Automatic mode: published instantly', act_wa: 'In Automatic mode: sent to your WhatsApp for approval', topicLbl: 'Detected topic', tp_wait: 'Wait time', tp_price: 'Price', tp_staff: 'Staff attitude', tp_none: 'General', copied: 'Reply copied',
      calcTitle: 'Unanswered reviews impact calculator', calcSub: 'Move the sliders to see the time you get back and which plan fits.',
      lblMonthly: 'New reviews per month', lblBacklog: 'Current unanswered backlog', lblMin: 'Minutes to write a thoughtful reply', calcNote: 'Estimate only: current response rate assumes ~6 months of reviews.',
      oHours: 'Hours saved / month', oBacklog: 'Hours to clear the backlog (one-time)', oRate: 'Estimated response rate', oRec: 'Recommended plan', hUnit: 'h', recAddon: '+ one-time Backlog Cleanup (₪149)',
      priceTitle: 'Transparent pricing · final prices', priceSub: 'All ILS prices are final — no add-ons, no surprises.', final: 'Final price', perMonth: '/ month', oneTime: 'one-time', popular: 'Most popular', addonTag: 'Add-on', planCta: 'Choose on WhatsApp',
      p_cop: 'Copilot', p_auto: 'Automatic', p_multi: 'Multi-Branch / Agency', p_addon: 'Backlog Cleanup',
      f_cop: ['WhatsApp alert on every new review', 'Automatic reply ready to copy & paste in 5 seconds', 'HE · AR · EN · ES · RU', 'Custom brand tone', 'Ready to activate today'],
      f_auto: ['Automatic publishing on 4–5★ reviews', '1-tap WhatsApp approval on 1–3★ reviews', 'Custom tone & rules', 'Monthly summary'],
      f_multi: ['Up to 5 Google Business locations', 'Centralized WhatsApp alerts', 'Monthly reputation report', 'Priority support'],
      d_addon: 'Professional replies to up to 50 old unanswered Google Maps reviews.',
      ctaTitle: 'How many reviews are waiting for a reply?', ctaP: "Send us your business name on WhatsApp and we'll come back with a free Google Maps audit: unanswered reviews, response rate and a recommendation.",
      footer: 'Clarvix Solutions · local browser demo · all prices are final.',
      waMsg: "Hi Clarvix, I'd like a free Google Maps audit: how many of my business reviews are unanswered? (ReviewReply)",
      waPlan: "Hi Clarvix, I'm interested in the ReviewReply {p} plan. I'd love details and a free Google Maps audit.",
      ago: ['1 hour ago', '3 hours ago', 'yesterday', '2 days ago', '4 days ago']
    },
    ar: {
      docTitle: 'Clarvix ReviewReply · ردود ذكية على تقييمات Google', skip: 'انتقل إلى المحاكي', back: '← كل العروض',
      eyebrow: 'Clarvix ReviewReply · ردود ذكية على تقييمات Google Maps',
      h1: 'لن يبقى أي تقييم على Google<br><em>بدون رد بعد اليوم.</em>',
      heroP: 'حوّل كل تقييم 5★ إلى ثقة وتحسين للظهور المحلي، وتعامل مع شكاوى 1–3★ بهدوء — مع رد جاهز وموافقة بنقرة واحدة على واتساب. بدون تطبيق جديد وبدون وقت كتابة.',
      ctaTry: 'جرّب العرض التفاعلي', ctaWa: 'فحص مجاني لـ Google Maps عبر واتساب',
      trust1: '5 لغات بكشف تلقائي · HE/AR/EN/ES/RU', trust2: 'موافقات مباشرة عبر واتساب · بدون تطبيق جديد', trust3: 'وضعان · Copilot جاهز اليوم + تلقائي بالكامل',
      safe: 'عرض داخل المتصفح فقط: الردود تُنشأ محلياً، لا يُنشر شيء على Google ولا تُرسل أي بيانات.',
      nav1: 'المحاكي', nav2: 'اختبار التقييم', nav3: 'حاسبة التوفير', nav4: 'الأسعار',
      simTitle: 'محاكي ReviewReply', simSub: 'اختر نوع النشاط والوضع والنبرة. اضغط على أي تقييم لترى رد صاحب العمل ورسالة واتساب — وجرّب الأزرار.',
      lblVertical: 'نوع النشاط', v_dental: 'عيادة أسنان', v_garage: 'كراج سيارات', v_cleaning: 'تنظيف كنب وسجاد', v_restaurant: 'مطعم',
      lblMode: 'الوضع', modeCop: 'Copilot · واتساب بنقرة', modeCopD: 'يكتشف البوت التقييم الجديد ويرسل لصاحب العمل رداً جاهزاً للصق + رابطاً مباشراً لـ Google. يعمل فوراً بدون Google API.',
      modeAuto: 'تلقائي · 4–5★ تلقائي / 1–3★ موافقة', modeAutoD: 'تقييمات 4–5★ يُنشر ردها تلقائياً. تقييمات 1–3★ ترسل تنبيهاً فورياً على واتساب مع موافقة / تعديل / تصعيد.',
      lblTone: 'نبرة الرد', tone_warm: 'ودّي ودافئ', tone_pro: 'احترافي', tone_concise: 'مختصر',
      feedTitle: 'تقييمات جديدة على Google Maps', feedHint: 'اضغط على تقييم لمعاينة مباشرة', reset: 'إعادة ضبط العرض', answered: 'تم الرد {a}/{t}',
      gTitle: 'معاينة Google Maps', ownerResp: 'رد من المالك', justNow: 'الآن', draft: 'مسودة — غير ظاهرة على Google بعد', detected: 'اللغة المكتشفة',
      waTitle: 'واتساب صاحب العمل', waOnline: 'متصل',
      st_published: 'نُشر تلقائياً ✓', st_pending: 'بانتظار الموافقة عبر واتساب', st_ready: 'جاهز للنسخ في واتساب', st_copied: 'تم النسخ ✓ · الصقه في Google', st_approved: 'تمت الموافقة والنشر ✓', st_ownerpub: 'نشره المالك ✓', st_escalated: 'تم التصعيد للمدير · لم يُنشر بعد', st_editing: 'قيد التعديل…',
      wa_new: '⭐ تقييم جديد على Google · {b}', wa_cop: 'هذا رد جاهز. انسخه وافتح الرابط والصقه — 5 ثوانٍ:', wa_auto: '✅ تم نشر الرد تلقائياً (4–5★). لا حاجة لأي إجراء:', wa_pend: '⚠️ تقييم {s}★ — لم يُنشر. رد مقترح للموافقة:',
      btn_approve: '✅ موافقة ونشر', btn_edit: '✏️ تعديل', btn_save: '💾 حفظ ونشر', btn_escalate: '📞 تصعيد للمدير', btn_copy: '📋 نسخ الرد', btn_open: '🔗 فتح في Google ونشر', btn_regen: '🔄 نبرة أخرى', regenTo: 'نبرة جديدة',
      testTitle: 'اختبر تقييمك الخاص', testSub: 'الصق تقييماً حقيقياً (عبري، عربي، إنجليزي أو إسباني)، اختر النجوم واحصل على رد مخصص فوراً — يُحسب في المتصفح بدون تكلفة API.',
      lblBiz: 'اسم النشاط', phBiz: 'مثال: صالون شيرين', lblName: 'اسم كاتب التقييم (اختياري)', lblStars: 'التقييم', lblText: 'نص التقييم', phText: 'الصق التقييم هنا…', quick: 'أمثلة سريعة:', btnGen: '✨ إنشاء رد',
      outEmpty: 'سيظهر الرد المخصص هنا', errEmpty: 'اكتب أو الصق تقييماً أولاً', defBiz: 'نشاطي', defName: 'دانا',
      act_auto: 'في الوضع التلقائي: يُنشر فوراً', act_wa: 'في الوضع التلقائي: يُرسل لموافقتك عبر واتساب', topicLbl: 'الموضوع المكتشف', tp_wait: 'وقت الانتظار', tp_price: 'السعر', tp_staff: 'تعامل الطاقم', tp_none: 'عام', copied: 'تم نسخ الرد',
      calcTitle: 'حاسبة أثر التقييمات بدون رد', calcSub: 'حرّك المؤشرات لترى كم من الوقت توفّر وأي باقة تناسبك.',
      lblMonthly: 'تقييمات جديدة شهرياً', lblBacklog: 'تقييمات قديمة بدون رد', lblMin: 'دقائق لكتابة رد جيد', calcNote: 'تقدير فقط: نسبة الرد الحالية محسوبة على نحو 6 أشهر من التقييمات.',
      oHours: 'ساعات توفرها شهرياً', oBacklog: 'ساعات لتصفية المتراكم (مرة واحدة)', oRate: 'نسبة الرد التقديرية', oRec: 'الباقة الموصى بها', hUnit: 'س', recAddon: '+ تنظيف المتراكم لمرة واحدة (₪149)',
      priceTitle: 'أسعار واضحة · سعر نهائي', priceSub: 'كل الأسعار بالشيكل نهائية — بدون إضافات أو مفاجآت.', final: 'السعر النهائي', perMonth: '/ شهرياً', oneTime: 'لمرة واحدة', popular: 'الأكثر طلباً', addonTag: 'إضافة', planCta: 'اختر عبر واتساب',
      p_cop: 'Copilot', p_auto: 'تلقائي', p_multi: 'متعدد الفروع / وكالة', p_addon: 'تنظيف التقييمات المتراكمة',
      f_cop: ['تنبيه واتساب لكل تقييم جديد', 'رد AI جاهز للنسخ واللصق خلال 5 ثوانٍ', 'عبري · عربي · إنجليزي · إسباني · روسي', 'نبرة مخصصة لعلامتك', 'جاهز للتفعيل اليوم'],
      f_auto: ['نشر تلقائي لتقييمات 4–5★', 'موافقة بنقرة عبر واتساب لتقييمات 1–3★', 'نبرة وقواعد مخصصة', 'ملخص شهري'],
      f_multi: ['حتى 5 فروع على Google Business', 'تنبيهات واتساب مركزية', 'تقرير سمعة شهري', 'دعم بأولوية'],
      d_addon: 'رد احترافي على حتى 50 تقييماً قديماً بدون رد على Google Maps.',
      ctaTitle: 'كم تقييماً ينتظر رداً منك؟', ctaP: 'أرسل لنا اسم نشاطك عبر واتساب وسنعود إليك بفحص مجاني لـ Google Maps: التقييمات بدون رد، نسبة الرد وتوصية.',
      footer: 'Clarvix Solutions · عرض محلي في المتصفح · كل الأسعار نهائية.',
      waMsg: 'مرحباً Clarvix، أريد فحصاً مجانياً لـ Google Maps: كم تقييماً لم يتم الرد عليه في نشاطي التجاري؟ (ReviewReply)',
      waPlan: 'مرحباً Clarvix، أنا مهتم بباقة ReviewReply {p}. أرغب بالتفاصيل وبفحص مجاني لـ Google Maps.',
      ago: ['قبل ساعة', 'قبل 3 ساعات', 'أمس', 'قبل يومين', 'قبل 4 أيام']
    },
    es: {
      docTitle: 'Clarvix ReviewReply · Respuestas inteligentes a reseñas de Google', skip: 'Ir al simulador', back: '← Todas las demos',
      eyebrow: 'Clarvix ReviewReply · Respuestas inteligentes a reseñas de Google Maps',
      h1: 'Ninguna reseña de Google<br><em>sin respuesta nunca más.</em>',
      heroP: 'Convierte cada reseña de 5★ en confianza y SEO local, y gestiona con calma las quejas de 1–3★ — con una respuesta lista y aprobación en un toque por WhatsApp. Sin apps nuevas ni tiempo escribiendo.',
      ctaTry: 'Probar la demo interactiva', ctaWa: 'Auditoría gratis de Google Maps por WhatsApp',
      trust1: '5 idiomas detectados automáticamente · HE/AR/EN/ES/RU', trust2: 'Aprobaciones nativas en WhatsApp · sin apps nuevas', trust3: '2 modos · Copiloto listo hoy + Automático total',
      safe: 'Demo solo en el navegador: las respuestas se generan localmente, no se publica nada en Google y no se envían datos.',
      nav1: 'Simulador', nav2: 'Probador de reseñas', nav3: 'Calculadora ROI', nav4: 'Precios',
      simTitle: 'Simulador ReviewReply', simSub: 'Elige tipo de negocio, modo y tono. Haz clic en una reseña para ver la respuesta del dueño y el mensaje de WhatsApp — y prueba los botones.',
      lblVertical: 'Tipo de negocio', v_dental: 'Clínica dental', v_garage: 'Taller mecánico', v_cleaning: 'Limpieza de sofás y alfombras', v_restaurant: 'Restaurante',
      lblMode: 'Modo', modeCop: 'Copiloto · WhatsApp en 1 clic', modeCopD: 'El bot detecta la reseña nueva y envía al dueño una respuesta lista para pegar + enlace directo a Google. Funciona ya, sin API de Google.',
      modeAuto: 'Automático · 4–5★ auto / 1–3★ aprobación', modeAutoD: 'Las reseñas de 4–5★ reciben respuesta publicada automáticamente. Las de 1–3★ envían una alerta instantánea por WhatsApp con Aprobar / Editar / Escalar.',
      lblTone: 'Tono de respuesta', tone_warm: 'Cálido y cercano', tone_pro: 'Profesional', tone_concise: 'Conciso',
      feedTitle: 'Reseñas nuevas en Google Maps', feedHint: 'Haz clic en una reseña para verla en vivo', reset: 'Reiniciar demo', answered: '{a}/{t} respondidas',
      gTitle: 'Vista de Google Maps', ownerResp: 'Respuesta del propietario', justNow: 'ahora', draft: 'Borrador — aún no visible en Google', detected: 'Idioma detectado',
      waTitle: 'WhatsApp del dueño', waOnline: 'en línea',
      st_published: 'Publicada automáticamente ✓', st_pending: 'Pendiente de aprobación en WhatsApp', st_ready: 'Lista para copiar en WhatsApp', st_copied: 'Copiada ✓ · pégala en Google', st_approved: 'Aprobada y publicada ✓', st_ownerpub: 'Publicada por el dueño ✓', st_escalated: 'Escalada al gerente · aún sin publicar', st_editing: 'Editando…',
      wa_new: '⭐ Nueva reseña en Google · {b}', wa_cop: 'Aquí tienes una respuesta lista. Copia, abre el enlace y pega — 5 segundos:', wa_auto: '✅ Respuesta publicada automáticamente (4–5★). No hace falta hacer nada:', wa_pend: '⚠️ Reseña de {s}★ — no publicada. Respuesta sugerida para aprobar:',
      btn_approve: '✅ Aprobar y publicar', btn_edit: '✏️ Editar', btn_save: '💾 Guardar y publicar', btn_escalate: '📞 Escalar', btn_copy: '📋 Copiar respuesta', btn_open: '🔗 Abrir en Google y publicar', btn_regen: '🔄 Cambiar tono', regenTo: 'Nuevo tono',
      testTitle: 'Prueba tu propia reseña', testSub: 'Pega una reseña real (hebreo, árabe, inglés o español), elige las estrellas y obtén una respuesta a medida al instante — calculada en tu navegador, sin coste de API.',
      lblBiz: 'Nombre del negocio', phBiz: 'ej.: Peluquería Shiran', lblName: 'Nombre del autor (opcional)', lblStars: 'Valoración', lblText: 'Texto de la reseña', phText: 'Pega aquí una reseña…', quick: 'Ejemplos rápidos:', btnGen: '✨ Generar respuesta',
      outEmpty: 'La respuesta a medida aparecerá aquí', errEmpty: 'Escribe o pega una reseña primero', defBiz: 'Mi negocio', defName: 'Dana',
      act_auto: 'En modo Automático: se publica al instante', act_wa: 'En modo Automático: se envía a tu WhatsApp para aprobar', topicLbl: 'Tema detectado', tp_wait: 'Tiempo de espera', tp_price: 'Precio', tp_staff: 'Trato del personal', tp_none: 'General', copied: 'Respuesta copiada',
      calcTitle: 'Calculadora de impacto de reseñas sin respuesta', calcSub: 'Mueve los controles para ver cuánto tiempo recuperas y qué plan te conviene.',
      lblMonthly: 'Reseñas nuevas al mes', lblBacklog: 'Reseñas antiguas sin responder', lblMin: 'Minutos para escribir una buena respuesta', calcNote: 'Solo estimación: la tasa actual asume ~6 meses de reseñas.',
      oHours: 'Horas ahorradas / mes', oBacklog: 'Horas para limpiar el atraso (una vez)', oRate: 'Tasa de respuesta estimada', oRec: 'Plan recomendado', hUnit: 'h', recAddon: '+ Limpieza de atraso única (₪149)',
      priceTitle: 'Precios transparentes · precio final', priceSub: 'Todos los precios en ₪ son finales — sin recargos ni sorpresas.', final: 'Precio final', perMonth: '/ mes', oneTime: 'pago único', popular: 'Más popular', addonTag: 'Complemento', planCta: 'Elegir por WhatsApp',
      p_cop: 'Copiloto', p_auto: 'Automático', p_multi: 'Multisede / Agencia', p_addon: 'Limpieza de atraso',
      f_cop: ['Alerta de WhatsApp en cada reseña nueva', 'Respuesta automática lista para copiar y pegar en 5 segundos', 'HE · AR · EN · ES · RU', 'Tono de marca personalizado', 'Listo para activar hoy'],
      f_auto: ['Publicación automática en reseñas de 4–5★', 'Aprobación en 1 toque por WhatsApp en reseñas de 1–3★', 'Tono y reglas personalizados', 'Resumen mensual'],
      f_multi: ['Hasta 5 ubicaciones de Google Business', 'Alertas de WhatsApp centralizadas', 'Informe mensual de reputación', 'Soporte prioritario'],
      d_addon: 'Respuesta profesional a hasta 50 reseñas antiguas sin responder en Google Maps.',
      ctaTitle: '¿Cuántas reseñas esperan respuesta?', ctaP: 'Envíanos el nombre de tu negocio por WhatsApp y te devolvemos una auditoría gratis de Google Maps: reseñas sin responder, tasa de respuesta y recomendación.',
      footer: 'Clarvix Solutions · demo local en el navegador · todos los precios son finales.',
      waMsg: 'Hola Clarvix, quiero una auditoría gratis de Google Maps: ¿cuántas reseñas de mi negocio están sin responder? (ReviewReply)',
      waPlan: 'Hola Clarvix, me interesa el plan ReviewReply {p}. Quiero detalles y una auditoría gratis de Google Maps.',
      ago: ['hace 1 hora', 'hace 3 horas', 'ayer', 'hace 2 días', 'hace 4 días']
    }
  };

  var LANG_NAMES = { he: 'עברית · HE', ar: 'العربية · AR', en: 'English · EN', es: 'Español · ES', ru: 'Русский · RU' };

  var BIZ = {
    dental: { he: 'מרפאת השיניים ד״ר לוי', en: 'Dr. Levi Dental', ar: 'عيادة د. ليفي للأسنان', es: 'Clínica Dental Dr. Levi', ru: 'Стоматология д-ра Леви' },
    garage: { he: 'מוסך הצפון', en: 'HaTzafon Garage', ar: 'كراج الشمال', es: 'Taller HaTzafon', ru: 'Автосервис «Ха-Цафон»' },
    cleaning: { he: 'ברק ניקוי ספות ושטיחים', en: 'Barak Sofa & Carpet Cleaning', ar: 'براك لتنظيف الكنب والسجاد', es: 'Barak Limpieza de Sofás', ru: 'Химчистка «Барак»' },
    restaurant: { he: 'מסעדת הגפן', en: 'HaGefen Restaurant', ar: 'مطعم الجفن', es: 'Restaurante HaGefen', ru: 'Ресторан «Ха-Гефен»' }
  };

  var SVC = {
    dental: { he: 'מהטיפול אצלנו', en: 'your visit', ar: 'بالعلاج لدينا', es: 'tu visita', ru: 'лечением' },
    garage: { he: 'מהשירות במוסך', en: 'the service on your car', ar: 'بالخدمة في الكراج', es: 'el servicio de tu coche', ru: 'обслуживанием автомобиля' },
    cleaning: { he: 'מתוצאות הניקוי', en: 'the cleaning results', ar: 'بنتيجة التنظيف', es: 'el resultado de la limpieza', ru: 'результатом чистки' },
    restaurant: { he: 'מהארוחה', en: 'your meal', ar: 'بالطعام', es: 'la comida', ru: 'нашей кухней' },
    generic: { he: 'מהשירות שלנו', en: 'our service', ar: 'بخدمتنا', es: 'nuestro servicio', ru: 'нашим сервисом' }
  };

  var REVIEWS = {
    dental: [
      [5, 'מיכל כהן', 'הגעתי עם כאב חזק וקיבלו אותי באותו יום. ד״ר לוי סבלני ומסביר כל שלב, בלי כאבים בכלל. ממליצה בחום!'],
      [2, 'אבי מזרחי', 'חיכיתי 40 דקות אחרי השעה שנקבעה ואף אחד לא עדכן. הטיפול עצמו בסדר, אבל היחס בקבלה לא נעים.'],
      [4, 'Daniel R.', 'Great hygienist, very gentle cleaning. The clinic is modern and spotless. Only minus: parking nearby is hard to find.'],
      [4, 'أحمد خليل', 'طاقم محترم والعلاج كان سريع ومريح. الأسعار معقولة، أنصح بالعيادة.'],
      [5, 'Ольга Смирнова', 'Прекрасная клиника! Поставили пломбу быстро и совсем не больно. Спасибо доктору за терпение.']
    ],
    garage: [
      [5, 'רוני אזולאי', 'טיפול 30 אלף מהיר ומקצועי. הסבירו לי בדיוק מה עשו והמחיר היה כמו שסיכמנו. סוף סוף מוסך הוגן!'],
      [2, 'שירן דהן', 'הרכב היה אמור להיות מוכן בצהריים וקיבלתי אותו רק בערב. גם המחיר יצא יקר יותר ממה שנאמר בטלפון.'],
      [4, 'Mark T.', 'Fixed my AC quickly and the price was fair. The waiting area could be more comfortable, but solid work.'],
      [4, 'سامر عودة', 'شغل ممتاز وتشخيص دقيق للعطل. التواصل كان ممتاز عبر واتساب.'],
      [5, 'Игорь Петров', 'Отличный автосервис, честные ребята. Быстро нашли проблему с тормозами и не навязывали лишнего.']
    ],
    cleaning: [
      [5, 'נועה פרידמן', 'הספה נראית כמו חדשה! הגיעו בזמן, עבדו נקי ויסודי והכתמים של הילדים נעלמו. שירות מעולה.'],
      [2, 'דוד שושן', 'ביום שאחרי עדיין היה ריח חזק של חומר ניקוי ונשאר כתם אחד גדול. ציפיתי ליותר במחיר הזה.'],
      [4, 'Sarah K.', 'Very professional team, the carpet looks fresh again. It took a bit longer to dry than expected.'],
      [4, 'رنا منصور', 'نظفوا الكنب بشكل ممتاز والفريق كان لطيف جداً. أنصح فيهم.'],
      [5, 'Марина Лебедева', 'Почистили диван и ковёр идеально, пятна исчезли. Пунктуальные и аккуратные мастера!']
    ],
    restaurant: [
      [5, 'תמר אלון', 'ערב מושלם! האוכל טרי וטעים, המלצר היה קשוב והקינוח פשוט מושלם. נחזור בטוח.'],
      [2, 'גיל רוזן', 'חיכינו כמעט שעה למנה העיקרית והיא הגיעה פושרת. המלצרית הייתה עמוסה ולא ממש התנצלה.'],
      [4, 'James W.', 'Delicious food and generous portions. A bit noisy on Friday night, but we will be back.'],
      [4, 'ليلى حداد', 'أكل طيب جداً وخدمة سريعة. الأجواء جميلة ومناسبة للعائلة.'],
      [5, 'Анна Волкова', 'Очень вкусно и уютно! Отличное обслуживание, обязательно придём ещё.']
    ]
  };

  var TPL = {
    he: {
      pos: {
        warm: 'היי {n}, איזה כיף לקרוא! 🙏 תודה ענקית על המילים החמות. שמחים מאוד שנהניתם {s} — בשביל רגעים כאלה אנחנו כאן. מחכים לראות אתכם שוב! 💙 צוות {b}',
        pro: '{n} שלום, תודה רבה על הביקורת ועל האמון ב{b}. אנו שמחים לשמוע שנהניתם {s}, וממשיכים להקפיד על אותה רמת שירות בכל ביקור. בברכה, צוות {b}',
        concise: 'תודה רבה {n}! שמחים שנהניתם, נתראה בפעם הבאה 🙏 — {b}'
      },
      mid: {
        warm: 'היי {n}, תודה שלקחתם את הזמן לכתוב 🙏 {x} שמחים שחלק מהחוויה היה טוב, ואנחנו רוצים שהכול יהיה מושלם. נשמח לשמוע מה היינו יכולים לעשות טוב יותר — אפשר לכתוב לנו ישירות בוואטסאפ. צוות {b}',
        pro: '{n} שלום, תודה על המשוב הכן. {x} אנו לומדים מכל ביקורת ונשמח לשמוע בפירוט מה ניתן לשפר כדי שהביקור הבא יהיה מצוין. ניתן לפנות אלינו ישירות בוואטסאפ או בטלפון. בברכה, {b}',
        concise: 'תודה {n} על המשוב! נשמח לשמוע מה לשפר — דברו איתנו בוואטסאפ. {b}'
      },
      neg: {
        warm: '{n}, אנחנו ממש מצטערים לשמוע 😔 זו בכלל לא החוויה שאנחנו רוצים שתהיה לכם. {x} נשמח שתיצרו איתנו קשר ישירות בוואטסאפ כדי שנוכל להבין מה קרה ולתקן את זה בהקדם. תודה שסיפרתם לנו, צוות {b}',
        pro: '{n} שלום, אנו מצטערים על החוויה שתוארה ומתייחסים לכך ברצינות. {x} נבקש לפנות אלינו ישירות בוואטסאפ או בטלפון כדי שנוכל לבדוק את הפרטים ולמצוא פתרון מתאים. בברכה, הנהלת {b}',
        concise: '{n}, מצטערים על החוויה. נשמח לתקן — דברו איתנו ישירות בוואטסאפ. {b}'
      }
    },
    en: {
      pos: {
        warm: "Hi {n}, this made our day! 🙏 Thank you so much for the kind words. We're thrilled you enjoyed {s} — moments like this are why we do what we do. Can't wait to see you again! 💙 The {b} team",
        pro: "Dear {n}, thank you for your review and for choosing {b}. We're pleased you enjoyed {s}, and we'll keep delivering the same standard on every visit. Kind regards, the {b} team",
        concise: 'Thanks a lot, {n}! Glad you enjoyed it — see you next time 🙏 — {b}'
      },
      mid: {
        warm: "Hi {n}, thank you for taking the time to write 🙏 {x} We're glad parts of your experience were good, and we want everything to be great. We'd love to hear what we could do better — just message us directly on WhatsApp. The {b} team",
        pro: 'Dear {n}, thank you for your honest feedback. {x} We learn from every review and would appreciate more detail on what we can improve so your next visit is excellent. You can reach us directly on WhatsApp or by phone. Regards, {b}',
        concise: 'Thanks for the feedback, {n}! Tell us what to improve on WhatsApp. — {b}'
      },
      neg: {
        warm: "{n}, we're truly sorry to hear this 😔 This is not the experience we want for you. {x} Please message us directly on WhatsApp so we can understand what happened and make it right quickly. Thank you for telling us. The {b} team",
        pro: 'Dear {n}, we apologize for the experience you described and take it seriously. {x} Please contact us directly on WhatsApp or by phone so we can review the details and find the right solution. Regards, {b} management',
        concise: "{n}, sorry about your experience. We'd like to fix it — please message us on WhatsApp. — {b}"
      }
    },
    ar: {
      pos: {
        warm: 'أهلاً {n}، كلامك أسعدنا كثيراً! 🙏 شكراً جزيلاً على كلماتك الطيبة. سعداء جداً بإعجابك {s} — من أجل هذه اللحظات نعمل كل يوم. ننتظر زيارتك القادمة! 💙 فريق {b}',
        pro: '{n} المحترم/ة، شكراً على تقييمك وعلى ثقتك بـ{b}. يسعدنا إعجابك {s}، وسنواصل الحفاظ على نفس مستوى الخدمة في كل زيارة. مع التحية، فريق {b}',
        concise: 'شكراً جزيلاً {n}! سعداء برضاك، نراك قريباً 🙏 — {b}'
      },
      mid: {
        warm: 'أهلاً {n}، شكراً لأنك أخذت الوقت للكتابة 🙏 {x} سعداء أن جزءاً من التجربة كان جيداً، ونريد أن يكون كل شيء ممتازاً. يسعدنا أن نسمع ما الذي يمكننا تحسينه — راسلنا مباشرة عبر واتساب. فريق {b}',
        pro: '{n} المحترم/ة، شكراً على ملاحظاتك الصادقة. {x} نتعلم من كل تقييم ونرحب بمعرفة التفاصيل لتحسين زيارتك القادمة. يمكنك التواصل معنا مباشرة عبر واتساب أو الهاتف. مع التحية، {b}',
        concise: 'شكراً على ملاحظتك {n}! أخبرنا عبر واتساب ما الذي نحسّنه. — {b}'
      },
      neg: {
        warm: '{n}، نأسف حقاً لسماع ذلك 😔 هذه ليست التجربة التي نريدها لك. {x} نرجو أن تتواصل معنا مباشرة عبر واتساب لنفهم ما حدث ونصلحه بأسرع وقت. شكراً لأنك أخبرتنا. فريق {b}',
        pro: '{n} المحترم/ة، نعتذر عن التجربة التي وصفتها ونتعامل معها بجدية. {x} نرجو التواصل معنا مباشرة عبر واتساب أو الهاتف لمراجعة التفاصيل وإيجاد الحل المناسب. مع التحية، إدارة {b}',
        concise: '{n}، نأسف لتجربتك. نريد إصلاح الأمر — راسلنا عبر واتساب. — {b}'
      }
    },
    es: {
      pos: {
        warm: '¡Hola {n}, nos alegraste el día! 🙏 Muchísimas gracias por tus palabras. Nos encanta que disfrutaras {s} — por momentos así hacemos lo que hacemos. ¡Te esperamos pronto! 💙 Equipo {b}',
        pro: 'Estimado/a {n}, gracias por su reseña y por confiar en {b}. Nos complace saber que disfrutó {s} y seguiremos manteniendo el mismo nivel en cada visita. Saludos cordiales, equipo {b}',
        concise: '¡Mil gracias, {n}! Nos alegra que te gustara, hasta la próxima 🙏 — {b}'
      },
      mid: {
        warm: 'Hola {n}, gracias por tomarte el tiempo de escribir 🙏 {x} Nos alegra que parte de la experiencia fuera buena, y queremos que todo sea perfecto. Nos encantaría saber qué podemos mejorar — escríbenos directamente por WhatsApp. Equipo {b}',
        pro: 'Estimado/a {n}, gracias por su opinión sincera. {x} Aprendemos de cada reseña y agradeceríamos más detalles sobre qué mejorar para que su próxima visita sea excelente. Puede contactarnos por WhatsApp o por teléfono. Saludos, {b}',
        concise: '¡Gracias por tu opinión, {n}! Cuéntanos por WhatsApp qué mejorar. — {b}'
      },
      neg: {
        warm: '{n}, lamentamos de verdad leer esto 😔 No es la experiencia que queremos para ti. {x} Escríbenos directamente por WhatsApp para entender qué pasó y solucionarlo cuanto antes. Gracias por contárnoslo. Equipo {b}',
        pro: 'Estimado/a {n}, lamentamos la experiencia que describe y la tomamos muy en serio. {x} Le pedimos que nos contacte por WhatsApp o por teléfono para revisar los detalles y encontrar la solución adecuada. Saludos, dirección de {b}',
        concise: '{n}, sentimos tu experiencia. Queremos solucionarlo — escríbenos por WhatsApp. — {b}'
      }
    },
    ru: {
      pos: {
        warm: 'Здравствуйте, {n}! Спасибо огромное за тёплые слова 🙏 Очень рады, что вы довольны {s} — ради таких отзывов мы и работаем. Будем рады видеть вас снова! 💙 Команда {b}',
        pro: 'Уважаемый(ая) {n}, благодарим за отзыв и доверие. Нам приятно, что вы довольны {s}; мы и дальше будем поддерживать этот уровень сервиса. С уважением, команда {b}',
        concise: 'Большое спасибо, {n}! Рады, что вам понравилось, ждём снова 🙏 — {b}'
      },
      mid: {
        warm: 'Здравствуйте, {n}! Спасибо, что нашли время написать 🙏 {x} Рады, что многое понравилось, но мы хотим, чтобы всё было идеально. Расскажите, что можно улучшить — напишите нам напрямую в WhatsApp. Команда {b}',
        pro: 'Уважаемый(ая) {n}, благодарим за честный отзыв. {x} Мы учимся на каждом отзыве и будем благодарны за подробности, чтобы ваш следующий визит был отличным. Свяжитесь с нами в WhatsApp или по телефону. С уважением, {b}',
        concise: 'Спасибо за отзыв, {n}! Напишите нам в WhatsApp, что улучшить. — {b}'
      },
      neg: {
        warm: '{n}, нам искренне жаль это слышать 😔 Это совсем не тот опыт, который мы хотим вам дать. {x} Пожалуйста, напишите нам напрямую в WhatsApp — мы разберёмся и быстро всё исправим. Спасибо, что рассказали. Команда {b}',
        pro: 'Уважаемый(ая) {n}, приносим извинения за описанную ситуацию и относимся к ней серьёзно. {x} Пожалуйста, свяжитесь с нами в WhatsApp или по телефону, чтобы мы проверили детали и нашли решение. С уважением, руководство {b}',
        concise: '{n}, сожалеем о вашем опыте. Хотим исправить — напишите нам в WhatsApp. — {b}'
      }
    }
  };

  var TOPIC_RX = {
    wait: /(המתנ|חיכי|איחור|מאוחר|רק בערב|wait|late|delay|slow|انتظ|تأخ|esper|tard|retras|ждал|ожидан|долго|опозд)/i,
    price: /(מחיר|יקר|כסף|pric|expensive|overcharg|cost|سعر|أسعار|الاسعار|غالي|مكلف|precio|caro|cobr|цен|дорог)/i,
    staff: /(יחס|גס|לא נעים|התנצל|staff|rude|attitude|unfriendly|معامل|موظف|وقح|trato|grosero|antip|персонал|хам|груб|невежл)/i
  };
  var TOPIC_TXT = {
    he: { wait: 'אנחנו מבינים כמה מתסכלת המתנה ארוכה, וכבר בודקים איך לקצר את זמני ההמתנה.', price: 'חשוב לנו שהמחיר יהיה שקוף וברור מראש, ונשמח לעבור איתכם על הפירוט.', staff: 'יחס אדיב הוא ערך עליון אצלנו, והעברנו את הדברים לצוות.' },
    en: { wait: "We understand how frustrating a long wait is, and we're already working on shortening wait times.", price: "Transparent, upfront pricing matters to us, and we'd be happy to go over the details with you.", staff: "Courteous service is a top priority for us, and we've shared your feedback with the team." },
    ar: { wait: 'نتفهم مدى إزعاج الانتظار الطويل، ونعمل بالفعل على تقليص أوقات الانتظار.', price: 'يهمنا أن تكون الأسعار واضحة ومسبقة، ويسعدنا مراجعة التفاصيل معك.', staff: 'المعاملة اللطيفة أولوية لدينا، وقد نقلنا ملاحظتك للفريق.' },
    es: { wait: 'Entendemos lo frustrante que es una larga espera y ya estamos trabajando para reducir los tiempos.', price: 'Para nosotros es importante que el precio sea claro desde el inicio, y con gusto revisamos el detalle contigo.', staff: 'El trato amable es prioritario para nosotros y ya compartimos tu comentario con el equipo.' },
    ru: { wait: 'Понимаем, как неприятно долгое ожидание, и уже работаем над сокращением времени ожидания.', price: 'Нам важно, чтобы цена была прозрачной заранее, и мы с радостью разберём детали вместе с вами.', staff: 'Вежливое обслуживание — наш приоритет, мы передали ваш отзыв команде.' }
  };

  var QUICK = [
    [2, 'רון', 'חיכינו שעה לתור ואף אחד לא עדכן. חבל, ציפינו ליותר.'],
    [5, 'Emily', 'Amazing service! Fast, friendly and super professional. Highly recommend.'],
    [3, 'خالد', 'الخدمة جيدة لكن الأسعار مرتفعة شوي.'],
    [1, 'Lucía', 'Muy caro para lo que ofrecen y nadie me devolvió la llamada.']
  ];

  var STATUS_CLS = { published: 'ok', approved: 'ok', ownerpub: 'ok', pending: 'wait', editing: 'wait', ready: 'ready', copied: 'ready', escalated: 'esc' };
  var PUBLISHED = { published: 1, approved: 1, ownerpub: 1 };

  var DEF_BIZ = 'Clarvix Demo';
  var S = { lang: 'he', vert: 'dental', mode: 'copilot', tone: 'warm', sel: 0, rev: {}, tStars: 5, tLast: null };

  function $(id) { return document.getElementById(id); }
  function t(k) { var v = T[S.lang][k]; return v === undefined ? (T.en[k] === undefined ? k : T.en[k]) : v; }
  function esc(s) { return String(s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function fill(s, o) { return s.replace(/\{(\w)\}/g, function (m, k) { return o[k] !== undefined ? o[k] : m; }); }

  function detectLang(txt) {
    var he = (txt.match(/[\u0590-\u05FF]/g) || []).length;
    var ar = (txt.match(/[\u0600-\u06FF]/g) || []).length;
    var ru = (txt.match(/[\u0400-\u04FF]/g) || []).length;
    var max = Math.max(he, ar, ru);
    if (max > 0) { return max === he ? 'he' : (max === ar ? 'ar' : 'ru'); }
    if (/[ñ¿¡áéíóú]/i.test(txt) || /\b(gracias|muy|pero|servicio|excelente|precio|caro|malo|bueno|buen|todo|nada|recomiendo|para|llamada|nadie|esper)/i.test(txt)) { return 'es'; }
    return 'en';
  }
  function bucket(st) { return st >= 4 ? 'pos' : (st === 3 ? 'mid' : 'neg'); }
  function topicOf(txt) {
    var ks = ['wait', 'price', 'staff'];
    for (var i = 0; i < ks.length; i++) { if (TOPIC_RX[ks[i]].test(txt)) { return ks[i]; } }
    return null;
  }
  function genReply(text, stars, tone, biz, name, svcKey) {
    var L = detectLang(text), b = bucket(stars), tp = topicOf(text);
    var x = (b !== 'pos' && tp && tone !== 'concise') ? TOPIC_TXT[L][tp] : '';
    var bizN = typeof biz === 'string' ? biz : biz[L];
    var out = fill(TPL[L][b][tone], { n: name, b: bizN, s: SVC[svcKey][L], x: x }).replace(/ {2,}/g, ' ').trim();
    return { text: out, lang: L, bucket: b, topic: tp };
  }
  function starsHtml(n) {
    var h = '';
    for (var i = 1; i <= 5; i++) { h += '<span class="' + (i <= n ? 'on' : 'off') + '">★</span>'; }
    return '<span class="stars" aria-label="' + n + '/5">' + h + '</span>';
  }
  function firstName(n) { return n.split(' ')[0]; }

  /* ---------- simulator state ---------- */
  function key(v, i) { return v + ':' + i; }
  function getRev(v, i) {
    var k = key(v, i);
    if (!S.rev[k]) {
      var st = REVIEWS[v][i][0];
      S.rev[k] = { status: S.mode === 'auto' ? (st >= 4 ? 'published' : 'pending') : 'ready', edited: null, log: [] };
    }
    return S.rev[k];
  }
  function replyFor(v, i) {
    var r = REVIEWS[v][i], R = getRev(v, i);
    var g = genReply(r[2], r[0], S.tone, BIZ[v], firstName(r[1]), v);
    if (R.edited !== null) { g.text = R.edited; }
    return g;
  }

  function renderFeed() {
    var list = REVIEWS[S.vert], h = '', ans = 0;
    for (var i = 0; i < list.length; i++) {
      var r = list[i], R = getRev(S.vert, i);
      if (PUBLISHED[R.status]) { ans++; }
      h += '<button type="button" class="rv" data-rv="' + i + '" aria-pressed="' + (i === S.sel) + '">' +
        '<span class="rv-h"><span class="av av' + i + '">' + esc(r[1].charAt(0)) + '</span><b dir="auto">' + esc(r[1]) + '</b>' + starsHtml(r[0]) + '</span>' +
        '<p dir="auto">' + esc(r[2]) + '</p>' +
        '<span class="badge ' + STATUS_CLS[R.status] + '">' + esc(t('st_' + R.status)) + '</span></button>';
    }
    $('feed').innerHTML = h;
    $('statAnswered').textContent = fill(t('answered'), { a: ans, t: list.length });
  }

  function renderPreview() {
    var i = S.sel, r = REVIEWS[S.vert][i], R = getRev(S.vert, i), g = replyFor(S.vert, i);
    var pub = !!PUBLISHED[R.status];
    var h = '<div class="g-card"><div class="g-head"><span class="av av' + i + '">' + esc(r[1].charAt(0)) + '</span><div class="who"><b dir="auto">' + esc(r[1]) + '</b><small>Local Guide · ' + (i + 2) + ' reviews</small></div></div>' +
      '<div class="g-rate">' + starsHtml(r[0]) + '<span>' + esc(t('ago')[i]) + '</span></div>' +
      '<p class="g-text" dir="auto">' + esc(r[2]) + '</p>' +
      '<div class="g-owner' + (pub ? '' : ' draft') + '"><div class="g-owner-h"><b>' + esc(BIZ[S.vert][S.lang]) + '</b> · ' + esc(t('ownerResp')) + ' · ' + esc(t('justNow')) + '</div>' +
      '<p dir="auto">' + esc(g.text) + '</p>' + (pub ? '' : '<small class="draftnote">' + esc(t('draft')) + '</small>') + '</div>' +
      '<div class="g-meta"><span class="badge ' + STATUS_CLS[R.status] + '">' + esc(t('st_' + R.status)) + '</span><span class="tag">' + esc(t('detected')) + ': ' + esc(LANG_NAMES[g.lang]) + '</span><span class="tag">' + esc(t('tone_' + S.tone)) + '</span></div></div>';
    $('gPrev').innerHTML = h;
  }

  function bubble(cls, inner) { return '<div class="bub' + (cls ? ' ' + cls : '') + '">' + inner + '<span class="tm">09:4' + (cls ? '2' : '1') + '</span></div>'; }

  function renderWA() {
    var i = S.sel, r = REVIEWS[S.vert][i], R = getRev(S.vert, i), g = replyFor(S.vert, i);
    var isAuto = S.mode === 'auto', pos = r[0] >= 4;
    var h = bubble('', esc(fill(t('wa_new'), { b: BIZ[S.vert][S.lang] })) + '\n' + starsHtml(r[0]) + ' <b dir="auto">' + esc(r[1]) + '</b>\n<span class="quote" dir="auto">“' + esc(r[2]) + '”</span>');
    var intro = !isAuto ? t('wa_cop') : (pos ? t('wa_auto') : fill(t('wa_pend'), { s: r[0] }));
    var body = esc(intro);
    if (R.status === 'editing') {
      body += '<textarea id="waEdit" dir="auto" aria-label="reply">' + esc(g.text) + '</textarea>';
    } else {
      body += '<span class="quote" dir="auto">' + esc(g.text) + '</span>';
    }
    if (!isAuto) { body += '<span class="lnk">🔗 g.page/r/clarvix-demo/review</span>'; }
    h += bubble('', body);
    for (var k = 0; k < R.log.length; k++) {
      var e = R.log[k];
      h += bubble(e.who === 'me' ? 'out' : '', esc(t(e.k)) + (e.tone ? ' · ' + esc(t('tone_' + e.tone)) : ''));
    }
    $('waBody').innerHTML = h;
    $('waBody').scrollTop = $('waBody').scrollHeight;

    var btns = [];
    if (!isAuto) {
      if (R.status !== 'ownerpub') { btns = [['copy', 'primary'], ['open', ''], ['regen', 'full']]; }
    } else if (pos) {
      btns = [['regen', 'full']];
    } else if (R.status === 'pending' || R.status === 'escalated') {
      btns = [['approve', 'primary full'], ['edit', ''], ['escalate', ''], ['regen', 'full']];
    } else if (R.status === 'editing') {
      btns = [['save', 'primary full'], ['escalate', 'full']];
    }
    var bh = '';
    for (var j = 0; j < btns.length; j++) {
      if (btns[j][0] === 'escalate' && R.status === 'escalated') { continue; }
      bh += '<button type="button" class="' + btns[j][1] + '" data-act="' + btns[j][0] + '">' + esc(t('btn_' + btns[j][0])) + '</button>';
    }
    $('waBtns').innerHTML = bh;
  }

  function renderSim() { renderFeed(); renderPreview(); renderWA(); }

  function pressed(sel, attr, val) {
    var els = document.querySelectorAll(sel);
    for (var i = 0; i < els.length; i++) { els[i].setAttribute('aria-pressed', String(els[i].getAttribute(attr) === val)); }
  }
  function syncControls() {
    pressed('[data-vert]', 'data-vert', S.vert);
    pressed('[data-mode]', 'data-mode', S.mode);
    pressed('[data-tone]', 'data-tone', S.tone);
    pressed('[data-lang]', 'data-lang', S.lang);
  }

  var toastTimer = null;
  function toast(msg) {
    var el = $('toast');
    el.textContent = msg; el.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { el.classList.remove('show'); }, 1800);
  }
  function copyText(txt) {
    function fallback() {
      var ta = document.createElement('textarea');
      ta.value = txt; ta.setAttribute('readonly', ''); ta.className = 'sr-copy';
      ta.style.position = 'fixed'; ta.style.opacity = '0';
      document.body.appendChild(ta); ta.select();
      try { document.execCommand('copy'); } catch (e) { /* ignore */ }
      document.body.removeChild(ta);
    }
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(txt).catch(fallback);
    } else { fallback(); }
    toast(t('copied'));
  }

  function doAction(act) {
    var R = getRev(S.vert, S.sel);
    if (act === 'copy') {
      copyText(replyFor(S.vert, S.sel).text);
      R.status = 'copied'; R.log.push({ who: 'me', k: 'btn_copy' }, { who: 'bot', k: 'st_copied' });
    } else if (act === 'open') {
      R.status = 'ownerpub'; R.log.push({ who: 'me', k: 'btn_open' }, { who: 'bot', k: 'st_ownerpub' });
    } else if (act === 'approve') {
      R.status = 'approved'; R.log.push({ who: 'me', k: 'btn_approve' }, { who: 'bot', k: 'st_approved' });
    } else if (act === 'edit') {
      R.status = 'editing';
    } else if (act === 'save') {
      var ta = $('waEdit');
      if (ta && ta.value.trim()) { R.edited = ta.value.trim(); }
      R.status = 'approved'; R.log.push({ who: 'me', k: 'btn_save' }, { who: 'bot', k: 'st_approved' });
    } else if (act === 'escalate') {
      R.status = 'escalated'; R.log.push({ who: 'me', k: 'btn_escalate' }, { who: 'bot', k: 'st_escalated' });
    } else if (act === 'regen') {
      S.tone = TONES[(TONES.indexOf(S.tone) + 1) % TONES.length];
      R.edited = null;
      R.log.push({ who: 'me', k: 'btn_regen' }, { who: 'bot', k: 'regenTo', tone: S.tone });
      syncControls(); renderTester();
    } else if (act === 'tcopy') {
      if (S.tLast) { copyText(S.tLast.text); }
      return;
    }
    renderSim();
  }

  /* ---------- tester ---------- */
  function renderStars() {
    var b = document.querySelectorAll('[data-star]');
    for (var i = 0; i < b.length; i++) {
      var n = +b[i].getAttribute('data-star');
      b[i].classList.toggle('on', n <= S.tStars);
      b[i].setAttribute('aria-pressed', String(n === S.tStars));
      b[i].setAttribute('aria-label', n + '/5');
    }
  }
  function renderTester() {
    var out = $('tOut');
    if (!S.tLast) { out.innerHTML = '<p class="empty">' + esc(t('outEmpty')) + '</p>'; return; }
    var q = S.tLast;
    var g = genReply(q.text, q.stars, S.tone, q.biz || DEF_BIZ, q.name || t('defName'), 'generic');
    S.tLast.reply = g.text;
    var pos = q.stars >= 4;
    out.innerHTML = '<div class="g-card"><div class="g-head"><span class="av av2">' + esc((q.name || t('defName')).charAt(0)) + '</span><div class="who"><b dir="auto">' + esc(q.name || t('defName')) + '</b><small>' + esc(t('justNow')) + '</small></div></div>' +
      '<div class="g-rate">' + starsHtml(q.stars) + '</div><p class="g-text" dir="auto">' + esc(q.text) + '</p>' +
      '<div class="g-owner"><div class="g-owner-h"><b dir="auto">' + esc(q.biz || DEF_BIZ) + '</b> · ' + esc(t('ownerResp')) + '</div><p dir="auto">' + esc(g.text) + '</p></div>' +
      '<div class="g-meta"><span class="badge ' + (pos ? 'ok' : 'wait') + '">' + esc(pos ? t('act_auto') : t('act_wa')) + '</span>' +
      '<span class="tag">' + esc(t('detected')) + ': ' + esc(LANG_NAMES[g.lang]) + '</span>' +
      '<span class="tag">' + esc(t('topicLbl')) + ': ' + esc(t('tp_' + (g.topic && g.bucket !== 'pos' ? g.topic : 'none'))) + '</span></div></div>' +
      '<div class="out-actions"><button type="button" class="btn btn-ghost" data-act="tcopy">' + esc(t('btn_copy')) + '</button></div>';
    S.tLast.text = q.text;
  }
  function generate() {
    var txt = $('tText').value.trim();
    if (!txt) { $('tErr').textContent = t('errEmpty'); return; }
    $('tErr').textContent = '';
    S.tLast = { text: txt, stars: S.tStars, biz: $('tBiz').value.trim(), name: $('tName').value.trim() };
    renderTester();
    var g = genReply(S.tLast.text, S.tLast.stars, S.tone, S.tLast.biz || DEF_BIZ, S.tLast.name || t('defName'), 'generic');
    S.tLast.text = txt; S.tLast.reply = g.text;
  }

  /* ---------- calculator ---------- */
  function calc() {
    var m = +$('cM').value, b = +$('cB').value, mi = +$('cT').value;
    $('vM').textContent = m; $('vB').textContent = b; $('vT').textContent = mi;
    var hrs = m * mi / 60, bh = b * mi / 60;
    $('oH').textContent = (Math.round(hrs * 10) / 10) + ' ' + t('hUnit');
    $('oBH').textContent = (Math.round(bh * 10) / 10) + ' ' + t('hUnit');
    var total = m * 6, cur = Math.max(0, Math.round((total - Math.min(b, total)) / total * 100));
    $('oR').textContent = cur + '% → 100%';
    var rec = m > 60 ? 'multi' : (m >= 12 ? 'auto' : 'cop');
    var price = { cop: 69, auto: 149, multi: 349 }[rec];
    $('oRec').textContent = t('p_' + rec) + ' · ₪' + price + ' ' + t('perMonth');
    $('oAdd').textContent = b >= 15 ? t('recAddon') : '';
    var cards = document.querySelectorAll('.plan[data-plan]');
    for (var i = 0; i < cards.length; i++) {
      var p = cards[i].getAttribute('data-plan');
      cards[i].classList.toggle('rec', p === rec || (p === 'addon' && b >= 15));
    }
  }

  /* ---------- pricing ---------- */
  function renderPlans() {
    var plans = [['cop', 69, false], ['auto', 149, true], ['multi', 349, false], ['addon', 149, false]];
    var h = '';
    for (var i = 0; i < plans.length; i++) {
      var p = plans[i][0], name = t('p_' + p), isAdd = p === 'addon';
      var msg = fill(t('waPlan'), { p: name });
      h += '<article class="plan' + (plans[i][2] ? ' pop' : '') + (isAdd ? ' addon' : '') + '" data-plan="' + p + '">' +
        (plans[i][2] ? '<span class="ptag">' + esc(t('popular')) + '</span>' : '') + (isAdd ? '<span class="ptag">' + esc(t('addonTag')) + '</span>' : '') +
        '<h3>' + esc(name) + '</h3><div class="price"><b>₪' + plans[i][1] + '</b><span>' + esc(isAdd ? t('oneTime') : t('perMonth')) + '</span></div>' +
        '<span class="final">' + esc(t('final')) + '</span>';
      if (isAdd) { h += '<p>' + esc(t('d_addon')) + '</p>'; } else {
        var f = t('f_' + p);
        h += '<ul>';
        for (var j = 0; j < f.length; j++) { h += '<li>' + esc(f[j]) + '</li>'; }
        h += '</ul>';
      }
      h += '<a class="btn ' + (plans[i][2] ? 'btn-primary' : 'btn-wa') + '" target="_blank" rel="noopener noreferrer" href="' + WA + '?text=' + encodeURIComponent(msg) + '">' + esc(t('planCta')) + '</a></article>';
    }
    $('planGrid').innerHTML = h;
  }

  /* ---------- i18n ---------- */
  function setLang(l) {
    if (!T[l]) { l = 'he'; }
    S.lang = l;
    document.documentElement.lang = l;
    document.documentElement.dir = DIRS[l];
    document.title = t('docTitle');
    var els = document.querySelectorAll('[data-i]'), i;
    for (i = 0; i < els.length; i++) { els[i].textContent = t(els[i].getAttribute('data-i')); }
    els = document.querySelectorAll('[data-ih]');
    for (i = 0; i < els.length; i++) { els[i].innerHTML = t(els[i].getAttribute('data-ih')); }
    els = document.querySelectorAll('[data-ph]');
    for (i = 0; i < els.length; i++) { els[i].setAttribute('placeholder', t(els[i].getAttribute('data-ph'))); }
    els = document.querySelectorAll('.js-wa');
    for (i = 0; i < els.length; i++) { els[i].setAttribute('href', WA + '?text=' + encodeURIComponent(t('waMsg'))); }
    try { localStorage.setItem('cx-rr-lang', l); } catch (e) { /* ignore */ }
    syncControls(); renderSim(); renderTester(); renderPlans(); calc();
  }

  function init() {
    document.addEventListener('click', function (ev) {
      var el = ev.target.closest ? ev.target.closest('[data-lang],[data-vert],[data-mode],[data-tone],[data-rv],[data-act],[data-star],[data-q],#resetBtn,#tGen') : null;
      if (!el) { return; }
      if (el.hasAttribute('data-lang')) { setLang(el.getAttribute('data-lang')); }
      else if (el.hasAttribute('data-vert')) { S.vert = el.getAttribute('data-vert'); S.sel = 0; syncControls(); renderSim(); }
      else if (el.hasAttribute('data-mode')) { S.mode = el.getAttribute('data-mode'); S.rev = {}; syncControls(); renderSim(); }
      else if (el.hasAttribute('data-tone')) { S.tone = el.getAttribute('data-tone'); syncControls(); renderSim(); renderTester(); }
      else if (el.hasAttribute('data-rv')) { S.sel = +el.getAttribute('data-rv'); renderSim(); }
      else if (el.hasAttribute('data-act')) { doAction(el.getAttribute('data-act')); }
      else if (el.hasAttribute('data-star')) { S.tStars = +el.getAttribute('data-star'); renderStars(); }
      else if (el.hasAttribute('data-q')) {
        var q = QUICK[+el.getAttribute('data-q')];
        S.tStars = q[0]; $('tName').value = q[1]; $('tText').value = q[2];
        renderStars(); generate();
      }
      else if (el.id === 'resetBtn') { S.rev = {}; S.sel = 0; renderSim(); }
      else if (el.id === 'tGen') { generate(); }
    });
    ['cM', 'cB', 'cT'].forEach(function (id) { $(id).addEventListener('input', calc); });
    var l = 'he';
    try {
      var qp = new URLSearchParams(location.search).get('lang');
      l = (qp && T[qp]) ? qp : (localStorage.getItem('cx-rr-lang') || 'he');
    } catch (e) { l = 'he'; }
    renderStars();
    setLang(l);
  }

  if (document.readyState === 'loading') { document.addEventListener('DOMContentLoaded', init); } else { init(); }
})();

// Preset seed data (DEMO_API.md section 3.1). Fictional businesses only. Prices are final, ILS, VAT-exempt by default.
const L = (he, en) => ({ he, en });
const URGENCY = (opts) => ({ id: "urgency", type: "enum", label: L("דחיפות", "Urgency"), default: "standard",
  options: opts.map(([v, he, en]) => ({ value: v, label: L(he, en) })) });
const DISTANCE = { id: "distance_km", type: "number", label: L("מרחק (ק״מ)", "Distance (km)"), unit: L("ק״מ", "km"), min: 0, max: 300, step: 1, default: 10 };
const CONDITION_FIELD = { id: "condition", scope: "line", type: "enum", label: L("מצב", "Condition"), default: "standard",
  options: [["light", "קל", "Light"], ["standard", "רגיל", "Standard"], ["moderate", "בינוני", "Moderate"], ["heavy", "קשה", "Heavy"]].map(([v, he, en]) => ({ value: v, label: L(he, en) })) };
const HOURS_TRADE = { sun: [{ open: "08:00", close: "18:00" }], mon: [{ open: "08:00", close: "18:00" }], tue: [{ open: "08:00", close: "18:00" }],
  wed: [{ open: "08:00", close: "18:00" }], thu: [{ open: "08:00", close: "18:00" }], fri: [{ open: "08:00", close: "12:00" }], sat: [] };
const HOURS_CLINIC = { sun: [{ open: "09:00", close: "17:00" }], mon: [{ open: "09:00", close: "17:00" }], tue: [{ open: "09:00", close: "17:00" }],
  wed: [{ open: "09:00", close: "17:00" }], thu: [{ open: "09:00", close: "17:00" }], fri: [{ open: "09:00", close: "12:00" }], sat: [] };
const ALL_MODULES = { quote: true, reception: true, booking: true, missed_call: true };
const MC = (nameHe, nameEn) => ({
  in_hours: L("שלום! ראינו שהתקשרתם ל״" + nameHe + "״ ולא הספקנו לענות. הצוות בשיחה אחרת ויחזור אליכם בקרוב. אפשר גם להמשיך כאן:",
    "Hi! We saw you called “" + nameEn + "” and couldn't pick up. The team is on another call and will get back to you soon. You can also continue here:"),
  after_hours: L("שלום, ראינו שהתקשרתם ל״" + nameHe + "״. אנחנו סגורים כרגע ונחזור אליכם {next_open}. רוצים לקבוע תור עכשיו?",
    "Hi, we saw you called “" + nameEn + "”. We're closed right now and will call you back {next_open}. Want to book now?"),
});
const COMMON_MENU = [
  { id: "menu_quote", title: L("הצעת מחיר", "Get a quote"), action: "start_quote" },
  { id: "menu_book", title: L("קביעת תור", "Book a visit"), action: "start_booking" },
  { id: "menu_hours", title: L("שעות פתיחה", "Opening hours"), action: "hours" },
  { id: "menu_faq", title: L("שאלות נפוצות", "FAQ"), action: "faq" },
  { id: "menu_human", title: L("נציג", "Talk to a person"), action: "human" },
];

export const PRESETS = {
  moving: {
    id: "moving", name: L("הובלות", "Moving"), tagline: L("הצעת מחיר להובלה לפי תמונות", "Moving quotes from photos"), has_photos: true,
    business: {
      name: L("הובלות נוצה כחולה (דמו)", "Blue Feather Moving (demo)"), language: "he", brand_color: "#1D4ED8", vat_mode: "exempt", vat_rate: 0.18,
      modules: { ...ALL_MODULES }, minimum_charge: 1200,
      services: [
        { id: "move_room", name: L("הובלת חדר", "Room move"), pricing_model: "per_room", unit_label: L("חדרים", "rooms"), price: 650, min_quantity: 1, max_quantity: 12 },
        { id: "disassembly", name: L("פירוק והרכבה", "Disassembly & assembly"), pricing_model: "per_item", unit_label: L("פריטים", "items"), price: 80, max_quantity: 40 },
        { id: "heavy_item", name: L("פריט כבד (פסנתר/כספת)", "Heavy item (piano/safe)"), pricing_model: "per_item", unit_label: L("פריטים", "items"), price: 350, max_quantity: 5 },
        { id: "box_packing", name: L("אריזת ארגזים", "Box packing"), pricing_model: "per_unit", unit_label: L("ארגזים", "boxes"), price: 12, max_quantity: 300 },
      ],
      surcharges: [
        { id: "stairs_pickup", name: L("מדרגות באיסוף (ללא מעלית)", "Stairs at pickup (no elevator)"), type: "per_unit", amount: 40, input: "floor_from", free_units: 1, applies_when: { input: "elevator_from", op: "eq", value: false } },
        { id: "stairs_dropoff", name: L("מדרגות בפריקה (ללא מעלית)", "Stairs at drop-off (no elevator)"), type: "per_unit", amount: 40, input: "floor_to", free_units: 1, applies_when: { input: "elevator_to", op: "eq", value: false } },
        { id: "distance", name: L("מרחק", "Distance"), type: "per_unit", amount: 6, input: "distance_km", free_units: 10, cap: 600 },
        { id: "urgency_48h", name: L("דחוף (תוך 48 שעות)", "Urgent (within 48h)"), type: "percent", amount: 10, applies_when: { input: "urgency", op: "eq", value: "within_48h" } },
        { id: "urgency_same_day", name: L("באותו יום", "Same day"), type: "percent", amount: 25, applies_when: { input: "urgency", op: "eq", value: "same_day" } },
      ],
      extras: [{ id: "packing_materials", name: L("חומרי אריזה", "Packing materials"), price: 180, per: "job" }],
      auto_send: false,
      faq: [
        { question: "ביטוח", answer: "כל הובלה כוללת ביטוח תכולה בסיסי. (תשובת דמו)", keywords: ["ביטוח", "insurance", "insured"] },
        { question: "אריזה", answer: "אפשר להוסיף אריזה וחומרי אריזה בטופס ההצעה. (תשובת דמו)", keywords: ["אריזה", "ארגזים", "packing", "boxes"] },
      ],
      menu: COMMON_MENU, hours: HOURS_TRADE, slot_minutes: 60,
      appointment_services: [L("סיור הערכה", "Estimate visit")],
      missed_call_templates: MC("הובלות נוצה כחולה", "Blue Feather Moving"),
    },
    quote_inputs: { max_lines: 5, line_fields: [], job_fields: [
      { id: "floor_from", type: "integer", label: L("קומה באיסוף", "Pickup floor"), min: 0, max: 30, step: 1, default: 0 },
      { id: "elevator_from", type: "boolean", label: L("מעלית באיסוף", "Elevator at pickup"), default: true },
      { id: "floor_to", type: "integer", label: L("קומה בפריקה", "Drop-off floor"), min: 0, max: 30, step: 1, default: 0 },
      { id: "elevator_to", type: "boolean", label: L("מעלית בפריקה", "Elevator at drop-off"), default: true },
      DISTANCE,
      URGENCY([["standard", "רגיל", "Standard"], ["within_48h", "תוך 48 שעות", "Within 48h"], ["same_day", "היום", "Same day"]]),
      { id: "extras", type: "multi_enum", label: L("תוספות", "Extras"), default: [], options: [{ value: "packing_materials", label: L("חומרי אריזה", "Packing materials") }] },
    ] },
    bot_questions: [L("מאיזו עיר לאיזו עיר?", "From which city to which city?")],
  },
  cleaning: {
    id: "cleaning", name: L("ניקוי ריפודים", "Upholstery cleaning"), tagline: L("ספות, שטיחים ומזרנים", "Sofas, carpets and mattresses"), has_photos: true,
    business: {
      name: L("ענן נקי (דמו)", "Clean Cloud (demo)"), language: "he", brand_color: "#0F766E", vat_mode: "exempt", vat_rate: 0.18,
      modules: { ...ALL_MODULES }, minimum_charge: 390,
      services: [
        { id: "fabric_3_seat", name: L("ספה מבד, שלושה מושבים", "Fabric sofa, three seats"), pricing_model: "per_item", unit_label: L("יח׳", "items"), price_min: 390, price_max: 450, max_quantity: 10 },
        { id: "sofa_2_plus_3", name: L("מערכת 2+3 או ספה פינתית", "2+3 set or corner sofa"), pricing_model: "per_item", unit_label: L("יח׳", "items"), price_min: 520, price_max: 620, max_quantity: 5 },
        { id: "leather_sofa", name: L("ספה מעור", "Leather sofa"), pricing_model: "per_item", unit_label: L("יח׳", "items"), manual_review: true, max_quantity: 5 },
        { id: "tv_armchair", name: L("כורסת טלוויזיה", "TV armchair"), pricing_model: "per_item", unit_label: L("יח׳", "items"), price_min: 300, price_max: 350, max_quantity: 10 },
        { id: "dining_chair", name: L("כיסא אוכל מרופד", "Upholstered dining chair"), pricing_model: "per_item", unit_label: L("יח׳", "items"), price_min: 35, price_max: 50, max_quantity: 24 },
        { id: "double_mattress", name: L("מזרן זוגי, שני צדדים", "Double mattress, both sides"), pricing_model: "per_item", unit_label: L("יח׳", "items"), price_min: 320, price_max: 450, max_quantity: 6 },
        { id: "rug", name: L("שטיח", "Carpet / rug"), pricing_model: "per_item", unit_label: L("יח׳", "items"), manual_review: true, max_quantity: 10 },
      ],
      surcharges: [
        { id: "distance", name: L("מרחק", "Distance"), type: "per_unit", amount: 5, input: "distance_km", free_units: 15 },
        { id: "urgency_same_day", name: L("באותו יום", "Same day"), type: "percent", amount: 20, applies_when: { input: "urgency", op: "eq", value: "same_day" } },
      ],
      extras: [{ id: "stain_protection", name: L("הגנה נגד כתמים", "Stain protection"), price: 50, per: "line_quantity" }],
      auto_send: false,
      faq: [
        { question: "ייבוש", answer: "זמן ייבוש של 4–6 שעות בדרך כלל. (תשובת דמו)", keywords: ["ייבוש", "יבש", "dry", "drying"] },
        { question: "חומרים", answer: "אנחנו עובדים עם חומרים ידידותיים לילדים ולחיות. (תשובת דמו)", keywords: ["חומרים", "ילדים", "חיות", "safe", "kids", "pets"] },
      ],
      menu: COMMON_MENU, hours: HOURS_TRADE, slot_minutes: 60,
      appointment_services: [L("ניקוי בבית הלקוח", "On-site cleaning")],
      missed_call_templates: MC("ענן נקי", "Clean Cloud"),
    },
    quote_inputs: { max_lines: 5, line_fields: [CONDITION_FIELD], job_fields: [
      { ...DISTANCE, default: 10 },
      URGENCY([["standard", "רגיל", "Standard"], ["same_day", "היום", "Same day"]]),
      { id: "extras", type: "multi_enum", label: L("תוספות", "Extras"), default: [], options: [{ value: "stain_protection", label: L("הגנה נגד כתמים (ליחידה)", "Stain protection (per item)") }] },
    ] },
    bot_questions: [L("יש חיות מחמד בבית?", "Any pets at home?")],
  },
  gardening: {
    id: "gardening", name: L("גינון", "Gardening"), tagline: L("דשא, גדרות חיות וגיזום", "Lawns, hedges and pruning"), has_photos: true,
    business: {
      name: L("עלה ותלתן (דמו)", "Leaf & Clover (demo)"), language: "he", brand_color: "#15803D", vat_mode: "exempt", vat_rate: 0.18,
      modules: { ...ALL_MODULES }, minimum_charge: 350,
      services: [
        { id: "lawn", name: L("כיסוח דשא", "Lawn mowing"), pricing_model: "per_m2", unit_label: L("מ״ר", "m²"), price: 6, min_quantity: 20, max_quantity: 2000 },
        { id: "hedge", name: L("גיזום גדר חיה", "Hedge trimming"), pricing_model: "per_unit", unit_label: L("מטר", "meters"), price: 25, max_quantity: 300 },
        { id: "tree_pruning", name: L("גיזום עץ", "Tree pruning"), pricing_model: "per_item", unit_label: L("עצים", "trees"), price_min: 220, price_max: 380, max_quantity: 20 },
      ],
      surcharges: [
        { id: "narrow_access", name: L("גישה צרה / מדרגות", "Narrow access / stairs"), type: "fixed", amount: 80, applies_when: { input: "access", op: "in", value: ["narrow", "stairs"] } },
        { id: "distance", name: L("מרחק", "Distance"), type: "per_unit", amount: 5, input: "distance_km", free_units: 15 },
        { id: "urgency_48h", name: L("דחוף (תוך 48 שעות)", "Urgent (within 48h)"), type: "percent", amount: 10, applies_when: { input: "urgency", op: "eq", value: "within_48h" } },
      ],
      extras: [{ id: "green_waste_removal", name: L("פינוי גזם", "Green waste removal"), price: 250, per: "job" }],
      auto_send: false,
      faq: [{ question: "השקיה", answer: "אפשר להוסיף בדיקת מערכת השקיה בביקור. (תשובת דמו)", keywords: ["השקיה", "irrigation", "water"] }],
      menu: COMMON_MENU, hours: HOURS_TRADE, slot_minutes: 60,
      appointment_services: [L("ביקור בגינה", "Garden visit")],
      missed_call_templates: MC("עלה ותלתן", "Leaf & Clover"),
    },
    quote_inputs: { max_lines: 5, line_fields: [CONDITION_FIELD], job_fields: [
      { id: "access", type: "enum", label: L("גישה לגינה", "Garden access"), default: "easy", options: [["easy", "נוחה", "Easy"], ["narrow", "צרה", "Narrow"], ["stairs", "מדרגות", "Stairs"]].map(([v, he, en]) => ({ value: v, label: L(he, en) })) },
      { ...DISTANCE },
      URGENCY([["standard", "רגיל", "Standard"], ["within_48h", "תוך 48 שעות", "Within 48h"]]),
      { id: "extras", type: "multi_enum", label: L("תוספות", "Extras"), default: [], options: [{ value: "green_waste_removal", label: L("פינוי גזם", "Green waste removal") }] },
    ] },
    bot_questions: [L("יש ברז מים נגיש בגינה?", "Is there an accessible water tap?")],
  },
  painting: {
    id: "painting", name: L("צביעה ושיפוצים", "Painting"), tagline: L("קירות, תקרות ודלתות", "Walls, ceilings and doors"), has_photos: true,
    business: {
      name: L("צבעי השקיעה (דמו)", "Sunset Painters (demo)"), language: "he", brand_color: "#C2410C", vat_mode: "exempt", vat_rate: 0.18,
      modules: { ...ALL_MODULES }, minimum_charge: 900,
      services: [
        { id: "walls", name: L("צביעת קירות", "Wall painting"), pricing_model: "per_m2", unit_label: L("מ״ר", "m²"), price_min: 32, price_max: 48, min_quantity: 5, max_quantity: 1000 },
        { id: "ceiling", name: L("צביעת תקרה", "Ceiling painting"), pricing_model: "per_m2", unit_label: L("מ״ר", "m²"), price: 32, max_quantity: 500 },
        { id: "door", name: L("צביעת דלת", "Door painting"), pricing_model: "per_item", unit_label: L("דלתות", "doors"), price: 180, max_quantity: 20 },
      ],
      surcharges: [
        { id: "high_ceiling", name: L("תקרה גבוהה (מעל 3 מ׳)", "High ceiling (over 3 m)"), type: "percent", amount: 15, applies_when: { input: "ceiling_height", op: "eq", value: "high" } },
        { id: "urgency_48h", name: L("דחוף (תוך 48 שעות)", "Urgent (within 48h)"), type: "percent", amount: 10, applies_when: { input: "urgency", op: "eq", value: "within_48h" } },
      ],
      extras: [
        { id: "wall_prep", name: L("שפכטל והכנת קירות", "Wall prep & filler"), price: 300, per: "job" },
        { id: "furniture_move", name: L("הזזת רהיטים וכיסוי", "Furniture moving & covering"), price: 200, per: "job" },
      ],
      auto_send: false,
      faq: [{ question: "צבע", answer: "הצבע כלול במחיר, בגוון לבחירתכם. (תשובת דמו)", keywords: ["צבע", "גוון", "paint", "color", "colour"] }],
      menu: COMMON_MENU, hours: HOURS_TRADE, slot_minutes: 60,
      appointment_services: [L("מדידה בבית", "On-site measurement")],
      missed_call_templates: MC("צבעי השקיעה", "Sunset Painters"),
    },
    quote_inputs: { max_lines: 5, line_fields: [CONDITION_FIELD], job_fields: [
      { id: "ceiling_height", type: "enum", label: L("גובה תקרה", "Ceiling height"), default: "standard", options: [["standard", "רגיל", "Standard"], ["high", "גבוה (מעל 3 מ׳)", "High (over 3 m)"]].map(([v, he, en]) => ({ value: v, label: L(he, en) })) },
      URGENCY([["standard", "רגיל", "Standard"], ["within_48h", "תוך 48 שעות", "Within 48h"]]),
      { id: "extras", type: "multi_enum", label: L("תוספות", "Extras"), default: [], options: [
        { value: "wall_prep", label: L("שפכטל והכנה", "Wall prep") }, { value: "furniture_move", label: L("הזזת רהיטים", "Furniture moving") }] },
    ] },
    bot_questions: [L("האם הדירה מאוכלסת?", "Is the apartment occupied?")],
  },
  reception: {
    id: "reception", name: L("קבלה ותורים", "Reception & booking"), tagline: L("צ׳טבוט, תורים, תזכורות ושיחות שלא נענו", "Chatbot, bookings, reminders and missed calls"), has_photos: false,
    business: {
      name: L("מרפאת נווה (דמו)", "Neve Clinic (demo)"), language: "he", brand_color: "#7C3AED", vat_mode: "exempt", vat_rate: 0.18,
      modules: { quote: false, reception: true, booking: true, missed_call: true }, minimum_charge: 0,
      services: [], surcharges: [], extras: [], auto_send: false,
      faq: [
        { question: "חניה", answer: "יש חניה חינם מאחורי הבניין. (תשובת דמו)", keywords: ["חניה", "parking", "park"] },
        { question: "כתובת", answer: "רחוב הדמו 1, קומה 2. (כתובת דמו)", keywords: ["כתובת", "איפה", "address", "where"] },
        { question: "ביטול", answer: "אפשר לבטל או לשנות תור עד 24 שעות לפני. (תשובת דמו)", keywords: ["ביטול", "לבטל", "cancel"] },
      ],
      menu: [
        { id: "menu_book", title: L("קביעת תור", "Book an appointment"), action: "start_booking" },
        { id: "menu_hours", title: L("שעות פתיחה", "Opening hours"), action: "hours" },
        { id: "menu_faq", title: L("שאלות נפוצות", "FAQ"), action: "faq" },
        { id: "menu_human", title: L("נציג", "Talk to a person"), action: "human" },
      ],
      hours: HOURS_CLINIC, slot_minutes: 30,
      appointment_services: [L("פגישת ייעוץ", "Consultation"), L("טיפול המשך", "Follow-up")],
      missed_call_templates: MC("מרפאת נווה", "Neve Clinic"),
    },
    quote_inputs: null,
    bot_questions: [],
  },
};

export const PRESET_ORDER = ["moving", "cleaning", "gardening", "painting", "reception"];

// Generic quote form used by "create your business".
export const GENERIC_QUOTE_INPUTS = { max_lines: 5, line_fields: [], job_fields: [
  URGENCY([["standard", "רגיל", "Standard"], ["within_48h", "תוך 48 שעות", "Within 48h"]]),
] };
export function customDefaults() {
  return {
    name: L("העסק שלי (דמו)", "My business (demo)"), language: "he", brand_color: "#0E7490", vat_mode: "exempt", vat_rate: 0.18,
    modules: { ...ALL_MODULES }, minimum_charge: 0,
    services: [{ id: "service_1", name: L("שירות לדוגמה", "Sample service"), pricing_model: "per_unit", unit_label: L("יח׳", "units"), price: 200, max_quantity: 100 }],
    surcharges: [{ id: "urgency_48h", name: L("דחוף (תוך 48 שעות)", "Urgent (within 48h)"), type: "percent", amount: 10, applies_when: { input: "urgency", op: "eq", value: "within_48h" } }],
    extras: [], auto_send: false,
    faq: [], menu: COMMON_MENU, hours: HOURS_TRADE, slot_minutes: 60,
    appointment_services: [L("פגישה", "Appointment")],
    missed_call_templates: MC("העסק שלי", "My business"),
  };
}

(()=>{'use strict';
const DATA_KEY='clarvix-reception-v1';
const DEFAULT_FIRM='סטודיו נווה (דמו)';
const H={
 he:{title:'מרכז הפעילות של העסק',sub:'תיבת קבלה, שיחות, הקצאה והגדרות — נתוני הדגמה משותפים עם מסך הלקוח.',firm:DEFAULT_FIRM,inbox:'תיבת העסק',inboxSub:'WhatsApp, שיחות, פגישות ובקשות callback במקור אחיד.',settings:'הגדרות קבלה',settingsSub:'השינויים נשמרים מקומית בדפדפן בלבד.',search:'חיפוש לפי שם, טלפון או נושא',all:'כל המקורות',missed:'שיחה שלא נענתה',allStatus:'כל הסטטוסים',new:'חדש',progress:'בטיפול',done:'טופל',total:'כל הפניות',newLabel:'חדשות',calls:'שיחות שלא נענו',apps:'פגישות / callbacks',save:'שמירת הגדרות',reset:'איפוס',wa:'דמו WhatsApp',connect:'Connect',notice:'סביבת הדגמה: פעולות WhatsApp וטלפון אינן שולחות או מחייגות בפועל.',json:'ייצוא JSON',csv:'ייצוא CSV',cost:'מחשבון עלות WhatsApp',costSub:'הודעות Meta והטלפוניה מופרדות. התעריפים ניתנים לעריכה ואינם הצעת מחיר.',protection:'הגנת תפעול',protectionSub:'הדגמה זו אינה מחוברת ל-WhatsApp, Meta, CRM או ספק טלפוניה. חיבור אמיתי מתבצע רק דרך הרשאה מאובטחת ב-Clarvix Connect.',open:'פתיחת WhatsApp Connect →',footer:'Clarvix One · מרכז ניהול · הדגמה אינטראקטיבית · נתוני דמו מקומיים בלבד',desc:'מרכז ניהול להדגמת Clarvix One של Clarvix. סביבת דמו מקומית, בלי שליחת הודעות אמיתיות.',docTitle:'Clarvix One · מרכז ניהול | Clarvix',
  fields:{'שם העסק':'שם העסק','שעות פעילות':'שעות פעילות','הודעת missed-call':'הודעת missed-call','איש צוות 1':'איש צוות 1','איש צוות 2':'איש צוות 2','Utility':'Utility','Marketing':'Marketing','טלפוניה נפרדת ₪':'טלפוניה נפרדת ₪'},
  toggles:['אוטומציה פעילה','Human takeover','הסכמה ל-follow-up']},
 en:{title:'Business activity center',sub:'Reception inbox, calls, assignment and settings — demo data shared with the customer view.',firm:'Neve Studio (demo)',inbox:'Business inbox',inboxSub:'WhatsApp, calls, appointments and callback requests in one source.',settings:'Reception settings',settingsSub:'Changes are stored locally in this browser only.',search:'Search by name, phone or topic',all:'All sources',missed:'Missed call',allStatus:'All statuses',new:'New',progress:'In progress',done:'Done',total:'All inquiries',newLabel:'New',calls:'Missed calls',apps:'Appointments / callbacks',save:'Save settings',reset:'Reset',wa:'WhatsApp demo',connect:'Connect',notice:'Demo environment: WhatsApp and phone actions do not send or dial.',json:'Export JSON',csv:'Export CSV',cost:'WhatsApp cost calculator',costSub:'Meta messaging and telephony are separated. Rates are editable and are not a quote.',protection:'Operational protection',protectionSub:'This demo is not connected to WhatsApp, Meta, a CRM or telephony provider. A real connection requires secure authorization through Clarvix Connect.',open:'Open WhatsApp Connect →',footer:'Clarvix One · Administration · interactive sandbox · local demo data only',desc:'Admin center for the Clarvix One reception demo. Local demo environment; no real messages are sent.',docTitle:'Clarvix One · Admin center | Clarvix',
  fields:{'שם העסק':'Business name','שעות פעילות':'Business hours','הודעת missed-call':'Missed-call message','איש צוות 1':'Team member 1','איש צוות 2':'Team member 2','Utility':'Utility','Marketing':'Marketing','טלפוניה נפרדת ₪':'Separate telephony ₪'},
  toggles:['Automation active','Human takeover','Follow-up consent']}
};
function data(){try{return JSON.parse(localStorage.getItem(DATA_KEY)||'{}')}catch{return {}}}
function saveData(d){try{localStorage.setItem(DATA_KEY,JSON.stringify(d))}catch{}}
let lang=(new URLSearchParams(location.search).get('lang')||data().lang||document.documentElement.lang||'he');lang=lang==='en'?'en':'he';
const en=()=>lang==='en';
function firmShown(){const f=data().firm||DEFAULT_FIRM;return en()&&f===DEFAULT_FIRM?'Neve Studio (demo)':f}
function text(sel,v){const e=document.querySelector(sel);if(e)e.textContent=v}
function apply(){
 const l=H[lang];
 document.documentElement.lang=lang;document.documentElement.dir=en()?'ltr':'rtl';
 document.title=l.docTitle;const md=document.querySelector('meta[name="description"]');if(md)md.content=l.desc;
 text('#langBtn',en()?'עב':'EN');
 text('h1',l.title);text('.admin-head>div>p:last-child',l.sub);text('#adminBusiness',firmShown());
 const cards=document.querySelectorAll('.admin-card');
 if(cards[0]){text('.admin-grid .admin-card:nth-child(1) h2',l.inbox);text('.admin-grid .admin-card:nth-child(1)>p',l.inboxSub)}
 if(cards[1]){text('.admin-grid .admin-card:nth-child(2) h2',l.settings);text('.admin-grid .admin-card:nth-child(2)>p',l.settingsSub)}
 if(cards[2]){text('.admin-grid .admin-card:nth-child(3) h2',l.cost);text('.admin-grid .admin-card:nth-child(3)>p',l.costSub)}
 if(cards[3]){text('.admin-grid .admin-card:nth-child(4) h2',l.protection);text('.admin-grid .admin-card:nth-child(4)>p',l.protectionSub);text('.admin-grid .admin-card:nth-child(4) a',l.open)}
 text('#resetDemo',l.reset);text('.admin-nav a',l.wa);text('.admin-nav a[href^="https://connect"]',l.connect);
 text('#exportJson',l.json);text('#exportCsv',l.csv);text('#save',l.save);text('.notice',l.notice);
 text('.clarvix-footer span',l.footer);
 const st=document.querySelectorAll('.stat');
 if(st.length===4){st[0].lastChild.textContent=l.total;st[1].lastChild.textContent=l.newLabel;st[2].lastChild.textContent=l.calls;st[3].lastChild.textContent=l.apps}
 const q=document.querySelector('#search');if(q)q.placeholder=l.search;
 const so=document.querySelector('#source');if(so){so.options[0].text=l.all;so.options[2].text=l.missed}
 const ss=document.querySelector('#status');if(ss){ss.options[0].text=l.allStatus;ss.options[1].text=l.new;ss.options[2].text=l.progress;ss.options[3].text=l.done}
 document.querySelectorAll('.field').forEach(e=>{const v=e.childNodes[0];if(v&&v.nodeType===3){const he=Object.keys(H.he.fields).find(k=>k===v.textContent.trim()||Object.values(H.en.fields).includes(v.textContent.trim())&&H.en.fields[k]===v.textContent.trim());if(he)v.textContent=l.fields[he]}});
 document.querySelectorAll('.toggle span').forEach((e,i)=>{if(l.toggles[i])e.textContent=l.toggles[i]});
 const firm=document.querySelector('#firm');if(firm&&en()&&firm.value===DEFAULT_FIRM)firm.value='Neve Studio (demo)';
 if(window.render)window.render();
 translateDyn();
}
document.querySelector('#langBtn')?.addEventListener('click',()=>{lang=en()?'he':'en';const d=data();d.lang=lang;saveData(d);location.reload()});
const DYN_EN={'בטיפול':'In progress','טופל':'Done','חדש':'New','WhatsApp מדומה':'Simulated WhatsApp','טלפון מדומה':'Simulated phone','₪ לתבנית':'₪ per template','מקורות רשמיים:':'Official sources:','נועה ישראלי · דוגמה':'Noa Israeli · sample','קביעת תור':'Appointment booking','יומן התורים':'Appointment calendar','תור לשירות · נתוני דמו בלבד':'Service appointment · demo data only','תזכורת תישלח יום לפני':'a reminder will be sent the day before','שיחה שלא נענתה · follow-up מדומה':'Missed call · simulated follow-up','אין פניות התואמות לסינון.':'No inquiries match the filters.','נועה (צוות הקבלה)':'Noa (reception team)','איתי (צוות השירות)':'Itai (service team)','א׳–ה׳':'Sun–Thu','שלום {name}, ראינו שניסיתם להשיג אותנו. אפשר לכתוב כאן ונחזור אליכם בהקדם.':'Hello {name}, we saw you tried to reach us. You can write here and we will get back to you soon.'};
function translateDyn(){if(!en())return;const w=document.createTreeWalker(document.body,NodeFilter.SHOW_TEXT);let n;const ks=Object.keys(DYN_EN).sort((a,b)=>b.length-a.length);while(n=w.nextNode()){if(n.parentElement&&/^(SCRIPT|STYLE|TEXTAREA)$/.test(n.parentElement.tagName)&&n.parentElement.id!=='missed')continue;let v=n.nodeValue;for(const k of ks)if(v.includes(k))v=v.split(k).join(DYN_EN[k]);if(v!==n.nodeValue)n.nodeValue=v}
 for(const id of ['hours','missed']){const e=document.getElementById(id);if(e){let v=e.value;for(const k of ks)if(v.includes(k))v=v.split(k).join(DYN_EN[k]);e.value=v}}}
let dynT=null;new MutationObserver(()=>{if(!en())return;clearTimeout(dynT);dynT=setTimeout(translateDyn,30)}).observe(document.body,{childList:true,subtree:true});
apply();
window.addEventListener('storage',e=>{if(e.key===DATA_KEY){const q=data().lang;if(q==='en'||q==='he')lang=q;apply()}});
})();

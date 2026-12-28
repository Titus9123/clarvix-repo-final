'use strict';

const fs = require('fs');
const path = require('path');
const { execSync } = require('child_process');
const { JSDOM } = require('jsdom');

const root = path.resolve(__dirname, '..');
const errors = [];
function fail(msg) { errors.push(msg); }
function assert(cond, msg) { if (!cond) fail(msg); }

function walk(dir, out = []) {
  for (const name of fs.readdirSync(dir)) {
    if (name === 'node_modules' || name === '.git') continue;
    const p = path.join(dir, name);
    const st = fs.statSync(p);
    if (st.isDirectory()) walk(p, out);
    else out.push(p);
  }
  return out;
}

const jsFiles = walk(root).filter(p => p.endsWith('.js') && !p.includes(`${path.sep}node_modules${path.sep}`));
for (const file of jsFiles) {
  try { execSync(`node --check ${JSON.stringify(file)}`, { stdio: 'pipe' }); }
  catch (err) { fail(`node --check failed for ${path.relative(root, file)}: ${err.stderr || err.message}`); }
}

function jsonLdBlocks(html) {
  const blocks = [];
  const re = /<script type="application\/ld\+json">([\s\S]*?)<\/script>/g;
  let m;
  while ((m = re.exec(html))) {
    try { blocks.push(JSON.parse(m[1])); }
    catch (err) { fail('Invalid JSON-LD: ' + err.message); }
  }
  return blocks;
}

const indexHtml = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
const indexLd = jsonLdBlocks(indexHtml);
assert(indexLd.length === 1, 'index.html should have one JSON-LD graph');
const graph = (indexLd[0] && indexLd[0]['@graph']) || [];
const types = graph.map(node => node['@type']);
assert(types.includes('Organization'), 'missing Organization');
assert(types.includes('WebSite'), 'missing WebSite');
assert(types.includes('ItemList'), 'missing ItemList');
const list = graph.find(node => node['@type'] === 'ItemList');
assert(list && list.numberOfItems === 6, 'ItemList should contain 6 catalog products');
assert(list && list.itemListElement.length === 6, 'ItemList element count');
assert(list && list.itemListElement.some(e => (e.item && e.item.name === 'Clarvix One') || e.name === 'Clarvix One'), 'ItemList should name Clarvix One');
assert(!/SmartQuote|Smart Reception/.test(indexHtml), 'catalog must not show the old product names');
assert(indexHtml.includes('hreflang="he" href="https://clarvix.net/"'), 'index.html hreflang he');
assert(indexHtml.includes('hreflang="en" href="https://clarvix.net/en"'), 'index.html hreflang en');
assert(indexHtml.includes('hreflang="es" href="https://clarvix.net/es"'), 'index.html hreflang es');
assert(!indexHtml.includes('?lang=en'), 'index.html must not use ?lang=en alternates');

const smartHtml = fs.readFileSync(path.join(root, 'demos/smartquote/index.html'), 'utf8');
jsonLdBlocks(smartHtml);
assert(smartHtml.includes('https://clarvix.net/demos/smartquote/'), 'SmartQuote canonical host');
assert(smartHtml.includes('id="botqa"') || smartHtml.includes('href="#botqa"'), 'SmartQuote bot Q&A anchor');
assert(fs.readFileSync(path.join(root, 'demos/smartquote/smartquote-demo.js'), 'utf8').includes('UTM_KEYS'), 'UTM preservation keys');

for (const rel of [
  'demos/smartquote/index.html',
  'demos/smartquote/classic/index.html',
  'demos/reviewreply/index.html',
  'demos/whatsapp/index.html',
  'demos/crm/index.html',
  'demos/documents/index.html',
  'demos/lead-bot/index.html',
  'demos/connect/index.html',
  'index.html'
]) {
  const html = fs.readFileSync(path.join(root, rel), 'utf8');
  assert(/<title>[^<]+<\/title>/.test(html), rel + ' missing title');
  assert(/<meta name="description" content="[^"]+"/.test(html), rel + ' missing description');
  assert(/<link rel="canonical" href="https:\/\/clarvix\.net\/[^"]*"/.test(html), rel + ' missing canonical');
  assert(/property="og:title"/.test(html), rel + ' missing og:title');
  assert(/property="og:url"/.test(html), rel + ' missing og:url');
  assert(/property="og:description"/.test(html), rel + ' missing og:description');
}

assert(!fs.existsSync(path.join(root, 'demos/adtech')), 'adtech demo should not exist');
for (const rel of ['index.html', 'sitemap.xml', 'llms.txt']) {
  const text = fs.readFileSync(path.join(root, rel), 'utf8');
  assert(!text.includes('/demos/adtech'), rel + ' must not link /demos/adtech');
}

const robots = fs.readFileSync(path.join(root, 'robots.txt'), 'utf8');
assert(robots.includes('Sitemap: https://clarvix.net/sitemap.xml'), 'robots.txt sitemap');

const sitemap = fs.readFileSync(path.join(root, 'sitemap.xml'), 'utf8');
assert(sitemap.includes('<loc>https://clarvix.net/</loc>'), 'sitemap home');
for (const loc of [
  '/one',
  '/en',
  '/es',
  '/en/one',
  '/es/one',
  '/reviews',
  '/en/reviews',
  '/es/reviews',
  '/demos/smartquote/',
  '/demos/reviewreply/',
  '/demos/crm/',
  '/demos/connect/',
  '/blog/',
  '/revenue-leak-scan-israel/',
  '/adtech-ai'
]) {
  assert(sitemap.includes('https://clarvix.net' + loc), 'sitemap missing ' + loc);
}
assert(!sitemap.includes('https://clarvix.net/?lang=en'), 'sitemap must not use ?lang=en home alternate');
assert(!sitemap.includes('https://clarvix.net/he.html'), 'sitemap must not list legacy /he.html');
assert(!sitemap.includes('https://clarvix.net/es.html'), 'sitemap must not list legacy /es.html');
assert(sitemap.includes('hreflang="es" href="https://clarvix.net/es"'), 'sitemap home needs es hreflang');

// /demos/live/ and /demos/whatsapp/ are redirected to /one, so they must not be listed in the sitemap
assert(!sitemap.includes('https://clarvix.net/demos/live/') && !sitemap.includes('https://clarvix.net/demos/whatsapp/'), 'sitemap must not list the redirected demo URLs');
const redirectLines = fs.readFileSync(path.join(root, '_redirects'), 'utf8')
  .split('\n')
  .map(line => line.trim())
  .filter(line => line && !line.startsWith('#'));
const expectedRedirects = {
  '/budgetreset': 'https://freeutilitylab.com/budgetreset/',
  '/budgetreset/': 'https://freeutilitylab.com/budgetreset/',
  '/asset-lab': 'https://freeutilitylab.com/tools/',
  '/asset-lab/': 'https://freeutilitylab.com/tools/',
  '/aistackcost': 'https://freeutilitylab.com/aistackcost/',
  '/aistackcost/': 'https://freeutilitylab.com/aistackcost/',
  '/habitgrid': 'https://freeutilitylab.com/habitgrid/',
  '/habitgrid/': 'https://freeutilitylab.com/habitgrid/',
  '/movebudget': 'https://freeutilitylab.com/movebudget/',
  '/movebudget/': 'https://freeutilitylab.com/movebudget/',
  '/mealplansheet': 'https://freeutilitylab.com/mealplansheet/',
  '/mealplansheet/': 'https://freeutilitylab.com/mealplansheet/',
  // Privacy short links (round 2): /privacy and /privacy/ -> Hebrew policy, /en/privacy -> English policy
  '/privacy': '/privacy-policy-he.html',
  '/privacy/': '/privacy-policy-he.html',
  '/en/privacy': '/privacy-policy.html',
  // Legacy language HTML -> clean canonical URLs
  '/he.html': '/',
  '/es.html': '/es',
  // Internal tooling files mentioning "Law Firms" -> home (round 4; Pages _redirects has no 404 rewrites)
  '/template.html': '/',
  '/template': '/',
  '/texts.json': '/',
  '/i18n.js': '/',
  '/extract_dict.js': '/',
  '/inject_he.js': '/',
  '/reconstruct_template.js': '/',
  // Clarvix One architecture (v2): old demo URLs -> /one, old showroom path -> home. Exact paths only.
  '/demos': '/one',
  '/demos/': '/one',
  '/demos/live': '/one',
  '/demos/live/': '/one',
  '/demos/whatsapp': '/one',
  '/demos/whatsapp/': '/one',
  '/showroom': '/',
  '/showroom/': '/',
  '/adtech-control-tower': '/adtech-ai',
  '/adtech-control-tower/': '/adtech-ai',
  '/demos/adtech': '/adtech-ai',
  '/demos/adtech/': '/adtech-ai',
  '/adwatch': '/adtech-ai',
  '/adwatch/': '/adtech-ai',
  '/en/adwatch': '/adtech-ai',
  '/es/adwatch': '/adtech-ai-es',
  '/he/adwatch': '/adtech-ai-he',
  // Removed demos (nested paths handled by middleware)
  '/demos/lead-bot': '/one',
  '/demos/lead-bot/': '/one',
  '/demos/documents': '/',
  '/demos/documents/': '/'
};
assert(redirectLines.length === Object.keys(expectedRedirects).length, 'unexpected _redirects rule count');
for (const line of redirectLines) {
  const parts = line.split(/\s+/);
  assert(parts.length === 3, 'bad redirect line: ' + line);
  assert(parts[2] === '301', 'redirect should be 301: ' + line);
  assert(!parts[0].includes('*'), 'redirect must not wildcard nested pages: ' + line);
  assert(expectedRedirects[parts[0]] === parts[1], 'unexpected redirect target: ' + line);
}

const headers = fs.readFileSync(path.join(root, '_headers'), 'utf8');
assert(headers.trim().startsWith('/*') || headers.includes('\n/*'), '_headers scope');
for (const token of [
  'Strict-Transport-Security:',
  'X-Content-Type-Options: nosniff',
  'Referrer-Policy:',
  'Permissions-Policy:',
  'X-Frame-Options: DENY',
  'Content-Security-Policy:',
  'https://api.clarvix.net',
  'form-action',
  'connect-src',
  'https://www.googletagmanager.com',
  'https://www.google-analytics.com',
  'https://connect.facebook.net',
  'https://static.cloudflareinsights.com',
  'https://cloudflareinsights.com',
  "'unsafe-inline'"
]) {
  assert(headers.includes(token), '_headers missing ' + token);
}
const csp = headers.split('\n').find(line => line.includes('Content-Security-Policy:'));
assert(csp && !csp.includes('\n'), 'CSP must be a single header line');
assert(!headers.includes('https://n8n.clarvix.net'), '_headers must not depend on n8n');
// AdWatch landings: path-scoped CSP must detach the site-wide policy and exclude Meta/Google tracking domains.
for (const p of ['/adtech-ai', '/adtech-ai.html', '/adtech-ai-es', '/adtech-ai-es.html', '/adtech-ai-he', '/adtech-ai-he.html', '/adtech-ai-ar', '/adtech-ai-ar.html']) {
  const re = new RegExp('\\n' + p.replace(/[.\/]/g, '\\$&') + '\\n  ! Content-Security-Policy\\n  Content-Security-Policy:([^\\n]*)');
  const m = headers.match(re);
  assert(m, '_headers missing path-scoped CSP for ' + p);
  for (const bad of ['googletagmanager.com', 'google-analytics.com', 'connect.facebook.net', 'facebook.com', 'doubleclick.net']) {
    assert(!m[1].includes(bad), p + ' CSP must not allow ' + bad);
  }
  assert(/connect-src[^;]*https:\/\/api\.clarvix\.net/.test(m[1]), p + ' CSP connect-src must allow the public API');
}
for (const f of ['adtech-ai.html', 'adtech-ai-es.html', 'adtech-ai-he.html', 'adtech-ai-ar.html', 'adwatch-lead.js']) {
  const text = fs.readFileSync(path.join(root, f), 'utf8');
  assert(!/googletagmanager|google-analytics|connect\.facebook\.net|\bgtag\s*\(|\bfbq\s*\(|GTM-[A-Z0-9]+/.test(text), f + ' must not load Meta/Google tracking');
}
assert(/form-action[^;]*https:\/\/api\.clarvix\.net/.test(csp), 'CSP form-action must use the public API');
assert(/connect-src[^;]*https:\/\/api\.clarvix\.net/.test(csp), 'CSP connect-src must use the public API');

const banned = [];
const scanText = walk(path.join(root, 'demos')).concat([
  path.join(root, 'index.html'),
  path.join(root, 'one.html'),
  path.join(root, 'en/one.html'),
  path.join(root, 'one.js'),
  path.join(root, 'llms.txt'),
  path.join(root, 'catalog.js')
]).filter(p => /\.(html|js|css|md|txt)$/.test(p));
for (const file of scanText) {
  const text = fs.readFileSync(file, 'utf8');
  if (/שורא|shura/i.test(text)) banned.push(path.relative(root, file));
}
assert(banned.length === 0, 'forbidden brand string in ' + banned.join(', '));
assert(!/CCTV|מצלמ(?:ת|ות)?\s*אבטחה|security camera/i.test(indexHtml), 'catalog must not mention cameras');
assert(!/CCTV|security camera|מצלמ/i.test(smartHtml), 'SmartQuote must not mention cameras');

const catalogDom = new JSDOM(indexHtml, {
  url: 'https://clarvix.net/',
  runScripts: 'dangerously',
  pretendToBeVisual: true
});
catalogDom.window.eval(fs.readFileSync(path.join(root, 'catalog.js'), 'utf8'));
const catalogDoc = catalogDom.window.document;
assert(catalogDoc.documentElement.lang === 'he', 'catalog defaults to Hebrew');
assert(catalogDoc.documentElement.dir === 'rtl', 'catalog defaults to RTL');
const wanted = [
  '/one',
  '/reviews',
  '/demos/crm/',
  '/adtech-ai',
  '/demos/connect/',
  'https://freeutilitylab.com/',
  '/blog/',
  'https://wa.me/972534377718'
];
const hrefs = [...catalogDoc.querySelectorAll('a')].map(a => a.getAttribute('href'));
for (const href of wanted) assert(hrefs.includes(href), 'catalog missing link ' + href);
for (const href of wanted.filter(item => item.startsWith('/'))) {
  // Pages serves one.html at /one (clean URL), so a link without a trailing slash may point at <name>.html
  const file = href.endsWith('/') ? path.join(root, href, 'index.html') : path.join(root, href);
  assert(fs.existsSync(file) || (!href.endsWith('/') && fs.existsSync(file + '.html')), 'missing target for ' + href);
}
assert(!hrefs.includes('/demos/adtech/') && !hrefs.includes('/demos/adtech'), 'no adtech demo link');
const form = catalogDoc.querySelector('.clarvix-public-scan-form');
assert(form && form.action === 'https://api.clarvix.net/adtech/public/intake', 'scan form action');
let captured = null;
catalogDom.window.fetch = async (url, options = {}) => {
  captured = { url: String(url), options };
  return { ok: true, status: 202, json: async () => ({ ok: true, scan_id: 'test-scan-id', status_url: '/adtech/public/status/test-scan-id', report_url: '/adtech/public/report/test-scan-id?token=test-token' }), text: async () => '' };
};
form.elements.name.value = 'בדיקה';
form.elements.website.value = 'https://example.com';
form.elements.email.value = 'scan@example.com';
form.elements.company.value = '';
form.dispatchEvent(new catalogDom.window.Event('submit', { bubbles: true, cancelable: true }));

function boot(relHtml, relJs) {
  const html = fs.readFileSync(path.join(root, relHtml), 'utf8');
  const dom = new JSDOM(html, { url: 'https://clarvix.net/' + relHtml, runScripts: 'outside-only', pretendToBeVisual: true });
  const errorsHere = [];
  dom.window.addEventListener('error', event => errorsHere.push(String(event.error || event.message)));
  try {
    dom.window.eval(fs.readFileSync(path.join(root, relJs), 'utf8'));
  } catch (err) {
    errorsHere.push(err.stack || err.message);
  }
  return { dom, errorsHere };
}

const lead = boot('demos/lead-bot/index.html', 'demos/lead-bot/app.js');
const leadDoc = lead.dom.window.document;
const quick = leadDoc.querySelectorAll('#quick button');
assert(quick.length >= 3, 'lead bot quick replies');
quick[0].click();
assert(leadDoc.getElementById('score').textContent !== '0', 'lead score should move');
assert(leadDoc.getElementById('active-lead'), 'lead card should appear');
const prompts = leadDoc.querySelectorAll('.q-prompt');
prompts[1].value = 'איך לפנות אל איש הקשר?';
prompts[1].dispatchEvent(new lead.dom.window.Event('input', { bubbles: true }));
const current = [...leadDoc.querySelectorAll('.bubble.bot .msg')].pop();
assert(current && current.textContent === 'איך לפנות אל איש הקשר?', 'editing the live question should update the chat');
leadDoc.getElementById('input').value = 'נועה לדוגמה';
leadDoc.getElementById('composer').dispatchEvent(new lead.dom.window.Event('submit', { bubbles: true, cancelable: true }));
assert(leadDoc.getElementById('active-lead').textContent.includes('נועה'), 'free text should land on the lead card');
assert(lead.errorsHere.length === 0, 'lead bot errors ' + lead.errorsHere.join(' | '));

const docs = boot('demos/documents/index.html', 'demos/documents/app.js');
const docsDoc = docs.dom.window.document;
assert(docsDoc.getElementById('sample').options.length === 3, 'three sample invoices');
docsDoc.getElementById('extract').click();
assert(docsDoc.getElementById('field-supplier'), 'sample extraction fields');
const sampleFile = new docs.dom.window.File([
  'ספק: דמו מקומי\nמספר חשבונית: INV-77\nתאריך: 2026-12-01\nלפני מע״מ: 100\nמע״מ: 18\nסה״כ: 118\nתיאור: ייעוץ\n'
], 'invoice.txt', { type: 'text/plain' });

const connect = boot('demos/connect/index.html', 'demos/connect/connect.js');
const connectDoc = connect.dom.window.document;
assert(connectDoc.querySelectorAll('[data-channel]').length === 6, 'six connect channels');
const firstBtn = connectDoc.querySelector('.connect');
firstBtn.click();
assert(connectDoc.querySelector('.health').getAttribute('data-state') === 'on', 'connect toggles on');
firstBtn.click();
assert(connectDoc.querySelector('.health').getAttribute('data-state') === 'off', 'connect toggles off');
connectDoc.querySelector('[data-lang="en"]').click();
assert(connectDoc.documentElement.lang === 'en' && connectDoc.documentElement.dir === 'ltr', 'connect English toggle');
assert(connectDoc.getElementById('connect-cta').getAttribute('href') === 'https://connect.clarvix.net/', 'connect CTA');
assert(connect.errorsHere.length === 0, 'connect errors ' + connect.errorsHere.join(' | '));

for (const pair of [
  ['demos/crm/index.html', 'demos/crm/app.js'],
  ['demos/reviewreply/index.html', 'demos/reviewreply/reviewreply.js'],
  ['demos/whatsapp/index.html', 'demos/whatsapp/app.js'],
  ['demos/smartquote/index.html', 'demos/smartquote/smartquote-demo.js']
]) {
  const page = boot(pair[0], pair[1]);
  assert(page.dom.window.document.querySelector('h1, h2, title'), pair[0] + ' rendered');
  assert(page.errorsHere.length === 0, pair[0] + ' errors ' + page.errorsHere.join(' | '));
}

const preserved = [
  'CNAME',
  '.nojekyll',
  'robots.txt',
  'blog/index.html',
  'blog/en-digital-presence-audit.html',
  'blog/en-b2b-lead-generation.html',
  'blog/es-auditoria-presencia-digital.html',
  'blog/es-generacion-leads-b2b.html',
  'blog/he-digital-audit.html',
  'blog/he-lead-generation.html',
  'blog/ar-digital-audit.html',
  'blog/ar-lead-generation.html',
  'accessibility.html',
  'accessibility-widget.js',
  'lead-engine.html',
  'ai-revenue-optimization.html',
  'revenue-leak-scan-israel/index.html'
];
for (const rel of preserved) {
  const head = execSync(`git show HEAD:${rel}`, { cwd: root, stdio: ['ignore', 'pipe', 'pipe'] });
  const cur = fs.readFileSync(path.join(root, rel));
  // the only allowed change in a preserved page is the shared Log in script tag (scripts/add-login-script.py)
  const strip = buf => Buffer.from(buf.toString('utf8').replace(/<script src="\/clarvix-login\.js\?v=[^"]*" defer><\/script>\n?/, ''), 'utf8');
  assert(Buffer.compare(strip(head), strip(cur)) === 0, 'preserved file changed: ' + rel);
}

// ---- Clarvix One architecture (v2): showroom home + /one product page ----------------------------------------------
{
  const { spawnSync } = require('child_process');
  for (const [script, args] of [['scripts/make-embeds.py', ['--check']], ['scripts/add-login-script.py', ['--check']], ['demos/live/bump-version.py', ['--check']]]) {
    const res = spawnSync('python3', [path.join(root, script), ...args], { encoding: 'utf8' });
    assert(res.status === 0, script + ' --check failed: ' + (res.stdout || '') + (res.stderr || ''));
  }
  assert(!/₪/.test(indexHtml), 'home page must not show prices (₪)');
  assert(indexHtml.includes('href="https://one.clarvix.net/crm"'), 'home needs the Log in button to https://one.clarvix.net/crm');
  assert(!/\/demos\/(?:live|whatsapp)\//.test(indexHtml), 'home must link to /one, not to the redirected demo URLs');
  for (const [rel, lang, canonical] of [['one.html', 'he', 'https://clarvix.net/one'], ['en/one.html', 'en', 'https://clarvix.net/en/one']]) {
    const html = fs.readFileSync(path.join(root, rel), 'utf8');
    assert(html.includes('<html lang="' + lang + '" dir="' + (lang === 'he' ? 'rtl' : 'ltr') + '">'), rel + ' lang/dir');
    assert(html.includes('<link rel="canonical" href="' + canonical + '">'), rel + ' canonical');
    for (const [hl, href] of [
      ['he', 'https://clarvix.net/one'],
      ['en', 'https://clarvix.net/en/one'],
      ['es', 'https://clarvix.net/es/one'],
      ['x-default', 'https://clarvix.net/one']
    ]) {
      assert(html.includes('hreflang="' + hl + '" href="' + href + '"'), rel + ' hreflang ' + hl);
    }
    const ctaLabel = lang === 'he' ? 'נסו בחינם' : 'Try it free';
    assert(new RegExp('href="https://one\\.clarvix\\.net/signup(?:\\?[^"]*)?"[^>]*>' + ctaLabel + '</a>').test(html), rel + ' CTA "' + ctaLabel + '" -> https://one.clarvix.net/signup');
    const loginLabel = lang === 'he' ? 'כניסה' : 'Log in';
    assert(new RegExp('href="https://one\\.clarvix\\.net/crm(?:\\?[^"]*)?"[^>]*>' + loginLabel + '</a>').test(html), rel + ' Log in button -> https://one.clarvix.net/crm');
    if (lang === 'he') {
      assert(html.includes('data-src="/demos/live/embed?lang=he"') && html.includes('data-src="/demos/whatsapp/embed?lang=he"'), rel + ' demo iframes');
      assert(html.includes('https://wa.me/972534377718'), rel + ' WhatsApp link');
    } else {
      assert(html.includes('data-demo="one"') || html.includes('id="demo"'), rel + ' demo section');
      assert(!/Israel/i.test(html), rel + ' must not mention Israel');
      assert(/SMS/.test(html) && /MMS/.test(html) && /missed-call text-back/i.test(html), rel + ' US SMS/MMS and missed-call text-back positioning');
      assert(!/[\u0590-\u05FF]/.test(html), rel + ' must not contain Hebrew');
    }
    assert(/<details class="faq">/.test(html) && html.includes('id="how"') && html.includes('id="demo"'), rel + ' sections demo/how/faq');
    assert(!/שורא|shura|CCTV|מצלמ|security camera/i.test(html), rel + ' forbidden text (Shura, CCTV)');
    const ld = jsonLdBlocks(html);
    const nodes = (ld[0] && ld[0]['@graph']) || [];
    const hasType = t => nodes.some(n => [].concat(n['@type']).includes(t));
    assert(hasType('SoftwareApplication') && hasType('Product') && hasType('FAQPage') && hasType('BreadcrumbList'), rel + ' JSON-LD types');
  }
  for (const rel of ['en.html', 'en/index.html', 'es.html', 'en/one.html', 'es/one.html', 'en/reviews.html', 'es/reviews.html']) {
    const html = fs.readFileSync(path.join(root, rel), 'utf8');
    assert(!/Israel/i.test(html), rel + ' must not mention Israel');
    assert(!/[\u0590-\u05FF]/.test(html), rel + ' must not contain Hebrew');
  }
  for (const rel of ['en.html', 'en/index.html']) {
    const html = fs.readFileSync(path.join(root, rel), 'utf8');
    assert(/SMS/.test(html) && /MMS/.test(html) && /missed-call text-back/i.test(html), rel + ' US SMS/MMS catalog positioning');
    assert(html.includes('Starter $39/month · Pro $79/month (USD)'), rel + ' keep existing EN catalog prices');
  }
  for (const rel of ['demos/live/embed.html', 'demos/whatsapp/embed.html']) {
    assert(fs.existsSync(path.join(root, rel)), rel + ' missing');
  }
  const hdr = fs.readFileSync(path.join(root, '_headers'), 'utf8');
  assert(/\n\/one\n[\s\S]*?frame-src 'self'/.test(hdr) && /\n\/en\/one\n[\s\S]*?frame-src 'self'/.test(hdr), '_headers: /one and /en/one need frame-src self for the demo iframes');
  assert(/\/demos\/live\/\*[\s\S]*?frame-ancestors 'self'/.test(hdr) && /\/demos\/whatsapp\/\*[\s\S]*?frame-ancestors 'self'/.test(hdr), '_headers: demo embeds must allow same-origin framing');
  // the exact-path rules must never swallow what the embed loads
  const redirectSources = new Set(redirectLines.map(l => l.split(/\s+/)[0]));
  for (const asset of ['/demos/live/embed', '/demos/live/assets/app.js', '/demos/live/assets/config.js', '/demos/live/heebo.css', '/demos/live/samples/manifest.json', '/demos/whatsapp/embed', '/demos/whatsapp/app.js', '/demos/whatsapp/styles.css', '/one', '/en/one', '/clarvix-login.js']) {
    assert(!redirectSources.has(asset), '_redirects would redirect an embed asset: ' + asset);
  }
}


const status = execSync('git status --porcelain', { cwd: root, encoding: 'utf8' }).trim().split('\n').filter(Boolean);
const allowed = /^(?:[^/]+\.html|[^/]+\/.*\.html|one\.(?:css|js)|clarivix-demo\.(?:js|css)|clarivix-login\.(?:js|css)|scripts\/(?:add-login-script|make-embeds)\.py|index\.html|sitemap\.xml|llms\.txt|_redirects|_headers|catalog\.css|catalog\.js|ga4\.js|scripts\/verify-catalog\.js|functions\/_middleware\.js|adtech-format\.css|adwatch-lead\.js|demos\/|CHANGES\.md|privacy-policy\.html|privacy-policy-he\.html|privacy-policy-es\.html|backend\/(?:api\/routers\/adtech\.py|db\/database\.py|schemas\/common\.py|services\/(?:adtech_scheduler|adtech_control_tower|adtech_delivery|adtech_payments|adtech_alerts|adtech_oauth)\.py|tests\/(?:test_adtech_control_tower|test_adtech_production)\.py|main\.py|requirements\.txt)|docs\/ADWATCH_COMMERCIAL_OPERATIONS\.md|ops\/adtower_healthcheck\.sh|ops\/logrotate-adtower)/;
for (const line of status) {
  const rel = line.replace(/^[ MADRCU?!]{1,2}\s+/, '').replace(/.* -> /, '').trim();
  assert(allowed.test(rel), 'unexpected path in the diff: ' + rel);
  assert(!/^demos\/live\/(?:assets\/|heebo\.css$|samples\/)/.test(rel), 'the /one architecture must not edit the demo assets (they are owned by the demo releases): ' + rel);
}

(async () => {
  await new Promise(resolve => setTimeout(resolve, 0));
  assert(captured, 'scan form did not fetch');
  if (captured) {
    const payload = JSON.parse(captured.options.body);
    assert(payload.name === 'בדיקה', 'scan payload name');
    assert(!payload.company, 'honeypot should not be sent as a truthy value');
    assert(captured.options.headers['Content-Type'] === 'application/json', 'scan content type');
    const success = catalogDoc.querySelector('.clarvix-public-scan-success');
    assert(success && success.hidden === false, 'scan success should show');
  }
  if (docs.dom.window.ClarvixDocuments) {
    await docs.dom.window.ClarvixDocuments.ingest(sampleFile);
    const supplier = docs.dom.window.document.getElementById('field-supplier').value;
    assert(supplier.includes('דמו מקומי'), 'uploaded text should fill supplier, got ' + supplier);
  } else fail('documents ingest API missing');
  assert(docs.errorsHere.length === 0, 'documents errors ' + docs.errorsHere.join(' | '));
  if (errors.length) {
    console.error(errors.join('\n'));
    process.exit(1);
  }
  console.log('catalog verification passed');
  console.log('js files checked:', jsFiles.length);
  console.log('changed paths:', status.length);
  process.exit(0);
})().catch(err => {
  console.error(err.stack || err.message);
  if (errors.length) console.error(errors.join('\n'));
  process.exit(1);
});

// Captures every API/XHR call fired on initial (anonymous) load of the Carasun home,
// flags 4xx/5xx responses, duplicate calls, and console errors.
const { chromium } = require('playwright');
const fs = require('fs');
const path = require('path');

const OUT = path.join(__dirname, 'output');
fs.mkdirSync(OUT, { recursive: true });

(async () => {
  const URL = 'https://uat-spiderman-web-carasun.sociolabs.io/';
  const browser = await chromium.launch();
  const ctx = await browser.newContext({ ignoreHTTPSErrors: true });
  const page = await ctx.newPage();

  const reqs = [];
  const byUrl = {};
  const consoleErrs = [];

  const stripQ = (u) => { try { const x = new URL(u); return x.origin + x.pathname; } catch { return u; } };

  page.on('console', (m) => { if (m.type() === 'error') consoleErrs.push(m.text().slice(0, 300)); });
  page.on('response', async (res) => {
    const req = res.request();
    const type = req.resourceType();
    const url = res.url();
    if (!['xhr', 'fetch'].includes(type)) return;
    const key = req.method() + ' ' + stripQ(url);
    byUrl[key] = (byUrl[key] || 0) + 1;
    let body = '';
    if (res.status() >= 400) { try { body = (await res.text()).slice(0, 400).replace(/\s+/g, ' '); } catch {} }
    reqs.push({ method: req.method(), status: res.status(), url, body });
  });

  const nav = await page.goto(URL, { waitUntil: 'domcontentloaded', timeout: 60000 });
  console.log('DOC status:', nav && nav.status());
  try { await page.waitForLoadState('networkidle', { timeout: 25000 }); } catch {}
  await page.waitForTimeout(3000);

  const errors = reqs.filter(r => r.status >= 400);
  const dupes = Object.entries(byUrl).filter(([, n]) => n > 1).sort((a, b) => b[1] - a[1]);

  console.log(`\nTOTAL XHR/fetch: ${reqs.length} | ERRORS: ${errors.length}`);
  errors.forEach(e => console.log(`  ${e.status} ${e.method} ${e.url}\n     ${e.body}`));
  console.log('\nDUPLICATE CALLS:');
  dupes.forEach(([k, n]) => console.log(`  ${n}x ${k}`));
  console.log('\nCONSOLE ERRORS:', consoleErrs.length);

  await page.screenshot({ path: path.join(OUT, 'initial-load.png') });
  fs.writeFileSync(path.join(OUT, 'initial-load.json'),
    JSON.stringify({ url: URL, at: new Date().toISOString(), total: reqs.length, errors, dupes, consoleErrs, all: reqs }, null, 2));
  await browser.close();
})();

// End-to-end functional suite for the Carasun brand site (UAT), run logged-in.
// Headed + video by default. Non-destructive: adds to bag and reaches checkout,
// but STOPS before submitting payment. Requires carasun/cookies.txt (see auth.js).
const { chromium } = require('playwright');
const { loadCookies } = require('./auth');
const fs = require('fs');
const path = require('path');

const BASE = 'https://uat-spiderman-web-carasun.sociolabs.io';
const OUT = path.join(__dirname, 'output', 'e2e');
fs.mkdirSync(path.join(OUT, 'shots'), { recursive: true });
fs.mkdirSync(path.join(OUT, 'videos'), { recursive: true });

const HEADED = process.env.HEADED !== '0';
const results = [];
let stepConsole = [];
let stepNetErr = [];
const sleep = (ms) => new Promise(r => setTimeout(r, ms));

(async () => {
  const browser = await chromium.launch({ headless: !HEADED, slowMo: HEADED ? 350 : 0, args: ['--start-maximized'] });
  const ctx = await browser.newContext({
    ignoreHTTPSErrors: true,
    viewport: { width: 1440, height: 900 },
    recordVideo: { dir: path.join(OUT, 'videos'), size: { width: 1440, height: 900 } },
  });
  await ctx.addCookies(loadCookies());
  const page = await ctx.newPage();

  page.on('console', (m) => { if (m.type() === 'error') stepConsole.push(m.text().slice(0, 200)); });
  page.on('response', (res) => {
    const u = res.url();
    if (res.status() >= 400 && /sociolabs\.io/.test(u) && !/cdninstagram|facebook|google|hotjar|tiktok|analytics/i.test(u)) {
      stepNetErr.push(`${res.status()} ${res.request().method()} ${u.split('?')[0]}`);
    }
  });

  let n = 0;
  async function step(name, fn) {
    n++; stepConsole = []; stepNetErr = [];
    const rec = { n, name, verdict: 'PASS', notes: [] };
    try { await fn(rec); }
    catch (e) { rec.verdict = 'FAIL'; rec.notes.push('ERROR: ' + (e.message || e).toString().slice(0, 200)); }
    await sleep(400);
    try { await page.screenshot({ path: `${OUT}/shots/${String(n).padStart(2, '0')}-${name.replace(/[^a-z0-9]+/gi, '-')}.png` }); } catch {}
    rec.console = [...new Set(stepConsole)];
    rec.net = [...new Set(stepNetErr)];
    if (rec.net.length && rec.verdict === 'PASS') { rec.verdict = 'WARN'; rec.notes.push(`${rec.net.length} API error(s)`); }
    results.push(rec);
    console.log(`[${rec.verdict}] ${n}. ${name}${rec.notes.length ? ' — ' + rec.notes.join('; ') : ''}`);
    rec.net.forEach(e => console.log('        net: ' + e));
  }
  const goto = async (p) => { await page.goto(BASE + p, { waitUntil: 'domcontentloaded', timeout: 45000 }); try { await page.waitForLoadState('networkidle', { timeout: 12000 }); } catch {} };

  // 1. Home + auth verification
  await step('home-loggedin', async (rec) => {
    await goto('/'); await sleep(1500);
    const body = await page.evaluate(() => document.body.innerText);
    rec.notes.push(/Logout|My Orders/i.test(body) ? 'logged-in confirmed' : 'WARN: login not confirmed');
    const cart = await page.locator('a[href="/shopping-bag"]').first().innerText().catch(() => '');
    rec.notes.push('cart badge: ' + (cart || 'n/a').replace(/\s+/g, ' ').trim().slice(0, 12));
  });

  // 2. Nav / content pages
  for (const [label, p] of [
    ['about-us', '/about-us'], ['shop-plp', '/products'], ['community', '/community'],
    ['find-us', '/find-us'], ['contact-us', '/contact-us'], ['faq', '/faq'],
    ['privacy-policy', '/privacy-policy'], ['terms-conditions', '/terms-conditions'],
  ]) {
    await step('nav-' + label, async (rec) => {
      const resp = await page.goto(BASE + p, { waitUntil: 'domcontentloaded', timeout: 45000 });
      try { await page.waitForLoadState('networkidle', { timeout: 12000 }); } catch {}
      await sleep(800);
      const len = (await page.evaluate(() => document.body.innerText || '')).length;
      rec.notes.push(`doc ${resp ? resp.status() : '?'}, content ${len}`);
      if (len < 200) { rec.verdict = 'WARN'; rec.notes.push('near-empty page'); }
    });
  }

  // 3. PLP renders products (cards are Vue click-handlers, detected by "Add" CTA + Rp price)
  await step('plp-products', async (rec) => {
    await goto('/products'); await sleep(1500);
    const priceCount = await page.locator('text=/Rp\\s?[\\d.,]+/').count();
    const addCount = await page.getByRole('button', { name: /^Add/i }).count();
    rec.notes.push(`prices shown: ${priceCount}, Add buttons: ${addCount}`);
    if (priceCount === 0) { rec.verdict = 'FAIL'; rec.notes.push('no products rendered'); }
  });

  // 4. Open PDP by clicking a product title
  await step('pdp-open', async (rec) => {
    await goto('/products'); await sleep(1200);
    const before = page.url();
    await page.getByText(/Solar Smart UV Protector/i).first().click();
    await sleep(2500);
    const url = page.url();
    rec.notes.push('navigated: ' + (url.includes('/products/') && url !== before ? url : 'NO -> ' + url));
    const body = await page.evaluate(() => document.body.innerText);
    rec.notes.push('price: ' + /Rp\s?[\d.,]+/.test(body) + ', add-to-bag btn: ' + /add to (bag|cart)/i.test(body));
    if (!url.includes('/products/')) rec.verdict = 'FAIL';
  });

  // 5. Add to bag from PDP (reversible; not a checkout submission)
  await step('add-to-bag', async (rec) => {
    const btn = page.locator('button, [role=button]').filter({ hasText: /add to (bag|cart)/i }).first();
    if (!(await btn.count())) { rec.verdict = 'WARN'; rec.notes.push('no add-to-bag button'); return; }
    const before = await page.locator('a[href="/shopping-bag"]').first().innerText().catch(() => '');
    await btn.click(); await sleep(2500);
    const after = await page.locator('a[href="/shopping-bag"]').first().innerText().catch(() => '');
    rec.notes.push(`cart badge "${(before || '').replace(/\s+/g, '')}" -> "${(after || '').replace(/\s+/g, '')}"`);
  });

  // 6. Shopping bag
  await step('shopping-bag', async (rec) => {
    await goto('/shopping-bag'); await sleep(1500);
    const body = await page.evaluate(() => document.body.innerText);
    rec.notes.push(/empty|kosong/i.test(body) ? 'cart empty' : 'cart has items');
    rec.notes.push('subtotal/total: ' + /subtotal|total/i.test(body));
    rec.notes.push('checkout CTA: ' + await page.locator('button, a').filter({ hasText: /checkout|proceed|bayar|lanjut/i }).count());
  });

  // 7. Reach checkout, STOP before payment
  await step('checkout-reach-then-stop', async (rec) => {
    const cta = page.locator('button, a').filter({ hasText: /checkout|proceed|bayar|lanjut/i }).first();
    if (!(await cta.count())) { rec.verdict = 'WARN'; rec.notes.push('no checkout CTA'); return; }
    await cta.click().catch(() => {});
    await page.waitForLoadState('domcontentloaded').catch(() => {});
    try { await page.waitForLoadState('networkidle', { timeout: 12000 }); } catch {}
    await sleep(2000);
    const body = await page.evaluate(() => document.body.innerText);
    rec.notes.push('reached: ' + page.url());
    rec.notes.push('address/shipping step: ' + /address|shipping|alamat|pengiriman/i.test(body));
    rec.notes.push('STOPPED before payment submission');
  });

  // 8. Account pages
  for (const [label, p] of [['orders', '/orders'], ['wishlist', '/wishlist'], ['saved-address', '/saved-address']]) {
    await step('account-' + label, async (rec) => {
      const resp = await page.goto(BASE + p, { waitUntil: 'domcontentloaded', timeout: 45000 });
      try { await page.waitForLoadState('networkidle', { timeout: 12000 }); } catch {}
      await sleep(1000);
      rec.notes.push(`doc ${resp ? resp.status() : '?'}, content ${(await page.evaluate(() => document.body.innerText || '')).length}`);
    });
  }

  // 9. Responsive smoke (mobile home)
  await step('responsive-mobile-home', async (rec) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await goto('/'); await sleep(1500);
    const sw = await page.evaluate(() => document.documentElement.scrollWidth);
    const cw = await page.evaluate(() => document.documentElement.clientWidth);
    rec.notes.push(`390px viewport — scrollWidth ${sw} vs clientWidth ${cw}`);
    if (sw > cw + 5) { rec.verdict = 'WARN'; rec.notes.push('horizontal overflow'); }
    await page.setViewportSize({ width: 1440, height: 900 });
  });

  const pass = results.filter(r => r.verdict === 'PASS').length;
  const warn = results.filter(r => r.verdict === 'WARN').length;
  const fail = results.filter(r => r.verdict === 'FAIL').length;
  console.log(`\n===== E2E SUMMARY: ${results.length} steps — ${pass} PASS, ${warn} WARN, ${fail} FAIL =====`);
  fs.writeFileSync(path.join(OUT, 'e2e-results.json'), JSON.stringify({ at: new Date().toISOString(), base: BASE, pass, warn, fail, results }, null, 2));
  await sleep(1200);
  await ctx.close();
  await browser.close();
})();

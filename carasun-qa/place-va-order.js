// GUARDED, non-regression script: places ONE real order via Virtual Account (UAT sandbox).
// Mutates order data — run manually only, never part of `npx playwright test`.
// Usage: node place-va-order.js
const { chromium } = require('playwright');
const path = require('path');

const OUT = '/Users/vicky/qa-evidence/e2e';
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

(async () => {
  const browser = await chromium.launch({ headless: false, slowMo: 350 });
  const ctx = await browser.newContext({
    ignoreHTTPSErrors: true,
    storageState: path.join(__dirname, '.auth-state.json'),
    viewport: { width: 1440, height: 900 },
    recordVideo: { dir: OUT + '/videos' },
  });
  const p = await ctx.newPage();
  const orderApi = [];
  p.on('request', (r) => {
    if (r.method() !== 'GET' && /spiderman-ms|soco/.test(r.url())) orderApi.push(`REQ ${r.method()} ${r.url().split('?')[0]}`);
  });
  let ordersMeResult = 'NO RESPONSE SEEN';
  p.on('response', async (r) => {
    const u = r.url();
    if (r.request().method() !== 'GET' && /spiderman-ms|soco/.test(u)) orderApi.push(`RES ${r.status()} ${r.request().method()} ${u.split('?')[0]}`);
    else if (r.status() >= 400 && /spiderman-ms/.test(u)) orderApi.push(`ERR ${r.status()} ${r.request().method()} ${u.split('?')[0]}`);
    if (/\/orders\/me$/.test(u.split('?')[0]) && r.request().method() === 'POST') {
      let body = '';
      try { body = (await r.text()).slice(0, 500); } catch {}
      ordersMeResult = `POST /orders/me -> ${r.status()} | body: ${body.replace(/\s+/g, ' ')}`;
    }
  });

  // 1) Ensure an item in the cart
  await p.goto('https://uat-spiderman-web-carasun.sociolabs.io/products/51690-solar-smart-uv-protector', { waitUntil: 'domcontentloaded' });
  await p.waitForLoadState('networkidle', { timeout: 10000 }).catch(() => {});
  await sleep(1500);
  await p.locator('button,[role=button]').filter({ hasText: /add to bag/i }).first().click().catch(() => {});
  await sleep(2500);

  // 2) Cart -> Checkout
  await p.goto('https://uat-spiderman-web-carasun.sociolabs.io/shopping-bag', { waitUntil: 'domcontentloaded' });
  await p.waitForLoadState('networkidle', { timeout: 10000 }).catch(() => {});
  await sleep(1200);
  await p.locator('button,a').filter({ hasText: /checkout|proceed|bayar|lanjut/i }).first().click().catch(() => {});
  await p.waitForURL(/\/checkout/, { timeout: 20000 }).catch(() => {});
  await p.waitForLoadState('networkidle', { timeout: 12000 }).catch(() => {});
  await sleep(2500);
  console.log('At checkout:', p.url());

  // 3) Select Virtual Account tab
  await p.getByRole('button', { name: /^Virtual Account$/i }).click().catch(() => {});
  await sleep(2000);
  const vaOptions = await p.evaluate(() =>
    [...document.querySelectorAll('*')]
      .filter((e) => e.children.length < 3 && /BCA|BNI|BRI|Mandiri|Permata|CIMB/i.test(e.innerText || ''))
      .map((e) => (e.innerText || '').trim().slice(0, 30))
      .filter(Boolean)
      .slice(0, 12)
  );
  console.log('VA bank options:', JSON.stringify([...new Set(vaOptions)]));
  await p.screenshot({ path: OUT + '/va-1-options.png', fullPage: true });

  // 4) Select BNI Virtual Account (click the option text; also tick its radio as fallback)
  await p.getByText('BNI Virtual Account', { exact: true }).click().catch((e) => console.log('text click note:', e.message));
  await sleep(800);
  // fallback: click the radio input in the BNI row if still not selected
  const bniRadio = p.locator('label, div').filter({ hasText: /BNI Virtual Account/i }).locator('input[type=radio]').first();
  if (await bniRadio.count()) await bniRadio.check().catch(() => {});
  await sleep(1500);
  await p.screenshot({ path: OUT + '/va-2-selected.png', fullPage: true });

  // 5) Place Order — wait until enabled
  const placeBtn = p.getByRole('button', { name: /place order/i }).first();
  await placeBtn.scrollIntoViewIfNeeded().catch(() => {});
  const enabled = await placeBtn.isEnabled().catch(() => false);
  console.log('Place Order enabled after VA select:', enabled);
  if (!enabled) {
    // wait up to 10s for it to enable
    for (let i = 0; i < 20 && !(await placeBtn.isEnabled().catch(() => false)); i++) await sleep(500);
  }
  console.log('Placing order... (enabled=' + (await placeBtn.isEnabled().catch(() => false)) + ')');
  await placeBtn.click({ timeout: 15000 });
  // Wait up to 45s for either a navigation OR the button to leave "Processing…"
  for (let i = 0; i < 45; i++) {
    await sleep(1000);
    if (!p.url().includes('/checkout')) break;
    const label = await placeBtn.innerText().catch(() => '');
    if (!/processing/i.test(label)) break;
    if (i === 10 || i === 25) await p.screenshot({ path: `${OUT}/va-processing-${i}s.png` }).catch(() => {});
  }
  await sleep(2000);

  console.log('After Place Order URL:', p.url());
  console.log('Place Order label now:', await placeBtn.innerText().catch(() => 'n/a'));
  console.log('Order APIs:\n  ' + [...new Set(orderApi)].join('\n  '));
  const confirmation = await p.evaluate(() => (document.body.innerText || '').replace(/\s+/g, ' ').slice(0, 500));
  console.log('Confirmation text:', confirmation);
  await p.screenshot({ path: OUT + '/va-3-confirmation.png', fullPage: true });

  await sleep(1500);
  await ctx.close();
  await browser.close();
})();

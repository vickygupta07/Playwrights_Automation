// Logged-in DOM recon: discovers nav links, product links, buttons, and search inputs.
// Requires carasun/cookies.txt (see auth.js).
const { chromium } = require('playwright');
const { loadCookies } = require('./auth');

(async () => {
  const URL = 'https://uat-spiderman-web-carasun.sociolabs.io/';
  const browser = await chromium.launch();
  const ctx = await browser.newContext({ ignoreHTTPSErrors: true });
  await ctx.addCookies(loadCookies());
  const page = await ctx.newPage();
  await page.goto(URL, { waitUntil: 'domcontentloaded', timeout: 60000 });
  try { await page.waitForLoadState('networkidle', { timeout: 20000 }); } catch {}
  await page.waitForTimeout(2000);

  const info = await page.evaluate(() => {
    const abs = (h) => { try { return new URL(h, location.href).href; } catch { return h; } };
    const uniq = (a) => [...new Set(a)];
    const links = [...document.querySelectorAll('a[href]')].map(a => abs(a.getAttribute('href')));
    const internal = uniq(links.filter(l => l.includes('carasun.sociolabs.io')));
    const nav = [...document.querySelectorAll('header a[href], nav a[href]')]
      .map(a => ({ t: (a.innerText || '').trim().slice(0, 30), h: abs(a.getAttribute('href')) })).filter(x => x.t);
    const buttons = uniq([...document.querySelectorAll('button, [role=button]')].map(b => (b.innerText || '').trim()).filter(t => t && t.length < 30));
    const loggedIn = /Logout|My Orders/i.test(document.body.innerText || '');
    return { title: document.title, loggedIn, internal: internal.slice(0, 40), nav, buttons: buttons.slice(0, 40) };
  });

  console.log(JSON.stringify(info, null, 2));
  await browser.close();
})();

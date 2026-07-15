// Global setup: ensure a valid authenticated storageState exists (.auth-state.json).
// Reuses an existing valid state (token cookie not expired) to avoid re-sending OTPs.
// Otherwise performs a fresh SSO login: username/password -> WhatsApp verification -> OTP <UAT OTP — see .env>.
const { chromium } = require('@playwright/test');
const fs = require('fs');
const path = require('path');
const data = require('./utils/testData');

const STATE = path.join(__dirname, '.auth-state.json');

function stateIsValid() {
  if (!fs.existsSync(STATE)) return false;
  try {
    const st = JSON.parse(fs.readFileSync(STATE, 'utf8'));
    const token = (st.cookies || []).find((c) => c.name === 'token');
    if (!token) return false;
    // JWT exp check
    const payload = JSON.parse(Buffer.from(token.value.split('.')[1], 'base64').toString());
    return payload.exp * 1000 > Date.now() + 60_000;
  } catch {
    return false;
  }
}

async function freshLogin() {
  const browser = await chromium.launch();
  const ctx = await browser.newContext({ ignoreHTTPSErrors: true });
  const page = await ctx.newPage();

  await page.goto(data.ssoLoginURL, { waitUntil: 'domcontentloaded', timeout: 60_000 });
  await page.waitForLoadState('networkidle', { timeout: 15_000 }).catch(() => {});
  await page.fill('#username', data.credentials.valid.username);
  await page.fill('input[type=password]', data.credentials.valid.password);
  await page.getByRole('button', { name: /login dengan soco/i }).click();

  // Verification method modal -> WhatsApp
  await page.getByText(data.credentials.verificationMethod).first().waitFor({ timeout: 20_000 });
  await page.getByText(data.credentials.verificationMethod).first().click();

  // 6-box OTP entry -> <UAT OTP — see .env> (auto-verifies on last digit)
  const boxes = page.locator('input[maxlength="1"]');
  await boxes.first().waitFor({ timeout: 20_000 });
  const digits = data.credentials.otp.split('');
  for (let i = 0; i < 6; i++) await boxes.nth(i).fill(digits[i]);

  // Optional explicit verify button (some builds require it)
  const verify = page.getByRole('button', { name: /verify|verifikasi|konfirmasi|lanjut|kirim/i }).first();
  if ((await verify.count()) && (await verify.isVisible().catch(() => false))) {
    await verify.click().catch(() => {});
  }

  await page.waitForURL(/carasun\.sociolabs\.io/, { timeout: 30_000 });
  await page.waitForLoadState('networkidle', { timeout: 15_000 }).catch(() => {});
  await ctx.storageState({ path: STATE });
  await browser.close();
}

module.exports = async () => {
  if (stateIsValid()) {
    console.log('[global-setup] Reusing valid auth state (no OTP needed).');
    return;
  }
  console.log('[global-setup] No valid auth state — performing fresh SSO login (WhatsApp + OTP)...');
  await freshLogin();
  console.log('[global-setup] Auth state saved.');
};

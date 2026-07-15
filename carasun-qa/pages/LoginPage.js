// Page Object for the SOCO Central Login (SSO) used by the Carasun brand site.
const data = require('../utils/testData');

class LoginPage {
  constructor(page) {
    this.page = page;
    this.username = page.locator('#username');
    this.password = page.locator('input[type=password]');
    this.submitBtn = page.getByRole('button', { name: /login dengan soco/i });
    this.otpBoxes = page.locator('input[maxlength="1"]');
    this.forgotPassword = page.getByText(/Lupa Password/i);
  }

  async goto() {
    await this.page.goto(data.ssoLoginURL, { waitUntil: 'domcontentloaded' });
    await this.page.waitForLoadState('networkidle', { timeout: 15_000 }).catch(() => {});
  }

  async fillCredentials(username, password) {
    await this.username.fill(username);
    await this.password.fill(password);
  }

  async submit() {
    await this.submitBtn.click();
  }

  async chooseWhatsApp() {
    const wa = this.page.getByText(data.credentials.verificationMethod).first();
    await wa.waitFor({ timeout: 20_000 });
    await wa.click();
  }

  async enterOtp(code = data.credentials.otp) {
    await this.otpBoxes.first().waitFor({ timeout: 20_000 });
    const digits = code.split('');
    for (let i = 0; i < 6; i++) await this.otpBoxes.nth(i).fill(digits[i] || '');
    const verify = this.page.getByRole('button', { name: /verify|verifikasi|konfirmasi|lanjut|kirim/i }).first();
    if ((await verify.count()) && (await verify.isVisible().catch(() => false))) await verify.click().catch(() => {});
  }

  /** Full happy-path login incl. WhatsApp OTP, resolves when back on the brand site. */
  async loginWithOtp(username = data.credentials.valid.username, password = data.credentials.valid.password) {
    await this.goto();
    await this.fillCredentials(username, password);
    await this.submit();
    await this.chooseWhatsApp();
    await this.enterOtp();
    await this.page.waitForURL(/carasun\.sociolabs\.io/, { timeout: 30_000 });
  }

  /** Read the inline error toast/message shown on failed login. */
  async errorText() {
    // Toast renders briefly; poll a few selectors.
    const sel = '[class*="toast" i], [class*="error" i], [role=alert]';
    try {
      await this.page.locator(sel).first().waitFor({ timeout: 6_000 });
      return (await this.page.locator(sel).first().innerText()).trim();
    } catch {
      return '';
    }
  }
}

module.exports = { LoginPage };

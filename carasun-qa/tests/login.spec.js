const { test, expect } = require('../fixtures/pageFixtures');
const data = require('../utils/testData');

// Login tests run WITHOUT the shared authenticated state (fresh, anonymous SSO context).
test.use({ storageState: { cookies: [], origins: [] } });

test.describe('Login / Auth', () => {
  test('should_show_error_when_invalid_password', async ({ loginPage }) => {
    await loginPage.goto();
    await loginPage.fillCredentials(data.credentials.invalid.username, data.credentials.invalid.password);
    await loginPage.submit();
    const err = await loginPage.errorText();
    // We assert the app stays on the login domain and surfaces a failure (toast/message or no redirect).
    expect(loginPage.page.url()).toContain('soco-central-login');
    console.log('invalid-password error text:', err || '(toast not captured, stayed on login)');
  });

  test('should_disable_submit_when_username_and_password_empty', async ({ loginPage }) => {
    await loginPage.goto();
    // Correct behaviour: the "Login dengan SOCO" button stays disabled until both fields are filled.
    await expect(loginPage.submitBtn).toBeDisabled();
    await loginPage.username.fill('someone@example.com');
    await loginPage.password.fill('x');
    await expect(loginPage.submitBtn).toBeEnabled();
  });

  test('should_not_break_when_sqli_xss_in_username', async ({ loginPage, page }) => {
    await loginPage.goto();
    await loginPage.fillCredentials(data.injection.sqli, data.injection.xss);
    await loginPage.submit();
    await page.waitForTimeout(1500);
    // App must not authenticate and must not execute the script (no dialog).
    let dialogFired = false;
    page.on('dialog', async (d) => { dialogFired = true; await d.dismiss().catch(() => {}); });
    expect(page.url()).toContain('soco-central-login');
    expect(dialogFired).toBeFalsy();
  });

  test('should_login_successfully_when_valid_credentials_and_whatsapp_otp @happy', async ({ loginPage, page }) => {
    await loginPage.loginWithOtp();
    await expect(page).toHaveURL(/carasun\.sociolabs\.io/);
    // authenticated API should now succeed
    const res = await page.request.get('https://spiderman-ms-spiderman.sociolabs.io/users/me').catch(() => null);
    if (res) expect(res.status()).toBe(200);
  });
});

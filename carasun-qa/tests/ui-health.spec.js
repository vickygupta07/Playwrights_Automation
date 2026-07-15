const { test, expect } = require('../fixtures/pageFixtures');
const data = require('../utils/testData');

// Console-error and failed-API health check across key pages.
const pages = [
  ['home', data.routes.home],
  ['plp', data.routes.plp],
  ['about', data.routes.about],
  ['community', data.routes.community],
  ['find-us', data.routes.findUs],
  ['contact-us', data.routes.contactUs],
  ['faq', data.routes.faq],
  ['privacy', data.routes.privacy],
  ['terms', data.routes.terms],
  ['orders', data.routes.orders],
  ['wishlist', data.routes.wishlist],
  ['saved-address', data.routes.savedAddress],
];

test.describe('UI / network health', () => {
  for (const [name, route] of pages) {
    test(`should_load_without_app_api_errors_on_${name}`, async ({ page, collectors }) => {
      const resp = await page.goto(route, { waitUntil: 'domcontentloaded' });
      await page.waitForLoadState('networkidle', { timeout: 12_000 }).catch(() => {});
      await page.waitForTimeout(1500);

      // Document itself must be OK
      expect(resp?.status(), `${name} document status`).toBeLessThan(400);

      const failures = collectors.appFailures();
      // Attach evidence; assert no app-owned 4xx/5xx. Known-baseline pages may fail here — that's the point.
      if (failures.length) {
        console.log(`[${name}] app API failures:\n  ` + failures.join('\n  '));
      }
      expect(failures, `${name} app API failures: ${failures.join(', ')}`).toEqual([]);
    });
  }

  test('should_restore_page_on_back_forward_navigation', async ({ page }) => {
    await page.goto('/');
    await page.goto('/products');
    await page.goBack();
    await expect(page).toHaveURL(/carasun\.sociolabs\.io\/?$/);
    await page.goForward();
    await expect(page).toHaveURL(/\/products/);
  });
});

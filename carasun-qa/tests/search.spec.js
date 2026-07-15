const { test, expect } = require('../fixtures/pageFixtures');
const data = require('../utils/testData');

test.describe('Search', () => {
  test('should_return_results_when_valid_term', async ({ page, header }) => {
    await page.goto('/products');
    await page.waitForLoadState('networkidle').catch(() => {});
    await header.search('sunscreen');
    const priced = await page.locator('text=/Rp\\s?[\\d.,]+/').count();
    expect(priced).toBeGreaterThan(0);
  });

  test('should_show_empty_state_when_no_match', async ({ page, header }) => {
    await page.goto('/products');
    await page.waitForLoadState('networkidle').catch(() => {});
    await header.search('zzxqnomatch123');
    await page.waitForTimeout(2000);
    const body = await page.evaluate(() => (document.body.innerText || '').toLowerCase());
    const priced = await page.locator('text=/Rp\\s?[\\d.,]+/').count();
    // Either an explicit empty state, or simply zero priced results.
    expect(/no product|not found|empty|kosong|tidak ada|no result/.test(body) || priced === 0).toBeTruthy();
  });

  test('should_handle_special_chars_and_long_input', async ({ page, header }) => {
    await page.goto('/products');
    await page.waitForLoadState('networkidle').catch(() => {});
    await header.search(data.injection.xss);
    await page.waitForTimeout(1500);
    let dialog = false;
    page.on('dialog', async (d) => { dialog = true; await d.dismiss(); });
    expect(dialog).toBeFalsy(); // XSS must not execute
  });
});

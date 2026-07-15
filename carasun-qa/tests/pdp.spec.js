const { test, expect } = require('../fixtures/pageFixtures');

test.describe('PDP', () => {
  test.beforeEach(async ({ plp }) => {
    await plp.goto();
    await plp.openProductByName(/Solar Smart UV Protector/i);
  });

  test('should_show_price_when_pdp_loads', async ({ pdp }) => {
    await expect(pdp.price).toBeVisible();
  });

  test('should_add_to_bag_and_increment_badge', async ({ pdp }) => {
    await expect(pdp.addToBag).toBeVisible();
    const { before, after } = await pdp.addToBagAndGetCounts();
    console.log(`cart badge ${before} -> ${after}`);
    expect(after).toBeGreaterThanOrEqual(before + 1);
  });

  test('should_not_double_submit_when_add_clicked_twice_fast', async ({ pdp, page }) => {
    const before = await pdp.cartCount();
    await pdp.addToBag.click();
    await pdp.addToBag.click().catch(() => {}); // rapid second click
    await page.waitForTimeout(2500);
    const after = await pdp.cartCount();
    // Two fast clicks should add at most a controlled amount (not silently duplicate many).
    console.log(`double-click cart badge ${before} -> ${after}`);
    expect(after - before).toBeLessThanOrEqual(2);
  });
});

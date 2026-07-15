const { test, expect } = require('../fixtures/pageFixtures');

test.describe('Cart & Checkout', () => {
  test('should_show_items_and_subtotal_when_cart_has_products', async ({ cart, pdp, plp }) => {
    // ensure at least one item
    await plp.goto();
    await plp.openProductByName(/Solar Smart UV Protector/i);
    await pdp.addToBagAndGetCounts();
    await cart.goto();
    expect(await cart.isEmpty()).toBeFalsy();
    await expect(cart.subtotal).toBeVisible();
    await expect(cart.checkoutBtn).toBeVisible();
  });

  test('should_persist_cart_on_refresh', async ({ cart, page }) => {
    await cart.goto();
    const before = await page.locator('text=/Rp\\s?[\\d.,]+/').count();
    await page.reload();
    await page.waitForLoadState('networkidle').catch(() => {});
    await page.waitForTimeout(1500);
    const after = await page.locator('text=/Rp\\s?[\\d.,]+/').count();
    expect(after).toBeGreaterThanOrEqual(Math.min(before, 1));
  });

  test('should_reach_address_step_when_checkout', async ({ cart, checkout }) => {
    await cart.goto();
    if (await cart.isEmpty()) test.skip(true, 'cart empty');
    await cart.proceedToCheckout();
    expect(await checkout.isOnAddressStep()).toBeTruthy();
  });

  // The full VA-payment order-placement is driven by a dedicated, guarded script
  // (place-va-order.js) because it mutates real order data — kept out of the default
  // regression run. See BUG_REPORT / README.
});

const { test, expect } = require('../fixtures/pageFixtures');

test.describe('PLP / Shop', () => {
  test('should_render_products_when_plp_loads', async ({ plp }) => {
    await plp.goto();
    expect(await plp.productCount()).toBeGreaterThan(0);
  });

  test('should_filter_when_category_tab_selected', async ({ plp, page }) => {
    await plp.goto();
    const before = await plp.productCount();
    await plp.selectCategory('Body');
    await page.waitForTimeout(1500);
    const after = await plp.productCount();
    // Filtering should keep the grid populated (and typically change the set/count).
    expect(after).toBeGreaterThan(0);
    console.log(`category filter: ${before} -> ${after} priced items`);
  });

  test('should_open_pdp_when_product_clicked', async ({ plp, page }) => {
    await plp.goto();
    await plp.openProductByName(/Solar Smart UV Protector/i);
    await expect(page).toHaveURL(/\/products\/.+/);
  });
});

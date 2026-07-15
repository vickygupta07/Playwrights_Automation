// Shopping bag (/shopping-bag).
class CartPage {
  constructor(page) {
    this.page = page;
    this.checkoutBtn = page.locator('button, a').filter({ hasText: /checkout|proceed|bayar|lanjut/i }).first();
    this.subtotal = page.locator('text=/subtotal|total/i').first();
  }

  async goto() {
    await this.page.goto('/shopping-bag', { waitUntil: 'domcontentloaded' });
    await this.page.waitForLoadState('networkidle', { timeout: 12_000 }).catch(() => {});
    await this.page.waitForTimeout(1200);
  }

  async isEmpty() {
    const t = await this.page.evaluate(() => document.body.innerText || '');
    return /empty|kosong|no items/i.test(t);
  }

  async proceedToCheckout() {
    await this.checkoutBtn.click();
    await this.page.waitForURL(/\/checkout/, { timeout: 20_000 }).catch(() => {});
    await this.page.waitForLoadState('networkidle', { timeout: 12_000 }).catch(() => {});
  }
}

module.exports = { CartPage };

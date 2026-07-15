// Product Detail Page (/products/{id}-{slug}).
class PdpPage {
  constructor(page) {
    this.page = page;
    this.price = page.locator('text=/Rp\\s?[\\d.,]+/').first();
    this.addToBag = page.locator('button, [role=button]').filter({ hasText: /add to bag|add to cart/i }).first();
    this.buyNow = page.locator('button, [role=button]').filter({ hasText: /buy now/i }).first();
    this.cartLink = page.locator('a[href="/shopping-bag"]').first();
  }

  variant(nameRegex) {
    return this.page.locator('button, [role=button], label').filter({ hasText: nameRegex }).first();
  }

  async cartCount() {
    const t = (await this.cartLink.innerText().catch(() => '')).match(/\d+/);
    return t ? parseInt(t[0], 10) : 0;
  }

  async addToBagAndGetCounts() {
    const before = await this.cartCount();
    await this.addToBag.click();
    await this.page.waitForTimeout(2500);
    const after = await this.cartCount();
    return { before, after };
  }
}

module.exports = { PdpPage };

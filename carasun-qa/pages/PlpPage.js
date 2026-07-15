// Product Listing Page (/products). Cards are Vue click-handlers, not <a> links.
class PlpPage {
  constructor(page) {
    this.page = page;
    this.prices = page.locator('text=/Rp\\s?[\\d.,]+/');
    this.categoryTab = (name) => page.getByRole('button', { name: new RegExp('^' + name + '$', 'i') }).first();
    this.addButtons = page.getByRole('button', { name: /^Add(\s|$|\+|to Bag)/i });
  }

  async goto() {
    await this.page.goto('/products', { waitUntil: 'domcontentloaded' });
    await this.page.waitForLoadState('networkidle', { timeout: 12_000 }).catch(() => {});
    await this.page.waitForTimeout(1200);
  }

  async productCount() {
    return this.prices.count();
  }

  async selectCategory(name) {
    await this.categoryTab(name).click();
    await this.page.waitForTimeout(1500);
  }

  async openProductByName(nameRegex) {
    await this.page.getByText(nameRegex).first().click();
    await this.page.waitForURL(/\/products\//, { timeout: 20_000 });
  }
}

module.exports = { PlpPage };

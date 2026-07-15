// Home page (/).
class HomePage {
  constructor(page) {
    this.page = page;
    this.categoryTabs = ['Face', 'Body', 'Lips'];
    this.shopNow = page.getByRole('link', { name: /shop now|start shopping/i }).first();
  }

  async goto() {
    await this.page.goto('/', { waitUntil: 'domcontentloaded' });
    await this.page.waitForLoadState('networkidle', { timeout: 12_000 }).catch(() => {});
  }

  async isAuthenticated() {
    const t = await this.page.evaluate(() => document.body.innerText || '');
    return /Logout|My Orders/i.test(t);
  }
}

module.exports = { HomePage };

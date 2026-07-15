// Account area pages: Orders, Wishlist, Saved Address.
class AccountPage {
  constructor(page) {
    this.page = page;
  }

  async gotoOrders() {
    await this.page.goto('/orders', { waitUntil: 'domcontentloaded' });
    await this.page.waitForLoadState('networkidle', { timeout: 12_000 }).catch(() => {});
  }
  async gotoWishlist() {
    await this.page.goto('/wishlist', { waitUntil: 'domcontentloaded' });
    await this.page.waitForLoadState('networkidle', { timeout: 12_000 }).catch(() => {});
  }
  async gotoSavedAddress() {
    await this.page.goto('/saved-address', { waitUntil: 'domcontentloaded' });
    await this.page.waitForLoadState('networkidle', { timeout: 12_000 }).catch(() => {});
  }

  async bodyText() {
    return this.page.evaluate(() => (document.body.innerText || '').replace(/\s+/g, ' '));
  }
}

module.exports = { AccountPage };

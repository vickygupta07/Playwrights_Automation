// Shared header: nav links, search, cart badge, account icon.
class HeaderComponent {
  constructor(page) {
    this.page = page;
    this.cartLink = page.locator('a[href="/shopping-bag"]').first();
    this.searchIcon = page.locator('header [class*="search" i], header button').first();
    this.searchInput = page.locator('input[placeholder*="Search" i], input[placeholder*="Cari" i]').first();
  }

  navLink(name) {
    return this.page.getByRole('link', { name: new RegExp('^' + name + '$', 'i') }).first();
  }

  async cartBadgeText() {
    return (await this.cartLink.innerText().catch(() => '')).replace(/\s+/g, '').trim();
  }

  async cartCount() {
    const t = await this.cartBadgeText();
    const m = t.match(/\d+/);
    return m ? parseInt(m[0], 10) : 0;
  }

  async search(term) {
    // Reveal the collapsed search input via the header search control, then query.
    await this.page.locator('header').getByRole('button').first().click().catch(() => {});
    const input = this.searchInput;
    await input.waitFor({ timeout: 8_000 });
    await input.click();
    await input.fill(term);
    await input.press('Enter');
    await this.page.waitForLoadState('networkidle', { timeout: 12_000 }).catch(() => {});
  }
}

module.exports = { HeaderComponent };

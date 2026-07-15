// Checkout (/checkout). Drives address/shipping -> payment method (Virtual Account) -> place order.
// Selectors are defensive because the checkout UI was mapped live; adjust here if the flow changes.
const data = require('../utils/testData');

class CheckoutPage {
  constructor(page) {
    this.page = page;
    this.addressBlock = page.locator('text=/address|alamat/i').first();
    this.placeOrderBtn = page
      .locator('button, [role=button]')
      .filter({ hasText: /place order|bayar sekarang|buat pesanan|pay now|checkout/i })
      .first();
  }

  async isOnAddressStep() {
    const t = await this.page.evaluate(() => document.body.innerText || '');
    return /address|shipping|alamat|pengiriman/i.test(t);
  }

  /** Select a shipping option if a chooser is present (best-effort). */
  async chooseShippingIfPresent() {
    const ship = this.page.locator('text=/pilih pengiriman|choose shipping|kurir|courier|reguler|regular/i').first();
    if (await ship.count()) {
      await ship.click().catch(() => {});
      await this.page.waitForTimeout(1500);
      // pick first courier option in any opened list
      const opt = this.page.locator('[role=option], li, label').filter({ hasText: /reguler|regular|jne|sicepat|anteraja|gosend/i }).first();
      if (await opt.count()) await opt.click().catch(() => {});
      await this.page.waitForTimeout(1500);
    }
  }

  async selectVirtualAccount() {
    // Open payment method section then pick a Virtual Account / bank option.
    const payToggle = this.page.locator('text=/payment method|metode pembayaran|pilih pembayaran|pembayaran/i').first();
    if (await payToggle.count()) { await payToggle.click().catch(() => {}); await this.page.waitForTimeout(1500); }
    const va = this.page.locator('*').filter({ hasText: data.paymentMethod }).last();
    await va.scrollIntoViewIfNeeded().catch(() => {});
    await va.click({ timeout: 10_000 }).catch(() => {});
    await this.page.waitForTimeout(1500);
    // Some UIs list specific banks under VA — pick the first bank.
    const bank = this.page.locator('text=/BCA|BNI|BRI|Mandiri|Permata/i').first();
    if (await bank.count()) await bank.click().catch(() => {});
    await this.page.waitForTimeout(1000);
  }

  async placeOrder() {
    await this.placeOrderBtn.scrollIntoViewIfNeeded().catch(() => {});
    await this.placeOrderBtn.click();
    await this.page.waitForLoadState('networkidle', { timeout: 20_000 }).catch(() => {});
    await this.page.waitForTimeout(3000);
  }

  /** Extract a VA number / order confirmation text if shown. */
  async confirmationText() {
    return this.page.evaluate(() => (document.body.innerText || '').replace(/\s+/g, ' ').slice(0, 400));
  }
}

module.exports = { CheckoutPage };

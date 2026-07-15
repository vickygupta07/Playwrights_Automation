// Custom fixtures: page objects + console/network collectors, wired once and reused by all specs.
const base = require('@playwright/test');
const { attachCollectors } = require('../utils/consoleNetwork');
const { LoginPage } = require('../pages/LoginPage');
const { HeaderComponent } = require('../pages/HeaderComponent');
const { HomePage } = require('../pages/HomePage');
const { PlpPage } = require('../pages/PlpPage');
const { PdpPage } = require('../pages/PdpPage');
const { CartPage } = require('../pages/CartPage');
const { CheckoutPage } = require('../pages/CheckoutPage');
const { AccountPage } = require('../pages/AccountPage');

const test = base.test.extend({
  collectors: async ({ page }, use) => {
    await use(attachCollectors(page));
  },
  loginPage: async ({ page }, use) => { await use(new LoginPage(page)); },
  header: async ({ page }, use) => { await use(new HeaderComponent(page)); },
  home: async ({ page }, use) => { await use(new HomePage(page)); },
  plp: async ({ page }, use) => { await use(new PlpPage(page)); },
  pdp: async ({ page }, use) => { await use(new PdpPage(page)); },
  cart: async ({ page }, use) => { await use(new CartPage(page)); },
  checkout: async ({ page }, use) => { await use(new CheckoutPage(page)); },
  account: async ({ page }, use) => { await use(new AccountPage(page)); },
});

module.exports = { test, expect: base.expect };

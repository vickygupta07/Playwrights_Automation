# Carasun QA — Playwright Functional Suite

Reusable Playwright (JS) framework for functional + regression testing of the Carasun brand site (UAT).

## Structure
```
carasun-qa/
  playwright.config.js     # baseURL, storageState, trace/screenshot/video on failure, HEADED toggle
  global-setup.js          # ensures a valid auth state; reuses it, else fresh SSO login (WhatsApp + OTP <UAT OTP — see .env>)
  .auth-state.json         # saved authenticated storageState (gitignore in real repos — contains a token)
  fixtures/pageFixtures.js # page objects + console/network collectors as test fixtures
  pages/                   # LoginPage, HeaderComponent, HomePage, PlpPage, PdpPage, CartPage, CheckoutPage, AccountPage
  utils/                   # testData.js (creds/routes/data), consoleNetwork.js (error collectors)
  tests/                   # login, search, plp, pdp, cart-checkout, ui-health .spec.js
  place-va-order.js        # GUARDED manual script: places ONE real VA order. NOT part of `npx playwright test`.
```

## Setup
```bash
npm install
npx playwright install chromium
cp carasun-qa/.env.example carasun-qa/.env   # then fill in real CARASUN_* values
```
Credentials/OTP are read from environment (`carasun-qa/.env`, auto-loaded by the config) — nothing sensitive is committed. `.env` and the generated `.auth-state.json` are gitignored.

## Run
```bash
npx playwright test                       # full suite (headless)
HEADED=1 npx playwright test               # watch it run
npx playwright test tests/plp.spec.js      # one spec
npx playwright test --grep-invert "@happy" # skip the OTP-sending happy-path login (avoids sending a WhatsApp OTP)
npx playwright show-report                 # open HTML report
npx playwright show-trace test-results/<...>/trace.zip
```

## Auth model
- `global-setup` reuses `.auth-state.json` if its `token` cookie is unexpired (no OTP sent).
- If missing/expired it performs a real SSO login: `#username` + password → **WhatsApp** verification → 6-box OTP `<UAT OTP — see .env>` (auto-verifies) → redirect. Then saves state.
- Login tests use a fresh anonymous context (`test.use({ storageState: emptyt })`).

## Scope (assumed from recon, approved)
- **In:** Login/OTP, Search, PLP, PDP, Cart, Checkout (incl. authorized VA payment), Account (Orders/Wishlist/Saved Address), content pages, console/network health.
- **Out:** real payment settlement, Facebook/Google social login, Instagram feed, Account Settings (separate `soco-web` app), Register.

## Notes
- Credentials/OTP are read from environment via `carasun-qa/.env` (see `.env.example`); `utils/testData.js` only references `process.env`.
- `place-va-order.js` mutates order data — run manually only.
- Two suite tests intentionally **fail** because they surface real defects (search 504 / no-filter; wishlist 404). See `BUG_REPORT.md`.

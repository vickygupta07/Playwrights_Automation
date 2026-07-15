# Carasun Brand Site — Functional Bug-Hunt Report
**Tester:** QA Automation (Playwright, JS) · **Date:** 2026-07-15 · **Env:** UAT
**AUT:** https://uat-spiderman-web-carasun.sociolabs.io/ · **API:** spiderman-ms-spiderman.sociolabs.io · **Auth SSO:** spiderman-soco-central-login.sociolabs.io
**Account:** <test account — see .env> (role: community) · **Method:** POM suite (`carasun-qa/`) + guided headed exploratory session.

> Evidence lives in `/Users/vicky/qa-evidence/e2e/` (screenshots, videos) and `carasun-qa/test-results/` (Playwright traces). Open a trace with `npx playwright show-trace <trace.zip>`.

---

## Confirmed Bugs

### BUG-01 — Product search is broken: keyword-search APIs 504, PLP silently returns the full catalog
- **Severity:** High · **Priority:** P1 · **Module:** Search
- **Steps to Reproduce:**
  1. Log in and open `/products`.
  2. Open the header search, type `sunscreen`, press Enter. Observe results + Network tab.
  3. Repeat with a gibberish term `zzxqnomatch123`.
- **Expected:** Valid term returns only matching products; a no-match term shows an empty/"no results" state.
- **Actual:** For **both** terms the page shows the **same full 11-product catalog**. The keyword-search endpoints fail:
  - `GET /soco/global-search` → **504**
  - `GET /soco/global-search/count` → **504**
  - `GET /catalog/v3/search` → **504**
  The UI falls back to the unfiltered brand catalog (`/catalog/search?filter={"brand.slug":"15200_carasun"}` → 200), so search **never filters** and gibberish never yields an empty state.
- **Evidence:** `qa-evidence/e2e/search-nomatch.png`; failing test `search.spec.js › should_show_empty_state_when_no_match` (trace in `test-results/`).
- **Suspected root cause:** The `soco/global-search` / `catalog/v3/search` service is timing out (gateway 504, likely upstream unavailable/slow). Front-end masks the failure by rendering the default catalog instead of surfacing an error or empty state. (Matches the earlier `catalog/v3/search → 504` seen on 09-Jul.)

### BUG-02 — Wishlist is non-functional: `/wishlists` APIs return 404 (intermittently 422)
- **Severity:** High · **Priority:** P2 · **Module:** Account / Wishlist · **Jira:** already filed **SPID-349**
- **Steps to Reproduce:**
  1. Log in, open `/wishlist`. Observe Network + Console.
- **Expected:** `GET /wishlists` and `/wishlists/count` return 200 (empty list/0 when none); page reflects real data.
- **Actual:** `GET /wishlists` → **404** and `GET /wishlists/count` → **404** on load (observed **422** on `/wishlists` during checkout). UI shows a permanent empty state ("Wishlist kamu masih kosong"); the feature cannot load or persist wishlist items.
- **Evidence:** failing test `ui-health.spec.js › ...on_wishlist` (trace); prior evidence in SPID-349.
- **Suspected root cause:** Wishlist endpoints not routed/implemented for the Carasun microsite/tenant. Inconsistent 404 vs 422 suggests missing route vs. validation-layer rejection depending on call context.

### Baseline (already filed — re-confirmed, not re-raised)
| ID | Issue | Jira |
|----|-------|------|
| — | Anonymous load calls `/users/me` → 401 | SPID-344 |
| — | Anonymous load calls `/carts/me/count` → 401 | SPID-345 |
| — | Instagram feed media → 10× 403 (cdninstagram) | SPID-346 |

---

## Suspected Issues (need more runs / product confirmation)

### SUS-01 — Place Order (Virtual Account) intermittently does not complete on first attempt
- **Severity:** Medium · **Module:** Checkout
- **Observation:** Across attempts, `POST /orders/me` was fired but on 1–2 tries the button sat on **"Processing…"** and then reverted to **"Place Order"** with **no order created and no navigation** to the payment page. A subsequent attempt completed cleanly (see VERIFIED below). Could be UAT latency or a genuine intermittent hang / missing error handling on a failed/slow `POST /orders/me`.
- **Expected:** Every valid submission either completes (→ payment page) or shows an explicit error; it should never silently return to checkout.
- **Evidence:** `qa-evidence/e2e/va-processing-*.png`, run logs (`place-va-order.js`).
- **Next step:** Re-run 10× and measure `POST /orders/me` latency/failure rate.

### SUS-02 — Order Summary label "Subtotal (1)" while quantity is 6–7 pcs
- **Severity:** Low (cosmetic) · **Module:** Cart/Checkout
- **Observation:** With 6–7 units of one product in the bag, the summary reads "Subtotal (1)". The "(1)" appears to count **distinct line-items**, not quantity, which can read as a quantity/price mismatch to users.
- **Evidence:** `qa-evidence/e2e/va-1-options.png`.

---

## VERIFIED working (happy paths)
- **Login (SSO):** username + `<valid password — see .env>` → WhatsApp verification → OTP `<UAT OTP — see .env>` (6-box) → redirect to Carasun. ✅
- **Login negatives:** wrong password → `401 "Wrong Password Entered"`; empty fields → submit button correctly **disabled**; SQLi/XSS in username → not executed, no auth. ✅
- **PLP** renders products; **category filter** (Face/Body/Lips) keeps grid populated. ✅
- **PDP** shows price/variants; **Add to Bag** increments cart badge; rapid double-click does not mass-duplicate. ✅
- **Cart** shows items + subtotal; persists on refresh; **Checkout** reaches address/delivery/payment. ✅
- **Checkout + Virtual Account payment (authorized):** order placed successfully →
  **Order Ref `UXOMEDLHJ`, BNI VA `9880788191644118`, Total `Rp 768.000`**, waiting-payment page with instructions. ✅ (`qa-evidence/e2e/va-order-confirmed.png`)
- **Content/nav/account pages** (About, Community, Find Us, Contact Us, FAQ, Privacy, Terms, Orders, Saved Address) load 200 with no app-owned API errors. ✅

---

## Test-environment / data notes (NOT product bugs)
- Provided password `Test@123` was **invalid** (`401 "Wrong Password Entered. Please click Forgot Password"`); correct password is **`<valid password — see .env>`** (used thereafter).
- The prompt's in-scope/out-of-scope lists were left as example placeholders; scope was assumed from recon (see README) and approved.
- `search.spec.js › should_return_results_when_valid_term` is a **false-positive pass** — it sees products only because of the BUG-01 fallback, not real search. Kept as a marker; pair it with BUG-01.

## Blockers
- None. (Login was momentarily blocked by wrong test-password; resolved with `<valid password — see .env>`.)

---

## Data mutations made during this session (per no-destructive policy)
- Added the test product to the cart multiple times (reversible).
- **Placed 1 confirmed VA order** (`UXOMEDLHJ`, unpaid → expires) — explicitly authorized. At most one earlier incomplete attempt may have created an extra unpaid waiting-order.
- No deletions, no profile/account changes, no real payment settled.

# Playwrights_Automation

Playwright automation for the **Carasun brand site** (UAT) — `https://uat-spiderman-web-carasun.sociolabs.io/`.

## Scripts (`carasun/`)

| Script | What it does |
|--------|--------------|
| `initial-load.js` | Anonymous home load — captures every XHR/fetch, flags 4xx/5xx, duplicate calls, console errors. |
| `recon.js` | Logged-in DOM recon — dumps nav links, product links, buttons, login state. |
| `e2e.js` | Full logged-in E2E suite (headed + video). Home, nav/content pages, PLP, PDP, add-to-bag, cart, checkout (stops before payment), account pages, responsive smoke. |

## Setup

```bash
npm install
npx playwright install chromium
cp carasun/cookies.example.txt carasun/cookies.txt   # then paste a real logged-in token
```

Get the cookie string from DevTools → Network → any request to `spiderman-ms-spiderman.sociolabs.io` → copy the `Cookie` header. The loader needs at least the `token` and `session_id` cookies. **`cookies.txt` is gitignored — never commit a real token.**

## Run

```bash
npm run initial-load        # anonymous API-load audit
npm run recon               # logged-in selector recon
npm run e2e                 # headed E2E (set HEADED=0 for headless/CI)
```

Artifacts (screenshots, videos, JSON results) are written to `carasun/output/` (gitignored).

## Safety

The E2E suite is **non-destructive**: it adds items to the bag and navigates into checkout to verify the flow, but **stops before submitting any payment or placing an order**, and makes no account/profile changes.

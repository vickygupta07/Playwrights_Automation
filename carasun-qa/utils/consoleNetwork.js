// Attaches console-error and failed-network collectors to a page.
// Ignores known third-party noise (Instagram CDN, analytics) so we only flag the app's own failures.
const THIRD_PARTY = /cdninstagram|facebook|fbcdn|google|googletagmanager|hotjar|tiktok|analytics|clarity|doubleclick/i;

function attachCollectors(page) {
  const consoleErrors = [];
  const failedResponses = [];

  page.on('console', (msg) => {
    if (msg.type() === 'error') consoleErrors.push(msg.text().slice(0, 300));
  });
  page.on('response', (res) => {
    const url = res.url();
    if (res.status() >= 400 && /sociolabs\.io/.test(url) && !THIRD_PARTY.test(url)) {
      failedResponses.push(`${res.status()} ${res.request().method()} ${url.split('?')[0]}`);
    }
  });

  return {
    consoleErrors,
    failedResponses,
    /** app-owned failed API calls, de-duped */
    appFailures: () => [...new Set(failedResponses)],
    /** console errors excluding known third-party noise */
    appConsoleErrors: () => [...new Set(consoleErrors)].filter((t) => !THIRD_PARTY.test(t)),
  };
}

module.exports = { attachCollectors, THIRD_PARTY };

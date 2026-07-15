// Parse the local cookies.txt (a browser Cookie header string) into Playwright cookie objects.
// cookies.txt is gitignored — copy cookies.example.txt to cookies.txt and paste a real token.
const fs = require('fs');
const path = require('path');

function loadCookies() {
  const file = path.join(__dirname, 'cookies.txt');
  if (!fs.existsSync(file)) {
    throw new Error('carasun/cookies.txt not found — copy cookies.example.txt to cookies.txt and add a real token');
  }
  const raw = fs.readFileSync(file, 'utf8')
    .split('\n').filter(l => !l.trim().startsWith('#')).join('\n').trim();
  return raw.split(/;\s*/).filter(Boolean).map(pair => {
    const i = pair.indexOf('=');
    const name = pair.slice(0, i).trim();
    const value = pair.slice(i + 1);
    return { name, value, domain: '.sociolabs.io', path: '/', httpOnly: false, secure: true, sameSite: 'Lax' };
  });
}

module.exports = { loadCookies };

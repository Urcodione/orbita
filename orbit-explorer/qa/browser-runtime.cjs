/* Optional preload for the existing browser suites on machines without the
   legacy /usr/bin/google-chrome path. Explicit CHROME_BIN takes precedence. */
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { chromium } = require('./node_modules/playwright');
const candidates = [process.env.CHROME_BIN, '/usr/bin/google-chrome', chromium.executablePath()];
const cache = path.join(os.homedir(), '.cache', 'ms-playwright');
if (fs.existsSync(cache)) {
  for (const entry of fs.readdirSync(cache).filter(x => /^chromium-\d+$/.test(x)).sort().reverse()) {
    candidates.push(path.join(cache, entry, 'chrome-linux64', 'chrome'));
    candidates.push(path.join(cache, entry, 'chrome-linux', 'chrome'));
  }
}
const executablePath = candidates.find(p => p && fs.existsSync(p));
const launch = chromium.launch.bind(chromium);
chromium.launch = options => launch({ ...options, ...(executablePath ? { executablePath } : {}) });

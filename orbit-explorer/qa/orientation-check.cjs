'use strict';
require('./browser-runtime.cjs');
const { chromium } = require('./node_modules/playwright');
const assert = require('node:assert/strict');
const fs = require('node:fs'), path = require('node:path'), Save = require('./save-slot.cjs');
(async () => {
  const browser = await chromium.launch({ headless: true, args: ['--no-sandbox'] });
  const rows = [], errors = [], out = path.join(__dirname, 'orientation-artifacts');
  fs.mkdirSync(out, { recursive: true });
  try {
    const page = await browser.newPage({ reducedMotion: 'reduce' });
    page.on('pageerror', error => errors.push(error.message));
    await page.goto('file://' + path.resolve(__dirname, '../index.html'));
    await page.waitForFunction(() => window.orbitApp);
    const seed = await page.evaluate(() => {
      const state = OrbitEngine.create('qa-orientation');
      for (const action of ['campaignIntro', 'guideSkip']) OrbitEngine.dispatch(state, action);
      return { state, tab: 'galaxy', selected: state.location.planetId, shipDetail: { mode: 'exterior' } };
    });
    for (const [width, height] of [[390,844],[320,568],[844,390],[736,414],[568,320],[390,844]]) {
      await page.setViewportSize({ width, height });
      await Save.load(page, seed);
      for (const screen of ['system', 'galaxy', 'universe', 'ship', 'explore']) {
        if (['system','galaxy','universe'].includes(screen)) await page.locator('#og-map-levels [data-map-level="' + screen + '"]').click();
        else await page.locator('.og-tabs [data-tab="' + screen + '"]').click();
        await page.waitForTimeout(350);
        const result = await page.evaluate(() => {
          const root = document.querySelector('#orbit-game'), style = getComputedStyle(root);
          const visible = selector => [...document.querySelectorAll(selector)].filter(el => el.getBoundingClientRect().width && !el.closest('[hidden]'));
          const label = el => el.getAttribute('aria-label') || el.textContent.trim();
          const inBounds = el => { const r = el.getBoundingClientRect(); return r.left >= -1 && r.top >= -1 && r.right <= innerWidth + 1 && r.bottom <= innerHeight + 1; };
          const controls = visible('#og-map button');
          return {
            overflow: document.documentElement.scrollWidth > innerWidth,
            theme: style.getPropertyValue('--og-heading-font').trim(), background: style.backgroundColor,
            clippedHeader: visible('.og-header .og-brand, .og-header button, .og-tabs button').filter(el => !inBounds(el)).map(label),
            clippedDestinations: controls.filter(el => !inBounds(el)).map(label),
            blocked: controls.filter(el => { const r = el.getBoundingClientRect(); return !el.contains(document.elementFromPoint(r.x + r.width/2, r.y + r.height/2)); }).map(label)
          };
        });
        rows.push({ width, height, screen, ...result });
        await page.screenshot({ path: path.join(out, screen + '-' + width + '.png') });
      }
    }
    fs.writeFileSync(path.join(out,'review.json'), JSON.stringify({ rows, errors }, null, 2));
    for (const row of rows) {
      const name = row.screen + '-' + row.width;
      assert.equal(row.overflow, false, name + ': overflow');
      assert.match(row.theme, /Georgia/, name + ': theme');
      assert.equal(row.background, 'rgb(7, 18, 15)', name + ': background');
      for (const key of ['clippedHeader','clippedDestinations','blocked']) assert.deepEqual(row[key], [], name + ': ' + key);
    }
    assert.deepEqual(errors, []);
    console.log('PASS orientation: 30 screen/viewport combinations, theme, touch targets, header and portrait restoration');
  } finally { await browser.close(); }
})().catch(error => { console.error(error); process.exitCode = 1; });

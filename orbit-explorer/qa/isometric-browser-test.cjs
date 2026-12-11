const { chromium } = require('./node_modules/playwright');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const Save = require('./save-slot.cjs');
const out = path.join(__dirname, 'isometric-artifacts');
fs.mkdirSync(out, { recursive: true });

(async () => {
  const browser = await chromium.launch({ ...(process.env.CHROME_BIN ? { executablePath: process.env.CHROME_BIN } : {}), headless: true, args: ['--no-sandbox', '--disable-dev-shm-usage'] });
  try {
    const animated = process.env.ORBIT_QA_MOTION === '1';
    const page = await browser.newPage({ viewport: { width: 390, height: 844 }, reducedMotion: animated ? 'no-preference' : 'reduce' });
    const errors = []; page.on('pageerror', error => errors.push(error.message));
    await page.goto('file://' + path.resolve(__dirname, '../index.html'));
    await page.waitForFunction(() => window.orbitApp && window.OrbitEngine?.expeditionView);
    await Save.load(page, await page.evaluate(() => {
      const s = OrbitEngine.create('qa-isometric-art');
      for (const action of ['campaignIntro', 'guideSkip']) assertAction(action);
      function assertAction(action) { const result = OrbitEngine.dispatch(s, action); if (!result.ok) throw new Error(result.reason || action); }
      return { state: s, tab: 'explore', selected: s.location.planetId, shipDetail: { mode: 'exterior' } };
    }));
    if (await page.locator('[data-story-action="skip"]').count()) await page.locator('[data-story-action="skip"]').click();
    await page.locator('[data-action="scan"]:visible').first().click();
    await page.locator('#og-sheet-backdrop [data-action="explore"]:visible').first().click();
    await page.locator('[data-action="expeditionScan"]:visible').first().click();
    await page.waitForFunction(() => document.getElementById('og-field-cells').dataset.projection === 'planar');
    await page.waitForTimeout(2800); // Let the landing receipt finish before the visual captures.
    for (const [width, height] of [[390, 844], [1440, 900], [320, 568], [736, 900]]) {
      await page.setViewportSize({ width, height }); await page.waitForTimeout(250);
      const checked = await page.evaluate(() => {
        const canvas = document.getElementById('og-field-canvas'), board = canvas.getBoundingClientRect();
        const view = OrbitEngine.expeditionView(orbitApp.getState());
        const renderer = Object.assign(Object.create(OrbitExpeditionScene.prototype), { width: board.width, height: board.height, position: view.position, data: { view } });
        const failures = [];
        for (const cell of view.cells.filter(cell => cell.moveAllowed)) {
          const point = renderer.project(cell.x, cell.y), button = document.querySelector('[data-expedition-x="' + cell.x + '"][data-expedition-y="' + cell.y + '"]'), rect = button.getBoundingClientRect();
          if (Math.abs(rect.left + rect.width / 2 - board.left - point.x) > 1 || Math.abs(rect.top + rect.height / 2 - board.top - point.y) > 1) failures.push('misaligned ' + cell.x + ',' + cell.y);
          if (document.elementFromPoint(board.left + point.x, board.top + point.y)?.closest('button') !== button) failures.push('obscured ' + cell.x + ',' + cell.y);
        }
        return { failures, width: board.width, height: board.height };
      });
      assert.deepEqual(checked.failures, [], JSON.stringify({ width, checked }));
      assert.ok(checked.width >= 250 && checked.height >= 120, JSON.stringify(checked));
      await page.screenshot({ path: path.join(out, 'expedition-' + width + '.png') });
    }
    await page.setViewportSize({ width: 390, height: 844 }); await page.waitForTimeout(100);
    const before = await page.evaluate(() => OrbitEngine.expeditionView(orbitApp.getState()));
    const target = before.cells.find(cell => cell.moveAllowed);
    assert.ok(target, 'the initial expedition has a reachable neighbor');
    await page.locator('[data-expedition-x="' + target.x + '"][data-expedition-y="' + target.y + '"]').click();
    const after = await page.evaluate(() => OrbitEngine.expeditionView(orbitApp.getState()));
    assert.deepEqual(after.position, { x: target.x, y: target.y });
    assert.ok(after.reserve < before.reserve, 'clicking a diamond performs the real move');
    if(animated){
      await page.waitForTimeout(140);
      await page.screenshot({path:path.join(out,'rover-moving.png')});
      await page.waitForTimeout(600);
      await page.screenshot({path:path.join(out,'rover-stopped.png')});
    }
    await page.setViewportSize({ width: 1440, height: 900 }); await page.waitForTimeout(100);
    const cellsBefore = after.turns;
    await page.locator('#og-field-canvas').click({ position: { x: 2, y: 2 }, force: true });
    const outside = await page.evaluate(() => OrbitEngine.expeditionView(orbitApp.getState()));
    assert.equal(outside.turns, cellsBefore, 'empty screen corners cannot select a cell');
    assert.deepEqual(errors, []);
    console.log('PASS isometric touch alignment, responsive layouts, real movement and empty corners');
  } finally { await browser.close(); }
})().catch(error => { console.error(error); process.exitCode = 1; });

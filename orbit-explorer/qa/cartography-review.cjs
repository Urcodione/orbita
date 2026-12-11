/* Focused visual and interaction review of cartography. Uses only real journeys and map controls. */
'use strict';
require('./browser-runtime.cjs');
const { chromium } = require('./node_modules/playwright');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const Save = require('./save-slot.cjs');
const out = path.join(__dirname, 'cartography-artifacts');
const biomes = ['forest', 'volcanic', 'ice', 'desert', 'ocean', 'crystal', 'gas', 'magma', 'toxic', 'rogue'];
fs.mkdirSync(out, { recursive: true });

(async () => {
  const browser = await chromium.launch({ headless: true, args: ['--no-sandbox', '--disable-dev-shm-usage'] });
  const checks = [], captures = [], errors = [];
  try {
    const page = await browser.newPage({ viewport: { width: 1440, height: 900 }, reducedMotion: 'reduce' });
    page.setDefaultTimeout(12000); page.on('pageerror', error => errors.push(error.message));
    await page.goto(process.env.ORBIT_QA_URL || 'file://' + path.resolve(__dirname, '../index.html'));
    await page.waitForFunction(() => window.orbitApp && window.OrbitEngine);
    const journeys = await page.evaluate(wanted => {
      const result = { base: null, biomes: {} };
      for (let i = 0; i < 12; i++) {
        const state = OrbitEngine.create('qa-cartography-review-' + i);
        for (const action of ['campaignIntro', 'guideSkip']) {
          const r = OrbitEngine.dispatch(state, action); if (!r.ok) throw Error(action + ': ' + r.message);
        }
        const snapshot = { state, tab: 'galaxy', mapLevel: 'system', selected: state.location.planetId, shipDetail: { mode: 'exterior' } };
        if (!result.base) result.base = snapshot;
        for (const planet of state.galaxy.planets) if (wanted.includes(planet.biome) && !result.biomes[planet.biome])
          result.biomes[planet.biome] = { ...snapshot, selected: planet.id, selectedSystem: planet.systemId };
        if (wanted.every(b => result.biomes[b])) break;
      }
      return result;
    }, biomes);
    assert.deepEqual(biomes.filter(b => !journeys.biomes[b]), [], 'seeded journeys cover every biome without changing their planets');

    const settle = async () => {
      await page.waitForFunction(() => window.OrbitArt && document.getElementById('og-map'));
      await page.evaluate(async () => {
        const keys = ['worldsDiorama', 'starsDiorama', 'galaxies', 'phenomena', 'stationDiorama', 'irisDiorama', 'galaxyDiorama', 'warpForge', 'warpVerdant', 'warpAbyss'];
        await Promise.all(keys.map(key => {
          const im = OrbitArt.images[key];
          if (!im) throw Error('Missing illustration: ' + key);
          if (im.complete) { if (!im.naturalWidth) throw Error('Illustration did not decode: ' + key); return Promise.resolve(); }
          return new Promise((resolve, reject) => {
            im.addEventListener('load', resolve, { once: true });
            im.addEventListener('error', () => reject(Error('Illustration failed: ' + key)), { once: true });
          });
        }));
      });
      await page.waitForTimeout(350);
    };
    const shot = async name => { await settle(); await page.screenshot({ path: path.join(out, name + '.png') }); captures.push(name); };
    const level = async name => { await page.locator('#og-map-levels [data-map-level="' + name + '"]').click(); await settle(); };
    const close = async () => { if (await page.locator('[data-action="close-sheet"]:visible').count()) await page.locator('[data-action="close-sheet"]:visible').first().click(); };
    const inspectMap = async name => {
      const result = await page.evaluate(() => {
        const game = document.getElementById('orbit-game').getBoundingClientRect(), elements = [...document.querySelectorAll('#og-map button')];
        const nodes = elements.filter(el => { const s = getComputedStyle(el), r = el.getBoundingClientRect(); return !el.closest('[hidden]') && s.visibility !== 'hidden' && r.width && r.height; }).map(el => {
          const r = el.getBoundingClientRect(), x = r.left + r.width / 2, y = r.top + r.height / 2, hit = document.elementFromPoint(x, y);
          return { id: el.dataset.select || el.dataset.system || el.dataset.destination || el.dataset.action,
            label: el.getAttribute('aria-label') || el.textContent.trim(), x, y, width: r.width, height: r.height,
            radius: parseFloat(el.style.getPropertyValue('--og-node-radius')) || 0,
            ownsCenter: el === hit || el.contains(hit),
            coveredBy: el === hit || el.contains(hit) ? null : { tag: hit?.tagName, className: hit?.className, label: hit?.closest('button')?.getAttribute('aria-label') || hit?.textContent?.trim().slice(0, 100) },
            inBounds: r.left >= game.left - 1 && r.top >= game.top - 1 && r.right <= game.right + 1 && r.bottom <= game.bottom + 1 };
        });
        const captions = [...document.querySelectorAll('#og-map .og-nav-caption')].filter(el => {
          const r = el.getBoundingClientRect(), style = getComputedStyle(el);
          return !el.hidden && !el.closest('[hidden]') && style.visibility !== 'hidden' && r.width && r.height;
        }).map(el => {
          const r = el.getBoundingClientRect(), parts = [...el.children];
          const within = box => box.left >= r.left - 1.5 && box.top >= r.top - 1.5 && box.right <= r.right + 1.5 && box.bottom <= r.bottom + 1.5;
          // Range bounds include the rendered text after wrapping and CSS text-transform,
          // unlike a child's fixed CSS box, which can hide an overflowing last line.
          const textBounds = (parts.length ? parts : [el]).map(part => {
            const range = document.createRange(); range.selectNodeContents(part);
            const box = range.getBoundingClientRect(); return { text: part.textContent.trim(), fits: within(box), rect: { x: box.x, y: box.y, width: box.width, height: box.height } };
          });
          return { text: el.textContent.trim(), rect: { x: r.x, y: r.y, width: r.width, height: r.height }, textBounds,
            inBounds: r.left >= game.left - 1 && r.top >= game.top - 1 && r.right <= game.right + 1 && r.bottom <= game.bottom + 1,
            contentFits: textBounds.every(part => part.fits) };
        });
        return { level: orbitApp.getView().mapLevel, nodes, captions, viewport: [innerWidth, innerHeight], overflow: document.documentElement.scrollWidth > innerWidth + 1 };
      });
      checks.push({ name, ...result });
      if(result.nodes.some(n=>!n.ownsCenter||!n.inBounds)||result.captions.some(c=>!c.inBounds||!c.contentFits))await page.screenshot({path:path.join(out,'failure-'+name+'.png')});
      assert.equal(result.overflow, false, name + ': horizontal overflow');
      assert.ok(result.nodes.length >= 3, name + ': map contains destinations');
      assert.deepEqual(result.nodes.filter(n => !n.ownsCenter).map(n => n.id), [], name + ': another control covers a destination');
      assert.deepEqual(result.nodes.filter(n => !n.inBounds).map(n => n.id), [], name + ': clipped map controls');
      assert.deepEqual(result.nodes.filter(n => n.width < 43 || n.height < 43).map(n => n.id), [], name + ': touch target below 44px');
      assert.deepEqual(result.captions.filter(c => !c.inBounds).map(c => c.text), [], name + ': caption clipped by viewport');
      assert.deepEqual(result.captions.filter(c => !c.contentFits).map(c => c.text), [], name + ': caption text exceeds its measured box');
    };

    for (const [width, height] of [[1440, 900], [390, 844], [320, 568]]) {
      await page.setViewportSize({ width, height }); await Save.load(page, journeys.base); await settle();
      const before = await page.evaluate(() => orbitApp.getState().resources);
      for (const mapLevel of ['system', 'galaxy', 'universe']) {
        await level(mapLevel); await inspectMap(mapLevel + '-' + width); await shot(mapLevel + '-' + width);
        if (mapLevel === 'universe') assert.equal(await page.locator('#og-map [data-select]').count(), 0, 'unvisited destinations do not reveal planets');
      }
      await level('system');
      const portal = page.locator('#og-map [data-action="campaign-gate"]');
      assert.equal(await portal.count(), 1, 'the origin system exposes the Olho de Íris');
      await portal.click();
      await page.waitForFunction(() => orbitApp.getView().sheet === 'campaign');
      assert.match(await page.locator('.og-sheet:visible').innerText(), /Olho de Íris|Resistência dimensional/);
      await shot('portal-panel-' + width); await close();
      const after = await page.evaluate(() => orbitApp.getState().resources);
      assert.deepEqual(after, before, 'reading maps and portal must not spend resources');
    }

    // Each planet remains in its original system; selecting it exercises the actual scene,
    // environment state and selection controls, including the hostile-world presentation.
    for (const width of [1440, 390]) {
      await page.setViewportSize({ width, height: width === 1440 ? 900 : 844 });
      for (const biome of biomes) {
        await Save.load(page, journeys.biomes[biome]); await settle();
        const selected = await page.evaluate(() => {
          const s = orbitApp.getState(), view = orbitApp.getView(), id = view.selected;
          const planet = s.galaxy.planets.find(p => p.id === id), system = s.galaxy.systems.find(sy => sy.planetIds.includes(id));
          return { id, biome: planet?.biome, selectedSystem: view.selectedSystem, systemId: system?.id,
            current: s.location.planetId, expectedNodes: system?.planetIds.slice().sort(),
            actualNodes: [...document.querySelectorAll('#og-map [data-select]')].map(el => el.dataset.select).sort() };
        });
        assert.equal(selected.biome, biome);
        assert.equal(selected.id, journeys.biomes[biome].selected, 'the requested planet remains selected after restoring');
        assert.equal(selected.selectedSystem, selected.systemId, 'the map shows the selected planet’s actual system');
        assert.deepEqual(selected.actualNodes, selected.expectedNodes, 'the system map contains its real planets');
        assert.equal(selected.current, journeys.biomes[biome].state.location.planetId, 'inspecting another system does not travel');
        await page.locator('#og-map [data-select="' + selected.id + '"]').click();
        assert.equal(await page.locator('#og-map [data-select="' + selected.id + '"]').getAttribute('aria-pressed'), 'true');
        await inspectMap('biome-' + biome + '-' + width); await shot('biome-' + biome + '-' + width);
      }
    }
    assert.deepEqual(errors, []);
    fs.writeFileSync(path.join(out, 'review.json'), JSON.stringify({ passed: true, errors, captures, checks }, null, 2));
    console.log('PASS cartography: 3 viewports, system/galaxy/universe, portal, 10 biomes, target ownership and unchanged resources');
  } catch (error) {
    fs.writeFileSync(path.join(out, 'review.json'), JSON.stringify({ passed: false, error: error.message, errors, captures, checks }, null, 2));
    throw error;
  } finally { await browser.close(); }
})().catch(error => { console.error(error); process.exitCode = 1; });

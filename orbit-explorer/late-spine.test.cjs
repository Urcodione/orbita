'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
global.OrbitEngine = require('./engine.js');
require('./economy.js'); require('./campaign.js'); require('./campaign-events.js'); require('./tutorial.js'); require('./voyage.js');
const E = global.OrbitEngine;
const { checkedAct: act, start } = require('./expedition-test-helper.cjs');

// Valid campaign state at a given chapter (earlier chorus modules present).
function atChapter(chapter) {
  const s = E.create('late-' + chapter);
  act(s, 'guideSkip');
  const c = s.campaign;
  c.chapter = chapter;
  c.claimed = (1 << Math.min(8, chapter + 1)) - 1;
  c.crafted = (1 << chapter) - 1;
  c.found = c.claimed; c.target = null; c.sites = [];
  for (let i = 0; i < chapter; i++) {
    const r = E.campaignRecipes[i];
    const m = { ...JSON.parse(JSON.stringify(r)), id: 'chorus-' + r.type, recipeId: r.id, origin: 'campaign', favorite: true };
    delete m.components; delete m.cost; delete m.chapter; delete m.questItem; delete m.specialty;
    s.inventory.push(m);
  }
  s.progress.explorations = 9; s.resources.fuel = 200; s.resources.oxygen = 200;
  return s;
}

test('late chapters guarantee a field operation with a per-chapter kind', () => {
  for (const [chapter, kind] of [[5, 'relay'], [6, 'observe'], [7, 'sample']]) {
    const s = atChapter(chapter);
    start(s);
    assert.ok(s.expedition.fieldTask, 'operação garantida no capítulo ' + (chapter + 1));
    assert.equal(s.expedition.fieldTask.kind, kind);
    assert.ok([1, 2].includes(s.expedition.beaconGoal));
    assert.equal(E.expeditionView(s).beacons.total, s.expedition.beaconGoal);
  }
});

test('early chapters keep the classic two-beacon spine', () => {
  const s = atChapter(0);
  start(s);
  assert.equal(s.expedition.beaconGoal, 2);
  assert.equal(E.expeditionView(s).beacons.total, 2);
});

test('old saves without beaconGoal restore and validate', () => {
  const s = atChapter(6);
  start(s);
  const saved = JSON.parse(JSON.stringify(E.snapshot(s)));
  delete saved.expedition.beaconGoal;
  const restored = E.restore(saved);
  assert.ok(restored);
  assert.equal(E.expeditionView(restored).beacons.total, 2);
});

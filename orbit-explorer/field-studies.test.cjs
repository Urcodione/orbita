'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
global.OrbitEngine = require('./engine.js');
require('./economy.js'); require('./campaign.js'); require('./xenobiology.js'); require('./field-studies.js');
const E = global.OrbitEngine;
const { checkedAct: act, start } = require('./expedition-test-helper.cjs');

test('studying a species consumes unit, data and Lumes once and grants a permanent trait', () => {
  const s = E.create('studies');
  s.resources.cryorchid = 2; s.resources.data = 500; s.resources.credits = 1000;
  const slackBefore = E.stats(s).umbilicalSlack;
  const preview = E.preview(s, 'studySpecies', { materialId: 'cryorchid' });
  assert.equal(preview.allowed, true, preview.reason);
  assert.deepEqual(preview.cost, { data: 180, credits: 270, cryorchid: 1 });
  act(s, 'studySpecies', { materialId: 'cryorchid' });
  assert.equal(s.resources.cryorchid, 1);
  assert.equal(E.stats(s).umbilicalSlack, slackBefore + 1);
  assert.equal(E.preview(s, 'studySpecies', { materialId: 'cryorchid' }).allowed, false);
  // Trait survives a save round-trip; old saves without the field still restore.
  const restored = E.restore(JSON.parse(JSON.stringify(E.snapshot(s))));
  assert.ok(restored);
  assert.equal(E.stats(restored).umbilicalSlack, slackBefore + 1);
  const legacy = JSON.parse(JSON.stringify(E.snapshot(s))); delete legacy.fieldStudies;
  assert.ok(E.restore(legacy));
});

test('study requires the unit aboard and cannot happen mid-expedition', () => {
  const s = E.create('studies-guard');
  s.resources.data = 500; s.resources.credits = 1000;
  assert.equal(E.preview(s, 'studySpecies', { materialId: 'skyray' }).allowed, false);
  s.resources.skyray = 1;
  act(s, 'scan'); act(s, 'dock'); start(s);
  assert.equal(E.preview(s, 'studySpecies', { materialId: 'skyray' }).allowed, false);
});

test('charting a site reveals its terrain on descent', () => {
  const s = E.create('charting');
  s.resources.data = 500; s.resources.credits = 1000;
  assert.equal(E.preview(s, 'chartSite', { siteId: 'g0-p0-s0' }).allowed, false); // not scanned yet
  act(s, 'scan');
  const preview = E.preview(s, 'chartSite', { siteId: 'g0-p0-s0' });
  assert.equal(preview.allowed, true, preview.reason);
  assert.deepEqual(preview.cost, { data: 60, credits: 10 });
  act(s, 'chartSite', { siteId: 'g0-p0-s0' });
  assert.equal(E.preview(s, 'chartSite', { siteId: 'g0-p0-s0' }).allowed, false);
  act(s, 'dock'); start(s);
  assert.equal(E.expeditionView(s).cells.every(c => c.kind !== 'unknown'), true);
  act(s, 'expeditionAbort');
});

'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
global.OrbitEngine = require('./engine.js');
for (const f of ['economy','campaign','xenobiology','field-studies','ships','civilizations','civilization-activities','aural-garden','civilization-services','faction-projects']) require('./'+f+'.js');
const E = global.OrbitEngine;
const { checkedAct: act } = require('./expedition-test-helper.cjs');

test('funding a restored installation returns its themed service once per galaxy', () => {
  const s = E.create('projects');
  act(s, 'scan'); act(s, 'dock');
  assert.equal(E.preview(s, 'civProject').allowed, false); // not restored yet
  s.civilizations.people[0].activity.restored = true;
  s.resources.credits = 500; s.resources.data = 100;
  const before = { fern: s.resources.lumenfern || 0, ember: s.resources.emberbloom || 0 };
  const preview = E.preview(s, 'civProject');
  assert.equal(preview.allowed, true, preview.reason);
  assert.deepEqual(preview.cost, { credits: 120, data: 20 });
  act(s, 'civProject');
  assert.equal(s.resources.lumenfern, before.fern + 3);
  assert.equal(s.resources.emberbloom, before.ember + 1);
  assert.equal(E.preview(s, 'civProject').allowed, false);
  const restored = E.restore(JSON.parse(JSON.stringify(E.snapshot(s))));
  assert.ok(restored);
  assert.equal(E.factionProjectView(restored).funded, true);
  const legacy = JSON.parse(JSON.stringify(E.snapshot(s))); delete legacy.factionProjects;
  assert.ok(E.restore(legacy));
});

test('traveller offer still rolls and its card reports blocked worlds it opens', () => {
  let offers = 0;
  for (let i = 0; i < 40; i++) {
    const s = E.create('traveller-' + i);
    E.dispatch(s, 'guideSkip');
    const r = E.dispatch(s, 'stationDock');
    if (!r.ok) continue;
    const view = E.fleetView(s);
    if (view.offer) { offers++; assert.ok(Array.isArray(view.offer.unlocks)); }
  }
  assert.ok(offers > 0, 'expected at least one traveller offer across seeds');
});

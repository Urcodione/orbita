'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
global.OrbitEngine = require('./engine.js');
for (const f of ['economy','campaign','xenobiology','field-studies','ships','civilizations','civilization-activities','aural-garden','civilization-services','faction-projects','voyage']) require('./'+f+'.js');
const E = global.OrbitEngine;
const { checkedAct: act, start, walk, revealedBoard } = require('./expedition-test-helper.cjs');

test('faction alliance starts with field extraction, not only stock payment', () => {
  const s = E.create('field-mission');
  act(s, 'scan'); act(s, 'dock'); act(s, 'launch'); act(s, 'stationDock');
  s.resources.ore = 20; s.resources.crystals = 10;
  const blocked = E.preview(s, 'civMission');
  assert.equal(blocked.allowed, false);
  assert.match(blocked.reason, /Extraia carga/);
  act(s, 'stationLeave');
  start(s);
  act(s, 'expeditionAbort'); // abort is not extraction
  act(s, 'launch'); act(s, 'stationDock');
  assert.equal(E.preview(s, 'civMission').allowed, false);
  act(s, 'stationLeave');
  start(s);
  const cell = revealedBoard(s).find(c => c.kind === 'ore' || c.kind === 'data' || c.kind === 'crystal');
  if (cell) { walk(s, cell); act(s, 'expeditionCollect'); }
  walk(s, E.expeditionView(s).base);
  act(s, 'expeditionExtract');
  act(s, 'launch'); act(s, 'stationDock');
  assert.equal(E.preview(s, 'civMission').allowed, true, E.preview(s, 'civMission').reason);
  act(s, 'civMission');
  assert.equal(s.civilizations.people[0].step, 1);
});

test('contracts can be abandoned without penalty and re-accepted', () => {
  const s = E.create('abandon');
  s.guide = undefined;
  act(s, 'stationDock');
  const c = E.contracts(s)[0];
  act(s, 'contractAccept', { contractId: c.id });
  assert.equal(E.acceptedContracts(s).length, 1);
  const credits = s.resources.credits;
  act(s, 'contractAbandon', { contractId: c.id });
  assert.equal(E.acceptedContracts(s).length, 0);
  assert.equal(s.resources.credits, credits);
  assert.equal(E.preview(s, 'contractAccept', { contractId: c.id }).allowed, true);
});

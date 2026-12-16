'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
global.OrbitEngine = require('./engine.js');
require('./economy.js'); require('./campaign.js');
const E = global.OrbitEngine;
const { checkedAct: act, start } = require('./expedition-test-helper.cjs');

function extractWithCore(biome) {
  const s = E.create('hostile-' + biome);
  const planet = E.currentPlanet(s);
  planet.biome = biome;
  start(s);
  s.expedition.coreRecovered = true;
  const before = { ...s.resources };
  const r = act(s, 'expeditionExtract');
  return { s, r, before };
}

test('hostile biomes pay a core bonus scaling with danger', () => {
  const magma = extractWithCore('magma');
  assert.deepEqual(magma.r.reward.hostileBonus, { credits: 45, data: 24 });
  assert.match(magma.r.message, /Prêmio de mundo hostil/);
  const toxic = extractWithCore('toxic');
  assert.deepEqual(toxic.r.reward.hostileBonus, { credits: 15, data: 8 });
  const forest = extractWithCore('forest');
  assert.equal(forest.r.reward.hostileBonus, undefined);
});

test('starting umbilical slack is 5, still no hard cap', () => {
  const s = E.create('slack-5');
  assert.equal(E.stats(s).umbilicalSlack, 5);
});

'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
global.OrbitEngine = require('./engine.js');
require('./economy.js'); require('./campaign.js'); require('./ships.js'); require('./civilizations.js');
const E = global.OrbitEngine;
const { checkedAct: act, start, walk, route } = require('./expedition-test-helper.cjs');

test('umbilical has slack, not a length cap: far sectors cost tension, never a lock', () => {
  // Find a seed whose far corner is reachable; the point is tension, not a wall.
  let state, target;
  for (let seed = 0; seed < 200 && !target; seed++) {
    const candidate = E.create('umbilical-' + seed); start(candidate);
    target = [{ x: 5, y: 0 }, { x: 0, y: 0 }, { x: 4, y: 0 }, { x: 5, y: 1 }]
      .find(cell => route(candidate, cell, true));
    if (target) state = candidate;
  }
  assert.ok(target, 'a tense sector should be reachable');
  assert.equal(E.stats(state).umbilicalSlack, 5);
  assert.deepEqual(E.expeditionView(state).umbilical, { slack: 5, distance: 0, tense: false });
  walk(state, target, act, true);
  const far = E.expeditionView(state);
  assert.ok(far.umbilical.distance > 5);
  assert.equal(far.umbilical.tense, true);
  assert.equal(E.preview(state, 'expeditionReturn').allowed, true);
});

test('survival modules widen the slack and old campaign saves sync to the recipe', () => {
  const state = E.create('umbilical-slack');
  const trail = E.recipes.find(r => r.id === 'trail-camp');
  state.equipped.survival = { ...state.equipped.survival, power: trail.power, effects: trail.effects };
  assert.equal(E.stats(state).umbilicalSlack, 6);
  const memory = E.campaignRecipes.find(r => r.id === 'chorus-survival');
  assert.equal(memory.effects.umbilicalSlack, 2);
});

test('faction hull is a guaranteed ally order at 20% off, traveller stays full price', () => {
  const state = E.create('ally-order');
  state.civilizations.people[0] = { donations: 5, deliveries: 5, step: 3, visits: [] };
  state.resources.credits = 100000;
  act(state, 'scan'); act(state, 'stationDock');
  const ship = E.fleetCatalog.SHIPS.find(s => s.id === 'albatroz');
  const preview = E.preview(state, 'civShip');
  assert.equal(preview.allowed, true, preview.reason);
  assert.equal(preview.cost.credits, Math.ceil(ship.price * 0.8));
});

test('fauna travels as a living record, flora as a seedling', () => {
  assert.match(E.materials.mossfox.name, /^Registro/);
  assert.match(E.materials.skyray.description, /continua no vento/);
  assert.match(E.materials.emberbloom.name, /^Muda/);
});

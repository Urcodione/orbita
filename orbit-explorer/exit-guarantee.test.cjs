'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
global.OrbitEngine = require('./engine.js');
require('./economy.js'); require('./campaign.js');
const E = global.OrbitEngine;

// Puts the state one craft away from finishing chapter `chapter` (0-based), with empty tanks.
function readyToCraft(chapter, resources) {
  const s = E.create('exit-' + chapter);
  const c = s.campaign;
  c.chapter = chapter;
  c.claimed = (1 << (chapter + 1)) - 1;
  c.crafted = (1 << chapter) - 1;
  c.found = (1 << (chapter + 1)) - 1;
  // Earlier chorus modules must exist for validation.
  for (let i = 0; i < chapter; i++) {
    const r = E.campaignRecipes[i];
    s.inventory.push({ ...JSON.parse(JSON.stringify(r)), id: 'chorus-' + r.type, recipeId: r.id, origin: 'campaign', favorite: true });
    delete s.inventory.at(-1).components; delete s.inventory.at(-1).cost;
    delete s.inventory.at(-1).chapter; delete s.inventory.at(-1).questItem; delete s.inventory.at(-1).specialty;
  }
  const recipe = E.campaignRecipes[chapter];
  for (const [k, n] of Object.entries(recipe.components)) s.components[k] = (s.components[k] || 0) + n;
  Object.assign(s.resources, { credits: 500, data: 200, ore: 60, crystals: 20 }, resources);
  return { s, recipe };
}

test('MR11: crafting a chapter module tops up the minimum to leave the galaxy', () => {
  const { s, recipe } = readyToCraft(1, { warpFuel: 0, oxygen: 4, fuel: 3 });
  const r = E.dispatch(s, 'campaignCraft', { recipeId: recipe.id });
  assert.equal(r.ok, true, r.message);
  const cheapest = Math.min(...E.destinations(s).map(d => d.warpCost));
  assert.ok(s.resources.warpFuel >= cheapest, 'células para a rota mais barata');
  assert.ok(s.resources.oxygen >= Math.round(E.stats(s).maxOxygen * .6));
  assert.ok(s.resources.fuel >= Math.round(E.stats(s).maxFuel * .5));
  assert.ok(r.reward.exitTopUp && r.reward.exitTopUp.warpFuel > 0);
  assert.match(r.message, /mínimo para a próxima dobra/);
});

test('MR11: a prepared ship gains nothing from the top-up', () => {
  const { s, recipe } = readyToCraft(1, { warpFuel: 12, oxygen: 999, fuel: 999 });
  s.resources.oxygen = E.stats(s).maxOxygen; s.resources.fuel = E.stats(s).maxFuel;
  const before = { ...s.resources };
  const r = E.dispatch(s, 'campaignCraft', { recipeId: recipe.id });
  assert.equal(r.ok, true, r.message);
  assert.equal(r.reward.exitTopUp, undefined);
  assert.equal(s.resources.warpFuel, before.warpFuel);
});

test('MR11: the final chapter does not top up warp cells', () => {
  const { s, recipe } = readyToCraft(7, { warpFuel: 0, oxygen: 4, fuel: 3 });
  const r = E.dispatch(s, 'campaignCraft', { recipeId: recipe.id });
  assert.equal(r.ok, true, r.message);
  assert.equal(s.resources.warpFuel, 0);
  assert.equal(r.reward.exitTopUp, undefined);
});

test('rescue tow is available when the ship cannot afford to dock', () => {
  const s = E.create('tow');
  s.resources.fuel = 1; s.resources.oxygen = 50; s.resources.ore = 0; s.resources.credits = 400;
  const dock = E.preview(s, 'stationDock');
  assert.equal(dock.allowed, false);
  assert.match(dock.reason, /reboque de emergência/);
  assert.equal(E.preview(s, 'rescue').allowed, true);
  const r = E.dispatch(s, 'rescue');
  assert.equal(r.ok, true, r.message);
  assert.ok(s.resources.fuel >= Math.round(E.stats(s).maxFuel * .65));
});

test('rescue stays unavailable for a healthy ship that can dock', () => {
  const s = E.create('tow-healthy');
  assert.equal(E.preview(s, 'stationDock').allowed, true);
  assert.equal(E.preview(s, 'rescue').allowed, false);
});

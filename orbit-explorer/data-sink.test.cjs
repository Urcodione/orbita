'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
global.OrbitEngine = require('./engine.js');
require('./economy.js'); require('./campaign.js'); require('./voyage.js'); require('./field-studies.js');
const E = global.OrbitEngine;
const { checkedAct: act } = require('./expedition-test-helper.cjs');

test('charting pays mostly in data, the resource that piles up', () => {
  const s = E.create('sink-chart');
  act(s, 'scan');
  const site = E.currentPlanet(s).sites[0];
  const preview = E.preview(s, 'chartSite', { siteId: site.id });
  assert.deepEqual(preview.cost, { data: 60 * site.difficulty, credits: 10 * site.difficulty });
});

test('reading a system charts every open site in it for data', () => {
  const s = E.create('sink-read');
  s.resources.data = 200;
  const system = E.currentSystem(s);
  const expected = s.galaxy.planets.filter(p => p.systemId === system.id)
    .flatMap(p => p.sites).filter(site => !E.siteStatus(s, site.id).exhausted).length;
  const r = E.dispatch(s, 'readSystem');
  assert.equal(r.ok, true, r.message);
  assert.equal(s.resources.data, 110);
  assert.equal(s.fieldStudies.charted.length, expected);
  assert.equal(E.preview(s, 'readSystem').allowed, false, 'nada novo para ler no mesmo sistema');
});

test('chapter 2 offers a double-paid priority route at every outpost', () => {
  const s = E.create('sink-contract');
  const before = E.contracts(s)[0];
  assert.equal(before.priority, false);
  s.campaign.chapter = 1;
  const priority = E.contracts(s)[0];
  assert.equal(priority.priority, true);
  assert.equal(priority.title, 'Rota prioritária da Aurora');
  assert.ok(priority.reward >= before.reward * 2 - 2);
  s.campaign.chapter = 2;
  assert.equal(E.contracts(s)[0].priority, false);
});

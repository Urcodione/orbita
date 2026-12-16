'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const M = require('./unified-map.js');

test('zoom is one continuous camera across universe, galaxy and system', () => {
  assert.equal(M.clampZoom(-3), 0);
  assert.equal(M.clampZoom(9), 2);
  assert.equal(M.clampZoom(NaN), 2);
  assert.equal(M.levelForZoom(0), 'universe');
  assert.equal(M.levelForZoom(.49), 'universe');
  assert.equal(M.levelForZoom(.5), 'galaxy');
  assert.equal(M.levelForZoom(1.5), 'system');
  assert.equal(M.levelForZoom(2), 'system');
  assert.equal(M.zoomForLevel('universe'), 0);
  assert.equal(M.zoomForLevel('galaxy'), 1);
  assert.equal(M.zoomForLevel('system'), 2);
});

test('layers crossfade and scale around the focus instead of switching screens', () => {
  assert.deepEqual(M.layerWeights(0), { universe: 1, galaxy: 0, system: 0 });
  assert.deepEqual(M.layerWeights(1), { universe: 0, galaxy: 1, system: 0 });
  assert.deepEqual(M.layerWeights(2), { universe: 0, galaxy: 0, system: 1 });
  const mid = M.layerWeights(1.5);
  assert.equal(mid.galaxy, .5);
  assert.equal(mid.system, .5);
  assert.equal(mid.universe, 0);
  // Diving in grows the layer you leave and shrinks the one you approach from afar.
  assert.ok(M.layerScale(1, 'universe') > 1);
  assert.ok(M.layerScale(1, 'system') < 1);
  assert.equal(M.layerScale(2, 'system'), 1);
  assert.deepEqual(M.clampPan({ x: 9999, y: -9999 }), { x: 220, y: -220 });
});

test('zooming never reveals what was not discovered', () => {
  const unscanned = { id: 'p1', scanned: false, sites: [{ explored: false }] };
  const scanned = { id: 'p2', scanned: true, sites: [{ explored: false }] };
  const visited = { id: 'p3', scanned: true, sites: [{ explored: true }] };
  assert.equal(M.planetDiscovery(unscanned, 'p9'), 'unscanned');
  assert.equal(M.planetDiscovery(scanned, 'p9'), 'scanned');
  assert.equal(M.planetDiscovery(visited, 'p9'), 'visited');
  assert.equal(M.planetDiscovery(unscanned, 'p1'), 'current');

  const system = { id: 's1', planetIds: ['p1', 'p2'] };
  assert.equal(M.systemDiscovery(system, [unscanned], 's9'), 'unscanned');
  assert.equal(M.systemDiscovery(system, [unscanned, scanned], 's9'), 'scanned');
  assert.equal(M.systemDiscovery(system, [], 's1'), 'current');
});

test('future galaxies are nameless silhouettes with their own deterministic shape', () => {
  assert.equal(M.galaxyDiscovery(2, 2, 2, 0, false), 'current');
  assert.equal(M.galaxyDiscovery(3, 2, 2, 0, false), 'next');
  assert.equal(M.galaxyDiscovery(5, 2, 2, 0, false), 'future');
  // Same seed + index always yields the same form; different galaxies differ.
  assert.equal(M.silhouetteKind('seed-a', 4), M.silhouetteKind('seed-a', 4));
  const kinds = new Set([3, 4, 5, 6, 7].map(i => M.silhouetteKind('seed-a', i)));
  assert.ok(kinds.size > 1);
  for (const kind of kinds) assert.ok(['verdant', 'forge', 'abyss'].includes(kind));
});

test('the Coro frequency pulses only when the next warp is actually open', () => {
  assert.equal(M.frequencyActive(0, 0, false), false);
  assert.equal(M.frequencyActive(0, 1, false), true);
  assert.equal(M.frequencyActive(2, 0b011, false), false);
  assert.equal(M.frequencyActive(2, 0b111, false), true);
  assert.equal(M.frequencyActive(8, 0xff, false), false);
  assert.equal(M.frequencyActive(7, 0xff, true), false);
});

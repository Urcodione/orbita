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

test('pinch traverses all three scales in both directions', () => {
  // Closing fingers from the system scale pulls out to galaxy, then universe.
  assert.equal(M.levelForZoom(M.pinchZoom(2, 200, 120)), 'galaxy');
  assert.equal(M.snapZoom(M.pinchZoom(2, 200, 130)), 1);
  assert.equal(M.snapZoom(M.pinchZoom(1, 200, 130)), 0);
  assert.equal(M.pinchZoom(2, 200, 40), 0);
  // Opening fingers dives back in, universe to galaxy to system.
  assert.equal(M.snapZoom(M.pinchZoom(0, 130, 200)), 1);
  assert.equal(M.snapZoom(M.pinchZoom(1, 130, 200)), 2);
  assert.equal(M.pinchZoom(0, 40, 400), 2);
  // A small pinch is a nudge, not a jump; degenerate distances are safe.
  assert.ok(Math.abs(M.pinchZoom(2, 200, 190) - 2) < .15);
  assert.equal(M.pinchZoom(2, 0, 100), 2);
});

test('double-tap dives one scale and never traps the player at system', () => {
  assert.equal(M.doubleTapZoom(0), 1);
  assert.equal(M.doubleTapZoom(1), 2);
  assert.equal(M.doubleTapZoom(2), 1);
  assert.equal(M.snapZoom(1.6), 2);
  assert.equal(M.snapZoom(1.4), 1);
  assert.equal(M.snapZoom(.2), 0);
});

test('scale controls are present, large and above the chart', () => {
  const fs = require('node:fs'), path = require('node:path');
  const shell = fs.readFileSync(path.join(__dirname, 'shell.html'), 'utf8');
  for (const level of ['universe', 'galaxy', 'system'])
    assert.ok(shell.includes(`data-map-level="${level}"`), level + ' button');
  assert.ok(shell.includes('data-map-zoom="-1"') && shell.includes('data-map-zoom="1"'), 'zoom +/- step a full scale');
  assert.ok(shell.includes('data-map-home'), 'home button');
  assert.ok(shell.includes('og-map-breadcrumb'), 'breadcrumb');
  const css = fs.readFileSync(path.join(__dirname, 'navigation.css'), 'utf8');
  assert.ok(/\.og-map-levels\{[^}]*z-index:40/.test(css), 'controls above the chart');
  assert.ok(/\.og-map-levels button\{min-height:40px/.test(css), 'touch-sized buttons');
  assert.ok(/\.og-map-levels button\.is-active\{background:#35515f/.test(css), 'segmented control in the game language, not orange squares');
  assert.ok(/data-view=galaxy\] #og-canvas[^{]*\{touch-action:none\}/.test(css), 'browser does not steal pinch');
});


test('zoom dives where the player points, not where the ship is', () => {
  const base = { selectedSystemId: 'ship-system', currentSystemId: 'ship-system', selectedDestinationId: null, focusDestinationId: null };
  // Pinch over another system in the galaxy layer enters that system.
  assert.equal(M.zoomFocus({ ...base, fromZoom: 1, toZoom: 2, pointed: { kind: 'system', id: 'far-system' } }).systemId, 'far-system');
  // A previously selected system wins over the ship's when nothing is pointed at.
  assert.equal(M.zoomFocus({ ...base, selectedSystemId: 'far-system', fromZoom: 1, toZoom: 2 }).systemId, 'far-system');
  // No selection and no point: the ship's system, as before.
  assert.equal(M.zoomFocus({ ...base, selectedSystemId: null, fromZoom: 1, toZoom: 2 }).systemId, 'ship-system');
  // Pinch over a warp destination focuses that galaxy and stops at galaxy scale:
  // its systems are not known before the warp.
  const dest = M.zoomFocus({ ...base, fromZoom: 0, toZoom: 2, pointed: { kind: 'destination', id: 'route-abyss' } });
  assert.equal(dest.destinationId, 'route-abyss');
  assert.equal(dest.zoom, 1);
  // Selected destination is respected by the + button; pointing at home clears it.
  assert.equal(M.zoomFocus({ ...base, selectedDestinationId: 'route-forge', fromZoom: 0, toZoom: 1 }).destinationId, 'route-forge');
  assert.equal(M.zoomFocus({ ...base, selectedDestinationId: 'route-forge', fromZoom: 0, toZoom: 1, pointed: { kind: 'current-galaxy', id: 'current-galaxy' } }).destinationId, null);
  // Zooming out of a foreign system keeps it focused: back to its galaxy, not home.
  const out = M.zoomFocus({ ...base, selectedSystemId: 'far-system', fromZoom: 2, toZoom: 1 });
  assert.equal(out.systemId, 'far-system');
  assert.equal(out.destinationId, null);
  // Leaving a focused destination back to the universe clears the focus.
  assert.equal(M.zoomFocus({ ...base, focusDestinationId: 'route-abyss', fromZoom: 1, toZoom: 0 }).destinationId, null);
});

test('nearestNode finds the chart node under the fingers', () => {
  const nodes = [{ id: 'a', x: 40, y: 40 }, { id: 'b', x: 300, y: 300 }];
  assert.equal(M.nearestNode(nodes, { x: 280, y: 290 }).id, 'b');
  assert.equal(M.nearestNode(nodes, { x: 170, y: 170 }, 60), null);
  assert.equal(M.nearestNode([], { x: 0, y: 0 }), null);
});

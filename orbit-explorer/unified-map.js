(function () {
  'use strict';
  // Unified celestial chart: one continuous semantic zoom replaces the three old menus
  // (planets of a system / systems of a galaxy / warp frontier). Zoom is a single number:
  // 0 = universe, 1 = galaxy, 2 = system. Layers crossfade and scale around the focus, so
  // travelling between scales is a camera move, never a screen change. Discovery is NOT
  // revealed by zooming: what is unscanned stays hidden at every scale.
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const LEVELS = ['universe', 'galaxy', 'system'];
  const clampZoom = z => clamp(Number.isFinite(z) ? z : 2, 0, 2);
  const levelForZoom = z => LEVELS[Math.round(clampZoom(z))];
  const zoomForLevel = level => Math.max(0, LEVELS.indexOf(level));
  // Each layer is fully opaque at its own scale and fades out one scale away.
  function layerWeights(z) {
    const zoom = clampZoom(z), weights = {};
    LEVELS.forEach((level, i) => { weights[level] = clamp(1 - Math.abs(zoom - i), 0, 1); });
    return weights;
  }
  // A layer grows as the camera dives past it and shrinks as the camera pulls away:
  // universe at zoom 1 is seen from inside the galaxy, system at zoom 1 from far out.
  function layerScale(z, level) {
    const zoom = clampZoom(z), i = LEVELS.indexOf(level);
    return Math.pow(2.6, zoom - i);
  }
  // Pan is clamped so the chart can never be lost off-screen.
  const clampPan = (pan, limit = 220) => ({
    x: clamp(Number(pan?.x) || 0, -limit, limit),
    y: clamp(Number(pan?.y) || 0, -limit, limit)
  });
  // Discovery states, shared by painting, captions and cards so they can never disagree.
  // Planet: 'current' (ship here) > 'visited' (landed/scanned with sites known) >
  // 'scanned' (biome + name known) > 'unscanned' (silhouette of its own skin, no name).
  function planetDiscovery(planet, currentPlanetId) {
    if (!planet) return 'unscanned';
    if (planet.id === currentPlanetId) return 'current';
    if (planet.sites?.some(site => site.explored)) return 'visited';
    if (planet.scanned) return 'scanned';
    return 'unscanned';
  }
  // System: planets only exist on the chart after a scan (or by being there).
  function systemDiscovery(system, planets, currentSystemId) {
    if (!system) return 'unscanned';
    if (system.id === currentSystemId) return 'current';
    const worlds = (planets || []).filter(p => system.planetIds?.includes(p.id));
    if (worlds.some(p => p.scanned)) return 'scanned';
    return 'unscanned';
  }
  // Galaxy: 'current' is home; 'next' is reachable by warp (its route phenomena are known);
  // 'future' is a nameless silhouette. The Coro frequency only pulses on the next galaxy,
  // and only once the chapter module is built and the warp is actually open.
  function galaxyDiscovery(index, currentIndex, chapter, crafted, finished) {
    if (index <= currentIndex) return 'current';
    if (index === currentIndex + 1) return 'next';
    return 'future';
  }
  const frequencyActive = (chapter, crafted, finished) =>
    !finished && chapter >= 0 && chapter < 8 && !!(crafted & (1 << chapter));
  // Future galaxies still have their own shape: the silhouette kind is derived
  // deterministically from the run seed and the galaxy index, so each future galaxy
  // keeps the same form when it is finally reached by a warp of that kind.
  const GALAXY_KINDS = ['verdant', 'forge', 'abyss'];
  function silhouetteKind(seed, index) {
    let h = 2166136261;
    for (const ch of String(seed) + ':' + index) h = Math.imul(h ^ ch.charCodeAt(0), 16777619);
    return GALAXY_KINDS[(h >>> 0) % GALAXY_KINDS.length];
  }
  const api = { LEVELS, clampZoom, levelForZoom, zoomForLevel, layerWeights, layerScale, clampPan, planetDiscovery, systemDiscovery, galaxyDiscovery, frequencyActive, silhouetteKind };
  if (typeof window !== 'undefined') window.OrbitUnifiedMap = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})();

(function () {
  'use strict';

  const TAU = Math.PI * 2;
  const mix = (a, b, t) => a + (b - a) * t;
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const seedOf = value => String(value || 'auralis').split('').reduce((n, c) => Math.imul(n ^ c.charCodeAt(0), 16777619), 2166136261) >>> 0;
  function random(seed) {
    return function () { seed |= 0; seed = seed + 0x6D2B79F5 | 0; let n = Math.imul(seed ^ seed >>> 15, 1 | seed); n = n + Math.imul(n ^ n >>> 7, 61 | n) ^ n; return ((n ^ n >>> 14) >>> 0) / 4294967296; };
  }
  const THEMES = {
    forest: { ground: '#263322', light: '#596446', rock: '#73745a', shadow: '#101b14', accent: '#dbb76f' },
    desert: { ground: '#594536', light: '#846b48', rock: '#b59669', shadow: '#382f2d', accent: '#f1bd7f' },
    ice: { ground: '#354e61', light: '#638b9a', rock: '#a4c6cf', shadow: '#223645', accent: '#b7eced' },
    crystal: { ground: '#35374f', light: '#4d4b67', rock: '#8e8aa5', shadow: '#23263b', accent: '#c6a9f4' },
    volcanic: { ground: '#3c3435', light: '#50403b', rock: '#81756a', shadow: '#28272f', accent: '#f6a373' },
    magma: { ground: '#4f3030', light: '#714035', rock: '#886c56', shadow: '#30262d', accent: '#ffb475' },
    toxic: { ground: '#34463e', light: '#5b6343', rock: '#919471', shadow: '#243430', accent: '#c4d997' },
    ocean: { ground: '#183b39', light: '#35635c', rock: '#668b7d', shadow: '#0b2423', accent: '#acd0b4' },
    gas: { ground: '#514844', light: '#75634e', rock: '#b7a486', shadow: '#35333d', accent: '#efd5a5' },
    rogue: { ground: '#293743', light: '#3c5261', rock: '#738f9e', shadow: '#172832', accent: '#9dbfce' }
  };

  const TERRAIN_ORDER = ['forest','desert','ice','crystal','volcanic','magma','toxic','ocean','gas','rogue'];
  const WALL_ART = {forest:8,desert:10,ice:9,crystal:5,volcanic:11,magma:11,toxic:13,ocean:12,gas:14,rogue:7};
  function sprite(c, index, x=0, y=0, size=49) {
    const art=window.OrbitArt;if(!art?.ready('fieldSprites'))return false;
    const im=art.images.fieldSprites,w=im.naturalWidth/4,h=im.naturalHeight/4;
    c.drawImage(im,index%4*w,Math.floor(index/4)*h,w,h,x-size/2,y-size/2,size,size);return true;
  }

  function path(c, points, fill, stroke, width = 1) {
    c.beginPath(); points.forEach((p, i) => i ? c.lineTo(p[0], p[1]) : c.moveTo(p[0], p[1])); c.closePath();
    if (fill) { c.fillStyle = fill; c.fill(); }
    if (stroke) { c.strokeStyle = stroke; c.lineWidth = width; c.stroke(); }
  }
  function ellipse(c, x, y, rx, ry, fill, stroke) {
    c.beginPath(); c.ellipse(x, y, rx, ry, 0, 0, TAU);
    if (fill) { c.fillStyle = fill; c.fill(); }
    if (stroke) { c.strokeStyle = stroke; c.lineWidth = 1; c.stroke(); }
  }
  function line(c, points, color, width = 1) {
    c.beginPath(); points.forEach((p, i) => i ? c.lineTo(p[0], p[1]) : c.moveTo(p[0], p[1])); c.strokeStyle = color; c.lineWidth = width; c.lineCap = 'round'; c.lineJoin = 'round'; c.stroke();
  }
  function glow(c, x, y, radius, color) {
    const g = c.createRadialGradient(x, y, 0, x, y, radius); g.addColorStop(0, color); g.addColorStop(1, 'rgba(80,160,180,0)'); c.fillStyle = g; c.fillRect(x - radius, y - radius, radius * 2, radius * 2);
  }
  function rock(c, x, y, size, theme, seed) {
    const r = random(seed), shape = Array.from({ length: 6 }, (_, i) => { const a = i * TAU / 6, k = .7 + r() * .3; return [x + Math.cos(a) * size * k, y + Math.sin(a) * size * .65 * k]; });
    ellipse(c, x + size * .23, y + size * .28, size * .91, size * .52, '#06141c55');
    path(c, shape, theme.rock); path(c, [shape[2], shape[3], shape[4], [x - size * .12, y - size * .2]], '#ffffff12');
    path(c, [shape[0], shape[1], shape[2], [x - size * .12, y - size * .2]], theme.shadow + 'a0');
    line(c, [shape[3], shape[4], shape[5]], '#dce8d82a', .65);
  }

  class OrbitExpeditionScene {
    constructor(canvas, callbacks = {}) {
      this.canvas = canvas; this.ctx = canvas.getContext('2d'); this.callbacks = callbacks; this.data = null;
      this.width = 0; this.height = 0; this.frame = 0; this.lastFrame = 0; this.visible = true; this.dead = false;
      this.position = null; this.motion = null; this.heading = 0; this.signal = null; this.cache = null; this.cacheKey = '';
      this.media = window.matchMedia('(prefers-reduced-motion: reduce)'); this.reduced = this.media.matches;
      this.onReduce = event => { this.reduced = event.matches; this.draw(performance.now()); this.wake(); };
      this.media.addEventListener?.('change', this.onReduce);
      this.onVisibility = () => { if (document.hidden) this.stop(); else this.wake(); };
      document.addEventListener('visibilitychange', this.onVisibility);
      this.onPointer = event => {
        if (!this.data || !this.callbacks.onSelectCell) return;
        const box = canvas.getBoundingClientRect();
        if (!box.width || !box.height) return;
        const cell = this.cellAt((event.clientX - box.left) * this.width / box.width, (event.clientY - box.top) * this.height / box.height);
        if (cell) this.callbacks.onSelectCell(cell.x, cell.y);
      };
      canvas.addEventListener('pointerup', this.onPointer);
      this.resizeObserver = new ResizeObserver(() => this.resize()); this.resizeObserver.observe(canvas);
      if (typeof IntersectionObserver !== 'undefined') {
        this.intersection = new IntersectionObserver(entries => { this.visible = entries[0].isIntersecting; if (this.visible) this.wake(); else this.stop(); }); this.intersection.observe(canvas);
      }
      this.onArtReady=event=>{
        if(this.dead || !this.data?.view)return;
        // Loading portraits, charts and menu art must not repaint the field.
        if(window.OrbitPrismaScene?.enabled(this.data)){
          const biome=this.data.view.biome||this.data.planet?.biome||'forest';
          const ship=window.OrbitArt?.hullKeys?.(this.data.shipModel)?.ship||'ship';
          if(![window.OrbitPrismaScene.keys[biome],ship,'fieldSprites','xenoSpecimens','prismaExplorer'].includes(event.detail))return;
          this.planarGround=null;
          if(this.prepared&&!this.prepared.ready&&!this.prepared.error)return;
        }
        this.cacheKey='';
        if(!this.paused&&!document.hidden)this.draw(performance.now());
      };
      window.addEventListener('orbit-art-ready',this.onArtReady);
      this.resize();
    }

    geometry() {
      if(window.OrbitPrismaScene?.enabled(this.data))return window.OrbitPrismaScene.geometry(this);
      const columns = this.data?.view?.width || 6, rows = this.data?.view?.height || 6;
      // The same orthographic projection drives terrain, objects and keyboard/touch targets.
      const fit = Math.max(1, Math.min((this.width - 12) / (columns + rows + .35), (this.height - 16) / ((columns + rows) * .5 + 1.35)));
      const focus = this.position || this.data?.view?.position;
      const follow = this.width < 900 && !!focus;
      // On phones the camera follows the vehicle instead of shrinking the complete world
      // into a miniature board. A sector stays at least 44px tall for touch interaction.
      const halfWidth = follow ? Math.max(44, Math.min(66, fit * 1.65)) : fit;
      const halfHeight = halfWidth * .5;
      let originX = this.width / 2 - (columns - rows) * halfWidth / 2;
      let originY = (this.height - (columns + rows - 2) * halfHeight) / 2 + halfWidth * .42;
      if (follow) {
        const leftLimit = this.width - columns * halfWidth, rightLimit = rows * halfWidth;
        originX = clamp(this.width * .48 - (focus.x - focus.y) * halfWidth, Math.min(leftLimit, rightLimit), Math.max(leftLimit, rightLimit));
        if ((columns + rows) * halfHeight > this.height - 70) {
          const upper = this.height - (columns + rows - 1) * halfHeight - 10, lower = halfHeight + 38;
          originY = clamp(this.height * .6 - (focus.x + focus.y) * halfHeight, Math.min(upper, lower), Math.max(upper, lower));
        }
      }
      return { columns, rows, halfWidth, halfHeight, size: halfWidth * 1.64,
        originX, originY, follow };
    }

    project(x, y, g = this.geometry()) {
      if(g.planar)return window.OrbitPrismaScene.project(x,y,g);
      return { x: g.originX + (x - y) * g.halfWidth, y: g.originY + (x + y) * g.halfHeight };
    }

    cellAt(px, py, g = this.geometry()) {
      if(g.planar)return window.OrbitPrismaScene.cellAt(px,py,g);
      const a = (px - g.originX) / g.halfWidth, b = (py - g.originY) / g.halfHeight;
      const x = Math.floor((a + b) / 2 + .5), y = Math.floor((b - a) / 2 + .5);
      return x >= 0 && x < g.columns && y >= 0 && y < g.rows ? { x, y } : null;
    }

    plane(c, g) { c.transform(g.halfWidth, g.halfHeight, -g.halfWidth, g.halfHeight, g.originX, g.originY); }

    diamond(c, x, y, g, inset = 0) {
      const p = this.project(x, y, g), w = g.halfWidth - inset, h = g.halfHeight - inset * .5;
      c.moveTo(p.x, p.y - h); c.lineTo(p.x + w, p.y); c.lineTo(p.x, p.y + h); c.lineTo(p.x - w, p.y); c.closePath();
    }

    layoutCells(g = this.geometry()) {
      if(g.planar){window.OrbitPrismaScene.layoutCells(this,g);this.cellLayoutKey='';return;}
      const layer = this.canvas.parentElement?.querySelector('#og-field-cells');
      if (!layer || !this.data?.view) return;
      const layoutKey = [this.width, this.height, g.originX, g.originY, g.halfWidth].join(':');
      if (this.cellLayoutKey === layoutKey && this.cellLayoutFirst === layer.firstElementChild) return;
      this.cellLayoutKey = layoutKey; this.cellLayoutFirst = layer.firstElementChild;
      layer.dataset.projection = 'isometric';
      Object.assign(layer.style, { inset: '0', display: 'block', pointerEvents: 'none' });
      for (const button of layer.querySelectorAll('[data-expedition-x]')) {
        const x = Number(button.dataset.expeditionX), y = Number(button.dataset.expeditionY), p = this.project(x, y, g);
        Object.assign(button.style, { position: 'absolute', left: (p.x - g.halfWidth) + 'px', top: (p.y - g.halfHeight) + 'px', width: (g.halfWidth * 2) + 'px', height: (g.halfHeight * 2) + 'px', minHeight: '0', minWidth: '0', borderRadius: '0', clipPath: 'polygon(50% 0,100% 50%,50% 100%,0 50%)', pointerEvents: 'auto', zIndex: String(x + y + 1) });
        const inFrame = p.x >= 0 && p.x <= this.width && p.y >= 0 && p.y <= this.height;
        button.style.visibility = inFrame ? 'visible' : 'hidden'; button.tabIndex = inFrame ? 0 : -1;
      }
    }

    resize() {
      if (this.dead) return;
      const rect = this.canvas.getBoundingClientRect();
      const width = rect.width || this.canvas.clientWidth || 320, height = rect.height || this.canvas.clientHeight || width;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      // Same size: keep the bitmap and the terrain/fog/route caches instead of rebuilding them at 2x.
      if (width === this.width && height === this.height && dpr === this.dpr) return;
      this.width = width; this.height = height; this.dpr = dpr;
      this.canvas.width = Math.round(this.width * dpr); this.canvas.height = Math.round(this.height * dpr);
      this.ctx?.setTransform(dpr, 0, 0, dpr, 0, 0); this.cacheKey = ''; this.layoutCells(); this.draw(performance.now());
    }

    update(data) {
      if (this.dead) return;
      if(!data?.view){
        this.planarGround=null; this.prismaFog=null; this.prismaFogKey=null;
        this.planarLayout=null; this.rainAtlas=null;
      }
      const prepared=window.OrbitPrismaScene?.prepare(data);
      if(prepared&&prepared!==this.prepared){this.prepared=prepared;prepared.promise.then(()=>{if(!this.dead&&this.prepared===prepared){this.draw(performance.now());this.wake();}});}
      const next = data?.view?.position || (data?.view ? { x: data.view.x ?? 2, y: data.view.y ?? 5 } : null);
      const now = performance.now(), oldPlanet = this.data?.planet?.id, sameSite = this.data?.view?.siteId === data?.view?.siteId;
      if (next && this.position && oldPlanet === data?.planet?.id && sameSite && (next.x !== this.position.x || next.y !== this.position.y)) {
        const from = this.currentPosition(now), dx = next.x - this.position.x, dy = next.y - this.position.y;
        this.heading = Math.atan2((dx + dy) * .5, dx - dy) + Math.PI / 2;
        this.roverYaw = Math.atan2(dy,dx)+Math.PI/2;
        this.roverDirection = Math.abs(dx)>Math.abs(dy) ? (dx>0?1:2) : (dy>0?0:3);
        this.motion = this.reduced ? null : { from, to: { ...next }, start: now, duration: 560 };
        if(this.motion&&window.OrbitPrismaScene?.enabled(data)){
          const hose=window.OrbitPrismaScene.hoseRoute(this.data.view);this.motion.fromHose=hose;
          if(Math.abs(dx)+Math.abs(dy)>1){
            const back=hose.slice().reverse(),last=back[back.length-1];
            // Automatic return follows known visited ground instead of crossing scenery in a straight line.
            if(last&&last.x===next.x&&last.y===next.y){this.motion.points=[from,...back.slice(1)];this.motion.duration=Math.min(4200,(back.length-1)*340);}
            else this.motion=null;
          }
        }
      } else if (!next || oldPlanet !== data?.planet?.id || !sameSite) { this.motion = null; this.heading = 0; this.roverDirection = 0; }
      this.position = next ? { ...next } : null; this.data = data; this.layoutCells(); this.draw(now); if (data?.view) this.wake(); else this.stop();
    }

    currentPosition(now) {
      if (!this.motion) return this.position || { x: 2, y: 5 };
      const t = clamp((now - this.motion.start) / this.motion.duration, 0, 1), eased = t*t*(3-2*t);
      if(this.motion.points){
        const points=this.motion.points,progress=t*(points.length-1),segment=Math.min(points.length-2,Math.floor(progress)),part=progress-segment;
        this.motion.segment=segment;
        const p={x:mix(points[segment].x,points[segment+1].x,part),y:mix(points[segment].y,points[segment+1].y,part)};
        if(t===1)this.motion=null;return p;
      }
      const p = { x: mix(this.motion.from.x, this.motion.to.x, eased), y: mix(this.motion.from.y, this.motion.to.y, eased) };
      if (t === 1) this.motion = null; return p;
    }

    effect(kind) { this.signal = { kind, start: performance.now() }; this.draw(performance.now()); this.wake(); }
    setPaused(value){
      const resuming = this.paused && !value;
      this.paused=value;
      if(value)this.stop();
      else{if(resuming)this.draw(performance.now());this.wake();}
    }
    stop() { cancelAnimationFrame(this.frame); this.frame = 0; }
    wake() {
      if (this.paused || this.dead || this.frame || !this.visible || document.hidden || !this.data?.view || this.reduced) return;
      // The weather is alive even when the explorer stands still: never freeze the board.
      this.frame = requestAnimationFrame(now => {
        this.frame = 0;
        // Rover moves and scan/collect signals animate at full rate; the idle board (weather, bob, pulse) runs at ~24 fps.
        const busy = this.motion || (this.signal && now - this.signal.start < 2500);
        if (now - this.lastFrame >= (busy ? 15 : 40)) { this.lastFrame = now; this.draw(now); }
        this.wake();
      });
    }

    terrain(theme, biome, seed, g) {
      const painted = window.OrbitArt?.ready('fieldTerrain');
      const key = [painted, biome, seed, this.width, this.height, g.columns, g.rows, g.originX, g.originY, g.halfWidth].join(':');
      if (key === this.cacheKey && this.cache) return this.cache;
      this.cacheKey = key; this.cache = document.createElement('canvas');
      this.cache.width = Math.ceil(this.width * this.dpr); this.cache.height = Math.ceil(this.height * this.dpr);
      const c = this.cache.getContext('2d'); c.scale(this.dpr, this.dpr);
      c.fillStyle = theme.shadow; c.fillRect(0, 0, this.width, this.height);
      c.save(); this.plane(c, g);
      if (painted) {
        const im = window.OrbitArt.images.fieldTerrain, i = Math.max(0, TERRAIN_ORDER.indexOf(biome));
        const tw = im.naturalWidth / 4, th = im.naturalHeight / 3;
        // The world continues outside the playable sectors. Repeating ground at a fixed
        // world scale prevents a stretched atlas edge from reading as a floating board.
        for (let y = -18; y < g.rows + 18; y += 6) for (let x = -18; x < g.columns + 18; x += 6)
          c.drawImage(im, i % 4 * tw + 3, Math.floor(i / 4) * th + 3, tw - 6, th - 6, x, y, 6.02, 6.02);
        c.fillStyle = '#04100b30'; c.fillRect(-18, -18, g.columns + 36, g.rows + 36);
      } else {
        c.fillStyle = theme.ground; c.fillRect(-18, -18, g.columns + 36, g.rows + 36);
        const rnd = random(seed);
        for (let i = 0; i < 2200; i++) {
          const x = rnd() * (g.columns + 6) - 3, y = rnd() * (g.rows + 6) - 3;
          ellipse(c, x, y, .012 + rnd() * .055, .012 + rnd() * .035, i % 3 ? theme.light + '70' : '#01080645');
        }
      }
      // Small, irregular stones give the projected ground a tangible scale without a tile grid.
      for (let y = -1; y <= g.rows; y++) for (let x = -1; x <= g.columns; x++) {
        const rnd = random(seed + x * 719 + y * 2143);
        for (let n = 0; n < 7; n++) {
          const xx = x + rnd() - .5, yy = y + rnd() - .5, sz = .012 + rnd() * .033;
          ellipse(c, xx, yy, sz * 1.6, sz, n % 3 ? theme.light + '50' : '#01080660');
        }
      }
      c.restore();
      const glow = c.createRadialGradient(this.width * .46, this.height * .53, 0, this.width * .5, this.height * .5, Math.max(this.width, this.height) * .72);
      glow.addColorStop(0, '#d7aa4a09'); glow.addColorStop(.52, '#08151008'); glow.addColorStop(1, '#030a08d9');
      c.fillStyle = glow; c.fillRect(0, 0, this.width, this.height);
      return this.cache;
    }

    fog(g, cells) {
      const key = [this.width, this.height, this.dpr, g.columns, g.rows, g.originX, g.originY, g.halfWidth, cells.map(v => v.visible && v.kind !== 'unknown' ? 1 : 0).join('')].join(':');
      if (this.fogKey === key) return this.fogCache;
      this.fogKey = key;
      const layer = document.createElement('canvas'); layer.width = Math.ceil(this.width * this.dpr); layer.height = Math.ceil(this.height * this.dpr);
      const c = layer.getContext('2d'); c.scale(this.dpr, this.dpr);
      c.beginPath();
      for (const cell of cells) if (!cell.visible || cell.kind === 'unknown') this.diamond(c, cell.x, cell.y, g, -.5);
      c.fillStyle = '#07160fa8'; c.shadowColor = '#06100ea0'; c.shadowBlur = Math.max(12, g.halfWidth * .45);
      c.filter = 'blur(' + Math.max(6, g.halfWidth * .14) + 'px)'; c.fill(); c.filter = 'none';
      c.shadowBlur = 0; c.save(); c.clip();
      const rnd = random(551);
      for (let i = 0; i < 24; i++) {
        const x = rnd() * this.width, y = rnd() * this.height, r = g.halfWidth * (1.2 + rnd() * 2.8);
        const mist = c.createRadialGradient(x, y, 0, x, y, r);
        mist.addColorStop(0, '#40534516'); mist.addColorStop(1, '#19271f00');
        c.fillStyle = mist; c.fillRect(x - r, y - r, r * 2, r * 2);
      }
      c.restore(); this.fogCache = layer; return layer;
    }

    routes(c, cells, g, theme, biome, seed) {
      const key = [seed, biome, this.width, this.height, this.dpr, g.originX, g.originY, g.halfWidth, cells.map(v => v.visible ? v.kind : '?').join(',')].join(':');
      if (key !== this.routeKey) {
        this.routeKey = key;
        const layer = document.createElement('canvas'); layer.width = Math.ceil(this.width * this.dpr); layer.height = Math.ceil(this.height * this.dpr);
        const p = layer.getContext('2d'); p.scale(this.dpr, this.dpr); this.plane(p, g);
        const palettes = {forest:['#24291b','#6f6041','#bdac78'],desert:['#59432a','#9a784a','#d4af72'],ice:['#263e40','#63878a','#bfd0c2'],crystal:['#342f3d','#776377','#bca295'],volcanic:['#211d19','#66503b','#af8958'],magma:['#301f18','#73503a','#b78a55'],toxic:['#243321','#5c6740','#9eaa69'],ocean:['#102e2d','#34635e','#78a49a'],gas:['#383528','#78705a','#c3ad7d'],rogue:['#1b292b','#506364','#9caeab']};
        const [edge, bed, light] = palettes[biome] || palettes.forest, fluid = ['gas', 'ocean'].includes(biome);
        const pass = cells.filter(v => v.visible && !['unknown', 'wall'].includes(v.kind));
        const known = new Map(pass.map(v => [v.x + ',' + v.y, v])), segments = [];
        for (const v of pass) for (const [dx, dy] of [[1, 0], [0, 1]]) {
          const n = known.get((v.x + dx) + ',' + (v.y + dy)); if (n) segments.push([v, n]);
        }
        const trace = (color, width) => {
          p.strokeStyle = color; p.lineWidth = width; p.lineCap = 'round'; p.lineJoin = 'round'; p.beginPath();
          for (const [a, b] of segments) { p.moveTo(a.x, a.y); p.lineTo(b.x, b.y); }
          p.stroke(); for (const v of pass) ellipse(p, v.x, v.y, width / 2, width / 2, color);
        };
        trace('#01090748', .5); trace(edge + '90', .44); trace(light + '40', .37); trace(bed + 'a8', .34);
        const stones = (x, y, rnd) => {
          for (let j = 0; j < 6; j++) {
            const xx = x + (rnd() - .5) * .25, yy = y + (rnd() - .5) * .25, w = .035 + rnd() * .055;
            path(p, [[xx - w, yy], [xx - w * .5, yy - w * .75], [xx + w * .7, yy - w * .6], [xx + w, yy + w * .6], [xx - w * .5, yy + w * .75]], j % 3 ? light + '54' : edge + '8a', '#12140d24', .008);
          }
        };
        if (!fluid) {
          for (const v of pass) stones(v.x, v.y, random(seed + v.x * 79 + v.y * 997));
          for (const [a, b] of segments) for (let j = 1; j < 5; j++) stones(mix(a.x, b.x, j / 5), mix(a.y, b.y, j / 5), random(seed + a.x * 139 + b.y * 37 + j * 519));
        } else {
          p.setLineDash([.08, .13]); trace(light + '68', .017); p.setLineDash([]);
        }
        this.routeLayer = layer;
      }
      c.drawImage(this.routeLayer, 0, 0, this.width, this.height);
    }

    drawScenery(c, cell, biome, theme, seed) {
      const rnd = random(seed + cell.x * 379 + cell.y * 1013);
      if (['forest', 'toxic'].includes(biome)) {
        for (let i = 0; i < 3; i++) {
          const x = -20 + rnd() * 40, y = 3 + rnd() * 9, h = 3 + rnd() * 7;
          line(c, [[x, y], [x - 2, y - h], [x + 1, y - h * .4]], i % 2 ? '#8d965a72' : '#a9a46c50', .65);
        }
      }
      if (cell.kind !== 'empty' || rnd() < .42) return;
      // Decoration sits beside the route. Only wall cells receive a full blocking silhouette.
      const x = rnd() < .5 ? -20 : 20, y = -8 + rnd() * 5;
      if (['forest', 'toxic'].includes(biome) && window.OrbitArt?.ready('fieldSprites')) {
        c.save(); c.globalAlpha = .78; sprite(c, biome === 'forest' ? 8 : 13, x, y - 3, 26 + rnd() * 10); c.restore();
      } else if (!['ocean', 'gas'].includes(biome)) rock(c, x, y, 3 + rnd() * 4, theme, seed + cell.x + cell.y);
    }

    draw(now) {
      const c = this.ctx; if (!c || this.dead) return;
      c.clearRect(0, 0, this.width, this.height); if (!this.data?.view) return;
      const layer=this.canvas.parentElement?.querySelector('#og-field-cells');
      const pending=!!this.prepared&&!this.prepared.ready&&!this.prepared.error;
      if(layer&&layer.inert!==pending)layer.inert=pending;
      if(this.prepared&&!this.prepared.ready&&!this.prepared.error){c.fillStyle='#17251b';c.fillRect(0,0,this.width,this.height);c.fillStyle='#eed5a3';c.font='14px sans-serif';c.textAlign='center';c.fillText('Preparando terreno…',this.width/2,this.height/2);return;}
      if(window.OrbitPrismaScene?.enabled(this.data)){window.OrbitPrismaScene.draw(this,now);return;}
      const { view, planet = {} } = this.data, biome = view.biome || planet.biome || 'forest', theme = THEMES[biome] || THEMES.forest;
      const g = this.geometry(), seed = seedOf(planet.seed || planet.id || planet.name), cells = view.cells || [], s = g.size;
      this.objectScale = s / 52; this.layoutCells(g);
      c.drawImage(this.terrain(theme, biome, seed, g), 0, 0, this.width, this.height);
      this.routes(c, cells, g, theme, biome, seed);
      c.drawImage(this.fog(g, cells), 0, 0, this.width, this.height);
      this.drawTrail(c, cells, g, view);
      for (const cell of cells) if (cell.visible && cell.kind !== 'unknown' && cell.adjacent && cell.moveAllowed) {
        const p = this.project(cell.x, cell.y, g);
        c.save(); c.beginPath(); this.diamond(c, cell.x, cell.y, g, 2.5);
        c.fillStyle = '#efc17a0c'; c.strokeStyle = '#e5ba725c'; c.lineWidth = .9; c.fill(); c.stroke();
        if (cell.kind === 'empty' || cell.collected) {
          const from = this.project(view.position.x, view.position.y, g);
          c.translate(p.x, p.y); c.rotate(Math.atan2(p.y - from.y, p.x - from.x));
          line(c, [[-3.5, -3], [1, 0], [-3.5, 3]], '#f0c785ad', 1.3);
        }
        c.restore();
      }
      const position = this.position ? this.currentPosition(now) : null;
      // Ground anchors use the exact same projection as the accessible cell buttons.
      // Keep the footprint stationary even when the specimen artwork bobs above it.
      for(const cell of cells){
        if(!cell.visible||cell.collected||(!cell.specimen&&!['ore','crystal','data','beacon','core'].includes(cell.kind)))continue;
        const p=this.project(cell.x,cell.y,g),violet=!!cell.specimen;
        c.save();c.strokeStyle=violet?'#d3b1f4cc':'#d6b66d88';c.fillStyle=violet?'#9a6fc51a':'#c49b5010';c.lineWidth=violet?1.8:1;
        c.beginPath();c.moveTo(p.x,p.y-g.halfHeight*.9);c.lineTo(p.x+g.halfWidth*.9,p.y);c.lineTo(p.x,p.y+g.halfHeight*.9);c.lineTo(p.x-g.halfWidth*.9,p.y);c.closePath();c.fill();c.stroke();
        if(violet){c.fillStyle='#eedbf9';c.font='10px sans-serif';c.textAlign='center';c.fillText((cell.x+1)+' · '+(cell.y+1),p.x,p.y+g.halfHeight*.78);}
        c.restore();
      }
      const objects = cells.filter(cell => cell.visible && cell.kind !== 'unknown').map(cell => ({ cell, x: cell.x, y: cell.y }));
      // Peripheral scenery is cosmetic and independent of hidden terrain. It frames the
      // traversable area as a continuous world, while all unknown game objects stay hidden.
      if (!['gas', 'ocean'].includes(biome)) for (let y = -3; y <= g.rows + 2; y++) for (let x = -3; x <= g.columns + 2; x++) {
        if (x >= 0 && y >= 0 && x < g.columns && y < g.rows) continue;
        const rnd = random(seed + x * 1171 + y * 7727);
        if (rnd() < .68) continue;
        const dx = x + (rnd() - .5) * .65, dy = y + (rnd() - .5) * .65;
        const point = this.project(dx, dy, g);
        // The forest frames the route without placing a cosmetic canopy in front
        // of a playable sector, a beacon or the landed ship.
        const obscuresRoute = cells.some(cell => {
          if (!cell.visible || cell.kind === 'unknown' || cell.kind === 'wall') return false;
          const target = this.project(cell.x, cell.y, g);
          return Math.abs(point.x - target.x) < s * .85 && point.y > target.y - s * .12 && point.y < target.y + s * 1.1;
        });
        if (!obscuresRoute) objects.push({ decor: true, x: dx, y: dy, variant: rnd() });
      }
      if (position) objects.push({ rover: true, x: position.x, y: position.y });
      objects.sort((a, b) => (a.x + a.y) - (b.x + b.y) || Number(!!a.rover) - Number(!!b.rover));
      for (const item of objects) {
        const p = this.project(item.x, item.y, g);
        c.save(); c.translate(p.x, p.y - s * .18); c.scale(s / 52, s / 52);
        if (item.decor) {
          c.globalAlpha = .76; ellipse(c, 3, 13, 25, 8, '#02090565');
          if (!sprite(c, WALL_ART[biome] ?? 7, 0, -5, 45 + item.variant * 14)) rock(c, 0, 0, 18, theme, seed + Math.floor(item.x * 11));
        } else if (item.rover) this.rover(c, biome, now, view);
        else { this.drawScenery(c, item.cell, biome, theme, seed); this.drawObject(c, item.cell, theme, biome, now, seed, view); }
        c.restore();
      }
      if(position)this.drawWheelDebris(c,biome,now,position,g);
      // The objective's known bearing may remain visible in fog; its terrain and loot stay hidden.
      if (view.core && !view.coreRecovered) {
        const core = cells.find(cell => cell.x === view.core.x && cell.y === view.core.y);
        if (core && (!core.visible || core.kind === 'unknown')) {
          const p = this.project(core.x, core.y, g);
          c.save(); c.translate(p.x, p.y); c.scale(s / 52, s / 52);
          glow(c, 0, 0, 23, '#d9a25733'); ellipse(c, 0, 0, 13, 7, null, '#e4bc8160');
          path(c, [[0, -11], [4, -4], [0, 3], [-4, -4]], '#e4bd78', '#ffe3a8'); c.restore();
        }
      }
      this.drawAtmosphere(c, cells, g, biome, now, seed); this.drawWeather(c, g, view, now);
      if (position) { const p = this.project(position.x, position.y, g); this.drawSignal(c, now, p.x, p.y, s); }
      if (!this.vignette || this.vignette.w !== this.width || this.vignette.h !== this.height) {
        const vignette = c.createRadialGradient(this.width * .5, this.height * .5, this.width * .24, this.width * .5, this.height * .5, Math.max(this.width, this.height) * .7);
        vignette.addColorStop(0, '#04100900'); vignette.addColorStop(1, '#030a08a0'); this.vignette = { w: this.width, h: this.height, fill: vignette };
      }
      c.fillStyle = this.vignette.fill; c.fillRect(0, 0, this.width, this.height);
    }

    drawTrail(c, cells, g, view) {
      if (!Array.isArray(view.trail) || view.trail.length < 2) return;
      const known = new Set(cells.filter(cell => cell.visible).map(cell => cell.x + ',' + cell.y));
      c.save(); c.setLineDash([2, 5]); c.strokeStyle = '#d7bc794f'; c.lineWidth = 1;
      for (let i = 1; i < view.trail.length; i++) {
        const a = view.trail[i - 1], b = view.trail[i];
        if (Math.abs(a.x - b.x) + Math.abs(a.y - b.y) !== 1 || !known.has(a.x + ',' + a.y) || !known.has(b.x + ',' + b.y)) continue;
        const aa = this.project(a.x, a.y, g), bb = this.project(b.x, b.y, g);
        line(c, [[aa.x, aa.y], [bb.x, bb.y]], c.strokeStyle, 1);
      }
      c.restore();
    }

    objectLabel(c, text, y = 20, warning = false) {
      const scale = Math.min(1.15, 1.3 / (this.objectScale || 1)), width = Math.max(40, text.length * 4.3 + 10);
      c.save(); c.translate(0, y); c.scale(scale, scale);
      c.fillStyle = warning ? '#261c12ee' : '#102018e8'; c.strokeStyle = warning ? '#d4a263' : '#9c8655'; c.lineWidth = .65;
      c.beginPath(); c.roundRect(-width / 2, -6, width, 12, 4); c.fill(); c.stroke();
      c.fillStyle = '#ead9b0'; c.textAlign = 'center'; c.font = '8px sans-serif'; c.fillText(text, 0, 2.5); c.restore();
    }

    drawObject(c, cell, theme, biome, now, seed, view) {
      const rnd = random(seed + cell.x * 139 + cell.y * 1009), kind = cell.kind;
      if (cell.collected && !['base', 'wall'].includes(kind)) {
        ellipse(c, 0, 5, 10, 4.5, '#08233366', '#95b6b82c');
        line(c, [[-3, 3], [-.4, 5.5], [5, .5]], '#b2dfb787', 1.1); return;
      }
      // Crystal cliffs are barriers, not the same collectible crystal sprite.
      if(kind==='wall'&&biome==='crystal'){
        [[-12,7,13],[10,5,15],[-2,-7,17]].forEach(([x,y,size],i)=>rock(c,x,y,size,{...theme,rock:'#75617c',shadow:'#302a40'},seed+cell.x*71+cell.y*83+i));
        line(c,[[-18,9],[-7,-4],[4,8],[15,-9]],'#b4a0c25c',1.4);return;
      }
      if(window.OrbitArt?.ready('fieldSprites')){
        let index=({base:2,core:3,beacon:6,ore:4,crystal:5,data:6,wall:WALL_ART[biome]??7})[kind];

        // The extraction ship keeps its own hull even when the remote vehicle is a probe.
        if(index!==undefined){
          if(kind==='core'&&view.coreRecovered){ellipse(c,0,7,14,6,'#162d35','#b6dcca');line(c,[[-4,5],[0,9],[7,1]],'#b6edca',2);return;}
          ellipse(c,1,15,18,6,'#03141e70');
          if(['core','beacon','crystal','data','base'].includes(kind))glow(c,0,1,25,kind==='core'?'#f4c37540':'#6bded52e');
          const bob=kind==='core'&&!this.reduced?Math.sin(now*.002)*1.2:0;
          c.save();if(kind==='hazard'&&biome==='ocean')c.filter='hue-rotate(145deg) saturate(.7)';sprite(c,index,0,-1+bob,kind==='wall'?53:kind==='base'?40:36);c.restore();
          if(['ore','crystal','data'].includes(kind)){
            const label={ore:'Minério',crystal:'Cristais',data:'Dados'}[kind];
            this.objectLabel(c,label,22);
          }
          return;
        }
      }
      if (kind === 'base') {
        glow(c, 0, 2, 27, '#86dce024'); ellipse(c, 0, 5, 20, 13, '#123440', '#92d9d477'); ellipse(c, 0, 5, 16, 10, null, '#92d9d438');
        for (let i = 0; i < 4; i++) { const a = Math.PI / 4 + i * Math.PI / 2; ellipse(c, Math.cos(a) * 18, 5 + Math.sin(a) * 11, 1.3, 1.1, '#aeebdc'); }
        {
          ellipse(c, 2, 8, 8, 4, '#07192288'); path(c, [[-4, -9], [-9, 7], [-5, 9], [0, 3], [5, 9], [9, 7], [4, -9]], '#e79868');
          const metal = c.createLinearGradient(-5, 0, 5, 0); metal.addColorStop(0, '#9facb0'); metal.addColorStop(.4, '#edf0dc'); metal.addColorStop(1, '#738992');
          path(c, [[0, -18], [5, -9], [5, 7], [-5, 7], [-5, -9]], metal, '#e4ead659', .7); ellipse(c, 0, -6, 2.3, 3, '#1e5364', '#9ee4e2'); line(c, [[-4, 3], [4, 3]], '#e99b70', 2);
        }
      } else if (kind === 'core') {
        const recovered = view.coreRecovered;
        glow(c, 0, -2, 27, recovered ? '#8cbab520' : '#e4b07542'); ellipse(c, 0, 10, 17, 6, '#091a2877');
        path(c, [[-15, 5], [0, -3], [15, 5], [15, 9], [0, 17], [-15, 9]], '#324953', '#c6c9a532');
        path(c, [[-15, 5], [0, -3], [15, 5], [0, 13]], '#5a6e71', '#bcc1a961');
        for (const [x, y, h] of [[-10, 0, 13], [10, 0, 13], [0, 8, 8]]) {
          path(c, [[x - 3, y + 4], [x - 3, y - h], [x, y - h - 3], [x + 3, y - h], [x + 3, y + 4]], '#809a98', '#d5dec958', .7); line(c, [[x, y - h + 1], [x, y]], '#edd7ac', 1);
        }
        if (!recovered) { const bob = this.reduced ? 0 : Math.sin(now * .0028) * 1.2; path(c, [[0, -17 + bob], [7, -8 + bob], [0, -1 + bob], [-7, -8 + bob]], '#eac88b', '#fff0be'); path(c, [[0, -17 + bob], [0, -1 + bob], [-7, -8 + bob]], '#91d8d5'); ellipse(c, 0, -8 + bob, 2, 2, '#eafde8'); }
      } else if (kind === 'ore') {
        [[-8, 5, 10], [7, 7, 9], [0, -3, 10]].forEach(([x, y, s], i) => { rock(c, x, y, s, { ...theme, rock: '#a88b6b', shadow: '#53605f' }, seed + i); line(c, [[x - 3, y + 1], [x + 1, y - 3], [x + 4, y - 2]], '#ffc384b0', 1.1); });
      } else if (kind === 'crystal') {
        ellipse(c, 0, 10, 15, 5, '#12233988'); glow(c, 0, 1, 19, '#b695ef2e');
        for (const [x, y, h, w] of [[-9, 7, 14, 4], [7, 7, 18, 5], [0, 10, 28, 6]]) {
          path(c, [[x - w, y], [x - w, y - h + 6], [x, y - h], [x + w, y - h + 6], [x + w, y], [x, y + 3]], '#9a91c8', '#d4caedb3', .7);
          path(c, [[x, y - h], [x + w, y - h + 6], [x + w, y], [x, y + 3]], '#5e729b'); line(c, [[x, y - h + 2], [x, y]], '#e7d8efc9', .8);
        }
      } else if (kind === 'data') {
        ellipse(c, 1, 10, 14, 5, '#091b2788'); path(c, [[-10, -6], [6, -11], [12, -6], [12, 10], [-4, 15], [-10, 10]], '#546e76', '#92b7b84c');
        path(c, [[-10, -6], [6, -11], [12, -6], [-4, -1]], '#91a7a5'); path(c, [[-4, -1], [12, -6], [12, 10], [-4, 15]], '#284654');
        path(c, [[-1, 2], [9, -1], [9, 6], [-1, 9]], '#8ed9d0', '#c5f7dd'); line(c, [[0, 4], [3, 5], [7, 1]], '#285e6e', 1); line(c, [[-7, 3], [-7, 8]], '#f0b682', 1.5); glow(c, 4, 4, 14, '#8ddccc23');
      } else if (kind === 'wall') {
        if (biome === 'gas') {
          for (let i = 0; i < 4; i++) { c.beginPath(); c.ellipse(0, 1, 7 + i * 4, 2 + i * 2, -.35, 0, TAU * .77); c.strokeStyle = i % 2 ? '#d7c2a145' : '#241f3388'; c.lineWidth = 2; c.stroke(); }
          line(c, [[-5, -9], [3, -2], [-2, 4], [6, 12]], '#e9d5aa7a', 1.3);
        } else {
          [[-11, 7, 11], [9, 6, 14], [-2, -4, 15]].forEach(([x, y, size], i) => rock(c, x, y, size, theme, seed + i + cell.x + cell.y * 3));
          if (biome === 'forest') for (const [x, y] of [[-9, -3], [7, 2]]) { ellipse(c, x, y, 8, 5, '#426c59'); ellipse(c, x - 1, y - 2, 5, 3.5, '#69815d'); }
        }
      } else if (kind === 'hazard') {
        glow(c, 0, 2, 24, ['ice', 'rogue', 'ocean'].includes(biome) ? '#719bcc30' : '#ed8b5c29');
        if (['gas', 'ocean', 'toxic'].includes(biome)) {
          for (let i = 0; i < 3; i++) { c.beginPath(); c.ellipse(0, 2, 8 + i * 5, 3 + i * 3, -.2, .3 + i, TAU + i - .5); c.strokeStyle = biome === 'toxic' ? '#cfdb8c70' : '#b0cbd06b'; c.lineWidth = 1.6; c.stroke(); }
          ellipse(c, 0, 2, 6, 3, '#092638a8');
        } else {
          path(c, [[-20, -14], [-8, -5], [-12, 5], [1, 9], [10, 19], [8, 5], [-4, 2], [1, -7]], '#091b28');
          line(c, [[-18, -13], [-6, -5], [-9, 3], [3, 7], [10, 19]], ['ice', 'rogue'].includes(biome) ? '#9fc9df94' : '#efa16fbb', 1.4);
          line(c, [[-4, 2], [3, -2], [12, 0]], '#e5b49475', .8);
        }
        const cost=cell.traversalCost;
        if(cost)this.objectLabel(c,'−'+cost.reserve+' E · −'+cost.integrity+' INT',23,true);

      }
    }

    drawWeather(c,g,view,now){
      const weather=view.weather,biome=view.biome;
      // Hostile biomes read as hostile even in calm; the storm phase drives the rest.
      const hostile=['magma','toxic','volcanic','gas','ice','desert'].includes(biome);
      if(!weather?.rigorous&&!hostile)return;
      const strength=weather?.active?1:weather?.warning?.62:hostile?.4:.25;
      const t=this.reduced?0:now*.001,color=({ice:'#e3f7ff',magma:'#ffbb6f',volcanic:'#efbca3',gas:'#ebc894',toxic:'#b4ec88',ocean:'#98f1ed',desert:'#efc086',forest:'#cfe8d8',crystal:'#dcc6ff',rogue:'#bcd6f5'})[biome]||'#bedee5';
      const gust=this.reduced?.5:.5+.5*Math.sin(t*.7)*Math.sin(t*.23+1.7);
      c.save();c.beginPath();c.rect(0,0,this.width,this.height);c.clip();
      const wash={toxic:'#9fbf4d',magma:'#ff7a2a',volcanic:'#c97a4a',ice:'#cfe9f5',desert:'#e8b96a',gas:'#e6cf9a'}[biome];
      if(wash){c.globalAlpha=.04+strength*.09;c.fillStyle=wash;c.fillRect(0,0,this.width,this.height);}
      const r=random(773),count=this.reduced?16:Math.round(34+strength*96);
      for(let i=0;i<count;i++){
        const fall=['forest','ocean'].includes(biome)?300:biome==='magma'?70:44;
        const x=((r()*this.width+t*(30+gust*110)*strength)+this.width)%this.width,y=(r()*this.height+t*fall)%this.height;
        c.globalAlpha=strength*(.25+r()*.55);
        if(biome==='ice'||biome==='toxic'||biome==='crystal')ellipse(c,x,y,1.6,1.6,color);
        else if(biome==='magma')ellipse(c,x,y,2,2,'#ffb04b');
        else ellipse(c,x,y,biome==='gas'?7:2.6,biome==='gas'?2.6:3.4,color);
      }
      // Drifting banks: toxic fog, gas cloud bands, sand and snow sheets.
      if(['toxic','gas','desert','ice'].includes(biome)){
        for(let i=0;i<6;i++){
          const x=((i*197+t*(16+gust*34))%(this.width+280))-140,y=(i*83)%this.height;
          const bank=c.createRadialGradient(x,y,0,x,y,130);
          bank.addColorStop(0,color+Math.round(30+strength*70).toString(16).padStart(2,'0'));bank.addColorStop(1,color+'00');
          c.globalAlpha=1;c.fillStyle=bank;c.fillRect(x-130,y-65,260,130);
        }
      }
      if(strength>.5){
        const v=c.createRadialGradient(this.width/2,this.height/2,Math.min(this.width,this.height)*.36,this.width/2,this.height/2,Math.max(this.width,this.height)*.72);
        v.addColorStop(0,'rgba(0,0,0,0)');v.addColorStop(1,'rgba(0,0,0,'+(strength-.5)*.55+')');
        c.globalAlpha=1;c.fillStyle=v;c.fillRect(0,0,this.width,this.height);
      }
      c.restore();
    }

    drawAtmosphere(c,cells,g,biome,now,seed){
      if(this.reduced)return;
      const r=random(seed),known=new Set(cells.filter(v=>v.visible&&v.kind!=='unknown').map(v=>v.x+','+v.y));
      c.save();
      for(let i=0;i<15;i++){
        const x=(r()*this.width+Math.sin(now*.00025+i)*8+this.width)%this.width;
        const y=(r()*this.height-now*(biome==='ocean'?.004:.0015)+this.height*100)%this.height;
        if(!known.has((()=>{const cell=this.cellAt(x,y,g);return cell?cell.x+','+cell.y:'';})()))continue;
        c.globalAlpha=.16+Math.sin(now*.001+i)**2*.35;
        const color=['magma','volcanic'].includes(biome)?'#ffba63':biome==='forest'?'#c7f79a':'#bce9ee';
        ellipse(c,x,y,i%3===0?1.2:.7,i%3===0?1.2:.7,biome==='ocean'?null:color,biome==='ocean'?color:null);
      }
      c.restore();
    }

    rover(c, biome, now, view) {
      const medium=view.medium||this.data?.planet?.medium||(['ocean','gas'].includes(biome)?(biome==='gas'?'gas':'liquid'):'solid');
      const probe=medium==='gas'||medium==='liquid',moving=!!this.motion&&!this.reduced;
      const bob=this.reduced?0:probe?Math.sin(now*.003)*.7:moving?Math.sin(now*.045)*.55:0;
      ellipse(c,0,16,17,6,'#030c0899');
      c.save();
      // Preserve the approved painted vehicle; mirror its native three-quarter view toward travel.
      if(!probe&&window.OrbitArt?.ready('roverDirections')){
        const im=window.OrbitArt.images.roverDirections,i=this.roverDirection??0,w=im.naturalWidth/2,h=im.naturalHeight/2;
        c.drawImage(im,i%2*w,Math.floor(i/2)*h,w,h,-24,-27+bob,48,48);
      }else{if(Math.sin(this.heading)<-.1)c.scale(-1,1);sprite(c,probe?1:0,0,-3+bob,48);}
      // Subtle rotating highlights stay inside the three visible tire hubs of the original painting.
      if(!probe&&moving)for(const [rawX,y,r]of [[4,15,2.3],[10,10,2],[15,5,1.7]]){
        const x=([1,2].includes(this.roverDirection)?-1:1)*rawX;
        c.save();c.translate(x,y);c.rotate(now*.025);c.strokeStyle='#d8b77a99';c.lineWidth=.6;
        for(let i=0;i<3;i++){c.rotate(TAU/3);c.beginPath();c.moveTo(.6,0);c.lineTo(r,0);c.stroke();}c.restore();
      }
      c.restore();
      if(view.coreRecovered){glow(c,13,-15,9,'#ffd47b55');path(c,[[13,-20],[17,-15],[13,-10],[9,-15]],'#ffe0a1','#fff8dd');}
    }

    drawWheelDebris(c,biome,now,position,g){
      if(this.reduced){this.wheelDebris=[];return;}
      const particles=this.wheelDebris||(this.wheelDebris=[]),wet=['forest','toxic'].includes(biome),snow=biome==='ice',fluid=['ocean','gas'].includes(biome);
      if(this.motion&&now-(this.lastDebrisAt||0)>22){
        this.lastDebrisAt=now;
        const dx=this.motion.to.x-this.motion.from.x,dy=this.motion.to.y-this.motion.from.y,len=Math.hypot(dx,dy)||1;
        for(let i=0;i<3;i++){const side=i%2?1:-1;
          particles.push({x:position.x-dx/len*.12-dy/len*side*.09,y:position.y-dy/len*.12+dx/len*side*.09,
            vx:-dx/len*.24-dy/len*side*(.12+Math.random()*.15),vy:-dy/len*.24+dx/len*side*(.12+Math.random()*.15),born:now,life:wet?750:1100,size:2+Math.random()*3,biome});
        }
      }
      const tint=({ice:'#eff5e9',forest:'#a48757',toxic:'#a1ac66',desert:'#dcbb84',volcanic:'#a58a75',magma:'#bd8d69',crystal:'#b9a6cb',rogue:'#a3b0b8',ocean:'#9cdbd3',gas:'#e3cfaa'})[biome]||'#c2a077';
      c.save();
      for(let i=particles.length-1;i>=0;i--){const p=particles[i],age=(now-p.born)/p.life;if(age>=1||p.biome!==biome){particles.splice(i,1);continue;}
        const q=this.project(p.x+p.vx*age,p.y+p.vy*age,g),scale=g.size/52;
        const radius=p.size*Math.max(.6,scale*.5),lift=Math.sin(age*Math.PI)*(wet?9:15)*Math.max(.7,scale*.4);
        c.globalAlpha=(1-age)*.8;
        if(!wet&&!snow&&!fluid){c.globalAlpha=(1-age)*.22;ellipse(c,q.x,q.y+5,radius*(2+age*4),radius*(1+age*2),tint);c.globalAlpha=(1-age)*.8;}
        ellipse(c,q.x,q.y+5-lift,radius*(wet?1.2:.7),radius*(snow?.65:.45),tint);
      }
      c.restore();
      if(particles.length>160)particles.splice(0,particles.length-160);
    }

    drawSignal(c, now, x, y, size) {
      if (!this.signal) return;
      const t = (now - this.signal.start) / 950;
      if (t >= 1 || this.reduced) { this.signal = null; return; }
      c.save(); c.globalAlpha = Math.pow(1 - t, 2); c.lineWidth = 1.7;
      c.strokeStyle = /damage|hazard|hit/.test(this.signal.kind) ? '#f0a079' : /core|recover|collect/.test(this.signal.kind) ? '#f8d393' : '#dbbe7d';
      c.beginPath(); c.ellipse(x, y, size * (.3 + t * 2.6), size * (.15 + t * 1.3), 0, 0, TAU); c.stroke(); c.restore();
    }

    destroy() {
      this.dead = true; this.stop(); this.resizeObserver?.disconnect(); this.intersection?.disconnect();
      this.media.removeEventListener?.('change', this.onReduce); document.removeEventListener('visibilitychange', this.onVisibility);
      this.canvas.removeEventListener('pointerup', this.onPointer);
      window.removeEventListener('orbit-art-ready',this.onArtReady); this.data = null; this.cache = null; this.fogCache=null;this.routeLayer=null;
      this.planarGround=null;this.planarLayout=null;this.prismaFog=null;this.rainAtlas=null;
    }
  }

  window.OrbitExpeditionScene = OrbitExpeditionScene;
})();

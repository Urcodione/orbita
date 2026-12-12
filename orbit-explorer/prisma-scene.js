(function () {
  'use strict';
  const TAU = Math.PI * 2;
  const clamp = (n, a, b) => Math.max(a, Math.min(b, n));
  const keys = { forest: 'prismaForest', ice: 'prismaIce', volcanic: 'prismaVolcanic', gas: 'prismaGas', desert:'worlds2d', ocean:'worlds2d', crystal:'worlds2d', magma:'worlds2d', toxic:'worlds2d', rogue:'worlds2d' };
  const atlasBiomes=['desert','ocean','crystal','magma','toxic','rogue'];
  // Opaque sole positions measured in the shipped 631x623 atlas cells.
  const soles = [[230,603],[394,606],[366,592],[260,592]];
  function explorerAnchor(direction) { const sole=soles[direction]||soles[0]; return {x:sole[0]/631,y:sole[1]/623}; }
  const palettes = {
    forest: { ground: '#354530', mist: '#b1beb1', line: '#ddbb75', stone: '#72795a' },
    ice: { ground: '#7c9ca3', mist: '#d4e0de', line: '#f4dba2', stone: '#a2c8ce' },
    volcanic: { ground: '#49372c', mist: '#9e9685', line: '#edb771', stone: '#65534a' },
    gas: { ground: '#756c53', mist: '#d0cab0', line: '#f0d7a0', stone: '#9b9173' }
  };
  Object.assign(palettes,{
    desert:{ground:'#97784a',mist:'#d5bf98',line:'#efcc86',stone:'#8a6740'},
    ocean:{ground:'#416e6b',mist:'#80bdbb',line:'#b6e8d8',stone:'#648a80'},
    crystal:{ground:'#6a5275',mist:'#b9aaca',line:'#e1caee',stone:'#a394be'},
    magma:{ground:'#382e2a',mist:'#ad8069',line:'#f6ac65',stone:'#66504a'},
    toxic:{ground:'#555b32',mist:'#b9bf7d',line:'#c5d18b',stone:'#7c8055'},
    rogue:{ground:'#293848',mist:'#8098ac',line:'#b4cddd',stone:'#5b738a'}
  });
  function enabled(data) { return !!data?.view; }
  function geometry(scene) {
    const columns = scene.data?.view?.width || 6, rows = scene.data?.view?.height || 6;
    const padX = Math.min(18, scene.width * .035), top = Math.min(34, scene.height * .10), bottom = Math.min(26, scene.height * .075);
    const stepX = (scene.width - padX * 2) / columns, stepY = (scene.height - top - bottom) / rows;
    return { planar: true, columns, rows, stepX, stepY, halfWidth: stepX / 2, halfHeight: stepY / 2,
      originX: padX + stepX / 2, originY: top + stepY / 2, size: clamp(Math.min(stepX, stepY) * 1.12, 25, 76), follow: false };
  }
  function project(x, y, g) { return { x: g.originX + x * g.stepX, y: g.originY + y * g.stepY }; }
  function cellAt(px, py, g) {
    const x = Math.floor((px - g.originX) / g.stepX + .5), y = Math.floor((py - g.originY) / g.stepY + .5);
    return x >= 0 && y >= 0 && x < g.columns && y < g.rows ? { x, y } : null;
  }
  function layoutCells(scene, g) {
    const layer = scene.canvas.parentElement?.querySelector('#og-field-cells');
    if (!layer) return;
    layer.dataset.projection = 'planar';
    Object.assign(layer.style, { inset: '0', display: 'block', pointerEvents: 'none' });
    for (const button of layer.querySelectorAll('[data-expedition-x]')) {
      const x = Number(button.dataset.expeditionX), y = Number(button.dataset.expeditionY), p = project(x, y, g);
      Object.assign(button.style, { position: 'absolute', left: (p.x - g.stepX / 2) + 'px', top: (p.y - g.stepY / 2) + 'px',
        width: g.stepX + 'px', height: g.stepY + 'px', minWidth: '0', minHeight: '0', clipPath: 'none', borderRadius: '8px',
        pointerEvents: 'auto', zIndex: '1', visibility: 'visible' });
      button.tabIndex = button.disabled ? -1 : 0;
    }
  }
  // A hose can only traverse ground already visited by the explorer. Using this graph also
  // reconstructs its route after loading a save without adding renderer state to the save.
  function hoseRoute(view) {
    // Validation build: no cable length cap or upgrade requirement; reach follows the playable map.
    const base = view.base || { x: 2, y: 5 }, target = view.position || base, key = p => p.x + ',' + p.y;
    const passable = new Map((view.cells || []).filter(c => c.visited && c.kind !== 'wall').map(c => [key(c), c]));
    for (const p of view.trail || []) {
      const cell = (view.cells || []).find(c => c.x === p.x && c.y === p.y);
      if (cell && cell.kind !== 'wall') passable.set(key(p), p);
    }
    passable.set(key(base), base); passable.set(key(target), target);
    const queue = [base], previous = new Map([[key(base), null]]);
    for (let n = 0; n < queue.length; n++) {
      const p = queue[n]; if (key(p) === key(target)) break;
      for (const [dx, dy] of [[0, -1], [-1, 0], [1, 0], [0, 1]]) {
        const next = { x: p.x + dx, y: p.y + dy }, k = key(next);
        if (passable.has(k) && !previous.has(k)) { previous.set(k, p); queue.push(next); }
      }
    }
    if (!previous.has(key(target))) return [base];
    const route = []; let p = target;
    while (p) { route.push({ x: p.x, y: p.y }); p = previous.get(key(p)); }
    return route.reverse();
  }
  function ellipse(c, x, y, w, h, fill, stroke) {
    c.beginPath(); c.ellipse(x, y, w, h, 0, 0, TAU);
    if (fill) { c.fillStyle = fill; c.fill(); } if (stroke) { c.strokeStyle = stroke; c.lineWidth = 1; c.stroke(); }
  }
  function strokePath(c, points) {
    if (!points.length) return;
    c.beginPath(); c.moveTo(points[0].x, points[0].y);
    for (let i = 1; i < points.length - 1; i++) {
      const p = points[i], next = points[i + 1]; c.quadraticCurveTo(p.x, p.y, (p.x + next.x) / 2, (p.y + next.y) / 2);
    }
    if (points.length > 1) { const last = points[points.length - 1]; c.lineTo(last.x, last.y); }
    c.stroke();
  }
  function sprite(c, index, p, size) {
    const art = window.OrbitArt; if (!art?.ready('fieldSprites')) return false;
    const im = art.images.fieldSprites, w = im.naturalWidth / 4, h = im.naturalHeight / 4;
    c.drawImage(im, index % 4 * w, Math.floor(index / 4) * h, w, h, p.x - size / 2, p.y - size * .89, size, size);
    return true;
  }
  const crops=new WeakMap();
  const preparations=new Map();
  function prepare(data){
    const biome=data?.view?.biome||data?.planet?.biome||'forest',ship=window.OrbitArt?.hullKeys(data?.shipModel)?.ship||'ship',key=biome+':'+ship;
    if(preparations.has(key))return preparations.get(key);
    const entry={ready:false,error:false};preparations.set(key,entry);
    entry.promise=(async()=>{for(const name of [keys[biome]||keys.forest,'fieldSprites','prismaExplorer',ship,'xenoSpecimens']){
      await new Promise(resolve=>setTimeout(resolve,0));
      const im=window.OrbitArt?.images[name];if(im)await im.decode();
    }entry.ready=true;})().catch(()=>{entry.error=true;preparations.delete(key);});
    return entry;
  }
  function trimmed(im,index=0,columns=1,rows=1){
    const prepared=window.OrbitFieldCrops?.[im.orbitArtKey]?.[[index,columns,rows].join(':')];if(prepared)return prepared;
    let cache=crops.get(im);if(!cache){cache=new Map();crops.set(im,cache);}const key=[index,columns,rows].join(':');if(cache.has(key))return cache.get(key);
    const w=Math.floor(im.naturalWidth/columns),h=Math.floor(im.naturalHeight/rows),sx=index%columns*w,sy=Math.floor(index/columns)*h;
    const canvas=document.createElement('canvas');canvas.width=w;canvas.height=h;const ctx=canvas.getContext('2d');ctx.drawImage(im,sx,sy,w,h,0,0,w,h);const bytes=ctx.getImageData(0,0,w,h).data;
    let left=w,top=h,right=0,bottom=0;for(let y=0;y<h;y++)for(let x=0;x<w;x++)if(bytes[(y*w+x)*4+3]>100){left=Math.min(left,x);right=Math.max(right,x);top=Math.min(top,y);bottom=Math.max(bottom,y);}
    const r=left<=right?{x:sx+left,y:sy+top,w:right-left+1,h:bottom-top+1}:{x:sx,y:sy,w,h};cache.set(key,r);return r;
  }
  function landedShip(c,scene,p,g){
    const art=window.OrbitArt,key=art?.hullKeys?.(scene.data.shipModel)?.ship||'ship';
    if(!art?.ready(key)){sprite(c,2,p,g.size*1.95);return;}
    const im=art.images[key],r=trimmed(im),h=g.size*1.95,w=h*r.w/r.h;
    c.drawImage(im,r.x,r.y,r.w,r.h,p.x-w/2,p.y-h,w,h);
  }
  function background(c, scene, biome, palette) {
    const art = window.OrbitArt, key = keys[biome] || keys.forest;
    c.fillStyle = palette.ground; c.fillRect(0, 0, scene.width, scene.height);
    if (art?.ready(key)) {
      const im = art.images[key], scale = Math.max(scene.width / im.naturalWidth, scene.height / im.naturalHeight);
      const w = im.naturalWidth * scale, h = im.naturalHeight * scale;
      const index=atlasBiomes.indexOf(biome);
      if(index>=0)c.drawImage(im,index%2*im.naturalWidth/2,Math.floor(index/2)*im.naturalHeight/3,im.naturalWidth/2,im.naturalHeight/3,0,0,scene.width,scene.height);
      else c.drawImage(im, 0, 0, scene.width, scene.height);
    }
    // The painting and camera never move. Weather alone can pass over this ground.
    c.fillStyle = '#08120a0a'; c.fillRect(0, 0, scene.width, scene.height);
  }
  function fog(scene, g, cells, palette) {
    const key = [scene.width, scene.height, scene.dpr, palette.mist, cells.map(c => c.visible ? 1 : 0).join('')].join(':');
    if (scene.prismaFogKey === key) return scene.prismaFog;
    const layer = document.createElement('canvas'), dpr = scene.dpr || 1;
    layer.width = Math.ceil(scene.width * dpr); layer.height = Math.ceil(scene.height * dpr);
    const c = layer.getContext('2d'); c.scale(dpr, dpr);
    c.fillStyle = '#17251b55'; c.fillRect(0, 0, scene.width, scene.height);
    const light = c.createLinearGradient(0, 0, 0, scene.height);
    light.addColorStop(0, palette.mist + '30'); light.addColorStop(1, palette.mist + '08');
    c.fillStyle = light; c.fillRect(0, 0, scene.width, scene.height);
    c.globalCompositeOperation = 'destination-out';
    for (const cell of cells) if (cell.visible && cell.kind !== 'unknown') {
      const p = project(cell.x, cell.y, g), r = Math.max(g.stepX, g.stepY) * .88;
      const clear = c.createRadialGradient(p.x, p.y, 0, p.x, p.y, r);
      clear.addColorStop(0, '#000'); clear.addColorStop(.65, '#000'); clear.addColorStop(1, '#0000');
      c.fillStyle = clear; c.fillRect(p.x - r, p.y - r, r * 2, r * 2);
    }
    c.globalCompositeOperation = 'source-over'; scene.prismaFogKey = key; scene.prismaFog = layer;
    return layer;
  }
  function groundObject(c, cell, g, biome, palette) {
    if (!cell.visible || cell.kind === 'unknown' || cell.kind === 'base') return;
    const p = project(cell.x, cell.y, g), size = g.size * .67;
    if(cell.specimen){
      const catalog=window.OrbitEngine?.xenoCatalog?.SPECIMENS||[],index=catalog.findIndex(sp=>sp.id===cell.specimen);
      if(index>=0&&window.OrbitArt?.ready('xenoSpecimens')){
        const sp=catalog[index],im=window.OrbitArt.images.xenoSpecimens,r=trimmed(im,index,4,4),h=g.size*(sp.kind==='flora'?.95:1.05),w=h*r.w/r.h;
        if(!sp.biomes.includes(biome)){
          const habitat=palettes[sp.biomes[0]]||palette,radius=g.size*.65;
          const soil=c.createRadialGradient(p.x,p.y,0,p.x,p.y,radius);soil.addColorStop(0,habitat.ground+'ee');soil.addColorStop(1,habitat.ground+'00');c.fillStyle=soil;c.fillRect(p.x-radius,p.y-radius,radius*2,radius*2);
        }
        ellipse(c,p.x,p.y+1,Math.min(w*.4,g.stepX*.38),g.size*.07,palette.ground+'dd');
        c.drawImage(im,r.x,r.y,r.w,r.h,p.x-w/2,p.y-h,w,h);
        c.fillStyle='#eed2ff';c.font='bold 8px sans-serif';c.textAlign='center';c.fillText('ÚNICO',p.x,p.y+10);return;
      }
    }
    if (cell.collected) { ellipse(c, p.x, p.y, size * .16, size * .07, '#ceb98a66'); return; }
    if (cell.kind === 'empty') return;
    // Deposits emerge from the soil: no pedestal, halo or levitating resource icon.
    if (['ore','crystal','data'].includes(cell.kind)) {
      const art=window.OrbitArt;
      if(art?.ready('fieldSprites')){
        const im=art.images.fieldSprites,index=cell.kind==='crystal'?5:cell.kind==='data'?7:4,r=trimmed(im,index,4,4);
        const w=size*.9,h=w*r.h/r.w;
        const soil=c.createRadialGradient(p.x,p.y,0,p.x,p.y,size*.55);
        soil.addColorStop(0,palette.ground+'aa');soil.addColorStop(1,palette.ground+'00');
        ellipse(c,p.x,p.y,size*.55,size*.2,soil);
        c.drawImage(im,r.x,r.y,r.w,r.h,p.x-w/2,p.y-h,w,h);
        const seam=c.createLinearGradient(0,p.y-3,0,p.y+3);seam.addColorStop(0,palette.ground+'00');seam.addColorStop(1,palette.ground+'aa');
        ellipse(c,p.x,p.y,w*.45,3,seam);return;
      }
      c.save(); c.translate(p.x,p.y);
      ellipse(c,0,2,size*.44,size*.19,palette.ground);
      for(let i=0;i<5;i++){
        const x=(i-2)*size*.14,y=(i%2)*size*.07,h=size*(.13+(i%3)*.07);
        c.beginPath();c.moveTo(x-size*.12,y+3);c.lineTo(x-size*.09,y-h*.6);c.lineTo(x+size*.02,y-h);c.lineTo(x+size*.13,y-h*.4);c.lineTo(x+size*.15,y+3);c.closePath();
        c.fillStyle=cell.kind==='crystal'?['#7e9495','#b1c7c1','#d2ddcb'][i%3]:cell.kind==='data'?'#677768':palette.stone;c.fill();
        c.strokeStyle=cell.kind==='ore'?'#c19b60':'#c6ddd1';c.lineWidth=.8;c.beginPath();c.moveTo(x-size*.05,y);c.lineTo(x+size*.02,y-h*.7);c.stroke();
      }
      ellipse(c,0,5,size*.43,size*.07,palette.ground+'bb');c.restore();return;
    }
    if (cell.kind === 'hazard') {
      c.save(); c.strokeStyle = biome === 'ice' ? '#d9f1f0aa' : biome === 'volcanic' ? '#e9a05a88' : '#b4b59a99'; c.lineWidth = 2;
      c.beginPath(); c.moveTo(p.x - size * .35, p.y - size * .14); c.lineTo(p.x - size * .08, p.y);
      c.lineTo(p.x + size * .08, p.y - size * .08); c.lineTo(p.x + size * .34, p.y + size * .17); c.stroke();
      c.restore(); return;
    }
    const index = cell.kind === 'wall' ? ({forest:8,ice:9,volcanic:11,magma:11,desert:10,ocean:12,toxic:13,crystal:5,rogue:7,gas:7}[biome] ?? 7) : ({ore:4,crystal:5,data:6,beacon:6,core:3})[cell.kind];
    if (index === undefined) return;
    ellipse(c, p.x + 1, p.y + 1, size * .35, size * .12, '#09120b65');
    sprite(c, index, p, cell.kind === 'wall' ? size * 1.08 : size);
  }
  function drawHose(c, scene, view, g, position, explorerSize) {
    let route = hoseRoute(view); const base = view.base || { x: 2, y: 5 };
    const ship = project(base.x, base.y, g), target = project(position.x, position.y, g);
    if(scene.motion?.points&&scene.motion.fromHose)route=scene.motion.fromHose.slice(0,scene.motion.fromHose.length-(scene.motion.segment||0));
    else if(scene.motion?.fromHose){
      route=scene.motion.fromHose.slice();const previous=route[route.length-2];
      if(!previous||previous.x!==view.position.x||previous.y!==view.position.y)route.push(view.position);
    }
    let points = route.map(p => project(p.x, p.y, g));
    if (points.length === 1 && (position.x !== base.x || position.y !== base.y)) return;
    if (scene.motion && points.length > 1) {
      // Stop the floor hose at the walking figure, not its destination tile.
      points[points.length - 1] = target;
    }
    points[0] = { x: ship.x + g.size * .26, y: ship.y - g.size * .17 };
    if (points.length === 1) points.push({ x: target.x + g.size * .43, y: target.y + 2 });
    else points[points.length - 1] = target;
    const baseOffset=clamp(1-Math.abs(position.x-base.x)-Math.abs(position.y-base.y),0,1)*g.size*.58;
    const anchor=explorerAnchor(scene.roverDirection??0);
    points.push({ x: target.x + explorerSize * (.34-anchor.x) + baseOffset, y: target.y + explorerSize * (.55-anchor.y) });
    c.save(); c.lineCap = 'round'; c.lineJoin = 'round'; c.lineWidth = Math.max(3, g.size * .065);
    c.strokeStyle = '#090c08bb'; c.translate(1, 2); strokePath(c, points); c.translate(-1, -2);
    c.strokeStyle = '#8b5e2c'; strokePath(c, points); c.lineWidth = Math.max(1.5, g.size * .032); c.strokeStyle = '#ddba72'; strokePath(c, points);
    c.setLineDash([1, 3]); c.strokeStyle = '#593e2299'; c.lineWidth = Math.max(2, g.size * .044); strokePath(c, points); c.restore();
  }
  function explorer(c, scene, view, g, position) {
    const p = project(position.x, position.y, g), size = g.size * 1.0, base=view.base||{x:2,y:5};
    const offset=clamp(1-Math.abs(position.x-base.x)-Math.abs(position.y-base.y),0,1)*g.size*.58;
    ellipse(c, p.x + offset, p.y + 1, size * .15, size * .045, '#07120d99');
    const art = window.OrbitArt;
    if (art?.ready('prismaExplorer')) {
      const im = art.images.prismaExplorer, i = scene.roverDirection ?? 0, w = Math.floor(im.naturalWidth / 2), h = Math.floor(im.naturalHeight / 2), anchor=explorerAnchor(i);
      // Leaning into the wind sells the storm without touching any rule.
      const lean = scene.reduced ? 0 : weatherIntensity(view, view.biome || 'forest') * .045 * (view.weather?.active ? 1 : .35);
      c.save(); c.translate(p.x + offset, p.y); c.rotate(-lean);
      c.drawImage(im, i % 2 * w, Math.floor(i / 2) * h, w, h, -size * anchor.x, -size * anchor.y, size, size);
      c.restore();
    } else {
      // An unobtrusive upright suit fallback while the transparent atlas decodes.
      c.save(); c.translate(p.x + offset, p.y); c.fillStyle = '#c4b99b'; c.fillRect(-size * .10, -size * .48, size * .20, size * .30);
      c.fillRect(-size * .11, -size * .20, size * .08, size * .20); c.fillRect(size * .03, -size * .20, size * .08, size * .20);
      ellipse(c, 0, -size * .56, size * .13, size * .14, '#e1cc9d'); ellipse(c, size * .025, -size * .57, size * .095, size * .09, '#204b4a'); c.restore();
    }
  }
  // Hostile worlds: the weather rules already existed (phase, warning, storm, hazard cost);
  // this layer makes them visible. Intensity follows the same phase the engine reports, and
  // each biome has its own phenomenon instead of one recoloured particle for all ten worlds.
  function weatherIntensity(view, biome) {
    const w = view.weather;
    if (w?.active) return 1;
    if (w?.warning) return .6;
    // Even in calm, hostile biomes stay visibly hostile; gentle worlds only breathe.
    return ['magma','toxic','volcanic','gas','ice','desert'].includes(biome) ? .38 : .22;
  }
  function weather(c, scene, view, now, biome) {
    const k = weatherIntensity(view, biome), t = scene.reduced ? 0 : now * .001;
    const W = scene.width, H = scene.height, gust = scene.reduced ? .5 : .5 + .5 * Math.sin(t * .7) * Math.sin(t * .23 + 1.7);
    c.save();
    // Atmosphere wash: the whole frame takes the biome's temper, stronger in a storm.
    const wash = { toxic:'#9fbf4d', magma:'#ff7a2a', volcanic:'#c97a4a', ice:'#cfe9f5', desert:'#e8b96a', gas:'#e6cf9a', ocean:'#3f8f9f', forest:'#5f8f5a', crystal:'#9a7fd0', rogue:'#1c2c44' }[biome];
    if (wash) { c.globalAlpha = .05 + k * .10; c.fillStyle = wash; c.fillRect(0, 0, W, H); c.globalAlpha = 1; }
    const count = scene.reduced ? 14 : Math.round(30 + k * 110);
    const wrap = (v, m) => ((v % m) + m) % m;
    if (biome === 'forest' || biome === 'ocean') {
      // Wind-slanted rain with ground splashes.
      c.strokeStyle = '#cfe8e2'; c.lineWidth = 1.1;
      for (let i = 0; i < count; i++) {
        const x = wrap(i * 97.3 + t * (60 + gust * 90), W + 40) - 20, y = wrap(i * 67.7 + t * 320, H);
        c.globalAlpha = .18 + k * .5; c.beginPath(); c.moveTo(x, y); c.lineTo(x - 4 - gust * 9, y + 13 + k * 8); c.stroke();
        if (i % 3 === 0) { c.globalAlpha = .12 + k * .3; ellipse(c, x, wrap(y + 40, H), 2.5, .9, null, '#cfe8e2'); }
      }
    } else if (biome === 'toxic') {
      // Banks of corrosive fog drifting through, plus rising spores.
      for (let i = 0; i < 7; i++) {
        const x = wrap(i * 173 + t * (14 + gust * 26), W + 260) - 130, y = (i * 89) % H;
        const fogBank = c.createRadialGradient(x, y, 0, x, y, 120);
        fogBank.addColorStop(0, 'rgba(178,205,105,' + (.10 + k * .22) + ')'); fogBank.addColorStop(1, 'rgba(178,205,105,0)');
        c.fillStyle = fogBank; c.fillRect(x - 120, y - 60, 240, 120);
      }
      for (let i = 0; i < count; i++) {
        const x = wrap(i * 83.1 + Math.sin(t + i) * 9, W), y = H - wrap(i * 59.3 + t * 26, H);
        c.globalAlpha = .25 + k * .55; ellipse(c, x, y, 1.7, 1.7, '#d7e89a');
      }
    } else if (biome === 'magma' || biome === 'volcanic') {
      // Ember rain on magma, ash fall on volcanic; both ride the wind.
      for (let i = 0; i < count; i++) {
        const x = wrap(i * 91.7 + t * (26 + gust * 60), W), y = wrap(i * 61.3 + t * (biome === 'magma' ? 74 : 44), H);
        const flicker = scene.reduced ? .8 : .55 + .45 * Math.sin(t * 6 + i * 2.4);
        c.globalAlpha = (.3 + k * .65) * flicker;
        ellipse(c, x, y, biome === 'magma' ? 1.9 : 1.5, biome === 'magma' ? 1.9 : 1.5, biome === 'magma' ? '#ffb04b' : '#d8c9b8');
      }
      if (biome === 'magma' && !scene.reduced) {
        // Heat shimmer bands crawling up the frame.
        c.globalAlpha = .05 + k * .07; c.strokeStyle = '#ff9a4d'; c.lineWidth = 9;
        for (let i = 0; i < 3; i++) { const y = H - wrap(t * 34 + i * H / 3, H); c.beginPath(); c.moveTo(0, y); c.bezierCurveTo(W * .3, y - 14, W * .7, y + 14, W, y - 6); c.stroke(); }
      }
    } else if (biome === 'ice' || biome === 'desert' || biome === 'gas') {
      // Horizontal sheets: blizzard, sandstorm, cloud bands. Gusts make them surge.
      const color = biome === 'ice' ? '#effbff' : biome === 'desert' ? '#efc086' : '#f0e2bc';
      c.strokeStyle = color;
      for (let i = 0; i < count; i++) {
        const speed = (biome === 'gas' ? 130 : 190) * (0.5 + gust) * (0.4 + k);
        const x = wrap(i * 113.9 + t * speed, W + 90) - 45, y = wrap(i * 53.7 + Math.sin(t * 1.3 + i) * 7, H);
        c.globalAlpha = .14 + k * .55; c.lineWidth = biome === 'gas' ? 2.4 : 1.3;
        c.beginPath(); c.moveTo(x, y); c.lineTo(x + 16 + gust * 34 + k * 22, y - 2); c.stroke();
      }
    } else if (biome === 'crystal') {
      // Refracted light motes drifting and twinkling.
      for (let i = 0; i < count; i++) {
        const x = wrap(i * 79.3 + Math.sin(t * .6 + i * 1.7) * 14, W), y = wrap(i * 71.9 - t * 12, H);
        c.globalAlpha = (.2 + k * .5) * (scene.reduced ? .8 : .5 + .5 * Math.sin(t * 2.6 + i * 3.1));
        ellipse(c, x, y, 1.8, 1.8, i % 3 ? '#dcc6ff' : '#aee6ff');
      }
    } else if (biome === 'rogue') {
      // Sunless dark with a slow aurora and sparse frost dust.
      const aurora = c.createLinearGradient(0, 0, W, H * .5);
      aurora.addColorStop(0, 'rgba(90,220,180,' + (.05 + k * .12) + ')'); aurora.addColorStop(.6, 'rgba(120,90,220,' + (.04 + k * .09) + ')'); aurora.addColorStop(1, 'rgba(0,0,0,0)');
      c.fillStyle = aurora; c.fillRect(0, 0, W, H * .55);
      for (let i = 0; i < count; i++) {
        const x = wrap(i * 89.1 + t * 9, W), y = wrap(i * 63.7 + t * 15, H);
        c.globalAlpha = .2 + k * .45; ellipse(c, x, y, 1.4, 1.4, '#dbeaff');
      }
    }
    // Storm vignette closes in as the weather turns.
    if (k > .5) {
      const v = c.createRadialGradient(W / 2, H / 2, Math.min(W, H) * .36, W / 2, H / 2, Math.max(W, H) * .72);
      v.addColorStop(0, 'rgba(0,0,0,0)'); v.addColorStop(1, 'rgba(0,0,0,' + (k - .5) * .55 + ')');
      c.globalAlpha = 1; c.fillStyle = v; c.fillRect(0, 0, W, H);
    }
    c.restore();
  }
  // Living ground on visible cells: lava cracks that pulse, toxic pools that bubble,
  // ice that glints. Deterministic per cell so it never flickers between frames.
  function groundLife(c, scene, view, g, biome, now) {
    if (!['magma','volcanic','toxic','ice'].includes(biome)) return;
    const t = scene.reduced ? 0 : now * .001, k = weatherIntensity(view, biome);
    c.save();
    for (const cell of view.cells || []) {
      if (!cell.visible || cell.kind === 'unknown' || cell.kind === 'base') continue;
      const seed = (cell.x * 31 + cell.y * 57) % 10; if (seed > 5) continue;
      const p = project(cell.x, cell.y, g), rx = g.stepX * .30, ry = g.stepY * .15;
      if (biome === 'magma' || biome === 'volcanic') {
        const pulse = scene.reduced ? .75 : .6 + .4 * Math.sin(t * 2.2 + seed * 1.9);
        const lava = c.createRadialGradient(p.x, p.y, 0, p.x, p.y, rx);
        lava.addColorStop(0, 'rgba(255,196,84,' + (.5 * pulse + k * .25) + ')');
        lava.addColorStop(.55, 'rgba(255,102,32,' + (.38 * pulse + k * .2) + ')');
        lava.addColorStop(1, 'rgba(160,40,10,0)');
        c.fillStyle = lava; c.beginPath(); c.ellipse(p.x, p.y, rx, ry, 0, 0, TAU); c.fill();
        c.strokeStyle = 'rgba(255,170,70,' + (.35 + .4 * pulse) + ')'; c.lineWidth = 1.4;
        c.beginPath(); c.moveTo(p.x - rx * .8, p.y + ry * .3); c.lineTo(p.x - rx * .2, p.y - ry * .2); c.lineTo(p.x + rx * .45, p.y + ry * .35); c.lineTo(p.x + rx * .85, p.y - ry * .15); c.stroke();
      } else if (biome === 'toxic') {
        const pool = c.createRadialGradient(p.x, p.y, 0, p.x, p.y, rx);
        pool.addColorStop(0, 'rgba(190,220,110,.5)'); pool.addColorStop(1, 'rgba(120,150,60,0)');
        c.fillStyle = pool; c.beginPath(); c.ellipse(p.x, p.y, rx, ry, 0, 0, TAU); c.fill();
        for (let i = 0; i < 3; i++) {
          const phase = scene.reduced ? .5 : ((t * .35 + seed * .17 + i * .33) % 1);
          c.globalAlpha = (1 - phase) * .7; c.strokeStyle = '#e2f0a8'; c.lineWidth = 1;
          c.beginPath(); c.ellipse(p.x + (i - 1) * rx * .4, p.y, 2 + phase * 6, 1 + phase * 2.6, 0, 0, TAU); c.stroke();
        }
        c.globalAlpha = 1;
      } else if (biome === 'ice') {
        const glint = scene.reduced ? .5 : .3 + .7 * Math.max(0, Math.sin(t * 1.8 + seed * 2.6));
        c.globalAlpha = .25 + glint * .5; c.strokeStyle = '#ffffff'; c.lineWidth = 1.2;
        c.beginPath(); c.moveTo(p.x - 5, p.y); c.lineTo(p.x + 5, p.y); c.moveTo(p.x, p.y - 4); c.lineTo(p.x, p.y + 4); c.stroke();
        c.globalAlpha = 1;
      }
    }
    c.restore();
  }
  function draw(scene, now) {
    const c = scene.ctx, { view, planet } = scene.data, biome = view.biome || planet.biome, palette = palettes[biome] || palettes.forest;
    const g = geometry(scene), cells = view.cells || [], position = scene.currentPosition(now);
    layoutCells(scene, g); background(c, scene, biome, palette);
    for (const cell of cells) if (cell.visible && cell.moveAllowed) {
      const p = project(cell.x, cell.y, g);
      ellipse(c, p.x, p.y + 2, Math.min(g.stepX, g.stepY) * .25, Math.min(g.stepX, g.stepY) * .12, '#e5c67c0d', palette.line + '60');
    }
    const drawables = cells.filter(cell => cell.visible && cell.kind !== 'unknown').map(cell => ({ cell, y: cell.y }));
    drawables.sort((a, b) => a.y - b.y);
    for (const item of drawables) if (item.cell.kind !== 'base') groundObject(c, item.cell, g, biome, palette);
    groundLife(c, scene, view, g, biome, now);
    const base = view.base || { x: 2, y: 5 }, ship = project(base.x, base.y, g);
    ellipse(c, ship.x, ship.y + 1, g.size * .65, g.size * .19, '#07120c77'); landedShip(c, scene, ship, g);
    drawHose(c, scene, view, g, position, g.size * 1.0); explorer(c, scene, view, g, position);
    c.drawImage(fog(scene, g, cells, palette), 0, 0, scene.width, scene.height);
    weather(c, scene, view, now, biome);
  }
  window.OrbitPrismaScene = { enabled, geometry, project, cellAt, layoutCells, hoseRoute, draw, keys, explorerAnchor, prepare };
})();

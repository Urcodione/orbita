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
    // The board stays fixed while weather and footsteps animate. A render can
    // replace all buttons without changing the size, so track both identities.
    const prior = scene.planarLayout;
    if (prior && prior.layer === layer && prior.first === layer.firstElementChild &&
        prior.view === scene.data.view && prior.g.stepX === g.stepX && prior.g.stepY === g.stepY &&
        prior.g.originX === g.originX && prior.g.originY === g.originY) return;
    scene.planarLayout = { layer, first: layer.firstElementChild, view: scene.data.view, g };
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
      const im = art.images[key];
      const index=atlasBiomes.indexOf(biome);
      if(index>=0)c.drawImage(im,index%2*im.naturalWidth/2,Math.floor(index/2)*im.naturalHeight/3,im.naturalWidth/2,im.naturalHeight/3,0,0,scene.width,scene.height);
      else c.drawImage(im, 0, 0, scene.width, scene.height);
    }
    // The painting and camera never move. Weather alone can pass over this ground.
    c.fillStyle = '#08120a0a'; c.fillRect(0, 0, scene.width, scene.height);
  }
  function fog(scene, g, cells, palette) {
    const key = [scene.width, scene.height, scene.dpr, g.columns, g.rows, palette.mist,
      cells.filter(c => c.visible && c.kind !== 'unknown').map(c => c.x + ',' + c.y).join(';')].join(':');
    if (scene.prismaFogKey === key) return scene.prismaFog;
    const layer = scene.prismaFog || document.createElement('canvas');
    const c = layerContext(scene, layer);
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
    let route = scene.planarGround.route; const base = view.base || { x: 2, y: 5 };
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
  // Living weather, painted soft: drops, smoke, lava and wind are volumes with gradients,
  // never lines or dots. Intensity follows the engine's phase; the board animates even when
  // the explorer stands still, so a hostile world always feels hostile.
  function weatherIntensity(view, biome) {
    const w = view.weather;
    if (w?.active) return 1;
    if (w?.warning) return .62;
    return ['magma','toxic','volcanic','gas','ice','desert'].includes(biome) ? .42 : .26;
  }
  // A soft round volume of coloured air: fog, smoke, cloud, glow.
  function puff(c, x, y, r, rgb, alpha) {
    const g = c.createRadialGradient(x, y, 0, x, y, r);
    g.addColorStop(0, 'rgba(' + rgb + ',' + alpha + ')');
    g.addColorStop(.55, 'rgba(' + rgb + ',' + alpha * .45 + ')');
    g.addColorStop(1, 'rgba(' + rgb + ',0)');
    c.fillStyle = g; c.beginPath(); c.arc(x, y, r, 0, TAU); c.fill();
  }
  // A wind ribbon: a wide, blurred, translucent band flowing across the frame.
  function ribbon(c, W, y, amp, t, rgb, alpha, width) {
    c.save(); c.strokeStyle = 'rgba(' + rgb + ',' + alpha + ')'; c.lineWidth = width; c.lineCap = 'round';
    c.beginPath();
    for (let x = -30; x <= W + 30; x += 26) {
      const yy = y + Math.sin(x * .012 + t * 1.6) * amp + Math.sin(x * .03 - t * 2.3) * amp * .35;
      x === -30 ? c.moveTo(x, yy) : c.lineTo(x, yy);
    }
    c.stroke(); c.restore();
  }
  // Three lengths and nine wind angles. A storm otherwise builds 352 gradients
  // per frame just for its drops. Draw the atlas at 2x for high-density phones.
  function rainAtlas(scene, k) {
    if (scene.rainAtlas?.intensity === k) return scene.rainAtlas;
    const atlas = scene.rainAtlas || document.createElement('canvas');
    atlas.width = 3 * 24; atlas.height = 9 * 52; atlas.intensity = k;
    const c = atlas.getContext('2d');
    c.scale(2, 2); c.lineWidth = 1.7; c.lineCap = 'round';
    for (let angle = 0; angle < 9; angle++) for (let j = 0; j < 3; j++) {
      const x = j * 12 + 4, y = angle * 26 + 22;
      const left = x + 1 + angle * .5, top = y - (7 + k * 9 + j * 2);
      const tail = c.createLinearGradient(left, top, x, y);
      tail.addColorStop(0, 'rgba(200,232,238,0)'); tail.addColorStop(1, 'rgba(214,242,246,' + (.35 + k * .5) + ')');
      c.strokeStyle = tail; c.beginPath(); c.moveTo(left, top); c.lineTo(x, y); c.stroke();
      puff(c, x, y, 2.6, '225,248,250', .5 + k * .4);
    }
    return scene.rainAtlas = atlas;
  }
  function weather(c, scene, view, now, biome) {
    const k = weatherIntensity(view, biome), t = scene.reduced ? 0 : now * .001;
    const W = scene.width, H = scene.height;
    const gust = scene.reduced ? .5 : .5 + .5 * Math.sin(t * .7) * Math.sin(t * .23 + 1.7);
    const wrap = (v, m) => ((v % m) + m) % m;
    c.save();
    const wash = { toxic:'159,191,77', magma:'255,110,36', volcanic:'201,116,66', ice:'190,225,245', desert:'232,180,100', gas:'230,205,150', ocean:'70,150,160', forest:'110,160,105', crystal:'165,135,215', rogue:'24,42,70' }[biome];
    if (wash) { c.globalAlpha = .05 + k * .09; c.fillStyle = 'rgb(' + wash + ')'; c.fillRect(0, 0, W, H); c.globalAlpha = 1; }

    if (biome === 'forest' || biome === 'ocean') {
      // Rain as drops: a bright head, a soft tail, a splash ring where it lands.
      // In calm it is a gentle drizzle under a break of light; in storm, a downpour.
      if (k < .5) puff(c, W * .78, H * .1, W * .42, '255,236,180', .20);
      const drops = scene.reduced ? 22 : Math.round(46 + k * 130);
      const atlas = rainAtlas(scene, k), row = Math.round(gust * 8) * 52;
      // Integrate the gust instead of multiplying its instantaneous velocity by
      // the entire session age, which made rain jump sideways on long trips.
      const drift = 63*t + 18.5*(Math.sin(.47*t-1.7)/.47 - Math.sin(.93*t+1.7)/.93);
      for (let i = 0; i < drops; i++) {
        const speed = 340 + (i % 5) * 46, x = wrap(i * 97.3 - drift, W + 30) - 15;
        const y = wrap(i * 67.7 + t * speed, H + 28) - 4;
        c.drawImage(atlas, (i % 3) * 24, row, 24, 52, x - 4, y - 22, 12, 26);
        if (i % 4 === 0) {
          const phase = scene.reduced ? .5 : wrap(t * 1.4 + i * .37, 1);
          c.globalAlpha = (1 - phase) * (.25 + k * .45); c.strokeStyle = '#d8f0ee'; c.lineWidth = 1.1;
          c.beginPath(); c.ellipse(x, wrap(y + 52, H), 2 + phase * 7, .8 + phase * 2.4, 0, 0, TAU); c.stroke(); c.globalAlpha = 1;
        }
      }
      // Wet ground: a glossy sheen and standing puddles that ripple.
      const sheen = c.createLinearGradient(0, H * .35, 0, H);
      sheen.addColorStop(0, 'rgba(16,34,36,0)'); sheen.addColorStop(1, 'rgba(14,32,38,' + (.16 + k * .2) + ')');
      c.fillStyle = sheen; c.fillRect(0, H * .35, W, H * .65);
      for (let i = 0; i < 6; i++) {
        const px = wrap(i * 149.7, W), py = H * (.3 + ((i * 37) % 60) / 100), pr = 20 + (i % 3) * 13;
        const puddle = c.createRadialGradient(px, py, 0, px, py, pr);
        puddle.addColorStop(0, 'rgba(190,228,232,' + (.20 + k * .22) + ')'); puddle.addColorStop(1, 'rgba(120,180,190,0)');
        c.fillStyle = puddle; c.beginPath(); c.ellipse(px, py, pr, pr * .3, 0, 0, TAU); c.fill();
        const phase = scene.reduced ? .5 : wrap(t * .9 + i * .29, 1);
        c.globalAlpha = (1 - phase) * .5; c.strokeStyle = '#e6f6f4'; c.lineWidth = 1;
        c.beginPath(); c.ellipse(px, py, 3 + phase * pr * .7, 1 + phase * pr * .2, 0, 0, TAU); c.stroke(); c.globalAlpha = 1;
      }
    } else if (biome === 'toxic') {
      // Corrosive smoke: plumes rise, swell and dissolve; fog banks crawl at ground level.
      for (let i = 0; i < 8; i++) {
        const bx = wrap(i * 173.3, W), cycle = scene.reduced ? .5 : wrap(t * .07 + i * .19, 1);
        const y = H * .92 - cycle * H * .75, x = bx + Math.sin(t * .5 + i * 2.1) * 16 + cycle * (24 + gust * 40);
        puff(c, x, y, 26 + cycle * 74, '168,205,96', (.20 + k * .26) * (1 - cycle * .75));
        puff(c, x + 14, y - 18, 16 + cycle * 44, '205,230,130', (.16 + k * .2) * (1 - cycle));
      }
      for (let i = 0; i < 5; i++) {
        const x = wrap(i * 211 + t * (12 + gust * 30), W + 300) - 150, y = H * (.55 + (i % 3) * .16);
        puff(c, x, y, 130, '150,190,84', .10 + k * .16);
      }
      for (let i = 0; i < (scene.reduced ? 12 : 34); i++) {
        const x = wrap(i * 83.1 + Math.sin(t * .8 + i) * 12, W), y = H - wrap(i * 59.3 + t * 22, H);
        puff(c, x, y, 3.4, '222,240,160', .35 + k * .45);
      }
    } else if (biome === 'magma' || biome === 'volcanic') {
      // A red wind, heat that blurs the air in slow waves, embers with a real glow.
      for (let i = 0; i < 4; i++)
        ribbon(c, W, H * (.16 + i * .22) + Math.sin(t * .4 + i) * 8, 13, t + i * 1.7, biome === 'magma' ? '255,96,40' : '214,130,84', .05 + k * .09, 26 + i * 7);
      if (!scene.reduced) for (let i = 0; i < 3; i++) {
        const y = H - wrap(t * 30 + i * H / 3, H);
        ribbon(c, W, y, 9, t * 2.2 + i, '255,180,110', .05 + k * .06, 15);
      }
      const embers = scene.reduced ? 16 : Math.round(30 + k * 74);
      for (let i = 0; i < embers; i++) {
        const x = wrap(i * 91.7 + t * (20 + gust * 64) + Math.sin(t * 2 + i) * 7, W);
        const y = biome === 'magma' ? H - wrap(i * 61.3 + t * (34 + (i % 4) * 13), H) : wrap(i * 61.3 + t * 40, H);
        const flicker = scene.reduced ? .85 : .55 + .45 * Math.sin(t * 5.4 + i * 2.4);
        if (biome === 'magma') { puff(c, x, y, 6.5, '255,140,44', .5 * flicker * (.5 + k)); puff(c, x, y, 2.2, '255,220,150', .95 * flicker); }
        else puff(c, x, y, 4.6, '216,201,184', .4 * flicker * (.5 + k));
      }
      // The corner lava pool: crust plates on a glowing, bubbling surface.
      if (biome === 'magma') {
        const px = W * .06, py = H * .97, pr = Math.min(W, H) * .34;
        const pool = c.createRadialGradient(px, py, 0, px, py, pr);
        pool.addColorStop(0, 'rgba(255,214,110,.95)'); pool.addColorStop(.45, 'rgba(255,122,36,.9)');
        pool.addColorStop(.8, 'rgba(196,52,14,.55)'); pool.addColorStop(1, 'rgba(140,30,8,0)');
        c.fillStyle = pool; c.beginPath(); c.ellipse(px, py, pr, pr * .42, 0, 0, TAU); c.fill();
        for (let i = 0; i < 7; i++) {
          const bx = px + ((i * 53) % 90 - 20) / 100 * pr, by = py - ((i * 29) % 40) / 100 * pr * .4;
          const phase = scene.reduced ? .5 : wrap(t * .5 + i * .23, 1), br = 3 + phase * 9;
          puff(c, bx, by, br, '255,226,150', (1 - phase) * .8);
          c.globalAlpha = (1 - phase) * .55; c.strokeStyle = '#ffe9b0'; c.lineWidth = 1.2;
          c.beginPath(); c.ellipse(bx, by, br * 1.5, br * .5, 0, 0, TAU); c.stroke(); c.globalAlpha = 1;
        }
        puff(c, px + pr * .3, py - pr * .34, pr * .5, '255,120,40', .16 + k * .14);
      }
    } else if (biome === 'ice') {
      // Snow as soft flakes on a surging wind; frost creeps in from the edges.
      const flakes = scene.reduced ? 26 : Math.round(60 + k * 150);
      for (let i = 0; i < flakes; i++) {
        const x = wrap(i * 89.3 + t * (34 + gust * 130) + Math.sin(t * 1.4 + i) * 10, W + 20) - 10;
        const y = wrap(i * 57.9 + t * (44 + (i % 4) * 17), H);
        puff(c, x, y, 2.4 + (i % 3), '240,250,255', .4 + k * .5);
      }
      for (let i = 0; i < 3; i++)
        ribbon(c, W, H * (.2 + i * .3), 16, t * 1.3 + i * 2, '225,243,252', .05 + k * .1, 30);
      const frost = c.createRadialGradient(W / 2, H / 2, Math.min(W, H) * .34, W / 2, H / 2, Math.max(W, H) * .7);
      frost.addColorStop(0, 'rgba(235,248,255,0)'); frost.addColorStop(1, 'rgba(235,248,255,' + (.1 + k * .22) + ')');
      c.fillStyle = frost; c.fillRect(0, 0, W, H);
    } else if (biome === 'desert' || biome === 'gas') {
      // Sand sheets / cloud bands: wide translucent ribbons with soft grains inside.
      const rgb = biome === 'desert' ? '238,196,128' : '240,226,188';
      for (let i = 0; i < 5; i++)
        ribbon(c, W, H * (.12 + i * .2) + Math.sin(t * .5 + i * 1.4) * 10, 15, t * (biome === 'gas' ? 1.9 : 1.4) + i * 1.9, rgb, .06 + k * .11, 30 + i * 6);
      for (let i = 0; i < (scene.reduced ? 18 : Math.round(40 + k * 90)); i++) {
        const x = wrap(i * 113.9 + t * (90 + gust * 190) * (.5 + k), W + 24) - 12;
        const y = wrap(i * 53.7 + Math.sin(t * 1.2 + i) * 9, H);
        puff(c, x, y, 3 + (i % 3) * 1.6, rgb, .3 + k * .5);
      }
    } else if (biome === 'crystal') {
      // Light through crystal: slow rays and drifting motes that catch the light.
      for (let i = 0; i < 4; i++) {
        const x = W * (.16 + i * .24) + Math.sin(t * .3 + i * 1.8) * 14;
        const ray = c.createLinearGradient(x, 0, x + W * .12, H);
        ray.addColorStop(0, 'rgba(205,180,255,' + (.10 + k * .13) + ')'); ray.addColorStop(1, 'rgba(150,220,255,0)');
        c.fillStyle = ray; c.beginPath();
        c.moveTo(x, -10); c.lineTo(x + 26, -10); c.lineTo(x + W * .12 + 44, H + 10); c.lineTo(x + W * .12, H + 10); c.closePath(); c.fill();
      }
      for (let i = 0; i < (scene.reduced ? 14 : 44); i++) {
        const x = wrap(i * 79.3 + Math.sin(t * .6 + i * 1.7) * 15, W), y = wrap(i * 71.9 - t * 13, H);
        const twinkle = scene.reduced ? .8 : .45 + .55 * Math.sin(t * 2.4 + i * 3.1);
        puff(c, x, y, 4.2, i % 3 ? '220,198,255' : '174,230,255', (.3 + k * .5) * twinkle);
      }
    } else if (biome === 'rogue') {
      // Sunless dark: aurora curtains breathing over frost dust.
      for (let i = 0; i < 3; i++)
        ribbon(c, W, H * (.1 + i * .13), 22, t * .55 + i * 2.2, i === 1 ? '130,100,230' : '90,225,185', .07 + k * .1, 34 - i * 6);
      for (let i = 0; i < (scene.reduced ? 14 : 40); i++) {
        const x = wrap(i * 89.1 + t * 10, W), y = wrap(i * 63.7 + t * 16, H);
        puff(c, x, y, 2.8, '219,234,255', .3 + k * .45);
      }
      const dark = c.createRadialGradient(W / 2, H / 2, Math.min(W, H) * .3, W / 2, H / 2, Math.max(W, H) * .72);
      dark.addColorStop(0, 'rgba(2,6,14,0)'); dark.addColorStop(1, 'rgba(2,6,14,' + .3 + k * .25 + ')');
      c.fillStyle = dark; c.fillRect(0, 0, W, H);
    }
    if (k > .55 && biome !== 'rogue') {
      const v = c.createRadialGradient(W / 2, H / 2, Math.min(W, H) * .38, W / 2, H / 2, Math.max(W, H) * .74);
      v.addColorStop(0, 'rgba(0,0,0,0)'); v.addColorStop(1, 'rgba(0,0,0,' + (k - .55) * .5 + ')');
      c.fillStyle = v; c.fillRect(0, 0, W, H);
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
      const p = project(cell.x, cell.y, g), rx = g.stepX * .32, ry = g.stepY * .16;
      if (biome === 'magma' || biome === 'volcanic') {
        const pulse = scene.reduced ? .78 : .62 + .38 * Math.sin(t * 2.1 + seed * 1.9);
        const lava = c.createRadialGradient(p.x, p.y, 0, p.x, p.y, rx);
        lava.addColorStop(0, 'rgba(255,214,110,' + (.55 * pulse + k * .3) + ')');
        lava.addColorStop(.5, 'rgba(255,116,36,' + (.42 * pulse + k * .24) + ')');
        lava.addColorStop(1, 'rgba(170,44,12,0)');
        c.fillStyle = lava; c.beginPath(); c.ellipse(p.x, p.y, rx, ry, 0, 0, TAU); c.fill();
        puff(c, p.x, p.y - ry * .5, rx * .8, '255,130,44', .12 * pulse + k * .08);
      } else if (biome === 'toxic') {
        const pool = c.createRadialGradient(p.x, p.y, 0, p.x, p.y, rx);
        pool.addColorStop(0, 'rgba(196,228,116,.55)'); pool.addColorStop(1, 'rgba(120,155,60,0)');
        c.fillStyle = pool; c.beginPath(); c.ellipse(p.x, p.y, rx, ry, 0, 0, TAU); c.fill();
        for (let i = 0; i < 3; i++) {
          const phase = scene.reduced ? .5 : ((t * .4 + seed * .17 + i * .33) % 1);
          puff(c, p.x + (i - 1) * rx * .42, p.y - phase * 7, 2.5 + phase * 5, '226,242,168', (1 - phase) * .65);
        }
      } else if (biome === 'ice') {
        const glint = scene.reduced ? .5 : .3 + .7 * Math.max(0, Math.sin(t * 1.7 + seed * 2.6));
        puff(c, p.x, p.y, rx * .55, '255,255,255', .10 + glint * .22);
      }
    }
    c.restore();
  }
  function layerContext(scene, layer) {
    const dpr = scene.dpr || 1;
    const w = Math.ceil(scene.width * dpr), h = Math.ceil(scene.height * dpr);
    if (layer.width !== w) layer.width = w;
    if (layer.height !== h) layer.height = h;
    const c = layer.getContext('2d');
    c.setTransform(dpr, 0, 0, dpr, 0, 0);
    c.clearRect(0, 0, scene.width, scene.height);
    return c;
  }
  // Engine views are snapshots. Keep one terrain raster per active expedition,
  // reusing its backing store on movement, collection, and newly revealed cells.
  function ground(scene, view, g, biome, palette) {
    const prior = scene.planarGround;
    if (prior && prior.view === view && prior.biome === biome && prior.width === scene.width &&
        prior.height === scene.height && prior.dpr === scene.dpr) return prior;
    const layer = prior?.layer || document.createElement('canvas');
    const c = layerContext(scene, layer), cells = view.cells || [];
    background(c, scene, biome, palette);
    for (const cell of cells) if (cell.visible && cell.moveAllowed) {
      const p = project(cell.x, cell.y, g);
      ellipse(c, p.x, p.y + 2, Math.min(g.stepX, g.stepY) * .25, Math.min(g.stepX, g.stepY) * .12, '#e5c67c0d', palette.line + '60');
    }
    const drawables = cells.filter(cell => cell.visible && cell.kind !== 'unknown' && cell.kind !== 'base');
    drawables.sort((a, b) => a.y - b.y);
    for (const cell of drawables) groundObject(c, cell, g, biome, palette);
    return scene.planarGround = { layer, view, biome, width: scene.width, height: scene.height, dpr: scene.dpr,
      route: hoseRoute(view), fog: fog(scene, g, cells, palette) };
  }
  function draw(scene, now) {
    const c = scene.ctx, { view, planet } = scene.data, biome = view.biome || planet.biome, palette = palettes[biome] || palettes.forest;
    const g = geometry(scene), position = scene.currentPosition(now);
    layoutCells(scene, g);
    const terrain = ground(scene, view, g, biome, palette);
    c.drawImage(terrain.layer, 0, 0, scene.width, scene.height);
    groundLife(c, scene, view, g, biome, now);
    const base = view.base || { x: 2, y: 5 }, ship = project(base.x, base.y, g);
    ellipse(c, ship.x, ship.y + 1, g.size * .65, g.size * .19, '#07120c77'); landedShip(c, scene, ship, g);
    drawHose(c, scene, view, g, position, g.size * 1.0); explorer(c, scene, view, g, position);
    c.drawImage(terrain.fog, 0, 0, scene.width, scene.height);
    weather(c, scene, view, now, biome);
  }
  window.OrbitPrismaScene = { enabled, geometry, project, cellAt, layoutCells, hoseRoute, draw, keys, explorerAnchor, prepare };
})();

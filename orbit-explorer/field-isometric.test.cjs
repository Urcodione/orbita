const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const test = require('node:test');

const context = { window: {} };
vm.runInNewContext(fs.readFileSync(path.join(__dirname, 'expedition-scene.js'), 'utf8'), context);
const Scene = context.window.OrbitExpeditionScene;
function scene(width, height, columns = 6, rows = 6) {
  return Object.assign(Object.create(Scene.prototype), { width, height, data: { view: { width: columns, height: rows } } });
}

test('isometric pointer picking selects each sector on narrow phones and wide scenes', () => {
  for (const [width, height] of [[284, 120], [354, 400], [736, 520], [1400, 680]]) {
    const renderer = scene(width, height), g = renderer.geometry();
    for (let y = 0; y < 6; y++) for (let x = 0; x < 6; x++) {
      const p = renderer.project(x, y);
      assert.equal(JSON.stringify(renderer.cellAt(p.x, p.y)), JSON.stringify({ x, y }));
      // The four near-corner points are still inside this sector's diamond.
      for (const [dx, dy] of [[.45, 0], [-.45, 0], [0, .45], [0, -.45]]) {
        const q = renderer.project(x + dx, y + dy);
        assert.equal(JSON.stringify(renderer.cellAt(q.x, q.y)), JSON.stringify({ x, y }));
      }
      assert.ok(p.x - g.halfWidth >= 0 && p.x + g.halfWidth <= width);
      assert.ok(p.y - g.halfHeight >= 0 && p.y + g.halfHeight <= height);
    }
    // The empty corners around the diamond must never move the vehicle.
    for (const [x, y] of [[0, 0], [width, 0], [0, height], [width, height]]) assert.equal(renderer.cellAt(x, y), null);
  }
});

test('shared edges and outside sectors are resolved in grid space', () => {
  const renderer = scene(1000, 650, 5, 7);
  for (const [x, y, expectedX, expectedY] of [[1.49, 2, 1, 2], [1.51, 2, 2, 2], [3, 3.49, 3, 3], [3, 3.51, 3, 4]]) {
    const p = renderer.project(x, y), cell = renderer.cellAt(p.x, p.y);
    assert.equal(cell.x, expectedX); assert.equal(cell.y, expectedY);
  }
  for (const [x, y] of [[-.51, 2], [4.51, 2], [1, -.51], [1, 6.51]]) {
    const p = renderer.project(x, y); assert.equal(renderer.cellAt(p.x, p.y), null);
  }
});

test('accessible DOM sectors share the canvas projection after a resize', () => {
  const buttons = Array.from({ length: 36 }, (_, i) => ({ dataset: { expeditionX: String(i % 6), expeditionY: String(Math.floor(i / 6)) }, style: {} }));
  const layer = { dataset: {}, style: {}, querySelectorAll: () => buttons };
  const renderer = scene(354, 400);
  renderer.canvas = { parentElement: { querySelector: () => layer } };
  for (const [width, height] of [[354, 400], [1280, 650]]) {
    renderer.width = width; renderer.height = height; renderer.layoutCells();
    for (const button of buttons) {
      const x = parseFloat(button.style.left) + parseFloat(button.style.width) / 2;
      const y = parseFloat(button.style.top) + parseFloat(button.style.height) / 2;
      const cell = renderer.cellAt(x, y);
      assert.equal(cell.x, Number(button.dataset.expeditionX)); assert.equal(cell.y, Number(button.dataset.expeditionY));
      assert.match(button.style.clipPath, /^polygon/);
    }
  }
});

test('phone camera keeps the current sector and cardinal neighbors touchable', () => {
  for (const [width, height] of [[284, 120], [354, 400], [500, 520]]) {
    for (const position of [{ x: 2, y: 5 }, { x: 0, y: 0 }, { x: 5, y: 0 }, { x: 5, y: 5 }, { x: 2, y: 2 }]) {
      const renderer = scene(width, height); renderer.position = position;
      const g = renderer.geometry(); assert.equal(g.follow, true); assert.ok(g.halfHeight * 2 >= 44);
      for (const [dx, dy] of [[0, 0], [-1, 0], [1, 0], [0, -1], [0, 1]]) {
        const x = position.x + dx, y = position.y + dy;
        if (x < 0 || x >= 6 || y < 0 || y >= 6) continue;
        const p = renderer.project(x, y, g);
        assert.ok(p.x >= 0 && p.x <= width && p.y >= 0 && p.y <= height, JSON.stringify({ width, height, position, x, y, p }));
        assert.equal(JSON.stringify(renderer.cellAt(p.x, p.y, g)), JSON.stringify({ x, y }));
      }
    }
  }
});

test('solid tutorial regions keep the wheeled rover; probes never replace the extraction ship', () => {
  const atlas = {naturalWidth:400,naturalHeight:400}, directions = {naturalWidth:200,naturalHeight:200};
  context.window.OrbitArt = {ready:()=>true,images:{fieldSprites:atlas,roverDirections:directions}};
  const calls=[];
  const c=new Proxy({drawImage:(...args)=>calls.push(args),createRadialGradient:()=>({addColorStop(){}})}, {get:(o,k)=>k in o?o[k]:()=>{}});
  const renderer=Object.assign(Object.create(Scene.prototype),{reduced:true,heading:0});
  for(const [biome,medium] of [['forest','solid'],['ice','solid'],['volcanic','solid'],['magma','solid'],['gas','gas'],['ocean','liquid']]){
    calls.length=0;renderer.rover(c,biome,0,{medium});
    assert.equal(calls[0][0],medium==='solid'?directions:atlas,biome+' vehicle');
    if(medium!=='solid')assert.equal(calls[0][1],100,biome+' probe atlas cell');
    calls.length=0;renderer.drawObject(c,{kind:'base',x:2,y:5},{},biome,0,1,{});
    assert.equal(calls[0][0],atlas);
    assert.equal(calls[0][1],200,biome+' extraction ship must use the rocket cell');
  }
});

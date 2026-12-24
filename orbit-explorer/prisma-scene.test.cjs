'use strict';
const assert = require('node:assert/strict'), fs = require('node:fs'), vm = require('node:vm'), path = require('node:path'), test = require('node:test');
const context = { window: {} };
for (const name of ['prisma-scene.js', 'expedition-scene.js']) vm.runInNewContext(fs.readFileSync(path.join(__dirname, name), 'utf8'), context);
const Prisma = context.window.OrbitPrismaScene, Scene = context.window.OrbitExpeditionScene;
const plain = value => JSON.parse(JSON.stringify(value));
function scene(width, height) { return Object.assign(Object.create(Scene.prototype), { width, height, data: { planet: { trainingPrisma: true }, view: { width: 6, height: 6 } } }); }

test('Prisma uses a fixed planar map and preserves every sector after resizing', () => {
  for (const [width, height] of [[284,180],[296,280],[366,420],[740,540]]) {
    const s = scene(width, height), g = s.geometry(); assert.equal(g.planar, true); assert.equal(g.follow, false);
    const original = s.project(2,3); s.position = {x:0,y:0}; assert.deepEqual(s.project(2,3), original);
    for(let y=0;y<6;y++)for(let x=0;x<6;x++){
      const p=s.project(x,y); assert.deepEqual(plain(s.cellAt(p.x,p.y)),{x,y});
      assert(p.x-g.halfWidth>=0&&p.x+g.halfWidth<=width);assert(p.y-g.halfHeight>=0&&p.y+g.halfHeight<=height);
    }
    assert.equal(s.cellAt(0,0),null);assert.equal(s.cellAt(width,height),null);
  }
  const normal=scene(320,400);normal.data.planet.trainingPrisma=false;assert.equal(normal.geometry().planar,true);
});

test('planar DOM hit regions match painted ground without diamond clipping',()=>{
  const buttons=Array.from({length:36},(_,i)=>({dataset:{expeditionX:String(i%6),expeditionY:String(Math.floor(i/6))},style:{},disabled:i===0}));
  const layer={dataset:{},style:{},querySelectorAll:()=>buttons};const s=scene(296,280);s.canvas={parentElement:{querySelector:()=>layer}};
  s.layoutCells();assert.equal(layer.dataset.projection,'planar');
  for(const b of buttons){assert.equal(b.style.clipPath,'none');const p={x:parseFloat(b.style.left)+parseFloat(b.style.width)/2,y:parseFloat(b.style.top)+parseFloat(b.style.height)/2};assert.deepEqual(plain(s.cellAt(p.x,p.y)),{x:Number(b.dataset.expeditionX),y:Number(b.dataset.expeditionY)});}
  assert.equal(buttons[0].tabIndex,-1);
});

test('weather frames reuse planar targets until view, buttons, or board geometry changes',()=>{
  let passes=0;
  const layer={dataset:{},style:{},firstElementChild:{},querySelectorAll(){passes++;return [];}};
  const s=scene(320,400);s.canvas={parentElement:{querySelector:()=>layer}};
  for(let i=0;i<30;i++)s.layoutCells();
  assert.equal(passes,1);
  layer.firstElementChild={};s.layoutCells();
  s.width=400;s.layoutCells();
  s.data.view={...s.data.view};s.layoutCells();
  assert.equal(passes,4);
});

test('storm reuses terrain, fog, hose and rain sprites, and updates after discovery',()=>{
  let allocations=0,gradients=0;
  const gradient=()=>{gradients++;return {addColorStop(){}};};
  const ctx=new Proxy({createLinearGradient:gradient,createRadialGradient:gradient},
    {get:(o,k)=>k in o?o[k]:()=>{},set:()=>true});
  context.document={createElement(){allocations++;return {getContext:()=>ctx};}};
  const s=scene(320,400);
  Object.assign(s,{ctx,dpr:2,canvas:{},position:{x:2,y:5}});
  Object.assign(s.data.view,{biome:'forest',weather:{active:true},position:s.position,
    cells:[{x:2,y:5,kind:'base',visible:true},{x:2,y:4,kind:'unknown',visible:true}]});
  Prisma.draw(s,1000);
  const terrain=s.planarGround,fogKey=s.prismaFogKey,firstAllocations=allocations;
  gradients=0;
  Prisma.draw(s,1040);
  assert.equal(s.planarGround,terrain);
  assert.equal(allocations,firstAllocations);
  assert(gradients<20,'raindrops are drawn from the atlas instead of two gradients per drop');
  s.position={x:2,y:4};
  s.data.view={...s.data.view,position:s.position,cells:[s.data.view.cells[0],{...s.position,visible:true,kind:'ore'}]};
  Prisma.draw(s,1080);
  assert.notEqual(s.prismaFogKey,fogKey);
  assert.equal(s.planarGround.layer,terrain.layer);
  assert.equal(s.planarGround.fog,terrain.fog);
  assert.deepEqual(plain(s.planarGround.route.at(-1)),s.position);
  s.width=390;Prisma.draw(s,1120);
  assert.equal(s.planarGround.layer.width,780);
  assert.equal(s.planarGround.fog.width,780);
});

test('the hose follows visited ground around obstacles and reconstructs from a save',()=>{
  const positions=[[2,5],[1,5],[1,4],[1,3],[2,3],[3,3],[3,4]], cells=positions.map(([x,y])=>({x,y,visited:true,visible:true,kind:'empty'}));
  cells.push({x:2,y:4,visited:false,visible:true,kind:'wall'});
  const view={base:{x:2,y:5},position:{x:3,y:4},cells,trail:positions.map(([x,y])=>({x,y}))};
  const route=plain(Prisma.hoseRoute(view));assert.deepEqual(route[0],view.base);assert.deepEqual(route.at(-1),view.position);
  assert.equal(route.length,7);assert(!route.some(p=>p.x===2&&p.y===4));
  for(let i=1;i<route.length;i++)assert.equal(Math.abs(route[i].x-route[i-1].x)+Math.abs(route[i].y-route[i-1].y),1);
  assert.deepEqual(plain(Prisma.hoseRoute(JSON.parse(JSON.stringify(view)))),route);
  const home={...view,position:view.base};assert.deepEqual(plain(Prisma.hoseRoute(home)),[view.base]);
});

test('an unknown route never makes the hose cross hidden terrain',()=>{
  const view={base:{x:2,y:5},position:{x:4,y:1},cells:[],trail:[]};assert.deepEqual(plain(Prisma.hoseRoute(view)),[view.base]);
});

test('automatic return interpolates the visited route instead of cutting through a wall',()=>{
  const s=scene(320,400);s.motion={start:0,duration:600,points:[{x:3,y:4},{x:3,y:3},{x:2,y:3},{x:1,y:3},{x:1,y:4},{x:1,y:5},{x:2,y:5}]};
  for(let time=0;time<600;time+=25){const p=s.currentPosition(time);assert(!(Math.abs(p.x-2)<.5&&Math.abs(p.y-4)<.5),'crossed wall');}
  assert.deepEqual(plain(s.currentPosition(600)),{x:2,y:5});assert.equal(s.motion,null);
});

test('hostile weather draws for every biome in calm, warning and storm', () => {
  const gradient = () => ({ addColorStop() {} });
  const ctx = new Proxy({ createLinearGradient: gradient, createRadialGradient: gradient, measureText: () => ({ width: 0 }) },
    { get: (o, k) => k in o ? o[k] : () => {}, set: () => true });
  const layer = () => ({ width: 0, height: 0, getContext: () => ctx });
  const cells = [];
  for (let y = 0; y < 6; y++) for (let x = 0; x < 6; x++)
    cells.push({ x, y, visible: true, visited: x === 2 && y === 5, kind: x === 2 && y === 5 ? 'base' : (x + y) % 5 === 0 ? 'wall' : 'empty', moveAllowed: true });
  for (const biome of ['forest','ice','volcanic','desert','ocean','crystal','gas','toxic','magma','rogue'])
    for (const weather of [null, { rigorous: true, warning: true }, { rigorous: true, active: true }]) {
      const s = { width: 360, height: 420, dpr: 1, reduced: false, ctx, roverDirection: 0,
        canvas: { parentElement: { querySelector: () => null } },
        currentPosition: () => ({ x: 2, y: 5 }),
        data: { planet: { biome }, view: { biome, width: 6, height: 6, cells, base: { x: 2, y: 5 }, position: { x: 2, y: 5 }, weather } } };
      context.document = { createElement: layer };
      Prisma.draw(s, 1234);
    }
});

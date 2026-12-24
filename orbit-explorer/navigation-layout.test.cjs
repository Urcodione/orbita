const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const sandbox = { window: {} };
vm.runInNewContext(fs.readFileSync(path.join(__dirname, 'scene.js'), 'utf8'), sandbox);
const Scene = sandbox.window.OrbitScene;

// Phone and landscape map areas, including the constrained 320 × 568 layout.
for (const [width, height] of [[276, 170], [346, 310], [692, 480], [1196, 590], [1836, 830]]) {
  for (const level of ['system', 'galaxy', 'universe']) {
    for (const count of level === 'system' ? [3, 4, 5, 6, 7, 8] : [3, 4]) {
      const nodes = Array.from({ length: count }, (_, i) => ({
        id: 'world-' + i, x: [23, 78, 26, 78][i % 4], y: [18, 35, 78, 83][i % 4],
        size: i % 4 === 0 ? 23 : 17, planet: { biome: i % 4 === 0 ? 'gas' : 'forest' }
      }));
      const rect = { x: 22, y: 110, width, height };
      const nav = { level, nodes, selectedId: nodes[0].id, currentId: nodes[1].id };
      const layout = Scene.layoutNavigation(rect, nav);
      assert.equal(layout.nodes.length, count);
      assert(layout.tilt < 1, 'orbital projection has visible depth');
      for (const n of layout.nodes) {
        assert(Number.isFinite(n.px) && Number.isFinite(n.py) && Number.isFinite(n.orbit));
        assert(n.hit >= 44, 'touch targets remain at least 44 px');
        assert(n.px - n.hitWidth / 2 >= rect.x, 'left target edge fits');
        assert(n.px + n.hitWidth / 2 <= rect.x + width, 'right target edge fits');
        assert(n.py - n.hitHeight / 2 >= rect.y, 'top target edge fits');
        assert(n.py + n.hitHeight / 2 <= rect.y + height, 'bottom target edge fits');
        if (level === 'system') {
          const normalized = ((n.px-layout.center.x)/n.orbit)**2 + ((n.py-layout.center.y)/(n.orbit*layout.tilt))**2;
          assert(Math.abs(normalized - 1) < 1e-10, 'world lies on its painted orbit');
        }
        for (const other of layout.nodes) {
          if (other.id === n.id) continue;
          // A neighbouring DOM target must never cover the centre of this world.
          const distance = Math.hypot((n.px-other.px)/(other.hitWidth/2),(n.py-other.py)/(other.hitHeight/2));
          assert(distance > 1, `${width}×${height}, ${level}/${count}: ${n.id} centre covered by ${other.id}`);
        }
      }
      assert(layout.nodes.find(n=>n.id===nodes[0].id).isSelected);
      assert(layout.nodes.find(n=>n.id===nodes[1].id).isCurrent);
      const selectedElsewhere = Scene.layoutNavigation(rect, { ...nav, selectedId: nodes[count-1].id });
      assert.deepEqual(layout.nodes.map(n=>[n.px,n.py,n.radius]), selectedElsewhere.nodes.map(n=>[n.px,n.py,n.radius]), 'selecting another world does not move targets');
    }
  }
}

// Rendering writes the exact same projected point into the keyboard/touch controls.
const controls = ['a','b','c','d','e'].map(id => ({ dataset: { select: id }, style: { setProperty() {} } }));
const map = { offsetLeft: 42, offsetTop: 110, offsetWidth: 1200, offsetHeight: 590,
  querySelectorAll: () => controls, querySelector: () => null };
const renderer = Object.create(Scene.prototype);
renderer.width = 1284; renderer.height = 755;
renderer.canvas = { parentElement: { querySelector: () => map } };
renderer.state = { navigation: { level: 'system', nodes: controls.map((b,i)=>({id:b.dataset.select,x:20+i*12,y:30+i*8,size:20})) } };
const layout = renderer.prepareNavigation();
for (const node of layout.nodes) {
  const control = controls.find(b=>b.dataset.select===node.id);
  assert.equal(parseFloat(control.style.left) + map.offsetLeft, node.px);
  assert.equal(parseFloat(control.style.top) + map.offsetTop, node.py);
  assert.equal(parseFloat(control.style.width), node.hitWidth);
  assert.equal(parseFloat(control.style.height), node.hitHeight);
}
assert.equal(renderer.prepareNavigation(), layout, 'the layout is cached between animation frames');
assert(!layout.station,'remote system must not paint an untappable local trading post');
renderer.state.navigation = {...renderer.state.navigation,nodes:renderer.state.navigation.nodes.map(n=>({...n,discovery:'scanned',blocked:true}))};
const refreshed = renderer.prepareNavigation();
assert.equal(refreshed.nodes[0].discovery,'scanned','new survey replaces stale chart data');
assert.equal(refreshed.nodes[0].blocked,true,'route changes update the cached layout');

// Actual UI rectangles: the desktop destination card reserves one corner; short phones still expose the portal.
const overlap=(a,b)=>a.x<b.x+b.width&&a.x+a.width>b.x&&a.y<b.y+b.height&&a.y+a.height>b.y;
for(const [width,height,wide]of [[294,155,false],[364,374,false],[852,500,true],[1380,632,true]]){
  const rect={x:30,y:188,width,height};
  const reserved=wide?[{x:rect.x+width-344,y:rect.y+height-244,width:358,height:258}]:[];
  for(const count of [3,4,5,6]){
    const nodes=Array.from({length:count},(_,i)=>({id:'n'+i,x:20+i*10,y:30,size:i===count-1?23:17,
      planet:{biome:i===count-1?'gas':'forest'},label:{text:'Planeta '+i,width:wide?110:75,height:wide?40:30}}));
    const l=Scene.layoutNavigation(rect,{level:'system',nodes,currentId:'n0',selectedId:'n0',wormhole:{}},{wide,reserved,
      labels:{__station:{text:'Entreposto',width:wide?115:75,height:30},__wormhole:{text:'Olho de Íris',width:wide?115:75,height:30}}});
    const bodies=[...l.nodes,l.station,l.wormhole].filter(Boolean);
    assert(l.station&&l.wormhole,'both landmarks are represented');
    if(wide&&width>1300)assert(l.nodes.find(n=>n.id==='n0').radius>=100,'foreground world has concept-scale detail');
    for(const n of bodies){
      for(const r of reserved)assert(!overlap(n.box,r),n.id+' must not intersect destination card');
      for(const o of bodies)if(o!==n){
        const d=Math.hypot((n.px-o.px)/(o.hitWidth/2),(n.py-o.py)/(o.hitHeight/2));
        assert(d>1,`${width}/${count}: ${n.id} target centre covered by ${o.id}`);
      }
      if(n.captionBox){
        for(const o of bodies)assert(!overlap(n.captionBox,o.box),n.id+' label overlaps '+o.id);
        for(const r of reserved)assert(!overlap(n.captionBox,r),n.id+' label intersects destination card');
      }
    }
    for(let i=0;i<l.labels.length;i++)for(let j=i+1;j<l.labels.length;j++)assert(!overlap(l.labels[i],l.labels[j]),'labels never overlap');
  }
}
console.log('PASS responsive orbital projection, concept-scale foreground, 44px targets, card/landmark clearance, non-overlapping captions, stable selection, DOM/canvas alignment and frame cache.');

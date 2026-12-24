require('./browser-runtime.cjs');
const {chromium}=require('playwright'),assert=require('node:assert/strict'),path=require('node:path');
(async()=>{
 const browser=await chromium.launch({args:['--no-sandbox']});
 try{
 for(const [width,height] of [[390,844],[1366,768],[320,568],[844,390]]){
  const p=await browser.newPage({viewport:{width,height},hasTouch:true,reducedMotion:width===320?'reduce':'no-preference'});
  const errors=[];
  p.on('pageerror',e=>{console.log(e.message);errors.push(e.message)});
  p.setDefaultTimeout(6500);
  await p.goto('file://'+path.resolve(__dirname,'../index.html'));
  await p.waitForFunction(()=>window.orbitApp);
  for(const sel of ['[data-story-action=skip]','[data-guide-skip]','.og-tabs [data-tab=galaxy]']) await p.locator(sel).first().click();
  await p.waitForFunction(()=>['Dust','Spiral','Abyss','Forge','Frontier','Ion','Ember'].every(k=>OrbitArt.ready('map'+k)));
  await p.waitForTimeout(3500);
  for(const level of ['system','galaxy','universe','galaxy','system']){
    if(await p.evaluate(()=>orbitApp.getView().mapLevel)!==level)await p.locator('#og-map-levels [data-map-level='+level+']').click();
    await p.waitForTimeout(570);
    assert.equal(await p.evaluate(()=>orbitApp.getView().mapLevel),level);
    await p.screenshot({path:'/tmp/chart-'+width+'-'+level+'.jpg',quality:83});
    const targets=await p.locator('#og-map .og-nav-node').evaluateAll(items=>items.map(b=>{
      const r=b.getBoundingClientRect(),x=r.x+r.width/2,y=r.y+r.height/2;
      return b.contains(document.elementFromPoint(x,y))||b.disabled;
    }));
    console.log(width,level,targets.filter(Boolean).length,targets.length);
    if(targets.includes(false))console.log(await p.locator('#og-map .og-nav-node').evaluateAll(items=>items.map(b=>{
      const r=b.getBoundingClientRect(),x=r.x+r.width/2,y=r.y+r.height/2,hit=document.elementFromPoint(x,y);
      return b.contains(hit)||b.disabled?null:[Math.round(x),Math.round(y),hit?.className];
    }).filter(Boolean)));
    assert(targets.length && targets.every(Boolean));
  }
  const button=level=>p.locator('#og-map-levels [data-map-level='+level+']');
  const view=()=>p.evaluate(()=>orbitApp.getView());
  await button('universe').tap();
  const routes=p.locator('#og-map [data-destination]');
  assert.equal(await routes.count(),3);
  for(let i=0;i<3;i++){
    const id=await routes.nth(i).getAttribute('data-destination');
    await routes.nth(i).tap();
    await p.waitForTimeout(300);
    assert.equal((await view()).selectedDestination,id);
    assert.equal((await view()).mapZoom,1);
    assert(await button('system').isDisabled());
    assert.equal(await p.locator('#og-map .og-station-node,#og-map [data-system]').count(),0);
    await p.screenshot({path:'/tmp/chart-'+width+'-route'+i+'.jpg',quality:85});
    if(width===390){
      if(i===1){
        await p.waitForTimeout(500);
        await p.reload();
        await p.waitForFunction(()=>window.orbitApp);
        assert.equal((await view()).selectedDestination,id);
        assert(await button('system').isDisabled());
      }
      await p.locator('#og-context [data-action=warp-menu]').tap();
      assert.equal((await view()).sheet,'warp-menu');
      assert.equal(await p.locator('[data-warp-destination]').first().getAttribute('data-warp-destination'),id);
      await p.evaluate(()=>orbitApp.back());
    }
    await p.evaluate(()=>orbitApp.back());
    assert.equal((await view()).mapZoom,0);
  }
  await p.locator('#og-map [data-galaxy="current-galaxy"]').tap();
  await p.waitForTimeout(300);
  const star=p.locator('#og-map [data-system]').last();
  const id=await star.getAttribute('data-system');
  await star.tap();
  assert.equal((await view()).selectedSystem,id);
  assert.equal((await view()).mapZoom,2);
  await p.waitForTimeout(300);
  await p.screenshot({path:'/tmp/chart-'+width+'-other.jpg',quality:85});
  assert.deepEqual(errors,[]);
  await p.close();
 }
 }finally{await browser.close()}
})();

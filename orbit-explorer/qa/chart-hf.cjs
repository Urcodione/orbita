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
  await p.mouse.move(width*.42,height*.4);await p.mouse.wheel(0,240);await p.waitForTimeout(650);
  assert.equal(await p.evaluate(()=>orbitApp.getView().mapZoom),1);
  if(width===390){
    const session=await p.context().newCDPSession(p);
    const pinch=(type,d)=>session.send('Input.dispatchTouchEvent',{type,touchPoints:d?[{id:1,x:195-d,y:400},{id:2,x:195+d,y:400}]:[]});
    await pinch('touchStart',90);
    for(let d=87;d>=54;d-=3)await pinch('touchMove',d);
    await pinch('touchEnd');
    await p.waitForTimeout(700);
    assert.equal(await p.evaluate(()=>orbitApp.getView().mapZoom),0);
    console.log('pinch ok');
  }
  assert.deepEqual(errors,[]);
  await p.close();
 }
 }finally{await browser.close()}
})();

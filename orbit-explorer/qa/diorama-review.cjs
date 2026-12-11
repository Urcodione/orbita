/* Repeatable visual review using real saved journeys, not screenshot mockups. */
require('./browser-runtime.cjs');
const {chromium} = require('./node_modules/playwright');
const fs = require('node:fs'), path = require('node:path');
const Save = require('./save-slot.cjs');
const out = path.join(__dirname, 'diorama-artifacts');
fs.mkdirSync(out, {recursive:true});
(async () => {
  const browser = await chromium.launch({headless:true,args:['--no-sandbox','--disable-dev-shm-usage']});
  try {
    const page = await browser.newPage({viewport:{width:1440,height:900},reducedMotion:'reduce'});
    page.setDefaultTimeout(10000);
    const errors=[];page.on('pageerror',e=>errors.push(e.message));
    await page.goto('file://'+path.resolve(__dirname,'../index.html'));
    await page.waitForFunction(()=>window.orbitApp);
    const shot=async name=>{await page.waitForTimeout(450);await page.screenshot({path:path.join(out,name+'.png')});};
    await shot('intro-1440');
    const seed=await page.evaluate(()=>{
      const s=OrbitEngine.create('qa-diorama-review');
      for(const action of ['campaignIntro','guideSkip'])OrbitEngine.dispatch(s,action);
      return {state:s,tab:'galaxy',selected:s.location.planetId,shipDetail:{mode:'exterior'}};
    });
    const click=async action=>{
      const selector='[data-action="'+action+'"]:visible:not([inert] *)';
      for(let i=0;i<12;i++){
        const control=page.locator(selector).first();
        if(await control.count()){await control.click();return;}
        const next=page.locator('[data-sheet-page="1"]:visible');
        if(!await next.count()||await next.isDisabled())break;await next.click();
      }
      throw Error('Missing action '+action);
    };
    const close=async()=>{if(await page.locator('.og-sheet:visible').count())await click('close-sheet');};
    const tab=async name=>{await close();await page.locator('.og-tabs [data-tab="'+name+'"]').click();};
    for(const width of [1440,390,320]){
      await page.setViewportSize({width,height:width===1440?900:width===390?844:568});
      await Save.load(page,seed);
      await page.waitForFunction(()=>OrbitArt.ready('worldsDiorama')&&OrbitArt.ready('starsDiorama'));
      await shot('system-'+width);
      await page.locator('#og-map-levels [data-map-level="galaxy"]').click();await shot('galaxy-'+width);
      await tab('ship');await shot('ship-'+width);
      await page.locator('#og-canvas').click();await page.waitForFunction(()=>orbitApp.getView().shipDetail.mode==='interior');await shot('interior-'+width);
      await click('workshop');await shot('workshop-'+width);
      await close();await click('menu');await shot('menu-'+width);
      await click('catalog');await shot('catalog-'+width);
      await close();await tab('explore');await click('scan');
      await page.locator('#og-sheet-backdrop [data-action="explore"]:visible').first().click();
      await click('expeditionScan');
      await page.waitForTimeout(3200);await shot('expedition-'+width);
      const stationSeed=await page.evaluate(()=>{
        const s=OrbitEngine.create('qa-diorama-station');
        for(const action of ['campaignIntro','guideSkip','stationDock']){const r=OrbitEngine.dispatch(s,action);if(!r.ok)throw Error(action+': '+r.message);}
        return {state:s,tab:'galaxy',selected:s.location.planetId,shipDetail:{mode:'exterior'}};
      });
      await Save.load(page,stationSeed);await tab('explore');await click('station');await shot('station-'+width);
    }
    if(errors.length)throw Error(errors.join('\n'));
    fs.writeFileSync(path.join(out,'review.json'),JSON.stringify({passed:true,widths:[1440,390,320],screens:['intro','system','galaxy','ship','interior','workshop','menu','catalog','expedition','station'],errors},null,2));
    console.log('PASS diorama visual captures and runtime checks at 1440, 390 and 320px');
  }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});

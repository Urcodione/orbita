'use strict';
require('./browser-runtime.cjs');
const {chromium}=require('playwright');
const assert=require('node:assert/strict');
const path=require('node:path');
const {pathToFileURL}=require('node:url');
const url=process.env.ORBITA_TEST_URL||pathToFileURL(path.resolve(__dirname,'../index.html')).href;
(async()=>{
  const browser=await chromium.launch({args:['--no-sandbox']});
  try{
    for(const width of [390,320]){
      const p=await browser.newPage({viewport:{width,height:width===390?844:568},hasTouch:true});
      p.setDefaultTimeout(4000);
      const errors=[];
      p.on('pageerror',e=>errors.push(e.message));
      const tap=async selector=>{
        const b=p.locator(selector+':visible').first();
        const next=p.locator('[data-sheet-page="1"]:visible:enabled');
        for(let i=0;i<10&&!await b.count()&&await next.count();i++)await next.tap();
        await b.tap();
      };
      const view=()=>p.evaluate(()=>orbitApp.getView());
      const action=name=>tap('[data-action="'+name+'"]:not([inert] *)');
      const back=async (sheet,via='android')=>{
        if(via==='android')assert.equal(await p.evaluate(()=>orbitApp.back()),true);
        else if(via==='Escape')await p.keyboard.press('Escape');
        else await tap('.og-place-exit');
        assert.equal((await view()).sheet,sheet,via+' → '+sheet);
      };
      await p.goto(url);
      await tap('[data-story-action=skip]');await tap('[data-guide-skip]');
      await tap('.og-tabs [data-tab=galaxy]');await back(null);
      assert.equal((await view()).tab,'explore');
      await tap('.og-tabs [data-tab=galaxy]');await tap('#og-map-levels [data-map-level=universe]');
      await tap('#og-map [data-galaxy="current-galaxy"]');
      await tap('#og-map [data-system]');
      await back(null,'Escape');assert.equal((await view()).mapLevel,'galaxy');
      await back(null);assert.equal((await view()).mapLevel,'universe');
      await back(null);assert.equal((await view()).tab,'explore');
      await action('menu');await action('workshop');await action('viveiro');
      await back('workshop','arrow');await back('menu');await back(null,'Escape');
      await action('menu');await action('campaign');await back('menu','arrow');await back(null);
      await p.evaluate(()=>{const s=orbitApp.getState();s.campaign.claimed|=1;});
      await action('menu');await action('campaign');await action('campaign-recipe');
      assert.equal((await view()).sheet,'fabricator');
      assert.equal((await view()).lab.page,'recipe');
      const recipe=(await view()).lab.recipeId;
      if(await p.locator('[data-lab-component]:visible').count()){
        await tap('[data-lab-component]');await back('fabricator');
        assert.equal((await view()).lab.recipeId,recipe);
      }
      await back('campaign','arrow');await back('menu');await back(null);
      assert.equal(await p.evaluate(()=>orbitApp.back()),false);
      assert.deepEqual(errors,[]);
      console.log('PASS',width,'Android back, Escape, chart drill-down, workshop, campaign recipe and parent menu');
      await p.close();
    }
  }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});

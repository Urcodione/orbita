'use strict';
require('./browser-runtime.cjs');
const { chromium } = require('playwright');
const path = require('node:path');
const { pathToFileURL } = require('node:url');

(async () => {
  const browser = await chromium.launch({args:['--no-sandbox']});
  try {
    const p = await browser.newPage({viewport:{width:390,height:844},hasTouch:true,isMobile:true,deviceScaleFactor:1.5});
    p.setDefaultTimeout(6500);
    const errors=[];
    p.on('pageerror',e=>errors.push(e.message));
    const tap = selector => p.locator(selector+':visible').first().tap();
    const tab = name => tap('.og-tabs [data-tab='+name+']');
    const shot = async name => {
      await p.waitForTimeout(800);
      if(errors.length)throw Error(errors.join('\n'));
      await p.screenshot({path:path.resolve(__dirname,'../../docs/images/'+name+'.png')});
      console.log(name);
    };
    await p.goto(pathToFileURL(path.resolve(__dirname,'../index.html')).href);
    await tap('[data-story-action=skip]');
    await tap('[data-guide-skip]');
    await p.waitForTimeout(3700);
    await shot('planeta');
    await tab('ship');await shot('nave');
    await tab('galaxy');await shot('sistema');
    await tap('#og-map-levels [data-map-level=galaxy]');await shot('galaxia');
    await tap('#og-map-levels [data-map-level=universe]');
    await tap('#og-map [data-destination]');await shot('nebulosa');
    await tab('explore');
    await tap('[data-action=scan]');
    await tap('#og-sheet-backdrop [data-action=explore]');
    await p.waitForFunction(()=>!!orbitApp.getState().expedition);
    await p.waitForTimeout(3800);
    await shot('exploracao');
  } finally {await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});

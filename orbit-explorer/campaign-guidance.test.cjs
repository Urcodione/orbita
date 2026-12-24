'use strict';
const assert=require('node:assert/strict');
const test=require('node:test');
const E=global.OrbitEngine=require('./engine.js');
require('./economy.js');
require('./campaign.js');
require('./campaign-guidance.js');
global.window={OrbitEngine:E,OrbitIllustrations:{},OrbitArt:{icon:()=>''}};
global.document={getElementById:()=>({style:{setProperty(){}}})};
require('./campaign-ui.js');
require('./journey-ui.js');
const {OrbitJourney,OrbitCampaignUI}=window;

function verifyPanels(s,action){
 const before=JSON.stringify(s),lead=E.campaignLead(s);
 assert.equal(lead.action,action);
 for(const panel of [OrbitJourney.sheet(s),OrbitCampaignUI.render(s)]){
  assert(panel.html.includes(lead.title));
  assert(panel.footer.includes('data-action="'+action+'"'));
  assert(panel.footer.includes(lead.label));
  if(lead.recipeId)assert(panel.footer.includes('data-recipe="'+lead.recipeId+'"'));
 }
 assert.equal(JSON.stringify(s),before,'opening a panel must not progress a chapter');
 return lead;
}
test('mission follows the next useful signal after the relic is found',()=>{
 const s=E.create(1234),a=E.campaignView(s).active;
 const p=s.galaxy.planets.find(p=>p.id===a.targetPlanetId);
 s.campaign.found=1;
 s.campaign.sites=[a.targetSiteId];
 p.sites.find(t=>t.id===a.targetSiteId).explored=true;
 const lead=verifyPanels(s,'campaign-route');
 assert.notEqual(lead.siteId,a.targetSiteId);
 const next=s.galaxy.planets.find(p=>p.id===lead.planetId).sites.find(t=>t.id===lead.siteId);
 assert(lead.detail.includes(next.name));
});
test('both panels switch from claim to the actual workshop recipe',()=>{
 const s=E.create(1234),c=s.campaign;
 c.found=1;
 c.sites=s.galaxy.planets.slice(0,4).map(p=>p.sites[0].id);
 verifyPanels(s,'campaignClaim');
 c.claimed=1;
 assert.equal(verifyPanels(s,'campaign-recipe').recipeId,E.campaignView(s).active.recipeId);
});
test('distant chapter offers warp routes instead of a stale planet',()=>{
 const s=E.create(1234);
 Object.assign(s.campaign,{start:1,target:null});
 assert.equal(verifyPanels(s,'campaign-route').planetId,null);
});
test('chapter six points to the one station selling the Aural relic',()=>{
 const s=E.create(1234);
 s.galaxyIndex=5;
 s.galaxy=E.generateGalaxy(s.seed,5,'verdant');
 Object.assign(s.campaign,{chapter:5,target:s.galaxy.planets[0].sites[0].id});
 s.location.planetId=s.galaxy.planets[0].id;
 const lead=verifyPanels(s,'campaign-route');
 assert.equal(lead.stationSystemId,s.galaxy.planets[0].systemId);
 assert(lead.detail.includes('480'));
});

(function(root){
'use strict';
// Field studies and cartography: the two optional sinks for research data and Lumes.
// - Studying a common species (living record or seedling) consumes one unit plus data and Lumes,
//   once, and grants a small permanent trait. It turns fauna/flora from pure sell cargo into a
//   decision: sell the record, or keep it and learn from it.
// - Charting a site spends data and Lumes before descending and reveals its whole terrain, so the
//   route can be planned instead of discovered sector by sector. It never reveals the circuit
//   solution or replaces the expedition: hazards, energy and extraction still apply.
const E=root.OrbitEngine;if(!E||E.fieldStudyView)return;
const base={create:E.create,dispatch:E.dispatch,preview:E.preview,validate:E.validate,restore:E.restore};
const fail=(reason,cost={})=>({allowed:false,reason,cost});
const STUDIES={
 lumenfern:{trait:'Cultivo fotossintético',text:'+10% de eficiência do ar',effects:{oxygenEfficiency:.10}},
 mossfox:{trait:'Faro da raposa',text:'+10% de bônus de pesquisa',effects:{scanBonus:.10}},
 emberbloom:{trait:'Reserva de calor',text:'+2 de energia em cada expedição',effects:{expeditionReserve:2}},
 glassjelly:{trait:'Porão de profundidade',text:'+1 espaço de carga na expedição',effects:{expeditionCapacity:1}},
 cryorchid:{trait:'Constância do gelo',text:'+1 setor de folga do umbilical',effects:{umbilicalSlack:1}},
 skyray:{trait:'Leitura das correntes',text:'+8% de eficiência de voo',effects:{fuelEfficiency:.08}}
};
const IDS=Object.keys(STUDIES);
const tier=id=>({'Comum':1,'Exótica':2,'Rara':3}[E.materials?.[id]?.rarity]||1);
const studyCost=id=>({data:60*tier(id),credits:90*tier(id),[id]:1});
// Cartografia paga principalmente em dados (o recurso que sobra), pouco em Lumes: ralo recorrente e desejável.
const chartCost=site=>({data:60*site.difficulty,credits:10*site.difficulty});
const readSystemCost=()=>({data:90});
function fresh(){return {v:1,studied:[],charted:[]};}
function ensure(s){if(!s.fieldStudies)s.fieldStudies=fresh();return s.fieldStudies;}
// Engine hook: permanent trait effects join module and ship effects in stats().
E.studyBonus=s=>{const effects={};for(const id of ensure(s).studied)for(const [k,v] of Object.entries(STUDIES[id]?.effects||{}))effects[k]=(effects[k]||0)+v;return effects;};
// Engine hook: a charted site starts its expedition with the terrain revealed.
E.isCharted=(s,siteId)=>ensure(s).charted.includes(siteId);
function plan(s,a,p={}){
 if(a==='studySpecies'){
  const id=p.materialId;
  if(!STUDIES[id])return fail('Escolha uma espécie do viveiro.');
  if(s.guide?.active)return fail('O viveiro abre depois da simulação de Prisma.');
  if(s.expedition)return fail('Estude a bordo, depois de extrair a carga.');
  if(ensure(s).studied.includes(id))return fail('Esta espécie já foi estudada; o traço é permanente.');
  const cost=studyCost(id);
  if((s.resources[id]||0)<1)return fail('Traga 1 unidade de '+(E.materials[id]?.name||id)+' para o viveiro.',cost);
  for(const k of ['data','credits'])if((s.resources[k]||0)<cost[k])return fail('Faltam '+(cost[k]-(s.resources[k]||0))+' '+(k==='data'?'dados de pesquisa':'Lumes')+'.',cost);
  return {allowed:true,reason:'',cost};
 }
 if(a==='chartSite'){
  const planet=E.currentPlanet(s),site=planet?.sites.find(t=>t.id===p.siteId);
  if(!site)return fail('Escolha um local deste planeta.');
  if(s.guide?.active)return fail('A cartografia abre depois da simulação de Prisma.');
  if(s.expedition)return fail('Cartografe antes de descer, a partir da órbita.');
  if(s.location.stationId)return fail('Desatraque do entreposto para cartografar.');
  if(!planet.scanned)return fail('Analise o planeta antes de cartografar um local.');
  if(ensure(s).charted.includes(site.id))return fail('Este local já está cartografado.');
  if(E.siteStatus(s,site.id).exhausted)return fail('Local esgotado: não há o que cartografar.');
  const cost=chartCost(site);
  for(const k of ['data','credits'])if((s.resources[k]||0)<cost[k])return fail('Faltam '+(cost[k]-(s.resources[k]||0))+' '+(k==='data'?'dados de pesquisa':'Lumes')+'.',cost);
  return {allowed:true,reason:'',cost};
 }
 if(a==='readSystem'){
  if(s.guide?.active)return fail('A leitura de sistema abre depois da simulação de Prisma.');
  if(s.expedition)return fail('Leia o sistema a partir da órbita, depois de extrair.');
  if(s.location.stationId)return fail('Desatraque do entreposto para ler o sistema.');
  const system=E.currentSystem(s),sites=s.galaxy.planets.filter(pl=>pl.systemId===system.id).flatMap(pl=>pl.sites)
   .filter(site=>!ensure(s).charted.includes(site.id)&&!E.siteStatus(s,site.id).exhausted);
  if(!sites.length)return fail('Todos os locais deste sistema já estão cartografados ou esgotados.');
  const cost=readSystemCost();
  if((s.resources.data||0)<cost.data)return fail('Faltam '+(cost.data-(s.resources.data||0))+' dados de pesquisa.',cost);
  return {allowed:true,reason:'',cost,sites:sites.map(site=>site.id)};
 }
 return null;
}
E.preview=(s,a,p)=>plan(s,a,p||{})||base.preview(s,a,p);
E.dispatch=(s,a,p={})=>{
 const q=plan(s,a,p);
 if(q){
  if(!q.allowed)return {ok:false,message:q.reason};
  for(const [k,n] of Object.entries(q.cost))s.resources[k]-=n;
  const f=ensure(s);let message;
  if(a==='studySpecies'){f.studied.push(p.materialId);message='Estudo concluído: '+STUDIES[p.materialId].trait+' — '+STUDIES[p.materialId].text+'. O traço acompanha a expedição para sempre.';}
  else if(a==='readSystem'){f.charted.push(...q.sites);message='Leitura de sistema pronta: '+q.sites.length+' locais cartografados de uma vez. Planeje as rotas antes de descer.';}
  else{f.charted.push(p.siteId);const site=E.currentPlanet(s).sites.find(t=>t.id===p.siteId);message='Cartografia pronta: o terreno de '+site.name+' está revelado para planejar a rota. Energia, perigos e extração continuam valendo.';}
  s.turn++;
  if(!E.validate(s)){for(const [k,n] of Object.entries(q.cost))s.resources[k]+=n;if(a==='studySpecies')f.studied.pop();else if(a==='readSystem')f.charted.length-=q.sites.length;else f.charted.pop();s.turn--;return {ok:false,message:'Não foi possível concluir.'};}
  return {ok:true,message,event:a,reward:{},cost:q.cost};
 }
 const result=base.dispatch(s,a,p);
 // Empurrão suave: primeira espécie a bordo e ainda não estudada sugere o viveiro uma vez por extração.
 if(result?.ok&&a==='expeditionExtract'&&!s.guide?.active){
  const f=ensure(s),candidate=IDS.find(id=>(s.resources[id]||0)>0&&!f.studied.includes(id));
  if(candidate&&!f.studied.length)result.message+=' O viveiro de bordo pode estudar '+(E.materials[candidate]?.name||candidate)+' e transformar o registro em traço permanente.';
 }
 // Charted sites belong to the galaxy they were mapped in; a warp leaves those charts behind.
 if(result?.ok&&(a==='warp'||a==='campaignReturnHome'))ensure(s).charted=[];
 return result;
};
E.fieldStudyView=s=>{const f=ensure(s);return {
 studied:f.studied.length,total:IDS.length,charted:[...f.charted],
 species:IDS.map(id=>({id,name:E.materials?.[id]?.name||id,category:E.materials?.[id]?.category||'',rarity:E.materials?.[id]?.rarity||'',owned:s.resources[id]||0,studied:f.studied.includes(id),trait:STUDIES[id].trait,text:STUDIES[id].text,preview:E.preview(s,'studySpecies',{materialId:id})})),
 chartPreview:siteId=>E.preview(s,'chartSite',{siteId})
};};
function valid(s){
 const f=s.fieldStudies;if(f===undefined)return true;
 return !!f&&f.v===1&&Array.isArray(f.studied)&&Array.isArray(f.charted)
  &&f.studied.length<=IDS.length&&new Set(f.studied).size===f.studied.length&&f.studied.every(id=>STUDIES[id])
  &&f.charted.length<=80&&new Set(f.charted).size===f.charted.length&&f.charted.every(id=>typeof id==='string'&&/^g\d+-p\d+-s\d+$/.test(id));
}
E.validate=s=>base.validate(s)&&valid(s);
E.create=(...args)=>{const s=base.create(...args);s.fieldStudies=fresh();return s;};
E.restore=saved=>{const s=base.restore(saved);if(!s)return null;if(s.fieldStudies===undefined)s.fieldStudies=fresh();return valid(s)&&base.validate(s)?s:null;};
E.fieldStudyCatalog={STUDIES,studyCost,chartCost,readSystemCost};
})(typeof window==='object'?window:globalThis);

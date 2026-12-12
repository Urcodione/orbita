(function(root){
'use strict';
// Faction projects: once an installation is restored, funding its project once per galaxy stay
// spends Lumes (and data) and returns a service in that people's theme. Optional, recurring,
// and tied to a decision — never a maintenance tax.
const E=root.OrbitEngine;if(!E||E.factionProjectView)return;
const base={create:E.create,dispatch:E.dispatch,preview:E.preview,validate:E.validate,restore:E.restore};
const fail=(reason,cost={})=>({allowed:false,reason,cost});
const PROJECTS=[
 {title:'Patrocinar a colheita do viveiro',text:'O viveiro Aural separa mudas para a sua nave: 3 samambaias-lume e 1 muda de flor de brasa.',cost:{credits:120,data:20}},
 {title:'Financiar a leitura do farol',text:'Os Veyra cartografam todos os locais do sistema atual para a sua rota.',cost:{credits:160,data:30}},
 {title:'Financiar a leitura de ecos',text:'O observatório Thar entrega 60 dados de pesquisa dos ecos desta galáxia.',cost:{credits:140}}
];
const index=s=>(s.campaign?.atHome?0:s.galaxyIndex)%3;
const stayKey=s=>(s.campaign?.atHome?0:s.galaxyIndex)+':'+s.visitedGalaxies;
function fresh(){return {v:1,funded:[]};}
function ensure(s){if(!s.factionProjects)s.factionProjects=fresh();return s.factionProjects;}
function plan(s,a){
 if(a!=='civProject')return null;
 const v=E.civilizationView(s),project=PROJECTS[index(s)],cost={...project.cost};
 if(s.guide?.active)return fail('Os projetos abrem depois da simulação de Prisma.',cost);
 if(s.expedition||s.location.stationId||s.location.mode!=='docked'||E.currentPlanet(s)?.id!==s.galaxy.planets[0].id||!E.currentPlanet(s).scanned)
  return fail('Financie o projeto no posto, no primeiro mundo analisado desta galáxia.',cost);
 if(!v.activity?.restored)return fail('Restaure a instalação antes de financiar o projeto dela.',cost);
 if(ensure(s).funded.includes(index(s)+':'+stayKey(s)))return fail('Projeto já financiado nesta galáxia. O retorno foi entregue.',cost);
 for(const [k,n] of Object.entries(cost))if((s.resources[k]||0)<n)return fail('Faltam '+(n-(s.resources[k]||0))+' '+(k==='data'?'dados de pesquisa':'Lumes')+'.',cost);
 return {allowed:true,reason:'',cost};
}
E.preview=(s,a,p)=>plan(s,a)||base.preview(s,a,p);
E.dispatch=(s,a,p={})=>{
 const q=plan(s,a);
 if(!q)return base.dispatch(s,a,p);
 if(!q.allowed)return {ok:false,message:q.reason};
 for(const [k,n] of Object.entries(q.cost))s.resources[k]-=n;
 const f=ensure(s);f.funded.push(index(s)+':'+stayKey(s));
 let message;
 if(index(s)===0){s.resources.lumenfern=Math.min(999,(s.resources.lumenfern||0)+3);s.resources.emberbloom=Math.min(999,(s.resources.emberbloom||0)+1);message='Colheita patrocinada: 3 samambaias-lume e 1 muda de flor de brasa vieram para a nave.';}
 else if(index(s)===1){
  const system=E.currentPlanet(s).systemId,charted=s.galaxy.planets.filter(pl=>pl.systemId===system).flatMap(pl=>pl.sites.map(site=>site.id));
  if(E.isCharted&&s.fieldStudies)s.fieldStudies.charted=[...new Set([...s.fieldStudies.charted,...charted])];
  message='Leitura do farol entregue: '+charted.length+' locais do sistema atual cartografados.';
 }else{s.resources.data=Math.min(9999,(s.resources.data||0)+60);message='Leitura de ecos entregue: +60 dados de pesquisa.';}
 s.turn++;
 if(!E.validate(s))return {ok:false,message:'Não foi possível concluir.'};
 return {ok:true,message,event:a,reward:{},cost:q.cost};
};
E.factionProjectView=s=>{const project=PROJECTS[index(s)];return {...project,funded:ensure(s).funded.includes(index(s)+':'+stayKey(s)),preview:E.preview(s,'civProject')};};
function valid(s){
 const f=s.factionProjects;if(f===undefined)return true;
 return !!f&&f.v===1&&Array.isArray(f.funded)&&f.funded.length<=40&&new Set(f.funded).size===f.funded.length&&f.funded.every(k=>/^[0-2]:\d+:\d+$/.test(k));
}
E.validate=s=>base.validate(s)&&valid(s);
E.create=(...args)=>{const s=base.create(...args);s.factionProjects=fresh();return s;};
E.restore=saved=>{const s=base.restore(saved);if(!s)return null;if(s.factionProjects===undefined)s.factionProjects=fresh();return valid(s)&&base.validate(s)?s:null;};
})(typeof window==='object'?window:globalThis);

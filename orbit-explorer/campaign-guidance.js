(function(root){
'use strict';
const E=root.OrbitEngine;
E.campaignMilestones=function(s,v=E.campaignView(s)){const a=v.active;if(!a)return [];return [
 {label:'Primeiro eco',done:a.sitesDone>0},
 {label:'Peça da transmissão',done:a.sitesDone>=Math.ceil(a.sitesRequired/2)},
 {label:'Descoberta única',done:a.itemOwned},
 {label:'Arquivo completo',done:a.ready},
 {label:'Receita recebida',done:a.claimed}
];};
E.extractionConsequence=function(s,reward={}){
 if(reward.milestoneComponent){const c=E.componentRecipes.find(c=>c.id===reward.milestoneComponent);return (c?.name||'Componente')+' recebido: uma peça a menos para fabricar na oficina.';}
 if(reward.module){const c=E.compareModule(s,reward.module.id);if(c.opens.length)return 'Ao instalar '+reward.module.name+': acesso a '+c.opens.slice(0,2).map(p=>p.name).join(' e ')+'.';const row=c.rows.find(r=>r.better==='up');if(row)return 'Ao instalar: '+row.label+' passa de '+row.before+' para '+row.after+' '+row.unit+'. Confira também as perdas no cartão.';return 'Nova alternativa de equipamento guardada. Compare suas especialidades no cartão.';}
 const a=E.campaignView(s).active,r=E.campaignRecipes.find(r=>r.id===a?.recipeId);if(r){const done=Object.entries(r.components).reduce((n,[id,q])=>n+Math.min(q,s.components[id]||0),0),total=Object.values(r.components).reduce((n,q)=>n+q,0);return 'Montagem de '+r.name+': '+done+'/'+total+' componentes a bordo. A carga desta saída fica disponível na oficina.';}
 return 'Carga armazenada para abastecer, fabricar ou negociar no entreposto.';
};
// Guidance is derived from real, saved progress. Reading it never advances a mission.
E.campaignLead=function(s,v=E.campaignView(s)){
 const a=v.active;
 const base={completed:v.completed,chapter:Math.min(v.chapter,8),purpose:'Salvar a biosfera de Íris',planetId:null,siteId:null,action:'campaign',label:'Ver missão',progress:'Tecnologias '+v.completed+'/8'};
 if(v.finished)return {...base,title:'Íris voltou a respirar',detail:'A Aurora foi reencontrada. Complete suas coleções e descubra outros mundos.',progress:'Coro completo · 8/8'};
 if(!a){
  const detail=!v.atHome?'No painel Olho de Íris, ative o farol de retorno.':v.canCross?'A nave está pronta. Abra o painel Olho de Íris para atravessar.':v.resistance<100?'Instale os oito módulos do Coro para atingir 100% de resistência dimensional.':'Entre em órbita no sistema do Olho de Íris e saia do entreposto antes de atravessar.';
  return {...base,title:v.atHome?'Prepare a travessia':'Volte ao Olho de Íris',detail,progress:'Resistência '+String(v.resistance).replace('.',',')+'%'};
 }
 const recipe=E.campaignRecipes.find(r=>r.id===a.recipeId);
 base.progress=E.campaignMilestones(s,v).filter(m=>m.done).length+'/5 marcos · Núcleos '+Math.min(a.sitesDone,a.sitesRequired)+'/'+a.sitesRequired;
 base.unlock=recipe.name;
 if(a.claimed)return {...base,title:'Monte '+recipe.name,detail:'Abra a receita na oficina e fabrique as peças que faltam. Instalar o módulo acrescenta 12,5% de resistência dimensional.',progress:'Receita recebida',label:'Ver receita na oficina',action:'campaign-recipe',recipeId:a.recipeId};
 if(a.ready)return {...base,title:'Receita de '+recipe.name,detail:'Já temos todos os registros. Receba a receita para liberar a montagem na oficina.',progress:'Transmissão completa',label:'Receber receita',action:'campaignClaim'};
 if(!a.eligible)return {...base,title:'Escolha uma rota de dobra',detail:'O sinal vem de outra galáxia. No mapa, toque em um destino para conferir o custo da travessia.',label:'Ver rotas de dobra',action:'campaign-route'};
 const worlds=new Set(),systems=new Set();
 for(const id of s.campaign.sites){const p=s.galaxy.planets.find(p=>p.sites.some(t=>t.id===id));if(p){worlds.add(p.id);systems.add(p.systemId);}}
 let remaining=s.galaxy.planets.flatMap(p=>p.sites.filter(t=>!t.explored).map(t=>({p,t})));
 // Once enough cores are secured, additional repeats cannot satisfy the missing milestone.
 if(a.sitesDone>=a.sitesRequired){
  if(!a.itemOwned&&s.campaign.chapter!==5)remaining=remaining.filter(({t})=>t.id===a.targetSiteId);
  else if(systems.size<a.systemsRequired)remaining=remaining.filter(({p})=>!systems.has(p.systemId));
  else if(worlds.size<a.worldsRequired)remaining=remaining.filter(({p})=>!worlds.has(p.id));
 }
 // Assess already includes stellar heat/radiation. Evaluate each candidate only when needed.
 const assessments=new Map();
 const assessment=({p,t})=>{if(!assessments.has(t.id))assessments.set(t.id,E.assess(s,p.id,t.id));return assessments.get(t.id);};
 const findCandidate=predicate=>remaining.find(x=>(!predicate||predicate(x))&&assessment(x).allowed);
 let target=null,title='',detail='';
 if(!a.itemOwned&&s.campaign.chapter===5){
  const relic=v.stationRelic;
  return {...base,title:'Compre o Escapamento Aural',detail:'A peça custa '+relic.price+' Lumes no entreposto de '+relic.systemName+'. Você tem '+s.resources.credits+'.',planetId:a.targetPlanetId,stationSystemId:relic.systemId,label:relic.available?'Ir ao entreposto':'Localizar entreposto',action:'campaign-route'};
 }
 if(!a.itemOwned)target=findCandidate(({t})=>t.id===a.targetSiteId);
 if(target){title='Encontre '+a.item.name;detail='Recolha o núcleo e volte à nave para extrair a carga.';}
 else{
  target=findCandidate(({p})=>systems.size<a.systemsRequired&&!systems.has(p.systemId))||findCandidate(({p})=>worlds.size<a.worldsRequired&&!worlds.has(p.id))||findCandidate(({p})=>p.id===s.location.planetId)||findCandidate();
  if(!a.itemOwned){title='Decifre os ecos próximos';detail='O sinal único exige outra proteção. Recupere núcleos acessíveis para reunir recursos e preparar a nave para '+(a.targetName||'o mundo indicado')+'.';}
  else if(systems.size<a.systemsRequired){title='Escute outro sistema';detail='Precisamos comparar ecos de '+a.systemsRequired+' sistemas para distinguir a voz da Aurora. Você já confirmou '+systems.size+'.';}
  else if(worlds.size<a.worldsRequired){title='Investigue outro mundo';detail='A mesma frequência precisa aparecer em '+a.worldsRequired+' mundos. Você já confirmou '+worlds.size+'.';}
  else{const left=a.sitesRequired-a.sitesDone;title='Complete a transmissão';detail=(left===1?'Falta um núcleo':'Faltam '+left+' núcleos')+' para decifrar a receita de '+recipe.name+'.';}
 }
 if(!target){target=remaining.find(({t})=>!a.itemOwned&&t.id===a.targetSiteId)||remaining.find(({p})=>!systems.has(p.systemId))||remaining.find(({p})=>!worlds.has(p.id))||remaining[0];if(target){title='Prepare a próxima expedição';const missing=assessment(target).missing;detail='Falta proteção: '+[...new Set(missing.map(r=>r.label))].join(', ')+'. Ajuste os módulos para investigar este sinal.';}}
 const location=target?[target.p.name,target.t.name].filter(Boolean).join(' · '):'';
 return {...base,title,detail:location?location+'. '+detail:detail,planetId:target?.p.id||a.targetPlanetId,siteId:target?.t.id||a.targetSiteId,label:target?.p.id===s.location.planetId?'Ver local de exploração':'Localizar no mapa',action:'campaign-route'};
};
E.campaignDebrief=function(before,s,reward){
 const v=E.campaignView(s),a=v.active,old=before?.active;
 const consequence=E.extractionConsequence(s,reward)+(reward?.emergencyDamage?' A sobrecarga tirou 12 pontos do casco. Faça o reparo na oficina.':'');
 if(!a||!old||a.id!==old.id)return {title:'Carga preservada',message:'A exploração abastece sua próxima viagem.',advanced:false,consequence};
 if(a.sitesDone<=old.sitesDone)return {title:'Suprimentos para a jornada',message:'A carga está a bordo. Para avançar no Coro, recolha o núcleo de um local novo e volte à nave para extrair.',advanced:false,consequence};
 const unlock=E.campaignRecipes.find(r=>r.id===a.recipeId).name;
 let title='Núcleo recuperado',message='O arquivo da Aurora ganhou mais um trecho da receita de '+unlock+'.';
 if(a.sitesDone===1&&v.chapter===1){title='Não estamos sozinhos';message='“Aqui é a Aurora. Recebemos o primeiro sinal de Íris. Procurem a mesma frequência em outro mundo.”';}
 else if(a.sitesDone===1){title='A próxima voz do Coro';message=a.story;}
 else if(a.systemsDone>old.systemsDone&&old.systemsDone>0){title='A voz atravessa sistemas';message='Dois céus diferentes repetem a mesma assinatura. A Aurora existe: agora podemos separar sua voz do ruído das estrelas.';}
 else if(a.worldsDone>old.worldsDone){title='Outro mundo respondeu';message='A frequência reapareceu longe do primeiro núcleo. Os registros pertencem à mesma rede viva que pode restaurar Íris.';}
 if(a.transmission&&!old.transmission){title='Mensagem da Aurora';message=a.transmission;}
 if(a.itemOwned&&!old.itemOwned){title=a.item.name;message=a.item.description+' A descoberta fica reservada para a montagem de '+unlock+'.';}
 if(a.ready&&!old.ready){title='Transmissão reconstruída';message='Abra Missão para receber a receita de '+unlock+'.';}
 return {title,message,consequence,advanced:true,sites:a.sitesDone,required:a.sitesRequired,worlds:a.worldsDone,worldsRequired:a.worldsRequired,systems:a.systemsDone,systemsRequired:a.systemsRequired};
};
})(typeof window==='object'?window:globalThis);

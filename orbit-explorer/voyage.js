(function(root){
'use strict';
const E=root.OrbitEngine,base={preview:E.preview,dispatch:E.dispatch,validate:E.validate,restore:E.restore,safety:E.expeditionSafety};
const fail=reason=>({allowed:false,reason,cost:{}}),hash=s=>[...s].reduce((n,c)=>(Math.imul(n,31)+c.charCodeAt(0))>>>0,7);
function contracts(s){
 const system=E.currentSystem(s),local=s.galaxy.planets.filter(p=>p.systemId===system.id),biomes=new Set(s.galaxy.planets.map(p=>p.biome));
 const available=(id,p)=>E.materials[id].category?E.deposits(p).includes(id):['ore','crystals'].includes(id);
 const all=Object.entries(E.materials).filter(([id])=>!['fuel','oxygen'].includes(id));
 // Generate offers independently of delivery history; completed legacy names are restored only for display.
 let legacy=all.filter(([id,m])=>m.biomes?.some(b=>biomes.has(b))&&!m.biomes.some(b=>local.some(p=>p.biome===b)));
 if(legacy.length<2)legacy=all.filter(([id,m])=>m.biomes?.some(b=>biomes.has(b)));
 const viable=all.filter(([id])=>s.galaxy.planets.some(p=>available(id,p))),imports=viable.filter(([id])=>!local.some(p=>available(id,p))),pool=imports.length>=2?imports:viable;
 const start=hash(system.id)%legacy.length,chosen=[0,1].map(i=>legacy[(start+i)%legacy.length]),original=chosen.slice();
 const ids=[0,1].map(i=>(s.campaign?.atHome?0:s.galaxyIndex)+':'+system.id+':'+i);
 for(let i=0;i<2;i++)if(!s.galaxy.planets.some(p=>available(chosen[i][0],p))){const options=pool.filter(([id])=>id!==chosen[1-i][0]);chosen[i]=options[hash(ids[i])%options.length];}
 return chosen.map(([resource,m],i)=>{const id=ids[i],paid=(s.charters||[]).includes(id),receipt=s.charterReceipts?.[id];
 if(paid){resource=receipt?.resource||original[i][0];m=E.materials[resource];}
 const quantity=receipt?.quantity||(m.rarity==='Rara'?1:3);
 // Every contract has a destination: another system of this galaxy, chosen deterministically.
 // The route pays a bonus by system distance, so accepting is a routing decision, not a stock check.
 const systems=s.galaxy.systems,originIndex=systems.findIndex(x=>x.id===system.id);
 const others=systems.filter(x=>x.id!==system.id),destination=others[(hash(id)+i)%others.length];
 const routeBonus=40+30*Math.abs(systems.findIndex(x=>x.id===destination.id)-originIndex);
 // Capítulo 2: a primeira encomenda de cada sistema é rota prioritária da Aurora, paga em dobro —
 // um empurrão garantido e bem pago para o jogador descobrir contratos cedo (número de Muse).
 const priority=!receipt&&i===0&&s.campaign?.chapter===1&&!s.campaign?.atHome;
 const reward=receipt?.reward||(Math.round(m.base*quantity*.9)+24+routeBonus)*(priority?2:1);
 const sources=s.galaxy.planets.filter(p=>available(resource,p));
 const accepted=(s.acceptedContracts||[]).some(c=>c.id===id);
 return {id,resource,name:m.name,quantity,reward,paid,accepted,destinationSystemId:destination.id,destinationName:destination.name,routeBonus,owned:s.resources[resource]||0,source:[...new Set(sources.map(p=>p.biome))].join(', ')||m.biomes.join(', '),progress:Math.min(quantity,s.resources[resource]||0),title:priority?'Rota prioritária da Aurora':i?'Amostras para pesquisa':'Abastecimento regional',priority:!!priority};});
}
function taskView(s){const e=s.expedition,t=e?.fieldTask;if(!t)return null;return {...t,done:t.kind==='relay'?t.values.every((v,i)=>v===t.target[i]):t.step===3,title:t.kind==='relay'?'Estabilizar a instalação':t.kind==='observe'?'Observar sem capturar':'Preservar a amostra'};}
function taskPlan(s,a,p={}){const e=s.expedition,t=taskView(s),atCore=E.expeditionCellKind(s)==='core';if(!t||!e.puzzle||!atCore||e.coreRecovered||t.done)return fail('Alcance o sinal e abra a operação.');if(!Number.isInteger(p.index)||p.index<0||p.index>2)return fail('Escolha uma operação válida.');if(e.turns>=9999)return fail('Extraia ou retorne à nave para encerrar esta saída.');if(t.kind==='relay'&&(t.values[p.index]===0||t.values[(p.index+1)%3]===4))return fail('Não há volume disponível para esta transferência.');return {allowed:true,cost:{},wrong:t.kind!=='relay'&&p.index!==t.target[t.step]};}
E.contracts=contracts;E.fieldTaskView=taskView;
E.acceptedContracts=s=>(s.acceptedContracts||[]).map(c=>({...c,name:E.materials[c.resource]?.name||c.resource,owned:s.resources[c.resource]||0,progress:Math.min(c.quantity,s.resources[c.resource]||0),atDestination:s.location.stationId===c.destinationSystemId}));
E.campaignBenefit=s=>['Scanner com maior alcance e mais pesquisa por sinal.','Mais autonomia de oxigênio e filtragem para ambientes tóxicos.','Coleta mais eficiente e suporte à operação atmosférica.','Mais capacidade de carga e equipamento para submersão.','Proteção para calor e radiação extremos.','Mais alcance com o mesmo combustível.','Reserva extra de energia e integridade nas expedições.','Dobra mais eficiente e a oitava assinatura dimensional.'][Math.min(s.campaign?.chapter||0,7)];
E.cosmeticHonors=s=>[{name:'Ultravioleta / Coro cósmico',earned:!!(s.campaign?.crafted&1),why:'Construir Olho do Antes'},{name:'Boreal / Véu boreal',earned:!!(s.campaign?.crafted&2),why:'Construir Jardim da Véspera'},{name:'Nova rosa / Nova',earned:!!(s.campaign?.crafted&16),why:'Construir Manto do Sopro Violeta'}];
E.voyagePlan=(s,id)=>{const p=s.galaxy.planets.find(p=>p.id===id);if(!p)return null;const trip=E.preview(s,'travel',{planetId:id}),surface=E.assess(s,id),space=E.storageView(s),travel=E.travelResources(s,id),travelFuel=travel.fuel||0,travelOxygen=travel.oxygen||0,
  // Docked at a station the trip starts by undocking, which is charged too.
  leave=s.location.stationId?(E.preview(s,'stationLeave').cost||{}):{},fuel=travelFuel+(leave.fuel||0),oxygen=travelOxygen+(leave.oxygen||0);return {trip,surface,space,fuel,oxygen,afterFuel:s.resources.fuel-fuel,afterOxygen:s.resources.oxygen-oxygen,returnFuelEstimate:travelFuel,returnOxygenEstimate:travelOxygen};};
E.preview=(s,a,p={})=>{
 if(a==='contractAccept'){if(s.expedition||s.location.mode!=='orbit'||s.location.stationId!==E.currentSystem(s).id)return fail('Atraque no entreposto para aceitar a encomenda.');const q=contracts(s).find(c=>c.id===p.contractId);if(!q||q.paid)return fail('Contrato inexistente ou já entregue.');if(q.accepted)return fail('Encomenda já aceita. Entregue no sistema de destino ou abandone.');if((s.acceptedContracts||[]).length>=4)return fail('Você já carrega 4 encomendas aceitas. Entregue ou abandone uma.');return {allowed:true,cost:{},contract:q};}
 if(a==='contractAbandon'){const q=(s.acceptedContracts||[]).find(c=>c.id===p.contractId);if(!q)return fail('Encomenda não aceita.');return {allowed:true,cost:{},contract:q};}
 if(a==='contractDeliver'){const q=(s.acceptedContracts||[]).find(c=>c.id===p.contractId);if(!q)return fail('Aceite a encomenda no entreposto de origem antes de entregar.');if(s.expedition||s.location.mode!=='orbit'||s.location.stationId!==q.destinationSystemId)return fail('Entregue no entreposto de '+q.destinationName+'.');if((s.charters||[]).length>=4096)return fail('Registro de contratos completo.');const owned=s.resources[q.resource]||0;if(owned<q.quantity)return fail('Faltam '+(q.quantity-owned)+' unidades de '+(E.materials[q.resource]?.name||q.resource)+'.');if(s.resources.credits+q.reward>99999)return fail('Saldo máximo atingido.');return {allowed:true,cost:{[q.resource]:q.quantity},contract:q};}
 if(a==='expeditionTask')return taskPlan(s,a,p);
 if(taskView(s)&&['expeditionTune','expeditionRecover'].includes(a)){if(a==='expeditionTune'||!taskView(s).done)return fail('Conclua a operação deste local antes de recuperar o núcleo.');}
 return base.preview(s,a,p);
};
E.dispatch=(s,a,p={})=>{
 const q=E.preview(s,a,p);if(!q.allowed)return {ok:false,message:q.reason};
 if(a==='contractAccept'){const c=q.contract;s.acceptedContracts=[...(s.acceptedContracts||[]),{id:c.id,resource:c.resource,quantity:c.quantity,reward:c.reward,destinationSystemId:c.destinationSystemId,destinationName:c.destinationName}];s.turn++;return {ok:true,message:'Encomenda aceita: '+c.quantity+' × '+c.name+' para o entreposto de '+c.destinationName+' · '+c.reward+' Lumes na entrega, sem prazo.',reward:{}};}
 if(a==='contractAbandon'){s.acceptedContracts=(s.acceptedContracts||[]).filter(c=>c.id!==q.contract.id);s.turn++;return {ok:true,message:'Encomenda abandonada, sem multa. O entreposto de origem pode oferecê-la de novo.',reward:{}};}
 if(a==='contractDeliver'){const c=q.contract;s.resources[c.resource]-=c.quantity;s.resources.credits+=c.reward;s.acceptedContracts=(s.acceptedContracts||[]).filter(x=>x.id!==c.id);s.charters=[...(s.charters||[]),c.id];s.charterReceipts||={};s.charterReceipts[c.id]={resource:c.resource,quantity:c.quantity,reward:c.reward};s.turn++;return {ok:true,message:(E.materials[c.resource]?.name||c.resource)+' entregue em '+c.destinationName+' · +'+c.reward+' Lumes. Rota concluída.',reward:{credits:c.reward}};}
 if(a==='expeditionTask'){const t=s.expedition.fieldTask;if(t.kind==='relay'){const other=(p.index+1)%3;if(t.values[p.index]>0&&t.values[other]<4){t.values[p.index]--;t.values[other]++;}}else if(q.wrong)t.step=0;else t.step++;if(taskView(s).done)s.expedition.puzzle.dials=[...s.expedition.puzzle.target];s.expedition.turns++;s.turn++;E.checkpointSite(s);return {ok:true,message:taskView(s).done?'Operação concluída. Recupere o núcleo e extraia a carga.':q.wrong?'O sinal se dispersou. Observe a sequência e tente novamente.':'Resposta registrada.',reward:{}};}
 const honorsBefore=E.cosmeticHonors(s).filter(h=>h.earned).map(h=>h.name);const result=base.dispatch(s,a,p);if(result.ok&&a==='campaignCraft'){result.reward=result.reward||{};result.reward.cosmeticHonors=E.cosmeticHonors(s).filter(h=>h.earned&&!honorsBefore.includes(h.name)).map(h=>h.name);}
 if(result.ok&&a==='explore'&&!s.expedition.fieldTask&&!s.expedition.coreSecured&&!s.guide?.active&&!s.expedition.firstExpedition&&!E.encounterView(s)){
  const e=s.expedition,biome=E.currentPlanet(s).biome,chapter=s.campaign?.chapter||0,late=chapter>=5;
  // Capítulos finais: operação garantida, com tipo próprio por capítulo (6 relay, 7 observar, 8 amostra).
  const kind=late?['relay','observe','sample'][chapter-5]:['forest','ocean'].includes(biome)?'observe':['ice','gas','toxic'].includes(biome)?'sample':'relay';
  if(late||e.seed%3!==0){const target=kind==='relay'?[2,2,2]:[e.seed%3,(e.seed>>>3)%3,(e.seed>>>5)%3];e.fieldTask={kind,target,step:0,values:[4,1,1]};}
 }
 if(result.ok&&a==='warp')s.acceptedContracts=[]; // routes belong to the galaxy they were accepted in
 if(result.ok)E.checkpointSite(s);
 return result;
};
function validReceipts(s){
 const receipts=s.charterReceipts;
 if(receipts===undefined)return true;
 if(!receipts||typeof receipts!=='object'||Array.isArray(receipts)||Object.keys(receipts).length>4096||!Array.isArray(s.charters))return false;
 const paid=new Set(s.charters);
 return Object.entries(receipts).every(([id,r])=>paid.has(id)&&r&&typeof r==='object'&&!Array.isArray(r)&&Object.hasOwn(E.materials,r.resource)&&!['fuel','oxygen'].includes(r.resource)&&Number.isInteger(r.quantity)&&r.quantity>=1&&r.quantity<=3&&Number.isInteger(r.reward)&&r.reward>0&&r.reward<=99999);
}
E.validate=s=>base.validate(s)&&validReceipts(s)&&(!s.acceptedContracts||(Array.isArray(s.acceptedContracts)&&s.acceptedContracts.length<=4&&new Set(s.acceptedContracts.map(c=>c.id)).size===s.acceptedContracts.length&&s.acceptedContracts.every(c=>c&&typeof c.id==='string'&&Object.hasOwn(E.materials,c.resource)&&Number.isInteger(c.quantity)&&c.quantity>=1&&c.quantity<=3&&Number.isInteger(c.reward)&&c.reward>0&&c.reward<=99999&&typeof c.destinationSystemId==='string'&&typeof c.destinationName==='string')))&&(!s.charters||(Array.isArray(s.charters)&&s.charters.length<=4096&&new Set(s.charters).size===s.charters.length&&s.charters.every(x=>typeof x==='string'&&x.length<100)))&&(!s.expedition?.fieldTask||(()=>{const t=s.expedition.fieldTask;return ['relay','observe','sample'].includes(t.kind)&&Number.isInteger(t.step)&&t.step>=0&&t.step<=3&&['target','values'].every(k=>Array.isArray(t[k])&&t[k].length===3&&t[k].every(n=>Number.isInteger(n)&&n>=0&&n<=4))&&(t.kind==='relay'?t.target.every(n=>n===2)&&t.values.reduce((a,b)=>a+b,0)===6:t.target.every(n=>n<=2));})());
E.restore=saved=>{const s=base.restore(saved);return s&&E.validate(s)?s:null;};
})(typeof window==='object'?window:globalThis);

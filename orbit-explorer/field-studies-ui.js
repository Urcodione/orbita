(function(root){
'use strict';
// Viveiro de bordo: study common species for permanent traits (logic in field-studies.js).
const E=root.OrbitEngine;if(!E?.fieldStudyView)return;
const esc=v=>String(v??'').replace(/[&<>\"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
function sheet(name,s){
 if(name!=='viveiro')return null;
 const v=E.fieldStudyView(s);
 const card=sp=>`<article class="og-study-card ${sp.studied?'is-studied':''}">${root.OrbitCommerce?.art(sp.id)||''}<div><strong>${esc(sp.name)}</strong><small>${esc(sp.category)} · ${esc(sp.rarity)} · ${sp.owned} a bordo</small><p><b>${esc(sp.trait)}</b> — ${esc(sp.text)}.</p>${sp.studied?'<span class="og-study-done">Traço permanente ativo</span>':`<button class="og-button small ${sp.preview.allowed?'primary':''}" data-action="studySpecies" data-material="${esc(sp.id)}" ${sp.preview.allowed?'':'disabled'} title="${esc(sp.preview.reason||'')}">Estudar<span class="og-cost">${sp.preview.cost.data} dados · ${sp.preview.cost.credits} Lumes · 1 un.</span></button>${sp.preview.allowed?'':`<p class="og-study-reason">${esc(sp.preview.reason)}</p>`}`}</div></article>`;
 return {title:'Viveiro de bordo',singleCard:true,html:`<p class="og-study-howto">Registros vivos e mudas podem ser vendidos — ou estudados uma vez, consumindo uma unidade, dados de pesquisa e Lumes, por um traço permanente da expedição. A escolha é sua: o mercado paga hoje, o estudo paga em toda saída.</p><div class="og-study-summary"><strong>${v.studied}/${v.total}</strong><span>espécies estudadas</span></div><div class="og-study-list">${v.species.map(card).join('')}</div>`};
}
root.OrbitFieldStudiesUI={sheet};
})(window);

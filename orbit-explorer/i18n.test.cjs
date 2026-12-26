'use strict';
/* Anti-vazamento i18n: toda string visível em português nos arquivos do jogo precisa
   ter entrada [es, en] no dicionário. String nova sem tradução quebra este teste. */
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
require('./i18n-dict.js');
const dict = globalThis.OrbitI18nDict;
function scan(src){
 const out=[];let i=0;const n=src.length;let prev='';
 function string(q){let s='';i++;while(i<n){const c=src[i];if(c==='\\'){s+=src.slice(i,i+2);i+=2;continue}if(c===q){i++;break}s+=c;i++}return s}
 function template(){let parts=[''];i++;while(i<n){const c=src[i];if(c==='\\'){parts[parts.length-1]+=src.slice(i,i+2);i+=2;continue}if(c==='`'){i++;break}
  if(c==='$'&&src[i+1]==='{'){i+=2;let d=1;while(i<n&&d){const ch=src[i];
    if(ch==="'"||ch==='"'){out.push({t:'s',v:string(ch)});continue}
    if(ch==='`'){const p=template();out.push({t:'tpl',v:p});continue}
    if(ch==='/'&&src[i+1]==='/'){while(i<n&&src[i]!=='\n')i++;continue}
    if(ch==='/'&&src[i+1]==='*'){i+=2;while(i<n&&!(src[i]==='*'&&src[i+1]==='/'))i++;i+=2;continue}
    if(ch==='{')d++;if(ch==='}'){d--;if(!d){i++;break}}i++}
   parts.push('');continue}
  parts[parts.length-1]+=c;i++}return parts}
 while(i<n){const c=src[i];
  if(c==='/'&&src[i+1]==='/'){while(i<n&&src[i]!=='\n')i++;continue}
  if(c==='/'&&src[i+1]==='*'){i+=2;while(i<n&&!(src[i]==='*'&&src[i+1]==='/'))i++;i+=2;continue}
  if(c==='/'&&/[=(:,!&|?{};+\-*\[]/.test(prev||'=')){ // regex literal
    i++;let inClass=false;while(i<n){const ch=src[i];if(ch==='\\'){i+=2;continue}if(ch==='[')inClass=true;if(ch===']')inClass=false;if(ch==='/'&&!inClass){i++;break}if(ch==='\n')break;i++}
    while(i<n&&/[a-z]/.test(src[i]))i++;prev='/';continue}
  if(c==="'"||c==='"'){out.push({t:'s',v:string(c)});prev='x';continue}
  if(c==='`'){out.push({t:'tpl',v:template()});prev='x';continue}
  if(!/\s/.test(c))prev=c;
  i++}
 return out}

const unesc = s => { try { return JSON.parse('"' + s.replace(/\\/g, '\\\\').replace(/\\\\(.)/g, (m, c) => '\\' + c).replace(/"/g, '\\"').replace(/\n/g, '\\n').replace(/\r/g, '\\r').replace(/\t/g, '\\t') + '"'); } catch { return s; } };
const pt=/[áàâãéêíóôõúçÁÀÂÃÉÊÍÓÔÕÚÇ]|\b(de|da|do|das|dos|para|com|sem|uma|um|os|as|ao|à|seu|sua|você|não|mais|nave|mundo|mundos|galáxia|sistema|expedição|carga|voltar|abrir|fechar|comprar|vender|estoque|oficina|mapa|missão|objetivo|energia|oxigênio|combustível|casco|módulo|módulos|planeta|estação|mercado|coleta|coletar|extrair|scanner|análise|proteção|risco|perigo|recompensa|custo|preço|dados|cristais|minério|espécie|espécies|registro|catálogo|ajuda|continuar|começar|nova|novo|jornada|partida|salvar|áudio|música|efeitos|som|movimento|leve|pesado|leve|alto|baixo|médio|grande|pequeno|primeiro|segundo|terceiro|capítulo|história|introdução|tutorial|guia|passo|toque|clique|arraste|selecione|escolha|confirme|cancele|volte|entre|saia|chegue|parta|viaje|dobra|salto|rota|destino|origem|chegada|saída|entrada|fronteira|desconhecido|desconhecida|exploração|explorador|superfície|terreno|setor|setores|local|locais|ponto|pontos|sinal|sinais|frequência|coro|limiar|aurora|íris|umbilical|reserva|integridade|capacidade|limite|máximo|mínimo|total|restante|disponível|indisponível|bloqueado|liberado|concluído|pendente|ativo|inativo|ligado|desligado)\b/i;

function visible(v){
 if(v.length<2)return false;
 if(!/[A-Za-zÀ-ÿ]/.test(v))return false;
 if(/[<>{}=;]|https?:\/\/|^[.#\[]|rgba|var\(--|data:|\.js$|\.css$|\.webp|\.png|^\//.test(v))return false;
 if(/^[a-z0-9_\-./:]+$/.test(v)&&!pt.test(v))return false;
 if(/^[A-Z0-9_\- ]+$/.test(v)&&v.length<4)return false;
 return pt.test(v)||/\s/.test(v.trim());
}

function collect() {
  const dir = __dirname;
  const files = fs.readdirSync(dir).filter(f => f.endsWith('.js') && !f.endsWith('.test.cjs') && f !== 'i18n-dict.js' && f !== 'i18n.js').sort();
  const strings = new Map(), templates = new Map();
  for (const f of files) {
    const src = fs.readFileSync(path.join(dir, f), 'utf8');
    for (const it of scan(src)) {
      if (it.t === 's') { const v = unesc(it.v); if (!strings.has(v)) strings.set(v, []); strings.get(v).push(f); }
      else {
        const parts = it.v.map(unesc); const key = parts.join('\u0001');
        if (parts.length > 1) { if (!templates.has(key)) templates.set(key, []); templates.get(key).push(f); }
        else { const v = parts[0]; if (!strings.has(v)) strings.set(v, []); strings.get(v).push(f); }
      }
    }
  }
  const S = [...strings].map(([v, f]) => ({ v, f }));
  const T = [...templates].map(([v, f]) => ({ v, f }));
  const vis = S.filter(x => visible(x.v));
  const seen = new Set(vis.map(x => x.v));
  const seg = new Map();
  const add = (v, f) => { v = v.replace(/&nbsp;/g, ' '); const t = v.trim(); if (t.length < 2 || !/[A-Za-zÀ-ÿ]/.test(t)) return; if (/^[a-z0-9_\-./:]+$/.test(t)) return; if (!seg.has(v)) seg.set(v, f); };
  for (const x of [...S, ...T]) {
    const v = x.v.replace(/\u0001/g, '\u0002');
    if (v.includes('<')) {
      for (const part of v.split(/<[^>]*>/)) for (const p of part.split('\u0002')) add(p, x.f);
      for (const m of v.matchAll(/(?:aria-label|title|placeholder|alt)="([^"]+)"/g)) add(m[1], x.f);
    } else if (v.includes('\u0002')) for (const p of v.split('\u0002')) add(p, x.f);
  }
  const shell = fs.readFileSync(path.join(dir, 'shell.html'), 'utf8');
  for (const part of shell.split(/<[^>]*>/)) add(part, ['shell.html']);
  for (const m of shell.matchAll(/(?:aria-label|title|placeholder|alt)="([^"]+)"/g)) add(m[1], ['shell.html']);
  const extra = [...seg].filter(([v]) => !seen.has(v)).map(([v, f]) => ({ v, f }));
  return [...vis, ...extra];
}
test('dictionary entries all carry spanish and english', () => {
  const keys = Object.keys(dict);
  assert.ok(keys.length > 2000, 'dictionary too small: ' + keys.length);
  for (const k of keys) {
    assert.ok(Array.isArray(dict[k]) && dict[k].length === 2, 'entry shape: ' + k);
    assert.equal(typeof dict[k][0], 'string', 'es missing: ' + k);
    assert.equal(typeof dict[k][1], 'string', 'en missing: ' + k);
    assert.ok(dict[k][0].length && dict[k][1].length, 'empty translation: ' + k);
  }
});
test('no visible portuguese string leaks without translation', () => {
  const missing = collect().filter(x => !(x.v in dict));
  assert.deepEqual(missing.map(x => x.v + '  [' + x.f.join(',') + ']'), []);
});
test('translator switches language and interpolates fragments', () => {
  globalThis.localStorage = { _v: {}, getItem(k) { return this._v[k] || null; }, setItem(k, v) { this._v[k] = v; } };
  delete require.cache[require.resolve('./i18n.js')];
  require('./i18n.js');
  const I = globalThis.OrbitI18n;
  I.setLang('pt');
  assert.equal(I.t('Voltar à nave'), 'Voltar à nave');
  I.setLang('en');
  assert.equal(I.t('Voltar à nave'), dict['Voltar à nave'][1]);
  assert.notEqual(I.t('Voltar à nave'), 'Voltar à nave');
  I.setLang('es');
  assert.equal(I.t('Voltar à nave'), dict['Voltar à nave'][0]);
  assert.equal(globalThis.localStorage.getItem('orbita-lang'), 'es');
  I.setLang('pt');
});

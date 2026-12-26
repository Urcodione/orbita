/* ÓRBITA i18n — português é o texto-fonte; espanhol e inglês traduzem na camada de apresentação.
   Glossário: Lumes→Lumes/Lumes · umbilical→umbilical/umbilical · Coro do Limiar→Coro del Umbral/Choir of the Threshold
   Íris→Íris/Iris · Aurora/Andorinha/Náia mantidos (Náia→Naia em EN) · entreposto→puesto comercial/outpost
   dobra→salto warp/warp · viveiro de bordo→vivero de a bordo/onboard nursery · casco→casco/hull · depósito→bodega/cargo hold.
   O dicionário (i18n-dict.js) mapeia cada string-fonte em PT para [es, en]. Regras de jogo não mudam;
   o save não guarda idioma (preferência separada), então save antigo restaura sem migração. */
(function (root) {
  'use strict';
  var KEY = 'orbita-lang';
  var LANGS = ['pt', 'es', 'en'];
  function detect() {
    try {
      var saved = root.localStorage && root.localStorage.getItem(KEY);
      if (LANGS.indexOf(saved) >= 0) return saved;
    } catch (e) {}
    var nav = (root.navigator && (root.navigator.language || '')) || '';
    nav = nav.toLowerCase();
    if (nav.indexOf('pt') === 0) return 'pt';
    if (nav.indexOf('es') === 0) return 'es';
    return 'en';
  }
  var lang = detect();
  var dict = root.OrbitI18nDict || {};
  var phrases = null; // [pt, es, en] ordenadas por tamanho, para interpolação
  function buildPhrases() {
    phrases = [];
    for (var k in dict) {
      var v = dict[k];
      if (k.length >= 3 && /[A-Za-zÀ-ÿ]/.test(k) && v && (v[0] !== k || v[1] !== k)) phrases.push([k, v[0], v[1]]);
    }
    phrases.sort(function (a, b) { return b[0].length - a[0].length; });
  }
  var cache = Object.create(null);
  function isWord(ch) { return !!ch && /[A-Za-zÀ-ÿ0-9]/.test(ch); }
  function translate(text) {
    if (lang === 'pt' || typeof text !== 'string' || !/[A-Za-zÀ-ÿ]/.test(text)) return text;
    var hit = cache[lang + '\u0000' + text];
    if (hit !== undefined) return hit;
    var idx = lang === 'es' ? 0 : 1;
    var out = null;
    var exact = dict[text];
    if (exact) out = exact[idx];
    if (out === null) {
      var m = text.match(/^(\s*)([\s\S]*?)(\s*)$/);
      var core = m[2];
      var e2 = dict[core];
      if (e2) out = m[1] + e2[idx] + m[3];
      else {
        if (!phrases) buildPhrases();
        out = text;
        for (var i = 0; i < phrases.length; i++) {
          var p = phrases[i][0];
          if (p.length > out.length) continue;
          var at = out.indexOf(p);
          while (at >= 0) {
            var before = at > 0 ? out[at - 1] : '';
            var after = at + p.length < out.length ? out[at + p.length] : '';
            var bounded = !(isWord(before) && isWord(p[0])) && !(isWord(after) && isWord(p[p.length - 1]));
            if (bounded) {
              out = out.slice(0, at) + phrases[i][idx + 1] + out.slice(at + p.length);
              at = out.indexOf(p, at + phrases[i][idx + 1].length);
            } else at = out.indexOf(p, at + 1);
          }
        }
      }
    }
    cache[lang + '\u0000' + text] = out;
    return out;
  }
  // --- DOM: guarda o original de cada nó/atributo para trocar de idioma sem recarregar ---
  var originals = typeof WeakMap !== 'undefined' ? new WeakMap() : null;
  var ATTRS = ['aria-label', 'title', 'placeholder', 'alt'];
  function remember(obj, slot, current, translated) {
    if (!originals) return current;
    var rec = originals.get(obj) || {};
    if (!rec[slot] || (rec[slot].last !== current && rec[slot].orig !== current)) rec[slot] = { orig: current, last: translated };
    else rec[slot].last = translated;
    originals.set(obj, rec);
    return rec[slot].orig;
  }
  function applyText(node) {
    var cur = node.nodeValue;
    if (!cur || !/[A-Za-zÀ-ÿ]/.test(cur)) return;
    var orig = remember(node, 't', cur, null);
    var next = translate(orig);
    remember(node, 't', orig, next);
    if (next !== cur) node.nodeValue = next;
  }
  function applyAttrs(el) {
    for (var i = 0; i < ATTRS.length; i++) {
      var a = ATTRS[i];
      if (!el.getAttribute) continue;
      var cur = el.getAttribute(a);
      if (!cur || !/[A-Za-zÀ-ÿ]/.test(cur)) continue;
      var orig = remember(el, a, cur, null);
      var next = translate(orig);
      remember(el, a, orig, next);
      if (next !== cur) el.setAttribute(a, next);
    }
  }
  function applyTree(node) {
    if (!node || typeof document === 'undefined') return;
    if (node.nodeType === 3) { applyText(node); return; }
    if (node.nodeType !== 1 && node.nodeType !== 9 && node.nodeType !== 11) return;
    if (node.nodeType === 1) applyAttrs(node);
    var walker = document.createTreeWalker(node, 5 /* SHOW_ELEMENT|SHOW_TEXT */);
    var n;
    while ((n = walker.nextNode())) {
      if (n.nodeType === 3) applyText(n); else applyAttrs(n);
    }
  }
  var observer = null;
  function observe() {
    if (typeof document === 'undefined' || typeof MutationObserver === 'undefined' || observer) return;
    var target = document.getElementById('orbit-game') || document.body;
    if (!target) return;
    observer = new MutationObserver(function (muts) {
      for (var i = 0; i < muts.length; i++) {
        var m = muts[i];
        if (m.type === 'characterData') applyText(m.target);
        else if (m.type === 'attributes') applyAttrs(m.target);
        else for (var j = 0; j < m.addedNodes.length; j++) applyTree(m.addedNodes[j]);
      }
    });
    observer.observe(target, { childList: true, subtree: true, characterData: true, attributes: true, attributeFilter: ATTRS });
  }
  // --- Canvas: legendas desenhadas passam pelo mesmo tradutor ---
  function patchCanvas() {
    if (typeof CanvasRenderingContext2D === 'undefined') return;
    var proto = CanvasRenderingContext2D.prototype;
    if (proto.__orbitaI18n) return;
    proto.__orbitaI18n = true;
    ['fillText', 'strokeText', 'measureText'].forEach(function (name) {
      var orig = proto[name];
      if (!orig) return;
      proto[name] = function (text) {
        var args = Array.prototype.slice.call(arguments);
        if (typeof text === 'string') args[0] = translate(text);
        return orig.apply(this, args);
      };
    });
  }
  function syncChrome() {
    if (typeof document === 'undefined') return;
    var tag = lang === 'pt' ? 'pt-BR' : lang;
    if (document.documentElement) document.documentElement.lang = tag;
    var game = document.getElementById('orbit-game');
    if (game) game.setAttribute('lang', tag);
    var titles = { pt: 'Órbita — Fronteiras desconhecidas', es: 'Órbita — Fronteras desconocidas', en: 'Órbita — Unknown Frontiers' };
    document.title = titles[lang];
    var buttons = document.querySelectorAll('[data-lang-choice]');
    for (var i = 0; i < buttons.length; i++) {
      var on = buttons[i].getAttribute('data-lang-choice') === lang;
      buttons[i].setAttribute('aria-pressed', on ? 'true' : 'false');
      if (buttons[i].classList) buttons[i].classList.toggle('is-active', on);
    }
  }
  function setLang(next) {
    if (LANGS.indexOf(next) < 0) return lang;
    lang = next;
    try { root.localStorage && root.localStorage.setItem(KEY, lang); } catch (e) {}
    if (typeof document !== 'undefined') {
      applyTree(document.getElementById('orbit-game') || document.body);
      syncChrome();
      if (document.dispatchEvent && typeof CustomEvent !== 'undefined') {
        document.dispatchEvent(new CustomEvent('orbita-lang', { detail: { lang: lang } }));
      }
    }
    return lang;
  }
  function init() {
    patchCanvas();
    if (typeof document === 'undefined') return;
    var start = function () {
      applyTree(document.getElementById('orbit-game') || document.body);
      syncChrome();
      observe();
    };
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start);
    else start();
    document.addEventListener('click', function (ev) {
      var el = ev.target && ev.target.closest ? ev.target.closest('[data-lang-choice]') : null;
      if (el) setLang(el.getAttribute('data-lang-choice'));
    });
  }
  root.OrbitI18n = {
    get lang() { return lang; },
    langs: LANGS.slice(),
    detect: detect,
    setLang: setLang,
    t: translate,
    applyTree: applyTree,
    dict: dict
  };
  init();
})(typeof window !== 'undefined' ? window : globalThis);

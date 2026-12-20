// 介面語言（localStorage ds_lang）。目前有 zh-TW（原文）與 zh-CN（繁→簡逐字轉換）；en、ja 待做。
// zh-CN 不改任何原始字串：監看 DOM（文字、title、placeholder、aria-label、document.title）、包 canvas 的 fillText／strokeText／measureText
// 與 alert／confirm／prompt，畫上去之前才轉。所以規則引擎（core/）的事件、戰報、提案與伺服器傳來的訊息也一起轉，
// 連線時兩位玩家各自用自己的語言。輸入框的內容（玩家打的字）不轉。
import { T2S } from './zhcn.js';
export const LANGS = { 'zh-TW': '繁體中文', 'zh-CN': '简体中文' };
const KEY = 'ds_lang';
/** 目前語言：先看 ds_lang；沒設過就看瀏覽器（簡體中文地區用 zh-CN，其餘先用繁中，英日文做好後再加） */
export const LANG = (() => {
  try { const p = localStorage.getItem(KEY); if (LANGS[p]) return p; const l = String(navigator.languages?.[0] || navigator.language || '').toLowerCase(); if (l.startsWith('zh') && /cn|sg|my|hans/.test(l)) return 'zh-CN'; } catch { /* 用預設 */ }
  return 'zh-TW';
})();
export function setLang(l) { if (!LANGS[l] || l === LANG) return; try { localStorage.setItem(KEY, l); } catch { /* 無痕模式 */ } location.reload(); }

const map = new Map(); for (let i = 0; i < T2S.length; i += 2) map.set(T2S[i], T2S[i + 1]);
const CJK = /[㐀-鿿豈-﫿]/;
/** 繁→簡（zh-TW 時原樣回傳） */
export function tr(s) {
  if (LANG !== 'zh-CN' || typeof s !== 'string' || !CJK.test(s)) return s;
  let o = ''; for (const c of s) o += map.get(c) || c; return o;
}

if (LANG === 'zh-CN') {
  document.documentElement.lang = 'zh-Hans';
  const ATTR = ['title', 'placeholder', 'aria-label', 'alt'];
  const skip = n => { const p = n.parentNode; return !p || p.nodeName === 'SCRIPT' || p.nodeName === 'STYLE' || p.nodeName === 'TEXTAREA' || !!p.closest?.('[translate=no]'); }; // translate="no"：語言名稱等保留原字
  const text = n => { if (skip(n)) return; const v = n.nodeValue, t = tr(v); if (t !== v) n.nodeValue = t; };
  const attrs = e => { for (const a of ATTR) { const v = e.getAttribute(a); if (v) { const t = tr(v); if (t !== v) e.setAttribute(a, t); } } if (e.nodeName === 'INPUT' && /^(button|submit|reset)$/i.test(e.type) && e.value) { const t = tr(e.value); if (t !== e.value) e.value = t; } };
  const walk = root => {
    if (root.nodeType === 3) return text(root);
    if (root.nodeType !== 1 && root.nodeType !== 9 && root.nodeType !== 11) return;
    if (root.nodeType === 1) attrs(root);
    const w = document.createTreeWalker(root, 5); // 元素＋文字
    for (let n = w.nextNode(); n; n = w.nextNode()) n.nodeType === 3 ? text(n) : attrs(n);
  };
  const doc = () => { const t = tr(document.title); if (t !== document.title) document.title = t; };
  new MutationObserver(list => {
    for (const m of list) {
      if (m.type === 'characterData') text(m.target);
      else if (m.type === 'attributes') attrs(m.target);
      else for (const n of m.addedNodes) walk(n);
    }
    doc();
  }).observe(document.documentElement, { subtree: true, childList: true, characterData: true, attributes: true, attributeFilter: ATTR });
  walk(document.documentElement); doc();
  const P = CanvasRenderingContext2D.prototype;
  for (const k of ['fillText', 'strokeText', 'measureText']) { const f = P[k]; P[k] = function (s, ...a) { return f.call(this, typeof s === 'string' ? tr(s) : s, ...a); }; }
  for (const k of ['alert', 'confirm', 'prompt']) { const f = window[k]; if (f) window[k] = (s, ...a) => f.call(window, tr(String(s ?? '')), ...a); }
}

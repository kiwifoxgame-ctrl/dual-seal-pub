// 介面語言（localStorage ds_lang）：zh-TW（原文）、zh-CN（繁→簡逐字轉換）、en、ja（字典 public/js/ui/lang/<en|ja>.js）。
// 不改任何原始字串：監看 DOM（文字、title、placeholder、aria-label、alt、document.title）、包 canvas 的 fillText／strokeText／measureText
// 與 alert／confirm／prompt，畫上去之前才轉。所以規則引擎（core/）的事件、戰報、提案與伺服器傳來的訊息也一起轉，
// 連線時兩位玩家各自用自己的語言。輸入框的內容（玩家打的字）不轉；要保留原字的元素加 translate="no"。
// en／ja：字典鍵由 tools/i18n_extract.mjs 從原始碼抽出（樣板 ${…} → {0}{1}…）。查法：整句 → 含 {n} 的樣式（抓到的部分遞迴翻）→ 依標點拆開逐段翻 → 名詞最長比對。
// 翻不出來的記在 window.__i18nMiss（測試用）。
import { T2S } from './zhcn.js';
export const LANGS = { 'zh-TW': '繁體中文', 'zh-CN': '简体中文', en: 'English', ja: '日本語' };
export const HTML_LANG = { 'zh-TW': 'zh-Hant', 'zh-CN': 'zh-Hans', en: 'en', ja: 'ja' };
const KEY = 'ds_lang';
/** 目前語言：先看 ds_lang；沒設過就看瀏覽器（簡體地區 zh-CN、其他中文 zh-TW、日文 ja、其餘 en；自動化測試沒設時用繁中） */
export const LANG = (() => {
  try {
    const p = localStorage.getItem(KEY); if (LANGS[p]) return p; if (navigator.webdriver) return 'zh-TW';
    const l = String(navigator.languages?.[0] || navigator.language || '').toLowerCase();
    if (l.startsWith('zh')) return /cn|sg|my|hans/.test(l) ? 'zh-CN' : 'zh-TW'; if (l.startsWith('ja')) return 'ja'; if (l) return 'en';
  } catch { /* 用預設 */ }
  return 'zh-TW';
})();
export function setLang(l) { if (!LANGS[l] || l === LANG) return; try { localStorage.setItem(KEY, l); } catch { /* 無痕模式 */ } location.reload(); }

const CJK = /[㐀-鿿豈-﫿]/;
const t2s = new Map(); if (LANG === 'zh-CN') for (let i = 0; i < T2S.length; i += 2) t2s.set(T2S[i], T2S[i + 1]);
const DICT = LANG === 'en' || LANG === 'ja' ? (await import(`./lang/${LANG}.js`)).default : null;
const EN = LANG === 'en';

// ── en／ja 字典翻譯 ──
const exact = new Map(), pats = [], words = new Map(); let wmax = 1;
const miss = typeof window !== 'undefined' ? (window.__i18nMiss = new Set()) : new Set();
if (DICT) {
  const esc = s => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  for (const [k, v] of Object.entries(DICT)) {
    if (!/\{\d+\}/.test(k)) { exact.set(k, v); if (k.length <= 8 && !/[\s，。、：；！？]/.test(k)) { words.set(k, v); wmax = Math.max(wmax, k.length); } continue; }
    const idx = [], P = k.split(/(\{\d+\})/); const src = '^' + P.map((p, i) => { const m = p.match(/^\{(\d+)\}$/); if (m) { idx.push(+m[1]); return i === P.length - 2 && !P[i + 1] ? '([\\s\\S]*?)' : '([\\s\\S]+?)'; } return esc(p); }).join('') + '$'; // 結尾的 {n} 可以是空的
    const lit = k.replace(/\{\d+\}/g, '').length; if (!lit) continue; // 整句只有 {n} 的不當樣式
    pats.push({ re: new RegExp(src), P: P.filter(Boolean), v, lit });
  }
  pats.sort((a, b) => b.lit - a.lit);
}
const PUNC = EN ? { '、': ', ', '，': ', ', '。': '. ', '；': '; ', '：': ': ', '！': '! ', '？': '? ', '「': '"', '」': '"', '『': '"', '』': '"', '（': ' (', '）': ') ', '・': ' · ', '／': ' / ', '　': ' ' }
  : { '，': '、' };
const SEP = /([、，。；：！？「」『』（）・／\n　])/;
const tidy = s => EN ? s.replace(/ {2,}/g, ' ').replace(/ ([,.;:!?)])/g, '$1').replace(/\( /g, '(') : s;
/** 整句查表或樣式比對（不拆）；查不到回 null。樣式用回溯比對：每個 {n} 抓到的內容要能完整翻出來，相鄰的 {0}{1} 也試遍切點 */
const EDGE = /^[、，。；：！？・]|[、，；：・]$/;
function fill(P, n, pi, si, depth, cap) {
  if (pi === P.length) return si === n.length ? cap : null;
  const t = P[pi], ph = t.match(/^\{(\d+)\}$/);
  if (!ph) return n.startsWith(t, si) ? fill(P, n, pi + 1, si + t.length, depth, cap) : null;
  const next = P[pi + 1], last = pi === P.length - 1;
  for (let e = last ? n.length : si + 1; e <= n.length; e++) {
    if (next && !/^\{/.test(next) && !n.startsWith(next, e)) continue;
    const c = n.slice(si, e); if (EDGE.test(c.trim())) continue; // 抓到標點邊緣的不算（標點留給外層拆）
    const [r, o] = tx(c, depth + 1); if (!o) continue;
    const res = fill(P, n, pi + 1, e, depth, { ...cap, [ph[1]]: r }); if (res) return res;
  }
  return null;
}
function whole(n, depth) {
  const hit = exact.get(n); if (hit !== undefined) return hit;
  if (depth < 5) for (const p of pats) {
    if (!p.re.test(n)) continue;
    const cap = fill(p.P, n, 0, 0, depth, {});
    if (cap) return p.v.replace(/\{(\d+)\}/g, (_, d) => cap[d] ?? '');
  }
  return null;
}
/** 名詞最長比對（城名＋數字之類的組合） */
function wordsOf(n) {
  const out = []; let ok = true, buf = '';
  for (let i = 0; i < n.length;) {
    let k = Math.min(wmax, n.length - i), w; for (; k > 0; k--) if ((w = words.get(n.substr(i, k))) !== undefined) break;
    if (k > 0) { if (buf) out.push(buf), buf = ''; out.push(w); i += k; }
    else { if (CJK.test(n[i])) ok = false; buf += n[i]; i++; }
  }
  if (buf) out.push(buf);
  return [out.map(s => EN ? s.trim() : s).filter(Boolean).join(EN ? ' ' : ''), ok];
}
/** 回傳 [譯文, 是否完整翻完]：整句 → 依標點拆成片段，從左邊起找最長的「可整段翻」連續片段 → 名詞比對 */
function tx(core, depth = 0) {
  if (!CJK.test(core)) return [core, true];
  const n = core.replace(/\s+/g, ' ').trim();
  const w = whole(n, depth); if (w !== null) return [w, true];
  const T = n.split(SEP).filter(t => t !== '');
  if (T.length < 2 || depth > 6) return wordsOf(n);
  let out = '', ok = true;
  for (let i = 0; i < T.length;) {
    let j = T.length, r = null;
    for (; j > i + 1 || (j === i + 1 && !SEP.test(T[i])); j--) { if (j - i === T.length) continue; const c = T.slice(i, j).join('').trim(); if (c.length > 240 || !CJK.test(c)) continue; if ((r = whole(c, depth + 1)) !== null) break; }
    if (r !== null && j > i) { out += r; i = j; continue; }
    const t = T[i++];
    if (SEP.test(t)) { out += PUNC[t] ?? t; continue; }
    const [x, o] = CJK.test(t) ? wordsOf(t.trim()) : [t, true]; ok = ok && o; out += x;
  }
  return [tidy(EN ? out.replace(/([.!?;,])(?=[A-Z])/g, '$1 ') : out).trim(), ok]; // 拼起來的句子補空格（「…realms.About」）
}
const cache = new Map(), outs = new Set(DICT ? Object.values(DICT).map(v => v.trim()) : []);
function dict(s) {
  let r = cache.get(s); if (r !== undefined) return r;
  if (outs.has(s.trim()) || !EN && s.trim().length === 1 && !exact.has(s.trim())) return s; // 單一漢字（地圖上將領的姓）日文照用 // 已經是譯文（日文也有漢字，DOM 監看會再送進來一次）
  const m = s.match(/^(\s*)([\s\S]*?)(\s*)$/); const [t, ok] = tx(m[2]);
  if (!ok) miss.add(m[2]);
  r = m[1] + (EN ? t.replace(/(\d+(?:\.\d+)?)\s*萬/g, (_, x) => +(x * 10).toFixed(1) + 'k') : t) + m[3]; if (cache.size > 5000) cache.clear(); cache.set(s, r); cache.set(r, r); outs.add(r.trim()); return r;
}

/** 依目前語言翻譯（zh-TW 原樣回傳） */
export function tr(s) {
  if (LANG === 'zh-TW' || typeof s !== 'string' || !CJK.test(s)) return s;
  if (LANG === 'zh-CN') { let o = ''; for (const c of s) o += t2s.get(c) || c; return o; }
  return dict(s);
}

/** 立刻翻譯一個 DOM 子樹（不等 MutationObserver；量版面前呼叫，例如選單的 fitMenu） */
export let trDom = () => {};
if (LANG !== 'zh-TW' && typeof document !== 'undefined') {
  document.documentElement.lang = HTML_LANG[LANG]; document.documentElement.classList.add('lang-' + LANG);
  const ATTR = ['title', 'placeholder', 'aria-label', 'alt'];
  const skip = n => { const p = n.parentNode; return !p || p.nodeName === 'SCRIPT' || p.nodeName === 'STYLE' || p.nodeName === 'TEXTAREA' || !!p.closest?.('[translate=no]'); };
  // English：中文原文緊貼 <b> 等行內元素，譯文要補空格（「two people:<b>Chancellor</b>in charge」）
  const gap = (n, t) => { const a = n.previousSibling, b = n.nextSibling; if (a?.nodeType === 1 && !/^(BR|DIV|P|H\d|LI|UL|TABLE|TR|IMG|INPUT|BUTTON|SVG)$/.test(a.nodeName) && /^[A-Za-z0-9("]/.test(t)) t = ' ' + t; if (b?.nodeType === 1 && !/^(BR|DIV|P|H\d|LI|UL|TABLE|TR|IMG|INPUT|BUTTON|SVG)$/.test(b.nodeName) && /[A-Za-z0-9,.;:)"]$/.test(t)) t += ' '; return t; };
  const text = n => { if (skip(n)) return; const v = n.nodeValue; let t = tr(v); if (EN && t !== v) t = gap(n, t); if (t !== v) n.nodeValue = t; };
  const attrs = e => { if (e.closest?.('[translate=no]')) return; for (const a of ATTR) { const v = e.getAttribute(a); if (v) { const t = tr(v); if (t !== v) e.setAttribute(a, t); } } if (e.nodeName === 'INPUT' && /^(button|submit|reset)$/i.test(e.type) && e.value) { const t = tr(e.value); if (t !== e.value) e.value = t; } };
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
  walk(document.documentElement); doc(); trDom = walk;
  const P = CanvasRenderingContext2D.prototype;
  for (const k of ['fillText', 'strokeText', 'measureText']) { const f = P[k]; P[k] = function (s, ...a) { return f.call(this, typeof s === 'string' ? tr(s) : s, ...a); }; }
  for (const k of ['alert', 'confirm', 'prompt']) { const f = window[k]; if (f) window[k] = (s, ...a) => f.call(window, tr(String(s ?? '')), ...a); }
}

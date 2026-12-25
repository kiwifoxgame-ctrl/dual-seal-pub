// 史官論贊（第 31 版）：結局卡上依這一局的經過，給相國、大將軍各一字諡號，再寫幾句評語。純展示，只看 view，不改規則。
// 諡法出自《逸周書・諡法解》。每個字一條 { k, h, t, on(x) }（k＝諡號錄的紀錄鍵，h＝諡號錄裡寫的「怎樣的一局會得到」，改 on 要一起改）（諡號那個字取 t 裡「」內的第一個字，見 han()）：由上往下第一個符合的就用；最後一條是預設。加字要補英日譯文（i18n_extract --check 會擋）。
// x＝facts(v)：win 勝局、end 結局鍵、n 季數、lim 劇本期限（季）、m 最終民心、lo 民心最低、su 猜忌、hi 猜忌最高、b 戰數、w 勝數、cap 攻取城池、lost 失去的城、vas 臣服國、st 合印次數、au 專斷次數、he 在任群英、wk 完成大工
import { SCENARIOS } from '../core/data.js';
import { mergeDeeds } from './deedstore.js';
export const facts = v => { const s = v.stats || {}, h = v.history || [], a = v.autoCount || {}, m = Math.round(v.morale ?? v.over?.morale ?? 0), H = v.heroes; return { win: !FAIL.includes(v.over?.ending), end: v.over?.ending, n: (v.turn || 0) + 1, lim: SCENARIOS[v.scenario]?.limit || 80, m, lo: Math.min(m, ...h.map(x => x.morale)), su: v.suspicion || 0, hi: Math.max(v.suspicion || 0, ...h.map(x => x.susp || 0)), b: s.battles || 0, w: s.wins || 0, cap: s.captured || 0, lost: s.lost || 0, vas: s.vassals || 0, st: s.stamps || 0, au: (a.chancellor || 0) + (a.general || 0), he: H ? H.chancellor.length + H.general.length : 0, wk: v.works?.done?.length || 0 }; };
const FAIL = ['capital', 'revolt', 'suspicion', 'time'];
export const WEN = [
  { k: 'you', h: '君臣猜忌滿百，國事敗於內鬥。', t: '相國諡「幽」——壅遏不通曰幽。', on: x => x.end === 'suspicion' },
  { k: 'ling', h: '民心盡失，舉國叛離。', t: '相國諡「靈」——亂而不損曰靈。', on: x => x.end === 'revolt' },
  { k: 'ai', h: '都城陷落，或天命時限已盡。', t: '相國諡「哀」——恭仁短折曰哀。', on: x => !x.win },
  { k: 'ren', h: '一統天下，最終民心八成以上，且從未低於五成。', t: '相國諡「仁」——蓄義豐功曰仁。', on: x => x.m >= 80 && x.lo >= 50 },
  { k: 'de', h: '一統天下，並使兩國以上稱臣。', t: '相國諡「德」——綏柔士民曰德。', on: x => x.vas >= 2 },
  { k: 'mu', h: '一統天下，合印十次以上且從不專斷。', t: '相國諡「穆」——布德執義曰穆。', on: x => x.st >= 10 && !x.au },
  { k: 'wen', h: '一統天下，而未得以上諸諡。', t: '相國諡「文」——經緯天地曰文。', on: () => true },
];
export const WU = [
  { k: 'min', h: '國亡於都城陷落、民變或猜忌。', t: '大將軍諡「愍」——在國遭憂曰愍。', on: x => !x.win && x.end !== 'time' },
  { k: 'xiang', h: '天命時限已盡；或一統天下而歷六戰以上、勝不及六成。', t: '大將軍諡「襄」——甲冑有勞曰襄。', on: x => !x.win || (x.b >= 6 && x.w < x.b * 0.6) },
  // 第 34 版（反饋 #179）：AI 對 AI 模擬裡一統的局至少十餘戰、多半攻下八城，原本的「不過兩戰＝靖」「攻取四城＝桓」「以上皆非＝莊」幾乎拿不到 → 改看失城與用時。分布用 node test/shistat.mjs 看
  { k: 'jing', h: '一統天下，全程未失一城。', t: '大將軍諡「靖」——柔德安眾曰靖。', on: x => !x.lost },
  { k: 'wu', h: '一統天下，六勝以上且勝率八成。', t: '大將軍諡「武」——克定禍亂曰武。', on: x => x.w >= 6 && x.w >= x.b * 0.8 },
  { k: 'huan', h: '一統天下，所用時日不到天命時限的四成。', t: '大將軍諡「桓」——辟土服遠曰桓。', on: x => x.n <= x.lim * 0.4 },
  { k: 'zhuang', h: '一統天下，其間曾失五城以上。', t: '大將軍諡「莊」——勝敵志強曰莊。', on: x => x.lost >= 5 },
  { k: 'lie', h: '一統天下，而未得以上諸諡。', t: '大將軍諡「烈」——有功安民曰烈。', on: () => true },
];
// 評語：依序挑符合的，最多三句（同一組 g 只取一句）
export const LINES = [
  { g: 'war', t: '未動幾兵而功成，可謂善之善者。', on: x => x.win && x.b <= 1 },
  { g: 'war', t: '臨陣鮮有敗績，敵國聞風而懼。', on: x => x.b >= 5 && x.w >= x.b * 0.8 },
  { g: 'war', t: '屢戰屢挫，而其志不稍沮。', on: x => x.b >= 5 && x.w < x.b * 0.5 },
  { g: 'seal', t: '終其一世，雙璽未嘗獨用，事無大小皆合印而行。', on: x => x.st >= 8 && !x.au },
  { g: 'seal', t: '二人數度專斷而行，朝野為之側目。', on: x => x.au >= 4 },
  { g: 'susp', t: '君臣之間猜忌已深，識者憂之。', on: x => x.su >= 60 },
  { g: 'susp', t: '將相相得，終始無一句閒言。', on: x => x.su <= 10 && x.hi <= 30 && x.au <= 1 && x.n >= 8 }, // 中途猜忌高過、或專斷兩次以上就不寫這句（反饋 #169：和「數度專斷」矛盾）
  { g: 'folk', t: '其間民心一度離散，幾至不可收拾。', on: x => x.lo <= 30 },
  { g: 'folk', t: '百姓始終安之，未嘗有怨。', on: x => x.lo >= 60 && x.n >= 8 },
  { g: 'pace', t: '天下之定，遠在眾人所料之前，成功之速，史所罕見。', on: x => x.win && x.n <= x.lim * 0.5 },
  { g: 'pace', t: '積年累歲之功，一城一地而得之。', on: x => x.win && x.n >= x.lim * 0.85 },
  { g: 'hero', t: '門下多士，天下英才樂為之用。', on: x => x.he >= 3 },
  { g: 'work', t: '興大工以利後世，鄉人至今稱之。', on: x => x.wk >= 1 },
];
const LAST = { win: '後世並稱二公，以為將相之極則。', fail: '後之覽者，當以此為鑑。' };
/** 回傳 { wen, wu, lines }：wen／wu 是上面兩表的一條，lines 是評語（一到四句，最後一句是總結） */
export function verdict(v) {
  const x = facts(v), seen = new Set(), lines = [];
  for (const L of LINES) { if (lines.length >= 3) break; if (!seen.has(L.g) && L.on(x)) { seen.add(L.g); lines.push(L.t); } }
  lines.push(x.win ? LAST.win : LAST.fail);
  return { wen: WEN.find(k => k.on(x)), wu: WU.find(k => k.on(x)), lines };
}
export const han = k => k.t[k.t.indexOf('「') + 1];
const esc = s => String(s ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
/** 結局卡用的 HTML。兩枚諡號大字保留漢字（translate="no"），說明與評語照常翻譯 */
export function verdictHTML(v, fresh = []) {
  if (!v?.over || !v.stats) return ''; const r = verdict(v), nw = k => (fresh.includes(k.k) ? ' new' : '');
  return `<section class="verdict"><h3>史官論贊</h3><div class="shi"><span class="wen${nw(r.wen)}" translate="no" aria-hidden="true">${han(r.wen)}</span><span class="wu${nw(r.wu)}" translate="no" aria-hidden="true">${han(r.wu)}</span></div>${fresh.length ? '<p class="shinew">新得諡號，已收入諡號錄</p>' : ''}<p class="shit"><span>${esc(r.wen.t)}</span><span>${esc(r.wu.t)}</span></p><p class="shil">${r.lines.map(t => `<span>${esc(t)}</span>`).join('')}</p></section>`;
}

// ── 諡號錄（第 32 版）：得過的諡號收成一冊。紀錄借放 ds_deeds.done['shi_<k>']（第一次得到的時間），和見聞錄一樣隨信箱帳號合併備份；功業件數不受影響。教學局不記。
const KEY = 'ds_deeds', load = () => { try { return mergeDeeds(JSON.parse(localStorage.getItem(KEY)), null); } catch { return mergeDeeds(null, null); } };
export const SHI_TOTAL = WEN.length + WU.length;
export const shiCount = (o = load()) => [...WEN, ...WU].filter(k => o.done['shi_' + k.k]).length;
/** 結局時記下這一局的兩個諡號；回傳第一次得到的鍵（k）。touch：有新紀錄時通知雲端備份 */
export function shiMark(v, touch) {
  if (!v?.over || !v.stats || v.scenario === 'tutorial') return []; const r = verdict(v), o = load(), fresh = [];
  for (const k of [r.wen, r.wu]) if (!o.done['shi_' + k.k]) { o.done['shi_' + k.k] = Date.now(); fresh.push(k.k); }
  if (fresh.length) { try { localStorage.setItem(KEY, JSON.stringify(o)); touch?.(); } catch { return []; } }
  return fresh;
}
let tab = 'wen';
export const setShiTab = t => { if (t === 'wen' || t === 'wu') tab = t; };
const row = (k, o, g) => { const at = o.done['shi_' + k.k];
  return `<li class="deed ${at ? 'on' : ''}"><i class="dseal ${g === 'wen' ? 'civil' : 'war'}" translate="no" aria-hidden="true">${at ? han(k) : '？'}</i><span><b>${at ? esc(k.t) : '？？？'}</b><small>${esc(k.h)}</small></span><small class="dst">${at ? `<span translate="no">${new Date(at).toLocaleDateString(document.documentElement.lang || 'zh-TW')}</span>` : '未得'}</small></li>`; };
/** 主選單「功業錄 → 諡號錄」頁 */
export function shiHTML(back) {
  const o = load(), G = { wen: ['相國', WEN], wu: ['大將軍', WU] };
  return `<h2>諡號錄</h2><p class="drank"><b>諡號 ${shiCount(o)}／${SHI_TOTAL}</b><small>每打完一局，史官替相國、大將軍各擬一字諡號；得過的字都收在這裡</small><small class="shiord">同時合乎數條時，取排在前面的那一條</small></p>
<div class="seg dtabs">${Object.entries(G).map(([g, [n, l]]) => `<button class="slip ${g === tab ? 'on' : ''}" data-m="shitab" data-v="${g}">${n}<small>${l.filter(k => o.done['shi_' + k.k]).length}／${l.length}</small></button>`).join('')}</div>
<ul class="deeds shi">${G[tab][1].map(k => row(k, o, tab)).join('')}</ul><div class="row">${back}</div>`;
}

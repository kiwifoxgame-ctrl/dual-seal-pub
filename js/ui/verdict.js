// 史官論贊（第 31 版）：結局卡上依這一局的經過，給相國、大將軍各一字諡號，再寫幾句評語。純展示，只看 view，不改規則。
// 諡法出自《逸周書・諡法解》。每個字一條 { t, on(x) }（諡號那個字取 t 裡「」內的第一個字，見 han()）：由上往下第一個符合的就用；最後一條是預設。加字要補英日譯文（i18n_extract --check 會擋）。
// x＝facts(v)：win 勝局、end 結局鍵、n 季數、lim 劇本期限（季）、m 最終民心、lo 民心最低、su 猜忌、b 戰數、w 勝數、cap 攻取城池、vas 臣服國、st 合印次數、au 專斷次數、he 在任群英、wk 完成大工
import { SCENARIOS } from '../core/data.js';
export const facts = v => { const s = v.stats || {}, h = v.history || [], a = v.autoCount || {}, m = Math.round(v.morale ?? v.over?.morale ?? 0), H = v.heroes; return { win: !FAIL.includes(v.over?.ending), end: v.over?.ending, n: (v.turn || 0) + 1, lim: SCENARIOS[v.scenario]?.limit || 80, m, lo: Math.min(m, ...h.map(x => x.morale)), su: v.suspicion || 0, b: s.battles || 0, w: s.wins || 0, cap: s.captured || 0, vas: s.vassals || 0, st: s.stamps || 0, au: (a.chancellor || 0) + (a.general || 0), he: H ? H.chancellor.length + H.general.length : 0, wk: v.works?.done?.length || 0 }; };
const FAIL = ['capital', 'revolt', 'suspicion', 'time'];
export const WEN = [
  { t: '相國諡「幽」——壅遏不通曰幽。', on: x => x.end === 'suspicion' },
  { t: '相國諡「靈」——亂而不損曰靈。', on: x => x.end === 'revolt' },
  { t: '相國諡「哀」——恭仁短折曰哀。', on: x => !x.win },
  { t: '相國諡「仁」——蓄義豐功曰仁。', on: x => x.m >= 80 && x.lo >= 50 },
  { t: '相國諡「德」——綏柔士民曰德。', on: x => x.vas >= 2 },
  { t: '相國諡「穆」——布德執義曰穆。', on: x => x.st >= 10 && !x.au },
  { t: '相國諡「文」——經緯天地曰文。', on: () => true },
];
export const WU = [
  { t: '大將軍諡「愍」——在國遭憂曰愍。', on: x => !x.win && x.end !== 'time' },
  { t: '大將軍諡「襄」——甲冑有勞曰襄。', on: x => !x.win || (x.b >= 6 && x.w < x.b * 0.6) },
  { t: '大將軍諡「靖」——柔德安眾曰靖。', on: x => x.b <= 2 },
  { t: '大將軍諡「武」——克定禍亂曰武。', on: x => x.w >= 6 && x.w >= x.b * 0.8 },
  { t: '大將軍諡「烈」——有功安民曰烈。', on: x => x.cap >= 8 },
  { t: '大將軍諡「桓」——辟土服遠曰桓。', on: x => x.cap >= 4 },
  { t: '大將軍諡「莊」——勝敵志強曰莊。', on: () => true },
];
// 評語：依序挑符合的，最多三句（同一組 g 只取一句）
export const LINES = [
  { g: 'war', t: '未動幾兵而功成，可謂善之善者。', on: x => x.win && x.b <= 1 },
  { g: 'war', t: '臨陣鮮有敗績，敵國聞風而懼。', on: x => x.b >= 5 && x.w >= x.b * 0.8 },
  { g: 'war', t: '屢戰屢挫，而其志不稍沮。', on: x => x.b >= 5 && x.w < x.b * 0.5 },
  { g: 'seal', t: '終其一世，雙璽未嘗獨用，事無大小皆合印而行。', on: x => x.st >= 8 && !x.au },
  { g: 'seal', t: '二人數度專斷而行，朝野為之側目。', on: x => x.au >= 4 },
  { g: 'susp', t: '君臣之間猜忌已深，識者憂之。', on: x => x.su >= 60 },
  { g: 'susp', t: '將相相得，終始無一句閒言。', on: x => x.su <= 10 && x.n >= 8 },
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
export function verdictHTML(v) {
  if (!v?.over || !v.stats) return ''; const r = verdict(v);
  return `<section class="verdict"><h3>史官論贊</h3><div class="shi"><span class="wen" translate="no" aria-hidden="true">${han(r.wen)}</span><span class="wu" translate="no" aria-hidden="true">${han(r.wu)}</span></div><p class="shit"><span>${esc(r.wen.t)}</span><span>${esc(r.wu.t)}</span></p><p class="shil">${r.lines.map(t => `<span>${esc(t)}</span>`).join('')}</p></section>`;
}

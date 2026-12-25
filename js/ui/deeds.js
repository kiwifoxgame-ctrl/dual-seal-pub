// 功業錄：跨局累積的成就與名銜。只看畫面資料（view），不改規則、沒有數值獎勵；同屏、單人、連線都算，教學不算。
// 紀錄存 localStorage ds_deeds = { done: { id: 時間 }, best: { id: 單局最佳 } }；綁了信箱會跟存檔一起備份（account.js 逐項合併）。
import { ENDINGS } from '../core/data.js';
import { mergeDeeds } from './deedstore.js';
import { xmasGift } from './xmas.js';
export const GROUPS = { rule: '共治', civil: '內政', war: '征伐', realm: '天下', craft: '經世' };
const won = v => !!v.over && !ENDINGS[v.over.ending]?.fail, bit = c => (c ? 1 : 0);
// m：印章用名稱的第幾個字；val(v, x)：目前的進度；goal：達成門檻（省略＝1）。u：進度的單位換算（顯示時除以 u）
export const DEEDS = {
  seal1: { g: 'rule', m: 1, name: '初合雙璽', desc: '雙璽合印一次', val: v => v.stats.stamps },
  seal20: { g: 'rule', m: 0, name: '同心同德', desc: '一局之內雙璽合印 20 次', goal: 20, val: v => v.stats.stamps },
  trust: { g: 'rule', m: 3, name: '肝膽相照', desc: '第 12 季以後，猜忌降到 0', val: v => bit(v.turn >= 11 && v.suspicion <= 0) },
  union: { g: 'rule', m: 3, name: '兩姓之好', desc: '相府與將府聯姻', val: v => bit(v.family?.union) },
  noforce: { g: 'rule', m: 3, name: '不假專斷', desc: '兩人都沒用過專斷權而一統天下', val: v => bit(won(v) && !v.autoCount.chancellor && !v.autoCount.general) },
  gold: { g: 'civil', m: 1, name: '府庫充盈', desc: '國庫存金 500', goal: 500, val: v => v.gold },
  heart: { g: 'civil', m: 1, name: '民心所歸', desc: '第 5 季以後，全國民心達 80%', goal: 80, val: v => (v.turn >= 4 ? Math.floor(v.morale) : 0) },
  people: { g: 'civil', m: 0, name: '生聚教訓', desc: '我國人口達 150 萬', goal: 1500, u: 10, val: v => v.pop },
  works: { g: 'civil', m: 1, name: '雙工並峙', desc: '一局之內落成兩座大工', goal: 2, val: v => v.works?.done.length || 0 },
  heroes: { g: 'civil', m: 1, name: '群賢畢至', desc: '四位群英同時在任', goal: 4, val: v => (v.heroes ? v.heroes.chancellor.length + v.heroes.general.length : 0) },
  win1: { g: 'war', m: 3, name: '首戰告捷', desc: '打贏一場戰鬥', val: v => v.stats.wins },
  win20: { g: 'war', m: 1, name: '百戰之師', desc: '一局之內打贏 20 場', goal: 20, val: v => v.stats.wins },
  lead: { g: 'war', m: 0, name: '親冒矢石', desc: '親征得勝一場', val: v => bit(v.battle?.done && v.battle.result === 'win') },
  land: { g: 'war', m: 1, name: '開疆拓土', desc: '一局之內攻取 10 座城', goal: 10, val: v => v.stats.captured },
  host: { g: 'war', m: 1, name: '帶甲十萬', desc: '全軍兵力達 10 萬', goal: 100, u: 10, val: v => Math.floor(v.troops) },
  vassal: { g: 'realm', m: 3, name: '奉表稱臣', desc: '使一國臣服', val: v => v.stats.vassals },
  unify: { g: 'realm', m: 3, name: '天下一統', desc: '以任一結局一統天下', val: v => bit(won(v)) },
  hard: { g: 'realm', m: 0, name: '逆天改命', desc: '在困難難度一統天下', val: v => bit(won(v) && v.difficulty === 'hard') },
  grand: { g: 'realm', m: 2, name: '萬里山河', desc: '在「大局」劇本一統天下', val: v => bit(won(v) && v.scenario === 'grand') },
  ends: { g: 'realm', m: 1, name: '青史四卷', desc: '看過四種一統結局', goal: 4, val: (v, x) => new Set([...x.ends, ...(won(v) ? [v.over.ending] : [])]).size },
  // 第五卷「經世」（第 35 版）：變法、政令、助耕、火攻、盟約——後來幾版加的系統各一件
  reform: { g: 'craft', m: 0, name: '變法圖強', desc: '廢承天舊法，推行一項變法', val: v => bit(v.reform && v.reform !== 'jiufa') },
  edicts: { g: 'craft', m: 0, name: '令出必行', desc: '兩道政令同時施行滿一季', goal: 2, val: (v, x) => x.was.edicts || 0 },
  farm: { g: 'craft', m: 1, name: '兵農合一', desc: '派軍隊助耕，使駐地糧產增加', val: (v, x) => x.was.farm || 0 },
  fire: { g: 'craft', m: 0, name: '火燒堅城', desc: '以「火攻」之計攻破一座城', val: v => bit(v.log.some(l => l.text.includes('城中火起'))) },
  allies: { g: 'craft', m: 1, name: '合縱連橫', desc: '同時與兩國締結盟約', goal: 2, val: v => Object.values(v.nations || {}).filter(n => n.status === 'ally').length },
  // 時令限定：不計入名銜的件數
  xmas: { g: 'fest', m: 0, name: '雪夜同慶', desc: '聖誕活動期間，收下雪夜狐仙的賀禮', val: v => bit(v.log.some(l => l.text.startsWith('雪夜狐仙送禮'))) },
  xlantern: { g: 'fest', m: 2, name: '燈市同遊', desc: '聖誕活動期間，在雪夜燈市與民同樂或燈下犒軍', val: v => bit(v.log.some(l => l.text.startsWith('雪夜燈市'))) },
  xwin: { g: 'fest', m: 2, name: '雪夜凱歌', desc: '聖誕活動期間，一統天下', val: v => bit(won(v) && xmasGift()) },
};
const seal = d => `<i class="dseal ${d.g}" translate="no" aria-hidden="true">${d.name[d.m]}</i>`; // 印章：取名稱裡的一個字（m＝第幾字），各語言都保留漢字
const MAIN = Object.keys(DEEDS).filter(k => GROUPS[DEEDS[k].g]);
export const TOTAL = MAIN.length;
const FEST = Object.keys(DEEDS).filter(k => DEEDS[k].g === 'fest');
const RANKS = [[0, '初入朝堂'], [3, '名聞朝野'], [7, '社稷之臣'], [12, '國之柱石'], [17, '名垂青史'], [20, '千古流芳'], [TOTAL, '彪炳千秋']];
const KEY = 'ds_deeds', read = k => { try { return JSON.parse(localStorage.getItem(k)); } catch { return null; } };
const load = () => mergeDeeds(read(KEY), null), ends = () => { const e = read('ds_ends'); return Array.isArray(e) ? e.filter(k => ENDINGS[k] && !ENDINGS[k].fail) : []; };
const goal = d => d.goal || 1;
// 「令出必行」「兵農合一」要真的施行過一季才算（反饋 #189：下令後馬上取消也達成）：記住每一季最後看到的樣子，換季後才拿上一季的來判定
let hold = null;
function held(v) {
  const cur = { edicts: v.edicts?.length || 0, farm: bit(v.turn % 4 !== 3 && Object.values(v.armies || {}).some(a => a.owner === 'jing' && a.farm > 0)) }, id = v.scenario + v.difficulty;
  if (!hold || hold.id !== id || v.turn < hold.turn || v.turn > hold.turn + 1) hold = { id, turn: v.turn, cur, was: {} }; else if (v.turn > hold.turn) hold = { id, turn: v.turn, cur, was: hold.cur }; else hold.cur = cur;
  return hold.was;
}
export const deedCount = (o = load()) => MAIN.filter(k => o.done[k]).length;
export const rankName = n => RANKS.filter(r => n >= r[0]).at(-1)[1];

/** 對照目前畫面資料，記下進度與新達成的功業；回傳新達成的 id。touch：有變動時通知雲端備份 */
export function checkDeeds(v, touch, only) {
  if (!v || v.scenario === 'tutorial') return [];
  const o = load(), x = { ends: ends(), was: held(v) }, fresh = []; let dirty = false;
  for (const k of only || Object.keys(DEEDS)) {
    if (o.done[k]) continue; const d = DEEDS[k], n = Math.min(goal(d), d.val(v, x) || 0);
    if (n > (o.best[k] || 0)) { o.best[k] = n; dirty = true; }
    if (n >= goal(d)) { o.done[k] = Date.now(); delete o.best[k]; fresh.push(k); dirty = true; }
  }
  if (dirty) { try { localStorage.setItem(KEY, JSON.stringify(o)); touch?.(); } catch { /* 空間不足：下次再記 */ } }
  return fresh;
}
export const deedToast = k => `${seal(DEEDS[k])}<span><small>功業達成</small><b>${DEEDS[k].name}</b><small>${DEEDS[k].desc}</small></span>`;

let tab = 'rule';
export const setDeedTab = t => { if (GROUPS[t]) tab = t; };
const row = (k, o) => {
  const d = DEEDS[k], at = o.done[k], G = goal(d), b = o.best[k] || (k === 'ends' ? ends().length : 0), u = d.u || 1;
  return `<li class="deed ${at ? 'on' : ''}">${seal(d)}<span><b>${d.name}</b><small>${d.desc}</small>${!at && G > 1 ? `<em class="dbar"><i style="width:${Math.min(100, b / G * 100)}%"></i></em>` : ''}</span><small class="dst">${at ? new Date(at).toLocaleDateString(document.documentElement.lang || 'zh-TW') : G > 1 ? d.u ? `${Math.floor(b / u)}／${G / u} 萬` : `${b}／${G}` : '未達成'}</small></li>`;
};
export function deedsHTML(back) {
  const o = load(), n = deedCount(o), next = RANKS.find(r => r[0] > n), of = g => MAIN.filter(k => DEEDS[k].g === g);
  return `<h2>功業錄</h2><p class="drank"><b>${rankName(n)}</b><span>${n}／${TOTAL}</span>${next ? `<small>再 ${next[0] - n} 件升為「${next[1]}」</small>` : ''}</p>
<div class="seg dtabs">${Object.entries(GROUPS).map(([g, t]) => `<button class="slip ${g === tab ? 'on' : ''}" data-m="deedtab" data-v="${g}">${t}<small>${of(g).filter(k => o.done[k]).length}／${of(g).length}</small></button>`).join('')}</div>
<ul class="deeds">${of(tab).map(k => row(k, o)).join('')}</ul><h3>時令限定<em class="dim">　不計入名銜</em></h3><ul class="deeds">${FEST.map(k => row(k, o)).join('')}</ul><div class="row">${back}</div>`;
}

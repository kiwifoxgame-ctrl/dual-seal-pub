// 大工：舉國興建的大型工程。雙璽合印開工（同時一座、一局至多兩座），相國撥錢糧、大將軍發軍助役，同一季兩人都出力則進度加倍
const ME = 'jing', clamp = (v, a = 0, b = 100) => Math.max(a, Math.min(b, v)), sum = a => Object.values(a.units).reduce((x, y) => x + y, 0);
export const WORKS = {
  canal: { name: '千里漕渠', mark: '渠', scene: 'water', desc: '糧道風險與途中損耗減半，全國商稅 +5%', done: '千帆競渡，南糧北運，自此朝發夕至。' },
  wall: { name: '萬里長垣', mark: '垣', scene: 'mountain', desc: '我國城池城防 +20%', done: '烽燧相望，胡馬不敢南窺。' },
  academy: { name: '靖國太學', mark: '學', scene: 'plain', desc: '各城歸心每季 +1，猜忌每季多降 0.5', done: '弦歌不輟，四方士子負笈而來。' },
  altar: { name: '九霄祭天台', mark: '壇', scene: 'snow', desc: '威望每季 +0.5，列國臣服之勢 +5', done: '燔柴告天，萬邦來賀。' },
};
export const COST = 40, NEED = 6, MAX = 2, FUND = { gold: 20, food: 15 }, CREW = 5, TIRE = 8; // 開工費、所需進度、一局上限、相國每次撥付、助役最少兵力、士氣代價
export const works = s => (s.works ||= { done: [], cur: null, n: 0 });
export const workIs = (s, k) => !!s.works && s.works.done.includes(k);
export const workReady = (s, k) => typeof k === 'string' && Object.hasOwn(WORKS, k) && s.scenario !== 'tutorial' && !s.works?.cur && (s.works?.done.length || 0) < MAX && !workIs(s, k) && s.gold >= COST;
export function startWork(s, k, h) { s.gold -= COST; works(s).cur = { k, p: 0, fund: -1, labor: -1 }; h.log(`大工開建：${WORKS[k].name}！相國撥錢糧、大將軍發軍助役。`, 'both', 'good'); }
// 這支軍隊能不能助役（介面與規則共用）
export const crewOk = a => sum(a) >= CREW && a.morale >= 30 && !a.order && !a.siegeOf;
function push(s, c, r, h) {
  c.p++; c[r] = s.turn; if (c.fund !== c.labor) return;
  c.p++; s.suspicion = clamp(s.suspicion - 1); h.log(`相國與大將軍同心督工，${WORKS[c.k].name}進度加倍。（猜忌 −1）`, 'both', 'good');
}
export const ACTIONS = {
  fund(s, a, role, h) {
    const c = s.works?.cur; if (role !== 'chancellor') return `此事歸${h.role('chancellor')}掌管`; if (!c) return '眼下沒有大工'; if (c.p >= NEED) return '工程已足，季末落成'; if (c.fund === s.turn) return '本季已撥過錢糧';
    if (s.gold < FUND.gold) return `國庫金錢不足（需 ${FUND.gold}）`; if (s.food < FUND.food) return `國庫糧草不足（需 ${FUND.food}）`;
    s.gold -= FUND.gold; s.food -= FUND.food; push(s, c, 'fund', h);
  },
  labor(s, a, role, h) {
    const c = s.works?.cur; if (role !== 'general') return `此事歸${h.role('general')}掌管`; if (!c) return '眼下沒有大工'; if (c.p >= NEED) return '工程已足，季末落成'; if (c.labor === s.turn) return '本季已發過軍伕';
    const x = typeof a.army === 'string' && Object.hasOwn(s.armies, a.army) ? s.armies[a.army] : null; if (!x || x.owner !== ME) return '無此軍';
    if (!crewOk(x) || !h.core(x)) return '助役之軍須駐在歸心之城、沒有軍令、兵力 0.5 萬以上、士氣 30 以上';
    x.morale = clamp(x.morale - TIRE); x.labor = s.turn; push(s, c, 'labor', h);
  },
};
/** 每季結算：落成、已完成大工的加成 */
export function workSeason(s, h) {
  const W = s.works; if (!W) return;
  if (workIs(s, 'academy')) s.suspicion = clamp(s.suspicion - 0.5); if (workIs(s, 'altar')) s.prestige = clamp(s.prestige + 0.5);
  if (W.cur && W.cur.p >= NEED) { const k = W.cur.k; W.done.push(k); W.cur = null; W.n++; s.prestige = clamp(s.prestige + 5); h.log(`${WORKS[k].name}落成！${WORKS[k].done}（威望 +5）`, 'both', 'good'); }
}
export function worksView(s) {
  if (s.scenario === 'tutorial') return null; const W = s.works || { done: [], cur: null, n: 0 }, c = W.cur;
  return { done: [...W.done], n: W.n, cur: c && { k: c.k, p: Math.min(NEED, c.p), fund: c.fund === s.turn, labor: c.labor === s.turn } };
}

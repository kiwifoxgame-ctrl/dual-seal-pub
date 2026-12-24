// 規則引擎：狀態為純 JSON，可存檔、可在伺服器或瀏覽器執行
import * as D from './data.js';
import { total, sumUnits, armyPower, cityDefense, autoResolve, surround } from './combat.js';
import { EVENTS, canPay } from './events.js';
import { heroes, heroIs, heroPay, heroLoss, ACTIONS as HERO, heroSeason } from './heroes.js';
import { fam, spouseIs, guardian, guardYield, ACTIONS as FAMILY, familySeason, unionReady, union } from './family.js';
import { workIs, workReady, startWork, WORKS, workSeason, ACTIONS as WORK } from './works.js';
import { planNations, nationEconomy } from './ai.js';
import { createBattle, stepBattle, battleAct } from './tactics.js';

const homeOf = D.homeOf;
const { CITY, ADJ, NATIONS, TAX, BUILD, EDICTS, REFORMS, POLICY, UNITS, other, ROLE } = D;
const clamp = (v, a = 0, b = 100) => Math.max(a, Math.min(b, v));
export const ME = 'jing';
export function rnd(s) {
  s.rng = (s.rng + 0x6D2B79F5) | 0;
  let t = Math.imul(s.rng ^ (s.rng >>> 15), 1 | s.rng);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}
export const season = s => s.turn % 4;
export const eraName = s => D.ERAS[Math.floor(s.turn / 8) % D.ERAS.length];
export const dateText = s => `${eraName(s)}${s.turn % 8 < 4 ? '元' : '二'}年・${D.SEASONS[season(s)]}`;
export const mine = s => Object.values(s.cities).filter(c => c.owner === ME);
export const armiesOf = (s, o) => Object.values(s.armies).filter(a => a.owner === o);
export const armiesAt = (s, city, o = ME) => Object.values(s.armies).filter(a => a.at === city && a.owner === o && !a.siegeOf);
export const alive = (s, n) => Object.values(s.cities).some(c => c.owner === n);
export const atWar = s => Object.keys(s.nations).filter(n => s.nations[n].status === 'war' && alive(s, n));
export const cityMorale = c => (c.warm + c.calm + c.loyal) / 3;
export function nationMorale(s) { let p = 0, m = 0; for (const c of mine(s)) { p += c.pop; m += c.pop * cityMorale(c); } return p ? m / p : 0; }
export const troops = (s, o = ME) => armiesOf(s, o).reduce((t, a) => t + total(a), 0);
export const population = s => mine(s).reduce((t, c) => t + c.pop, 0);
export const quotaMax = s => Math.floor((s.quota + (s.mobilized > 0 ? 6 : 0)) / 100 * (population(s) + troops(s)));
export const friendly = (s, o) => o === ME || ['ally', 'vassal'].includes(s.nations[o]?.status);
export const capitalOf = (n, s) => D.CITIES.find(c => homeOf(s, c.id) === n && c.capital).id;
export function log(s, text, aud = 'both', kind = '') { s.log.push({ t: s.turn, text, aud, kind }); if (s.log.length > 260) s.log.splice(0, 60); }
const N_ = n => (n === 'man' ? '獠部' : NATIONS[n].name + '國');

// ───────── 建立新局 ─────────
export function newGame({ scenario = 'standard', difficulty = 'normal', timed = false, start = null, xmas = false, seed = Date.now() & 0x7fffffff } = {}) {
  if (!Object.hasOwn(D.SCENARIOS, scenario)) scenario = 'standard';
  if (!Object.hasOwn(D.DIFFICULTY, difficulty)) difficulty = 'normal';
  const S = D.SCENARIOS[scenario];
  const s = {
    v: 1, rng: seed | 0, scenario, difficulty, timed: !!timed, turn: 0, phase: 'council', gold: 120, food: 130, prestige: 20, suspicion: 10,
    tax: 'normal', quota: 10, mobilized: 0, edicts: [], reform: 'jiufa', reformCd: 0, discipline: 'normal', capital: 'yongning', amnestyCd: 0,
    cities: {}, armies: {}, nations: {}, nextId: 1, ready: { chancellor: false, general: false }, autocracy: { chancellor: 2, general: 2 }, autoCount: { chancellor: 0, general: 0 },
    proposals: [], events: [], spoils: [], memos: [], captives: [], scouts: {}, convoys: [], routes: {}, envoys: 2, log: [], queue: [], battle: null, over: null, unified: false, lastEvents: {},
    stats: { battles: 0, wins: 0, captured: 0, vassals: 0, lost: 0, stamps: 0 }, history: [],
  };
  fam(s); heroes(s); if (xmas && scenario !== 'tutorial') s.xmas = 1;   // 聖誕活動期間開局：第二季送一次「雪夜狐仙」賀禮（events.js xmas）
  if (scenario !== 'tutorial' && typeof start === 'string' && start !== ME && S.nations.includes(start)) { s.swap = start; s.capital = capitalOf(ME, s); const lack = Math.max(0, 460 - D.CITIES.filter(c => c.nation === start).reduce((a, c) => a + c.pop, 0)) * 0.5; s.gold += Math.round(lack); s.food += Math.round(lack); } // 自選國都位置
  for (const d of D.CITIES) {
    if (!S.nations.includes(d.nation)) continue;
    const p = homeOf(s, d.id) === ME;
    s.cities[d.id] = {
      id: d.id, owner: homeOf(s, d.id), pop: d.pop, pop0: d.pop, wall: d.wall, farm: p ? 1 : 2, water: 0, market: p ? (d.capital ? 2 : 1) : 2, town: 0, crop: 'grain', grain: Math.round(d.pop * 0.35), order: 60,
      warm: 62, calm: 60, loyal: 66, occupied: false, pacify: false, bandits: false, revolt: 0, harvest: 1, exempt: 0, calmLock: 0, siege: null, built: 0,
    };
  }
  if (!s.swap) { s.cities.pinggao.bandits = true; s.cities.pinggao.order = 22; }
  for (const n of S.nations) if (n !== ME) s.nations[n] = { id: n, status: 'peace', rel: NATIONS[n].rel, truce: 0, trade: false, tradeDep: 0, embargo: 0, feud: [], style: NATIONS[n].style, fallen: false, warSince: 0, sown: 0 };
  const fort = s.swap ? (D.CITIES.find(c => homeOf(s, c.id) === ME && !c.capital && ADJ[c.id].some(e => S.nations.includes(CITY[e.to].nation) && homeOf(s, e.to) !== ME)) || D.CITIES.find(c => homeOf(s, c.id) === ME && !c.capital)).id : 'yanhui';
  makeArmy(s, ME, s.capital, { inf: 10, arc: 4, cav: 3 }, { name: '陸景行', skill: 3, train: 1 });
  makeArmy(s, ME, fort, { inf: 6, arc: 4 }, { name: '秦霜', skill: 2, train: 1 });
  const foe = D.DIFFICULTY[difficulty].foe * (scenario === 'tutorial' ? 0.9 : 1.15), dens = { man: 0.085, shuo: 0.1, yao: 0.1, lan: 0.075, yan: 0.085, cang: 0.075, xuan: 0.095, ling: 0.085, xi: 0.075 };
  for (const n in s.nations) {
    const cs = D.CITIES.filter(c => homeOf(s, c.id) === n), T = cs.reduce((a, c) => a + c.pop, 0) * dens[n] * foe;
    const pre = NATIONS[n].prefer, sum = Object.values(pre).reduce((a, b) => a + b, 0);
    const comp = t => { const u = {}; for (const k in pre) { const v = Math.round(t * pre[k] / sum); if (v) u[k] = v; } return u; };
    makeArmy(s, n, capitalOf(n, s), comp(T * 0.4), { skill: 3, train: 1 });
    const border = cs.filter(c => !c.capital && ADJ[c.id].some(e => homeOf(s, e.to) !== n)).slice(0, 3);
    for (const b of border) makeArmy(s, n, b.id, comp(T * 0.6 / border.length), { train: 1 });
  }
  log(s, '先王崩逝，遺詔曰：「雙璽合印，方為國令。」文璽付相國，武璽付大將軍。');
  startCouncil(s, true);
  return s;
}
export function makeArmy(s, owner, at, units, { name, skill, train = 0, morale = 70 } = {}) {
  const used = new Set(Object.values(s.armies).map(a => a.name)), free = D.GENERALS.filter(g => !used.has(g));
  const id = 'a' + s.nextId++;
  const a = {
    id, owner, at, units: { ...units }, morale, train, food: 0, skill: skill || 1 + Math.floor(rnd(s) * 3),
    name: name || (owner === ME ? free[Math.floor(rnd(s) * free.length)] || '無名校尉' : NATIONS[owner].name + '將'),
    order: null, siegeOf: null, stance: 'garrison', personal: false, strat: 'none', auto: true, hungry: 0, away: 0,
  };
  a.food = total(a); s.armies[id] = a;
  return a;
}
function tidy(s, a) {
  for (const k in a.units) { if (a.units[k] < 0.5) delete a.units[k]; else a.units[k] = Math.round(a.units[k] * 10) / 10; }
  if (total(a) >= 0.5) return true;
  delete s.armies[a.id];
  s.convoys = s.convoys.filter(c => c.army !== a.id);
  if (a.siegeOf && s.cities[a.siegeOf] && !Object.values(s.armies).some(x => x.siegeOf === a.siegeOf)) s.cities[a.siegeOf].siege = null;
  return false;
}
export function lose(s, a, f) { for (const k in a.units) a.units[k] *= 1 - f; return tidy(s, a); }

// ───────── 產出 ─────────
// 第 26 版：軍令「助耕」——駐在歸心之城的軍隊下田幫農，本城糧產依兵力／人口提高，至多 +15%（新附、被圍之城不算）
const farming = (s, a) => a.stance === 'farm' && !a.order && season(s) !== 3 && farmHelp(s, s.cities[a.at]) > 0;
export function farmHelp(s, c) { if (c.occupied || c.siege || c.revolt) return 0; const t = armiesAt(s, c.id).reduce((x, a) => x + (a.stance === 'farm' && !a.order ? total(a) : 0), 0); return Math.min(0.15, 1.5 * t / Math.max(1, c.pop)); }
export function cityYield(s, c, se = season(s)) {
  const T = D.TERRAIN[CITY[c.id].terrain], r = s.reform, has = e => s.edicts.includes(e), eat = c.pop * 0.1;
  if (c.revolt) return { food: 0, levy: 0, tax: 0, trade: 0, eat };
  let f = c.pop * 0.66 * T.food * (1 + 0.18 * c.farm + 0.1 * c.water) * (c.crop === 'silk' ? 0.5 : 1) * c.harvest;
  f *= (has('quannong') ? 1.15 : 1) * (has('jinjiu') ? 1.08 : 1) * (r === 'juntian' ? 1.12 : r === 'zhongshang' ? 0.9 : 1) * (c.order < 30 ? 0.85 : 1) * (c.occupied ? 0.7 : 1);
  f *= [0.08, 0.2, 0.72, 0][se] * D.DIFFICULTY[s.difficulty].inc * (1 + farmHelp(s, c));
  const tm = c.exempt > 0 ? 0 : TAX[s.tax].mul * (r === 'juntian' ? 0.9 : 1), of = 0.55 + c.order / 200;
  const guard = armiesAt(s, c.id).length ? 1.15 : 1; // 將軍專屬「護境」：駐軍之城商路收益增加
  const trade = (5 * c.market + (c.crop === 'silk' ? c.pop * 0.05 : 0)) * of * guard * (c.bandits ? 0.5 : 1) * (has('junshu') ? 1.25 : 1) * (r === 'zhongshang' ? 1.45 : r === 'chaju' ? 0.9 : 1) * (c.occupied ? 0.5 : 1);
  const gm = guardYield(s, c.id), cj = gm * (spouseIs(s, 'chijia') ? 1.08 : 1); f *= gm * (heroIs(s, 'guan') ? 1.1 : 1); // 子嗣監管、伴侶持家、群英
  return { food: f, levy: f * Math.min(0.6, 0.32 * tm), tax: c.pop * 0.055 * tm * of * (c.occupied ? 0.5 : 1) * cj * (workIs(s, 'canal') ? 1.05 : 1), trade: trade * cj * (heroIs(s, 'tao') ? 1.15 : 1) * (workIs(s, 'canal') ? 1.05 : 1), eat };
}
export const tradeIncome = (s, n) => (['lan', 'cang', 'xi'].includes(n) ? 14 : 8) * (s.nations[n].status === 'ally' ? 1.4 : 1);
export function forecast(s) {
  let goldIn = 0, foodIn = 0;
  for (const c of mine(s)) { const y = cityYield(s, c); goldIn += y.tax + y.trade; foodIn += y.levy; }
  for (const n in s.nations) {
    const N = s.nations[n]; if (!alive(s, n)) continue;
    if (N.trade) goldIn += tradeIncome(s, n);
    if (N.status === 'vassal') { goldIn += 10; foodIn += 8; }
  }
  const T = troops(s); let goldOut = T * 0.25, foodOut = T * 0.5;
  for (const e of s.edicts) goldOut += EDICTS[e].cost; goldOut += heroPay(s);
  goldOut += mine(s).filter(c => c.pacify).length * 6;
  if (s.reform === 'tuntian') foodOut -= armiesOf(s, ME).filter(a => !a.siegeOf).reduce((t, a) => t + total(a) * 0.35, 0);
  return { goldIn, goldOut, foodIn, foodOut };
}
// 第 27 版（反饋 #80 #99）：頂端「每季」預估＝國庫實際會增減多少。金另計練兵費；糧改算「國庫要撥給各軍多少」（補滿隨軍糧、已排的運糧），不只是口糧
export function outlook(s) {
  const f = forecast(s); let gold = 0, food = s.convoys.reduce((t, c) => t + (s.armies[c.army] ? c.amount : 0), 0); const sent = new Set(s.convoys.map(c => c.army));
  for (const a of armiesOf(s, ME)) {
    const T = total(a), c = s.cities[a.at]; let eat = T * 0.5; if (s.reform === 'tuntian' && !a.siegeOf) eat -= T * 0.35;
    if (a.stance === 'train' && !a.siegeOf && c.owner === ME) gold += Math.round(T * 0.2);
    if (inCore(s, a) && !a.order) food += Math.max(0, T * 1.2 + eat - a.food);
    else if (a.auto && !sent.has(a.id) && a.food < eat + T * 0.5) food += Math.ceil((eat + T * 0.6 - a.food) * 1.1);
  }
  let over = 0; for (const c of mine(s)) { const y = cityYield(s, c), g = c.grain + y.food - y.levy - y.eat, cap = c.pop * 0.6; if (g > cap) over += (g - cap) * 0.5; } // 城倉裝滿後溢出的一半進國庫（economy 同一條；秋收最明顯，反饋 #159）
  return { goldIn: f.goldIn, goldOut: f.goldOut + gold, foodIn: f.foodIn + over, foodOut: food, train: gold };
}

// ───────── 糧道 ─────────
export function pathFind(s, from, to, cost) { // Dijkstra；cost = Infinity 表示不可通行
  const dist = { [from]: 0 }, prev = {}, q = new Set([from]);
  while (q.size) {
    let u = null; for (const k of q) if (u === null || dist[k] < dist[u]) u = k;
    q.delete(u); if (u === to) break;
    for (const e of ADJ[u]) {
      if (!s.cities[e.to]) continue;
      const d = dist[u] + cost(e.to, e);
      if (isFinite(d) && d < (dist[e.to] ?? Infinity)) { dist[e.to] = d; prev[e.to] = u; q.add(e.to); }
    }
  }
  if (dist[to] === undefined) return null;
  const p = [to]; while (p[0] !== from) p.unshift(prev[p[0]]);
  return p;
}
export function nodeRisk(s, id) {
  const c = s.cities[id]; if (!c) return 1;
  if (armiesAt(s, id).length) return 0;
  if (ADJ[id].some(e => armiesAt(s, e.to).some(a => a.stance === 'escort'))) return 0;
  let r = (c.bandits ? 0.25 : 0) + (c.revolt ? 0.4 : 0) + (c.siege ? 0.8 : 0);
  if (c.owner === ME && ADJ[id].some(e => { const o = s.cities[e.to]?.owner; return s.nations[o]?.status === 'war' && armiesAt(s, e.to, o).length; })) r += 0.15;
  return Math.min(0.9, r);
}
export function supplyRoute(s, armyId, mode = 'safe') {
  const a = s.armies[armyId]; if (!a) return null;
  const path = pathFind(s, s.capital, a.at, id => (friendly(s, s.cities[id].owner) || id === a.at ? 1 + (mode === 'safe' ? nodeRisk(s, id) * 12 : 0) : Infinity));
  if (!path) return null;
  const safe = path.slice(1).reduce((p, id) => p * (1 - nodeRisk(s, id)), 1);
  const k = workIs(s, 'canal') ? 0.5 : 1; // 大工・千里漕渠
  return { path, risk: (1 - safe) * k, loss: Math.min(0.4, (path.length - 1) * (mode === 'fast' ? 0.02 : 0.03)) * k };
}
export const inCore = (s, a) => { const c = s.cities[a.at]; return !a.siegeOf && c.owner === ME && !c.occupied && !c.revolt && !c.siege; };
function ship(s, a, amount, mode) {
  amount = Math.min(amount, Math.max(0, s.food)); if (amount <= 0) return;
  const r = supplyRoute(s, a.id, mode);
  if (!r) { a.morale = clamp(a.morale - 10); log(s, `往${a.name}軍的糧道已斷，糧車無路可行！`, 'both', 'bad'); return; }
  s.food -= amount;
  if (rnd(s) < r.risk) {
    const bad = r.path.slice(1).sort((x, y) => nodeRisk(s, y) - nodeRisk(s, x))[0];
    a.food += amount * 0.25; a.morale = clamp(a.morale - 18);
    log(s, `糧道於${CITY[bad].name}被截！送往${a.name}軍的糧草十失其七，軍心大亂。`, 'both', 'bad');
  } else a.food += amount * (1 - r.loss);
}

// ───────── 外交 ─────────
export const VASSAL_NEED = 90;
export function vassalScore(s, n) {
  const N = s.nations[n]; if (!N || !alive(s, n)) return 0;
  const pr = troops(s) / Math.max(5, troops(s, n)), held = Object.values(s.cities).filter(c => c.owner === n).length / D.CITIES.filter(c => homeOf(s, c.id) === n).length;
  let v = s.prestige * 0.45 + Math.min(38, pr * 15) + N.rel * 0.45 + (1 - Math.min(1, held)) * 45 + (N.fallen ? 25 : 0) + Math.min(10, s.gold / 60);
  v += { raider: 12, turtle: 8, trader: 0, rich: -2, cavalry: -8, empire: -20 }[N.style] + (N.embargo ? 8 : 0) + (workIs(s, 'altar') ? 5 : 0);
  return Math.round(clamp(v, 0, 120));
}
function declareWar(s, n, byUs = true) {
  const N = s.nations[n]; if (!N || N.status === 'war') return;
  if (byUs && ['truce', 'ally', 'vassal'].includes(N.status)) {
    s.prestige = clamp(s.prestige - 15); for (const c of mine(s)) c.loyal = clamp(c.loyal - 6);
    for (const k in s.nations) s.nations[k].rel = clamp(s.nations[k].rel - 10, -100, 100);
    log(s, '背盟之舉，天下側目。', 'both', 'bad');
  }
  N.status = 'war'; N.truce = 0; N.warSince = s.turn; N.rel = clamp(N.rel - 25, -100, 100);
  if (N.trade) { N.trade = false; if (N.tradeDep >= 4) N.embargo = Math.min(8, N.tradeDep); N.tradeDep = 0; }
  log(s, byUs ? `雙璽合印：靖國向${N_(n)}宣戰！` : `${N_(n)}遣使下戰書，兩國開戰！`, 'both', 'war');
  for (const k in s.nations) if (k !== n && s.nations[k].status === 'ally' && rnd(s) < 0.6) { feud(s, k, n, true); log(s, `盟邦${N_(k)}響應，對${N_(n)}出兵。`, 'both', 'good'); }
}
function feud(s, a, b, on) { for (const [x, y] of [[a, b], [b, a]]) { const f = s.nations[x].feud.filter(k => k !== y); if (on) f.push(y); s.nations[x].feud = f; } }
function endSiege(s, a) {
  const id = a.siegeOf; a.siegeOf = null; a.order = null; a.away = 0;
  if (id && s.cities[id] && !Object.values(s.armies).some(x => x.siegeOf === id)) s.cities[id].siege = null;
}
function makePeace(s, n, t) {
  const N = s.nations[n]; N.status = 'truce'; N.truce = t; s.events = s.events.filter(e => !(e.key === 'peace' && e.ctx?.nation === n)); // 已停戰／稱臣：還掛著的求和事件作廢（反饋 #82）
  for (const a of Object.values(s.armies)) {
    if (a.siegeOf && ((a.owner === n && s.cities[a.siegeOf].owner === ME) || (a.owner === ME && s.cities[a.siegeOf].owner === n))) endSiege(s, a);
    else if (a.order && s.cities[a.order.to] && ((a.owner === ME && s.cities[a.order.to].owner === n) || (a.owner === n && s.cities[a.order.to].owner === ME))) a.order = null;
  }
  if (t < 90) log(s, `與${N_(n)}停戰 ${t} 季。`, 'both', 'good');
}
function makeVassal(s, n) {
  const N = s.nations[n]; makePeace(s, n, 99); N.status = 'vassal'; N.trade = true; N.embargo = 0;
  for (const k of [...N.feud]) feud(s, n, k, false);
  s.stats.vassals++; s.prestige = clamp(s.prestige + 8); log(s, `${N_(n)}奉表稱臣！九州又少一分戰火。`, 'both', 'good');
}

// ───────── 國策（雙璽合印）─────────
const nat = (s, a) => (typeof a.nation === 'string' && Object.hasOwn(s.nations, a.nation) && alive(s, a.nation) ? s.nations[a.nation] : null);
const cit = (s, a) => (typeof a.city === 'string' && Object.hasOwn(s.cities, a.city) ? s.cities[a.city] : null);
const LABORED = '此軍本季已發往大工助役，下一季才能調動'; // 反饋 #127
const CAPT = { recruit: '招降', release: '釋還', execute: '處斬' };
export const PROPOSALS = {
  war: { name: a => `向${N_(a.nation)}宣戰`, desc: () => '兩國開戰，方可攻其城池', ok: (s, a) => nat(s, a) && nat(s, a).status !== 'war', fx: (s, a) => declareWar(s, a.nation) },
  peace: {
    name: a => `與${N_(a.nation)}議和`, desc: () => '金 −20；勝勢與威望越高越易成', ok: (s, a) => nat(s, a)?.status === 'war' && s.gold >= 20,
    fx: (s, a) => {
      const N = nat(s, a), sc = s.prestige * 0.4 + N.rel * 0.3 + troops(s) / Math.max(5, troops(s, a.nation)) * 25 + (s.turn - N.warSince) * 4; s.gold -= 20;
      if (sc > 38) makePeace(s, a.nation, 6); else log(s, `${N_(a.nation)}撕毀國書，拒絕議和。（金 −20）`, 'both', 'bad');
    },
  },
  ally: {
    name: a => `與${N_(a.nation)}締結盟約`, desc: () => '互通道路、共擊敵國；通商收益 +40%', ok: (s, a) => { const N = nat(s, a); return N && ['peace', 'truce'].includes(N.status) && N.rel >= 35; },
    fx: (s, a) => { const N = nat(s, a); N.status = 'ally'; N.truce = 0; N.rel = clamp(N.rel + 10); log(s, `與${N_(a.nation)}歃血為盟。`, 'both', 'good'); },
  },
  vassal: {
    name: a => `勸${N_(a.nation)}稱臣`, desc: (s, a) => `威望 −10；臣服之勢 ${vassalScore(s, a.nation)}／${VASSAL_NEED}`, ok: (s, a) => nat(s, a) && nat(s, a).status !== 'vassal' && s.prestige >= 10,
    fx: (s, a) => { const v = vassalScore(s, a.nation); s.prestige = clamp(s.prestige - 10); if (v >= VASSAL_NEED) makeVassal(s, a.nation); else { nat(s, a).rel = clamp(nat(s, a).rel - 8, -100, 100); log(s, `${N_(a.nation)}君臣大怒，逐我使者。（威望 −10）`, 'both', 'bad'); } },
  },
  union: { name: () => '相府、將府聯姻', desc: () => '兩家子嗣結為連理：猜忌 −20、威望 +3（僅一次）', ok: s => unionReady(s), fx: s => union(s, { log: (t, a, k) => log(s, t, a, k) }) },
  work: { name: a => `興建${WORKS[a.key].name}`, desc: (s, a) => `金 −40；${WORKS[a.key].desc}`, ok: (s, a) => workReady(s, a.key), fx: (s, a) => startWork(s, a.key, { log: (t, x, k) => log(s, t, x, k) }) },
  capital: {
    name: a => `遷都${CITY[a.city].name}`, desc: () => '金 −80；糧道改由新都起算', ok: (s, a) => { const c = cit(s, a); return c?.owner === ME && !c.occupied && !c.siege && !c.revolt && a.city !== s.capital && s.gold >= 80; }, // 被圍、暴動之城不可為都（反饋 #129）
    fx: (s, a) => { const c = cit(s, a), o = s.cities[s.capital]; s.gold -= 80; o.loyal = clamp(o.loyal - 12); s.capital = a.city; c.wall = Math.max(3, c.wall); c.loyal = clamp(c.loyal + 12); log(s, `遷都${CITY[a.city].name}，百官車駕綿延十里。`); },
  },
  mobilize: {
    name: () => '全國徵兵令（總動員）', desc: () => '各城抽丁 3%，徵兵上限 +6% 四季；溫飽 −8、歸心 −5', ok: s => !s.mobilized,
    fx: s => {
      s.mobilized = 5; let n = 0; // 當季季末先扣一季，之後四季施政都有加成（反饋 #105）
      for (const c of mine(s)) { c.warm = clamp(c.warm - 8); c.loyal = clamp(c.loyal - 5); if (!c.occupied) { const k = Math.round(c.pop * 0.03); c.pop -= k; n += k; } }
      if (n) { const a = armiesAt(s, s.capital)[0] || makeArmy(s, ME, s.capital, {}); a.units.inf = (a.units.inf || 0) + n; a.train = Math.max(0, a.train - 0.3); a.food += n; }
      log(s, `總動員！${(n / 10).toFixed(1)} 萬壯丁集於都城，四季內徵兵上限 +6%。`, 'both', 'war');
    },
  },
  reform: {
    name: a => `變法：${REFORMS[a.key].name}`, desc: (s, a) => `金 −60，安定 −4；${REFORMS[a.key].desc}`, ok: (s, a) => typeof a.key === 'string' && Object.hasOwn(REFORMS, a.key) && s.reform !== a.key && !s.reformCd && s.gold >= 60,
    fx: (s, a) => { s.gold -= 60; s.reform = a.key; s.reformCd = 8; for (const c of mine(s)) c.calm = clamp(c.calm - 4); log(s, `變法！自今年起行「${REFORMS[a.key].name}」。`); },
  },
  policy: {
    name: a => `處置${CITY[a.city].name}：${POLICY[a.key].name}`, desc: (s, a) => POLICY[a.key].desc,
    ok: (s, a) => { const c = cit(s, a); return typeof a.key === 'string' && Object.hasOwn(POLICY, a.key) && c?.owner === ME && c.occupied && !c.policy && (a.key !== 'huairou' || (s.gold >= 25 && s.food >= 15)); },
    fx: (s, a) => {
      const c = cit(s, a); c.policy = a.key;
      if (a.key === 'huairou') { s.gold -= 25; s.food -= 15; c.loyal = clamp(c.loyal + 22); c.warm = clamp(c.warm + 10); }
      else if (a.key === 'junguan') { c.order = clamp(c.order + 25); c.loyal = clamp(c.loyal + 4); c.calmLock = 2; }
      else { const k = Math.round(c.pop * 0.3); c.pop -= k; s.cities[s.capital].pop += k; c.loyal = clamp(c.loyal - 15); }
      log(s, `${CITY[a.city].name}行「${POLICY[a.key].name}」之策。`);
    },
  },
  captive: {
    name: a => `處置降將${a.who}：${CAPT[a.key]}`, desc: (s, a) => ({ recruit: '能力 4 之將入我軍', release: '威望 +6，該國關係 +15', execute: '敵軍士氣 −12；我國歸心 −3' }[a.key]),
    ok: (s, a) => typeof a.key === 'string' && Object.hasOwn(CAPT, a.key) && s.captives.some(c => c.who === a.who),
    fx: (s, a) => {
      const cp = s.captives.find(c => c.who === a.who); s.captives = s.captives.filter(c => c !== cp);
      if (a.key === 'recruit') { const x = armiesOf(s, ME).sort((p, q) => p.skill - q.skill)[0]; s.prestige = clamp(s.prestige + 2); if (x && x.skill < 4) { x.name = a.who; x.skill = 4; } else { log(s, `降將${a.who}歸順；諸軍皆有良將，暫留朝中聽用。`); return; } } // 反饋 #66
      else if (a.key === 'release') { s.prestige = clamp(s.prestige + 6); if (s.nations[cp.nation]) s.nations[cp.nation].rel = clamp(s.nations[cp.nation].rel + 15, -100, 100); }
      else { for (const x of armiesOf(s, cp.nation)) x.morale = clamp(x.morale - 12, 10); for (const c of mine(s)) c.loyal = clamp(c.loyal - 3); }
      log(s, `降將${a.who}：${CAPT[a.key]}。`);
    },
  },
};
export const proposalDesc = (s, p) => { try { return PROPOSALS[p.type].desc(s, p.args); } catch { return ''; } };
function addProposal(s, type, args, by) {
  const js = JSON.stringify(args); if (s.proposals.some(p => p.type === type && JSON.stringify(p.args) === js)) return '此策已在案上';
  s.proposals.push({ id: 'p' + s.nextId++, t: s.turn, type, args, by, stamps: { chancellor: by === 'chancellor', general: by === 'general' }, veto: {}, name: PROPOSALS[type].name(args) });
  return null;
}

// ───────── 玩家行動：回傳錯誤字串或 null ─────────
const need = (s, g = 0, f = 0) => (s.gold < g ? `國庫金錢不足（需 ${g}）` : s.food < f ? `國庫糧草不足（需 ${f}）` : null);
const num = v => (typeof v === 'number' || typeof v === 'string' ? +v : NaN);
const has = (o, k) => typeof k === 'string' && Object.hasOwn(o, k);
const own = (s, id) => (has(s.cities, id) && s.cities[id].owner === ME ? s.cities[id] : null);
const myArmy = (s, id) => (has(s.armies, id) && s.armies[id].owner === ME ? s.armies[id] : null);
export const buildCost = (c, w) => BUILD[w].cost + c[w] * 15;
export const wallCost = c => 15 + 8 * Math.floor(c.wall);
const GOVERN = {
  chancellor: {
    tax(s, a) { if (!has(TAX, a.v)) return '無此稅制'; s.tax = a.v; },
    quota(s, a) { if (![5, 10, 15, 20].includes(a.v)) return '無效上限'; s.quota = a.v; },
    build(s, a) {
      const c = own(s, a.city); if (!c || !has(BUILD, a.what)) return '無法建設'; if (c.built) return '此城本季已有工程'; if (c.revolt) return '城中暴動，無法動工'; if (c[a.what] >= BUILD[a.what].max) return '已達最高等級';
      const cost = buildCost(c, a.what), e = need(s, cost); if (e) return e; s.gold -= cost; c[a.what]++; c.built = 1;
    },
    crop(s, a) { const c = own(s, a.city); if (!c) return '無此城'; if (season(s) !== 0) return '只有春季可改種'; c.crop = c.crop === 'grain' ? 'silk' : 'grain'; },
    relief(s, a) { const c = own(s, a.city); if (!c) return '無此城'; if (c.relieved) return '本季已賑濟'; const e = need(s, 0, 10); if (e) return e; s.food -= 10; c.grain += 8; c.warm = clamp(c.warm + 14); c.loyal = clamp(c.loyal + 3); c.relieved = true; },
    settle(s, a) { const c = own(s, a.city); if (!c) return '無此城'; if (c.settled) return '本季已安置'; const e = need(s, 12, 6); if (e) return e; s.gold -= 12; s.food -= 6; c.pop += 5; c.warm = clamp(c.warm + 3); c.order = clamp(c.order - 3); c.settled = true; },
    pacify(s, a) { const c = own(s, a.city); if (!c?.occupied) return '僅新附之城需要安撫'; c.pacify = !c.pacify; },
    edict(s, a) { if (!has(EDICTS, a.v)) return '無此政令'; if (s.edicts.includes(a.v)) s.edicts = s.edicts.filter(e => e !== a.v); else if (s.edicts.length >= 2) return '同時最多兩道政令'; else s.edicts.push(a.v); },
    amnesty(s) { if (s.amnestyCd) return `大赦尚需 ${s.amnestyCd} 季`; s.amnestyCd = 6; for (const c of mine(s)) { c.loyal = clamp(c.loyal + 7); c.order = clamp(c.order - 8); } log(s, '大赦天下，獄門盡開。'); },
    convoy(s, a) {
      const x = myArmy(s, a.army), n = Math.floor(num(a.amount)); if (!x || !(n > 0 && n <= 200)) return '無效的運糧';
      const rest = s.convoys.filter(c => c.army !== a.army); if (s.food < n + rest.reduce((t, c) => t + c.amount, 0)) return '國庫糧草不足';
      s.convoys = [...rest, { army: a.army, amount: n, mode: s.routes[a.army] || 'safe' }];
    },
    unconvoy(s, a) { s.convoys = s.convoys.filter(c => c.army !== a.army); },
    auto(s, a) { const x = myArmy(s, a.army); if (!x) return '無此軍'; x.auto = !x.auto; },
    route(s, a) { if (!myArmy(s, a.army)) return '無此軍'; s.routes[a.army] = a.mode === 'fast' ? 'fast' : 'safe'; const c = s.convoys.find(c => c.army === a.army); if (c) c.mode = s.routes[a.army]; },
    dispatch(s, a) { // 相國專屬「調度」
      const x = myArmy(s, a.army); if (!x) return '無此軍'; if (s.dispatched) return '「調度」每季限一次'; const n = Math.ceil(total(x)), e = need(s, 0, n); if (e) return e;
      const r = supplyRoute(s, a.army, 'safe'); if (!r) return '糧道不通'; if (r.risk > 0.3) return `糧道未受保護（風險 ${Math.round(r.risk * 100)}%），請大將軍派兵護糧`;
      s.food -= n; x.food += n; x.morale = clamp(x.morale + 8); s.dispatched = true; log(s, `相國親自調度，${n} 石糧即刻送抵${x.name}軍。`, 'both', 'good');
    },
    strat(s, a) { const x = myArmy(s, a.army); if (!x || !has(D.STRATAGEM, a.v)) return '無效計策'; x.strat = a.v; },
  },
  general: {
    recruit(s, a) {
      const c = own(s, a.city), n = Math.floor(num(a.n)); if (!c || !has(UNITS, a.unit) || !(n > 0 && n <= 50)) return '無效徵兵';
      if (c.occupied || c.revolt) return '民心未附，無法徵兵'; if (c.siege) return '城池被圍'; if (a.unit === 'navy' && !CITY[c.id].port) return '水軍須在水域城池招募';
      if (troops(s) + n > quotaMax(s)) return `超過相國所定徵兵上限（${(quotaMax(s) / 10).toFixed(1)} 萬）`; if (n > c.pop * 0.12) return '此城壯丁不足';
      const cost = Math.ceil(UNITS[a.unit].cost * n * (spouseIs(s, 'jingsuan') ? 0.88 : 1)), e = need(s, cost); if (e) return e;
      const x = armiesAt(s, c.id)[0] || (armiesOf(s, ME).length >= 14 ? null : makeArmy(s, ME, c.id, {}, { morale: 65 })); if (!x) return '統軍之將不足';
      s.gold -= cost; const f = n / c.pop, t = total(x); c.pop -= n; c.warm = clamp(c.warm - f * 70); c.loyal = clamp(c.loyal - f * 40);
      if (season(s) === 0) c.harvest = Math.max(0.5, c.harvest - f * 2.2); // 春耕徵兵，秋收受損
      x.units[a.unit] = (x.units[a.unit] || 0) + n; x.train = x.train * t / (t + n); x.food += n * 0.5;
    },
    order(s, a) {
      const x = myArmy(s, a.army); if (!x || !has(s.cities, a.to)) return '無效目標'; if (x.labor === s.turn) return LABORED; if (a.to === x.at && !x.siegeOf && friendly(s, s.cities[a.to].owner)) return '已在此城'; if (!armyPath(s, x, a.to)) return '無路可達';
      const o = s.cities[a.to].owner; if (!friendly(s, o) && s.nations[o].status !== 'war' && !s.proposals.some(q => q.type === 'war' && q.args.nation === o)) return `須先對${N_(o)}宣戰（雙璽合印）`;
      if (x.siegeOf && x.siegeOf !== a.to) endSiege(s, x); x.order = { to: a.to, mode: a.mode === 'siege' ? 'siege' : 'assault' };
    },
    cancel(s, a) { const x = myArmy(s, a.army); if (!x) return '無此軍'; endSiege(s, x); },
    stance(s, a) { const x = myArmy(s, a.army); if (!x || !['garrison', 'bandit', 'escort', 'train', 'farm'].includes(a.v)) return '無效軍令'; x.stance = a.v; },
    personal(s, a) { const x = myArmy(s, a.army); if (!x) return '無此軍'; x.personal = !x.personal; },
    merge(s, a) {
      const x = myArmy(s, a.army); if (!x || x.siegeOf) return '無法合軍'; const os = armiesAt(s, x.at).filter(o => o !== x); if (!os.length) return '同城無他軍';
      for (const o of os) {
        const t = total(x), u = total(o); x.train = (x.train * t + o.train * u) / (t + u); x.morale = (x.morale * t + o.morale * u) / (t + u);
        if (o.skill > x.skill) { x.skill = o.skill; x.name = o.name; x.risky = o.risky; } for (const k in o.units) x.units[k] = (x.units[k] || 0) + o.units[k];
        x.food += o.food; if (o.rest >= s.turn) x.rest = Math.max(x.rest || 0, o.rest); if (o.labor === s.turn) x.labor = o.labor; delete s.armies[o.id]; s.convoys = s.convoys.filter(c => c.army !== o.id);
      }
    },
    split(s, a) {
      const x = myArmy(s, a.army); if (!x || x.siegeOf) return '無法分兵'; if (total(x) < 4) return '兵力太少'; if (armiesOf(s, ME).length >= 14) return '統軍之將不足';
      const u = {}; for (const k in x.units) { const h = Math.floor(x.units[k] / 2); if (h) u[k] = h; } if (!Object.keys(u).length) return '無法再分';
      for (const k in u) x.units[k] -= u[k]; const y = makeArmy(s, ME, x.at, u, { train: x.train, morale: x.morale }); y.food = x.food / 2; x.food /= 2; y.skill = Math.min(y.skill, x.skill); if (x.rest >= s.turn) y.rest = x.rest; if (x.labor === s.turn) y.labor = x.labor; // 副將不強過主將、休整照舊（反饋 #65 #98）
    },
    disband(s, a) { const x = myArmy(s, a.army); if (!x) return '無此軍'; if (x.labor === s.turn) return LABORED; if (!inCore(s, x)) return '須在歸心之城解甲'; const c = s.cities[x.at]; c.pop += Math.round(total(x)); if (!c.disbanded) { c.warm = clamp(c.warm + Math.min(4, Math.floor(total(x) / 2))); c.disbanded = true; } // 溫飽依兵力、每城每季一次（反饋 #59）
    delete s.armies[x.id]; s.convoys = s.convoys.filter(c => c.army !== x.id); },
    fortify(s, a) { const c = own(s, a.city); if (!c) return '無此城'; if (c.wall >= 6) return '城防已極'; if (c.fortified) return '本季已築城'; const k = wallCost(c), e = need(s, k); if (e) return e; s.gold -= k; c.wall = Math.min(6, Math.floor(c.wall) + 1); c.fortified = true; },
    scout(s, a) { if (!has(s.cities, a.city)) return '無此城'; const e = need(s, 5); if (e) return e; s.gold -= 5; s.scouts[a.city] = s.turn + 2; },
    discipline(s, a) { if (!has(D.DISCIPLINE, a.v)) return '無此軍紀'; s.discipline = a.v; },
    suppress(s, a) {
      const c = own(s, a.city); if (!c?.revolt) return '此城並無暴動'; const x = armiesAt(s, c.id)[0]; if (!x) return '須有駐軍方能鎮壓';
      c.revolt = 0; c.order = clamp(c.order + 30); c.calm = clamp(c.calm + 12); c.loyal = clamp(c.loyal - 10); c.calmLock = 2; lose(s, x, 0.05); log(s, `${CITY[c.id].name}暴動已平，街巷寂然。`);
    },
  },
};
const bordering = (s, a, b) => Object.values(s.cities).some(c => c.owner === a && ADJ[c.id].some(e => s.cities[e.to]?.owner === b));
const SHARED = { // 外交由兩人共用，每季兩名使節
  gift(s, a) { const N = nat(s, a); if (!N) return '無此國'; if (!s.envoys) return '本季使節已盡'; const e = need(s, 20); if (e) return e; s.gold -= 20; s.envoys--; N.rel = clamp(N.rel + 9 + s.prestige / 12, -100, 100); log(s, `遣使${N_(a.nation)}，贈以厚禮。`); },
  trade(s, a) {
    const N = nat(s, a); if (!N) return '無此國';
    if (N.trade) { if (N.status === 'vassal') return '藩屬互市不可斷'; N.trade = false; if (N.tradeDep >= 4) { N.embargo = Math.min(8, N.tradeDep); log(s, `斷絕與${N_(a.nation)}通商！其國用度驟窘，募兵停滯。`, 'both', 'good'); } N.tradeDep = 0; N.rel = clamp(N.rel - 12, -100, 100); return; }
    if (N.status === 'war') return '交戰中無法通商'; if (N.embargo) return `商路斷絕未復，尚需 ${N.embargo} 季`; if (N.rel < 10) return '關係需達 10'; if (!s.envoys) return '本季使節已盡'; s.envoys--; N.trade = true; N.rel = clamp(N.rel + 4, -100, 100); log(s, `與${N_(a.nation)}開關互市。`, 'both', 'good');
  },
  sow(s, a) {
    const N = nat(s, a); if (!N) return '無此國'; if (N.status === 'vassal') return '不可離間藩屬'; if (!s.envoys) return '本季使節已盡'; const e = need(s, 25); if (e) return e;
    s.gold -= 25; s.envoys--; N.rel = clamp(N.rel - 5, -100, 100);
    if (rnd(s) >= 0.45 + s.prestige / 250) { log(s, `離間${N_(a.nation)}之計敗露。`, 'both', 'bad'); return; }
    for (const x of armiesOf(s, a.nation)) x.morale = clamp(x.morale - 12, 10); N.sown = 3;
    const os = Object.keys(s.nations).filter(k => k !== a.nation && alive(s, k) && s.nations[k].status !== 'vassal' && !N.feud.includes(k) && bordering(s, a.nation, k));
    if (os.length && rnd(s) < 0.5) { const o = os[Math.floor(rnd(s) * os.length)]; feud(s, a.nation, o, true); log(s, `離間奏效！${N_(a.nation)}與${N_(o)}反目。`, 'both', 'good'); }
    else log(s, `離間奏效，${N_(a.nation)}將相失和，軍心動搖。`, 'both', 'good');
  },
};
const ANYTIME = {
  propose(s, a, r) {
    const p = a.p || {}, g = p.args || {}; if (!has(PROPOSALS, p.type)) return '無此國策'; if (['policy', 'captive'].includes(p.type) && !PROPOSALS[p.type].ok(s, g)) return '目前不能提出此策';
    if (!PROPOSALS[p.type].ok(s, g)) return '條件不足，目前不能提出此策'; const args = {}; for (const k of ['nation', 'city', 'key', 'who']) if (typeof g[k] === 'string') args[k] = g[k];
    return addProposal(s, p.type, args, r);
  },
  stamp(s, a, r) { const p = s.proposals.find(p => p.id === a.id); if (!p) return '無此案'; p.stamps[r] = !p.stamps[r]; delete p.veto[r]; trySeal(s, p); },
  veto(s, a, r) { const p = s.proposals.find(p => p.id === a.id); if (!p) return '無此案'; p.veto[r] = true; p.stamps[r] = false; if (p.by === r || p.veto[other(r)]) s.proposals = s.proposals.filter(x => x !== p); },
  force(s, a, r) { // 專斷權
    if (s.phase !== 'seal') return '專斷須在蓋印階段'; if (!s.autocracy[r]) return '本年號專斷權已用盡';
    const p = s.proposals.find(p => p.id === a.id), e = s.events.find(e => e.id === a.id && e.aud === 'both'); if (!p && !e) return '無此案'; if (p && !p.stamps[r]) return '請先蓋上己方之璽'; if (p && !PROPOSALS[p.type].ok(s, p.args)) return '條件不足，此策目前無法施行'; if (e && !e.votes[r]) return '請先表態'; if (e && !payable(s, e.key, e.votes[r])) return '國庫不足，付不起這個選項';
    s.autocracy[r]--; s.autoCount[r]++; s.suspicion = clamp(s.suspicion + 15); log(s, `${ROLE[r]}專斷獨行，強行通過「${p ? p.name : e.title}」。猜忌 +15`, 'both', 'bad');
    if (p) enact(s, p, true); else resolveEvent(s, e, e.votes[r]);
  },
  vote(s, a, r) {
    const e = s.events.find(e => e.id === a.id); if (!e || !['a', 'b', 'share'].includes(a.v)) return '無此事';
    if (e.aud !== 'both') { if (e.aud !== r) return '此事與你無關'; if (a.v === 'share' && !e.share) return '無此選項'; if (!payable(s, e.key, a.v)) return '國庫不足，付不起這個選項'; resolveEvent(s, e, a.v); return; }
    if (!payable(s, e.key, a.v)) return '國庫不足，付不起這個選項';
    if (a.v === 'share') return '無此選項'; e.votes[r] = a.v; if (e.votes.chancellor && e.votes.chancellor === e.votes.general) { s.suspicion = clamp(s.suspicion - 1); resolveEvent(s, e, a.v); }
  },
  memo(s, a, r) {
    const m = { id: 'm' + s.nextId++, by: r, t: s.turn, key: has(D.MEMO, a.key) ? a.key : null, city: has(s.cities, a.city) ? a.city : null, to: has(s.cities, a.to) ? a.to : null, text: typeof a.text === 'string' ? a.text.slice(0, 80) : '', done: false };
    if (!m.key && !m.text && !m.to) return '奏摺無內容'; m.req = !!(m.key && D.MEMO[m.key].req); s.memos.push(m); if (s.memos.length > 60) s.memos.splice(0, 20);
  },
  memodone(s, a) { const m = s.memos.find(m => m.id === a.id); if (m) m.done = true; },
  spoils(s, a, r) { if (r !== 'general') return '戰利品由大將軍處置'; const p = s.spoils.find(p => p.id === a.id); if (!p || !['army', 'treasury'].includes(a.v)) return '無此戰利品'; giveSpoils(s, p, a.v); },
  ready(s, a, r) { s.ready[r] = a.v !== false; if (s.ready.chancellor && s.ready.general) nextPhase(s); },
};
function giveSpoils(s, p, v) {
  s.spoils = s.spoils.filter(x => x !== p);
  if (v === 'army') { for (const id of p.armies) if (s.armies[id]) s.armies[id].morale = clamp(s.armies[id].morale + 18); log(s, `${CITY[p.city].name}之獲，盡犒三軍。`); }
  else { s.gold += p.gold; log(s, `${CITY[p.city].name}之獲 ${p.gold} 金，上繳國庫。`); }
}
function trySeal(s, p) { if (s.phase === 'seal' && p.stamps.chancellor && p.stamps.general) enact(s, p, false); }
function enact(s, p, forced) {
  s.proposals = s.proposals.filter(x => x !== p);
  if (!PROPOSALS[p.type].ok(s, p.args)) { log(s, `「${p.name}」條件不足，作罷。`); return; }
  if (!forced) { s.suspicion = clamp(s.suspicion - 2); s.stats.stamps++; }
  s.lastSeal = { n: (s.lastSeal?.n || 0) + 1, name: p.name, forced };
  PROPOSALS[p.type].fx(s, p.args);
  if (p.type === 'policy') s.proposals = s.proposals.filter(x => !(x.type === 'policy' && x.args.city === p.args.city));
  if (p.type === 'captive') s.proposals = s.proposals.filter(x => !(x.type === 'captive' && x.args.who === p.args.who));
}
export function act(s, role, a) {
  if (!has(ROLE, role) || !a || typeof a.type !== 'string') return '無效指令';
  if (s.over) return '勝負已定';
  const t = a.type;
  if (s.phase === 'battle') return t === 'battle' ? battleAct(s, role, a) ?? null : t === 'memo' ? ANYTIME.memo(s, a, role) ?? null : '交戰中';
  if (has(ANYTIME, t)) return ANYTIME[t](s, a, role) ?? null;
  if (has(GOVERN[other(role)], t)) return `此事歸${ROLE[other(role)]}掌管`;
  const f = has(GOVERN[role], t) ? GOVERN[role][t] : has(SHARED, t) ? SHARED[t] : null;
  if (has(FAMILY, t)) return s.phase !== 'govern' ? '家事須在施政階段辦理' : FAMILY[t](s, a, role, { rnd: () => rnd(s), log: (x, y, k) => log(s, x, y, k), role: r => ROLE[r] }) ?? null;
  if (has(HERO, t)) return s.phase !== 'govern' ? '延攬須在施政階段辦理' : HERO[t](s, a, role, { log: (x, y, k) => log(s, x, y, k), role: r => ROLE[r] }) ?? null;
  if (has(WORK, t)) return s.phase !== 'govern' ? '工程須在施政階段辦理' : WORK[t](s, a, role, { log: (x, y, k) => log(s, x, y, k), role: r => ROLE[r], core: x => inCore(s, x) }) ?? null;
  if (!f) return '無效指令'; if (s.phase !== 'govern') return '此事須在施政階段辦理';
  return f(s, a) ?? null;
}

// ───────── 事件 ─────────
const helper = s => ({
  rnd: () => rnd(s), mine: () => mine(s), myArmies: () => armiesOf(s, ME),
  nearest: id => { const c = D.CITY[id]; return armiesOf(s, ME).sort((p, q) => Math.hypot(D.CITY[p.at].x - c.x, D.CITY[p.at].y - c.y) - Math.hypot(D.CITY[q.at].x - c.x, D.CITY[q.at].y - c.y))[0]; }, armiesOf: n => armiesOf(s, n), armiesAt: c => armiesAt(s, c), atWar: () => atWar(s),
  mor: (c, k, v) => { c[k] = clamp(c[k] + v); }, gold: v => { s.gold = Math.max(0, s.gold + v); }, food: v => { s.food = Math.max(0, s.food + v); }, pres: v => { s.prestige = clamp(s.prestige + v); }, susp: v => { s.suspicion = clamp(s.suspicion + v); },
  lose: (a, f) => lose(s, a, f), log: (t, a) => log(s, t, a), truce: (n, t) => makePeace(s, n, t), rel: (n, v) => { if (s.nations[n]) s.nations[n].rel = clamp(s.nations[n].rel + v, -100, 100); },
  reveal: n => { for (const c of Object.values(s.cities)) if (c.owner === n) s.scouts[c.id] = s.turn + 2; },
});
export function addEvent(s, key, ctx) {
  const E = EVENTS[key]; ctx = ctx || (E.ctx ? E.ctx(s, helper(s)) : {}); if (!ctx) return false;
  s.events.push({ id: 'e' + s.nextId++, key, ctx, aud: E.aud || 'both', title: E.title, text: E.text(ctx, s), a: { t: E.a.t, d: E.a.d }, b: { t: E.b.t, d: E.b.d }, share: E.share || null, votes: {} });
  return true;
}
// 付不起的選項不能選；兩個都付不起時不擋（反饋 #53）
export function payable(s, key, v) { const E = EVENTS[key]; if (!E || !E[v]) return true; if (v === 'share') return canPay(s, E.share); return canPay(s, E[v].d) || (!canPay(s, E.a.d) && !canPay(s, E.b.d)); }
function resolveEvent(s, e, v) {
  s.events = s.events.filter(x => x !== e); const E = EVENTS[e.key], c = e.ctx;
  if ((c.city && s.cities[c.city]?.owner !== ME) || (c.nation && !alive(s, c.nation))) return;
  if (v === 'share') { E.sfx(s, c, helper(s)); log(s, `${e.title}：${E.share}`); }
  else { E[v].fx(s, c, helper(s)); log(s, `${e.title}：${E[v].t}`, e.aud); }
}

// ───────── 階段推進 ─────────
function nextPhase(s) {
  s.ready = { chancellor: false, general: false };
  if (s.phase === 'council') s.phase = 'govern';
  else if (s.phase === 'govern') { s.phase = 'seal'; for (const p of [...s.proposals]) if (s.proposals.includes(p)) trySeal(s, p); if (!s.proposals.length && !s.events.some(e => e.aud === 'both')) startResolve(s); }
  else if (s.phase === 'seal') startResolve(s);
}
function startResolve(s) {
  for (const e of [...s.events]) { if (e.aud === 'both') { s.suspicion = clamp(s.suspicion + 5); log(s, `「${e.title}」久議不決，貽誤時機。猜忌 +5`, 'both', 'bad'); } resolveEvent(s, e, payable(s, e.key, 'b') ? 'b' : 'a'); } // 付不起預設那一案就改採另一案（反饋 #64）
  s.proposals = s.proposals.filter(p => ['policy', 'captive'].includes(p.type) && s.turn - p.t < 4);
  s.captives = s.captives.filter(c => s.proposals.some(p => p.args.who === c.who));
  for (const p of [...s.spoils]) giveSpoils(s, p, 'treasury');
  s.phase = 'resolve'; s.queue = ['dispatch', 'pmoves', 'emoves', 'sieges', 'supply', 'economy', 'people', 'end'].map(t => ({ t }));
  pump(s);
}
function pump(s) { while (s.queue.length && !s.battle && !s.over) { const q = s.queue.shift(); STEP[q.t](s, q); } }

export function armyPath(s, a, to) { return pathFind(s, a.at, to, id => (id === to || friendly(s, s.cities[id].owner) ? 1 : Infinity)); }
const speed = a => (Object.keys(a.units).every(k => k === 'cav') ? 4 : a.units.siege ? 2 : 3);
const hostile = (s, a, o) => (a.owner === o ? false : a.owner === ME ? s.nations[o]?.status === 'war' : o === ME ? s.nations[a.owner].status === 'war' : s.nations[a.owner].feud.includes(o));
function march(s, a) { // 行軍；回傳本季要攻打的城（若已抵城下）
  const o = a.order; if (!o || !s.cities[o.to]) { a.order = null; return null; }
  if (a.siegeOf) { if (hostile(s, a, s.cities[a.siegeOf].owner)) return a.siegeOf; endSiege(s, a); return null; }
  const pass = id => (a.owner === ME ? friendly(s, s.cities[id].owner) : s.cities[id].owner === a.owner);
  if (a.at === o.to && !pass(a.at)) { if (a.rest >= s.turn || !hostile(s, a, s.cities[a.at].owner)) { a.order = null; return null; } return a.at; } // 人已在敵城城下（原本駐在盟國城、城被攻下或盟約已解）：就地攻城（反饋 #75）
  const p = pathFind(s, a.at, o.to, id => (id === o.to || pass(id) ? 1 : Infinity)); if (!p || p.length < 2) { a.order = null; return null; }
  let steps = speed(a), hit = null, moved = 0;
  for (let i = 1; i < p.length && steps > 0; i++, steps--) {
    if (!pass(p[i])) { if (a.rest >= s.turn) { if (a.owner === ME) log(s, `${a.name}軍方克堅城，尚須休整，暫緩進兵。`, 'general'); break; } if (!hostile(s, a, s.cities[p[i]].owner)) a.order = null; else if (moved <= 1) hit = p[i]; break; } // 長途行軍後當季不能攻城
    a.at = p[i]; moved++; if (s.cities[p[i]].siege) break;
  }
  if (moved && season(s) === 3) { lose(s, a, 0.05); if (!s.armies[a.id]) return null; a.morale = clamp(a.morale - 6); if (a.owner === ME) log(s, `${a.name}軍冒雪行軍，凍傷減員。`, 'general', 'bad'); }
  if (a.at === o.to) a.order = null;
  return hit;
}
const STEP = {
  dispatch(s) { for (const c of s.convoys) if (s.armies[c.army]) ship(s, s.armies[c.army], c.amount, c.mode); s.convoys = []; },
  pmoves(s) {
    const g = {};
    for (const a of armiesOf(s, ME)) { if (!a.order) continue; const mode = a.order.mode, t = march(s, a); if (t && s.armies[a.id]) { const q = g[t] ||= { t: 'fight', city: t, by: ME, ids: [], mode: 'siege' }; q.ids.push(a.id); if (mode === 'assault') q.mode = 'assault'; } }
    s.queue.unshift(...Object.values(g));
  },
  emoves(s) {
    const g = {};
    for (const a of armiesOf2(s)) {
      if (!a.order) continue; if (s.cities[a.at].siege) { a.order = null; continue; }
      const raid = !!a.order.raid, t = march(s, a); if (t && s.armies[a.id]) (g[a.owner + t] ||= { t: 'fight', city: t, by: a.owner, ids: [], raid, mode: 'assault' }).ids.push(a.id);
    }
    s.queue.unshift(...Object.values(g));
  },
  fight(s, q) { startFight(s, q); },
  sieges(s) {
    for (const c of Object.values(s.cities)) {
      const as = Object.values(s.armies).filter(a => a.siegeOf === c.id); if (!as.length) { c.siege = null; continue; }
      if (!c.siege) c.siege = { by: as[0].owner, left: 3 }; else if (c.siege.fresh) { c.siege.fresh = false; continue; }
      const by = as.some(a => a.owner === c.siege.by) ? c.siege.by : (c.siege.by = as[0].owner); c.siege.left -= surround(s, c.id, by) > 1.1 ? 1.5 : 1;
      c.grain = Math.max(0, c.grain - c.pop * 0.12); c.calm = clamp(c.calm - 8); c.wall = Math.max(0, c.wall - (as.some(a => a.units.siege) ? 0.6 : 0.2));
      for (const d of armiesAt(s, c.id, c.owner)) { d.morale = clamp(d.morale - 12, 5); if (c.owner === ME) d.food = Math.max(0, d.food - total(d) * 0.3); }
      for (const a of as) lose(s, a, 0.015);
      if (c.siege?.left <= 0) {
        log(s, `${CITY[c.id].name}糧盡援絕，開城而降。`, c.owner === ME || by === ME ? 'both' : 'general', by === ME ? 'good' : c.owner === ME ? 'bad' : '');
        for (const d of armiesAt(s, c.id, c.owner)) lose(s, d, 0.6); capture(s, c.id, as.filter(a => s.armies[a.id] && a.owner === by)); if (s.over) return;
      } else if (c.siege && (c.owner === ME || by === ME)) log(s, `${CITY[c.id].name}被圍，尚可支撐約 ${Math.ceil(c.siege.left)} 季。`, by === ME ? 'general' : 'both');
    }
  },
  supply(s) {
    for (const a of Object.values(s.armies)) {
      const T = total(a);
      if (a.owner !== ME) { // 敵軍補給：騎國糧少，久圍必退
        if (!a.siegeOf) { a.away = 0; a.morale = clamp(a.morale + 6, 0, 85); continue; }
        a.away += s.nations[a.owner].style === 'cavalry' ? 2 : 1;
        if (a.away > 3) { a.morale = clamp(a.morale - 18, 5); if (lose(s, a, 0.1) && a.morale < 30) { if (s.cities[a.siegeOf].owner === ME) log(s, `${NATIONS[a.owner].name}軍糧盡，解圍而去！`, 'both', 'good'); endSiege(s, a); } }
        continue;
      }
      let eat = T * 0.5; if (s.reform === 'tuntian' && !a.siegeOf) eat -= T * 0.35;
      const core = inCore(s, a);
      if (core) { const want = Math.min(Math.max(0, s.food), Math.max(0, T * 1.2 + eat - a.food)); s.food -= want; a.food += want; }
      else if (a.auto && a.food < eat + T * 0.5) ship(s, a, Math.ceil((eat + T * 0.6 - a.food) * 1.1), s.routes[a.id] || 'safe');
      if (!core && s.discipline === 'plunder') { a.food += T * 0.3; const c = s.cities[a.siegeOf || a.at]; c.warm = clamp(c.warm - 10); c.calm = clamp(c.calm - 10); c.loyal = clamp(c.loyal - 8); }
      if (a.food >= eat) { a.food -= eat; a.hungry = 0; a.morale = clamp(a.morale + (core ? (farming(s, a) ? 0 : 4) : a.siegeOf ? -1 : 1) - (s.discipline === 'strict' ? 0.5 : 0)); } // 助耕之軍下田，不得休養（反饋 #114）
      else {
        a.food = 0; a.hungry++; a.morale = clamp(a.morale - 22); log(s, `${a.name}軍斷糧，士卒逃散！`, 'both', 'bad');
        if (lose(s, a, 0.12) && a.morale < 12 && a.siegeOf) { log(s, `${a.name}軍潰退，圍城作罷。`, 'both', 'bad'); endSiege(s, a); }
      }
    }
  },
  economy(s) {
    const f = forecast(s); let left = s.gold + f.goldIn - f.goldOut;
    for (const c of mine(s)) { const y = cityYield(s, c); c.grain += y.food - y.levy - y.eat; s.food += y.levy; const cap = c.pop * 0.6; if (c.grain > cap) { s.food += (c.grain - cap) * 0.5; c.grain = cap; } }
    for (const n in s.nations) { const N = s.nations[n]; if (!alive(s, n)) continue; if (N.status === 'vassal') s.food += 8; if (N.trade) { N.tradeDep++; N.rel = clamp(N.rel + 1, -100, 100); } }
    if (left < 0) { left = 0; for (const a of armiesOf(s, ME)) a.morale = clamp(a.morale - 12); log(s, '國庫空虛，軍餉與俸祿拖欠！全軍士氣大落。', 'both', 'bad'); }
    s.gold = left;
  },
  people(s) { people(s); },
  end(s) { endSeason(s); },
};
const armiesOf2 = s => Object.values(s.armies).filter(a => a.owner !== ME);

// ───────── 戰鬥 ─────────
function beginSiege(s, f) {
  const c = s.cities[f.city];
  for (const id of f.ids) if (s.armies[id]) { s.armies[id].siegeOf = f.city; s.armies[id].order = { to: f.city, mode: f.mode }; }
  if (!c.siege) c.siege = { by: f.by, left: 3 + (CITY[c.id].terrain === 'mountain' ? 1 : 0) + Math.min(2, Math.max(0, c.grain) / Math.max(1, c.pop) * 2), fresh: true };
}
function startFight(s, q) {
  const c = s.cities[q.city], T = CITY[c.id].terrain, atts = q.ids.map(i => s.armies[i]).filter(Boolean); if (!atts.length) return;
  if (c.owner === q.by) { for (const a of atts) { endSiege(s, a); a.at = c.id; } return; }
  if (q.by !== ME && c.owner !== ME && !s.nations[q.by]?.feud.includes(c.owner)) { for (const a of atts) a.order = null; return; } // 同季被別國先破城：兩國沒有仇怨就收兵，不順手打新城主（反饋 #133）
  const guests = c.owner !== ME && q.by !== ME && friendly(s, c.owner) && s.nations[q.by]?.status === 'war' ? armiesAt(s, q.city, ME) : []; // 我軍駐在盟邦／藩屬之城，交戰國來攻就助守（反饋 #75）
  if (guests.length) log(s, `${N_(q.by)}攻${N_(c.owner)}之${CITY[c.id].name}，${guests.map(a => a.name).join('、')}軍助盟邦守城。`, 'both', 'war');
  const defs = [...armiesAt(s, q.city, c.owner), ...guests], water = !!ADJ[atts[0].at].find(e => e.to === q.city)?.water, ua = sumUnits(atts), ud = sumUnits(defs), names = atts.map(a => a.name).join('、');
  const f = { city: q.city, by: q.by, vs: c.owner, ids: atts.map(a => a.id), defs: defs.map(a => a.id), mode: q.mode, raid: !!q.raid, water, comfort: false };
  const pm = q.by === ME ? atts : c.owner === ME ? defs : null;
  if (q.by === ME && q.mode === 'siege') { // 圍城斷糧：守軍夠強才會出城野戰
    const A = armyPower(atts, ud, { atk: false, terrain: 'plain' }), B = armyPower(defs, ua, { atk: true, terrain: 'plain' });
    if (B < A * 1.15) { const first = !c.siege; beginSiege(s, f); if (first) log(s, `${names}軍圍困${CITY[c.id].name}，掘壕斷道。`, 'both', 'war'); return; }
    log(s, `${CITY[c.id].name}守軍出城決戰！`, 'both', 'war');
  }
  if (pm?.some(a => a.personal)) { s.battle = createBattle(s, f); s.phase = 'battle'; log(s, `大將軍親征${CITY[c.id].name}！`, 'both', 'war'); return; }
  const jg = s.reform === 'jungong' ? 1.1 : 1;
  let A = armyPower(atts, ud, { atk: true, terrain: T, waterRoute: water, quality: q.by === ME ? jg * (heroIs(s, 'huo') ? 1.08 : 1) : 1 }) * surround(s, c.id, q.by), B = cityDefense(s, c.id, defs, ua) * (c.owner === ME ? jg : 1);
  if (pm) { // 相國的戰時支援
    const st = pm.map(a => a.strat), used = [], mA = q.by === ME, boost = k => { if (mA) A *= k; else B *= k; }, foeMul = k => { if (mA) B *= k; else A *= k; };
    const pay = (k, g, fd, p) => { if (!st.includes(k) || s.gold < g || s.food < fd || s.prestige < p) return false; s.gold -= g; s.food -= fd; s.prestige -= p; used.push(D.STRATAGEM[k].name); return true; };
    if (pay('grain', 0, 12, 0)) boost(1.12); if (pay('sow', 25, 0, 0)) foeMul(0.85); if (pay('comfort', 15, 0, 0)) f.comfort = true;
    if (mA && pay('fire', 18, 8, 0)) { foeMul(0.8); f.fire = true; }
    if (pay('letter', 0, 0, 8)) {
      const foes = mA ? defs : atts, m = foes.length ? foes.reduce((t, a) => t + a.morale, 0) / foes.length : 40;
      if (rnd(s) < (70 - m) / 60 && (!mA || A > B * 0.7)) { log(s, `相國一紙勸降書，${NATIONS[mA ? c.owner : q.by].name}軍倒戈卸甲！`, 'both', 'good'); for (const x of foes) lose(s, x, 0.7); if (f.fire) { f.fire = false; s.gold += 18; s.food += 8; } /* 敵已歸降，不必放火（反饋 #97） */ applyFight(s, f, { attLoss: 0, defLoss: 0, result: mA ? 'win' : 'repelled' }); return; }
    }
    if (used.length) log(s, `相國於後方施以${used.join('、')}。`);
  }
  applyFight(s, f, autoResolve(A / Math.max(1, B) * (0.9 + rnd(s) * 0.2)));
}
export function applyFight(s, f, r) {
  const c = s.cities[f.city], atts = f.ids.map(i => s.armies[i]).filter(Boolean), defs = f.defs.map(i => s.armies[i]).filter(Boolean), sum = l => l.reduce((t, a) => t + total(a), 0);
  const a0 = sum(atts), d0 = sum(defs), hl = x => (x.owner === ME ? heroLoss(s) : 1);
  if (r.byUnit) { for (const [l, side] of [[atts, 'att'], [defs, 'def']]) for (const x of l) { for (const k in x.units) x.units[k] *= 1 - (1 - (r.byUnit[side][k] ?? 1)) * hl(x); tidy(s, x); } }
  else { for (const x of atts) lose(s, x, r.attLoss * hl(x)); for (const x of defs) lose(s, x, r.defLoss * hl(x)); }
  const la = atts.filter(a => s.armies[a.id]), ld = defs.filter(a => s.armies[a.id]), me = f.by === ME ? 'att' : f.vs === ME ? 'def' : null, nm = CITY[f.city].name;
  const al = ((a0 - sum(la)) / 10).toFixed(1), dl = ((d0 - sum(ld)) / 10).toFixed(1), res = r.result === 'win' && !la.length ? 'repelled' : r.result;
  if (me) {
    const us = me === 'att' ? al : dl, th = me === 'att' ? dl : al, foe = NATIONS[me === 'att' ? f.vs : f.by].name, won = me === 'att' ? res === 'win' : res === 'repelled';
    s.stats.battles++; s.battleReport = { n: (s.battleReport?.n || 0) + 1, city: f.city, result: res, me, us, th, foe, raid: f.raid };
    const msg = me === 'att' ? { win: `我軍攻破${nm}！`, hold: `${nm}久攻不下，我軍就地圍城。`, repelled: `我軍攻${nm}失利，退回原駐地。` } : { win: f.raid ? `${foe}騎突入${nm}！` : `${nm}失守！${foe}軍入城。`, hold: f.raid ? `${foe}軍騷擾${nm}，未能得手。` : `${foe}軍圍困${nm}。`, repelled: `${nm}守軍擊退${foe}軍！` };
    log(s, `${msg[res]}（我損 ${us} 萬，敵損 ${th} 萬）`, 'both', won ? 'good' : res === 'hold' ? 'war' : 'bad');
    if (won) { s.stats.wins++; s.prestige = clamp(s.prestige + 1 + Math.min(4, Math.round(th * 1.5))); for (const a of armiesOf(s, ME)) a.morale = clamp(a.morale + 3); }
    else if (res !== 'hold') { s.prestige = clamp(s.prestige - 4); for (const x of mine(s)) x.calm = clamp(x.calm - (f.comfort ? 1 : 2)); }
    if (me === 'def') c.calm = clamp(c.calm - (f.comfort ? 3 : 6));
  }
  const dm = { win: [8, -20], hold: [-6, -8], repelled: [-20, 8] }[res]; for (const a of la) a.morale = clamp(a.morale + dm[0], 5); for (const a of ld) a.morale = clamp(a.morale + dm[1], 5);
  if (res === 'win' && !f.raid) { if (f.fire) { c.pop = Math.round(c.pop * 0.92); c.grain *= 0.5; log(s, `${nm}城中火起，煙焰蔽天，城破而倉廩半焚。`, 'both', 'war'); } return capture(s, f.city, la, f.comfort); }
  if (res === 'win') {
    c.pop = Math.round(c.pop * 0.95); c.calm = clamp(c.calm - 14); c.grain *= 0.5;
    if (f.vs === ME) { const g = Math.min(s.gold, 12 + Math.round(rnd(s) * 14)); s.gold -= g; log(s, `${nm}遭劫掠，失金 ${Math.round(g)}，賊騎呼嘯而去。`, 'both', 'bad'); }
  }
  if (res === 'hold' && !f.raid) beginSiege(s, { ...f, ids: la.map(a => a.id) }); else for (const a of la) endSiege(s, a);
}
function capture(s, id, armies, comfort) {
  const c = s.cities[id], old = c.owner, by = armies[0]?.owner; if (!by) return;
  const K = CITY[id], flee = d => { const r = ADJ[id].find(e => s.cities[e.to]?.owner === old && !s.cities[e.to].siege); if (r) { d.at = r.to; d.order = null; d.morale = clamp(d.morale - 10, 5); } else { delete s.armies[d.id]; s.convoys = s.convoys.filter(x => x.army !== d.id); } };
  c.owner = by; c.siege = null;
  for (const x of Object.values(s.armies)) { if (x.at === id && x.owner === old) { if (x.siegeOf) endSiege(s, x); flee(x); } else if (x.siegeOf === id) { x.siegeOf = null; x.order = null; x.away = 0; } }
  for (const a of armies) { a.at = id; a.order = null; a.siegeOf = null; a.away = 0; a.rest = s.turn + 1; } // 攻城後須休整一季
  for (const x of Object.values(s.armies)) if (x.at === id && !x.siegeOf && x.owner !== by && x.owner === ME) { const r = ADJ[id].find(e => s.cities[e.to] && friendly(s, s.cities[e.to].owner) && !s.cities[e.to].siege); x.order = null; if (r) { x.at = r.to; log(s, `${K.name}易主，${x.name}軍退往${CITY[r.to].name}。`, 'both', 'bad'); } else log(s, `${K.name}易主，${x.name}軍困於城外，可就地攻城。`, 'both', 'bad'); } // 客軍不留在別國城內（反饋 #75）
  c.wall = Math.max(0, Math.floor(c.wall - 1)); c.revolt = 0; c.bandits = false; c.pacify = false; c.policy = null; c.grain = Math.max(0, c.grain * 0.5); c.crop = 'grain'; c.harvest = Math.min(c.harvest, 0.8);
  s.proposals = s.proposals.filter(p => p.args.city !== id);
  if (by === ME) {
    const home = homeOf(s, id) === ME, pl = s.discipline === 'plunder', st = s.discipline === 'strict'; c.occupied = !home;
    if (home) c.loyal = clamp(c.loyal + 10);
    else { c.loyal = 16 + (st ? 8 : pl ? -12 : 0) + (comfort ? 6 : 0); c.calm = 24 + (st ? 8 : pl ? -14 : 0) + (comfort ? 8 : 0); c.warm = 40 - (pl ? 12 : 0); c.order = 35; c.exempt = 0; }
    s.stats.captured++; s.prestige = clamp(s.prestige + (K.capital ? 9 : 2)); s.spoils.push({ id: 'l' + s.nextId++, city: id, gold: Math.round((K.capital ? 70 : 25) * (pl ? 1.6 : 1)), armies: armies.map(a => a.id) });
    if (pl) for (const x of mine(s)) x.loyal = clamp(x.loyal - 3);
    if (!home) {
      for (const key in POLICY) addProposal(s, 'policy', { city: id, key }, 'court');
      const used = new Set([...Object.values(s.armies).map(a => a.name), ...s.captives.map(c => c.who)]), w = D.GENERALS.filter(g => !used.has(g));
      if (w.length && rnd(s) < 0.3) { const who = w[Math.floor(rnd(s) * w.length)]; s.captives.push({ who, nation: old }); for (const key in CAPT) addProposal(s, 'captive', { who, key }, 'court'); }
    }
  } else {
    c.occupied = false;
    if (old === ME) { s.stats.lost++; if (id === s.capital) { s.over = { ending: 'capital' }; log(s, '都城陷落！', 'both', 'bad'); return; } }
    else log(s, `${N_(by)}攻取${N_(old)}之${K.name}。`);
  }
  if (K.capital && homeOf(s, id) === old && s.nations[old]) { s.nations[old].fallen = true; for (const x of armiesOf(s, old)) x.morale = clamp(x.morale - 30, 5); log(s, `${N_(old)}都城${K.name}易主！`, 'both', by === ME ? 'good' : ''); }
  if (s.nations[old] && !alive(s, old)) { for (const x of armiesOf(s, old)) delete s.armies[x.id]; for (const k of [...s.nations[old].feud]) feud(s, old, k, false); s.nations[old].trade = false; log(s, `${N_(old)}滅亡。`, 'both', 'war'); }
}

// ───────── 民心與治安 ─────────
function people(s) {
  const avg0 = nationMorale(s), T = TAX, draft = troops(s) / Math.max(1, population(s)), has = e => s.edicts.includes(e);
  for (const c of mine(s)) {
    const g = armiesAt(s, c.id), guard = g.length > 0, n = CITY[c.id].name, ratio = c.grain / Math.max(1, c.pop * 0.1);
    let w = T[c.exempt > 0 ? 'low' : s.tax].warm + (s.quota >= 20 ? -3 : s.quota >= 15 ? -1.5 : 0) - (draft > 0.14 ? 2 : 0) - (has('jinjiu') ? 1 : 0) + (s.reform === 'juntian' ? 2 : 0), k = s.discipline === 'strict' ? 1 : 0, l = (has('keju') ? 1.5 : 0) + (workIs(s, 'academy') ? 1 : 0) - (s.reform === 'jungong' ? 0.5 : 0) + (s.reform === 'chaju' ? 0.5 : 0);
    if (has('changping') && (season(s) === 3 || season(s) === 0)) w += 1.5; // 常平倉：青黃不接時平價出糧
    if (c.grain <= 0) { const big = -c.grain > c.pop * 0.05; c.grain = 0; w -= (big ? 14 : 7) * (has('changping') ? 0.5 : 1); c.pop = Math.round(c.pop * (big ? 0.96 : 0.99)); log(s, `${n}糧倉見底，民有饑色。`, 'chancellor', 'bad'); } else w += ratio > 3 ? 3 : ratio > 1.5 ? 1 : -2;
    c.order = clamp(c.order - 3 + (guard ? 8 : 0) + (guard && has('liwu') ? 3 : 0) + (has('baojia') ? 4 : 0) + (c.warm < 30 ? -6 : c.warm > 60 ? 2 : 0) - (c.bandits ? 4 : 0)); // 護境：駐軍提升治安
    if (heroIs(s, 'yan')) c.order = clamp(c.order + 2);
    if (guardian(s, c.id)) { c.order = clamp(c.order + 3); l += 1; } if (guard && spouseIs(s, 'haoxia')) c.order = clamp(c.order + 3); if (spouseIs(s, 'renxin')) w += 1.5; // 家族加成
    const hunt = g.find(a => a.stance === 'bandit');
    if (hunt) { c.order = clamp(c.order + 12); if (c.bandits) { c.bandits = false; c.calm = clamp(c.calm + 10); s.gold += 8; s.prestige = clamp(s.prestige + 1); log(s, `${hunt.name}軍剿平${n}盜匪，繳獲 8 金。`, 'both', 'good'); lose(s, hunt, 0.03); } }
    if (!c.bandits && c.order < 28 && rnd(s) < 0.35) { c.bandits = true; log(s, `${n}盜匪蜂起，商旅斷絕。`, 'chancellor', 'bad'); }
    for (const a of g) if (a.stance === 'train' && s.armies[a.id]) { a.train = Math.min(3, a.train + (s.reform === 'jungong' ? 0.8 : 0.4)); a.morale = clamp(a.morale + 2); s.gold = Math.max(0, s.gold - Math.round(total(a) * 0.2)); }
    if (season(s) !== 3 && farmHelp(s, c) > 0) for (const a of g) if (a.stance === 'farm' && !a.order && s.armies[a.id]) { a.morale = clamp(a.morale - (a.train > 0 ? 2 : 3)); a.train = Math.max(0, a.train - 0.1); } // 助耕：荒廢操練（冬季無農事，不算）
    const front = ADJ[c.id].some(e => s.nations[s.cities[e.to]?.owner]?.status === 'war');
    k += (guard ? 3 : 0) + (c.order > 65 ? 1.5 : c.order < 30 ? -4 : 0) - (c.bandits ? 4 : 0) - (c.siege ? 8 : 0) - (front ? (guard ? 0.5 : 2) : 0);
    if (c.occupied) { // 相國安撫＋將軍駐守，缺一不可
      l += c.pacify && guard ? 6 : c.pacify || guard ? 1.5 : -3; if (c.pacify) w += 3;
      if (c.loyal + l >= 50) { c.occupied = false; c.pacify = false; s.prestige = clamp(s.prestige + 3); log(s, `${n}百姓歸心，自此為靖國之土。`, 'both', 'good'); }
    }
    const drift = v => (60 - v) * 0.05;
    c.warm = clamp(c.warm + w + drift(c.warm)); c.calm = clamp(c.calm + k + drift(c.calm)); c.loyal = clamp(c.loyal + l + (c.occupied ? 0 : drift(c.loyal)));
    if (avg0 < 22) { c.warm = clamp(c.warm - 6); c.calm = clamp(c.calm - 6); c.loyal = clamp(c.loyal - 6); } // 民變蔓延
    const m = cityMorale(c), lock = c.calmLock > 0; if (lock) c.calmLock--; // 軍管／鎮壓的保護算足兩季（反饋 #106）
    if (c.revolt) {
      if (m >= 38) { c.revolt = 0; log(s, `${n}民怨漸平，暴動自散。`, 'both', 'good'); }
      else {
        c.revolt++; c.pop = Math.round(c.pop * 0.97);
        if (c.revolt > 3 && c.id !== s.capital && !guard) {
          const ok = o => s.nations[o] && s.nations[o].status !== 'vassal', to = [...ADJ[c.id].map(e => s.cities[e.to]?.owner), homeOf(s, c.id)].find(o => o && ok(o));
          if (to) { c.owner = to; c.revolt = 0; c.occupied = false; c.siege = null; s.stats.lost++; s.proposals = s.proposals.filter(p => p.args.city !== c.id); log(s, `${n}亂民開城，投奔${N_(to)}！`, 'both', 'bad'); continue; }
        }
      }
    } else if (m < 30 && !lock && rnd(s) < (30 - m) / 30 + (guard ? 0 : 0.15)) { c.revolt = 1; log(s, `${n}暴動！產出停止，急需派兵鎮壓或開倉賑濟。`, 'both', 'bad'); }
    if (c.warm > 45 && c.pop < c.pop0 * 1.25 * (1 + 0.2 * c.town)) c.pop = Math.round(c.pop * (1.008 + 0.004 * c.town) * 10) / 10;
    if (c.exempt > 0) c.exempt--; c.built = 0; c.relieved = c.settled = c.fortified = c.disbanded = false; if (season(s) === 2) c.harvest = 1;
  }
}

// ───────── 季末與勝負 ─────────
function endSeason(s) {
  for (const a of armiesOf(s, ME)) if (a.risky && a.at !== s.capital && rnd(s) < 0.03) { const n = atWar(s)[0]; if (n) { log(s, `${a.name}率部叛逃${N_(n)}！`, 'both', 'bad'); if (a.siegeOf) endSiege(s, a); delete s.armies[a.id]; s.suspicion = clamp(s.suspicion + 6); } }
  s.mobilized = Math.max(0, s.mobilized - 1); s.reformCd = Math.max(0, s.reformCd - 1); s.amnestyCd = Math.max(0, s.amnestyCd - 1); s.dispatched = false; s.suEnvoy = false; s.envoys = heroIs(s, 'su') ? 3 : 2; s.suspicion = clamp(s.suspicion - 0.5);
  nationEconomy(s, { rnd: () => rnd(s), log: (t, a, k) => log(s, t, a, k), feud: (a, b, on) => feud(s, a, b, on), declare: n => declareWar(s, n, false), name: N_ });
  familySeason(s, { rnd: () => rnd(s), log: (t, a, k) => log(s, t, a, k) });
  heroSeason(s, { rnd: () => rnd(s), log: (t, a, k) => log(s, t, a, k), role: r => ROLE[r] });
  workSeason(s, { log: (t, a, k) => log(s, t, a, k) });
  if (s.edicts.includes('liwu')) for (const a of armiesOf(s, ME)) a.morale = clamp(a.morale + 3); // 勵武令
  const m = nationMorale(s);
  const own = {}; for (const c of Object.values(s.cities)) if (c.owner) own[c.owner] = (own[c.owner] || 0) + 1;   // 第 22 版：列國消長（各國城池數），x＝聖誕活動進度（國勢圖標出賀禮／燈市那一季）
  s.history.push({ t: s.turn, gold: Math.round(s.gold), food: Math.round(s.food), morale: Math.round(m), cities: mine(s).length, troops: Math.round(troops(s)), susp: Math.round(s.suspicion), own, ...(s.xmas ? { x: s.xmas } : {}) });
  if (checkOver(s, m)) return;
  s.turn++; if (s.turn % 8 === 0) { s.autocracy = { chancellor: 2, general: 2 }; log(s, `改元「${eraName(s)}」，雙璽專斷之權重置。`); }
  startCouncil(s, false);
}
export function capitalsHeld(s) { const caps = D.CITIES.filter(c => c.capital && s.cities[c.id]); return { held: caps.filter(c => { const o = s.cities[c.id].owner; return o === ME || s.nations[o]?.status === 'vassal'; }).length, total: caps.length }; }
function checkOver(s, m) {
  if (s.suspicion >= 100) { s.over = { ending: 'suspicion', morale: m }; return true; }
  if (m < 1) { s.over = { ending: 'revolt', morale: m }; return true; }
  const h = capitalsHeld(s);
  if (h.held === h.total) {
    if (m >= 60) {
      const au = s.autoCount, foes = h.total - 1;
      s.over = { morale: m, ending: m >= 85 && s.suspicion <= 15 ? 'sheng' : au.general >= 3 && au.general > au.chancellor ? 'wu' : s.stats.vassals >= Math.max(1, Math.ceil(foes * 0.6)) ? 'fu' : 'ba' }; return true;
    }
    if (!s.unified) { s.unified = true; log(s, `天下都城盡歸靖國！然民心僅 ${Math.round(m)}%，須達 60% 方為真正一統。`, 'both', 'good'); }
  } else s.unified = false;
  if (s.timed && s.turn + 1 >= D.SCENARIOS[s.scenario].limit) { s.over = { ending: 'time', morale: m }; return true; }
  return false;
}
function startCouncil(s, first) {
  s.phase = 'council'; s.ready = { chancellor: false, general: false }; s.queue = [];
  for (const m of s.memos) if (m.req && !m.done && (s.turn - m.t >= 4 || (m.key === 'bandit' && !s.cities[m.city]?.bandits) || (m.key === 'garrison' && armiesAt(s, m.city).length) || (m.city && s.cities[m.city].owner !== ME && m.key !== 'need_troops'))) m.done = true; // 已解決或過時的請求自動了結
  for (const k in s.scouts) if (s.scouts[k] <= s.turn) delete s.scouts[k];
  if (!first) {
    if (s.xmas === 1 && addEvent(s, 'xmas')) s.xmas = 2;
    else if (s.xmas === 2 && s.turn % 4 === 3 && addEvent(s, 'xlantern')) s.xmas = 3;   // 第 16 版：收過賀禮後的第一個冬季送「雪夜燈市」
    if (s.suspicion >= 70 && rnd(s) < 0.35) addEvent(s, 'traitor', {}); else if (s.suspicion >= 40 && rnd(s) < 0.3) addEvent(s, 'slander', {});
    for (const n of atWar(s)) if (s.turn - s.nations[n].warSince >= 4 && troops(s, n) < troops(s) * 0.6 && rnd(s) < 0.18) { addEvent(s, 'peace', { nation: n }); break; }
    if (s.scenario !== 'tutorial' || s.turn >= 3) {
      const h = helper(s);
      for (const secret of [false, true]) {
        if (rnd(s) > (secret ? 0.25 : 0.62)) continue;
        const l = Object.entries(EVENTS).filter(([k, e]) => e.w && !!e.aud === secret && (!e.cond || e.cond(s, h)) && s.turn - (s.lastEvents[k] ?? -99) > 6);
        let t = l.reduce((x, [, e]) => x + e.w, 0) * rnd(s);
        for (const [k, e] of l) { t -= e.w; if (t <= 0) { if (addEvent(s, k)) s.lastEvents[k] = s.turn; break; } }
      }
    }
  }
  planNations(s, { rnd: () => rnd(s) });
}
// 親征戰場：由主控端（瀏覽器或伺服器）定時呼叫
export function tickBattle(s, dt) {
  if (!s.battle) return;
  stepBattle(s, dt); const b = s.battle;
  if (b.done && b.doneT > 2.5) { s.battle = null; s.phase = 'resolve'; applyFight(s, b.fight, b.outcome); pump(s); }
}

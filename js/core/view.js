// 資訊不對稱：依職位過濾狀態。伺服器只送過濾後的版本，前端拿不到對方的情報
import { ADJ, CITY } from './data.js';
import { outlook, nationMorale, population, troops, quotaMax, supplyRoute, vassalScore, dateText, eraName, capitalsHeld, cityMorale, proposalDesc, inCore, payable, farmHelp } from './engine.js';
import { total } from './combat.js';
import { familyView } from './family.js';
import { heroesView } from './heroes.js';
import { worksView } from './works.js';
const ME = 'jing', r1 = v => Math.round(v * 10) / 10;

export function visibleTo(s) { // 將軍的視野：我城、我軍鄰近一格、斥候
  const v = new Set();
  for (const c of Object.values(s.cities)) if (c.owner === ME || ['ally', 'vassal'].includes(s.nations[c.owner]?.status)) { v.add(c.id); if (c.owner === ME) for (const e of ADJ[c.id]) v.add(e.to); }
  for (const a of Object.values(s.armies)) if (a.owner === ME) { v.add(a.at); for (const e of ADJ[a.at]) v.add(e.to); }
  for (const id in s.scouts) { v.add(id); for (const e of ADJ[id]) v.add(e.to); }
  return v;
}
export function viewFor(s, role) {
  const gen = role === 'general', vis = visibleTo(s), f = outlook(s), caps = capitalsHeld(s);
  const v = {
    v: 1, role, scenario: s.scenario, difficulty: s.difficulty, timed: s.timed, turn: s.turn, date: dateText(s), era: eraName(s), phase: s.phase, gold: Math.round(s.gold), food: Math.round(s.food), prestige: Math.round(s.prestige), suspicion: Math.round(s.suspicion),
    morale: nationMorale(s), pop: Math.round(population(s)), troops: r1(troops(s)), quota: s.quota, quotaMax: quotaMax(s), mobilized: s.mobilized, tax: s.tax, edicts: s.edicts, reform: s.reform, reformCd: s.reformCd, amnestyCd: s.amnestyCd, discipline: s.discipline, capital: s.capital, envoys: s.envoys, dispatched: !!s.dispatched,
    forecast: { goldIn: Math.round(f.goldIn), goldOut: Math.round(f.goldOut), foodIn: Math.round(f.foodIn), foodOut: Math.round(f.foodOut), train: f.train }, ready: s.ready, autocracy: s.autocracy, autoCount: s.autoCount, caps, unified: s.unified,
    proposals: s.proposals.map(p => ({ ...p, desc: proposalDesc(s, p) })), events: s.events.filter(e => e.aud === 'both' || e.aud === role).map(e => ({ ...e, poor: { a: !payable(s, e.key, 'a'), b: !payable(s, e.key, 'b'), share: !!e.share && !payable(s, e.key, 'share') } })), memos: s.memos, spoils: s.spoils, stats: s.stats, history: s.history, over: s.over, lastSeal: s.lastSeal || null, battleReport: s.battleReport || null,
    log: s.log.filter(l => l.aud === 'both' || l.aud === role).slice(-70), cities: {}, armies: {}, nations: {}, convoys: gen ? [] : s.convoys, warCities: [], family: familyView(s), heroes: heroesView(s), works: worksView(s),
  };
  for (const n in s.nations) { const N = s.nations[n]; v.nations[n] = { id: n, status: N.status, rel: Math.round(N.rel), truce: N.truce, trade: N.trade, embargo: N.embargo, feud: N.feud, fallen: N.fallen, cities: Object.values(s.cities).filter(c => c.owner === n).length, vassal: vassalScore(s, n), str: gen ? troops(s, n) : null }; if (gen && !Object.values(s.cities).some(c => c.owner === n && vis.has(c.id))) v.nations[n].str = null; else if (gen) v.nations[n].str = Math.round(v.nations[n].str / 5) * 5; }
  for (const c of Object.values(s.cities)) {
    const mine = c.owner === ME, o = v.cities[c.id] = { id: c.id, owner: c.owner };
    if (mine) {
      Object.assign(o, { pop: Math.round(c.pop), wall: r1(c.wall), occupied: c.occupied, revolt: c.revolt, siege: c.siege ? { left: r1(c.siege.left) } : null, pacify: c.pacify, policy: c.policy, fortified: !!c.fortified });
      if (!gen) Object.assign(o, { warm: Math.round(c.warm), calm: Math.round(c.calm), loyal: Math.round(c.loyal), grain: Math.round(c.grain), eat: r1(c.pop * 0.1), order: Math.round(c.order), bandits: c.bandits, farm: c.farm, water: c.water, market: c.market, town: c.town, crop: c.crop, exempt: c.exempt, built: !!c.built, relieved: !!c.relieved, settled: !!c.settled });
      else { const here = Object.values(s.armies).some(a => a.owner === ME && a.at === c.id && !a.siegeOf); o.mood = c.revolt ? 'revolt' : here ? (cityMorale(c) < 38 ? 'bad' : cityMorale(c) < 58 ? 'ok' : 'good') : null; o.bandits = here ? c.bandits : undefined; }
    } else if (gen) { o.seen = vis.has(c.id); if (o.seen) Object.assign(o, { wall: r1(c.wall), siege: c.siege ? { left: r1(c.siege.left), by: c.siege.by } : null }); }
  }
  for (const a of Object.values(s.armies)) {
    if (a.owner === ME) {
      const o = v.armies[a.id] = { id: a.id, owner: ME, name: a.name, at: a.at, units: a.units, n: r1(total(a)), morale: Math.round(a.morale), train: r1(a.train), skill: a.skill, food: r1(a.food), seasons: r1(a.food / Math.max(0.1, total(a) * 0.5)), order: a.order, siegeOf: a.siegeOf, stance: a.stance, personal: a.personal, strat: a.strat, auto: a.auto, rest: a.rest >= s.turn, core: inCore(s, a), route: s.routes[a.id] || 'safe', farm: a.stance === 'farm' && !a.order ? Math.round(farmHelp(s, s.cities[a.at]) * 100) : 0 };
      if (!o.core || a.order) { const R = supplyRoute(s, a.id, o.route); o.supply = R ? { path: R.path, risk: Math.round(R.risk * 100) } : null; }
    } else if (gen && vis.has(a.at)) { const sc = s.scouts[a.at] !== undefined; v.armies[a.id] = { id: a.id, owner: a.owner, name: a.name, at: a.at, n: sc ? r1(total(a)) : Math.max(1, Math.round(total(a) / 5) * 5), units: sc ? a.units : null, morale: sc ? Math.round(a.morale) : null, siegeOf: a.siegeOf, order: sc && a.order ? a.order : null, approx: !sc }; }
    else if (!gen && a.siegeOf && s.cities[a.siegeOf].owner === ME) v.armies[a.id] = { id: a.id, owner: a.owner, name: a.name, at: a.at, n: null, siegeOf: a.siegeOf };
  }
  if (s.battle) { const b = s.battle; v.battle = { city: b.city, name: CITY[b.city].name, foe: b.foe, meAtt: b.meAtt, terrain: b.terrain, weather: b.weather, t: r1(b.t), wall: b.wall && { x: b.wall.x, hp: Math.round(b.wall.hp), max: b.wall.max, side: b.wall.side }, form: b.form, cd: Object.fromEntries(Object.entries(b.cd).map(([k, x]) => [k, Math.ceil(x)])), charge: b.charge > 0, fx: b.fx, done: b.done, result: b.result, speed: b.speed, comfort: b.fight.comfort, fire: !!b.fight.fire, buffs: b.buffs || [], units: b.units.filter(u => u.n > 0.05 && !u.gone).map(u => ({ id: u.id, side: u.side, k: u.k, mil: u.mil, n: r1(u.n), max: r1(u.max), x: Math.round(u.x), y: Math.round(u.y), m: Math.round(u.m), rout: !!u.rout, st: u.st > 0, o: u.side === 0 ? u.o : null })) }; }
  return v;
}

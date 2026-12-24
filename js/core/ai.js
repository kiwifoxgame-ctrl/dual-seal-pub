// 敵國 AI：每國依風格行動。季初擬定計畫（斥候可偵知），結算時執行
import { NATIONS, ADJ, CITY, CITIES, UNITS, DIFFICULTY, homeOf } from './data.js';
import { total, armyPower, cityDefense, sumUnits, surround } from './combat.js';
const ME = 'jing';
const citiesOf = (s, n) => Object.values(s.cities).filter(c => c.owner === n);
const armies = (s, n) => Object.values(s.armies).filter(a => a.owner === n);
const enemies = (s, n) => (s.nations[n].status === 'war' ? [ME] : []).concat(s.nations[n].feud);
// 募兵比例（大局三國原本缺漏 → 兵力上限 NaN、整局不補兵，反饋 #57）
const RECRUIT = { man: 0.1, shuo: 0.115, yao: 0.12, lan: 0.09, yan: 0.1, cang: 0.09, xuan: 0.095, ling: 0.085, xi: 0.075 };
const NERVE = { cavalry: 0.95, raider: 0.8, empire: 1.15, rich: 1.35, trader: 1.3, turtle: 1.9 };

export function planNations(s, h) {
  const q = s.turn % 4;
  for (const n in s.nations) {
    const N = s.nations[n]; if (N.status === 'vassal') { for (const a of armies(s, n)) a.order = null; continue; }
    const foes = enemies(s, n).filter(f => f === ME || citiesOf(s, f).length), cs = citiesOf(s, n); if (!cs.length) continue;
    const front = cs.filter(c => ADJ[c.id].some(e => foes.includes(s.cities[e.to]?.owner))), cap = CITIES.find(c => homeOf(s, c.id) === n && c.capital).id;
    for (const a of armies(s, n)) {
      if (a.siegeOf) { if (!foes.includes(s.cities[a.siegeOf]?.owner)) { const t = s.cities[a.siegeOf]; a.siegeOf = null; a.order = null; if (t && !Object.values(s.armies).some(x => x.siegeOf === t.id)) t.siege = null; } continue; }
      a.order = null; if (!foes.length) { if (a.at !== cap && h.rnd() < 0.1) retreatToBorder(s, a, cs, h); continue; }
      // 評估相鄰敵城
      let best = null, bv = 0;
      for (const e of ADJ[a.at]) {
        const c = s.cities[e.to]; if (!c || !foes.includes(c.owner)) continue;
        const defs = Object.values(s.armies).filter(x => x.at === c.id && x.owner === c.owner && !x.siegeOf);
        const mates = armies(s, n).filter(x => x.at === a.at && !x.siegeOf), P = armyPower(mates, sumUnits(defs), { atk: true, terrain: CITY[c.id].terrain, waterRoute: e.water }) * surround(s, c.id, n), D = cityDefense(s, c.id, defs, sumUnits(mates));
        let v = P / Math.max(1, D) / (NERVE[N.style] || 1) * (c.id === s.capital ? 1.05 : 1); if (N.style === 'cavalry') v *= q === 2 ? 1.25 : q === 3 ? 0.7 : 0.95; else if (q === 3) v *= 0.8; if (N.sown) v *= 0.8;
        if (v > bv) { bv = v; best = c; }
      }
      const alone = armies(s, n).filter(x => x.at === a.at).length === 1, keep = a.at === cap && alone && N.style !== 'raider' && N.style !== 'cavalry';
      const p = { cavalry: 0.75, raider: 0.55, empire: 0.6, rich: 0.3, trader: 0.3, turtle: 0.15 }[N.style] * ({ easy: 0.7, normal: 1, hard: 1.2 }[s.difficulty]);
      if (best && bv > 1 && h.rnd() < p && !keep && s.turn > 1) { a.order = { to: best.id, mode: 'assault', raid: N.style === 'raider' }; continue; }
      if (keep) continue;
      // 往最受威脅的邊城集結
      if (front.length && !front.some(c => c.id === a.at)) { const t = front[Math.floor(h.rnd() * front.length)]; a.order = { to: t.id, mode: 'assault' }; } else if (front.length > 1 && h.rnd() < 0.25) { const t = front[Math.floor(h.rnd() * front.length)]; if (t.id !== a.at) a.order = { to: t.id, mode: 'assault' }; }
    }
  }
}
function retreatToBorder(s, a, cs, h) { const t = cs[Math.floor(h.rnd() * cs.length)]; if (t.id !== a.at && t.owner === a.owner) a.order = { to: t.id, mode: 'assault' }; }

export function nationEconomy(s, h) {
  const foe = DIFFICULTY[s.difficulty].foe, q = s.turn % 4, mineN = citiesOf(s, ME).length;
  for (const n in s.nations) {
    const N = s.nations[n], cs = citiesOf(s, n); if (!cs.length) continue;
    for (const z of armies(s, n)) if (total(z) < 0.05) { delete s.armies[z.id]; const t = z.siegeOf && s.cities[z.siegeOf]; if (t && !Object.values(s.armies).some(x => x.siegeOf === t.id)) t.siege = null; } // 舊存檔留下的空軍隊（反饋 #128）
    if (N.status === 'truce' && --N.truce <= 0) { N.status = 'peace'; h.log(`與${h.name(n)}的停戰已到期。`, 'both'); }
    if (N.embargo) N.embargo--; if (N.sown) N.sown--;
    for (const c of cs) { c.grain = Math.min(c.pop * 0.5, c.grain + c.pop * 0.08); if (c.wall < CITY[c.id].wall && h.rnd() < 0.25) c.wall = Math.min(CITY[c.id].wall, c.wall + 1); c.revolt = 0; c.harvest = 1; if (c.pop < c.pop0) c.pop += 0.5; for (const k of ['warm', 'calm', 'loyal']) c[k] += (60 - c[k]) * 0.15; }
    // 募兵
    const cap = cs.reduce((t, c) => t + c.pop, 0) * (RECRUIT[n] ?? 0.1) * foe * 1.12 * (1 + Math.min(0.5, s.turn * 0.008)) * (N.fallen ? 0.5 : 1), have = armies(s, n).reduce((t, a) => t + total(a), 0);
    if (have < cap && !N.embargo && N.status !== 'vassal') {
      const add = Math.min(cap - have, Math.max(1, cap * 0.07)), home = cs.filter(c => !c.siege); if (home.length) {
        const list = armies(s, n).filter(a => !a.siegeOf && !s.cities[a.at].siege), a = list.length && (add < 1 || list.length >= cs.length || h.rnd() < 0.75) ? list[Math.floor(h.rnd() * list.length)] : null, pre = NATIONS[n].prefer, sum = Object.values(pre).reduce((x, y) => x + y, 0);
        const tgt = a || (add < 1 ? armies(s, n)[0] : null) || spawn(s, n, (home.find(c => CITY[c.id].capital && homeOf(s, c.id) === n) || home[0]).id); if (tgt !== a && add < 1 && !total(tgt)) add1(tgt, pre); else for (const k in pre) tgt.units[k] = Math.round(((tgt.units[k] || 0) + add * pre[k] / sum) * 10) / 10; for (const k in tgt.units) if (!UNITS[k]) delete tgt.units[k];
      }
    }
    if (N.status === 'vassal') { if (s.prestige < 12 && h.rnd() < 0.04) { N.status = 'peace'; N.rel = 0; h.log(`${h.name(n)}見靖國威望已衰，不再稱臣。`, 'both', 'bad'); } continue; }
    // 關係漂移與宣戰
    N.rel += Math.sign(NATIONS[n].rel - N.rel) * (N.status === 'ally' ? 0.3 : 0.6);
    if (N.status === 'ally') { if (N.rel < 10) { N.status = 'peace'; h.log(`${h.name(n)}解除盟約。`, 'both', 'bad'); } continue; }
    if (N.status === 'peace' && s.turn >= 1) {
      const touch = cs.some(c => ADJ[c.id].some(e => s.cities[e.to]?.owner === ME));
      let p = touch ? NATIONS[n].aggro * 0.16 * (1 - N.rel / 60) : 0; if (N.style === 'cavalry') p *= q === 1 ? 2.4 : 0.5; if (N.style === 'empire') p += touch && mineN >= 14 ? 0.12 : 0; if (N.rel > 25) p = 0; if (s.turn < 4) p *= 0.5; if (s.scenario === 'standard' && N.style === 'empire' && s.turn < 12) p *= 0.15;
      if (Object.values(s.nations).filter(x => x.status === 'war').length >= 2) p *= 0.3; p *= { easy: 0.6, normal: 1, hard: 1.2 }[s.difficulty];
      if (h.rnd() < p) h.declare(n);
    }
    // 列國相爭
    for (const o in s.nations) { if (o <= n || s.nations[o].status === 'vassal' || !citiesOf(s, o).length) continue; const f = N.feud.includes(o), touch = cs.some(c => ADJ[c.id].some(e => s.cities[e.to]?.owner === o)); if (!f && touch && h.rnd() < 0.015 * (NATIONS[n].aggro + NATIONS[o].aggro)) { h.feud(n, o, true); h.log(`${h.name(n)}與${h.name(o)}交兵。`, 'both'); } else if (f && h.rnd() < 0.12) { h.feud(n, o, false); h.log(`${h.name(n)}與${h.name(o)}罷兵。`, 'both'); } }
  }
}
// 補兵不足一千又無軍可併：湊成一千的偏好兵種，不建空軍隊（反饋 #128）
function add1(a, pre) { const k = Object.keys(pre).sort((x, y) => pre[y] - pre[x])[0]; a.units[k] = 1; }
function spawn(s, n, at) { const id = 'a' + s.nextId++; return (s.armies[id] = { id, owner: n, at, units: {}, morale: 65, train: 1, food: 0, skill: 2, name: NATIONS[n].name + '將', order: null, siegeOf: null, stance: 'garrison', personal: false, strat: 'none', auto: true, hungry: 0, away: 0 }); }

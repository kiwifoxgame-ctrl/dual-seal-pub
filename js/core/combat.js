// 戰力與自動戰鬥結算（純函式）
import { UNITS, TERRAIN, CITY, ADJ } from './data.js';
import { guardDefense } from './family.js';
import { heroIs } from './heroes.js';
import { workIs } from './works.js';
export const total = a => Object.values(a.units).reduce((x, y) => x + y, 0);
export const sumUnits = as => { const u = {}; for (const a of as) for (const k in a.units) u[k] = (u[k] || 0) + a.units[k]; return u; };
const share = (u, k) => { const t = Object.values(u).reduce((x, y) => x + y, 0); return t ? (u[k] || 0) / t : 0; };

export function terrainMul(type, terrain, atk) {
  if (type === 'cav') return { plain: 1.2, desert: 1.1, mountain: 0.7, water: 0.75 }[terrain];
  if (type === 'navy') return terrain === 'water' ? 1.5 : 0.6;
  if (type === 'arc' && terrain === 'mountain' && !atk) return 1.2;
  return 1;
}
export function armyPower(as, foeUnits, { atk, terrain, waterRoute, quality = 1 }) {
  let p = 0;
  for (const a of as) {
    let q = 0;
    for (const k in a.units) {
      const U = UNITS[k]; let m = terrainMul(k, terrain, atk);
      if (U.beats) m *= 1 + 0.35 * share(foeUnits, U.beats);
      if (waterRoute && atk && k !== 'navy') m *= 0.7;
      q += a.units[k] * (atk ? U.atk : U.def) * m;
    }
    p += q * (0.5 + a.morale / 200) * (1 + a.train * 0.1) * (0.92 + a.skill * 0.05) * (a.weak || 1);
  }
  return p * quality;
}
export const wallEff = (wall, units) => Math.max(0, wall - (units.siege || 0) * 0.35);
export function cityDefense(s, city, defs, attUnits) {
  const c = s.cities[city], d = CITY[city];
  const militia = c.pop * (d.capital ? (c.owner === 'jing' ? 0.12 : 0.08) : 0.05) * 8 * (c.revolt ? 0 : 1);
  const p = armyPower(defs, attUnits, { atk: false, terrain: d.terrain, quality: s.nations[c.owner]?.style === 'turtle' ? 1.2 : 1 });
  return (p + militia) * TERRAIN[d.terrain].def * (1 + wallEff(c.wall, attUnits) * 0.15) * guardDefense(s, city) * (c.owner === 'jing' && heroIs(s, 'mo') ? 1.15 : 1) * (c.owner === 'jing' && workIs(s, 'wall') ? 1.2 : 1);
}
export function surround(s, city, owner) {
  const n = ADJ[city].filter(e => s.cities[e.to] && s.cities[e.to].owner === owner).length;
  return n >= 3 ? 1.25 : n === 2 ? 1.12 : 1;
}
export function autoResolve(ratio) {
  const r = Math.max(0.15, Math.min(6, ratio));
  const al = Math.min(0.75, Math.max(0.03, 0.2 / r)), dl = Math.min(0.85, Math.max(0.04, 0.22 * r));
  return { attLoss: al, defLoss: dl, result: r > 1.2 ? 'win' : r > 0.72 ? 'hold' : 'repelled' };
}

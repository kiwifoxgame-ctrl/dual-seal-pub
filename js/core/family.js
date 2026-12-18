// 家族：相國、大將軍各自的伴侶與子嗣。伴侶只有加成、永不離心；子嗣成年後可監管一城
import { CITY } from './data.js';
const ME = 'jing', ROLES = ['chancellor', 'general'], clamp = (v, a = 0, b = 100) => Math.max(a, Math.min(b, v));
export const SPOUSE = {
  chancellor: {
    chijia: { name: '持家有道', desc: '全國稅賦、商稅 +8%' },
    renxin: { name: '仁心濟世', desc: '每季各城溫飽 +1.5' },
    shuxiang: { name: '書香門第', desc: '子嗣文才 +1；每季威望 +0.5' },
  },
  general: {
    jiangmen: { name: '將門之後', desc: '每季全軍士氣 +2' },
    jingsuan: { name: '精打細算', desc: '徵兵花費 −12%' },
    haoxia: { name: '任俠尚武', desc: '子嗣武略 +1；駐軍之城治安 +3' },
  },
};
export const ADULT = 8, MAXKIDS = 3, WED = 15, GAP = 4; // 成年所需季數、子嗣上限、聘禮、兩胎至少相隔季數
export const HOUSE = { chancellor: '相府', general: '將府' };
const SPN = ['婉清', '雲舒', '若蘅', '靜姝', '明徽', '照影', '疏桐', '令儀', '君陌', '行之', '子衿', '清晏'], KIDN = ['承安', '懷瑾', '明遠', '知微', '若谷', '思齊', '允恭', '定方', '長庚', '昭寧', '雲崢', '令月', '持盈', '守拙'];
export function fam(s) { return s.family ||= { chancellor: { spouse: null, kids: [], last: -9 }, general: { spouse: null, kids: [], last: -9 }, n: 0, union: null }; }
export const spouseIs = (s, k) => !!s.family && ROLES.some(r => s.family[r].spouse?.k === k);
export const kidsOf = s => (s.family ? ROLES.flatMap(r => s.family[r].kids.map(k => ({ ...k, role: r }))) : []);
export const isAdult = (s, k) => s.turn - k.born >= ADULT;
export function guardian(s, city) { if (!s.family || s.cities[city]?.owner !== ME) return null; for (const r of ROLES) for (const k of s.family[r].kids) if (k.city === city) return k; return null; }
// 監管加成：文才增產出，武略增城防
export const guardYield = (s, city) => { const g = guardian(s, city); return g ? 1 + 0.04 * g.wen : 1; };
export const guardDefense = (s, city) => { const g = guardian(s, city); return g ? 1 + 0.05 * g.wu : 1; };
const pick = (h, l, used) => { const f = l.filter(n => !used.includes(n)); return (f.length ? f : l)[Math.floor(h.rnd() * (f.length || l.length))]; };
export const ACTIONS = {
  marry(s, a, role, h) {
    const F = fam(s)[role]; if (F.spouse) return '已有伴侶'; if (typeof a.v !== 'string' || !Object.hasOwn(SPOUSE[role], a.v)) return '無此人選'; if (s.gold < WED) return `金不足（需 ${WED}）`;
    s.gold -= WED; F.spouse = { k: a.v, name: pick(h, SPN, ROLES.map(r => s.family[r].spouse?.name)), t: s.turn }; F.last = s.turn - GAP + 2;
    h.log(`${h.role(role)}與${F.spouse.name}成婚（${SPOUSE[role][a.v].name}）。`, 'both', 'good');
  },
  ward(s, a, role) { // 派子嗣監管某城；city 留空為召回
    const F = fam(s)[role], k = F.kids.find(x => x.id === a.kid); if (!k) return '無此子嗣'; if (!isAdult(s, k)) return '尚未成年';
    if (a.city == null || a.city === '') { k.city = null; return; }
    const c = typeof a.city === 'string' && Object.hasOwn(s.cities, a.city) ? s.cities[a.city] : null; if (!c || c.owner !== ME) return '只能監管我國城池'; if (c.siege) return '城池被圍，無法赴任';
    const g = guardian(s, c.id); if (g && g.id !== k.id) return `此城已由${g.name}監管`; k.city = c.id;
  },
};
// 每季結算：失城召回、伴侶加成、生育、成年
export function familySeason(s, h) {
  const F = fam(s);
  for (const r of ROLES) for (const k of F[r].kids) if (k.city && s.cities[k.city]?.owner !== ME) { h.log(`${CITY[k.city].name}失守，${k.name}退回都城。`, 'both', 'bad'); k.city = null; }
  if (spouseIs(s, 'shuxiang')) s.prestige = clamp(s.prestige + 0.5);
  if (spouseIs(s, 'jiangmen')) for (const a of Object.values(s.armies)) if (a.owner === ME) a.morale = clamp(a.morale + 2);
  for (const r of ROLES) {
    const f = F[r]; if (!f.spouse) continue;
    for (const k of f.kids) if (s.turn + 1 - k.born === ADULT) h.log(`${HOUSE[r]}${k.name}已成年，可派往監管一城。`, 'both', 'good');
    if (f.kids.length >= MAXKIDS || s.turn - f.last < GAP || h.rnd() > 0.3) continue;
    const st = () => 1 + Math.floor(h.rnd() * 3), k = { id: 'k' + (++F.n), name: pick(h, KIDN, kidsOf(s).map(x => x.name)), born: s.turn, wen: st(), wu: st(), city: null };
    if (r === 'chancellor') k.wen++; else k.wu++; if (spouseIs(s, 'shuxiang') && r === 'chancellor') k.wen++; if (spouseIs(s, 'haoxia') && r === 'general') k.wu++;
    k.wen = Math.min(5, k.wen); k.wu = Math.min(5, k.wu); f.kids.push(k); f.last = s.turn;
    h.log(`${HOUSE[r]}添丁：${k.name}出生（文 ${k.wen}・武 ${k.wu}）。`, 'both', 'good');
  }
}
// 兩家聯姻（雙璽提案）：各出一名成年且未婚配的子嗣
export const unionReady = s => !!s.family && !s.family.union && ROLES.every(r => s.family[r].kids.some(k => isAdult(s, k) && !k.wed));
export function union(s, h) {
  const F = fam(s), p = ROLES.map(r => F[r].kids.find(k => isAdult(s, k) && !k.wed)); if (p.some(k => !k)) return; for (const k of p) k.wed = true; F.union = s.turn;
  s.suspicion = clamp(s.suspicion - 20); s.prestige = clamp(s.prestige + 3); h.log(`相府${p[0].name}與將府${p[1].name}結為連理，兩家自此一體。（猜忌 −20）`, 'both', 'good');
}
export function familyView(s) {
  const F = s.family; if (!F) return null;
  return { union: F.union, ready: unionReady(s), ...Object.fromEntries(ROLES.map(r => [r, { spouse: F[r].spouse && { k: F[r].spouse.k, name: F[r].spouse.name }, kids: F[r].kids.map(k => ({ id: k.id, name: k.name, wen: k.wen, wu: k.wu, age: s.turn - k.born, adult: isAdult(s, k), city: k.city, wed: !!k.wed })) }])) };
}

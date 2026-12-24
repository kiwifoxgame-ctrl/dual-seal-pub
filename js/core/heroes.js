// 群英：遊歷四方的名士名將。相國延攬文臣、大將軍延攬武將，各至多兩位在任；每位每季支俸
const ROLES = ['chancellor', 'general'], clamp = (v, a = 0, b = 100) => Math.max(a, Math.min(b, v));
export const HEROES = {
  guan: { name: '管叔衡', title: '治粟內史', side: 'chancellor', desc: '全國糧產 +10%', say: '倉廩實，而後可言天下。' },
  su: { name: '蘇合璧', title: '縱橫行人', side: 'chancellor', desc: '每季使節 +1；未交戰之國關係每季 +1', say: '三寸之舌，可當十萬之師。' },
  yan: { name: '嚴守正', title: '鐵面御史', side: 'chancellor', desc: '各城治安每季 +2；猜忌每季多降 0.5', say: '法不阿貴，繩不撓曲。' },
  tao: { name: '陶知節', title: '天下大賈', side: 'chancellor', desc: '全國商稅 +15%', say: '人棄我取，人取我予。' },
  huo: { name: '霍驍', title: '驃騎將軍', side: 'general', desc: '我軍進攻戰力 +8%', say: '敵未滅，何以家為！' },
  mo: { name: '墨守一', title: '守城宗師', side: 'general', desc: '我國城池城防 +15%', say: '城在，人在。' },
  sun: { name: '孫若微', title: '帷幄軍師', side: 'general', desc: '全軍訓練每季 +0.15、士氣 +1', say: '勝兵先勝，而後求戰。' },
  qi: { name: '祁素問', title: '隨軍醫正', side: 'general', desc: '我軍交戰折損 −15%', say: '救一卒，便多一分勝算。' },
};
export const HIRE = 30, PAY = 3, SLOTS = 2, FIRST = 2, WAIT = 5; // 延攬花費、每季俸祿、每職在任上限、最早來投季、最久幾季必有人來
export function heroes(s) { return s.heroes ||= { pool: [], chancellor: [], general: [], last: 0 }; }
const held = s => (s.heroes ? [...s.heroes.chancellor, ...s.heroes.general] : []);
/** 延攬花費：察舉制（第 25 版）減半 */
export const hireCost = r => (r === 'chaju' ? HIRE / 2 : HIRE);
export const heroIs = (s, k) => !!s.heroes && (s.heroes.chancellor.includes(k) || s.heroes.general.includes(k));
export const heroPay = s => held(s).length * PAY;
/** 我軍折損係數（祁素問） */
export const heroLoss = s => (heroIs(s, 'qi') ? 0.85 : 1);
export const ACTIONS = {
  hire(s, a, role, h) {
    const H = heroes(s), X = typeof a.v === 'string' && Object.hasOwn(HEROES, a.v) ? HEROES[a.v] : null; if (!X || !H.pool.includes(a.v)) return '此人不在都城';
    if (X.side !== role) return `${X.name}須由${h.role(X.side)}延攬`; if (H[role].length >= SLOTS) return `在任已滿 ${SLOTS} 位，請先辭退一位`; const cost = hireCost(s.reform); if (s.gold < cost) return `金不足（需 ${cost}）`;
    s.gold -= cost; H.pool = H.pool.filter(k => k !== a.v); H[role].push(a.v); if (a.v === 'su' && !s.suEnvoy) { s.envoys++; s.suEnvoy = true; } // 當季只加一次：辭退再延攬不能重複拿使節（反饋 #81）
    h.log(`${h.role(role)}延攬${X.title}${X.name}入朝：「${X.say}」`, 'both', 'good');
  },
  dismiss(s, a, role, h) {
    const H = heroes(s); if (!H[role].includes(a.v)) return '此人不在你麾下'; H[role] = H[role].filter(k => k !== a.v); H.pool.push(a.v);
    h.log(`${HEROES[a.v].name}辭官，暫居都城。`);
  },
};
/** 每季結算：在任者的加成、名士來投。俸祿在 engine 的 forecast 一併扣 */
export function heroSeason(s, h) {
  const H = heroes(s);
  if (heroIs(s, 'su')) for (const n in s.nations) { const N = s.nations[n]; if (N.status !== 'war') N.rel = clamp(N.rel + 1, -100, 100); }
  if (heroIs(s, 'yan')) s.suspicion = clamp(s.suspicion - 0.5);
  if (heroIs(s, 'sun')) for (const a of Object.values(s.armies)) if (a.owner === 'jing') { a.train = Math.min(3, a.train + 0.15); a.morale = clamp(a.morale + 1); }
  if (s.scenario === 'tutorial' || s.turn < FIRST) return;
  const out = Object.keys(HEROES).filter(k => !H.pool.includes(k) && !heroIs(s, k)); if (!out.length) return;
  if (s.turn - H.last < (s.reform === 'chaju' ? 3 : WAIT) && h.rnd() > (s.reform === 'chaju' ? 0.4 : 0.25)) return;
  const k = out[Math.floor(h.rnd() * out.length)], X = HEROES[k]; H.pool.push(k); H.last = s.turn;
  h.log(`${X.title}${X.name}遊歷至都城，${h.role(X.side)}可於「群英」延攬。`, 'both', 'good');
}
export function heroesView(s) { const H = s.heroes; return H ? { pool: [...H.pool], chancellor: [...H.chancellor], general: [...H.general] } : null; }

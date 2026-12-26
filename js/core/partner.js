// AI 搭檔：忠臣型 / 保守型 / 激進型。只透過 act() 行動，與真人遵守同一套規則
import { act, payable, mine, armiesOf, armiesAt, atWar, alive, troops, population, quotaMax, forecast, nationMorale, cityMorale, season, buildCost, wallCost, supplyRoute, vassalScore, VASSAL_NEED, inCore, capitalOf, rnd, friendly, pathFind } from './engine.js';
import { ADJ, CITY, MEMO, UNITS, other } from './data.js';
import { total, armyPower, cityDefense, sumUnits, surround } from './combat.js';
import { isAdult, guardian, unionReady } from './family.js';
import { HEROES, SLOTS } from './heroes.js';
import { NEED, FUND, crewOk, workIs, workReady } from './works.js';
const ME = 'jing';

const say = (s, r, o) => { if (!(o.key && s.memos.some(m => m.by === r && m.key === o.key && m.city === (o.city || null) && (m.req ? !m.done : s.turn - m.t < 3) && s.turn - m.t < 4)) && !s.memos.some(m => m.by === r && m.t === s.turn && m.key === (o.key || null) && m.city === (o.city || null) && (o.text || '') === m.text)) act(s, r, { type: 'memo', ...o }); };
const isFront = (s, id) => ADJ[id].some(e => s.nations[s.cities[e.to]?.owner]?.status === 'war');
const isBorder = (s, id) => ADJ[id].some(e => s.cities[e.to] && s.cities[e.to].owner !== ME && s.nations[s.cities[e.to].owner].status !== 'vassal');
const requests = (s, r) => s.memos.filter(m => m.by === other(r) && m.req && !m.done);

// 每次狀態改變後呼叫；回傳是否有動作。human：另一席是否為真人
export function partnerStep(s, role, persona, human = true) {
  if (s.over) return false;
  if (s.phase === 'battle') return battleAI(s, role);
  let did = false;
  for (const e of [...s.events]) { if (e.aud !== 'both' && e.aud !== role) continue; if (e.votes[role]) { const h = e.votes[other(role)]; if (h && h !== e.votes[role] && persona === 'loyal') { act(s, role, { type: 'vote', id: e.id, v: h }); did = true; } continue; } let h = e.votes[other(role)], v = e.aud !== 'both' ? (s.rng & 1 && persona === 'bold' ? 'a' : 'share') : h && persona === 'loyal' ? h : pickVote(s, e, persona); if (v !== 'share' && !payable(s, e.key, v)) v = v === 'a' ? 'b' : 'a'; if (e.aud === 'both' && human && persona === 'loyal' && !h) continue; act(s, role, { type: 'vote', id: e.id, v }); did = true; }
  for (const p of [...s.proposals]) { if (!s.proposals.includes(p) || p.stamps[role] || p.veto[role]) continue; if (p.by === 'court' && human && !p.stamps[other(role)]) { if (s.phase !== 'seal' || !s.ready[other(role)]) continue; } const ok = judge(s, p, role, persona); if (ok) act(s, role, { type: 'stamp', id: p.id }); else { act(s, role, { type: 'veto', id: p.id }); say(s, role, { text: `「${p.name}」${why(s, p)}` }); } did = true; }
  if (s.ready[role]) return did;
  if (s.phase === 'govern' && human && !s.ready[other(role)]) return quickReply(s, role) || did; // 真人尚在施政：先讓真人用錢，只即時回應請求
  if (s.phase === 'govern') { role === 'chancellor' ? chancellor(s, persona) : general(s, persona); suggest(s, role, persona); }
  if (role === 'general') for (const p of [...s.spoils]) { const poor = s.gold < 40; act(s, role, { type: 'spoils', id: p.id, v: poor ? 'treasury' : 'army' }); }
  act(s, role, { type: 'ready' }); return true;
}
function quickReply(s, role) {
  let did = false;
  for (const r of requests(s, role)) {
    if (role === 'chancellor') {
      let ok = true;
      if (r.key === 'need_men') ok = s.quota < 20 && nationMorale(s) > 42 && !act(s, role, { type: 'quota', v: s.quota + 5 });
      else if (r.key === 'need_food') { const a = armiesOf(s, ME).find(x => x.at === r.city || x.siegeOf === r.city) || armiesOf(s, ME).sort((x, y) => x.food / total(x) - y.food / total(y))[0]; ok = !!a && (!act(s, role, { type: 'dispatch', army: a.id }) || !act(s, role, { type: 'convoy', army: a.id, amount: Math.ceil(total(a) * 0.8) })); }
      else if (r.key === 'pacify') { const c = s.cities[r.city]; ok = !!c?.occupied && (c.pacify || !act(s, role, { type: 'pacify', city: c.id })); }
      else if (r.key === 'need_gold') ok = s.gold > 30; else continue;
      say(s, role, { key: ok ? 'agree' : 'refuse' });
    } else { // 將軍：記下請求，軍令於施政結束時下達
      if (!['garrison', 'bandit', 'need_troops'].includes(r.key)) { act(s, role, { type: 'memodone', id: r.id }); continue; }
      if (r.ack) continue; r.ack = true; say(s, role, { text: r.city ? `得令，即調兵馬往${CITY[r.city].name}。` : '得令。' }); did = true; continue;
    }
    act(s, role, { type: 'memodone', id: r.id }); did = true;
  }
  return did;
}
export function persuade(s, role, persona, id) { // 「懇談」：每案一次，說服 AI 改變立場
  const e = s.events.find(x => x.id === id), p = s.proposals.find(x => x.id === id); if (!e && !p) return '無此案'; s.talked ||= {}; if (s.talked[id]) return '話已說盡，對方仍不為所動'; s.talked[id] = 1;
  if (rnd(s) < { loyal: 1, cautious: 0.55, bold: 0.5 }[persona]) { if (e) act(s, role, { type: 'vote', id, v: e.votes[other(role)] || 'a' }); else if (!p.stamps[role]) act(s, role, { type: 'stamp', id }); say(s, role, { text: '卿言有理，便依此議。' }); } else say(s, role, { text: '此事關乎社稷，恕難從命。' }); return null;
}
function pickVote(s, e, persona) {
  const fix = { harvest: s.food < 60 ? 'b' : 'a', drought: s.food > 45 ? 'a' : 'b', flood: s.gold > 45 ? 'a' : 'b', merchants: s.gold > 110 && persona !== 'cautious' ? 'a' : 'b', plague: s.gold > 35 ? 'a' : 'b', refugees: s.food > 35 ? 'a' : 'b', peace: persona === 'bold' ? 'b' : 'a', heir: persona === 'bold' ? 'b' : 'a', slander: 'a', traitor: 'a', petition: 'a', talent: 'a', deserters: nationMorale(s) < 55 || persona === 'cautious' ? 'a' : 'b', locust: 'a', granary: persona === 'cautious' && s.gold < 60 ? 'b' : 'a', exam: s.gold > 40 ? 'a' : 'b', rhyme: s.gold > 25 ? 'a' : 'b', comet: persona === 'bold' ? 'b' : 'a', xlantern: s.gold > 30 ? 'a' : 'b', blizzard: s.gold > 40 && s.food > 40 ? 'a' : 'b', salt: s.gold < 40 ? 'a' : 'b', hunt: s.gold > 40 && persona !== 'cautious' ? 'a' : 'b' }[e.key]; return fix || 'a';
}
const warReady = (s, n, k) => { const st = troops(s), en = troops(s, n); return st > en * k && s.food > st * 0.9 && nationMorale(s) > 48; };
function judge(s, p, role, persona) {
  if (p.by === role) return true; const a = p.args, m = nationMorale(s);
  switch (p.type) {
    case 'war': return warReady(s, a.nation, { loyal: 0.6, cautious: 1.25, bold: 0.5 }[persona]);
    case 'peace': return persona !== 'bold' || troops(s) < troops(s, a.nation);
    case 'mobilize': return persona === 'bold' ? m > 45 : persona === 'loyal' ? m > 50 : m > 62 && atWar(s).length > 0;
    case 'reform': return persona !== 'cautious' || s.gold > 100; case 'vassal': return vassalScore(s, a.nation) >= VASSAL_NEED; case 'capital': return persona === 'loyal'; case 'work': return persona !== 'cautious' || s.gold > 80;
    case 'policy': { const best = s.gold >= 45 && s.food >= 25 ? 'huairou' : 'junguan'; const human = p.stamps[other(role)]; return human ? a.key !== 'qianmin' || persona === 'loyal' : a.key === best; }
    case 'captive': return p.stamps[other(role)] ? a.key !== 'execute' || persona !== 'cautious' : a.key === 'recruit'; default: return true;
  }
}
function why(s, p) { return { war: '糧未足、兵未精，此時開戰恐非良機。', mobilize: '民力已疲，不宜總動員。', reform: '國庫不豐，變法宜緩。', work: '國庫不豐，大工宜緩。', vassal: '威勢未至，徒招其辱。', peace: '敵勢將頹，正當一鼓作氣！', policy: '我以為另有善策。', captive: '殺降不祥，請三思。', capital: '遷都動搖國本。' }[p.type] || '容後再議。'; }
function suggest(s, role, persona) { // 主動提案
  if (s.proposals.filter(p => p.by === role).length) return;
  if (s.unified) return;
  const ns = Object.keys(s.nations).filter(n => alive(s, n) && s.nations[n].status !== 'vassal'), can = (type, args) => !act(s, role, { type: 'propose', p: { type, args } });
  for (const n of ns) if (vassalScore(s, n) >= VASSAL_NEED + 2 && s.prestige >= 10 && can('vassal', { nation: n })) return;
  if (role === 'chancellor' && !s.reformCd && s.gold > 150) { const want = atWar(s).length ? 'tuntian' : 'juntian'; if (s.reform === 'jiufa' && can('reform', { key: want })) return; }
  if (role === 'chancellor' && s.turn >= 4 && s.gold > 110 && s.food > troops(s)) { const k = [atWar(s).length ? 'wall' : 'academy', 'canal', 'altar', 'academy', 'wall'].find(k => !workIs(s, k)); if (workReady(s, k) && can('work', { key: k })) return; } // 大工：府庫充盈才提
  for (const n of ns) { const N = s.nations[n]; if (N.status === 'war' && persona !== 'bold' && troops(s) < troops(s, n) * 0.6 && s.gold > 40 && s.turn - N.warSince >= 3 && can('peace', { nation: n })) return; if (['peace', 'truce'].includes(N.status) && N.rel >= 40 && persona !== 'bold' && can('ally', { nation: n })) return; }
  const reach = ns.filter(n => ['peace'].includes(s.nations[n].status) && s.nations[n].rel < 30 && mine(s).some(c => ADJ[c.id].some(e => s.cities[e.to]?.owner === n))).sort((a, b) => troops(s, a) - troops(s, b)), k = { loyal: 1.0, cautious: 1.4, bold: 0.8 }[persona];
  if (atWar(s).length === 0 && reach.length && s.turn >= 3 && warReady(s, reach[0], k) && season(s) !== 3) can('war', { nation: reach[0] });
}
// 家事：成婚、派成年子嗣監管城池、提議聯姻
function household(s, role, persona) {
  const F = s.family?.[role]; if (!F) return;
  if (!F.spouse && s.gold >= 45) act(s, role, { type: 'marry', v: { chancellor: { loyal: 'renxin', cautious: 'chijia', bold: 'shuxiang' }, general: { loyal: 'jiangmen', cautious: 'jingsuan', bold: 'haoxia' } }[role][persona] });
  for (const k of F.kids) if (isAdult(s, k) && !k.city) { const l = mine(s).filter(c => !guardian(s, c.id) && !c.siege).sort((a, b) => (role === 'general' ? isFront(s, b.id) - isFront(s, a.id) : 0) || b.pop - a.pop); if (l[0]) act(s, role, { type: 'ward', kid: k.id, city: l[0].id }); }
  if (unionReady(s) && !s.proposals.some(p => p.type === 'union')) act(s, role, { type: 'propose', p: { type: 'union', args: {} } });
  const H = s.heroes; if (H && H[role].length < SLOTS && s.gold >= 90) { const k = H.pool.find(k => HEROES[k].side === role); if (k) act(s, role, { type: 'hire', v: k }); } // 群英：有餘裕就延攬
}
function chancellor(s, persona) {
  household(s, 'chancellor', persona);
  const A = a => act(s, 'chancellor', a), f = () => forecast(s), m = nationMorale(s), war = atWar(s).length > 0;
  const yearFood = troops(s) * 0.5 * (4 - (season(s) === 3 ? 0 : season(s))), starving = s.food < troops(s) * 0.7;
  A({ type: 'tax', v: m < 45 ? 'low' : s.gold < 25 && m > 58 ? 'high' : m > 72 && s.gold < 80 ? 'high' : 'normal' });
  const req = requests(s, 'chancellor'); let quota = { loyal: 10, cautious: 10, bold: 15 }[persona]; if (war && m > 50) quota = 15; if (req.some(r => r.key === 'need_men') || s.food > troops(s) * 2.5) quota = Math.max(quota, 15); A({ type: 'quota', v: quota });
  for (const r of req) { if (r.key === 'need_food') { const a = armiesOf(s, ME).find(x => x.at === r.city || x.siegeOf === r.city) || armiesOf(s, ME).sort((x, y) => x.food / total(x) - y.food / total(y))[0]; if (a) A({ type: 'dispatch', army: a.id }) && A({ type: 'convoy', army: a.id, amount: Math.ceil(total(a) * 0.8) }); } if (r.key === 'pacify' && r.city && s.cities[r.city]?.occupied && !s.cities[r.city].pacify) A({ type: 'pacify', city: r.city }); A({ type: 'memodone', id: r.id }); say(s, 'chancellor', { key: 'agree' }); }
  for (const c of mine(s)) { if (c.occupied && !c.pacify && s.gold > 20) A({ type: 'pacify', city: c.id }); if ((c.warm < 34 || c.revolt || (c.grain < c.pop * 0.04 && season(s) !== 2)) && s.food > troops(s) * 0.5 + 12) A({ type: 'relief', city: c.id }); if (c.occupied && !armiesAt(s, c.id).length) say(s, 'chancellor', { key: 'garrison', city: c.id }); else if (c.bandits) say(s, 'chancellor', { key: 'bandit', city: c.id }); }
  const want = []; if (m < 60 || mine(s).some(c => c.occupied)) want.push('keju'); want.push(s.food < yearFood || starving ? 'quannong' : 'junshu'); if (war && s.gold > 150) want.push('liwu'); if (season(s) >= 2 && mine(s).filter(c => c.grain < c.pop * 0.05).length > 2) want.unshift('changping'); if (mine(s).filter(c => c.order < 35).length > 1) want.unshift('baojia'); const w2 = want.slice(0, 2); if (s.gold > 30) { for (const e of [...s.edicts]) if (!w2.includes(e)) A({ type: 'edict', v: e }); for (const e of w2) if (!s.edicts.includes(e)) A({ type: 'edict', v: e }); }
  if (m < 52 && !s.amnestyCd) A({ type: 'amnesty' });
  const wk = s.works?.cur; if (wk && wk.p < NEED && s.gold > FUND.gold + (wk.labor === s.turn ? 15 : 40) && s.food > troops(s) * 0.6 + FUND.food) A({ type: 'fund' }); // 大將軍已出力就優先配合
  const reserve = war ? 45 : 25, jobs = []; for (const c of mine(s)) { if (c.built || c.occupied || c.revolt) continue; for (const w of ['farm', 'market', 'water', 'town']) { const cost = buildCost(c, w); let v = w === 'farm' ? c.pop * 0.66 * 0.18 * (s.food < yearFood * 1.2 ? 1.6 : 0.8) : w === 'market' ? 18 * (s.food < yearFood * 0.8 ? 0.6 : 1.1) : w === 'water' ? c.pop * 0.06 : c.pop * 0.05; jobs.push([v / cost, c.id, w, cost]); } } jobs.sort((a, b) => b[0] - a[0]);
  for (const [, city, what, cost] of jobs) if (s.gold - cost > reserve) A({ type: 'build', city, what });
  if (s.gold > 90 && s.food > troops(s)) { const c = mine(s).filter(c => !c.occupied && !c.settled).sort((a, b) => a.pop / a.pop0 - b.pop / b.pop0)[0]; if (c) A({ type: 'settle', city: c.id }); }
  // 外交
  const ns = Object.keys(s.nations).filter(n => alive(s, n) && !['vassal', 'war'].includes(s.nations[n].status)); for (const n of ns) if (!s.nations[n].trade && s.nations[n].rel >= 10) A({ type: 'trade', nation: n });
  if (s.gold > reserve + 45) { const t = ns.sort((a, b) => Math.abs(s.nations[a].rel - 25) - Math.abs(s.nations[b].rel - 25))[0]; if (t) A({ type: 'gift', nation: t }); }
  if (war && s.gold > reserve + 70) A({ type: 'sow', nation: atWar(s)[0] });
  for (const a of armiesOf(s, ME)) { if (!a.auto) A({ type: 'auto', army: a.id }); A({ type: 'strat', army: a.id, v: !war ? 'none' : s.gold > 110 ? 'sow' : a.order && s.gold > 70 && s.food > troops(s) * 1.2 + 20 ? 'fire' : s.food > troops(s) * 1.2 + 12 ? 'grain' : 'none' }); if (!inCore(s, a) && a.food < total(a) * 0.5) { const R = supplyRoute(s, a.id); if (R && R.risk > 0.3) say(s, 'chancellor', { text: `往${a.name}軍的糧道風險 ${Math.round(R.risk * 100)}%，請派兵護糧。`, city: R.path.slice(1).find(id => !armiesAt(s, id).length) }); else A({ type: 'dispatch', army: a.id }); } }
  if (starving && troops(s) > 12) say(s, 'chancellor', { key: 'stop' });
}
function general(s, persona) {
  household(s, 'general', persona);
  const A = a => act(s, 'general', a), war = atWar(s), my = () => armiesOf(s, ME);
  for (const c of mine(s)) if (c.revolt && armiesAt(s, c.id).length) A({ type: 'suppress', city: c.id });
  A({ type: 'discipline', v: 'strict' });
  const req = requests(s, 'general'), urgent = []; for (const r of req) { if (r.city && s.cities[r.city]?.owner === ME) urgent.push(r.city); A({ type: 'memodone', id: r.id }); say(s, 'general', { key: 'agree' }); } for (const m of s.memos) if (m.by === 'chancellor' && m.key === 'bandit' && m.city && s.turn - m.t < 2 && s.cities[m.city]?.owner === ME) urgent.push(m.city); for (const c of mine(s)) if (c.revolt) urgent.push(c.id);
  for (const at of new Set(my().filter(a => !a.siegeOf).map(a => a.at))) { const l = armiesAt(s, at).filter(a => total(a) < 8); if (l.length && armiesAt(s, at).length > 1) A({ type: 'merge', army: l[0].id }); }
  // 徵兵
  const room = quotaMax(s) - troops(s), budget = s.gold - (war.length ? 20 : 45), foodOk = s.food > troops(s) * (war.length ? 0.6 : 0.9);
  if (room >= 2 && budget > 8 && foodOk && !(season(s) === 0 && !war.length)) { const cs = mine(s).filter(c => !c.occupied && !c.revolt && !c.siege && c.warm > 38).sort((a, b) => (isFront(s, b.id) - isFront(s, a.id)) || b.pop - a.pop), u = sumUnits(my()), T = troops(s) || 1; let left = Math.min(room, persona === 'cautious' ? 6 : 12), gold = budget; for (const c of cs.slice(0, 3)) { let unit = (u.arc || 0) / T < 0.25 ? 'arc' : (u.cav || 0) / T < 0.18 && gold > 40 ? 'cav' : (u.siege || 0) < 3 && war.length && gold > 50 ? 'siege' : CITY[c.id].port && gold > 60 && (u.navy || 0) / T < 0.15 ? 'navy' : 'inf'; const n = Math.floor(Math.min(left, c.pop * 0.08, gold / UNITS[unit].cost)); if (n > 0 && !A({ type: 'recruit', city: c.id, unit, n })) { left -= n; gold -= n * UNITS[unit].cost; u[unit] = (u[unit] || 0) + n; } } } else if (room < 2 && war.length && s.food > troops(s) * 1.4) say(s, 'general', { key: 'need_men' });
  if (war.length && s.food < troops(s) * 0.4) say(s, 'general', { key: 'need_food', city: my()[0]?.at });
  // 目標：相鄰敵城中勝算最高者
  const tg = []; for (const c of Object.values(s.cities)) if (war.includes(c.owner)) { const near = ADJ[c.id].filter(e => friendly(s, s.cities[e.to]?.owner)); if (!near.length) continue; const l = my().filter(a => !a.hungry && !(a.rest >= s.turn) && a.morale > 35 && (a.siegeOf === c.id || (!a.siegeOf && near.some(e => e.to === a.at)))); if (!l.length) continue; const defs = armiesAt(s, c.id, c.owner), P = armyPower(l, sumUnits(defs), { atk: true, terrain: CITY[c.id].terrain }) * surround(s, c.id, ME), D = cityDefense(s, c.id, defs, sumUnits(l)), raw = armyPower(defs, sumUnits(l), { atk: true, terrain: 'plain' }), open = armyPower(l, sumUnits(defs), { atk: false, terrain: 'plain' }); tg.push({ c, l, r: P / Math.max(1, D), s: open / Math.max(1, raw) }); }
  tg.sort((a, b) => b.r + (CITY[b.c.id].capital ? 0.3 : 0) - a.r - (CITY[a.c.id].capital ? 0.3 : 0)); const used = new Set(), need = { loyal: 1.2, cautious: 1.4, bold: 1.05 }[persona], supplied = s.food > troops(s) * 0.45;
  const threat = id => ADJ[id].reduce((t, e) => t + (war.includes(s.cities[e.to]?.owner) ? armiesAt(s, e.to, s.cities[e.to].owner).reduce((x, a) => x + total(a), 0) : 0), 0);
  for (const t of tg) { const l = t.l.filter(a => !used.has(a.id)); if (!l.length || l.length < t.l.length) continue; if (!supplied && !l.some(a => a.siegeOf)) continue; if (season(s) === 3 && persona !== 'bold' && !l.some(a => a.siegeOf)) continue; const force = l.reduce((x, a) => x + total(a), 0), homeRisk = l.some(a => a.at === s.capital) && threat(s.capital) > force * 0.6; if (homeRisk) continue; const mode = t.r >= need ? 'assault' : t.s > 1.5 ? 'siege' : null; if (!mode) { for (const a of l) if (a.siegeOf === t.c.id && t.s < 1) A({ type: 'cancel', army: a.id }); continue; } for (const a of l) { used.add(a.id); if (!A({ type: 'order', army: a.id, to: t.c.id, mode })) say(s, 'general', { key: 'attack', city: t.c.id }); } }
  // 其餘：救急、駐守新附地、守邊、練兵
  const idle = my().filter(a => !used.has(a.id) && !a.siegeOf), cover = new Set(my().filter(a => used.has(a.id)).map(a => a.at)); const posts = [...new Set(urgent)], occ = mine(s).filter(c => c.occupied).map(c => c.id), front = mine(s).filter(c => isFront(s, c.id)).sort((a, b) => threat(b.id) - threat(a.id)).map(c => c.id), border = mine(s).filter(c => isBorder(s, c.id)).map(c => c.id);
  const bigEnough = a => total(a) >= 16 && my().length < Math.min(12, 2 + mine(s).length * 0.7); if ([...occ, ...posts].some(id => !armiesAt(s, id).length)) for (const a of idle) if (bigEnough(a)) { A({ type: 'split', army: a.id }); break; }
  const free = my().filter(a => !used.has(a.id) && !a.siegeOf), stay = occ.filter(id => armiesAt(s, id).some(a => free.includes(a)) && !posts.includes(id)), done = new Set(); for (const id of stay) { const a = armiesAt(s, id).filter(a => free.includes(a)).sort((x, y) => total(x) - total(y))[0]; done.add(a.id); cover.add(id); A({ type: 'cancel', army: a.id }); A({ type: 'stance', army: a.id, v: 'bandit' }); }
  for (const id of [...posts, ...occ, ...front.slice(0, 4), ...border, s.capital]) { if (cover.has(id)) continue; const c = free.filter(a => !done.has(a.id)).map(a => [a, pathFind(s, a.at, id, x => (friendly(s, s.cities[x].owner) ? 1 : Infinity))]).filter(x => x[1]).sort((x, y) => x[1].length - y[1].length)[0]; if (!c) continue; const a = c[0]; done.add(a.id); cover.add(id); A({ type: 'cancel', army: a.id }); if (a.at !== id) A({ type: 'order', army: a.id, to: id }); A({ type: 'stance', army: a.id, v: posts.includes(id) || occ.includes(id) ? 'bandit' : war.length ? (front.includes(id) ? 'garrison' : 'escort') : a.train < 2 && s.gold > 40 ? 'train' : season(s) !== 3 && !s.cities[id].occupied && !s.cities[id].bandits && s.cities[id].order >= 50 ? 'farm' : 'bandit' }); }
  if (front.length) for (const a of free) if (!done.has(a.id)) { const t = front[0]; A({ type: 'cancel', army: a.id }); if (a.at !== t) A({ type: 'order', army: a.id, to: t }); }
  if (s.gold > 70) for (const id of front.slice(0, 2)) if (s.gold - wallCost(s.cities[id]) > 45 && s.cities[id].wall < 4) A({ type: 'fortify', city: id });
  if (war.length && s.gold > 60 && !Object.keys(s.scouts).length) { const n = war[0], c = Object.values(s.cities).find(c => c.owner === n && ADJ[c.id].some(e => s.cities[e.to]?.owner === ME)); if (c) A({ type: 'scout', city: c.id }); }
  { const wk = s.works?.cur, a = wk && wk.p < NEED && my().filter(a => crewOk(a) && inCore(s, a) && a.morale >= (wk.fund === s.turn ? 50 : 60) && !threat(a.at)).sort((x, y) => y.morale - x.morale)[0]; if (a) A({ type: 'labor', army: a.id }); } // 大工：派後方士氣最高的一軍助役
  if (war.length) { const t = front.map(id => [id, threat(id) - armiesAt(s, id).reduce((x, a) => x + total(a), 0)]).sort((a, b) => b[1] - a[1])[0]; if (t && t[1] > 8) say(s, 'general', { key: 'enemy', city: t[0] }); }
}
function battleAI(s, role) {
  const b = s.battle; if (!b || b.done) return false; const us = b.units.filter(u => u.side === 0 && u.n > 0.05 && !u.gone), fo = b.units.filter(u => u.side === 1 && u.n > 0.05 && !u.gone), avg = l => l.reduce((t, u) => t + u.m, 0) / Math.max(1, l.length);
  if (role === 'chancellor') { if (b.t < 4 || (b.ait || 0) > b.t) return false; b.ait = b.t + 4; if (avg(fo) < 38 && fo.some(u => u.m < 45) && s.prestige >= 20 && !act(s, role, { type: 'battle', op: 'letter' })) return true; if (avg(us) < 48 && s.food > 40 && !act(s, role, { type: 'battle', op: 'grain' })) return true; if (s.gold > 90 && !act(s, role, { type: 'battle', op: 'sow' })) return true; if (b.meAtt && !b.fight.fire && s.gold > 70 && s.food > 60 && b.fight.ids.some(i => s.armies[i]?.strat === 'fire') && !act(s, role, { type: 'battle', op: 'fire' })) return true; if (!b.meAtt === false && s.gold > 70 && !b.fight.comfort) return !act(s, role, { type: 'battle', op: 'comfort' }); return false; }
  if ((b.aig || 0) > b.t) return false; b.aig = b.t + 3; if (b.form[0] === 'none') act(s, role, { type: 'battle', op: 'form', v: b.wall && b.wall.side === 0 ? 'fang' : 'feng' }); if (b.t > 12) act(s, role, { type: 'battle', op: 'charge' }); return true;
}
export { capitalOf, population, buildCost, MEMO, cityMorale };

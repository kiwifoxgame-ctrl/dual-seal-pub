// 親征：即時戰術小遊戲模擬。我方永遠在左（side 0），敵方在右（side 1）
import { UNITS, CITY, TERRAIN } from './data.js';
import { terrainMul, surround } from './combat.js';
import { guardDefense } from './family.js';
import { heroIs } from './heroes.js';
import { workIs } from './works.js';
const ME = 'jing';
export const FW = 1000, FH = 560, LIMIT = 150;
const GATE = [225, 335];
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
export const FORMS = { none: { name: '散陣', atk: 1, def: 1, spd: 1 }, feng: { name: '鋒矢', atk: 1.25, def: 0.85, spd: 1.1, desc: '攻 +25%、守 −15%' }, fang: { name: '方圓', atk: 0.9, def: 1.35, spd: 0.7, desc: '守 +35%、行動遲緩' }, he: { name: '鶴翼', atk: 1.08, def: 1, spd: 1, rng: 1.2, desc: '射程 +20%、攻 +8%' } };

/** 親征也吃戰略層的戰力加成（反饋 #197）：和 engine.js startFight／combat.js cityDefense 同一組數字。回傳 [鍵, 哪一方(0 我 1 敵), 倍率]，畫面照這份列出來 */
export function battleBuffs(s, f) {
  const meAtt = f.by === ME, c = s.cities[f.city], l = [], add = (k, side, v) => { if (v > 1.001) l.push([k, side, Math.round(v * 100) / 100]); };
  if (meAtt || c.owner === ME) add('jungong', 0, s.reform === 'jungong' ? 1.1 : 1);
  if (meAtt) add('huo', 0, heroIs(s, 'huo') ? 1.08 : 1);
  add('wei', meAtt ? 0 : 1, surround(s, f.city, f.by));
  if (c.owner === ME) { add('mo', 0, heroIs(s, 'mo') ? 1.15 : 1); add('wall', 0, workIs(s, 'wall') ? 1.2 : 1); add('guard', 0, guardDefense(s, f.city)); }
  else if (meAtt) add('turtle', 1, s.nations[c.owner]?.style === 'turtle' ? 1.2 : 1);
  return l;
}
export function createBattle(s, f) {
  const meAtt = f.by === ME, c = s.cities[f.city], terrain = CITY[f.city].terrain;
  const b = { fight: f, city: f.city, terrain, meAtt, foe: meAtt ? f.vs : f.by, t: 0, units: [], form: ['none', 'none'], cd: {}, fx: [], done: false, doneT: 0, outcome: null, result: null, speed: 1, nid: 1, start: {}, acc: 0, weather: s.turn % 4 === 3 ? 'snow' : 'clear', buffs: battleBuffs(s, f) };
  const wall = c.wall, siegeSide = meAtt ? 0 : 1;
  b.wall = wall >= 1 ? { x: meAtt ? 660 : 340, hp: 140 + wall * 130, max: 140 + wall * 130, side: meAtt ? 1 : 0 } : null;
  const add = (ids, side) => {
    const as = ids.map(i => s.armies[i]).filter(Boolean), u = {}; let n = 0, m = 0, tr = 0, sk = 0;
    for (const a of as) for (const k in a.units) { u[k] = (u[k] || 0) + a.units[k]; n += a.units[k]; m += a.morale * a.units[k]; tr += a.train * a.units[k]; sk += a.skill * a.units[k]; }
    const isDef = (side === 0) !== meAtt; if (isDef && c.pop > 0) { const mil = Math.max(1, Math.round(c.pop * 0.035)); u.militia = mil; }
    let wk = 0; for (const a of as) for (const k in a.units) wk += (a.weak || 1) * a.units[k];
    const q = (n ? (1 + tr / n * 0.1) * (0.92 + sk / n * 0.05) * wk / n : 1) * b.buffs.filter(x => x[1] === side).reduce((t, x) => t * x[2], 1), mor = n ? m / n : 45, size = Math.max(1.5, n / 8), list = [];
    for (const k in u) { let left = u[k]; const cnt = Math.max(1, Math.round(left / size)); for (let i = 0; i < cnt; i++) list.push([k === 'militia' ? 'inf' : k, left / cnt, k === 'militia']); }
    const row = { inf: 0, cav: 1, navy: 1, arc: 2, siege: 3 }, cols = {}; list.sort((a, z) => row[a[0]] - row[z[0]]);
    for (const [k] of list) cols[row[k]] = (cols[row[k]] || 0) + 1; const used = {};
    for (const [k, num, mil] of list) {
      const r = row[k], i = used[r] = (used[r] || 0) + 1, gap = Math.min(80, (FH - 60) / cols[r]), y = FH / 2 + (i - (cols[r] + 1) / 2) * gap, d = b.wall && isDef ? 35 + r * 45 : 250 - r * 55, x = side === 0 ? (b.wall && isDef ? b.wall.x - d : d) : (b.wall && isDef ? b.wall.x + d : FW - d);
      b.units.push({ id: b.nid++, side, k, mil, n: num, max: num, x, y, o: null, m: mor, q: q * (mil ? 0.6 : 1), cd: 0, st: 0 });
    }
    b.start[side] = { ...u }; delete b.start[side].militia;
  };
  add(meAtt ? f.ids : f.defs, 0); add(meAtt ? f.defs : f.ids, 1); b.holdAI = b.wall && b.wall.side === 1; b.siegeSide = siegeSide;
  return b;
}
const live = u => u.n > 0.05 && !u.gone;
const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);

export function battleAct(s, role, a) {
  const b = s.battle; if (!b || b.done) return '戰事已畢';
  if (role === 'general') {
    if (a.op === 'move' || a.op === 'attack') {
      const ids = Array.isArray(a.ids) ? a.ids.slice(0, 40) : [], us = b.units.filter(u => u.side === 0 && live(u) && !u.rout && ids.includes(u.id)); if (!us.length) return '未選取部隊';
      if (a.op === 'attack') { const t = b.units.find(u => u.id === a.target && u.side === 1 && live(u)); if (!t && a.target !== 'gate') return '目標不存在'; for (const u of us) u.o = { a: a.target }; return; }
      const x = typeof a.x === 'number' ? a.x : NaN, y = typeof a.y === 'number' ? a.y : NaN; if (!isFinite(x) || !isFinite(y)) return '無效位置'; const cx = us.reduce((t, u) => t + u.x, 0) / us.length, cy = us.reduce((t, u) => t + u.y, 0) / us.length;
      for (const u of us) u.o = { x: clamp(x + clamp(u.x - cx, -90, 90), 10, FW - 10), y: clamp(y + clamp(u.y - cy, -120, 120), 15, FH - 15) }; return;
    }
    if (a.op === 'form') { if (typeof a.v !== 'string' || !Object.hasOwn(FORMS, a.v)) return '無此陣形'; b.form[0] = a.v; return; }
    if (a.op === 'charge') { if ((b.cd.charge || 0) > 0) return '擂鼓尚未就緒'; b.cd.charge = 35; b.charge = 8; for (const u of b.units) if (u.side === 0) u.m = clamp(u.m + 8, 0, 100); fx(b, 'text', 160, 80, '擂鼓！'); return; }
    if (a.op === 'all') { for (const u of b.units) if (u.side === 0) u.o = null; return; }
    if (a.op === 'hold') { for (const u of b.units) if (u.side === 0) u.o = { x: u.x, y: u.y }; return; }
    if (a.op === 'retreat') { finish(b, 'lose', true); return; }
    if (a.op === 'speed') { b.speed = a.v === 2 ? 2 : 1; return; }
    return '無效軍令';
  }
  const mates = b.units.filter(u => u.side === 0 && live(u)), foes = b.units.filter(u => u.side === 1 && live(u)), avg = l => l.reduce((t, u) => t + u.m, 0) / Math.max(1, l.length);
  if (a.op === 'grain') { if ((b.cd.grain || 0) > 0) return '糧車未返'; if (s.food < 12) return '國庫糧草不足（需 12）'; s.food -= 12; b.cd.grain = 25; for (const u of mates) { u.m = clamp(u.m + 22, 0, 100); if (u.rout && u.m > 35) u.rout = false; } fx(b, 'text', 200, 110, '糧草已至，軍心大振！'); return; }
  if (a.op === 'sow') { if ((b.cd.sow || 0) > 0) return '細作未歸'; if (s.gold < 25) return '國庫金錢不足（需 25）'; s.gold -= 25; b.cd.sow = 40; const t = foes.sort((x, y) => y.n - x.n)[0]; if (t) { t.st = 10; t.m -= 18; fx(b, 'text', t.x, t.y - 40, '離間！按兵不動'); } for (const u of foes) u.m -= 6; return; }
  if (a.op === 'letter') { if ((b.cd.letter || 0) > 0) return '使者未歸'; if (s.prestige < 8) return '威望不足（需 8）'; s.prestige -= 8; b.cd.letter = 45; let k = 0; for (const u of foes) if (u.m < 45) { u.gone = true; u.surr = true; k++; fx(b, 'text', u.x, u.y - 40, '棄械歸降'); } if (!k) { fx(b, 'text', 800, 90, `敵軍士氣 ${Math.round(avg(foes))}，不為所動`); for (const u of foes) u.m -= 4; } return; }
  if (a.op === 'comfort') { if (b.fight.comfort) return '已在安撫'; if (s.gold < 15) return '國庫金錢不足（需 15）'; s.gold -= 15; b.fight.comfort = true; fx(b, 'text', 500, 80, '開倉撫民，戰後民心損失減半'); return; }
  if (a.op === 'fire') { // 親征時的火攻（反饋 #190）：同戰略層——18 金 8 糧、守軍戰力 −20%，城破後人口與存糧受損（applyFight 看 fight.fire）
    if (!b.meAtt) return '火攻只用於我軍攻城'; if (b.fight.fire) return '城中已經起火'; if (s.gold < 18 || s.food < 8) return '國庫不足（火攻需 18 金 8 糧）';
    s.gold -= 18; s.food -= 8; b.fight.fire = true; for (const u of foes) { u.q *= 0.8; u.m -= 6; } fx(b, 'text', 500, 120, '城中火起！'); return;
  }
  return '戰場指揮歸大將軍';
}
function fx(b, t, x, y, v, x2, y2) { b.fx.push({ id: b.nid++, t, x: Math.round(x), y: Math.round(y), v, x2: x2 && Math.round(x2), y2: y2 && Math.round(y2), at: b.t }); if (b.fx.length > 60) b.fx.shift(); }

export function stepBattle(s, dt) {
  const b = s.battle; b.acc += Math.min(dt, 0.5) * b.speed;
  while (b.acc >= 0.1) { b.acc -= 0.1; if (b.done) b.doneT += 0.1 / b.speed; else tick(b, 0.1); }
}
function tick(b, dt) {
  b.t += dt; for (const k in b.cd) b.cd[k] = Math.max(0, b.cd[k] - dt); if (b.charge) b.charge = Math.max(0, b.charge - dt); b.fx = b.fx.filter(f => b.t - f.at < (f.t === 'text' ? 2.2 : 0.6));
  const us = b.units.filter(live), W = b.wall && b.wall.hp > 0 ? b.wall : null;
  // 敵軍陣形
  if (b.form[1] === 'none' && b.t > 3) b.form[1] = b.holdAI ? 'fang' : 'feng';
  for (const u of us) {
    if (u.gone) continue; const U = UNITS[u.k], F = FORMS[b.form[u.side]], foes = us.filter(x => x.side !== u.side && live(x));
    if (u.rout) { u.x += (u.side ? 1 : -1) * U.spd * 1.4 * dt; u.m += 1.2 * dt; if (u.x < -20 || u.x > FW + 20) u.gone = true; else if (u.m > 34) u.rout = false; continue; }
    if (u.st > 0) { u.st -= dt; continue; } u.cd = Math.max(0, u.cd - dt); if (!foes.length) continue;
    const rng = U.range * (U.range > 60 ? F.rng || 1 : 1), behind = W && ((W.side === u.side) === (u.side === 0 ? u.x < W.x : u.x > W.x)), att = W && W.side !== u.side;
    let tgt = null, gate = false;
    if (u.o && u.o.a !== undefined) { if (u.o.a === 'gate') gate = !!att; else tgt = foes.find(x => x.id === u.o.a); if (!tgt && !gate) u.o = null; }
    const score = x => dist(u, x) * (U.beats === x.k ? 0.7 : 1) * (x.rout ? 1.6 : 1) * (W && U.range < 60 && (x.x > W.x) !== (u.x > W.x) ? 4 : 1);
    const near = foes.reduce((m, x) => (!m || score(x) < score(m) ? x : m), null);
    if (u.o && u.o.x !== undefined) { const d = Math.hypot(u.o.x - u.x, u.o.y - u.y); if (d > 6) { walk(b, u, u.o.x, u.o.y, U.spd * F.spd * dt * terr(b, u), W); if (dist(u, near) > rng) continue; } tgt = dist(u, near) <= rng ? near : null; if (!tgt && att && Math.abs(u.x - W.x) < rng && U.range > 200) gate = true; if (!tgt && !gate) continue; }
    if (!tgt && !gate) { if (att && (U.range > 200 || (near.x > W.x) !== (u.x > W.x)) && !(U.range > 60 && dist(u, near) <= rng)) gate = true; else tgt = near; }
    const holding = u.side === 1 && b.holdAI && W && b.t < 70;
    if (gate && W) { // 攻城門
      const gx = W.x + (u.side === 0 ? -14 : 14), gy = clamp(u.y, GATE[0] + 15, GATE[1] - 15), d = Math.hypot(gx - u.x, gy - u.y);
      if (d <= Math.max(26, U.range > 60 ? rng : 26)) { W.hp -= u.n * (u.k === 'siege' ? 5 : 0.75) * dt; if (u.cd <= 0) { u.cd = 1.2; fx(b, u.k === 'siege' ? 'stone' : 'hit', u.x, u.y, 0, W.x, gy); } if (W.hp <= 0) { W.hp = 0; fx(b, 'text', W.x, 180, '城門破了！'); for (const x of us) x.m += x.side === u.side ? 10 : -14; } } else walk(b, u, gx, gy, U.spd * F.spd * dt * terr(b, u), W);
      continue;
    }
    if (!tgt) continue; const d = dist(u, tgt), blocked = W && U.range < 60 && (tgt.x > W.x) !== (u.x > W.x);
    if (d <= rng && !blocked) {
      const T = UNITS[tgt.k], G = FORMS[b.form[tgt.side]], flank = us.filter(x => x.side === u.side && x !== u && live(x) && dist(x, tgt) < 60).length >= 2 ? 1.2 : 1;
      let dmg = u.n * U.atk / (T.def * T.hp) * 0.75 * (U.beats === tgt.k ? 1.5 : 1) * F.atk / G.def * (0.5 + u.m / 200) * u.q * terrainMul(u.k, b.terrain, true) * flank * dt; if (U.range > 60) dmg *= d < 45 ? 0.5 : 0.72; if (W && W.side === tgt.side && behindWall(W, tgt)) dmg *= 0.6; if (b.charge && u.side === 0) dmg *= 1.25; if (b.terrain === 'mountain' && b.wall?.side === tgt.side) dmg /= TERRAIN.mountain.def;
      dmg = Math.min(dmg, tgt.n); tgt.n -= dmg; tgt.m -= dmg / tgt.max * 105 * (flank > 1 ? 1.25 : 1); u.m = Math.min(100, u.m + dmg / Math.max(0.5, u.max) * 12);
      if (u.cd <= 0) { u.cd = U.range > 60 ? 1.4 : 0.7; fx(b, u.k === 'siege' ? 'stone' : U.range > 60 ? 'arrow' : 'hit', u.x, u.y, 0, tgt.x, tgt.y); }
      if (tgt.n <= 0.05) { tgt.n = 0; for (const x of us) if (x.side === tgt.side) x.m -= 5; } else if (tgt.m <= 12 && !tgt.rout) { tgt.rout = true; for (const x of us) if (x.side === tgt.side && dist(x, tgt) < 160) x.m -= 5; }
    } else if (!(holding && (behind || true) && !u.o)) walk(b, u, tgt.x, tgt.y, U.spd * F.spd * (b.charge && u.side === 0 ? 1.35 : 1) * dt * terr(b, u), W);
  }
  for (const a of us) for (const c of us) if (a.id < c.id && a.side === c.side && live(a) && live(c)) { const d = dist(a, c); if (d < 30) { const k = (30 - d) / 2 / (d || 1), dx = (a.x - c.x || 0.5) * k, dy = (a.y - c.y || 0.5) * k; a.x += dx; a.y += dy; c.x -= dx; c.y -= dy; } }
  for (const u of us) if (!u.rout) { u.x = clamp(u.x, 10, FW - 10); u.y = clamp(u.y, 15, FH - 15); }
  const up = side => b.units.some(u => u.side === side && live(u) && !u.rout); if (!up(1)) finish(b, 'win'); else if (!up(0)) finish(b, 'lose'); else if (b.t >= LIMIT) finish(b, 'time');
}
const behindWall = (W, u) => (W.side === 1 ? u.x > W.x : u.x < W.x);
const terr = (b, u) => (b.terrain === 'mountain' && u.k === 'cav' ? 0.7 : b.terrain === 'water' && u.k !== 'navy' ? 0.85 : b.weather === 'snow' ? 0.85 : 1);
function walk(b, u, x, y, step, W) { // 城牆未破不可穿越；已破須走城門
  const wx = b.wall?.x; if (b.wall && (u.x > wx) !== (x > wx)) { if (W) { const lim = u.x > wx ? wx + 14 : wx - 14; x = lim; } else if (u.y < GATE[0] + 8 || u.y > GATE[1] - 8) { if (Math.abs(u.x - wx) < 40 || Math.abs(u.y - FH / 2) > 60) { x = u.x > wx ? wx + 22 : wx - 22; y = FH / 2; } } }
  const d = Math.hypot(x - u.x, y - u.y); if (d < 1) return; const k = Math.min(1, step / d); u.x += (x - u.x) * k; u.y += (y - u.y) * k;
}
function finish(b, r, retreat) {
  b.done = true; b.result = r; const keep = side => { const o = {}; for (const k in b.start[side]) { let n = 0; for (const u of b.units) if (u.side === side && u.k === k && !u.mil) n += u.n * (u.surr ? 0.3 : u.gone || u.rout ? (r === 'win') === (side === 0) ? 0.95 : 0.6 : 1); /* 歸降的部隊只餘三成，同戰略層勸降書（反饋 #88） */ o[k] = clamp(n / Math.max(0.1, b.start[side][k]) * (retreat && side === 0 ? 0.85 : 1), 0, 1); } return o; };
  const me = keep(0), foe = keep(1), result = b.meAtt ? (r === 'win' ? 'win' : r === 'time' ? 'hold' : 'repelled') : r === 'lose' ? 'win' : r === 'time' ? 'hold' : 'repelled';
  b.outcome = { result, byUnit: b.meAtt ? { att: me, def: foe } : { att: foe, def: me } }; fx(b, 'text', 500, 280, r === 'win' ? '大捷！' : r === 'time' ? '日暮收兵' : retreat ? '鳴金收兵' : '敗退');
}

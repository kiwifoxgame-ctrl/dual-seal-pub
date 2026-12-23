// 水墨淡彩大地圖：靜態底圖快取 + 動態城池、軍隊、炊煙、奏摺標記
import { CITIES, CITY, ROADS, NATIONS, MAP_W, MAP_H, MEMO, SCENARIOS } from '../core/data.js';
import { xmasCity } from './xmas.js';
import { tr } from './i18n.js';
import { WORKS } from '../core/works.js';
const KAI = ({ en: '"Palatino Linotype","Book Antiqua",Georgia,', ja: '"Yu Mincho","Hiragino Mincho ProN","MS Mincho",' }[document.documentElement.lang] || '') + '"DFKai-SB","BiauKai","KaiTi","標楷體",serif', SANS = '"Microsoft JhengHei","PingFang TC","Noto Sans TC",sans-serif';
let seed = 7;
const R = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
let base = null; const S = 1.5;
const RIVER = [
  [[720, 20], [640, 250], [600, 360], [650, 478], [740, 572], [790, 690], [950, 785], [1090, 800], [1200, 835], [1320, 930]],
  [[930, 250], [1010, 440], [1060, 600], [1092, 680], [1010, 770]],
  [[330, 560], [430, 690], [600, 720], [790, 700]],
];
function curve(g, p) {
  g.beginPath(); g.moveTo(...p[0]);
  for (let i = 1; i < p.length - 1; i++) g.quadraticCurveTo(...p[i], (p[i][0] + p[i + 1][0]) / 2, (p[i][1] + p[i + 1][1]) / 2);
  g.lineTo(...p[p.length - 1]);
}
function mountain(g, x, y, w, h) {
  const pk = x + (R() - 0.5) * w * 0.25, gr = g.createLinearGradient(0, y - h, 0, y);
  gr.addColorStop(0, 'rgba(58,74,72,.6)'); gr.addColorStop(0.6, 'rgba(110,130,118,.28)'); gr.addColorStop(1, 'rgba(160,170,150,0)');
  const left = () => { g.beginPath(); g.moveTo(x - w / 2, y); g.quadraticCurveTo(x - w * 0.22, y - h * 0.45, pk - w * 0.06, y - h * 0.94); g.quadraticCurveTo(pk, y - h * 1.05, pk + w * 0.07, y - h * 0.9); };
  left(); g.quadraticCurveTo(x + w * 0.24, y - h * 0.4, x + w / 2, y); g.closePath(); g.fillStyle = gr; g.fill();
  g.strokeStyle = 'rgba(40,48,46,.5)'; g.lineWidth = 1.3; left(); g.stroke();
  g.lineWidth = 0.8;
  for (let i = 0; i < 4; i++) { const t = 0.15 + i * 0.2; g.beginPath(); g.moveTo(pk + w * 0.02 * i, y - h * (0.9 - t * 0.5)); g.quadraticCurveTo(pk + w * 0.1 + i * 3, y - h * (0.6 - t * 0.4), pk + w * (0.08 + t * 0.2), y - h * Math.max(0.05, 0.45 - t * 0.4)); g.stroke(); }
}
function buildBase() {
  seed = 7; const c = document.createElement('canvas'); c.width = MAP_W * S; c.height = MAP_H * S;
  const g = c.getContext('2d'); g.scale(S, S);
  const sea = g.createLinearGradient(0, 0, MAP_W, MAP_H); sea.addColorStop(0, '#a9bcb6'); sea.addColorStop(1, '#8fb0b3'); g.fillStyle = sea; g.fillRect(0, 0, MAP_W, MAP_H);
  g.strokeStyle = 'rgba(60,95,100,.2)'; g.lineWidth = 1;
  for (let i = 0; i < 760; i++) { const x = R() * MAP_W, y = R() * MAP_H; for (const o of [0, 17]) { g.beginPath(); g.arc(x + o, y, 9, Math.PI * 1.1, Math.PI * 1.9); g.stroke(); } }
  const blobs = [];
  for (const k of CITIES) { const isle = k.isle; for (let i = 0; i < (isle ? 3 : 7); i++) { const a = R() * 7, r = isle ? 18 : 55; blobs.push([k.x + Math.cos(a) * r, k.y + Math.sin(a) * r * 0.8, isle ? 34 : 62 + R() * 22]); } }
  for (const r of ROADS) { if (CITY[r.a].isle || CITY[r.b].isle) continue; const a = CITY[r.a], b = CITY[r.b]; for (let t = 0.15; t < 1; t += 0.14) blobs.push([a.x + (b.x - a.x) * t, a.y + (b.y - a.y) * t, 46 + R() * 18]); }
  for (const a of CITIES) for (const b of CITIES) { const d = Math.hypot(a.x - b.x, a.y - b.y); if (a.id < b.id && d < 345 && !a.isle && !b.isle) for (let t = 0.2; t < 0.9; t += 0.2) blobs.push([a.x + (b.x - a.x) * t, a.y + (b.y - a.y) * t, 60 + R() * 14]); } // 補滿內陸，避免破洞
  for (const [x, y] of [[40, 60], [60, 250], [40, 480], [60, 700], [90, 900], [250, 960], [160, 20], [330, 10], [560, 10], [900, 0], [1130, 20], [560, 960], [700, 980]]) blobs.push([x, y, 130]);
  for (const [w, col] of [[13, 'rgba(70,105,105,.05)'], [8, 'rgba(60,90,90,.08)'], [3, '#4a5048'], [0, '#e8dcc0']]) { g.fillStyle = col; for (const [x, y, r] of blobs) { g.beginPath(); g.arc(x, y, r + w, 0, 7); g.fill(); } }
  for (let i = 0; i < 2400; i++) { const b = blobs[Math.floor(R() * blobs.length)], a = R() * 7, d = R() * b[2] * 0.8; g.fillStyle = ['rgba(150,135,95,.06)', 'rgba(110,140,100,.07)', 'rgba(255,250,230,.12)'][i % 3]; g.beginPath(); g.arc(b[0] + Math.cos(a) * d, b[1] + Math.sin(a) * d, 4 + R() * b[2] * 0.2, 0, 7); g.fill(); }
  for (const k of CITIES) {
    const col = { plain: 'rgba(126,154,92,.30)', desert: 'rgba(204,160,82,.36)', mountain: 'rgba(110,120,110,.20)', water: 'rgba(104,154,150,.26)' }[k.terrain], gr = g.createRadialGradient(k.x, k.y, 10, k.x, k.y, 84);
    gr.addColorStop(0, col); gr.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = gr; g.beginPath(); g.arc(k.x, k.y, 84, 0, 7); g.fill();
  }
  g.lineCap = 'round';
  for (const p of RIVER) for (const [w, col] of [[15, 'rgba(70,110,115,.25)'], [10, '#93b5b5'], [3, 'rgba(230,240,235,.5)']]) { curve(g, p); g.strokeStyle = col; g.lineWidth = w; g.stroke(); }
  for (const r of ROADS) { const a = CITY[r.a], b = CITY[r.b]; r.mx = (a.x + b.x) / 2 + (R() - 0.5) * 26; r.my = (a.y + b.y) / 2 + (R() - 0.5) * 26; }
  const ms = [];
  for (const k of CITIES) { const n = { mountain: 9, plain: 0, desert: 1, water: 0 }[k.terrain]; for (let i = 0; i < n; i++) { const a = R() * 7, d = 42 + R() * 46; ms.push([k.x + Math.cos(a) * d * 1.15, k.y + Math.sin(a) * d * 0.8 + 8, 40 + R() * 42, 30 + R() * 46]); } }
  for (const [x, y] of [[50, 120], [90, 60], [40, 350], [60, 560], [50, 820], [130, 880], [230, 940], [300, 50], [620, 40], [950, 30], [1100, 30], [560, 950], [480, 960], [120, 170], [40, 660]]) for (let i = 0; i < 3; i++) ms.push([x + R() * 80 - 30, y + R() * 50, 60 + R() * 50, 50 + R() * 50]);
  ms.filter(m => !CITIES.some(c => Math.hypot(c.x - m[0], c.y - m[1] + m[3] / 2) < 38)).sort((a, b) => a[1] - b[1]).forEach(m => mountain(g, ...m));
  for (const k of CITIES) {
    if (k.terrain === 'plain') for (let i = 0; i < 9; i++) {
      const a = R() * 7, d = 34 + R() * 40, x = k.x + Math.cos(a) * d, y = k.y + Math.sin(a) * d * 0.75;
      if (i < 5) { g.fillStyle = `rgba(70,96,66,${0.3 + R() * 0.25})`; g.beginPath(); g.ellipse(x, y, 4 + R() * 3, 6 + R() * 3, 0, 0, 7); g.fill(); g.strokeStyle = 'rgba(50,45,35,.5)'; g.lineWidth = 1; g.beginPath(); g.moveTo(x, y + 4); g.lineTo(x, y + 11); g.stroke(); }
      else { g.strokeStyle = 'rgba(120,120,60,.35)'; g.lineWidth = 0.8; for (let j = 0; j < 4; j++) { g.beginPath(); g.moveTo(x - 9, y + j * 3); g.lineTo(x + 9, y + j * 3 - 3); g.stroke(); } }
    }
    if (k.terrain === 'desert') for (let i = 0; i < 7; i++) { const x = k.x + (R() - 0.5) * 130, y = k.y + (R() - 0.5) * 90; g.strokeStyle = 'rgba(150,105,45,.4)'; g.lineWidth = 1; g.beginPath(); g.moveTo(x - 16, y); g.quadraticCurveTo(x - 2, y - 11, x + 16, y); g.stroke(); }
  }
  for (const r of ROADS) { const a = CITY[r.a], b = CITY[r.b]; g.beginPath(); g.moveTo(a.x, a.y); g.quadraticCurveTo(r.mx, r.my, b.x, b.y); g.setLineDash(r.water ? [2, 7] : [9, 5]); g.strokeStyle = r.water ? 'rgba(40,85,100,.75)' : 'rgba(92,66,38,.65)'; g.lineWidth = r.water ? 2.6 : 2.2; g.stroke(); }
  g.setLineDash([]); g.fillStyle = 'rgba(45,70,72,.5)'; g.font = `44px ${KAI}`; g.fillText('滄', 1560, 790); g.fillText('海', 1560, 845);
  return c;
}
const ring = (g, x, y, rx, ry) => { g.beginPath(); g.ellipse(x, y, rx, ry, 0, 0, 7); };

export class MapView {
  constructor(canvas, role, cb) {
    Object.assign(this, { c: canvas, g: canvas.getContext('2d'), role, cb, z: 1, x: 0, y: 0, sel: null, army: null, fitted: false, w: 0, h: 0, tokens: [] });
    base ||= buildBase(); let d = null;
    canvas.addEventListener('pointerdown', e => { const [x, y] = this.pos(e); d = { x, y, ox: this.x, oy: this.y, m: false }; try { canvas.setPointerCapture(e.pointerId); } catch { /* 合成事件 */ } });
    canvas.addEventListener('pointermove', e => {
      const [x, y] = this.pos(e);
      if (!d) { canvas.style.cursor = this.hit(x, y) ? 'pointer' : 'grab'; return; }
      if (Math.hypot(x - d.x, y - d.y) > 6) d.m = true; if (d.m) { this.x = d.ox - (x - d.x) / this.z; this.y = d.oy - (y - d.y) / this.z; this.clamp(); }
    });
    canvas.addEventListener('pointerup', e => { if (d && !d.m && e.button !== 2) cb.click(this.hit(...this.pos(e))); d = null; });
    canvas.addEventListener('pointercancel', () => { d = null; });
    canvas.addEventListener('contextmenu', e => { e.preventDefault(); const h = this.hit(...this.pos(e)); if (h) cb.alt(h); });
    canvas.addEventListener('wheel', e => { e.preventDefault(); this.zoom(e.deltaY < 0 ? 1.15 : 1 / 1.15, ...this.pos(e)); }, { passive: false });
  }
  pos(e) { const r = this.c.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; }
  zoom(k, px = this.w / 2, py = this.h / 2) { const wx = this.x + px / this.z, wy = this.y + py / this.z; this.z = Math.max(this.minZ || 0.3, Math.min(2.4, this.z * k)); this.x = wx - px / this.z; this.y = wy - py / this.z; this.clamp(); }
  clamp() { const w = this.w / this.z, h = this.h / this.z; this.x = w >= MAP_W ? (MAP_W - w) / 2 : Math.max(0, Math.min(MAP_W - w, this.x)); this.y = h >= MAP_H ? (MAP_H - h) / 2 : Math.max(0, Math.min(MAP_H - h, this.y)); }
  resize() {
    const r = this.c.getBoundingClientRect(), dpr = Math.min(2, devicePixelRatio || 1); if (r.width < 5 || r.height < 5) return false;
    if (this.w !== r.width || this.h !== r.height || this.dpr !== dpr) { this.w = r.width; this.h = r.height; this.dpr = dpr; this.c.width = r.width * dpr; this.c.height = r.height * dpr; this.minZ = Math.max(r.width / MAP_W, r.height / MAP_H); this.fitted = false; }
    return true;
  }
  fit(v) {
    const ns = SCENARIOS[v.scenario].nations, l = CITIES.filter(c => ns.includes(c.nation)), p = 75, xs = l.map(c => c.x), ys = l.map(c => c.y);
    const x0 = Math.min(...xs) - p, x1 = Math.max(...xs) + p, y0 = Math.min(...ys) - p, y1 = Math.max(...ys) + p;
    this.z = Math.max(this.minZ, Math.min(this.w / (x1 - x0), this.h / (y1 - y0), 1.7)); this.x = (x0 + x1) / 2 - this.w / 2 / this.z; this.y = (y0 + y1) / 2 - this.h / 2 / this.z; this.clamp(); this.fitted = true; { const k = CITY[v.capital]; if (k && (k.x < this.x + 60 || k.x > this.x + this.w / this.z - 60 || k.y < this.y + 60 || k.y > this.y + this.h / this.z - 60)) this.focus(v.capital); } // 國都不在畫面內就移過去
  }
  focus(id) { const c = CITY[id]; if (!c || !this.w) return; this.x = c.x - this.w / 2 / this.z; this.y = c.y - this.h / 2 / this.z; this.clamp(); }
  screen(id) { const c = CITY[id]; return [(c.x - this.x) * this.z, (c.y - this.y) * this.z]; }
  hit(px, py) {
    if (!this.v) return null; const x = this.x + px / this.z, y = this.y + py / this.z;
    for (const t of this.tokens) if (Math.abs(x - t.x) < 17 && Math.abs(y - t.y) < 15) return { army: t.id, city: t.city };
    let b = null, bd = 34; for (const id in this.v.cities) { const c = CITY[id], d = Math.hypot(c.x - x, c.y - y); if (d < bd) { bd = d; b = id; } }
    return b ? { city: b } : null;
  }
  draw(v, t, ui) {
    this.v = v; if (!this.resize()) return; if (!this.fitted) this.fit(v);
    const g = this.g, z = this.z * this.dpr, gen = this.role === 'general';
    g.setTransform(1, 0, 0, 1, 0, 0); g.fillStyle = '#8fa9a8'; g.fillRect(0, 0, this.c.width, this.c.height); g.setTransform(z, 0, 0, z, -this.x * z, -this.y * z); g.drawImage(base, 0, 0, MAP_W, MAP_H);
    for (const id in v.cities) { const c = CITY[id], col = NATIONS[v.cities[id].owner].color, gr = g.createRadialGradient(c.x, c.y, 8, c.x, c.y, 78); gr.addColorStop(0, col + '66'); gr.addColorStop(0.7, col + '2b'); gr.addColorStop(1, col + '00'); g.fillStyle = gr; g.beginPath(); g.arc(c.x, c.y, 78, 0, 7); g.fill(); }
    for (const c of CITIES) { // 劇本之外、視野之外：雲霧
      const out = !v.cities[c.id], fog = gen && !out && v.cities[c.id].owner !== 'jing' && !v.cities[c.id].seen; if (!out && !fog) continue;
      const x = c.x + Math.sin(t / 2600 + c.x) * 8, r = out ? 110 : 72, a = out ? 0.88 : 0.5, gr = g.createRadialGradient(x, c.y, 12, x, c.y, r); gr.addColorStop(0, `rgba(226,222,208,${a})`); gr.addColorStop(0.6, `rgba(222,218,204,${a * 0.75})`); gr.addColorStop(1, 'rgba(222,218,204,0)'); g.fillStyle = gr; g.beginPath(); g.arc(x, c.y, r, 0, 7); g.fill();
    }
    const armies = Object.values(v.armies);
    if (!gen) for (const a of armies) if (a.supply && a.supply.path.length > 1) this.route(g, a.supply.path, a.supply.risk > 30 ? '#b3261e' : a.supply.risk > 5 ? '#c98b1b' : '#3f7a4d', t);
    for (const a of armies) { if (!a.order && !a.siegeOf) continue; const to = CITY[a.siegeOf || a.order.to], f = CITY[a.at]; if (to && to !== f) this.arrow(g, f, to, a.owner === 'jing' ? '#1e5a41' : NATIONS[a.owner].color, t); }
    for (const c of CITIES) if (v.cities[c.id]) this.city(g, c, v.cities[c.id], v, t);
    this.tokens = []; const by = {}; for (const a of armies) (by[a.at] ||= []).push(a);
    for (const at in by) { const c = CITY[at], l = by[at]; l.forEach((a, i) => this.token(g, a, c.x + (i % 3 - (Math.min(3, l.length) - 1) / 2) * 34, c.y - 46 - Math.floor(i / 3) * 28, t)); }
    for (const m of v.memos) {
      if (m.done || v.turn - m.t > 1) continue; const col = m.by === 'general' ? '#a52a20' : '#1f6a5a';
      if (m.city && m.to) { this.arrow(g, CITY[m.city], CITY[m.to], col, t, 6); continue; }
      const p = CITY[m.city]; if (!p || !m.key) continue; const x = p.x + (m.by === 'general' ? 34 : -34), y = p.y - 18 - Math.abs(Math.sin(t / 420 + p.x)) * 5;
      g.fillStyle = col; g.beginPath(); g.arc(x, y, 12, 0, 7); g.moveTo(x - 6, y + 9); g.lineTo(x, y + 20); g.lineTo(x + 6, y + 9); g.fill(); g.fillStyle = '#fff'; g.font = `bold 14px ${KAI}`; g.textAlign = 'center'; g.fillText(MEMO[m.key].icon, x, y + 5);
    }
    if (ui?.arrowFrom) { const c = CITY[ui.arrowFrom]; g.strokeStyle = '#a52a20'; g.lineWidth = 3; g.setLineDash([5, 4]); ring(g, c.x, c.y, 38, 34); g.stroke(); g.setLineDash([]); }
    if (v.date.endsWith('冬')) { g.setTransform(1, 0, 0, 1, 0, 0); g.fillStyle = 'rgba(255,255,255,.75)'; for (let i = 0; i < 60; i++) { g.beginPath(); g.arc((i * 97 + t * 0.02 * (1 + i % 3)) % this.c.width, (i * 53 + t * 0.045 * (1 + i % 4)) % this.c.height, 1.2 + i % 3, 0, 7); g.fill(); } }
  }
  route(g, path, col, t) { g.save(); g.strokeStyle = col; g.lineWidth = 4; g.globalAlpha = 0.75; g.setLineDash([3, 9]); g.lineDashOffset = -t / 45; g.lineCap = 'round'; g.beginPath(); path.forEach((id, i) => { const c = CITY[id]; if (i) g.lineTo(c.x, c.y + 6); else g.moveTo(c.x, c.y + 6); }); g.stroke(); g.restore(); }
  arrow(g, a, b, col, t, w = 4) {
    const an = Math.atan2(b.y - a.y, b.x - a.x), x1 = b.x - Math.cos(an) * 32, y1 = b.y - Math.sin(an) * 32;
    g.save(); g.strokeStyle = g.fillStyle = col; g.globalAlpha = 0.85; g.lineWidth = w; g.setLineDash([12, 6]); g.lineDashOffset = -t / 30; g.beginPath(); g.moveTo(a.x + Math.cos(an) * 26, a.y + Math.sin(an) * 26); g.lineTo(x1, y1); g.stroke(); g.setLineDash([]);
    g.translate(x1, y1); g.rotate(an); g.beginPath(); g.moveTo(13, 0); g.lineTo(-7, -9); g.lineTo(-3, 0); g.lineTo(-7, 9); g.fill(); g.restore();
  }
  city(g, c, o, v, t) {
    const me = o.owner === 'jing', k = c.capital ? 1.3 : 1, { x, y } = c, col = NATIONS[o.owner].color, mood = o.warm !== undefined ? (o.warm + o.calm + o.loyal) / 3 : o.mood ? { revolt: 10, bad: 28, ok: 50, good: 75 }[o.mood] : null;
    if (this.sel === c.id) { g.strokeStyle = '#a52a20'; g.lineWidth = 3; ring(g, x, y + 6, 36 * k, 25 * k); g.stroke(); }
    if (me && mood !== null) { // 民心以百姓動態呈現：炊煙、市集燈火、流民、火光
      const n = o.revolt ? 0 : Math.round((mood - 25) / 18);
      for (let i = 0; i < n; i++) { const p = (t / 2600 + i * 0.37 + x * 0.01) % 1; g.fillStyle = `rgba(90,90,90,${0.32 * (1 - p)})`; g.beginPath(); g.arc(x - 14 * k + i * 11 + Math.sin(p * 6 + i) * 4, y - 14 * k - p * 26, 2 + p * 6, 0, 7); g.fill(); }
      if (mood < 40) for (let i = 0; i < 4; i++) { const p = (t / 5200 + i * 0.25) % 1; g.fillStyle = 'rgba(60,45,35,.85)'; g.beginPath(); g.arc(x + 22 + p * 34, y + 12 + i * 3, 2, 0, 7); g.fill(); g.fillRect(x + 20.6 + p * 34, y + 13 + i * 3, 2.8, 5); }
      for (let i = 0; i < Math.min(5, o.market || 0); i++) { g.fillStyle = `rgba(214,84,40,${0.6 + 0.4 * Math.sin(t / 300 + i * 2)})`; g.beginPath(); g.arc(x - 18 * k + i * 9, y + 13 * k, 2.4, 0, 7); g.fill(); }
      if (o.revolt) for (let i = 0; i < 3; i++) { g.fillStyle = i % 2 ? '#e0762a' : '#c0392b'; g.beginPath(); g.moveTo(x - 16 + i * 14, y - 4); g.quadraticCurveTo(x - 12 + i * 14, y - 28 - Math.sin(t / 90 + i * 2) * 3, x - 6 + i * 14, y - 4); g.fill(); }
    }
    g.save(); g.translate(x, y); g.scale(k, k); g.strokeStyle = '#3b3328'; g.lineWidth = 1.4;
    const box = (f, ...r) => { g.fillStyle = f; g.fillRect(...r); g.strokeRect(...r); }, roof = (ry, w) => { g.fillStyle = col; g.beginPath(); g.moveTo(-w, ry); g.quadraticCurveTo(-w * 0.5, ry - 2, -w * 0.35, ry - 7); g.lineTo(w * 0.35, ry - 7); g.quadraticCurveTo(w * 0.5, ry - 2, w, ry); g.closePath(); g.fill(); g.stroke(); };
    box('#efe4c8', -7, -13, 14, 11); box('#d9c9a3', -19, -2, 38, 13); for (let i = 0; i < 6; i++) box('#d9c9a3', -19 + i * 6.8, -5, 4, 4); g.fillStyle = '#4a4034'; g.beginPath(); g.arc(0, 11, 4.5, Math.PI, 0); g.fill();
    for (let i = 0; i < Math.round(o.wall || 0); i++) { g.fillStyle = '#5c5140'; g.fillRect(-17 + i * 6, 12.5, 4.4, 2.4); }
    roof(-12, 13); if (c.capital) { box('#efe4c8', -5, -24, 10, 5); roof(-23, 9); } xmasCity(g, t, v.capital === c.id, c.capital ? [[-12, 13], [-23, 9]] : [[-12, 13]], o.owner === 'jing'); g.restore();
    if (o.siege) { g.strokeStyle = '#b3261e'; g.lineWidth = 2.5; g.setLineDash([4, 4]); g.lineDashOffset = t / 60; ring(g, x, y + 4, 27 * k, 19 * k); g.stroke(); g.setLineDash([]); }
    const ny = y + 31 * k; g.textAlign = 'center'; g.font = `${c.capital ? 'bold ' : ''}${Math.round(Math.max(c.capital ? 19 : 17, (c.capital ? 14 : 12.5) / this.z) * (window.DS_FS || 1))}px ${KAI}`; g.lineWidth = 4; g.lineJoin = 'round'; g.strokeStyle = 'rgba(245,236,212,.92)'; g.strokeText(c.name, x, ny); g.fillStyle = '#231d15'; g.fillText(c.name, x, ny);
    if (me && o.warm !== undefined) { g.fillStyle = 'rgba(40,32,22,.35)'; g.fillRect(x - 20, ny + 4, 40, 4); g.fillStyle = mood < 30 ? '#b3261e' : mood < 55 ? '#c98b1b' : '#3f7a4d'; g.fillRect(x - 20, ny + 4, 40 * mood / 100, 4); }
    const tags = []; if (v.capital === c.id) tags.push(['都', '#7d1f17']); if (o.occupied) tags.push(['附', '#8a6414']); if (o.bandits) tags.push(['匪', '#5b2b73']); if (o.revolt) tags.push(['亂', '#b3261e']);
    if (v.capital === c.id && v.works) { for (const k of v.works.done) tags.push([WORKS[k].mark, '#4c6073']); if (v.works.cur) tags.push(['工', '#a8741a']); } // 大工：落成的與施工中的標在國都
    if (tags.length) { g.font = `bold 12px ${KAI}`; const ws = tags.map(q => Math.max(16, g.measureText(q[0]).width + 6)); let tx = x - (ws.reduce((a, b) => a + b, 0) + (tags.length - 1) * 2) / 2; tags.forEach((q, i) => { g.fillStyle = q[1]; g.fillRect(tx, ny + 10, ws[i], 16); g.fillStyle = '#fff'; g.fillText(q[0], tx + ws[i] / 2, ny + 22); tx += ws[i] + 2; }); }
  }
  token(g, a, x, y, t) {
    const me = a.owner === 'jing', col = me ? '#1e5a41' : NATIONS[a.owner].color, on = this.army === a.id; if (a.order) y += Math.sin(t / 200) * 2; this.tokens.push({ id: a.id, city: a.at, x, y });
    g.strokeStyle = '#3b3328'; g.lineWidth = 1.5; g.beginPath(); g.moveTo(x - 15, y - 13); g.lineTo(x - 15, y + 20); g.stroke();
    g.fillStyle = col; g.beginPath(); g.moveTo(x - 15, y - 12); g.lineTo(x + 15, y - 12); g.lineTo(x + 11, y); g.lineTo(x + 15, y + 12); g.lineTo(x - 15, y + 12); g.closePath(); g.fill(); g.strokeStyle = on ? '#f2c14e' : 'rgba(255,255,255,.65)'; g.lineWidth = on ? 3 : 1; g.stroke();
    g.fillStyle = '#fff'; g.textAlign = 'center'; g.font = `bold 12px ${KAI}`; g.fillText(me ? [...tr(a.name)][0] : NATIONS[a.owner].name, x - 2, y - 1); g.font = `bold 10px ${SANS}`; g.fillText(a.n == null ? '？' : (a.approx ? '約' : '') + (a.n / 10).toFixed(1), x - 2, y + 10);
    if (me && a.seasons < 1 && !a.core) { g.fillStyle = '#b3261e'; g.beginPath(); g.arc(x + 14, y - 12, 6, 0, 7); g.fill(); g.fillStyle = '#fff'; g.font = `bold 9px ${SANS}`; g.fillText('!', x + 14, y - 9); }
  }
}

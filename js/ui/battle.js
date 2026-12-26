// 親征戰場：2.5D 俯視
import { NATIONS, UNITS } from '../core/data.js';
import { FW, FH, FORMS, LIMIT } from '../core/tactics.js';
import { sfx } from './audio.js';
import { art, sceneKey, SCENE_Y } from './pane.js';
import { XMAS, xmasField, xmasWall, xmasHat } from './xmas.js';
const KAI = ({ en: '"Palatino Linotype","Book Antiqua",Georgia,', ja: '"Yu Mincho","Hiragino Mincho ProN","MS Mincho",' }[document.documentElement.lang] || '') + '"DFKai-SB","BiauKai","KaiTi","標楷體",serif';
const BUFF = { jungong: '軍功爵制', huo: '霍驍', wei: '合圍', mo: '墨守一', wall: '萬里長垣', guard: '子女監管', turtle: '據險固守' }; // 戰場加成（core/tactics.js battleBuffs；反饋 #197）
const GROUND = { plain: ['#b9bd8f', '#8d9a68'], desert: ['#d9bd85', '#c39d5e'], mountain: ['#b3b39c', '#8b8c78'], water: ['#a9bfb4', '#86a39a'] };

export class BattleUI {
  constructor(root, app) {
    Object.assign(this, { app, root, sel: new Set(), seen: 0, pos: {}, fxT: {}, w: 0, h: 0 });
    root.innerHTML = '<canvas></canvas><div class="b-top"></div><div class="b-c"></div><div class="b-g"></div>'; this.c = root.querySelector('canvas'); this.g = this.c.getContext('2d');
    const c = this.c; let d = null;
    c.addEventListener('pointerdown', e => { const p = this.ev(e); d = { p, q: p }; try { c.setPointerCapture(e.pointerId); } catch { /* 合成事件 */ } });
    c.addEventListener('pointermove', e => { if (d) { d.q = this.ev(e); this.box = Math.hypot(d.q[0] - d.p[0], d.q[1] - d.p[1]) > 12 ? d : null; } });
    c.addEventListener('pointerup', e => {
      const b = this.v?.battle; if (d && b && app.can('general') && !b.done) {
        if (this.box) { const [x0, y0] = this.un(...d.p), [x1, y1] = this.un(...d.q); this.sel = new Set(b.units.filter(u => !u.side && u.x >= Math.min(x0, x1) && u.x <= Math.max(x0, x1) && u.y >= Math.min(y0, y1) - 15 && u.y <= Math.max(y0, y1) + 15).map(u => u.id)); } else this.tap(this.un(...d.p), e.shiftKey);
      } d = null; this.box = null;
    });
    c.addEventListener('contextmenu', e => e.preventDefault());
    root.addEventListener('click', e => { const b = e.target.closest('[data-op]'); if (!b || b.disabled) return; sfx('click'); const o = JSON.parse(b.dataset.op); if (o.sel) this.pick(o.sel); else app.send(b.dataset.role, { type: 'battle', ...o }); });
    addEventListener('keydown', e => { if (root.hidden || e.target.tagName === 'INPUT') return; const k = { 0: 'all', 1: 'inf', 2: 'cav', 3: 'arc', 4: 'navy', 5: 'siege' }[e.key]; if (k) this.pick(k); });
  }
  pick(k) { if (this.v?.battle) this.sel = new Set(this.v.battle.units.filter(u => !u.side && (k === 'all' || u.k === k)).map(u => u.id)); }
  ev(e) { const r = this.c.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; }
  pr(x, y) { const k = 0.82 + 0.26 * (y / FH); return [this.w / 2 + (x - FW / 2) * (this.w * 0.96 / FW) * k * 0.92, this.h * 0.24 + y / FH * this.h * 0.5, k * Math.min(this.w / 1000, this.h / 620)]; }
  un(px, py) { const y = (py - this.h * 0.24) / (this.h * 0.5) * FH, k = 0.82 + 0.26 * (y / FH); return [(px - this.w / 2) / (this.w * 0.96 / FW) / k / 0.92 + FW / 2, y]; }
  tap([x, y], add) {
    const b = this.v.battle, near = b.units.map(u => [u, Math.hypot(u.x - x, u.y - 16 - y)]).filter(a => a[1] < 42).sort((a, z) => a[1] - z[1])[0]?.[0], ids = [...this.sel].filter(i => b.units.some(u => u.id === i));
    if (near && !near.side) { if (!add) this.sel.clear(); this.sel.add(near.id); sfx('click'); return; } if (!ids.length) return; this.mark = [x, y, performance.now()];
    if (near) this.app.send('general', { type: 'battle', op: 'attack', ids, target: near.id });
    else if (b.wall && b.wall.hp > 0 && b.wall.side === 1 && Math.abs(x - b.wall.x) < 28) this.app.send('general', { type: 'battle', op: 'attack', ids, target: 'gate' });
    else this.app.send('general', { type: 'battle', op: 'move', ids, x, y });
  }
  html(q, t) { const el = this.root.querySelector(q); if (el._h !== t) { el.innerHTML = t; el._h = t; } }
  ui(v) {
    const b = v.battle, A = this.app, btn = (role, o, t, sub, dis, on) => `<button class="slip ${on ? 'on' : ''}" data-role="${role}" data-op='${JSON.stringify(o)}' ${dis || !A.can(role) ? 'disabled' : ''}>${t}${sub ? `<small>${sub}</small>` : ''}</button>`;
    const side = s => { const l = b.units.filter(u => u.side === s), n = l.reduce((t, u) => t + u.n, 0); return [(n / 10).toFixed(1), n ? Math.round(l.reduce((t, u) => t + u.m * u.n, 0) / n) : 0]; }, [n0, m0] = side(0), [n1, m1] = side(1), cd = (k, t) => (b.cd[k] ? `冷卻 ${b.cd[k]}` : t);
    this.html('.b-top', `<div><b>靖軍 ${n0} 萬</b><div class="bar"><i style="width:${m0}%"></i></div>士氣 ${m0}</div><div class="b-name">${b.meAtt ? '攻' : '守'}・${b.name}<small>${b.done ? { win: '大捷', lose: '敗退', time: '收兵' }[b.result] : `日暮尚餘 ${Math.max(0, Math.ceil(LIMIT - b.t))}`}</small></div><div><b>${NATIONS[b.foe].name}軍 ${n1} 萬</b><div class="bar foe"><i style="width:${m1}%"></i></div>士氣 ${m1}</div>${(b.buffs || []).length ? `<p class="b-buff">${[0, 1].map(sd => `<span class="${sd ? 'foe' : 'me'}">${b.buffs.filter(x => x[1] === sd && BUFF[x[0]]).map(x => `<i><b>${BUFF[x[0]]}</b> +${Math.round((x[2] - 1) * 100)}%</i>`).join('')}</span>`).join('')}</p>` : ''}`);
    this.html('.b-c', `<h4>相國・後方支援</h4>${btn('chancellor', { op: 'grain' }, '急調糧草', cd('grain', '糧 12・全軍士氣 +22'), b.cd.grain)}${btn('chancellor', { op: 'sow' }, '離間計', cd('sow', '金 25・敵主力停滯'), b.cd.sow)}${btn('chancellor', { op: 'letter' }, '勸降書', cd('letter', '威望 8・士氣低於 45 者降'), b.cd.letter)}${btn('chancellor', { op: 'comfort' }, '安撫戰區', b.comfort ? '已施行' : '金 15・民心損失減半', b.comfort)}${b.meAtt && b.fire !== undefined ? btn('chancellor', { op: 'fire' }, '火攻', b.fire ? '城中已起火' : '金 18 糧 8・守軍戰力 −20%', b.fire) : ''}<p>金 ${v.gold}　糧 ${v.food}　威望 ${v.prestige}</p>`);
    const ks = Object.keys(UNITS).filter(k => b.units.some(u => !u.side && u.k === k));
    this.html('.b-g', `<h4>大將軍・臨陣指揮</h4><div class="row">${btn('general', { sel: 'all' }, '全軍')}${ks.map(k => btn('general', { sel: k }, UNITS[k].g)).join('')}</div><div class="row">${Object.entries(FORMS).filter(([k]) => k !== 'none').map(([k, f]) => btn('general', { op: 'form', v: k }, f.name, f.desc, false, b.form[0] === k)).join('')}</div><div class="row">${btn('general', { op: 'charge' }, '擂鼓', cd('charge', '攻速提升'), b.cd.charge)}${btn('general', { op: 'all' }, '進攻', '自行接戰')}${btn('general', { op: 'hold' }, '堅守', '原地禦敵')}${btn('general', { op: 'retreat' }, '收兵', '損失較小')}${btn('general', { op: 'speed', v: b.speed === 2 ? 1 : 2 }, b.speed === 2 ? '二倍速' : '一倍速', '切換')}</div><p>點選或框選我軍，再點地面移動、點敵軍或城門攻擊。</p>`);
    // 窄螢幕兩塊面板上下疊：相國面板放在將軍面板實際高度之上（兵種多一排時將軍面板會變高，固定 230px 會蓋住）
    const c = this.root.querySelector('.b-c'), gp = this.root.querySelector('.b-g'), bt = innerWidth <= 820 && gp.offsetHeight ? gp.offsetHeight + 16 + 'px' : ''; if (c.style.bottom !== bt) c.style.bottom = bt;
  }
  /** 遠景：依地形的場景圖（平原雪天換雪景）；還沒載完就先用程式畫的山 */
  backdrop(terrain, snow) { const k = sceneKey(terrain, snow); if (this.bgk !== k) { this.bgk = k; this.bgi = new Image(); this.bgi.src = art('sc_' + k); } return this.bgi.complete && this.bgi.naturalWidth ? this.bgi : null; }
  draw(v, t) {
    this.v = v; const b = v.battle, r = this.c.getBoundingClientRect(), dpr = Math.min(2, devicePixelRatio || 1); if (r.width < 5) return;
    if (this.w !== r.width || this.h !== r.height) { this.w = r.width; this.h = r.height; this.c.width = r.width * dpr; this.c.height = r.height * dpr; }
    this.ui(v); const g = this.g, { w, h } = this, snow = b.weather === 'snow', hz = h * 0.2; g.setTransform(dpr, 0, 0, dpr, 0, 0);
    const sky = g.createLinearGradient(0, 0, 0, h), [c0, c1] = GROUND[b.terrain]; sky.addColorStop(0, snow ? '#cfd3d2' : '#e9dcbd'); sky.addColorStop(0.2, snow ? '#e4e6e3' : '#efe5cb'); sky.addColorStop(0.24, c0); sky.addColorStop(1, c1); g.fillStyle = sky; g.fillRect(0, 0, w, h); const bg = this.backdrop(b.terrain, snow);
    if (bg) { const bh = h * 0.3, sh = Math.min(bg.naturalHeight * 0.7, bg.naturalWidth * bh / w), sy = Math.max(0, Math.min(bg.naturalHeight - sh, bg.naturalHeight * SCENE_Y[this.bgk] - sh * 0.7)); g.drawImage(bg, 0, sy, bg.naturalWidth, sh, 0, 0, w, bh); const fade = g.createLinearGradient(0, h * 0.1, 0, bh); fade.addColorStop(0, c0 + '00'); fade.addColorStop(0.75, c0 + 'e6'); fade.addColorStop(1, c0); g.fillStyle = fade; g.fillRect(0, h * 0.1, w, bh - h * 0.1 + 1); }
    if (snow) { g.fillStyle = 'rgba(240,243,243,.55)'; g.fillRect(0, hz, w, h); }
    for (let i = 0; i < (bg ? 0 : 9); i++) { const x = ((i * 0.137 + 0.02) % 1) * w, mh = 50 + (i * 37) % 60, mw = 190 + (i * 53) % 120, gr = g.createLinearGradient(0, hz - mh, 0, hz); gr.addColorStop(0, 'rgba(70,86,84,.5)'); gr.addColorStop(1, 'rgba(120,130,120,.05)'); g.fillStyle = gr; g.beginPath(); g.moveTo(x - mw / 2, hz + 3); g.quadraticCurveTo(x - 20, hz - mh * 1.3, x + 8, hz - mh); g.quadraticCurveTo(x + 40, hz - mh * 0.5, x + mw / 2, hz + 3); g.fill(); }
    g.lineWidth = 1.2; g.strokeStyle = snow ? 'rgba(150,160,160,.4)' : 'rgba(70,80,45,.3)'; for (let i = 0; i < 70; i++) { const [x, y, k] = this.pr((Math.abs(Math.sin(i * 12.9898) * 43758.5453) % 1) * 1000, (Math.abs(Math.sin(i * 78.233) * 12543.123) % 1) * 560); g.beginPath(); g.moveTo(x, y); g.lineTo(x - 4 * k, y - 9 * k); g.moveTo(x, y); g.lineTo(x + 4 * k, y - 8 * k); g.stroke(); }
    xmasField(g, (x, y) => this.pr(x, y), snow);
    const items = b.units.map(u => ({ y: u.y, f: () => this.squad(g, u, t) })); if (b.wall) for (let i = 0; i < 14; i++) items.push({ y: i * 40 + 20, f: () => this.wallSeg(g, b.wall, i * 40, t) }); if (b.fire && b.wall) for (let i = 0; i < 6; i++) items.push({ y: 52 + i * 84 - 6, f: () => this.blaze(g, b.wall, i, t) }); items.sort((a, z) => a.y - z.y).forEach(i => i.f());
    for (const f of b.fx) this.effect(g, f, t);
    if (this.mark && t - this.mark[2] < 500) { const [x, y] = this.pr(this.mark[0], this.mark[1]), q = (t - this.mark[2]) / 500; g.strokeStyle = '#a52a20'; g.lineWidth = 2; g.beginPath(); g.ellipse(x, y, 20 * q + 4, 9 * q + 2, 0, 0, 7); g.stroke(); }
    if (this.box) { const { p, q } = this.box, a = [p[0], p[1], q[0] - p[0], q[1] - p[1]]; g.strokeStyle = '#1e5a41'; g.fillStyle = 'rgba(30,90,65,.15)'; g.lineWidth = 1.5; g.fillRect(...a); g.strokeRect(...a); }
    if (snow) { g.fillStyle = 'rgba(255,255,255,.85)'; for (let i = 0; i < 90; i++) { g.beginPath(); g.arc((i * 97 + t * 0.03) % w, (i * 53 + t * 0.07 * (1 + i % 3)) % h, 1 + i % 3, 0, 7); g.fill(); } }
  }
  effect(g, f, t) {
    if (f.id > this.seen) { this.seen = f.id; sfx(f.t !== 'text' ? f.t : /破|捷/.test(f.v) ? 'war' : 'memo'); } const p = (t - (this.fxT[f.id] ||= t)) / (f.t === 'text' ? 2000 : 420); if (p > 1) return; const [x, y, k] = this.pr(f.x, f.y);
    if (f.t === 'text') { g.globalAlpha = Math.min(1, 3 - p * 3); g.font = `bold ${f.x === 500 && f.y === 280 ? 72 : 26}px ${KAI}`; g.textAlign = 'center'; g.lineJoin = 'round'; g.lineWidth = 6; g.strokeStyle = '#f6ecd2'; g.strokeText(f.v, x, y - p * 30); g.fillStyle = '#8c1d14'; g.fillText(f.v, x, y - p * 30); g.globalAlpha = 1; return; }
    const [x2, y2] = this.pr(f.x2, f.y2); if (f.t === 'hit') { const mx = (x + x2) / 2, my = (y + y2) / 2 - 18; g.strokeStyle = `rgba(150,30,20,${1 - p})`; g.lineWidth = 3; g.beginPath(); g.moveTo(mx - 12, my - 10 + p * 12); g.lineTo(mx + 12, my + 10 - p * 8); g.stroke(); return; }
    const n = f.t === 'arrow' ? 5 : 1; g.strokeStyle = g.fillStyle = '#2c241a'; g.lineWidth = 1.5;
    for (let i = 0; i < n; i++) { const q = Math.min(1, p + i * 0.03), px = x + (x2 - x) * q + i * 5, py = y + (y2 - y) * q - Math.sin(q * Math.PI) * 70 - 16 + i * 4; g.beginPath(); if (n > 1) { g.moveTo(px, py); g.lineTo(px - Math.sign(x2 - x) * 12, py + Math.cos(q * Math.PI) * 6); g.stroke(); } else { g.arc(px, py, 6 * k, 0, 7); g.fill(); } }
  }
  /** 火攻：城內起火——牆後幾處火頭與煙（只是畫面；效果在 core/tactics.js 的 fire）。i＝第幾處，和部隊一起依遠近排序 */
  blaze(g, W, i, t) {
    const d = W.side === 1 ? 1 : -1, [x, y, k] = this.pr(W.x + d * (64 + (i * 67) % 170), 52 + i * 84), ph = t / 150 + i * 2.1, H = (38 + (i * 13) % 18) * k;
    for (let j = 0; j < 6; j++) { const q = (t / 2600 + j / 6 + i * 0.17) % 1, r = (9 + q * 26) * k, sx = x + Math.sin(ph * 0.25 + j * 1.9) * 7 * k + d * q * 30 * k, sy = y - H * 0.9 - q * 130 * k, sm = g.createRadialGradient(sx, sy, 0, sx, sy, r); sm.addColorStop(0, `rgba(58,50,46,${0.3 * (1 - q)})`); sm.addColorStop(1, 'rgba(58,50,46,0)'); g.fillStyle = sm; g.beginPath(); g.arc(sx, sy, r, 0, 7); g.fill(); }
    const glow = g.createRadialGradient(x, y - H * 0.4, 1, x, y - H * 0.4, H * 1.7); glow.addColorStop(0, 'rgba(240,150,60,.34)'); glow.addColorStop(1, 'rgba(240,120,40,0)'); g.fillStyle = glow; g.beginPath(); g.arc(x, y - H * 0.4, H * 1.7, 0, 7); g.fill();
    for (const [ox, sc, o] of [[-0.55, 0.7, 0.9], [0.5, 0.82, 2.3], [0, 1, 0]]) { // 三條火舌：兩側矮、中間高，各自擺動
      const fh = H * sc * (0.88 + 0.12 * Math.sin(ph * 1.9 + o)), fw = 7.5 * k * (0.7 + sc * 0.5), bx = x + ox * 13 * k, sw = Math.sin(ph + o) * 4 * k * sc, gr = g.createLinearGradient(0, y, 0, y - fh); gr.addColorStop(0, 'rgba(150,44,24,.92)'); gr.addColorStop(0.45, 'rgba(222,112,40,.9)'); gr.addColorStop(0.85, 'rgba(244,196,96,.75)'); gr.addColorStop(1, 'rgba(250,224,150,0)'); g.fillStyle = gr;
      g.beginPath(); g.moveTo(bx - fw, y); g.bezierCurveTo(bx - fw * 1.3, y - fh * 0.4, bx - fw * 0.3 + sw, y - fh * 0.62, bx + sw * 1.5, y - fh); g.bezierCurveTo(bx + fw * 0.6 + sw * 0.5, y - fh * 0.62, bx + fw * 1.3, y - fh * 0.38, bx + fw, y); g.quadraticCurveTo(bx, y + 3 * k, bx - fw, y); g.fill();
    }
    g.fillStyle = 'rgba(246,190,90,.85)'; for (let j = 0; j < 3; j++) { const q = (t / 900 + j / 3 + i * 0.31) % 1; g.globalAlpha = 1 - q; g.beginPath(); g.arc(x + Math.sin(ph * 0.7 + j * 2.4) * 10 * k + d * q * 8 * k, y - H * 0.7 - q * 46 * k, 1.3 * k + 0.4, 0, 7); g.fill(); } g.globalAlpha = 1;
  }
  wallSeg(g, W, y, t = 0) {
    const gate = y >= 205 && y < 325, [x, py, k] = this.pr(W.x, y), [, py2] = this.pr(W.x, y + 40), H = 46 * k;
    if (gate && W.hp <= 0) { g.fillStyle = 'rgba(60,45,30,.6)'; g.fillRect(x - 12, py2 - 6, 24, 6); return; } const hw = gate ? 8 * k : 10 * k, hh = gate ? H * 0.8 : H;
    g.fillStyle = gate ? '#6b4426' : '#a79a80'; g.fillRect(x - hw, py - hh, hw * 2, py2 - py + hh); g.strokeStyle = gate ? '#2c1d10' : 'rgba(50,42,30,.7)'; g.lineWidth = 1; g.strokeRect(x - hw, py - hh, hw * 2, py2 - py + hh);
    if (!gate) { g.fillStyle = '#8d8067'; g.fillRect(x - 12 * k, py - H - 6 * k, 9 * k, 7 * k); g.fillRect(x + 3 * k, py - H - 6 * k, 9 * k, 7 * k); } else if (y === 280) { const [, gy] = this.pr(W.x, 200); g.fillStyle = 'rgba(0,0,0,.5)'; g.fillRect(x - 36, gy - H - 18, 72, 9); g.fillStyle = '#d9862f'; g.fillRect(x - 35, gy - H - 17, 70 * W.hp / W.max, 7); }
    xmasWall(g, x, py, H, k, gate, y === 240, t);
  }
  squad(g, u, t) {
    const o = this.pos[u.id] ||= { x: u.x, y: u.y }, mv = Math.hypot(u.x - o.x, u.y - o.y) > 1; o.x += (u.x - o.x) * 0.18; o.y += (u.y - o.y) * 0.18;
    const [x, y, k] = this.pr(o.x, o.y), dir = u.side ? -1 : 1, col = u.side ? NATIONS[this.v.battle.foe].color : '#1e5a41', big = u.k === 'siege' || u.k === 'navy', n = Math.max(1, Math.ceil(u.n / Math.max(0.6, u.max) * (big ? 2 : u.k === 'cav' ? 7 : 12)));
    if (this.sel.has(u.id)) { g.strokeStyle = '#f2c14e'; g.lineWidth = 3; g.beginPath(); g.ellipse(x, y, 36 * k, 16 * k, 0, 0, 7); g.stroke(); }
    g.globalAlpha = u.rout ? 0.6 : 1; g.fillStyle = 'rgba(30,25,15,.22)'; g.beginPath(); g.ellipse(x, y + 2, 30 * k, 12 * k, 0, 0, 7); g.fill();
    for (let i = 0; i < n; i++) { const cols = big ? 1 : 4, row = Math.floor(i / cols); this.man(g, u.k, x + ((i % cols) - (cols - 1) / 2) * 13 * k + (row % 2) * 5 * k, y + (row - 1) * 9 * k - (mv ? Math.abs(Math.sin(t / 110 + i * 1.7)) * 3 * k : 0), k, dir, col, mv ? t + i * 90 : 0, XMAS && !u.side); }
    const px = x - dir * 12 * k, wv = Math.sin(t / 200 + u.id) * 3; g.strokeStyle = '#2c241a'; g.lineWidth = 2; g.beginPath(); g.moveTo(px, y); g.lineTo(px, y - 56 * k); g.stroke(); g.fillStyle = u.rout ? '#ddd' : col; g.beginPath(); g.moveTo(px, y - 56 * k); g.quadraticCurveTo(x + dir * 2 * k, y - 59 * k + wv, x + dir * 14 * k, y - 55 * k + wv); g.lineTo(x + dir * 14 * k, y - 35 * k + wv); g.quadraticCurveTo(x, y - 39 * k + wv, px, y - 36 * k); g.fill();
    g.fillStyle = u.rout ? '#333' : '#fff'; g.font = `bold ${15 * k}px ${KAI}`; g.textAlign = 'center'; g.fillText(u.rout ? '潰' : u.mil ? '民' : UNITS[u.k].g, x + dir * k, y - 41 * k); g.globalAlpha = 1;
    g.fillStyle = 'rgba(30,25,15,.5)'; g.fillRect(x - 20 * k, y + 15 * k, 40 * k, 7); g.fillStyle = u.side ? '#b3472f' : '#3f8a5c'; g.fillRect(x - 20 * k, y + 15 * k, 40 * k * Math.min(1, u.n / u.max), 4); g.fillStyle = '#e2b23c'; g.fillRect(x - 20 * k, y + 15 * k + 4, 40 * k * Math.max(0, u.m) / 100, 3); if (u.st) { g.fillStyle = '#5b2b73'; g.font = `bold 22px ${KAI}`; g.fillText('疑', x, y - 64 * k); }
  }
  man(g, k, x, y, s, d, col, t, hat) {
    g.lineWidth = 1; g.strokeStyle = '#2c241a';
    if (k === 'siege') { g.fillStyle = '#7a5330'; g.fillRect(x - 18 * s, y - 14 * s, 36 * s, 10 * s); g.strokeRect(x - 18 * s, y - 14 * s, 36 * s, 10 * s); g.lineWidth = 3; g.beginPath(); g.moveTo(x, y - 12 * s); g.lineTo(x - d * 20 * s, y - 34 * s); g.stroke(); g.fillStyle = '#3a2a18'; for (const o of [-12, 12]) { g.beginPath(); g.arc(x + o * s, y - 2, 6 * s, 0, 7); g.fill(); } return; }
    if (k === 'navy') { g.fillStyle = '#6b4a2c'; g.beginPath(); g.moveTo(x - 22 * s, y - 10 * s); g.lineTo(x + 22 * s, y - 10 * s); g.lineTo(x + 14 * s, y + 1); g.lineTo(x - 14 * s, y + 1); g.closePath(); g.fill(); g.stroke(); g.fillStyle = '#efe4c8'; g.beginPath(); g.moveTo(x, y - 10 * s); g.lineTo(x, y - 34 * s); g.quadraticCurveTo(x + d * 18 * s, y - 24 * s, x + d * 2, y - 12 * s); g.fill(); g.stroke(); return; }
    let h = 0; if (k === 'cav') { h = 9 * s; g.fillStyle = '#5a3d25'; g.beginPath(); g.ellipse(x, y - 7 * s, 9 * s, 4.5 * s, 0, 0, 7); g.fill(); g.beginPath(); g.ellipse(x + d * 10 * s, y - 12 * s, 3 * s, 5 * s, d * 0.6, 0, 7); g.fill(); const l = Math.sin(t / 80) * 3 * s; g.strokeStyle = '#3a2716'; g.lineWidth = 1.6 * s; g.beginPath(); g.moveTo(x - 6 * s, y - 4 * s); g.lineTo(x - 6 * s + l, y + 2); g.moveTo(x + 6 * s, y - 4 * s); g.lineTo(x + 6 * s - l, y + 2); g.stroke(); }
    g.fillStyle = col; g.beginPath(); g.moveTo(x - 4 * s, y - h); g.lineTo(x + 4 * s, y - h); g.lineTo(x + 3 * s, y - 11 * s - h); g.lineTo(x - 3 * s, y - 11 * s - h); g.fill(); g.fillStyle = '#e6c9a0'; g.beginPath(); g.arc(x, y - 13.5 * s - h, 3 * s, 0, 7); g.fill(); g.fillStyle = '#2c241a'; g.beginPath(); g.arc(x, y - 14.5 * s - h, 3.2 * s, Math.PI, 0); g.fill(); if (hat) xmasHat(g, x, y - 14.5 * s - h, s, d);
    g.strokeStyle = '#3a2d1c'; g.lineWidth = 1.2; g.beginPath(); if (k === 'arc') g.arc(x + d * 4 * s, y - 8 * s, 6 * s, d > 0 ? -1.2 : Math.PI - 1.2, d > 0 ? 1.2 : Math.PI + 1.2); else { const p = Math.sin(t / 120) * 2 * s; g.moveTo(x + d * (2 * s + p), y - 5 * s - h); g.lineTo(x + d * (14 * s + p), y - 15 * s - h); } g.stroke();
  }
}

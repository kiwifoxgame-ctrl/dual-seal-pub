// 兩支手把（或鍵盤）各自操作一位角色：虛擬游標，限制在自己的面板內
import { sfx } from './audio.js';
const KEY = { w: [0, -1], s: [0, 1], a: [-1, 0], d: [1, 0] };
export class Cursors {
  constructor(app) {
    this.app = app; this.cur = {}; this.keys = new Set(); this.kb = null; this.last = 0;
    const typing = e => /INPUT|TEXTAREA|SELECT/.test(e.target.tagName);
    addEventListener('keydown', e => {
      if (typing(e) || e.ctrlKey || e.metaKey || !app.playing) return; const k = e.key.toLowerCase();
      if (KEY[k] || k === 'q' || k === 'e') { this.keys.add(k); if (!this.kb && KEY[k]) { this.kb = app.mode === 'local' ? 'chancellor' : app.main; this.make('kb', this.kb); } }
      if (this.kb && k === 'f' && !e.repeat) this.down('kb'); if (k === 'escape') app.escape(); if (k === 'c' && !e.repeat) app.court(); if (k === 'm' && !e.repeat) app.panes[this.kb || app.main]?.toggleMemo();
    });
    addEventListener('keyup', e => { const k = e.key.toLowerCase(); this.keys.delete(k); if (k === 'f' && this.cur.kb) this.up('kb'); }); addEventListener('blur', () => this.keys.clear());
    addEventListener('pointermove', e => { if (e.isTrusted && e.pointerType === 'mouse' && this.cur.kb && performance.now() - this.cur.kb.t > 4000) { this.cur.kb.el.remove(); delete this.cur.kb; this.kb = null; } });
  }
  make(id, role) { if (this.cur[id]) return this.cur[id]; const el = document.createElement('div'); el.className = `vcur ${role}`; el.textContent = role === 'general' ? '武' : '文'; document.body.append(el); const r = this.area(role); return (this.cur[id] = { el, role, x: (r.left + r.right) / 2, y: (r.top + r.bottom) / 2, t: performance.now(), b: {} }); }
  area(role) { const a = this.app, open = document.querySelector('.modal:not([hidden])'); if (open || a.mode !== 'local' || a.views[a.main]?.battle) return { left: 0, top: 0, right: innerWidth, bottom: innerHeight }; return a.panes[role].root.getBoundingClientRect(); }
  at(c) { c.el.hidden = true; const t = document.elementFromPoint(c.x, c.y); c.el.hidden = false; return t; }
  ev(c, type, t) { t?.dispatchEvent(new PointerEvent(type, { bubbles: true, clientX: c.x, clientY: c.y, pointerId: c.role === 'general' ? 92 : 91, button: 0, pointerType: 'pen' })); }
  down(id) { const c = this.cur[id]; if (!c) return; c.t = performance.now(); const t = this.at(c); c.hold = t; if (t?.tagName === 'CANVAS') this.ev(c, 'pointerdown', t); }
  up(id) { const c = this.cur[id], t = c?.hold; if (!t) return; c.hold = null; if (t.tagName === 'CANVAS') { this.ev(c, 'pointerup', t); return; } const b = t.closest('button,[data-ui],[data-a],input,label'); if (!b) return; const r = b.dataset.role; if (r && this.app.mode === 'local' && r !== c.role) { sfx('bad'); this.app.toast('那是對方的玉璽', 'bad'); return; } if (b.tagName === 'INPUT') b.focus(); else b.click(); }
  scroll(c, dy) { let t = this.at(c); while (t && !(t.scrollHeight > t.clientHeight + 4 && /auto|scroll/.test(getComputedStyle(t).overflowY))) t = t.parentElement; if (t) t.scrollTop += dy; }
  frame(now) {
    const dt = Math.min(0.05, (now - this.last) / 1000); this.last = now; if (!this.app.playing) return;
    if (this.cur.kb) { const c = this.cur.kb; let x = 0, y = 0; for (const k of this.keys) if (KEY[k]) { x += KEY[k][0]; y += KEY[k][1]; } this.move(c, x, y, dt); if (this.keys.has('q')) this.scroll(c, -700 * dt); if (this.keys.has('e')) this.scroll(c, 700 * dt); }
    const pads = [...(navigator.getGamepads?.() || [])].filter(Boolean).slice(0, 2);
    pads.forEach((p, i) => {
      const id = 'p' + p.index, role = this.app.mode === 'local' ? (pads.length === 1 ? 'general' : i ? 'general' : 'chancellor') : this.app.main; let c = this.cur[id]; if (c && c.role !== role) { c.el.remove(); delete this.cur[id]; c = null; }
      const dz = v => (Math.abs(v) < 0.18 ? 0 : v), ax = p.axes.map(dz), any = ax.some(Boolean) || p.buttons.some(b => b.pressed); if (!c) { if (!any) return; c = this.make(id, role); }
      this.move(c, (ax[0] || 0) + (p.buttons[15]?.pressed ? 1 : 0) - (p.buttons[14]?.pressed ? 1 : 0), (ax[1] || 0) + (p.buttons[13]?.pressed ? 1 : 0) - (p.buttons[12]?.pressed ? 1 : 0), dt); const pn = this.app.panes[role];
      if (ax[3] || ax[2]) { const t = this.at(c); if (t?.tagName === 'CANVAS' && pn.map.c === t) { pn.map.x += (ax[2] || 0) * 600 * dt / pn.map.z; pn.map.y += (ax[3] || 0) * 600 * dt / pn.map.z; pn.map.clamp(); } else this.scroll(c, (ax[3] || 0) * 900 * dt); }
      const edge = (n, dn, up) => { const q = !!p.buttons[n]?.pressed; if (q && !c.b[n]) dn?.(); if (!q && c.b[n]) up?.(); c.b[n] = q; };
      edge(0, () => this.down(id), () => this.up(id)); edge(1, () => this.app.escape()); edge(2, () => pn.toggleMemo()); edge(3, () => this.app.court()); edge(9, () => this.app.send(role, { type: 'ready', v: !this.app.views[role].ready[role] }));
      const tab = d => { const ks = [...pn.root.querySelectorAll('nav button')], k = ks.findIndex(b => b.classList.contains('on')); ks[(k + d + ks.length) % ks.length]?.click(); }; edge(4, () => tab(-1)); edge(5, () => tab(1)); if (p.buttons[6]?.pressed) pn.map.zoom(1 - dt); if (p.buttons[7]?.pressed) pn.map.zoom(1 + dt);
    });
  }
  move(c, x, y, dt) { const r = this.area(c.role); if (x || y) { c.t = performance.now(); c.v = Math.min(1100, (c.v || 350) + 1600 * dt); } else c.v = 350; c.x = Math.max(r.left + 4, Math.min(r.right - 4, c.x + x * c.v * dt)); c.y = Math.max(r.top + 4, Math.min(r.bottom - 4, c.y + y * c.v * dt)); c.el.style.transform = `translate(${c.x}px,${c.y}px)`; if (c.hold?.tagName === 'CANVAS' && (x || y)) this.ev(c, 'pointermove', c.hold); }
  clear() { for (const k in this.cur) this.cur[k].el.remove(); this.cur = {}; this.kb = null; this.keys.clear(); }
}

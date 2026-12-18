// 連線：SSE 收狀態、POST 送指令；WebRTC 點對點語音
const BASE = (window.DS_API || '').replace(/\/$/, ''); // 網頁與伺服器分開部署時，由 config.js 指定伺服器網址
export async function api(k, body, ms = 9000) {
  const ac = new AbortController(), tm = setTimeout(() => ac.abort(), ms);
  try { const r = await fetch(BASE + '/api/' + k, { signal: ac.signal, ...(body ? { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) } : {}) }); return await r.json(); } catch { return { error: '無法連上伺服器', offline: true }; } finally { clearTimeout(tm); }
}
const sleep = ms => new Promise(r => setTimeout(r, ms));
const POLL = () => { try { return !!window.DS_POLL || localStorage.getItem('ds_poll') === '1'; } catch { return false; } }; // 強制只用輪詢（測試用，或 SSE 被擋的網路）
// 弱連線模式：
//  1. 指令排隊，送不出去就重試；每個指令帶序號，伺服器不會重複執行
//  2. SSE 斷了或卡住就改用輪詢，恢復後自動切回
//  3. 伺服器休眠或重啟把房間弄丟時，拿本機保管的「續局票」請伺服器原地復原
export class Net {
  constructor(seat, on) {
    this.seat = seat; this.on = on; this.q = []; this.n = Date.now() * 1000; this.v = -1; this.st = ''; this.beat = 0; this.opened = 0; this.inBattle = false; this.recAt = 0;
    try { const k = JSON.parse(localStorage.getItem('ds_ticket')); this.tk = k && k.code === seat.code ? k.t : null; } catch { this.tk = null; }
    this.open(); if (this.es) this.tm = setTimeout(() => this.loop(), 2500); else this.loop();
  }
  open() {
    this.es?.close(); this.es = null; if (this.closed || POLL()) return; this.opened = Date.now();
    const { code, token } = this.seat, es = this.es = new EventSource(`${BASE}/api/events?code=${encodeURIComponent(code)}&token=${encodeURIComponent(token)}`), live = f => e => { if (es !== this.es) return; this.beat = Date.now(); this.set('ok'); f && f(JSON.parse(e.data)); };
    es.addEventListener('state', live(d => this.state(d))); es.addEventListener('battle', live(d => this.on.battle(d))); es.addEventListener('signal', live(d => this.signal(d))); es.addEventListener('ticket', live(d => this.keep(d.t))); es.addEventListener('hb', live());
    es.onopen = () => { if (es === this.es) this.beat = Date.now(); }; es.onerror = () => { if (es !== this.es) return; if (this.st === 'ok') this.set('off'); if (this.st === 'off' || es.readyState === 2) this.kick(); };
  }
  state(d) { if (d.v != null) this.v = d.v; this.inBattle = !!d.view.battle; this.on.state(d); }
  keep(t) { if (!t || t === this.tk) return; this.tk = t; try { localStorage.setItem('ds_ticket', JSON.stringify({ code: this.seat.code, t })); } catch { } }
  set(st) { const k = st + this.q.length; if (k === this.sk) return; this.sk = k; this.st = st; this.on.link(st, this.q.length); }
  sseOk() { return this.es && this.es.readyState === 1 && Date.now() - this.beat < 11000; }
  kick() { clearTimeout(this.tm); this.tm = setTimeout(() => this.loop(), 300); }
  async loop() {
    clearTimeout(this.tm); if (this.closed || this.looping) return; this.looping = true;
    try {
      if (!this.sseOk()) {
        const r = await api('poll', { ...this.seat, v: this.v }, 7000); if (this.closed) return;
        if (r.offline) this.set('off');
        else if (r.gone) { if (!(await this.recover())) return; }
        else if (!r.error) {
          if (!this.sseOk()) this.set('weak'); if (r.view) this.state(r); else if (r.battle) this.on.battle(r.battle); if (r.ticket) this.keep(r.ticket);
          if (!this.sseOk() && Date.now() - this.opened > (this.es?.readyState === 2 ? 4000 : 20000)) this.open(); // 伺服器通了：把斷掉或卡死的 SSE 重開
        }
      }
    } finally { this.looping = false; if (!this.closed) this.tm = setTimeout(() => this.loop(), this.sseOk() ? 2500 : this.inBattle ? 600 : 2000); }
  }
  // 房間不在伺服器上了（休眠／重啟）：用續局票復原
  recover() { return this.rec ||= this._recover().finally(() => { this.rec = null; }); }
  async _recover() {
    if (!this.tk || Date.now() - this.recAt < 15000) { this.lost(); return false; } // 剛復原過還是進不去：席位真的失效了
    const r = await api('restore', { ticket: this.tk }, 12000); if (this.closed) return false; if (r.offline) { this.set('off'); return true; } if (!r.ok) { this.lost(); return false; }
    this.recAt = Date.now(); if (r.restored) this.on.note('伺服器曾休眠，已從最近的進度復原'); this.v = -1; this.open(); return true;
  }
  lost() { if (this.closed) return; this.on.lost(); }
  act(a) { if (this.q.length >= 24) return Promise.resolve({ error: '連線不穩，指令已排滿，請稍候' }); return new Promise(res => { this.q.push({ a, n: ++this.n, res, t: Date.now() }); this.set(this.st); this.pump(); }); }
  async pump() {
    if (this.busy) return; this.busy = true; let wait = 600;
    while (this.q.length && !this.closed) {
      const j = this.q[0]; if (j.a?.type === 'battle' && Date.now() - j.t > 4000) { this.q.shift(); j.res({ error: null }); continue; } // 即時戰鬥的指令過時就丟掉
      const r = await api('act', { ...this.seat, a: j.a, n: j.n }); if (this.closed) break;
      if (r.offline) { this.set('off'); await sleep(wait); wait = Math.min(6000, wait * 1.7); continue; }
      if (r.gone) { if (!(await this.recover())) break; await sleep(400); continue; }
      wait = 600; if (this.q[0] === j) this.q.shift(); j.res(r); if (!this.sseOk()) this.kick();
    }
    this.busy = false; if (!this.closed) this.set(this.st === 'off' && !this.q.length ? (this.sseOk() ? 'ok' : 'weak') : this.st);
  }
  close() { this.closed = true; clearTimeout(this.tm); this.es?.close(); for (const j of this.q.splice(0)) j.res({ error: null }); this.hang(); }
  // ── 語音 ──
  async voice() {
    if (this.pc) { this.hang(); api('signal', { ...this.seat, data: { bye: 1 } }); return false; }
    if (!navigator.mediaDevices) throw new Error('語音需在 https 或 localhost 開啟');
    await this.setup(); const o = await this.pc.createOffer(); await this.pc.setLocalDescription(o); api('signal', { ...this.seat, data: { sdp: this.pc.localDescription } }); return true;
  }
  async setup() {
    const cfg = await api('config'); this.mic = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true } });
    const pc = this.pc = new RTCPeerConnection({ iceServers: cfg.ice || [] }); this.wait = [];
    for (const t of this.mic.getTracks()) pc.addTrack(t, this.mic); pc.onicecandidate = e => { if (e.candidate) api('signal', { ...this.seat, data: { ice: e.candidate } }); };
    pc.ontrack = e => { const a = this.audio ||= new Audio(); a.srcObject = e.streams[0]; a.play().catch(() => {}); }; pc.onconnectionstatechange = () => this.on.voice(pc.connectionState);
  }
  async signal(d) {
    if (!d) return;
    try {
      if (d.bye) { this.hang(); this.on.voice('closed'); return; }
      if (d.ice) { if (this.pc?.remoteDescription) await this.pc.addIceCandidate(d.ice); else (this.wait ||= []).push(d.ice); return; }
      if (d.sdp?.type === 'offer') { if (!this.pc) { if (!(await this.on.call())) { api('signal', { ...this.seat, data: { bye: 1 } }); return; } const w = this.wait || []; await this.setup(); this.wait = w; } else if (this.seat.role === 'chancellor') return; else await this.pc.setLocalDescription({ type: 'rollback' }); await this.pc.setRemoteDescription(d.sdp); await this.pc.setLocalDescription(await this.pc.createAnswer()); api('signal', { ...this.seat, data: { sdp: this.pc.localDescription } }); } else if (d.sdp && this.pc) await this.pc.setRemoteDescription(d.sdp);
      for (const c of (this.wait || []).splice(0)) await this.pc.addIceCandidate(c);
    } catch (e) { console.warn('voice', e); this.hang(); this.on.voice('failed'); }
  }
  hang() { this.pc?.close(); this.pc = null; this.mic?.getTracks().forEach(t => t.stop()); this.mic = null; this.wait = []; }
}

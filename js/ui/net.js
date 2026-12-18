// 連線：SSE 收狀態、POST 送指令；WebRTC 點對點語音
const BASE = (window.DS_API || '').replace(/\/$/, ''); // 網頁與伺服器分開部署時，由 config.js 指定伺服器網址
export async function api(k, body) {
  try { const r = await fetch(BASE + '/api/' + k, body ? { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) } : {}); return await r.json(); } catch { return { error: '無法連上伺服器' }; }
}
export class Net {
  constructor(seat, on) { this.seat = seat; this.on = on; this.open(); }
  open() {
    const { code, token } = this.seat, es = this.es = new EventSource(`${BASE}/api/events?code=${encodeURIComponent(code)}&token=${encodeURIComponent(token)}`);
    es.addEventListener('state', e => this.on.state(JSON.parse(e.data))); es.addEventListener('battle', e => this.on.battle(JSON.parse(e.data))); es.addEventListener('signal', e => this.signal(JSON.parse(e.data)));
    es.onopen = () => this.on.link(true); es.onerror = () => { this.on.link(false); if (es.readyState === 2 && !this.closed) this.on.lost(); };
  }
  act(a) { return api('act', { ...this.seat, a }); }
  close() { this.closed = true; this.es.close(); this.hang(); }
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

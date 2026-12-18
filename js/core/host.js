// 主控端：本機與伺服器共用。持有完整狀態，AI 席位由此驅動
import { newGame, act, tickBattle } from './engine.js';
import { partnerStep, persuade } from './partner.js';
import { viewFor } from './view.js';
export class GameHost {
  constructor({ state, opts, ai = {} }) { this.s = state || newGame(opts); this.ai = { ...ai }; this.listeners = []; this.step(); }
  act(role, a) {
    if (a?.type === 'persuade') { const o = role === 'chancellor' ? 'general' : 'chancellor'; if (!this.ai[o]) return '請直接與對方商議'; const e = persuade(this.s, o, this.ai[o], a.id); this.changed(); return e; }
    const e = act(this.s, role, a); if (!e) { this.step(); this.changed(); } return e;
  }
  setAI(role, persona) { if (persona) this.ai[role] = persona; else delete this.ai[role]; this.step(); this.changed(); }
  step() { for (let i = 0; i < 12; i++) { let d = false; for (const r of ['chancellor', 'general']) if (this.ai[r] && !this.s.battle) d = partnerStep(this.s, r, this.ai[r], !this.ai[r === 'chancellor' ? 'general' : 'chancellor']) || d; if (!d) break; } }
  tick(dt) { // 親征時呼叫；回傳是否仍在交戰
    if (!this.s.battle) return false; for (const r of ['chancellor', 'general']) if (this.ai[r]) partnerStep(this.s, r, this.ai[r]);
    tickBattle(this.s, dt); if (!this.s.battle) { this.step(); this.changed(); } return true;
  }
  view(role) { const v = viewFor(this.s, role); v.ai = this.ai; return v; }
  changed() { for (const f of this.listeners) f(); }
}

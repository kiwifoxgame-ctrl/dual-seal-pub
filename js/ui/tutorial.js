// 漸進式教學：先練相國 → 再練將軍 → 最後合作。done(v, g) 為達成條件（v 相國視角、g 將軍視角）
export const STEPS = [
  { who: '先王遺詔', t: '靖國弱小，先王臨終把兩枚玉璽分託兩人：<b>相國</b>掌錢糧民政（左），<b>大將軍</b>掌兵符征伐（右）。教學中兩邊都由你操作；有同伴的話，現在就可以各坐一邊。', tn: '靖國弱小，先王臨終把兩枚玉璽分託兩人：<b>相國</b>掌錢糧民政，<b>大將軍</b>掌兵符征伐。教學中兩邊都由你操作：畫面一次顯示一位，用最上方的<b>「相國／大將軍」</b>鈕切換；教學也會自動換到該出手的那一位。', next: 1 },
  { who: '目標', t: '勝利要同時滿足兩件事：<b>取得敵國都城（或使其稱臣）</b>，而且<b>全國民心達 60%</b>。中央儀表可以看到金、糧、人口、民心、威望與猜忌。', next: 1 },
  { who: '朝議', t: '每季分四階段：朝議 → 施政 → 蓋印 → 結算。朝議時兩人商量方針。商量完，請<b>雙方都按下「議定，退朝」</b>。', done: v => v.phase !== 'council' || v.turn > 0 },
  { who: '相國・民政', t: '輪到相國。在左邊「城池」分頁選一座城，按<b>開墾農田</b>。農田多，秋收才會多。', tn: '輪到相國。在「城池」分頁選一座城，按<b>開墾農田</b>。農田多，秋收才會多。', done: v => Object.values(v.cities).some(c => c.farm > 1), tab: ['chancellor', 'cities'] },
  { who: '相國・法令', t: '切到左邊「國政」分頁，頒布一道<b>政令</b>（例如勸農令）。這裡也能調稅率：稅越重，溫飽掉得越快。', tn: '切到「國政」分頁，頒布一道<b>政令</b>（例如勸農令）。這裡也能調稅率：稅越重，溫飽掉得越快。', done: v => v.edicts.length > 0, tab: ['chancellor', 'state'] },
  { who: '將軍・徵兵', t: '輪到大將軍。在右邊「城防」分頁選自己的城，<b>徵募步兵</b>。上限由相國決定，每徵 1 萬兵就少 1 萬勞力；春天徵兵還會折損秋收，少量就好。', tn: '輪到大將軍，畫面已經換過去了。在「城防」分頁選自己的城，<b>徵募步兵</b>。上限由相國決定，每徵 1 萬兵就少 1 萬勞力；春天徵兵還會折損秋收，少量就好。', done: (v, g) => g.troops > 27.05 || v.turn > 0, tab: ['general', 'city'] },
  { who: '將軍・剿匪', t: '平皋有盜匪，這是只有相國看得到的治安細節。在右邊「軍隊」分頁選<b>陸景行軍</b>，軍令改成<b>剿匪</b>，再點地圖上的<b>平皋</b>，按「進駐平皋」。', tn: '平皋有盜匪，這是只有相國看得到的治安細節。在「軍隊」分頁選<b>陸景行軍</b>，軍令改成<b>剿匪</b>，再點地圖上的<b>平皋</b>，按「進駐平皋」。', done: (v, g) => v.turn > 0 || Object.values(g.armies).some(a => a.stance === 'bandit' && (a.order?.to === 'pinggao' || a.at === 'pinggao')), tab: ['general', 'army'] },
  { who: '奏摺', t: '兩人掌握的情報不同，所以要常溝通。任一方按下<b>「奏摺」</b>，送出一則標記給對方。', done: v => v.memos.some(m => m.by !== 'court') },
  { who: '雙璽合印', t: '重大國策需要兩枚玉璽。在任一邊「外交」分頁，對獠部提出<b>宣戰</b>。', tn: '重大國策需要兩枚玉璽。在「外交」分頁，對獠部提出<b>宣戰</b>。', done: v => v.proposals.some(p => p.type === 'war') || v.nations.man.status === 'war', tab: ['general', 'diplo'] },
  { who: '蓋印', t: '雙方都按<b>「施政完畢」</b>，進入蓋印階段。然後在朝堂上讓<b>文、武兩枚印都蓋下</b>。意見不合時可用「專斷」，但猜忌會上升。', done: v => v.nations.man.status === 'war' },
  { who: '頒行', t: '雙方按下<b>「合印已畢」</b>，本季就會結算：行軍、戰鬥、收成、民心依序計算。', done: v => v.turn > 0 },
  { who: '進攻', t: '宣戰後就能攻城。選一支軍隊，點相鄰的敵城（風鳴或黑水），選<b>強攻</b>或<b>圍困</b>。想親自指揮，先把<b>「親征」</b>打開。', done: (v, g) => Object.values(g.armies).some(a => a.owner === 'jing' && a.order && g.cities[a.order.to]?.owner !== 'jing') || v.stats.battles > 0, tab: ['general', 'army'] },
  { who: '糧道', t: '圍城或駐在新占城池的軍隊不會自動補給，相國要在「糧道」分頁看<b>存糧與風險</b>。路上有盜匪或敵軍時，請將軍派一支軍隊改成「護糧」。', next: 1, tab: ['chancellor', 'supply'] },
  { who: '歸心', t: '攻下的城民心很低。<b>相國按「遣官安撫」、將軍留兵駐守</b>，兩件事一起做，歸心才會快速上升。接下來就靠兩位了：拿下<b>獠牙寨</b>，或勸獠部稱臣。', next: 1 },
];
export class Tutorial {
  constructor(app, i = 0) { this.app = app; this.i = Math.max(0, Math.min(STEPS.length - 1, i | 0)); this._rs = () => { if (this.app.tut === this && this.narrow() !== this._n) this.text(); }; addEventListener('resize', this._rs); this.el = document.getElementById('guide'); this.el.hidden = false; this.el.onclick = e => { if (e.target.dataset.g === 'next') this.go(); if (e.target.dataset.g === 'skip') this.end(); }; this.show(); }
  go() { this.i++; if (this.i >= STEPS.length) return this.end(); this.show(); this.app.autosave?.(true); } // 存進「繼續」：重新整理後從這一步接著教（反饋 #134）
  /** 手機直立：一次只顯示一位，沒有左右之分（style.css 的 .seats；反饋 #139） */
  narrow() { const e = document.querySelector('#gauge .seats'); return !!e && getComputedStyle(e).display === 'flex'; }
  show() { const s = STEPS[this.i]; if (s.tab) { const p = this.app.panes[s.tab[0]]; this.app.setSeat?.(s.tab[0], true); p.tab = s.tab[1]; if (s.tab[1] === 'army') p.army = null; if (s.who === '相國・民政') p.city = 'qinghe'; p.render(); } for (const r in this.app.panes) this.app.panes[r].root.classList.toggle('focus', s.tab?.[0] === r); this.el.dataset.side = s.tab?.[0] === 'general' ? 'left' : 'right'; this.text(); }
  text() { const s = STEPS[this.i], n = this._n = this.narrow(); this.el.innerHTML = `<small>教學 ${this.i + 1}／${STEPS.length}</small><h4>${s.who}</h4><p>${n && s.tn || s.t}</p><div class="row">${s.next ? '<button class="slip main" data-g="next">明白了</button>' : '<span class="dim">完成上述動作後會自動繼續</span>'}<button class="slip" data-g="skip">結束教學</button></div>`; }
  check() { const s = STEPS[this.i], { chancellor: v, general: g } = this.app.views; if (s?.done && s.done(v, g)) this.go(); }
  end() { removeEventListener('resize', this._rs); this.el.hidden = true; this.app.tut = null; this.app.autosave?.(true); for (const r in this.app.panes) this.app.panes[r].root.classList.remove('focus'); }
}

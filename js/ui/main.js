// 主程式：選單、三種模式（同屏／單人／連線）、畫面循環
import { LANG, LANGS, HTML_LANG, setLang, trDom } from './i18n.js'; // 要最先載入：zh-CN 時從第一個畫面就轉簡體
import { SCENARIOS, DIFFICULTY, PERSONA, ENDINGS, ROLE, CITY, startSpots, NATIONS as NAT_ } from '../core/data.js';
import { GameHost } from '../core/host.js';
import { Pane, esc, workFX } from './pane.js';
import { courtHTML, gaugeHTML } from './court.js';
import { BattleUI } from './battle.js';
import { Cursors } from './input.js';
import { Net, api } from './net.js';
import { Tutorial } from './tutorial.js';
import { initAudio, setMood, setVol, sfx, vol } from './audio.js';
import { newsBoot, showNews } from './news.js';
import { XMAS, xmasBanner, xmasGift, xmasEnd } from './xmas.js';
import { checkDeeds, deedToast, deedsHTML, setDeedTab, deedCount, rankName, TOTAL, DEEDS } from './deeds.js';
import { introDue, playIntro } from './intro.js';
import { markSeen, seenHTML, setSeenTab, seenBig, seenCount, SEEN_TOTAL } from './seen.js';
import { signPack, packOk, unsigned } from './savesig.js';
import { cloud, check, errText } from './account.js';
import { openFeedback, fbCheck, fbOn } from './feedback.js';
import { verdictHTML, shiMark, shiHTML, setShiTab, shiCount, SHI_TOTAL } from './verdict.js';
import { annalMark, annalsHTML, setAnnalPage, annalCount } from './annals.js';
import { trendHTML } from './trend.js';
const $ = s => document.querySelector(s), LS = { get: k => { try { return JSON.parse(localStorage.getItem(k)); } catch { return null; } }, set: (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); if (/^ds_(save\d|auto|ends)$/.test(k)) cloud.touch(); return true; } catch { return false; } } };
const pref = { faces: { chancellor: 'f', general: 'm' }, scenario: 'short', difficulty: 'normal', timed: false, role: 'chancellor', persona: 'loyal', clock: true, ...LS.get('ds_pref') };
const savePref = () => LS.set('ds_pref', pref);
// 字級：標準 1、大 1.15（預設）、特大 1.3。CSS 用 --fs，地圖城名用 window.DS_FS；英文 ×0.9、日文 ×0.95（句子較長）
const FS = { 1: '標準', 1.15: '大', 1.3: '特大' }, applyFs = () => { const f = FS[pref.fs] ? +pref.fs : 1.15; pref.fs = f; window.DS_FS = f; document.documentElement.style.setProperty('--fs', f * (LANG === 'en' ? 0.9 : LANG === 'ja' ? 0.95 : 1)); }, fsPick = (lang = false) => `<div class="fsrow"><span class="lgrp">字級 ${Object.entries(FS).map(([k, t]) => `<button class="slip ${+k === pref.fs ? 'on' : ''}" data-fs="${k}">${t}</button>`).join('')}</span>${lang ? `<span class="lgrp"><span>語言</span>${Object.entries(LANGS).map(([k, t]) => `<button class="slip ${k === LANG ? 'on' : ''}" data-lang="${k}" translate="no" lang="${HTML_LANG[k]}">${t}</button>`).join('')}</span>${fbOn ? '<button class="slip" data-m="feedback">意見回饋</button>' : ''}` : ''}</div>`;
applyFs();

const app = {
  mode: null, host: null, net: null, views: {}, panes: {}, main: 'chancellor', playing: false, tut: null, clock: 0, meta: null, seen: {},
  can(r) { return this.playing && (this.mode === 'local' || r === this.main); },
  face(r) { return `art/${r}_${pref.faces[r]}.${window.DS_ART || 'jpg'}`; },
  async send(role, a) {
    if (!this.can(role)) return; if (a.type === 'ready' && this.mode === 'local' && performance.now() - (this._swAt || 0) < 700 && role !== this._swBy) return; // 手機直立同屏：剛自動換人，連點的第二下不算另一位的（反饋 #79）
    const e = this.net ? (await this.net.act(a)).error : this.host.act(role, a);
    if (e) { this.toast(esc(e), 'bad'); sfx('bad'); } else { if (this.host && !this.host.s.battle) this.autosave(); if (a.type === 'stamp') sfx('stamp'); else if (['build', 'recruit', 'gift', 'trade', 'fortify', 'hire', 'marry', 'fund', 'labor'].includes(a.type)) sfx('coin'); else if (a.type === 'memo') sfx('memo'); }
  },
  // ── 開局 ──
  startLocal({ state, opts, ai = {}, role, mode, tut, local, auto }) {
    this.stop(); this.local = !!local; this.stale = false; this.slots = {}; this.autoAt = auto || Math.max(Date.now(), LS.get('ds_auto')?.at || 0); /* 開新局／讀檔＝接手「繼續」那一格；舊檔的時間若在未來（裝置時鐘曾經調快）也照樣接手（反饋 #171） */ try { this.host = new GameHost({ state, opts, ai }); } catch (e) { console.error(e); this.toast('存檔無法讀取', 'bad'); return; } this.mode = mode; this.main = role || 'chancellor'; this.begin(); this.host.listeners.push(() => this.refresh()); this.refresh(); this.timer = setInterval(() => { if (this.host.s.battle && !this.pause) { this.host.tick(0.1); if (this.host.s.battle) { const b = this.host.view(this.main); Object.assign(this.views[this.main], { battle: b.battle, gold: b.gold, food: b.food, prestige: b.prestige }); } } }, 100); if (tut || tut === 0) this.tut = new Tutorial(this, tut === true ? 0 : tut);
  },
  startNet(seat) {
    this.stop(); LS.set('ds_seat', seat); if (LOCAL && !lan.length) api('config').then(c => { lan = c.lan || []; this.waitBar(); }); this.mode = 'online'; this.main = seat.role; let first = true; this.seat = seat;
    this.net = new Net(seat, {
      state: d => { this.views[this.main] = d.view; this.meta = d.meta; if (first) { first = false; this.begin(); } this.refresh(true); }, battle: d => Object.assign(this.views[this.main], d), link: (st, n) => { const l = $('#link'); l.className = st === 'ok' ? '' : st; l.dataset.t = st === 'ok' ? '' : (st === 'weak' ? '弱連線模式' : '重新連線中…') + (n ? '（待送 ' + n + '）' : ''); l.title = st === 'ok' ? '連線良好' : st === 'weak' ? '連線不穩，已改用弱連線模式，遊戲照常進行' : '暫時連不上伺服器；下的指令會在恢復後送出'; }, note: m => this.toast(esc(m)),
      lost: () => { this.stop(); menu(); this.toast('席位已失效或房間已關閉', 'bad'); }, voice: s => { $('#voice').classList.toggle('on', s === 'connected'); if (s === 'connected') this.toast('語音已接通'); if (['failed', 'closed', 'disconnected'].includes(s)) this.toast('語音已中斷', 'bad'); }, call: () => confirmBox('對方邀請語音通話，是否接聽？（將使用麥克風）'),
    });
  },
  begin() {
    this.playing = true; this.ended = false; this.seen = {}; this.newDeeds = []; $('#menu').hidden = true; $('#game').hidden = false; $('#game').className = this.mode === 'local' ? 'local' : 'single'; this.shown = 'chancellor'; this._rd = null; $('#voice').hidden = $('#link').hidden = this.mode !== 'online'; $('#panes').innerHTML = '<section id="pL"></section><div id="gauge"></div><section id="pR"></section>';
    this.panes = {}; for (const r of this.mode === 'local' ? ['chancellor', 'general'] : [this.main]) this.panes[r] = new Pane($(r === 'chancellor' ? '#pL' : '#pR'), r, this); $('#battle').innerHTML = ''; { const cap = this.host?.s.capital || this.views[this.main]?.capital; if (cap) for (const r in this.panes) this.panes[r].city = cap; } this.bui = new BattleUI($('#battle'), this); this.phase = null;
  },
  stop() { clearInterval(this.timer); clearInterval(this.ck); this.net?.close(); this.net = this.host = null; this.playing = false; this.pause = false; /* 從選單離開時解除暫停，否則下一局的朝議倒數不走（反饋 #167） */ this.views = {}; this.meta = null; this.tut?.end(); this.court(false); cursors.clear(); $('#ending').hidden = true; $('#battle').hidden = true; $('#pausebox').hidden = true; setMood('calm'); },
  // 數值變動時在中欄跳出增減（金、糧、民心、威望、猜忌），讓玩家看得到每個決定的結果
  deltas(v, g) {
    const now = { gold: v.gold, food: v.food, morale: Math.round(v.morale), pres: v.prestige, susp: v.suspicion }, was = this.seen.g; this.seen.g = now; if (!was) return;
    for (const k in now) { const d = Math.round(now[k] - was[k]), e = g.querySelector('.gauge.' + k); if (!d || !e) continue; const i = document.createElement('i'); i.className = 'delta ' + ((k === 'susp' ? d < 0 : d > 0) ? 'up' : 'down'); i.textContent = (d > 0 ? '+' : '−') + Math.abs(d); i.addEventListener('animationend', () => i.remove()); e.querySelectorAll('.delta').forEach(x => x.remove()); e.append(i); }
  },
  // ── 更新 ──
  // 同屏雙人在手機直立畫面一次只顯示一位（style.css 的 .seat-g；反饋 #58）：上方「相國／大將軍」切換，一方按施政完畢就自動換另一方
  setSeat(r, quiet) { this.shown = r; $('#game').classList.toggle('seat-g', r === 'general'); if (!quiet) this.refresh(); },
  refresh() {
    if (!this.playing) return; if (this.host) for (const r of this.mode === 'local' ? ['chancellor', 'general'] : [this.main]) this.views[r] = this.host.view(r); const v = this.views[this.main];
    if (this.mode === 'local' && v) { const rd = v.ready || {}, o = this.shown === 'general' ? 'chancellor' : 'general', was = this._rd || {}; this._rd = { ...rd }; if (rd[this.shown] && !was[this.shown] && !rd[o]) { if (getComputedStyle($('#gauge .seats') || document.body).display === 'flex') { this._swAt = performance.now(); this._swBy = this.shown; } this.shown = o; $('#game').classList.toggle('seat-g', o === 'general'); } }
    for (const r in this.panes) this.panes[r].render(); const g = $('#gauge'), h = (this.mode === 'local' ? `<div class="seats">${['chancellor', 'general'].map(r => `<button class="slip ${r === 'chancellor' ? 'wen' : 'wu'}${this.shown === r ? ' on' : ''}" data-ui='{"seat":"${r}"}'>${ROLE[r]}${this.views[r]?.ready?.[r] ? ' ✓' : ''}</button>`).join('')}</div>` : '') + gaugeHTML(this) + (this.mode === 'local' ? '<button class="slip" data-ui=\'{"court":1}\'>朝堂</button>' : ''); if (g._h !== h) { g.innerHTML = h; g._h = h; } this.deltas(v, g); this.waitBar();
    const key = v.turn + v.phase; if (this.phase !== key) { const was = this.phase; this.phase = key; if (v.phase === 'council') { this.court(true); this.startClock(); this.autosave(); } else if (v.phase === 'seal') this.court(true); else this.court(false); if (was) setMood(v.phase === 'battle' ? 'battle' : 'calm'); if (v.phase === 'battle') { setMood('battle'); sfx('war'); this.bui = new BattleUI(($('#battle').replaceWith(Object.assign(document.createElement('div'), { id: 'battle' })), $('#battle')), this); } }
    $('#battle').hidden = !v.battle; if (!$('#court').hidden) this.drawCourt();
    if (v.lastSeal && v.lastSeal.n !== this.seen.seal) { if (this.seen.seal !== undefined) this.sealFX(v.lastSeal); /* 讀檔後第一個畫面只記下、不重播（反饋 #113） */ this.seen.seal = v.lastSeal.n; } else this.seen.seal ??= 0;
    if (v.battleReport && v.battleReport.n !== this.seen.br) { if (this.seen.br !== undefined) { const r = v.battleReport, won = r.me === 'att' ? r.result === 'win' : r.result === 'repelled'; this.toast(`<b>${CITY[r.city].name}之戰・${won ? '勝' : r.result === 'hold' ? '相持' : '敗'}</b><br>我損 ${r.us} 萬，${r.foe}軍損 ${r.th} 萬`, won ? 'good' : r.result === 'hold' ? '' : 'bad'); sfx(won ? 'good' : 'bad'); } this.seen.br = v.battleReport.n; } else this.seen.br ??= 0;
    const m = v.memos.at(-1); if (m && m.id !== this.seen.memo) { if (this.seen.memo !== undefined && m.by !== this.main && this.mode !== 'local') { this.toast(`<b>${ROLE[m.by]}奏摺</b><br>${memoText(m)}`, 'zou'); sfx('memo'); } this.seen.memo = m.id; } else this.seen.memo ??= null;
    const w = v.works; if (w) { if (this.seen.work !== undefined && w.n > this.seen.work) workFX(w.done.at(-1)); this.seen.work = w.n; }
    this.tut?.check(); for (const x of this.mode === 'local' ? Object.values(this.views) : [v]) markSeen(x, () => cloud.touch()); /* 同屏兩人的密報都看得到；單人不收 AI 搭檔那邊的密報 */ this.deeds(v); if (v.over) this.ending(v);
  },
  // 功業錄：新達成的跳一張（結局時改列在結局畫面）
  deeds(v, only) { for (const k of checkDeeds(v, () => cloud.touch(), only)) { this.newDeeds.push(k); if (!v.over) { this.toast(deedToast(k), 'feat'); sfx('good'); } } },
  waitBar() { const b = $('#wait'); if (this.mode !== 'online' || !this.meta) { b.hidden = true; return; } const o = this.main === 'general' ? 'chancellor' : 'general', s = this.meta.seats[o]; b.hidden = s.online; const h = `<b>${s.taken ? `${ROLE[o]}已離線` : `等候${ROLE[o]}入朝`}</b>　房號 <code>${esc(this.meta.code)}</code>${LOCAL && lan[0] && !s.taken ? ` 區網好友請開 <code class="url">${esc(invite())}</code>` : ''} <button class="slip" data-m="copy">複製邀請連結</button>${s.ai ? `<span>AI（${PERSONA[s.ai].name}）暫代中</span>` : Object.entries(PERSONA).map(([k, p]) => `<button class="slip" data-m="ai" data-v="${k}">由${p.name} AI 暫代</button>`).join('')}`; if (b._h !== h) { b.innerHTML = h; b._h = h; } },
  startClock() { clearInterval(this.ck); this.clock = pref.clock ? 90 : 0; this.ck = setInterval(() => { if (this.clock > 0 && !this.pause) { this.clock--; const c = $('#court .clock b'); if (c) c.textContent = this.clock; if (!this.clock && this.views[this.main]?.phase === 'council') this.toast('朝議時限已到，請盡速議定'); } }, 1000); },
  court(on = $('#court').hidden) { const c = $('#court'); if (!this.playing) on = false; if (c.hidden === !on) return; c.hidden = !on; $('#guide').classList.toggle('mid', on); if (on) this.drawCourt(); },
  drawCourt() { const c = $('#court'), h = courtHTML(this); if (c._h === h) return; const s = c.querySelector('main')?.scrollTop || 0; c.innerHTML = h; c._h = h; const m = c.querySelector('main'); if (m) m.scrollTop = s; },
  escape() { const bio = document.querySelector('.modal.ruler [data-r=x]'); if (bio) return bio.click(); /* 手把 B：小傳開著就先合卷，不叫出選單（反饋 #160） */ if (!$('#pausebox').hidden) return pauseMenu(false); for (const r in this.panes) { const p = this.panes[r]; if (!p.q('.memo').hidden || p.ui.arrow) { p.toggleMemo(false); p.ui = {}; p.render(); return; } } if (!$('#court').hidden) this.court(false); else pauseMenu(true); },
  toast(h, k = '') { const t = document.createElement('div'); t.className = 'toast ' + k; t.innerHTML = h; $('#toasts').append(t); setTimeout(() => t.classList.add('out'), 3600); setTimeout(() => t.remove(), 4200); while ($('#toasts').children.length > 5) $('#toasts').firstChild.remove(); },
  sealFX(l) { const d = document.createElement('div'); d.className = 'sealfx ' + (l.forced ? 'forced' : ''); d.innerHTML = `<div class="silk"><h2>${esc(l.name)}</h2><p>${l.forced ? '一璽獨斷' : '雙璽合印，方為國令'}</p><span class="big chancellor">文</span><span class="big general">武</span></div>`; document.body.append(d); setTimeout(() => sfx('stamp'), 380); if (!l.forced) setTimeout(() => sfx('stamp'), 820); setTimeout(() => d.remove(), 2600); },
  // 自動存檔只有一格：別的分頁（或雲端同步帶回來的另一台裝置）已經存了比這個分頁開局／讀檔時更新的進度，就不再寫入，免得關掉舊分頁時把新進度蓋掉（反饋 #137）
  autoMine() { const c = LS.get('ds_auto'); return !(c?.at > (this.autoAt || 0)); },
  autosave(quiet) { if (!this.host || this.host.s.over) return; if (!this.autoMine()) { if (!this.stale && !quiet) { this.stale = true; this.toast('另一個分頁或裝置已經存了更新的進度，這個分頁不再自動存檔，以免把它蓋掉。想留下這一局，請從選單存入存檔欄位。', 'bad'); } return; } const p = this.pack(Math.max(Date.now(), (this.autoAt || 0) + 1)); /* 時間只往後走：舊檔時間在未來時，新的一份仍算比較新（#171） */ if (LS.set('ds_auto', p)) this.autoAt = p.at; },
  pack(at = Date.now()) { const v = this.views[this.main]; return signPack({ ...(this.local ? { local: 1 } : {}), ...(this.tut ? { tut: this.tut.i } : {}), at, mode: this.mode, role: this.main, ai: this.host.ai, label: `${SCENARIOS[v.scenario].name}・${v.date}・${this.mode === 'local' ? '同屏雙人' : '單人・' + ROLE[this.main]}`, state: this.host.s }); },
  ending(v) {
    const e = $('#ending'); if (this.ended) return; this.ended = true; /* 只開一次：玩家按「察看地圖」收起後，之後的畫面更新不再跳回來 */ e.hidden = false; $('#toasts').innerHTML = ''; this.court(false); const E = ENDINGS[v.over.ending], s = v.stats, a = v.autoCount, h = v.history; setMood('calm'); sfx(E.fail ? 'bad' : 'good'); if (!this.net && this.autoMine()) { localStorage.removeItem('ds_auto'); LS.set('ds_auto_gone', Math.max(Date.now(), (this.autoAt || 0) + 1)); cloud.touch(); } annalMark(v, this.net ? 'net' : this.mode, this.main); if (!E.fail) { const u = LS.get('ds_ends') || []; if (!u.includes(v.over.ending)) LS.set('ds_ends', [...u, v.over.ending]); }
    e.style.backgroundImage = `url(art/${XMAS && !E.fail ? 'end_xmas' : E.art}.${window.DS_ART || 'jpg'})`; e.innerHTML = `<div class="end-in ${E.fail ? 'fail' : ''}">${xmasEnd(E.fail)}<small>${E.fail ? '國祚終' : '天下一統'}・歷時 ${v.turn + 1} 季</small><h1>${E.name}</h1><p>${E.text}</p><table><tr><td>最終民心</td><td>${Math.round(v.morale)}%</td><td>君臣猜忌</td><td>${v.suspicion}</td></tr><tr><td>歷戰／獲勝</td><td>${s.battles}／${s.wins}</td><td>攻取城池</td><td>${s.captured}</td></tr><tr><td>臣服之國</td><td>${s.vassals}</td><td>雙璽合印</td><td>${s.stamps} 次</td></tr><tr><td>相國專斷</td><td>${a.chancellor} 次</td><td>將軍專斷</td><td>${a.general} 次</td></tr><tr><td>民心最低</td><td>${Math.min(...h.map(x => x.morale), Math.round(v.morale))}%</td><td>兵力最盛</td><td>${(Math.max(...h.map(x => x.troops), 0) / 10).toFixed(1)} 萬</td></tr></table>${verdictHTML(v, shiMark(v, () => cloud.touch()))}${trendHTML(h, true)}${this.newDeeds.length ? `<p class="enddeeds"><small>本局新得功業</small>${this.newDeeds.map(k => `<span>${DEEDS[k].name}</span>`).join('')}</p>` : ''}<div class="row endbtn"><button class="slip" data-m="endmap">察看地圖</button><button class="slip main" data-m="quit">回到主選單</button></div></div>`;
  },
};
const memoText = m => { const k = { need_food: '此處糧盡，速運糧草！' }; return esc(m.text || k[m.key] || MEMO_[m.key] || '地圖標記') + (m.city ? `（${CITY[m.city].name}${m.to ? ' → ' + CITY[m.to].name : ''}）` : ''); };
import { MEMO } from '../core/data.js';
const MEMO_ = Object.fromEntries(Object.entries(MEMO).map(([k, m]) => [k, m.text]));

// ── 選單 ──
const radio = (k, o, f = x => [x.name, x.desc]) => `<div class="pick">${Object.entries(o).map(([i, x]) => { const [n, d] = f(x); return `<button class="slip ${pref[k] === i ? 'on' : ''}" data-p="${k}" data-v="${i}">${n}${d ? `<small>${d}</small>` : ''}</button>`; }).join('')}</div>`;
const facePick = r => `<div class="face"><img src="${app.face(r)}" alt=""><button class="slip" data-face="${r}">更換${ROLE[r]}</button></div>`;
// 國都位置：從劇本內任一國的疆域起家；接壤國越少越好守
const spotPick = () => { const S = startSpots(pref.scenario); if (!S[pref.start]) pref.start = 'jing'; return `<h3>國都位置<em class="dim">　與該地原主互換疆域。接壤國少、人口多的位置較容易</em></h3>${radio('start', S, x => [`${x.capital}<i class="lv ${x.level === '簡單' ? 'ok' : x.level === '困難' ? 'bad' : 'mid'}">${x.level}</i>`, `${x.id === 'jing' ? '原本的靖國' : NAT_[x.id].title + '舊地'}・${x.cities} 城・人口 ${(x.pop / 10).toFixed(0)} 萬・接壤 ${x.borders} 國`])}`; };
let page = 'home', rooms = [], lan = [], down = false;
const LOCAL = ['localhost', '127.0.0.1', '[::1]'].includes(location.hostname), invite = () => `${LOCAL && lan[0] ? lan[0] : location.origin}${location.pathname}?room=${app.meta.code}`;
function menu(p = 'home') {
  page = p; $('#menu').hidden = false; $('#game').hidden = true; const auto = LS.get('ds_auto'), seat = LS.get('ds_seat'), ends = LS.get('ds_ends') || [], unbound = !cloud.signedIn && hasProgress(), back = '<button class="slip" data-m="home">返回</button>';
  const setup = `<h3>劇本</h3>${radio('scenario', { short: SCENARIOS.short, standard: SCENARIOS.standard, grand: SCENARIOS.grand }, x => [x.name, `${x.desc}${x.time}`])}${spotPick()}<h3>難度</h3>${radio('difficulty', DIFFICULTY)}<div class="pick"><button class="slip ${pref.timed ? 'on' : ''}" data-p="timed" data-v="${!pref.timed}">天命時限<small>${SCENARIOS[pref.scenario].limit} 季內未能一統即敗</small></button><button class="slip ${pref.clock ? 'on' : ''}" data-p="clock" data-v="${!pref.clock}">朝議倒數<small>90 息，逾時只提醒</small></button></div>`;
  const P = {
    home: () => `<div class="home">${xmasBanner()}<h1><span class="seal-l" translate="no">雙</span><span class="seal-r" translate="no">璽</span><em>共治天下</em></h1><p class="tag">雙璽合印，方為國令</p><div class="list">${auto ? `<button class="slip main" data-m="resume">繼續<small>${esc(auto.label)}</small></button>` : ''}${seat ? `<button class="slip" data-m="rejoin">重返線上房間<small>${esc(seat.code)}・${ROLE[seat.role]}</small></button>` : ''}<button class="slip" data-m="tutorial">教學<small>約 20 分鐘，先練相國、再練將軍</small></button><button class="slip" data-m="local">同屏雙人<small>左右分區，滑鼠／鍵盤／雙手把</small></button><button class="slip" data-m="solo">單人<small>AI 擔任另一位重臣</small></button><button class="slip" data-m="online">連線雙人<small>房號邀請好友，或自動配對</small></button><button class="slip" data-m="saves">存檔</button><button class="slip ${unbound ? 'dot' : ''}" data-m="account">信箱帳號<small>${cloud.signedIn ? esc(cloud.email) : unbound ? '尚未綁定：存檔只在這個瀏覽器，建議盡快綁定' : '綁定後存檔自動備份，換裝置也能繼續'}</small></button><button class="slip" data-m="deeds">功業錄<small>${rankName(deedCount())}・${deedCount()}／${TOTAL}</small></button><button class="slip" data-m="help">玩法與操作</button><button class="slip" data-m="news">更新公告</button></div>${fsPick(true)}<p class="ends">結局蒐集 ${['sheng', 'wu', 'fu', 'ba'].map(k => `<span class="${ends.includes(k) ? 'on' : ''}">${ends.includes(k) ? ENDINGS[k].name : '？？？'}</span>`).join('')}</p></div>`,
    local: () => `<h2>同屏雙人</h2><div class="cols"><div><div class="faces">${facePick('chancellor')}${facePick('general')}</div></div><div>${setup}</div></div><div class="row"><button class="slip main" data-m="go-local">登殿</button>${back}</div>`,
    solo: () => `<h2>單人</h2><div class="cols"><div><h3>你的職位</h3>${radio('role', { chancellor: { name: '相國', desc: '錢糧、民政、法令、糧道' }, general: { name: '大將軍', desc: '徵兵、征伐、佈防、親征' } })}<h3>AI 搭檔</h3>${radio('persona', PERSONA)}<div class="faces">${facePick('chancellor')}${facePick('general')}</div></div><div>${setup}</div></div><div class="row"><button class="slip main" data-m="go-solo">登殿</button>${back}</div>`,
    online: () => `<h2>連線雙人</h2><div class="cols"><div><h3>加入房間</h3><div class="row"><input id="code" maxlength="5" placeholder="輸入五碼房號" autocomplete="off"><button class="slip main" data-m="join">入朝</button><button class="slip" data-m="quick">自動配對</button></div>${rooms.length ? `<h3>公開房間</h3><div class="pick">${rooms.map(r => `<button class="slip" data-m="joinroom" data-v="${esc(r.code)}">${esc(r.code)}<small>${SCENARIOS[r.scenario].name}・第 ${r.turn + 1} 季・缺${r.free.map(f => ROLE[f]).join('、')}</small></button>`).join('')}</div>` : ''}<h3>開設房間：你的職位</h3>${radio('role', { chancellor: { name: '相國' }, general: { name: '大將軍' } })}</div><div>${setup}</div></div><div class="row"><button class="slip main" data-m="create">開設（憑房號加入）</button><button class="slip" data-m="createpub">開設公開房間</button><label class="slip file">以連線存檔開設<input type="file" accept=".seal" data-f="net" hidden></label>${back}</div>${lan.length ? `<p class="lanbox"><b>區網對戰</b>　請同一個 Wi-Fi／路由器下的好友用瀏覽器開：${lan.map(u => `<code>${esc(u)}</code>`).join(' 或 ')}<br><small>開好房間後，「複製邀請連結」會自動帶上這個位址與房號。</small></p>` : ''}${down ? (LOCAL ? `<p class="lanbox bad"><b>連不上線上伺服器</b>　可改用區網對戰：在其中一台電腦執行遊戲資料夾裡的 <code>start.bat</code>，兩人都用瀏覽器開它視窗裡顯示的「區網」網址。</p>` : `<p class="lanbox bad"><b>連不上線上伺服器</b>　請稍後再試。教學、同屏雙人與單人不需要連線，可以照常遊玩。</p>`) : ''}`,
    saves: () => `<h2>存檔</h2><div class="pick">${[1, 2, 3].map(i => { const s = LS.get('ds_save' + i); return `<button class="slip" data-m="load" data-v="${i}" ${s ? '' : 'disabled'}>存檔 ${i}<small>${s ? `${esc(s.label)}<br>${`<span translate="no">${new Date(s.at).toLocaleString({ en: 'en-US', ja: 'ja-JP', 'zh-CN': 'zh-CN' }[LANG] || 'zh-TW')}</span>`}` : '空'}</small></button>`; }).join('')}</div><div class="row"><label class="slip file">從檔案讀取<input type="file" accept=".json" data-f="local" hidden></label>${back}</div>`,
    account: () => `<h2>信箱帳號</h2><div class="acct">${acctHTML()}<p id="a-msg" class="${av.good ? 'good' : ''}">${esc(av.msg)}</p></div><div class="row">${back}</div>`,
    deeds: () => deedsHTML(`<button class="slip" data-m="seen">見聞錄<small>${seenCount()}／${SEEN_TOTAL}</small></button><button class="slip" data-m="shi">諡號錄<small>${shiCount()}／${SHI_TOTAL}</small></button><button class="slip" data-m="annals">青史錄<small>已記 ${annalCount()} 局</small></button>${back}`),
    annals: () => annalsHTML('<button class="slip" data-m="deeds">功業錄</button>' + back),
    shi: () => shiHTML('<button class="slip" data-m="deeds">功業錄</button>' + back),
    seen: () => seenHTML('<button class="slip" data-m="deeds">功業錄</button>' + back),
    help: () => `<h2>玩法與操作</h2><div class="help"><p><b>目標</b>：占領各國都城或使其稱臣，且全國民心達 60%。都城陷落、民心歸零、猜忌滿百即敗。</p><p><b>分工</b>：相國看得到各城民心、糧倉、治安，看不到敵軍；將軍看得到敵情，看不到後方細節。用「奏摺」互通消息。</p><p><b>雙璽</b>：宣戰、議和、結盟、勸降、遷都、總動員、變法、處置新城與降將，都要兩人蓋印。每個年號（8 季）各有 2 次專斷權，每次猜忌 +15。</p><p><b>季節</b>：春季徵兵折損秋收；秋季收成最多，宜出兵；冬季行軍凍傷減員。</p><p><b>滑鼠</b>：點城池或軍旗選取，拖曳移動地圖，滾輪縮放，右鍵讓所選軍隊進軍。</p><p><b>鍵盤</b>：WASD 移動游標、F 點擊、Q／E 捲動、C 朝堂、M 奏摺、Esc 返回。同屏時鍵盤游標屬於相國，滑鼠可給將軍用。</p><p><b>手把</b>：左搖桿游標、A 點擊、B 返回、X 奏摺、Y 朝堂、LB／RB 切分頁、右搖桿捲動或移動地圖、Start 完成。兩支手把時，第一支是相國，第二支是將軍；只有一支時屬於將軍。</p><p><b>親征</b>：點選或框選部隊，再點地面或敵軍。步克騎、騎克弓、弓克步。攻城須先破城門，攻城器械最快。</p></div>${back}`,
  };
  $('#menu').innerHTML = `<div class="sheet ${p}">${(P[p] || P.home)()}</div>`; fitMenu();
}
// 選單剛好一頁：內容比視窗高就把整張紙等比縮小，不出現捲軸（最小縮到 FIT_MIN，再小字會看不清）
const FIT_MIN = .5;
function fitMenu() { const m = $('#menu'), s = m.firstElementChild; if (m.hidden || !s) return; trDom(s); // 先翻完再量（英日文比較長）
  s.style.zoom = ''; const cs = getComputedStyle(m), room = m.clientHeight - parseFloat(cs.paddingTop) - parseFloat(cs.paddingBottom), fits = z => { s.style.zoom = z; return s.getBoundingClientRect().height <= room; }; if (fits(1)) { s.style.zoom = ''; return; } let lo = FIT_MIN, hi = 1; for (let i = 0; i < 7; i++) { const z = (lo + hi) / 2; if (fits(z)) lo = z; else hi = z; } s.style.zoom = lo; }   // 縮小後版面會重排，所以用二分法找放得下的最大倍率
addEventListener('resize', fitMenu); document.fonts?.ready.then(fitMenu);
// ── 信箱帳號（選用）：邏輯在 account.js ──
const av = { mode: 'load', email: '', msg: '', good: false };
const fld = (id, type, hint, extra = '') => `<input class="fld" id="${id}" type="${type}" placeholder="${hint}" autocomplete="${type === 'password' ? (id === 'a-old' ? 'current-password' : 'new-password') : type === 'email' ? 'email' : 'one-time-code'}" ${extra}>`;
const acctTabs = cur => `<div class="seg"><button class="slip ${cur === 'bind' ? 'on' : ''}" data-m="a-tab" data-v="bind">綁定這裡的存檔</button><button class="slip ${cur === 'login' ? 'on' : ''}" data-m="a-tab" data-v="login">登入既有帳號</button></div>`;
function acctHTML() {
  const m = av.mode, mail = fld('a-email', 'email', '電子信箱', `maxlength="64" value="${esc(av.email)}"`);
  if (m === 'load') return '<p>連線中…</p>';
  if (m === 'off') return '<p>信箱功能尚未開放，存檔目前只存在這個瀏覽器。</p>';
  if (m === 'bound') return `<p>已綁定信箱　<b>${esc(cloud.email)}</b><br><small>${esc(cloud.statusText())}</small></p><p>三個存檔欄位、自動存檔、結局蒐集與功業錄會自動備份。在別的裝置開「信箱帳號 → 登入既有帳號」就能拿到。</p><h3>變更密碼</h3>${fld('a-old', 'password', '目前的密碼')}${fld('a-pw', 'password', '新密碼（至少 8 個字元）')}<div class="row"><button class="slip" data-m="a-pw">變更密碼</button><button class="slip danger" data-m="a-out">登出這台裝置</button></div>`;
  if (m === 'bind') return `<p>綁定信箱後，存檔會自動備份；換電腦或手機只要用信箱和密碼登入就能繼續。</p>${acctTabs('bind')}${mail}${fld('a-pw', 'password', '設定密碼（至少 8 個字元）')}<button class="slip main" data-m="a-send">寄送驗證碼</button>`;
  if (m === 'bindCode') return `<p>驗證碼已寄到 <b>${esc(av.email)}</b>，15 分鐘內有效。沒收到的話請看看垃圾信件匣。</p>${fld('a-code', 'text', '6 位數驗證碼', 'inputmode="numeric" maxlength="6"')}<div class="row"><button class="slip main" data-m="a-confirm">完成綁定</button><button class="slip" data-m="a-tab" data-v="bind">重新填寫</button></div>`;
  if (m === 'login') return `<p>用已經綁定過的信箱登入。這個瀏覽器和帳號裡的存檔會合併：同一個欄位留比較新的那一份。</p>${acctTabs('login')}${mail}${fld('a-old', 'password', '密碼')}<div class="row"><button class="slip main" data-m="a-login">登入</button><button class="slip" data-m="a-tab" data-v="forgot">忘記密碼</button></div>`;
  if (m === 'forgot') return `<p>輸入綁定的信箱，我們會寄一組驗證碼讓你重新設定密碼。</p>${mail}<div class="row"><button class="slip main" data-m="a-fsend">寄送驗證碼</button><button class="slip" data-m="a-tab" data-v="login">返回登入</button></div>`;
  return `<p>如果 <b>${esc(av.email)}</b> 有綁定，驗證碼已經寄出，15 分鐘內有效。</p>${fld('a-code', 'text', '6 位數驗證碼', 'inputmode="numeric" maxlength="6"')}${fld('a-pw', 'password', '新密碼（至少 8 個字元）')}<div class="row"><button class="slip main" data-m="a-reset">重設密碼並登入</button><button class="slip" data-m="a-tab" data-v="login">返回登入</button></div>`;
}
/** 這個瀏覽器有沒有值得備份的東西 */
// 第一次來的玩家按這幾個入口時，先播開場動畫（ui/intro.js）
const INTRO_AT = ['tutorial', 'local', 'solo', 'online'];
const hasProgress = () => !!(LS.get('ds_auto') || LS.get('ds_save1') || LS.get('ds_save2') || LS.get('ds_save3') || (LS.get('ds_ends') || []).length);
/** 有存檔但還沒綁信箱：每 3 天提醒一次（存檔不會不見，只是只在這個瀏覽器）。伺服器沒開信箱功能、正在玩、有別的視窗時不提醒 */
async function bindRemind() {
  if (cloud.signedIn || !hasProgress() || Date.now() - (LS.get('ds_acct_remind') || 0) <= 3 * 86400000) return;
  if (!(await cloud.available()) || app.playing || page !== 'home' || document.querySelector('.modal:not([hidden])')) return;
  LS.set('ds_acct_remind', Date.now());
  if (await confirmBox('你的存檔都還在，但目前只存在這個瀏覽器：清除瀏覽資料或換裝置就會消失。建議盡快綁定信箱，存檔會自動備份。現在前往綁定嗎？')) ACT.account();
}
const acctGo = (mode, msg = '', good = false) => { Object.assign(av, { mode, msg, good }); if (page === 'account') menu('account'); };
/** 跑一個帳號動作：期間按鈕停用；出錯只改訊息列，不重畫（輸入的字留著） */
async function acctDo(fn) {
  const bs = [...document.querySelectorAll('.acct button')], say = (t, good) => { const e = $('#a-msg'); if (e) { e.textContent = t; e.className = good ? 'good' : ''; } };
  bs.forEach(b => { b.disabled = true; }); say('', false);
  try { await fn(); } catch (e) { av.msg = ''; say(errText(e), false); bs.forEach(b => { b.disabled = false; }); }
}
const val = id => $('#' + id)?.value || '';
cloud.onForeign = m => noAsk() ? true : confirmBox(`這台裝置上還留著另一個帳號（${m}）的存檔、功業錄、青史錄與結局。要把它們併入現在登入的帳號嗎？選「不併入」會清掉這台裝置上的這些資料，改用現在這個帳號的雲端存檔；原帳號登出前已備份的部分不受影響，但青史錄只留在這台裝置，清掉就找不回來。`, '併入', '不併入'); // 反饋 #162、#185
cloud.onChange = () => { if (!$('#menu').hidden && !app.playing) menu(page); };   // 雲端帶回新的存檔：選單重畫
const opts = () => ({ scenario: pref.scenario, difficulty: pref.difficulty, timed: pref.timed, start: pref.start, xmas: XMAS && xmasGift() });
async function enter(r) { if (r.error) return app.toast(esc(r.error), 'bad'); history.replaceState(null, '', location.pathname); app.startNet(r); }
const loadPack = (s, file, auto) => { if (!s?.state?.cities) return app.toast('存檔無法讀取', 'bad'); const old = file && unsigned(s); if (!old && !packOk(s)) return app.toast('存檔內容被改動過，無法讀取', 'bad'); app.startLocal({ state: s.state, ai: s.ai, role: s.role, mode: s.mode, local: old || !!s.local, tut: Number.isInteger(s.tut) ? s.tut : undefined, auto: auto ? s.at : 0 }); if (old) app.toast('這是舊版匯出的存檔：可以繼續玩，但只存在這台裝置，不會備份到雲端'); };
// 開新局會蓋掉「繼續」那一局（自動存檔只有一格）：先問一聲（反饋 #87）。自動化測試預設不問，要測設 localStorage ds_pop = '1'
const noAsk = () => { try { return navigator.webdriver && localStorage.getItem('ds_pop') !== '1'; } catch { return true; } };
// 讀取存檔欄位／匯入檔案也會取代「繼續」那一局（反饋 #158）：那一局沒有存在任何欄位、也不是要讀的這一份時先問
const sameGame = (a, b) => !!a?.state && !!b?.state && JSON.stringify(a.state) === JSON.stringify(b.state);
async function keepAuto(s) { const a = LS.get('ds_auto'); if (!a?.state || noAsk() || sameGame(a, s) || [1, 2, 3].some(i => sameGame(a, LS.get('ds_save' + i)))) return true; return confirmBox(`「繼續」裡還有一局沒打完（${a.label}），而且沒有存進任何存檔欄位。讀取存檔後它會被取代；想留著，請先按「繼續」進去，從選單存入存檔欄位。確定讀取嗎？`); }
async function keepOld() { const a = LS.get('ds_auto'); if (!a) return true; if (noAsk()) return true; return confirmBox(`「繼續」裡還有一局沒打完（${a.label}）。開新局後它會被新的一局取代；想留著，請先按「繼續」進去，從選單存入存檔欄位。確定開新局嗎？`); }
const ACT = {
  feedback: () => openFeedback(),
  account: async () => { if (cloud.signedIn) { acctGo('bound'); page = 'account'; menu('account'); await cloud.sync(); if (page === 'account' && av.mode === 'bound') menu('account'); return; } av.mode = 'load'; av.msg = ''; menu('account'); const on = await cloud.available(); if (page === 'account' && av.mode === 'load') acctGo(on ? 'bind' : 'off'); },
  'a-tab': v => { av.email = val('a-email').trim() || av.email; acctGo(v); },
  'a-send': () => acctDo(async () => { const e = check.email(val('a-email')), p = check.pw(val('a-pw')); av.email = (await cloud.bindRequest(e, p)).email; acctGo('bindCode'); }),
  'a-confirm': () => acctDo(async () => { await cloud.bindConfirm(check.code(val('a-code'))); acctGo('bound', '綁定完成！', true); }),
  'a-login': () => acctDo(async () => { const e = check.email(val('a-email')); av.email = e; if (!val('a-old')) throw new Error('bad_login'); await cloud.login(e, val('a-old')); acctGo('bound', cloud.dropped ? '登入完成，已換成這個帳號的存檔' : '登入完成，存檔已合併', true); }),
  'a-fsend': () => acctDo(async () => { const e = check.email(val('a-email')); await cloud.resetRequest(e); av.email = e; acctGo('forgotCode'); }),
  'a-reset': () => acctDo(async () => { const c = check.code(val('a-code')), p = check.pw(val('a-pw')); await cloud.resetConfirm(av.email, c, p); acctGo('bound', '密碼已重設，登入完成', true); }),
  'a-pw': () => acctDo(async () => { await cloud.changePassword(val('a-old'), check.pw(val('a-pw'))); acctGo('bound', '密碼已變更，其他裝置需要重新登入', true); }),
  'a-out': async () => { if (!(await confirmBox('登出後存檔仍留在這個瀏覽器，但不再備份。確定嗎？'))) return; await cloud.logout(); acctGo('bind', '已登出', true); },
  news: () => showNews(), home: () => menu(), local: () => menu('local'), solo: () => menu('solo'), saves: () => menu('saves'), help: () => menu('help'), deeds: () => menu('deeds'), deedtab: v => { setDeedTab(v); menu('deeds'); }, seen: () => menu('seen'), seentab: v => { setSeenTab(v); menu('seen'); }, seenpic: v => seenBig(v), annals: () => { setAnnalPage(0); menu('annals'); }, annpage: v => { setAnnalPage(v); menu('annals'); }, shi: () => menu('shi'), shitab: v => { setShiTab(v); menu('shi'); }, online: async () => { menu('online'); const [r, c] = await Promise.all([api('rooms'), api('config')]); rooms = r.rooms || []; lan = c.lan || []; const d = !!c.offline; if (page === 'online' && (rooms.length || lan.length || d !== down) && !$('#code')?.value) { down = d; menu('online'); } down = d; },
  resume: () => loadPack(LS.get('ds_auto'), false, true), load: async v => { const s = LS.get('ds_save' + v); if (await keepAuto(s)) loadPack(s); }, rejoin: () => app.startNet(LS.get('ds_seat')), tutorial: async () => { if (await keepOld()) app.startLocal({ opts: { scenario: 'tutorial', difficulty: 'easy' }, mode: 'local', tut: true }); }, 'go-local': async () => { if (await keepOld()) app.startLocal({ opts: opts(), mode: 'local' }); },
  'go-solo': async () => { if (await keepOld()) app.startLocal({ opts: opts(), mode: 'solo', role: pref.role, ai: { [pref.role === 'general' ? 'chancellor' : 'general']: pref.persona } }); }, create: async () => enter(await api('create', { ...opts(), role: pref.role })), createpub: async () => enter(await api('create', { ...opts(), role: pref.role, public: true })), quick: async () => enter(await api('quick', { ...opts(), role: pref.role })), join: async () => enter(await api('join', { code: $('#code').value, role: pref.role })), joinroom: async v => enter(await api('join', { code: v, role: pref.role })),
  copy: async () => { const u = invite(); try { await navigator.clipboard.writeText(u); app.toast('已複製邀請連結'); } catch { prompt('請複製此連結', u); } }, ai: async v => { const r = await api('ai', { ...app.seat, persona: v }); if (r.error) app.toast(esc(r.error), 'bad'); },
  pause: () => pauseMenu(true), unpause: () => pauseMenu(false), voice: async () => { try { const on = await app.net.voice(); app.toast(on ? '正在邀請對方通話…' : '已掛斷語音'); if (!on) $('#voice').classList.remove('on'); } catch (e) { app.net?.hang(); app.toast(esc(e.name === 'NotAllowedError' ? '未取得麥克風權限' : e.message), 'bad'); } },
  save: async v => { if (app.views[app.main].battle) return app.toast('交戰中無法存檔', 'bad'); const old = LS.get('ds_save' + v); /* 欄位裡已有存檔：先問再蓋（反饋 #138）。這一局進來後自己存過的欄位不再問 */ if (old?.state && !app.slots[v] && !noAsk() && !(await confirmBox(`存檔 ${v} 裡已經有一局（${old.label}）。存入後它會被目前這一局取代，無法復原。確定要蓋掉嗎？`))) return; const done = LS.set('ds_save' + v, app.pack()); if (done) app.slots[v] = 1; app.toast(done ? `已存入存檔 ${v}` : '瀏覽器空間不足', ''); pauseMenu(true); }, export: () => dl(JSON.stringify(app.pack()), `雙璽_第${app.views[app.main].turn + 1}季.json`), exportnet: async () => { const r = await api('save', app.seat); r.error ? app.toast(esc(r.error), 'bad') : dl(r.save, `雙璽連線_第${app.views[app.main].turn + 1}季.seal`); },
  // 結局後回地圖看最後的局勢（規則已不收任何指令，只能看）；側欄下方的「回到結局」再叫回結局卡
  endmap: () => { $('#ending').hidden = true; app.court(false); }, endback: () => { if (app.ended) { $('#ending').hidden = false; $('#ending').scrollTop = 0; app.court(false); } },
  quit: async () => { if (app.net) { if (app.views[app.main]?.over) { api('leave', app.seat); localStorage.removeItem('ds_seat'); } } else if (app.host && !app.host.s.over && !app.host.s.battle) app.autosave(); app.stop(); menu(); }, leave: async () => { if (!(await confirmBox('離席後，此席位將開放給他人，確定嗎？'))) return; await api('leave', app.seat); localStorage.removeItem('ds_seat'); app.stop(); menu(); },
};
function dl(t, n) { const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([t])); a.download = n; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 5000); }
function pauseMenu(on) { const b = $('#pausebox'); b.hidden = !on; app.pause = on && !app.net; if (!on) return; b.innerHTML = `<div class="sheet small"><h2>歇息</h2><label>樂 <input type="range" min="0" max="1" step="0.05" value="${vol.m}" data-vol="m"></label><label>聲 <input type="range" min="0" max="1" step="0.05" value="${vol.s}" data-vol="s"></label>${app.net ? `<button class="slip" data-m="exportnet">下載連線存檔</button>` : `<div class="pick">${[1, 2, 3].map(i => `<button class="slip" data-m="save" data-v="${i}">存入 ${i}<small>${esc(LS.get('ds_save' + i)?.label || '空')}</small></button>`).join('')}</div><button class="slip" data-m="export">匯出存檔檔案</button>`}${fsPick()}${fbOn ? '<button class="slip" data-m="feedback">意見回饋</button>' : ''}<button class="slip" data-m="quit">${app.net ? '暫離（可重返）' : '存檔並回主選單'}</button>${app.net ? '<button class="slip danger" data-m="leave">離席</button>' : ''}<button class="slip main" data-m="unpause">繼續</button></div>`; }
// 確認視窗：開啟時焦點移進視窗（否則 Enter 會再按一次後面的按鈕、疊出第二層）、Tab 只在兩顆按鈕間走、Esc＝作罷、關閉後焦點還給原本的按鈕（反饋 #168）
function confirmBox(t, yes = '應允', no = '作罷') { return new Promise(ok => { const d = document.createElement('div'), prev = document.activeElement; d.className = 'modal confirm'; d.setAttribute('role', 'alertdialog'); d.setAttribute('aria-modal', 'true'); d.innerHTML = `<div class="sheet small"><p>${esc(t)}</p><div class="row"><button class="slip main">${yes}</button><button class="slip">${no}</button></div></div>`; document.body.append(d); const bs = [...d.querySelectorAll('button')], done = v => { removeEventListener('keydown', key, true); d.remove(); if (prev?.isConnected) prev.focus?.({ preventScroll: true }); ok(v); };
  const key = e => { if ([...document.querySelectorAll('.modal.confirm')].at(-1) !== d) return; const k = e.key, inside = d.contains(document.activeElement); if (k === 'Escape') { e.preventDefault(); e.stopImmediatePropagation(); done(false); } else if (k === 'Tab') { e.preventDefault(); bs[(bs.indexOf(document.activeElement) + (e.shiftKey ? bs.length - 1 : 1)) % bs.length].focus(); } else if ((k === 'Enter' || k === ' ') && (!inside || e.repeat)) { e.preventDefault(); e.stopImmediatePropagation(); if (!inside) bs[0].focus(); } /* 按住不放的 Enter 不算應允 */ };
  addEventListener('keydown', key, true); bs.forEach((b, i) => { b.onclick = () => done(i === 0); }); bs[0].focus({ preventScroll: true }); }); }

addEventListener('pointerdown', initAudio, { capture: true }); addEventListener('keydown', initAudio, { capture: true });
document.addEventListener('click', e => {
  const lb = e.target.closest('[data-lang]'); if (lb) { sfx('click'); setLang(lb.dataset.lang); return; }
  const fb = e.target.closest('[data-fs]'); if (fb) { sfx('click'); pref.fs = +fb.dataset.fs; applyFs(); savePref(); for (const x of document.querySelectorAll('[data-fs]')) x.classList.toggle('on', +x.dataset.fs === pref.fs); app.refresh?.(); fitMenu(); return; }
  const b = e.target.closest('[data-m],[data-p],[data-face]'); if (b && !b.disabled) { sfx('click'); if (b.dataset.m) { const m = b.dataset.m, go = () => ACT[m]?.(b.dataset.v); if (INTRO_AT.includes(m) && introDue(hasProgress())) playIntro(go); else go(); } else if (b.dataset.p) { const k = b.dataset.p, v = b.dataset.v; pref[k] = v === 'true' ? true : v === 'false' ? false : v; savePref(); const s = $('#menu').scrollTop; menu(page); $('#menu').scrollTop = s; } else { const r = b.dataset.face; pref.faces[r] = pref.faces[r] === 'm' ? 'f' : 'm'; savePref(); menu(page); } return; }
  const c = e.target.closest('#court [data-a], #court [data-ui], #gauge [data-ui]'); if (!c || c.disabled) return; if (c.dataset.ui) { const u = JSON.parse(c.dataset.ui); if (u.seat) app.setSeat(u.seat); else app.court(!!u.court); } else app.send(c.dataset.role || app.main, JSON.parse(c.dataset.a));
});
document.addEventListener('input', e => { if (e.target.dataset.vol) e.target.dataset.vol === 'm' ? setVol(+e.target.value) : setVol(undefined, +e.target.value); });
document.addEventListener('change', async e => { const k = e.target.dataset.f, f = e.target.files?.[0]; if (!k || !f) return; const t = await f.text(); if (k === 'net') enter(await api('create', { save: t.trim(), role: pref.role })); else { try { const s = JSON.parse(t); if (await keepAuto(s)) loadPack(s, true); } catch { app.toast('存檔無法讀取', 'bad'); } } });
const cursors = new Cursors(app); let lastDraw = 0;
function frame(t) { requestAnimationFrame(frame); cursors.frame(t); if (!app.playing || t - lastDraw < 30) return; lastDraw = t; const v = app.views[app.main]; if (!v) return; if (v.battle) { if (v.battle.done) app.deeds(v, ['lead']); app.bui.draw(v, t); return; } for (const r in app.panes) if (app.views[r]) app.panes[r].map.draw(app.views[r], t, app.panes[r].ui); }
// 維護公告（官網 notice.js）固定在畫面最上方：量它的高度，整個畫面往下讓，不遮頂端數值列與「選單」鈕（反饋 #135）
{ let was = -1; const fit = () => { const b = [...document.body.children].find(e => e.style?.zIndex === '2147483000'), h = b && b.style.display !== 'none' ? b.offsetHeight : 0; if (h === was) return; was = h; document.documentElement.style.setProperty('--nt', h + 'px'); dispatchEvent(new Event('resize')); }; setInterval(fit, 500); addEventListener('resize', () => setTimeout(fit, 0)); }
requestAnimationFrame(frame); menu(); fbCheck.then(on => { if (on && !$('#menu').hidden && page === 'home') menu('home'); }); window.DS = app; cloud.sync(); addEventListener('pagehide', () => { if (app.host && !app.host.s.battle) app.autosave(); }); addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible' && !app.playing) cloud.sync(); });
const rm = new URLSearchParams(location.search).get('room'); newsBoot(!!rm); if (!rm) setTimeout(bindRemind, 1200); if (rm) { const s = LS.get('ds_seat'); if (s?.code === rm.toUpperCase()) app.startNet(s); else api('join', { code: rm, role: pref.role }).then(enter); }

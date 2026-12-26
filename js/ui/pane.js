// 職位面板：相國（內政）與大將軍（軍事）各自的地圖 + 分頁
import { CITY, NATIONS, TAX, BUILD, EDICTS, REFORMS, DISCIPLINE, STRATAGEM, UNITS, TERRAIN, MEMO, ROLE, ADJ } from '../core/data.js';
import { MapView } from './map.js';
import { SPOUSE, HOUSE } from '../core/family.js';
import { HEROES, hireCost, PAY, SLOTS } from '../core/heroes.js';
import { WORKS, COST, NEED, MAX, FUND, TIRE, crewOk } from '../core/works.js';
import { sfx } from './audio.js';
import { showRuler } from './rulers.js';
import { showHero } from './herobio.js';
import { trendHTML } from './trend.js';
import { urgentHTML, urgentToggle } from './urgent.js';
export const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
export const wan = n => (n / 10).toFixed(1);
const J = o => esc(JSON.stringify(o));
export const B = (a, t, o = {}) => `<button class="slip ${o.cls || ''} ${o.on ? 'on' : ''}" ${o.ui ? 'data-ui' : 'data-a'}="${J(a)}" ${o.dis ? 'disabled' : ''} ${o.tip ? `title="${esc(o.tip)}"` : ''}>${t}${o.sub ? `<small>${o.sub}</small>` : ''}</button>`;
const seg = l => `<div class="seg">${l.join('')}</div>`;
const tone = v => (v < 30 ? 'bad' : v < 55 ? 'mid' : 'ok');
const meter = (l, v, max = 100) => max <= 10 ? `<div class="meter"><span>${l}</span><div class="bar"><i class="${tone(v / max * 100)}" style="width:${Math.min(100, v / max * 100)}%"></i></div><b>${Math.round(v * 10) / 10}</b></div>` : `<div class="meter"><span>${l}</span><div class="bar"><i class="${tone(v / max * 100)}" style="width:${Math.min(100, v / max * 100)}%"></i></div><b>${Math.round(v)}</b></div>`;
const STATUS = { war: '交戰', peace: '和平', truce: '停戰', ally: '盟邦', vassal: '藩屬' };
const STANCE = { garrison: ['駐防', '治安與安定提升'], bandit: ['剿匪', '清除盜匪、治安 +12'], escort: ['護糧', '本城與鄰城糧道無虞'], train: ['練兵', '訓練提升，耗金'], farm: ['助耕', '糧產至多 +15%'] };
const unitsText = u => Object.entries(u).map(([k, n]) => `${UNITS[k].name} ${wan(n)}`).join('・');
export const TABS = { chancellor: { cities: '城池', state: '國政', supply: '糧道', diplo: '外交', family: '家族', heroes: '群英', log: '紀事' }, general: { army: '軍隊', city: '城防', orders: '軍令', diplo: '外交', family: '家族', heroes: '群英', log: '紀事' } };

/** 城池場景橫幅：依地形，平原冬季換雪景 */
export const art = n => `art/${n}.${window.DS_ART || 'jpg'}`;
// 事件插圖（第 15 版）：朝堂事件卡與側欄密報卡頂端的橫幅；聖誕活動期間 CSS 會在圖上加落雪（html.xmas .evpic::after）
export const EVPIC = {blizzard: 66, salt: 62, hunt: 66, xlantern: 70, exam: 55, rhyme: 70, comet: 18, bribe: 70, debate: 72, deserters: 55, drought: 80, embezzle: 55, flood: 80, granary: 50, harvest: 50, heir: 85, locust: 45, merchants: 60, mutiny: 85, peace: 60, petition: 80, plague: 70, poach: 70, recommend: 55, refugees: 80, slander: 85, spy: 50, talent: 92, traitor: 45};   // 值＝橫幅取景高度（object-position y %）
export const evPic = k => (Object.hasOwn(EVPIC, k) ? `<div class="evpic"><img src="${art('ev_' + k)}" alt="" loading="lazy" style="object-position:50% ${EVPIC[k]}%"></div>` : '');
export const sceneKey = (terrain, winter) => (winter && terrain === 'plain' ? 'snow' : terrain);
export const SCENE_Y = { plain: 0.8, water: 0.6, mountain: 0.5, snow: 0.45, desert: 0.42 }; // 各場景圖的看點在圖高的幾成處（橫幅與戰場遠景以此取景）
const scene = (d, v) => { const k = sceneKey(d.terrain, v.turn % 4 === 3); return `<div class="scene" style="background-image:url(${art('sc_' + k)});background-position:center ${SCENE_Y[k] * 100}%"></div>`; };
/** 大工插圖（wk_<鍵>）與取景高度 */
const WK_Y = { canal: 0.8, wall: 0.55, academy: 0.68, altar: 0.62 }, workPic = k => `background-image:url(${art('wk_' + k)});background-position:center ${WK_Y[k] * 100}%`;
/** 大工落成：全畫面賀圖，數秒後自動收起 */
export function workFX(k) {
  const X = WORKS[k]; if (!X) return; document.querySelector('.workdone')?.remove(); const d = document.createElement('div'); d.className = 'workdone';
  d.innerHTML = `<figure><div class="pic" style="${workPic(k)}"></div><figcaption><small>大工落成</small><h2>${X.name}</h2><p>${X.done}</p><p class="fx">${X.desc}</p></figcaption></figure>`;
  d.addEventListener('click', () => d.remove()); document.body.append(d); sfx('good'); setTimeout(() => d.remove(), 6000);
}
// 城池標記：表格裡的一字小標，滑過有說明；有標記時表格下方列出意思
const TAG = { revolt: ['r', '亂', '暴動，產出停止'], bandits: ['p', '匪', '盜匪橫行，商稅減半'], occupied: ['y', '附', '新附之地，尚未歸心'], siege: ['r', '圍', '被敵軍圍困'] };
const tagsOf = (x, ks) => ks.filter(k => x[k]).map(k => `<u class="t ${TAG[k][0]}" title="${TAG[k][2]}">${TAG[k][1]}</u>`).join('');
const tagKey = (l, ks) => { const on = ks.filter(k => l.some(x => x[k])); return on.length ? `<p class="dim tagkey">${on.map(k => `<span><u class="t ${TAG[k][0]}">${TAG[k][1]}</u><i>${TAG[k][2]}</i></span>`).join('')}</p>` : ''; };
export class Pane {
  constructor(root, role, app) {
    Object.assign(this, { root, role, app, tab: role === 'general' ? 'army' : 'cities', city: 'yongning', army: null, ui: {}, n: 3 });
    root.className = `pane ${role}`;
    root.innerHTML = `<div class="mapbox"><canvas class="map"></canvas><div class="mapbtn"><button data-ui='{"z":1.25}'>＋</button><button data-ui='{"z":0.8}'>－</button><button data-ui='{"fit":1}'>全</button></div><div class="hint"></div></div>
      <div class="side"><nav></nav><div class="body"></div><footer></footer><div class="memo" hidden></div></div>`;
    this.q = s => root.querySelector(s);
    this.map = new MapView(this.q('canvas'), role, { click: h => this.clickMap(h), alt: h => this.altMap(h) });
    root.addEventListener('click', e => {
      const b = e.target.closest('[data-a],[data-ui]'); if (!b || b.disabled) return; sfx('click');
      if (b.dataset.a) app.send(role, JSON.parse(b.dataset.a)); else this.doUI(JSON.parse(b.dataset.ui));
    });
    this.q('.memo').addEventListener('submit', e => { e.preventDefault(); const t = e.target.elements.t.value.trim(); if (t) { app.send(role, { type: 'memo', text: t }); this.toggleMemo(false); } });
  }
  get v() { return this.app.views[this.role]; }
  clickMap(h) {
    if (!h) return;
    if (this.ui.arrow) { if (!this.ui.arrowFrom) this.ui.arrowFrom = h.city; else { if (h.city !== this.ui.arrowFrom) this.app.send(this.role, { type: 'memo', city: this.ui.arrowFrom, to: h.city }); this.ui = {}; } this.render(); return; }
    sfx('click'); this.city = h.city; const a = h.army && this.v.armies[h.army];
    if (this.role === 'general') { if (a?.owner === 'jing') { this.army = a.id; this.tab = 'army'; } else this.tab = this.tab === 'army' && this.army ? 'army' : 'city'; } else if (this.tab !== 'diplo' || NATIONS[this.v.cities[h.city].owner] === NATIONS.jing) { if (!['supply', 'state'].includes(this.tab)) this.tab = 'cities'; }
    this.render();
  }
  altMap(h) { // 右鍵：已選軍隊直接進軍
    if (this.role !== 'general' || !this.army) return; this.city = h.city;
    this.app.send('general', { type: 'order', army: this.army, to: h.city, mode: 'assault' });
  }
  doUI(u) {
    if (u.ruler) return showRuler(u.ruler, this.v.nations);
    if (u.hero) { const H = this.v.heroes, ot = this.role === 'chancellor' ? 'general' : 'chancellor'; return showHero(u.hero, H, H ? [...H[this.role], ...H.pool, ...H[ot]] : [u.hero]); }
    if (u.urg) urgentToggle(); if (u.tab) this.tab = u.tab; if (u.city) { this.city = u.city; this.map.focus(u.city); if (u.go) this.tab = u.go; } if (u.army) { this.army = u.army; const a = this.v.armies[u.army]; if (a) { this.city = a.at; this.map.focus(a.at); } }
    if (u.n) this.n = u.n; if (u.z) this.map.zoom(u.z); if (u.fit) this.map.fitted = false; if (u.memo !== undefined) return this.toggleMemo(); if (u.arrow) { this.ui = { arrow: true }; this.toggleMemo(false); } if (u.cancel) this.ui = {};
    if (u.preset) { this.app.send(this.role, { type: 'memo', key: u.preset, city: this.city }); this.toggleMemo(false); } if (u.court) this.app.court(true); this.render();
  }
  toggleMemo(on = this.q('.memo').hidden) {
    const m = this.q('.memo'); m.hidden = !on; if (!on) return; const c = CITY[this.city];
    m.innerHTML = `<h4>奏摺${c ? `・標記於<b>${c.name}</b>` : ''} <button class="x" data-ui='{"memo":1}'>✕</button></h4><div class="grid">${Object.entries(MEMO).map(([k, o]) => `<button class="slip" data-ui='{"preset":"${k}"}'><i>${o.icon}</i>${o.text}</button>`).join('')}</div><div class="row"><button class="slip" data-ui='{"arrow":1}'>在地圖上畫箭頭</button></div><form><input name="t" maxlength="60" placeholder="自行書寫…" autocomplete="off"><button class="slip">上奏</button></form>`;
  }
  render() {
    const v = this.v; if (!v) return; if (!v.cities[this.city]) this.city = v.capital; if (this.army && !v.armies[this.army]) this.army = null; if (this.role === 'general' && !this.army) this.army = Object.values(v.armies).find(a => a.owner === 'jing')?.id || null;
    this.map.sel = this.city; this.map.army = this.role === 'general' ? this.army : null; const set = (q, h) => { const el = this.q(q); if (el._h !== h) { const s = el.scrollTop; el.innerHTML = h; el._h = h; if (el._t === this.tab) el.scrollTop = s; el._t = this.tab; } };
    set('nav', Object.entries(TABS[this.role]).map(([k, t]) => `<button class="${this.tab === k ? 'on' : ''}" data-ui='{"tab":"${k}"}'>${t}</button>`).join(''));
    const edit = v.phase === 'govern'; this.root.classList.toggle('locked', !edit || !this.app.can(this.role) || v.ready[this.role]);
    set('.body', this.secret(v) + urgentHTML(v, this.role) + this["p_" + this.tab](v)); const rd = v.ready[this.role], need = v.phase === 'govern' ? '施政完畢' : v.phase === 'council' ? '退朝施政' : '合印已畢';
    set('footer', `${B({ memo: 1 }, '奏摺', { ui: 1 })}${B({ court: 1 }, '朝堂', { ui: 1, cls: v.events.length || v.proposals.length ? 'dot' : '' })}${v.over ? '<button class="ready" data-m="endback">回到結局</button>' : ''}<button class="ready ${rd ? 'on' : ''}" ${v.over ? 'hidden' : ''} data-a="${J({ type: 'ready', v: !rd })}" ${this.app.can(this.role) && v.phase !== 'battle' && !v.over ? '' : 'disabled'}>${rd ? '候對方…' : need}</button>`);
    set('.hint', v.over ? '大局已定，可察看各地' : this.ui.arrow ? (this.ui.arrowFrom ? '再點箭頭終點' : '點選箭頭起點') : !this.app.can(this.role) ? `${ROLE[this.role]}由對方執掌` : v.phase === 'council' ? '朝議中：可察看情報、送奏摺' : v.phase === 'seal' ? '蓋印中：請至朝堂' : rd ? '已施政完畢，等候對方' : '');
  }
  secret(v) { return v.events.filter(e => e.aud === this.role).map(e => `<div class="card secret ev">${evPic(e.key)}<h4>${esc(e.title)}<em>只有你知道</em></h4><p>${esc(e.text)}</p><div class="col">${[['a', e.a], ['b', e.b]].map(([k, o]) => B({ type: 'vote', id: e.id, v: k }, esc(o.t), { sub: esc(o.d) + (e.poor?.[k] ? '・國庫不足' : ''), dis: !!e.poor?.[k] })).join('')}${e.share ? B({ type: 'vote', id: e.id, v: 'share' }, '告訴對方', { sub: esc(e.share) + (e.poor?.share ? '・國庫不足' : ''), cls: 'good', dis: !!e.poor?.share }) : ''}</div></div>`).join(''); }

  // ───── 相國 ─────
  p_cities(v) {
    const c = v.cities[this.city], d = CITY[this.city]; let h = '';
    if (c.owner === 'jing') {
      const m = (c.warm + c.calm + c.loyal) / 3, canCrop = v.date.endsWith('春');
      h += `<div class="card">${scene(d, v)}<h3>${d.name}<em>${TERRAIN[d.terrain].name}・人口 ${wan(c.pop)} 萬・民心 ${Math.round(m)}</em></h3>${c.revolt ? '<p class="warn">城中暴動，產出停止！請將軍派兵鎮壓，或開倉賑濟。</p>' : ''}${c.bandits ? '<p class="warn">盜匪橫行，商稅減半、糧道有險。只有將軍能剿匪。</p>' : ''}${c.siege ? `<p class="warn">城池被圍，約可支撐 ${c.siege.left} 季。</p>` : ''}${c.occupied ? `<p class="note">新附之地：安撫（你）與駐軍（將軍）並行才能歸心。歸心達 50 即歸附。</p>` : ''}
        <div class="two">${meter('溫飽', c.warm)}${meter('安定', c.calm)}${meter('歸心', c.loyal)}${meter('治安', c.order)}</div><p class="dim">糧倉 ${c.grain}（每季食用 ${c.eat}，可支 ${(c.grain / c.eat).toFixed(1)} 季）${c.exempt ? `・免稅尚餘 ${c.exempt} 季` : ''}</p>
        <div class="grid4">${Object.entries(BUILD).map(([k, b]) => { const cost = b.cost + c[k] * 15, max = c[k] >= b.max; return B({ type: 'build', city: c.id, what: k }, `<span>${b.name} <b>${c[k]}</b> 級</span>`, { sub: max ? '已達頂級' : `${cost} 金・${b.desc}`, dis: max || c.built || c.revolt || v.gold < cost }); }).join('')}</div>
        <div class="row">${B({ type: 'relief', city: c.id }, '開倉賑濟', { sub: '糧 10・溫飽 +14', dis: c.relieved || v.food < 10 })}${B({ type: 'settle', city: c.id }, '安置流民', { sub: '金 12 糧 6・人口 +0.5 萬', dis: c.settled || v.gold < 12 || v.food < 6 })}${B({ type: 'crop', city: c.id }, c.crop === 'grain' ? '改種桑麻' : '改種五穀', { sub: canCrop ? (c.crop === 'grain' ? '糧減半、商稅增' : '恢復糧產') : '春季可改', dis: !canCrop })}${c.occupied ? B({ type: 'pacify', city: c.id }, c.pacify ? '安撫中' : '遣官安撫', { on: c.pacify, sub: '每季 6 金' }) : ''}</div>${c.built ? '<p class="dim">本季工程已動工。</p>' : ''}</div>`;
    } else h += this.foreign(v, c, d);
    h += `<table class="list"><tr><th>城池</th><th>人口（萬）</th><th>溫飽</th><th>安定</th><th>歸心</th><th>治安</th><th>糧</th></tr>${Object.values(v.cities).filter(x => x.owner === 'jing').sort((a, b) => a.warm + a.calm + a.loyal - b.warm - b.calm - b.loyal).map(x => `<tr class="${x.id === this.city ? 'on' : ''}" data-ui="${J({ city: x.id })}"><td>${CITY[x.id].name}${tagsOf(x, ['revolt', 'bandits', 'occupied', 'siege'])}</td><td>${wan(x.pop)}</td>${[x.warm, x.calm, x.loyal, x.order].map(n => `<td class="${tone(n)}">${n}</td>`).join('')}<td class="${x.grain / x.eat < 1 ? 'bad' : ''}">${(x.grain / x.eat).toFixed(1)}季</td></tr>`).join('')}</table>${tagKey(Object.values(v.cities).filter(x => x.owner === 'jing'), ['revolt', 'bandits', 'occupied', 'siege'])}`;
    return h;
  }
  foreign(v, c, d) { const N = v.nations[c.owner]; return `<div class="card">${scene(d, v)}<h3>${d.name}<em>${NATIONS[c.owner].full}・${TERRAIN[d.terrain].name}${d.capital ? '・都城' : ''}</em></h3><p>${STATUS[N.status]}，關係 ${N.rel}。${this.role === 'chancellor' ? '前線軍情只有大將軍知曉，可用奏摺詢問。' : ''}</p></div>`; }
  p_state(v) {
    const f = v.forecast, pr = (p, t, o) => B({ type: 'propose', p }, t, o);
    return `<div class="card"><h4>稅制</h4>${seg(Object.entries(TAX).map(([k, t]) => B({ type: 'tax', v: k }, t.name, { on: v.tax === k, sub: `稅 ×${t.mul}・溫飽 ${t.warm > 0 ? '+' : ''}${t.warm}` })))}<p class="dim">本季預估：金 +${f.goldIn} −${f.goldOut}，糧 +${f.foodIn} −${f.foodOut}${f.train ? `（含練兵 ${f.train} 金）` : ''}</p></div>
      <div class="card"><h4>徵兵上限<em>現有 ${wan(v.troops)} 萬 / ${wan(v.quotaMax)} 萬</em></h4>${seg([5, 10, 15, 20].map(n => B({ type: 'quota', v: n }, n + '%', { on: v.quota === n, sub: n >= 20 ? '溫飽 −3' : n >= 15 ? '溫飽 −1.5' : '無害' })))}</div>
      <div class="card"><h4>政令<em>同時最多兩道</em></h4><div class="grid2">${Object.entries(EDICTS).map(([k, e]) => B({ type: 'edict', v: k }, e.name, { on: v.edicts.includes(k), sub: e.desc })).join('')}${B({ type: 'amnesty' }, '大赦天下', { dis: v.amnestyCd, sub: v.amnestyCd ? `${v.amnestyCd} 季後可行` : '歸心 +7、治安 −8' })}</div></div>${this.national(v, pr)}`;
  }
  national(v, pr) {
    const c = v.cities[this.city];
    return `<div class="card seal"><h4>國策提案<em>需雙璽合印</em></h4><p class="dim">現行：${REFORMS[v.reform].name}${v.reformCd ? `（${v.reformCd} 季內不可再變法）` : ''}</p><div class="grid2">${Object.entries(REFORMS).filter(([k]) => k !== v.reform).map(([k, r]) => pr({ type: 'reform', args: { key: k } }, `變法・${r.name}`, { sub: `60 金・${r.desc}`, dis: v.reformCd || v.gold < 60 })).join('')}${pr({ type: 'mobilize', args: {} }, '全國徵兵令', { sub: '抽丁 3%，上限 +6%，民心大損', dis: v.mobilized })}${c.owner === 'jing' && c.id !== v.capital ? pr({ type: 'capital', args: { city: c.id } }, `遷都${CITY[c.id].name}`, { sub: c.siege ? '城池被圍，不可遷都' : c.revolt ? '城中暴動，不可遷都' : '80 金', dis: c.occupied || c.siege || c.revolt || v.gold < 80 }) : ''}</div></div>${this.greatWork(v, pr)}`;
  }
  // 大工：未開工列出可選的工程，施工中顯示進度與自己能出的力
  greatWork(v, pr) {
    const W = v.works; if (!W) return ''; const c = W.cur, X = c && WORKS[c.k], gen = this.role === 'general', can = v.phase === 'govern' && c && c.p < NEED;
    const built = W.done.length ? `<p class="built">${W.done.map(k => `<span title="${WORKS[k].desc}"><u class="t g">${WORKS[k].mark}</u>${WORKS[k].name}</span>`).join('')}</p>` : '', head = `<h4>大工<em>已成 ${W.done.length}/${MAX}</em></h4>${built}`;
    if (!c) return `<div class="card seal work">${head}${W.done.length >= MAX ? '<p class="dim">兩座大工俱成，國力已盡於此。</p>' : `<p class="dim">雙璽合印開工，一局至多 ${MAX} 座。開工後相國撥錢糧、大將軍發軍助役，同一季兩人都出力，進度加倍。</p><div class="grid2">${Object.entries(WORKS).filter(([k]) => !W.done.includes(k)).map(([k, x]) => pr({ type: 'work', args: { key: k } }, x.name, { sub: `${COST} 金・${x.desc}`, dis: v.gold < COST || v.proposals.some(p => p.type === 'work') })).join('')}</div>`}</div>`;
    const a = gen && v.armies[this.army], ok = a && a.core && crewOk(a), mine = gen ? c.labor : c.fund, ot = gen ? c.fund : c.labor;
    const btn = gen ? B({ type: 'labor', army: a?.id }, a ? `${esc(a.name)}軍助役` : '發軍助役', { cls: 'main', dis: !can || mine || !ok, on: mine, sub: mine ? '本季已出力' : ok || !a ? `該軍士氣 −${TIRE}` : '該軍須駐歸心之城、無軍令、兵 0.5 萬以上、士氣 30 以上' }) : B({ type: 'fund' }, '撥付錢糧', { cls: 'main', dis: !can || mine || v.gold < FUND.gold || v.food < FUND.food, on: mine, sub: mine ? '本季已出力' : `金 ${FUND.gold} 糧 ${FUND.food}` });
    return `<div class="card seal work"><div class="scene" style="${workPic(c.k)}"></div>${head}<h3>${X.name}<em>進度 ${c.p}/${NEED}</em></h3><div class="steps6">${Array.from({ length: NEED }, (_, i) => `<i class="${i < c.p ? 'on' : ''}"></i>`).join('')}</div><p>${X.desc}</p><div class="row">${btn}</div><p class="dim">${c.p >= NEED ? '工程已足，季末落成。' : ot && mine ? '本季兩人都已出力。' : ot ? `${ROLE[gen ? 'chancellor' : 'general']}本季已出力，你也出力則進度加倍。` : '同一季兩人都出力，進度加倍。'}</p></div>`;
  }
  p_supply(v) {
    const l = Object.values(v.armies).filter(a => a.owner === 'jing');
    return `<div class="card"><h4>運糧<em>國庫糧 ${v.food}・本季調度 ${v.dispatched ? '已用' : '可用'}</em></h4><p class="dim">駐於歸心之城的軍隊自動補給；圍城或駐新附之地者，須靠糧道。綠線平安、黃線有險、紅線危殆，請將軍派兵「護糧」。</p></div>` + (l.map(a => {
      const cv = v.convoys.find(c => c.army === a.id), R = a.supply; const cost = n => n > v.food;
      return `<div class="card"><h4>${esc(a.name)}軍<em>${CITY[a.at].name}${a.siegeOf ? `・圍攻${CITY[a.siegeOf].name}` : ''}・${wan(a.n)} 萬</em></h4><p>存糧 <b class="${a.seasons < 1 ? 'bad' : ''}">${a.seasons} 季</b>　士氣 ${a.morale}　${a.core ? '就地補給' : R ? `糧道 ${R.path.length - 1} 程，風險 <b class="${R.risk > 30 ? 'bad' : ''}">${R.risk}%</b>` : '<b class="bad">糧道斷絕</b>'}</p>
        <div class="row">${B({ type: 'dispatch', army: a.id }, '調度', { sub: `${Math.ceil(a.n)} 糧即刻送達`, dis: v.dispatched || cost(Math.ceil(a.n)) })}${cv ? B({ type: 'unconvoy', army: a.id }, `運糧 ${cv.amount}`, { on: 1, sub: '點擊取消' }) : [1, 2].map(k => B({ type: 'convoy', army: a.id, amount: Math.ceil(a.n * 0.5 * k) }, `運糧 ${Math.ceil(a.n * 0.5 * k)}`, { sub: `約 ${k} 季・季末到`, dis: cost(Math.ceil(a.n * 0.5 * k)) })).join('')}${B({ type: 'auto', army: a.id }, '自動補運', { on: a.auto, sub: '不足時補至一季' })}</div>
        <div class="row">${B({ type: 'route', army: a.id, mode: 'safe' }, '繞行安全', { on: a.route === 'safe' })}${B({ type: 'route', army: a.id, mode: 'fast' }, '直取捷徑', { on: a.route === 'fast' })}</div><div class="row tight"><span>戰時支援</span>${Object.entries(STRATAGEM).map(([k, s]) => B({ type: 'strat', army: a.id, v: k }, s.name, { on: a.strat === k, tip: s.desc })).join('')}</div><p class="dim">${STRATAGEM[a.strat].desc}</p>${a.personal ? '<p class="dim persnote">此軍由大將軍親征：交戰時這裡選的支援不會自動施行，改由相國在戰場上臨陣下令。</p>' : ''}</div>`;
    }).join('') || '<p class="dim">尚無軍隊。</p>');
  }
  // ───── 大將軍 ─────
  p_army(v) {
    const l = Object.values(v.armies).filter(a => a.owner === 'jing'), a = v.armies[this.army], t = v.cities[this.city], d = CITY[this.city]; let h = '';
    if (a) {
      const same = l.filter(x => x.at === a.at && !x.siegeOf && x.id !== a.id).length, to = a.order && CITY[a.order.to];
      h += `<div class="card"><h3>${esc(a.name)}軍<em>${CITY[a.at].name}・${wan(a.n)} 萬・能力 ${'★'.repeat(a.skill)}</em></h3><p>${unitsText(a.units)}</p><div class="two">${meter('士氣', a.morale)}${meter('訓練', a.train, 3)}</div><p>存糧 <b class="${a.seasons < 1 ? 'bad' : ''}">${a.seasons} 季</b>${a.core ? '（就地補給）' : a.supply ? `（糧道風險 ${a.supply.risk}%）` : '（糧道斷絕）'}${a.siegeOf ? `　圍攻${CITY[a.siegeOf].name}中` : ''}${to ? `　軍令：${a.order.mode === 'siege' ? '圍困' : t.owner === 'jing' && a.order.to === t.id ? '進駐' : '進軍'}${to.name}` : ''}${a.rest ? '　<b>休整中，本季不能攻城</b>' : ''}</p>`;
      if (t.id !== a.at || a.siegeOf || !(t.owner === 'jing' || ['ally', 'vassal'].includes(v.nations[t.owner]?.status))) {
        const own = t.owner === 'jing' || ['ally', 'vassal'].includes(v.nations[t.owner]?.status), war = own || v.nations[t.owner].status === 'war' || v.proposals.some(p => p.type === 'war' && p.args.nation === t.owner);
        h += `<div class="row">${own ? B({ type: 'order', army: a.id, to: t.id }, `進駐${d.name}`, { cls: 'main' }) : war ? B({ type: 'order', army: a.id, to: t.id, mode: 'assault' }, `強攻${d.name}`, { cls: 'main', sub: '一戰定勝負' }) + B({ type: 'order', army: a.id, to: t.id, mode: 'siege' }, `圍困${d.name}`, { sub: '斷糧數季，傷亡少' }) : B({ type: 'propose', p: { type: 'war', args: { nation: t.owner } } }, `提議向${NATIONS[t.owner].name}宣戰`, { sub: '須雙璽合印' })}${a.order || a.siegeOf ? B({ type: 'cancel', army: a.id }, '收回軍令') : ''}</div>`;
      } else h += `<p class="dim">點地圖上的城池選為目標（右鍵可直接下令）。</p>${a.order ? `<div class="row">${B({ type: 'cancel', army: a.id }, '收回軍令')}</div>` : ''}`;
      h += `${seg(Object.entries(STANCE).map(([k, s]) => B({ type: 'stance', army: a.id, v: k }, s[0], { on: a.stance === k, sub: k === 'train' ? `訓練提升・每季 ${Math.round(a.n * 0.2)} 金` : s[1] })))}${a.stance === 'farm' ? `<p class="dim farmnote">${a.farm > 0 ? `助耕中：${CITY[a.at].name}糧產 +${a.farm}%；士氣、訓練每季略降（冬季無農事）` : '助耕要駐在歸心之城，而且沒有行軍令。'}</p>` : ''}<div class="row">${B({ type: 'personal', army: a.id }, '親征', { on: a.personal, sub: '交戰時親自指揮' })}${same ? B({ type: 'merge', army: a.id }, '合軍') : ''}${B({ type: 'split', army: a.id }, '分兵', { dis: a.n < 4 || a.siegeOf })}${B({ type: 'disband', army: a.id }, '解甲歸田', { dis: !a.core, sub: '兵歸人口' })}</div></div>`;
    }
    return h + (t.owner !== 'jing' ? this.intel(v, t, d) : '') + `<table class="list"><tr><th>軍隊</th><th>駐地</th><th>兵力</th><th>士氣</th><th>存糧</th><th>軍令</th></tr>${l.map(x => `<tr class="${x.id === this.army ? 'on' : ''}" data-ui="${J({ army: x.id })}"><td>${esc(x.name)}</td><td>${CITY[x.at].name}</td><td>${wan(x.n)}萬</td><td class="${tone(x.morale)}">${x.morale}</td><td class="${x.seasons < 1 ? 'bad' : ''}">${x.seasons}季</td><td>${x.siegeOf ? '圍' + CITY[x.siegeOf].name : x.order ? '往' + CITY[x.order.to].name : STANCE[x.stance][0]}</td></tr>`).join('')}</table>`;
  }
  intel(v, c, d) {
    const l = Object.values(v.armies).filter(a => a.at === c.id && a.owner !== 'jing'), n = v.nations[c.owner];
    return `<div class="card"><h4>${d.name}<em>${NATIONS[c.owner].full}・${STATUS[n.status]}・${TERRAIN[d.terrain].name}${d.capital ? '・都城' : ''}</em></h4>${c.seen ? `<p>城防 ${c.wall}${c.siege ? `・圍城尚餘 ${c.siege.left} 季` : ''}</p>${l.map(a => `<p>敵軍 ${a.approx ? '約' : ''}${wan(a.n)} 萬${a.units ? `：${unitsText(a.units)}，士氣 ${a.morale}${a.order ? `，<b class="bad">意圖：${CITY[a.order.to].name}</b>` : ''}` : ''}</p>`).join('') || '<p>未見敵軍主力。</p>'}` : '<p>戰爭迷霧，敵情不明。</p>'}<div class="row">${B({ type: 'scout', city: c.id }, '派遣斥候', { sub: '5 金・兩季詳情', dis: v.gold < 5 })}</div></div>`;
  }
  city2(v, c, d) {
    const room = Math.max(0, Math.floor(v.quotaMax - v.troops)), bad = c.occupied || c.revolt || c.siege, mood = { revolt: '暴動', bad: '民怨沸騰', ok: '尚稱平靜', good: '安居樂業' }[c.mood], wall = 15 + 8 * Math.floor(c.wall), spring = v.date.endsWith('春'), price = u => Math.ceil(u.cost * this.n * (['chancellor', 'general'].some(r => v.family?.[r]?.spouse?.k === 'jingsuan') ? 0.88 : 1)); // 伴侶「精打細算」徵兵九折：標價與可否點擊都用實付（反饋 #73）
    return `<div class="card">${scene(d, v)}<h3>${d.name}<em>${TERRAIN[d.terrain].name}・人口 ${wan(c.pop)} 萬・城防 ${c.wall}</em></h3>${c.revolt ? `<p class="warn">城中暴動！</p><div class="row">${B({ type: 'suppress', city: c.id }, '派兵鎮壓', { sub: '歸心 −10', cls: 'main' })}</div>` : ''}${c.occupied ? '<p class="note">新附之地：駐軍於此，並請相國安撫。</p>' : ''}${c.bandits ? '<p class="warn">盜匪橫行！將駐軍軍令改為「剿匪」。</p>' : ''}<p>民情：${mood || '無駐軍回報，請詢相國'}</p>
      <h4>徵兵<em>額度尚餘 ${wan(room)} 萬</em></h4>${seg([1, 3, 5, 10].map(n => B({ n }, wan(n) + '萬', { ui: 1, on: this.n === n })))}<div class="grid2">${Object.entries(UNITS).map(([k, u]) => B({ type: 'recruit', city: c.id, unit: k, n: this.n }, u.name, { sub: `${price(u)} 金${{ inf: '・克騎', cav: '・克弓', arc: '・克步', navy: '・水戰', siege: '・破城' }[k]}`, dis: bad || (k === 'navy' && !d.port) || v.gold < price(u) || room < this.n || this.n > c.pop * 0.12 })).join('')}</div><p class="dim">每徵 1 萬兵，相國就少 1 萬勞力。${spring ? '<b class="bad">春耕徵兵會折損秋收！</b>' : ''}</p>
      <div class="row">${B({ type: 'fortify', city: c.id }, '增築城防', { sub: c.wall >= 6 ? '已極' : `${wall} 金・城防 +1`, dis: c.wall >= 6 || c.fortified || v.gold < wall })}</div></div>`;
  }
  p_city(v) { const c = v.cities[this.city], d = CITY[this.city]; return (c.owner === 'jing' ? this.city2(v, c, d) : this.intel(v, c, d)) + `<table class="list"><tr><th>城池</th><th>人口（萬）</th><th>城防</th><th>民情</th></tr>${Object.values(v.cities).filter(x => x.owner === 'jing').map(x => `<tr class="${x.id === this.city ? 'on' : ''}" data-ui="${J({ city: x.id })}"><td>${CITY[x.id].name}${tagsOf(x, ['revolt', 'occupied', 'siege'])}${ADJ[x.id].some(e => v.nations[v.cities[e.to]?.owner]?.status === 'war') ? '<u class="t g">前線</u>' : ''}</td><td>${wan(x.pop)}</td><td>${x.wall}</td><td>${{ revolt: '暴動', bad: '怨', ok: '平', good: '安' }[x.mood] || '？'}</td></tr>`).join('')}</table>${tagKey(Object.values(v.cities).filter(x => x.owner === 'jing'), ['revolt', 'occupied', 'siege'])}`; }
  p_orders(v) {
    const D = { strict: '安定 +1、新城民心較高、士氣略降', normal: '無特殊影響', plunder: '前線自籌糧三成，民心大損' };
    return `${v.spoils.map(p => `<div class="card secret"><h4>戰利品・${CITY[p.city].name}<em>${p.gold} 金</em></h4><div class="row">${B({ type: 'spoils', id: p.id, v: 'army' }, '犒賞三軍', { sub: '參戰軍士氣 +18' })}${B({ type: 'spoils', id: p.id, v: 'treasury' }, '上繳國庫', { sub: `金 +${p.gold}` })}</div></div>`).join('')}<div class="card"><h4>軍紀</h4>${seg(Object.entries(DISCIPLINE).map(([k, d]) => B({ type: 'discipline', v: k }, d.name, { on: v.discipline === k, sub: D[k] })))}</div>${this.national(v, (p, t, o) => B({ type: 'propose', p }, t, o))}<div class="card"><h4>兵種相剋</h4><p>步克騎、騎克弓、弓克步。騎兵利平原，弓兵利守山，水軍利水域；渡水攻城而無水軍者戰力大減。攻城器械可削弱城防。三面合圍戰力 +25%。</p></div>`;
  }
  // ───── 共用 ─────
  p_diplo(v) {
    return `<div class="card"><h4>外交<em>本季使節 ${v.envoys} 名・威望 ${v.prestige}</em></h4><p class="dim">兩位重臣共用使節。威望越高，談判越有利。</p></div>` + Object.values(v.nations).filter(n => n.cities).map(n => {
      const N = NATIONS[n.id], st = n.status, p = (type, t, o) => B({ type: 'propose', p: { type, args: { nation: n.id } } }, t, { cls: 'seal', ...o }), off = !v.envoys;
      return `<div class="card nation"><button class="rface" data-ui="${J({ ruler: n.id })}" title="君主小傳"><img src="${art(n.id)}" alt=""><small>${N.ruler}</small></button><div><h4 style="color:${N.color}">${N.full}<em>${N.title}・${n.cities} 城${n.str ? `・兵約 ${wan(n.str)} 萬` : ''}</em></h4><p><b class="st ${st}">${STATUS[st]}${st === 'truce' ? ` ${n.truce} 季` : ''}</b> 關係 ${n.rel}${n.trade ? '・通商中' : ''}${n.embargo ? `・商路斷絕 ${n.embargo} 季` : ''}${n.feud.length ? `・與${n.feud.map(f => NATIONS[f].name).join('、')}交兵` : ''}</p><p class="dim">${N.hint}</p>${st === 'vassal' ? '' : `${meter('臣服之勢', n.vassal, 90)}
        <div class="row">${B({ type: 'gift', nation: n.id }, '朝貢贈禮', { sub: '20 金・關係↑', dis: off || v.gold < 20 })}${B({ type: 'trade', nation: n.id }, n.trade ? '斷絕通商' : '開放通商', { sub: n.trade ? '滿四季後斷，其國大窘' : '關係需達 10', dis: !n.trade && (off || n.rel < 10 || st === 'war') })}${B({ type: 'sow', nation: n.id }, '離間', { sub: '25 金', dis: off || v.gold < 25 })}</div>
        <div class="row">${st === 'war' ? p('peace', '議和', { sub: '20 金' }) : p('war', '宣戰', { sub: ['truce', 'ally'].includes(st) ? '背盟！民心大損' : '' })}${st === 'war' || st === 'ally' ? '' : p('ally', '結盟', { sub: '關係需達 35', dis: n.rel < 35 })}${p('vassal', '勸降稱臣', n.vassal < 90 ? { sub: '臣服之勢未達 90', dis: true } : { sub: `需 90・威望 −10`, dis: v.prestige < 10 })}</div>`}</div></div>`;
    }).join('');
  }
  p_family(v) {
    const F = v.family; if (!F) return '<div class="card"><p class="dim">此存檔沒有家族資料。</p></div>';
    const me = this.role, c = v.cities[this.city], mineC = c?.owner === 'jing', all = [...F.chancellor.kids, ...F.general.kids], taken = all.find(k => k.city === this.city);
    const kid = (k, own) => `<div class="kid"><b>${esc(k.name)}</b><span>文 ${'●'.repeat(k.wen)}${'○'.repeat(5 - k.wen)}　武 ${'●'.repeat(k.wu)}${'○'.repeat(5 - k.wu)}</span><span class="dim">${k.adult ? (k.city ? `監管${CITY[k.city].name}（產出 +${k.wen * 4}%、城防 +${k.wu * 5}%）` : '待命') : `年幼，還需 ${8 - k.age} 季`}${k.wed ? '・已聯姻' : ''}</span>${own && k.adult ? `<div class="row">${mineC && k.city !== this.city ? B({ type: 'ward', kid: k.id, city: this.city }, `派往${CITY[this.city].name}`, { dis: !!taken, tip: taken ? `已由${taken.name}監管` : '' }) : ''}${k.city ? B({ type: 'ward', kid: k.id, city: null }, '召回') : ''}</div>` : ''}</div>`;
    const house = r => { const f = F[r], own = r === me, S = SPOUSE[r]; return `<div class="card"><h4>${HOUSE[r]}<em>${ROLE[r]}${own ? '（你）' : ''}</em></h4>${f.spouse ? `<p>伴侶 <b>${esc(f.spouse.name)}</b>　${S[f.spouse.k].name}<br><span class="dim">${S[f.spouse.k].desc}</span></p>` : own ? `<p class="dim">擇一位伴侶（聘禮 15 金）。伴侶只帶來加成，永不離心。</p><div class="grid2">${Object.entries(S).map(([k, x]) => B({ type: 'marry', v: k }, x.name, { sub: x.desc, dis: v.gold < 15 })).join('')}</div>` : '<p class="dim">尚未成婚。</p>'}${f.kids.length ? f.kids.map(k => kid(k, own)).join('') : f.spouse ? '<p class="dim">尚無子嗣。成婚後每季都有機會添丁，至多三名。</p>' : ''}</div>`; };
    return `${house(me)}${house(me === 'chancellor' ? 'general' : 'chancellor')}<div class="card seal"><h4>兩家聯姻<em>需雙璽合印</em></h4>${F.union != null ? '<p class="dim">兩家已結為姻親。</p>' : `<p class="dim">兩府各有一名成年子嗣時可提案：猜忌 −20、威望 +3。</p>${B({ type: 'propose', p: { type: 'union', args: {} } }, '提議聯姻', { dis: !F.ready })}`}</div><p class="dim">子嗣出生 8 季後成年，可監管一座我國城池：先在地圖點選城池，再按「派往」。</p>`;
  }
  p_heroes(v) {
    const H = v.heroes; if (!H) return '<div class="card"><p class="dim">這一局還沒有群英：舊存檔過了這一季就會有名士來投；連線雙人則要等連線伺服器更新。</p></div>';
    const me = this.role, ot = me === 'chancellor' ? 'general' : 'chancellor', full = H[me].length >= SLOTS, HIRE = hireCost(v.reform);
    const card = (k, btn) => { const X = HEROES[k]; return `<div class="hero ${X.side}"><button class="hface" data-ui="${J({ hero: k })}" title="群英小傳"><img src="${art('h_' + k)}" alt="${X.name}" loading="lazy"></button><div><b>${X.name}</b><em>${X.title}</em><p>${X.desc}</p><p class="dim">「${X.say}」</p>${btn || ''}</div></div>`; };
    const office = r => `<div class="card"><h4>${r === 'chancellor' ? '文臣' : '武將'}<em>${ROLE[r]}${r === me ? '（你）' : ''}・在任 ${H[r].length}/${SLOTS}</em></h4>${H[r].length ? H[r].map(k => card(k, r === me ? B({ type: 'dismiss', v: k }, '辭退') : '')).join('') : '<p class="dim">尚無人在任。</p>'}</div>`;
    const pool = H.pool.map(k => { const mineH = HEROES[k].side === me; return card(k, mineH ? B({ type: 'hire', v: k }, `延攬（${HIRE} 金）`, { cls: 'main', dis: full || v.gold < HIRE || v.phase !== 'govern', tip: full ? '在任已滿，請先辭退一位' : v.gold < HIRE ? '金不足' : '' }) : `<p class="dim">須由${ROLE[ot]}延攬</p>`); }).join('');
    return `${office(me)}<div class="card"><h4>客居都城<em>${H.pool.length} 位</em></h4>${pool || '<p class="dim">眼下沒有名士在都城。每隔幾季會有人遊歷而來。</p>'}</div>${office(ot)}<p class="dim">相國延攬文臣、大將軍延攬武將，各至多 ${SLOTS} 位在任；每位每季俸祿 ${PAY} 金。辭退後仍留在都城，可再延攬。點頭像可讀小傳。</p>`;
  }
  p_log(v) { let t = null; return `${trendHTML(v.history)}<div class="chron">${[...v.log].reverse().map(l => { const y = l.t !== t ? `<h5>第 ${Math.floor(l.t / 4) + 1} 年 ${'春夏秋冬'[l.t % 4]}</h5>` : ''; t = l.t; return `${y}<p class="${l.kind}">${esc(l.text)}</p>`; }).join('')}</div>`; }
}

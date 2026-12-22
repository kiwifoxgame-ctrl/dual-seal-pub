// 朝堂：事件抉擇、國策蓋印、需求清單、季報
import { CITY, MEMO, ROLE, PERSONA, NATIONS } from '../core/data.js';
import { esc, B, art, evPic } from './pane.js';
const R2 = ['chancellor', 'general'], SEAL = { chancellor: '文', general: '武' };
const who = r => `<span class="who ${r}">${ROLE[r]}</span>`;

export function courtHTML(app) {
  const v = app.views[app.main], ph = v.phase, ctl = R2.filter(r => app.can(r)), ai = r => !!v.ai?.[r], b = (r, a, t, o = {}) => B(a, t, o).replace('<button', `<button data-role="${r}"`);
  const last = v.log.filter(l => l.t === v.turn - 1 && l.kind).slice(-12), reqs = v.memos.filter(m => m.req && !m.done).slice(-8), memos = v.memos.filter(m => !m.req && v.turn - m.t <= 1).slice(-6);
  const memoText = m => `${m.key ? MEMO[m.key].text : esc(m.text)}${m.city ? `（${CITY[m.city].name}${m.to ? ' → ' + CITY[m.to].name : ''}）` : ''}`;
  const events = v.events.filter(e => e.aud === 'both').map(e => {
    const split = e.votes.chancellor && e.votes.general;
    return `<div class="matter ev${e.key === 'xmas' ? ' xgift' : ''}">${e.key === 'xmas' ? `<img class="xfoxpic" src="${art('xmas_fox')}" alt="">` : evPic(e.key)}<h3>${esc(e.title)}</h3><p>${esc(e.text)}</p><div class="opts">${['a', 'b'].map(k => `<div class="opt"><b>${esc(e[k].t)}</b><small>${esc(e[k].d)}</small>${e.poor?.[k] ? '<small class="poor">國庫不足，無法選擇</small>' : ''}<div class="votes">${R2.map(r => (ctl.includes(r) ? b(r, { type: 'vote', id: e.id, v: k }, `${ROLE[r]}${e.votes[r] === k ? ' ✓' : ''}`, { on: e.votes[r] === k, cls: r, dis: !!e.poor?.[k] && e.votes[r] !== k }) : `<span class="slip ${r} ${e.votes[r] === k ? 'on' : ''}" aria-disabled="true">${ROLE[r]}${e.votes[r] === k ? ' ✓' : ''}</span>`)).join('')}</div></div>`).join('')}</div>
      ${split ? `<p class="warn">兩位意見相左。商議改變立場，或於蓋印階段行使專斷。</p><div class="row">${persuadeBtn(v, e.id, ctl, ai, b)}${forceBtn(v, e.id, ctl, r => !!e.votes[r], b)}</div>` : `<p class="dim">兩人選擇相同即刻施行；蓋印階段結束仍未議定，則視為「${esc(e.b.t.replace(/^「(.*)」$/, "$1"))}」，猜忌 +5。</p>`}</div>`;
  }).join('');
  const props = v.proposals.map(p => `<div class="matter prop"><div class="scroll"><h3>${esc(p.name)}</h3><p>${esc(p.desc)}<br><small>${p.by === 'court' ? '朝議事項，擇一蓋印' : `${ROLE[p.by]}所奏`}</small></p></div>
      <div class="seals">${R2.map(r => `<div class="slot">${ctl.includes(r) ? `<button data-role="${r}" data-a="${esc(JSON.stringify({ type: 'stamp', id: p.id }))}" class="imprint ${r} ${p.stamps[r] ? 'on' : ''}" title="${ROLE[r]}蓋印">${SEAL[r]}</button>` : `<span class="imprint ${r} ${p.stamps[r] ? 'on' : ''}">${SEAL[r]}</span>`}<small>${p.veto[r] ? '已駁回' : p.stamps[r] ? '已蓋印' : '未蓋印'}</small></div>`).join('')}</div>
      <div class="row">${ctl.map(r => b(r, { type: 'veto', id: p.id }, `${ctl.length > 1 ? ROLE[r] : ''}${p.by === r ? '撤回' : '駁回'}`)).join('')}${persuadeBtn(v, p.id, ctl.filter(r => p.stamps[r]), r => ai(r) && !p.stamps[r], b)}${forceBtn(v, p.id, ctl, r => p.stamps[r], b)}</div></div>`).join('');
  const readyTxt = { council: '議定，退朝', govern: '施政完畢', seal: '合印已畢，頒行天下' }[ph];
  return `<div class="court-in"><header><div class="steps">${[['council', '朝議'], ['govern', '施政'], ['seal', '蓋印'], ['resolve', '結算']].map(([k, t]) => `<span class="${ph === k ? 'on' : ''}">${t}</span>`).join('')}</div><h2>朝堂・${v.date}</h2><button class="x" data-ui='{"close":1}'>✕</button></header>
    <div class="court-body"><aside><img src="${app.face('chancellor')}" alt="相國"><b>相國${ai('chancellor') ? `<small>AI・${PERSONA[v.ai.chancellor].name}</small>` : ''}</b><small>專斷權 ${v.autocracy.chancellor}</small></aside>
    <main>${ph === 'council' && app.clock ? `<p class="clock">朝議時限 <b>${app.clock}</b> 息（逾時不強制）</p>` : ''}${events}${props}${!events && !props ? `<p class="dim center">${ph === 'council' ? '今季無大事待決。商定方針後即可退朝。' : '案上已無待決之事。'}</p>` : ''}
      ${reqs.length ? `<section><h4>需求清單</h4>${reqs.map(m => `<p class="req">${who(m.by)}${memoText(m)}${ctl.includes(m.by === 'general' ? 'chancellor' : 'general') || ctl.includes(m.by) ? b(ctl[0], { type: 'memodone', id: m.id }, '了結') : ''}</p>`).join('')}</section>` : ''}${memos.length ? `<section><h4>近日奏摺</h4>${memos.map(m => `<p>${who(m.by)}${memoText(m)}</p>`).join('')}</section>` : ''}
      ${ph === 'council' && last.length ? `<section class="report"><h4>上季邸報</h4>${last.map(l => `<p class="${l.kind}">${esc(l.text)}</p>`).join('')}</section>` : ''}</main>
    <aside><img src="${app.face('general')}" alt="大將軍"><b>大將軍${ai('general') ? `<small>AI・${PERSONA[v.ai.general].name}</small>` : ''}</b><small>專斷權 ${v.autocracy.general}</small></aside></div>
    <footer>${R2.map(r => (ctl.includes(r) ? `<button data-role="${r}" data-a="${esc(JSON.stringify({ type: 'ready', v: !v.ready[r] }))}" class="ready ${r} ${v.ready[r] ? 'on' : ''}">${ROLE[r]}：${v.ready[r] ? '已應允，候對方' : readyTxt}</button>` : `<span class="ready ${r} ${v.ready[r] ? 'on' : ''}">${ROLE[r]}：${v.ready[r] ? '已應允' : '思量中'}</span>`)).join('')}</footer></div>`;
}
function persuadeBtn(v, id, ctl, ai, b) { const r = ctl.find(r => ai(r === 'general' ? 'chancellor' : 'general')); return r ? b(r, { type: 'persuade', id }, '懇談', { sub: '試著說服對方（每案一次）' }) : ''; }
function forceBtn(v, id, ctl, ok, b) { if (v.phase !== 'seal') return ''; return ctl.filter(ok).map(r => b(r, { type: 'force', id }, `${ctl.length > 1 ? ROLE[r] : ''}專斷`, { cls: 'danger', dis: !v.autocracy[r], sub: `餘 ${v.autocracy[r]} 次・猜忌 +15` })).join(''); }

export function gaugeHTML(app) {
  const v = app.views[app.main], f = v.forecast, g = (k, t, n, sub, cls = '') => `<div class="gauge ${k} ${cls}"><span>${t}</span><b>${n}</b><small>${sub}</small></div>`, dg = f.goldIn - f.goldOut, df = f.foodIn - f.foodOut, m = Math.round(v.morale), war = Object.values(v.nations).filter(n => n.status === 'war' && n.cities).map(n => NATIONS[n.id].name);
  return `<div class="date"><b>${v.date}</b><small>${{ council: '朝議', govern: '施政', seal: '蓋印', battle: '親征', resolve: '結算' }[v.phase]}</small></div>${g('gold', '金', v.gold, `${dg >= 0 ? '+' : ''}${dg}／季`, v.gold < 20 ? 'low' : '')}${g('food', '糧', v.food, `${df >= 0 ? '+' : ''}${df}／季`, v.food < v.troops * 0.5 ? 'low' : '')}${g('pop', '人口', (v.pop / 10).toFixed(1) + '萬', `兵 ${(v.troops / 10).toFixed(1)}萬`)}
    <div class="gauge morale ${m < 40 ? 'low' : ''}"><span>民心</span><b>${m}%</b><div class="bar"><i class="${m < 30 ? 'bad' : m < 60 ? 'mid' : 'ok'}" style="width:${m}%"></i></div></div>${g('pres', '威望', v.prestige, '')}<div class="gauge susp ${v.suspicion >= 40 ? 'low' : ''}"><span>猜忌</span><b>${v.suspicion}</b><div class="bar"><i class="bad" style="width:${v.suspicion}%"></i></div></div>${g('caps', '都城', `${v.caps.held}/${v.caps.total}`, war.length ? '交戰：' + war.join('、') : '天下無戰')}`;
}

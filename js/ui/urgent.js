// 急務（第 34 版）：側欄各分頁最上方的一張小卡，列出這一季該先處理的事（暴動、被圍、糧盡、士氣、國庫、猜忌…），點了就跳到那座城／那支軍。
// 純展示：只看自己這一席的 view（相國看不到的軍情、大將軍看不到的城中數值都不會出現），不改規則、伺服器不用動。教學與結局後不顯示。
// 每一條 { lv: 2 要緊／1 留意, t: 文字, ui: 給 Pane.doUI 的跳轉（沒有就只是一行字） }。加條目要補英日譯文（i18n_extract --check 會擋）與 test/urgent.mjs。
import { CITY, SCENARIOS } from '../core/data.js';
const ME = 'jing', KEY = 'ds_urgent';
const max = () => { try { return matchMedia('(max-width:820px),(max-height:500px)').matches ? 3 : 5; } catch { return 5; } }; // 手機側欄矮，最多列三條
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
export function urgent(v, role) {
  if (!v || v.over || v.scenario === 'tutorial') return []; const gen = role === 'general', out = [], add = (lv, t, ui) => out.push({ lv, t, ui });
  for (const c of Object.values(v.cities || {})) { if (c.owner !== ME) continue; const n = CITY[c.id]?.name || c.id, ui = { city: c.id, go: gen ? 'city' : 'cities' };
    if (c.revolt) add(2, `${n}城中暴動，產出停止`, ui); if (c.siege) add(2, `${n}被敵軍圍困`, ui);
    if (c.bandits) add(1, `${n}盜匪橫行`, ui);
    if (gen) { if (c.mood === 'bad' && !c.revolt) add(1, `${n}民怨沸騰`, ui); continue; }
    if (c.eat > 0 && c.grain / c.eat < 1.5) add(c.grain / c.eat < 1 ? 2 : 1, `${n}糧倉只夠 ${(c.grain / c.eat).toFixed(1)} 季`, ui);
    if (!c.revolt && c.loyal < 30) add(1, `${n}歸心只有 ${Math.round(c.loyal)}，恐生變亂`, ui);
    if (c.warm < 30) add(1, `${n}百姓飢寒，溫飽只有 ${Math.round(c.warm)}`, ui);
  }
  for (const a of Object.values(v.armies || {})) { if (a.owner !== ME) continue; const ui = gen ? { army: a.id, tab: 'army' } : { city: a.at, go: 'supply' };
    if (!a.core && !a.supply) add(2, `${a.name}軍糧道斷絕`, ui); else if (!a.core && a.seasons < 1) add(2, `${a.name}軍存糧不足一季`, ui);
    if (gen && a.morale < 35) add(a.morale < 20 ? 2 : 1, `${a.name}軍士氣低落，只有 ${Math.round(a.morale)}`, ui);
  }
  const f = v.forecast, st = gen ? null : { tab: 'state' };
  if (f && v.gold + f.goldIn - f.goldOut < 0) add(2, '國庫存金本季入不敷出，季末恐見底', st);
  if (f && v.food + f.foodIn - f.foodOut < 0) add(2, '國庫存糧本季入不敷出，季末恐見底', st);
  if (v.suspicion >= 60) add(v.suspicion >= 80 ? 2 : 1, `君臣猜忌已達 ${v.suspicion}，滿百則國亡`, null);
  if (v.morale <= 35) add(v.morale <= 20 ? 2 : 1, `舉國民心只剩 ${Math.round(v.morale)}%，盡失則國亡`, null);
  const left = v.timed ? (SCENARIOS[v.scenario]?.limit || 0) - v.turn - 1 : 99; if (left <= 6 && left >= 0) add(left <= 3 ? 2 : 1, `天命時限只剩 ${left} 季`, null);
  return out.sort((a, b) => b.lv - a.lv);
}
export const urgentOff = () => { try { return localStorage.getItem(KEY) === '0'; } catch { return false; } };
export const urgentToggle = () => { try { localStorage.setItem(KEY, urgentOff() ? '1' : '0'); } catch { /* 存不了就照舊展開 */ } };
/** 側欄卡片；沒有急務就不佔位置。收起時只留標題一行 */
export function urgentHTML(v, role) {
  const l = urgent(v, role); if (!l.length) return ''; const MAX = max(), off = urgentOff(), bad = l.filter(x => x.lv > 1).length, J = o => esc(JSON.stringify(o));
  const row = x => { const h = `<i aria-hidden="true">${x.lv > 1 ? '急' : '察'}</i><span>${esc(x.t)}</span>`; return `<li>${x.ui ? `<button class="uit ${x.lv > 1 ? 'bad' : ''}" data-ui="${J(x.ui)}">${h}<small>前往</small></button>` : `<div class="uit ${x.lv > 1 ? 'bad' : ''}">${h}</div>`}</li>`; };
  return `<div class="card urgent ${off ? 'off' : ''}"><h4>急務<b class="${bad ? 'bad' : ''}">${l.length} 件</b><button class="utog" data-ui='{"urg":1}' aria-expanded="${!off}">${off ? '展開' : '收起'}</button></h4>${off ? '' : `<ul>${l.slice(0, MAX).map(row).join('')}</ul>${l.length > MAX ? `<p class="dim">另有 ${l.length - MAX} 件</p>` : ''}`}</div>`;
}

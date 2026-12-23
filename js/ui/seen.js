// 見聞錄：朝堂上遇過的事件，收成一冊插圖圖鑑。只看畫面資料（view.events），不改規則、沒有數值獎勵；教學、同屏、單人、連線都算。
// 紀錄借放在 ds_deeds.done 的 'ev_<事件鍵>'（第一次遇到的時間），所以綁了信箱會跟功業錄一起合併備份；功業件數只數 MAIN，不受影響。
import { EVENTS } from '../core/events.js';
import { esc, art, EVPIC } from './pane.js';
import { mergeDeeds } from './deedstore.js';
import { FOX } from './xmas.js';
export const SEEN = {
  sky: ['天時', ['drought', 'flood', 'locust', 'harvest', 'plague', 'comet']],
  folk: ['民情', ['refugees', 'petition', 'merchants', 'rhyme', 'deserters', 'exam']],
  court: ['朝堂', ['heir', 'talent', 'peace', 'slander', 'traitor', 'debate', 'poach', 'recommend']],
  secret: ['密報', ['spy', 'embezzle', 'bribe', 'mutiny', 'granary']],
  fest: ['時令', ['xmas', 'xlantern']],
};
const ALL = Object.values(SEEN).flatMap(g => g[1]), KEY = 'ds_deeds';
export const SEEN_TOTAL = ALL.length;
const pic = k => (k === 'xmas' ? ['xmas_fox', 28] : ['ev_' + k, EVPIC[k] ?? 50]); // 賀禮沒有橫幅圖，用朝堂卡上的紅帽白狐
const load = () => { try { return mergeDeeds(JSON.parse(localStorage.getItem(KEY)), null); } catch { return mergeDeeds(null, null); } };
const got = (o = load()) => ALL.filter(k => o.done['ev_' + k]);
export const seenCount = () => got().length;
let known = null; // 記憶體快取：每幀都會呼叫，沒有新事件就不碰 localStorage
/** 畫面上出現的事件記進見聞錄；有新收錄時通知雲端備份 */
export function markSeen(v, touch) {
  if (!v?.events?.length) return; known ??= new Set(got());
  const fresh = v.events.map(e => e.key).filter(k => ALL.includes(k) && !known.has(k)); if (!fresh.length) return;
  const o = load(); for (const k of fresh) { known.add(k); o.done['ev_' + k] ??= Date.now(); }
  try { localStorage.setItem(KEY, JSON.stringify(o)); touch?.(); } catch { /* 空間不足：下次再記 */ }
}

let tab = 'sky';
export const setSeenTab = t => { if (SEEN[t]) tab = t; };
const card = (k, o) => {
  const at = o.done['ev_' + k], [p, y] = pic(k), t = EVENTS[k].title;
  return at ? `<li class="sc on"><button data-m="seenpic" data-v="${k}" title="${esc(t)}"><img src="${art(p)}" alt="" loading="lazy" style="object-position:50% ${y}%"></button><b>${esc(t)}</b><small>${new Date(at).toLocaleDateString(document.documentElement.lang || 'zh-TW')}</small></li>`
    : '<li class="sc"><i class="sq" aria-hidden="true"><span translate="no">聞</span></i><b>？？？</b><small>尚未遇見</small></li>';
};
export function seenHTML(back) {
  const o = load(), n = got(o).length;
  return `<h2>見聞錄</h2><p class="drank"><b>見聞 ${n}／${SEEN_TOTAL}</b><small>朝堂上遇過的大事都收在這裡，點圖可放大</small></p>
<div class="seg dtabs">${Object.entries(SEEN).map(([g, [t, l]]) => `<button class="slip ${g === tab ? 'on' : ''}" data-m="seentab" data-v="${g}">${t}<small>${l.filter(k => o.done['ev_' + k]).length}／${l.length}</small></button>`).join('')}</div>
<ul class="seen">${SEEN[tab][1].map(k => card(k, o)).join('')}</ul>${tab === 'fest' && SEEN.fest[1].every(k => o.done['ev_' + k]) ? FEST_DONE : ''}<div class="row">${back}</div>`;
}
// 第 23 版：時令卷收齊（賀禮＋燈市）時，卷末蓋一枚白狐仙題簽；活動結束後照樣看得到
const FEST_DONE = `<p class="sfest">${FOX}<span><b>時令卷成・雪夜同慶</b><small>白狐仙送來的兩件雪夜大事都已收進見聞錄</small></span></p>`;
/** 放大看一張（點任何地方關掉） */
export function seenBig(k) {
  if (!ALL.includes(k) || !load().done['ev_' + k] || document.querySelector('.modal.seenbig')) return;
  const [p] = pic(k), d = document.createElement('div'); d.className = 'modal seenbig'; d.style.zIndex = 70;
  d.innerHTML = `<figure><img src="${art(p)}" alt=""><figcaption>${esc(EVENTS[k].title)}</figcaption></figure>`; d.onclick = () => d.remove(); document.body.append(d);
}

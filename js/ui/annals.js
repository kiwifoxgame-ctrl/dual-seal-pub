// 青史錄（第 33 版）：每打完一局（教學除外），把結局、劇本、難度、季數、民心與兩個諡號記成一筆，主選單「功業錄 → 青史錄」翻看。
// 純展示，只看 view，不改規則。紀錄放 localStorage ds_annals（新的在前，最多 MAX 筆；只留在這台裝置，不隨信箱帳號備份；換帳號選「不併入」時一起清，見 account.js MINE）。
import { SCENARIOS, DIFFICULTY, ENDINGS } from '../core/data.js';
import { verdict, han, WEN, WU } from './verdict.js';
const KEY = 'ds_annals', MAX = 40, PER = 5, ROLE = { chancellor: '相國', general: '大將軍' };
const esc = s => String(s ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
const ok = r => r && typeof r === 'object' && ENDINGS[r.e] && SCENARIOS[r.sc] && Number.isFinite(r.at) && Number.isFinite(r.n);
/** 讀出紀錄（壞掉的整份或單筆都略過，不報錯） */
export const annals = () => { try { const a = JSON.parse(localStorage.getItem(KEY)); return Array.isArray(a) ? a.filter(ok).slice(0, MAX) : []; } catch { return []; } };
export const annalCount = () => annals().length;
/** 結局時記一筆；同一局（結局卡重畫、重新整理）不重複記。mode＝local／solo／net，role＝玩家的職位。回傳有沒有新增 */
export function annalMark(v, mode, role) {
  if (!v?.over || !v.stats || v.scenario === 'tutorial' || !ENDINGS[v.over.ending]) return false;
  const s = v.stats, r = verdict(v), m = Math.round(v.morale ?? v.over.morale ?? 0), n = (v.turn || 0) + 1;
  const sig = [v.scenario, v.difficulty, v.over.ending, n, m, v.suspicion | 0, s.battles | 0, s.wins | 0, s.captured | 0, s.stamps | 0].join('|'), a = annals();
  if (a.some(x => x.sig === sig)) return false;
  a.unshift({ at: Date.now(), sig, sc: v.scenario, df: v.difficulty, e: v.over.ending, n, m, cap: s.captured | 0, wen: r.wen.k, wu: r.wu.k, md: mode === 'local' || mode === 'net' ? mode : 'solo', r: role === 'general' ? 'general' : 'chancellor' });
  try { localStorage.setItem(KEY, JSON.stringify(a.slice(0, MAX))); return true; } catch { return false; }
}
let pg = 0;
export const setAnnalPage = n => { pg = Math.max(0, +n || 0); };
const glyph = (L, k) => { const x = L.find(y => y.k === k); return x ? han(x) : '？'; };
// 每一段各包一個 span：整段查字典（接在一起時英文把「單人・大將軍」拆錯）
const seg = a => a.map(t => `<span>${t}</span>`).join('・'), how = r => (r.md === 'local' ? ['同屏雙人'] : [r.md === 'net' ? '連線雙人' : '單人', ROLE[r.r] || ROLE.chancellor]);
const row = r => { const E = ENDINGS[r.e];
  return `<li class="deed on ann ${E.fail ? 'fail' : ''}"><em class="aseal" translate="no" aria-hidden="true"><i class="dseal civil">${glyph(WEN, r.wen)}</i><i class="dseal war">${glyph(WU, r.wu)}</i></em><span><b>${E.name}</b><small>${seg([SCENARIOS[r.sc].name, DIFFICULTY[r.df]?.name || DIFFICULTY.normal.name, ...how(r)])}</small><small>歷時 ${r.n} 季・民心 ${r.m}%・攻取 ${r.cap} 城</small></span><small class="dst"><span translate="no">${new Date(r.at).toLocaleDateString(document.documentElement.lang || 'zh-TW')}</span></small></li>`; };
/** 主選單「功業錄 → 青史錄」頁 */
export function annalsHTML(back) {
  const a = annals(), wins = a.filter(r => !ENDINGS[r.e].fail), pages = Math.max(1, Math.ceil(a.length / PER)); pg = Math.min(pg, pages - 1);
  const best = wins.slice().sort((x, y) => x.n - y.n)[0];
  return `<h2>青史錄</h2><p class="drank"><b>青史 ${a.length} 局</b>${a.length ? `<span>一統 ${wins.length} 局・國祚終 ${a.length - wins.length} 局</span>` : ''}<small>每打完一局（教學除外），史官記下一筆；只留在這台裝置，最多 ${MAX} 筆</small></p>
${best ? `<p class="annbest">最快一統<b>${best.n} 季</b><small>${seg([SCENARIOS[best.sc].name, DIFFICULTY[best.df]?.name || DIFFICULTY.normal.name])}</small></p>` : ''}
${a.length ? `<ul class="deeds annals">${a.slice(pg * PER, pg * PER + PER).map(row).join('')}</ul>` : '<p class="annnone">青史尚是白卷。打完一局，這裡就會記下第一筆。</p>'}
${pages > 1 ? `<div class="row annpg"><button class="slip" data-m="annpage" data-v="${pg - 1}" ${pg ? '' : 'disabled'}>上一頁</button><span>第 ${pg + 1}／${pages} 頁</span><button class="slip" data-m="annpage" data-v="${pg + 1}" ${pg < pages - 1 ? '' : 'disabled'}>下一頁</button></div>` : ''}<div class="row">${back}</div>`;
}

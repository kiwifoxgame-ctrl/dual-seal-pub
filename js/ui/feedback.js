// 意見回饋：玩家文字送到這台遊戲伺服器的 POST /feedback，由伺服器轉送吉祥物中心（用戶端不碰金鑰、不直接連中心）
import { NEWS } from './news.js';
const LANG = (() => { try { return localStorage.getItem('ds_lang') || 'zh-TW'; } catch { return 'zh-TW'; } })(), BASE = (window.DS_API || '').replace(/\/$/, ''), KINDS = { bug: '問題回報', balance: '數值平衡', ux: '操作介面', other: '其他建議' }, KEY = 'ds_fb_t';
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const platform = () => { const u = navigator.userAgent || '', b = /Edg\//.test(u) ? 'Edge' : /Firefox\//.test(u) ? 'Firefox' : /Chrome\//.test(u) ? 'Chrome' : /Safari\//.test(u) ? 'Safari' : 'other'; return `${window.Capacitor?.isNativePlatform?.() ? 'android' : 'web'} ${/Mobi|Android|iPhone|iPad/.test(u) ? '手機' : '電腦'} ${b}`; };
/** 伺服器有沒有設好轉送金鑰（GET /feedback → {on}）；沒設時不顯示「意見回饋」鈕，使用者設好 secret 後不用重新發佈就會出現 */
export let fbOn = false;
export const fbCheck = fetch(BASE + '/feedback', { cache: 'no-store' }).then(r => (r.ok ? r.json() : {})).then(j => (fbOn = !!j?.on)).catch(() => false);
const cool = () => { try { return Math.max(0, 60000 - (Date.now() - (+localStorage.getItem(KEY) || 0))); } catch { return 0; } };
export function openFeedback() {
  if (document.querySelector('#fbbox')) return;
  const d = document.createElement('div'); d.id = 'fbbox'; d.className = 'modal confirm';
  d.innerHTML = `<div class="sheet small"><h2>意見回饋</h2><div class="pick fbkind">${Object.entries(KINDS).map(([k, t], i) => `<button class="slip ${i ? '' : 'on'}" data-k="${k}">${t}</button>`).join('')}</div><textarea id="fbtext" maxlength="1000" rows="6" placeholder="請描述遇到的狀況，不要填寫個人資料（信箱、密碼等）"></textarea><small id="fbcount">0 / 1000</small><p id="fbmsg" role="status"></p><div class="row"><button class="slip main" id="fbsend">送出</button><button class="slip" id="fbcancel">取消</button></div></div>`;
  document.body.append(d);
  const $ = s => d.querySelector(s), t = $('#fbtext'), send = $('#fbsend'), msg = $('#fbmsg'); let kind = 'bug', busy = false; t.focus();
  const say = (m, bad) => { msg.textContent = m; msg.className = bad ? 'bad' : 'good'; };
  d.addEventListener('keydown', e => e.stopPropagation()); // 打字不要觸發遊戲快捷鍵
  d.querySelectorAll('[data-k]').forEach(b => b.onclick = () => { kind = b.dataset.k; d.querySelectorAll('[data-k]').forEach(x => x.classList.toggle('on', x === b)); });
  t.oninput = () => { $('#fbcount').textContent = `${t.value.length} / 1000`; };
  $('#fbcancel').onclick = () => d.remove();
  send.onclick = async () => {
    if (busy) return; const text = t.value.trim(); if (text.length < 2) return say('請至少寫兩個字', true);
    const w = cool(); if (w) return say(`請稍候 ${Math.ceil(w / 1000)} 秒再送出`, true);
    busy = true; send.disabled = true; say('');
    try {
      const r = await fetch(BASE + '/feedback', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ kind, text, version: 'v' + (NEWS[0]?.id ?? 0), platform: platform(), lang: LANG }) });
      if (r.ok) { try { localStorage.setItem(KEY, String(Date.now())); } catch { /* 無痕 */ } say('已收到，謝謝你的回饋！'); setTimeout(() => d.remove(), 1200); return; }
      say(r.status === 429 ? '今天送太多次了，明天再試' : '送出失敗，請稍後再試', true);
    } catch { say('送出失敗，請稍後再試', true); }
    busy = false; send.disabled = false;
  };
}

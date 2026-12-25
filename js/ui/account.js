// 信箱帳號＋雲端存檔（選用）。沒綁信箱就完全不連線，存檔只在這個瀏覽器。
// 綁定或登入後：三個存檔欄位、自動存檔、結局蒐集會備份到伺服器（/acct/*），別的裝置用信箱＋密碼登入就拿得到。
// 兩邊都有存檔時不是整包覆蓋，而是逐欄位留比較新的那一份，結局取聯集，功業錄逐項合併。
import { packOk, unsigned, signPack, adoptOld } from './savesig.js';
adoptOld(); // 要在第一次同步之前
import { mergeDeeds, deedsRev } from './deedstore.js';
import { LANG } from './i18n.js'; // 驗證信跟介面語言（伺服器認得 zh-CN／en／ja，其餘當繁中；反饋 #76）
const BASE = (window.DS_API || '').replace(/\/$/, ''), KEY = 'ds_acct', SLOTS = ['ds_save1', 'ds_save2', 'ds_save3', 'ds_auto'];
const get = k => { try { return JSON.parse(localStorage.getItem(k)); } catch { return null; } }, set = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); return true; } catch { return false; } };
const ERR = {
  bad_email: '信箱格式不正確', bad_password: '密碼需要 8～72 個字元', email_taken: '這個信箱已經綁定過，請改用「登入」', already_bound: '已經綁定信箱了',
  too_soon: '剛寄過驗證碼，請稍等一分鐘再試', rate_limited: '嘗試太多次，請稍後再試', mail_off: '信箱功能尚未開放', mail_busy: '今天的寄信量已滿，請明天再試',
  mail_failed: '驗證信寄送失敗，請確認信箱後再試', bad_code: '驗證碼不正確', code_not_found: '驗證碼已過期，請重新寄送', bad_login: '信箱或密碼不正確',
  banned: '這個帳號已被停用', offline: '無法連上伺服器', save_too_large: '存檔太大，無法備份', signed_out: '登入已失效，請重新登入',
};
export const errText = e => ERR[e?.message] || `發生錯誤（${e?.message || e}）`;
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
export const check = {
  email: v => { v = String(v || '').trim(); if (!EMAIL.test(v)) throw new Error('bad_email'); return v; },
  pw: v => { v = String(v || ''); if (v.length < 8 || v.length > 72) throw new Error('bad_password'); return v; },
  code: v => { v = String(v || '').replace(/\D/g, ''); if (v.length !== 6) throw new Error('bad_code'); return v; },
};

async function call(method, path, body, token, ms = 10000) {
  const ac = new AbortController(), tm = setTimeout(() => ac.abort(), ms);
  try {
    const r = await fetch(BASE + path, { method, signal: ac.signal, headers: { 'content-type': 'application/json', ...(token ? { authorization: 'Bearer ' + token } : {}) }, body: body === undefined ? undefined : JSON.stringify(body) });
    return { status: r.status, body: await r.json().catch(() => null) };
  } catch { throw new Error('offline'); } finally { clearTimeout(tm); }
}
const ok = r => { if (r.status === 200) return r.body; throw new Error(r.body?.error || String(r.status)); };

/** 本機要備份的東西 */
function snapshot() { const o = { v: 1, slots: {}, ends: get('ds_ends') || [], autoGone: get('ds_auto_gone') || 0, deeds: mergeDeeds(get('ds_deeds'), null) }; for (const k of SLOTS) { const p = get(k); o.slots[k] = packOk(p) && !p.local ? p : null; } return o; } // 內容被改過的、從舊匯出檔讀進來的（local）不上傳
/** 逐欄位留新的；自動存檔若在更晚的時間被結局清掉就不復活。回傳合併結果 */
export function merge(a, b) {
  const o = { v: 1, slots: {}, ends: [...new Set([...(a?.ends || []), ...(b?.ends || [])])].sort(), autoGone: Math.max(a?.autoGone || 0, b?.autoGone || 0), deeds: mergeDeeds(a?.deeds, b?.deeds) };
  for (const k of SLOTS) { const x = a?.slots?.[k], y = b?.slots?.[k]; o.slots[k] = !x ? y || null : !y ? x : (y.at || 0) > (x.at || 0) ? y : x; }
  if (o.slots.ds_auto && (o.slots.ds_auto.at || 0) <= o.autoGone) o.slots.ds_auto = null;
  return o;
}
function apply(o) { for (const k of SLOTS) { { const p = get(k); if (p?.local && packOk(p) && !(p.local === 2 && (o.slots[k]?.at || 0) >= (p.at || 0))) continue; } if (o.slots[k]) set(k, o.slots[k]); else if (packOk(get(k)) || !get(k)) localStorage.removeItem(k); } set('ds_ends', o.ends); set('ds_deeds', o.deeds); deedsRev.n++; if (o.autoGone) set('ds_auto_gone', o.autoGone); }
const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
// 這台裝置上的存檔／功業錄／結局是哪個帳號同步過的（反饋 #162）：登出後資料留在瀏覽器，換另一個帳號登入時先問要不要併入，不再默默合併
const OWNER = 'ds_owner', MINE = [...SLOTS, 'ds_ends', 'ds_deeds', 'ds_auto_gone', 'ds_annals', 'ds_annbest'], low = e => String(e || '').trim().toLowerCase();
const hasLocal = () => SLOTS.some(k => get(k)) || (get('ds_ends') || []).length > 0 || Object.keys(get('ds_deeds')?.done || {}).length > 0;
export const maskEmail = e => String(e || '').replace(/^(.)[^@]*(@.*)$/, '$1***$2');

export const cloud = {
  st: get(KEY) || {}, status: '', lastSync: 0, busy: null, again: false, timer: 0, onChange: null,
  get email() { return this.st.email || ''; },
  get signedIn() { return !!(this.st.token && this.st.email); },
  /** 試玩白名單帳號（伺服器 TRIAL_FULL）：網頁試玩不受試玩內容上限。登出就清掉 */
  get full() { return this.signedIn && !!this.st.full; },
  keep() { set(KEY, this.st); },
  /** 裝置上留著別的帳號的資料：問玩家要不要併入（onForeign 回 true＝併入）；不併入就清掉本機這幾項，改用新帳號的雲端資料。回傳有沒有清 */
  async foreign(email) { const o = get(OWNER); this.dropped = false; if (!o || typeof o !== 'string' || o === low(email) || !hasLocal()) return false; if (await (this.onForeign ? this.onForeign(maskEmail(o)) : true)) return false; for (const k of MINE) localStorage.removeItem(k); deedsRev.n++; return (this.dropped = true); },
  /** 伺服器有沒有開信箱功能 */
  async available() { try { const r = await call('GET', '/acct/ping'); return r.status === 200 && !!r.body?.mail; } catch { return false; } },
  /** 存檔有變：幾秒後備份（合併連續存檔） */
  touch() { if (!this.signedIn) return; clearTimeout(this.timer); this.timer = setTimeout(() => this.sync(), 4000); },
  /** 同步一次：抓雲端 → 和本機合併 → 本機有新東西就傳上去。回傳本機有沒有被改到 */
  sync() {
    if (!this.signedIn) return Promise.resolve(false);
    if (this.busy) { this.again = true; return this.busy; }
    this.busy = (async () => {
      let changed = false;
      do {
        this.again = false; this.status = 'syncing';
        try { changed = await this.once() || changed; this.status = 'ok'; this.lastSync = Date.now(); }
        catch (e) { this.status = e.message === 'offline' ? 'offline' : e.message === 'signed_out' ? '' : 'error'; this.lastError = e.message; }
      } while (this.again && this.signedIn);
      if (this.perksChanged) { this.perksChanged = false; changed = true; }
      this.busy = null; if (changed) this.onChange?.();
      return changed;
    })();
    return this.busy;
  },
  async once() {
    for (let i = 0; i < 4; i++) {
      const r = await call('GET', '/acct/save', undefined, this.st.token);
      if (r.status === 401) { this.st = {}; this.keep(); throw new Error('signed_out'); }   // 在別處改了密碼：這台登出，存檔留著
      const srv = ok(r); if (this.st.email) set(OWNER, low(this.st.email)); for (const k of SLOTS) if (unsigned(srv.data?.slots?.[k])) signPack(srv.data.slots[k]); // 第 11 版以前備份的存檔沒有檢查碼
      const full = !!srv.perks?.full;
      if (!!this.st.full !== full) { this.st.full = full; this.keep(); this.perksChanged = true; }
      const mine = snapshot(), all = merge(mine, srv.data), changed = !same(all, mine);
      if (changed) apply(all);
      if (srv.data && same(all, merge(srv.data, null))) return changed;
      const p = await call('PUT', '/acct/save', { baseRev: srv.rev, data: all }, this.st.token);
      if (p.status === 409) continue;
      ok(p); return changed;
    }
    throw new Error('conflict');
  },
  /** 綁定第一步：寄驗證碼（還沒有伺服器上的玩家就先建一個） */
  async bindRequest(email, password) {
    for (let i = 0; ; i++) {
      if (!this.st.token) { const g = ok(await call('POST', '/acct/guest', {})); this.st = { playerId: g.playerId, token: g.token }; this.keep(); }
      const r = await call('POST', '/acct/bind/request', { email, password, lang: LANG }, this.st.token);
      if (r.status === 401 && !i) { this.st = {}; this.keep(); continue; }
      return ok(r);
    }
  },
  async bindConfirm(code) { const b = ok(await call('POST', '/acct/bind/confirm', { code }, this.st.token)); await this.foreign(b.email); this.st.email = b.email; this.keep(); await this.sync(); return b.email; },
  async adopt(b) { await this.foreign(b.email); this.st = { playerId: b.playerId, token: b.token, email: b.email }; this.keep(); await this.sync(); if (this.status !== 'ok') throw new Error(this.lastError || 'offline'); },
  async login(email, password) { await this.adopt(ok(await call('POST', '/acct/login', { email, password }))); },
  async resetRequest(email) { ok(await call('POST', '/acct/reset/request', { email, lang: LANG })); },
  async resetConfirm(email, code, password) { await this.adopt(ok(await call('POST', '/acct/reset/confirm', { email, code, password }))); },
  async changePassword(old, password) { ok(await call('POST', '/acct/password', { old, password }, this.st.token)); },
  /** 登出這台：先備份，存檔留在這個瀏覽器 */
  async logout() { if (this.signedIn) { await this.sync(); try { await call('POST', '/acct/logout', {}, this.st.token); } catch { /* 離線也照樣登出 */ } } this.st = {}; this.keep(); this.status = ''; },
  statusText() {
    if (!this.signedIn) return '';
    const t = this.lastSync ? new Date(this.lastSync).toLocaleTimeString('zh-TW', { hour: '2-digit', minute: '2-digit', hour12: false }) : '';
    return this.status === 'syncing' ? '備份中…' : this.status === 'offline' ? '離線（連線後自動備份）' : this.status === 'error' ? `備份失敗（${ERR[this.lastError] || this.lastError}）` : t ? `已備份 ${t}` : '待備份';
  },
};

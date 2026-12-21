// 存檔檢查碼：存檔、匯出檔寫入時算一個檢查碼，讀取與備份前比對，內容被手動改過（例如用開發工具改金、糧）就不載入、不上傳。
// 限制：這是純前端的單機存檔，檢查碼的算法就在這份檔案裡，只能擋隨手修改，擋不住讀過程式碼的人；連線對局的狀態在伺服器，不靠這個。
// 沒有檢查碼的舊存檔（2026-12-21 第 11 版以前）：由 adoptOld() 補上檢查碼並標成 local：照樣能玩，但不備份到雲端（反饋 #42：「補過了」的記號玩家刪得掉，所以就算重補一次，也不能變成可以上傳的正常存檔）。記號之後才出現的無碼存檔一律不收（#38）。local: 2 = 補碼的舊存檔，雲端有同時間或更新的版本時由雲端那份取代（account.js 的 apply）；local: 1 = 匯出檔讀進來的，雲端不蓋。
// 雲端上的舊存檔在下載時補（account.js）。舊的匯出檔仍可從檔案讀取，同樣標成 local。
function hash(t) { // cyrb53（公有領域）
  let a = 0xdeadbeef ^ 0x5e41, b = 0x41c6ce57 ^ 0x5e41;
  for (let i = 0; i < t.length; i++) { const c = t.charCodeAt(i); a = Math.imul(a ^ c, 2654435761); b = Math.imul(b ^ c, 1597334677); }
  a = Math.imul(a ^ (a >>> 16), 2246822507) ^ Math.imul(b ^ (b >>> 13), 3266489909); b = Math.imul(b ^ (b >>> 16), 2246822507) ^ Math.imul(a ^ (a >>> 13), 3266489909);
  return (4294967296 * (2097151 & b) + (a >>> 0)).toString(36);
}
const body = p => ['ds1', p.at, p.mode, p.role, JSON.stringify(p.ai ?? null), JSON.stringify(p.state), ...(p.local ? ['local'] : [])].join('|');
/** 蓋上檢查碼（回傳同一個物件） */
export function signPack(p) { p.sig = hash(body(p)); return p; }
/** 存檔有沒有被改過：true = 可以用。沒有檢查碼的不算 */
export const packOk = p => !!p && typeof p === 'object' && typeof p.sig === 'string' && p.sig === hash(body(p));
/** 是不是沒有檢查碼的舊格式（只有「從檔案讀取」會放行，並標成 local） */
export const unsigned = p => !!p && typeof p === 'object' && p.sig === undefined;
/** 舊存檔補檢查碼（標 local），每個瀏覽器只做一次；記號被刪掉而重做也只會得到 local 存檔 */
export function adoptOld(st = localStorage) {
  try {
    if (st.getItem('ds_sigv')) return; st.setItem('ds_sigv', '1'); if (+st.getItem('ds_news') >= 13) return;
    for (const k of ['ds_save1', 'ds_save2', 'ds_save3', 'ds_auto']) { let p = null; try { p = JSON.parse(st.getItem(k)); } catch { continue; } if (unsigned(p) && p.state) st.setItem(k, JSON.stringify(signPack({ ...p, local: 2 }))); }
  } catch { /* 無痕模式 */ }
}

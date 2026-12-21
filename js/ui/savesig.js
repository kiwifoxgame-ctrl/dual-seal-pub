// 存檔檢查碼：存檔、匯出檔寫入時算一個檢查碼，讀取與備份前比對，內容被手動改過（例如用開發工具改金、糧）就不載入、不上傳。
// 限制：這是純前端的單機存檔，檢查碼的算法就在這份檔案裡，只能擋隨手修改，擋不住讀過程式碼的人；連線對局的狀態在伺服器，不靠這個。
// 這個功能上線前的舊存檔沒有檢查碼：存檔時間早於 UNSIGNED_UNTIL 的照常讀取（還開著舊版網頁的玩家也留了緩衝）。
export const UNSIGNED_UNTIL = Date.UTC(2027, 1, 1);
function hash(t) { // cyrb53（公有領域）
  let a = 0xdeadbeef ^ 0x5e41, b = 0x41c6ce57 ^ 0x5e41;
  for (let i = 0; i < t.length; i++) { const c = t.charCodeAt(i); a = Math.imul(a ^ c, 2654435761); b = Math.imul(b ^ c, 1597334677); }
  a = Math.imul(a ^ (a >>> 16), 2246822507) ^ Math.imul(b ^ (b >>> 13), 3266489909); b = Math.imul(b ^ (b >>> 16), 2246822507) ^ Math.imul(a ^ (a >>> 13), 3266489909);
  return (4294967296 * (2097151 & b) + (a >>> 0)).toString(36);
}
const body = p => ['ds1', p.at, p.mode, p.role, JSON.stringify(p.ai ?? null), JSON.stringify(p.state)].join('|');
/** 蓋上檢查碼（回傳同一個物件） */
export function signPack(p) { p.sig = hash(body(p)); return p; }
/** 存檔有沒有被改過：true = 可以用 */
export function packOk(p) { if (!p || typeof p !== 'object') return false; return p.sig === undefined ? !((p.at || 0) >= UNSIGNED_UNTIL) : p.sig === hash(body(p)); }

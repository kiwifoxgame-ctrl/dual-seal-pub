// 功業錄紀錄的整理與合併（account.js 與 deeds.js 共用；鍵排序固定，方便比對有沒有變）
const nums = (o, f) => { const r = {}; for (const k of Object.keys(o && typeof o === 'object' ? o : {}).sort()) if (Number.isFinite(o[k]) && o[k] > 0) r[k] = f ? f(k, o[k]) : o[k]; return r; };
/** ds_deeds 被整份換掉（雲端同步、換帳號不併入）時 +1：見聞錄的記憶體快取靠它知道要重讀（反饋 #170） */
export const deedsRev = { n: 0 };
/** 兩份紀錄合併：達成取較早的時間，進度取較高的；達成的不留進度 */
export function mergeDeeds(a, b) {
  const A = nums(a?.done), B = nums(b?.done), done = nums({ ...A, ...B }, k => Math.min(A[k] ?? Infinity, B[k] ?? Infinity)), P = nums(a?.best), Q = nums(b?.best), best = nums({ ...P, ...Q }, k => Math.max(P[k] || 0, Q[k] || 0));
  for (const k in done) delete best[k]; return { done, best };
}

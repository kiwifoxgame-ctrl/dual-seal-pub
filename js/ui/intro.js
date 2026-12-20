// 開場動畫（前情提要）：第一次來的玩家按下教學／單人／同屏／連線時，全螢幕播一次。影片在 public/intro/，
// 製作工具在 C:\ClaudeWorkSpace\StoryVideo。可以跳過；載不到、播不了、12 秒內沒開始就直接繼續，不會卡住。
// 看過記在 localStorage ds_intro。自動化測試（navigator.webdriver）預設不播，要測時設 localStorage ds_pop = '1'。
import { hush } from './audio.js';
import { LANGS } from './i18n.js';
const KEY = 'ds_intro';
/** 這次點按要不要先播開場：還沒看過、這個瀏覽器沒有任何進度、不是受邀進房間 */
export function introDue(hasProgress) {
  try { if (localStorage.getItem(KEY) || hasProgress || new URLSearchParams(location.search).get('room')) return false; if (navigator.webdriver && localStorage.getItem('ds_pop') !== '1') return false; } catch { return false; }
  return true;
}
/** 播開場動畫，結束（看完、跳過、播不了）後呼叫 done。要在點按事件裡呼叫，瀏覽器才肯出聲；被擋下時先靜音播。 */
const TEXT = { 'zh-TW': ['跳過', '點一下開啟聲音', '載入中…'], 'zh-CN': ['跳过', '点一下开启声音', '载入中…'], ja: ['スキップ', 'タップで音声オン', '読み込み中…'], en: ['Skip', 'Tap for sound', 'Loading...'] };
/** 看哪個語言版本：localStorage ds_lang（遊戲語言設定）優先；沒設時看瀏覽器語言，但只選遊戲介面已有的語言（i18n.js 的 LANGS），
 *  否則用繁中——避免介面是中文、開場卻是英文（2026-12-20 反饋 #6／#8）。English／日本語介面做好、加進 LANGS 後自動會選到。 */
export function introLang() {
  let l = 'zh-TW'; try { const p = localStorage.getItem('ds_lang'); if (TEXT[p]) return p; l = String(navigator.languages?.[0] || navigator.language || l).toLowerCase(); } catch { /* 用預設 */ }
  const c = l.startsWith('zh') ? (/cn|sg|my|hans/.test(l) ? 'zh-CN' : 'zh-TW') : l.startsWith('ja') ? 'ja' : 'en';
  return LANGS[c] ? c : 'zh-TW';
}
export function playIntro(done, lang = introLang()) {
  const src = `intro/${lang}.mp4`, [tSkip, tSound, tLoad] = TEXT[lang];
  const el = (tag, css, text = '') => { const e = document.createElement(tag); e.style.cssText = css; if (text) e.textContent = text; return e; };
  const wrap = el('div', 'position:fixed;inset:0;z-index:90;background:#000;opacity:0;transition:opacity .3s');
  const video = el('video', 'position:absolute;inset:0;width:100%;height:100%;object-fit:contain;background:#000');
  const PILL = 'position:absolute;padding:.55em 1.1em;border-radius:2em;border:1px solid #fff8;background:#1a1410aa;color:#fff;font:min(2.2vw,3.2vh)/1 var(--kai,serif);';
  const skip = el('button', PILL + 'right:3vw;top:3vh;cursor:pointer', tSkip + ' ▸▸'), hint = el('div', PILL + 'left:50%;top:50%;transform:translate(-50%,-50%);border:none;background:none;opacity:.8;pointer-events:none', tLoad);
  const sound = el('button', PILL + 'left:50%;bottom:6vh;transform:translateX(-50%);cursor:pointer;display:none', '🔈 ' + tSound);
  video.setAttribute('playsinline', ''); video.preload = 'auto'; video.src = src; wrap.append(video, hint, sound, skip); document.body.append(wrap); requestAnimationFrame(() => (wrap.style.opacity = '1'));
  let over = false, shown = false; hush(true);
  const finish = () => {
    if (over) return; over = true; clearTimeout(giveUp); window.__intro = null; hush(false); try { video.pause(); } catch { /* 還沒載到 */ }
    if (shown) try { localStorage.setItem(KEY, '1'); } catch { /* 無痕模式 */ }
    wrap.style.opacity = '0'; wrap.style.pointerEvents = 'none'; setTimeout(() => { video.removeAttribute('src'); try { video.load(); } catch { /* 釋放下載 */ } wrap.remove(); }, 320); done(shown);
  };
  const giveUp = setTimeout(() => { if (!shown) finish(); }, 12000), unmute = () => { video.muted = false; sound.style.display = 'none'; };
  video.addEventListener('playing', () => { shown = true; hint.style.display = 'none'; }); video.addEventListener('ended', finish); video.addEventListener('error', finish);
  video.addEventListener('click', () => video.muted && unmute()); sound.addEventListener('click', e => { e.stopPropagation(); unmute(); }); skip.addEventListener('click', e => { e.stopPropagation(); finish(); });
  window.__intro = { skip: finish, video };
  video.play()?.catch(() => { if (over) return; video.muted = true; sound.style.display = ''; video.play()?.catch(finish); });
}

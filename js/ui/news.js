// 更新公告：每次發佈在 NEWS 最前面加一筆（id 比上一筆大 1）。玩家更新後第一次開主選單會彈出來，主選單的「更新公告」可以再看。
// 看過的最大 id 存 localStorage 的 ds_news；全新玩家（沒有任何 ds_ 資料）不補看舊公告。
export const NEWS = [
  { id: 12, date: '2026-12-21', title: '功業錄、國都的聖誕樹', items: [
    '新增「功業錄」（主選單）：20 件功業分共治、內政、征伐、天下四卷，跨局累積，附單局最佳進度；達成越多，名銜越高，從「初入朝堂」一路到「千古流芳」',
    '同屏、單人、連線雙人都會記錄（教學除外）；遊戲中達成會跳出提示，結局畫面列出本局新得的功業',
    '已看過的結局會直接算進「青史四卷」；綁定信箱的玩家，功業錄會跟存檔一起備份',
    '聖誕活動（到 12/26 為止）：地圖上的國都旁立起聖誕樹，樹下放著禮物；收下雪夜狐仙的賀禮，可得時令限定功業「雪夜同慶」',
  ] },
  { id: 11, date: '2026-12-21', title: '新玩法「大工」、英文介面更好讀', items: [
    '新玩法「大工」：雙璽合印，興建千里漕渠、萬里長垣、靖國太學、九霄祭天台，一局至多兩座，各有長久的加成（相國在「國政」、大將軍在「軍令」分頁）',
    '開工後相國撥錢糧、大將軍發軍助役；同一季兩人都出力，進度加倍，猜忌也會降低。AI 搭檔也會提案與出力',
    '英文介面的金、糧改成完整的字，花費的大小寫統一',
    '城池表的「亂、匪、附、圍」標記在表格下方附上說明，滑鼠移上去也看得到',
    '存檔加上檢查碼：內容被手動改過的存檔不能載入，也不會備份到雲端；原本的舊存檔照常可用',
  ] },
  { id: 10, date: '2026-12-21', title: '英日文版面修正', items: [
    '英文與日文介面在寬螢幕、大字級時的版面修正：右側分頁不再擠在一起或被切掉，頂端的人口不再壓到民心，城池表的欄名不在字中間斷行',
    '城池表的人口欄標上單位（萬）',
    '聖誕賀禮改為只在活動期間（12/20–12/26）開新局時送出',
  ] },
  { id: 9, date: '2026-12-21', title: 'English／日本語上線', items: [
    '新增 English 與日本語介面：主選單最下方「語言」可切換，事件、戰報、提案、教學與更新公告都一起翻譯；瀏覽器是英文或日文時會自動選用',
    '連線雙人時兩位玩家可以各用各的語言（例如一人中文、一人英文）',
    '聖誕活動「雪夜賀歲」也有英文與日文版，活動到 12/26 為止',
    '修正：「重金禮聘」「敵糧所在」「敵國求和」「密報：敵使夜訪」事件的敵國名稱顯示錯誤',
  ] },
  { id: 8, date: '2026-12-20', title: '雪落戰場、修正數項問題', items: [
    '聖誕活動期間（12/20–12/26），親征的戰場也積了雪：地上片片白雪、城牆頂覆雪，城門掛起紅燈籠',
    '施政中重新整理或關掉頁面，再按「繼續」會回到剛才做到的地方，不再退回該季朝議',
    '手機等窄螢幕上，上方金、糧、人口等數字不再被切掉，放大字級時會自動換行',
    '手機上親征時，相國與將軍的指揮面板不再互相遮住',
    '開場動畫的「跳過」按鈕改成跟遊戲語言一致',
    '瀏覽器裡的音量設定損壞時，遊戲照常開啟、改用預設音量',
  ] },
  { id: 7, date: '2026-12-20', title: '聖誕活動「雪夜賀歲」', items: [
    '聖誕限定活動（12/20–12/26，免費）：主選單換上雪景與紅燈籠，畫面飄起雪來',
    '活動期間開新局，第二季會有戴紅帽的白狐仙送來賀禮：分贈百姓（各城溫飽 +6、歸心 +5），或收入國庫（金 +40、糧 +30），兩位重臣商量著選',
    '地圖上的城池屋頂積了雪，國都掛起兩盞紅燈籠',
    '同屏、單人、連線雙人都有（教學除外）；12/27 起自動恢復原樣',
  ] },
  { id: 6, date: '2026-12-20', title: '简体中文上線、開場動畫四種語言', items: [
    '新增简体中文：主選單最下方「語言」可切換繁體中文／简体中文，遊戲內的事件、戰報、提案也一起換；簡體中文地區的瀏覽器會自動用简体',
    '連線雙人時兩位玩家可以各用各的語言',
    '開場動畫新增简体中文、日文、英文版，依語言設定（或瀏覽器語言）播放，跳過按鈕也跟著換；English 與日本語介面之後陸續推出',
  ] },
  { id: 5, date: '2026-12-19', title: '群英來投、山河入畫', items: [
    '新玩法「群英」：八位名士名將會陸續遊歷到都城，相國延攬文臣、大將軍延攬武將，各至多兩位在任，各有獨門加成',
    '城池面板依地形換上場景畫（平原、山地、水域、沙漠，冬天有雪景），親征的戰場遠景也跟著地形變',
    '新畫的人物與場景線條更細、畫面更大；點群英頭像可以看大圖',
    '金、糧、民心、威望、猜忌有增減時，數字旁會跳出變化量',
    '還沒綁信箱時主選單會提醒；選單每一頁都剛好一頁，不用捲動',
    '新增開場動畫：第一次來的玩家開始遊戲前會看到一段前情提要（華語旁白），交代靖國與兩枚玉璽的由來，可以跳過；圖片也改用更省流量的格式',
  ] },
  { id: 4, date: '2026-12-19', title: '信箱帳號：存檔自動備份，換裝置也能繼續', items: [
    '主選單新增「信箱帳號」：綁定信箱與密碼後，三個存檔欄位、自動存檔與結局蒐集會自動備份',
    '在別的電腦或手機登入同一個信箱，存檔會自動合併：同一個欄位留比較新的那一份',
    '忘記密碼可用信箱收驗證碼重設；不綁定也能照常遊玩',
  ] },
  { id: 3, date: '2026-12-18', title: '自選國都位置，特大字更好讀', items: [
    '開局可選國都位置：從劇本內任一國的疆域起家，選單會標示各位置的難易',
    '特大字時面板、對話框與地圖城名一起放大，不再擠成一團',
    '修正：有人離席時連線伺服器可能整個當掉',
  ] },
  { id: 2, date: '2026-12-18', title: '家族、更大的地圖、更大的字', items: [
    '家族：相國與大將軍可各自成婚，伴侶帶來加成；子嗣成年後可監管一城，兩家還能聯姻',
    '新劇本「大局・萬里山河」：地圖向東、向南擴張，新增玄、翎、汐三國，共 10 國 60 城',
    '介面文字放大；主選單與遊戲內選單可調整字級（標準／大／特大）',
  ] },
  { id: 1, date: '2026-12-18', title: '連線更穩，也能區網對戰', items: [
    '新增「更新公告」：更新後第一次開啟會顯示，主選單可以再看',
    '弱連線模式：網路不穩時指令會排隊重送，遊戲照常進行',
    '伺服器重啟後自動續局：同房號、同席位、同進度',
    '區網對戰：同一個 Wi-Fi 下不經線上伺服器也能連線雙人',
  ] },
];
const KEY = 'ds_news', latest = () => NEWS[0].id;
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
const read = () => { try { return localStorage.getItem(KEY); } catch { return String(latest()); } };
const mark = () => { try { localStorage.setItem(KEY, String(latest())); } catch { /* 無痕模式存不了：下次再彈一次無妨 */ } };

/** 還沒看過的公告有幾筆。seen：ds_news 存的值（null = 沒存過，當成都沒看過） */
export function newsUnseen(seen) { const n = Math.floor(Number(seen)), last = seen !== null && n >= 0 ? n : 0; return NEWS.filter(e => e.id > last).length; }

/** 打開公告（最新的在最上面），同時記成看過 */
export function showNews() {
  if (document.querySelector('.modal.news')) return;
  const fresh = newsUnseen(read()); mark();
  const d = document.createElement('div'); d.className = 'modal news'; d.style.zIndex = 75;
  d.innerHTML = `<div class="sheet small" style="max-height:92vh"><h2 style="text-align:center">更新公告</h2><div style="overflow:auto;min-height:0;display:flex;flex-direction:column;gap:14px">${NEWS.map(e => `<section><h3 style="margin:0 0 4px;font-size:18px"><small style="font:13px var(--sans);color:var(--dim);margin-right:8px">${esc(e.date)}</small>${esc(e.title)}${e.id > latest() - fresh ? ' <small style="font:700 12px var(--sans);color:#fff;background:var(--wu);border-radius:3px;padding:1px 6px;vertical-align:middle">新</small>' : ''}</h3><ul style="margin:0;padding-left:1.3em;line-height:1.7">${e.items.map(t => `<li>${esc(t)}</li>`).join('')}</ul></section>`).join('')}</div><button class="slip main">知道了</button></div>`;
  d.addEventListener('click', e => { if (e.target === d || e.target.closest('button')) d.remove(); });
  document.body.append(d); d.querySelector('button').focus();
}

/** 開頁時呼叫一次：老玩家有沒看過的公告就彈；全新玩家直接記成看過。quiet（受邀直接進房間）時先不彈，留到下次 */
export function newsBoot(quiet) {
  let old = false; try { for (let i = 0; i < localStorage.length; i++) if (/^ds_/.test(localStorage.key(i)) && localStorage.key(i) !== KEY) old = true; } catch { return; }
  if (read() === null && !old) return mark();
  if (!quiet && newsUnseen(read()) > 0) showNews();
}

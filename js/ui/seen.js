// 見聞錄：朝堂上遇過的事件，收成一冊插圖圖鑑。只看畫面資料（view.events），不改規則、沒有數值獎勵；教學、同屏、單人、連線都算。
// 紀錄借放在 ds_deeds.done 的 'ev_<事件鍵>'（第一次遇到的時間），所以綁了信箱會跟功業錄一起合併備份；功業件數只數 MAIN，不受影響。
import { EVENTS } from '../core/events.js';
import { esc, art, EVPIC } from './pane.js';
import { mergeDeeds, deedsRev } from './deedstore.js';
import { FOX } from './xmas.js';
export const SEEN = {
  sky: ['天時', ['drought', 'flood', 'locust', 'harvest', 'plague', 'comet', 'blizzard']],
  folk: ['民情', ['refugees', 'petition', 'merchants', 'rhyme', 'deserters', 'exam', 'salt']],
  court: ['朝堂', ['heir', 'talent', 'peace', 'slander', 'traitor', 'debate', 'poach', 'recommend', 'hunt']],
  secret: ['密報', ['spy', 'embezzle', 'bribe', 'mutiny', 'granary']],
  fest: ['時令', ['xmas', 'xlantern']],
};
// 第 28 版：史官按語。每件事一段典故，點圖放大時寫在圖下；只是文字，不影響規則。
export const NOTES = {
  drought: '靖國舊制，立春後四十日不雨，君臣減膳、開渠祈雨。老農說：旱不怕，怕的是渠裡沒有水、倉裡沒有糧。',
  flood: '大河三十年一改道，沿岸城池皆築雙堤。堤上植柳，柳根固土；柳枯之年，河官最是睡不安穩。',
  locust: '蝗起於旱後荒灘。古法掘溝火焚，一夜可盡十里；也有人說，蝗蟲所過而秋毫無犯的地方，必有賢吏。',
  harvest: '豐年穀賤，農家反而發愁。先王設倉平糴，取有餘補不足，「五穀豐登」四個字才算真是喜事。',
  plague: '時疫多起於兵後與水後。醫官分發湯藥，閉坊十日；坊門上貼的那張黃紙，百姓叫它「平安帖」。',
  blizzard: '北地有句老話：雪厚三尺，炭貴如金。雪災裡凍死的人，向來比餓死的多；官倉門前那一筐炭，百姓記得比一石米還久。',
  salt: '鹽是百姓一日也少不得的東西，所以歷代都拿它生錢。鹽引一紙，換來的是眼前的銀子，押出去的是往後每一戶灶上的鹹淡。',
  hunt: '天子秋狩，名為圍獵，實為閱兵。幼主第一次挽弓，箭落在十步之外，三軍卻齊聲喝采——喝的不是那一箭。',
  comet: '欽天監歷代記下的彗星有二十七次，應驗的不過三次。只是天象一出，人心先動，動的從來不是星。',
  refugees: '流民所至，可為患，也可為兵為農。開城那一日，史官只記人數；多年後回頭看，記下的其實是國運。',
  petition: '新附之城，最怕朝令夕改。請願書上按滿了紅手印，一個手印是一戶人家，求的不過是一季安穩。',
  merchants: '胡商自西域而來，駝鈴響過三關。帶來的是香料、琉璃與良馬，帶走的是絲帛，還有各國的虛實。',
  rhyme: '童謠無主，卻最難禁。孩子唱的是他們聽來的，大人聽的是自己心裡想的；君臣相疑時，一句就夠。',
  deserters: '逃卒多是餓出來的，不是嚇出來的。老將軍說：管住糧車，比管住軍法有用。',
  exam: '開科之日，寒門子弟負笈入京，客棧的燈徹夜不滅。考的是文章，朝廷要量的是天下人的心向著誰。',
  heir: '幼主每旬問政一次，問的話常讓二位答不上來。太傅說，童言無忌，正好拿來照一照大人的私心。',
  talent: '良禽擇木而棲。名將來投，看的不是俸祿多寡，是這個國家的相與將，肯不肯坐在同一張案前。',
  peace: '求和的國書措辭愈是謙卑，背後的算盤愈響。和與不和，往往不在國書上，在兩顆印之間。',
  slander: '讒言入耳，像墨落在清水裡。先王在殿柱上刻了八個字：「聞言先疑，疑而後察。」',
  traitor: '奸臣未必面目可憎，多半能言善道、事事稱旨。察奸之法只有一條：看他讓誰和誰說不上話。',
  debate: '群英廷辯，自辰時爭到午時，連茶都涼了三回。吵得最兇的兩位，散朝後常在同一家酒肆對飲。',
  poach: '列國以重金挖角，是亂世常事。留得住人的不只是金子，還有一句：「此事非卿不可。」',
  recommend: '名士薦賢，以自己的名聲作保。所以薦書極短，往往只有一行：「此人勝我。」',
  spy: '密報用蠟丸封緘，只呈一人。看過之後告不告訴另一位，是比密報本身更重的一件事。',
  embezzle: '倉吏虧空，帳面上向來滴水不漏。老吏有句話：要查倉，先別看帳，去看倉門口的雀鳥肥不肥。',
  bribe: '敵使夜訪，不走正門。他帶來的禮單會寫兩份：一份給收禮的人，一份留著日後給你的搭檔看。',
  mutiny: '軍中有怨言，先在伙房傳開。會帶兵的人每月總有幾天與士卒同鍋吃飯，聽的就是這些。',
  granary: '兵法云：「智將務食於敵。」知道敵糧所在，勝算已得一半；另一半，要看兩顆印蓋得夠不夠快。',
  xmas: '白狐仙自極北雪山而來，一年只在雪夜佳節下山一回。牠送禮不問國力強弱，只看兩顆印是否同心。',
  xlantern: '雪夜燈市，萬家各掛一燈。相傳白狐仙會混在人群裡看燈，哪座城的燈最齊，來年就多照看那座城一分。',
};
const ALL = Object.values(SEEN).flatMap(g => g[1]), KEY = 'ds_deeds';
export const SEEN_TOTAL = ALL.length;
const pic = k => (k === 'xmas' ? ['xmas_fox', 28] : ['ev_' + k, EVPIC[k] ?? 50]); // 賀禮沒有橫幅圖，用朝堂卡上的紅帽白狐
const load = () => { try { return mergeDeeds(JSON.parse(localStorage.getItem(KEY)), null); } catch { return mergeDeeds(null, null); } };
const got = (o = load()) => ALL.filter(k => o.done['ev_' + k]);
export const seenCount = () => got().length;
let known = null, rev = -1; // 記憶體快取：每幀都會呼叫，沒有新事件就不碰 localStorage；紀錄被整份換掉（deedsRev）就重讀（反饋 #170）
/** 畫面上出現的事件記進見聞錄；有新收錄時通知雲端備份 */
export function markSeen(v, touch) {
  if (!v?.events?.length) return; if (rev !== deedsRev.n) { rev = deedsRev.n; known = null; } known ??= new Set(got());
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
  return `<h2>見聞錄</h2><p class="drank"><b>見聞 ${n}／${SEEN_TOTAL}</b><small>朝堂上遇過的大事都收在這裡，點圖可放大並讀史官按語</small></p>
<div class="seg dtabs">${Object.entries(SEEN).map(([g, [t, l]]) => `<button class="slip ${g === tab ? 'on' : ''}" data-m="seentab" data-v="${g}">${t}<small>${l.filter(k => o.done['ev_' + k]).length}／${l.length}</small></button>`).join('')}</div>
<ul class="seen">${SEEN[tab][1].map(k => card(k, o)).join('')}</ul>${tab === 'fest' && SEEN.fest[1].every(k => o.done['ev_' + k]) ? FEST_DONE : ''}<div class="row">${back}</div>`;
}
// 第 23 版：時令卷收齊（賀禮＋燈市）時，卷末蓋一枚白狐仙題簽；活動結束後照樣看得到
const FEST_DONE = `<p class="sfest">${FOX}<span><b>時令卷成・雪夜同慶</b><small>白狐仙送來的兩件雪夜大事都已收進見聞錄</small></span></p>`;
/** 放大看一張（點任何地方關掉） */
export function seenBig(k) {
  if (!ALL.includes(k) || !load().done['ev_' + k] || document.querySelector('.modal.seenbig')) return;
  const [p] = pic(k), d = document.createElement('div'); d.className = 'modal seenbig'; d.style.zIndex = 70;
  d.innerHTML = `<figure><img src="${art(p)}" alt=""><figcaption>${esc(EVENTS[k].title)}</figcaption>${NOTES[k] ? `<p class="snote"><i>史官按</i><span>${NOTES[k]}</span></p>` : ''}</figure>`; d.onclick = () => d.remove(); document.body.append(d);
}

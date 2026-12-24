// 列國君主小傳：「外交」分頁點君主頭像打開。純展示，只看 view，不改規則。
// say：依兩國關係說不同的話；snow：聖誕活動「雪夜賀歲」期間的賀辭。加一國要補齊所有欄位（engine.test.mjs 會檢查）。
import { NATIONS } from '../core/data.js';
import { XMAS } from './xmas.js';
export const RULERS = {
  shuo: { bio: ['草原十二帳的共主。十五歲單騎追回被劫的馬群，從此各帳都肯跟著他的馬頭走。', '北地一場大雪就能餓死半數牛羊，所以他年年望著南方的糧倉。他說那不是貪心，是要讓族人活過冬天。'],
    say: { war: '馬已上鞍，話就留到城下再說。', peace: '你們的城牆很高，不知道糧倉是不是也一樣滿。', friend: '喝過同一碗馬奶酒，你的敵人就是我的獵物。' }, snow: '雪這麼大，連狼都回窩了。今夜不談馬刀，只喝熱酒。' },
  lan: { bio: ['瀾國水網千里，舟船比車馬還多。她以商稅代替徵丁，十年不動刀兵，國庫卻是諸國最滿的。', '摺扇之後的笑意人人見過，扇子合上時的算計，只有輸過的人才知道。'],
    say: { war: '可惜了，本來這筆生意你我都能賺。', peace: '水往低處流，錢往安穩處去。大人的國家，安穩嗎？', friend: '船已備好，兩岸的燈火，就一起點亮吧。' }, snow: '江上落雪，船家都掛起了紅燈。這一船絲綢，算是我送的年禮。' },
  yan: { bio: ['守著西陲群山五十年，送走了三個來攻的王朝。山裡每一道關門，都是他年輕時親手選的石頭。', '他不想要別人的地，也不許別人碰他的山。能說動他的不是刀劍，是耐心。'],
    say: { war: '山不會走，老夫也不會。你儘管來。', peace: '年輕人，茶涼了可以再煮，話說錯了就難收回。', friend: '這道關門五十年沒為外人開過，今日為你開一次。' }, snow: '大雪封山，正好圍爐。給那孩子帶一包山栗子去吧。' },
  cang: { bio: ['本是船隊裡的帳房，靠著一張誰也看不懂的海圖，把東海的商路一條條收進袖中，最後連王位也成了貨物。', '他對誰都客氣，因為每個人在他眼裡都有價錢。'],
    say: { war: '打仗最費錢了。這筆帳，我會一文不差地討回來。', peace: '買賣不成仁義在。何況，買賣還沒開始談呢。', friend: '同船過海，賺了平分，翻了一起游。' }, snow: '年關結帳，今年的零頭就抹了吧，權當送給小王上的紅包。' },
  yao: { bio: ['諸國之中，只有他敢稱帝。他相信天下分得越久，死的人越多，所以不惜用一場大戰結束所有的小戰。', '冕旒之後很少有人見過他的眼睛。見過的人說，那裡面沒有怒氣，只有疲倦。'],
    say: { war: '朕不恨你們。只是這天下，容不下第二枚玉璽。', peace: '一個孩子，兩枚玉璽，三心二意。朕等著看。', friend: '朕許你們同行一程，且看這條路通向何處。' }, snow: '今夜罷朝，邊關各營賜酒一碗。你們那邊的孩子，也該有份年禮。' },
  xuan: { bio: ['玄闕終年積雪，生在這裡的人先學會忍耐，才學會說話。他十九歲在冰河上擊退叛軍，銀冠是用叛將的劍重鑄的。', '他答應過的事從不更改，所以也很少答應什麼。'],
    say: { war: '冰封千里，鐵騎自來。勿謂言之不預。', peace: '離玄闕遠一點，彼此都能活得久一些。', friend: '我只說一次：你的北門，我來守。' }, snow: '玄闕的雪下了一百天，難得今夜有燈。……進來坐吧。' },
  ling: { bio: ['南疆百寨原本各拜各的神。她走遍每一座寨子，帶回一根羽毛，編成如今這頂羽冠。', '外人只看見瘴林可怕，她卻記得每條小徑上住著誰家的老人。'],
    say: { war: '林子認得我，不認得你。踏進來之前，先想好怎麼出去。', peace: '想做朋友，就別帶著刀來看花。', friend: '羽冠上留了一個位置，那根羽毛，就由你們來添。' }, snow: '南疆不下雪，我讓孩子們把白花撒了滿地，也算陪你們過節。' },
  xi: { bio: ['沒有人記得他的本名，島民只叫他汐老。年輕時出海遇難，被七座島的漁家輪流救活，後來便替七座島說話。', '潮水來了又退，他見過太多想佔住大海的人，最後都只佔住了一塊礁石。'],
    say: { war: '浪要起了。船小的，早些回頭吧。', peace: '來，先吃魚。國家大事，等潮退了再說。', friend: '島上的燈塔，往後也替你們的船亮著。' }, snow: '海上看雪，雪一落水就不見了。人能圍著一盞燈坐下，才是難得。' },
  man: { bio: ['獠部沒有城牆，也沒有文字，盟約都記在歌裡。他能把三代以前的恩仇一字不漏地唱出來。', '肩上那張虎皮，是替被咬傷的孩子報仇得來的。誰待他的族人好，他就待誰好，沒有別的道理。'],
    say: { war: '歌裡又多了一段仇。唱完之前，我們不會停。', peace: '嘴上說和氣的人很多。我們看你們怎麼做。', friend: '你們的名字已經唱進歌裡了，從此是一家人。' }, snow: '雪地上沒有腳印，今晚沒有敵人。過來烤火，肉管夠。' },
};
const STATUS = { war: '交戰', peace: '和平', truce: '停戰', ally: '盟邦', vassal: '藩屬' }, MOOD = { war: 'war', ally: 'friend', vassal: 'friend' };
const esc = s => String(s ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);

/** 打開小傳；ids 是目前還在的國家，左右鍵可以翻看 */
export function showRuler(id, nations) {
  if (!RULERS[id] || document.querySelector('.modal.ruler')) return;
  const ids = Object.values(nations).filter(n => n.cities && RULERS[n.id]).map(n => n.id), back = document.activeElement;
  const d = document.createElement('div'); d.className = 'modal ruler'; d.style.zIndex = 70; d.setAttribute('role', 'dialog'); d.setAttribute('aria-modal', 'true');
  const draw = () => {
    const N = NATIONS[id], R = RULERS[id], n = nations[id];
    d.innerHTML = `<figure style="--nc:${N.color}"><div class="pic"><img src="art/${id}.${window.DS_ART || 'jpg'}" alt=""></div><figcaption><header><b>${N.ruler}</b><em>${N.full}・${N.title}</em></header><p class="rs"><span class="st ${n.status}">${STATUS[n.status]}</span> <span>關係 ${n.rel}</span></p>${R.bio.map(t => `<p>${esc(t)}</p>`).join('')}<blockquote>「${esc(R.say[MOOD[n.status] || 'peace'])}」</blockquote>${XMAS ? `<blockquote class="snow"><small>雪夜賀辭</small>「${esc(R.snow)}」</blockquote>` : ''}<div class="row">${ids.length > 1 ? '<button class="slip" data-r="-1">上一位</button><button class="slip" data-r="1">下一位</button>' : ''}<button class="slip main" data-r="x">合卷</button></div></figcaption></figure>`;
  };
  const close = () => { d.remove(); removeEventListener('keydown', key, true); back?.focus?.({ preventScroll: true }); }, go = k => { id = ids[(ids.indexOf(id) + k + ids.length) % ids.length]; draw(); d.firstChild.style.animation = 'none'; d.querySelector(`[data-r="${k}"]`)?.focus({ preventScroll: true }); };
  const key = e => { if (e.key === 'Escape') close(); else if (e.key === 'ArrowLeft') go(-1); else if (e.key === 'ArrowRight') go(1); else { if (e.key !== 'Tab' && e.key !== 'Enter' && e.key !== ' ' && !/^[wasdqef]$/i.test(e.key)) e.stopPropagation(); return; } /* 鍵盤游標的移動／捲動／確認鍵照常（反饋 #160）；其餘快速鍵（C、M…）擋掉 */ e.stopPropagation(); e.preventDefault(); };
  d.addEventListener('click', e => { const r = e.target.closest('[data-r]')?.dataset.r; if (r === 'x' || e.target === d) close(); else if (r) go(+r); });
  draw(); document.body.append(d); addEventListener('keydown', key, true); d.querySelector('[data-r=x]').focus({ preventScroll: true });
}

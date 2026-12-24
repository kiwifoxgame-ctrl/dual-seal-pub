// 群英小傳：「群英」分頁點頭像打開。純展示，只看 view，不改規則。
// bio：生平兩段；say.wait＝客居都城、還沒延攬時說的話，say.serve＝在任時說的話。加一位要補齊所有欄位（engine.test.mjs 會檢查）。
import { HEROES, PAY } from '../core/heroes.js';
export const HEROBIO = {
  guan: { bio: ['河畔農家出身，十二歲替里正記田畝，從此看一眼田壟就報得出秋收幾石。', '歷任三國倉官，三次因為不肯虛報存糧而去職。他常說，帳面上的糧食餵不飽任何人。'],
    say: { wait: '貴國的糧倉，可否讓在下先看一眼？看過了，才知道這官做不做得。', serve: '今年的種子已分到各鄉。相國只管放心，秋後自有分曉。' } },
  su: { bio: ['少時遊學列國，通六國方言，連各國宮門守衛愛喝什麼酒都記得。', '曾憑一席話讓兩支對峙的大軍各退三十里。旁人誇她口才好，她說不過是先弄清楚了對方怕什麼。'],
    say: { wait: '我的行囊一直沒解開。留不留，就看貴國想不想交朋友。', serve: '國書已經擬好。這一趟出使，我替靖國多帶一位朋友回來。' } },
  yan: { bio: ['做了四十年御史，彈劾過兩位宰相、一位國舅，自己的門前至今沒有人敢送禮。', '人人都怕他那頂獬豸冠，只有受過冤屈的百姓敢攔他的轎子。他每一次都停轎。'],
    say: { wait: '老夫只問一句：貴國的法，管不管得到貴人？', serve: '兩位大人近來的往來文書，老夫都看過了。很好，沒有一句見不得人。' } },
  tao: { bio: ['從一擔鹽做起，二十年間商號開遍諸國，各國的錢幣在她手裡都是一個價。', '災年別人囤糧，她開倉平價賣，說名聲才是最貴的貨。隔年，半個天下的商隊都來找她做生意。'],
    say: { wait: '貴國的市集我逛過了。位置不錯，就是少一個會算帳的。', serve: '這一季的商稅，我已經替國庫算到了最後一文。' } },
  huo: { bio: ['邊郡牧馬人的兒子，十七歲帶八百輕騎深入大漠，回來時馬後拖著敵將的大旗。', '打仗從不看兵書，只看風向和馬蹄印。他說兵書是打過勝仗的人寫的，那不如自己去打。'],
    say: { wait: '聽說這裡有仗可打？有的話，我就不走了。', serve: '馬已經餵飽了。大將軍指哪一座城，我就先登哪一座。' } },
  mo: { bio: ['石匠出身，一輩子沒攻過一座城，卻守住過十一座。每到一地，先繞著城牆走三天。', '他的弟子遍布列國。出師那天他只交代一句話：城牆是給百姓靠的，不是給將軍看的。'],
    say: { wait: '貴國的城牆，東南角的夯土鬆了。不必謝，老朽只是路過看見。', serve: '各城的城門、滾木、水井，老朽都查過一遍。讓他們來吧。' } },
  sun: { bio: ['名將之後，自幼在沙盤邊長大。十五歲與父親對弈，連勝七局，從此軍議多了一個位置。', '她出的計策從不行險。旁人笑她膽小，她只搖一搖羽扇：仗要在開打以前就先打贏。'],
    say: { wait: '貴軍的操典我讀過了，有三處可以改。要聽嗎？', serve: '新的操典已經發到各營。再給我一季，士卒就會不一樣。' } },
  qi: { bio: ['世代行醫，瘟疫那年獨自留在封鎖的城裡，出城時滿頭青絲已白了一綹。', '此後她只跟著軍隊走，說那裡的病人最多，也最沒有人管。她的藥箱裡有一半是替敵國傷兵準備的。'],
    say: { wait: '我不問哪一國，只問傷兵營在哪裡。', serve: '傷兵營我都巡過了。能救回來的，一個都不會少。' } },
};
const esc = s => String(s ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);

/** 打開小傳。H＝view.heroes（pool、chancellor、general），ids＝畫面上看得到的幾位（左右鍵、上一位／下一位翻看） */
export function showHero(id, H, ids = [id]) {
  if (!HEROBIO[id] || document.querySelector('.modal.herobio')) return;
  ids = ids.filter(k => HEROBIO[k]); if (!ids.includes(id)) ids = [id]; const back = document.activeElement;
  const d = document.createElement('div'); d.className = 'modal ruler herobio'; d.style.zIndex = 70; d.setAttribute('role', 'dialog'); d.setAttribute('aria-modal', 'true');
  const draw = () => {
    const X = HEROES[id], R = HEROBIO[id], on = !!H?.[X.side]?.includes(id);
    d.innerHTML = `<figure class="${X.side}"><div class="pic"><img src="art/h_${id}.${window.DS_ART || 'jpg'}" alt=""></div><figcaption><header><b>${X.name}</b><em>${X.title}・${X.side === 'chancellor' ? '文臣' : '武將'}</em></header><p class="rs"><span class="st ${on ? 'ally' : ''}">${on ? '在任' : '客居都城'}</span> <span>${X.desc}</span>${on ? ` <span>俸祿每季 ${PAY} 金</span>` : ''}</p>${R.bio.map(t => `<p>${esc(t)}</p>`).join('')}<blockquote>「${esc(R.say[on ? 'serve' : 'wait'])}」</blockquote><p class="motto">${X.say}</p><div class="row">${ids.length > 1 ? '<button class="slip" data-r="-1">上一位</button><button class="slip" data-r="1">下一位</button>' : ''}<button class="slip main" data-r="x">合卷</button></div></figcaption></figure>`;
  };
  const close = () => { d.remove(); removeEventListener('keydown', key, true); back?.focus?.({ preventScroll: true }); }, go = k => { id = ids[(ids.indexOf(id) + k + ids.length) % ids.length]; draw(); d.firstChild.style.animation = 'none'; d.querySelector(`[data-r="${k}"]`)?.focus({ preventScroll: true }); d.querySelector('figcaption').scrollTop = 0; };
  const key = e => { if (e.key === 'Escape') close(); else if (e.key === 'ArrowLeft' && ids.length > 1) go(-1); else if (e.key === 'ArrowRight' && ids.length > 1) go(1); else { if (e.key !== 'Tab' && e.key !== 'Enter' && e.key !== ' ' && !/^[wasdqef]$/i.test(e.key)) e.stopPropagation(); return; } /* 鍵盤游標的移動／捲動／確認鍵照常（反饋 #160）；其餘快速鍵（C、M…）擋掉 */ e.stopPropagation(); e.preventDefault(); };
  d.addEventListener('click', e => { const r = e.target.closest('[data-r]')?.dataset.r; if (r === 'x' || e.target === d) close(); else if (r) go(+r); });
  draw(); document.body.append(d); addEventListener('keydown', key, true); d.querySelector('[data-r=x]').focus({ preventScroll: true });
}

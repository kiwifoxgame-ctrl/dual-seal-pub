// 國勢圖：把 view.history（每季結算一筆）畫成四張小折線圖。四項各用自己的刻度（不疊成雙軸），只看畫面資料、不改規則。
// 出現在「紀事」分頁頂端（相國、將軍都有）與結局卡。滑過每一季的直條會顯示那一季的數值（title，會被 i18n 翻）。
import { NATIONS } from '../core/data.js';
const SEASON = '春夏秋冬';
const FEST = { 2: '雪夜狐仙送禮', 3: '雪夜燈市' }; // 第 22 版：history.x（聖誕活動進度）變大的那一季＝收到該件時令事件
export const TREND = [
  { k: 'morale', name: '民心', c: 'var(--wen)', fix: [0, 100], fmt: x => `${x}%` },
  { k: 'cities', name: '城池', c: 'var(--gold)', fmt: x => `${x} 座` },
  { k: 'troops', name: '兵力', c: 'var(--wu)', fmt: x => `${(x / 10).toFixed(1)} 萬` },
  { k: 'susp', name: '猜忌', c: '#6b5f4c', fix: [0, 100], fmt: x => `${x}` },
];
const W = 160, H = 44, P = 3; // 畫布座標；寬度跟著格子伸縮、高度由 CSS 固定（線與點用 non-scaling-stroke，不會變形）
const when = t => `第 ${Math.floor(t / 4) + 1} 年 ${SEASON[t % 4]}`;

/** 時令標記：回傳 [{i, name}]（x 比上一季大的那季） */
function fests(h) { const out = []; let p = 1; h.forEach((r, i) => { const x = r.x || 0; if (x > p && FEST[x]) out.push({ i, name: FEST[x] }); if (x) p = Math.max(p, x); }); return out; }
const fx = (fs, X) => fs.map(f => `<line class="tr-x" x1="${X(f.i).toFixed(1)}" x2="${X(f.i).toFixed(1)}" y1="0" y2="${H}"/>`).join('');

function panel(m, h, fs) {
  const xs = h.map(r => r[m.k] ?? 0), lo = m.fix ? m.fix[0] : 0, hi = m.fix ? Math.max(m.fix[1], ...xs) : Math.max(4, Math.ceil(Math.max(...xs) * 1.25)); // 不固定刻度的留 1/5 頂空，數值不變時線不貼頂
  const X = i => P + (W - 2 * P) * (h.length === 1 ? 0.5 : i / (h.length - 1)), Y = x => H - P - (H - 2 * P) * (x - lo) / (hi - lo);
  const pts = xs.map((x, i) => `${X(i).toFixed(1)},${Y(x).toFixed(1)}`), last = xs.at(-1), d = last - xs[0];
  const step = (W - 2 * P) / Math.max(1, h.length - 1);
  const hits = h.map((r, i) => `<rect x="${(X(i) - step / 2).toFixed(1)}" y="0" width="${step.toFixed(1)}" height="${H}"><title>${when(r.t)}：${m.name} ${m.fmt(xs[i])}</title></rect>`).join('');
  const lx = X(xs.length - 1), ly = Y(last);
  return `<figure class="tr-p"><figcaption><b>${m.name}</b><span>${m.fmt(last)}</span><small class="${d > 0 ? 'up' : d < 0 ? 'dn' : ''}">${d > 0 ? '↑' : d < 0 ? '↓' : '－'}</small></figcaption>`
    + `<svg viewBox="0 0 ${W} ${H}" preserveAspectRatio="none" role="img" aria-label="${m.name}：${m.fmt(xs[0])} → ${m.fmt(last)}" style="--c:${m.c}">`
    + `<line class="tr-base" x1="${P}" x2="${W - P}" y1="${H - P}" y2="${H - P}"/>${fx(fs, X)}`
    + `<polygon class="tr-a" points="${X(0).toFixed(1)},${H - P} ${pts.join(' ')} ${lx.toFixed(1)},${H - P}"/>`
    + `<polyline class="tr-l" points="${pts.join(' ')}"/>`
    + `<line class="tr-d" x1="${lx.toFixed(1)}" y1="${ly.toFixed(1)}" x2="${lx.toFixed(1)}" y2="${ly.toFixed(1)}"/><g class="tr-hit">${hits}</g></svg></figure>`;
}

/** 列國消長：各國城池佔全部城池的比例，疊成色帶（國色；靖國在最下、顏色最深）；舊存檔沒有 own 的季略過 */
function rivals(h0, fs0) {
  const h = h0.filter(r => r.own); if (!h.length) return '';
  const fs = fs0.filter(f => h0[f.i].own).map(f => ({ ...f, i: h.indexOf(h0[f.i]) }));
  const ks = [...new Set(h.flatMap(r => Object.keys(r.own)))].filter(k => NATIONS[k]), now = h.at(-1).own;
  ks.sort((a, b) => (b === 'jing') - (a === 'jing') || (now[b] || 0) - (now[a] || 0));
  const RW = 320, one = h.length === 1, X = i => one ? (i ? RW - P : P) : P + (RW - 2 * P) * i / (h.length - 1), Y = f => H - P - (H - 2 * P) * f;
  const rows = (one ? [h[0], h[0]] : h).map(r => { const tot = ks.reduce((a, k) => a + (r.own[k] || 0), 0) || 1; let acc = 0; return ks.map(k => { const lo = acc; acc += (r.own[k] || 0) / tot; return [lo, acc]; }); });
  const band = (k, j) => { const up = rows.map((r, i) => `${X(i).toFixed(1)},${Y(r[j][1]).toFixed(1)}`), dn = rows.map((r, i) => `${X(i).toFixed(1)},${Y(r[j][0]).toFixed(1)}`).reverse(); return `<polygon class="tr-s ${k === 'jing' ? 'me' : ''}" style="--c:${NATIONS[k].color}" points="${up.join(' ')} ${dn.join(' ')}"/>`; };
  const key = ks.map(k => `<li class="${now[k] ? '' : 'gone'} ${k === 'jing' ? 'me' : ''}"><i style="background:${NATIONS[k].color}"></i>${NATIONS[k].name}<span>${now[k] || 0}</span></li>`).join('');
  return `<figure class="tr-p tr-r"><figcaption><b>列國消長</b><ul class="tr-k">${key}</ul></figcaption>`
    + `<svg viewBox="0 0 ${RW} ${H}" preserveAspectRatio="none" role="img" aria-label="列國消長">${ks.map(band).join('')}${fx(fs, X)}</svg></figure>`;
}

/** 國勢圖 HTML；small＝結局卡用的精簡版（不顯示說明列） */
export function trendHTML(h, small) {
  if (!h?.length) return small ? '' : `<div class="trend none"><small>過完第一季，這裡會畫出國勢起伏。</small></div>`;
  const span = h.length > 1 ? `<span>${when(h[0].t)}</span> — <span>${when(h.at(-1).t)}</span>` : `<span>${when(h[0].t)}</span>`; // 分開包，i18n 才認得「第 N 年 季」
  const fs = fests(h), fk = fs.length ? `<p class="tr-fk"><i></i>${fs.map(f => `<span>${when(h[f.i].t)}</span><span>${f.name}</span>`).join('<b>・</b>')}</p>` : '';
  return `<div class="trend ${small ? 'sm' : ''}">${small ? '' : `<h5>國勢起伏<small>${span}</small></h5>`}<div class="tr-g">${TREND.map(m => panel(m, h, fs)).join('')}${rivals(h, fs)}</div>${fk}</div>`;
}

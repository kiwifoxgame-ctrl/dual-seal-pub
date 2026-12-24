// 聖誕活動「雪夜賀歲」：每年 12/20–12/26（玩家當地時間）自動開啟，過了自動關閉，不用手動移除。
// 測試：網址加 ?xmas=1（強制開）／?xmas=0（強制關），或 localStorage ds_xmas = '1'／'0'。
// 開啟時：html.xmas（選單換雪夜宮城圖 title_xmas、紅金邊框）、全畫面落雪、地圖屋頂積雪＋國都燈籠、主選單活動橫幅、開局帶 xmas（規則 events.js 的「雪夜狐仙送禮」）。
export function xmasOn(d = new Date()) {
  let f = null; try { f = new URLSearchParams(location.search).get('xmas') ?? localStorage.getItem('ds_xmas'); } catch { }
  if (f === '1' || f === 'eve' || f === 'last') return true; if (f === '0') return false;
  return d.getMonth() === 11 && d.getDate() >= 20 && d.getDate() <= 26;
}
export const XMAS = typeof document !== 'undefined' && xmasOn();
// 平安夜／聖誕節（第 20 版）：真實日期 12/24、12/25，橫幅換祝賀語、地圖上玩家國都放煙火；測試用 ?xmas=eve（或 ds_xmas='eve'）
export function xmasEve(d = new Date()) {
  let f = null; try { f = new URLSearchParams(location.search).get('xmas') ?? localStorage.getItem('ds_xmas'); } catch { }
  if (f === 'eve') return d.getMonth() === 11 && d.getDate() === 25 ? 25 : 24; if (f === '0' || f === '1' || f === 'last') return 0;
  return d.getMonth() === 11 && (d.getDate() === 24 || d.getDate() === 25) ? d.getDate() : 0;
}
export const EVE = XMAS && xmasEve();
// 最後一天（第 29 版）：真實日期 12/26，橫幅換成白狐仙辭行；測試用 ?xmas=last（或 ds_xmas='last'）
export function xmasLast(d = new Date()) {
  let f = null; try { f = new URLSearchParams(location.search).get('xmas') ?? localStorage.getItem('ds_xmas'); } catch { }
  if (f === 'last') return true; if (f === '0' || f === '1' || f === 'eve') return false;
  return d.getMonth() === 11 && d.getDate() === 26;
}
export const LAST = XMAS && xmasLast();
// 開局帶賀禮（反饋 #28）：只看真實日期；?xmas=1 強開只換畫面，賀禮只在本機測試網域 localhost 保留給 e2e
export function xmasGift(d = new Date()) {
  if (d.getMonth() === 11 && d.getDate() >= 20 && d.getDate() <= 26) return true;
  try { return location.hostname === 'localhost' && xmasOn(d); } catch { return false; }
}

// 戴紅帽的白狐徽章（夜空雪點、金框）
export const FOX = `<svg class="xfox" viewBox="0 0 120 120" aria-hidden="true"><defs><radialGradient id="xf-sky" cx=".5" cy=".35" r=".7"><stop offset="0" stop-color="#3a4d5c"/><stop offset="1" stop-color="#1b2631"/></radialGradient><clipPath id="xf-c"><circle cx="60" cy="60" r="54"/></clipPath></defs>
<circle cx="60" cy="60" r="56" fill="url(#xf-sky)" stroke="#c9973a" stroke-width="4"/><circle cx="60" cy="60" r="50" fill="none" stroke="#c9973a" stroke-width="1" opacity=".6"/>
<g fill="#fff" opacity=".85"><circle cx="24" cy="40" r="1.6"/><circle cx="34" cy="24" r="1.2"/><circle cx="92" cy="62" r="1.4"/><circle cx="98" cy="44" r="1.1"/><circle cx="20" cy="66" r="1.2"/><circle cx="58" cy="14" r="1"/><circle cx="84" cy="26" r="1.3"/></g>
<path clip-path="url(#xf-c)" d="M0 92 Q40 80 60 86 Q84 80 120 92 V120 H0Z" fill="#eef3f6"/>
<g stroke="#2b2219" stroke-width="2" stroke-linejoin="round">
<path d="M36 102 Q40 84 60 82 Q80 84 84 102 Q60 112 36 102Z" fill="#fbf8f1"/>
<path d="M44 90 Q60 98 76 90 L76 96 Q60 104 44 96Z" fill="#a52a20"/>
<path d="M33 56 L30 26 L52 44Z" fill="#fbf8f1"/><path d="M87 56 L90 26 L68 44Z" fill="#fbf8f1"/>
<path d="M31 58 Q28 42 46 39 Q60 36 74 39 Q92 42 89 58 Q92 70 80 79 L68 89 Q60 95 52 89 L40 79 Q28 70 31 58Z" fill="#fbf8f1"/>
</g>
<path d="M35 51 L33 32 L46 44Z" fill="#e9b4a2"/><path d="M85 51 L87 32 L74 44Z" fill="#e9b4a2"/>
<g fill="none" stroke="#2b2219" stroke-width="2.6" stroke-linecap="round"><path d="M43 63 Q48 58 53 63"/><path d="M67 63 Q72 58 77 63"/></g>
<ellipse cx="60" cy="84" rx="4.2" ry="3.2" fill="#2b2219"/><g fill="#ee9a90" opacity=".75"><ellipse cx="41" cy="72" rx="5" ry="3"/><ellipse cx="79" cy="72" rx="5" ry="3"/></g>
<path d="M57 56 Q60 49 63 56 Q60 60 57 56Z" fill="#c0392b"/>
<g stroke="#2b2219" stroke-width="2" stroke-linejoin="round"><path d="M44 42 Q52 14 78 12 Q96 14 98 34 Q90 24 80 24 Q74 34 76 42Z" fill="#b3261e"/>
<rect x="40" y="38" width="40" height="9" rx="4.5" fill="#fbf8f1" transform="rotate(-4 60 42)"/><circle cx="98" cy="36" r="6" fill="#fbf8f1"/></g>
<g stroke="#2b2219" stroke-width="1.6"><rect x="80" y="88" width="20" height="16" fill="#d9a441"/><rect x="78" y="84" width="24" height="6" fill="#e6b452"/><path d="M90 84 V104" stroke="#a52a20" stroke-width="3"/></g>
<path d="M90 84 Q84 76 86 82 M90 84 Q96 76 94 82" fill="none" stroke="#a52a20" stroke-width="2"/></svg>`;

// 活動倒數（第 18 版）：真實日期在活動期間才顯示；強開（?xmas=1）的其他日子不顯示
export function xmasLeft(d = new Date()) { if (LAST) return '<em class="xleft">最後一天</em>'; if (d.getMonth() !== 11 || d.getDate() < 20 || d.getDate() > 26) return ''; const n = 27 - d.getDate(); return `<em class="xleft">${n === 1 ? '最後一天' : `剩 ${n} 天`}</em>`; }
export function xmasBanner() {
  return XMAS ? `<div class="xbanner">${FOX}<div><b>${LAST ? '雪夜將盡・白狐仙辭行' : EVE === 24 ? '平安夜・白狐仙夜巡' : EVE === 25 ? '聖誕快樂・萬家燈火' : '雪夜賀歲・聖誕限定'}${xmasLeft()}</b><small>${LAST ? '今夜之前開新局，第二季仍有白狐仙的賀禮，入冬後還有雪夜燈市；明年雪夜再會' : '12/20–12/26　期間開新局，第二季會有戴紅帽的白狐仙送來賀禮，入冬後還有雪夜燈市'}</small></div></div>` : '';
}

// 結局卡（活動期間）：頂端紅綢白狐題簽；勝利結局的背景換成雪夜慶功圖 end_xmas（main.js）
export function xmasEnd(fail) {
  return XMAS ? `<div class="xend">${FOX}<div><b>${fail ? '雪夜賀歲・來年再起' : '雪夜賀歲・天下同慶'}</b><small>${fail ? '雪夜雖長，春天總會來。白狐仙祝兩位來年再整山河。' : '瑞雪兆豐年，萬家燈火共賀太平。'}</small></div></div>` : '';
}

// 地圖城池（已 translate／scale 到城池座標）：屋頂積雪；國都掛兩盞會晃的燈籠，城左立一棵聖誕樹、樹下兩盒禮物
export function xmasCity(g, t, capital, roofs, ours) {
  if (!XMAS) return;
  if (EVE && ours && !capital) { // 第 26 版「萬家燈火」：平安夜／聖誕節，我方每座城的城牆右側斜挑一竿紅燈籠
    const m = g.getTransform(), a = Math.sin(t / 600 + m.e * 0.01) * 0.16; g.save(); g.lineCap = 'round'; g.strokeStyle = '#4a3220'; g.lineWidth = 1.2; g.beginPath(); g.moveTo(19, -1); g.lineTo(25.5, -15); g.stroke();
    g.translate(25.5, -15); g.rotate(a); g.lineWidth = 0.8; g.beginPath(); g.moveTo(0, 0); g.lineTo(0, 2.4); g.stroke();
    g.fillStyle = '#c9973a'; g.fillRect(-1.9, 2.2, 3.8, 1.4); g.fillStyle = '#c0392b'; g.strokeStyle = '#6b1a12'; g.lineWidth = 0.8; g.beginPath(); g.ellipse(0, 7.6, 4, 4.4, 0, 0, 7); g.fill(); g.stroke();
    g.strokeStyle = 'rgba(107,26,18,.55)'; g.lineWidth = 0.6; g.beginPath(); g.moveTo(0, 3.4); g.quadraticCurveTo(-2.4, 7.6, 0, 11.8); g.moveTo(0, 3.4); g.quadraticCurveTo(2.4, 7.6, 0, 11.8); g.stroke();
    g.fillStyle = `rgba(255,200,104,${0.45 + 0.25 * Math.sin(t / 310 + m.f * 0.02)})`; g.beginPath(); g.ellipse(-1, 6.8, 1.6, 2.4, 0, 0, 7); g.fill();
    g.fillStyle = '#c9973a'; g.fillRect(-1.9, 11.6, 3.8, 1.3); g.strokeStyle = '#c9973a'; g.lineWidth = 0.9; g.beginPath(); g.moveTo(0, 12.9); g.lineTo(0, 16); g.stroke(); g.restore();
  }
  g.save(); g.lineCap = 'round'; g.strokeStyle = 'rgba(255,255,255,.95)'; g.lineWidth = 2.6;
  for (const [ry, w] of roofs) { g.beginPath(); g.moveTo(-w * 0.62, ry - 4.2); g.quadraticCurveTo(-w * 0.45, ry - 6.6, -w * 0.33, ry - 7); g.lineTo(w * 0.33, ry - 7); g.quadraticCurveTo(w * 0.45, ry - 6.6, w * 0.62, ry - 4.2); g.stroke(); }
  if (capital) tree(g, t, -33, 14);
  if (capital && EVE) fireworks(g, t);
  if (capital) for (const sx of [-15, 15]) {
    const a = Math.sin(t / 650 + sx) * 0.18; g.save(); g.translate(sx, -10); g.rotate(a);
    g.strokeStyle = '#4a3220'; g.lineWidth = 0.9; g.beginPath(); g.moveTo(0, 0); g.lineTo(0, 5); g.stroke();
    g.fillStyle = '#c9973a'; g.fillRect(-2, 4.5, 4, 1.6); g.fillStyle = '#c0392b'; g.strokeStyle = '#6b1a12'; g.lineWidth = 0.8; g.beginPath(); g.ellipse(0, 10, 4.2, 4.8, 0, 0, 7); g.fill(); g.stroke();
    g.fillStyle = `rgba(255,190,90,${0.35 + 0.2 * Math.sin(t / 300 + sx)})`; g.beginPath(); g.ellipse(-1, 9, 1.8, 2.6, 0, 0, 7); g.fill();
    g.fillStyle = '#c9973a'; g.fillRect(-2, 14.6, 4, 1.4); g.restore();
  }
  g.restore();
}

// 平安夜煙火：國都右側（左邊是聖誕樹、上方是軍旗）輪流升起兩朵小煙火（金、朱），升空→綻開→下墜淡出；城池座標
function fireworks(g, t) {
  g.save(); // 地圖是淺色宣紙：不用疊加發光，改用飽和的金、朱色點線
  for (const [k, x, c1, c2] of [[0, 34, '214,146,28', '247,205,96'], [1, 56, '196,52,38', '236,120,70']]) {
    const P = 2600, u = ((t + k * P * 0.5) % P) / P, top = -34 + k * 6;
    if (u < 0.28) { const y = 4 + (top - 4) * (u / 0.28); g.fillStyle = `rgba(${c1},.95)`; g.beginPath(); g.arc(x, y, 1.2, 0, 7); g.fill(); g.strokeStyle = `rgba(${c1},.45)`; g.lineWidth = 0.8; g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.sin(u * 40) * 0.6, y + 7); g.stroke(); continue; }
    const v = (u - 0.28) / 0.72, r = 13 * (1 - Math.pow(1 - v, 2.2)), fall = 9 * v * v, a = v < 0.15 ? 1 : 1 - (v - 0.15) / 0.85;
    if (v < 0.12) { g.fillStyle = `rgba(${c2},${0.6 * (1 - v / 0.12)})`; g.beginPath(); g.arc(x, top, 8 * v / 0.12, 0, 7); g.fill(); }
    for (let i = 0; i < 14; i++) {
      const ang = i / 14 * Math.PI * 2 + k, px = x + Math.cos(ang) * r, py = top + Math.sin(ang) * r + fall, tx = x + Math.cos(ang) * r * 0.72, ty = top + Math.sin(ang) * r * 0.72 + fall * 0.8;
      g.strokeStyle = `rgba(${c1},${0.7 * a})`; g.lineWidth = 1.1; g.beginPath(); g.moveTo(tx, ty); g.lineTo(px, py); g.stroke();
      g.fillStyle = `rgba(${i % 3 ? c1 : c2},${a})`; g.beginPath(); g.arc(px, py, i % 3 ? 1.1 : 1.5, 0, 7); g.fill();
    }
  }
  g.restore();
}

// 聖誕樹：墨線＋淡彩；(x, y)＝樹腳
function tree(g, t, x, y) {
  g.save(); g.translate(x, y); g.lineJoin = 'round'; g.strokeStyle = '#33402f'; g.lineWidth = 1;
  g.fillStyle = 'rgba(250,252,252,.9)'; g.beginPath(); g.ellipse(1, 1, 15, 3.6, 0, 0, 7); g.fill();
  g.fillStyle = '#6b4a2a'; g.fillRect(-1.6, -5, 3.2, 5.5);
  for (const [b, w, h] of [[-4, 11, 12], [-12, 8.6, 11], [-19.5, 6, 10]]) {
    g.fillStyle = '#3f6b4c'; g.beginPath(); g.moveTo(0, b - h); g.quadraticCurveTo(w * 0.3, b - h * 0.35, w, b); g.quadraticCurveTo(w * 0.5, b + 1.6, 0, b + 0.6); g.quadraticCurveTo(-w * 0.5, b + 1.6, -w, b); g.quadraticCurveTo(-w * 0.3, b - h * 0.35, 0, b - h); g.fill(); g.stroke();
    g.strokeStyle = 'rgba(255,255,255,.95)'; g.lineWidth = 1.7; g.beginPath(); g.moveTo(-w * 0.9, b - 0.8); g.quadraticCurveTo(-w * 0.35, b - h * 0.3, -w * 0.12, b - h * 0.7); g.stroke(); g.strokeStyle = '#33402f'; g.lineWidth = 1;
  }
  [[-5, -6, 0], [4, -7.5, 1], [0, -11.5, 2], [-3.5, -14.5, 1], [4, -16, 0], [0.5, -21, 2]].forEach(([a, b, c], i) => { g.globalAlpha = 0.72 + 0.28 * Math.sin(t / 420 + i * 1.7); g.fillStyle = ['#c0392b', '#e0a93a', '#f4ead2'][c]; g.beginPath(); g.arc(a, b, 1.5, 0, 7); g.fill(); }); g.globalAlpha = 1;
  g.fillStyle = '#e8b13c'; g.strokeStyle = '#8a5d12'; g.lineWidth = 0.6; g.beginPath(); for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, r = i % 2 ? 1.5 : 3.6; g.lineTo(Math.cos(a) * r, -30.5 + Math.sin(a) * r); } g.closePath(); g.fill(); g.stroke();
  for (const [bx, w, h, c, r] of [[-12, 7, 5.5, '#a52a20', '#e0a93a'], [6.5, 6, 6.5, '#1f6a5a', '#f1dfb0']]) { g.fillStyle = c; g.strokeStyle = '#33281c'; g.lineWidth = 0.7; g.fillRect(bx, 2 - h, w, h); g.strokeRect(bx, 2 - h, w, h); g.fillStyle = r; g.fillRect(bx + w / 2 - 0.7, 2 - h, 1.4, h); g.fillRect(bx, 1.4 - h / 2, w, 1.2); g.beginPath(); g.ellipse(bx + w / 2 - 1.5, 1.2 - h, 1.5, 0.9, 0.5, 0, 7); g.ellipse(bx + w / 2 + 1.5, 1.2 - h, 1.5, 0.9, -0.5, 0, 7); g.fill(); }
  g.restore();
}

function snow() {
  const c = document.createElement('canvas'); c.id = 'xsnow'; c.setAttribute('aria-hidden', 'true'); document.body.appendChild(c);
  const g = c.getContext('2d'), F = []; let W = 0, H = 0, last = 0;
  const size = () => { const r = Math.min(devicePixelRatio || 1, 2); W = innerWidth; H = innerHeight; c.width = W * r; c.height = H * r; g.setTransform(r, 0, 0, r, 0, 0); const n = Math.round(Math.min(160, W * H / 9000)); while (F.length < n) F.push(flake(true)); F.length = n; };
  const flake = any => ({ x: Math.random() * W, y: any ? Math.random() * H : -8, r: 1 + Math.random() * 2.6, v: 18 + Math.random() * 34, s: Math.random() * 6.3, w: 0.4 + Math.random() * 0.9 });
  const step = now => {
    const dt = Math.min(0.05, (now - last) / 1000 || 0); last = now; g.clearRect(0, 0, W, H);
    if (!document.hidden) {
      const game = !document.getElementById('game')?.hidden, k = game ? 0.45 : 1; // 遊戲中雪下小一點，不擋字
      for (let i = 0; i < F.length; i++) {
        const f = F[i]; f.y += f.v * dt; f.s += f.w * dt; f.x += Math.sin(f.s) * 12 * dt; if (f.y > H + 8) F[i] = flake(false);
        if (game && i % 2) continue;
        g.globalAlpha = 0.9 * k + 0.1; g.fillStyle = '#fff'; g.strokeStyle = 'rgba(70,90,110,.35)'; g.lineWidth = 0.8; g.beginPath(); g.arc(f.x, f.y, f.r, 0, 7); g.fill(); g.stroke();
      }
      g.globalAlpha = 1;
    }
    requestAnimationFrame(step);
  };
  addEventListener('resize', size); size(); requestAnimationFrame(step);
}

if (XMAS) {
  document.documentElement.classList.add('xmas');
  snow();
}

// 親征戰場（只改畫面、不動規則；真正的雪天仍由 tactics.js 的 weather 決定）：地上一片片積雪。pr＝戰場座標→畫面座標
export function xmasField(g, pr, snow) {
  if (!XMAS) return;
  const R = n => Math.abs(Math.sin(n) * 43758.5453) % 1; g.save();
  for (let i = 0; i < 34; i++) {
    const fx = R(i * 45.17 + 3.1) * 1000, fy = 15 + R(i * 17.31 + 0.7) * 545, n = 3 + (i % 4), base = 14 + R(i * 3.7) * 22;
    for (let j = 0; j < n; j++) {   // 一片積雪＝幾團淡白交疊，邊緣不規則、不畫高光，免得像雲或水窪
      const [x, y, k] = pr(fx + (R(i * 9.1 + j * 2.3) - 0.5) * base * 2.6, fy + (R(i * 5.3 + j * 7.7) - 0.5) * base * 0.5), rx = base * k * (0.6 + R(i + j * 1.9) * 0.7), ry = rx * 0.3;
      const gr = g.createRadialGradient(x, y, 0, x, y, rx); gr.addColorStop(0, `rgba(248,250,250,${snow ? 0.4 : 0.5})`); gr.addColorStop(0.7, 'rgba(244,247,247,.28)'); gr.addColorStop(1, 'rgba(240,244,244,0)');
      g.fillStyle = gr; g.beginPath(); g.ellipse(x, y, rx, ry, 0, 0, 7); g.fill();
    }
  }
  g.restore();
}
// 城牆一段：垛口與牆頂積雪；城門上方掛兩盞燈籠（x,py＝這段牆頂畫面座標，H＝牆高，k＝透視比例）
export function xmasWall(g, x, py, H, k, gate, top, t) {
  if (!XMAS) return;
  g.save(); g.fillStyle = '#f7f9f9'; g.strokeStyle = 'rgba(90,105,115,.35)'; g.lineWidth = 0.8;
  const cap = (cx, cy, w) => { g.beginPath(); g.moveTo(cx - w / 2 - 1, cy + 1.5 * k); g.quadraticCurveTo(cx - w / 2, cy - 2.6 * k, cx, cy - 2.8 * k); g.quadraticCurveTo(cx + w / 2, cy - 2.6 * k, cx + w / 2 + 1, cy + 1.5 * k); g.closePath(); g.fill(); g.stroke(); };
  if (!gate) { cap(x - 7.5 * k, py - H - 6 * k, 9 * k); cap(x + 7.5 * k, py - H - 6 * k, 9 * k); cap(x, py - H, 20 * k); }
  else if (top) for (const s of [-1, 1]) {
    const lx = x + s * 26 * k, ly = py - H * 0.8 - 2, a = Math.sin(t / 700 + s) * 0.12; g.save(); g.translate(lx, ly); g.rotate(a); g.scale(k * 1.5, k * 1.5);
    g.strokeStyle = '#3a2716'; g.lineWidth = 1; g.beginPath(); g.moveTo(0, 0); g.lineTo(0, 7); g.stroke();
    g.fillStyle = '#c9973a'; g.fillRect(-3, 6.5, 6, 2.2);
    g.fillStyle = '#b3261e'; g.strokeStyle = '#5a1a12'; g.beginPath(); g.ellipse(0, 15, 6.5, 7.5, 0, 0, 7); g.fill(); g.stroke();
    g.strokeStyle = '#7d1f17'; g.beginPath(); g.moveTo(0, 7.8); g.quadraticCurveTo(-4, 15, 0, 22.2); g.moveTo(0, 7.8); g.quadraticCurveTo(4, 15, 0, 22.2); g.stroke();
    g.fillStyle = `rgba(255,190,90,${0.35 + 0.2 * Math.sin(t / 320 + s)})`; g.beginPath(); g.ellipse(-1.5, 13.5, 2.4, 3.8, 0, 0, 7); g.fill();
    g.fillStyle = '#c9973a'; g.fillRect(-3, 22, 6, 2); g.strokeStyle = '#c9973a'; g.lineWidth = 1.2; g.beginPath(); g.moveTo(-1.5, 24); g.lineTo(-1.5, 31); g.moveTo(1.5, 24); g.lineTo(1.5, 31); g.stroke(); g.restore();
  }
  g.restore();
}
// 第 25 版：活動期間親征戰場上我軍小兵戴紅風帽（朱紅帽身、白絨邊、帽尖白絨球垂向身後）；只改畫面
export function xmasHat(g, x, y, s, d) {
  const tx = x - d * 5.5 * s, ty = y - 4.2 * s;
  g.fillStyle = '#b8261c'; g.beginPath(); g.moveTo(x - 3.6 * s, y + 0.4 * s); g.quadraticCurveTo(x - d * 0.5 * s, y - 6.5 * s, tx, ty); g.quadraticCurveTo(x + d * 1.5 * s, y - 2.5 * s, x + 3.6 * s, y + 0.4 * s); g.closePath(); g.fill();
  g.fillStyle = '#f7f3ea'; g.beginPath(); g.ellipse(x, y + 0.6 * s, 3.9 * s, 1.1 * s, 0, 0, 7); g.fill(); g.beginPath(); g.arc(tx, ty + 0.4 * s, 1.3 * s, 0, 7); g.fill();
}

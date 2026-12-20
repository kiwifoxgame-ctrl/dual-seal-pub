// 聖誕活動「雪夜賀歲」：每年 12/20–12/26（玩家當地時間）自動開啟，過了自動關閉，不用手動移除。
// 測試：網址加 ?xmas=1（強制開）／?xmas=0（強制關），或 localStorage ds_xmas = '1'／'0'。
// 開啟時：html.xmas（選單換雪景、紅金邊框、燈籠）、全畫面落雪、地圖屋頂積雪＋國都燈籠、主選單活動橫幅、開局帶 xmas（規則 events.js 的「雪夜狐仙送禮」）。
export function xmasOn(d = new Date()) {
  let f = null; try { f = new URLSearchParams(location.search).get('xmas') ?? localStorage.getItem('ds_xmas'); } catch { }
  if (f === '1') return true; if (f === '0') return false;
  return d.getMonth() === 11 && d.getDate() >= 20 && d.getDate() <= 26;
}
export const XMAS = typeof document !== 'undefined' && xmasOn();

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

// 一盞紅燈籠（選單頂端垂掛用）
const LANTERN = (h, d) => `<svg class="xlan" style="--h:${h}px;animation-delay:${d}s" viewBox="0 0 40 ${h + 70}" aria-hidden="true"><path d="M20 0 V${h}" stroke="#5a3a1c" stroke-width="1.5"/><g transform="translate(0 ${h})"><rect x="13" y="0" width="14" height="6" rx="1" fill="#c9973a" stroke="#5a3a1c"/>
<ellipse cx="20" cy="26" rx="18" ry="21" fill="#b3261e" stroke="#5a1a12" stroke-width="1.5"/><path d="M20 5 Q8 26 20 47 M20 5 Q32 26 20 47" fill="none" stroke="#7d1f17" stroke-width="1.2"/><ellipse cx="14" cy="20" rx="4" ry="8" fill="#e8584a" opacity=".55"/>
<rect x="13" y="45" width="14" height="5" rx="1" fill="#c9973a" stroke="#5a3a1c"/><path d="M17 50 V66 M20 50 V68 M23 50 V66" stroke="#c9973a" stroke-width="1.5"/></g></svg>`;

export function xmasBanner() {
  return XMAS ? `<div class="xbanner">${FOX}<div><b>雪夜賀歲・聖誕限定</b><small>12/20–12/26　期間開新局，第二季會有戴紅帽的白狐仙送來賀禮</small></div></div>` : '';
}

// 地圖城池（已 translate／scale 到城池座標）：屋頂積雪；國都掛兩盞會晃的燈籠
export function xmasCity(g, t, capital, roofs) {
  if (!XMAS) return;
  g.save(); g.lineCap = 'round'; g.strokeStyle = 'rgba(255,255,255,.95)'; g.lineWidth = 2.6;
  for (const [ry, w] of roofs) { g.beginPath(); g.moveTo(-w * 0.62, ry - 4.2); g.quadraticCurveTo(-w * 0.45, ry - 6.6, -w * 0.33, ry - 7); g.lineTo(w * 0.33, ry - 7); g.quadraticCurveTo(w * 0.45, ry - 6.6, w * 0.62, ry - 4.2); g.stroke(); }
  if (capital) for (const sx of [-15, 15]) {
    const a = Math.sin(t / 650 + sx) * 0.18; g.save(); g.translate(sx, -10); g.rotate(a);
    g.strokeStyle = '#4a3220'; g.lineWidth = 0.9; g.beginPath(); g.moveTo(0, 0); g.lineTo(0, 5); g.stroke();
    g.fillStyle = '#c9973a'; g.fillRect(-2, 4.5, 4, 1.6); g.fillStyle = '#c0392b'; g.strokeStyle = '#6b1a12'; g.lineWidth = 0.8; g.beginPath(); g.ellipse(0, 10, 4.2, 4.8, 0, 0, 7); g.fill(); g.stroke();
    g.fillStyle = `rgba(255,190,90,${0.35 + 0.2 * Math.sin(t / 300 + sx)})`; g.beginPath(); g.ellipse(-1, 9, 1.8, 2.6, 0, 0, 7); g.fill();
    g.fillStyle = '#c9973a'; g.fillRect(-2, 14.6, 4, 1.4); g.restore();
  }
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
  const deco = document.createElement('div'); deco.id = 'xdeco'; deco.innerHTML = LANTERN(26, 0) + LANTERN(70, 0.8) + '<i></i>' + LANTERN(70, 0.4) + LANTERN(26, 1.2); document.body.appendChild(deco);
  snow();
}

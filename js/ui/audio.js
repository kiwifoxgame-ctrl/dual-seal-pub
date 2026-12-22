// 全部以 WebAudio 即時合成：古琴（Karplus-Strong）、笛、鼓。無外部音檔
import { XMAS } from './xmas.js';
let ac = null, mus, sfxG, hushed = false, mode = 'calm', next = 0, beat = 0, phrase = [], cur = 5;
const cache = {}, SC = [50, 52, 55, 57, 59, 62, 64, 67, 69, 71, 74];
export const vol = { m: 0.5, s: 0.7 }; try { const o = JSON.parse(localStorage.getItem('ds_vol') || '{}'); for (const k of ['m', 's']) if (Number.isFinite(o?.[k])) vol[k] = Math.min(1, Math.max(0, o[k])); } catch { /* 設定損毀或無痕模式：用預設音量 */ }
export function initAudio() {
  if (ac) { ac.resume(); return; } try { ac = new AudioContext(); } catch { return; }
  const len = ac.sampleRate * 2, b = ac.createBuffer(2, len, ac.sampleRate), rv = ac.createConvolver(), wet = ac.createGain();
  for (let c = 0; c < 2; c++) { const d = b.getChannelData(c); for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / len) ** 3; }
  rv.buffer = b; wet.gain.value = 0.28; mus = ac.createGain(); sfxG = ac.createGain(); mus.connect(ac.destination); mus.connect(rv); rv.connect(wet).connect(ac.destination); sfxG.connect(ac.destination);
  setVol(); next = ac.currentTime + 0.3; setInterval(sched, 120);
}
export function setVol(m = vol.m, s = vol.s) { vol.m = m; vol.s = s; try { localStorage.setItem('ds_vol', JSON.stringify(vol)); } catch { /* 無痕模式 */ } if (ac) { mus.gain.value = hushed ? 0 : m * 0.8; sfxG.gain.value = s; } }
/** 開場動畫播放中先把配樂關掉（動畫有自己的配樂與旁白），false 時接回來；不動玩家的音量設定 */
export function hush(on) { hushed = on; if (ac) mus.gain.value = on ? 0 : vol.m * 0.8; }
export function setMood(m) { if (m !== mode) { mode = m; beat = 0; } }
const hz = n => 440 * 2 ** ((n - 69) / 12);
function string(n) {
  if (cache[n]) return cache[n]; const sr = ac.sampleRate, N = Math.round(sr / hz(n)), len = sr * 3, b = ac.createBuffer(1, len, sr), d = b.getChannelData(0); let m = 0;
  for (let i = 0; i < N; i++) d[i] = Math.random() * 2 - 1; for (let k = 0; k < 2; k++) for (let i = 1; i < N; i++) d[i] = (d[i] + d[i - 1]) / 2;
  for (let i = N; i < len; i++) d[i] = (d[i - N] + d[Math.max(0, i - N - 1)]) * 0.4985;
  for (let i = 0; i < N * 4; i++) m = Math.max(m, Math.abs(d[i])); for (let i = 0; i < len; i++) d[i] /= m || 1;
  return (cache[n] = b);
}
function pluck(n, t, vol_, out = mus, bend = 0) {
  const s = ac.createBufferSource(), v = ac.createGain(); s.buffer = string(n); if (bend) { s.playbackRate.setValueAtTime(2 ** (-bend / 12), t); s.playbackRate.linearRampToValueAtTime(1, t + 0.22); }
  v.gain.setValueAtTime(vol_, t); v.gain.exponentialRampToValueAtTime(0.001, t + 2.8); s.connect(v).connect(out); s.start(t); s.stop(t + 3);
}
function flute(n, t, d, vol_) {
  const o = ac.createOscillator(), o2 = ac.createOscillator(), l = ac.createOscillator(), lg = ac.createGain(), v = ac.createGain(), h = ac.createGain();
  o.frequency.value = hz(n); o2.frequency.value = hz(n) * 2; h.gain.value = 0.18; l.frequency.value = 5.2; lg.gain.value = hz(n) * 0.008; l.connect(lg); lg.connect(o.frequency); o.connect(v); o2.connect(h).connect(v);
  v.gain.setValueAtTime(0, t); v.gain.linearRampToValueAtTime(vol_, t + 0.18); v.gain.setValueAtTime(vol_, t + d * 0.7); v.gain.linearRampToValueAtTime(0, t + d); v.connect(mus); for (const x of [o, o2, l]) { x.start(t); x.stop(t + d + 0.05); }
}
// 風鈴（聖誕活動「雪夜」期間的平時配樂）：三個不和諧泛音的金屬鈴，高音、很輕、尾音長
function chime(n, t, g) { const f = hz(n); for (const [m, a, d] of [[1, 1, 2.4], [2.76, 0.4, 1.3], [5.4, 0.16, 0.6]]) { const o = ac.createOscillator(), v = ac.createGain(); o.frequency.value = f * m; v.gain.setValueAtTime(0, t); v.gain.linearRampToValueAtTime(g * a, t + 0.006); v.gain.exponentialRampToValueAtTime(0.0005, t + d); o.connect(v).connect(mus); o.start(t); o.stop(t + d + 0.05); } }
function drum(t, g, f = 95, out = mus) { const o = ac.createOscillator(), v = ac.createGain(); o.frequency.setValueAtTime(f, t); o.frequency.exponentialRampToValueAtTime(f * 0.42, t + 0.22); v.gain.setValueAtTime(g, t); v.gain.exponentialRampToValueAtTime(0.001, t + 0.45); o.connect(v).connect(out); o.start(t); o.stop(t + 0.5); }
function noise(t, d, g, f) { const b = ac.createBuffer(1, Math.ceil(ac.sampleRate * d), ac.sampleRate), x = b.getChannelData(0); for (let i = 0; i < x.length; i++) x[i] = (Math.random() * 2 - 1) * (1 - i / x.length) ** 2; const s = ac.createBufferSource(), v = ac.createGain(), q = ac.createBiquadFilter(); s.buffer = b; q.type = 'bandpass'; q.frequency.value = f; v.gain.value = g; s.connect(q).connect(v).connect(sfxG); s.start(t); }
function sched() {
  if (ac.state !== 'running' || vol.m <= 0 || document.hidden) { next = Math.max(next, ac.currentTime + 0.1); return; }
  const r = Math.random;
  while (next < ac.currentTime + 0.5) {
    if (next < ac.currentTime) next = ac.currentTime + 0.05;
    if (mode === 'battle') {
      const q = beat % 8; if ([0, 3, 4, 6].includes(q)) drum(next, q === 0 ? 0.65 : 0.4, q === 0 ? 85 : 120); if (q === 7) drum(next + 0.12, 0.25, 150);
      if (q % 2 === 0 || r() < 0.4) { cur = Math.max(0, Math.min(8, cur + Math.floor(r() * 5) - 2)); pluck(SC[cur] - (q === 0 ? 12 : 0), next, 0.3); } if (beat % 32 === 16) flute(SC[7 + Math.floor(r() * 3)], next, 1.6, 0.05); next += 0.25;
    } else {
      if (beat % 16 === 0) { phrase = Array.from({ length: 16 }, (_, i) => r() < (i % 4 === 0 ? 0.9 : 0.32)); pluck(SC[[0, 2, 3][Math.floor(r() * 3)]] - 12, next, 0.3); }
      if (phrase[beat % 16]) { cur = Math.max(1, Math.min(10, cur + Math.floor(r() * 5) - 2)); pluck(SC[cur], next, 0.16 + r() * 0.14, mus, r() < 0.25 ? 2 : 0); }
      if (XMAS && beat % 16 === 8 && r() < 0.6) { let t = next; const k = 2 + Math.floor(r() * 3); for (let i = 0; i < k; i++) { chime(SC[5 + Math.floor(r() * 6)] + 12, t, 0.028 - i * 0.004); t += 0.08 + r() * 0.14; } }
      if (beat % 32 === 20 && r() < 0.75) { let t = next; for (let i = 0; i < 3; i++) { const d = 0.8 + r() * 1.2; flute(SC[5 + Math.floor(r() * 5)], t, d, 0.04); t += d; } } next += 0.52;
    }
    beat++;
  }
}
const bell = (t, f) => { const o = ac.createOscillator(), v = ac.createGain(); o.type = 'triangle'; o.frequency.value = f; v.gain.setValueAtTime(0.12, t); v.gain.exponentialRampToValueAtTime(0.001, t + 0.16); o.connect(v).connect(sfxG); o.start(t); o.stop(t + 0.2); };
const SFX = {
  stamp: t => { drum(t, 1, 130, sfxG); noise(t, 0.12, 0.8, 700); }, click: t => noise(t, 0.04, 0.35, 2200), coin: t => [0, 1, 2].forEach(i => bell(t + i * 0.05, 1900 + i * 400)), bad: t => { drum(t, 0.7, 70, sfxG); drum(t + 0.18, 0.5, 60, sfxG); },
  good: t => [62, 67, 71, 74].forEach((n, i) => pluck(n, t + i * 0.09, 0.3, sfxG)), war: t => [0, 1, 2, 3, 4].forEach(i => drum(t + i * 0.13, 0.5 + i * 0.1, 90, sfxG)), memo: t => pluck(76, t, 0.35, sfxG),
  hit: t => noise(t, 0.07, 0.3, 1400 + Math.random() * 1500), arrow: t => noise(t, 0.14, 0.16, 3800), stone: t => { noise(t, 0.25, 0.5, 260); drum(t, 0.4, 60, sfxG); },
};
export function sfx(k) { if (ac && ac.state === 'running' && SFX[k]) SFX[k](ac.currentTime); }

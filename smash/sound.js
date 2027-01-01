/* 소리: 모두 그 자리에서 만들어 써서 파일이 없어요 */
let c = null, master, noise, musicGain, muted = false;
try { muted = localStorage.getItem('mkjSkiSound') === 'off'; } catch (e) {} // 소리 켜기/끄기는 쌩쌩 스키와 같이 써요
const hz = m => 440 * 2 ** ((m - 69) / 12);
function tone(m, at, len, vol, type = 'triangle', to, dest = master) {
  const o = c.createOscillator(), g = c.createGain(), t = c.currentTime + at;
  o.type = type; o.frequency.setValueAtTime(hz(m), t); if (to != null) o.frequency.exponentialRampToValueAtTime(hz(to), t + len);
  g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + 0.008); g.gain.exponentialRampToValueAtTime(0.0001, t + len);
  o.connect(g); g.connect(dest); o.start(t); o.stop(t + len + 0.03);
}
function puff(freq, len, vol, type = 'lowpass', to) {
  const s = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain(), t = c.currentTime;
  s.buffer = noise; f.type = type; f.frequency.setValueAtTime(freq, t); if (to) f.frequency.exponentialRampToValueAtTime(to, t + len);
  g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0001, t + len); s.connect(f); f.connect(g); g.connect(master); s.start(t, Math.random()); s.stop(t + len);
}
/* 배경 음악: 둥둥 북소리에 얹은 다섯 음 가락 */
const BASS = [45, 45, 48, 50, 45, 45, 52, 50], LEAD = [69, 0, 72, 74, 0, 76, 0, 74, 72, 0, 69, 0, 67, 69, 0, 0, 76, 0, 79, 81, 0, 79, 76, 0, 74, 76, 74, 72, 69, 0, 0, 0];
let step = 0, nextAt = 0, timer = 0;
function music() {
  while (nextAt < c.currentTime + 0.25) {
    const at = Math.max(0, nextAt - c.currentTime), i = step % 32;
    if (i % 4 === 0) { tone(BASS[i >> 2], at, 0.32, 0.2, 'triangle', null, musicGain); tone(BASS[i >> 2] + 12, at + 0.15, 0.12, 0.06, 'triangle', null, musicGain); }
    if (i % 8 === 0 || i % 8 === 3 || i % 8 === 6) tone(38, at, 0.2, 0.3, 'sine', 26, musicGain);
    if (LEAD[i]) { tone(LEAD[i], at, 0.26, 0.075, 'triangle', null, musicGain); if ((step >> 5) % 2) tone(LEAD[i] - 12, at, 0.2, 0.05, 'square', null, musicGain); }
    step++; nextAt += 0.145;
  }
}
export const sound = {
  get muted() { return muted; },
  init() {
    if (c) { c.resume(); return; } const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return;
    c = new AC(); master = c.createGain(); master.gain.value = muted ? 0 : 0.8; const comp = c.createDynamicsCompressor(); master.connect(comp); comp.connect(c.destination);
    noise = c.createBuffer(1, c.sampleRate * 2, c.sampleRate); const d = noise.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    musicGain = c.createGain(); musicGain.gain.value = 0.7; musicGain.connect(master);
  },
  toggle() { muted = !muted; try { localStorage.setItem('mkjSkiSound', muted ? 'off' : 'on'); } catch (e) {} if (c) master.gain.value = muted ? 0 : 0.8; },
  music(on) { if (!c) return; clearInterval(timer); timer = 0; if (on) { step = 0; nextAt = c.currentTime + 0.05; timer = setInterval(music, 80); } },
  whoosh() { if (c) puff(700, 0.16, 0.25, 'bandpass', 2200); },
  crack(n) { if (c) { puff(2600, 0.09, 1, 'bandpass', 900); puff(700, 0.2, 0.9, 'lowpass', 120); tone(50, 0, 0.16, 0.4, 'triangle', 34); tone(72 + [0, 2, 4, 7, 9, 12, 14, 16][n], 0.03, 0.18, 0.1, 'sine'); } },
  tile(n) { if (c) { puff(3800, 0.07, 0.7, 'bandpass', 1800); puff(900, 0.14, 0.7, 'lowpass', 200); tone(60 + n % 12, 0, 0.12, 0.2, 'triangle', 44); } },
  jar() { if (c) { puff(4200, 0.35, 0.8, 'highpass'); puff(800, 0.5, 1, 'lowpass', 90); [67, 63, 58].forEach((m, i) => tone(m, 0.1 + i * 0.14, 0.3, 0.16)); } },
  gold() { if (c) [79, 83, 86, 91, 95].forEach((m, i) => tone(m, i * 0.06, 0.35, 0.14)); },
  miss() { if (c) tone(62, 0, 0.16, 0.1, 'triangle', 55); },
  round() { if (c) [62, 69, 74, 78].forEach((m, i) => tone(m, i * 0.09, 0.4, 0.16)); },
  step(n) { if (c) tone(79 + n * 2, 0, 0.25, 0.16, 'sine'); },
  tick() { if (c) tone(84, 0, 0.12, 0.15, 'sine'); },
  count(go) { if (c) tone(go ? 86 : 74, 0, go ? 0.6 : 0.2, 0.25); },
  win() { if (c) [74, 78, 81, 86, 81, 86, 90].forEach((m, i) => tone(m, i * 0.12, 0.5, 0.18)); },
  lose() { if (c) [74, 71, 69, 66, 62].forEach((m, i) => tone(m, i * 0.17, 0.45, 0.16)); },
};

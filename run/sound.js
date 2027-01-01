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
/* 배경 음악: 운동회처럼 통통 튀는 가락. 빨리 달리면 가락도 빨라져요 */
const BASS = [43, 50, 47, 50, 45, 50, 48, 50], LEAD = [79, 0, 79, 81, 83, 0, 79, 0, 81, 0, 78, 0, 74, 0, 0, 0, 79, 0, 79, 81, 83, 0, 86, 0, 84, 81, 78, 81, 79, 0, 0, 0];
let step = 0, nextAt = 0, timer = 0, pace = 0;
function music() {
  while (nextAt < c.currentTime + 0.2) {
    const at = Math.max(0, nextAt - c.currentTime), i = step % 32;
    if (i % 2 === 0) tone(BASS[(i >> 1) % 8], at, 0.16, 0.2, 'triangle', null, musicGain);
    if (i % 4 === 2) tone(91, at, 0.03, 0.03, 'square', null, musicGain);
    if (LEAD[i]) tone(LEAD[i], at, 0.15, 0.07, 'triangle', null, musicGain);
    step++; nextAt += 0.15 - pace * 0.045;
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
  pace(p) { pace = p; },
  foot(p) { if (c) puff(260 + p * 160, 0.07, 0.28 + p * 0.25, 'lowpass', 90); },
  fire() { if (c) { puff(500, 0.6, 0.7, 'bandpass', 2600); [74, 79, 83].forEach((m, i) => tone(m, i * 0.06, 0.3, 0.14)); } },
  crowd(len = 1.6) { if (c) { puff(900, len, 0.55, 'bandpass', 1500); puff(1700, len * 0.8, 0.25, 'bandpass', 1200); } },
  whistle() { if (c) [0, 0.05, 0.1, 0.15, 0.2, 0.25].forEach((t, i) => tone(i % 2 ? 99 : 97, t, 0.07, 0.1, 'square')); },
  pass() { if (c) [79, 83, 86].forEach((m, i) => tone(m, i * 0.07, 0.25, 0.13)); },
  round() { if (c) [62, 69, 74, 78].forEach((m, i) => tone(m, i * 0.09, 0.4, 0.16)); },
  step(n) { if (c) tone(79 + n * 2, 0, 0.25, 0.16, 'sine'); },
  tick() { if (c) tone(84, 0, 0.12, 0.15, 'sine'); },
  count(go) { if (c) tone(go ? 86 : 74, 0, go ? 0.6 : 0.2, 0.25); },
  win() { if (c) [74, 78, 81, 86, 81, 86, 90].forEach((m, i) => tone(m, i * 0.12, 0.5, 0.18)); },
  lose() { if (c) [74, 71, 69, 66, 62].forEach((m, i) => tone(m, i * 0.17, 0.45, 0.16)); },
};

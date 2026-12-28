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
/* 배경 음악: 다섯 음으로 만든 네 마디 가락 */
const BASS = [50, 57, 55, 57, 47, 54, 50, 57], LEAD = [74, 0, 76, 78, 81, 0, 78, 0, 76, 0, 74, 71, 74, 0, 0, 0, 71, 0, 74, 76, 78, 0, 76, 0, 74, 0, 71, 69, 71, 0, 0, 0];
let step = 0, nextAt = 0, timer = 0;
function music() {
  while (nextAt < c.currentTime + 0.25) {
    const at = Math.max(0, nextAt - c.currentTime), i = step % 32;
    if (i % 4 === 0) { tone(BASS[i >> 2], at, 0.32, 0.2, 'triangle', null, musicGain); tone(BASS[i >> 2] + 12, at + 0.15, 0.12, 0.06, 'triangle', null, musicGain); }
    if (LEAD[i]) { tone(LEAD[i], at, 0.26, 0.075, 'triangle', null, musicGain); if ((step >> 5) % 2) tone(LEAD[i] - 12, at, 0.2, 0.05, 'square', null, musicGain); }
    step++; nextAt += 0.15;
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
  toss() { if (c) puff(900, 0.22, 0.4, 'bandpass', 2600); },
  foeToss() { if (c) puff(1800, 0.3, 0.22, 'bandpass', 700); },
  splat() { if (c) puff(1500, 0.16, 0.4, 'lowpass', 300); },
  hit(n) { if (c) { puff(2400, 0.2, 0.7, 'lowpass', 400); const k = Math.min(n, 6); tone(74 + k * 2, 0, 0.2, 0.16); tone(81 + k * 2, 0.06, 0.26, 0.13); } },
  dodge() { if (c) tone(79, 0, 0.14, 0.09, 'sine', 86); },
  clash() { if (c) { puff(3000, 0.25, 0.6, 'lowpass', 500); tone(88, 0, 0.3, 0.12, 'sine'); } },
  hurt() { if (c) { puff(520, 0.5, 1); tone(57, 0, 0.4, 0.3, 'triangle', 38); } },
  round() { if (c) [62, 69, 74, 78].forEach((m, i) => tone(m, i * 0.09, 0.4, 0.16)); },
  step(n) { if (c) tone(79 + n * 2, 0, 0.25, 0.16, 'sine'); },
  tick() { if (c) tone(84, 0, 0.12, 0.15, 'sine'); },
  count(go) { if (c) tone(go ? 86 : 74, 0, go ? 0.6 : 0.2, 0.25); },
  win() { if (c) [74, 78, 81, 86, 81, 86, 90].forEach((m, i) => tone(m, i * 0.12, 0.5, 0.18)); },
  lose() { if (c) [74, 71, 69, 66, 62].forEach((m, i) => tone(m, i * 0.17, 0.45, 0.16)); },
};

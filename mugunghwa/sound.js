/* 소리: 모두 그 자리에서 만들어 써서 파일이 없어요 */
let c = null, master, noise, muted = false;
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
const TUNE = [69, 69, 69, 64, 64, 69, 69, 67, 64, 62]; // 무 궁 화 꽃 이 피 었 습 니 다
export const sound = {
  get muted() { return muted; },
  init() {
    if (c) { c.resume(); return; } const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return;
    c = new AC(); master = c.createGain(); master.gain.value = muted ? 0 : 0.8; const comp = c.createDynamicsCompressor(); master.connect(comp); comp.connect(c.destination);
    noise = c.createBuffer(1, c.sampleRate * 2, c.sampleRate); const d = noise.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  },
  toggle() { muted = !muted; try { localStorage.setItem('mkjSkiSound', muted ? 'off' : 'on'); } catch (e) {} if (c) master.gain.value = muted ? 0 : 0.8; },
  /* 한 글자 부르기: 판이 올라갈수록 음이 높아져요 */
  word(i, round) { if (c) { const m = TUNE[i] + round * 2; tone(m, 0, 0.24, 0.24, 'triangle'); tone(m + 12, 0, 0.16, 0.07, 'sine'); tone(m - 12, 0, 0.2, 0.1, 'sine'); } },
  turn() { if (c) { puff(700, 0.3, 0.5, 'bandpass', 2600); tone(81, 0.16, 0.16, 0.2, 'square', 88); } },
  caught() { if (c) { tone(76, 0, 0.16, 0.16, 'square'); tone(76, 0.18, 0.16, 0.16, 'square'); tone(64, 0.36, 0.6, 0.22, 'triangle', 48); } },
  slip() { if (c) tone(74, 0, 0.35, 0.12, 'triangle', 57); },
  touch() { if (c) { puff(1800, 0.12, 0.6, 'bandpass'); [79, 83, 86, 91].forEach((m, i) => tone(m, 0.06 + i * 0.08, 0.4, 0.17)); } },
  round() { if (c) [62, 69, 74, 78].forEach((m, i) => tone(m, i * 0.09, 0.4, 0.16)); },
  step(n) { if (c) tone(79 + n * 2, 0, 0.25, 0.16, 'sine'); },
  tick() { if (c) tone(84, 0, 0.12, 0.15, 'sine'); },
  count(go) { if (c) tone(go ? 86 : 74, 0, go ? 0.6 : 0.2, 0.25); },
  win() { if (c) [74, 78, 81, 86, 81, 86, 90].forEach((m, i) => tone(m, i * 0.12, 0.5, 0.18)); },
  lose() { if (c) [74, 71, 69, 66, 62].forEach((m, i) => tone(m, i * 0.17, 0.45, 0.16)); },
};

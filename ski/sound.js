/* 소리: 모두 그 자리에서 만들어 써서 파일이 없어요 */
let c = null, master, windGain, windFilter, carveGain, noise, musicGain;
let muted = false;
try { muted = localStorage.getItem('mkjSkiSound') === 'off'; } catch (e) {}
const hz = m => 440 * 2 ** ((m - 69) / 12);

function loop(filterType, freq, q) {
  const s = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain();
  s.buffer = noise; s.loop = true; f.type = filterType; f.frequency.value = freq; f.Q.value = q; g.gain.value = 0;
  s.connect(f); f.connect(g); g.connect(master); s.start();
  return [g, f];
}
function tone(m, at, len, vol, type = 'triangle', to, dest = master) {
  const o = c.createOscillator(), g = c.createGain(), t = c.currentTime + at;
  o.type = type; o.frequency.setValueAtTime(hz(m), t);
  if (to != null) o.frequency.exponentialRampToValueAtTime(hz(to), t + len);
  g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + 0.008);
  g.gain.exponentialRampToValueAtTime(0.0001, t + len);
  o.connect(g); g.connect(dest); o.start(t); o.stop(t + len + 0.03);
}
function puff(freq, len, vol, type = 'lowpass') {
  const s = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain(), t = c.currentTime;
  s.buffer = noise; f.type = type; f.frequency.value = freq;
  g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0001, t + len);
  s.connect(f); f.connect(g); g.connect(master); s.start(t, Math.random()); s.stop(t + len);
}

/* 배경 음악: 네 마디를 되풀이 */
const CHORDS = [[48, 64, 67, 72], [45, 60, 64, 69], [41, 60, 65, 69], [43, 59, 62, 67]];
const LEAD = [76, 0, 79, 76, 0, 74, 72, 0, 72, 0, 76, 74, 0, 72, 69, 0, 72, 0, 77, 76, 0, 74, 72, 0, 74, 0, 79, 77, 0, 74, 71, 0];
let step = 0, nextAt = 0, timer = 0;
function music() {
  while (nextAt < c.currentTime + 0.25) {
    const at = Math.max(0, nextAt - c.currentTime), i = step % 32, ch = CHORDS[i >> 3];
    if (i % 4 === 0) tone(ch[0], at, 0.3, 0.2, 'triangle', null, musicGain);
    if (i % 2 === 1) for (const n of ch.slice(1)) tone(n, at, 0.12, 0.045, 'triangle', null, musicGain);
    if (LEAD[i] && (step >> 5) % 2 === 1) tone(LEAD[i], at, 0.22, 0.08, 'square', null, musicGain);
    step++; nextAt += 0.158;
  }
}

export const sound = {
  get muted() { return muted; },
  init() {
    if (c) { c.resume(); return; }
    const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return;
    c = new AC(); master = c.createGain(); master.gain.value = muted ? 0 : 0.8;
    const comp = c.createDynamicsCompressor(); master.connect(comp); comp.connect(c.destination);
    noise = c.createBuffer(1, c.sampleRate * 2, c.sampleRate);
    const d = noise.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    musicGain = c.createGain(); musicGain.gain.value = 0.7; musicGain.connect(master);
    [windGain, windFilter] = loop('bandpass', 500, 0.6);
    [carveGain] = loop('highpass', 2600, 0.5);
  },
  toggle() {
    muted = !muted; try { localStorage.setItem('mkjSkiSound', muted ? 'off' : 'on'); } catch (e) {}
    if (c) master.gain.value = muted ? 0 : 0.8;
  },
  music(on) {
    if (!c) return; clearInterval(timer); timer = 0;
    if (on) { step = 0; nextAt = c.currentTime + 0.05; timer = setInterval(music, 80); }
  },
  ride(speed, carve) {
    if (!c) return; const t = c.currentTime;
    windGain.gain.setTargetAtTime(speed * 0.006, t, 0.1); windFilter.frequency.setTargetAtTime(300 + speed * 35, t, 0.1);
    carveGain.gain.setTargetAtTime(carve * 0.09, t, 0.05);
  },
  star(n) { if (c) { tone(79 + [0, 2, 4, 7, 9, 12][Math.min(n, 5)], 0, 0.25, 0.16, 'sine'); tone(91 + [0, 2, 4, 7, 9, 12][Math.min(n, 5)], 0.05, 0.25, 0.08, 'sine'); } },
  gate() { if (c) [72, 76, 79].forEach((m, i) => tone(m, i * 0.05, 0.3, 0.13)); },
  trick() { if (c) [76, 81, 84, 88].forEach((m, i) => tone(m, i * 0.06, 0.3, 0.13)); },
  jump() { if (c) { tone(60, 0, 0.28, 0.2, 'sine', 79); puff(1800, 0.2, 0.2); } },
  land() { if (c) puff(700, 0.25, 0.5); },
  crash() { if (c) { puff(420, 0.6, 1); tone(55, 0, 0.45, 0.3, 'triangle', 36); } },
  count(go) { if (c) tone(go ? 84 : 72, 0, go ? 0.6 : 0.2, 0.25); },
  tick() { if (c) tone(84, 0, 0.12, 0.15, 'sine'); },
  finish() { if (c) [72, 76, 79, 84, 79, 84, 88].forEach((m, i) => tone(m, i * 0.12, 0.5, 0.18)); },
};

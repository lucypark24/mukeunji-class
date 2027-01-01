/* 달리기: 빠르기 규칙과 그림. 화면 높이를 1000으로 봐요 */
import { sound } from './sound.js';

export const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
/* 규칙: GOAL 거리(m), LEG 이어달리기 한 사람 시간(초), LIMIT 100미터를 기다려 주는 시간(초), TOP 가장 빠른 속도(초속 m) */
export const GOAL = 100, LEG = 10, LIMIT = 60, TOP = 7.2;
const FIRE = 1.15, FIRE_AT = 0.72, FIRE_IN = 1.2; // 힘이 FIRE_AT을 FIRE_IN초 넘기면 불꽃 달리기(속도 1.15배)
const FIRST = 24; // 기록이 아직 없을 때 마우스도령이 100미터를 뛰는 시간(초)
export const COLORS = ['#e8432e', '#2f6bd8', '#1f9d5c', '#f2a900', '#8a4fd0', '#ef6fa5', '#15a3b5', '#8a5a34']; // 모둠 바통 색
const PX = 92, NEAR = 905, FAR = 746, NOSE = 300; // 1m의 너비, 묵은지와 마우스도령이 밟는 높이, 몸 가운데에서 코끝까지
const rnd = (a, b) => a + Math.random() * (b - a), mix = (a, b, k) => a + (b - a) * k;

const img = {}; for (const n of ['runner', 'dr']) { img[n] = new Image(); img[n].src = `assets/${n}.webp`; }
const ready = i => i.complete && i.naturalWidth;

export class Race {
  /* ui: { cheer(글), tip(종류), hud(), over(끝까지 갔나), leg() } */
  constructor(ui) { this.ui = ui; this.state = 'demo'; this.clock = 0; this.power = 0; this.tiles = {}; this.size(1600, 900, 1, true); this.reset('demo'); }
  size(w, h, scale, demo) {
    this.W = w * 1000 / h; this.hx = demo && w > h ? this.W * 0.7 : this.W * 0.42; this.s = Math.min(demo ? 0.58 : 0.51, this.W * 0.5 / 824); this.paint(Math.min(1.2, scale));
  }
  /* best: { t: 걸린 시간, log: 0.5초마다 달린 거리 } 가 있으면 마우스도령이 그대로 달려요 */
  reset(mode, best) { Object.assign(this, { mode, best, flags: [], color: mode === 'relay' ? COLORS[0] : null, bits: [], log: [0], t: 0, top: 0, rd: 0, tips: new Set(), cheers: 0, full: false }); this.d = mode === 'demo' ? 20 : 0; this.stand(); }
  stand() { this.v = 0; this.hot = 0; this.fire = false; this.fires = 0; this.power = 0; this.phase = 0.6; this.rp = 0; this.legT = 0; }
  nextTeam(color, flags) { this.color = color; this.flags = flags.map(f => ({ ...f })); this.d = 0; this.top = 0; this.stand(); }

  rivalAt(t) {
    const b = this.best; if (!b) return GOAL * clamp(t - 0.35, 0, FIRST) / (FIRST - 0.35);
    const i = Math.floor(t * 2); if (i + 1 < b.log.length) return mix(b.log[i], b.log[i + 1], t * 2 - i);
    const k = b.log.length - 1; return mix(b.log[k], GOAL, clamp((t - k / 2) / Math.max(0.01, b.t - k / 2), 0, 1));
  }

  /* ---------- 움직이기 ---------- */
  step(dt) {
    const run = this.state === 'run', demo = this.state === 'demo', p = demo ? 0.62 + Math.sin(this.clock * 0.7) * 0.2 : run ? this.power : 0;
    this.hot = clamp(this.hot + (p > FIRE_AT ? dt : -dt * 2.5), 0, FIRE_IN + 0.5); const was = this.fire; this.fire = (run || demo) && this.hot > (was ? 0.3 : FIRE_IN);
    if (run && this.fire && !was) { sound.fire(); if (!this.fires++) this.ui.cheer('불꽃 달리기!'); }
    const want = p > 0.01 ? TOP * p ** 0.7 * (this.fire ? FIRE : 1) : 0, tau = want > this.v ? 0.75 : run || demo ? 0.5 : 0.35;
    this.v += (want - this.v) * (1 - Math.exp(-dt / tau)); if (this.v < 0.03) this.v = 0; const d0 = this.d; this.d += this.v * dt; this.top = Math.max(this.top, this.v);
    const steps = this.phase; if (this.v) this.phase += dt * (4.5 + this.v * 2.5) * Math.min(1, this.v / 0.8); if (Math.floor(steps / Math.PI) !== Math.floor(this.phase / Math.PI) && this.v > 0.6) { if (run) sound.foot(this.v / TOP); this.dust(); }
    sound.pace(run ? clamp(this.v / TOP, 0, 1) : 0);
    if (!run) return;
    this.t += dt; this.legT += dt;
    if (this.t > 0.15) this.hint('start');
    if (this.mode === 'solo') {
      if (this.t >= this.log.length / 2) this.log.push(Math.round(this.d * 100) / 100);
      const r0 = this.rd, rt = this.rivalAt(this.t); this.rv = (rt - r0) / dt; this.rd = rt; this.rp += dt * (this.rv > 0.1 ? 4.5 + this.rv * 2.5 : 0);
      if (d0 < 50 && this.d >= 50) { this.ui.cheer('절반 왔어요!'); sound.crowd(); } if (d0 < 80 && this.d >= 80) { this.ui.cheer('조금만 더!'); sound.crowd(); }
      if (this.d >= GOAL) { this.t -= (this.d - GOAL) / Math.max(this.v, 0.1); this.finish(true); } else if (this.t > LIMIT) this.finish(false);
    } else {
      for (const f of this.flags) if (!f.passed && this.d > f.d) { f.passed = true; this.ui.cheer(`${f.name}을 앞질렀어요!`); sound.pass(); }
      if (this.legT >= LEG) { this.state = 'rest'; this.fire = false; sound.whistle(); this.ui.leg(); }
    }
  }
  hint(k) { if (!this.tips.has(k)) { this.tips.add(k); this.ui.tip(k); } }
  finish(full) { this.state = 'end'; this.full = full; if (full) this.confetti(); this.ui.over(full); }
  dust() { for (let i = 0; i < 2; i++) this.bits.push({ k: 'dust', x: this.hx - 30 + rnd(-20, 20), y: NEAR - 4, vx: -this.v * PX * 0.5 + rnd(-40, 40), vy: rnd(-70, -20), r: rnd(9, 20) * (0.5 + this.v / TOP), t: 0, life: 0.45 }); }
  confetti() { for (let i = 0; i < 110; i++) this.bits.push({ k: 'paper', x: rnd(0, this.W), y: rnd(-500, 0), vx: rnd(-60, 60), vy: rnd(260, 460), r: rnd(9, 17), a: rnd(0, 6), va: rnd(-7, 7), c: COLORS[i % 8], t: 0, life: 4 }); }

  /* ---------- 미리 그려 두는 배경: 산, 은행나무, 응원석 ---------- */
  paint(k) {
    const make = (w, h, f) => { const cv = document.createElement('canvas'); cv.width = Math.round(w * k); cv.height = Math.round(h * k); const c = cv.getContext('2d'); c.scale(cv.width / w, cv.height / h); f(c, w, h); return { cv, w, h }; };
    let seed = 7; const r = (a = 1, b = 0) => { seed = (seed * 16807) % 2147483647; return b + (seed / 2147483647) * (a - b); };
    const wrap = (w, x, f) => { for (const o of [-w, 0, w]) f(x + o); };
    this.tiles.hill = make(2000, 300, (c, w, h) => {
      for (const [col, base, amp, n] of [['#a9cfd6', 120, 70, 2], ['#86b98f', 190, 45, 3]]) { c.fillStyle = col; c.beginPath(); c.moveTo(0, h); for (let x = 0; x <= w; x += 20) c.lineTo(x, base - Math.sin(x / w * 6.2832 * n + n) * amp - Math.sin(x / w * 6.2832 * n * 2) * amp * 0.35); c.lineTo(w, h); c.fill(); }
    });
    this.tiles.tree = make(1800, 440, (c, w, h) => {
      for (let i = 0; i < 8; i++) { const x = i * 225 + r(70), big = r(1.15, 0.85), y = h - 20; wrap(w, x, X => {
        c.fillStyle = '#7a4f33'; c.beginPath(); c.moveTo(X - 15 * big, y + 20); c.lineTo(X - 8 * big, y - 190 * big); c.lineTo(X + 8 * big, y - 190 * big); c.lineTo(X + 15 * big, y + 20); c.fill();
        for (const [col, dx, s] of [['#e59a12', 0, 1], ['#f7b924', -10, 0.84], ['#ffd452', -22, 0.52]]) { c.fillStyle = col; c.beginPath(); for (const [ax, ay, ar] of [[0, -250, 72], [-58, -195, 62], [58, -195, 62], [0, -165, 66]]) { const px = X + (ax * s + dx) * big, py = y + (-205 + (ay + 205) * s - (1 - s) * 22) * big; c.moveTo(px + ar * s * big, py); c.arc(px, py, ar * s * big, 0, 7); } c.fill(); }
      }); }
    });
    const hair = ['#2b1d1a', '#4a2f22', '#1d1a22', '#6a3f25'], shirt = ['#e8432e', '#2f6bd8', '#1f9d5c', '#f2a900', '#8a4fd0', '#ef6fa5', '#fffaf0'];
    const fans = odd => make(2400, 210, (c, w, h) => {
      for (let i = odd; i < 32; i += 2) { const x = i * 75 + 37, y = h - 62 - (i % 4 < 2 ? 26 : 0), col = shirt[Math.floor(r(7))], hc = hair[Math.floor(r(4))], up = r() < 0.55;
        c.lineCap = 'round'; c.strokeStyle = col; c.lineWidth = 19; c.beginPath(); if (up) { c.moveTo(x - 24, y + 52); c.lineTo(x - 41, y - 8); c.moveTo(x + 24, y + 52); c.lineTo(x + 41, y - 8); } else { c.moveTo(x - 24, y + 52); c.lineTo(x - 40, y + 88); c.moveTo(x + 24, y + 52); c.lineTo(x + 37, y + 2); } c.stroke();
        c.fillStyle = '#ffdcbd'; for (const [hx, hy] of up ? [[-43, -20], [43, -20]] : [[38, -10]]) { c.beginPath(); c.arc(x + hx, y + hy, 11, 0, 7); c.fill(); }
        c.fillStyle = col; c.beginPath(); c.roundRect(x - 33, y + 34, 66, 130, 26); c.fill();
        if (i % 3 === 0) { c.fillStyle = hc; c.beginPath(); c.roundRect(x - 35, y - 10, 70, 62, 22); c.fill(); }
        c.fillStyle = '#ffdcbd'; c.beginPath(); c.arc(x, y + 8, 31, 0, 7); c.fill(); c.fillStyle = hc; c.beginPath(); c.arc(x, y + 2, 34, Math.PI * 0.98, Math.PI * 2.02); c.quadraticCurveTo(x, y - 20, x - 34, y + 2); c.fill();
        c.fillStyle = '#3a2420'; c.beginPath(); c.arc(x - 11, y + 10, 3.6, 0, 7); c.arc(x + 11, y + 10, 3.6, 0, 7); c.fill(); c.fillStyle = '#c8402f'; c.beginPath(); c.arc(x, y + 19, 8, 0, Math.PI); c.fill();
      }
    });
    this.tiles.fanA = fans(0); this.tiles.fanB = fans(1);
    this.tiles.wall = make(2400, 92, (c, w, h) => { const words = ['힘내라!', '달려라 달려', '팔을 더 크게', '불꽃 묵은지'], cols = ['#21386b', '#c93a26', '#21386b', '#167a5b']; words.forEach((t, i) => { c.fillStyle = cols[i]; c.fillRect(i * 600, 0, 600, h); c.fillStyle = '#fff'; c.font = '400 52px "Black Han Sans","Noto Sans KR",sans-serif'; c.textAlign = 'center'; c.fillText(t, i * 600 + 300, 64); }); c.fillStyle = '#fff4dc'; c.fillRect(0, 0, w, 7); });
  }
  strip(c, tile, x, y) { const { cv, w, h } = tile; let X = -(((x % w) + w) % w); for (; X < this.W; X += w - 0.5) c.drawImage(cv, X, y, w, h); }

  /* ---------- 그리기 ---------- */
  draw(c, dt) {
    this.clock += dt; const { W } = this, S = c.canvas.height / 1000, cam = this.d * PX - this.hx - NOSE * this.s, t = this.clock; c.setTransform(S, 0, 0, S, 0, 0);
    const g = c.createLinearGradient(0, 0, 0, 520); g.addColorStop(0, '#5fb6e8'); g.addColorStop(1, '#dff3f2'); c.fillStyle = g; c.fillRect(0, 0, W, 1000);
    this.strip(c, this.tiles.hill, cam * 0.05, 250); this.strip(c, this.tiles.tree, cam * 0.3, 118);
    c.fillStyle = '#5d9d57'; c.fillRect(0, 540, W, 160);
    const jump = 6 + clamp(this.v / TOP, 0, 1) * 16; this.strip(c, this.tiles.fanA, cam * 0.8, 430 - Math.abs(Math.sin(t * 5)) * jump); this.strip(c, this.tiles.fanB, cam * 0.8, 430 - Math.abs(Math.sin(t * 5 + 1.6)) * jump);
    this.bunting(c, cam * 0.8); this.strip(c, this.tiles.wall, cam * 0.8, 594);
    c.fillStyle = '#76b862'; c.fillRect(0, 684, W, 44); this.track(c, cam);
    const X = m => m * PX - cam;
    for (const f of this.flags) this.flag(c, X(f.d), f);
    if (this.mode === 'solo') this.rival(c, X(this.rd) - 60);
    this.runner(c, this.hx, NEAR, this.s);
    if (this.mode === 'solo') this.gate(c, X(GOAL), '도착', true);
    this.bits = this.bits.filter(b => { b.t += dt; b.x += b.vx * dt; b.y += b.vy * dt; if (b.k === 'dust') { c.globalAlpha = 0.6 * (1 - b.t / b.life); c.fillStyle = '#ffe2cf'; c.beginPath(); c.arc(b.x, b.y, b.r * (1 + b.t * 2), 0, 7); c.fill(); } else { b.a += b.va * dt; c.globalAlpha = clamp((b.life - b.t) * 2, 0, 1); c.fillStyle = b.c; c.save(); c.translate(b.x, b.y); c.rotate(b.a); c.scale(1, Math.cos(b.a * 1.7)); c.fillRect(-b.r, -b.r * 0.6, b.r * 2, b.r * 1.2); c.restore(); } return b.t < b.life; }); c.globalAlpha = 1;
  }
  bunting(c, x) { // 알록달록 깃발 줄
    const gap = 560, from = Math.floor(x / gap); c.lineWidth = 4; for (let i = from; i * gap - x < this.W; i++) { const X = i * gap - x, at = k => [X + k * gap, 236 + Math.sin(k * Math.PI) * 66]; c.strokeStyle = '#fffaf0'; c.beginPath(); for (let k = 0; k <= 1.001; k += 0.1) c.lineTo(...at(k)); c.stroke(); for (let n = 0; n < 9; n++) { const [px, py] = at((n + 0.5) / 9), w = Math.sin(this.clock * 4 + n) * 5; c.fillStyle = COLORS[(n + i * 3 + 800) % 6]; c.beginPath(); c.moveTo(px - 19, py - 2); c.lineTo(px + 19, py - 2); c.lineTo(px + w, py + 42); c.fill(); } c.fillStyle = '#fffaf0'; c.fillRect(X - 5, 226, 10, 370); }
  }
  track(c, cam) {
    const { W } = this; c.fillStyle = '#d4593c'; c.fillRect(0, 722, W, 278); c.fillStyle = '#c64e33'; for (let i = Math.floor(cam / 210) - 1; i * 210 - cam < W + 200; i++) for (const [y, o, l] of [[748, 0, 60], [812, 120, 90], [868, 40, 70], [942, 150, 110], [978, 20, 80]]) c.fillRect(i * 210 + o - cam, y, l, 6);
    c.fillStyle = '#fff4e6'; c.fillRect(0, 722, W, 7); c.fillRect(0, 832, W, 6); c.fillRect(0, 960, W, 8);
    if (this.mode === 'demo') return;
    const last = this.mode === 'solo' ? GOAL / 10 : 1e9; c.textAlign = 'center'; for (let n = Math.max(0, Math.floor(cam / PX / 10)); n * 10 * PX - cam < W + 120 && n <= last; n++) { const x = n * 10 * PX - cam, edge = n === 0 || n === last; c.fillStyle = '#fff4e6'; c.beginPath(); const w = edge ? 20 : 7; c.moveTo(x + 24, 722); c.lineTo(x + 24 + w, 722); c.lineTo(x - 46 + w, 968); c.lineTo(x - 46, 968); c.fill();
      if (n && n !== last) { c.fillStyle = '#fff4dc'; c.beginPath(); c.roundRect(x - 34, 682, 116, 54, 12); c.fill(); c.fillStyle = '#21386b'; c.font = '900 36px "Noto Sans KR",sans-serif'; c.fillText(n * 10 + 'm', x + 24, 722); } }
    if (cam < 0 || cam < W) this.gate(c, -cam, '출발');
  }
  gate(c, x, text, front) { // 출발문은 사람 뒤, 도착 테이프는 사람 앞
    if (x < -300 || x > this.W + 300) return; const top = 330;
    c.fillStyle = '#fff4dc'; c.fillRect(x + 17, top, 16, 400); if (!front) { c.fillStyle = '#21386b'; c.beginPath(); c.roundRect(x - 85, top - 66, 220, 92, 14); c.fill(); }
    else { if (!this.full) { c.fillStyle = '#e8432e'; c.beginPath(); c.moveTo(x + 24, 690); c.lineTo(x + 24, 704); c.lineTo(x - 46, 824); c.lineTo(x - 46, 806); c.fill(); } c.fillStyle = '#fff4dc'; c.fillRect(x - 56, top + 50, 20, 918 - top); c.fillStyle = '#e8432e'; c.beginPath(); c.roundRect(x - 125, top - 66, 230, 118, 14); c.fill(); }
    c.fillStyle = '#fff'; c.textAlign = 'center'; c.font = `400 ${front ? 78 : 60}px "Black Han Sans","Noto Sans KR",sans-serif`; c.fillText(text, x + (front ? -10 : 25), top + (front ? 20 : 2));
  }
  flag(c, x, f) { // 앞 모둠이 달린 곳
    if (x < -200 || x > this.W + 200) return; c.fillStyle = '#fff4dc'; c.fillRect(x + 4, 520, 10, 260); const w = Math.sin(this.clock * 5) * 8; c.fillStyle = f.color; c.beginPath(); c.moveTo(x + 14, 522); c.quadraticCurveTo(x + 90, 522 + w, x + 176, 530); c.lineTo(x + 176, 604); c.quadraticCurveTo(x + 90, 600 + w, x + 14, 596); c.fill(); c.fillStyle = '#fff'; c.textAlign = 'center'; c.font = '400 42px "Black Han Sans","Noto Sans KR",sans-serif'; c.fillText(f.name, x + 94, 578);
  }

  /* 까만 테두리를 두른 팔다리 한 줄. rim이면 바깥 흰 테두리만 */
  limb(c, pts, w, col, rim) {
    c.lineCap = c.lineJoin = 'round'; const line = (lw, s) => { c.lineWidth = lw; c.strokeStyle = s; c.beginPath(); pts.forEach(p => c.lineTo(...p)); c.stroke(); };
    if (rim) return line(w + 46, '#fff'); line(w + 34, '#080506'); line(w, col);
  }
  leg(c, x, y, ph, amp, rim) {
    const a = Math.sin(ph) * 0.95 * amp, knee = 0.12 + amp * (0.25 + 1.25 * Math.max(0, Math.cos(ph))), b = a - knee, kx = x + Math.sin(a) * 74, ky = y + Math.cos(a) * 74, fx = kx + Math.sin(b) * 66, fy = ky + Math.cos(b) * 66, tx = fx + Math.cos(b * 0.9) * 42, ty = fy - Math.sin(b * 0.9) * 42;
    this.limb(c, [[fx, fy], [tx, ty]], 34, '#fbfaf6', rim); this.limb(c, [[x, y], [kx, ky], [fx - Math.sin(b) * 16, fy - Math.cos(b) * 16]], 46, '#3d3236', rim); return Math.max(fy, ty) + 34;
  }
  arm(c, x, y, ph, amp, near, rim) {
    const k0 = Math.sin(ph), a = (0.1 - 0.35 * amp) - k0 * 0.85 * amp, b = a + 1.45 - 0.3 * amp - k0 * 0.25 * amp, ex = x + Math.sin(a) * 62, ey = y + Math.cos(a) * 62, hx = ex + Math.sin(b) * 76, hy = ey + Math.cos(b) * 76, k = near ? 52 : 46;
    if (near && this.color) { c.save(); c.translate(hx, hy); c.rotate(-0.5 - a * 0.5); this.limb(c, [[-18, 0], [104, 0]], 24, this.color); c.restore(); }
    this.limb(c, [[hx, hy], [hx, hy + 0.1]], 54, '#ffd9bd', rim); this.limb(c, [[x, y], [ex, ey], [mix(ex, hx, 0.5), mix(ey, hy, 0.5)]], k, near ? '#fde2ac' : '#eecb8f', rim);
  }
  runner(c, x, ground, s) {
    if (!ready(img.runner)) return; const amp = clamp(this.v / 2.6, 0, 1), ph = this.phase, fly = Math.abs(Math.sin(ph)) * 26 * amp, t = this.clock;
    c.fillStyle = 'rgba(70,15,10,.32)'; c.beginPath(); c.ellipse(x + 10, ground + 2, 150 * s * 1.3 - fly, 15, 0, 0, 7); c.fill();
    c.save(); c.translate(x, ground - 712 * s - fly * s + Math.sin(t * 3) * 2 * (1 - amp)); c.scale(s, s); c.rotate(0); c.translate(-500, 0);
    if (this.fire) this.flames(c); else if (this.v > 4) for (const [y, l, o] of [[210, 170, 0], [330, 120, 2], [470, 190, 4]]) { const q = (t * 2.2 + o) % 1, X = -40 - q * 160; const gr = c.createLinearGradient(X - l, 0, X, 0); gr.addColorStop(0, '#ff3b1f'); gr.addColorStop(1, '#ffd42a'); c.globalAlpha = Math.sin(q * Math.PI); c.strokeStyle = '#fff'; c.lineWidth = 30; c.lineCap = 'round'; c.beginPath(); c.moveTo(X - l, y); c.lineTo(X, y); c.stroke(); c.strokeStyle = gr; c.lineWidth = 20; c.stroke(); c.globalAlpha = 1; }
    const F = ph + Math.PI, hip = 560; for (const rim of [true, false]) { this.arm(c, 578, 492, ph, amp, false, rim); this.leg(c, 548, hip, F, amp, rim); this.leg(c, 488, hip, ph, amp, rim); }
    c.save(); c.translate(500, 560); c.rotate(Math.sin(ph * 2) * 0.014 * amp + 0.03 * amp); c.drawImage(img.runner, -500, -560 + Math.sin(ph * 2) * 5 * amp); c.restore();
    this.arm(c, 462, 490, F, amp, true); c.restore();
  }
  flames(c) { // 머리 뒤로 흩날리는 불꽃
    const t = this.clock; for (const [col, k] of [['#fff', 1.1], ['#f4511e', 1], ['#ff9a24', 0.72], ['#ffe14d', 0.42]]) { c.fillStyle = col; for (let i = 0; i < 6; i++) { const y = 70 + i * 92, x = 250 - Math.sin(i / 5 * Math.PI) * 130, l = (250 + Math.sin(t * 13 + i * 2.1) * 70) * k, h = 74 * k, tip = y - 40 - Math.sin(t * 9 + i * 1.7) * 34; c.beginPath(); c.moveTo(x + 90, y - h); c.quadraticCurveTo(x - l * 0.3, y - h, x - l, tip); c.quadraticCurveTo(x - l * 0.25, y + h * 0.9, x + 90, y + h); c.arc(x + 90, y, h, Math.PI / 2, -Math.PI / 2, true); c.fill(); } }
  }
  rival(c, x) {
    const k = this.s * 1.42; if (!ready(img.dr)) return; const text = this.best ? '내 최고 기록' : '마우스도령';
    if (x < -110 || x > this.W + 110) { // 화면 밖이면 어느 쪽에 있는지 알려 줘요
      const right = x > 0, X = right ? this.W - 190 : 190, m = Math.abs(Math.round(this.rd - this.d)); c.fillStyle = '#21386b'; c.beginPath(); c.roundRect(X - 160, 608, 320, 60, 16); c.fill(); c.beginPath(); const e = X + (right ? 160 : -160), q = right ? 1 : -1; c.moveTo(e, 616); c.lineTo(e + q * 24, 638); c.lineTo(e, 660); c.fill(); c.fillStyle = '#fff'; c.textAlign = 'center'; c.font = '900 30px "Noto Sans KR",sans-serif'; c.fillText(`${text} ${m}m`, X, 649); return; }
    const moving = this.state === 'run' && this.rd > 0 && this.rd < GOAL, ph = this.rp, up = moving ? Math.abs(Math.sin(ph)) * 12 : 0; c.fillStyle = 'rgba(70,15,10,.3)'; c.beginPath(); c.ellipse(x, FAR + 2, 62, 10, 0, 0, 7); c.fill(); c.save(); c.translate(x, FAR - 418 * k - up); c.scale(k, k); c.translate(-140, 0); const foot = o => { const a = moving ? Math.sin(ph + o) * 0.9 : 0.05, hx = 132 + (o ? 40 : 0), L = moving ? 48 - Math.max(0, Math.cos(ph + o)) * 16 : 48, fx = hx + Math.sin(a) * L, fy = 354 + Math.cos(a) * L; c.lineCap = 'round'; for (const [w, s] of [[42, '#0b0b10'], [33, '#fdeee8']]) { c.strokeStyle = s; c.lineWidth = w; c.beginPath(); c.moveTo(hx, 345); c.lineTo(fx, fy); c.lineTo(fx + 15, fy); c.stroke(); } }; foot(Math.PI); foot(0); c.drawImage(img.dr, 0, 0); c.restore();
    c.font = '900 27px "Noto Sans KR",sans-serif'; c.textAlign = 'center'; const w = c.measureText(text).width + 30, y = FAR - 418 * k - 48; c.fillStyle = '#21386b'; c.beginPath(); c.roundRect(x - w / 2, y, w, 42, 12); c.fill(); c.fillStyle = '#fff'; c.fillText(text, x, y + 31);
  }
}

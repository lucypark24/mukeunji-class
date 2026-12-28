/* 음식 받기: 흰둥이, 떨어지는 것들, 규칙, 그리기. 화면 높이를 1000으로 봐요 */
import { sound } from './sound.js';

export const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
export const HEARTS = 3, TIME = 60;
const FOODS = ['strawberry', 'apple', 'watermelon', 'banana', 'donut', 'burger', 'pizza', 'onigiri', 'icecream', 'carrot'];
/* 세기: 20초마다 다음 줄. every 떨어지는 사이(초), fall 떨어지는 빠르기, bomb 폭탄이 섞이는 비율 */
const LEVELS = [{ every: 1, fall: 300, bomb: 0.2 }, { every: 0.78, fall: 380, bomb: 0.28 }, { every: 0.6, fall: 460, bomb: 0.34 }];
const rnd = (a, b) => a + Math.random() * (b - a), pick = a => a[Math.floor(Math.random() * a.length)];

const img = {};
for (const n of [...FOODS, 'goldfish', 'bomb', 'boom', 'bg', 'bear-happy', 'bear-sad', 'bear-mad']) { img[n] = new Image(); img[n].src = `assets/${n}.webp`; }
const ready = i => i.complete && i.naturalWidth;
/* 흰둥이 그림 안에서 바구니 자리(그림 너비·높이를 1로 봤을 때) */
const BASKET = { x: 0.4926, y: 0.047, rx: 0.158, ry: 0.027, low: 0.16 }, SHAPE = 828 / 680;

export class Catch {
  /* ui: { cheer(글), tip(종류), hud(), over(끝까지 했나) } */
  constructor(ui) { this.ui = ui; this.state = 'demo'; this.sense = null; this.input = { keys: new Set(), src: 'key', mouse: 0.5 }; this.W = 1778; this.lo = 0; this.clock = 0; this.x = 889; this.reset(true); }

  size(w, h, demo) {
    const u = this.x / this.W, s = 1000 / h; this.scale = h / 1000; this.W = w * s; this.w = clamp(this.W * 0.3, 190, 345); this.h = this.w * SHAPE; // 좁은 화면에서는 조금 작게
    this.item = this.w * 0.36; this.lo = demo && w > h ? this.W * 0.56 : 0; if (demo) this.x = clamp(u * this.W, this.left, this.right); else this.x = clamp(u * this.W, this.left, this.right);
  }
  get left() { return this.lo + this.w * 0.42; }
  get right() { return this.W - this.w * 0.42; }
  get rim() { return 985 - this.h + this.h * BASKET.y; } // 바구니 입구 높이
  at() { return (this.x - this.left) / (this.right - this.left); }

  reset(demo) {
    if (!this.w) this.size(1600, 900, demo);
    Object.assign(this, { items: [], bits: [], pops: [], pile: [], blast: null, fromTouch: false, vx: 0, hp: HEARTS, time: 0, score: 0, foods: 0, golds: 0, booms: 0, chain: 0, best: 0, next: 0.4, lv: 0, stun: 0, safe: 0, mad: 0, bounce: 0, shake: 0, lastX: this.W / 2, goldAt: rnd(9, 13), run3: 0, tips: new Set(), full: false });
    if (!demo) this.x = this.W / 2; this.clearInput();
  }
  clearInput() { this.input.keys.clear(); this.input.src = 'key'; this.touch = null; }
  hint(k) { if (this.state === 'run' && !this.tips.has(k)) { this.tips.add(k); this.ui.tip(k); } }

  /* ---------- 떨어뜨리기 ---------- */
  spawn() {
    const L = LEVELS[this.lv], m = this.item * 0.7, lo = Math.max(this.left, this.lo + m), hi = Math.min(this.right, this.W - m); let kind, bomb = false;
    if (this.time > this.goldAt) { kind = 'goldfish'; this.goldAt += rnd(12, 16); this.hint('gold'); }
    else if (this.time > 3 && this.run3 < 2 && Math.random() < L.bomb) { kind = 'bomb'; bomb = true; } else kind = pick(FOODS);
    this.run3 = bomb ? this.run3 + 1 : 0;
    const reach = Math.max(this.W * 0.34, 300); let x;
    if (bomb) { x = Math.random() < 0.5 ? this.x + rnd(-0.5, 0.5) * this.w : rnd(lo, hi); const near = this.items.find(i => i.kind !== 'bomb' && i.y < 200 && Math.abs(i.x - x) < this.w * 0.75); if (near) x = near.x > (lo + hi) / 2 ? near.x - this.w * 0.9 : near.x + this.w * 0.9; } // 음식과 겹쳐 떨어지지 않게
    else { x = rnd(Math.max(lo, this.lastX - reach), Math.min(hi, this.lastX + reach)); this.lastX = x; }
    this.items.push({ kind, x: clamp(x, lo, hi), y: -80, v: L.fall * rnd(0.92, 1.1) * (kind === 'goldfish' ? 1.15 : 1), r: rnd(-0.3, 0.3), vr: rnd(-1.4, 1.4), size: this.item * (bomb ? 1.12 : kind === 'goldfish' ? 1.15 : 1), out: 0 });
    if (bomb) this.hint('bomb');
  }
  pop(x, y, text, big) { this.pops.push({ x, y, text, big, t: 0 }); }
  crumbs(x, y, n, colors, power = 420) { for (let i = 0; i < n; i++) { const a = rnd(0, 6.28), v = power * rnd(0.3, 1); this.bits.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - power * 0.5, r: rnd(5, 12), c: pick(colors), t: 0, life: rnd(0.4, 0.8) }); } }
  got(i) {
    const play = this.state === 'run', gold = i.kind === 'goldfish', y = this.rim; i.dead = true; this.bounce = 1; this.pile.push({ kind: i.kind, r: rnd(-0.6, 0.6), t: 0 }); if (this.pile.length > 9) this.pile.shift();
    this.crumbs(i.x, y, gold ? 18 : 7, gold ? ['#ffd84d', '#fff3b0', '#ffab2e'] : ['#fff', '#ffe9a8', '#ffc7b8']); if (!play) return;
    this.chain++; this.best = Math.max(this.best, this.chain); this.foods++; const plus = (gold ? 50 : 10) + Math.min(10, Math.floor(this.chain / 5) * 5); this.score += plus; this.pop(this.x, y - this.item * 0.95, '+' + plus, gold);
    if (gold) { this.golds++; sound.gold(); this.ui.cheer('황금 붕어빵!'); } else { sound.get((this.chain - 1) % 8); if (this.chain % 10 === 0) this.ui.cheer(this.chain + '번 연속!'); } this.ui.hud();
  }
  boom(i) {
    const play = this.state === 'run', y = this.rim; i.dead = true; this.blast = { x: this.x, y: y - this.w * 0.05, t: 0 }; this.stun = 1.5; this.safe = 2.4; this.shake = play ? 0.6 : 0; this.mad = 0;
    for (const p of this.pile) this.items.push({ kind: p.kind, x: this.x, y: y - 40, v: rnd(-900, -500), g: 1700, vx: rnd(-520, 520), r: p.r, vr: rnd(-9, 9), size: this.item * 0.8, out: 0, lost: true }); this.pile = []; // 바구니 음식이 와르르
    this.crumbs(this.x, y, 30, ['#ff7a2b', '#ffd84d', '#fff', '#e5383b'], 760); if (!play) return;
    this.booms++; this.hp--; this.chain = 0; sound.boom(); this.ui.cheer('펑!'); this.ui.hud(); if (this.hp <= 0) this.finish(false);
  }
  finish(full) { this.state = 'end'; this.full = full; this.items = this.items.filter(i => i.lost); this.ui.over(full); }

  /* ---------- 움직이기 ---------- */
  goal() {
    if (this.state === 'demo') { // 첫 화면에서 저절로 받기
      const b = this.items.find(i => i.kind === 'bomb' && !i.dead && i.y > 250 && i.y < this.rim + 40 && Math.abs(i.x - this.x) < this.w * 0.42); if (b) return this.x + (b.x > this.x ? -1 : 1) * this.w * 0.5;
      const f = this.items.filter(i => i.kind !== 'bomb' && !i.lost && !i.out && i.y < this.rim).sort((a, b) => b.y - a.y)[0]; return f ? f.x : this.x;
    }
    if (this.state !== 'run') return this.x;
    if (this.sense) return this.left + (clamp(this.sense.slide * 1.08, -1, 1) + 1) / 2 * (this.right - this.left);
    const k = this.input.keys, d = (k.has('r') ? 1 : 0) - (k.has('l') ? 1 : 0); if (d) return this.x + d * 999;
    return this.input.src === 'mouse' ? this.fromTouch ? this.left + this.input.mouse * (this.right - this.left) : this.input.mouse * this.W : this.x;
  }
  step(dt) {
    const run = this.state === 'run', slow = this.stun > 0.7 ? 0.25 : 1; if (this.touch) this.fromTouch = true;
    if (this.state !== 'end') {
      this.time += dt; const lv = run ? Math.min(2, Math.floor(this.time / 20)) : 0; if (lv > this.lv) { this.lv = lv; this.ui.cheer(lv === 1 ? '더 빨리!' : '마지막 20초!'); sound.round(); }
      if (run && this.time > 0.2) this.hint('start');
      this.next -= dt; if (this.next <= 0 && !(run && this.time > TIME - 1.6)) { this.spawn(); this.next += LEVELS[this.lv].every * rnd(0.85, 1.15); }
      if (run && this.time >= TIME) { this.finish(true); return; } if (!run && this.time > 40) this.time = 4, this.goldAt = 12;
    }
    const top = (this.input.keys.size ? 0.62 : 1.5) * Math.max(this.W, 900) * slow * (this.state === 'demo' ? 0.4 : 1), want = clamp((this.goal() - this.x) * 13, -top, top);
    this.vx += (want - this.vx) * (1 - Math.exp(-dt * 20)); this.x = clamp(this.x + this.vx * dt, this.left, this.right);
    for (const k of ['stun', 'safe', 'mad']) this[k] = Math.max(0, this[k] - dt);
    for (const i of this.items) {
      const y0 = i.y; i.r += i.vr * dt; if (i.g) i.v += i.g * dt; if (i.vx) i.x += i.vx * dt; i.y += i.v * dt;
      if (i.out) { i.out += dt; if (i.out > 0.75) i.dead = true; continue; }
      const rim = this.rim - i.size * 0.12;
      if (!i.lost && y0 < rim && i.y >= rim) { const d = Math.abs(i.x - this.x); if (i.kind === 'bomb') { if (d < this.w * 0.235 && this.safe <= 0) this.boom(i); } else if (d < this.w * 0.33 && this.stun < 0.9) this.got(i); }
      if (i.y > 945 && i.v > 0) { // 바닥에 떨어짐
        i.y = 945; i.out = 0.001; i.v = -260; i.g = 1300; i.vx = i.vx || rnd(-60, 60); if (run && !i.lost && i.kind !== 'bomb') { this.chain = 0; if (this.stun <= 0) { this.mad = 0.9; sound.miss(); } }
      }
    }
    this.items = this.items.filter(i => !i.dead);
  }

  /* ---------- 그리기 ---------- */
  draw(c, dt) {
    this.clock += dt; const { W } = this, S = c.canvas.height / 1000; c.setTransform(S, 0, 0, S, 0, 0);
    if (this.shake > 0) { this.shake -= dt; c.translate(rnd(-1, 1) * this.shake * 34, rnd(-1, 1) * this.shake * 34); }
    if (ready(img.bg)) { const h = Math.max(1040, W * 1.03 / 16 * 9), w = h / 9 * 16; c.drawImage(img.bg, (W - w) / 2, 1015 - h, w, h); } else { c.fillStyle = '#8fd3f3'; c.fillRect(0, 0, W, 1000); }
    // 떨어질 자리 그림자
    for (const i of this.items) if (!i.out && !i.lost) { const t = clamp(i.y / 945, 0, 1), r = i.size * (0.2 + 0.28 * t); c.fillStyle = i.kind === 'bomb' ? `rgba(150,20,10,${0.12 + t * 0.4})` : `rgba(90,40,20,${0.08 + t * 0.2})`; c.beginPath(); c.ellipse(i.x, 968, r, r * 0.24, 0, 0, 7); c.fill(); }
    for (const i of this.items) if (i.y >= this.rim || i.out) this.thing(c, i);
    this.bear(c, dt);
    for (const i of this.items) if (i.y < this.rim && !i.out) this.thing(c, i);
    for (const b of this.bits) { b.t += dt; b.vy += 1300 * dt; b.x += b.vx * dt; b.y += b.vy * dt; c.globalAlpha = clamp(2 - b.t / b.life * 2, 0, 1); c.fillStyle = b.c; c.beginPath(); c.arc(b.x, b.y, b.r, 0, 7); c.fill(); } c.globalAlpha = 1; this.bits = this.bits.filter(b => b.t < b.life);
    if (this.blast) { // 펑!
      const b = this.blast; b.t += dt; const t = b.t / 0.95; if (t >= 1) this.blast = null; else if (ready(img.boom)) { const z = this.w * 2 * (t < 0.16 ? 0.25 + t / 0.16 * 0.85 : 1.1 - Math.min(1, (t - 0.16) / 0.12) * 0.1 + (t - 0.28) * 0.12); c.save(); c.globalAlpha = clamp((1 - t) / 0.35, 0, 1); c.translate(b.x, b.y); c.rotate(-0.12 + t * 0.2); c.drawImage(img.boom, -z / 2, -z / 2 * 0.973, z, z * 0.973); c.restore(); }
    }
    c.textAlign = 'center'; c.lineJoin = 'round';
    for (const p of this.pops) { p.t += dt; const k = p.t / 0.8; c.globalAlpha = clamp((1 - k) * 2.5, 0, 1); c.font = `900 ${p.big ? 76 : 50}px "Noto Sans KR",sans-serif`; c.lineWidth = 12; c.strokeStyle = '#a62a1f'; c.fillStyle = p.big ? '#ffd84d' : '#fff'; const y = p.y - k * 70; c.strokeText(p.text, p.x, y); c.fillText(p.text, p.x, y); } c.globalAlpha = 1; this.pops = this.pops.filter(p => p.t < 0.8);
  }
  thing(c, i) {
    const m = img[i.kind]; if (!ready(m)) return; const s = i.size; c.save(); c.translate(i.x, i.y); if (i.out) c.globalAlpha = clamp((0.75 - i.out) * 3, 0, 1);
    if (i.kind === 'goldfish' && !i.out && !i.lost) { const g = c.createRadialGradient(0, 0, s * 0.2, 0, 0, s * 0.95); g.addColorStop(0, 'rgba(255,240,150,.95)'); g.addColorStop(1, 'rgba(255,230,120,0)'); c.fillStyle = g; c.beginPath(); c.arc(0, 0, s * 0.95, 0, 7); c.fill(); }
    c.rotate(i.kind === 'bomb' ? Math.sin(this.clock * 7 + i.x) * 0.16 : i.r); c.drawImage(m, -s / 2, -s / 2, s, s); c.restore();
  }
  bear(c, dt) {
    const end = this.state === 'end', sad = this.stun > 0 || (end && !this.full), face = sad ? 'bear-sad' : this.mad > 0 ? 'bear-mad' : 'bear-happy', m = img[face]; if (!ready(m)) return;
    this.bounce = Math.max(0, this.bounce - dt * 5); const go = clamp(Math.abs(this.vx) / 700, 0, 1), step = Math.abs(Math.sin(this.clock * 13)) * 16 * go, joy = end && this.full ? Math.abs(Math.sin(this.clock * 7)) * 46 : 0;
    const sq = Math.sin(this.bounce * Math.PI) * 0.06, w = this.w * (1 + sq), h = this.h * (1 - sq), y = 985 - step - joy;
    c.fillStyle = 'rgba(90,40,20,.28)'; c.beginPath(); c.ellipse(this.x, 976, this.w * 0.36 * (1 - joy / 200), this.w * 0.05, 0, 0, 7); c.fill();
    c.save(); c.translate(this.x, y); c.rotate(clamp(this.vx / 9000, -0.12, 0.12) + (sad ? Math.sin(this.clock * 30) * 0.02 : 0)); if (this.safe > 0 && this.stun <= 0 && !end) c.globalAlpha = Math.sin(this.clock * 26) > 0.4 ? 0.55 : 1;
    const X = -w * BASKET.x, Y = -h; c.drawImage(m, X, Y, w, h);
    // 바구니에 쌓인 음식: 음식을 그린 뒤 바구니 앞쪽만 다시 덮어요
    if (this.pile.length) {
      const by = Y + h * BASKET.y, s = this.item * 0.62, P = [[0, 0.1], [-0.66, 0.05], [0.66, 0.05], [-0.33, 0.12], [0.33, 0.12], [-0.45, -0.3], [0.45, -0.3], [0, -0.36], [0, -0.72]];
      const order = this.pile.map((p, k) => [p, P[k]]).sort((a, b) => a[1][1] - b[1][1]); for (const [p, q] of order) { p.t = Math.min(1, p.t + dt * 6); const z = s * (0.6 + 0.4 * p.t); c.save(); c.translate(q[0] * w * 0.125, by - s * 0.22 + q[1] * s); c.rotate(p.r); c.drawImage(img[p.kind], -z / 2, -z / 2, z, z); c.restore(); }
      c.save(); c.beginPath(); c.ellipse(0, by, w * BASKET.rx, h * BASKET.ry, 0, Math.PI, 0, true); c.lineTo(w * 0.2, by); c.lineTo(w * 0.2, Y + h * BASKET.low); c.lineTo(-w * 0.2, Y + h * BASKET.low); c.lineTo(-w * 0.2, by); c.closePath(); c.clip(); c.drawImage(m, X, Y, w, h); c.restore();
    }
    c.restore();
  }
}

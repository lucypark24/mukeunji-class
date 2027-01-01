/* 격파: 송판이 날아오고, 주먹으로 깨고, 기왓장으로 마무리. 화면 높이를 1000으로 봐요 */
import { sound } from './sound.js';

export const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
export const HEARTS = 3, TIME = 50, FINAL = 8; // 송판 시간(초), 마지막 기왓장 시간(초)
/* 세기: 17초마다 다음 줄. every 날아오는 사이(초), fly 앞에 올 때까지(초), jar 김치 항아리가 섞이는 비율, two 두 장이 한꺼번에 오는 비율 */
const LEVELS = [{ every: 1.45, fly: 1.7, jar: 0.12, two: 0 }, { every: 1.2, fly: 1.45, jar: 0.2, two: 0.1 }, { every: 1, fly: 1.25, jar: 0.22, two: 0.25 }];
const EARLY = 0.45, LATE = 0.38, NEAT = 0.13; // 노랗게 빛나는 동안만 깨져요. 한가운데(NEAT)면 점수가 두 배
/* 점수에 따라 매는 띠 */
export const BELTS = [[1500, '검은 띠', '#1d1a22'], [1000, '빨간 띠', '#d8321f'], [600, '파란 띠', '#2f6bd8'], [250, '노란 띠', '#ffc928'], [0, '흰 띠', '#ffffff']];
/* 날아오는 길: 각도(오른쪽 0, 위 90, 왼쪽 180) */
const WAYS = [180, 0, 90, 180, 0, 145, 35], RAD = Math.PI / 180;
const rnd = (a, b) => a + Math.random() * (b - a), pick = a => a[Math.floor(Math.random() * a.length)];
const gap = (a, b) => Math.abs(((a - b) % 360 + 540) % 360 - 180);

const img = {};
for (const n of ['bg', 'board', 'gold', 'jar', 'tile', 'fist', 'guard', 'punch', 'shout', 'ouch']) { img[n] = new Image(); img[n].src = `assets/${n}.webp`; }
const ready = i => i.complete && i.naturalWidth;

export class Smash {
  /* ui: { cheer(글), tip(종류), hud(), over(끝까지 했나) } */
  constructor(ui) { this.ui = ui; this.state = 'demo'; this.clock = 0; this.size(1600, 900, true); this.reset(true); }

  size(w, h, demo) {
    this.W = w * 1000 / h; this.cx = demo && w > h ? this.W * 0.74 : this.W / 2; const room = demo && w > h ? this.W - this.cx : this.W / 2;
    this.me = clamp(room * 0.72, 150, 470); this.board = clamp(room * 0.42, 95, 235); this.far = Math.min(room - this.board * 0.45, 440); this.cy = 985 - this.me * 0.5;
  }
  reset(demo) {
    Object.assign(this, { items: [], bits: [], halves: [], pops: [], fists: [], live: [], hp: HEARTS, time: 0, score: 0, boards: 0, neat: 0, tiles: 0, chain: 0, best: 0, next: 0.3, lv: 0, way: -1, goldAt: rnd(9, 13), jars: 0, pose: 'guard', poseT: 0, flip: 1, shake: 0, hurt: 0, tips: new Set(), full: false, final: 0, stack: 0, drop: 0, tipAt: demo ? 9 : 0 });
  }
  hint(k) { if (this.state === 'run' && !this.tips.has(k)) { this.tips.add(k); this.ui.tip(k); } }
  get fire() { return this.chain >= 10; } // 10번 연속이면 불꽃 주먹(점수 두 배)
  spot(i) { // 지금 자리: 주먹이 닿는 거리(far)에 fly초 만에 와요
    const a = i.way * RAD, out = i.way === 90 ? this.cy + this.board : Math.max(this.W / 2, 700) + this.board, d = this.far + (out - this.far) * (1 - i.t / i.fly) * (i.t < i.fly ? 1 : 0.55);
    return [this.cx + Math.cos(a) * d, this.cy - Math.sin(a) * d * (i.way === 90 ? 1.05 : 0.95), d];
  }
  near(i) { return i.t > i.fly - EARLY && i.t < i.fly + LATE; }

  /* ---------- 날려 보내기 ---------- */
  send(kind, not) {
    const L = LEVELS[this.lv]; let way; do way = pick(WAYS); while (way === this.way || way === not); this.way = way;
    this.items.push({ kind, way, t: 0, fly: L.fly, r: rnd(-0.16, 0.16), vr: rnd(-0.25, 0.25) }); return way;
  }
  spawn() {
    const L = LEVELS[this.lv]; let kind = 'board';
    if (this.time > this.goldAt) { kind = 'gold'; this.goldAt += rnd(12, 15); this.hint('gold'); }
    else if (this.time > 6 && !this.jars && Math.random() < L.jar) { kind = 'jar'; this.hint('jar'); }
    this.jars = kind === 'jar' ? 1 : 0; const w = this.send(kind); if (kind === 'board' && Math.random() < L.two) { const k = this.way; this.send('board', w); this.way = k; }
  }

  /* ---------- 주먹 ----------
     a 뻗은 쪽 각도, wide 봐주는 각도, fresh 새로 뻗은 주먹인지, keep 조금 일찍 뻗어도 기다려 주는 시간 */
  punch(a, { wide = 42, fresh = true, keep = 0.16 } = {}) {
    if (this.state !== 'run' && this.state !== 'demo') return;
    if (this.final) { if (fresh) this.tile(a); return; }
    if (this.strike(a, wide, true)) return;
    if (!fresh) { this.live = this.live.filter(l => gap(l.a, a) > 30); } else { this.fist(a, false); if (this.state === 'run') sound.whoosh(); }
    this.live.push({ a, wide, t: keep });
  }
  strike(a, wide, jars) {
    const c = this.items.filter(i => this.near(i) && gap(i.way, a) <= wide).sort((p, q) => gap(p.way, a) - gap(q.way, a)), b = c.find(i => i.kind !== 'jar') || (jars && c.find(i => gap(i.way, a) < 25)); if (!b) return false;
    b.kind === 'jar' ? this.crash(b) : this.smash(b); return true;
  }
  fist(way, hit) { this.fists = this.fists.filter(f => f.way !== way); this.fists.push({ way, t: 0, hit }); this.pose = 'punch'; this.poseT = 0.28; this.flip = Math.cos(way * RAD) > 0.2 ? -1 : 1; }
  shards(x, y, n, colors, power) { for (let i = 0; i < n; i++) { const a = rnd(0, 6.28), v = power * rnd(0.3, 1); this.bits.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - power * 0.35, r: rnd(0, 6), vr: rnd(-12, 12), w: rnd(14, 44), h: rnd(6, 13), c: pick(colors), t: 0, life: rnd(0.5, 0.9) }); } }
  pop(x, y, text, big) { this.pops.push({ x, y, text, big, t: 0 }); }
  smash(i) {
    const [x, y] = this.spot(i), gold = i.kind === 'gold', neat = Math.abs(i.t - i.fly) < NEAT; i.dead = true; this.fist(i.way, true); this.shake = Math.max(this.shake, 0.16);
    const a = i.way * RAD, away = [Math.cos(a) * 480, -Math.sin(a) * 300 - 260]; for (const s of [-1, 1]) this.halves.push({ kind: i.kind, s, x, y, r: i.r, vx: away[0] + s * 220, vy: away[1] - rnd(0, 120), vr: s * rnd(4, 8), t: 0 });
    this.shards(x, y, gold ? 22 : 14, gold ? ['#ffe97a', '#ffbe2b', '#fff6c4'] : ['#f6d79c', '#e5b46a', '#b87a34'], 760); if (this.state !== 'run') return;
    this.chain++; this.best = Math.max(this.best, this.chain); this.boards++; if (neat) this.neat++; const plus = (gold ? 50 : neat ? 20 : 10) * (this.fire ? 2 : 1); this.score += plus; this.pop(x, y - this.board * 0.55, '+' + plus, gold || neat);
    sound.crack((this.chain - 1) % 8); if (gold) { sound.gold(); this.ui.cheer('황금 송판!'); } else if (this.chain === 10) { sound.gold(); this.ui.cheer('불꽃 주먹! 점수 두 배'); } else if (this.chain % 10 === 0) this.ui.cheer(this.chain + '번 연속!'); this.ui.hud();
  }
  crash(i) { // 김치 항아리를 깼어요
    const [x, y] = this.spot(i); i.dead = true; this.fist(i.way, true); this.shards(x, y, 30, ['#b9683a', '#7a3a1e', '#e0442c', '#ff7a4d', '#9fc25a'], 820); this.shake = 0.5; if (this.state !== 'run') return;
    this.pose = 'ouch'; this.poseT = this.hurt = 1.1; this.hp--; this.chain = 0; sound.jar(); this.ui.cheer('아이고, 내 김치!'); this.ui.hud(); if (this.hp <= 0) this.finish(false);
  }
  tile(a) { // 마지막 기왓장
    if (this.final < 2) return; this.tiles++; this.score += 10; this.pose = 'shout'; this.poseT = 0.2; this.drop = 1; this.shake = 0.14; this.fists.push({ way: a, t: 0, tile: true, side: this.tiles % 2 ? 1 : -1 });
    const x = this.cx, y = this.stackTop(); this.shards(x, y, 9, ['#8ea3b8', '#4a5d74', '#d6e2ee'], 700); for (const s of [-1, 1]) this.halves.push({ kind: 'tile', s, x, y, r: 0, vx: s * rnd(350, 620), vy: rnd(-420, -200), vr: s * rnd(2, 6), t: 0 });
    this.pop(x + rnd(-130, 130), y - 60, '+10'); sound.tile(this.tiles); this.ui.hud();
  }
  stackTop() { return 800; }
  finish(full) { this.state = 'end'; this.full = full; this.items = []; this.live = []; if (full) { this.pose = 'shout'; this.poseT = 9; } this.ui.over(full); }

  /* ---------- 움직이기 ---------- */
  step(dt) {
    const run = this.state === 'run';
    if (this.state !== 'end') {
      this.time += dt;
      if (run && this.time >= TIME) {
        if (!this.final && !this.items.length) { this.final = 1; this.finalT = 0; this.live = []; this.ui.cheer('마지막! 기왓장 격파'); this.ui.tip('final'); sound.round(); this.ui.hud(); }
        if (this.final) { this.finalT += dt; if (this.final === 1 && this.finalT > 1.6) { this.final = 2; sound.count(true); } if (this.finalT > 1.6 + FINAL) { this.finish(true); return; } }
      } else {
        const lv = run ? Math.min(2, Math.floor(this.time / 17)) : 0; if (lv > this.lv) { this.lv = lv; this.ui.cheer(lv === 1 ? '더 빨리!' : '더 세게!'); sound.round(); }
        if (run && this.time > 0.2) this.hint('start');
        this.next -= dt; if (this.next <= 0) { this.spawn(); this.next += LEVELS[this.lv].every * rnd(0.92, 1.08); } if (!run && this.time > 40) { this.time = 7; this.goldAt = 12; }
      }
      for (const i of this.items) {
        i.t += dt; i.r += i.vr * dt; if (!run && i.kind !== 'jar' && i.t > i.fly) { this.smash(i); continue; } // 첫 화면에서는 저절로 깨요
        if (i.t > i.fly + LATE + 0.16) { i.dead = true; if (i.kind === 'jar') { if (run) { this.score += 10; const [x, y] = this.spot(i); this.pop(x, y - 60, '+10'); sound.step(0); this.ui.hud(); } } else if (run) { this.chain = 0; this.pose = 'guard'; this.hurt = 0.35; this.shake = 0.12; sound.miss(); const [x, y] = this.spot(i); this.halves.push({ kind: i.kind, s: 0, x, y, r: i.r, vx: Math.cos(i.way * RAD) * 300, vy: -380, vr: 5, t: 0 }); this.ui.hud(); } }
      }
      for (const l of this.live) { l.t -= dt; if (l.t > 0 && this.strike(l.a, l.wide, false)) l.t = 0; } this.live = this.live.filter(l => l.t > 0); this.items = this.items.filter(i => !i.dead);
    }
    this.hurt = Math.max(0, this.hurt - dt); this.poseT -= dt; if (this.poseT <= 0) this.pose = 'guard'; this.drop = Math.max(0, this.drop - dt * 9);
  }

  /* ---------- 그리기 ---------- */
  draw(c, dt) {
    this.clock += dt; const { W, cx, cy } = this, S = c.canvas.height / 1000; c.setTransform(S, 0, 0, S, 0, 0);
    if (this.shake > 0) { this.shake -= dt; c.translate(rnd(-1, 1) * this.shake * 50, rnd(-1, 1) * this.shake * 50); }
    c.fillStyle = '#2c1740'; c.fillRect(-40, -40, W + 80, 1080); if (ready(img.bg)) { const h = Math.max(1040, W * 1.03 / 16 * 9), w = h / 9 * 16; c.drawImage(img.bg, W / 2 - w / 2, 1020 - h, w, h); }
    if (this.fire) { const r = this.me * (1.25 + Math.sin(this.clock * 9) * 0.05), g = c.createRadialGradient(cx, cy, this.me * 0.3, cx, cy, r); g.addColorStop(0, 'rgba(255,190,60,.95)'); g.addColorStop(0.5, 'rgba(255,110,30,.55)'); g.addColorStop(1, 'rgba(255,80,20,0)'); c.fillStyle = g; c.beginPath(); c.arc(cx, cy, r, 0, 7); c.fill(); }
    for (const i of this.items) this.thing(c, i);
    this.hero(c); if (this.final) this.stackUp(c);
    for (const h of this.halves) { h.t += dt; h.vy += 1900 * dt; h.x += h.vx * dt; h.y += h.vy * dt; h.r += h.vr * dt; this.half(c, h); } this.halves = this.halves.filter(h => h.t < 0.9);
    for (const f of this.fists) { f.t += dt; this.fistUp(c, f); } this.fists = this.fists.filter(f => f.t < 0.3);
    for (const b of this.bits) { b.t += dt; b.vy += 1500 * dt; b.x += b.vx * dt; b.y += b.vy * dt; b.r += b.vr * dt; c.save(); c.globalAlpha = clamp(2 - b.t / b.life * 2, 0, 1); c.translate(b.x, b.y); c.rotate(b.r); c.fillStyle = b.c; c.fillRect(-b.w / 2, -b.h / 2, b.w, b.h); c.restore(); } this.bits = this.bits.filter(b => b.t < b.life);
    c.textAlign = 'center'; c.lineJoin = 'round'; for (const p of this.pops) { p.t += dt; const k = p.t / 0.8; c.globalAlpha = clamp((1 - k) * 2.5, 0, 1); c.font = `900 ${p.big ? 74 : 50}px "Noto Sans KR",sans-serif`; c.lineWidth = 12; c.strokeStyle = '#3a1030'; c.fillStyle = p.big ? '#ffd84d' : '#fff'; const x = clamp(p.x, 80, W - 80), y = Math.max(p.y, 190) - k * 60; c.strokeText(p.text, x, y); c.fillText(p.text, x, y); } c.globalAlpha = 1; this.pops = this.pops.filter(p => p.t < 0.8);
  }
  thing(c, i) {
    const m = img[i.kind]; if (!ready(m)) return; const [x, y] = this.spot(i), jar = i.kind === 'jar', grow = 0.7 + 0.3 * clamp(i.t / i.fly, 0, 1), w = this.board * (jar ? 0.86 : 1.1) * grow, h = w * m.naturalHeight / m.naturalWidth, on = this.near(i);
    c.save(); c.translate(x, y); c.rotate(jar ? Math.sin(this.clock * 6) * 0.07 : i.r);
    if (on && !jar) { const k = 1 - clamp(Math.abs(i.t - i.fly) / EARLY, 0, 1), p = 15 + k * 15; c.fillStyle = '#ffe14d'; c.beginPath(); c.roundRect(-w / 2 - p, -h / 2 - p, w + p * 2, h + p * 2, 34); c.fill(); }
    c.drawImage(m, -w / 2, -h / 2, w, h); c.restore();
  }
  half(c, h) {
    const m = img[h.kind]; if (!ready(m)) return; const w = h.kind === 'tile' ? this.me * 1.15 : this.board * 1.1, z = w * m.naturalHeight / m.naturalWidth; c.save(); c.globalAlpha = clamp((0.9 - h.t) * 4, 0, 1); c.translate(h.x, h.y); c.rotate(h.r);
    if (h.s) { const j = w * 0.05; c.beginPath(); c.moveTo(h.s * w, -z); c.lineTo(j, -z); for (let k = 0; k <= 4; k++) c.lineTo(k % 2 ? -j : j, -z / 2 + z * k / 4); c.lineTo(j, z); c.lineTo(h.s * w, z); c.closePath(); c.clip(); }
    c.drawImage(m, -w / 2, -z / 2, w, z); c.restore();
  }
  hero(c) {
    const end = this.state === 'end', m = img[end && !this.full ? 'ouch' : this.pose]; if (!ready(m)) return; const w = this.me * (this.pose === 'ouch' || (end && !this.full) ? 0.82 : 1), h = w * m.naturalHeight / m.naturalWidth, up = end && this.full ? Math.abs(Math.sin(this.clock * 7)) * 40 : Math.sin(this.clock * 4) * 4, hit = this.pose === 'punch' ? Math.sin(clamp(this.poseT / 0.28, 0, 1) * Math.PI) : 0;
    c.fillStyle = 'rgba(25,8,25,.4)'; c.beginPath(); c.ellipse(this.cx, 985, w * 0.42, 15, 0, 0, 7); c.fill();
    c.save(); c.translate(this.cx - this.flip * hit * 22 + (this.hurt ? Math.sin(this.clock * 50) * 9 : 0), 990 - up - (this.final ? 215 : 0)); c.scale(this.flip * (1 + hit * 0.05), 1 + hit * 0.05); c.drawImage(m, -w / 2, -h, w, h); c.restore();
  }
  fistUp(c, f) { // 불꽃 꼬리를 달고 뻗어 나가는 주먹
    const m = img.fist; if (!ready(m)) return; const k = clamp(f.t / 0.1, 0, 1), fade = clamp((0.3 - f.t) / 0.12, 0, 1), s = this.board * (f.tile ? 0.85 : 0.72); let x, y, a, d;
    if (f.tile) { a = -90 * RAD; d = 170; x = this.cx + f.side * 40; y = this.stackTop() - 200 + 175 * k; } else { a = f.way * RAD; d = this.far * 0.62; x = this.cx + Math.cos(a) * this.far * k; y = this.cy - Math.sin(a) * this.far * k * 0.97; }
    const bx = x - Math.cos(a) * d * k, by = y + Math.sin(a) * d * k, nx = Math.sin(a), ny = Math.cos(a); c.save(); c.globalAlpha = fade;
    for (const [r, col] of [[0.62, '#ff5a1f'], [0.46, '#ff9a24'], [0.3, '#ffe14d']]) { const q = s * r; c.fillStyle = col; c.beginPath(); c.moveTo(bx, by); c.quadraticCurveTo((bx + x) / 2 + nx * q, (by + y) / 2 + ny * q, x + nx * q, y + ny * q); c.lineTo(x - nx * q, y - ny * q); c.quadraticCurveTo((bx + x) / 2 - nx * q, (by + y) / 2 - ny * q, bx, by); c.fill(); c.beginPath(); c.arc(x, y, q, 0, 7); c.fill(); }
    c.translate(x, y); if (Math.cos(a) > 0.2 || f.side > 0) c.scale(-1, 1); c.drawImage(m, -s / 2, -s * 0.38, s, s * 0.765); c.restore();
  }
  stackUp(c) {
    const m = img.tile; if (!ready(m)) return; const w = this.me * 1.15, h = w * 110 / 600, slide = this.final === 1 ? (1 - clamp(this.finalT / 0.5, 0, 1)) * 320 : 0, n = 6;
    for (let k = n; k >= 0; k--) c.drawImage(m, this.cx - w / 2, this.stackTop() - h / 2 + k * 30 + this.drop * 30 * (k ? 1 : 0.3) + slide, w, h);
  }
}

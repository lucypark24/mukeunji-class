/* 게임 세 가지의 규칙과 그리기. 화면은 늘 960×540, 한 칸은 60 */
import { COLS, ROWS, T, GAMES, HEROES, PLACES, MONSTERS, ITEMS, spread } from './parts.js';
export const W = 960, H = 540; const C = 60;
/* 난이도: 빠르기 1~3에 곱하는 값, 주인공과 몬스터의 1초 이동 거리 */
const FAST = [0, 0.8, 1, 1.25], WALK = 215, FOE = 85, CHASE = 62, SCROLL = 165, GRAV = 1900, LEAP = 770, BOUNCE = 1090;
const SAFE = 1.6, SHIELD = 2, FREEZE = 3, REST = { shield: 5, freeze: 7, shoot: 0.32, jump: 0.75 };
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const store = {};
export function picture(src) { if (!store[src]) { store[src] = new Image(); store[src].src = src; } return store[src]; }

export class Play {
  /* joy: {x, y, act(name) → 누르고 있는지, hit(name) → 방금 눌렀는지, aim: 기울이기일 때 {x, y}} */
  constructor(g, mine, on) { this.g = g; this.mine = mine; this.on = on; this.stage = 0; this.time = 0; this.got = 0; this.hearts = +g.hearts; this.clock = 0; this.load(); }
  load() {
    const m = this.map = this.g.maps[this.stage], fly = this.fly = this.g.game === 'fly'; this.k = FAST[this.g.speed]; this.state = 'run'; this.scroll = 0; this.left = 0; this.pops = []; this.shots = []; this.things = []; this.cool = {}; this.safe = 1; this.shield = 0; this.ice = 0; this.hop = 0; this.want = 0; this.step2 = 0;
    const s = m.indexOf(T.start); this.home = fly ? { x: 150, y: H / 2 } : { x: (s % COLS) * C + 30, y: Math.floor(s / COLS) * C + (this.g.game === 'jump' ? 35 : 30) };
    this.h = { ...this.home, vx: 0, vy: 0, face: 1, dir: [1, 0], ground: 0 };
    m.forEach((t, i) => { if (!t || t === T.start || (t === T.wall && !fly)) return; const x = i % COLS * C + 30 + (fly ? W : 0), y = Math.floor(i / COLS) * C + 30; if (t === T.item) this.left++; const o = { t, x, y, y0: y, d: -1, seed: i }; if (t === T.side && !fly) o.walk = this.solid(x, y + C); this.things.push(o); });
  }
  solid(x, y) { const c = Math.floor(x / C), r = Math.floor(y / C); if (c < 0 || c >= COLS) return true; if (r < 0 || r >= ROWS) return this.g.game === 'maze'; return this.map[r * COLS + c] === T.wall; }
  blocked(x, y, w, h) { const e = 0.01; return this.solid(x - w, y - h) || this.solid(x + w - e, y - h) || this.solid(x - w, y + h - e) || this.solid(x + w - e, y + h - e); }
  get open() { return this.g.rule === 'free' || this.left === 0; }
  tick(dt, joy) { this.clock += dt; this.pops = this.pops.filter(p => (p.age += dt) < 0.8); if (this.state !== 'run') return; const n = Math.ceil(dt / (1 / 120)); for (let i = 0; i < n && this.state === 'run'; i++) this.step(dt / n, joy, i === 0); }
  ready(name) { return !(this.cool[name] > 0); }
  step(dt, joy, first) {
    const g = this.g.game, h = this.h, k = this.k; this.time += dt; for (const n in this.cool) this.cool[n] -= dt; this.safe -= dt; this.shield -= dt; this.ice -= dt; this.hop -= dt; this.want -= dt;
    let { x: dx, y: dy } = joy;
    if (joy.aim) { const ax = joy.aim.x - h.x, ay = joy.aim.y - h.y, far = Math.hypot(ax, ay); dx = g === 'jump' ? (Math.abs(ax) < 18 ? 0 : Math.sign(ax)) : far < 12 ? 0 : ax / Math.max(far, 60); dy = g === 'jump' ? 0 : far < 12 ? 0 : ay / Math.max(far, 60); }
    else if (dx && dy && g !== 'jump') { dx *= 0.74; dy *= 0.74; }
    if (Math.abs(dx) > 0.2) h.face = Math.sign(dx); if (dx || dy) h.dir = Math.abs(dx) >= Math.abs(dy) ? [Math.sign(dx), 0] : [0, Math.sign(dy)];
    const v = WALK * k * (joy.act('dash') ? 1.65 : 1); h.go = !!(dx || dy);
    if (first) {
      // 점프 버튼이 없는 점프 모험은 스틱을 위로 밀어 뛰어요
      if (joy.hit('jump') || (g === 'jump' && !this.g.btn.includes('jump') && joy.up)) this.want = 0.13;
      if (joy.hit('shield') && this.ready('shield')) { this.shield = SHIELD; this.cool.shield = REST.shield; this.on('shield'); }
      if (joy.hit('freeze') && this.ready('freeze')) { this.ice = FREEZE; this.cool.freeze = REST.freeze; this.on('shield'); }
      if (joy.act('shoot') && this.ready('shoot')) { this.cool.shoot = REST.shoot; const d = g === 'maze' ? h.dir : g === 'fly' ? [1, 0] : [h.face, 0]; this.shots.push({ x: h.x + d[0] * 26, y: h.y + d[1] * 26, d, far: 0 }); this.on('shoot'); }
    }
    if (g === 'maze') {
      if (this.want > 0 && this.ready('jump')) { this.want = 0; this.hop = 0.6; this.cool.jump = REST.jump; this.on('jump'); }
      const R = 20, mx = dx * v * dt, my = dy * v * dt, cx = Math.floor(h.x / C) * C + 30, cy = Math.floor(h.y / C) * C + 30, near = (from, to) => clamp(to - from, -v * dt, v * dt);
      if (!this.blocked(h.x + mx, h.y, R, R)) h.x += mx; else if (!dy && !this.solid(cx + Math.sign(dx) * C, cy)) h.y += near(h.y, cy); // 모퉁이에 걸리면 길 가운데로 살짝 밀어 줘요
      if (!this.blocked(h.x, h.y + my, R, R)) h.y += my; else if (!dx && !this.solid(cx, cy + Math.sign(dy) * C)) h.x += near(h.x, cx);
    } else if (g === 'jump') {
      const w = 17, t = 25; h.vx += (dx * v - h.vx) * (1 - Math.exp(-dt * 16)); const mx = h.vx * dt;
      if (!this.blocked(h.x + mx, h.y, w, t)) h.x += mx; else h.vx = 0;
      h.ground -= dt; if (this.want > 0 && h.ground > 0) { h.vy = -LEAP; h.ground = 0; this.want = 0; this.on('jump'); }
      h.vy = Math.min(h.vy + GRAV * dt, 900); const my = h.vy * dt;
      if (!this.blocked(h.x, h.y + my, w, t)) h.y += my; else if (h.vy > 0) { h.y = Math.floor((h.y + my + t) / C) * C - t; h.vy = 0; h.ground = 0.1; } else { h.y = Math.ceil((h.y + my - t) / C) * C + t; h.vy = 0; }
      if (h.y > H + 60) { this.hurt(true); if (this.state !== 'run') return; }
    } else {
      h.x = clamp(h.x + dx * v * 1.25 * dt, 36, W - 36); h.y = clamp(h.y + dy * v * 1.25 * dt, 32, H - 32);
      this.scroll += SCROLL * k * dt; if (this.scroll > W * 2 + 40) { this.finish('clear'); return; }
    }
    this.foes(dt);
    for (const s of this.shots) { s.x += s.d[0] * 560 * dt; s.y += s.d[1] * 560 * dt; s.far += 560 * dt; if (s.far > 900 || s.x < -20 || s.x > W + 20 || (!this.fly && this.solid(s.x, s.y))) s.off = 1; }
    for (const o of this.things) {
      if (o.off) continue; const px = o.x - h.x, py = o.y - h.y, foe = o.t >= T.side && o.t <= T.chase;
      for (const s of this.shots) if (!s.off && (foe || (this.fly && o.t === T.wall)) && Math.abs(s.x - o.x) < 32 && Math.abs(s.y - o.y) < 32 && o.x < W + 20) { s.off = 1; if (foe) { this.beat(o); break; } }
      if (o.off) continue; const near = (a, b = a) => Math.abs(px) < a && Math.abs(py) < b;
      if (o.t === T.item && near(42, 44)) { o.off = 1; this.left--; this.got++; this.pop(o, '+1'); this.on('get', this.got); if (!this.left && this.g.rule === 'all' && !this.fly) this.on('open'); }
      else if (o.t === T.heart && near(42, 44)) { o.off = 1; this.hearts = Math.min(9, this.hearts + 1); this.pop(o, '하트 +1'); this.on('heart'); }
      else if (o.t === T.goal && near(26, 34) && this.open) { this.finish('clear'); return; }
      else if (o.t === T.spring && near(34, 40) && h.vy > 60) { h.vy = -BOUNCE; h.ground = 0; o.push = this.clock; this.on('jump'); }
      else if (foe && g === 'jump' && near(40, 48) && h.vy > 120 && py > 12) { h.vy = -LEAP * 0.7; this.beat(o); }
      else if ((foe || o.t === T.trap || (this.fly && o.t === T.wall)) && near(foe ? 34 : o.t === T.wall ? 46 : 32, foe ? 38 : o.t === T.wall ? 46 : g === 'jump' ? 36 : 32) && !(g === 'maze' && this.hop > 0)) { if (foe && this.shield > 0) this.beat(o); else this.hurt(); if (this.state !== 'run') return; }
    }
    this.things = this.things.filter(o => !o.off && o.x > -70); this.shots = this.shots.filter(s => !s.off);
  }
  foes(dt) {
    const g = this.g.game, k = this.k, h = this.h, ice = this.ice > 0, cell = (x, y) => Math.floor(y / C) * COLS + Math.floor(x / C);
    for (const o of this.things) {
      if (this.fly) { o.x -= SCROLL * k * dt; if (ice || o.x > W + 30) continue; if (o.t === T.side) o.x -= 70 * k * dt; if (o.t === T.updown) o.y = clamp(o.y0 + Math.sin(this.time * 2.6 + o.seed) * 85, 30, H - 30); if (o.t === T.chase && o.x > h.x) o.y += clamp(h.y - o.y, -95 * k * dt, 95 * k * dt); continue; }
      if (ice) continue; const v = FOE * k * dt;
      if (o.t === T.side) { const nx = o.x + o.d * v, edge = nx + o.d * 28; if (this.solid(edge, o.y) || (o.walk && !this.solid(edge, o.y + C))) o.d *= -1; else o.x = nx; }
      else if (o.t === T.updown) { const ny = o.y + o.d * v, edge = ny + o.d * 28; if (edge < 0 || edge > H || this.solid(o.x, edge)) o.d *= -1; else o.y = ny; }
      else if (o.t === T.chase) {
        let tx = h.x, ty = h.y;
        if (g === 'maze') { // 가장 가까운 길로 한 칸씩
          if (!o.to || (Math.abs(o.to.x - o.x) < 1 && Math.abs(o.to.y - o.y) < 1)) { const i = cell(o.x, o.y), me = cell(h.x, h.y), d = spread(this.map, me), c = i % COLS; let best = i; for (const [j, ok] of [[i - 1, c > 0], [i + 1, c < COLS - 1], [i - COLS, i >= COLS], [i + COLS, i + COLS < d.length]]) if (ok && d[j] >= 0 && d[i] >= 0 && d[j] < d[best]) best = j; o.to = { x: best % COLS * C + 30, y: Math.floor(best / COLS) * C + 30 }; }
          tx = o.to.x; ty = o.to.y;
        }
        const ax = tx - o.x, ay = ty - o.y, far = Math.hypot(ax, ay), s = Math.min(far, CHASE * k * (g === 'maze' ? 1.25 : 1) * dt); if (far > 0.01) { o.x += ax / far * s; o.y += ay / far * s; if (Math.abs(ax) > 2) o.d = Math.sign(ax); }
      }
    }
  }
  beat(o) { o.off = 1; this.pop(o, '펑!'); this.on('beat'); }
  pop(o, text) { this.pops.push({ x: o.x, y: o.y, text, age: 0 }); }
  hurt(fell) {
    if (!fell && (this.safe > 0 || this.shield > 0)) return; this.hearts--; this.safe = SAFE; this.on('hurt');
    if (fell) Object.assign(this.h, this.home, { vx: 0, vy: 0 }); if (this.hearts <= 0) this.finish('lose');
  }
  finish(s) { const last = this.stage === this.g.maps.length - 1; this.state = s === 'clear' && last ? 'win' : s; this.on('end', this.state); }
  next() { this.stage++; this.load(); }
}

/* ================= 그리기 ================= */
export class Painter {
  constructor(canvas) { this.cv = canvas; this.c = canvas.getContext('2d'); }
  begin() { const cv = this.cv, d = Math.min(2, devicePixelRatio || 1), w = Math.round(cv.clientWidth * d), h = Math.round(w * H / W); if (!w) return false; if (cv.width !== w || cv.height !== h) { cv.width = w; cv.height = h; } this.c.setTransform(w / W, 0, 0, w / W, 0, 0); this.c.lineJoin = this.c.lineCap = 'round'; return true; }
  put(src, x, y, size, flip = 1, turn = 0, sy = 1) { const i = typeof src === 'string' ? picture(src) : src, c = this.c; if (!i.complete || !i.naturalWidth) return; const k = size / Math.max(i.naturalWidth, i.naturalHeight), w = i.naturalWidth * k, h = i.naturalHeight * k; c.save(); c.translate(x, y); c.rotate(turn); c.scale(flip, sy); c.drawImage(i, -w / 2, -h / 2, w, h); c.restore(); }
  back(g, t, scroll = 0) {
    const c = this.c, P = PLACES[g.place];
    if (g.game === 'maze') { for (let r = 0; r < ROWS; r++) for (let q = 0; q < COLS; q++) { c.fillStyle = P.floor[(r + q) % 2]; c.fillRect(q * C, r * C, C + 1, C + 1); } return; }
    const s = c.createLinearGradient(0, 0, 0, H); s.addColorStop(0, P.sky[0]); s.addColorStop(1, P.sky[1]); c.fillStyle = s; c.fillRect(0, 0, W, H);
    if (P.stars) { c.fillStyle = '#fff'; for (let i = 0; i < 40; i++) { c.globalAlpha = 0.3 + 0.5 * Math.abs(Math.sin(t + i)); c.beginPath(); c.arc((i * 137.5) % W, (i * 71) % 400, 1 + i % 3, 0, 7); c.fill(); } c.globalAlpha = 1; c.fillStyle = '#ffe9a6'; c.beginPath(); c.arc(790, 90, 42, 0, 7); c.fill(); }
    c.fillStyle = P.hill; c.beginPath(); for (let i = -1; i < 5; i++) { const x = i * 300 - (scroll * 0.25) % 300 + 120; c.moveTo(x + 215, H); c.ellipse(x, H, 215, 150 + ((i + 5) * 37) % 40, 0, Math.PI, 0); } c.fill();
    c.globalAlpha = 0.45; for (let i = -1; i < 4; i++) this.put(P.deco[(i + 4) % P.deco.length], i * 330 - (scroll * 0.4) % (330 * P.deco.length) + 230, H - 62, 120); c.globalAlpha = 1;
    if (P.snow || P.bubbles) { c.fillStyle = 'rgba(255,255,255,.7)'; for (let i = 0; i < 26; i++) { const y = (i * 83 + t * (22 + i % 5 * 9)) % H; c.beginPath(); c.arc((i * 137.5 + Math.sin(t + i) * 12) % W, P.snow ? y : H - y, 2 + i % 3, 0, 7); c.fill(); } }
  }
  block(g, x, y, above, lone) {
    const c = this.c, P = PLACES[g.place]; c.fillStyle = P.wall; c.fillRect(x, y, C + 0.6, C + 0.6);
    c.fillStyle = 'rgba(0,0,0,.13)'; c.fillRect(x, y + 29, C, 3); c.fillRect(x + 29, y, 3, 30); c.fillRect(x + 10, y + 32, 3, 28); c.fillRect(x + 46, y + 32, 3, 28);
    if (!above || lone) { c.fillStyle = P.top; c.fillRect(x, y, C + 0.6, 15); c.fillStyle = P.line; c.fillRect(x, y, C + 0.6, 3); }
  }
  walls(g, m) { const c = this.c, at = (q, r) => m[r * COLS + q] === T.wall; c.fillStyle = PLACES[g.place].line; for (let r = 0; r < ROWS; r++) for (let q = 0; q < COLS; q++) if (at(q, r)) c.fillRect(q * C - 3, r * C - 3, C + 6, C + 6); for (let r = 0; r < ROWS; r++) for (let q = 0; q < COLS; q++) if (at(q, r)) this.block(g, q * C, r * C, r > 0 && at(q, r - 1)); }
  thing(g, o, t, look = {}) {
    const c = this.c, { x, y } = o, bob = Math.sin(t * 3 + x / 40) * 3;
    switch (o.t) {
      case T.wall: c.fillStyle = PLACES[g.place].line; c.fillRect(x - 33, y - 33, C + 6, C + 6); this.block(g, x - 30, y - 30, false); break;
      case T.item: this.put(ITEMS[g.item].img, x, y + bob, 46); break;
      case T.heart: c.fillStyle = '#ff4057'; c.strokeStyle = '#fff'; c.lineWidth = 5; c.beginPath(); c.moveTo(x, y + 20 + bob); c.bezierCurveTo(x - 42, y - 6 + bob, x - 18, y - 32 + bob, x, y - 10 + bob); c.bezierCurveTo(x + 18, y - 32 + bob, x + 42, y - 6 + bob, x, y + 20 + bob); c.stroke(); c.fill(); break;
      case T.trap:
        c.fillStyle = '#e9edf5'; c.strokeStyle = '#2b2f42'; c.lineWidth = 3; c.beginPath();
        if (g.game === 'jump') { c.moveTo(x - 29, y + 30); for (let i = 0; i < 3; i++) { c.lineTo(x - 19 + i * 19, y - 12); c.lineTo(x - 10 + i * 19.5, y + 30); } } else for (let i = 0; i < 20; i++) { const a = i * Math.PI / 10 + t * 0.6, r = i % 2 ? 15 : 27; c.lineTo(x + Math.cos(a) * r, y + Math.sin(a) * r); }
        c.closePath(); c.fill(); c.stroke(); break;
      case T.spring: { const up = look.push != null && t - look.push < 0.25 ? 16 : 0; c.strokeStyle = '#39405c'; c.lineWidth = 5; c.beginPath(); c.moveTo(x - 14, y + 28); for (let i = 1; i < 5; i++) c.lineTo(x + (i % 2 ? 14 : -14), y + 28 - i * (7 + up / 4)); c.stroke(); c.fillStyle = '#ffc82e'; c.strokeStyle = '#39405c'; c.lineWidth = 3; c.beginPath(); c.roundRect(x - 26, y - 11 - up, 52, 13, 5); c.fill(); c.stroke(); break; }
      case T.goal: this.put('../assets/icons/hanok/gate.webp', x, y - 3, 74); if (look.shut) { c.fillStyle = '#ffc82e'; c.strokeStyle = '#3a2410'; c.lineWidth = 4; c.beginPath(); c.arc(x, y - 1, 10, Math.PI, 0); c.stroke(); c.beginPath(); c.roundRect(x - 15, y - 2, 30, 24, 5); c.fill(); c.stroke(); } break;
      case T.start: this.hero(g, x, y, t, look); break;
      default: this.foe(g, o, t, look);
    }
  }
  foe(g, o, t, look = {}) {
    const c = this.c, m = MONSTERS[g.foe], bob = o.walk ? -Math.abs(Math.sin(t * 7 + o.seed)) * 5 : Math.sin(t * 4 + o.x / 50) * 3, x = o.x, y = o.y + bob, d = o.d || -1;
    if (m.img) this.put(m.img, x, y, 62, m.left ? -d : d); // 두루미 그림만 왼쪽을 봐요
    else {
      const f = Math.sin(t * 9 + o.x) * 4, body = (k, col) => { c.fillStyle = col; c.beginPath(); c.moveTo(x + f * k, y - 34 * k); c.bezierCurveTo(x + 8 * k, y - 18 * k, x + 27 * k, y - 8 * k, x + 24 * k, y + 8 * k); c.bezierCurveTo(x + 21 * k, y + 32 * k, x - 21 * k, y + 32 * k, x - 24 * k, y + 8 * k); c.bezierCurveTo(x - 27 * k, y - 6 * k, x - 9 * k, y - 10 * k, x + f * k, y - 34 * k); c.fill(); };
      body(1.1, '#16356f'); body(1, '#2f86ff'); body(0.72, '#9be8ff'); c.fillStyle = '#16233f'; for (const s of [-8, 8]) { c.beginPath(); c.ellipse(x + s + d * 2, y + 5, 3.6, 5.6, 0, 0, 7); c.fill(); } c.strokeStyle = '#16233f'; c.lineWidth = 3; c.beginPath(); c.moveTo(x - 14 + d * 2, y - 5); c.lineTo(x - 5 + d * 2, y - 1); c.moveTo(x + 14 + d * 2, y - 5); c.lineTo(x + 5 + d * 2, y - 1); c.stroke(); c.beginPath(); c.arc(x + d * 2, y + 17, 4, Math.PI, 0); c.stroke();
    }
    if (look.ice) { c.fillStyle = 'rgba(190,235,255,.6)'; c.strokeStyle = '#fff'; c.lineWidth = 3; c.beginPath(); c.roundRect(x - 31, y - 31, 62, 62, 9); c.fill(); c.stroke(); }
    if (look.way) { c.strokeStyle = '#fff'; c.lineWidth = 9; const a = () => { c.beginPath(); if (o.t === T.chase) c.arc(x, y, 27, -0.6, 4.2); else { const v = o.t === T.updown, p = (a, b) => v ? [x + b, y + a] : [x + a, y + b]; for (const s of look.way === 'fly' && !v ? [-1] : [-1, 1]) { c.moveTo(...p(s * 20, -7)); c.lineTo(...p(s * 28, 0)); c.lineTo(...p(s * 20, 7)); } } c.stroke(); }; a(); c.strokeStyle = '#e23a2e'; c.lineWidth = 4.5; a(); }
  }
  hero(g, x, y, t, s = {}) {
    const c = this.c, q = g.hero === 'mine' && s.mine ? { run: s.mine } : HEROES[g.hero] || HEROES.mk, fly = g.game === 'fly', src = s.hurt && q.hurt ? q.hurt : s.air && q.up ? q.up : q.run, size = g.game === 'jump' ? 76 : 70, hop = s.go && !s.air && !fly ? Math.abs(Math.sin(t * 12)) * 5 : 0, base = g.game === 'jump' ? -11 : -5;
    if (g.game === 'maze') { c.fillStyle = 'rgba(0,0,0,.2)'; c.beginPath(); c.ellipse(x, y + 24, 19, 6, 0, 0, 7); c.fill(); }
    if (fly) this.put('../assets/icons/deco/cloud-swirl.webp', x, y + 30, 70);
    this.put(src, x, y + base - hop - (s.hop || 0), size, s.face || 1, s.tilt || 0);
    if (s.shield) { c.strokeStyle = '#fff'; c.fillStyle = 'rgba(120,220,255,.28)'; c.lineWidth = 4; c.beginPath(); c.arc(x, y - 5, 45 + Math.sin(t * 9) * 2, 0, 7); c.fill(); c.stroke(); }
  }
  /* 만드는 화면 */
  edit(g, m, t, cur, mine) {
    if (!this.begin()) return; const c = this.c; this.back(g, t); if (g.game !== 'fly') this.walls(g, m);
    c.strokeStyle = PLACES[g.place].stars ? 'rgba(255,255,255,.2)' : 'rgba(20,30,60,.15)'; c.lineWidth = 1; c.beginPath(); for (let i = 1; i < COLS; i++) { c.moveTo(i * C, 0); c.lineTo(i * C, H); } for (let i = 1; i < ROWS; i++) { c.moveTo(0, i * C); c.lineTo(W, i * C); } c.stroke();
    m.forEach((v, i) => { if (v && (v !== T.wall || g.game === 'fly')) this.thing(g, { t: v, x: i % COLS * C + 30, y: Math.floor(i / COLS) * C + 30, d: -1, seed: i }, v === T.goal || v === T.start || v === T.trap ? 0 : t, { mine, way: g.game === 'fly' ? 'fly' : 'map' }); });
    if (cur) { const x = cur.c * C, y = cur.r * C; c.strokeStyle = '#1d1216'; c.lineWidth = 8; c.strokeRect(x + 3, y + 3, C - 6, C - 6); c.strokeStyle = '#ffc82e'; c.lineWidth = 4; c.strokeRect(x + 3, y + 3, C - 6, C - 6); }
  }
  /* 노는 화면 */
  play(p, aim) {
    if (!this.begin()) return; const c = this.c, g = p.g, h = p.h, t = p.clock; this.back(g, t, p.scroll); if (!p.fly) this.walls(g, p.map);
    for (const o of p.things) { const foe = o.t >= T.side && o.t <= T.chase; foe ? this.foe(g, o, t, { ice: p.ice > 0 }) : this.thing(g, o, t, { shut: !p.open, push: o.push }); }
    for (const s of p.shots) { c.fillStyle = '#ff7a1a'; c.beginPath(); c.arc(s.x, s.y, 12, 0, 7); c.fill(); c.fillStyle = '#ffe14a'; c.beginPath(); c.arc(s.x, s.y, 7, 0, 7); c.fill(); }
    const hurt = p.safe > SAFE - 0.6; if (!(p.safe > 0 && !hurt && p.time > 0.05 && Math.floor(t * 10) % 2)) this.hero(g, h.x, h.y, t, { face: h.face, go: h.go, air: g.game === 'jump' ? h.ground <= 0 : p.hop > 0, hop: p.hop > 0 ? Math.sin(p.hop / 0.6 * Math.PI) * 34 : 0, hurt, shield: p.shield > 0, mine: p.mine });
    if (aim) { c.strokeStyle = '#1d1216'; c.lineWidth = 7; const ring = () => { c.beginPath(); c.arc(aim.x, aim.y, 13, 0, 7); c.stroke(); }; ring(); c.strokeStyle = '#ffc82e'; c.lineWidth = 3.5; ring(); }
    c.textAlign = 'center'; c.font = '28px "Do Hyeon","Noto Sans KR",sans-serif'; c.lineWidth = 7; c.strokeStyle = '#1d1216'; c.fillStyle = '#ffe14a'; for (const q of p.pops) { c.globalAlpha = 1 - q.age / 0.8; c.strokeText(q.text, q.x, q.y - 18 - q.age * 50); c.fillText(q.text, q.x, q.y - 18 - q.age * 50); } c.globalAlpha = 1;
  }
}

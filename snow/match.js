/* 눈싸움 한 판: 나, 상대, 눈덩이, 규칙 */
import * as T from '../ski/vendor/three.min.js';
import { Yard, FOE_Z, WALL_Z, HALF } from './yard.js';
import { makeDoll, newBall } from './dolls.js';
import { sound } from './sound.js';

export const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
const rnd = (a, b) => a + Math.random() * (b - a), pick = a => a[Math.floor(Math.random() * a.length)];
export const NAME = { mk: '묵은지', dr: '마우스도령', sm: '눈사람 대장' };
const HEARTS = 5;
/* 판마다 상대. lob: 높이 던지기(옆으로 피하기), fast: 곧게 던지기(숙여도 됨), fan: 세 갈래, row: 한 줄로(꼭 숙이기) */
const rounds = rival => [
  [{ who: rival, hp: 5, speed: 2.6, wind: 0.9, rest: 0.9, fly: 1.35, dodge: 0.15, kinds: ['lob', 'lob', 'fast'] }],
  [{ who: 'sm', hp: 6, speed: 2.1, wind: 0.95, rest: 0.8, fly: 1.3, dodge: 0.1, kinds: ['row', 'fan', 'lob', 'fan'] }],
  [{ who: rival, hp: 5, speed: 3.4, wind: 0.75, rest: 1.1, fly: 1.1, dodge: 0.35, kinds: ['fast', 'lob', 'fan'] }, { who: 'sm', hp: 5, speed: 2.1, wind: 0.95, rest: 1.5, fly: 1.25, dodge: 0.1, kinds: ['lob', 'row', 'lob'] }],
];
export const ROUNDS = 3;

export class Match {
  /* ui: { cheer(글), tip(종류), hud(), hurt(), over(이겼나) } */
  constructor(ui) {
    this.ui = ui; this.state = 'demo'; this.clock = 0; this.shake = 0; this.char = 'mk'; this.sense = null;
    this.input = { keys: new Set(), src: 'key', mouse: 0, toss: false, duckUntil: 0, held: false };
    const scene = this.scene = new T.Scene(); this.camera = new T.PerspectiveCamera(46, 1, 0.1, 300); this.yard = new Yard(scene); this.sun = this.yard.sun;
    this.dolls = {}; this.balls = []; this.pool = []; this.foes = [];
    this.bits = Array.from({ length: 320 }, () => ({ life: 0 })); this.bitAt = 0; this.spray = this.dots(320, 0.2, 1);
    this.flakes = this.dots(300, 0.1, 0.9); this.flakePos = Array.from({ length: 300 }, () => [rnd(-15, 15), rnd(0, 11), rnd(-22, 5)]);
    this.aimRing = new T.Mesh(new T.TorusGeometry(0.6, 0.055, 8, 34), new T.MeshBasicMaterial({ color: '#fff', transparent: true, opacity: 0.6 })); this.aimRing.rotation.x = -Math.PI / 2; this.aimRing.scale.z = 0.3; scene.add(this.aimRing);
    this.ringGeo = new T.TorusGeometry(0.6, 0.06, 8, 34); this.diskGeo = new T.CylinderGeometry(0.6, 0.6, 0.01, 34);
    this.setChar('mk'); this.reset(true);
  }
  dots(n, size, opacity) {
    const c = document.createElement('canvas'); c.width = c.height = 32; const x = c.getContext('2d'), gr = x.createRadialGradient(16, 16, 0, 16, 16, 16); gr.addColorStop(0, '#fff'); gr.addColorStop(0.55, '#fff'); gr.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = gr; x.fillRect(0, 0, 32, 32);
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(new Float32Array(n * 3).fill(-999), 3));
    const p = new T.Points(g, new T.PointsMaterial({ size, map: new T.CanvasTexture(c), transparent: true, opacity, depthWrite: false })); p.frustumCulled = false; p.renderOrder = 3; this.scene.add(p); return p;
  }
  doll(role, name) { // 나와 상대가 같은 인형이어도 되도록 자리마다 따로
    const k = role + name; if (!this.dolls[k]) { this.dolls[k] = makeDoll(name); this.scene.add(this.dolls[k].group); this.dolls[k].group.visible = false; } return this.dolls[k];
  }
  setChar(name) { this.char = name; this.rival = name === 'mk' ? 'dr' : 'mk'; if (this.me) this.me.doll.group.visible = false; if (this.me) { this.me.doll = this.doll('me', name); this.me.doll.group.visible = true; } }

  reset(demo) {
    for (const b of this.balls) this.drop(b); this.balls = [];
    this.me = { x: 0, vx: 0, duck: false, hp: HEARTS, cool: 0, toss: -1, side: 1, hit: 0, safe: 0, doll: this.doll('me', this.char) }; this.me.doll.group.visible = true;
    Object.assign(this, { score: 0, hits: 0, dodged: 0, chain: 0, thrown: 0, time: 0, round: 0, gap: 0, tips: new Set(), won: false, camX: 0, slow: 0 });
    this.clearInput(); this.startRound(demo ? 2 : 0, demo);
  }
  clearInput() { const i = this.input; i.keys.clear(); i.toss = i.held = false; i.src = 'key'; i.duckUntil = 0; this.touch = null; }
  startRound(n, quiet) {
    this.round = n; for (const f of this.foes) f.doll.group.visible = false; this.yard.resetWalls(true); const list = rounds(this.rival)[n];
    this.foes = list.map((cfg, i) => {
      const x = list.length > 1 ? (i ? 2 : -2) : 0, doll = this.doll('foe', cfg.who); doll.group.visible = true;
      return { cfg, doll, i, hp: cfg.hp, max: cfg.hp, x, vx: 0, tx: x, state: 'rest', t: 1 + i * 1.2, wind: 0, toss: -1, side: i % 2, hit: 0, safe: 0, out: 0, duck: false, kind: 'lob', size: cfg.who === 'sm' ? 1.32 : 1.22, bag: [], lane: list.length > 1 ? (i ? [0.7, HALF] : [-HALF, -0.7]) : [-HALF, HALF] };
    });
    if (!quiet && n) { sound.round(); this.ui.cheer(n === 1 ? '눈사람 대장 등장!' : '둘이 한꺼번에!'); } this.ui.hud();
  }

  /* ---------- 눈덩이 ---------- */
  throwBall(o) {
    const b = this.pool.pop() || { mesh: newBall(), ring: null }; Object.assign(b, { t: 0, dead: false, near: false, ...o }); b.mesh.visible = true; b.mesh.scale.setScalar(o.size || 1); b.mesh.position.copy(b.from); this.scene.add(b.mesh);
    if (o.foe && !o.noRing) {
      if (!b.ring) { b.ring = new T.Group(); b.ring.add(new T.Mesh(this.ringGeo, new T.MeshBasicMaterial({ color: '#ff3d3d' })), new T.Mesh(this.diskGeo, new T.MeshBasicMaterial({ color: '#ff3d3d', transparent: true, opacity: 0.3, depthWrite: false }))); b.ring.children[0].rotation.x = -Math.PI / 2; b.ring.children[0].scale.z = 0.35; }
      b.ring.position.set(b.to.x, 0.04, 0); this.scene.add(b.ring);
    } this.balls.push(b); return b;
  }
  drop(b) { this.scene.remove(b.mesh); if (b.ring) this.scene.remove(b.ring); b.dead = true; this.pool.push(b); }
  burst(p, n, power = 2.4, up = 1) {
    for (let i = 0; i < n; i++) { const b = this.bits[this.bitAt = (this.bitAt + 1) % this.bits.length], a = rnd(0, 6.3), v = power * rnd(0.3, 1); Object.assign(b, { life: rnd(0.35, 0.8), x: p.x, y: p.y, z: p.z, vx: Math.cos(a) * v, vy: rnd(0.2, 1.3) * power * up, vz: Math.sin(a) * v }); }
  }
  myThrow(side) {
    const m = this.me; if (m.cool > 0 || m.hit > 0.5) return; m.cool = 0.65; m.toss = 0; m.side = side;
    const f = this.target(); let x = m.x, y = 0.3;
    if (f) { x = clamp(f.x + f.vx * 0.3, -HALF - 0.4, HALF + 0.4); y = f.duck ? 0.35 : 1.15; }
    this.throwBall({ foe: false, from: new T.Vector3(m.x + (side ? 0.32 : -0.32), m.duck ? 1.35 : 1.75, -0.4), to: new T.Vector3(x, y, FOE_Z), dur: 0.5, arc: f && !f.duck ? 0.75 : 0.25 });
    if (this.state === 'run') { this.thrown++; sound.toss(); }
    for (const g of this.foes) if (g === f && !g.duck && g.hit <= 0 && (g.state === 'walk' || g.state === 'rest') && Math.random() < g.cfg.dodge) { g.tx = clamp(g.x + (g.x > (g.lane[0] + g.lane[1]) / 2 ? -1 : 1) * 2.4, ...g.lane); g.state = 'walk'; g.dash = 0.6; }
  }
  /* 마주 보고 있는 상대 */
  target() { let best = null, d = 1.55; for (const f of this.foes) { const e = Math.abs(f.x - this.me.x); if (!f.out && e < d) { d = e; best = f; } } return best; }
  foeThrow(f) {
    f.toss = 0; const { fly } = f.cfg, tx = this.me.x, k = f.kind, y0 = 1.8 * f.size * 0.92, from = dx => new T.Vector3(f.x + dx, y0, FOE_Z + 0.5);
    const one = (x, o = {}) => this.throwBall({ foe: true, kind: k, from: from(f.side ? -0.35 : 0.35), to: new T.Vector3(clamp(x, -HALF - 0.6, HALF + 0.6), 0.75, 0), dur: fly, arc: 1.7, size: 1.35, ...o });
    if (k === 'lob') one(tx); else if (k === 'fast') one(tx, { to: new T.Vector3(tx, 1.42, 0), arc: 0.12, dur: fly * 0.8, size: 1.25 });
    else if (k === 'fan') for (const d of [-2.1, 0, 2.1]) one(tx + d); 
    else for (let i = 0; i < 9; i++) { const x = -HALF - 0.5 + i * (HALF * 2 + 1) / 8; this.throwBall({ foe: true, kind: k, noRing: true, from: from((i - 4) * 0.12), to: new T.Vector3(x, 1.42, 0), dur: fly * 1.05, arc: 0.25, size: 1.25, mid: i === 4 }); }
    if (this.state === 'run') { sound.foeToss(); this.hint(k); }
  }
  hint(k) { if (!this.tips.has(k)) { this.tips.add(k); this.ui.tip(k); } }
  hitFoe(f, b) {
    const play = this.state === 'run'; this.burst(b.mesh.position, 34, 3); f.hit = 1; f.safe = 2.3; f.wind = 0; f.toss = -1; f.state = 'hurt'; f.duck = false; f.vx = 0;
    if (!play) return; f.hp--; this.hits++; this.chain++; const gain = 100 + Math.min(this.chain - 1, 5) * 20; this.score += gain; sound.hit(this.chain - 1);
    this.ui.cheer(this.chain > 2 ? this.chain + '번 연속!' : pick(['명중!', '맞혔다!', '펑!']));
    if (f.hp <= 0) { f.out = 0.01; f.state = 'out'; this.burst(b.mesh.position, 50, 4); }
    if (this.foes.every(g => g.out)) this.clearRound(); this.ui.hud();
  }
  clearRound() {
    for (const b of this.balls) if (b.foe) { this.burst(b.mesh.position, 8); this.drop(b); } this.balls = this.balls.filter(b => !b.dead);
    this.score += 200; this.gap = 2.6;
    if (this.round + 1 >= ROUNDS) { this.won = true; this.finish(); } else { this.me.hp = Math.min(HEARTS, this.me.hp + 2); setTimeout(() => { if (this.state === 'run' && this.gap > 0) this.ui.cheer(this.round + 1 + '판 승리!'); }, 700); }
  }
  finish() { this.state = 'end'; if (this.won) this.score += this.me.hp * 100; this.ui.hud(); this.ui.over(this.won); }
  hitMe(b) {
    const m = this.me; this.burst(b.mesh.position, 26, 2.5); if (this.state !== 'run') return; m.hit = 1; m.safe = 1.7; m.hp--; this.chain = 0; this.shake = 0.45; sound.hurt(); this.ui.hurt(); this.ui.cheer('아이쿠!');
    if (m.hp <= 0) this.finish(); this.ui.hud();
  }

  /* ---------- 움직이기 ---------- */
  auto(dt) { // 첫 화면에서 저절로 놀기
    const m = this.me; let go = null; m.duck = false;
    for (const b of this.balls) if (b.foe && b.t > 0.3 && b.t < 1 && Math.abs(b.to.x - m.x) < 0.9) { if (b.to.y > 1.2) { if (b.t > 0.6) m.duck = true; } else go = m.x + (b.to.x > m.x ? -1.6 : 1.6) * (Math.abs(m.x) > 3 ? -Math.sign(m.x) * (b.to.x > m.x ? -1 : 1) : 1); }
    const f = this.foes[0]; if (go == null) go = f && !f.out ? f.x : 0; if (m.cool <= 0 && Math.random() < dt * 1.3 && this.target()) this.myThrow(1); return clamp((go - m.x) * 5, -5, 5);
  }
  control(dt) {
    const m = this.me; if (this.state === 'demo') return this.auto(dt); if (this.state !== 'run') { m.duck = false; return 0; }
    const b = this.sense;
    if (b) { if (b.throws !== this.seen) { this.seen = b.throws; this.myThrow(b.side); } m.duck = b.tuck; return clamp((b.slide * HALF * 1.08 - m.x) * 8, -13, 13); }
    const i = this.input; m.duck = i.keys.has('d') || i.held || performance.now() < i.duckUntil;
    if (i.toss) { i.toss = false; this.myThrow(1); }
    if (i.src === 'mouse' && !i.keys.has('l') && !i.keys.has('r')) return clamp((i.mouse - m.x) * 9, -11, 11);
    return ((i.keys.has('r') ? 1 : 0) - (i.keys.has('l') ? 1 : 0)) * 6.6;
  }
  step(dt) {
    const m = this.me, run = this.state === 'run'; if (run) this.time += dt;
    m.vx += (this.control(dt) * (m.hit > 0.6 ? 0.3 : 1) - m.vx) * (1 - Math.exp(-dt * 16)); m.x = clamp(m.x + m.vx * dt, -HALF, HALF); if (Math.abs(m.x) >= HALF) m.vx *= 0.5;
    m.cool = Math.max(0, m.cool - dt); m.safe = Math.max(0, m.safe - dt); m.hit = Math.max(0, m.hit - dt * 1.4); if (m.toss >= 0) { m.toss += dt; if (m.toss > 0.4) m.toss = -1; }
    if (run) { if (this.time > 0.3) this.hint('start'); if (this.gap > 0) { this.gap -= dt; if (this.gap <= 0) this.startRound(this.round + 1); } }
    for (const f of this.foes) this.foeStep(f, dt); this.ballStep(dt);
  }
  foeStep(f, dt) {
    const c = f.cfg; f.t -= dt; f.hit = Math.max(0, f.hit - dt * 1.3); f.safe = Math.max(0, f.safe - dt); if (f.toss >= 0) { f.toss += dt; if (f.toss > 0.4) f.toss = -1; } if (f.out) { f.out = Math.min(1, f.out + dt * 2.6); f.vx = 0; return; }
    if (this.state === 'end' || this.state === 'ready') { f.vx = 0; f.wind = 0; f.duck = false; return; }
    let v = 0; f.dash = Math.max(0, (f.dash || 0) - dt);
    if (f.state === 'hurt') { if (f.hit <= 0) this.wander(f); }
    else if (f.state === 'walk') { const d = f.tx - f.x; v = clamp(d * 6, -1, 1) * c.speed * (f.dash > 0 ? 2.2 : 1); if (Math.abs(d) < 0.12) { if (f.hide) { f.state = 'hide'; f.t = rnd(0.7, 1.4); f.duck = true; } else this.windUp(f); } }
    else if (f.state === 'hide') { if (f.t <= 0) { f.duck = false; this.windUp(f); } }
    else if (f.state === 'wind') { f.wind = clamp(1 - f.t / c.wind, 0.01, 1) ** 0.5; if (f.t <= 0) { f.wind = 0; this.foeThrow(f); f.state = 'rest'; f.t = c.rest * rnd(0.8, 1.2); } }
    else if (f.t <= 0) this.wander(f);
    f.vx += (v - f.vx) * (1 - Math.exp(-dt * 10)); f.x += f.vx * dt;
  }
  wander(f) {
    f.state = 'walk'; const w = this.yard.walls.find(w => w.hp > 0 && w.x > f.lane[0] && w.x < f.lane[1] && Math.random() < 0.6); f.hide = !!w && f.cfg.who !== 'sm' && Math.random() < 0.55;
    if (f.hide) f.tx = w.x; else { let x = f.x; for (let i = 0; i < 9 && Math.abs(x - f.x) < 1; i++) x = rnd(...f.lane); f.tx = x; }
  }
  windUp(f) {
    if (!f.bag.length) f.bag = [...f.cfg.kinds].sort(() => Math.random() - 0.5); f.kind = f.bag.pop();
    if (f.kind === 'row' && this.state === 'run') { this.ui.cheer('숙여요!'); sound.tick(); }
    f.state = 'wind'; f.t = f.cfg.wind * (f.kind === 'row' ? 1.25 : 1); f.side = 1 - f.side;
  }
  ballStep(dt) {
    const m = this.me, run = this.state === 'run';
    for (const b of this.balls) {
      if (b.dead) continue; const p = b.mesh.position, z0 = p.z; b.t += dt / b.dur; const t = b.t;
      p.set(b.from.x + (b.to.x - b.from.x) * t, b.from.y + (b.to.y - b.from.y) * t + b.arc * 4 * t * (1 - t), b.from.z + (b.to.z - b.from.z) * t); b.mesh.rotation.x += dt * 9; b.mesh.rotation.y += dt * 6;
      if (Math.random() < dt * 34) { const q = this.bits[this.bitAt = (this.bitAt + 1) % this.bits.length]; Object.assign(q, { life: 0.3, x: p.x, y: p.y, z: p.z, vx: 0, vy: 0.3, vz: 0 }); }
      if (b.foe) {
        if (b.ring) { const s = 1 + Math.max(0, 1 - t) * 0.9; b.ring.children[0].scale.set(s, s, 0.35); b.ring.visible = t < 1.02; }
        for (const o of this.balls) if (!o.foe && !o.dead && !b.dead && o.mesh.position.distanceTo(p) < 0.55) { this.burst(p, 26, 3); this.drop(o); this.drop(b); if (run) { this.score += 30; sound.clash(); this.ui.cheer('공중에서 펑!'); this.ui.hud(); } }
        if (b.dead) continue;
        if (t >= 1 && !b.near) {
          b.near = true; const d = Math.abs(p.x - m.x), top = m.duck ? 1.12 : 1.9;
          if (d < 0.62 && b.to.y < top && m.safe <= 0 && this.state !== 'end' && !(this.state === 'demo')) { this.hitMe(b); this.drop(b); continue; }
          if (run && m.safe <= 0 && (b.kind === 'row' ? b.mid : d < 1.9 && b.kind !== 'fan' || d < 0.95)) { this.dodged++; this.score += 10; sound.dodge(); this.ui.hud(); }
        }
        if (p.y < 0.1 || p.z > 3.5) { if (p.y < 0.2) { this.burst(p, 10, 1.6); if (run) sound.splat(); } this.drop(b); }
      } else {
        if (z0 > WALL_Z && p.z <= WALL_Z) { const w = this.yard.block(p.x, p.y); if (w) { this.yard.hitWall(w); this.burst(p, 24, 2.4); if (run) { sound.splat(); this.hint('wall'); } this.drop(b); continue; } }
        if (z0 > FOE_Z && p.z <= FOE_Z) { const f = this.foes.find(f => !f.out && f.safe <= 0 && Math.abs(p.x - f.x) < 0.62 * f.size && p.y < 1.9 * f.size); if (f) { this.hitFoe(f, b); this.drop(b); continue; } if (run && !this.foes.some(f => f.safe > 0)) this.chain = 0; }
        if (p.y < 0.1 || p.z < -18) { this.burst(p, 12, 1.8); this.drop(b); }
      }
    }
    this.balls = this.balls.filter(b => !b.dead);
  }

  /* ---------- 그리기 준비 ---------- */
  draw(dt) {
    this.clock += dt; const m = this.me, demo = this.state === 'demo', { camera } = this, end = this.state === 'end', tall = camera.aspect < 1;
    const arms = this.sense && !demo && this.sense.pts ? this.sense.arms : null, g = m.doll.group;
    g.position.set(m.x, 0, 0); g.rotation.y += ((end && this.won ? Math.PI : 0) - g.rotation.y) * (1 - Math.exp(-dt * 7)); g.visible = end || !(m.safe > 0 && m.hit < 0.3 && Math.sin(this.clock * 26) > 0.55);
    m.doll.update({ vx: clamp(m.vx / 6, -1, 1), duck: m.duck, wind: 0, both: !!arms && m.toss < 0, toss: m.toss, side: m.side, ready: m.cool < 0.25 && !end, hit: m.hit, out: m.out = end && !this.won ? Math.min(1, (m.out || 0) + dt * 2.2) : 0, cheer: end && this.won, arms: m.toss >= 0 ? null : arms }, dt);
    for (const f of this.foes) {
      const o = f.doll.group; o.position.set(f.x, 0, FOE_Z); o.rotation.y = Math.PI; o.scale.setScalar(f.size); o.visible = !(f.safe > 0 && !f.out && f.hit < 0.3 && Math.sin(this.clock * 26) > 0.55);
      f.doll.update({ vx: clamp(-f.vx / 3.4, -1, 1), duck: f.duck, wind: f.wind, both: f.kind === 'row' || f.kind === 'fan', toss: f.toss, side: f.side, ready: f.state === 'wind' || (f.state === 'rest' && f.t < 0.4), hit: f.hit, out: f.out, cheer: end && !this.won && !f.out }, dt);
    }
    // 마주 본 상대 표시
    const t = this.target(), r = this.aimRing, live = this.state === 'run' || this.state === 'ready'; r.visible = live && this.gap <= 0; const ax = t ? t.x : m.x; r.position.set(r.position.x + (ax - r.position.x) * (1 - Math.exp(-dt * 18)), 0.05, FOE_Z + 0.15); r.material.color.set(t ? '#ffd24a' : '#ffffff'); r.material.opacity = t ? 1 : 0.45; const rs = t ? 1.35 * t.size / 1.2 : 0.8; r.scale.set(rs, rs, 0.3);
    this.yard.update(dt, this.clock);
    this.camX += (m.x * (tall ? 0.85 : 0.6) - this.camX) * (1 - Math.exp(-dt * 7)); let cx = this.camX, cy = tall ? 4.8 : 3.75; const cz = tall ? 8 : 5.7;
    if (this.shake > 0) { this.shake -= dt; cx += (Math.random() - 0.5) * this.shake * 0.5; cy += (Math.random() - 0.5) * this.shake * 0.5; }
    camera.position.set(cx, cy, cz); camera.lookAt(this.camX * 0.8, tall ? 0.7 : 0.75, -7);
    const a = this.spray.geometry.attributes.position; this.bits.forEach((b, i) => { if (b.life > 0) { b.life -= dt; b.vy -= 9 * dt; b.x += b.vx * dt; b.y += b.vy * dt; b.z += b.vz * dt; a.setXYZ(i, b.x, b.life > 0 ? b.y : -999, b.z); } }); a.needsUpdate = true;
    const f = this.flakes.geometry.attributes.position; this.flakePos.forEach((q, i) => { q[1] -= dt * (0.7 + (i % 5) * 0.12); if (q[1] < 0) q[1] = 11; f.setXYZ(i, q[0] + Math.sin(this.clock * 0.7 + i) * 0.5, q[1], q[2]); }); f.needsUpdate = true;
  }
}

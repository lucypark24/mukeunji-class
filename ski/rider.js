/* 한 사람 몫: 코스, 주인공, 눈가루, 카메라 시점, 규칙. 둘이 탈 때는 두 개를 만들어 화면을 나눠 그려요. */
import * as T from './vendor/three.min.js';
import { World, LENGTH, cx, base, heading, pitch, makeCourse } from './world.js';
import * as mk from './skier.js';
import * as dr from './skier-dr.js';
import { sound } from './sound.js';

export const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
const MAKE = { mk, dr };

export class Rider {
  /* ui: { cheer(글), tip(종류), arrive() } */
  constructor(index, ui) {
    this.index = index; this.ui = ui; this.state = 'demo'; this.char = 'dr'; this.look = new T.Vector3(); this.cam = new T.Vector3(); this.camU = 0; this.shake = 0; this.clock = 0;
    this.input = { keys: new Set(), src: 'key', mouse: 0, jump: false, tuckUntil: 0, downAt: 0, held: false };
    this.items = []; this.trail = []; this.tuck = false;
    const scene = this.scene = new T.Scene(); scene.fog = new T.Fog('#cfe3f8', 70, 235);
    this.camera = new T.PerspectiveCamera(60, 1, 0.1, 900);
    scene.add(new T.HemisphereLight('#cfe2ff', '#b9c4ee', 1.75));
    const sun = this.sun = new T.DirectionalLight('#ffe7c4', 2.3); sun.castShadow = true;
    sun.shadow.mapSize.set(1536, 1536); sun.shadow.bias = -0.0006; sun.shadow.normalBias = 0.05;
    Object.assign(sun.shadow.camera, { left: -30, right: 30, top: 42, bottom: -22, near: 1, far: 130 });
    scene.add(sun, sun.target);
    this.world = new World(scene); this.skiers = {};
    this.spray = this.dots(220, 0.3, 0.95); this.bits = Array.from({ length: 220 }, () => ({ life: 0, x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0 })); this.bitAt = 0;
    this.flakes = this.dots(260, 0.13, 0.85); this.flakePos = Array.from({ length: 260 }, () => [Math.random() * 40, Math.random() * 18, Math.random() * 40]);
    this.makeTrail();
    this.setChar('dr'); this.reset(1);
  }

  skier(name) {
    if (!this.skiers[name]) { this.skiers[name] = MAKE[name].createSkier(); this.scene.add(this.skiers[name].group); }
    return this.skiers[name];
  }
  /* friend: 첫 화면에서 나란히 보여 줄 친구 */
  setChar(name, friend) {
    this.char = name; this.friend = friend || null; this.skier(name); if (friend) this.skier(friend);
    for (const [n, s] of Object.entries(this.skiers)) s.group.visible = n === name || n === friend;
  }

  reset(seed) {
    Object.assign(this, { s: 8, u: 0, uv: 0, h: 0, vy: 0, air: false, speed: 0, time: 0, crash: 0, safe: 0, next: 0, score: 0, stars: 0, gates: 0, falls: 0, chain: 0, tuck: false, starRun: 0, tips: new Set(), aim: 0 });
    this.items = makeCourse(seed); this.starTotal = this.items.filter(i => i.type === 'star').length; this.gateTotal = this.items.filter(i => i.type === 'gate').length;
    this.world.setCourse(this.items); this.trail.length = 0; this.clearInput();
  }
  clearInput() { const i = this.input; i.keys.clear(); i.jump = i.held = false; i.src = 'key'; i.tuckUntil = 0; this.touch = null; }

  /* ---------- 눈가루와 자국 ---------- */
  dots(n, size, opacity) {
    const c = document.createElement('canvas'); c.width = c.height = 32; const x = c.getContext('2d'), gr = x.createRadialGradient(16, 16, 0, 16, 16, 16);
    gr.addColorStop(0, '#fff'); gr.addColorStop(0.5, '#fff'); gr.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = gr; x.fillRect(0, 0, 32, 32);
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(new Float32Array(n * 3).fill(-9999), 3));
    const p = new T.Points(g, new T.PointsMaterial({ size, map: new T.CanvasTexture(c), transparent: true, opacity, depthWrite: false })); p.frustumCulled = false; this.scene.add(p); return p;
  }
  puff(n, dz, side, power) {
    const p = this.skier(this.char).group.position;
    for (let i = 0; i < n; i++) {
      const b = this.bits[this.bitAt = (this.bitAt + 1) % this.bits.length];
      Object.assign(b, { life: 0.45 + Math.random() * 0.4, x: p.x + (Math.random() - 0.5) * 0.5, y: p.y + 0.1, z: p.z + dz + (Math.random() - 0.5) * 0.9,
        vx: side * power * (0.5 + Math.random()) + (Math.random() - 0.5) * 1.5, vy: (0.6 + Math.random()) * power * 0.7, vz: -this.speed * 0.5 + (Math.random() - 0.5) * 2 });
    }
  }
  makeTrail() {
    const TR = this.TR = 70, g = this.trailGeo = new T.BufferGeometry(), idx = [];
    g.setAttribute('position', new T.BufferAttribute(new Float32Array(TR * 4 * 3), 3));
    for (let i = 0; i < TR - 1; i++) for (const o of [0, 2]) { const a = i * 4 + o, b = a + 4; idx.push(a, a + 1, b, b, a + 1, b + 1); } g.setIndex(idx);
    const m = new T.Mesh(g, new T.MeshBasicMaterial({ color: '#8fa8dc', transparent: true, opacity: 0.55, side: T.DoubleSide, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3 })); m.frustumCulled = false; this.scene.add(m);
  }

  /* ---------- 규칙 ---------- */
  jump(v = 8.6) { if (this.air || this.crash) return; this.air = true; this.vy = v; if (this.state === 'run') sound.jump(); }
  fall() {
    if (this.crash || this.safe > 0) return; this.crash = 0.001; this.falls++; this.chain = 0; this.starRun = 0; this.air = false; this.vy = 0; this.shake = 0.5; sound.crash(); this.ui.cheer('어이쿠!');
    this.puff(50, 0, 0, 4);
  }
  good(name, n) { this.chain++; this.score += n + Math.min(this.chain - 1, 5) * 10; this.ui.cheer(name); }
  pass(it) {
    const d = Math.abs(this.u - it.u), play = this.state === 'run';
    if (it.type === 'star') {
      if (d < 1.15 && Math.abs(it.h - this.h) < 1.25) { it.got = true; this.world.remove(it); this.stars++; this.starRun++; if (play) { this.score += 10; sound.star(this.starRun - 1); } } else this.starRun = 0;
      return;
    }
    if (it.type === 'gate') { if (d < 2.35) { this.gates++; this.world.passGate(it); if (play) { sound.gate(); this.good('통과!', 50); } } else this.chain = 0; return; }
    if (it.type === 'ramp') { if (d < 1.9 && !this.air) { this.jump(12.5); if (play) this.good('날아라!', 30); } return; }
    if (!play) return;
    if (it.type === 'log') { if (d < 2.75) { if (this.h > 0.4) { sound.trick(); this.good('훌쩍!', 40); } else this.fall(); } return; }
    if (it.type === 'arch') { if (d < 2.85 && !(d > 2.45 && this.tuck)) { if (this.tuck && this.h < 0.3) { sound.trick(); this.good('쏙!', 40); } else this.fall(); } return; }
    const r = it.type === 'tree' ? 0.85 : it.type === 'rock' ? 1.1 : 0.95, top = it.type === 'rock' ? 0.9 : 9;
    if (d < r && this.h < top) this.fall();
  }

  /* sense: 카메라로 읽은 몸(Body). 없으면 손 조작 */
  control(dt) {
    if (this.state === 'demo' || this.state === 'end') { // 저절로 타기
      let a = 0; if (this.state === 'demo') {
        const near = this.items.slice(this.next, this.next + 14), t = near.find(i => i.s > this.s + 3 && (i.type === 'star' || i.type === 'gate')); a = t ? t.u : 0;
        for (const i of near) if (i.s < this.s + 16 && ['tree', 'rock', 'snowman'].includes(i.type) && Math.abs(i.u - a) < 1.5) a = i.u + (this.u > i.u ? 2 : -2);
        const o = near.find(i => ['log', 'arch'].includes(i.type)); if (o && Math.abs(o.u - this.u) < 2.8) { if (o.type === 'log' && o.s - this.s < 5.5) this.jump(); this.tuck = o.type === 'arch' && o.s - this.s < 12; } else this.tuck = false;
      } else this.tuck = false;
      this.aim += (a - this.aim) * (1 - Math.exp(-dt * 5)); return clamp((this.aim - this.u) * 5, -9, 9);
    }
    if (this.state !== 'run') return 0;
    const b = this.sense;
    if (b) {
      if (b.jumps !== this.jumpSeen) { this.jumpSeen = b.jumps; this.jump(); }
      this.tuck = b.tuck; return clamp((b.steer * 6.6 - this.u) * 6.5, -14, 14);
    }
    const i = this.input, now = performance.now();
    if (i.jump) { i.jump = false; this.jump(); }
    this.tuck = i.keys.has('d') || now < i.tuckUntil || (i.held && now - i.downAt >= 260);
    if (i.src === 'mouse' && !i.keys.has('l') && !i.keys.has('r')) return clamp((i.mouse - this.u) * 7, -14, 14);
    return ((i.keys.has('r') ? 1 : 0) - (i.keys.has('l') ? 1 : 0)) * 10;
  }

  ride(dt) {
    const run = this.state === 'run', end = this.state === 'end', demo = this.state === 'demo';
    if (run) this.time += dt;
    const want = this.control(dt);
    let top = demo ? 13 : 15 + 8 * this.s / LENGTH; if (this.tuck && !this.air) top += 4;
    if (end) top = Math.max(0, 15 * (1 - (this.s - LENGTH) / 26));
    if (this.crash) { this.crash += dt / 1.05; top = 3; if (this.crash >= 1) { this.crash = 0; this.safe = 1.6; } }
    this.safe = Math.max(0, this.safe - dt);
    this.speed += (top - this.speed) * (1 - Math.exp(-dt * (this.crash ? 5 : end ? 6 : 1.3)));
    this.uv += ((this.crash ? 0 : want) - this.uv) * (1 - Math.exp(-dt * (this.air ? 6 : 11)));
    this.u = clamp(this.u + this.uv * dt, -6.9, 6.9); if (Math.abs(this.u) >= 6.9) this.uv *= 0.5;
    const before = this.s; this.s += this.speed * dt;
    if (this.air) { this.h += this.vy * dt; this.vy -= 21 * dt; if (this.h <= 0) { this.h = 0; this.air = false; if (run) sound.land(); this.puff(22, 0, 0, 2.6); } }
    while (this.next < this.items.length && this.items[this.next].s <= this.s) { const it = this.items[this.next++]; if (it.s > before - 1) this.pass(it); }
    if (run) {
      if (this.s > 22) this.hint('star');
      for (let i = this.next; i < this.items.length && this.items[i].s < this.s + 32; i++) { const t = this.items[i].type; if (t === 'gate' || t === 'log' || t === 'arch') this.hint(t); }
      if (this.s >= LENGTH) { this.state = 'end'; this.score += Math.max(0, Math.round((100 - this.time) * 10)); this.ui.arrive(); }
    }
    const turn = this.turn = Math.abs(this.uv);
    if (!this.air && turn > 3 && this.speed > 5 && Math.random() < dt * 60) this.puff(turn > 6 ? 3 : 1, 0.4, -Math.sign(this.uv), 1.6 + turn * 0.12);
    if (this.speed > 1 && (!this.trail.length || this.s - this.trail[0].s > 0.55)) { this.trail.unshift({ s: this.s - 0.5, u: this.u, up: this.air || !!this.crash }); if (this.trail.length > this.TR) this.trail.pop(); }
  }
  hint(k) { if (!this.tips.has(k)) { this.tips.add(k); this.ui.tip(k); } }

  /* ---------- 그리기 준비 ---------- */
  place(skier, u, dt) {
    const g = skier.group; g.position.set(cx(this.s) + u, base(this.s) + this.h, -this.s); g.rotation.set(pitch(this.s) * (this.air ? 0.4 : 1), heading(this.s), 0, 'YXZ');
    const b = this.sense, arms = b && this.state !== 'demo' && b.pts ? b.arms : null;
    skier.update({ lean: clamp(this.uv / 9, -1, 1), tuck: this.tuck, air: this.air, crash: this.crash, speed: this.speed, arms, cheer: this.state === 'end', h: this.h }, dt);
  }
  draw(dt) {
    this.clock += dt; const demo = this.state === 'demo', { cam, look, camera } = this;
    this.place(this.skier(this.char), this.u - (this.friend ? 1.1 : 0), dt); if (this.friend) this.place(this.skier(this.friend), this.u + 1.1, dt);
    this.camU += (this.u * (demo ? 0.95 : 0.72) - this.camU) * (1 - Math.exp(-dt * 6));
    const tall = camera.aspect < 1 ? 1.5 : 1, bs = this.s - 6.6 * tall;
    cam.set(cx(bs) + this.camU, base(bs) + 3.1 * tall + this.h * 0.35, -bs);
    look.set(cx(this.s + 9) + this.camU * 0.9, base(this.s + 9) + 1.5 + this.h * 0.3, -(this.s + 9));
    if (this.shake > 0) { this.shake -= dt; cam.x += (Math.random() - 0.5) * this.shake * 0.6; cam.y += (Math.random() - 0.5) * this.shake * 0.6; }
    camera.position.copy(cam); camera.lookAt(look); camera.rotateZ(-clamp(this.uv / 9, -1, 1) * 0.035);
    const fov = (camera.aspect < 1 ? 70 : 58) + clamp(this.speed - 12, 0, 14) * 0.7; if (Math.abs(fov - camera.fov) > 0.05) { camera.fov += (fov - camera.fov) * (1 - Math.exp(-dt * 4)); camera.updateProjectionMatrix(); }
    this.sun.target.position.set(cx(this.s + 14), base(this.s + 14), -(this.s + 14)); this.sun.position.copy(this.sun.target.position).add(look.set(-36, 40, 14));
    this.world.update(this.s, this.clock, camera.position);

    const t = this.trailGeo.attributes.position; let k = 0;
    for (let i = 0; i < this.TR; i++) { const q = this.friend ? null : this.trail[Math.min(i, this.trail.length - 1)]; for (const o of [-0.26, -0.13, 0.13, 0.26]) { if (!q) t.setXYZ(k++, 0, -999, 0); else t.setXYZ(k++, cx(q.s) + q.u + (q.up ? 0 : o), base(q.s) + (q.up ? -0.5 : 0.035), -q.s); } }
    t.needsUpdate = true;
    const a = this.spray.geometry.attributes.position; this.bits.forEach((b, i) => { if (b.life > 0) { b.life -= dt; b.vy -= 8 * dt; b.x += b.vx * dt; b.y += b.vy * dt; b.z += b.vz * dt; a.setXYZ(i, b.x, b.life > 0 ? b.y : -9999, b.z); } }); a.needsUpdate = true;
    const f = this.flakes.geometry.attributes.position, wrap = (v, c, r) => ((v - c + r / 2) % r + r) % r + c - r / 2;
    this.flakePos.forEach((q, i) => { q[1] -= dt * 1.6; q[0] += Math.sin(this.clock + i) * dt * 0.5; f.setXYZ(i, wrap(q[0], cam.x, 40), wrap(q[1], cam.y, 18), wrap(q[2], cam.z - 16, 40)); }); f.needsUpdate = true;
  }
}

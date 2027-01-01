/* 무궁화 꽃이 피었습니다: 규칙과 그리기. 나는 마우스도령, 술래는 묵은지 */
import * as T from '../ski/vendor/three.min.js';
import { Garden, TREE_Z } from './garden.js';
import { makeDoll, part, ring, ball } from '../snow/dolls.js';
import { sound } from './sound.js';

export const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
const rnd = (a, b) => a + Math.random() * (b - a), near = (a, b, k) => a + (b - a) * k;
export const HEARTS = 3, COURSE = 12.4, ROUNDS = 3, WORDS = [...'무궁화꽃이피었습니다'];
const SPEED = 0.85, BACK = 3.5; // 가장 빨리 달릴 때 빠르기, 걸렸을 때 물러나는 거리
/* 판마다 세기. beat 한 글자 길이(초), shift 중간에 빨라지거나 느려지는 정도, stop 말하다 멈칫할 확률, look 돌아보고 있는 시간, loose 카메라에서 봐주는 정도 */
const LEVELS = [
  { beat: [0.38, 0.5], shift: 0, stop: 0, look: [1.8, 2.6], loose: 0.36 },
  { beat: [0.27, 0.46], shift: 0.45, stop: 0, look: [2, 3.2], loose: 0.31 },
  { beat: [0.22, 0.42], shift: 0.55, stop: 0.6, look: [2, 3.8], loose: 0.27 },
];
const GRACE = { cam: 0.65, hand: 0.25 }; // 다 돌아본 뒤 이만큼은 봐줘요
const TURN = 0.38;

const JACKET = { bare: true, mad: true, sleeve: '#ecd0a0', cuff: '#dcbb84', mitt: '#ffe3d2', leg: '#33456e', shoe: '#fff6e4', torso(t) { // 베이지 재킷 묵은지
  t.add(part(new T.CapsuleGeometry(0.265, 0.26, 6, 20), '#ecd0a0', 0, 0.27, 0, 1.05, 1, 0.87)); t.add(ring(0.27, 0.04, '#dcbb84', 0.03, 1.05, 0.87));
  t.add(part(ball, '#2f67ad', 0, 0.38, -0.085, 0.13, 0.26, 0.17)); for (const s of [-1, 1]) t.add(part(new T.BoxGeometry(0.07, 0.36, 0.04), '#f8e4bf', s * 0.125, 0.4, -0.235, 1, 1, 1, -0.12, 0, s * 0.22));
} };
const COVER = { a: -0.42, f: 1.75, b: 0, e: 0.95 }; // 나무에 기대 눈 가리기
const SEEK = [{ a: 0.5, f: 0.1, b: -0.9, e: 0.5 }, { a: 0.5, f: 0.1, b: -0.9, e: 0.5 }], POINT = [{ a: 0.5, f: 0.1, b: -0.9, e: 0.5 }, { a: 1.05, f: 0.9, b: 0, e: 0.1 }];
const STATUES = [{ a: 1.5, f: 0.1, b: 0.1, e: 0.1 }, [{ a: 2.6, f: 0, b: 0.1, e: 0 }, { a: 0.5, f: 0.2, b: -0.9, e: 0.4 }], { a: 0.5, f: 1.3, b: 0, e: 1.2 }, [{ a: 1.5, f: 0, b: 1.3, e: 0 }, { a: 1.5, f: 0, b: -1.3, e: 0 }]];

export class Match {
  /* ui: { cheer(글), tip(종류), hud(), word(지금까지 부른 글자 수, 상태), over(이겼나) } */
  constructor(ui) {
    this.ui = ui; this.state = 'demo'; this.sense = null; this.clock = 0; this.input = { keys: new Set(), hold: null };
    const scene = this.scene = new T.Scene(); this.camera = new T.PerspectiveCamera(46, 1, 0.1, 300); this.garden = new Garden(scene); this.sun = this.garden.sun;
    const put = d => { scene.add(d.group); return d; };
    this.it = { doll: put(makeDoll('mk', JACKET)), yaw: 0, hit: 0 }; this.it.doll.group.scale.setScalar(1.5); this.it.doll.group.position.set(0, 0, TREE_Z + 0.75);
    this.me = { doll: put(makeDoll('dr')), x: -0.45 };
    this.pals = [['#c2456f', -3], ['#2f8a63', 2.9]].map(([robe, x]) => ({ doll: put(makeDoll('dr', { robe })), x }));
    // 꽃잎
    this.N = 90; this.petals = new T.InstancedMesh(new T.SphereGeometry(0.075, 7, 4).scale(1, 1, 0.15), new T.MeshLambertMaterial({ color: '#f79cc8', side: T.DoubleSide, emissive: '#6b2c48' }), this.N); this.petals.frustumCulled = false; scene.add(this.petals);
    this.bits = Array.from({ length: this.N }, () => this.petal({}, true)); this.m4 = new T.Matrix4(); this.q = new T.Quaternion(); this.eu = new T.Euler(); this.v = new T.Vector3(); this.one = new T.Vector3(1, 1.5, 1);
    this.camZ = 0; this.reset(true);
  }
  petal(b, any) { return Object.assign(b, { x: rnd(-7, 7), y: any ? rnd(0, 6) : rnd(5, 7), z: rnd(-15, 1.2 - (this.camZ || 0)), vx: rnd(-0.3, 0.3), vy: -rnd(0.5, 0.9), vz: 0, a: rnd(0, 6), s: rnd(1.5, 4) }); }
  burst() { const z = TREE_Z + 1; for (let i = 0; i < 60; i++) { const a = rnd(0, 6.28), v = rnd(1, 4.5); Object.assign(this.bits[i], { x: 0, y: 2.6, z, vx: Math.cos(a) * v, vy: rnd(2, 6), vz: Math.sin(a) * v * 0.5 + 1.5 }); } }

  reset(demo) { Object.assign(this, { hp: HEARTS, time: 0, round: 0, caughtN: 0, tips: new Set(), won: false }); this.clearInput(); this.startRound(demo ? 1 : 0, true); }
  clearInput() { this.input.keys.clear(); this.input.hold = null; }
  startRound(n, quiet) {
    this.round = n; Object.assign(this.me, { d: 0, run: 0, hit: 0, slip: 0, cheer: false, still: 0 }); for (const p of this.pals) Object.assign(p, { d: 0, run: 0, hit: 0, slip: 0, cheer: false }); this.camZ = 0; this.it.hit = 0; this.it.yaw = 0;
    if (!quiet) { sound.round(); this.ui.cheer(n === ROUNDS - 1 ? '마지막 판! 멈칫에 속지 마요' : '둘째 판! 더 빨라져요'); } this.startCall(quiet ? 0.5 : 1.6); this.ui.hud();
  }
  /* 술래가 나무를 보고 부르기 시작 */
  startCall(wait = 0.45) {
    const L = LEVELS[this.round], b = rnd(...L.beat), late = 1 + rnd(-L.shift, L.shift * 0.8), stop = Math.random() < L.stop ? 5 + Math.floor(Math.random() * 4) : -1; let t = wait;
    this.beats = WORDS.map((w, i) => { const at = t; t += b * (i >= 5 ? late : 1) * (i === 2 || i === 4 ? 1.35 : 1); if (i === stop) t += rnd(0.5, 0.95); return at; });
    this.callEnd = t; this.said = 0; this.set('call'); this.ui.word(0, wait > 1 ? 'wait' : 'call'); if (this.sense) this.sense.free();
    for (const p of this.pals) { p.start = wait + rnd(0.1, 0.8); p.pace = rnd(0.55, 0.95); p.brake = rnd(0.05, 0.3); p.slipAt = Math.random() < 0.16 && p.d > 2 ? rnd(0.3, 1.3) : -1; p.statue = STATUES[Math.floor(Math.random() * STATUES.length)]; }
  }
  set(s) { this.act = s; this.t = 0; }
  hint(k) { if (this.state === 'run' && !this.tips.has(k)) { this.tips.add(k); this.ui.tip(k); } }
  again() { if (this.act !== 'clear' && this.act !== 'caught' && this.state !== 'end') this.startCall(0.9); } // 멈췄다가 이어 할 때

  /* 나의 달리기 0~1 */
  wish() {
    if (this.state === 'demo') return this.act === 'call' && this.t > 0.6 ? 0.9 : 0;
    if (this.sense) return this.sense.pts ? this.sense.run : 0; return this.input.keys.size || this.input.hold != null ? 1 : 0;
  }
  get seen() { return this.act === 'watch' && this.t > this.grace; }
  get moved() { return !this.seen ? 0 : this.sense ? this.sense.moved : this.wish(); }

  step(dt) {
    const { me, state } = this, play = state === 'run', demo = state === 'demo'; if (state === 'end' || !(play || demo)) return;
    this.t += dt; if (play && this.act !== 'clear') this.time += dt;
    const want = this.wish(); me.run = near(me.run, want, 1 - Math.exp(-dt * (this.sense ? 9 : 14)));
    const running = this.act === 'call' || this.act === 'turn';
    if (running && me.d < COURSE) { me.d = Math.min(COURSE, me.d + me.run * SPEED * dt); if (me.d >= COURSE) return this.touch(); }

    if (this.act === 'call') {
      while (this.said < WORDS.length && this.t >= this.beats[this.said]) { if (!demo) sound.word(this.said, this.round); this.said++; this.ui.word(this.said, 'call'); }
      if (this.t > 0.5) this.hint('run'); if (this.t >= this.callEnd) { this.set('turn'); if (!demo) sound.turn(); this.ui.word(WORDS.length, 'turn'); }
    } else if (this.act === 'turn') {
      if (this.t >= TURN) { this.grace = GRACE[this.sense ? 'cam' : 'hand']; this.look = this.grace + rnd(...LEVELS[this.round].look); this.set('watch'); this.ui.word(WORDS.length, 'watch'); this.hint('stop'); this.armed = false; }
    } else if (this.act === 'watch') {
      if (this.seen && !this.armed) { this.armed = true; if (this.sense) this.sense.freeze(LEVELS[this.round].loose); }
      if (play && this.armed && (this.sense ? this.sense.caught : want > 0)) return this.caught();
      if (this.t >= this.look) { this.set('back'); this.ui.word(0, 'call'); if (this.sense) this.sense.free(); }
    } else if (this.act === 'back') { if (this.t > TURN) this.startCall(demo ? 0.4 : rnd(0.15, 0.6)); }
    else if (this.act === 'caught') { if (this.t > 1.9) { if (this.hp <= 0) return this.finish(false); me.hit = 0; this.set('back'); this.ui.word(0, 'call'); } }
    else if (this.act === 'clear') { if (this.t > 2.6) { if (demo) this.startRound(1, true); else if (this.round + 1 >= ROUNDS) this.finish(true); else this.startRound(this.round + 1); } return; }
    if (this.act === 'caught' && this.t > 0.7) me.d = near(me.d, me.slip, 1 - Math.exp(-dt * 4));

    // 같이 하는 친구 둘: 나무 가까이까지만 가고 가끔 걸려요
    for (const p of this.pals) {
      const go = this.act === 'call' && this.t > p.start && this.t < this.callEnd - p.brake && p.d < COURSE - 3.2; p.run = near(p.run, go ? p.pace : 0, 1 - Math.exp(-dt * 12)); if (running) p.d += p.run * SPEED * dt;
      if (this.act === 'watch' && p.slipAt > 0 && this.t > this.grace + p.slipAt && !p.hit) { p.hit = 1; if (play) sound.slip(); }
      if (p.hit) { p.hit += dt; if (p.hit > 2) p.d = near(p.d, 0, 1 - Math.exp(-dt * 3)); if (p.hit > 3.2) { p.hit = 0; p.slipAt = -1; } }
    }
    if (play) this.ui.hud();
  }
  caught() { this.hp--; this.caughtN++; this.me.hit = 1; this.me.slip = Math.max(0, this.me.d - BACK); this.set('caught'); this.it.point = true; sound.caught(); this.ui.word(WORDS.length, 'caught'); this.ui.cheer('걸렸다!'); this.hint('back'); if (this.sense) this.sense.free(); this.ui.hud(); }
  touch() { const demo = this.state === 'demo'; this.set('clear'); this.me.cheer = true; for (const p of this.pals) p.cheer = true; this.burst(); this.ui.word(0, 'clear'); if (this.sense) this.sense.free(); if (!demo) { sound.touch(); this.ui.cheer('콕! 잡았다!'); this.ui.hud(); } }
  finish(won) { this.won = won; this.state = 'end'; this.me.hit = won ? 0 : 1; this.ui.over(won); }

  /* ---------- 그리기 ---------- */
  draw(dt) {
    this.clock += dt; const { me, it, camera, act } = this, demo = this.state === 'demo', tall = camera.aspect < 1, facing = act === 'turn' || act === 'watch' || act === 'caught' || act === 'clear' || this.state === 'end';
    it.yaw = near(it.yaw, facing ? 1 : 0, 1 - Math.exp(-dt * 11)); const g = it.doll.group; g.rotation.y = it.yaw * Math.PI;
    const done = act === 'clear', lost = this.state === 'end' && !this.won;
    it.doll.update({ vx: 0, toss: -1, cheer: lost, pose: done || lost ? null : facing ? act === 'caught' ? POINT : SEEK : COVER, face: done ? 'hit' : lost ? 'happy' : act === 'caught' ? 'aim' : null, hit: 0 }, dt);
    const sense = this.sense && this.sense.pts ? this.sense.arms : null;
    me.doll.group.position.set(me.x, 0, -me.d); me.doll.update({ vx: 0, run: (this.state === 'run' || demo) && act !== 'watch' ? me.run : 0, toss: -1, arms: me.run < 0.25 || act === 'watch' ? sense : null, pose: !sense && act === 'watch' ? STATUES[0] : null, hit: me.hit && act === 'caught' ? clamp(1.9 - this.t, 0, 1) : me.hit ? 0.6 : 0, cheer: me.cheer }, dt);
    for (const p of this.pals) { p.doll.group.position.set(p.x, 0, -p.d - 0.6); p.doll.group.visible = p.d + 0.6 > this.camZ - 1.4; // 카메라 바로 앞을 가리지 않게
      p.doll.update({ vx: 0, run: p.run, toss: -1, pose: act === 'watch' && !p.hit ? p.statue : null, hit: p.hit ? clamp(2.2 - p.hit, 0, 1) : 0, cheer: p.cheer }, dt); }

    this.bits.forEach((b, i) => { b.a += dt * b.s; if (b.vy > -0.7) b.vy -= dt * 7; else b.vy = near(b.vy, -0.75, dt); b.vx *= 1 - dt * 0.6; b.vz *= 1 - dt; b.x += (b.vx + Math.sin(b.a) * 0.35) * dt; b.y += b.vy * dt; b.z += b.vz * dt; if (b.y < 0.03) this.petal(b); this.eu.set(b.a, b.a * 0.6, b.a * 0.3); this.m4.compose(this.v.set(b.x, b.y, b.z), this.q.setFromEuler(this.eu), this.one); this.petals.setMatrixAt(i, this.m4); }); this.petals.instanceMatrix.needsUpdate = true;
    // 내 뒤를 따라가는 카메라
    const d = demo ? 2.5 : me.d; this.camZ = near(this.camZ, d, 1 - Math.exp(-dt * 5)); const u = this.camZ / COURSE;
    camera.position.set(demo && !tall ? -4.5 : tall ? 0.3 : near(1.5, 2.6, u), near(3.5, 3, u), (tall ? 6.6 : 4.7) - this.camZ); camera.lookAt(demo && !tall ? -4.7 : tall ? 0 : near(0.35, 0.15, u), near(1.5, 1.75, u), demo ? -10 : near(-8, -13.5, u));
  }
}

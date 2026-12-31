/* 게임 세 가지: 달리기(run), 날기(fly), 받기(catch).
   act에 'a' | 'b' | null을 넣어 줘요. a와 b가 무엇인지는 GAMES에 있어요.
   물건은 '몇 초에 주인공에게 닿는지'로 정해요. 화면이 넓든 좁든 보고 움직일 시간이 똑같아요. */
const H = 540, GROUND = 456;
export const HEARTS = 4, LENGTH = 45; // 기회 수, 한 판 시간(초)
const LEAD = [0, 4.2, 3.4, 2.6], GAP = [0, 3.8, 3, 2.3]; // 빠르기 1~3: 화면 끝에서 주인공까지 오는 시간, 장애물 사이 시간
const clamp = (v, a, b) => Math.min(b, Math.max(a, v)), any = a => a[Math.floor(Math.random() * a.length)];

/* 여기에 한 줄 더하면 고르는 칸이 하나 늘어요 */
export const GAMES = {
  run: { name: '달리기', say: '뛰어넘고 숙이며 달려요', a: '점프', b: '숙이기' },
  fly: { name: '날기', say: '구름을 타고 오르내려요', a: '위로', b: '아래로' },
  catch: { name: '받기', say: '떨어지는 것을 받아요', a: '왼쪽', b: '오른쪽' },
};
const D = '../delivery/assets/', B = '../basket/assets/', I = '../assets/icons/';
export const HEROES = {
  mk: { name: '묵은지', run: 'assets/mk-run.webp', up: 'assets/mk-jump.webp', down: 'assets/mk-duck.webp', win: 'assets/mk-yay.webp', hurt: 'assets/mk-oh.webp' },
  dr: { name: '마우스도령', run: D + 'side.webp', win: D + 'happy.webp', hurt: D + 'puzzled.webp' },
  bear: { name: '흰둥이', run: B + 'bear-happy.webp', hurt: B + 'bear-sad.webp' },
};
export const PLACES = {
  town: { name: '한옥 마을', sky: ['#7cc8f2', '#e9f7ff'], far: '#a9d9b4', near: '#7cc48c', ground: '#d9b27c', edge: '#b98d55', deco: [I + 'hanok/hanok.webp', I + 'hanok/pine.webp', I + 'hanok/gate.webp'] },
  snow: { name: '눈 내린 산', sky: ['#9cc3e6', '#f3f9ff'], far: '#c9dcee', near: '#e2edf7', ground: '#ffffff', edge: '#b9cfe3', deco: [I + 'deco/mountain-cloud.webp', I + 'deco/pine.webp'], snow: 1 },
  night: { name: '달밤', sky: ['#161a4a', '#4c3f8f'], far: '#2f2c6e', near: '#3b3580', ground: '#26225c', edge: '#7c6bd6', deco: [I + 'hanok/pine.webp', I + 'hanok/hanok.webp'], stars: 1 },
  sea: { name: '바닷속', sky: ['#1f8fc4', '#0c4f8a'], far: '#1a6fa6', near: '#155f94', ground: '#e8cf93', edge: '#c9a861', deco: [I + 'deco/lotus.webp'], bubbles: 1 },
};
export const FOES = {
  jar: { name: '항아리와 등불', one: '항아리', low: D + 'jar.webp', high: I + 'deco/red-lantern.webp', hang: 1 },
  bird: { name: '석등과 두루미', one: '석등', low: I + 'deco/stone-lantern.webp', high: I + 'deco/crane.webp' },
  bomb: { name: '화난 폭탄', one: '폭탄', low: B + 'bomb.webp', high: B + 'bomb.webp', hang: 1 },
};
export const ITEMS = {
  coin: { name: '엽전', img: D + 'tk-coin.webp' }, bag: { name: '복주머니', img: I + 'hanok/lucky-bag.webp' },
  berry: { name: '딸기', img: B + 'strawberry.webp' }, fish: { name: '붕어빵', img: B + 'goldfish.webp' },
};
export const SPEEDS = { 1: { name: '천천히' }, 2: { name: '보통' }, 3: { name: '빠르게' } };
export const FIRST = { game: 'run', hero: 'mk', place: 'town', foe: 'jar', item: 'coin', speed: '1' };

const store = {};
export function picture(src) { if (!store[src]) { store[src] = new Image(); store[src].src = src; } return store[src]; }
const CLOUD = I + 'deco/cloud-swirl.webp';

export class Game {
  constructor(canvas) { this.cv = canvas; this.x2d = canvas.getContext('2d'); this.set = { ...FIRST }; this.act = null; this.auto = false; this.W = 960; this.onchange = () => {}; this.on = { get() {}, hit() {}, end() {} }; this.mine = null; this.reset(); }
  setup(set, mine) { this.set = { ...set }; this.mine = mine || null; this.reset(); }
  get hero() { return this.set.hero === 'mine' && this.mine ? { run: this.mine } : HEROES[this.set.hero] || HEROES.mk; }
  reset() { this.state = 'ready'; this.t = 0; this.clock = this.clock || 0; this.hearts = HEARTS; this.got = 0; this.safe = 0; this.pop = []; this.list = []; this.next = 2.6; this.n = 0; this.up = 0; this.air = 0; this.rest = 0; this.low = 0; this.y = 270; this.x = this.W / 2; this.v = 0; this.face = 1; this.seen = null; }
  play() { this.reset(); this.state = 'run'; }
  loop() { if (this.raf) return; let was = performance.now(); const f = t => { this.raf = requestAnimationFrame(f); const dt = Math.min(0.05, (t - was) / 1000); was = t; this.step(dt); this.draw(); }; this.raf = requestAnimationFrame(f); }
  off() { cancelAnimationFrame(this.raf); this.raf = 0; }
  get bx() { return Math.min(200, this.W * 0.24); }
  get lead() { return LEAD[this.set.speed] || LEAD[1]; }
  get pace() { return (this.W + 60 - this.bx) / this.lead; } // 옆으로 흐르는 빠르기
  get far() { return clamp(this.t / LENGTH, 0, 1); }

  /* 장애물과 모을 것을 하나씩 차례로 만들어요 */
  spawn() {
    const g = this.set.game, gap = GAP[this.set.speed] || GAP[1], n = this.n++, end = LENGTH - 1.5;
    if (g === 'catch') {
      const t = this.next + this.lead, foe = n > 1 && Math.random() < 0.3; this.next += gap * 0.5; if (t > end) return;
      const span = this.W - 150, x = foe ? clamp(this.x + (Math.random() - 0.5) * 320, 75, this.W - 75) : 75 + Math.random() * span;
      this.list.push({ t, kind: foe ? (n % 2 ? 'low' : 'high') : 'item', x: x / this.W }); return;
    }
    const t = this.next + this.lead; this.next += gap; if (t > end) return;
    if (g === 'run') {
      const kind = n < 2 ? ['low', 'high'][n] : any(['low', 'high']); this.list.push({ t, kind });
      const high = kind === 'low' && Math.random() < 0.5; if (high) this.list.push({ t, kind: 'item', y: 215 }); // 뛰어넘으면서 먹기
      this.list.push({ t: t + gap / 2 - 0.2, kind: 'item', y: 400 }); if (n % 3 === 2) this.list.push({ t: t + gap / 2 + 0.2, kind: 'item', y: 400 });
    } else {
      const LANES = [140, 262, 384], near = LANES.reduce((b, y, i) => Math.abs(y - this.y) < Math.abs(LANES[b] - this.y) ? i : b, 0), at = Math.random() < 0.7 ? near : Math.floor(Math.random() * 3);
      this.list.push({ t, kind: at === 2 ? 'low' : 'high', y: LANES[at] });
      const free = any([0, 1, 2].filter(i => i !== at)); this.list.push({ t: t + 0.1, kind: 'item', y: LANES[free] });
    }
  }
  /* 미리 보기에서 혼자 움직이기 */
  pilot() {
    const g = this.set.game, soon = this.list.filter(o => !o.done && o.t > this.t - 0.2).sort((a, b) => a.t - b.t), foe = soon.find(o => o.kind !== 'item');
    if (g === 'run') return foe && foe.t - this.t < 0.55 ? (foe.kind === 'low' ? 'a' : 'b') : null;
    if (g === 'fly') { const it = soon.find(o => o.kind === 'item'); let to = it ? it.y : 262; return Math.abs(to - this.y) < 14 ? null : to < this.y ? 'a' : 'b'; }
    if (foe && foe.t - this.t < 1 && Math.abs(foe.x * this.W - this.x) < 100) return foe.x * this.W > this.x && this.x > 130 || this.x > this.W - 130 ? 'a' : 'b';
    const it = soon.find(o => o.kind === 'item'), to = it ? it.x * this.W : this.W / 2; return Math.abs(to - this.x) < 18 ? null : to < this.x ? 'a' : 'b';
  }

  step(dt) {
    this.clock += dt; const run = this.state === 'run', g = this.set.game, a = this.auto && run ? this.pilot() : this.act, soft = 1 - Math.exp(-dt * 9);
    this.pop = this.pop.filter(p => (p.age += dt) < 0.7);
    if (this.state === 'win' || this.state === 'lose') { this.up += (0 - this.up) * soft; this.low = 0; return; }
    // 주인공 움직이기: 준비 화면에서도 움직여서 연습할 수 있어요
    if (g === 'run') {
      this.rest = Math.max(0, this.rest - dt);
      if (this.air > 0) { this.air += dt; if (this.air > 1.9 || (a !== 'a' && this.air > 0.95)) { this.air = 0; this.rest = 0.45; } }
      else if (a === 'a' && !this.rest) { this.air = dt; this.low = 0; }
      this.up += ((this.air ? 178 : 0) - this.up) * (1 - Math.exp(-dt * (this.air ? 11 : 9)));
      this.low = a === 'b' && !this.air ? 0.45 : Math.max(0, this.low - dt);
    } else if (g === 'fly') { this.v += ((a === 'a' ? -250 : a === 'b' ? 250 : 0) - this.v) * soft; this.y = clamp(this.y + this.v * dt, 110, 396); }
    else { const s = this.W * 0.46; this.v += ((a === 'a' ? -s : a === 'b' ? s : 0) - this.v) * soft; this.x = clamp(this.x + this.v * dt, 60, this.W - 60); if (a) this.face = a === 'a' ? -1 : 1; }
    if (!run) return;
    this.t += dt; this.safe = Math.max(0, this.safe - dt);
    while (this.next < this.t && this.next < LENGTH) this.spawn();
    for (const o of this.list) {
      if (o.done) continue; const d = o.t - this.t; if (d < -1) { o.done = true; continue; }
      if (!this.touch(o, d)) continue;
      if (o.kind === 'item') { o.done = true; this.got++; this.pop.push({ ...this.spot(o), age: 0 }); this.on.get(this.got); this.onchange(); }
      else if (!this.safe) { o.done = g === 'catch'; this.hearts--; this.safe = 2; if (this.auto) this.hearts = HEARTS; this.on.hit(); if (!this.hearts) { this.finish('lose'); return; } this.onchange(); }
    }
    this.list = this.list.filter(o => !o.done);
    if (this.t >= LENGTH) this.auto ? this.play() : this.finish('win');
  }
  finish(s) { this.state = s; this.list = []; this.on.end(s === 'win'); this.onchange(); }
  /* 물건이 있는 자리 */
  spot(o) {
    const d = o.t - this.t; if (this.set.game === 'catch') return { x: o.x * this.W, y: 380 - d * (440 / this.lead) };
    const x = this.bx + d * this.pace; if (o.y) return { x, y: o.kind === 'low' ? 392 : o.y }; return { x, y: o.kind === 'low' ? 402 : 292 };
  }
  touch(o, d) {
    const p = this.spot(o), g = this.set.game, item = o.kind === 'item';
    if (g === 'catch') return Math.abs(p.x - this.x) < (item ? 72 : 46) && p.y > 330 && p.y < 440;
    if (Math.abs(p.x - this.bx) > (item ? 48 : 30)) return false;
    if (g === 'fly') return Math.abs(p.y - this.y) < (item ? 66 : 58);
    if (item) return p.y < 300 ? this.up > 70 : this.up < 130;
    return o.kind === 'low' ? this.up < 62 : !(this.low > 0);
  }

  draw() {
    const c = this.x2d, cv = this.cv, dpr = Math.min(2, devicePixelRatio || 1), w = Math.round(cv.clientWidth * dpr), h = Math.round(cv.clientHeight * dpr);
    if (!w || !h) return; if (cv.width !== w || cv.height !== h) { cv.width = w; cv.height = h; }
    const k = h / H, W = w / k, first = Math.abs(W - this.W) > 1; if (first) { this.x *= W / this.W; this.W = W; }
    const P = PLACES[this.set.place] || PLACES.town, g = this.set.game, still = g === 'catch', cam = still ? 0 : (this.state === 'run' ? this.t : 0) * this.pace;
    c.setTransform(k, 0, 0, k, 0, 0); c.lineJoin = c.lineCap = 'round';
    const sky = c.createLinearGradient(0, 0, 0, GROUND); sky.addColorStop(0, P.sky[0]); sky.addColorStop(1, P.sky[1]); c.fillStyle = sky; c.fillRect(0, 0, W, H);
    if (P.stars) { c.fillStyle = '#fff'; for (let i = 0; i < 46; i++) { c.globalAlpha = 0.35 + 0.5 * Math.abs(Math.sin(this.clock + i)); c.beginPath(); c.arc((i * 137.5) % W, (i * 71) % 330, 1 + i % 3, 0, 7); c.fill(); } c.globalAlpha = 1; c.fillStyle = '#ffe9a6'; c.beginPath(); c.arc(W * 0.8, 100, 46, 0, 7); c.fill(); }
    this.hills(c, W, cam * 0.15, P.far, 270, 460); this.hills(c, W, cam * 0.35, P.near, 340, 330);
    c.fillStyle = P.ground; c.fillRect(0, GROUND, W, H - GROUND); c.fillStyle = P.edge; c.fillRect(0, GROUND, W, 8);
    const step = 390; c.globalAlpha = 0.5; for (let i = Math.floor(cam * 0.7 / step) - 1; i * step < cam * 0.7 + W + step; i++) this.put(c, P.deco[((i % P.deco.length) + P.deco.length) % P.deco.length], i * step + 230 - cam * 0.7, GROUND + 6, 88);
    c.fillStyle = P.edge; c.globalAlpha = 0.45; // 땅 무늬
    for (let i = Math.floor(cam / 170); i * 170 < cam + W + 60; i++) { c.beginPath(); c.ellipse(i * 170 - cam + 40, GROUND + 42 + (i * 13 % 20), 20, 4, 0, 0, 7); c.fill(); } c.globalAlpha = 1;
    for (const o of this.list) { const p = this.spot(o); if (p.x < -120 || p.x > W + 120 || p.y < -80 || p.y > H) continue; this.thing(c, o, p); }
    this.person(c, W);
    c.textAlign = 'center'; c.font = '900 30px "Noto Sans KR",sans-serif'; c.lineWidth = 7; for (const p of this.pop) { c.globalAlpha = 1 - p.age / 0.7; c.strokeStyle = '#1b2a14'; c.fillStyle = '#ffe14a'; c.strokeText('+1', p.x, p.y - 30 - p.age * 70); c.fillText('+1', p.x, p.y - 30 - p.age * 70); } c.globalAlpha = 1;
    if (P.snow || P.bubbles) { c.fillStyle = 'rgba(255,255,255,.75)'; c.strokeStyle = 'rgba(255,255,255,.55)'; c.lineWidth = 2; for (let i = 0; i < 34; i++) { const s = 26 + i % 5 * 12, y = P.snow ? (i * 83 + this.clock * s) % H : H - (i * 83 + this.clock * s) % H, x = ((i * 137.5 + Math.sin(this.clock + i) * 14 - cam * 0.5) % W + W) % W; c.beginPath(); c.arc(x, y, 2 + i % 4, 0, 7); P.snow ? c.fill() : c.stroke(); } }
  }
  hills(c, W, off, col, y, step) { c.fillStyle = col; c.beginPath(); for (let i = Math.floor(off / step) - 1; i * step < off + W + step; i++) { const x = i * step - off + step * 0.6; c.moveTo(x + step * 0.72, GROUND); c.ellipse(x, GROUND, step * 0.72, GROUND - y + ((i * 53) % 34), 0, Math.PI, 0, false); } c.fill(); }
  /* 발밑 가운데(x, y)에 높이 h로 그려요 */
  put(c, src, x, y, h, flip = 1, sy = 1, turn = 0) { const i = picture(src); if (!i.complete || !i.naturalWidth) return; const w = Math.min(h * 1.5, h * i.naturalWidth / i.naturalHeight), hh = w * i.naturalHeight / i.naturalWidth; c.save(); c.translate(x, y); c.rotate(turn); c.scale(flip * (sy < 1 ? 1.1 : 1), sy); c.drawImage(i, -w / 2, -hh, w, hh); c.restore(); }
  thing(c, o, p) {
    const g = this.set.game, f = FOES[this.set.foe] || FOES.jar, bob = Math.sin(this.clock * 3 + o.t * 5) * 5;
    if (o.kind === 'item') return this.put(c, (ITEMS[this.set.item] || ITEMS.coin).img, p.x, p.y + 32 + bob, 64);
    if (g === 'catch') return this.put(c, f[o.kind], p.x, p.y + 48, 96, 1, 1, Math.sin(this.clock * 4 + o.t) * 0.12);
    if (o.kind === 'low') return this.put(c, f.low, p.x, GROUND + 16, 112);
    if (f.hang) { c.strokeStyle = '#1b2a14'; c.lineWidth = 4; c.beginPath(); c.moveTo(p.x, -5); c.lineTo(p.x, p.y - 40); c.stroke(); }
    this.put(c, f.high, p.x, p.y + 62 + (f.hang ? 0 : bob), 124);
  }
  person(c, W) {
    const q = this.hero, g = this.set.game, s = this.state, end = s === 'win' || s === 'lose', fall = this.safe > 1.3 && q.hurt; if (this.safe && !fall && Math.floor(this.clock * 9) % 2) return;
    const src = s === 'win' ? q.win || q.run : s === 'lose' || fall ? q.hurt || q.run : g === 'run' && this.up > 40 && q.up ? q.up : g === 'run' && this.low && q.down ? q.down : q.run;
    if (end) { const hh = 215; c.fillStyle = 'rgba(0,0,0,.16)'; c.beginPath(); c.ellipse(W / 2, GROUND + 24, 100, 13, 0, 0, 7); c.fill(); this.put(c, src, W / 2, GROUND + 26 - (s === 'win' ? Math.abs(Math.sin(this.clock * 5)) * 22 : 0), hh); return; }
    if (g === 'fly') { const y = this.y + Math.sin(this.clock * 4) * 4; this.put(c, src, this.bx, y + 52, 122, 1, 1, this.v / 2600); this.put(c, CLOUD, this.bx, y + 88, 74); return; }
    const x = g === 'catch' ? this.x : this.bx, hop = Math.abs(Math.sin(this.clock * 10)) * (g === 'run' || Math.abs(this.v) > 40 ? 8 : 0), h = g === 'catch' ? 158 : 146;
    c.fillStyle = 'rgba(0,0,0,.18)'; c.beginPath(); c.ellipse(x, GROUND + 22, 50 - this.up * 0.12, 9, 0, 0, 7); c.fill();
    this.put(c, src, x, GROUND + 24 - this.up - (this.low ? 0 : hop), h, g === 'catch' ? this.face : 1, g === 'run' && this.low ? (q.down ? 0.68 : 0.6) : 1);
  }
}

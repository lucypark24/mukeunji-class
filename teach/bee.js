/* 꿀벌 집에 데려다주기: 손 신호(위로, 아래로, 멈춰, 빠르게)로 장애물을 피해 벌집까지 가요.
   벌은 저절로 앞으로 날아가요. signal에 'up' | 'down' | 'stop' | 'fast' | null(그대로 앞으로)을 넣어 줘요. */
const H = 540, GROUND = 470, TOP = 112, LOW = 428, R = 25;  // 화면 높이, 땅, 벌이 갈 수 있는 위아래 끝, 벌 크기
const SPEED = 115, CLIMB = 240, FAST = 2.2;                  // 앞으로 가는 빠르기, 위아래 빠르기, '빠르게'를 보여 주는 동안 몇 배
const GAPX = 560, COUNT = 9;                                 // 장애물 사이 거리, 장애물 수
export const HEARTS = 5;
const RAIN = 3, DRY = 3.4;                                   // 비가 오는 시간, 그치는 시간(초)
const INK = '#2b1a17';
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));

/* 처음 셋은 하나씩 익히고, 그다음은 섞어서. 같은 것이 세 번 이어지지 않게 */
function course() {
  const kinds = ['branch', 'thorn', 'rain'];
  while (kinds.length < COUNT) { const k = ['branch', 'thorn', 'rain'][Math.floor(Math.random() * 3)], n = kinds.length; if (kinds[n - 1] !== k || (k !== 'rain' && kinds[n - 2] !== k)) kinds.push(k); }
  return kinds.map((kind, i) => ({ kind, x: 700 + i * GAPX, t: null }));
}

export class Bee {
  constructor(canvas, friend) {
    this.cv = canvas; this.x2d = canvas.getContext('2d'); this.friend = friend; this.signal = null; this.onchange = () => {}; this.reset();
  }
  reset() { this.state = 'ready'; this.x = 0; this.y = 270; this.v = 0; this.vy = 0; this.hearts = HEARTS; this.safe = 0; this.back = 0; this.time = 0; this.clock = 0; this.list = course(); this.goal = 700 + COUNT * GAPX; }
  play() { this.reset(); this.state = 'run'; }
  on() { if (this.raf) return; let was = performance.now(); const f = t => { this.raf = requestAnimationFrame(f); const dt = Math.min(0.05, (t - was) / 1000); was = t; this.step(dt); this.draw(); }; this.raf = requestAnimationFrame(f); }
  off() { cancelAnimationFrame(this.raf); this.raf = 0; }
  get far() { return clamp(this.x / this.goal, 0, 1); }

  step(dt) {
    this.clock += dt; const s = this.signal, run = this.state === 'run', soft = 1 - Math.exp(-dt * 7);
    if (this.state === 'win') { this.x += (this.goal - this.x) * soft; this.y += (270 - this.y) * soft; return; }
    if (this.state === 'lose') { this.y = Math.min(LOW + 10, this.y + 260 * dt); return; }
    this.vy += ((s === 'up' ? -CLIMB : s === 'down' ? CLIMB : 0) - this.vy) * soft; this.y = clamp(this.y + this.vy * dt, TOP, LOW);
    if (!run) return;
    this.time += dt; this.safe = Math.max(0, this.safe - dt);
    this.v += ((s === 'stop' ? 0 : s === 'fast' ? SPEED * FAST : SPEED) - this.v) * soft;
    if (this.back > 0) { const d = Math.min(this.back, 420 * dt); this.back -= d; this.x -= d; } else this.x += this.v * dt;
    for (const o of this.list) {
      const d = o.x - this.x;
      if (o.kind === 'rain') { if (o.t == null && d < 340 * Math.max(1, this.v / SPEED)) o.t = 0; if (o.t != null) o.t += dt; } // 가까이 가면 비가 오기 시작해요
      if (!this.safe && this.hits(o, d)) { this.hearts--; this.safe = 2.2; this.back = 150; this.v = 0; if (!this.hearts) this.state = 'lose'; this.onchange(); return; }
    }
    if (this.x >= this.goal - 60) { this.state = 'win'; this.onchange(); }
  }
  wet(o) { return o.t == null || o.t % (RAIN + DRY) < RAIN; }
  hits(o, d) {
    if (o.kind === 'rain') return this.wet(o) && Math.abs(d) < 48 + R * 0.6;
    if (Math.abs(d) > 34 + R * 0.7) return false;
    return o.kind === 'branch' ? this.y - R * 0.7 < 312 : this.y + R * 0.7 > 232;
  }

  draw() {
    const c = this.x2d, cv = this.cv, dpr = Math.min(2, devicePixelRatio || 1), w = Math.round(cv.clientWidth * dpr), h = Math.round(cv.clientHeight * dpr);
    if (!w || !h) return; if (cv.width !== w || cv.height !== h) { cv.width = w; cv.height = h; }
    const k = h / H, W = w / k, bx = Math.min(210, W * 0.24), cam = this.x - bx;
    c.setTransform(k, 0, 0, k, 0, 0); c.lineJoin = c.lineCap = 'round';
    const sky = c.createLinearGradient(0, 0, 0, GROUND); sky.addColorStop(0, '#8fd3f5'); sky.addColorStop(1, '#e4f6ff'); c.fillStyle = sky; c.fillRect(0, 0, W, H);
    this.hills(c, W, cam * 0.25, '#bfe6c9', 330, 420); this.hills(c, W, cam * 0.5, '#94d6a4', 395, 300);
    c.fillStyle = '#5cb870'; c.fillRect(0, GROUND, W, H - GROUND); c.fillStyle = '#469e5a'; c.fillRect(0, GROUND, W, 9);
    for (let i = Math.floor(cam / 130); i * 130 < cam + W + 60; i++) this.flower(c, i * 130 - cam + (i * 37 % 50), GROUND + 34 + (i * 17 % 18), ['#fff', '#ffd24a', '#ff9db5'][((i % 3) + 3) % 3]);
    for (const o of this.list) { const x = o.x - cam; if (x > -160 && x < W + 160) this[o.kind](c, x, o); }
    this.hive(c, this.goal + 40 - cam);
    if (this.friend && this.friend.complete && this.friend.naturalWidth) { const fh = 230, fw = fh * this.friend.naturalWidth / this.friend.naturalHeight; const x = this.goal + 130 - cam; if (x < W + 20) c.drawImage(this.friend, x, GROUND + 22 - fh, fw, fh); }
    if (this.state === 'run' && this.v > SPEED * 1.4) { c.strokeStyle = 'rgba(255,255,255,.95)'; c.lineWidth = 6; for (const [a, l] of [[-22, 60], [2, 90], [26, 50]]) { const n = (this.clock * 260 + a * 7) % 26; c.beginPath(); c.moveTo(bx - 66 - n, this.y + a); c.lineTo(bx - 66 - n - l, this.y + a); c.stroke(); } } // 빠를 때 바람 줄
    if (!(this.safe && Math.floor(this.clock * 9) % 2 && this.state === 'run')) this.bug(c, bx, this.y + Math.sin(this.clock * 5) * 4);
  }
  hills(c, W, off, col, y, step) { c.fillStyle = col; c.beginPath(); for (let i = Math.floor(off / step) - 1; i * step < off + W + step; i++) { const x = i * step - off; c.moveTo(x + step * 0.8, y + 130); c.ellipse(x, y + 130, step * 0.8, 130 + ((i * 53) % 30), 0, 0, 7); } c.fill(); c.fillRect(0, y + 90, W, GROUND - y - 90); }
  flower(c, x, y, col) { c.fillStyle = col; for (let i = 0; i < 5; i++) { c.beginPath(); c.arc(x + Math.cos(i * 1.257) * 7, y + Math.sin(i * 1.257) * 7, 5.5, 0, 7); c.fill(); } c.fillStyle = '#f09a2c'; c.beginPath(); c.arc(x, y, 4.5, 0, 7); c.fill(); }
  /* 위에서 내려온 나뭇가지: 아래로 지나가요 */
  branch(c, x) {
    c.strokeStyle = INK; c.lineWidth = 7; c.fillStyle = '#9a6a43'; c.beginPath(); c.moveTo(x - 26, -20); c.lineTo(x - 30, 226); c.quadraticCurveTo(x, 262, x + 30, 226); c.lineTo(x + 26, -20); c.fill(); c.stroke();
    c.fillStyle = '#3f9a57'; for (const [a, b, r] of [[-34, 40, 34], [34, 84, 36], [-32, 134, 34], [30, 182, 34], [0, 246, 50]]) { c.beginPath(); c.arc(x + a, b, r, 0, 7); c.stroke(); } for (const [a, b, r] of [[-34, 40, 34], [34, 84, 36], [-32, 134, 34], [30, 182, 34], [0, 246, 50]]) { c.beginPath(); c.arc(x + a, b, r, 0, 7); c.fill(); }
    c.fillStyle = '#62b877'; for (const [a, b] of [[-42, 30], [28, 72], [-40, 124], [22, 172], [-14, 230]]) { c.beginPath(); c.arc(x + a, b, 11, 0, 7); c.fill(); }
  }
  /* 아래에서 솟은 선인장: 위로 지나가요 */
  thorn(c, x) {
    const body = (col, extra) => { c.strokeStyle = col; c.lineWidth = 52 + extra; c.beginPath(); c.moveTo(x, GROUND + 10); c.lineTo(x, 262); c.stroke(); c.lineWidth = 26 + extra; c.beginPath(); c.moveTo(x, 390); c.lineTo(x - 50, 390); c.lineTo(x - 50, 338); c.moveTo(x, 360); c.lineTo(x + 50, 360); c.lineTo(x + 50, 306); c.stroke(); };
    body(INK, 13); body('#2f9e74', 0); c.strokeStyle = '#fff'; c.lineWidth = 4;
    for (let y = 268; y < 460; y += 34) for (const d of [-13, 13]) { c.beginPath(); c.moveTo(x + d - 5, y - 4); c.lineTo(x + d, y + 4); c.lineTo(x + d + 5, y - 4); c.stroke(); }
    this.flower(c, x, 236, '#ff7f9d');
  }
  /* 비구름: 비가 그칠 때까지 멈춰서 기다려요 */
  rain(c, x, o) {
    const t = o.t == null ? 0 : o.t % (RAIN + DRY), wet = this.wet(o), soon = !wet && t > RAIN + DRY - 0.7;
    if (wet || soon) { if (wet) { c.fillStyle = 'rgba(47,111,196,.2)'; c.fillRect(x - 50, 62, 100, GROUND - 62); } c.strokeStyle = '#2f6fc4'; c.lineWidth = 6; for (let i = 0; i < (wet ? 22 : 5); i++) { const rx = x - 44 + (i * 41) % 90, ry = 74 + (i * 97 + this.clock * 520) % (GROUND - 100); c.beginPath(); c.moveTo(rx, ry); c.lineTo(rx - 3, ry + 20); c.stroke(); } }
    const puff = [[-44, 46, 30], [-12, 28, 38], [32, 36, 33], [56, 54, 24], [2, 56, 30]]; c.strokeStyle = INK; c.lineWidth = 12; for (const [a, b, r] of puff) { c.beginPath(); c.arc(x + a, b, r, 0, 7); c.stroke(); } c.fillStyle = wet || soon ? '#7d93ad' : '#fff'; for (const [a, b, r] of puff) { c.beginPath(); c.arc(x + a, b, r, 0, 7); c.fill(); }
  }
  hive(c, x) {
    c.strokeStyle = INK; c.lineWidth = 8; c.fillStyle = '#9a6a43'; c.fillRect(x + 20, 60, 24, GROUND - 60); c.strokeRect(x + 20, 60, 24, GROUND - 60); c.beginPath(); c.moveTo(x + 32, 90); c.lineTo(x - 22, 90); c.lineTo(x - 22, 180); c.stroke();
    const rows = [[46, 196], [70, 236], [78, 278], [66, 320], [42, 356]]; for (const [r, y] of rows) { c.beginPath(); c.ellipse(x - 22, y, r, 27, 0, 0, 7); c.stroke(); } c.fillStyle = '#ffc23d'; for (const [r, y] of rows) { c.beginPath(); c.ellipse(x - 22, y, r, 27, 0, 0, 7); c.fill(); }
    c.strokeStyle = '#d98a00'; c.lineWidth = 5; for (const [r, y] of rows.slice(0, 4)) { c.beginPath(); c.ellipse(x - 22, y + 4, r * 0.86, 18, 0, 0.4, 2.7); c.stroke(); } c.fillStyle = INK; c.beginPath(); c.arc(x - 30, 280, 24, 0, 7); c.fill();
  }
  bug(c, x, y) {
    const sad = this.state === 'lose' || (this.safe > 1.2 && this.state === 'run'), flap = this.state === 'lose' ? 0.2 : Math.sin(this.clock * 46);
    c.save(); c.translate(x, y); c.rotate(clamp(this.vy / 900, -0.25, 0.25)); c.scale(1.25, 1.25); c.strokeStyle = INK; c.lineWidth = 5;
    c.fillStyle = 'rgba(255,255,255,.92)'; for (const a of [-0.5, 0.25]) { c.save(); c.translate(-4, -16); c.rotate(a + flap * 0.22); c.beginPath(); c.ellipse(0, -17, 10, 19, 0, 0, 7); c.fill(); c.stroke(); c.restore(); }
    c.fillStyle = INK; c.beginPath(); c.moveTo(-30, -5); c.lineTo(-43, 1); c.lineTo(-30, 7); c.fill();
    c.fillStyle = '#ffcf33'; c.beginPath(); c.ellipse(-4, 1, 29, 21, 0, 0, 7); c.fill(); c.save(); c.clip(); c.fillStyle = INK; c.fillRect(-23, -24, 9, 50); c.fillRect(-6, -24, 9, 50); c.restore(); c.beginPath(); c.ellipse(-4, 1, 29, 21, 0, 0, 7); c.stroke();
    c.beginPath(); c.moveTo(17, -15); c.quadraticCurveTo(19, -30, 27, -31); c.moveTo(24, -13); c.quadraticCurveTo(30, -25, 38, -23); c.stroke(); c.fillStyle = INK; for (const [a, b] of [[27, -31], [38, -23]]) { c.beginPath(); c.arc(a, b, 4, 0, 7); c.fill(); }
    c.fillStyle = '#ffe28a'; c.beginPath(); c.arc(20, 0, 17, 0, 7); c.fill(); c.stroke(); c.fillStyle = '#ff9db5'; c.beginPath(); c.arc(16, 7, 4, 0, 7); c.fill();
    c.strokeStyle = INK; c.lineWidth = 3.4; if (sad) { for (const a of [19, 29]) { c.beginPath(); c.moveTo(a - 3, -6); c.lineTo(a + 3, 0); c.moveTo(a + 3, -6); c.lineTo(a - 3, 0); c.stroke(); } c.beginPath(); c.arc(25, 10, 4, 3.4, 6); c.stroke(); } else { c.fillStyle = INK; for (const a of [19, 29]) { c.beginPath(); c.ellipse(a, -3, 2.8, 4.2, 0, 0, 7); c.fill(); } c.beginPath(); c.arc(24.5, 3, 4.5, 0.3, 2.8); c.stroke(); }
    c.restore();
  }
}

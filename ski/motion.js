/* 카메라 켜기 + 몸짓 읽기 (기울이기, 점프/만세, 숙이기) */
const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
const NOSE = 0, LS = 11, RS = 12, LE = 13, RE = 14, LW = 15, RW = 16, LH = 23, RH = 24;
export const BONES = [[LS, RS], [LS, LE], [LE, LW], [RS, RE], [RE, RW], [LS, LH], [RS, RH], [LH, RH]];

/* 카메라에 보이는 사람 하나 */
export class Body {
  constructor() { this.aspect = 4 / 3; this.spot = 0.5; this.reset(); }

  reset() {
    this.base = null;      // 바로 섰을 때의 자리
    this.pts = null;       // 거울처럼 뒤집은 점들
    this.steer = 0;        // -1 왼쪽 ~ 1 오른쪽
    this.tuck = false;
    this.armsUp = false;
    this.arms = null;
    this.jumps = 0;        // 점프할 때마다 1씩 늘어남
    this.seenAt = 0;
    this.lift = 0;
    this.lastJump = 0;
    this.lastT = 0;
  }

  /* 화면 비율을 맞춘 좌표: 세로 길이를 1로 봄 */
  read(raw, time, aspect) {
    this.aspect = aspect;
    const dt = clamp((time - this.lastT) / 1000, 0.001, 0.3); this.lastT = time;
    const ok = raw && raw[LS][2] > 0.5 && raw[RS][2] > 0.5;
    if (!ok) { this.pts = null; return; }
    const p = raw.map(q => [1 - q[0], q[1], q[2]]);
    this.pts = p; this.seenAt = time;
    const A = this.aspect;
    const x = (p[LS][0] + p[RS][0]) / 2 * A, y = (p[LS][1] + p[RS][1]) / 2;
    const dx = (p[RS][0] - p[LS][0]) * A, dy = p[RS][1] - p[LS][1];
    this.body = { x, y, w: Math.hypot(dx, dy) };
    this.armsUp = p[LW][2] > 0.35 && p[RW][2] > 0.35 && p[LW][1] < p[NOSE][1] && p[RW][1] < p[NOSE][1];

    const b = this.base;
    if (b) {
      // 왼쪽·오른쪽: 몸이 옮겨 간 만큼 + 어깨가 기운 만큼
      const tilt = Math.atan2(dy, Math.abs(dx));
      let s = (x - b.x) / (b.w * 0.8) + clamp(tilt / 0.6, -1, 1) * 0.35;
      s = Math.abs(s) < 0.08 ? 0 : s - Math.sign(s) * 0.08;
      this.steer += (clamp(s, -1, 1) - this.steer) * (1 - Math.exp(-dt * 16));

      // 위아래
      const lift = (b.y - y) / b.w, vel = (lift - this.lift) / dt;
      this.lift = lift;
      const hop = lift > 0.26 && vel > 0.9;
      const arms = this.armsUp && !this.armsWere;
      if ((hop || arms) && time - this.lastJump > 700) { this.lastJump = time; this.jumps++; }
      this.tuck = this.tuck ? lift < -0.28 : lift < -0.42;

      // 서 있는 자리가 조금씩 바뀌어도 따라가게
      if (Math.abs(lift) < 0.2) { b.y += (y - b.y) * (1 - Math.exp(-dt / 3)); this.offFor = 0; }
      else if ((this.offFor = Math.abs(vel) < 0.6 ? (this.offFor || 0) + dt : 0) > 3) b.y += (y - b.y) * (1 - Math.exp(-dt / 0.5)); // 자리가 아예 바뀐 경우
      b.x += (x - b.x) * (1 - Math.exp(-dt / 25));
      b.w += (this.body.w - b.w) * (1 - Math.exp(-dt / 6));
    }
    this.armsWere = this.armsUp;

    // 팔 각도(아래 = 0, 옆으로 들면 +90도, 위 = 180도)
    const ang = (a, c, side) => Math.atan2((p[c][0] - p[a][0]) * A * side, p[c][1] - p[a][1]);
    this.arms = p[LE][2] > 0.35 && p[RE][2] > 0.35 ? {
      l: [ang(LS, LE, -1), p[LW][2] > 0.35 ? ang(LE, LW, -1) : null],
      r: [ang(RS, RE, 1), p[RW][2] > 0.35 ? ang(RE, RW, 1) : null],
    } : null;
  }

  /* 서 있는 곳이 알맞은지 알려 줘요 */
  placing() {
    if (!this.pts || !this.body) return 'none';
    if (this.body.w > (this.spot === 0.5 ? 0.52 : 0.4)) return 'near';
    if (this.body.w < 0.07) return 'far';
    if (this.pts[NOSE][1] < 0.06) return 'top';
    if (this.body.y > 0.8) return 'low';
    const mid = this.body.x / this.aspect;
    if (Math.abs(mid - this.spot) > (this.spot === 0.5 ? 0.2 : 0.17)) return 'side';
    return 'ok';
  }

  calibrate() {
    this.base = { ...this.body };
    this.steer = 0; this.lift = 0; this.tuck = false; this.armsWere = this.armsUp;
  }

  get lost() { return performance.now() - this.seenAt > 1200; }
}

/* 카메라와 인식 일꾼 */
export class Motion {
  constructor(video) {
    this.video = video; this.aspect = 4 / 3; this.people = 1; this.bodies = [new Body(), new Body()];
    this.onprogress = () => {}; this.onframe = () => {}; this.running = false;
  }
  get active() { return this.bodies.slice(0, this.people); }

  setPeople(n) {
    this.people = n; this.bodies.forEach((b, i) => { b.reset(); b.spot = n === 1 ? 0.5 : i ? 0.74 : 0.26; });
    if (this.worker) this.worker.postMessage({ people: n });
  }

  /* 둘일 때는 화면 왼쪽 사람이 첫째. 한 명만 보이면 서 있던 자리로 누구인지 정해요. */
  share(list, time) {
    const seen = list.filter(p => p[LS][2] > 0.5 && p[RS][2] > 0.5).map(p => ({ p, x: 1 - (p[LS][0] + p[RS][0]) / 2 })).sort((a, b) => a.x - b.x);
    if (this.people === 1) this.bodies[0].read(seen[0] && seen[0].p, time, this.aspect);
    else {
      const at = i => { const b = this.bodies[i]; return b.base ? b.base.x / this.aspect : b.spot; };
      let a = seen[0], b = seen[1];
      if (a && !b && Math.abs(a.x - at(1)) < Math.abs(a.x - at(0))) { b = a; a = null; }
      this.bodies[0].read(a && a.p, time, this.aspect); this.bodies[1].read(b && b.p, time, this.aspect);
    }
    this.onframe(this);
  }

  /* 카메라와 인식 파일을 같이 준비해요. 실패하면 이유 이름을 던져요. */
  async start() {
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia || !window.Worker || !window.createImageBitmap) throw new Error('unsupported');
    const cam = navigator.mediaDevices.getUserMedia({ audio: false, video: { facingMode: 'user', width: { ideal: 640 }, height: { ideal: 480 }, frameRate: { ideal: 30 } } });
    this.stream = await cam;
    if (this.cancelled) { this.stop(); throw new Error('cancelled'); }
    this.video.srcObject = this.stream;
    await this.video.play().catch(() => {});
    if (!this.worker) await this.loadWorker();
    if (!this.stream) throw new Error('cancelled');
    this.running = true; this.busy = false;
    this.pump();
  }

  loadWorker() {
    return new Promise((ok, no) => {
      const w = new Worker('pose-worker.js');
      w.onmessage = e => {
        const m = e.data;
        if (m.type === 'progress') this.onprogress(m.value);
        else if (m.type === 'ready') { this.worker = w; w.postMessage({ people: this.people }); ok(); }
        else if (m.type === 'error') { w.terminate(); no(new Error('load')); }
        else if (m.type === 'pose') { this.busy = false; if (this.running) this.share(m.people, m.time); }
      };
      w.onerror = () => { w.terminate(); no(new Error('load')); };
    });
  }

  stop() {
    this.running = false;
    if (this.stream) this.stream.getTracks().forEach(t => t.stop());
    this.stream = null; this.video.srcObject = null;
  }

  async pump() {
    if (!this.running) return;
    const v = this.video;
    if (!this.busy && v.readyState >= 2 && v.videoWidth) {
      this.busy = true;
      try {
        const w = 320, h = Math.round(320 * v.videoHeight / v.videoWidth);
        this.aspect = v.videoWidth / v.videoHeight;
        const bitmap = await createImageBitmap(v, { resizeWidth: w, resizeHeight: h });
        this.worker.postMessage({ bitmap, time: performance.now() }, [bitmap]);
      } catch (e) { this.busy = false; }
    }
    setTimeout(() => this.pump(), 15);
  }
}

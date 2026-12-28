/* 몸 읽기 + 던지기: 손을 어깨 위로 들었다가 휙 내리면 한 번 던진 것으로 봐요 */
import { Body } from '../ski/motion.js';
const HAND = [[15, 'l'], [16, 'r']];

export class ThrowBody extends Body {
  reset() { super.reset(); this.throws = 0; this.side = 1; this.slide = 0; this.past = { l: [], r: [] }; this.lastThrow = 0; this.slideT = 0; }
  read(raw, time, aspect) {
    super.read(raw, time, aspect);
    const p = this.pts, b = this.base; if (!p) { this.past.l.length = this.past.r.length = 0; return; }
    const A = aspect, w = b ? b.w : this.body.w, x = this.body.x, y = this.body.y;
    if (b) { // 팔을 휘두를 때 어깨가 흔들려도 덜 밀리도록 자리 이동을 주로 봐요
      const dt = Math.min(0.3, Math.max(0.001, (time - this.slideT) / 1000)), tilt = Math.atan2(p[12][1] - p[11][1], Math.abs((p[12][0] - p[11][0]) * A));
      let s = (x - b.x) / (b.w * 0.95) + Math.max(-1, Math.min(1, tilt / 0.6)) * 0.15; s = Math.abs(s) < 0.06 ? 0 : s - Math.sign(s) * 0.06;
      this.slide += (Math.max(-1, Math.min(1, s)) - this.slide) * (1 - Math.exp(-dt * 15));
    }
    this.slideT = time;
    for (const [i, k] of HAND) {
      const past = this.past[k]; while (past.length && time - past[0][0] > 400) past.shift();
      if (p[i][2] < 0.35) continue;
      const h = (y - p[i][1]) / w, peak = past.reduce((m, q) => Math.max(m, q[1]), -9); past.push([time, h]);
      if (b && peak > 0.2 && peak - h > 0.5 && time - this.lastThrow > 450) { this.lastThrow = time; this.side = k === 'r' ? 1 : 0; this.throws++; past.length = 0; }
    }
  }
}

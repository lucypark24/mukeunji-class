/* 몸 읽기 + 주먹 뻗기: 손이 어깨에서 멀리, 빠르게 뻗으면 그쪽으로 주먹을 낸 것으로 봐요 */
import { Body } from '../ski/motion.js';
const ARMS = [[11, 15, 'l'], [12, 16, 'r']]; // [어깨, 손목]
/* 길이는 모두 어깨너비로 잰 값 */
const REACH = 0.85, FAST = 1.9, MOVE = 0.28;

export class PunchBody extends Body {
  constructor() { super(); this.onpunch = () => {}; }
  reset() { super.reset(); this.past = { l: [], r: [] }; this.out = { l: false, r: false }; this.quiet = { l: 0, r: 0 }; this.last = null; }
  read(raw, time, aspect) {
    super.read(raw, time, aspect); const p = this.pts; if (!p) { this.past.l.length = this.past.r.length = 0; return; }
    const w = this.base ? this.base.w : this.body.w;
    for (const [s, h, k] of ARMS) {
      const past = this.past[k]; while (past.length && time - past[0][0] > 400) past.shift(); if (p[h][2] < 0.25) { past.length = 0; continue; }
      const x = (p[h][0] - p[s][0]) * aspect / w, y = (p[s][1] - p[h][1]) / w, r = Math.hypot(x, y), old = past.find(q => time - q[0] <= 180) || past[past.length - 1]; past.push([time, x, y]); if (!old || !this.base) continue;
      const dx = x - old[1], dy = y - old[2], d = Math.hypot(dx, dy), v = d / Math.max(0.02, (time - old[0]) / 1000), outward = (dx * x + dy * y) / (r || 1) / (d || 1);
      // 뻗는 중: 어깨에서 멀어지거나, 내린 팔을 들어 올리거나
      const go = r > REACH && y > -0.35 * r && v > FAST && d > MOVE && (outward > 0.3 || (outward > -0.25 && dy > d * 0.5));
      if (go) { const a = Math.atan2(y, x) * 180 / Math.PI, fresh = !this.out[k]; this.out[k] = true; this.quiet[k] = 0; this.last = { a, time }; this.onpunch(a, fresh); }
      else if (v < FAST * 0.6 || outward < -0.3) { if (!this.quiet[k]) this.quiet[k] = time; if (time - this.quiet[k] > 90) this.out[k] = false; } // 거둬들이거나 멈추면 다음 주먹 준비
    }
  }
  /* 팔을 옆으로 뻗어도 화면에 들어오게 조금 더 멀리 서게 해요 */
  placing() { const p = super.placing(); return p === 'ok' && this.body.w > 0.34 ? 'near' : p; }
}

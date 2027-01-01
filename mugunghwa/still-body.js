/* 몸 읽기: 얼마나 달리는지(run), 멈추라고 한 뒤 얼마나 움직였는지(moved) */
import { Body } from '../ski/motion.js';
/* 몸 점 번호와, 어깨너비의 몇 배까지 움직여도 봐줄지 */
const WATCH = [[0, 1], [11, 1], [12, 1], [13, 1.7], [14, 1.7], [15, 2.4], [16, 2.4]];

export class StillBody extends Body {
  reset() { super.reset(); this.soft = null; this.past = []; this.e = 0; this.run = 0; this.ref = null; this.moved = 0; this.over = 0; this.caught = false; this.softT = 0; }
  /* 지금 모습을 기억해요. loose: 머리·어깨가 움직여도 되는 정도(어깨너비가 1) */
  freeze(loose) { this.loose = loose; this.ref = null; this.watching = true; this.moved = this.over = 0; this.caught = false; }
  free() { this.watching = false; this.ref = null; this.moved = 0; this.caught = false; }
  /* 노트북 앞에 앉아 머리와 어깨만 보여도 되게, 다른 모션게임보다 너그럽게 봐요 */
  placing() {
    if (!this.pts || !this.body) return 'none'; const { x, y, w } = this.body;
    return w > 0.95 ? 'near' : w < 0.07 ? 'far' : this.pts[0][1] < 0.1 ? 'top' : y > 0.9 ? 'low' : Math.abs(x / this.aspect - 0.5) > 0.22 ? 'side' : 'ok';
  }
  read(raw, time, aspect) {
    super.read(raw, time, aspect); const p = this.pts; if (!p) { this.soft = null; this.past = []; this.run *= 0.8; return; }
    const dt = Math.min(0.3, Math.max(0.005, (time - this.softT) / 1000)), w = this.base ? this.base.w : this.body.w; this.softT = time;
    const now = WATCH.map(([i]) => ({ x: p[i][0] * aspect / w, y: p[i][1] / w, ok: p[i][2] > 0.5 }));
    if (!this.soft) { this.soft = now; return; }
    const k = 1 - Math.exp(-dt * 22); this.soft = this.soft.map((s, i) => { const n = now[i]; return n.ok && s.ok ? { x: s.x + (n.x - s.x) * k, y: s.y + (n.y - s.y) * k, ok: true } : n; }); // 점이 떨리는 것을 부드럽게
    // 0.5초 동안 몸이 오르내린 폭과 팔이 움직인 폭. 느린 컴퓨터라 그림이 띄엄띄엄 와도 값이 비슷해요
    this.past.push([time, this.soft]); while (this.past.length > 3 && time - this.past[0][0] > 500) this.past.shift();
    const wide = (i, a) => { let lo = 9e9, hi = -9e9; for (const [, q] of this.past) if (q[i].ok) { lo = Math.min(lo, q[i][a]); hi = Math.max(hi, q[i][a]); } return hi > lo ? hi - lo : 0; };
    const core = (wide(0, 'y') + wide(1, 'y') + wide(2, 'y')) / 3, hands = Math.max(...[3, 4, 5, 6].map(i => Math.hypot(wide(i, 'x'), wide(i, 'y')))); this.e = core + hands * 0.22;
    this.run = Math.min(1, Math.max(0, (this.e - 0.085) / 0.12)); // 살살 뛰어도, 앉아서 팔만 흔들어도 달려요
    if (!this.watching) return;
    if (!this.ref) { this.ref = this.soft; this.past = [[time, this.soft]]; return; }
    let m = this.e / (this.loose * 0.5); // 제자리에서 콩콩 뛰는 것도 잡아요
    this.soft.forEach((s, i) => { const o = this.ref[i]; if (s.ok && o.ok) m = Math.max(m, Math.hypot(s.x - o.x, s.y - o.y) / (this.loose * WATCH[i][1])); });
    this.moved = Math.min(1, m); this.over = m >= 1 ? this.over + 1 : 0; if (this.over >= 2) this.caught = true; // 한 번 튄 점은 봐줘요
  }
}

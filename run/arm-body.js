/* 몸 읽기 + 팔 흔들기: 손목과 팔꿈치가 어깨를 기준으로 얼마나 빨리 움직이는지 봐요 */
import { Body } from '../ski/motion.js';
/* 길이는 모두 어깨너비로 잰 값. STILL 이만큼 떨리는 것은 안 움직인 것으로 봄(멀리 있어 몸이 작게 보이면 SHAKE만큼 더), SLOW~FAST 이 빠르기를 힘 0~1로 바꿈.
   더 쉽게 하려면 FAST를 줄이면 돼요. */
const STILL = 0.07, SHAKE = 0.016, SLOW = 0.35, FAST = 6, ELBOW = 1.7;
const ARMS = [[11, 13, 15], [12, 14, 16]]; // [어깨, 팔꿈치, 손목]

export class ArmBody extends Body {
  reset() { super.reset(); this.w = 0; this.at = {}; this.way = {}; this.fast = [0, 0]; this.power = 0; this.swings = [0, 0]; this.armT = 0; this.hands = false; }
  get count() { return Math.max(...this.swings); }
  clearCount() { this.swings = [0, 0]; }
  /* 노트북 앞에 앉아 머리와 어깨만 보여도 되게 너그럽게 봐요 */
  placing() {
    if (!this.pts || !this.body) return 'none'; const { x, y, w } = this.body;
    return w > 0.95 ? 'near' : w < 0.07 ? 'far' : this.pts[0][1] < 0.06 ? 'top' : y > 0.92 ? 'low' : Math.abs(x / this.aspect - 0.5) > 0.24 ? 'side' : 'ok';
  }
  read(raw, time, aspect) {
    super.read(raw, time, aspect); const p = this.pts, dt = Math.min(0.3, Math.max(0.005, (time - this.armT) / 1000)); this.armT = time;
    if (!p) { this.at = {}; this.power *= Math.exp(-dt * 4); this.fast = [0, 0]; this.hands = false; return; }
    this.w = this.w ? this.w + (this.body.w - this.w) * (1 - Math.exp(-dt / 1.2)) : this.body.w; const w = this.w;
    const near = w > 0.3 ? 1.5 : 1; // 가까이 앉으면 팔을 크게 못 흔들어서 조금 더 쳐 줘요
    this.hands = true;
    ARMS.forEach(([s, e, h], k) => {
      const go = (i, gain) => { // 줄에 매단 공처럼 STILL 넘게 끌려간 만큼만 움직인 것으로 세요
        if (p[i][2] < 0.3) { delete this.at[i]; return 0; }
        const x = (p[i][0] - p[s][0]) * aspect / w, y = (p[i][1] - p[s][1]) / w, o = this.at[i]; if (!o) { this.at[i] = [x, y]; return 0; }
        const dx = x - o[0], dy = y - o[1], d = Math.hypot(dx, dy), still = Math.max(STILL, SHAKE / w) / gain; if (d <= still) return 0;
        const m = (d - still) / d; o[0] += dx * m; o[1] += dy * m;
        const was = this.way[i]; if (!was || was[0] * dx + was[1] * dy < 0) { if (i === h || !this.at[h]) this.swings[k]++; this.way[i] = [dx, dy]; } // 방향이 바뀌면 한 번
        return Math.min(1.2, d - still) * gain;
      };
      const v = Math.max(go(h, 1), go(e, ELBOW)) * near / dt; this.fast[k] += (v - this.fast[k]) * (1 - Math.exp(-dt / 0.28));
    });
    const [a, b] = this.fast, v = Math.max(a, b) * 0.6 + Math.min(a, b) * 0.4; // 두 팔을 다 흔들 때 가장 빨라요
    this.power = Math.min(1, Math.max(0, (v - SLOW) / (FAST - SLOW)));
  }
  /* 두 팔 번쩍: 가까이 앉아 손이 화면 밖으로 나가면 팔꿈치로 알아봐요 */
  get raised() {
    const p = this.pts; if (!p) return false;
    return ARMS.every(([s, e, h]) => (p[h][2] > 0.35 && p[h][1] < p[0][1]) || (p[e][2] > 0.35 && p[e][1] < p[s][1] - this.body.w * 0.15));
  }
}

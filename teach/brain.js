/* AI의 머리: 새 그림을 배운 예시와 하나씩 견주어 가장 비슷한 쪽을 골라요.
   진짜로 예시만 보고 정하기 때문에, 예시가 적거나 치우치면 진짜로 틀려요. */

/* 그림 → 숫자. kind: 'picture'(그림 전체), 'hand'(손 모양만), 'body'(온몸) */
export class Eye {
  constructor() { this.wait = new Map(); this.n = 0; this.loading = {}; this.asks = {}; this.onprogress = () => {}; }
  open() {
    if (this.worker) return;
    const w = this.worker = new Worker(new URL('./eye.js', import.meta.url));
    const fail = kind => { const a = this.asks[kind]; delete this.asks[kind]; delete this.loading[kind]; if (a) a.no(new Error('load')); };
    w.onmessage = e => {
      const m = e.data;
      if (m.type === 'progress') this.onprogress(m.value);
      else if (m.type === 'ready') { const a = this.asks[m.kind]; if (a) a.ok(); }
      else if (m.type === 'error') fail(m.kind);
      else { const f = this.wait.get(m.id); this.wait.delete(m.id); if (f) f(m); }
    };
    w.onerror = () => { w.terminate(); this.worker = null; Object.keys(this.asks).forEach(fail); this.loading = {}; };
  }
  ready(kind) {
    if (!window.Worker || !window.createImageBitmap) return Promise.reject(new Error('unsupported'));
    if (!this.loading[kind]) this.loading[kind] = new Promise((ok, no) => { this.asks[kind] = { ok, no }; this.open(); this.worker.postMessage({ type: 'load', kind }); });
    return this.loading[kind];
  }
  /* { vec: 숫자들, pts: 손마디 21곳(손이 없으면 null) } */
  async look(canvas, kind) {
    const bitmap = await createImageBitmap(canvas), id = ++this.n;
    return new Promise(ok => { this.wait.set(id, ok); this.worker.postMessage({ kind, bitmap, id }, [bitmap]); });
  }
}

const WEIGH = [0.6, 0.25, 0.15]; // 칸마다 가장 비슷한 예시 3장을 보고, 닮을수록 무겁게 침
const SHARP = 0.045; // 작을수록 답을 딱 잘라 말함

/* groups: [[{vec, ...}, ...], ...] → { p: [칸마다 0~1], best, near: 고른 칸에서 가장 비슷한 예시 }  */
export function guess(vec, groups) {
  const all = groups.flat();
  if (!vec || groups.filter(g => g.length).length < 2) return null;
  // 모든 예시에 똑같이 들어 있는 것(뒷배경, 얼굴)은 빼고 견줌. 칸마다 똑같은 무게로 평균을 냄
  const n = vec.length, mean = new Float32Array(n), used = groups.filter(g => g.length);
  for (const g of used) for (const e of g) for (let i = 0; i < n; i++) mean[i] += e.vec[i] / g.length / used.length;
  const shift = v => { const o = new Float32Array(n); let s = 0; for (let i = 0; i < n; i++) { o[i] = v[i] - mean[i]; s += o[i] * o[i]; } s = Math.sqrt(s) || 1; for (let i = 0; i < n; i++) o[i] /= s; return o; };
  const me = shift(vec);
  for (const e of all) { const o = shift(e.vec); let s = 0; for (let i = 0; i < n; i++) s += o[i] * me[i]; e.sim = s; }
  const ranked = groups.map(g => [...g].sort((a, b) => b.sim - a.sim).slice(0, WEIGH.length));
  const score = ranked.map(r => r.length ? r.reduce((s, e, i) => s + e.sim * WEIGH[i], 0) / r.reduce((s, e, i) => s + WEIGH[i], 0) : -Infinity);
  const top = Math.max(...score), raw = score.map(s => Math.exp((s - top) / SHARP)), sum = raw.reduce((a, b) => a + b, 0);
  const p = raw.map(v => v / sum), best = p.indexOf(Math.max(...p));
  return { p, best, near: ranked[best] };
}

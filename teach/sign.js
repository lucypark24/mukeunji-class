/* 수어: 움직이는 손동작을 배우고, 알아보고, 대화해요.
   동작 그림과 설명은 국립국어원 한국수어사전(sldict.korean.go.kr)에서 왔어요. no는 사전의 항목 번호.
   그림과 영상은 '저작자표시-비영리-변경금지'라서 자르거나 고치지 않고 그대로 보여 줘요(느리게 보기는 재생 빠르기만 바꿈). */
export const SIGNS = {
  '안녕하세요': { no: 3331, pics: 2, how: '오른손으로 왼팔을 쓸어내려요.\n두 주먹을 가슴 앞에서 아래로 내려요.' },
  '반갑습니다': { no: 12464, pics: 1, how: '두 손을 조금 구부려 가슴에 대요.\n위아래로 엇갈리게 두 번 움직여요.' },
  '감사합니다': { no: 2372, pics: 1, how: '왼손은 손등이 위로 가게 펴요.\n오른손을 세워 왼손 등에 두 번 대요.' },
  '좋아요': { no: 9078, pics: 1, how: '오른손 주먹을 쥐어요.\n엄지와 검지 쪽을 코에 대요.' },
  '괜찮아요': { no: 9466, pics: 1, how: '오른손 새끼손가락만 펴요.\n턱에 가볍게 두 번 대요.' },
  '미안합니다': { no: 9917, pics: 1, how: '엄지와 검지로 동그라미를 만들어 이마에 대요.\n손을 펴며 왼손 등에 내려놓아요.' },
};
export const pics = name => Array.from({ length: SIGNS[name].pics }, (_, i) => `assets/sign/${SIGNS[name].no}-${i + 1}.jpg`);
export const film = name => `assets/sign/${SIGNS[name].no}.mp4`;
export const page = name => `https://sldict.korean.go.kr/front/sign/signContentsView.do?origin_no=${SIGNS[name].no}`;

/* 대화. say: 묵은지의 말, sign: 묵은지가 하는 수어, ask: 내 차례에 할 일, ok: 알맞은 대답, pose: assets/mk 그림 */
export const CHAT = [
  { say: '안녕하세요!', sign: '안녕하세요', ask: '인사해 봐요', ok: ['안녕하세요'], pose: 'hello' },
  { say: '만나서 반갑습니다.', sign: '반갑습니다', ask: '나도 반갑다고 해 봐요', ok: ['반갑습니다'], pose: 'joy' },
  { say: '떡 하나 드세요.', ask: '고맙다고 해 봐요', ok: ['감사합니다'], pose: 'heart' },
  { say: '떡이 마음에 들어요?', ask: '좋다고 해 봐요', ok: ['좋아요', '괜찮아요'], pose: 'explain' },
  { say: '앗, 떡을 떨어뜨렸어요. 미안합니다.', sign: '미안합니다', ask: '괜찮다고 해 봐요', ok: ['괜찮아요'], pose: 'wow' },
  { say: '오늘 고마웠어요. 감사합니다!', sign: '감사합니다', ask: '나도 고맙다고 해 봐요', ok: ['감사합니다'], pose: 'thumb' },
];

/* ===== 동작 견주기 =====
   한 장면은 숫자 128개. 왼쪽 손과 오른쪽 손마다 [자리를 앎, 가로, 세로, 모양을 앎, 손가락 방향 60개]
   자리는 코에서 얼마나 떨어졌는지를 어깨 너비로 잰 값이라, 멀리 앉아도 가까이 앉아도 비슷해요. */
const N = 64, LOW = 1.75; // LOW보다 아래에 있는 손은 내린 손으로 침
export const isUp = (f, s) => f[s * N] > 0 && f[s * N + 2] < LOW;
export const anyUp = f => !!f && (isUp(f, 0) || isUp(f, 1));
export function moved(a, b) { let m = 0; for (const s of [0, 1]) if (isUp(a, s) && isUp(b, s)) m = Math.max(m, Math.hypot(a[s * N + 1] - b[s * N + 1], a[s * N + 2] - b[s * N + 2])); else if (isUp(a, s) !== isUp(b, s)) m = 1; return m; }
function gap(a, b) {
  let d = 0;
  for (const s of [0, 1]) {
    const o = s * N, ua = isUp(a, s), ub = isUp(b, s);
    if (ua && ub) d += Math.min(1, Math.hypot(a[o + 1] - b[o + 1], a[o + 2] - b[o + 2])); else if (ua !== ub) d += 0.6;
    if (ua && ub) { if (a[o + 3] && b[o + 3]) { let c = 0; for (let i = 4; i < N; i++) c += a[o + i] * b[o + i]; d += (1 - c / 20) * 0.5; } else if (a[o + 3] !== b[o + 3]) d += 0.12; }
  }
  return d;
}
/* 빠르기가 달라도 견줄 수 있게, 두 동작을 늘이고 줄여 맞춰 봄 */
export function far(A, B) {
  const n = A.length, m = B.length; let was = new Float64Array(m + 1).fill(Infinity); was[0] = 0;
  for (let i = 1; i <= n; i++) { const row = new Float64Array(m + 1).fill(Infinity); for (let j = 1; j <= m; j++) row[j] = gap(A[i - 1], B[j - 1]) + Math.min(was[j - 1], was[j], row[j - 1]); was = row; }
  return was[m] / Math.max(n, m);
}
const WEIGH = [0.6, 0.25, 0.15], SHARP = 0.035, STRANGE = 0.62; // STRANGE보다 멀면 배운 것과 많이 다름
/* brain.js의 guess와 같은 모양의 답: { p, best, near, strange } */
export function guessSign(seq, groups) {
  if (!seq || groups.filter(g => g.length).length < 2) return null;
  const ranked = groups.map(g => g.map(e => ({ e, d: far(seq, e.seq) })).sort((a, b) => a.d - b.d).slice(0, 3));
  const d = ranked.map(r => r.length ? r.reduce((s, x, i) => s + x.d * WEIGH[i], 0) / r.reduce((s, x, i) => s + WEIGH[i], 0) : Infinity);
  const low = Math.min(...d), raw = d.map(v => Math.exp((low - v) / SHARP)), sum = raw.reduce((a, b) => a + b, 0), p = raw.map(v => v / sum), best = d.indexOf(low);
  return { p, best, near: ranked[best].map(x => x.e), strange: low > STRANGE, d };
}

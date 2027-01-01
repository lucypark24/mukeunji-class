/* 고를 수 있는 것과 게임을 주소에 담는 방법. 여기에 한 줄 더하면 고르는 칸이 하나 늘어요 */
export const COLS = 16, ROWS = 9, MAXSTAGE = 3;
const D = '../delivery/assets/', B = '../basket/assets/', M = '../mygame/assets/', I = '../assets/icons/';

/* 지도 한 칸에 놓는 것. 번호는 주소에 그대로 담기니 바꾸지 말고 뒤에만 더하기(15까지) */
export const T = { empty: 0, wall: 1, item: 2, trap: 3, side: 4, updown: 5, chase: 6, heart: 7, start: 8, goal: 9, spring: 10 };
const CH = '.#o^mwc+PGs';
const rows = (...r) => r.join('').split('').map(c => CH.indexOf(c));

export const GAMES = {
  maze: {
    name: '미로 탐험', say: '길을 찾아 문까지 가요', acts: ['shoot', 'jump'],
    tools: [['wall', '벽'], ['item', '모을 것'], ['trap', '가시'], ['side', '옆으로 다니는 몬스터'], ['updown', '위아래 몬스터'], ['chase', '따라오는 몬스터'], ['heart', '하트'], ['start', '출발'], ['goal', '문']],
    first: rows('################', '#P..#...o..#..o#', '#.#.#.####.#.#.#', '#.#...#o.#...#.#', '#.###.#....###.#', '#o..#.##.#.#...#', '###.#....#...#.#', '#o....^..m.#.#G#', '################'),
    blank: rows('################', '#P.............#', '#..............#', '#..............#', '#..............#', '#..............#', '#..............#', '#.............G#', '################'),
  },
  jump: {
    name: '점프 모험', say: '발판을 뛰어넘어 문까지 가요', acts: ['jump', 'shoot'],
    tools: [['wall', '발판'], ['item', '모을 것'], ['trap', '가시'], ['spring', '용수철'], ['side', '걸어 다니는 몬스터'], ['updown', '위아래 몬스터'], ['chase', '따라오는 몬스터'], ['heart', '하트'], ['start', '출발'], ['goal', '문']],
    first: rows('................', '.............G..', '.....o.....#####', '................', '....###..##.....', '................', '.o####......o...', 'P.....^...m.....', '########.#######'),
    blank: rows('................', '................', '................', '................', '................', '................', '................', 'P..............G', '################'),
  },
  fly: {
    name: '하늘 날기', say: '날아오는 것을 피하고 쏴요', acts: ['shoot', 'shield'],
    tools: [['wall', '바위'], ['item', '모을 것'], ['trap', '가시 공'], ['side', '곧장 오는 몬스터'], ['updown', '출렁이는 몬스터'], ['chase', '따라오는 몬스터'], ['heart', '하트']],
    first: rows('................', '..o..m....oo....', '..........##..c.', '....##...w......', '....##o.........', '.o......m....oo.', '.........^..#...', '...m.......##..m', '......oo........'),
    blank: rows(...Array(9).fill('................')),
  },
};
export const ACTS = {
  none: { name: '안 씀', say: '이 버튼은 눌러도 아무 일이 없어요' },
  jump: { name: '점프', say: '폴짝 뛰어요' },
  shoot: { name: '쏘기', say: '불꽃을 쏴서 몬스터를 물리쳐요' },
  dash: { name: '빨리 가기', say: '누르고 있으면 빨라져요' },
  shield: { name: '방패', say: '2초 동안 다치지 않아요' },
  freeze: { name: '얼음', say: '몬스터가 3초 동안 멈춰요' },
};
export const canDo = (game, act) => !(game === 'fly' && act === 'jump');

export const HEROES = {
  mk: { name: '묵은지', run: M + 'mk-run.webp', up: M + 'mk-jump.webp', win: M + 'mk-yay.webp', hurt: M + 'mk-oh.webp' },
  dr: { name: '마우스도령', run: D + 'side.webp', win: D + 'happy.webp', hurt: D + 'puzzled.webp' },
  bear: { name: '흰둥이', run: B + 'bear-happy.webp', hurt: B + 'bear-sad.webp' },
};
/* floor: 미로 바닥 두 색, wall/top/line: 벽·발판 몸통과 윗면과 테두리 */
export const PLACES = {
  town: { name: '한옥 마을', sky: ['#8fd3f5', '#eaf8ff'], hill: '#a6dbb2', floor: ['#f3dfb4', '#eed6a4'], wall: '#b9733f', top: '#5dbb63', line: '#5b3317', deco: [D + 'house.webp', I + 'deco/pine.webp'] },
  snow: { name: '눈 내린 산', sky: ['#9cc3e6', '#f3f9ff'], hill: '#cfe1f1', floor: ['#eef6fd', '#e0edf8'], wall: '#7fa6c9', top: '#ffffff', line: '#35536f', deco: [I + 'deco/mountain-cloud.webp', I + 'deco/pine.webp'], snow: 1 },
  night: { name: '달밤', sky: ['#171b4c', '#54479a'], hill: '#332f74', floor: ['#3b3a72', '#353467'], wall: '#7a69c9', top: '#b7a6ff', line: '#15133a', deco: [I + 'deco/pine.webp', D + 'house.webp'], stars: 1 },
  sea: { name: '바닷속', sky: ['#36a9d8', '#0d5a96'], hill: '#1b76ac', floor: ['#4fb4d6', '#46a9cc'], wall: '#d97b5b', top: '#ffb59a', line: '#6b2a22', deco: [I + 'deco/lotus.webp'], bubbles: 1 },
};
export const MONSTERS = {
  wisp: { name: '도깨비불' }, // 코드로 그려요
  bomb: { name: '화난 폭탄', img: B + 'bomb.webp' },
  crane: { name: '두루미', img: I + 'deco/crane.webp', left: 1 },
  bear: { name: '화난 흰둥이', img: B + 'bear-mad.webp' },
};
export const ITEMS = {
  coin: { name: '엽전', img: D + 'tk-coin.webp' }, bag: { name: '복주머니', img: I + 'hanok/lucky-bag.webp' },
  berry: { name: '딸기', img: B + 'strawberry.webp' }, fish: { name: '붕어빵', img: B + 'goldfish.webp' },
};
export const SPEEDS = { 1: { name: '천천히' }, 2: { name: '보통' }, 3: { name: '빠르게' } };
export const HEARTS = { 1: { name: '1개' }, 3: { name: '3개' }, 5: { name: '5개' } };
export const RULES = { free: { name: '문은 늘 열려 있어요' }, all: { name: '다 모아야 문이 열려요' } };
export const STEERS = { stick: { name: '조이스틱' }, tilt: { name: '기울이기' } };
export const SETS = { game: GAMES, hero: HEROES, place: PLACES, foe: MONSTERS, item: ITEMS, speed: SPEEDS, hearts: HEARTS, rule: RULES, steer: STEERS };

export function fresh(game) {
  return { game, hero: 'mk', place: { maze: 'town', jump: 'snow', fly: 'night' }[game], foe: 'wisp', item: 'coin', speed: '1', hearts: '3', rule: game === 'maze' ? 'all' : 'free', steer: 'stick', btn: [...GAMES[game].acts, 'none', 'none'], maps: [[...GAMES[game].first]], name: '' };
}

/* 게임 ↔ 주소. 사진과 직접 넣은 그림은 담지 않아요 */
const b64 = s => btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
export function pack(g) {
  const acts = Object.keys(ACTS), map = m => { let s = ''; for (let i = 0; i < m.length; i += 2) s += String.fromCharCode(m[i] << 4 | m[i + 1]); return b64(s); };
  return [...Object.keys(SETS).map(k => k === 'hero' && g.hero === 'mine' ? 'mk' : g[k]), g.btn.map(a => acts.indexOf(a)).join(''), g.maps.map(map).join('!'), encodeURIComponent(g.name || '')].join('.');
}
export function unpack(text) {
  try {
    const p = text.replace(/^#/, '').split('.'), keys = Object.keys(SETS), acts = Object.keys(ACTS); if (p.length < keys.length + 2 || !Object.hasOwn(GAMES, p[0])) return null;
    const g = fresh(p[0]); keys.forEach((k, i) => { if (Object.hasOwn(SETS[k], p[i])) g[k] = p[i]; });
    g.btn = [0, 1, 2, 3].map(i => { const a = acts[p[keys.length][i]] || 'none'; return canDo(g.game, a) ? a : 'none'; });
    const ok = new Set([0, ...GAMES[g.game].tools.map(t => T[t[0]])]);
    const maps = p[keys.length + 1].split('!').slice(0, MAXSTAGE).map(s => { const m = [...atob(s.replace(/-/g, '+').replace(/_/g, '/'))].flatMap(c => [c.charCodeAt(0) >> 4, c.charCodeAt(0) & 15]); return m.length === COLS * ROWS ? tidy(m.map(v => ok.has(v) ? v : 0)) : null; });
    if (!maps.length || maps.includes(null)) return null; g.maps = maps; g.name = decodeURIComponent(p.slice(keys.length + 2).join('.')).slice(0, 20); return g;
  } catch (e) { return null; }
}
/* 출발과 문은 하나씩만 */
function tidy(m) { for (const t of [T.start, T.goal]) { const at = m.indexOf(t); m.forEach((v, i) => { if (v === t && i !== at) m[i] = 0; }); } return m; }

/* 만들다 빠뜨린 것 찾기. tool은 바로 골라 줄 도구 */
export function check(g, n) {
  const m = g.maps[n], has = t => m.includes(t);
  if (g.game === 'fly') return m.some(v => v) ? null : { stop: 1, text: '빈 하늘이에요. 몬스터나 모을 것을 놓아 주세요.', tool: 'side' };
  if (!has(T.start)) return { stop: 1, text: '출발 자리가 없어요. 지도에 놓아 주세요.', tool: 'start' };
  if (!has(T.goal)) return { stop: 1, text: '도착할 문이 없어요. 지도에 놓아 주세요.', tool: 'goal' };
  if (g.game === 'maze') {
    const far = spread(m, m.indexOf(T.start));
    if (far[m.indexOf(T.goal)] < 0) return { text: '벽에 막혀서 문까지 갈 수 없어요.', tool: null };
    if (g.rule === 'all' && m.some((v, i) => v === T.item && far[i] < 0)) return { text: '벽에 막혀서 못 가져오는 것이 있어요.', tool: null };
  }
  return null;
}
/* 한 칸씩 퍼져 나가며 거리 재기(벽은 못 지나감) */
export function spread(m, from) {
  const d = new Array(m.length).fill(-1), q = [from]; d[from] = 0;
  for (let k = 0; k < q.length; k++) { const i = q[k], c = i % COLS; for (const [j, ok] of [[i - 1, c > 0], [i + 1, c < COLS - 1], [i - COLS, i >= COLS], [i + COLS, i + COLS < m.length]]) if (ok && d[j] < 0 && m[j] !== T.wall) { d[j] = d[i] + 1; q.push(j); } }
  return d;
}

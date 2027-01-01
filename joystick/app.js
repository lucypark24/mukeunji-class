/* 조이스틱 게임 공장: 고르기 → 지도 그리고 버튼 정하기 → 조이스틱으로 해 보기 */
import { sound } from '../basket/sound.js';
import { COLS, ROWS, MAXSTAGE, T, GAMES, ACTS, HEROES, PLACES, MONSTERS, ITEMS, SPEEDS, HEARTS, RULES, STEERS, canDo, fresh, pack, unpack, check } from './parts.js';
import { Play, Painter, picture, W, H } from './game.js';
import { input, PARTS } from './input.js';
import { makeVibe, list as vibes, remove } from './vibe.js';

const $ = id => document.getElementById(id);
const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; if (tag === 'button') e.type = 'button'; return e; };
const pic = src => { const i = el('img'); i.src = src; i.alt = ''; return i; };
const eul = w => w + ((w.charCodeAt(w.length - 1) - 0xac00) % 28 ? '을' : '를');
const clock = s => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;
for (const set of [HEROES, MONSTERS, ITEMS]) for (const v of Object.values(set)) for (const k of ['run', 'up', 'hurt', 'img']) if (v[k]) picture(v[k]);

let g = null, id = null, at = 'home', n = 0, tab = 'map', tool = 'wall', cap = 0, past = [], mine = null, mineImg = null, gift = false;
const setMine = url => { mine = url; mineImg = new Image(); mineImg.src = url; };
try { const h = JSON.parse(sessionStorage.getItem('mk-game-hero') || 'null'); if (h && /^data:image\//.test(h.img)) setMine(h.img); } catch (e) {} // 게임 캐릭터 공작소에서 만든 주인공

/* ================= 조종판 그림 ================= */
function board(box, live) {
  const s = el('div', 'stick'), arrows = ['up', 'down', 'left', 'right'].map(p => el('i', p)); s.append(...arrows, el('b'));
  const caps = el('div', 'caps'), list = [0, 1, 2, 3].map(i => { const c = el(live ? 'button' : 'div', 'cap'); c.dataset.i = i; c.append(el('b', '', i + 1), el('span')); return c; }); caps.append(...list); box.replaceChildren(s, caps);
  return { s, arrows, list, label(fn) { list.forEach((c, i) => { const [text, off] = fn(i); c.lastChild.textContent = text; c.classList.toggle('none', !!off); }); }, show(now) { arrows.forEach((a, i) => a.classList.toggle('on', now[PARTS[i]])); s.style.setProperty('--x', now.right - now.left); s.style.setProperty('--y', now.down - now.up); list.forEach((c, i) => c.classList.toggle('on', now['b' + i])); } };
}
const heroDeck = board($('heroDeck')), deck = board($('deck'), true), test = board($('testDeck')), touch = board($('touch'));
deck.list.forEach((c, i) => { c.onclick = () => { tab = 'btn'; cap = i; drawPanel(); }; });
/* 화면을 손으로 눌러서도 조종해요 */
function handy(d) {
  const s = d.s, slide = e => { const r = s.getBoundingClientRect(), x = (e.clientX - r.left) / r.width - 0.5, y = (e.clientY - r.top) / r.height - 0.5, far = Math.hypot(x, y) > 0.14, a = Math.abs(x), b = Math.abs(y); input.hold('left', far && x < 0 && a > b * 0.45); input.hold('right', far && x > 0 && a > b * 0.45); input.hold('up', far && y < 0 && b > a * 0.45); input.hold('down', far && y > 0 && b > a * 0.45); };
  d.list.forEach((c, i) => { c.onpointerdown = e => { e.preventDefault(); c.setPointerCapture(e.pointerId); input.hold('b' + i, true); }; c.onpointerup = c.onpointercancel = () => input.hold('b' + i, false); });
  s.onpointerdown = e => { e.preventDefault(); s.setPointerCapture(e.pointerId); slide(e); }; s.onpointermove = e => { if (s.hasPointerCapture(e.pointerId)) slide(e); }; s.onpointerup = s.onpointercancel = () => PARTS.slice(0, 4).forEach(p => input.hold(p, false));
}
handy(touch);

/* ================= 저장: 이 컴퓨터에만 ================= */
const KEY = 'mkjJoyGames';
const load = () => { try { const a = JSON.parse(localStorage.getItem(KEY) || '[]'); return Array.isArray(a) ? a.filter(o => o && unpack(String(o.code))) : []; } catch (e) { return []; } };
const store = a => { try { localStorage.setItem(KEY, JSON.stringify(a.slice(0, 30))); } catch (e) {} };
let later = 0;
function save() { clearTimeout(later); later = 0; if (!g || at === 'home') return; if (!id) id = Date.now().toString(36); store([{ id, code: pack(g) }, ...load().filter(o => o.id !== id)]); }
const changed = () => { gift = false; clearTimeout(later); later = setTimeout(save, 400); };
addEventListener('pagehide', () => { if (later) save(); });

/* ================= 첫 화면 ================= */
function go(to) { if (later) save(); if (at === 'vibe') vibe.close(); at = to; document.body.dataset.at = to === 'play' ? 'edit' : to; $('play').hidden = to !== 'play'; input.clear(); scrollTo(0, 0); if (to === 'home') drawMine(); if (to === 'edit') { $('name').value = g.name; drawStages(); drawPanel(); } }
function open(game, key) { g = game; id = key || null; n = 0; past = []; tab = 'map'; cap = 0; tool = GAMES[g.game].tools[0][0]; cur = null; go('edit'); }
const shows = Object.entries(GAMES).map(([k, v]) => { const b = el('button', 'kind'), c = el('canvas'), s = el('span'); s.append(el('b', '', v.name), v.say); b.append(c, s); b.onclick = () => open(fresh(k)); $('kinds').append(b); const game = fresh(k); return { game, paint: new Painter(c) }; });
function line(name, kind, go, del) {
  const li = el('li'), b = el('button', 'open', name || '이름 없는 게임'), d = el('button', 'del', '지우기'); b.append(el('small', '', kind)); b.onclick = go; li.append(b, d);
  d.onclick = () => { if (!d.classList.contains('sure')) { d.classList.add('sure'); d.textContent = '정말 지우기'; return; } del(); drawMine(); }; return li;
}
function drawMine() {
  const a = load(), c = vibes(); $('mineBox').hidden = !a.length && !c.length;
  $('mine').replaceChildren(...a.map(o => { const game = unpack(o.code); return line(game.name, `${GAMES[game.game].name}, ${game.maps.length}판`, () => open(game, o.id), () => store(load().filter(q => q.id !== o.id))); }), ...c.map(o => line(o.name, '바이브코딩', () => toVibe(o), () => remove(o.id))));
}
$('back').onclick = () => { if (location.hash) history.replaceState(null, '', location.pathname); go('home'); };

/* ================= 지도 그리기 ================= */
const paint = new Painter($('map')); let cur = null, drag = null;
const keep = () => { past.push(JSON.stringify(g.maps)); if (past.length > 60) past.shift(); };
function put(i, what) {
  const m = g.maps[n], t = T[what]; if (m[i] === t) return false;
  if (t === T.start || t === T.goal) { const o = m.indexOf(t); if (o >= 0) m[o] = 0; } m[i] = t; return true;
}
const cellAt = e => { const r = $('map').getBoundingClientRect(), c = Math.floor((e.clientX - r.left) / r.width * COLS), q = Math.floor((e.clientY - r.top) / r.height * ROWS); return c >= 0 && c < COLS && q >= 0 && q < ROWS ? q * COLS + c : -1; };
$('map').onpointerdown = e => { if (e.button) return; const i = cellAt(e); if (i < 0) return; $('map').setPointerCapture(e.pointerId); cur = null; keep(); drag = g.maps[n][i] === T[tool] ? 'empty' : tool; put(i, drag); changed(); tip(); }; // 같은 것을 다시 누르면 지워져요
$('map').onpointermove = e => { if (!drag || drag === 'start' || drag === 'goal') { if (!drag) return; } const i = cellAt(e); if (i >= 0 && put(i, drag)) { changed(); tip(); } };
$('map').onpointerup = $('map').onpointercancel = () => { drag = null; };
function undo() { const p = past.pop(); if (!p) return; g.maps = JSON.parse(p); n = Math.min(n, g.maps.length - 1); changed(); drawStages(); drawPanel(); }
/* 조이스틱으로 지도 그리기: 스틱으로 칸을 옮기고, 1번은 놓기, 2번은 다음 그림 */
let hold = 0;
function joyEdit({ now, hit }, dt) {
  const dir = ['up', 'down', 'left', 'right'].find(p => now[p]); hold = dir ? hold + dt : 0; const move = ['up', 'down', 'left', 'right'].find(p => hit[p]) || (hold > 0.35 && dir);
  if (move) { if (hold > 0.35) hold -= 0.11; if (!cur) cur = { c: 7, r: 4 }; else { cur.c = Math.min(COLS - 1, Math.max(0, cur.c + (move === 'right') - (move === 'left'))); cur.r = Math.min(ROWS - 1, Math.max(0, cur.r + (move === 'down') - (move === 'up'))); } tip(); }
  if (hit.b0 && cur) { const i = cur.r * COLS + cur.c; keep(); put(i, g.maps[n][i] === T[tool] ? 'empty' : tool); changed(); tip(); sound.init(); sound.tick(); }
  if (hit.b1) { const a = [...GAMES[g.game].tools.map(t => t[0]), 'empty']; tool = a[(a.indexOf(tool) + 1) % a.length]; tab = 'map'; cur ||= { c: 7, r: 4 }; drawPanel(); }
}
function tip() {
  const bad = check(g, n), name = (GAMES[g.game].tools.find(t => t[0] === tool) || ['', '지우개'])[1]; $('tip').classList.toggle('warn', !!bad);
  $('tip').textContent = bad ? bad.text : cur ? `1번 버튼으로 놓고, 2번 버튼으로 바꿔요. 지금은 ${name}` : g.game === 'fly' ? '오른쪽에서 이 지도가 통째로 날아와요.' : '칸을 누르면 놓이고, 한 번 더 누르면 지워져요.';
}
function drawStages() {
  const list = g.maps.map((_, i) => { const b = el('button', '', `${i + 1}판`); b.setAttribute('aria-pressed', i === n); b.onclick = () => { n = i; drawStages(); tip(); }; return b; });
  if (g.maps.length < MAXSTAGE) { const b = el('button', 'more', '판 더하기'); b.onclick = () => { keep(); g.maps.push([...GAMES[g.game].blank]); n = g.maps.length - 1; changed(); drawStages(); tip(); }; list.push(b); }
  if (g.maps.length > 1) { const b = el('button', 'more push', `${n + 1}판 빼기`); b.onclick = () => { keep(); g.maps.splice(n, 1); n = Math.min(n, g.maps.length - 1); changed(); drawStages(); tip(); }; list.push(b); }
  $('stages').replaceChildren(...list); $('one').hidden = g.maps.length < 2;
}

/* ================= 오른쪽 판 ================= */
const TABS = { map: '지도', look: '꾸미기', btn: '버튼' }; let icons = [];
const icon = draw => { const c = el('canvas'); c.width = c.height = 128; const p = new Painter(c); icons.push(() => { p.c.setTransform(1, 0, 0, 1, 0, 0); p.c.clearRect(0, 0, 128, 128); p.c.setTransform(1.7, 0, 0, 1.7, 64, 64); p.c.lineJoin = p.c.lineCap = 'round'; draw(p); }); return c; };
function drawPanel() {
  icons = []; $('tabs').replaceChildren(...Object.entries(TABS).map(([k, v]) => { const b = el('button', '', v); b.setAttribute('aria-pressed', k === tab); b.onclick = () => { tab = k; drawPanel(); }; return b; }));
  $('body').replaceChildren(...{ map: mapTab, look: lookTab, btn: btnTab }[tab]()); icons.forEach(f => f()); deck.label(i => [ACTS[g.btn[i]].name, g.btn[i] === 'none']); tip();
}
setInterval(() => { if (at === 'edit') icons.forEach(f => f()); }, 500); // 그림 파일이 늦게 와도 채워지게
function mapTab() {
  const box = el('div', 'tools'), row = el('div', 'row');
  for (const [k, name] of [...GAMES[g.game].tools, ['empty', '지우개']]) {
    const b = el('button', 'tool'); b.setAttribute('aria-pressed', k === tool);
    b.append(k === 'empty' ? icon(p => { const c = p.c; c.rotate(-0.5); c.fillStyle = '#fff'; c.strokeStyle = '#1d1216'; c.lineWidth = 3.5; c.beginPath(); c.roundRect(-25, -14, 50, 28, 6); c.fill(); c.fillStyle = '#ff8fa3'; c.beginPath(); c.roundRect(-25, -14, 22, 28, 6); c.fill(); c.beginPath(); c.roundRect(-25, -14, 50, 28, 6); c.stroke(); }) : icon(p => p.thing(g, { t: T[k], x: 0, y: 0, d: -1, seed: 0 }, 0, { mine: mineImg, way: g.game === 'fly' ? 'fly' : 'map' })), el('span', '', name));
    b.onclick = () => { tool = k; drawPanel(); }; box.append(b);
  }
  const u = el('button', 'line', '되돌리기'), c = el('button', 'line', '지도 비우기'), s = el('button', 'line', '예시 지도'); u.onclick = undo;
  c.onclick = () => { keep(); g.maps[n] = [...GAMES[g.game].blank]; changed(); tip(); }; s.onclick = () => { keep(); g.maps[n] = [...GAMES[g.game].first]; changed(); tip(); }; row.append(u, c, s); return [box, row];
}
function group(title, key, set, face) {
  const d = el('div', 'grp'), o = el('div', 'opts'); d.append(el('h3', '', title), o);
  for (const [k, v] of Object.entries(set)) { const b = el('button', 'opt'); b.setAttribute('aria-pressed', g[key] === k); if (face) b.append(face(v, k)); b.append(el('span', '', v.name)); b.onclick = () => { g[key] = k; changed(); drawPanel(); }; o.append(b); } return d;
}
function lookTab() {
  const hero = group('주인공', 'hero', HEROES, v => pic(v.run)), b = el('button', 'opt'); b.setAttribute('aria-pressed', g.hero === 'mine'); if (mine) b.append(pic(mine)); b.append(el('span', '', mine ? '내 그림' : '내 그림 넣기')); b.onclick = () => { if (mine && g.hero !== 'mine') { g.hero = 'mine'; changed(); drawPanel(); } else $('file').click(); }; hero.lastChild.append(b);
  const list = [hero, group('장소', 'place', PLACES, v => { const s = el('i'); s.style.background = g.game === 'maze' ? `linear-gradient(90deg,${v.wall} 34%,${v.floor[0]} 34%)` : `linear-gradient(${v.sky[0]},${v.sky[1]} 62%,${v.top} 62% 74%,${v.wall} 74%)`; return s; }),
    group('몬스터', 'foe', MONSTERS, (v, k) => v.img ? pic(v.img) : icon(p => p.foe({ foe: k }, { t: T.side, x: 0, y: 0, d: -1 }, 0))), group('모을 것', 'item', ITEMS, v => pic(v.img)), group('빠르기', 'speed', SPEEDS), group('하트', 'hearts', HEARTS)];
  if (g.game !== 'fly') list.push(group('문', 'rule', RULES)); return list;
}
function btnTab() {
  const row = el('div', 'btnpick'), acts = el('div', 'acts');
  for (let i = 0; i < 4; i++) { const b = el('button', 'cap'); b.dataset.i = i; b.setAttribute('aria-pressed', i === cap); b.append(el('b', '', i + 1), el('span', '', ACTS[g.btn[i]].name)); b.onclick = () => { cap = i; drawPanel(); }; row.append(b); }
  for (const [k, v] of Object.entries(ACTS).sort((a, b) => (a[0] === 'none') - (b[0] === 'none'))) { if (!canDo(g.game, k)) continue; const b = el('button', 'opt'); b.setAttribute('aria-pressed', g.btn[cap] === k); b.append(el('b', '', v.name), el('span', '', k === 'jump' && g.game === 'maze' ? '몬스터와 가시를 뛰어넘어요' : v.say)); b.onclick = () => { g.btn[cap] = k; changed(); drawPanel(); }; acts.append(b); }
  const list = [el('h3', 'sr', '버튼이 할 일'), row, acts, group('움직이는 방법', 'steer', STEERS)];
  const note = g.steer === 'tilt' ? '보드의 작은 버튼을 눌러 파란 불을 켜고 기울이면, 주인공이 노란 동그라미를 따라가요. 마우스로도 돼요.' : g.game === 'jump' && !g.btn.includes('jump') ? '점프 버튼이 없으면 스틱을 위로 밀어서 뛰어요.' : ''; if (note) list.push(el('p', 'small', note));
  const c = el('button', 'line', '조이스틱 확인하기'); c.onclick = openCheck; c.style.marginTop = '4px'; list.push(c); return list;
}
$('file').onchange = async () => {
  const f = $('file').files[0]; $('file').value = ''; if (!f) return; const i = new Image(), u = URL.createObjectURL(f); i.src = u; try { await i.decode(); } catch (e) { URL.revokeObjectURL(u); return; }
  const c = el('canvas'), k = Math.min(1, 480 / Math.max(i.naturalWidth, i.naturalHeight)); c.width = i.naturalWidth * k; c.height = i.naturalHeight * k; c.getContext('2d').drawImage(i, 0, 0, c.width, c.height); URL.revokeObjectURL(u); setMine(c.toDataURL('image/png')); g.hero = 'mine'; changed(); drawPanel();
};
$('name').oninput = () => { g.name = $('name').value.trim(); changed(); };
const mute = () => { $('snd').textContent = sound.muted ? '소리 켜기' : '소리 끄기'; }; $('snd').onclick = () => { sound.init(); sound.toggle(); mute(); }; mute();

/* ================= 게임하기 ================= */
const view = new Painter($('view')); let p = null, only = false, wait = 0, aim = null, paused = false, shown = '';
const noise = { get: k => sound.get(k % 8), hurt: () => sound.miss(), beat: () => sound.step(4), shoot: () => sound.tick(), jump: () => sound.step(0), shield: () => sound.gold(), heart: () => sound.gold(), open: () => sound.round(), end: s => { sound.music(false); s === 'lose' ? sound.lose() : s === 'win' ? sound.win() : sound.round(); over(); } };
const begin = () => { p = new Play(only ? { ...g, maps: [g.maps[n]] } : g, mineImg, (k, v) => noise[k](v)); };
function start(one) {
  only = one; for (const i of one ? [n] : g.maps.keys()) { const bad = check(g, i); if (bad && bad.stop) { n = i; if (bad.tool) tool = bad.tool; tab = 'map'; go('edit'); return; } }
  sound.init(); begin(); p.state = 'ready'; paused = false; aim = null; go('play'); $('play').classList.toggle('tilt', g.steer === 'tilt'); $('keys').replaceChildren(...g.btn.flatMap((a, i) => { if (a === 'none') return []; const d = el('span', 'cap'); d.dataset.i = i; d.append(el('b', '', i + 1), el('span', '', ACTS[a].name)); return [d]; })); touch.label(i => [ACTS[g.btn[i]].name, g.btn[i] === 'none']); shown = ''; over();
  if ($('play').requestFullscreen) $('play').requestFullscreen().catch(() => {});
}
$('start').onclick = () => start(false); $('one').onclick = () => start(true);
function leave() { sound.music(false); p = null; if (document.fullscreenElement) document.exitFullscreen().catch(() => {}); if (gift) $('name').value = g.name; go('edit'); }
$('overBack').onclick = leave;
/* 가운데에 뜨는 판 */
function over() {
  wait = performance.now(); const s = paused ? 'pause' : p.state, run = s === 'run', hero = g.hero === 'mine' && mine ? { run: mine } : HEROES[g.hero] || HEROES.mk; $('over').hidden = run; $('play').classList.toggle('run', run); if (run) return;
  const rule = g.game === 'fly' ? '끝까지 날아가면 이겨요.' : g.rule === 'all' ? `${eul(ITEMS[g.item].name)} 모두 모으면 문이 열려요.` : '문까지 가면 이겨요.';
  const said = { ready: [g.name || GAMES[g.game].name, rule, '시작'], pause: ['잠깐 쉬어요', rule, '이어서 하기'], clear: [`${p.stage + 1}판 통과!`, `${ITEMS[g.item].name} ${p.got}개, ${clock(p.time)}`, '다음 판'], win: ['해냈어요!', `${ITEMS[g.item].name} ${p.got}개, ${clock(p.time)}, 남은 하트 ${p.hearts}개`, '한 번 더'], lose: ['아쉬워요!', '다시 해 보거나 게임을 더 쉽게 고쳐 봐요.', '한 번 더'] }[s];
  $('overI').src = s === 'lose' ? hero.hurt || hero.run : s === 'ready' || s === 'pause' ? hero.run : hero.win || hero.run; $('overT').textContent = said[0]; $('overP').textContent = said[1] + (matchMedia('(pointer:coarse)').matches ? '' : '\n1번이나 2번 버튼을 눌러도 돼요.'); $('overGo').textContent = said[2];
}
function advance() {
  if (!p) return; sound.init(); if (paused) paused = false; else if (p.state === 'clear') p.next(); else if (p.state === 'ready') p.state = 'run'; else if (p.state !== 'run') begin(); aim = null; if (document.activeElement) document.activeElement.blur(); sound.music(true); over();
}
$('overGo').onclick = advance;
function pause() { if (!p || p.state !== 'run' || paused) return; paused = true; sound.music(false); over(); }
$('stop').onclick = pause;
document.addEventListener('fullscreenchange', () => { if (!document.fullscreenElement) pause(); }); document.addEventListener('visibilitychange', () => { if (document.hidden) pause(); });
addEventListener('keydown', e => { if (e.key !== 'Escape' || at !== 'play' || document.fullscreenElement) return; if (p.state === 'run' && !paused) pause(); else if (performance.now() - wait > 400) leave(); });
addEventListener('pointermove', e => { if (at === 'play' && g.steer === 'tilt') { const r = $('view').getBoundingClientRect(); aim = { x: Math.min(W, Math.max(0, (e.clientX - r.left) / r.width * W)), y: Math.min(H, Math.max(0, (e.clientY - r.top) / r.height * H)) }; } if ($('check').open) { const r = $('test').getBoundingClientRect(); $('dot').style.display = 'block'; $('dot').style.transform = `translate(${Math.min(r.width, Math.max(0, e.clientX - r.left))}px,${Math.min(r.height, Math.max(0, e.clientY - r.top))}px)`; } });
const HEART = c => `<svg viewBox="0 0 28 26" aria-hidden="true"><path d="M14 24C4 17 2 12 2 8a6 6 0 0 1 12-2 6 6 0 0 1 12 2c0 4-2 9-12 16z" fill="${c}"/></svg>`;
function hud() {
  const key = [p.hearts, p.got, p.stage].join(); if (key !== shown) { shown = key; $('hearts').innerHTML = Array.from({ length: Math.max(+g.hearts, p.hearts) }, (_, i) => HEART(i < p.hearts ? '#ff4b5c' : '#57434a')).join(''); $('hearts').setAttribute('aria-label', `남은 하트 ${p.hearts}개`); $('got').replaceChildren(pic(ITEMS[g.item].img), g.rule === 'all' && g.game !== 'fly' ? (p.left ? `${p.left}개 남음` : '문이 열렸어요') : String(p.got)); $('where').textContent = p.g.maps.length > 1 ? `${p.stage + 1} / ${p.g.maps.length}판` : ''; }
  $('time').textContent = clock(p.time); for (const c of $('keys').children) c.classList.toggle('wait', ['shield', 'freeze'].includes(g.btn[c.dataset.i]) && !p.ready(g.btn[c.dataset.i]));
}

/* ================= 조이스틱 확인하고 맞추기 ================= */
const ASK = { up: '스틱을 위로 밀어요', down: '스틱을 아래로 밀어요', left: '스틱을 왼쪽으로 밀어요', right: '스틱을 오른쪽으로 밀어요', b0: '1번 버튼을 눌러요', b1: '2번 버튼을 눌러요', b2: '3번 버튼을 눌러요', b3: '4번 버튼을 눌러요' };
let ask = -1, got = {}; test.label(i => [['스페이스', '엔터', '마우스 왼쪽', '마우스 오른쪽'][i]]);
function drawCheck(msg) {
  const on = ask >= 0; $('checkP').textContent = on ? `${msg ? msg + ' ' : ''}${ASK[PARTS[ask]]}` : msg || 'USB를 꽂고 스틱과 버튼을 눌러 봐요. 그림이 똑같이 움직이면 준비 끝!'; $('checkS').hidden = on; $('match').textContent = on ? '그만하기' : '다르게 눌리면 하나씩 맞추기'; $('skip').hidden = !on; $('reset').hidden = on || !input.custom; $('checkOk').hidden = on;
  [...test.arrows.map((_, i) => ask === i), ...test.list.map((_, i) => ask === i + 4)].forEach((y, i) => { if (i >= 4) test.list[i - 4].firstChild.classList.toggle('ask', y); }); test.s.classList.toggle('ask', on && ask < 4); test.list.forEach(c => c.classList.toggle('none', false)); $('testDeck').classList.toggle('plain', input.custom);
  test.label(i => [input.custom || on ? '' : ['스페이스', '엔터', '마우스 왼쪽', '마우스 오른쪽'][i]]);
}
function openCheck() { ask = -1; drawCheck(); $('dot').style.display = 'none'; $('check').showModal(); $('checkOk').blur(); if (document.activeElement) document.activeElement.blur(); }
function step() { ask++; if (ask >= PARTS.length) { ask = -1; input.grab(null); input.save(got); drawCheck('다 맞췄어요! 눌러서 확인해 봐요.'); return; } drawCheck(); }
function take(c) { const same = Object.keys(got).find(k => got[k] === c); if (same) { drawCheck('앞에서 누른 것과 같아요. 다시'); return; } got[PARTS[ask]] = c; sound.init(); sound.tick(); step(); }
$('match').onclick = () => { if (ask >= 0) { ask = -1; input.grab(null); drawCheck(); return; } got = {}; ask = -1; input.grab(take); step(); };
$('skip').onclick = step; $('reset').onclick = () => { input.save({}); drawCheck(); };
$('checkOk').onclick = () => $('check').close(); $('check').onclose = () => { ask = -1; input.grab(null); input.clear(); }; $('toCheck').onclick = openCheck;

/* ================= 친구에게 보내기 ================= */
const link = () => location.origin + location.pathname + '#' + pack(g);
$('share').onclick = () => { for (const i of g.maps.keys()) { const bad = check(g, i); if (bad && bad.stop) { n = i; if (bad.tool) tool = bad.tool; tab = 'map'; drawStages(); drawPanel(); return; } } const q = qrcode(0, 'L'); q.addData(link()); q.make(); $('qr').innerHTML = q.createSvgTag({ cellSize: 6, margin: 2, scalable: true }); $('mineNote').hidden = g.hero !== 'mine'; $('copy').textContent = '주소 복사하기'; $('sheet').showModal(); };
$('copy').onclick = async () => { try { await navigator.clipboard.writeText(link()); $('copy').textContent = '복사했어요'; } catch (e) { $('copy').textContent = '복사하지 못했어요'; } };
function arrive() { const game = unpack(location.hash); if (!game) return false; open(game); gift = true; start(false); return true; } // 친구가 보낸 게임은 바로 시작 화면으로
addEventListener('hashchange', arrive);

/* ================= 입력을 누가 쓸지, 화면 돌리기 ================= */
const vibe = makeVibe({ $, el, pic, board, openCheck }); handy(vibe.deck);
const toVibe = o => { go('vibe'); vibe.open(o); }; $('toVibe').onclick = () => toVibe(); $('vBack').onclick = () => go('home');
const typing = () => { const a = document.activeElement; return a && a !== document.body && a.matches('input,textarea,summary:focus-visible,button:focus-visible,a:focus-visible'); };
input.wants.keys = () => $('check').open || (!$('sheet').open && (at === 'play' ? (p && p.state === 'run' && !paused) || !typing() : (at === 'edit' || at === 'vibe') && !typing()));
input.wants.mouse = e => $('check').open ? !e.target.closest('button') : at === 'play' && p && p.state === 'run' && !paused && !e.target.closest('button');
addEventListener('click', e => { if (e.detail && e.target.closest('button')) e.target.closest('button').blur(); }); // 마우스로 누른 단추에 조이스틱 엔터가 또 걸리지 않게
let last = performance.now();
function frame(t) {
  requestAnimationFrame(frame); const dt = Math.min(0.05, (t - last) / 1000); last = t; const now = input.poll(), s = t / 1000;
  if ($('check').open) { test.show(now.now); return; }
  if (at === 'home') { heroDeck.show(now.now); for (const v of shows) { const m = v.game.maps[0]; v.paint.edit(v.game, m, s, null, null); } return; }
  if (at === 'edit') { deck.show(now.now); if (!$('sheet').open && !typing()) joyEdit(now, dt); paint.edit(g, g.maps[n], s, cur, mineImg); return; }
  if (at === 'vibe') { vibe.tick(now.now); return; }
  touch.show(now.now); if (!p) return;
  if (!paused && p.state === 'run') { const btn = (set, name) => g.btn.some((a, i) => a === name && set['b' + i]), q = now.now; p.tick(dt, { x: q.right - q.left, y: q.down - q.up, up: now.hit.up, act: a => btn(q, a), hit: a => btn(now.hit, a), aim: g.steer === 'tilt' && !(q.left || q.right || q.up || q.down) && aim }); for (const c of $('keys').children) c.classList.toggle('on', q['b' + c.dataset.i]); }
  else { p.clock += dt; if ((now.hit.b0 || now.hit.b1) && performance.now() - wait > 700 && !typing()) { advance(); return; } }
  if (p) { hud(); view.play(p, g.steer === 'tilt' ? aim : null); }
}
if (!arrive()) go('home'); requestAnimationFrame(frame);
window.__joy = { get p() { return p; }, get g() { return g; } }; // 점검할 때 들여다보는 창

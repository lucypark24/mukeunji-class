/* 움직여라! 내 게임: 1 게임 고르기 → 2 AI에게 내 동작 가르치기 → 3 내 동작으로 게임하기 */
import { Eye, guess } from '../teach/brain.js';
import { sound } from '../basket/sound.js';
import { Game, GAMES, HEROES, PLACES, FOES, ITEMS, SPEEDS, FIRST, HEARTS } from './game.js';

const $ = id => document.getElementById(id);
const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; if (tag === 'button') e.type = 'button'; return e; };
const pic = src => { const i = el('img'); i.src = src; i.alt = ''; return i; };
const sleep = ms => new Promise(r => setTimeout(r, ms));
const batchim = w => { const c = w.charCodeAt(w.length - 1) - 0xac00; return c >= 0 && c < 11172 && c % 28 > 0; };
const eul = w => w + (batchim(w) ? '을' : '를');

const SHOTS = 8, GAP = 1000,  // 동작 하나에 찍는 장수, 한 장마다 쉬는 시간(1000 = 1초)
  SURE = 0.6, HOLD = 1300;    // 이만큼 확실할 때만 움직여요, 동작을 이만큼 하고 있으면 게임이 시작돼요
const KEYS = ['z', 'a', 'b']; // 가만히, 동작 둘
/* AI가 볼 것. idea: 동작이 떠오르지 않을 때 보여 줄 예 */
const KINDS = {
  body: { name: '몸 동작', say: '한 걸음 떨어져서', lost: '몸이 안 보여요', idea: { run: ['편하게 서 있기', '두 손 번쩍 들기', '몸을 낮추기'], fly: ['편하게 서 있기', '두 손 번쩍 들기', '두 팔을 옆으로 벌리기'], catch: ['편하게 서 있기', '왼손만 들기', '오른손만 들기'] } },
  hand: { name: '손 모양', say: '자리에 앉아서', lost: '손이 안 보여요', idea: { run: ['손을 내리고 있기', '손바닥 펴기', '주먹 쥐기'], fly: ['손을 내리고 있기', '손가락으로 위 가리키기', '손가락으로 아래 가리키기'], catch: ['손을 내리고 있기', '손가락으로 왼쪽 가리키기', '손가락으로 오른쪽 가리키기'] } },
  picture: { name: '소품', say: '인형, 필통, 모자로', lost: '', idea: { run: ['아무것도 안 들기', '필통 들기', '책 들기'], fly: ['아무것도 안 들기', '필통 들기', '책 들기'], catch: ['아무것도 안 들기', '필통 들기', '책 들기'] } },
};

let set = { ...FIRST }, mine = null, title = '', step = 'make', kind = 'body', nocam = false;
const learned = {}; for (const k in KINDS) learned[k] = { z: [], a: [], b: [] };
const ex = () => learned[kind], taught = () => KEYS.every(k => ex()[k].length), word = k => k === 'z' ? '가만히' : GAMES[set.game][k];
const eye = new Eye(), video = $('video'), game = new Game($('stage'));

/* ================= 주소에 담긴 게임 열기 ================= */
const SETS = { game: GAMES, hero: HEROES, place: PLACES, foe: FOES, item: ITEMS, speed: SPEEDS };
const code = () => Object.keys(SETS).map(k => k === 'hero' && set.hero === 'mine' ? 'mk' : set[k]).concat(kind).join('.') + (title ? '.' + encodeURIComponent(title) : '');
function open(hash) {
  const p = hash.replace(/^#/, '').split('.'); if (p.length < 7) return;
  Object.keys(SETS).forEach((k, i) => { if (Object.hasOwn(SETS[k], p[i])) set[k] = p[i]; }); if (Object.hasOwn(KINDS, p[6])) kind = p[6];
  try { title = decodeURIComponent(p.slice(7).join('.')).slice(0, 20); } catch (e) { title = ''; }
  $('gift').hidden = false; $('gift').textContent = title ? `친구가 보낸 게임 “${title}”` : '친구가 보낸 게임이에요. 내 동작을 가르쳐서 해 봐요.';
}

/* ================= 1. 게임 고르기 ================= */
const ROWS = [['game', '어떤 게임?'], ['hero', '주인공'], ['place', '장소'], ['foe', '피할 것'], ['item', '모을 것'], ['speed', '빠르기']];
function drawPicks() {
  $('picks').replaceChildren(...ROWS.map(([key, name]) => {
    const g = el('div', 'grp'), o = el('div', 'opts'); g.append(el('h2', '', name), o);
    for (const [id, v] of Object.entries(SETS[key])) {
      const b = el('button', 'opt' + (key === 'game' ? ' t' : '')); b.setAttribute('aria-pressed', set[key] === id);
      if (key === 'hero') b.append(pic(v.win && id !== 'mk' ? v.win : v.run)); if (key === 'item') b.append(pic(v.img)); if (key === 'foe') b.append(pic(v.low));
      if (key === 'place') { const s = el('span', 'sw'); s.style.background = `linear-gradient(${v.sky[0]},${v.sky[1]} 62%,${v.ground} 62%)`; b.append(s); }
      b.append(el('span', '', v.name)); if (key === 'game') b.append(el('small', '', `${v.a}, ${v.b}`));
      b.onclick = () => { set[key] = id; change(); }; o.append(b);
    }
    if (key === 'hero') { const b = el('button', 'opt'); b.setAttribute('aria-pressed', set.hero === 'mine'); if (mine) b.append(pic(mine)); b.append(el('span', '', mine ? '내 그림' : '내 그림 넣기')); b.onclick = () => { if (mine && set.hero !== 'mine') { set.hero = 'mine'; change(); } else $('file').click(); }; o.append(b); }
    return g;
  }));
}
function change() { game.setup(set, mine); game.play(); drawPicks(); $('pa').textContent = word('a'); $('pb').textContent = word('b'); }
$('file').onchange = async () => {
  const f = $('file').files[0]; $('file').value = ''; if (!f) return; const i = new Image(), u = URL.createObjectURL(f); i.src = u;
  try { await i.decode(); } catch (e) { URL.revokeObjectURL(u); return; }
  const c = el('canvas'), k = Math.min(1, 480 / Math.max(i.naturalWidth, i.naturalHeight)); c.width = i.naturalWidth * k; c.height = i.naturalHeight * k; c.getContext('2d').drawImage(i, 0, 0, c.width, c.height); URL.revokeObjectURL(u);
  mine = c.toDataURL('image/png'); set.hero = 'mine'; change();
};
try { const h = JSON.parse(sessionStorage.getItem('mk-game-hero') || 'null'); if (h && /^data:image\//.test(h.img)) mine = h.img; } catch (e) {} // 게임 캐릭터 공작소에서 만든 주인공

/* ================= 화면 바꾸기 ================= */
let run = 0, busy = false, live = false; // run: 화면을 바꾸면 1씩 늘어 하던 일을 멈춤
async function go(to) {
  if (to === 'play' && !taught() && !nocam) to = 'teach';
  const me = ++run; busy = false; step = to; document.body.dataset.step = to; for (const s of ['make', 'teach', 'play']) $('n-' + s).toggleAttribute('aria-current', false); $('n-' + to).setAttribute('aria-current', 'step');
  scrollTo(0, 0); sound.music(false); big(''); frame(); $('count').textContent = ''; keyAct = null; smooth = null; $('fit').toggleAttribute('hidden', true);
  game.auto = to === 'make'; game.act = null; $('demo').hidden = to !== 'make'; document.body.classList.toggle('nocam', nocam && to === 'play'); $('pad').hidden = !(nocam && to === 'play');
  if (to === 'make') { stopCam(); $('over').hidden = true; change(); game.loop(); return; }
  if (to === 'teach') { nocam = false; game.off(); drawEyes(); drawLinks(); }
  if (to === 'play') { game.setup(set, mine); hud(); over(); game.loop(); drawMeter(); $('padA').textContent = word('a'); $('padB').textContent = word('b'); if (nocam) { stopCam(); return; } }
  await prepare(me);
}
$('n-make').onclick = $('fixG').onclick = () => go('make'); $('n-teach').onclick = $('toTeach').onclick = $('fixT').onclick = () => go('teach'); $('n-play').onclick = $('toPlay').onclick = () => { sound.init(); go('play'); };
$('noCam').onclick = () => { nocam = true; go('play'); };
const mute = () => { $('snd').textContent = sound.muted ? '소리 켜기' : '소리 끄기'; }; $('snd').onclick = () => { sound.toggle(); mute(); }; mute();

/* ================= 카메라와 AI 눈 ================= */
const CAMERR = {
  NotAllowedError: '카메라 사용이 막혀 있어요. 주소 옆 자물쇠를 눌러 카메라를 허용으로 바꾸고 다시 해 보세요.',
  NotFoundError: '연결된 카메라를 찾지 못했어요. 카메라를 꽂고 다시 해 보세요.',
  NotReadableError: '다른 프로그램이 카메라를 쓰고 있어요. 그 프로그램을 끄고 다시 해 보세요.',
  unsupported: '이 브라우저에서는 쓸 수 없어요. 크롬이나 엣지에서 열어 주세요.',
  load: 'AI를 불러오지 못했어요. 인터넷을 확인하고 다시 해 보세요.',
};
let stream = null;
function stopCam() { if (stream) stream.getTracks().forEach(t => t.stop()); stream = null; video.srcObject = null; live = false; }
async function startCam(me) {
  if (stream && stream.active) return;
  if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) throw new Error('unsupported');
  const s = await navigator.mediaDevices.getUserMedia({ audio: false, video: { width: { ideal: 640 }, height: { ideal: 480 }, facingMode: 'user' } });
  if (me !== run) { s.getTracks().forEach(t => t.stop()); return; }
  stream = s; video.srcObject = s; await video.play().catch(() => {});
  $('finder').classList.toggle('flip', s.getVideoTracks()[0].getSettings().facingMode !== 'environment');
}
async function prepare(me) {
  live = false; $('wait').hidden = false; $('retry').hidden = $('noCam').hidden = true; $('waitBar').hidden = false; $('waitT').textContent = "카메라를 써도 되는지 물어보면 '허용'을 눌러 주세요."; $('learn').disabled = true;
  eye.onprogress = v => { $('waitBar').firstChild.style.width = v * 100 + '%'; };
  try {
    const ready = eye.ready(kind); ready.catch(() => {}); await startCam(me); if (me !== run) return;
    $('waitT').textContent = 'AI를 깨우고 있어요'; await ready; if (me !== run) return;
    $('wait').hidden = true; live = true; $('learn').disabled = false; watch(me);
  } catch (e) {
    if (me !== run) return; stopCam(); $('waitBar').hidden = true; $('retry').hidden = $('noCam').hidden = false; $('waitT').textContent = CAMERR[e.name] || CAMERR[e.message] || '카메라를 켜지 못했어요. 다시 해 보세요.';
  }
}
$('retry').onclick = () => prepare(++run);
const seeing = () => live && !document.hidden && video.readyState >= 2 && video.videoWidth;
async function see() {
  const w = video.videoWidth, h = video.videoHeight, k = Math.min(1, (kind === 'body' ? 480 : 360) / Math.max(w, h)), c = el('canvas'), x = (c.width = Math.round(w * k), c.height = Math.round(h * k), c.getContext('2d'));
  if ($('finder').classList.contains('flip')) { x.translate(c.width, 0); x.scale(-1, 1); } x.drawImage(video, 0, 0, c.width, c.height);
  $('finder').style.aspectRatio = `${w}/${h}`; return { ...(await eye.look(c, kind)), c };
}
/* AI가 찾은 몸이나 손을 선으로 그려요 */
const LINES = { body: [[11, 12], [11, 13, 15], [12, 14, 16], [11, 23, 25, 27], [12, 24, 26, 28], [23, 24]], hand: [[0, 1, 2, 3, 4], [0, 5, 6, 7, 8], [5, 9, 10, 11, 12], [9, 13, 14, 15, 16], [13, 17, 18, 19, 20], [0, 17]] };
function bones(o) {
  const cv = $('bones'), w = o ? o.c.width : cv.width, h = o ? o.c.height : cv.height; if (cv.width !== w || cv.height !== h) { cv.width = w; cv.height = h; } const x = cv.getContext('2d'); x.clearRect(0, 0, w, h); if (!o || !o.pts || !LINES[kind]) return;
  x.lineCap = x.lineJoin = 'round'; const ok = i => o.pts[i].length < 3 || o.pts[i][2] > 0.5;
  for (const [t, c] of [[8, 'rgba(27,42,20,.75)'], [4, '#c6f24e']]) { x.lineWidth = t; x.strokeStyle = c; for (const l of LINES[kind]) for (let i = 1; i < l.length; i++) if (ok(l[i - 1]) && ok(l[i])) { x.beginPath(); x.moveTo(o.pts[l[i - 1]][0] * w, o.pts[l[i - 1]][1] * h); x.lineTo(o.pts[l[i]][0] * w, o.pts[l[i]][1] * h); x.stroke(); } }
}
function big(t, small) { $('num').textContent = t; $('num').className = small ? 'big word' : 'big'; }
function frame(k) { $('finder').style.setProperty('--c', k ? `var(--${k})` : 'transparent'); }

/* ================= 2. 동작 가르치기 ================= */
function drawEyes() {
  $('eyes').replaceChildren(...Object.entries(KINDS).map(([id, v]) => { const b = el('button', 'opt t'); b.setAttribute('aria-pressed', id === kind); b.append(el('span', '', v.name), el('small', '', v.say)); b.onclick = () => { if (id !== kind) { kind = id; bones(); go('teach'); } }; return b; }));
}
const links = {};
function drawLinks() {
  $('links').replaceChildren(...KEYS.map((k, i) => {
    const d = el('div', 'link'), me = el('div', 'me'), wire = el('div', 'wire'), act = el('div', 'act', word(k)), list = ex()[k]; d.dataset.k = k; wire.append(el('b')); d.classList.toggle('has', !!list.length);
    if (list.length) me.append(pic(list[Math.floor(list.length / 2)].src)); else me.textContent = '내 동작';
    d.append(me, wire, act, el('p', '', list.length ? `${list.length}장 배웠어요` : '예: ' + KINDS[kind].idea[set.game][i]));
    if (list.length) { const r = el('button', 're', '이것만 다시'); r.onclick = () => teach([k]); d.append(r); }
    links[k] = { d, bar: wire.firstChild, p: d.children[3], me }; return d;
  }));
  const done = taught(), twin = done && !busy && alike(); $('learn').textContent = busy ? '그만하기' : done ? '모두 다시 가르치기' : '동작 가르치기 시작'; $('learn').className = done && !busy ? 'line' : 'btn';
  $('toPlay').hidden = !done || busy; $('note').hidden = !(done && !busy);
  $('note').textContent = twin ? `‘${word(twin[0])}’${batchim(word(twin[0])) ? '과' : '와'} ‘${word(twin[1])}’ 동작이 비슷해서 AI가 헷갈려요. 더 다른 동작으로 다시 가르쳐 봐요.` : '배운 동작을 하나씩 해 봐요. 선이 끝까지 차면 AI가 알아본 거예요.';
}
/* 두 동작의 예시가 서로 섞일 만큼 가까운지 */
function alike() {
  const st = KEYS.map(k => { const l = ex()[k], n = l[0].vec.length, m = new Float32Array(n); l.forEach(e => e.vec.forEach((v, i) => { m[i] += v / l.length; })); const far = v => Math.sqrt(v.reduce((s, q, i) => s + (q - m[i]) ** 2, 0)); return { m, far, wide: l.reduce((s, e) => s + far(e.vec), 0) / l.length }; });
  let worst = null; for (let i = 0; i < 3; i++) for (let j = i + 1; j < 3; j++) { const d = st[i].far(st[j].m), r = d / Math.max(st[i].wide + st[j].wide, { body: 0.5, hand: 1.4, picture: 0.25 }[kind]); if (r < 1.25 && (!worst || r < worst[2])) worst = [KEYS[i], KEYS[j], r]; }
  return worst;
}
$('learn').onclick = () => { if (busy) { run++; busy = false; big(''); frame(); $('fit').toggleAttribute('hidden', true); drawLinks(); if (live) watch(run); } else teach(KEYS); };
const tell = t => { $('saw').textContent = t; };
async function rest(ms, me) { for (const t = performance.now(); performance.now() - t < ms && me === run;) { if (seeing()) { const o = await see(); if (me === run) bones(o); } await sleep(50); } }
/* 카메라 앞에 선 채로, 단추를 누르지 않고 세 가지를 이어서 해요 */
async function teach(keys) {
  if (busy || !seeing()) return; sound.init(); const me = run; busy = true; smooth = null; keys.forEach(k => { ex()[k] = []; }); drawLinks(); scrollTo({ top: 0, behavior: 'smooth' });
  if (kind === 'body') { // 몸이 그림에 맞을 때까지. 자리가 좁으면 12초 뒤에 그냥 시작해요
    $('fit').toggleAttribute('hidden', false); tell('몸을 그림에 맞춰 서요.');
    for (let ok = 0, t = performance.now(); ok < 6 && performance.now() - t < 12000;) { if (!seeing()) { await sleep(200); continue; } const o = await see(); if (me !== run) return; bones(o); const p = o.pts, tall = p && Math.abs(p[11][0] - p[12][0]); ok = p && tall < 0.42 && p[0][1] > 0.06 ? ok + 1 : 0; $('fit').classList.toggle('ok', ok > 0); big(!p ? '몸이 보이게 서요' : ok ? '좋아요' : '조금 뒤로 가요', true); await sleep(60); }
    $('fit').toggleAttribute('hidden', true);
  }
  for (const k of keys) {
    const idea = KINDS[kind].idea[set.game][KEYS.indexOf(k)]; for (const q of KEYS) links[q].d.classList.toggle('on', q === k); frame(k);
    tell(k === 'z' ? `움직이지 않을 때의 모습이에요.\n예: ${idea}` : `${word(k)}에 쓸 동작을 정해서 그대로 있어요.\n예: ${idea}`);
    big(k === 'z' ? '가만히 있기' : `‘${word(k)}’ 동작을 해요`, true); await rest(3200, me); if (me !== run) return;
    for (const n of [3, 2, 1]) { big(String(n)); sound.count(false); await sleep(800); if (me !== run) return; }
    for (let i = 1, miss = 0; i <= SHOTS; i++) {
      const t = performance.now(); if (!seeing()) { await sleep(300); if (me !== run) return; i--; continue; }
      const o = await see(); if (me !== run) return; bones(o);
      if (!o.vec || (kind === 'hand' && k !== 'z' && !o.pts)) { i--; miss++; big(KINDS[kind].lost || '잠깐만요', true); await sleep(400); if (me !== run) return; if (miss > 40) break; continue; }
      const s = el('canvas'), q = 160 / o.c.width; s.width = 160; s.height = o.c.height * q; s.getContext('2d').drawImage(o.c, 0, 0, s.width, s.height);
      ex()[k].push({ vec: o.vec, src: s.toDataURL('image/jpeg', 0.8) }); links[k].me.replaceChildren(pic(ex()[k].at(-1).src)); links[k].d.classList.add('has'); links[k].p.textContent = `${i}장 배웠어요`;
      big(`찰칵 ${i} / ${SHOTS}`, true); sound.tick(); video.animate([{ filter: 'brightness(1.9)' }, { filter: 'none' }], 260);
      await sleep(i < SHOTS ? Math.max(0, GAP - (performance.now() - t)) : 600); if (me !== run) return;
    }
    if (!ex()[k].length) break;
  }
  busy = false; big(''); frame(); tell(''); if (taught()) sound.round(); drawLinks();
}

/* 보이는 대로 계속 알아맞히기 */
let smooth = null, keyAct = null, held = 0, was = null;
async function watch(me) {
  while (me === run) {
    if (busy || !seeing() || !taught()) { if (!busy && seeing()) { const o = await see(); if (me !== run) return; if (!busy) bones(o); } await sleep(100); continue; }
    const o = await see(); if (me !== run) return; if (busy) continue; bones(o);
    const r = o.vec && guess(o.vec, KEYS.map(k => ex()[k])), lost = !r || (kind === 'hand' && !o.pts);
    if (lost) smooth = null; else smooth = smooth ? smooth.map((v, i) => v + (r.p[i] - v) * 0.6) : r.p;
    const best = lost ? 0 : smooth.indexOf(Math.max(...smooth)), sure = !lost && smooth[best] >= SURE, act = sure && best ? KEYS[best] : null;
    frame(sure ? KEYS[best] : null);
    if (step === 'teach') { KEYS.forEach((k, i) => { links[k].bar.style.width = (lost ? 0 : smooth[i] * 100) + '%'; links[k].d.classList.toggle('on', sure && i === best); }); tell(lost ? KINDS[kind].lost : sure ? `AI가 알아봤어요: ${word(KEYS[best])}` : '음… 잘 모르겠어요.'); }
    else { if (!keyAct) game.act = act; meter(lost ? null : smooth); wake(act); }
    await sleep(15);
  }
}

/* ================= 3. 게임하기 ================= */
const HEART = c => `<svg viewBox="0 0 28 26" aria-hidden="true"><path d="M14 24C4 17 2 12 2 8a6 6 0 0 1 12-2 6 6 0 0 1 12 2c0 4-2 9-12 16z" fill="${c}" stroke="#1b2a14" stroke-width="2.4" stroke-linejoin="round"/></svg>`;
function hud() {
  $('hearts').innerHTML = Array.from({ length: HEARTS }, (_, i) => HEART(i < game.hearts ? '#ff4b3e' : '#fff')).join(''); $('hearts').setAttribute('aria-label', `남은 기회 ${game.hearts}번`);
  $('got').replaceChildren(pic(ITEMS[set.item].img), String(game.got));
}
setInterval(() => { if (step === 'play') $('far').firstChild.style.width = game.far * 100 + '%'; }, 200);
function drawMeter() { $('meter').replaceChildren(...KEYS.map(k => { const d = el('div', 'row'); d.dataset.k = k; const i = el('i'); i.append(el('b')); d.append(el('span', '', word(k)), el('span', '', '0%'), i); return d; })); $('meter').hidden = nocam; }
function meter(p) { [...$('meter').children].forEach((d, i) => { const v = p ? Math.round(p[i] * 100) : 0; d.children[1].textContent = v + '%'; d.children[2].firstChild.style.width = v + '%'; }); }
let since = 0, counting = false;
function over() {
  since = performance.now(); held = 0; const s = game.state, it = ITEMS[set.item].name, again = nocam ? '' : `‘${word('a')}’ 동작을 하고 있으면 `; $('over').hidden = s === 'run' || counting; if ($('over').hidden) return;
  $('overT').textContent = s === 'win' ? '끝까지 해냈어요!' : s === 'lose' ? '아쉬워요!' : title || '준비됐나요?';
  $('overP').textContent = (s === 'ready' ? `${eul(FOES[set.foe].one)} 피하고 ${eul(it)} 모아요.` : `${eul(it)} ${game.got}개 모았어요.`) + (again ? `\n${again}${s === 'ready' ? '시작해요.' : '다시 해요.'}` : ''); $('start').textContent = s === 'ready' ? '게임 시작' : '한 번 더';
}
async function start() {
  if (counting || step !== 'play' || game.state === 'run') return; const me = run; counting = true; sound.init(); game.reset(); hud(); over();
  for (const n of [3, 2, 1]) { $('count').textContent = n; sound.count(false); await sleep(700); if (me !== run) { counting = false; return; } }
  $('count').textContent = ''; counting = false; game.play(); hud(); over(); sound.count(true); sound.music(true);
}
/* 멀리 서 있어도 동작으로 시작할 수 있어요 */
function wake(act) { const now = performance.now(); if (game.state === 'run' || counting || now - since < 2500 || act !== 'a') { held = 0; return; } if (!held) held = now; else if (now - held > HOLD) { held = 0; start(); } }
$('start').onclick = start;
game.onchange = () => { if (step === 'play') hud(); };
game.on = { get: n => { if (step === 'play') sound.get(n % 8); }, hit: () => { if (step === 'play') sound.miss(); }, end: won => { sound.music(false); won ? sound.win() : sound.lose(); over(); } };

/* 자판과 단추로도 움직여요 */
const MAP = { run: { ArrowUp: 'a', ' ': 'a', ArrowDown: 'b' }, fly: { ArrowUp: 'a', ArrowDown: 'b' }, catch: { ArrowLeft: 'a', ArrowRight: 'b' } };
addEventListener('keydown', e => { if (step !== 'play' || $('sheet').open || e.target.closest('button,input') && e.key === ' ') return; const k = MAP[set.game][e.key]; if (k) { e.preventDefault(); keyAct = game.act = k; } });
addEventListener('keyup', e => { if (step === 'play' && MAP[set.game][e.key] && keyAct === MAP[set.game][e.key]) keyAct = game.act = null; });
for (const [id, k] of [['padA', 'a'], ['padB', 'b']]) { $(id).onpointerdown = e => { e.preventDefault(); keyAct = game.act = k; }; for (const n of ['onpointerup', 'onpointercancel', 'onpointerleave']) $(id)[n] = () => { if (keyAct === k) keyAct = game.act = null; }; }

/* ================= 친구에게 보내기 ================= */
const link = () => location.origin + location.pathname + '#' + code();
function drawQr() { title = $('name').value.trim(); const q = qrcode(0, 'M'); q.addData(link()); q.make(); $('qr').innerHTML = q.createSvgTag({ cellSize: 6, margin: 2, scalable: true }); }
$('share').onclick = () => { $('name').value = title; $('name').placeholder = `${HEROES[set.hero] ? HEROES[set.hero].name : '나'}의 ${GAMES[set.game].name}`; $('mineNote').hidden = set.hero !== 'mine'; $('copy').textContent = '주소 복사하기'; drawQr(); $('sheet').showModal(); };
$('name').oninput = drawQr;
$('name').onkeydown = e => { if (e.key === 'Enter') e.preventDefault(); };
$('copy').onclick = async () => { try { await navigator.clipboard.writeText(link()); $('copy').textContent = '복사했어요'; } catch (e) { prompt('이 주소를 복사해요', link()); } };

open(location.hash); addEventListener('hashchange', () => { open(location.hash); go('make'); });
go('make');

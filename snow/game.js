/* 펑펑 눈싸움: 화면 흐름과 조작. 규칙은 match.js */
import * as T from '../ski/vendor/three.min.js';
import { Match, clamp, NAME, ROUNDS } from './match.js';
import { Motion, BONES } from '../ski/motion.js';
import { ThrowBody } from './throw-body.js';
import { sound } from './sound.js';

const $ = id => document.getElementById(id);
const body = document.body, all = (q, f) => document.querySelectorAll(q).forEach(f);

/* ================= 그림판 ================= */
const canvas = $('game');
let renderer;
try { renderer = new T.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' }); }
catch (e) { document.querySelector('.ask').textContent = '이 브라우저에서는 3D 화면을 열 수 없어요. 크롬이나 엣지에서 열어 주세요.'; all('.picks,.who,.ask~.ask', x => x.remove()); throw e; }
renderer.shadowMap.enabled = true; renderer.shadowMap.type = T.PCFShadowMap;

/* ================= 상태 ================= */
const G = { phase: 'demo', mode: 'hand', who: 'mk' }; // phase: demo, ready, run, pause, end
let match = null; match = new Match({ cheer, tip, hud, hurt, over });
let ratio = 1, level = 0;

const YAY = { mk: '../ski/assets/mk-cheer.webp', dr: '../mouse/assets/dr-yay.webp' }, SAD = { mk: 'assets/mk-cry.webp', dr: '../mouse/assets/dr-think.webp' };
function setWho(w) {
  G.who = w; all('[data-who]', b => b.setAttribute('aria-pressed', b.dataset.who === w));
  $('who').textContent = NAME[w] + '의'; document.title = NAME[w] + '의 펑펑 눈싸움'; match.setChar(w); if (G.phase === 'demo') newRun(true);
}
function newRun(demo) { match.sense = !demo && G.mode === 'cam' ? motion.me : null; match.reset(demo); hud(); }
function phase(p) { G.phase = match.state = p; size(); }
function show(view) { body.dataset.view = view; }

/* ================= 손 조작 ================= */
const KEY = { ArrowLeft: 'l', KeyA: 'l', ArrowRight: 'r', KeyD: 'r', ArrowDown: 'd', KeyS: 'd', ArrowUp: 'u', KeyW: 'u', Space: 'u' };
const { input } = match;
addEventListener('keydown', e => {
  if (e.code === 'Escape' || e.code === 'KeyP') { if (body.classList.contains('paused')) resume(); else pause(); return; }
  const k = KEY[e.code]; if (!k || body.dataset.view !== 'play' || body.classList.contains('paused')) return;
  e.preventDefault(); if (e.repeat) return;
  input.keys.add(k); if (k === 'u') input.toss = true; if (k === 'l' || k === 'r') input.src = 'key';
});
addEventListener('keyup', e => { const k = KEY[e.code]; if (k) input.keys.delete(k); });
addEventListener('blur', () => { input.keys.clear(); input.held = false; });
const atX = e => clamp((e.clientX / innerWidth - 0.5) * 11, -4.1, 4.1);
canvas.addEventListener('pointerdown', e => {
  if (e.pointerType === 'touch') { if (!match.touch) match.touch = { id: e.pointerId, x: e.clientX, y: e.clientY, u: match.me.x, at: performance.now(), moved: false }; else input.toss = true; return; } // 두 번째 손가락으로도 던지기
  if (e.button === 0) { input.toss = true; input.src = 'mouse'; input.mouse = atX(e); } if (e.button === 2) input.held = true;
});
addEventListener('pointermove', e => {
  if (e.pointerType === 'touch') {
    const { touch } = match; if (!touch || touch.id !== e.pointerId) return; const dx = e.clientX - touch.x, dy = e.clientY - touch.y;
    if (Math.abs(dx) + Math.abs(dy) > 14) touch.moved = true;
    if (dy > 60 && dy > Math.abs(dx) * 1.5) input.duckUntil = performance.now() + 700; else if (Math.abs(dx) > 10) { input.src = 'mouse'; input.mouse = clamp(touch.u + dx / Math.min(innerWidth, 900) * 14, -4.1, 4.1); }
    return;
  }
  if (Math.abs(e.movementX) + Math.abs(e.movementY) > 0) { input.src = 'mouse'; input.mouse = atX(e); }
  input.held = (e.buttons & 2) > 0;
});
addEventListener('pointerup', e => {
  if (e.pointerType === 'touch') { const { touch } = match; if (touch && touch.id === e.pointerId) { if (!touch.moved && performance.now() - touch.at < 350) input.toss = true; match.touch = null; } return; }
  if (e.button === 2) input.held = false;
});
addEventListener('pointercancel', e => { if (match.touch && match.touch.id === e.pointerId) match.touch = null; input.held = false; });
addEventListener('contextmenu', e => { if (e.target === canvas) e.preventDefault(); });

/* ================= 카메라 조작 ================= */
const motion = new Motion($('video')); motion.me = new ThrowBody(); let camTry = 0;
function bones(ctx, W, H, pts, wide) {
  ctx.lineCap = 'round'; ctx.lineWidth = wide; ctx.strokeStyle = '#ffd24a';
  for (const [a, b] of BONES) if (pts[a][2] > 0.35 && pts[b][2] > 0.35) { ctx.beginPath(); ctx.moveTo(pts[a][0] * W, pts[a][1] * H); ctx.lineTo(pts[b][0] * W, pts[b][1] * H); ctx.stroke(); }
  ctx.fillStyle = '#ff6b4a'; for (const i of [0, 11, 12, 15, 16]) if (pts[i][2] > 0.35) { ctx.beginPath(); ctx.arc(pts[i][0] * W, pts[i][1] * H, wide * 1.1, 0, 7); ctx.fill(); }
}
const pip = $('pipCv').getContext('2d'), big = $('bones').getContext('2d');
const tag = b => {
  const now = performance.now(); if (b.throws !== b.shown) { b.shown = b.throws; b.tagUntil = now + 500; }
  return !b.pts ? '안 보여요' : now < b.tagUntil ? '던지기' : b.tuck ? '숙이기' : b.slide < -0.25 ? '왼쪽' : b.slide > 0.25 ? '오른쪽' : '';
};
motion.onframe = m => {
  const view = body.dataset.view, v = $('video');
  if (view === 'cam') {
    const w = Math.round(480 * m.aspect); if (big.canvas.width !== w) { big.canvas.width = w; $('mirror').style.aspectRatio = m.aspect; }
    big.clearRect(0, 0, w, 480); if (m.me.pts) bones(big, w, 480, m.me.pts, 9); practice(m.me);
  } else if (view === 'play' || view === 'result') {
    const H = Math.round(320 / m.aspect); if (pip.canvas.height !== H) { pip.canvas.height = H; $('pip').style.aspectRatio = m.aspect; }
    pip.save(); pip.translate(320, 0); pip.scale(-1, 1); pip.drawImage(v, 0, 0, 320, H); pip.restore();
    if (m.me.pts) bones(pip, 320, H, m.me.pts, 6); $('tag').textContent = tag(m.me);
  }
};

const PLACE = { none: '카메라 앞에 한 명만 서 주세요. 머리부터 허리까지 보이면 좋아요.', near: '너무 가까워요. 한 걸음 뒤로 가 주세요.', far: '너무 멀어요. 조금 앞으로 와 주세요.', top: '머리가 잘려요. 뒤로 가거나 화면을 세워 주세요.', low: '몸이 아래로 잘려요. 뒤로 가거나 화면을 숙여 주세요.', side: '가운데로 와 주세요.' };
const STEP = ['왼쪽으로 한 걸음 움직여 보세요.', '이번에는 오른쪽으로 움직여 보세요.', '무릎을 굽혀 몸을 숙여 보세요.', '손을 머리 옆까지 들었다가 앞으로 휙 던져 보세요.'];
let step = -1, okSince = 0, okAt = null;
function setStep(n) {
  step = n;
  $('cam').classList.toggle('cal', n >= 0); [...$('moves').children].forEach((li, i) => { li.className = i < n ? 'done' : i === n ? 'now' : ''; });
  if (n >= 0 && n < 4) { $('camTitle').textContent = '몸 풀기'; $('camMsg').textContent = STEP[n]; $('camSkip').hidden = false; }
}
function practice(b) {
  if ($('mirror').classList.contains('wait')) return;
  const now = performance.now();
  if (step < 0) {
    const p = b.placing(); $('mirror').classList.toggle('ok', p === 'ok');
    if (p !== 'ok') { okSince = 0; $('camMsg').textContent = PLACE[p]; return; }
    const still = okAt && Math.hypot(b.body.x - okAt.x, b.body.y - okAt.y) < b.body.w * 0.15; // 가만히 서 있을 때만 기준으로 삼기
    if (!okSince || !still) { okSince = now; okAt = { ...b.body }; $('camMsg').textContent = '좋아요! 그대로 바르게 서 있어 주세요.'; }
    if (now - okSince > 1300) { b.calibrate(); b.throws = b.shown = 0; sound.tick(); setStep(0); }
    return;
  }
  if (step > 3 || !b.pts) return;
  if (step < 3) b.throws = b.shown = 0;
  if ([b.slide < -0.5, b.slide > 0.5, b.tuck, b.throws > 0][step]) { sound.step(step); setStep(step + 1); if (step === 4) ready(); }
}
function ready() {
  step = 5; $('camTitle').textContent = '준비 끝!'; $('camMsg').textContent = '가운데에 바르게 서 주세요. 곧 시작해요.'; $('camSkip').hidden = true;
  setTimeout(() => { if (body.dataset.view === 'cam') begin(); }, 1300);
}
const CAMERR = {
  NotAllowedError: '카메라 사용이 막혀 있어요. 주소 옆 자물쇠를 눌러 카메라를 허용으로 바꾸고 다시 해 보세요.',
  NotFoundError: '연결된 카메라를 찾지 못했어요. 카메라를 꽂고 다시 해 보세요.',
  NotReadableError: '다른 프로그램이 카메라를 쓰고 있어요. 그 프로그램을 끄고 다시 해 보세요.',
  unsupported: '이 브라우저에서는 카메라를 쓸 수 없어요. 크롬이나 엣지에서 열어 주세요.',
  load: '몸 움직임을 알아보는 파일을 받지 못했어요. 인터넷을 확인하고 다시 해 보세요.',
};
async function openCam() {
  const id = ++camTry; G.mode = 'cam'; body.classList.add('camera'); show('cam'); setStep(-1); okSince = 0; okAt = null; motion.me.reset(); motion.cancelled = false;
  $('mirror').className = 'mirror wait'; $('camTitle').textContent = '카메라 준비'; $('camMsg').textContent = '화면 위쪽에 카메라를 써도 되는지 물어보면 \'허용\'을 눌러 주세요.';
  $('camSkip').hidden = $('camHand').hidden = $('camRetry').hidden = true; $('loadTxt').textContent = '카메라를 켜고 있어요'; $('loadBar').style.width = '0';
  motion.onprogress = v => { $('loadTxt').textContent = v < 1 ? '몸 움직임을 알아보는 파일을 받고 있어요. 처음 한 번은 조금 걸려요.' : '거의 다 됐어요'; $('loadBar').style.width = v * 100 + '%'; };
  try {
    await motion.start(); if (id !== camTry) return;
    $('mirror').classList.remove('wait'); $('camTitle').textContent = '자리 맞추기'; $('camMsg').textContent = PLACE.none;
  } catch (e) {
    if (id !== camTry) return;
    motion.stop(); $('camTitle').textContent = '카메라를 켜지 못했어요'; $('camMsg').textContent = CAMERR[e.name] || CAMERR[e.message] || '카메라를 켜는 중에 문제가 생겼어요. 다시 해 보거나 마우스·키보드로 해 보세요.';
    $('loadTxt').textContent = ''; $('mirror').classList.remove('wait'); $('camHand').hidden = $('camRetry').hidden = false;
  }
}

/* ================= 화면 흐름 ================= */
let countTimer = 0, resultTimer = 0;
const sync = () => { match.clearInput(); match.seen = motion.me.throws; };
const go = () => { phase('run'); sound.music(true); };
function begin() {
  sound.init(); clearTimeout(resultTimer); show('play'); body.classList.remove('paused'); newRun(); phase('ready'); hud(); sync(); countdown(go);
}
function countdown(then) {
  clearTimeout(countTimer); let n = 3;
  const tick = () => {
    $('count').innerHTML = n >= 0 ? `<span>${n || '시작!'}</span>` : ''; if (n >= 0) sound.count(n === 0);
    if (n === 0) then(); if (n-- >= 0) countTimer = setTimeout(tick, 850);
  }; tick();
}
function pause(title = '잠깐 멈췄어요', msg = '', auto = false) {
  if (body.dataset.view !== 'play' || (G.phase !== 'run' && G.phase !== 'ready')) return;
  if (G.phase === 'ready' && auto) return;
  clearTimeout(countTimer); $('count').innerHTML = ''; G.phase = 'pause'; G.auto = auto; body.classList.add('paused'); $('pauseTitle').textContent = title; $('pauseMsg').textContent = msg; sound.music(false);
  if (!auto) $('resume').focus({ preventScroll: true });
}
function resume() {
  if (G.phase !== 'pause') return; body.classList.remove('paused'); G.phase = 'ready'; sync();
  if (document.activeElement) document.activeElement.blur();
  countdown(go);
}
function home() {
  camTry++; motion.cancelled = true; motion.stop(); clearTimeout(countTimer); clearTimeout(resultTimer); $('count').innerHTML = ''; $('tip').classList.remove('on'); sound.music(false);
  body.classList.remove('paused', 'camera'); show('home'); newRun(true); phase('demo'); bestLine();
}
const bestKey = 'mkjSnowBest';
const getBest = () => { try { return JSON.parse(localStorage.getItem(bestKey)) || {}; } catch (e) { return {}; } };
function bestLine() { const b = getBest(), t = []; if (b.cam) t.push(`카메라 ${b.cam}점`); if (b.hand) t.push(`손 조작 ${b.hand}점`); $('best').textContent = t.length ? '최고 기록 ' + t.join(', ') : ''; }
const clockText = t => `${Math.floor(t / 60)}:${String(Math.floor(t % 60)).padStart(2, '0')}`;
function over(won) {
  const r = match; won ? sound.win() : sound.lose(); $('tip').classList.remove('on'); hud(); cheer(won ? '이겼다!' : '아깝다!'); G.phase = 'end'; sound.music(false);
  const b = getBest(), rec = r.score > (b[G.mode] || 0); if (rec) { b[G.mode] = r.score; try { localStorage.setItem(bestKey, JSON.stringify(b)); } catch (e) {} }
  resultTimer = setTimeout(() => {
    if (G.phase !== 'end' || body.dataset.view !== 'play') return;
    $('resScore').textContent = r.score; $('resHit').textContent = `${r.hits}번`; $('resDodge').textContent = `${r.dodged}번`; $('resTime').textContent = clockText(r.time); $('resRound').textContent = `${won ? ROUNDS : r.round} / ${ROUNDS}`;
    $('resTitle').textContent = !won ? '아깝다! 한 번 더 해 볼까요?' : r.me.hp === 5 ? '한 번도 안 지친 눈싸움 왕!' : '세 판 모두 이겼어요!'; $('resImg').src = (won ? YAY : SAD)[G.who];
    $('result').classList.toggle('new', rec); G.hold = 0; G.armsReset = false; show('result'); if (G.mode === 'hand') $('again').focus({ preventScroll: true });
  }, 2600);
}
if (matchMedia('(hover:none) and (pointer:coarse)').matches) { const b = $('pickHand'); b.children[1].textContent = '손가락'; b.children[2].textContent = '화면을 밀고 톡 쳐서 던져요'; }
all('[data-who]', b => { b.onclick = () => setWho(b.dataset.who); });
$('pickCam').onclick = () => { sound.init(); openCam(); };
$('pickHand').onclick = () => { sound.init(); G.mode = 'hand'; body.classList.remove('camera'); show('hand'); $('handGo').focus({ preventScroll: true }); };
$('handGo').onclick = $('again').onclick = begin; $('camSkip').onclick = () => { if (step < 4) ready(); };
$('camRetry').onclick = openCam; $('camHand').onclick = () => { camTry++; motion.stop(); $('pickHand').click(); };
$('resume').onclick = resume; $('btnPause').onclick = () => pause();
document.querySelectorAll('[data-home]').forEach(b => { b.onclick = home; });
const mute = () => body.classList.toggle('muted', sound.muted); mute(); $('btnSound').onclick = () => { sound.toggle(); mute(); };
$('btnFull').onclick = () => { const d = document, el = d.documentElement; if (d.fullscreenElement) d.exitFullscreen(); else if (el.requestFullscreen) el.requestFullscreen().catch(() => {}); };
if (!document.documentElement.requestFullscreen) $('btnFull').remove();
document.addEventListener('visibilitychange', () => { if (document.hidden) pause(); });

/* ================= 화면 글자 ================= */
const shown = {};
const put = (id, v, html) => { if (shown[id] !== v) { shown[id] = v; $(id)[html ? 'innerHTML' : 'textContent'] = v; } };
const hearts = (n, max) => Array.from({ length: max }, (_, i) => `<i${i < n ? '' : ' class="no"'}></i>`).join('');
function hud() {
  if (!match || G.phase === 'demo') return; const r = match;
  put('score', String(r.score)); put('round', `${r.round + 1} / ${ROUNDS}판`); put('myName', NAME[r.char]); put('myHp', hearts(r.me.hp, 5), true);
  put('foes', r.foes.map(f => `<div><b>${NAME[f.cfg.who]}</b><div class="hearts">${hearts(f.hp, f.max)}</div></div>`).join(''), true);
}
/* 눈을 맞으면 화면에 눈이 튀어요 */
function hurt() {
  const W = innerWidth, H = innerHeight, u = Math.min(W, H), R = (a, b) => a + Math.random() * (b - a), el = $('splat'); let s = '';
  for (const [x, y, k] of [[R(-0.02, 0.1), R(0.2, 0.7), 0.85], [R(0.9, 1.02), R(0.3, 0.8), 0.75], [R(0.3, 0.7), R(0.9, 1), 0.7]]) {
    for (let i = 0; i < 15; i++) { const a = R(0, 6.28), d = i ? R(0.05, 0.24) * k : 0, r = i ? R(0.02, 0.09) * k * (1.25 - d * 3) : 0.13 * k; s += `<circle cx="${(x * W + Math.cos(a) * d * u).toFixed()}" cy="${(y * H + Math.sin(a) * d * u).toFixed()}" r="${Math.max(4, r * u).toFixed()}"/>`; }
  }
  el.setAttribute('viewBox', `0 0 ${W} ${H}`); el.innerHTML = `<g fill="#c9d4f7" transform="translate(0 ${u * 0.012})">${s}</g><g fill="#fff">${s}</g>`; el.classList.remove('on'); void el.getBoundingClientRect(); el.classList.add('on');
}
function cheer(t) { const c = $('cheer'); c.textContent = t; c.classList.remove('on'); void c.offsetWidth; c.classList.add('on'); }
let tipOff = 0;
function tip(key) {
  const cam = G.mode === 'cam', coarse = matchMedia('(hover:none) and (pointer:coarse)').matches, el = $('tip');
  el.textContent = {
    start: cam ? '상대와 마주 보고 팔을 들었다가 휙 던져요' : coarse ? '상대와 마주 보고 톡 쳐서 던져요' : '상대와 마주 보고 클릭이나 스페이스로 던져요',
    lob: '빨간 동그라미에서 옆으로 피해요', fan: '빨간 동그라미 사이로 피해요', wall: '눈 담은 세 번 맞히면 무너져요',
    fast: cam ? '빠른 눈은 숙이거나 옆으로 피해요' : coarse ? '빠른 눈은 아래로 쓸어 숙여도 돼요' : '빠른 눈은 오른쪽 버튼이나 ↓ 로 숙여도 돼요',
    row: cam ? '한 줄로 오는 눈은 몸을 숙여서 피해요' : coarse ? '한 줄로 오는 눈은 아래로 쓸어 숙여요' : '한 줄로 오는 눈은 오른쪽 버튼이나 ↓ 로 숙여요',
  }[key];
  el.classList.add('on'); clearTimeout(tipOff); tipOff = setTimeout(() => el.classList.remove('on'), 3600);
}

/* ================= 그리기 ================= */
function size() {
  const W = innerWidth, H = innerHeight, { camera } = match;
  camera.aspect = W / H;
  if (G.phase === 'demo' && W > H) camera.setViewOffset(W, H, -W * 0.2, 0, W, H); else camera.clearViewOffset(); // 첫 화면은 글자 옆에 보이게
  camera.updateProjectionMatrix();
  renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 2) * ratio); renderer.setSize(W, H, false);
}
addEventListener('resize', size);
function draw(dt) { match.draw(dt); renderer.render(match.scene, match.camera); }

/* 느린 컴퓨터에서는 그림을 조금씩 가볍게 */
let slowSum = 0, slowN = 0;
function tune(dt) {
  if (document.hidden) return; slowSum += dt; if (++slowN < 90) return; const avg = slowSum / slowN; slowSum = slowN = 0;
  if (avg > 0.027 && level < 3) { level++; if (level === 2) match.sun.castShadow = false; else ratio *= 0.72; size(); }
}

function camWatch(dt) { // 사람이 안 보이면 멈추고, 결과 화면에서는 만세로 다시 시작
  if (G.mode !== 'cam' || !motion.running) return; const b = motion.me;
  if (G.phase === 'run' && b.lost) pause('어디 있나요?', '카메라 앞으로 돌아오면 이어서 해요.', true);
  else if (G.phase === 'pause' && G.auto && b.pts) resume();
  if (body.dataset.view === 'result') {
    const up = b.pts && b.armsUp; if (!up) G.armsReset = true;
    G.hold = up && G.armsReset ? (G.hold || 0) + dt : 0; $('holdBar').style.width = Math.min(1, G.hold / 1.2) * 100 + '%'; if (G.hold > 1.2) begin();
  }
}

function move(dt) {
  if (G.phase === 'pause' || G.phase === 'ready') return;
  match.step(dt);
}
let last = 0;
function frame(t) {
  const raw = Math.min(0.25, (t - last) / 1000 || 0.016); last = t; const dt = Math.min(raw, 0.05); tune(raw);
  move(dt); camWatch(raw); draw(G.phase === 'pause' ? 0 : dt); requestAnimationFrame(frame);
}
setWho(new URLSearchParams(location.search).get('char') === 'dr' ? 'dr' : 'mk'); home(); requestAnimationFrame(frame);

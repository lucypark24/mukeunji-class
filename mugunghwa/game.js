/* 무궁화 꽃이 피었습니다: 화면 흐름과 조작. 규칙은 match.js */
import * as T from '../ski/vendor/three.min.js';
import { Match, HEARTS, ROUNDS, COURSE, WORDS } from './match.js';
import { Motion, BONES } from '../ski/motion.js';
import { StillBody } from './still-body.js';
import { sound } from './sound.js';

const $ = id => document.getElementById(id);
const body = document.body, all = (q, f) => document.querySelectorAll(q).forEach(f);

/* ================= 상태 ================= */
const canvas = $('game'); let renderer;
try { renderer = new T.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' }); }
catch (e) { document.querySelector('.ask').textContent = '이 브라우저에서는 3D 화면을 열 수 없어요. 크롬이나 엣지에서 열어 주세요.'; all('.picks', x => x.remove()); throw e; }
renderer.shadowMap.enabled = true; renderer.shadowMap.type = T.PCFShadowMap;
$('words').innerHTML = WORDS.map(w => `<span>${w}</span>`).join('');
const G = { phase: 'demo', mode: 'hand' }; // phase: demo, ready, run, pause, end
let match = null; match = new Match({ cheer, tip, hud, word, over });
let ratio = 1, level = 0;
function newRun(demo) { match.sense = !demo && G.mode === 'cam' ? motion.me : null; match.reset(demo); hud(); }
function phase(p) { G.phase = match.state = p; size(); }
function show(view) { body.dataset.view = view; }

/* ================= 손 조작 ================= */
const KEY = new Set(['Space', 'ArrowUp', 'ArrowRight', 'KeyW', 'Enter']);
const { input } = match;
addEventListener('keydown', e => {
  if (e.code === 'Escape' || e.code === 'KeyP') { if (body.classList.contains('paused')) resume(); else pause(); return; }
  if (!KEY.has(e.code) || body.dataset.view !== 'play' || body.classList.contains('paused')) return;
  if (e.target.closest && e.target.closest('button')) e.target.blur(); // 위 단추가 눌리지 않게
  e.preventDefault(); if (!e.repeat) input.keys.add(e.code);
});
addEventListener('keyup', e => { if (input.keys.delete(e.code)) e.preventDefault(); });
addEventListener('blur', () => match.clearInput());
canvas.addEventListener('pointerdown', e => { if (e.button === 0 && input.hold == null) input.hold = e.pointerId; });
for (const t of ['pointerup', 'pointercancel']) addEventListener(t, e => { if (input.hold === e.pointerId) input.hold = null; });
addEventListener('contextmenu', e => { if (e.target === canvas) e.preventDefault(); });

/* ================= 카메라 조작 ================= */
const motion = new Motion($('video')); motion.me = new StillBody(); let camTry = 0;
function bones(ctx, W, H, pts, wide) {
  ctx.lineCap = 'round'; ctx.lineWidth = wide; ctx.strokeStyle = '#ffd24a';
  for (const [a, b] of BONES) if (pts[a][2] > 0.35 && pts[b][2] > 0.35) { ctx.beginPath(); ctx.moveTo(pts[a][0] * W, pts[a][1] * H); ctx.lineTo(pts[b][0] * W, pts[b][1] * H); ctx.stroke(); }
  ctx.fillStyle = '#ff6b4a'; for (const i of [0, 11, 12, 15, 16]) if (pts[i][2] > 0.35) { ctx.beginPath(); ctx.arc(pts[i][0] * W, pts[i][1] * H, wide * 1.1, 0, 7); ctx.fill(); }
}
const pip = $('pipCv').getContext('2d'), big = $('bones').getContext('2d');
const tag = b => !b.pts ? '안 보여요' : match.act === 'call' && b.run > 0.15 ? '달리는 중' : '';
motion.onframe = m => {
  const view = body.dataset.view, v = $('video');
  if (view === 'cam') {
    const w = Math.round(480 * m.aspect); if (big.canvas.width !== w) { big.canvas.width = w; $('mirror').style.aspectRatio = m.aspect; }
    big.clearRect(0, 0, w, 480); if (m.me.pts) bones(big, w, 480, m.me.pts, 9); practice(m.me);
  } else if (view === 'play' || view === 'result') {
    const H = Math.round(320 / m.aspect); if (pip.canvas.height !== H) { pip.canvas.height = H; $('pip').style.aspectRatio = m.aspect; }
    pip.save(); pip.translate(320, 0); pip.scale(-1, 1); pip.drawImage(v, 0, 0, 320, H); pip.restore();
    if (m.me.pts) bones(pip, 320, H, m.me.pts, 6); $('tag').textContent = tag(m.me); $('moveBar').style.width = match.moved * 100 + '%';
  }
};

const PLACE = { none: '카메라 앞에 한 명만 서 주세요. 머리와 어깨가 보이면 돼요.', near: '너무 가까워요. 조금 뒤로 가 주세요.', far: '너무 멀어요. 조금 앞으로 와 주세요.', top: '머리가 잘려요. 뒤로 가거나 화면을 세워 주세요.', low: '몸이 아래로 잘려요. 뒤로 가거나 화면을 숙여 주세요.', side: '가운데로 와 주세요.' };
const STEP = ['제자리에서 콩콩 뛰어 보세요. 앉아 있다면 엉덩이를 들썩이거나 두 팔을 흔들어요.', '이제 얼음! 그대로 멈춰 보세요.'];
let step = -1, held = 0, okSince = 0, okAt = null;
function setStep(n) {
  step = n;
  $('cam').classList.toggle('cal', n >= 0); [...$('moves').children].forEach((li, i) => { li.className = i < n ? 'done' : i === n ? 'now' : ''; });
  if (n >= 0 && n < 2) { $('camTitle').textContent = '몸 풀기'; $('camMsg').textContent = STEP[n]; $('camSkip').hidden = false; }
}
function practice(b) {
  if ($('mirror').classList.contains('wait')) return;
  const now = performance.now();
  if (step < 0) {
    const p = b.placing(); $('mirror').classList.toggle('ok', p === 'ok');
    if (p !== 'ok') { okSince = 0; $('camMsg').textContent = PLACE[p]; return; }
    const still = okAt && Math.hypot(b.body.x - okAt.x, b.body.y - okAt.y) < b.body.w * 0.15; // 가만히 서 있을 때만 기준으로 삼기
    if (!okSince || !still) { okSince = now; okAt = { ...b.body }; $('camMsg').textContent = '좋아요! 그대로 바르게 서 있어 주세요.'; }
    if (now - okSince > 1300) { b.calibrate(); sound.tick(); held = now; setStep(0); }
    return;
  }
  if (step > 1 || !b.pts) return;
  // 0.8초쯤 달리면 통과, 그다음 1.2초쯤 멈추면 통과
  if (step === 0 ? b.run < 0.3 : b.run > 0.1) { held = now; return; }
  if (now - held > [800, 1200][step]) { sound.step(step); held = now; setStep(step + 1); if (step === 2) ready(); }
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
const sync = () => match.clearInput();
const go = () => { phase('run'); match.again(); };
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
  clearTimeout(countTimer); $('count').innerHTML = ''; G.phase = 'pause'; G.auto = auto; body.classList.add('paused'); $('pauseTitle').textContent = title; $('pauseMsg').textContent = msg;
  if (!auto) $('resume').focus({ preventScroll: true });
}
function resume() {
  if (G.phase !== 'pause') return; body.classList.remove('paused'); G.phase = 'ready'; sync();
  if (document.activeElement) document.activeElement.blur();
  countdown(go);
}
function home() {
  camTry++; motion.cancelled = true; motion.stop(); clearTimeout(countTimer); clearTimeout(resultTimer); $('count').innerHTML = ''; $('tip').classList.remove('on');
  body.classList.remove('paused', 'camera'); show('home'); newRun(true); phase('demo'); bestLine();
}
const bestKey = 'mkjMugBest';
const getBest = () => { try { return JSON.parse(localStorage.getItem(bestKey)) || {}; } catch (e) { return {}; } };
const clockText = t => t < 60 ? `${Math.floor(t)}초` : `${Math.floor(t / 60)}분 ${Math.floor(t % 60)}초`;
function bestLine() { const b = getBest(), t = []; if (b.cam) t.push(`카메라 ${clockText(b.cam)}`); if (b.hand) t.push(`손 조작 ${clockText(b.hand)}`); $('best').textContent = t.length ? '최고 기록 ' + t.join(', ') : ''; }
function over(won) {
  const r = match; won ? sound.win() : sound.lose(); $('tip').classList.remove('on'); hud(); cheer(won ? '세 판 모두 성공!' : '아이고, 세 번 걸렸다!'); G.phase = 'end';
  const b = getBest(), rec = won && r.time < (b[G.mode] || 1e9); if (rec) { b[G.mode] = Math.round(r.time * 10) / 10; try { localStorage.setItem(bestKey, JSON.stringify(b)); } catch (e) {} }
  resultTimer = setTimeout(() => {
    if (G.phase !== 'end' || body.dataset.view !== 'play') return;
    $('resTime').textContent = clockText(r.time); $('resRound').textContent = `${won ? ROUNDS : r.round}판`; $('resCaught').textContent = `${r.caughtN}번`;
    $('resTitle').textContent = !won ? '묵은지한테 걸렸어요!' : r.caughtN ? '묵은지를 잡았어요!' : '한 번도 안 걸렸어요!'; $('resImg').src = won ? '../mouse/assets/dr-yay.webp' : 'assets/mk-point.webp';
    $('result').classList.toggle('new', rec); G.hold = 0; G.armsReset = false; show('result'); if (G.mode === 'hand') $('again').focus({ preventScroll: true });
  }, 2400);
}
if (matchMedia('(hover:none) and (pointer:coarse)').matches) { const b = $('pickHand'); b.children[1].textContent = '손가락'; b.children[2].textContent = '꾹 누르면 달려요'; }
$('pickCam').onclick = () => { sound.init(); openCam(); };
$('pickHand').onclick = () => { sound.init(); G.mode = 'hand'; body.classList.remove('camera'); show('hand'); $('handGo').focus({ preventScroll: true }); };
$('handGo').onclick = $('again').onclick = begin; $('camSkip').onclick = () => { if (step < 2) ready(); };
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
  put('round', `${r.round + 1}판 / ${ROUNDS}판`); put('myHp', hearts(r.hp, HEARTS), true); put('left', clockText(r.time)); $('bar').style.width = r.me.d / COURSE * 100 + '%';
}
/* 술래가 부른 데까지 글자를 켜요 */
function word(n, act) {
  body.dataset.act = act; [...$('words').children].forEach((s, i) => s.classList.toggle('on', i < n));
}
function cheer(t) { const c = $('cheer'); c.textContent = t; c.classList.remove('on'); void c.offsetWidth; c.classList.add('on'); }
let tipOff = 0;
function tip(key) {
  const cam = G.mode === 'cam', el = $('tip'); el.textContent = { run: cam ? '지금이에요! 뛰거나 몸을 들썩여요' : '지금이에요! 꾹 눌러 달려요', stop: cam ? '얼음! 움직이면 걸려요' : '손을 떼고 멈춰요', back: '걸리면 뒤로 물러나요' }[key];
  el.classList.add('on'); clearTimeout(tipOff); tipOff = setTimeout(() => el.classList.remove('on'), 3600);
}

/* ================= 그리기 ================= */
function size() {
  const W = innerWidth, H = innerHeight; match.camera.aspect = W / H; match.camera.fov = W < H ? 58 : 46; match.camera.updateProjectionMatrix();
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
home(); requestAnimationFrame(frame);
if (['localhost', '127.0.0.1'].includes(location.hostname)) window.__game = { G, match, motion, StillBody }; // 시험용

/* 불꽃 묵은지 격파왕: 화면 흐름과 조작. 규칙과 그림은 smash.js */
import { Smash, HEARTS, TIME, FINAL, BELTS } from './smash.js';
import { Motion, BONES } from '../ski/motion.js';
import { PunchBody } from './punch-body.js';
import { sound } from './sound.js';

const $ = id => document.getElementById(id);
const body = document.body, all = (q, f) => document.querySelectorAll(q).forEach(f);

/* ================= 상태 ================= */
const canvas = $('game'), pen = canvas.getContext('2d', { alpha: false });
const G = { phase: 'demo', mode: 'hand' }; // phase: demo, ready, run, pause, end
let match = null; match = new Smash({ cheer, tip, hud, over });
let ratio = 1, level = 0;
function newRun(demo) { match.reset(demo); hud(); }
function phase(p) { G.phase = match.state = p; size(); }
function show(view) { body.dataset.view = view; }

/* ================= 손 조작 ================= */
const KEY = { ArrowLeft: 165, KeyA: 165, ArrowRight: 15, KeyD: 15, ArrowUp: 90, KeyW: 90 }; // 옆 화살표는 비스듬히 오는 송판도 깨요
addEventListener('keydown', e => {
  if (e.code === 'Escape' || e.code === 'KeyP') { if (body.classList.contains('paused')) resume(); else pause(); return; }
  const a = KEY[e.code] ?? (e.code === 'Space' && match.final ? 90 : undefined); if (a === undefined || body.dataset.view !== 'play' || body.classList.contains('paused')) return;
  e.preventDefault(); if (!e.repeat && G.phase === 'run') match.punch(a, { wide: a === 90 ? 25 : 32 });
});
canvas.addEventListener('pointerdown', e => { // 누른 자리 쪽으로 주먹
  if (G.phase !== 'run') return; const k = 1000 / innerHeight; match.punch(Math.atan2(match.cy - e.clientY * k, e.clientX * k - match.cx) * 180 / Math.PI, { wide: 32 });
});
addEventListener('contextmenu', e => { if (e.target === canvas) e.preventDefault(); });

/* ================= 카메라 조작 ================= */
const motion = new Motion($('video')); motion.me = new PunchBody();
motion.me.onpunch = (a, fresh) => { if (G.mode === 'cam' && body.dataset.view === 'play' && G.phase === 'run') match.punch(a, { fresh, keep: 0.25 }); }; let camTry = 0;
function bones(ctx, W, H, pts, wide) {
  ctx.lineCap = 'round'; ctx.lineWidth = wide; ctx.strokeStyle = '#ffd24a';
  for (const [a, b] of BONES) if (pts[a][2] > 0.35 && pts[b][2] > 0.35) { ctx.beginPath(); ctx.moveTo(pts[a][0] * W, pts[a][1] * H); ctx.lineTo(pts[b][0] * W, pts[b][1] * H); ctx.stroke(); }
  ctx.fillStyle = '#ff6b4a'; for (const i of [0, 11, 12, 15, 16]) if (pts[i][2] > 0.35) { ctx.beginPath(); ctx.arc(pts[i][0] * W, pts[i][1] * H, wide * 1.1, 0, 7); ctx.fill(); }
}
const pip = $('pipCv').getContext('2d'), big = $('bones').getContext('2d');
const tag = b => { if (!b.pts) return '안 보여요'; const l = b.last; return l && performance.now() - l.time < 450 ? side(l.a) : ''; };
const side = a => a > 120 || a < -120 ? '왼쪽' : a < 60 ? '오른쪽' : '위';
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

const PLACE = { none: '카메라 앞에 한 명만 서 주세요. 양팔을 벌려도 화면에 들어오면 좋아요.', near: '너무 가까워요. 한 걸음 뒤로 가 주세요.', far: '너무 멀어요. 조금 앞으로 와 주세요.', top: '머리가 잘려요. 뒤로 가거나 화면을 세워 주세요.', low: '몸이 아래로 잘려요. 뒤로 가거나 화면을 숙여 주세요.', side: '가운데로 와 주세요.' };
const STEP = ['왼쪽으로 주먹을 쭉 뻗어 보세요.', '이번에는 오른쪽으로 뻗어 보세요.', '위로도 쭉 뻗어 보세요.'];
let step = -1, okSince = 0, okAt = null, stepAt = 0;
function setStep(n) {
  step = n;
  $('cam').classList.toggle('cal', n >= 0); [...$('moves').children].forEach((li, i) => { li.className = i < n ? 'done' : i === n ? 'now' : ''; });
  if (n >= 0 && n < 3) { $('camTitle').textContent = '몸 풀기'; $('camMsg').textContent = STEP[n]; $('camSkip').hidden = false; }
}
function practice(b) {
  if ($('mirror').classList.contains('wait')) return;
  const now = performance.now();
  if (step < 0) {
    const p = b.placing(); $('mirror').classList.toggle('ok', p === 'ok');
    if (p !== 'ok') { okSince = 0; $('camMsg').textContent = PLACE[p]; return; }
    const still = okAt && Math.hypot(b.body.x - okAt.x, b.body.y - okAt.y) < b.body.w * 0.15; // 가만히 서 있을 때만 기준으로 삼기
    if (!okSince || !still) { okSince = now; okAt = { ...b.body }; $('camMsg').textContent = '좋아요! 그대로 바르게 서 있어 주세요.'; }
    if (now - okSince > 1300) { b.calibrate(); sound.tick(); setStep(0); }
    return;
  }
  if (step > 2 || !b.last || now - b.last.time > 120 || now - stepAt < 500 || side(b.last.a) !== ['왼쪽', '오른쪽', '위'][step]) return;
  sound.step(step); stepAt = now; setStep(step + 1); if (step === 3) ready();
}
function ready() {
  step = 5; $('camTitle').textContent = '준비 끝!'; $('camMsg').textContent = '두 주먹을 가슴 앞에 모아요. 곧 시작해요.'; $('camSkip').hidden = true;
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
const go = () => { phase('run'); sound.music(true); };
function begin() {
  sound.init(); clearTimeout(resultTimer); show('play'); body.classList.remove('paused'); newRun(); phase('ready'); hud(); countdown(go);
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
  if (G.phase !== 'pause') return; body.classList.remove('paused'); G.phase = 'ready';
  if (document.activeElement) document.activeElement.blur();
  countdown(go);
}
function home() {
  camTry++; motion.cancelled = true; motion.stop(); clearTimeout(countTimer); clearTimeout(resultTimer); $('count').innerHTML = ''; $('tip').classList.remove('on'); sound.music(false);
  body.classList.remove('paused', 'camera'); show('home'); newRun(true); phase('demo'); bestLine();
}
const bestKey = 'mkjSmashBest';
const getBest = () => { try { return JSON.parse(localStorage.getItem(bestKey)) || {}; } catch (e) { return {}; } };
function bestLine() { const b = getBest(), t = []; if (b.cam) t.push(`카메라 ${b.cam}점`); if (b.hand) t.push(`손 조작 ${b.hand}점`); $('best').textContent = t.length ? '최고 기록 ' + t.join(', ') : ''; }
function over(full) {
  const r = match; full ? sound.win() : sound.lose(); $('tip').classList.remove('on'); hud(); cheer(full ? '격파 끝!' : '김치 항아리가 다 깨졌다!'); G.phase = 'end'; sound.music(false);
  const b = getBest(), rec = r.score > (b[G.mode] || 0); if (rec) { b[G.mode] = r.score; try { localStorage.setItem(bestKey, JSON.stringify(b)); } catch (e) {} }
  resultTimer = setTimeout(() => {
    if (G.phase !== 'end' || body.dataset.view !== 'play') return;
    const [, belt, color] = BELTS.find(b => r.score >= b[0]), king = belt === BELTS[0][1];
    $('resScore').textContent = r.score; $('resBoards').textContent = `${r.boards}장`; $('resNeat').textContent = `${r.neat}번`; $('resTiles').textContent = `${r.tiles}장`; $('resChain').textContent = `${r.best}번`;
    $('resTitle').textContent = !full ? '항아리를 조심해요!' : king ? '오늘의 격파왕!' : '잘 깼어요!'; $('resBelt').textContent = belt; $('beltFill').setAttribute('fill', color); $('resImg').src = `assets/${!full ? 'sweat' : king ? 'king' : 'good'}.webp`;
    $('result').classList.toggle('new', rec); G.hold = 0; G.armsReset = false; show('result'); if (G.mode === 'hand') $('again').focus({ preventScroll: true });
  }, 2400);
}
if (matchMedia('(hover:none) and (pointer:coarse)').matches) { const b = $('pickHand'); b.children[1].textContent = '손가락'; b.children[2].textContent = '오는 쪽을 눌러서 깨요'; }
$('pickCam').onclick = () => { sound.init(); openCam(); };
$('pickHand').onclick = () => { sound.init(); G.mode = 'hand'; body.classList.remove('camera'); show('hand'); $('handGo').focus({ preventScroll: true }); };
$('handGo').onclick = $('again').onclick = begin; $('camSkip').onclick = () => { if (step < 3) ready(); };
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
  if (!match || G.phase === 'demo') return; const r = match, [left, all] = r.final ? [Math.min(FINAL, 1.6 + FINAL - r.finalT), FINAL] : [Math.max(0, TIME - r.time), TIME];
  put('score', String(r.score)); put('round', r.final ? `기왓장 ${r.tiles}장` : r.fire ? `${r.chain}번 연속, 두 배` : r.chain > 1 ? `${r.chain}번 연속` : ''); put('myHp', hearts(r.hp, HEARTS), true); put('left', Math.ceil(Math.max(0, left)) + '초'); $('bar').style.width = Math.max(0, left) / all * 100 + '%';
}
function cheer(t) { const c = $('cheer'); c.textContent = t; c.classList.remove('on'); void c.offsetWidth; c.classList.add('on'); }
let tipOff = 0;
function tip(key) {
  const el = $('tip'); el.textContent = { start: G.mode === 'cam' ? '송판이 노랗게 빛나면 그쪽으로 주먹을 뻗어요' : '송판이 노랗게 빛나면 깨요', jar: '김치 항아리는 깨지 말고 그냥 두세요', gold: '황금 송판은 50점이에요', final: G.mode === 'cam' ? '8초 동안 주먹을 마구 뻗어요' : '8초 동안 마구 눌러요' }[key];
  el.classList.add('on'); clearTimeout(tipOff); tipOff = setTimeout(() => el.classList.remove('on'), 3600);
}

/* ================= 그리기 ================= */
function size() {
  const W = innerWidth, H = innerHeight, r = Math.min(devicePixelRatio || 1, 2) * ratio; canvas.width = Math.round(W * r); canvas.height = Math.round(H * r); match.size(W, H, G.phase === 'demo');
}
addEventListener('resize', size);
function draw(dt) { match.draw(pen, dt); }

/* 느린 컴퓨터에서는 그림을 조금씩 가볍게 */
let slowSum = 0, slowN = 0;
function tune(dt) {
  if (document.hidden) return; slowSum += dt; if (++slowN < 90) return; const avg = slowSum / slowN; slowSum = slowN = 0;
  if (avg > 0.027 && level < 3) { level++; ratio *= 0.75; size(); }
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
  match.step(dt); if (G.phase === 'run') hud();
}
let last = 0;
function frame(t) {
  const raw = Math.min(0.25, (t - last) / 1000 || 0.016); last = t; const dt = Math.min(raw, 0.05); tune(raw);
  move(dt); camWatch(raw); draw(G.phase === 'pause' ? 0 : dt); requestAnimationFrame(frame);
}
home(); requestAnimationFrame(frame);

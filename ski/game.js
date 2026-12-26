/* 쌩쌩 스키: 화면 흐름과 조작. 한 사람 몫의 코스와 규칙은 rider.js */
import * as T from './vendor/three.min.js';
import { LENGTH } from './world.js';
import { Rider, clamp } from './rider.js';
import { Motion, BONES } from './motion.js';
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
const today = new Date(), seed = today.getFullYear() * 10000 + (today.getMonth() + 1) * 100 + today.getDate();
const G = { phase: 'demo', mode: 'hand', who: 'dr' }; // phase: demo, ready, run, pause, end
const NAME = { dr: '마우스도령', mk: '묵은지' };
const ui = i => ({ cheer: t => cheer(i, t), tip: k => tip(i, k), arrive: () => arrive(i) });
const riders = [new Rider(0, ui(0))];
const duo = () => G.who === 'duo', live = () => duo() && G.phase !== 'demo' ? riders : riders.slice(0, 1);
let ratio = 1, level = 0, bannerReady = false;

function setWho(w) {
  G.who = w; body.classList.toggle('duo', w === 'duo'); all('[data-who]', b => b.setAttribute('aria-pressed', b.dataset.who === w));
  $('who').textContent = w === 'duo' ? '마우스도령과 묵은지의' : NAME[w] + '의'; document.title = $('who').textContent + ' 쌩쌩 스키';
  const mk = w === 'mk'; $('resImg').src = mk ? 'assets/mk-cheer.webp' : '../mouse/assets/dr-yay.webp'; $('resImg').alt = `환호하는 ${NAME[w] || ''}`;
  riders[0].setChar(mk ? 'mk' : 'dr', w === 'duo' ? 'mk' : null); motion.setPeople(w === 'duo' ? 2 : 1);
}
function newRun(demo) {
  if (!demo && duo() && !riders[1]) { const r = riders[1] = new Rider(1, ui(1)); if (bannerReady) r.world.paintBanner(); r.sun.castShadow = level < 2; }
  riders[0].setChar(G.who === 'mk' ? 'mk' : 'dr', demo && duo() ? 'mk' : null); if (riders[1]) riders[1].setChar('mk');
  riders.forEach((r, i) => { r.reset(demo ? 77 : seed); r.sense = !demo && G.mode === 'cam' ? motion.bodies[i] : null; });
  G.first = null; hud();
}
function phase(p) { G.phase = p; for (const r of riders) if (r.state !== 'end') r.state = p; size(); } // 먼저 도착한 사람은 그대로
function show(view) { body.dataset.view = view; }

/* ================= 손 조작 ================= */
const KEY = { ArrowLeft: 'l', KeyA: 'l', ArrowRight: 'r', KeyD: 'r', ArrowDown: 'd', KeyS: 'd', ArrowUp: 'u', KeyW: 'u', Space: 'u' };
const owner = code => riders[duo() && code.startsWith('Arrow') ? 1 : 0].input; // 둘일 때: WASD는 왼쪽, 화살표는 오른쪽
addEventListener('keydown', e => {
  if (e.code === 'Escape' || e.code === 'KeyP') { if (body.classList.contains('paused')) resume(); else pause(); return; }
  const k = KEY[e.code]; if (!k || body.dataset.view !== 'play' || body.classList.contains('paused')) return;
  e.preventDefault(); if (e.repeat) return; const input = owner(e.code);
  input.keys.add(k); if (k === 'u') input.jump = true; if (k === 'l' || k === 'r') input.src = 'key';
});
addEventListener('keyup', e => { const k = KEY[e.code]; if (k && (!duo() || riders[1])) owner(e.code).keys.delete(k); });
addEventListener('blur', () => riders.forEach(r => { r.input.keys.clear(); r.input.held = false; }));
canvas.addEventListener('pointerdown', e => {
  if (e.pointerType === 'touch') {
    const r = live()[duo() && e.clientX > innerWidth / 2 ? 1 : 0]; if (r && !r.touch) r.touch = { id: e.pointerId, x: e.clientX, y: e.clientY, u: r.u, at: performance.now(), moved: false }; return;
  }
  if (e.button === 0 && !duo()) { const input = riders[0].input; input.held = true; input.downAt = performance.now(); }
});
addEventListener('pointermove', e => {
  if (e.pointerType === 'touch') {
    const r = riders.find(r => r.touch && r.touch.id === e.pointerId); if (!r) return;
    const { touch, input } = r, dx = e.clientX - touch.x, dy = e.clientY - touch.y;
    if (Math.abs(dx) + Math.abs(dy) > 14) touch.moved = true;
    if (dy > 60 && dy > Math.abs(dx) * 1.5) input.tuckUntil = performance.now() + 900;
    else if (Math.abs(dx) > 10) { input.src = 'mouse'; input.mouse = clamp(touch.u + dx / Math.min(innerWidth / live().length, 900) * 22, -6.6, 6.6); }
    return;
  }
  if (!duo() && Math.abs(e.movementX) + Math.abs(e.movementY) > 0) { const input = riders[0].input; input.src = 'mouse'; input.mouse = clamp((e.clientX / innerWidth - 0.5) * 19, -6.6, 6.6); }
});
addEventListener('pointerup', e => {
  if (e.pointerType === 'touch') { const r = riders.find(r => r.touch && r.touch.id === e.pointerId); if (r) { if (!r.touch.moved && performance.now() - r.touch.at < 350) r.input.jump = true; r.touch = null; } return; }
  const input = riders[0].input; if (input.held) { input.held = false; if (performance.now() - input.downAt < 260) input.jump = true; }
});
addEventListener('pointercancel', e => riders.forEach(r => { if (r.touch && r.touch.id === e.pointerId) r.touch = null; r.input.held = false; }));
addEventListener('contextmenu', e => { if (e.target === canvas) e.preventDefault(); });

/* ================= 카메라 조작 ================= */
const motion = new Motion($('video')); let camTry = 0;
function bones(ctx, W, H, pts, wide, color = '#ffd24a') {
  ctx.lineCap = 'round'; ctx.lineWidth = wide; ctx.strokeStyle = color;
  for (const [a, b] of BONES) if (pts[a][2] > 0.35 && pts[b][2] > 0.35) { ctx.beginPath(); ctx.moveTo(pts[a][0] * W, pts[a][1] * H); ctx.lineTo(pts[b][0] * W, pts[b][1] * H); ctx.stroke(); }
  ctx.fillStyle = '#ff6b4a'; for (const i of [0, 11, 12, 15, 16]) if (pts[i][2] > 0.35) { ctx.beginPath(); ctx.arc(pts[i][0] * W, pts[i][1] * H, wide * 1.1, 0, 7); ctx.fill(); }
}
const pip = $('pipCv').getContext('2d'), big = $('bones').getContext('2d');
const tag = b => {
  const now = performance.now(); if (b.jumps !== b.shown) { b.shown = b.jumps; b.tagUntil = now + 500; }
  return !b.pts ? '안 보여요' : now < b.tagUntil ? '점프' : b.tuck ? '숙이기' : b.steer < -0.25 ? '왼쪽' : b.steer > 0.25 ? '오른쪽' : '';
};
motion.onframe = m => {
  const view = body.dataset.view, v = $('video');
  if (view === 'cam') {
    const w = Math.round(480 * m.aspect); if (big.canvas.width !== w) { big.canvas.width = w; $('mirror').style.aspectRatio = m.aspect; }
    big.clearRect(0, 0, w, 480); for (const b of m.active) if (b.pts) bones(big, w, 480, b.pts, 9, duo() && b.did ? '#35c98d' : undefined); practice(m);
  } else if (view === 'play' || view === 'result') {
    const H = Math.round(320 / m.aspect); if (pip.canvas.height !== H) { pip.canvas.height = H; $('pip').style.aspectRatio = m.aspect; }
    pip.save(); pip.translate(320, 0); pip.scale(-1, 1); pip.drawImage(v, 0, 0, 320, H); pip.restore();
    m.active.forEach((b, i) => { if (b.pts) bones(pip, 320, H, b.pts, 6, i ? '#c9b3ff' : undefined); $('tag' + i).textContent = tag(b); });
  }
};

const PLACE = { none: '카메라 앞에 한 명만 서 주세요. 머리부터 허리까지 보이면 좋아요.', near: '너무 가까워요. 한 걸음 뒤로 가 주세요.', far: '너무 멀어요. 조금 앞으로 와 주세요.', top: '머리가 잘려요. 뒤로 가거나 화면을 세워 주세요.', low: '몸이 아래로 잘려요. 뒤로 가거나 화면을 숙여 주세요.', side: '가운데로 와 주세요.' };
const PLACE2 = { ...PLACE, none: '카메라 앞에 둘이 나란히 서 주세요. 팔이 닿지 않게 떨어지면 좋아요.', side: '점선 자리에 맞춰 한 명씩 서 주세요.' };
const STEP = ['몸을 왼쪽으로 기울여 보세요.', '이번에는 오른쪽으로 기울여 보세요.', '두 팔을 번쩍 들거나 폴짝 뛰어 보세요.', '무릎을 굽혀 몸을 숙여 보세요.'];
let step = -1, okSince = 0, okAt = null;
function setStep(n) {
  step = n; for (const b of motion.bodies) b.did = false;
  $('cam').classList.toggle('cal', n >= 0); [...$('moves').children].forEach((li, i) => { li.className = i < n ? 'done' : i === n ? 'now' : ''; });
  if (n >= 0 && n < 4) { $('camTitle').textContent = '몸 풀기'; $('camMsg').textContent = STEP[n]; $('camSkip').hidden = false; }
}
function practice(m) {
  if ($('mirror').classList.contains('wait')) return;
  const now = performance.now(), bs = m.active;
  if (step < 0) {
    const bad = bs.map(b => b.placing()).filter(p => p !== 'ok'), p = bad.includes('none') ? 'none' : bad[0]; $('mirror').classList.toggle('ok', !p);
    if (p) { okSince = 0; $('camMsg').textContent = (duo() ? PLACE2 : PLACE)[p]; return; }
    const still = okAt && bs.every((b, i) => okAt[i] && Math.hypot(b.body.x - okAt[i].x, b.body.y - okAt[i].y) < b.body.w * 0.15); // 가만히 서 있을 때만 기준으로 삼기
    if (!okSince || !still) { okSince = now; okAt = bs.map(b => ({ ...b.body })); $('camMsg').textContent = '좋아요! 그대로 바르게 서 있어 주세요.'; }
    if (now - okSince > 1300) { for (const b of bs) { b.calibrate(); b.jumps = 0; } sound.tick(); setStep(0); }
    return;
  }
  if (step > 3) return;
  bs.forEach((b, i) => {
    if (!b.pts) return; if (step < 2) b.jumps = 0;
    if (!b.did && [b.steer < -0.55, b.steer > 0.55, b.jumps > 0, b.tuck][step]) { b.did = true; sound.star(step); if (duo()) $('camMsg').textContent = `${NAME[i ? 'mk' : 'dr']} 성공! ${STEP[step]}`; }
  });
  if (bs.every(b => b.did)) { setStep(step + 1); if (step === 4) ready(); }
}
function ready() {
  step = 5; $('camTitle').textContent = '준비 끝!'; $('camMsg').textContent = '바르게 서 주세요. 곧 출발해요.'; $('camSkip').hidden = true;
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
  const id = ++camTry; G.mode = 'cam'; body.classList.add('camera'); show('cam'); setStep(-1); okSince = 0; okAt = null; motion.setPeople(duo() ? 2 : 1); motion.cancelled = false;
  $('mirror').className = 'mirror wait'; $('camTitle').textContent = '카메라 준비'; $('camMsg').textContent = '화면 위쪽에 카메라를 써도 되는지 물어보면 \'허용\'을 눌러 주세요.';
  $('camSkip').hidden = $('camHand').hidden = $('camRetry').hidden = true; $('loadTxt').textContent = '카메라를 켜고 있어요'; $('loadBar').style.width = '0';
  motion.onprogress = v => { $('loadTxt').textContent = v < 1 ? '몸 움직임을 알아보는 파일을 받고 있어요. 처음 한 번은 조금 걸려요.' : '거의 다 됐어요'; $('loadBar').style.width = v * 100 + '%'; };
  try {
    await motion.start(); if (id !== camTry) return;
    $('mirror').classList.remove('wait'); $('camTitle').textContent = '자리 맞추기'; $('camMsg').textContent = (duo() ? PLACE2 : PLACE).none;
  } catch (e) {
    if (id !== camTry) return;
    motion.stop(); $('camTitle').textContent = '카메라를 켜지 못했어요'; $('camMsg').textContent = CAMERR[e.name] || CAMERR[e.message] || '카메라를 켜는 중에 문제가 생겼어요. 다시 해 보거나 마우스·키보드로 타 보세요.';
    $('loadTxt').textContent = ''; $('mirror').classList.remove('wait'); $('camHand').hidden = $('camRetry').hidden = false;
  }
}

/* ================= 화면 흐름 ================= */
let countTimer = 0, resultTimer = 0;
const sync = () => live().forEach((r, i) => { r.clearInput(); r.jumpSeen = motion.bodies[i].jumps; });
const go = () => { phase('run'); for (const r of live()) if (r.state === 'run') r.speed = Math.max(r.speed, 9); sound.music(true); };
function begin() {
  sound.init(); clearTimeout(resultTimer); show('play'); body.classList.remove('paused'); G.phase = 'ready'; newRun(); riders.forEach(r => { r.state = 'ready'; }); phase('ready'); sync(); countdown(go);
}
function countdown(then) {
  clearTimeout(countTimer); let n = 3;
  const tick = () => {
    $('count').innerHTML = n >= 0 ? `<span>${n || '출발!'}</span>` : ''; if (n >= 0) sound.count(n === 0);
    if (n === 0) then(); if (n-- >= 0) countTimer = setTimeout(tick, 850);
  }; tick();
}
function pause(title = '잠깐 멈췄어요', msg = '', auto = false) {
  if (body.dataset.view !== 'play' || (G.phase !== 'run' && G.phase !== 'ready')) return;
  if (G.phase === 'ready' && auto) return;
  clearTimeout(countTimer); $('count').innerHTML = ''; G.phase = 'pause'; G.auto = auto; body.classList.add('paused'); $('pauseTitle').textContent = title; $('pauseMsg').textContent = msg; sound.music(false); sound.ride(0, 0);
  if (!auto) $('resume').focus({ preventScroll: true });
}
function resume() {
  if (G.phase !== 'pause') return; body.classList.remove('paused'); G.phase = 'ready'; sync();
  if (document.activeElement) document.activeElement.blur();
  countdown(go);
}
function home() {
  camTry++; motion.cancelled = true; motion.stop(); clearTimeout(countTimer); clearTimeout(resultTimer); $('count').innerHTML = ''; all('.tip', t => t.classList.remove('on')); sound.music(false); sound.ride(0, 0);
  body.classList.remove('paused', 'camera'); show('home'); riders.forEach(r => { r.state = 'demo'; }); G.phase = 'demo'; newRun(true); riders[0].speed = 13; size(); bestLine();
}
const bestKey = 'mkjSkiBest';
const getBest = () => { try { return JSON.parse(localStorage.getItem(bestKey)) || {}; } catch (e) { return {}; } };
function bestLine() { const b = getBest(), t = []; if (b.cam) t.push(`카메라 ${b.cam}점`); if (b.hand) t.push(`손 조작 ${b.hand}점`); $('best').textContent = t.length ? '최고 기록 ' + t.join(', ') : ''; }
const clockText = t => `${Math.floor(t / 60)}:${String(Math.floor(t % 60)).padStart(2, '0')}`;
function arrive(i) {
  const r = riders[i]; sound.finish(); $('tip' + i).classList.remove('on'); hud();
  if (duo() && G.first === null) { G.first = i; cheer(i, '먼저 도착!'); } else cheer(i, '도착!');
  if (live().some(x => x.state !== 'end')) return;
  G.phase = 'end'; sound.music(false); let rec = false;
  if (!duo()) { const b = getBest(); rec = r.score > (b[G.mode] || 0); if (rec) { b[G.mode] = r.score; try { localStorage.setItem(bestKey, JSON.stringify(b)); } catch (e) {} } }
  resultTimer = setTimeout(() => {
    if (G.phase !== 'end' || body.dataset.view !== 'play') return;
    if (duo()) {
      const [a, b] = riders; $('duoTitle').textContent = a.score === b.score ? '비겼어요!' : `${NAME[a.score > b.score ? 'dr' : 'mk']} 승리!`;
      riders.forEach((x, k) => { const el = $('side' + k); el.classList.toggle('win', x.score > riders[1 - k].score); el.querySelector('.total b').textContent = x.score; el.querySelector('.line').textContent = `별 ${x.stars}개, 깃발 문 ${x.gates}개, ${clockText(x.time)}`; });
    } else {
      $('resScore').textContent = r.score; $('resStar').textContent = `${r.stars} / ${r.starTotal}`; $('resGate').textContent = `${r.gates} / ${r.gateTotal}`; $('resTime').textContent = clockText(r.time); $('resFall').textContent = `${r.falls}번`;
      $('resTitle').textContent = r.falls === 0 ? '한 번도 안 넘어지고 도착!' : '도착!';
    }
    $('result').classList.toggle('new', rec); G.hold = 0; G.armsReset = false; show('result'); if (G.mode === 'hand') [...document.querySelectorAll('.again')].find(b => b.offsetParent).focus({ preventScroll: true });
  }, 2300);
}
if (matchMedia('(hover:none) and (pointer:coarse)').matches) { const b = $('pickHand'); b.children[1].textContent = '손가락'; b.children[2].textContent = '화면을 밀고 톡 쳐서 타요'; }
body.classList.toggle('touchy', navigator.maxTouchPoints > 0);
all('[data-who]', b => { b.onclick = () => setWho(b.dataset.who); });
$('pickCam').onclick = () => { sound.init(); openCam(); };
$('pickHand').onclick = () => { sound.init(); G.mode = 'hand'; body.classList.remove('camera'); show('hand'); $('handGo').focus({ preventScroll: true }); };
$('handGo').onclick = begin; all('.again', b => { b.onclick = begin; }); $('camSkip').onclick = () => { if (step < 4) ready(); };
$('camRetry').onclick = openCam; $('camHand').onclick = () => { camTry++; motion.stop(); $('pickHand').click(); };
$('resume').onclick = resume; $('btnPause').onclick = () => pause();
document.querySelectorAll('[data-home]').forEach(b => { b.onclick = home; });
const mute = () => body.classList.toggle('muted', sound.muted); mute(); $('btnSound').onclick = () => { sound.toggle(); mute(); };
$('btnFull').onclick = () => { const d = document, el = d.documentElement; if (d.fullscreenElement) d.exitFullscreen(); else if (el.requestFullscreen) el.requestFullscreen().catch(() => {}); };
if (!document.documentElement.requestFullscreen) $('btnFull').remove();
document.addEventListener('visibilitychange', () => { if (document.hidden) pause(); });

/* ================= 화면 글자 ================= */
const shown = {};
function hud() {
  const put = (id, v) => { if (shown[id] !== v) { shown[id] = v; $(id).textContent = v; } };
  live().forEach((r, i) => { put('score' + i, String(r.score)); put('combo' + i, r.chain > 1 ? `${r.chain}번 연속` : ''); $('dot' + i).style.left = clamp(r.s / LENGTH, 0, 1) * 100 + '%'; });
  $('wayBar').style.width = $('dot0').style.left; put('time', clockText(Math.max(...live().map(r => r.time))));
}
function cheer(i, t) { const c = $('cheer' + i); c.textContent = t; c.classList.remove('on'); void c.offsetWidth; c.classList.add('on'); }
const tipOff = [];
function tip(i, key) {
  const cam = G.mode === 'cam', two = duo(), coarse = matchMedia('(hover:none) and (pointer:coarse)').matches, up = i ? '↑' : 'W', down = i ? '↓' : 'S';
  const text = {
    star: cam ? '몸을 기울여 별을 모아요' : '왼쪽, 오른쪽으로 움직여 별을 모아요', gate: '깃발 사이로 지나가요',
    log: cam ? '통나무는 두 팔을 번쩍 들거나 뛰어서 넘어요' : coarse ? '통나무는 톡 쳐서 점프로 넘어요' : two ? `통나무는 ${up} 로 점프해요` : '통나무는 클릭이나 스페이스로 점프해요',
    arch: cam ? '낮은 문은 몸을 숙여서 지나가요' : coarse ? '낮은 문은 아래로 쓸어 숙여요' : two ? `낮은 문은 ${down} 를 눌러 숙여요` : '낮은 문은 마우스를 꾹 누르거나 ↓ 로 숙여요',
  }[key], el = $('tip' + i);
  el.textContent = text; el.classList.add('on'); clearTimeout(tipOff[i]); tipOff[i] = setTimeout(() => el.classList.remove('on'), 3400);
}

/* ================= 그리기 ================= */
function size() {
  const n = live().length, W = innerWidth, H = innerHeight;
  live().forEach(r => {
    r.camera.aspect = W / n / H;
    if (G.phase === 'demo' && W > H) r.camera.setViewOffset(W, H, -W * 0.25, 0, W, H); else r.camera.clearViewOffset(); // 첫 화면은 글자 옆에 보이게
    r.camera.updateProjectionMatrix();
  });
  renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 2) * ratio); renderer.setSize(W, H, false);
}
addEventListener('resize', size);
function draw(dt) {
  const list = live(), W = innerWidth, H = innerHeight; renderer.setScissorTest(list.length > 1);
  list.forEach((r, i) => {
    r.draw(dt); const w = W / list.length; renderer.setViewport(i * w, 0, w, H); renderer.setScissor(i * w, 0, w, H); renderer.render(r.scene, r.camera);
  });
}

/* 느린 컴퓨터에서는 그림을 조금씩 가볍게 */
let slowSum = 0, slowN = 0;
function tune(dt) {
  if (document.hidden) return; slowSum += dt; if (++slowN < 90) return; const avg = slowSum / slowN; slowSum = slowN = 0;
  if (avg > 0.027 && level < 3) { level++; if (level === 2) riders.forEach(r => { r.sun.castShadow = false; }); else ratio *= 0.72; size(); }
}

function camWatch(dt) { // 사람이 안 보이면 멈추고, 결과 화면에서는 만세로 다시 시작
  if (G.mode !== 'cam' || !motion.running) return; const bs = motion.active;
  if (G.phase === 'run') {
    const i = bs.findIndex((b, k) => b.lost && riders[k].state === 'run');
    if (i >= 0) pause('어디 있나요?', duo() ? `${NAME[i ? 'mk' : 'dr']} 선수가 카메라 앞으로 돌아오면 이어서 타요.` : '카메라 앞으로 돌아오면 이어서 타요.', true);
  } else if (G.phase === 'pause' && G.auto && bs.every((b, k) => b.pts || riders[k].state === 'end')) resume();
  if (body.dataset.view === 'result') {
    const up = bs.some(b => b.pts && b.armsUp); if (!up) G.armsReset = true;
    G.hold = up && G.armsReset ? (G.hold || 0) + dt : 0; all('.hold b', b => { b.style.width = Math.min(1, G.hold / 1.2) * 100 + '%'; }); if (G.hold > 1.2) begin();
  }
}

function move(dt) {
  if (G.phase === 'pause' || G.phase === 'ready') return;
  for (const r of live()) r.ride(dt);
  if (G.phase === 'demo') { sound.ride(0, 0); if (riders[0].s > LENGTH - 60) { newRun(true); riders[0].speed = 13; } return; }
  hud(); const on = live(); sound.ride(Math.max(...on.map(r => r.speed)), Math.max(...on.map(r => r.state === 'run' && !r.air ? clamp(r.turn / 9, 0.08, 1) : 0)));
}
let last = 0;
function frame(t) {
  const raw = Math.min(0.25, (t - last) / 1000 || 0.016); last = t; const dt = Math.min(raw, 0.05); tune(raw);
  move(dt); camWatch(raw); draw(G.phase === 'pause' ? 0 : dt); requestAnimationFrame(frame);
}
setWho(new URLSearchParams(location.search).get('char') === 'mk' ? 'mk' : 'dr'); home(); requestAnimationFrame(frame);
(document.fonts ? document.fonts.load('88px "Black Han Sans"', '도착') : Promise.resolve()).catch(() => {}).then(() => { bannerReady = true; riders.forEach(r => r.world.paintBanner()); });

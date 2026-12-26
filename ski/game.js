/* 묵은지의 쌩쌩 스키: 화면 흐름, 조작, 규칙 */
import * as T from './vendor/three.min.js';
import { World, LENGTH, cx, base, height, heading, pitch, makeCourse } from './world.js';
import * as mk from './skier.js';
import * as dr from './skier-dr.js';
import { Motion, BONES } from './motion.js';
import { sound } from './sound.js';

const $ = id => document.getElementById(id);
const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
const body = document.body;

/* ================= 그림판 ================= */
const canvas = $('game');
let renderer;
try { renderer = new T.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' }); }
catch (e) { document.querySelector('.ask').textContent = '이 브라우저에서는 3D 화면을 열 수 없어요. 크롬이나 엣지에서 열어 주세요.'; document.querySelector('.picks').remove(); throw e; }
renderer.shadowMap.enabled = true; renderer.shadowMap.type = T.PCFShadowMap;
const scene = new T.Scene(); scene.fog = new T.Fog('#cfe3f8', 70, 235);
const camera = new T.PerspectiveCamera(60, 1, 0.1, 900);
scene.add(new T.HemisphereLight('#cfe2ff', '#b9c4ee', 1.75));
const sun = new T.DirectionalLight('#ffe7c4', 2.3); sun.castShadow = true;
sun.shadow.mapSize.set(1536, 1536); sun.shadow.bias = -0.0006; sun.shadow.normalBias = 0.05;
Object.assign(sun.shadow.camera, { left: -30, right: 30, top: 42, bottom: -22, near: 1, far: 130 });
scene.add(sun, sun.target);

/* 주인공: 마우스도령(그림)이 기본, 주소 끝에 ?char=mk 를 붙이면 묵은지(3D) */
const MK = new URLSearchParams(location.search).get('char') === 'mk';
if (MK) { document.title = '묵은지의 쌩쌩 스키'; $('who').textContent = '묵은지의'; $('resImg').src = 'assets/mk-cheer.webp'; $('resImg').alt = '환호하는 묵은지'; }
const world = new World(scene), skier = (MK ? mk : dr).createSkier();
scene.add(skier.group);

/* 눈가루, 내리는 눈, 스키 자국 */
function dots(n, size, opacity) {
  const c = document.createElement('canvas'); c.width = c.height = 32; const x = c.getContext('2d'), gr = x.createRadialGradient(16, 16, 0, 16, 16, 16);
  gr.addColorStop(0, '#fff'); gr.addColorStop(0.5, '#fff'); gr.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = gr; x.fillRect(0, 0, 32, 32);
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(new Float32Array(n * 3).fill(-9999), 3));
  const p = new T.Points(g, new T.PointsMaterial({ size, map: new T.CanvasTexture(c), transparent: true, opacity, depthWrite: false })); p.frustumCulled = false; scene.add(p); return p;
}
const spray = dots(220, 0.3, 0.95), bits = Array.from({ length: 220 }, () => ({ life: 0, x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0 })); let bitAt = 0;
const flakes = dots(260, 0.13, 0.85), flakePos = Array.from({ length: 260 }, () => [Math.random() * 40, Math.random() * 18, Math.random() * 40]);
function puff(n, x, y, z, side, power) {
  for (let i = 0; i < n; i++) {
    const b = bits[bitAt = (bitAt + 1) % bits.length];
    Object.assign(b, { life: 0.45 + Math.random() * 0.4, x: x + (Math.random() - 0.5) * 0.5, y: y + 0.1, z: z + (Math.random() - 0.5) * 0.9,
      vx: side * power * (0.5 + Math.random()) + (Math.random() - 0.5) * 1.5, vy: (0.6 + Math.random()) * power * 0.7, vz: -G.speed * 0.5 + (Math.random() - 0.5) * 2 });
  }
}
const TR = 70, trailGeo = new T.BufferGeometry(), trail = []; {
  trailGeo.setAttribute('position', new T.BufferAttribute(new Float32Array(TR * 4 * 3), 3));
  const idx = []; for (let i = 0; i < TR - 1; i++) for (const o of [0, 2]) { const a = i * 4 + o, b = a + 4; idx.push(a, a + 1, b, b, a + 1, b + 1); } trailGeo.setIndex(idx);
  const m = new T.Mesh(trailGeo, new T.MeshBasicMaterial({ color: '#8fa8dc', transparent: true, opacity: 0.55, side: T.DoubleSide, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3 })); m.frustumCulled = false; scene.add(m);
}

/* ================= 상태 ================= */
const today = new Date(), seed = today.getFullYear() * 10000 + (today.getMonth() + 1) * 100 + today.getDate();
const G = { state: 'demo', mode: 'hand', s: 0, u: 0, uv: 0, h: 0, vy: 0, air: false, speed: 0, time: 0, crash: 0, safe: 0, next: 0, items: [] };
let ratio = 1, clock = 0, shake = 0;

function newRun(demo) {
  Object.assign(G, { s: 8, u: 0, uv: 0, h: 0, vy: 0, air: false, speed: 0, time: 0, crash: 0, safe: 0, next: 0, score: 0, stars: 0, gates: 0, falls: 0, chain: 0, tuck: false, starRun: 0, tips: new Set(), aim: 0 });
  G.items = makeCourse(demo ? 77 : seed); G.starTotal = G.items.filter(i => i.type === 'star').length; G.gateTotal = G.items.filter(i => i.type === 'gate').length;
  world.setCourse(G.items); trail.length = 0; hud();
}
function show(view) { body.dataset.view = view; }

/* ================= 손 조작 ================= */
const input = { keys: new Set(), src: 'key', mouse: 0, jump: false, tuckUntil: 0, downAt: 0, held: false };
const KEY = { ArrowLeft: 'l', KeyA: 'l', ArrowRight: 'r', KeyD: 'r', ArrowDown: 'd', KeyS: 'd', ArrowUp: 'u', KeyW: 'u', Space: 'u' };
addEventListener('keydown', e => {
  if (e.code === 'Escape' || e.code === 'KeyP') { if (body.classList.contains('paused')) resume(); else pause(); return; }
  const k = KEY[e.code]; if (!k || body.dataset.view !== 'play' || body.classList.contains('paused')) return;
  e.preventDefault(); if (e.repeat) return;
  input.keys.add(k); if (k === 'u') input.jump = true; if (k === 'l' || k === 'r') input.src = 'key';
});
addEventListener('keyup', e => { const k = KEY[e.code]; if (k) input.keys.delete(k); });
addEventListener('blur', () => { input.keys.clear(); input.held = false; });
let touch = null;
canvas.addEventListener('pointerdown', e => {
  if (e.pointerType === 'touch') { touch = { id: e.pointerId, x: e.clientX, y: e.clientY, u: G.u, at: performance.now(), moved: false }; return; }
  if (e.button === 0) { input.held = true; input.downAt = performance.now(); }
});
addEventListener('pointermove', e => {
  if (e.pointerType === 'touch') {
    if (!touch || e.pointerId !== touch.id) return; const dx = e.clientX - touch.x, dy = e.clientY - touch.y;
    if (Math.abs(dx) + Math.abs(dy) > 14) touch.moved = true;
    if (dy > 60 && dy > Math.abs(dx) * 1.5) input.tuckUntil = performance.now() + 900;
    else if (Math.abs(dx) > 10) { input.src = 'mouse'; input.mouse = clamp(touch.u + dx / Math.min(innerWidth, 900) * 22, -6.6, 6.6); }
    return;
  }
  if (Math.abs(e.movementX) + Math.abs(e.movementY) > 0) { input.src = 'mouse'; input.mouse = clamp((e.clientX / innerWidth - 0.5) * 19, -6.6, 6.6); }
});
addEventListener('pointerup', e => {
  if (e.pointerType === 'touch') { if (touch && e.pointerId === touch.id) { if (!touch.moved && performance.now() - touch.at < 350) input.jump = true; touch = null; } return; }
  if (input.held) { input.held = false; if (performance.now() - input.downAt < 260) input.jump = true; }
});
addEventListener('pointercancel', () => { touch = null; input.held = false; });
addEventListener('contextmenu', e => { if (e.target === canvas) e.preventDefault(); });

/* ================= 카메라 조작 ================= */
const motion = new Motion($('video')); let jumpSeen = 0, camTry = 0;
function bones(ctx, W, H, pts, wide) {
  ctx.lineCap = 'round'; ctx.lineWidth = wide; ctx.strokeStyle = '#ffd24a';
  for (const [a, b] of BONES) if (pts[a][2] > 0.35 && pts[b][2] > 0.35) { ctx.beginPath(); ctx.moveTo(pts[a][0] * W, pts[a][1] * H); ctx.lineTo(pts[b][0] * W, pts[b][1] * H); ctx.stroke(); }
  ctx.fillStyle = '#ff6b4a'; for (const i of [0, 11, 12, 15, 16]) if (pts[i][2] > 0.35) { ctx.beginPath(); ctx.arc(pts[i][0] * W, pts[i][1] * H, wide * 1.1, 0, 7); ctx.fill(); }
}
const pip = $('pipCv').getContext('2d'), big = $('bones').getContext('2d');
let tagUntil = 0;
motion.onframe = m => {
  const view = body.dataset.view, v = $('video');
  if (view === 'cam') {
    const w = Math.round(480 * m.aspect); if (big.canvas.width !== w) { big.canvas.width = w; $('mirror').style.aspectRatio = m.aspect; }
    big.clearRect(0, 0, w, 480); if (m.pts) bones(big, w, 480, m.pts, 9); practice(m);
  } else if (view === 'play' || view === 'result') {
    const H = Math.round(320 / m.aspect); if (pip.canvas.height !== H) { pip.canvas.height = H; $('pip').style.aspectRatio = m.aspect; }
    pip.save(); pip.translate(320, 0); pip.scale(-1, 1); pip.drawImage(v, 0, 0, 320, H); pip.restore();
    if (m.pts) bones(pip, 320, H, m.pts, 6);
    const now = performance.now(); if (m.jumps !== m.shown) { m.shown = m.jumps; tagUntil = now + 500; }
    $('pipTxt').textContent = !m.pts ? '안 보여요' : now < tagUntil ? '점프' : m.tuck ? '숙이기' : m.steer < -0.25 ? '왼쪽' : m.steer > 0.25 ? '오른쪽' : '';
  }
};

const PLACE = { none: '카메라 앞에 한 명만 서 주세요. 머리부터 허리까지 보이면 좋아요.', near: '너무 가까워요. 한 걸음 뒤로 가 주세요.', far: '너무 멀어요. 조금 앞으로 와 주세요.', top: '머리가 잘려요. 뒤로 가거나 화면을 세워 주세요.', low: '몸이 아래로 잘려요. 뒤로 가거나 화면을 숙여 주세요.', side: '가운데로 와 주세요.' };
const STEP = ['몸을 왼쪽으로 기울여 보세요.', '이번에는 오른쪽으로 기울여 보세요.', '두 팔을 번쩍 들거나 폴짝 뛰어 보세요.', '무릎을 굽혀 몸을 숙여 보세요.'];
let step = -1, okSince = 0, okAt = null;
function setStep(n) {
  step = n; $('cam').classList.toggle('cal', n >= 0); [...$('moves').children].forEach((li, i) => { li.className = i < n ? 'done' : i === n ? 'now' : ''; });
  if (n >= 0 && n < 4) { $('camTitle').textContent = '몸 풀기'; $('camMsg').textContent = STEP[n]; $('camSkip').hidden = false; }
}
function practice(m) {
  if ($('mirror').classList.contains('wait')) return;
  const now = performance.now();
  if (step < 0) {
    const p = m.placing(); $('mirror').classList.toggle('ok', p === 'ok');
    if (p !== 'ok') { okSince = 0; $('camMsg').textContent = PLACE[p]; return; }
    const B = m.body, still = okAt && Math.hypot(B.x - okAt.x, B.y - okAt.y) < B.w * 0.15; // 가만히 서 있을 때만 기준으로 삼기
    if (!okSince || !still) { okSince = now; okAt = { ...B }; $('camMsg').textContent = '좋아요! 그대로 바르게 서 있어 주세요.'; }
    if (now - okSince > 1300) { m.calibrate(); m.jumps = 0; sound.tick(); setStep(0); }
    return;
  }
  if (!m.pts) return;
  const done = [m.steer < -0.55, m.steer > 0.55, m.jumps > 0, m.tuck][step];
  if (step < 2) m.jumps = 0;
  if (done) { sound.star(step); setStep(step + 1); if (step === 4) ready(); }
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
  const id = ++camTry; G.mode = 'cam'; body.classList.add('camera'); show('cam'); setStep(-1); okSince = 0; motion.reset(); motion.cancelled = false;
  $('mirror').className = 'mirror wait'; $('camTitle').textContent = '카메라 준비'; $('camMsg').textContent = '화면 위쪽에 카메라를 써도 되는지 물어보면 \'허용\'을 눌러 주세요.';
  $('camSkip').hidden = $('camHand').hidden = $('camRetry').hidden = true; $('loadTxt').textContent = '카메라를 켜고 있어요'; $('loadBar').style.width = '0';
  motion.onprogress = v => { $('loadTxt').textContent = v < 1 ? '몸 움직임을 알아보는 파일을 받고 있어요. 처음 한 번은 조금 걸려요.' : '거의 다 됐어요'; $('loadBar').style.width = v * 100 + '%'; };
  try {
    await motion.start(); if (id !== camTry) return;
    $('mirror').classList.remove('wait'); $('camTitle').textContent = '자리 맞추기'; $('camMsg').textContent = PLACE.none;
  } catch (e) {
    if (id !== camTry) return;
    motion.stop(); $('camTitle').textContent = '카메라를 켜지 못했어요'; $('camMsg').textContent = CAMERR[e.name] || CAMERR[e.message] || '카메라를 켜는 중에 문제가 생겼어요. 다시 해 보거나 마우스·키보드로 타 보세요.';
    $('loadTxt').textContent = ''; $('mirror').classList.remove('wait'); $('camHand').hidden = $('camRetry').hidden = false;
  }
}

/* ================= 화면 흐름 ================= */
let countTimer = 0;
function begin() {
  sound.init(); show('play'); body.classList.remove('paused'); newRun(); G.state = 'ready'; jumpSeen = motion.jumps; input.jump = false; input.src = 'key'; input.keys.clear();
  canvas.focus({ preventScroll: true }); countdown(() => { G.state = 'run'; G.speed = 9; sound.music(true); });
}
function countdown(then) {
  clearTimeout(countTimer); let n = 3;
  const tick = () => {
    $('count').innerHTML = n >= 0 ? `<span>${n || '출발!'}</span>` : ''; if (n >= 0) sound.count(n === 0);
    if (n === 0) then(); if (n-- >= 0) countTimer = setTimeout(tick, 850);
  }; tick();
}
function pause(title = '잠깐 멈췄어요', msg = '', auto = false) {
  if (body.dataset.view !== 'play' || (G.state !== 'run' && G.state !== 'ready')) return;
  if (G.state === 'ready' && auto) return;
  clearTimeout(countTimer); $('count').innerHTML = ''; G.state = 'pause'; G.auto = auto; body.classList.add('paused'); $('pauseTitle').textContent = title; $('pauseMsg').textContent = msg; sound.music(false); sound.ride(0, 0);
  if (!auto) $('resume').focus({ preventScroll: true });
}
function resume() {
  if (G.state !== 'pause') return; body.classList.remove('paused'); G.state = 'ready'; input.keys.clear(); input.jump = false; jumpSeen = motion.jumps;
  if (document.activeElement) document.activeElement.blur();
  countdown(() => { G.state = 'run'; G.speed = Math.max(G.speed, 9); sound.music(true); });
}
function home() {
  camTry++; motion.cancelled = true; motion.stop(); clearTimeout(countTimer); $('count').innerHTML = ''; $('tip').classList.remove('on'); sound.music(false); sound.ride(0, 0);
  body.classList.remove('paused', 'camera'); show('home'); G.state = 'demo'; newRun(true); G.speed = 13; bestLine();
}
const bestKey = 'mkjSkiBest';
const getBest = () => { try { return JSON.parse(localStorage.getItem(bestKey)) || {}; } catch (e) { return {}; } };
function bestLine() { const b = getBest(), t = []; if (b.cam) t.push(`카메라 ${b.cam}점`); if (b.hand) t.push(`손 조작 ${b.hand}점`); $('best').textContent = t.length ? '최고 기록 ' + t.join(', ') : ''; }
const clockText = t => `${Math.floor(t / 60)}:${String(Math.floor(t % 60)).padStart(2, '0')}`;
function arrive() {
  G.state = 'end'; G.endAt = clock; sound.finish(); sound.music(false); cheer('도착!'); $('tip').classList.remove('on');
  G.score += Math.max(0, Math.round((100 - G.time) * 10)); hud();
  const b = getBest(), rec = G.score > (b[G.mode] || 0); if (rec) { b[G.mode] = G.score; try { localStorage.setItem(bestKey, JSON.stringify(b)); } catch (e) {} }
  setTimeout(() => {
    if (G.state !== 'end' || body.dataset.view !== 'play') return;
    $('resScore').textContent = G.score; $('resStar').textContent = `${G.stars} / ${G.starTotal}`; $('resGate').textContent = `${G.gates} / ${G.gateTotal}`; $('resTime').textContent = clockText(G.time); $('resFall').textContent = `${G.falls}번`;
    $('resTitle').textContent = G.falls === 0 ? '한 번도 안 넘어지고 도착!' : '도착!'; $('result').classList.toggle('new', rec); G.hold = 0; G.armsReset = false; show('result'); if (G.mode === 'hand') $('again').focus({ preventScroll: true });
  }, 2300);
}
if (matchMedia('(hover:none) and (pointer:coarse)').matches) { const b = $('pickHand'); b.children[1].textContent = '손가락'; b.children[2].textContent = '화면을 밀고 톡 쳐서 타요'; }
$('pickCam').onclick = () => { sound.init(); openCam(); };
$('pickHand').onclick = () => { sound.init(); G.mode = 'hand'; body.classList.remove('camera'); show('hand'); $('handGo').focus({ preventScroll: true }); };
$('handGo').onclick = begin; $('again').onclick = begin; $('camSkip').onclick = () => { if (step < 4) ready(); };
$('camRetry').onclick = openCam; $('camHand').onclick = () => { camTry++; motion.stop(); $('pickHand').click(); };
$('resume').onclick = resume; $('btnPause').onclick = () => pause();
document.querySelectorAll('[data-home]').forEach(b => { b.onclick = home; });
const mute = () => body.classList.toggle('muted', sound.muted); mute(); $('btnSound').onclick = () => { sound.toggle(); mute(); };
$('btnFull').onclick = () => { const d = document, el = d.documentElement; if (d.fullscreenElement) d.exitFullscreen(); else if (el.requestFullscreen) el.requestFullscreen().catch(() => {}); };
if (!document.documentElement.requestFullscreen) $('btnFull').remove();
document.addEventListener('visibilitychange', () => { if (document.hidden) pause(); });

/* ================= 화면 글자 ================= */
let shown = {};
function hud() {
  const p = clamp(G.s / LENGTH, 0, 1) * 100;
  const put = (id, v) => { if (shown[id] !== v) { shown[id] = v; $(id).textContent = v; } };
  put('score', String(G.score)); put('time', clockText(G.time)); put('combo', G.chain > 1 ? `${G.chain}번 연속` : ''); $('wayBar').style.width = $('wayDot').style.left = p + '%';
}
function cheer(t) { const c = $('cheer'); c.textContent = t; c.classList.remove('on'); void c.offsetWidth; c.classList.add('on'); }
let tipOff = 0;
function tip(key) {
  if (G.tips.has(key)) return; G.tips.add(key); const cam = G.mode === 'cam', coarse = matchMedia('(hover:none) and (pointer:coarse)').matches;
  const text = { star: cam ? '몸을 기울여 별을 모아요' : '왼쪽, 오른쪽으로 움직여 별을 모아요', gate: '깃발 사이로 지나가요', log: cam ? '통나무는 두 팔을 번쩍 들거나 뛰어서 넘어요' : coarse ? '통나무는 톡 쳐서 점프로 넘어요' : '통나무는 클릭이나 스페이스로 점프해요', arch: cam ? '낮은 문은 몸을 숙여서 지나가요' : coarse ? '낮은 문은 아래로 쓸어 숙여요' : '낮은 문은 마우스를 꾹 누르거나 ↓ 로 숙여요' }[key];
  $('tip').textContent = text; $('tip').classList.add('on'); clearTimeout(tipOff); tipOff = setTimeout(() => $('tip').classList.remove('on'), 3400);
}

/* ================= 규칙 ================= */
function add(n) { if (G.state === 'run') G.score += n; }
function jump(v = 8.6) { if (G.air || G.crash) return; G.air = true; G.vy = v; if (G.state === 'run') sound.jump(); }
function fall() {
  if (G.crash || G.safe > 0) return; G.crash = 0.001; G.falls++; G.chain = 0; G.starRun = 0; G.air = false; G.vy = 0; shake = 0.5; sound.crash(); cheer('어이쿠!');
  puff(50, skier.group.position.x, skier.group.position.y, skier.group.position.z, 0, 4);
}
function good(name, n) { G.chain++; const bonus = n + Math.min(G.chain - 1, 5) * 10; add(bonus); cheer(name); }
function pass(it) {
  const d = Math.abs(G.u - it.u), play = G.state === 'run';
  if (it.type === 'star') {
    if (d < 1.15 && Math.abs(it.h - G.h) < 1.25) { it.got = true; world.remove(it); G.stars++; G.starRun++; add(10); if (play) sound.star(G.starRun - 1); } else G.starRun = 0;
    return;
  }
  if (it.type === 'gate') { if (d < 2.35) { G.gates++; world.passGate(it); if (play) { sound.gate(); good('통과!', 50); } } else G.chain = 0; return; }
  if (it.type === 'ramp') { if (d < 1.9 && !G.air) { jump(12.5); if (play) good('날아라!', 30); } return; }
  if (!play) return;
  if (it.type === 'log') { if (d < 2.75) { if (G.h > 0.4) { sound.trick(); good('훌쩍!', 40); } else fall(); } return; }
  if (it.type === 'arch') { if (d < 2.85 && !(d > 2.45 && G.tuck)) { if (G.tuck && G.h < 0.3) { sound.trick(); good('쏙!', 40); } else fall(); } return; }
  const r = it.type === 'tree' ? 0.85 : it.type === 'rock' ? 1.1 : 0.95, top = it.type === 'rock' ? 0.9 : 9;
  if (d < r && G.h < top) fall();
}

function control(dt) {
  if (G.state === 'demo' || G.state === 'end') { // 저절로 타기
    let a = 0; if (G.state === 'demo') { const t = G.items.find(i => i.s > G.s + 3 && (i.type === 'star' || i.type === 'gate')); a = t ? t.u : 0;
      for (const i of G.items) if (i.s > G.s && i.s < G.s + 16 && ['tree', 'rock', 'snowman'].includes(i.type) && Math.abs(i.u - a) < 1.5) a = i.u + (G.u > i.u ? 2 : -2);
      const o = G.items.find(i => i.s > G.s && ['log', 'arch'].includes(i.type)); if (o && Math.abs(o.u - G.u) < 2.8) { if (o.type === 'log' && o.s - G.s < 5.5) jump(); G.tuck = o.type === 'arch' && o.s - G.s < 12; } else G.tuck = false; }
    G.aim += (a - G.aim) * (1 - Math.exp(-dt * 5)); return clamp((G.aim - G.u) * 5, -9, 9);
  }
  if (G.state !== 'run') return 0;
  if (G.mode === 'cam') {
    if (motion.jumps !== jumpSeen) { jumpSeen = motion.jumps; jump(); }
    G.tuck = motion.tuck;
    return clamp((motion.steer * 6.6 - G.u) * 6.5, -14, 14);
  }
  if (input.jump) { input.jump = false; jump(); }
  const now = performance.now();
  G.tuck = input.keys.has('d') || now < input.tuckUntil || (input.held && now - input.downAt >= 260);
  if (input.src === 'mouse' && !input.keys.has('l') && !input.keys.has('r')) return clamp((input.mouse - G.u) * 7, -14, 14);
  return ((input.keys.has('r') ? 1 : 0) - (input.keys.has('l') ? 1 : 0)) * 10;
}

function ride(dt) {
  const run = G.state === 'run', end = G.state === 'end';
  if (run) G.time += dt;
  const want = control(dt);
  let top = G.state === 'demo' ? 13 : 15 + 8 * G.s / LENGTH; if (G.tuck && !G.air) top += 4;
  if (end) top = Math.max(0, 15 * (1 - (G.s - LENGTH) / 26));
  if (G.crash) { G.crash += dt / 1.05; top = 3; if (G.crash >= 1) { G.crash = 0; G.safe = 1.6; } }
  G.safe = Math.max(0, G.safe - dt);
  G.speed += (top - G.speed) * (1 - Math.exp(-dt * (G.crash ? 5 : end ? 6 : 1.3)));
  G.uv += ((G.crash ? 0 : want) - G.uv) * (1 - Math.exp(-dt * (G.air ? 6 : 11)));
  G.u = clamp(G.u + G.uv * dt, -6.9, 6.9); if (Math.abs(G.u) >= 6.9) G.uv *= 0.5;
  const before = G.s; G.s += G.speed * dt;
  if (G.air) { G.h += G.vy * dt; G.vy -= 21 * dt; if (G.h <= 0) { G.h = 0; G.air = false; if (run) sound.land(); puff(22, skier.group.position.x, skier.group.position.y, skier.group.position.z, 0, 2.6); } }
  while (G.next < G.items.length && G.items[G.next].s <= G.s) { const it = G.items[G.next++]; if (it.s > before - 1) pass(it); }
  if (run) {
    if (G.s > 22) tip('star');
    for (let i = G.next; i < G.items.length && G.items[i].s < G.s + 32; i++) { const t = G.items[i].type; if (t === 'gate' || t === 'log' || t === 'arch') tip(t); }
    if (G.s >= LENGTH) arrive();
  }
  if (G.state === 'demo' && G.s > LENGTH - 60) { newRun(true); G.speed = 13; }
  // 눈가루와 자국
  const p = skier.group.position, turn = Math.abs(G.uv);
  if (!G.air && turn > 3 && G.speed > 5 && Math.random() < dt * 60) puff(turn > 6 ? 3 : 1, p.x, p.y, p.z + 0.4, -Math.sign(G.uv), 1.6 + turn * 0.12);
  if (G.speed > 1 && (!trail.length || G.s - trail[0].s > 0.55)) { trail.unshift({ s: G.s - 0.5, u: G.u, up: G.air || !!G.crash }); if (trail.length > TR) trail.pop(); }
  sound.ride(run || end ? G.speed : 0, run && !G.air ? clamp(turn / 9, 0.08, 1) : 0);
}

function drawTrail() {
  const a = trailGeo.attributes.position; let k = 0;
  for (let i = 0; i < TR; i++) { const t = trail[Math.min(i, trail.length - 1)]; for (const o of [-0.26, -0.13, 0.13, 0.26]) { if (!t) a.setXYZ(k++, 0, -999, 0); else a.setXYZ(k++, cx(t.s) + t.u + (t.up ? 0 : o), base(t.s) + (t.up ? -0.5 : 0.035), -t.s); } }
  a.needsUpdate = true;
}

/* ================= 그리기 ================= */
const look = new T.Vector3(), cam = new T.Vector3(); let camU = 0, wasDemo = null;
function draw(dt) {
  clock += dt; const demo = G.state === 'demo', p = skier.group.position;
  p.set(cx(G.s) + G.u, base(G.s) + G.h, -G.s); skier.group.rotation.set(pitch(G.s) * (G.air ? 0.4 : 1), heading(G.s), 0, 'YXZ');
  const readArms = G.mode === 'cam' && G.state !== 'demo' && motion.running && motion.pts ? motion.arms : null;
  skier.update({ lean: clamp(G.uv / 9, -1, 1), tuck: G.tuck, air: G.air, crash: G.crash, speed: G.speed, arms: readArms, cheer: G.state === 'end', h: G.h }, dt);
  camU += (G.u * (demo ? 0.95 : 0.72) - camU) * (1 - Math.exp(-dt * 6));
  const tall = camera.aspect < 1 ? 1.5 : 1, bs = G.s - 6.6 * tall;
  cam.set(cx(bs) + camU, base(bs) + 3.1 * tall + G.h * 0.35, -bs);
  look.set(cx(G.s + 9) + camU * 0.9, base(G.s + 9) + 1.5 + G.h * 0.3, -(G.s + 9));
  if (demo !== wasDemo) { wasDemo = demo; size(); }
  if (shake > 0) { shake -= dt; cam.x += (Math.random() - 0.5) * shake * 0.6; cam.y += (Math.random() - 0.5) * shake * 0.6; }
  camera.position.copy(cam); camera.lookAt(look); camera.rotateZ(-clamp(G.uv / 9, -1, 1) * 0.035);
  const fov = (camera.aspect < 1 ? 70 : 58) + clamp(G.speed - 12, 0, 14) * 0.7; if (Math.abs(fov - camera.fov) > 0.05) { camera.fov += (fov - camera.fov) * (1 - Math.exp(-dt * 4)); camera.updateProjectionMatrix(); }
  sun.target.position.set(cx(G.s + 14), base(G.s + 14), -(G.s + 14)); sun.position.copy(sun.target.position).add(look.set(-36, 40, 14));
  world.update(G.s, clock, camera.position);
  drawTrail();
  const a = spray.geometry.attributes.position; bits.forEach((b, i) => { if (b.life > 0) { b.life -= dt; b.vy -= 8 * dt; b.x += b.vx * dt; b.y += b.vy * dt; b.z += b.vz * dt; a.setXYZ(i, b.x, b.life > 0 ? b.y : -9999, b.z); } }); a.needsUpdate = true;
  const f = flakes.geometry.attributes.position, wrap = (v, c, r) => ((v - c + r / 2) % r + r) % r + c - r / 2; flakePos.forEach((q, i) => { q[1] -= dt * 1.6; q[0] += Math.sin(clock + i) * dt * 0.5; f.setXYZ(i, wrap(q[0], cam.x, 40), wrap(q[1], cam.y, 18), wrap(q[2], cam.z - 16, 40)); }); f.needsUpdate = true;
  renderer.render(scene, camera);
}
function size() {
  camera.aspect = innerWidth / innerHeight;
  if (wasDemo && camera.aspect > 1) camera.setViewOffset(innerWidth, innerHeight, -innerWidth * 0.25, 0, innerWidth, innerHeight); else camera.clearViewOffset(); // 첫 화면은 글자 옆에 보이게
  camera.updateProjectionMatrix(); renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 2) * ratio); renderer.setSize(innerWidth, innerHeight, false);
}
addEventListener('resize', size); size();

/* 느린 컴퓨터에서는 그림을 조금씩 가볍게 */
let slowSum = 0, slowN = 0, level = 0;
function tune(dt) {
  if (document.hidden) return; slowSum += dt; if (++slowN < 90) return; const avg = slowSum / slowN; slowSum = slowN = 0;
  if (avg > 0.027 && level < 3) { level++; if (level === 2) { sun.castShadow = false; } else ratio *= 0.72; size(); }
}

function camWatch(dt) { // 사람이 안 보이면 멈추고, 결과 화면에서는 만세로 다시 시작
  if (G.mode !== 'cam' || !motion.running) return;
  if (G.state === 'run' && motion.lost) pause('어디 있나요?', '카메라 앞으로 돌아오면 이어서 타요.', true);
  else if (G.state === 'pause' && G.auto && motion.pts) resume();
  if (body.dataset.view === 'result') {
    const up = motion.pts && motion.armsUp; if (!up) G.armsReset = true;
    G.hold = up && G.armsReset ? (G.hold || 0) + dt : 0; $('holdBar').style.width = Math.min(1, G.hold / 1.2) * 100 + '%'; if (G.hold > 1.2) begin();
  }
}

let last = 0;
function frame(t) {
  const raw = Math.min(0.25, (t - last) / 1000 || 0.016); last = t; const dt = Math.min(raw, 0.05); tune(raw);
  if (G.state === 'run' || G.state === 'demo' || G.state === 'end') ride(dt);
  if (G.state === 'run') hud();
  camWatch(raw); draw(G.state === 'pause' ? 0 : dt); requestAnimationFrame(frame);
}
home(); requestAnimationFrame(frame);
(document.fonts ? document.fonts.load('88px "Black Han Sans"', '도착') : Promise.resolve()).catch(() => {}).then(() => world.paintBanner());

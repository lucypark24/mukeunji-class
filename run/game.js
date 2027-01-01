/* 불꽃 묵은지 달리기: 화면 흐름과 조작. 규칙과 그림은 race.js */
import { Race, GOAL, LEG, COLORS, clamp } from './race.js';
import { Motion, BONES } from '../ski/motion.js';
import { ArmBody } from './arm-body.js';
import { sound } from './sound.js';

const $ = id => document.getElementById(id);
const body = document.body, all = (q, f) => document.querySelectorAll(q).forEach(f);

/* ================= 상태 ================= */
const canvas = $('game'), pen = canvas.getContext('2d', { alpha: false });
const G = { phase: 'demo', mode: 'hand', game: 'solo' }; // phase: demo, ready, run, rest, pause, end
const R = { teams: 4, people: 4, team: 0, runner: 0, done: [] }; // 이어달리기
let match = null; match = new Race({ cheer, tip, hud, over, leg });
let ratio = 1, level = 0;
function phase(p) { G.phase = match.state = p; size(); }
function show(view) { body.dataset.view = view; }

/* ================= 손 조작: 좌우로 한 번 바뀔 때마다 한 걸음 ================= */
const HAND_TOP = 10; // 1초에 이만큼 흔들면 가장 빠름
const hand = { taps: [], n: 0, key: '', x: null, dir: 0, side: 0 };
function tap() { if (G.phase !== 'run') return; hand.taps.push(performance.now()); hand.n++; }
function handPower() { const now = performance.now(); while (hand.taps.length && now - hand.taps[0] > 800) hand.taps.shift(); return Math.min(1, hand.taps.length / 0.8 / HAND_TOP); }
const KEY = { ArrowLeft: 'l', KeyA: 'l', ArrowRight: 'r', KeyD: 'r' };
addEventListener('keydown', e => {
  if (e.code === 'Escape' || e.code === 'KeyP') { if (body.classList.contains('paused')) resume(); else pause(); return; }
  const k = KEY[e.code]; if (!k || body.dataset.view !== 'play' || body.classList.contains('paused')) return;
  e.preventDefault(); if (!e.repeat && G.mode === 'hand' && k !== hand.key) { hand.key = k; tap(); }
});
addEventListener('pointermove', e => {
  if (G.mode !== 'hand' || G.phase !== 'run') return; const x = e.clientX, far = Math.max(18, innerWidth * 0.025); if (hand.x == null) { hand.x = x; return; }
  const d = x - hand.x; if (hand.dir && d * hand.dir > 0) hand.x = x; else if (Math.abs(d) > far) { hand.dir = Math.sign(d); hand.x = x; tap(); }
});
canvas.addEventListener('pointerdown', e => { if (G.mode !== 'hand' || e.pointerType === 'mouse') return; hand.x = e.clientX; hand.dir = 0; const s = e.clientX < innerWidth / 2 ? 1 : 2; if (s !== hand.side) { hand.side = s; tap(); } }); // 두 손가락으로 번갈아 두드려도 돼요
addEventListener('contextmenu', e => { if (e.target === canvas) e.preventDefault(); });

/* ================= 카메라 조작 ================= */
const motion = new Motion($('video')), me = motion.me = new ArmBody(); let camTry = 0;
function bones(ctx, W, H, pts, wide) {
  ctx.lineCap = 'round'; ctx.lineWidth = wide; ctx.strokeStyle = '#ffd24a';
  for (const [a, b] of BONES) if (pts[a][2] > 0.35 && pts[b][2] > 0.35) { ctx.beginPath(); ctx.moveTo(pts[a][0] * W, pts[a][1] * H); ctx.lineTo(pts[b][0] * W, pts[b][1] * H); ctx.stroke(); }
  ctx.fillStyle = '#ff6b4a'; for (const i of [0, 11, 12, 15, 16]) if (pts[i][2] > 0.35) { ctx.beginPath(); ctx.arc(pts[i][0] * W, pts[i][1] * H, wide * 1.1, 0, 7); ctx.fill(); }
}
const pip = $('pipCv').getContext('2d'), big = $('bones').getContext('2d');
motion.onframe = m => {
  const view = body.dataset.view, v = $('video');
  if (view === 'cam') {
    const w = Math.round(480 * m.aspect); if (big.canvas.width !== w) { big.canvas.width = w; $('mirror').style.aspectRatio = m.aspect; }
    big.clearRect(0, 0, w, 480); if (me.pts) bones(big, w, 480, me.pts, 9); practice();
  } else if (view === 'play' || view === 'result' || view === 'next') {
    const H = Math.round(320 / m.aspect); if (pip.canvas.height !== H) { pip.canvas.height = H; $('pip').style.aspectRatio = m.aspect; }
    pip.save(); pip.translate(320, 0); pip.scale(-1, 1); pip.drawImage(v, 0, 0, 320, H); pip.restore();
    if (me.pts) bones(pip, 320, H, me.pts, 6); $('tag').textContent = me.pts ? '' : '안 보여요';
  }
};

const PLACE = { none: '카메라 앞에 한 명만 있어 주세요. 앉아서 해도 돼요.', near: '너무 가까워요. 몸이나 의자를 조금 뒤로 빼 주세요.', far: '너무 멀어요. 조금 앞으로 와 주세요.', top: '머리가 잘려요. 뒤로 가거나 화면을 세워 주세요.', low: '몸이 아래로 잘려요. 뒤로 가거나 화면을 숙여 주세요.', side: '가운데로 와 주세요.' };
let step = -1, okSince = 0, okAt = null, warm = 0, warmT = 0;
function setStep(n) {
  step = n; $('cam').classList.toggle('cal', n >= 0);
  if (n === 0) { warm = 0; warmT = performance.now(); $('camTitle').textContent = '몸 풀기'; $('camMsg').textContent = '달리기하듯 두 팔을 앞뒤로 마구 흔들어 보세요. 막대가 차오르면 시작해요.'; $('camSkip').hidden = false; }
}
function practice() {
  if ($('mirror').classList.contains('wait')) return; const now = performance.now();
  if (step < 0) {
    const p = me.placing(); $('mirror').classList.toggle('ok', p === 'ok');
    if (p !== 'ok') { okSince = 0; $('camMsg').textContent = PLACE[p]; return; }
    const still = okAt && Math.hypot(me.body.x - okAt.x, me.body.y - okAt.y) < me.body.w * 0.15;
    if (!okSince || !still) { okSince = now; okAt = { ...me.body }; $('camMsg').textContent = '좋아요! 그대로 가만히 있어 주세요.'; }
    if (now - okSince > 1300) { me.calibrate(); sound.tick(); setStep(0); } return;
  }
  const dt = Math.min(0.3, (now - warmT) / 1000); warmT = now; $('warmBar').style.transform = `scaleX(${me.power})`; if (step) return;
  if (me.power > 0.22) warm += dt; if (warm > 1.6) ready();
}
function ready() {
  step = 5; $('camTitle').textContent = '준비 끝!'; $('camMsg').textContent = '잘했어요! 곧 출발해요.'; $('camSkip').hidden = true; sound.step(2);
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
  const id = ++camTry; G.mode = 'cam'; body.classList.add('camera'); show('cam'); setStep(-1); $('warmBar').style.transform = 'scaleX(0)'; okSince = 0; okAt = null; motion.me.reset(); motion.cancelled = false;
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
const go = () => { hand.taps = []; hand.key = ''; hand.x = null; hand.dir = 0; phase('run'); sound.music(true); sound.whistle(); };
function begin() {
  sound.init(); clearTimeout(resultTimer); body.classList.remove('paused'); hand.n = 0; me.clearCount(); R.team = R.runner = 0; R.done = [];
  match.reset(G.game, getBest()[G.mode]); start();
}
function start() { // 출발선에 서서 셋, 둘, 하나
  if (G.mode === 'cam' && me.pts) { me.w = 0; me.calibrate(); } $('cheer').classList.remove('on'); show('play'); phase('ready'); body.classList.toggle('solo', G.game === 'solo'); body.classList.toggle('relay', G.game === 'relay'); hud(); countdown(go);
}
function countdown(then) {
  clearTimeout(countTimer); let n = 3;
  const tick = () => {
    $('count').innerHTML = n >= 0 ? `<span>${n || '시작!'}</span>` : ''; if (n >= 0) sound.count(n === 0);
    if (n === 0) then(); if (n-- >= 0) countTimer = setTimeout(tick, 850);
  }; tick();
}
function pause(title = '잠깐 멈췄어요', msg = '', auto = false) {
  if (body.dataset.view !== 'play' || (G.phase !== 'run' && G.phase !== 'ready') || (G.phase === 'ready' && auto)) return;
  clearTimeout(countTimer); $('count').innerHTML = ''; G.phase = 'pause'; G.auto = auto; body.classList.add('paused'); $('pauseTitle').textContent = title; $('pauseMsg').textContent = msg; sound.music(false);
  if (!auto) $('resume').focus({ preventScroll: true });
}
function resume() {
  if (G.phase !== 'pause') return; body.classList.remove('paused'); G.phase = 'ready'; match.v = 0;
  if (document.activeElement) document.activeElement.blur();
  countdown(go);
}
function home() {
  camTry++; motion.cancelled = true; motion.stop(); clearTimeout(countTimer); clearTimeout(resultTimer); $('count').innerHTML = ''; $('tip').classList.remove('on'); sound.music(false);
  body.classList.remove('paused', 'camera'); show('home'); match.reset('demo'); phase('demo'); bestLine();
}

/* ---------- 100미터 ---------- */
const bestKey = 'mkjRunBest';
const getBest = () => { try { return JSON.parse(localStorage.getItem(bestKey)) || {}; } catch (e) { return {}; } };
const sec = t => (Math.round(t * 10) / 10).toFixed(1);
function bestLine() { const b = getBest(), t = []; if (b.cam) t.push(`카메라 ${sec(b.cam.t)}초`); if (b.hand) t.push(`손 조작 ${sec(b.hand.t)}초`); $('best').textContent = t.length ? '100미터 최고 기록 ' + t.join(', ') : ''; }
function over(full) {
  const r = match, b = getBest(), past = b[G.mode], rec = full && (!past || r.t < past.t); full ? sound.win() : sound.lose(); if (full) sound.crowd(3); sound.music(false); $('tip').classList.remove('on'); hud(); cheer(full ? '도착!' : '시간이 다 됐어요'); G.phase = 'end';
  if (rec) { b[G.mode] = { t: r.t, log: r.log }; try { localStorage.setItem(bestKey, JSON.stringify(b)); } catch (e) {} }
  resultTimer = setTimeout(() => {
    if (G.phase !== 'end' || body.dataset.view !== 'play') return;
    $('resTitle').textContent = !full ? '다시 도전해 봐요!' : r.t < 16 ? '번개처럼 빨라요!' : r.t < 21 ? '바람처럼 빨라요!' : '끝까지 잘 달렸어요!';
    $('resImg').src = `assets/${!full ? 'sweat' : r.t < 16 ? 'torch' : rec ? 'yay' : 'good'}.webp`; $('resTime').textContent = full ? sec(r.t) : Math.floor(r.d); $('resUnit').textContent = full ? '초' : 'm';
    $('resTop').textContent = `시속 ${Math.round(r.top * 3.6)}km`; $('resSwing').textContent = `약 ${G.mode === 'cam' ? me.count : hand.n}번`; $('resPast').textContent = past ? sec(past.t) + '초' : '첫 기록이에요'; $('resPastT').textContent = rec && past ? '지난 최고 기록' : '최고 기록'; if (!past && !rec) $('resPast').textContent = '아직 없어요';
    $('result').classList.toggle('new', !!rec); G.hold = 0; G.armsReset = false; show('result'); if (G.mode === 'hand') $('again').focus({ preventScroll: true });
  }, 2400);
}

/* ---------- 이어달리기 ---------- */
const team = i => `${i + 1}모둠`;
function leg() { // 한 사람이 다 달렸어요
  G.phase = 'rest'; sound.music(false); $('tip').classList.remove('on'); const end = R.runner + 1 >= R.people; cheer(end ? `${team(R.team)} 도착!` : '바통을 넘겨요!'); if (end) sound.crowd(2.5);
  resultTimer = setTimeout(() => {
    if (G.phase !== 'rest') return; let done = '';
    if (end) { R.done.push({ i: R.team, d: match.d }); done = `${team(R.team)}은 모두 ${match.d.toFixed(1)}m를 달렸어요.`; R.team++; R.runner = 0; if (R.team >= R.teams) { rank(); return; } }
    else { R.runner++; done = `${team(R.team)}이 지금까지 ${match.d.toFixed(1)}m를 달렸어요.`; }
    if (end) match.nextTeam(COLORS[R.team], R.done.map(x => ({ d: x.d, name: team(x.i), color: COLORS[x.i] }))); else match.stand();
    $('nextDone').textContent = done; $('nextWho').textContent = `${team(R.team)} ${R.runner + 1}번 주자`; $('nextMsg').textContent = G.mode === 'cam' ? '카메라 앞으로 와서 두 팔을 번쩍 들면 출발 준비를 해요.' : '자리를 바꾼 다음 눌러 주세요.';
    G.hold = 0; G.armsReset = false; $('nextBar').style.width = '0'; hud(); show('next'); $('nextGo').focus({ preventScroll: true });
  }, 2000);
}
function rank() {
  G.phase = 'end'; sound.win(); sound.crowd(3); match.confetti(); const list = [...R.done].sort((a, b) => b.d - a.d), far = Math.max(1, list[0].d), place = x => list.filter(y => y.d.toFixed(1) * 1 > x.d.toFixed(1) * 1).length + 1, firsts = list.filter(x => place(x) === 1);
  $('rankTitle').textContent = `${firsts.map(x => team(x.i)).join(', ')} 우승!`; $('rankList').innerHTML = list.map(x => `<li${place(x) === 1 ? ' class="first"' : ''}><span>${place(x)}등</span><span>${team(x.i)}</span><i style="width:${x.d / far * 100}%;background:${COLORS[x.i]}"></i><span>${x.d.toFixed(1)}m</span></li>`).join(''); show('rank');
}
const LIMITS = { teams: [2, 8], people: [1, 10] };
function setup() {
  try { localStorage.setItem('mkjRunTeams', JSON.stringify([R.teams, R.people])); } catch (e) {}
  for (const k in LIMITS) { $(k).textContent = R[k] + (k === 'teams' ? '개' : '명'); all(`[data-step=${k}]`, b => { b.disabled = R[k] === LIMITS[k][b.dataset.by > 0 ? 1 : 0]; }); }
  const n = R.teams * R.people; $('much').textContent = `모두 ${n}번 달려요. 자리 바꾸는 시간까지 약 ${Math.max(1, Math.round(n * 25 / 60))}분 걸려요.`;
}
try { const t = JSON.parse(localStorage.getItem('mkjRunTeams')); if (t) { R.teams = clamp(t[0] | 0, 2, 8); R.people = clamp(t[1] | 0, 1, 10); } } catch (e) {}
all('[data-step]', b => { b.onclick = () => { const k = b.dataset.step; R[k] = clamp(R[k] + +b.dataset.by, ...LIMITS[k]); setup(); }; }); setup();

/* ---------- 단추 ---------- */
function choose(game) { G.game = game; $('set').classList.toggle('relay', game === 'relay'); $('setTitle').textContent = game === 'relay' ? '우리 반 이어달리기' : '100미터 달리기'; show('set'); }
$('pickSolo').onclick = () => choose('solo'); $('pickRelay').onclick = () => choose('relay');
if (matchMedia('(hover:none) and (pointer:coarse)').matches) { const b = $('pickHand'); b.children[1].textContent = '손가락'; b.children[2].textContent = '좌우로 마구 문질러요'; }
$('pickCam').onclick = () => { sound.init(); openCam(); };
$('pickHand').onclick = () => { sound.init(); G.mode = 'hand'; body.classList.remove('camera'); show('hand'); $('handGo').focus({ preventScroll: true }); };
$('handGo').onclick = $('again').onclick = $('rankAgain').onclick = begin; $('nextGo').onclick = start; $('camSkip').onclick = () => { if (step === 0) ready(); };
$('camRetry').onclick = openCam; $('camHand').onclick = () => { camTry++; motion.stop(); $('pickHand').click(); };
$('resume').onclick = resume; $('btnPause').onclick = () => pause();
all('[data-home]', b => { b.onclick = home; });
const mute = () => body.classList.toggle('muted', sound.muted); mute(); $('btnSound').onclick = () => { sound.toggle(); mute(); };
$('btnFull').onclick = () => { const d = document, el = d.documentElement; if (d.fullscreenElement) d.exitFullscreen(); else if (el.requestFullscreen) el.requestFullscreen().catch(() => {}); };
if (!document.documentElement.requestFullscreen) $('btnFull').remove();
document.addEventListener('visibilitychange', () => { if (document.hidden) pause(); });

/* ================= 화면 글자 ================= */
const shown = {};
const put = (id, v) => { if (shown[id] !== v) { shown[id] = v; $(id).textContent = v; } };
function hud() {
  if (!match || G.phase === 'demo') return; const r = match, relay = G.game === 'relay';
  put('dist', Math.floor(relay ? r.d : Math.min(GOAL, r.d)) + 'm');
  if (relay) { const left = Math.max(0, LEG - r.legT); put('who', team(R.team)); put('sub', `${R.runner + 1}번 주자`); put('left', Math.ceil(left) + '초'); $('bar').style.width = left / LEG * 100 + '%'; }
  else { put('who', sec(r.t) + '초'); put('sub', ''); put('left', r.best ? `최고 ${sec(r.best.t)}초` : ''); $('dotMe').style.left = Math.min(GOAL, r.d) + '%'; $('dotRival').style.left = r.rd + '%'; }
}
function cheer(t) { const c = $('cheer'); c.textContent = t; c.classList.remove('on'); void c.offsetWidth; c.classList.add('on'); }
let tipOff = 0;
function tip() {
  const el = $('tip'); el.textContent = G.mode === 'cam' ? '두 팔을 마구 흔들어요' : matchMedia('(hover:none) and (pointer:coarse)').matches ? '좌우로 마구 문질러요' : '마우스를 좌우로 마구 흔들어요. 키보드는 ← → 번갈아 눌러요';
  el.classList.add('on'); clearTimeout(tipOff); tipOff = setTimeout(() => el.classList.remove('on'), 3200);
}

/* ================= 그리기 ================= */
let sized = '';
function size() {
  const W = innerWidth, H = innerHeight, r = Math.min(devicePixelRatio || 1, 2) * ratio, demo = G.phase === 'demo', k = [W, H, r, demo].join(); if (k === sized) return; sized = k;
  canvas.width = Math.round(W * r); canvas.height = Math.round(H * r); match.size(W, H, canvas.height / 1000, demo);
}
addEventListener('resize', size); if (document.fonts) document.fonts.load('400 52px "Black Han Sans"', '힘내라').then(() => { sized = ''; size(); }).catch(() => {});
let slowSum = 0, slowN = 0;
function tune(dt) { // 느린 컴퓨터에서는 그림을 조금씩 가볍게
  if (document.hidden) return; slowSum += dt; if (++slowN < 90) return; const avg = slowSum / slowN; slowSum = slowN = 0;
  if (avg > 0.027 && level < 3) { level++; ratio *= 0.75; size(); }
}
function camWatch(dt) { // 안 보이면 멈추고, 두 팔을 번쩍 들면 다음으로
  if (G.mode !== 'cam' || !motion.running) return;
  if (G.phase === 'run' && performance.now() - me.seenAt > 2000) pause('어디 있나요?', '카메라 앞으로 돌아오면 이어서 해요.', true);
  else if (G.phase === 'pause' && G.auto && me.pts) resume();
  const view = body.dataset.view; if (view !== 'result' && view !== 'next') return;
  const up = me.raised; if (!up && me.pts) G.armsReset = true; G.hold = up && G.armsReset ? (G.hold || 0) + dt : 0; $(view === 'next' ? 'nextBar' : 'holdBar').style.width = Math.min(1, G.hold) * 100 + '%'; if (G.hold > 1) { G.hold = 0; view === 'next' ? start() : begin(); }
}
let last = 0;
function frame(t) {
  const raw = Math.min(0.25, (t - last) / 1000 || 0.016); last = t; const dt = Math.min(raw, 0.1); tune(raw); camWatch(raw);
  const p = G.phase === 'run' ? G.mode === 'cam' ? me.power : handPower() : 0; match.power = p; if (body.dataset.view === 'play') $('powBar').style.transform = `scaleX(${p})`;
  if (G.phase !== 'pause') { match.step(dt); if (G.phase === 'run') hud(); }
  match.draw(pen, G.phase === 'pause' ? 0 : dt); requestAnimationFrame(frame);
}
home(); requestAnimationFrame(frame);

/* AI야, 이걸 배워 봐!: 화면 흐름 */
import { Eye, guess } from './brain.js';
import { TOPICS, POSES, COLORS } from './topics.js';
import { hand } from './hands.js';
import { Bee, HEARTS } from './bee.js';
import { SIGNS, CHAT, pics, film as clipOf, page, anyUp, moved, guessSign } from './sign.js';

const $ = id => document.getElementById(id);
const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; if (tag === 'button') e.type = 'button'; return e; };
const pic = src => { const i = el('img'); i.src = src; i.alt = ''; return i; };
const sleep = ms => new Promise(r => setTimeout(r, ms));
const SHOTS = 10, GAP = 1000, // 한 번에 찍는 장수, 한 장마다 쉬는 시간(1000 = 1초)
  MAX = 90, SURE = 0.6,
  TAKES = 3; // 수어는 한 번에 몇 번 보여 줄지

const kind = () => T.sign ? 'sign' : T.hand ? 'hand' : 'picture', isNone = box => box.name.includes('없음'); // '아무것도 없음' 칸은 손이 없는 모습을 배워요
const eye = new Eye(), video = $('video');
let T = null, step = 'teach', boxes = [], tries = [], few = 0, busy = false, run = 0; // run: 주제를 바꾸거나 나가면 1씩 늘어 하던 일을 멈춤
let guide = '', clip = null; // 수어: 지금 보여 주는 동작 그림, 방금 본 동작
let at = 0, tray = [], tests = [], asked = null, last = null, smooth = null;

/* 받침에 맞는 말 */
const isAre = w => { const c = w.charCodeAt(w.length - 1) - 0xac00; return c >= 0 && c < 11172 && c % 28 ? '이에요' : '예요'; };

/* ================= 첫 화면 ================= */
for (const t of TOPICS) {
  const b = el('button', 'tile'); b.append(el('b', '', t.title));
  if (t.face) { const p = el('span', 'pics'); t.face.forEach(f => p.append(pic(f))); b.append(p); }
  const tags = el('span', 'tags'); t.names.forEach((n, i) => { const s = el('span', 'tag', n); s.style.setProperty('--c', COLORS[i]); tags.append(s); }); b.append(tags);
  b.onclick = () => open(t); $(t.kind === 'cam' ? 'camTiles' : 'cardTiles').append(b);
}

async function open(t) {
  const me = ++run; busy = false;
  if (T !== t) { // 같은 주제로 돌아오면 배운 것을 그대로 이어서 해요
    T = t; boxes = t.names.map((name, i) => ({ name, color: COLORS[i], pose: POSES[i], ex: [] })); tries = []; few = 0; asked = null; at = 0;
    if (t.kind === 'card') { const mix = a => a.map(c => [Math.random(), c]).sort((x, y) => x[0] - y[0]).map(x => x[1]); tray = mix(t.learn).map(c => ({ ...c })); tests = t.test.map(c => ({ ...c, hit: null })); }
  }
  document.body.dataset.view = 'work'; document.body.classList.toggle('card', t.kind === 'card');
  $('toGame').lastChild.textContent = t.sign ? '대화하기' : '게임하기'; guide = t.names[0]; clip = null;
  $('topic').textContent = t.title; scrollTo(0, 0);
  video.hidden = t.kind === 'card'; $('card').hidden = t.kind !== 'card';
  go('teach'); await prepare(me);
}
function home() { run++; bee.off(); busy = false; stopCam(); hush(); $('num').textContent = ''; document.body.dataset.view = 'home'; scrollTo(0, 0); }
$('back').onclick = home;

/* ================= 준비: 카메라와 AI 눈 ================= */
const CAMERR = {
  NotAllowedError: "카메라 사용이 막혀 있어요. 주소 옆 자물쇠를 눌러 카메라를 허용으로 바꾸고 다시 해 보세요.",
  NotFoundError: '연결된 카메라를 찾지 못했어요. 카메라를 꽂고 다시 하거나, 그림 카드로 가르쳐 보세요.',
  NotReadableError: '다른 프로그램이 카메라를 쓰고 있어요. 그 프로그램을 끄고 다시 해 보세요.',
  unsupported: '이 브라우저에서는 쓸 수 없어요. 크롬이나 엣지에서 열어 주세요.',
  load: 'AI를 불러오지 못했어요. 인터넷을 확인하고 다시 해 보세요.',
};
let stream = null, cams = [], camAt = 0, live = false;
function stopCam() { if (stream) stream.getTracks().forEach(t => t.stop()); stream = null; video.srcObject = null; live = false; }
async function startCam(deviceId) {
  if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) throw new Error('unsupported');
  const me = run; stopCam();
  const s = await navigator.mediaDevices.getUserMedia({ audio: false, video: { width: { ideal: 640 }, height: { ideal: 480 }, ...(deviceId ? { deviceId: { exact: deviceId } } : { facingMode: 'user' }) } });
  if (me !== run) { s.getTracks().forEach(t => t.stop()); return; }
  stream = s; video.srcObject = s; await video.play().catch(() => {});
  const set = s.getVideoTracks()[0].getSettings();
  $('finder').classList.toggle('flip', set.facingMode !== 'environment');
  cams = (await navigator.mediaDevices.enumerateDevices().catch(() => [])).filter(d => d.kind === 'videoinput');
  camAt = Math.max(0, cams.findIndex(d => d.deviceId === set.deviceId));
}
async function prepare(me) {
  live = false; $('wait').hidden = false; $('retry').hidden = true; $('waitBar').hidden = false;
  $('waitT').textContent = T.kind === 'cam' ? "카메라를 써도 되는지 물어보면 '허용'을 눌러 주세요." : 'AI를 깨우고 있어요';
  eye.onprogress = v => { $('waitBar').firstChild.style.width = v * 100 + '%'; };
  try {
    const ready = eye.ready(kind()); ready.catch(() => {});
    if (T.kind === 'cam') { await startCam(); if (me !== run) return; $('waitT').textContent = 'AI를 깨우고 있어요'; }
    await ready; if (me !== run) return;
    if (T.kind === 'card') { await Promise.all([...tray, ...tests].map(async c => { if (!c.vec) c.vec = (await eye.look(await square(c.src), 'picture')).vec; })); if (me !== run) return; }
    $('wait').hidden = true; live = true; paint(); if (T.kind === 'cam') watch(me);
  } catch (e) {
    if (me !== run) return;
    stopCam(); $('waitBar').hidden = true; $('retry').hidden = false;
    $('waitT').textContent = CAMERR[e.name] || CAMERR[e.message] || (T.kind === 'cam' ? '카메라를 켜지 못했어요. 다시 해 보세요.' : CAMERR.load);
  }
}
$('retry').onclick = () => prepare(++run);

/* 그림이나 카메라 가운데를 네모로 자르기 */
function crop(src, w, h, flip, size = 224) {
  const c = document.createElement('canvas'); c.width = c.height = size; const x = c.getContext('2d'), s = Math.min(w, h);
  if (flip) { x.translate(size, 0); x.scale(-1, 1); }
  x.drawImage(src, (w - s) / 2, (h - s) / 2, s, s, 0, 0, size, size); return c;
}
async function square(src) { const i = new Image(); i.src = src; await i.decode(); return crop(i, i.naturalWidth, i.naturalHeight); }
const shot = () => crop(video, video.videoWidth, video.videoHeight, $('finder').classList.contains('flip'), T.sign ? 448 : 224);
const seeing = () => live && video.readyState >= 2 && video.videoWidth;
function small(c, pts) { // 손을 찾았으면 손 둘레만 크게
  const s = document.createElement('canvas'); s.width = s.height = 112; let x = 0, y = 0, d = 224;
  if (pts) { const X = pts.map(p => p[0] * 224), Y = pts.map(p => p[1] * 224), x0 = Math.min(...X), x1 = Math.max(...X), y0 = Math.min(...Y), y1 = Math.max(...Y); d = Math.min(224, Math.max(x1 - x0, y1 - y0) * 1.5); x = Math.min(224 - d, Math.max(0, (x0 + x1 - d) / 2)); y = Math.min(224 - d, Math.max(0, (y0 + y1 - d) / 2)); }
  const k = c.width / 224; s.getContext('2d').drawImage(c, x * k, y * k, d * k, d * k, 0, 0, 112, 112); return s.toDataURL('image/jpeg', 0.8); }

/* AI가 찾은 손마디를 화면에 그려요 */
const FINGERS = [[0, 1, 2, 3, 4], [0, 5, 6, 7, 8], [5, 9, 10, 11, 12], [9, 13, 14, 15, 16], [13, 17, 18, 19, 20], [0, 17]];
function bones(pts) {
  const x = $('bones').getContext('2d'); x.clearRect(0, 0, 448, 448); if (!pts || !pts.length) return; const hands = pts[0][0].length ? pts : [pts]; x.lineCap = x.lineJoin = 'round';
  for (const [w, c] of [[9, 'rgba(16,48,43,.75)'], [4.5, '#7ad9b8']]) { x.lineWidth = w; x.strokeStyle = c; for (const pts of hands) for (const f of FINGERS) { x.beginPath(); f.forEach((i, k) => x[k ? 'lineTo' : 'moveTo'](pts[i][0] * 448, pts[i][1] * 448)); x.stroke(); } }
}
/* 수어 한 번: 손을 올리면 보기 시작해서, 손을 내리거나 멈추면 끝나요. go()가 거짓이면 그만둬요 */
const ROOM = 1.45; // 얼굴 아래로 어깨 너비의 몇 배가 보여야 두 손이 다 들어오는지
async function record(me, go, wait = Infinity) {
  const t0 = performance.now(); let list = [], was = null, up0 = true, start = 0, quiet = 0, still = 0;
  while (me === run && go()) {
    if (document.hidden || $('how').open || !seeing()) { await sleep(150); continue; }
    const o = await see(); if (me !== run || !go()) return null; bones(o.pts);
    const f = o.vec, now = performance.now(), up = anyUp(f), mv = f && was ? moved(f, was) : 0;
    if (!start) {
      say3(!f ? '얼굴이 보이게 앉아요' : o.room < ROOM ? '조금 뒤로 가 주세요' : '', true); $('fit').toggleAttribute('hidden', !!f && o.room >= ROOM);
      if (up && (!up0 || mv > 0.08)) { start = now; list = [o]; } else if (now - t0 > wait) return null;
    } else {
      if (up) { list.push(o); quiet = 0; } else if (!quiet) quiet = now; else if (now - quiet > 350) break;
      if (mv > 0.09 || !up) still = 0; else if (!still) still = now; else if (now - still > 900) break;
      if (now - start > 6000) break;
    }
    up0 = up; if (f) was = f; await sleep(10);
    if (start && (quiet || still) && list.length < 3 && performance.now() - start > 1500) { start = 0; list = []; quiet = still = 0; }
  }
  if (me !== run || !go() || list.length < 3) return null;
  return { seq: list.map(o => o.vec), src: small(list[Math.floor(list.length * 0.55)].c) };
}
async function see() { const c = shot(), o = await eye.look(c, kind()); return { ...o, c }; }

/* ================= 1. 가르치기 ================= */
/* 3, 2, 1 세고 연달아 찍기 */
async function film(box) {
  if (T.sign) return teachSigns([box]);
  if (busy || !seeing()) return; const me = run; busy = true; paint(); frame(box.color);
  if (innerWidth <= 900) scrollTo({ top: 0, behavior: 'smooth' });
  for (const n of [3, 2, 1]) { say3(String(n)); await sleep(800); if (me !== run) return; }
  await snap(box, SHOTS, me, n => say3(`찰칵 ${n} / ${SHOTS}`, true)); if (me !== run) return;
  say3(''); busy = false; frame(); paint();
}
/* 수어 가르치기: 컴퓨터에서 떨어져 앉은 채로, 단추를 누르지 않고 이어서 해요 */
let halt = false; const going = () => !halt && step === 'teach' && seeing();
async function teachSigns(list) {
  if (busy || !seeing()) return; const me = run; busy = true; halt = false; guide = list[0].name; paint(); scrollTo(0, 0);
  tellMe('몸을 그림에 맞춰요', '두 손이 다 보이게 1미터쯤 떨어져 앉아요.');
  if (await fitBody(me)) for (const box of list) {
    guide = box.name; frame(box.color); drawFollow(box); tellMe('잘 보세요', SIGNS[box.name].how); await rest(4200, me); if (me !== run) return; if (!going()) break;
    if (!(await takes(box, me))) break;
  }
  if (me !== run) return; $('fit').setAttribute('hidden', ''); say3(''); busy = false; frame(); paint();
}
const rest = async (ms, me) => { for (const t = performance.now(); performance.now() - t < ms && me === run && !halt;) await sleep(80); };
function tellMe(t, p) { $('folT').textContent = t; $('folP').textContent = p || ''; }
/* 얼굴과 허리까지 보일 때까지 기다려요. 자리가 좁으면 12초 뒤에 그냥 시작해요 */
async function fitBody(me) {
  $('fit').removeAttribute('hidden');
  for (let ok = 0, t = performance.now(); ok < 5 && performance.now() - t < 12000;) {
    if (!going()) return false; const o = await see(); if (me !== run) return false; bones(o.pts);
    ok = o.vec && o.room >= ROOM ? ok + 1 : 0; $('fit').classList.toggle('ok', ok > 0); say3(!o.vec ? '얼굴이 보이게 앉아요' : ok ? '' : '조금 뒤로 가 주세요', true); await sleep(60);
  }
  $('fit').setAttribute('hidden', ''); $('fit').classList.remove('ok'); return going();
}
async function takes(box, me) {
  for (let i = 1, miss = 0; i <= TAKES; i++) {
    say3(''); tellMe(`따라 해요 ${i} / ${TAKES}`, '손을 올려 수어를 하고, 끝나면 내려요.');
    const c = await record(me, going, 9000); if (me !== run || !going()) return false;
    if (!c) { if (++miss > 2) return false; tellMe('못 봤어요', '두 손이 네모 안에 보이게 다시 해 봐요.'); await rest(1800, me); if (me !== run) return false; i--; continue; }
    box.ex.push(c); if (box.ex.length > MAX) box.ex.shift(); flash(); tellMe('잘했어요!', ''); drawFollow(box); await rest(1100, me); if (me !== run) return false;
  }
  return going();
}
function drawFollow(box) {
  $('folN').textContent = box.name; $('folN').style.setProperty('--c', box.color); const v = movie(box.name, 'fol'); if ($('folV').firstChild !== v) { v.currentTime = 0; $('folV').replaceChildren(v); }
  $('folE').replaceChildren(...box.ex.slice(-6).map(e => pic(e.src)));
}
$('folStop').onclick = () => { halt = true; };
$('allSigns').onclick = () => teachSigns(boxes);
async function snap(box, count, me, tell) {
  for (let i = 1, miss = 0; i <= count; i++) {
    const t = performance.now(); if (!seeing()) break;
    const { c, vec, pts } = await see(); if (me !== run) return; bones(pts);
    if (T.hand && !pts !== isNone(box)) { // 손이 안 보이면 세지 않고 다시 찍어요
      if (++miss > 8) return; i--; say3(pts ? '손을 치워 주세요' : '손이 안 보여요', true); await sleep(500); if (me !== run) return; continue;
    }
    if (vec) { box.ex.push({ src: small(c, pts), vec }); if (box.ex.length > MAX) box.ex.shift(); }
    flash(); if (tell) tell(i); if (step === 'teach') thumbs(box);
    if (i < count) await sleep(Math.max(0, GAP - (performance.now() - t))); if (me !== run) return;
  }
}
function flash() { $('finder').animate([{ filter: 'brightness(1.9)' }, { filter: 'none' }], 260); }
function say3(t, word) { $('num').textContent = t; $('num').className = word ? 'num word' : 'num'; }
function frame(c) { $('finder').style.setProperty('--c', c || '#fff'); }

const left = () => tray.filter(c => c.box == null);
function put(card, i) { card.box = i; boxes[i].ex.push({ src: card.src, vec: card.vec, card }); }
function unput(ex) { if (ex.card) { if (ex.card.hit !== undefined) ex.card.taught = false; else ex.card.box = null; } }

function thumbs(box) {
  const w = box.view; if (!w) return; w.replaceChildren();
  box.cnt.textContent = box.ex.length + (T.sign ? '번' : '장');
  if (!box.ex.length) { w.append(el('p', '', T.kind === 'cam' ? '아직 예시가 없어요' : '아직 카드가 없어요')); return; }
  box.ex.forEach((e, i) => { const b = el('button'); b.setAttribute('aria-label', `${box.name} 예시 ${i + 1} 빼기`); b.append(pic(e.src)); b.onclick = () => { if (busy) return; box.ex.splice(i, 1); unput(e); regrade(); paint(); }; w.append(b); });
  w.scrollTop = w.scrollHeight;
}
function drawBoxes() {
  $('boxT').textContent = T.kind === 'cam' ? '단추를 누르고 카메라에 보여 줘요' : '알맞은 칸에 담아요';
  $('list').replaceChildren(...boxes.map((box, i) => {
    const d = el('div', 'box'); d.style.setProperty('--c', box.color);
    const h = el('div', 'h'), name = el(T.kind === 'cam' && !T.sign ? 'button' : 'span', 'tag', box.name), g = el('button', 'btn go', T.kind === 'cam' ? '보여 주기' : '여기에 담기');
    if (T.kind === 'cam' && !T.sign) { name.onclick = () => rename(box); name.disabled = busy; }
    box.cnt = el('span', 'cnt'); h.append(name, box.cnt, g);
    g.setAttribute('aria-label', `${box.name} ${g.textContent}`); g.disabled = busy || !live || (T.kind === 'card' && !left().length);
    g.onclick = () => { if (T.kind === 'cam') film(box); else { put(left()[0], i); regrade(); paint(); } };
    const b = el('div', 'b'); box.view = el('div', 'thumbs');
    const p = el('button', 'pose'); p.append(pic(`assets/mk/${box.pose}.webp`), '알아보면', el('br'), '이 몸짓'); p.title = '눌러서 다른 몸짓으로 바꾸기';
    p.onclick = () => { box.pose = POSES[(POSES.indexOf(box.pose) + 1) % POSES.length]; p.firstChild.src = `assets/mk/${box.pose}.webp`; };
    if (T.sign) { p.className = 'pose how'; p.replaceChildren(pic(pics(box.name)[0]), '영상 보기'); p.title = ''; p.onclick = () => teachMe(box.name); }
    b.append(box.view, p); d.append(h, b); thumbs(box); return d;
  }));
  $('add').hidden = T.kind === 'card' || T.sign || boxes.length >= COLORS.length; $('add').disabled = busy;
}
$('add').onclick = () => {
  const color = COLORS.find(c => !boxes.some(b => b.color === c)), used = boxes.map(b => b.name);
  const box = { name: T.more.find(n => !used.includes(n)) || '새 칸', color, pose: POSES.find(p => !boxes.some(b => b.pose === p)), ex: [] };
  boxes.push(box); paint(); rename(box);
};
function rename(box) {
  $('words').replaceChildren(...T.more.map(w => { const b = el('button', '', w); b.onclick = () => { box.name = w; $('namer').close('pick'); }; return b; }));
  $('word').value = box.name; $('drop').hidden = boxes.length <= 2;
  $('drop').onclick = () => { boxes = boxes.filter(b => b !== box); $('namer').close('pick'); };
  $('namer').onclose = () => { if ($('namer').returnValue === 'ok' && $('word').value.trim()) box.name = $('word').value.trim(); paint(); };
  $('namer').returnValue = ''; $('namer').showModal();
}

/* 수어 동작 그림: 국립국어원 한국수어사전 */
function drawing(name) { const d = el('div', 'pics'); pics(name).forEach(s => d.append(pic(s))); return d; }
/* 예시 영상: 소리 없이 되풀이해서 보여 줘요. 화면을 다시 그려도 처음으로 돌아가지 않게 하나씩만 만들어 둬요 */
const films = {};
function movie(name, where) {
  const v = films[where + name] || (films[where + name] = Object.assign(el('video', 'movie'), { src: clipOf(name), poster: '', muted: true, loop: true, playsInline: true, autoplay: true }));
  v.setAttribute('aria-label', `${name} 수어 예시 영상`); requestAnimationFrame(() => { if (v.isConnected) v.play().catch(() => {}); }); return v;
}
function slow(on) { $('howSlow').setAttribute('aria-pressed', on); const v = $('howFilm').firstChild; if (v) v.playbackRate = on ? 0.5 : 1; }
$('howSlow').onclick = () => slow($('howSlow').getAttribute('aria-pressed') !== 'true');
$('how').onclose = () => { const v = $('howFilm').firstChild; if (v) v.pause(); };
function teachMe(name) {
  const v = movie(name, 'how'); v.currentTime = 0; $('howFilm').replaceChildren(v); slow(true);
  $('howT').textContent = name; $('howPics').replaceChildren(drawing(name)); $('howP').textContent = SIGNS[name].how; $('howA').href = page(name); $('how').showModal();
}
$('howGo').onclick = () => $('how').close();

/* ================= 2. 시험하기 ================= */
const pickFew = ex => few && ex.length > few ? Array.from({ length: few }, (_, i) => ex[Math.floor((i + 0.5) * ex.length / few)]) : ex;
const taught = () => boxes.filter(b => b.ex.length).length >= 2;
const answer = vec => T.sign ? guessSign(vec, boxes.map(b => b.ex)) : guess(vec, boxes.map(b => pickFew(b.ex)));

/* 카메라: 보이는 대로 계속 알아맞히기 */
async function watch(me) {
  while (me === run) {
    if (T.sign && !busy && live && (step === 'test' || (step === 'game' && C.wait))) {
      const s = step, c = await record(me, () => step === s && !busy && (s === 'test' || C.wait)); if (me !== run) return;
      const r = c && answer(c.seq); if (r) { clip = c; say3(''); if (s === 'test') { spoke = null; last = null; show({ ...r, raw: r.best }); drawFixes(); } else heard(r); }
      await sleep(60); continue;
    }
    const flying = step === 'game' && T.game === 'bee';
    if ((T.hand || (T.sign && step === 'teach')) && !busy && !document.hidden && seeing() && !(step === 'test' || flying) && !(G && G.state === 'done' && step === 'game')) {
      const { pts } = await see(); if (me !== run) return; if (!busy && !(step === 'game' && G.state === 'done')) bones(pts);
    } else if ((step === 'test' || flying) && !busy && !document.hidden && seeing() && taught()) {
      const { vec, pts } = await see(); if (me !== run) return; if (!busy) bones(pts);
      if (T.hand && !pts && !boxes.some(b => isNone(b) && b.ex.length)) { // 손이 안 보이면 고르지 않아요
        smooth = null; if (!busy && step === 'test') nothing(); else if (flying && step === 'game') steer(null); await sleep(60); continue;
      }
      const r = (step === 'test' || flying) && !busy && (flying ? guess(vec, boxes.map(b => b.ex)) : answer(vec));
      if (r) {
        // 조금씩 섞어서 답이 깜빡거리지 않게
        smooth = smooth && smooth.length === r.p.length ? smooth.map((v, i) => v + (r.p[i] - v) * (flying ? 0.55 : 0.4)) : r.p;
        const best = smooth.indexOf(Math.max(...smooth));
        if (step !== (flying ? 'game' : 'test')) continue;
        if (flying) steer({ p: smooth, best }); else show({ p: smooth, best, near: r.near, raw: r.best });
      }
    }
    await sleep(step === 'game' ? 50 : 110);
  }
}
function nothing() {
  frame(); $('test').style.setProperty('--c', 'var(--ink)'); if (last === 'none') return; last = 'none';
  $('mk').src = 'assets/mk/hmm.webp'; $('sayT').textContent = '손이 안 보여요'; $('bars').replaceChildren(); $('near').replaceChildren(); $('near').dataset.k = '';
}
let spoke = null, held = 0, talk = false;
function show(r) {
  const box = boxes[r.best], sure = r.p[r.best] >= SURE;
  frame(box.color); $('test').style.setProperty('--c', box.color);
  const key = box.name + sure;
  if (key !== last) { last = key; $('mk').src = `assets/mk/${sure ? box.pose : 'hmm'}.webp`; $('sayT').textContent = T.sign ? (sure && !r.strange ? `“${box.name}”` : `음… “${box.name}”?`) : sure ? box.name + isAre(box.name) + '!' : `음… ${box.name}일까요?`; held = performance.now(); }
  if ($('bars').children.length !== boxes.length) $('bars').replaceChildren(...boxes.map(b => { const d = el('div', 'row'); d.style.setProperty('--c', b.color); const i = el('i'); i.append(el('b')); d.append(el('span', '', b.name), i, el('span')); return d; }));
  [...$('bars').children].forEach((d, i) => { const v = Math.round(r.p[i] * 100); d.children[1].firstChild.style.width = v + '%'; d.children[2].textContent = v + '%'; });
  if (r.raw == null || r.raw === r.best) {
    const srcs = r.near.map(e => e.src).join('|');
    if ($('near').dataset.k !== srcs) { $('near').dataset.k = srcs; $('near').replaceChildren(...r.near.map(e => { const s = el('span'); s.append(pic(e.src)); return s; })); }
  }
  if (talk && sure && spoke !== box.name && performance.now() - held > (T.kind === 'cam' && !T.sign ? 500 : -1)) { spoke = box.name; speak(box.name); }
}
function speak(w) { if (!window.speechSynthesis) return; speechSynthesis.cancel(); const u = new SpeechSynthesisUtterance(w); u.lang = 'ko-KR'; speechSynthesis.speak(u); }
function hush() { if (window.speechSynthesis) speechSynthesis.cancel(); spoke = null; }
$('snd').hidden = !window.speechSynthesis;
$('snd').onclick = () => { talk = !talk; $('snd').setAttribute('aria-pressed', talk); hush(); };

/* 그림 카드: 하나씩 눌러 시험 */
function grade(c) { const r = answer(c.vec); c.hit = r ? r.best === c.is : null; return r; }
function regrade() { if (T.kind === 'card') tests.forEach(c => { if (c.hit !== null) grade(c); }); }
function drawCardTest() {
  const c = tests[at]; $('card').src = c.src; const r = grade(c); last = null; if (r) show(r);
  const s = el('div', 'strip'); tests.forEach((t, i) => { const b = el('button', t.hit == null ? '' : t.hit ? 'o' : 'x'); b.append(pic(t.src)); b.setAttribute('aria-label', `시험 카드 ${i + 1}${t.hit == null ? '' : t.hit ? ' 맞힘' : ' 틀림'}`); b.setAttribute('aria-current', i === at); b.onclick = () => { at = i; spoke = null; paint(); }; s.append(b); });
  const done = tests.filter(t => t.hit != null).length, ok = tests.filter(t => t.hit).length;
  $('under').replaceChildren(s, el('p', '', done < tests.length ? '카드를 하나씩 눌러 모두 시험해 봐요.' : `${tests.length}장 가운데 ${ok}장을 맞혔어요.`));
}
function drawFixes() {
  $('fixes').replaceChildren(...boxes.map((box, i) => {
    const b = el('button', 'tag', box.name); b.style.setProperty('--c', box.color); b.disabled = busy || (T.sign && !clip);
    b.onclick = async () => {
      if (T.sign) { learn(box); last = null; const r = answer(clip.seq); if (r) show({ ...r, raw: r.best }); return; }
      if (T.kind === 'card') {
        const c = tests[at]; if (c.taught) { const o = boxes.find(x => x.ex.some(e => e.card === c)); if (o) o.ex = o.ex.filter(e => e.card !== c); }
        c.taught = true; put(c, i); regrade(); paint(); return;
      }
      if (busy || !seeing()) return; const me = run; busy = true; drawFixes(); frame(box.color); say3(`${box.name} 배우는 중`, true);
      await snap(box, 3, me, n => say3(`${box.name} 배우는 중 ${n} / 3`, true)); if (me !== run) return; say3(''); busy = false; smooth = null; drawFixes();
    };
    return b;
  }));
}
/* 방금 본 동작의 정답을 배워요. 다시 고르면 옮겨 담아요 */
function learn(box) { boxes.forEach(b => { b.ex = b.ex.filter(e => e !== clip); }); box.ex.push(clip); }
for (const b of $('few').children) b.onclick = () => { few = +b.dataset.n; smooth = null; regrade(); paint(); };

/* ================= 실험 ================= */
const END = '<img src="assets/mk/grad.webp" alt=""><div><b>AI는 보여 준 만큼만 알아요. <br>예시는 많이, 골고루, 바르게!</b><a href="../motion/">카메라로 몸을 알아보는 모션게임 해 보기</a></div>';
const end = () => { const d = el('div', 'end'); d.innerHTML = END; return d; };
function drawLab() {
  const lab = $('lab'); lab.replaceChildren(); lab.hidden = step !== 'test' || !taught(); if (lab.hidden) return;
  const ol = el('ol'), row = (n, q, a, picked, onpick, note) => {
    const li = el('li'), g = el('div', 'ans'); if (!n) li.className = 'one'; li.append(...(n ? [el('b', '', n)] : []), el('strong', '', q), g);
    a.forEach((t, i) => { const b = el('button', '', t); b.setAttribute('aria-pressed', picked === i); b.onclick = () => onpick(i); g.append(b); });
    if (note) li.append(el('p', '', note)); ol.append(li);
  };
  if (T.kind === 'cam') {
    lab.append(el('h2', '', '이렇게도 시험해 봐요'));
    T.tries.forEach((t, k) => row(k + 1, t.q, t.a, tries[k], i => { tries[k] = i; drawLab(); }, t.say[tries[k]]));
    lab.append(ol); if (tries.filter(v => v != null).length >= 3) lab.append(end()); return;
  }
  const done = tests.every(t => t.hit != null), wrong = tests.some(t => t.hit === false);
  if (!done) { lab.hidden = true; return; }
  if (wrong || asked != null) {
    lab.append(el('h2', '', '왜 틀렸을까요?')); const a = T.ask;
    row('', a.q, a.a, asked, i => { asked = i; drawLab(); }, asked == null ? '' : asked === a.right ? a.say : a.no); lab.append(ol);
  }
  if (!wrong) lab.append(end());
}

/* ================= 3. 가위바위보 게임: 가르친 AI가 내 손을 보고, 묵은지와 겨뤄요 ================= */
const RPS = ['가위', '바위', '보'], WINS = 3; // 세 판을 먼저 이기면 끝
/* 게임마다 꼭 가르쳐야 하는 이름과 단추 글 */
const GAMES = {
  rps: { need: RPS, go: '묵은지와 가위바위보 게임하기', say: '가위, 바위, 보를 모두 가르치면 할 수 있어요.' },
  bee: { need: ['위로', '아래로', '멈춰'], go: '손 신호로 꿀벌 집에 데려다주기', say: '위로, 아래로, 멈춰를 모두 가르치면 할 수 있어요.' },
};
GAMES.chat = { need: ['안녕하세요', '반갑습니다', '감사합니다', '좋아요', '괜찮아요'], go: '묵은지와 수어로 대화하기', say: '다섯 가지를 모두 가르치면 대화할 수 있어요.' };
const canPlay = () => !!T.game && GAMES[T.game].need.every(n => boxes.some(b => b.name === n && b.ex.length));
let G = null;
const newGame = () => { G = { me: 0, mk: 0, state: 'ready' }; };
const judge = (a, b) => (a - b + 3) % 3; // 0 비김, 1 a가 이김, 2 b가 이김 (가위 0, 바위 1, 보 2)
const over = () => G.me >= WINS || G.mk >= WINS;

async function round() {
  if (busy || !seeing()) return; if (over()) newGame();
  const me = run, mine = G; busy = true; G.state = 'count'; paint();
  if (innerWidth <= 900) scrollTo({ top: 0, behavior: 'smooth' });
  const pick = Math.floor(Math.random() * 3); // 묵은지는 내 손을 보기 전에 먼저 정해요
  for (const w of RPS) { say3(w + (w === '보' ? '!' : '')); if (talk) speak(w); if (w !== '보') await sleep(800); if (me !== run) return; }
  const saw = await settle(me); if (me !== run) return;
  say3(''); busy = false; if (mine !== G) return;
  if (!saw) { G.state = 'unsure'; paint(); return; }
  G.state = 'done'; G.pick = pick; G.seen = saw.best; G.shot = { src: small(saw.c, saw.pts), big: saw.c.toDataURL('image/jpeg', 0.9), vec: saw.vec, pts: saw.pts }; G.fixed = false;
  score(1); paint(); if (talk) speak(['비겼어요', '이겼어요', '졌어요'][judge(G.seen, pick)]);
}
/* 손을 다 내고 멈출 때까지 기다려요. 내기 전에 흔드는 주먹을 바위로 잘못 보지 않게, 바위는 조금 더 오래 확인해요 */
const HOLD = [450, 1000, 450], LIMIT = 4500; // 가위, 바위, 보를 멈추고 있어야 하는 시간과 가장 오래 기다리는 시간(1000 = 1초)
async function settle(me) {
  const groups = RPS.map(n => boxes.filter(b => b.name === n).flatMap(b => b.ex)), t0 = performance.now(); let was = null, since = 0, best = -1;
  while (performance.now() - t0 < LIMIT && seeing()) {
    const o = await see(); if (me !== run) return null; bones(o.pts); const now = performance.now();
    if (now - t0 > 900) say3('손을 그대로 멈춰요', true);
    const r = o.pts && guess(o.vec, groups);
    if (r && r.p[r.best] >= SURE) {
      const size = Math.hypot(o.pts[0][0] - o.pts[9][0], o.pts[0][1] - o.pts[9][1]) || 1;
      const move = was ? o.pts.reduce((s, p, i) => s + Math.hypot(p[0] - was[i][0], p[1] - was[i][1]), 0) / 21 / size : 1;
      if (r.best !== best || move > 0.22) { best = r.best; since = now; }
      else if (now - since >= HOLD[best]) return { ...o, best };
      was = o.pts;
    } else { was = null; best = -1; }
    await sleep(20); if (me !== run) return null;
  }
  return null;
}
function score(by) { const r = judge(G.seen, G.pick); if (r === 1) G.me += by; if (r === 2) G.mk += by; }
/* AI가 잘못 봤을 때: 정답을 배우고 그 판을 다시 매겨요 */
function refix(i) {
  score(-1); G.seen = i; G.fixed = true; score(1);
  boxes.forEach(b => { b.ex = b.ex.filter(e => e.round !== G.shot); });
  boxes.find(b => b.name === RPS[i]).ex.push({ src: G.shot.src, vec: G.shot.vec, round: G.shot }); paint();
}
function drawGame() {
  const s = G.state, done = s === 'done', r = done ? judge(G.seen, G.pick) : null, end = done && over(), cut = $('card');
  cut.hidden = !done; if (done) cut.src = G.shot.big;
  const color = i => (boxes.find(b => b.name === RPS[i]) || {}).color;
  frame(done ? color(G.seen) : '#fff');
  $('lookT').textContent = done ? `AI가 본 내 손: ${RPS[G.seen]}` : '네모 안에 손을 준비해요';
  if (done) bones(G.shot.pts);
  $('under').replaceChildren();
  $('foe').src = `assets/mk/${done ? ['hmm', 'wow', 'joy'][r] : s === 'count' ? 'fire' : s === 'unsure' ? 'hmm' : 'hello'}.webp`;
  $('hand').innerHTML = done ? hand(G.pick) : s === 'count' ? hand(1) : ''; $('hand').classList.toggle('shake', s === 'count');
  $('hand').setAttribute('aria-label', done ? `묵은지는 ${RPS[G.pick]}` : '');
  $('judge').textContent = end ? (G.me >= WINS ? '내가 최종 승리!' : '묵은지가 최종 승리!') : done ? ['비겼어요', '이겼어요!', '졌어요'][r] : s === 'count' ? '가위바위보!' : s === 'unsure' ? '손이 잘 안 보여요' : '묵은지를 이겨라!';
  $('rule').textContent = s === 'unsure' ? '손을 네모 안에 크게 보여 주세요. 이 판은 다시 해요.' : done ? (G.fixed ? '정답을 배웠어요. 다음 판에는 더 잘 볼 거예요.' : `묵은지는 ${RPS[G.pick]}, 나는 ${RPS[G.seen]}`) : `"보!" 할 때 손을 내고 그대로 멈춰요.\n${WINS}판을 먼저 이기면 승리예요.`;
  [['me', G.me], ['foeP', G.mk]].forEach(([id, n]) => { $(id).setAttribute('aria-label', n + '판'); $(id).replaceChildren(...Array.from({ length: WINS }, (_, i) => el('i', i < n ? 'on' : ''))); });
  $('play').textContent = end ? '처음부터 다시' : done ? '다음 판' : s === 'unsure' ? '다시 하기' : '시작'; $('play').disabled = busy || !live;
  $('refix').hidden = !done;
  $('refixes').replaceChildren(...RPS.map((n, i) => { const b = el('button', 'tag', n); b.style.setProperty('--c', color(i)); b.disabled = done && i === G.seen; b.onclick = () => refix(i); return b; }));
}
$('play').onclick = round;

/* ================= 3. 꿀벌 게임: 손 신호로 벌을 움직여요 ================= */
const friend = new Image(); friend.src = 'assets/mk/hello.webp';
const bee = new Bee($('sky'), friend), SIGNAL = { '위로': 'up', '아래로': 'down', '멈춰': 'stop', '빠르게': 'fast' };
bee.onchange = () => { drawBee(); if (talk) speak(bee.state === 'win' ? '도착했어요' : bee.state === 'lose' ? '다시 해 봐요' : '아야'); };
function steer(r) { // 손이 없거나 헷갈리면 그대로 앞으로 가요
  const box = r ? boxes[r.best] : {}, sure = r && r.p[r.best] >= SURE, name = sure && SIGNAL[box.name] ? box.name : '';
  bee.signal = SIGNAL[name] || null; frame(name ? box.color : '#fff');
  if ($('sig').textContent !== (name || '앞으로')) { $('sig').textContent = name || '앞으로'; $('sig').style.setProperty('--c', name ? box.color : '#4b6660'); }
}
function drawBee() {
  const s = bee.state, run = s === 'run';
  $('lookT').textContent = '내 손 신호'; $('under').replaceChildren($('sig'));
  $('hearts').setAttribute('aria-label', `남은 기회 ${bee.hearts}번`); $('hearts').replaceChildren(...Array.from({ length: HEARTS }, (_, i) => el('i', i < bee.hearts ? 'on' : '')));
  $('beeEnd').hidden = run; $('beeT').textContent = { ready: '꿀벌을 집에 데려다줘요', win: '집에 도착했어요!', lose: '벌이 지쳤어요' }[s] || '';
  $('beeP').textContent = { ready: '벌은 저절로 앞으로 날아가요.\n나뭇가지는 아래로, 선인장은 위로 피해요.\n비가 오면 멈춰서 기다려요.' + (boxes.some(b => b.name === '빠르게' && b.ex.length) ? '\n빠르게를 보여 주는 동안 쌩 날아가요.' : ''), win: `${Math.round(bee.time)}초 걸렸어요. 기회가 ${bee.hearts}번 남았어요.`, lose: '손 신호를 잘못 알아봤다면\n1번에서 예시를 더 보여 주세요.' }[s] || '';
  $('beeGo').textContent = s === 'ready' ? '출발' : '다시 하기'; $('beeGo').disabled = !live;
}
setInterval(() => { $('way').style.width = bee.far * 100 + '%'; }, 200);
$('beeGo').onclick = () => { bee.play(); drawBee(); if (innerWidth <= 900) scrollTo({ top: 0, behavior: 'smooth' }); };

/* ================= 3. 수어로 대화하기: 묵은지가 말하면 수어로 대답해요 ================= */
let C = { at: 0, wait: false };
const newChat = () => { C = { at: 0, wait: true, mine: '', bad: false, done: false }; };
function heard(r) {
  const line = CHAT[C.at], name = boxes[r.best].name; C.mine = name; C.sure = r.p[r.best] >= SURE && !r.strange; C.bad = !(C.sure && line.ok.includes(name)); C.wait = false; frame(C.bad ? '#fff' : boxes[r.best].color);
  if (talk && C.sure) speak(name); drawChat(); if (C.bad) C.wait = true; else next(C, 1700);
}
async function next(c, ms) { await sleep(ms); if (c !== C || step !== 'game') return; C.at++; C.mine = ''; C.bad = false; clip = null; frame(); if (C.at >= CHAT.length) C.done = true; else C.wait = true; drawChat(); if (talk && !C.done) speak(CHAT[C.at].say); }
function drawChat() {
  const line = CHAT[C.at], ok = C.mine && !C.bad;
  $('lookT').textContent = C.done ? '대화를 마쳤어요' : '수어로 대답해요';
  $('chatDots').setAttribute('aria-label', `대화 ${CHAT.length}개 가운데 ${C.at}개 했어요`); $('chatDots').replaceChildren(...CHAT.map((_, i) => el('i', i < C.at || ok && i === C.at ? 'on' : '')));
  $('chatMk').src = `assets/mk/${C.done ? 'grad' : ok ? 'joy' : line.pose}.webp`; $('chatEnd').hidden = !C.done; $('turn').hidden = C.done; $('chatPics').replaceChildren();
  if (C.done) { $('chatSay').textContent = '수어로 대화했어요!'; $('chatRe').hidden = true; return; }
  $('chatSay').textContent = line.say; if (line.sign) $('chatPics').append(movie(line.sign, 'chat'));
  $('ask').textContent = line.ask; $('askB').hidden = ok; $('askB').onclick = () => teachMe(line.ok[0]);
  $('mine').textContent = !C.mine ? '손을 올려 수어를 하고, 끝나면 내려요.' : ok ? `나: ${C.mine}` : C.sure ? `“${C.mine}”로 보았어요. 다시 해 봐요.` : '잘 모르겠어요. 다시 한번 해 봐요.'; $('mine').className = ok ? 'mine ok' : 'mine';
  $('chatRe').hidden = !C.bad; $('chatFix').textContent = `“${line.ok[0]}”라고 했어요`;
  $('chatFix').onclick = () => { if (!clip) return; const b = boxes.find(x => x.name === line.ok[0]); learn(b); C.mine = b.name; C.sure = true; C.bad = false; C.wait = false; drawChat(); next(C, 1300); };
}
$('chatAgain').onclick = () => { newChat(); drawChat(); };

/* ================= 화면 그리기 ================= */
function go(s) { if (busy || (s === 'test' && !taught()) || (s === 'game' && !canPlay())) return; if (s === 'game') { newGame(); newChat(); clip = null; bee.reset(); bee.signal = null; } step = s; smooth = null; last = null; hush(); paint(); if (innerWidth <= 900) scrollTo(0, 0); }
$('toTeach').onclick = () => go('teach'); $('toTest').onclick = $('next').onclick = () => go('test'); $('toGame').onclick = $('goGame').onclick = () => go('game');
function paint() {
  const test = step === 'test', card = T.kind === 'card', game = step === 'game';
  if (game && !canPlay()) { step = 'teach'; return paint(); }
  if (test && !taught()) { step = 'teach'; return paint(); }
  const follow = T.sign && busy && step === 'teach'; $('follow').hidden = !follow; $('teach').hidden = test || game || follow; $('allSigns').hidden = !T.sign; $('allSigns').disabled = busy || !live; if (follow) drawFollow(boxes.find(b => b.name === guide)); if (!follow) $('fit').setAttribute('hidden', ''); $('test').hidden = !test; $('game').hidden = !(game && T.game === 'rps'); $('beeGame').hidden = !(game && T.game === 'bee'); $('chat').hidden = !(game && T.game === 'chat');
  document.body.classList.toggle('fly', game && T.game === 'bee'); if (game && T.game === 'bee') bee.on(); else bee.off(); $('card').hidden = !card;
  for (const [id, on] of [['toTeach', !test && !game], ['toTest', test], ['toGame', game]]) { if (on) $(id).setAttribute('aria-current', 'step'); else $(id).removeAttribute('aria-current'); }
  $('toGame').hidden = $('gameBox').hidden = !T.game; $('toGame').disabled = $('goGame').disabled = busy || !canPlay();
  $('gameSay').textContent = T.game && !canPlay() ? GAMES[T.game].say : ''; if (T.game) $('goGame').textContent = GAMES[T.game].go;
  $('toTeach').disabled = busy; $('toTest').disabled = $('next').disabled = busy || !taught();
  $('nextHint').textContent = taught() ? '' : '두 칸에 예시를 넣으면 시험할 수 있어요.';
  if (!test) frame(); if (!(game && G && G.state === 'done')) bones(null);
  if (game) { if (T.game === 'bee') drawBee(); else if (T.game === 'chat') { drawChat(); camTools(); } else drawGame(); }
  else if (test) {
    $('fewBox').hidden = card || T.sign; if (T.sign) { $('sayT').textContent = '수어를 해 봐요'; $('mk').src = 'assets/mk/explain.webp'; $('test').style.setProperty('--c', 'var(--ink)'); }
    $('lookT').textContent = card ? '이 카드로 시험해요' : T.sign ? '손을 올려 수어를 하고 내려요' : '카메라에 보여 주세요';
    $('bars').replaceChildren(); $('near').replaceChildren(); $('near').dataset.k = '';
    for (const b of $('few').children) b.setAttribute('aria-pressed', +b.dataset.n === few);
    drawFixes(); if (card) drawCardTest(); else camTools();
  } else {
    drawBoxes();
    if (card) {
      const l = left(); $('lookT').textContent = l.length ? '이 과일은 무엇일까요?' : '카드를 모두 담았어요';
      const now = l[0] || tray[tray.length - 1]; $('card').src = now.src;
      const all = el('button', 'line', '남은 카드 모두 담기'); all.disabled = !live; all.onclick = () => { left().forEach(c => put(c, c.is)); regrade(); paint(); };
      $('under').replaceChildren(el('p', '', l.length ? `남은 카드 ${l.length}장` : '이제 시험하러 가요.'), ...(l.length ? [all] : []));
    } else if (T.sign) {
      $('lookT').textContent = '얼굴과 두 손이 다 보이게 앉아요'; camTools(); const g = el('div', 'guide'), t = el('p', '', `${guide}: ` + SIGNS[guide].how.replace('\n', ' ')); g.append(movie(guide, 'guide'), t); if (!busy) $('under').prepend(g);
    } else { $('lookT').textContent = '네모 안에 크게 보여 줘요'; camTools('찍는 동안 조금씩 움직여 주세요.'); }
  }
  drawLab();
}
function camTools(text) {
  $('under').replaceChildren(...(text ? [el('p', '', text)] : []));
  if (cams.length > 1) { const b = el('button', 'line', '카메라 바꾸기'); b.disabled = busy; b.onclick = async () => { live = false; try { await startCam(cams[(camAt + 1) % cams.length].deviceId); } catch (e) { await startCam().catch(() => {}); } live = !!stream; paint(); }; $('under').append(b); }
}

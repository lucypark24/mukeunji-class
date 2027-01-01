/* 몸으로 OX
   1) 방 만들기: 학생이 자기 노트북 카메라 앞에서 왼쪽(O)·오른쪽(X)으로 움직여 답해요 (BodyPlayer)
   2) 칠판 하나로: 칠판 컴퓨터 카메라 앞에 여럿이 서서 답해요 (BodyOX)
   카메라 그림은 그 컴퓨터 안에서만 쓰고 어디에도 보내지 않아요.
   index.html이 window.GW로 넘겨준 S, CFG, panel 등을 같이 써요. */

/* ===== 카메라 + 몸 인식(공용) ===== */
const Eye = (() => {
  const LS = 1, RS = 2;
  let worker = null, loading = null, stream = null, running = false, busy = false, video = null;
  const E = { people: [], on: null };

  E.sideOf = (p, prev) => {
    if (!p || p[LS][2] < 0.5 || p[RS][2] < 0.5) return null;
    const x = 1 - (p[LS][0] + p[RS][0]) / 2; // 거울처럼 보이는 화면에서의 자리
    if (prev === 'O' && x < 0.56) return 'O';  // 가운데서 흔들려도 바로 안 바뀌게
    if (prev === 'X' && x > 0.44) return 'X';
    return x < 0.45 ? 'O' : x > 0.55 ? 'X' : 'M';
  };
  /* 제일 가까이(크게) 보이는 사람 */
  E.nearest = () => {
    let best = null, bw = 0;
    E.people.forEach(p => { if (p[LS][2] < 0.5 || p[RS][2] < 0.5) return; const w = Math.abs(p[LS][0] - p[RS][0]); if (w > bw) { bw = w; best = p; } });
    return best;
  };

  function loadWorker(onprogress) {
    if (worker) return Promise.resolve();
    if (loading) return loading;
    loading = new Promise((ok, no) => {
      const w = new Worker('pose-worker.js');
      w.onmessage = e => {
        const m = e.data;
        if (m.type === 'progress') onprogress && onprogress(m.value);
        else if (m.type === 'ready') { worker = w; ok(); }
        else if (m.type === 'error') { w.terminate(); no(new Error('load')); }
        else if (m.type === 'pose') { busy = false; if (running) { E.people = m.people || []; E.on && E.on(); } }
      };
      w.onerror = () => { w.terminate(); no(new Error('load')); };
    }).finally(() => { loading = null; });
    return loading;
  }
  async function pump() {
    if (!running) return;
    const v = video;
    if (!busy && worker && v && v.readyState >= 2 && v.videoWidth) {
      busy = true;
      try {
        const w = 384, h = Math.round(w * v.videoHeight / v.videoWidth);
        const bitmap = await createImageBitmap(v, { resizeWidth: w, resizeHeight: h });
        worker.postMessage({ bitmap, time: performance.now() }, [bitmap]);
      } catch (e) { busy = false; }
    }
    setTimeout(pump, 40);
  }
  /* 카메라를 켜고 인식 파일을 받아요. 실패하면 알기 쉬운 문장을 던져요. */
  E.start = async (videoEl, onprogress) => {
    video = videoEl;
    try {
      if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia || !window.Worker || !window.createImageBitmap) throw new Error('unsupported');
      if (!stream) stream = await navigator.mediaDevices.getUserMedia({ audio: false, video: { facingMode: 'user', width: { ideal: 960 }, height: { ideal: 540 } } });
      video.srcObject = stream; await video.play().catch(() => {});
      await loadWorker(onprogress);
      if (!stream) throw new Error('cancelled');
      if (!running) { running = true; busy = false; pump(); }
    } catch (e) {
      E.stop();
      const n = e && e.name;
      throw new Error(n === 'NotAllowedError' || n === 'SecurityError' ? '카메라를 쓸 수 없게 막혀 있어요'
        : n === 'NotFoundError' || n === 'OverconstrainedError' ? '카메라를 찾지 못했어요'
        : e && e.message === 'unsupported' ? '이 브라우저는 몸 인식을 못 해요. 크롬이나 엣지에서 열어 주세요'
        : e && e.message === 'cancelled' ? 'cancelled' : '몸 인식 준비 파일을 받지 못했어요');
    }
  };
  E.stop = () => {
    running = false; E.people = [];
    if (stream) stream.getTracks().forEach(t => t.stop());
    stream = null; if (video) video.srcObject = null;
  };
  E.aspect = () => video && video.videoWidth ? video.videoWidth + ' / ' + video.videoHeight : '';

  /* 몸 점 그리기 */
  const COL = { O: '#1D4E9E', X: '#C8202F', M: '#8A8478' };
  E.draw = (cv, people, sideFn) => {
    if (!cv) return;
    const r = cv.getBoundingClientRect(), W = Math.round(r.width), H = Math.round(r.height);
    if (!W || !H) return;
    if (cv.width !== W || cv.height !== H) { cv.width = W; cv.height = H; }
    const g = cv.getContext('2d'); g.clearRect(0, 0, W, H);
    people.forEach(p => {
      const s = sideFn(p); if (!s) return;
      const P = i => [(1 - p[i][0]) * W, p[i][1] * H];
      g.lineCap = 'round'; g.strokeStyle = COL[s]; g.fillStyle = COL[s];
      g.lineWidth = Math.max(6, W / 90);
      const a = P(LS), b = P(RS);
      g.beginPath(); g.moveTo(a[0], a[1]); g.lineTo(b[0], b[1]); g.stroke();
      [[1, 3, 5], [2, 4, 6]].forEach(([s0, e0, w0]) => { if (p[e0][2] > 0.4) { g.beginPath(); g.moveTo(...P(s0)); g.lineTo(...P(e0)); if (p[w0][2] > 0.4) g.lineTo(...P(w0)); g.stroke(); } });
      const n = P(0), rad = Math.max(16, Math.hypot(a[0] - b[0], a[1] - b[1]) * 0.32);
      g.beginPath(); g.arc(n[0], n[1], rad, 0, 7); g.lineWidth = Math.max(5, W / 120); g.stroke();
      g.font = `${Math.round(rad * 1.2)}px Jua, sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle';
      g.fillText(s === 'M' ? '?' : s, n[0], n[1] - rad * 2);
    });
  };
  return E;
})();

/* ===== 1) 학생 노트북: 방 만들기의 몸으로 OX ===== */
const BodyPlayer = (() => {
  let box = null, state = 'off', side = null, since = 0, sent = null, onAnswer = null;

  function make() {
    box = document.createElement('div');
    box.className = 'bcam pcam'; box.id = 'pCam';
    box.innerHTML = `<video playsinline muted></video><canvas></canvas>
      <div class="bhalf o"><span>O</span></div><div class="bhalf x"><span>X</span></div>
      <div class="bmsg" hidden></div>`;
  }
  function msg(t) { const m = box && box.querySelector('.bmsg'); if (!m) return; m.hidden = !t; m.innerHTML = t || ''; }
  function frame() {
    if (!box) return;
    const me = Eye.nearest();
    const s = me ? Eye.sideOf(me, side) : null;
    Eye.draw(box.querySelector('canvas'), me ? [me] : [], p => Eye.sideOf(p, side));
    if (s !== side) { side = s; since = performance.now(); }
    box.querySelector('.o').classList.toggle('on', side === 'O');
    box.querySelector('.x').classList.toggle('on', side === 'X');
    if (state === 'ready') msg(me ? (side === 'M' ? '가운데 선에서 한쪽으로 가요' : '') : '카메라에 어깨까지 보이게 앉아요');
    // 0.4초 넘게 한쪽에 있으면 그 답을 내요 (시간 안에는 몇 번이고 바꿀 수 있어요)
    if ((side === 'O' || side === 'X') && side !== sent && performance.now() - since > 400 && onAnswer) { sent = side; onAnswer(side); }
  }
  async function start() {
    state = 'loading'; msg('카메라를 켜고 있어요<br><small>처음 한 번은 준비 파일(약 20MB)을 받아요</small>');
    Eye.on = frame;
    try {
      await Eye.start(box.querySelector('video'), v => { if (state === 'loading') msg(`몸 인식 준비 중 ${Math.round(v * 100)}%`); });
      state = 'ready'; box.style.aspectRatio = Eye.aspect(); msg('');
    } catch (e) {
      state = 'err'; msg(`${e.message}<br><small>아래 O·X 버튼을 눌러 답해요</small>`);
    }
  }
  return {
    /* renderPlayer가 그릴 때마다 불러요. slot이 있으면 카메라 화면을 그 자리로 옮겨요. */
    place(slot, I, mine, answer) {
      const want = I && I.game === 'body' && I.status !== 'lobby' && I.status !== 'end';
      if (!want) { if (state !== 'off') { Eye.stop(); Eye.on = null; state = 'off'; } if (box) box.remove(); return; }
      if (!box) make();
      onAnswer = answer; sent = mine == null ? null : mine;
      if (slot) { slot.replaceWith(box); box.hidden = false; const v = box.querySelector('video'); if (v.srcObject) v.play().catch(() => {}); }
      else { box.hidden = true; if (!box.isConnected) document.body.append(box); }
      if (state === 'off') start();
    },
  };
})();

/* ===== 2) 칠판 하나로: 칠판 컴퓨터 카메라 앞에 여럿이 ===== */
const BodyOX = (() => {
  const { S, CFG, panel, esc, SND, paint, shuffle } = window.GW;
  const B = { qs: [], i: -1, phase: 'off', snap: null, right: 0, seen: 0 };
  let lastSec = -1, V = null;
  const vid = () => { if (!V) { V = document.createElement('video'); V.playsInline = true; V.muted = true; } return V; };
  const el = () => document.getElementById('hBody');
  const side = p => Eye.sideOf(p);
  function count(people) { const c = { O: 0, X: 0, M: 0 }; people.forEach(p => { const s = side(p); if (s) c[s]++; }); return c; }

  function draw() {
    Eye.draw(document.getElementById('bCanvas'), Eye.people, side);
    const c = B.snap || count(Eye.people);
    const o = document.getElementById('bCntO'), x = document.getElementById('bCntX'), m = document.getElementById('bMid');
    if (o) o.textContent = c.O + '명';
    if (x) x.textContent = c.X + '명';
    if (m) m.hidden = !c.M || !!B.snap;
  }
  const q = () => B.qs[B.i] || null;
  const left = () => Math.max(0, Math.ceil((B.endAt - Date.now()) / 1000));

  function render() {
    const root = el(); paint(root, 'body');
    const Q = q(), ph = B.phase;
    const timer = ph === 'q' ? `<div class="timer" id="bTm">${left()}</div>` : '';
    const top = `<div class="stop"><span class="tag">몸으로 OX</span><span class="meta">${B.i >= 0 && B.i < B.qs.length ? (B.i + 1) + ' / ' + B.qs.length : B.qs.length + '문제'}</span><span class="sp"></span>${timer}</div>`;
    let head = '';
    if (ph === 'load') head = `<p class="qt">카메라를 켜고 있어요</p><div class="bload"><i id="bProg"></i></div><p class="bnote">처음 한 번은 준비 파일(약 20MB)을 받느라 조금 걸려요</p>`;
    else if (ph === 'err') head = `<p class="qt">${esc(B.err)}</p><p class="bnote">카메라가 있는 컴퓨터에서, 주소창의 카메라 권한을 '허용'으로 바꾼 뒤 다시 해 보세요</p>`;
    else if (ph === 'ready') head = `<p class="qt">카메라 앞에 서 보세요</p><ol class="help bhelp"><li>1. 몸이 보이면 머리에 동그라미가 생겨요</li><li>2. 맞으면 <b class="bo">왼쪽 O</b>, 틀리면 <b class="bx">오른쪽 X</b>로 가요</li><li>3. 시간이 끝날 때 서 있는 쪽이 답이에요</li></ol>`;
    else if (ph === 'count') head = `<div class="qno">제 ${B.i + 1} 문</div><p class="qt">${esc(Q.t)}</p><div class="count3" id="bC3">${Math.ceil((B.startAt - Date.now()) / 1000)}</div>`;
    else if (ph === 'end') head = `<div class="bend"><img src="assets/jg-congrats.webp" alt=""><div><h2>과거 시험 끝!</h2><p class="okline"><b>${B.qs.length}</b>문제 · 맞힌 사람 모두 <b>${B.right}</b>번 <span>/ ${B.seen}번</span></p></div></div>`;
    else {
      const rv = ph === 'reveal';
      head = `<div class="qhead"><div><div class="qno">제 ${B.i + 1} 문</div><p class="qt">${esc(Q.t)}</p></div><img class="qpic" src="assets/${ph === 'q' ? 'jg-ox' : rv ? 'jg-right' : 'jg-timeup'}.webp" alt=""></div>`;
      if (rv) {
        const c = B.snap, ok = c[Q.a], all = c.O + c.X;
        head += `<div class="notes"><div class="okline">정답 <b>${Q.a}</b> · <b>${ok}</b>명 정답 <span>/ ${all}명</span></div>${Q.ex ? `<div class="flash">${esc(Q.ex)}</div>` : ''}</div>`;
      }
    }
    const rvA = ph === 'reveal' ? Q.a : '';
    const cam = ph === 'end' || ph === 'err' ? '' : `
      <div class="bcam" id="bCam">
        <div id="bVslot"></div>
        <canvas id="bCanvas"></canvas>
        <div class="bhalf o${rvA === 'O' ? ' right' : rvA === 'X' ? ' dim' : ''}"><span>O</span><em id="bCntO">0명</em></div>
        <div class="bhalf x${rvA === 'X' ? ' right' : rvA === 'O' ? ' dim' : ''}"><span>X</span><em id="bCntX">0명</em></div>
        <div class="bmid" id="bMid" hidden>가운데 선에 있으면 답으로 안 세요</div>
      </div>`;
    let bot = '';
    if (ph === 'ready') bot = `<button class="btn big" type="button" data-b="next">첫 문제</button>`;
    if (ph === 'q') bot = `<button class="btn gh" type="button" data-b="more">+10초</button><button class="btn gh" type="button" data-b="close">지금 마감</button>`;
    if (ph === 'closed') bot = `<span class="note">마감! 정답을 공개할까요?</span><span class="sp"></span><button class="btn big" type="button" data-b="reveal">정답 공개</button>`;
    if (ph === 'reveal') bot = `<button class="btn big" type="button" data-b="next">${B.i + 1 >= B.qs.length ? '결과 보기' : '다음 문제'}</button>`;
    if (ph === 'end') bot = `<button class="btn gh" type="button" data-b="again">다시 하기</button><button class="btn big" type="button" data-b="lobby">다른 시험 보기</button>`;
    if (ph === 'err') bot = `<button class="btn big" type="button" data-b="retry">다시 해 보기</button>`;
    const quit = ph === 'end' ? '' : `<button class="btn gh" type="button" data-b="lobby">그만하기</button>`;
    root.innerHTML = top + `<div class="card qcard bbody">${head}${cam}</div><div class="sbot"><span class="sp"></span>${bot}${quit}</div>`;
    const slot = document.getElementById('bVslot');
    if (slot) { slot.replaceWith(vid()); vid().play().catch(() => {}); const a = Eye.aspect(); if (a) document.getElementById('bCam').style.aspectRatio = a; }
    draw();
  }

  function tick() {
    if (B.phase === 'count') {
      const s = Math.ceil((B.startAt - Date.now()) / 1000), c3 = document.getElementById('bC3');
      if (s <= 0) { B.phase = 'q'; B.endAt = Date.now() + B.time * 1000; lastSec = -1; SND.start(); render(); return; }
      if (c3 && c3.textContent !== String(s)) { c3.textContent = s; SND.tick(); }
    } else if (B.phase === 'q') {
      const t = left(), tm = document.getElementById('bTm');
      if (tm) { tm.textContent = t; tm.classList.toggle('hurry', t <= 3); }
      if (t !== lastSec) { lastSec = t; if (t <= 3 && t > 0) SND.tick(); }
      if (t <= 0) closeQ();
    }
  }
  setInterval(tick, 200);

  function nextQ() {
    B.i++; B.snap = null;
    if (B.i >= B.qs.length) { B.phase = 'end'; Eye.stop(); SND.win(); render(); return; }
    B.phase = 'count'; B.startAt = Date.now() + 3200; render();
  }
  function closeQ() { B.snap = count(Eye.people); B.phase = 'closed'; SND.end(); render(); }
  function reveal() { const c = B.snap; B.right += c[q().a]; B.seen += c.O + c.X; B.phase = 'reveal'; SND.ok(); render(); }

  async function boot() {
    B.phase = 'load'; render();
    Eye.on = draw;
    try {
      await Eye.start(vid(), v => { const p = document.getElementById('bProg'); if (p) p.style.width = Math.round(v * 100) + '%'; });
      B.phase = B.i < 0 ? 'ready' : 'count';
      if (B.phase === 'count') B.startAt = Date.now() + 3200;
      render();
    } catch (e) { B.err = e.message; B.phase = 'err'; render(); }
  }
  function start(qs, time) {
    B.qs = qs; B.time = time; B.i = -1; B.right = 0; B.seen = 0; B.snap = null;
    S.body = true; panel('hBody'); boot();
  }
  function stop() { Eye.stop(); Eye.on = null; B.phase = 'off'; S.body = false; }

  document.getElementById('hBody').addEventListener('click', e => {
    const b = e.target.closest('[data-b]'); if (!b) return;
    const a = b.dataset.b;
    if (a === 'next') nextQ();
    if (a === 'close') closeQ();
    if (a === 'more' && B.phase === 'q') B.endAt = Math.max(B.endAt, Date.now()) + 10000;
    if (a === 'reveal') reveal();
    if (a === 'retry') boot();
    if (a === 'again') { B.i = -1; B.right = 0; B.seen = 0; B.qs = CFG.order === 'rand' ? shuffle(B.qs) : B.qs; boot(); }
    if (a === 'lobby') { stop(); panel('hLobby'); window.GW.render(); }
  });

  return { start, stop };
})();

/* 몸으로 OX: 칠판(선생님) 컴퓨터 카메라 앞에서 왼쪽(O)·오른쪽(X)으로 움직여 답해요.
   학생 기기는 필요 없어요. 카메라 그림은 이 컴퓨터 안에서만 쓰고 어디에도 보내지 않아요.
   index.html이 window.GW로 넘겨준 S, CFG, panel 등을 같이 써요. */
const BodyOX = (() => {
  const { S, CFG, panel, esc, SND, paint, shuffle } = window.GW;
  const LS = 1, RS = 2, NOSE = 0; // pose-worker.js의 KEEP 순서
  const B = { qs: [], i: -1, phase: 'off', people: [], snap: null, right: 0, seen: 0 };
  let worker = null, stream = null, running = false, busy = false, loading = null, lastSec = -1;
  const el = () => document.getElementById('hBody');
  const video = () => document.getElementById('bVideo');

  /* 사람 한 명이 어느 쪽에 섰는지: 화면은 거울처럼 보여요 */
  function sideOf(p) {
    if (!p || p[LS][2] < 0.5 || p[RS][2] < 0.5) return null;
    const x = 1 - (p[LS][0] + p[RS][0]) / 2;
    return x < 0.45 ? 'O' : x > 0.55 ? 'X' : 'M';
  }
  function count(people) {
    const c = { O: 0, X: 0, M: 0 };
    people.forEach(p => { const s = sideOf(p); if (s) c[s]++; });
    return c;
  }

  /* 카메라 + 인식 일꾼 */
  function loadWorker(onprogress) {
    if (worker) return Promise.resolve();
    if (loading) return loading;
    loading = new Promise((ok, no) => {
      const w = new Worker('pose-worker.js');
      w.onmessage = e => {
        const m = e.data;
        if (m.type === 'progress') onprogress(m.value);
        else if (m.type === 'ready') { worker = w; ok(); }
        else if (m.type === 'error') { w.terminate(); no(new Error('load')); }
        else if (m.type === 'pose') { busy = false; if (running) { B.people = m.people || []; draw(); } }
      };
      w.onerror = () => { w.terminate(); no(new Error('load')); };
    }).finally(() => { loading = null; });
    return loading;
  }
  async function camOn() {
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia || !window.Worker || !window.createImageBitmap) throw new Error('unsupported');
    const v = video();
    stream = await navigator.mediaDevices.getUserMedia({ audio: false, video: { facingMode: 'user', width: { ideal: 960 }, height: { ideal: 540 } } });
    v.srcObject = stream; await v.play().catch(() => {});
    if (v.videoWidth) document.getElementById('bCam').style.aspectRatio = v.videoWidth + ' / ' + v.videoHeight;
    else v.onloadedmetadata = () => { document.getElementById('bCam').style.aspectRatio = v.videoWidth + ' / ' + v.videoHeight; };
  }
  function camOff() {
    running = false;
    if (stream) stream.getTracks().forEach(t => t.stop());
    stream = null; const v = video(); if (v) v.srcObject = null;
  }
  async function pump() {
    if (!running) return;
    const v = video();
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

  /* 몸 점 그리기 + 지금 인원 */
  function draw() {
    const cv = document.getElementById('bCanvas'); if (!cv) return;
    const r = cv.getBoundingClientRect(), W = Math.round(r.width), H = Math.round(r.height);
    if (cv.width !== W || cv.height !== H) { cv.width = W; cv.height = H; }
    const g = cv.getContext('2d'); g.clearRect(0, 0, W, H);
    const col = { O: '#1D4E9E', X: '#C8202F', M: '#8A8478' };
    B.people.forEach(p => {
      const s = sideOf(p); if (!s) return;
      const P = i => [(1 - p[i][0]) * W, p[i][1] * H];
      g.lineCap = 'round'; g.strokeStyle = col[s]; g.fillStyle = col[s];
      g.lineWidth = Math.max(6, W / 90);
      const [a, b] = [P(LS), P(RS)];
      g.beginPath(); g.moveTo(a[0], a[1]); g.lineTo(b[0], b[1]); g.stroke();
      [[1, 3, 5], [2, 4, 6]].forEach(([s0, e0, w0]) => { if (p[e0][2] > 0.4) { g.beginPath(); g.moveTo(...P(s0)); g.lineTo(...P(e0)); if (p[w0][2] > 0.4) g.lineTo(...P(w0)); g.stroke(); } });
      const n = P(NOSE), rad = Math.max(16, Math.hypot(a[0] - b[0], a[1] - b[1]) * 0.32);
      g.beginPath(); g.arc(n[0], n[1], rad, 0, 7); g.lineWidth = Math.max(5, W / 120); g.stroke();
      g.font = `${Math.round(rad * 1.2)}px Jua, sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle';
      g.fillText(s === 'M' ? '?' : s, n[0], n[1] - rad * 2);
    });
    const c = B.snap || count(B.people);
    const o = document.getElementById('bCntO'), x = document.getElementById('bCntX'), m = document.getElementById('bMid');
    if (o) o.textContent = c.O + '명';
    if (x) x.textContent = c.X + '명';
    if (m) m.hidden = !c.M || !!B.snap;
  }

  /* 화면 */
  function q() { return B.qs[B.i] || null; }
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
        <video id="bVideo" playsinline muted></video>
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
    const keep = video(); // 카메라 화면은 다시 그리지 않고 옮겨 붙여요
    root.innerHTML = top + `<div class="card qcard bbody">${head}${cam}</div><div class="sbot"><span class="sp"></span>${bot}${quit}</div>`;
    if (keep && stream && document.getElementById('bVideo')) {
      const nv = document.getElementById('bVideo'); nv.replaceWith(keep);
      document.getElementById('bCam').style.aspectRatio = keep.videoWidth ? keep.videoWidth + ' / ' + keep.videoHeight : '';
    }
    draw();
  }
  const left = () => Math.max(0, Math.ceil((B.endAt - Date.now()) / 1000));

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
    if (B.i >= B.qs.length) { B.phase = 'end'; camOff(); SND.win(); render(); return; }
    B.phase = 'count'; B.startAt = Date.now() + 3200; render();
  }
  function closeQ() { B.snap = count(B.people); B.phase = 'closed'; SND.end(); render(); }
  function reveal() {
    const c = B.snap; B.right += c[q().a]; B.seen += c.O + c.X;
    B.phase = 'reveal'; SND.ok(); render();
  }

  async function boot() {
    B.phase = 'load'; render();
    try {
      await camOn();
      await loadWorker(v => { const p = document.getElementById('bProg'); if (p) p.style.width = Math.round(v * 100) + '%'; });
      running = true; busy = false; pump();
      B.phase = B.i < 0 ? 'ready' : 'count';
      if (B.phase === 'count') B.startAt = Date.now() + 3200;
      render();
    } catch (e) {
      camOff();
      const n = e && e.name;
      B.err = n === 'NotAllowedError' || n === 'SecurityError' ? '카메라를 쓸 수 없게 막혀 있어요'
        : n === 'NotFoundError' || n === 'OverconstrainedError' ? '카메라를 찾지 못했어요'
        : e && e.message === 'unsupported' ? '이 브라우저는 몸 인식을 못 해요. 크롬이나 엣지에서 열어 주세요'
        : '몸 인식 준비 파일을 받지 못했어요';
      B.phase = 'err'; render();
    }
  }

  function start(qs, time) {
    B.qs = qs; B.time = time; B.i = -1; B.right = 0; B.seen = 0; B.snap = null; B.people = [];
    S.body = true; panel('hBody'); boot();
  }
  function stop() { camOff(); B.phase = 'off'; S.body = false; }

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

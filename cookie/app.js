const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)];
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const calm = matchMedia('(prefers-reduced-motion:reduce)').matches;
const MAX = 60;
const shuffle = a => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]] } return a };
const cookie = (cls = '') => `<svg class="ck ${cls}" viewBox="0 0 200 150" aria-hidden="true"><g class="hl-l"><use href="#ck-l"/></g><g class="hl-r"><use href="#ck-r"/></g><path class="crack" d="M100 20 L94 42 L107 62 L93 80 L102 96" pathLength="100"/></svg>`;

/* ===== 소리 ===== */
let AC = null, soundOn = ls.get('ck-sound', true);
function noise(at, dur, freq, vol) {
  const n = AC.sampleRate * dur, b = AC.createBuffer(1, n, AC.sampleRate), d = b.getChannelData(0);
  for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / n) ** 3;
  const s = AC.createBufferSource(), f = AC.createBiquadFilter(), g = AC.createGain();
  s.buffer = b; f.type = 'bandpass'; f.frequency.value = freq; g.gain.value = vol; s.connect(f).connect(g).connect(AC.destination); s.start(at);
}
function tone(at, hz, dur, vol) { const o = AC.createOscillator(), g = AC.createGain(); o.type = 'triangle'; o.frequency.value = hz; g.gain.setValueAtTime(vol, at); g.gain.exponentialRampToValueAtTime(.001, at + dur); o.connect(g).connect(AC.destination); o.start(at); o.stop(at + dur) }
function snd(k) {
  if (!soundOn) return;
  try {
    AC = AC || new (window.AudioContext || window.webkitAudioContext)(); if (AC.state === 'suspended') AC.resume(); const t = AC.currentTime;
    if (k === 'tap') noise(t, .07, 2600, .5);
    if (k === 'crack') { noise(t, .12, 2200, .9); noise(t + .06, .16, 3400, .7); [660, 880, 1170].forEach((h, i) => tone(t + .16 + i * .08, h, .3, .12)) }
    if (k === 'pop') tone(t, 520, .14, .1);
    if (k === 'yes') [523, 659, 784, 1046].forEach((h, i) => tone(t + i * .09, h, .35, .13));
  } catch (e) {}
}
const paintSound = () => { $('#soundBtn').textContent = soundOn ? '소리 켬' : '소리 끔'; $('#soundBtn').setAttribute('aria-pressed', soundOn) };
$('#soundBtn').onclick = () => { soundOn = !soundOn; ls.set('ck-sound', soundOn); paintSound(); snd('pop') }; paintSound();

/* ===== 창과 알림 ===== */
let tt; function toast(m) { const t = $('#toast'); t.textContent = m; t.classList.add('on'); clearTimeout(tt); tt = setTimeout(() => t.classList.remove('on'), 2600) }
const oops = e => { console.error(e); toast('연결이 안 돼요. 인터넷을 확인해 주세요.') };
let dlgKind = null, dlgBack = null;
function openDlg(kind, html) { if (!dlgKind) dlgBack = document.activeElement; dlgKind = kind; $('#dlgIn').innerHTML = html; $('#dlg').hidden = false; $('#dlgIn').dataset.kind = kind; $('#dlgIn').querySelector('textarea,input,button')?.focus() }
function closeDlg() { dlgKind = null; $('#dlg').hidden = true; $('#dlgIn').innerHTML = ''; dlgBack?.focus?.() }
$('#dlg').onclick = e => { if (e.target.id === 'dlg' || e.target.closest('[data-close]')) closeDlg() };
function ask(title, text, yes) {
  return new Promise(r => {
    openDlg('ask', `<h2>${esc(title)}</h2><p>${esc(text)}</p><div class="row"><button class="btn" type="button" data-close>아니요</button><button class="btn main" type="button" id="askYes">${esc(yes)}</button></div>`);
    $('#askYes').onclick = () => { closeDlg(); r(true) };
  });
}
addEventListener('keydown', e => { if (e.key !== 'Escape') return; if (dlgKind) closeDlg(); else if (!$('#big').hidden) $('#big [data-bigclose]')?.click() });

/* ===== 상태 =====
   info: {app, owner, game, status:'write'|'play', by, dec:{id:{v,s}}, chk:{uid,n,ok}, names:[{i,n}],
          deal:{key:{t,to,by}}, open:{key:true}                       ← 응원 쿠키
          order:[id], cur:{k,t,st,who,whoId}, done:{k:{t,n,c}}, sc:{uid:맞힌 수}}   ← 나를 맞혀 봐
   players/{uid}: {name, joined, t, at, open, a:{k,i}}  (직접 넣은 쿠키는 man:true) */
const S = { role: null, code: null, uid: null, info: null, players: {}, me: null, offs: [], seen: {} };
const G = () => GAMES[S.info?.game] || GAMES.cheer;
const kids = () => { // 같은 이름은 (2), (3) 을 붙여 구별
  const n = {}; return Object.entries(S.players || {}).filter(([, p]) => p && p.name && !p.man).map(([id, p]) => ({ id, ...p })).sort((a, b) => (a.joined || 0) - (b.joined || 0))
    .map(p => { n[p.name] = (n[p.name] || 0) + 1; return n[p.name] > 1 ? { ...p, name: `${p.name} (${n[p.name]})` } : p });
};
const mans = () => Object.entries(S.players || {}).filter(([, p]) => p && p.man && p.t).map(([id, p]) => ({ id, ...p })).sort((a, b) => a.at - b.at);
const texts = () => [...kids().filter(p => p.t), ...mans()];
const decOf = p => p.man ? 'ok' : (d => d && d.v === p.at ? d.s : 'wait')(S.info?.dec?.[p.id]);
const oks = () => texts().filter(p => decOf(p) === 'ok'), waits = () => texts().filter(p => decOf(p) === 'wait');
const path = p => `rooms/${S.code}/${p}`;
const setInfo = up => Net.update(path('info'), up).catch(oops);
const setDec = (p, s) => setInfo({ ['dec/' + p.id]: { v: p.at, s } });

function show(v) { $$('.view').forEach(s => s.hidden = s.id !== 'v-' + v); document.body.dataset.view = v }
function leave() {
  S.offs.forEach(f => f && f()); Object.assign(S, { role: null, code: null, info: null, players: {}, me: null, offs: [], seen: {} });
  ['ck-host', 'ck-kid', 'ck-chk'].forEach(k => ss.del(k)); $('#roomPill').hidden = $('#gName').hidden = true; $('#big').hidden = true; bigKey = null; closeDlg();
}
async function wipe(code) { for (const p of ['info', 'players']) try { await Net.remove(`rooms/${code}/${p}`) } catch (e) { console.error(e) } ls.set('ck-rooms', ls.get('ck-rooms', []).filter(c => c !== code)) }
async function goHome() { const c = S.role === 'host' && S.code; leave(); show('home'); history.replaceState(null, '', location.pathname); if (c) await wipe(c) }
$('#homeBtn').onclick = async () => {
  if (S.role === 'host' && !await ask('방을 닫을까요?', '학생들이 쓴 글도 모두 지워져요.', '방 닫기')) return;
  if (S.role === 'kid' && !await ask('방에서 나갈까요?', '방 번호를 넣으면 다시 들어올 수 있어요.', '나가기')) return;
  goHome();
};
addEventListener('beforeunload', e => { if (S.role === 'host' && texts().length) { e.preventDefault(); e.returnValue = '' } });

/* ===== 방 만들기 (선생님) ===== */
$$('[data-make]').forEach(b => b.onclick = async () => { b.disabled = true; try { await makeRoom(b.dataset.make) } catch (e) { oops(e) } b.disabled = false });
async function makeRoom(game) {
  const uid = await ready(); let code = null;
  // 지난번에 닫지 못한 내 방부터 치워요
  for (const c of ls.get('ck-rooms', [])) { const o = await Net.get(`rooms/${c}/info`); if (!o || (o.app === 'cookie' && o.owner === uid)) await wipe(c); else ls.set('ck-rooms', ls.get('ck-rooms', []).filter(x => x !== c)) }
  for (let i = 0; i < 30 && !code; i++) { const c = String(1000 + Math.floor(Math.random() * 9000)); if (!await Net.get(`rooms/${c}/info`)) code = c }
  if (!code) throw new Error('nocode');
  await Net.remove(`rooms/${code}/players`);
  await Net.set(`rooms/${code}/info`, { app: 'cookie', owner: uid, game, status: 'write', created: Net.now() });
  ls.set('ck-rooms', [...ls.get('ck-rooms', []), code]);
  host(code, uid);
}
const baseUrl = () => location.href.split(/[?#]/)[0]; // 지금 열린 주소를 그대로 (학교에서 막힌 주소로 가지 않게)
const qrSvg = url => { try { const q = qrcode(0, 'M'); q.addData(url); q.make(); return q.createSvgTag({ cellSize: 6, margin: 2, scalable: true }) } catch (e) { return '' } };
function host(code, uid) {
  leave(); Object.assign(S, { role: 'host', code, uid }); ss.set('ck-host', code);
  const url = baseUrl() + '?room=' + code; $('#qr').innerHTML = qrSvg(url); $('#bigCode').textContent = code; $('#joinUrl').textContent = decodeURI(url.split('?')[0]).replace(/^https?:\/\//, '');
  $('#roomPillCode').textContent = code; $('#roomPill').hidden = false;
  S.offs.push(Net.on(path('info'), v => { if (S.role !== 'host') return; if (!v) { if (S.info) goHome(); return } S.info = v; hostPaint() }));
  S.offs.push(Net.on(path('players'), v => { if (S.role !== 'host') return; const b = texts().length; S.players = v || {}; if (texts().length > b) snd('pop'); hostPaint() }));
}
function hostPaint() {
  if (!S.info) return; $('#gName').textContent = G().name; $('#gName').hidden = false;
  if (S.info.status === 'write') { show('write'); $('#big').hidden = true; bigKey = null; paintWrite() } else { show('play'); if (S.info.game === 'cheer') { dealLate(); paintCheer() } else paintGuess() }
  if (dlgKind === 'review') paintReview($('#dlgIn .rv')); if (dlgKind === 'phone') paintPhone();
}

// 쿠키 판: 칸 수에 맞춰 가장 크게
function fit(grid, n, ratio) {
  const box = grid.parentElement, W = box.clientWidth - 32, H = box.clientHeight - 32, gap = 12; if (!n || W <= 0) return; let best = { w: 0, c: 1 };
  for (let c = 1; c <= n; c++) { const r = Math.ceil(n / c), w = Math.min((W - gap * (c - 1)) / c, ((H - gap * (r - 1)) / r) * ratio); if (w > best.w) best = { w, c } }
  const w = Math.max(W < 600 ? 100 : 88, Math.min(best.w, 380)); grid.style.setProperty('--w', w + 'px'); grid.style.setProperty('--h', w / ratio + 'px'); grid.style.setProperty('--c', Math.max(1, Math.min(best.c, Math.floor((W + gap) / (w + gap)))));
}
addEventListener('resize', () => { if (S.role === 'host') hostPaint() });

function paintWrite() {
  const ks = kids(), ms = mans(), w = waits().length, ok = oks().length, wrote = ks.filter(p => p.t).length;
  $('#howList').innerHTML = G().how.map(h => `<li>${h}</li>`).join('');
  $('#wCount').textContent = `학생 ${ks.length}명, 쿠키 ${wrote + ms.length}개`;
  $('#wNote').textContent = !ks.length && !ms.length ? '' : w ? `하얀 반죽은 확인을 기다리는 글이에요. 확인하면 노릇하게 구워져요.` : ok ? '모두 노릇하게 구워졌어요.' : '학생들이 쓰는 중이에요.';
  const cells = [...ks, ...ms]; $('#wEmpty').hidden = !!cells.length;
  $('#wGrid').innerHTML = cells.map(p => { const st = !p.t ? 'none' : decOf(p) === 'ok' ? 'ok' : decOf(p) === 'no' ? 'none' : 'wait'; return `<div class="cell ${st}">${cookie(st === 'ok' ? '' : 'dough')}<span class="nm">${esc(p.man ? (p.name === '-' ? '직접 넣음' : p.name) : p.name)}</span><button class="x" type="button" data-out="${esc(p.id)}" aria-label="${esc(p.name)} 빼기">×</button></div>` }).join('');
  fit($('#wGrid'), cells.length, 1.15);
  $('#checkBtn').textContent = w ? `글 확인하기 ${w}` : '글 확인하기'; $('#checkBtn').classList.toggle('hot', w > 0);
  $('#byWrap').hidden = S.info.game !== 'cheer'; $('#byBox').checked = !!S.info.by; $('#startBtn').disabled = !ok;
}
$('#byBox').onchange = e => setInfo({ by: e.target.checked || null });
$('#wGrid').onclick = async e => { const b = e.target.closest('[data-out]'); if (!b) return; const id = b.dataset.out, p = [...kids(), ...mans()].find(x => x.id === id); if (p && await ask(p.man ? '이 쿠키를 뺄까요?' : `${p.name} 학생을 내보낼까요?`, p.man ? '넣은 글이 지워져요.' : '쓴 글도 함께 지워져요. 방 번호로 다시 들어올 수 있어요.', '빼기')) Net.remove(path('players/' + id)).catch(oops) };

/* 직접 넣기: 기기 없는 학생이나 선생님 쿠키 */
$('#addBtn').onclick = () => {
  const g = S.info.game === 'guess';
  openDlg('add', `<h2>쿠키 직접 넣기</h2><p>${g ? '한 줄에 하나씩, <b>이름 / 힌트</b> 로 써요.' : '한 줄에 응원 하나씩 써요.'} 종이에 받은 글을 옮길 때 편해요.</p><textarea id="addTx" rows="7" aria-label="넣을 글" placeholder="${g ? '김하늘 / 나는 매운 떡볶이를 제일 좋아해요' : '올해는 네가 바라던 일이 이루어질 거야'}"></textarea><p class="err" id="addErr" role="alert"></p><div class="row"><button class="btn" type="button" data-close>그만두기</button><button class="btn main" type="button" id="addGo">쿠키에 넣기</button></div>`);
  $('#addGo').onclick = async () => {
    const up = {}; let bad = 0, n = 0; const t0 = Net.now();
    $('#addTx').value.split('\n').map(l => l.trim()).filter(Boolean).forEach((l, i) => { let name = '-', t = l; if (g) { const k = l.indexOf('/'); name = l.slice(0, k).trim().slice(0, 10); t = l.slice(k + 1).trim(); if (k < 1 || !name || !t) { bad++; return } } if (t.length > MAX) { bad++; return } up['x' + Math.random().toString(36).slice(2, 9)] = { man: true, name, t, at: t0 + i }; n++ });
    if (bad || !n) { $('#addErr').textContent = !n && !bad ? '넣을 글을 써 주세요.' : g ? `${bad}줄은 '이름 / 힌트' 모양이 아니거나 ${MAX}자가 넘어요.` : `${bad}줄은 ${MAX}자가 넘어요. 조금 줄여 주세요.`; return }
    try { await Net.update(path('players'), up); closeDlg(); toast(`쿠키 ${n}개를 넣었어요`) } catch (e) { oops(e) }
  };
};

/* 글 확인: 이 화면 또는 선생님 휴대폰 */
$('#checkBtn').onclick = () => {
  if (S.info.chk?.ok) return paintPhone(true);
  openDlg('pick', `<h2>어디에서 확인할까요?</h2><div class="two"><button class="pick" type="button" id="onPhone"><b>내 휴대폰</b><span>칠판에는 글이 보이지 않아요</span></button><button class="pick" type="button" id="onHere"><b>이 화면</b><span>글이 칠판에 그대로 보여요. 화면을 잠시 가려 주세요</span></button></div><div class="row"><button class="btn" type="button" data-close>닫기</button></div>`);
  $('#onPhone').onclick = () => paintPhone(true); $('#onHere').onclick = openReview;
};
function openReview() { openDlg('review', `<div class="rv"></div><div class="row"><button class="btn main" type="button" data-close>다 봤어요</button></div>`); paintReview($('#dlgIn .rv')) }
let phoneSig = '';
function paintPhone(open) {
  const c = S.info.chk, sig = JSON.stringify(c || null); if (!open && sig === phoneSig) return; phoneSig = sig;
  const url = `${baseUrl()}?room=${S.code}&check=1`;
  openDlg('phone', !c ? `<h2>선생님 휴대폰으로 찍어 주세요</h2><div class="qr">${qrSvg(url)}</div><p>휴대폰이 연결되면 이 창에 숫자가 나와요.</p><div class="row"><button class="btn" type="button" data-close>닫기</button></div>`
    : !c.ok ? `<h2>휴대폰에 이 숫자가 보이나요?</h2><p class="pin">${esc(c.n)}</p><p>숫자가 다르면 다른 사람이 찍은 거예요.</p><div class="row"><button class="btn" type="button" id="pNo">아니에요</button><button class="btn main" type="button" id="pYes">네, 맞아요</button></div>`
      : `<h2>휴대폰이 연결되어 있어요</h2><p>휴대폰에서 글을 통과시키면 쿠키가 구워져요.</p><div class="row"><button class="btn" type="button" id="pNo">연결 끊기</button><button class="btn" type="button" id="pHere">이 화면에서 확인</button><button class="btn main" type="button" data-close>닫기</button></div>`);
  $('#pYes') && ($('#pYes').onclick = async () => { await setInfo({ 'chk/ok': true }); closeDlg(); toast('휴대폰을 연결했어요') });
  $('#pNo') && ($('#pNo').onclick = async () => { await setInfo({ chk: null }); if (c.ok) closeDlg() });
  $('#pHere') && ($('#pHere').onclick = openReview);
}
function paintReview(el) {
  const w = waits(), done = texts().filter(p => !p.man && decOf(p) !== 'wait');
  const card = p => { const d = decOf(p); return `<li class="${d}"><p class="who">${esc(p.name)}${d === 'ok' ? '<em>통과</em>' : d === 'no' ? '<em class="n">다시 쓰는 중</em>' : ''}</p><p class="tx">${esc(p.t)}</p><div class="row">${d !== 'no' ? `<button class="btn" type="button" data-d="no" data-id="${esc(p.id)}">다시 쓰게 하기</button>` : ''}${d !== 'ok' ? `<button class="btn main" type="button" data-d="ok" data-id="${esc(p.id)}">통과</button>` : ''}</div></li>` };
  el.innerHTML = `<div class="rvh"><h2>${w.length ? `확인할 글 ${w.length}개` : '확인할 글이 없어요'}</h2>${w.length > 1 ? '<button class="btn" type="button" data-all>모두 통과</button>' : ''}</div>${w.length ? `<ul class="rl">${w.map(card).join('')}</ul>` : '<p>새 글이 오면 여기에 바로 나와요.</p>'}${done.length ? `<h3>확인한 글</h3><ul class="rl">${done.map(card).join('')}</ul>` : ''}`;
  el.onclick = e => {
    if (e.target.closest('[data-all]')) { const up = {}; waits().forEach(p => up['dec/' + p.id] = { v: p.at, s: 'ok' }); setInfo(up); return }
    const b = e.target.closest('[data-d]'); if (b) { const p = texts().find(x => x.id === b.dataset.id); if (p) setDec(p, b.dataset.d) }
  };
}

/* 시작: 쿠키 나누기 */
$('#startBtn').onclick = async () => {
  const w = waits().length; if (w && !await ask('이대로 시작할까요?', `아직 확인하지 않은 글 ${w}개는 빠져요.`, '시작하기')) return;
  S.info.game === 'cheer' ? startCheer() : startGuess();
};
const byOf = p => S.info.by && p.name !== '-' ? p.name : null;
function startCheer() {
  const ks = shuffle(kids()), ok = oks(), mine = shuffle(ok.filter(p => !p.man)).map(p => ({ id: p.id, t: p.t, by: byOf(p) })), man = ok.filter(p => p.man).map(p => ({ t: p.t }));
  const pool = [...mine, ...man], spare = shuffle(SPARE); let i = 0; while (pool.length < ks.length || (ks.length === 1 && pool.length < 2)) pool.push({ t: spare[i++ % spare.length], spare: true });
  const deal = {}, first = shuffle(pool.slice(0, ks.length)), rest = pool.slice(ks.length), all = [...first, ...rest];
  // 자기 쿠키를 받은 사람은 아무 다른 자리와 바꿔요 (바꾼 뒤엔 둘 다 자기 것이 아니에요)
  ks.forEach((k, a) => { if (all[a].id === k.id) { const b = (a + 1 + Math.floor(Math.random() * (all.length - 1))) % all.length;[all[a], all[b]] = [all[b], all[a]] } });
  // 남은 쿠키(직접 넣은 것 등)는 '모두에게'. 모자라서 채운 응원은 남으면 버려요
  all.forEach((c, a) => { if (a < ks.length) deal[ks[a].id] = { t: c.t, by: c.by, to: ks[a].name, o: a }; else if (!c.spare) deal['x' + a] = { t: c.t, by: c.by, o: a } });
  setInfo({ status: 'play', deal, open: null });
}
// 깨는 중에 늦게 들어온 학생에게도 하나
const lateBusy = new Set();
function dealLate() { kids().forEach((k, i) => { if (S.info.deal?.[k.id] || lateBusy.has(k.id)) return; lateBusy.add(k.id); setInfo({ ['deal/' + k.id]: { t: SPARE[Math.floor(Math.random() * SPARE.length)], to: k.name, o: 900 + i } }).then(() => lateBusy.delete(k.id)) }) }
function startGuess() {
  const ok = shuffle(oks()), seen = new Set(), names = [];
  [...kids(), ...ok.filter(p => p.man)].forEach(p => { if (p.man && seen.has(p.name)) return; seen.add(p.name); names.push({ i: p.id, n: p.name }) });
  setInfo({ status: 'play', order: ok.map(p => ({ i: p.id, n: p.name, t: p.t })), names, cur: null, done: null, sc: null });
}
$('#againBtn').onclick = () => {
  openDlg('again', `<h2>새 쿠키를 구울까요?</h2><p>학생들은 방에 그대로 있고, 지금 쿠키는 지워져요.</p><div class="two">${Object.entries(GAMES).map(([k, g]) => `<button class="pick" type="button" data-g="${k}"><b>${g.name}</b><span>${k === 'cheer' ? '서로에게 응원 보내기' : '힌트 보고 누구인지 맞히기'}</span></button>`).join('')}</div><div class="row"><button class="btn" type="button" data-close>그만두기</button></div>`);
  $$('#dlgIn [data-g]').forEach(b => b.onclick = async () => {
    const up = {}; Object.entries(S.players).forEach(([id, p]) => { if (p.man) up[id] = null; else ['t', 'at', 'open', 'a'].forEach(k => up[`${id}/${k}`] = null) });
    closeDlg(); try { await setInfo({ status: 'write', game: b.dataset.g, dec: null, deal: null, open: null, order: null, names: null, cur: null, done: null, sc: null }); if (Object.keys(up).length) await Net.update(path('players'), up) } catch (e) { oops(e) }
  });
};

/* ===== 응원 쿠키 깨기 (칠판) ===== */
const isOpen = k => !!(S.info.open?.[k] || S.players[k]?.open);
let allBusy = false;
function deals() { return Object.entries(S.info.deal || {}).filter(([k]) => k[0] === 'x' && !S.players[k] || S.players[k]?.name).map(([k, d]) => ({ k, ...d })).sort((a, b) => a.o - b.o) }
function paintCheer() {
  const ds = deals(), op = ds.filter(d => isOpen(d.k)).length, fin = op === ds.length;
  $('#pTitle').textContent = fin ? '우리 반이 보낸 응원' : '쿠키를 톡톡 두드려 깨요'; $('#pNote').textContent = fin ? '글을 누르면 크게 보여요' : `${ds.length}개 중 ${op}개를 깼어요`;
  $('#allBtn').hidden = fin; $('#allBtn').disabled = allBusy; $('#allBtn').textContent = '한꺼번에 깨기';
  const g = $('#pGrid'); g.className = 'grid cheer'; fit(g, ds.length, 1.35);
  g.innerHTML = ds.map(d => { const o = isOpen(d.k), fresh = o && S.seen[d.k] !== true && S.seen.on; return `<button class="cell ${o ? 'opened' : 'ok'} ${fresh ? 'fresh' : ''}" type="button" data-k="${esc(d.k)}">${o ? `<span class="slip"><span class="msg">${esc(d.t)}</span></span>` : cookie()}<span class="nm">${d.to ? esc(d.to) + (o ? '에게' : '') : '모두에게'}</span></button>` }).join('');
  let nw = 0; ds.forEach(d => { if (isOpen(d.k)) { if (!S.seen[d.k] && S.seen.on) nw++; S.seen[d.k] = true } else delete S.seen[d.k] }); S.seen.on = true; if (nw && !bigKey) snd('crack');
  fitText(g);
}
function fitText(root) { root.querySelectorAll('.slip .msg').forEach(m => { const s = m.parentElement; let f = Math.min(30, s.clientWidth / 6); do { m.style.fontSize = f + 'px'; f -= 1 } while (f > 11 && (m.scrollHeight > s.clientHeight - 12 || m.scrollWidth > s.clientWidth - 12)) }) }
$('#pGrid').onclick = e => {
  const b = e.target.closest('[data-k]'); if (!b) return; const k = b.dataset.k;
  if (S.info.game === 'cheer') { const d = S.info.deal[k], was = isOpen(k); bigCookie(k, was, d.t, `${d.to ? esc(d.to) + '에게' : '모두에게'}${d.by ? `, ${esc(d.by)} 보냄` : ''}`, `<button class="btn main" type="button" data-bigclose>닫기</button>`); if (!was) setTimeout(() => { if (S.role === 'host') setInfo({ ['open/' + k]: true }) }, calm ? 0 : 900) }
  else { const o = S.info.done?.[k]; o ? bigCookie('d' + k, true, o.t, `<b class="ans">${esc(o.n)}</b>`, `<button class="btn main" type="button" data-bigclose>닫기</button>`) : openGuess(+k) }
};
$('#allBtn').onclick = async () => {
  if (S.info.game === 'guess') { const left = S.info.order.map((_, i) => i).filter(i => !S.info.done?.[i]); if (left.length) openGuess(left[Math.floor(Math.random() * left.length)]); return }
  allBusy = true; $('#allBtn').disabled = true; const code = S.code;
  for (const d of deals().filter(d => !isOpen(d.k))) { if (S.code !== code || S.info?.status !== 'play') break; await setInfo({ ['open/' + d.k]: true }); await new Promise(r => setTimeout(r, calm ? 0 : 130)) }
  allBusy = false; if (S.info?.status === 'play') hostPaint();
};

/* 큰 쿠키 */
let bigKey = null;
function bigCookie(key, opened, text, under, foot) {
  bigKey = key; const el = $('#bigIn');
  el.innerHTML = `<div class="crackbox ${opened ? 'open now' : ''}">${cookie('huge')}<div class="slip"><span class="msg">${esc(text)}</span></div><div class="crumbs">${'<i></i>'.repeat(10)}</div></div><div class="under">${under}</div><div class="foot">${foot}</div>`;
  $('#big').hidden = false; el.querySelector('.foot button')?.focus();
  el.querySelectorAll('[data-bigclose]').forEach(b => b.onclick = closeBig);
  if (!opened) { const b = el.querySelector('.crackbox'); if (calm) { b.classList.add('open', 'now'); snd('crack') } else { b.classList.add('shake'); snd('tap'); setTimeout(() => snd('tap'), 280); setTimeout(() => { b.classList.add('open'); snd('crack') }, 650) } }
}
function closeBig() { $('#big').hidden = true; bigKey = null; if (S.info?.game === 'guess' && S.info.cur) setInfo({ cur: null }) }

/* ===== 나를 맞혀 봐 (칠판) ===== */
function openGuess(k) { setInfo({ cur: { k, t: S.info.order[k].t, st: 'ask' } }) }
const picks = () => kids().filter(p => p.a && S.info.cur && p.a.k === S.info.cur.k);
function paintGuess() {
  const od = S.info.order || [], dn = S.info.done || {}, n = Object.keys(dn).length, fin = n === od.length, c = S.info.cur;
  $('#pTitle').textContent = fin ? '모든 쿠키를 깼어요' : '이 쿠키는 누구 것일까요?';
  const sc = Object.entries(S.info.sc || {}).map(([i, v]) => [kids().find(p => p.id === i)?.name, v]).filter(x => x[0]).sort((a, b) => b[1] - a[1]), top = sc.filter(x => x[1] === sc[0][1]);
  $('#pNote').textContent = fin && top.length ? `눈썰미 왕: ${top.slice(0, 3).map(x => x[0]).join(', ')}${top.length > 3 ? ` 외 ${top.length - 3}명` : ''} (${top[0][1]}개 맞힘)` : `${od.length}개 중 ${n}개를 깼어요`;
  $('#allBtn').hidden = fin; $('#allBtn').disabled = false; $('#allBtn').textContent = '아무거나 하나 깨기';
  const g = $('#pGrid'); g.className = 'grid guess'; fit(g, od.length, 1.35);
  g.innerHTML = od.map((o, i) => dn[i] ? `<button class="cell opened" type="button" data-k="${i}"><span class="slip"><span class="msg">${esc(dn[i].t)}</span></span><span class="nm">${esc(dn[i].n)}</span></button>` : `<button class="cell ok" type="button" data-k="${i}">${cookie()}<span class="nm">${i + 1}번</span></button>`).join(''); fitText(g);
  if (!c) { if (bigKey?.startsWith('g')) { $('#big').hidden = true; bigKey = null } return }
  const key = 'g' + c.k; if (bigKey !== key || $('#big').hidden) bigCookie(key, c.st === 'show', c.t, '', '');
  const u = $('#bigIn .under'), f = $('#bigIn .foot'), ks = kids(), ps = picks(), own = ks.some(p => p.id === od[c.k].i), can = ks.length - (own ? 1 : 0);
  if (c.st === 'ask') {
    u.innerHTML = `<p class="q">누구의 쿠키일까요?</p>${can > 0 ? `<p class="cnt">고른 학생 ${ps.length}명 / ${can}명</p>` : ''}`;
    if (!$('#showWho')) { f.innerHTML = `<button class="btn" type="button" id="skipWho">나중에 하기</button><button class="btn main" type="button" id="showWho">누구인지 공개하기</button>`; $('#skipWho').onclick = closeBig; $('#showWho').onclick = reveal }
  } else if (u.dataset.k !== key) {
    u.dataset.k = key; const hit = ps.filter(p => p.a.i === c.whoId || p.a.n === c.who).map(p => p.name);
    u.innerHTML = `<p class="ans pop">${esc(c.who)}</p>${can > 0 ? `<p class="cnt">${hit.length ? `맞힌 학생 ${hit.length}명: ${esc(hit.slice(0, 8).join(', '))}${hit.length > 8 ? ' …' : ''}` : '아무도 못 맞혔어요. 비밀을 잘 숨겼네요!'}</p>` : ''}`;
    f.innerHTML = `<button class="btn main" type="button" id="nextCk">${fin ? '모두 보기' : '쿠키 고르러 가기'}</button>`; $('#nextCk').onclick = closeBig; $('#nextCk').focus();
  }
}
function reveal() {
  const c = S.info.cur, o = S.info.order[c.k], up = { cur: { ...c, st: 'show', who: o.n, whoId: o.i }, ['done/' + c.k]: { t: o.t, n: o.n } };
  picks().forEach(p => { if (p.a.i === o.i || p.a.n === o.n) up['sc/' + p.id] = (S.info.sc?.[p.id] || 0) + 1 }); snd('yes'); setInfo(up);
}

/* ===== 학생 ===== */
$('#goJoin').onclick = () => openJoin('');
function openJoin(code) { show('join'); $('#jErr').textContent = ''; if (code) $('#jCode').value = code; if (!$('#jName').value) $('#jName').value = ls.get('ck-name', ''); setTimeout(() => ($('#jCode').value ? $('#jName') : $('#jCode')).focus(), 50) }
$('#jCode').oninput = e => { e.target.value = e.target.value.replace(/\D/g, '').slice(0, 4) };
$('#joinForm').onsubmit = async e => {
  e.preventDefault(); const code = $('#jCode').value, name = $('#jName').value.trim().replace(/\s+/g, ' '), err = $('#jErr'); err.textContent = '';
  if (code.length !== 4) { err.textContent = '방 번호 네 자리를 넣어 주세요.'; return } if (!name) { err.textContent = '이름을 넣어 주세요.'; return }
  $('#jGo').disabled = true;
  try {
    const uid = await ready(), info = await Net.get(`rooms/${code}/info`);
    if (!info || info.app !== 'cookie') err.textContent = '그런 쿠키 방이 없어요. 번호를 다시 확인해 주세요.';
    else { ls.set('ck-name', name); const old = await Net.get(`rooms/${code}/players/${uid}`); await Net.update(`rooms/${code}/players/${uid}`, { name, joined: old?.joined || Net.now() }); kid(code, uid) }
  } catch (x) { oops(x) } $('#jGo').disabled = false;
};
let kSig = '', editing = false, taps = 0;
function kid(code, uid) {
  leave(); Object.assign(S, { role: 'kid', code, uid }); ss.set('ck-kid', code); kSig = ''; editing = false; taps = 0; let had = false;
  $('#roomPillCode').textContent = code; $('#roomPill').hidden = false; show('kid');
  S.offs.push(Net.on(path('info'), v => { if (S.role !== 'kid') return; if (!v) { if (S.info) { goHome(); toast('선생님이 방을 닫았어요') } return } S.info = v; kidPaint() }));
  S.offs.push(Net.on(path('players/' + uid), v => { if (S.role !== 'kid') return; if (!v?.name) { if (had) { goHome(); toast('방에서 나왔어요') } return } had = true; S.me = v; kidPaint() }));
}
const putMe = o => Net.update(path('players/' + S.uid), o).catch(oops);
function kidPaint() {
  const I = S.info, me = S.me, el = $('#kid'); if (!I || !me) return; const g = G(); $('#gName').textContent = g.name; $('#gName').hidden = false;
  const d = me.t ? (I.dec?.[S.uid]?.v === me.at ? I.dec[S.uid].s : 'wait') : null, dl = I.deal?.[S.uid], op = I.open?.[S.uid] || me.open, c = I.cur;
  if (I.status === 'write' || d === null) taps = I.status === 'write' ? 0 : taps; if (I.status !== 'write' || !me.t) editing = false;
  const sig = JSON.stringify([I.status, I.game, me.t, d, editing, dl, op, c, me.a, I.names, c && I.sc?.[S.uid]]); if (sig === kSig) return; const was = kSig; kSig = sig;

  if (I.status === 'write') {
    if (!me.t || editing || d === 'no') {
      if (el.dataset.at === I.game + d + editing && $('#kTx')) return; // 쓰던 글을 지우지 않게
      el.dataset.at = I.game + d + editing;
      el.innerHTML = `<form class="card" id="kForm"><h2>${g.ask}</h2>${d === 'no' ? '<p class="again">선생님이 조금만 고쳐 달라고 하셨어요. 다시 써 볼까요?</p>' : `<p>${g.help}</p>`}<div class="paper"><textarea id="kTx" rows="3" maxlength="${MAX}" aria-label="${g.ask}">${esc(me.t || '')}</textarea><span class="left" id="kLeft"></span></div><p class="lab">막막하면 눌러서 이어 써요</p><div class="chips">${g.starts.map(s => `<button type="button" class="chip">${esc(s)}</button>`).join('')}</div><p class="err" id="kErr" role="alert"></p><button class="btn main wide">쿠키에 넣기</button></form>`;
      const tx = $('#kTx'), cnt = () => $('#kLeft').textContent = `${tx.value.length} / ${MAX}`; tx.oninput = cnt; cnt();
      el.querySelector('.chips').onclick = e => { const b = e.target.closest('.chip'); if (!b) return; tx.value = b.textContent; cnt(); tx.focus(); tx.setSelectionRange(tx.value.length, tx.value.length) };
      $('#kForm').onsubmit = e => {
        e.preventDefault(); const t = tx.value.trim().replace(/\s+/g, ' '), nm = me.name.replace(/\s/g, ''), bare = t.replace(/\s/g, '');
        if (t.length < 2) { $('#kErr').textContent = '한 줄만 써 주세요.'; return }
        if (g === GAMES.guess && g.starts.some(s => s.trim() === t)) { $('#kErr').textContent = '뒤를 이어서 써 주세요.'; return }
        if (g === GAMES.guess && nm.length > 1 && (bare.includes(nm) || (nm.length === 3 && bare.includes(nm.slice(1))))) { $('#kErr').textContent = '이름이 들어 있어요. 이름은 빼고 써 주세요.'; return }
        editing = false; el.dataset.at = ''; snd('pop'); putMe({ t, at: Net.now() }); kidPaint();
      };
    } else {
      el.dataset.at = '';
      el.innerHTML = `<div class="card mid">${cookie(d === 'ok' ? '' : 'dough')}<h2>${d === 'ok' ? '쿠키가 노릇하게 구워졌어요' : '쿠키 반죽에 넣었어요'}</h2><p>${d === 'ok' ? '모두 준비되면 다 함께 깨요. 조금만 기다려 주세요.' : '선생님이 읽고 나면 쿠키가 구워져요.'}</p><p class="mine">${esc(me.t)}</p><button class="btn" type="button" id="kEdit">고쳐 쓰기</button></div>`;
      $('#kEdit').onclick = () => { editing = true; kidPaint() };
    }
    return;
  }
  el.dataset.at = '';
  if (I.game === 'cheer') {
    if (!dl) { el.innerHTML = `<div class="card mid">${cookie()}<h2>쿠키를 가져오는 중이에요</h2></div>`; return }
    const box = el.querySelector('.crackbox'); if (op && box && !box.classList.contains('open') && was) { box.classList.add('open'); if (calm) box.classList.add('now'); snd('crack'); $('#kSay').innerHTML = say(true); return }
    el.innerHTML = `<div class="kidck"><button class="crackbox ${op ? 'open now' : ''}" type="button" id="kCk" aria-label="쿠키 두드리기">${cookie('huge')}<span class="slip"><span class="msg">${op ? esc(dl.t) : ''}</span></span><span class="crumbs">${'<i></i>'.repeat(10)}</span></button><div id="kSay">${say(op)}</div></div>`;
    function say(o) { return o ? `<h2>${esc(me.name)}에게 온 응원이에요</h2>${dl.by ? `<p>${esc(dl.by)} 보냄</p>` : '<p>누가 보냈을까요?</p>'}` : `<h2>쿠키를 톡톡 두드려요</h2><p>세 번 두드리면 깨져요</p>` }
    if (!op) $('#kCk').onclick = () => {
      if (taps >= 3) return; taps++; const b = $('#kCk'); b.dataset.t = taps; b.classList.remove('hit'); void b.offsetWidth; b.classList.add('hit'); snd('tap'); b.querySelector('.msg').textContent = dl.t; if (taps === 3) putMe({ open: true });
    }; if (!op && taps) $('#kCk').dataset.t = taps; if (!op) el.querySelector('.msg').textContent = dl.t;
    return;
  }
  // 나를 맞혀 봐
  if (!c) { const fin = I.order && Object.keys(I.done || {}).length === I.order.length; el.innerHTML = `<div class="card mid"><img src="assets/${fin ? 'smile' : 'search'}.webp" alt=""><h2>${fin ? `내가 맞힌 쿠키는 ${I.sc?.[S.uid] || 0}개예요` : '칠판을 봐 주세요'}</h2><p>${fin ? '이제 서로를 조금 더 알게 됐나요?' : '다음 쿠키가 깨지면 여기에 힌트가 나와요.'}</p></div>`; return }
  const mine = I.order?.[c.k]?.i === S.uid, a = me.a?.k === c.k ? me.a : null, slip = `<p class="paper read">${esc(c.t)}</p>`;
  if (c.st === 'show') { const hit = a && (a.i === c.whoId || a.n === c.who); el.innerHTML = `<div class="card mid">${slip}<img src="assets/${mine ? 'star' : hit ? 'cheer' : 'wow'}.webp" alt=""><h2>${mine ? '내 쿠키였어요!' : `${esc(c.who)}의 쿠키였어요`}</h2><p>${mine ? '친구들에게 조금 더 이야기해 주세요.' : hit ? '맞혔어요!' : a ? `${esc(a.n)}인 줄 알았죠?` : '다음 쿠키는 꼭 골라 보세요.'}</p></div>`; if (hit) snd('yes'); return }
  if (mine) { el.innerHTML = `<div class="card mid">${slip}<img src="assets/smile.webp" alt=""><h2>쉿, 내 쿠키예요</h2><p>모르는 척하고 친구들을 지켜봐요.</p></div>`; return }
  const y = el.querySelector('.names')?.scrollTop || 0;
  el.innerHTML = `<div class="card">${slip}<h2>누구의 쿠키일까요?</h2><p>${a ? `내가 고른 이름: <b>${esc(a.n)}</b><br>공개 전까지 바꿀 수 있어요.` : '이름을 하나 골라요.'}</p><div class="names">${(I.names || []).filter(n => n.i !== S.uid).map(n => `<button type="button" data-i="${esc(n.i)}" aria-pressed="${a?.i === n.i}">${esc(n.n)}</button>`).join('')}</div></div>`;
  const ns = el.querySelector('.names'); ns.scrollTop = y; ns.onclick = e => { const b = e.target.closest('[data-i]'); if (b) { snd('pop'); putMe({ a: { k: c.k, i: b.dataset.i, n: b.textContent } }) } };
}

/* ===== 선생님 휴대폰: 글 확인 ===== */
async function phone(code) {
  show('check'); $('#chk').innerHTML = '<div class="card mid"><h2>연결하는 중이에요</h2></div>';
  const no = t => { leave(); show('check'); $('#chk').innerHTML = `<div class="card mid"><h2>${t}</h2><button class="btn" type="button" onclick="goHome()">처음으로</button></div>` };
  try {
    const uid = await ready(), info = await Net.get(`rooms/${code}/info`);
    if (!info || info.app !== 'cookie') return no('이 방은 닫혔어요');
    if (info.chk && info.chk.uid !== uid) return no('이미 다른 휴대폰이 연결되어 있어요');
    if (!info.chk) await Net.update(`rooms/${code}/info`, { chk: { uid, n: 10 + Math.floor(Math.random() * 90), ok: false } });
    leave(); Object.assign(S, { role: 'check', code, uid }); ss.set('ck-chk', code); $('#roomPillCode').textContent = code; $('#roomPill').hidden = false;
    let offP = null;
    S.offs.push(Net.on(path('info'), v => {
      if (S.role !== 'check') return; if (!v) return no('선생님이 방을 닫았어요'); S.info = v; if (v.chk?.uid !== uid) return no('연결이 끊겼어요');
      if (v.chk.ok && !offP) { offP = Net.on(path('players'), p => { S.players = p || {}; paint() }); S.offs.push(offP) } paint();
    }));
    function paint() {
      if (S.role !== 'check' || !S.info) return; const el = $('#chk');
      if (!S.info.chk.ok) { el.innerHTML = `<div class="card mid"><h2>칠판에 이 숫자가 나왔나요?</h2><p class="pin">${esc(S.info.chk.n)}</p><p>칠판에서 '네, 맞아요'를 눌러 주세요.</p></div>`; return }
      if (S.info.status !== 'write') { el.innerHTML = '<div class="card mid"><h2>쿠키를 깨는 중이에요</h2><p>새 쿠키를 구우면 다시 확인할 수 있어요.</p></div>'; return }
      if (!el.querySelector('.rv')) el.innerHTML = '<div class="rv"></div>'; paintReview(el.querySelector('.rv'));
    }
  } catch (e) { oops(e); no('연결이 안 돼요') }
}

/* ===== 열 때: 새로 고침해도 이어서 ===== */
(async () => {
  const q = new URLSearchParams(location.search), room = (q.get('room') || '').replace(/\D/g, '').slice(0, 4);
  show('home');
  if (room && q.has('check')) return phone(room);
  const h = ss.get('ck-host'), k = ss.get('ck-kid');
  if (h) { try { const uid = await ready(), i = await Net.get(`rooms/${h}/info`); if (i?.app === 'cookie' && i.owner === uid) return host(h, uid) } catch (e) { oops(e) } }
  else if (k && (!room || room === k)) { try { const uid = await ready(); if ((await Net.get(`rooms/${k}/info`))?.app === 'cookie' && await Net.get(`rooms/${k}/players/${uid}/name`)) return kid(k, uid) } catch (e) { oops(e) } }
  if (room) openJoin(room);
})();

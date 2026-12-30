const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)];
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const rid = () => 'q' + Math.random().toString(36).slice(2, 9), copy = o => JSON.parse(JSON.stringify(o));
const KINDS = { pick: ['고르기', '보기에서 골라요'], num: ['숫자', '수로 답해요'], word: ['낱말', '낱말로 답해요'] };
const MAXQ = 10, MAXO = 8;

/* ===== 창과 알림 ===== */
let tt; function toast(m) { const t = $('#toast'); t.textContent = m; t.classList.add('on'); clearTimeout(tt); tt = setTimeout(() => t.classList.remove('on'), 2600) }
const oops = e => { console.error(e); toast('연결이 안 돼요. 인터넷을 확인해 주세요.') };
let dlgBack = null, dlgNo = null;
function openDlg(html) { if ($('#dlg').hidden) dlgBack = document.activeElement; $('#dlgIn').innerHTML = html; $('#dlg').hidden = false; $('#dlgIn').querySelector('button')?.focus() }
function closeDlg() { $('#dlg').hidden = true; $('#dlgIn').innerHTML = ''; dlgBack?.focus?.(); const n = dlgNo; dlgNo = null; n?.() }
$('#dlg').onclick = e => { if (e.target.id === 'dlg' || e.target.closest('[data-close]')) closeDlg() };
addEventListener('keydown', e => { if (e.key === 'Escape' && !$('#dlg').hidden) closeDlg() });
function ask(title, text, yes) {
  return new Promise(r => {
    openDlg(`<h2>${esc(title)}</h2><p>${esc(text)}</p><div class="row"><button class="btn" type="button" data-close>아니요</button><button class="btn main" type="button" id="askYes">${esc(yes)}</button></div>`);
    dlgNo = () => r(false); $('#askYes').onclick = () => { dlgNo = null; closeDlg(); r(true) };
  });
}

/* ===== 상태 =====
   info: {app:'data', owner, title, created, qs:[{id,k,t,o,m,u,n}], fix:[…]}
   players/{uid}: {name, joined, ans:{질문id: 답}} */
const S = { role: null, code: null, uid: null, info: null, players: {}, me: null, offs: [] };
const path = p => `rooms/${S.code}/${p}`;
const kids = () => Object.entries(S.players || {}).filter(([, p]) => p?.name).map(([id, p]) => ({ id, ...p })).sort((a, b) => (a.joined || 0) - (b.joined || 0));
const answered = (qs, ans) => qs.filter(q => norm(q, ans?.[q.id]) != null).length;
function show(v) { $$('.view').forEach(s => s.hidden = s.id !== 'v-' + v); document.body.dataset.view = v }
function leave() {
  S.offs.forEach(f => f && f()); Object.assign(S, { role: null, code: null, info: null, players: {}, me: null, offs: [] });
  ['dt-host', 'dt-kid'].forEach(k => ss.del(k)); $('#roomPill').hidden = true; D = null; V = null; if (!$('#dlg').hidden) closeDlg();
}
async function wipe(code) { for (const p of ['info', 'players']) try { await Net.remove(`rooms/${code}/${p}`) } catch (e) { console.error(e) } ls.set('dt-rooms', ls.get('dt-rooms', []).filter(c => c !== code)) }
async function goHome() { const c = S.role === 'host' && S.code; if (c) keep(); leave(); home(); history.replaceState(null, '', location.pathname); if (c) await wipe(c) }
$('#homeBtn').onclick = async () => {
  if (S.role === 'host' && !await ask('방을 닫을까요?', '학생들은 더 답할 수 없어요. 모은 답은 이름 없이 이 컴퓨터에 남아요.', '방 닫기')) return;
  if (S.role === 'kid' && !await ask('방에서 나갈까요?', '방 번호를 넣으면 다시 들어올 수 있어요.', '나가기')) return;
  goHome();
};

/* ===== 첫 화면과 모아 둔 데이터 ===== */
const when = t => new Date(t).toLocaleString('ko-KR', { month: 'long', day: 'numeric', hour: 'numeric', minute: '2-digit' });
function home() {
  show('home'); const l = ls.get('dt-kept', []); $('#kept').hidden = !l.length;
  $('#keptList').innerHTML = l.map(k => `<li><button type="button" class="kp" data-k="${k.id}"><b>${esc(k.title)}</b><span>${when(k.id)}, ${k.rows.length}명</span></button><button type="button" class="x" data-del="${k.id}" aria-label="${esc(k.title)} 지우기">지우기</button></li>`).join('');
}
$('#keptList').onclick = async e => {
  const o = e.target.closest('[data-k]'), d = e.target.closest('[data-del]'), l = ls.get('dt-kept', []);
  if (o) { const k = l.find(x => x.id === +o.dataset.k); if (k) openRes({ kept: k.id, title: k.title, qs: k.qs, rows: k.rows, fix: k.fix || [] }) }
  if (d && await ask('이 데이터를 지울까요?', '지우면 되돌릴 수 없어요.', '지우기')) { ls.set('dt-kept', l.filter(x => x.id !== +d.dataset.del)); home() }
};
// 방이 열려 있는 동안 계속 저장해서, 창이 닫혀도 모은 답이 남아요 (이름은 빼고, 순서도 섞어요)
function keep() {
  const i = S.info; if (S.role !== 'host' || !i) return; const rows = kids().map(p => ({ id: p.id, a: Object.fromEntries(i.qs.map(q => [q.id, norm(q, p.ans?.[q.id])]).filter(x => x[1] != null)) })).filter(r => Object.keys(r.a).length).sort((a, b) => a.id < b.id ? -1 : 1).map(r => r.a);
  const l = ls.get('dt-kept', []).filter(x => x.id !== i.created); if (rows.length) l.unshift({ id: i.created, title: i.title, qs: i.qs, fix: i.fix || [], rows }); ls.set('dt-kept', l.slice(0, 30));
}

/* ===== 질문 만들기 ===== */
let D = null; // {title, qs, live: 방이 열려 있음}
const blank = () => ({ id: rid(), k: 'pick', t: '', o: ['', ''] });
const load = s => ({ title: s.title, qs: s.qs.map(q => ({ ...copy(q), id: rid() })) });
$('#goMake').onclick = () => { D = load(SETS[0]); paintMake(); show('make') };
function paintMake() {
  const mine = ls.get('dt-sets', []);
  $('#sets').hidden = !!D.live;
  $('#sets').innerHTML = `<h2>예시 질문지</h2>${SETS.map((s, i) => `<button type="button" data-s="${i}">${esc(s.title)}</button>`).join('')}<button type="button" data-s="new">빈 질문지</button>${mine.length ? `<h2>내 질문지</h2>${mine.map((s, i) => `<span class="ms"><button type="button" data-m="${i}">${esc(s.title)}</button><button type="button" class="x" data-md="${i}" aria-label="${esc(s.title)} 지우기">지우기</button></span>`).join('')}` : ''}`;
  $('#mTitle').value = D.title; $('#openBtn').textContent = D.live ? '학생 화면에 보내기' : '방 열기'; $('#mErr').textContent = ''; paintQs();
}
$('#sets').onclick = async e => {
  const b = e.target.closest('button'); if (!b) return; const mine = ls.get('dt-sets', []);
  if (b.dataset.md) { if (await ask('이 질문지를 지울까요?', '모아 둔 데이터는 그대로 있어요.', '지우기')) { mine.splice(+b.dataset.md, 1); ls.set('dt-sets', mine); paintMake() } return }
  if (D.touched && !await ask('다른 질문지로 바꿀까요?', '지금 고친 내용은 사라져요.', '바꾸기')) return;
  D = b.dataset.s === 'new' ? { title: '', qs: [blank()] } : load(b.dataset.m ? mine[+b.dataset.m] : SETS[+b.dataset.s]); paintMake(); $('.desk').scrollTop = 0;
};
function paintQs() {
  $('#mQs').innerHTML = D.qs.map((q, i) => `<li class="qc" data-i="${i}">
    <div class="q1"><span class="no">${i + 1}</span><input class="qt" maxlength="50" value="${esc(q.t)}" placeholder="질문을 써 주세요" aria-label="${i + 1}번 질문"></div>
    <div class="q2"><div class="seg" role="group" aria-label="답하는 방법">${Object.entries(KINDS).map(([k, v]) => `<button type="button" data-kind="${k}" aria-pressed="${q.k === k}">${v[0]}</button>`).join('')}</div><span class="kh">${KINDS[q.k][1]}</span><span class="sp"></span>${i ? '<button type="button" class="x" data-up>위로</button>' : ''}${D.qs.length > 1 ? '<button type="button" class="x" data-rm>지우기</button>' : ''}</div>
    <div class="q3">${q.k === 'pick' ? `<div class="os">${q.o.map((o, j) => `<span class="oi"><input maxlength="20" data-o="${j}" value="${esc(o)}" placeholder="보기 ${j + 1}" aria-label="보기 ${j + 1}">${q.o.length > 2 ? `<button type="button" data-ox="${j}" aria-label="보기 ${j + 1} 빼기">×</button>` : ''}</span>`).join('')}${q.o.length < MAXO ? '<button type="button" class="oa" data-oa>보기 더하기</button>' : ''}</div><label class="ck"><input type="checkbox" data-m ${q.m ? 'checked' : ''}> 여러 개 고를 수 있어요</label>`
      : q.k === 'num' ? `<label class="un">단위 <input data-u maxlength="6" value="${esc(q.u || '')}" placeholder="시간, 명, cm" list="units"></label>`
        : `<div class="seg" role="group" aria-label="낱말 수">${[1, 2, 3].map(n => `<button type="button" data-n="${n}" aria-pressed="${(q.n || 3) === n}">${n === 1 ? '1개' : n + '개까지'}</button>`).join('')}</div>`}</div></li>`).join('') + '<datalist id="units"><option>시간<option>분<option>번<option>명<option>개<option>cm</datalist>';
  $('#addQ').disabled = D.qs.length >= MAXQ;
}
$('#mTitle').oninput = e => { D.title = e.target.value; D.touched = true };
$('#mQs').oninput = e => {
  const q = D.qs[e.target.closest('.qc').dataset.i], t = e.target; D.touched = true;
  if (t.matches('.qt')) q.t = t.value; else if (t.dataset.o) q.o[t.dataset.o] = t.value; else if ('u' in t.dataset) q.u = t.value; else if ('m' in t.dataset) q.m = t.checked || undefined;
};
$('#mQs').onkeydown = e => { // 보기 칸에서 엔터 → 다음 보기
  if (e.key !== 'Enter' || e.isComposing || !e.target.dataset.o) return; e.preventDefault(); const i = e.target.closest('.qc').dataset.i, q = D.qs[i], j = +e.target.dataset.o + 1;
  if (j >= q.o.length && q.o.length < MAXO) { q.o.push(''); paintQs() } $(`.qc[data-i="${i}"] [data-o="${j}"]`)?.focus();
};
$('#mQs').onclick = e => {
  const b = e.target.closest('button'); if (!b) return; const i = +b.closest('.qc').dataset.i, q = D.qs[i], d = b.dataset; D.touched = true; let f = null;
  if (d.kind) { q.k = d.kind; if (q.k === 'pick' && !q.o) q.o = ['', ''] } else if ('up' in d) D.qs.splice(i - 1, 0, D.qs.splice(i, 1)[0]); else if ('rm' in d) D.qs.splice(i, 1);
  else if (d.ox) q.o.splice(+d.ox, 1); else if ('oa' in d) { q.o.push(''); f = `[data-o="${q.o.length - 1}"]` } else if (d.n) q.n = +d.n;
  paintQs(); if (f) $(`.qc[data-i="${i}"] ${f}`).focus();
};
$('#addQ').onclick = () => { D.qs.push(blank()); D.touched = true; paintQs(); const l = $('#mQs').lastElementChild.previousElementSibling; l.scrollIntoView({ block: 'center' }); l.querySelector('.qt').focus() };
// 쓰지 않은 칸은 빼고 보낼 모양으로
function tidy() {
  const bad = (i, m) => { $('#mErr').textContent = `${i + 1}번 질문: ${m}`; $(`.qc[data-i="${i}"]`).scrollIntoView({ block: 'center' }) }; const out = [];
  for (const [i, q] of D.qs.entries()) {
    const r = { id: q.id, k: q.k, t: q.t.trim() }; if (!r.t) return bad(i, '질문을 써 주세요.');
    if (q.k === 'pick') { r.o = [...new Set(q.o.map(o => o.trim()).filter(Boolean))]; if (r.o.length < 2) return bad(i, '서로 다른 보기를 두 개 이상 넣어 주세요.'); if (q.m) r.m = true }
    if (q.k === 'num') r.u = (q.u || '').trim(); if (q.k === 'word') r.n = q.n || 3; out.push(r);
  }
  $('#mErr').textContent = ''; return out;
}
$('#openBtn').onclick = async e => {
  const qs = tidy(); if (!qs) return; const title = D.title.trim() || '우리 반 데이터', b = e.currentTarget; b.disabled = true;
  try {
    if (D.live) { await Net.update(path('info'), { qs, title }); D = null; paintRoom(); show('room'); toast('학생 화면에 보냈어요') }
    else {
      if (D.touched) ls.set('dt-sets', [{ title, qs }, ...ls.get('dt-sets', []).filter(s => s.title !== title)].slice(0, 12));
      await makeRoom(title, qs);
    }
  } catch (x) { oops(x) } b.disabled = false;
};

/* ===== 방 (선생님) ===== */
async function makeRoom(title, qs) {
  const uid = await ready(); let code = null;
  for (const c of ls.get('dt-rooms', [])) { const o = await Net.get(`rooms/${c}/info`); if (!o || (o.app === 'data' && o.owner === uid)) await wipe(c); else ls.set('dt-rooms', ls.get('dt-rooms', []).filter(x => x !== c)) }
  for (let i = 0; i < 30 && !code; i++) { const c = String(1000 + Math.floor(Math.random() * 9000)); if (!await Net.get(`rooms/${c}/info`)) code = c }
  if (!code) throw new Error('nocode');
  await Net.remove(`rooms/${code}/players`);
  await Net.set(`rooms/${code}/info`, { app: 'data', owner: uid, title, qs, created: Net.now() });
  ls.set('dt-rooms', [...ls.get('dt-rooms', []), code]); host(code, uid);
}
const baseUrl = () => location.href.split(/[?#]/)[0].replace(/index\.html$/, ''); // 지금 열린 주소 그대로 (학교에서 막힌 주소로 가지 않게)
const qrSvg = url => { try { const q = qrcode(0, 'M'); q.addData(url); q.make(); return q.createSvgTag({ cellSize: 6, margin: 2, scalable: true }) } catch (e) { return '' } };
function host(code, uid) {
  leave(); Object.assign(S, { role: 'host', code, uid }); ss.set('dt-host', code);
  $('#qr').innerHTML = qrSvg(baseUrl() + '?room=' + code); $('#bigCode').textContent = $('#roomPillCode').textContent = code; $('#joinUrl').textContent = decodeURI(baseUrl()).replace(/^https?:\/\//, ''); $('#roomPill').hidden = false; $('#rKids').innerHTML = ''; show('room');
  S.offs.push(Net.on(path('info'), v => { if (S.role !== 'host') return; if (!v) { if (S.info) goHome(); return } S.info = v; live() }));
  S.offs.push(Net.on(path('players'), v => { if (S.role !== 'host') return; S.players = v || {}; live() }));
}
function live() { if (!S.info) return; keep(); if (V) { Object.assign(V, { title: S.info.title, qs: S.info.qs, fix: S.info.fix || [], rows: kids().map(p => p.ans || {}) }); paintRes() } else if (!D) paintRoom() }
function paintRoom() {
  const ks = kids(), qs = S.info.qs, done = ks.filter(k => answered(qs, k.ans) === qs.length).length;
  $('#rTitle').textContent = S.info.title; $('#rCount').textContent = ks.length ? `${ks.length}명 중 ${done}명이 다 답했어요` : `질문 ${qs.length}개`;
  $('#rKids').innerHTML = ks.length ? ks.map(k => { const n = answered(qs, k.ans), f = n === qs.length; return `<button type="button" class="kd ${f ? 'f' : ''}" data-id="${esc(k.id)}" title="내보내기"><i style="--p:${n / qs.length * 100}%"></i><b>${esc(k.name)}</b><span>${f ? '다 했어요' : `${n} / ${qs.length}`}</span></button>` }).join('') : '<div class="none"><img src="assets/hi.webp" alt=""><p>학생이 들어오면<br>여기에 이름이 나와요</p></div>';
}
$('#rKids').onclick = async e => { const b = e.target.closest('[data-id]'); if (!b) return; const k = kids().find(x => x.id === b.dataset.id); if (k && await ask(`${k.name} 학생을 내보낼까요?`, '이 학생의 답도 함께 지워져요. 방 번호로 다시 들어올 수 있어요.', '내보내기')) Net.remove(path('players/' + k.id)).catch(oops) };
$('#editBtn').onclick = () => { D = { live: true, title: S.info.title, qs: copy(S.info.qs) }; paintMake(); show('make') };
$('#resBtn').onclick = () => openRes({ title: S.info.title, qs: S.info.qs, rows: kids().map(p => p.ans || {}), fix: S.info.fix || [] });

/* ===== 결과 ===== */
let V = null; // {kept, title, qs, rows, fix, i, form:{질문id: 모양}}
function openRes(o) { V = { ...o, i: 0, form: {} }; $('#plot').innerHTML = ''; show('res'); paintRes() }
const curQ = () => V.qs[Math.min(V.i, V.qs.length - 1)];
function paintRes() {
  const q = curQ(), R = count(q, V.rows, V.fix), fs = formsOf(q), form = fs.includes(V.form[q.id]) ? V.form[q.id] : fs[0];
  $('#tabs').innerHTML = V.qs.map((x, i) => `<button type="button" data-i="${i}" aria-pressed="${x === q}"><b>${i + 1}</b><span>${esc(x.t)}</span></button>`).join('');
  $('#qTitle').textContent = q.t; $('#qNote').textContent = note(q, R);
  $('#forms').innerHTML = fs.map(f => `<button type="button" data-f="${f}" aria-pressed="${f === form}">${FORMS[f]}</button>`).join('');
  $('#hidBtn').hidden = !R.hidden.length; $('#hidBtn').textContent = `가린 답 ${R.hidden.length}개`; $('#backBtn').textContent = V.kept ? '처음으로' : '방 번호 보기';
  const plot = $('#plot'), sig = q.id + form; if (plot.dataset.sig !== sig) { plot.innerHTML = ''; plot.dataset.sig = sig }
  draw(plot, q, R, form);
  if (form === 'cloud' && document.fonts) { const t = R.items.map(i => i.label).join(''); if (t && !document.fonts.check('40px Jua', t)) document.fonts.load('40px Jua', t).then(l => { if (l.length && V && curQ().id === q.id) paintRes() }).catch(() => {}) }
}
$('#tabs').onclick = e => { const b = e.target.closest('[data-i]'); if (b) { V.i = +b.dataset.i; paintRes() } };
$('#forms').onclick = e => { const b = e.target.closest('[data-f]'); if (b) { V.form[curQ().id] = b.dataset.f; paintRes() } };
$('#backBtn').onclick = () => { if (V.kept) { V = null; home() } else { V = null; paintRoom(); show('room') } };
let rz; addEventListener('resize', () => { clearTimeout(rz); rz = setTimeout(() => { if (V) paintRes() }, 120) });
// 가리기·합치기
function setFix(list) {
  const q = curQ(), ks = new Set(list.map(f => f.w)), fix = [...V.fix.filter(f => !(f.q === q.id && ks.has(f.w))), ...list.filter(f => f.a).map(f => ({ q: q.id, ...f }))]; V.fix = fix;
  if (V.kept) { const l = ls.get('dt-kept', []), k = l.find(x => x.id === V.kept); if (k) { k.fix = fix; ls.set('dt-kept', l) } } else Net.update(path('info'), { fix }).catch(oops);
  closeDlg(); paintRes();
}
$('#plot').onclick = e => {
  const w = e.target.closest('[data-w]'), n = e.target.closest('[data-num]'), q = curQ(), R = count(q, V.rows, V.fix);
  if (n) { const i = R.items.find(x => x.key === n.dataset.num); if (!i) return; openDlg(`<h2>${esc(i.label)}, ${i.c}명</h2><p>잘못 쓴 답이면 그래프와 평균에서 뺄 수 있어요.</p><div class="row"><button class="btn" type="button" id="nHide">이 답 빼기</button><button class="btn main" type="button" data-close>닫기</button></div>`); $('#nHide').onclick = () => setFix(i.vals.map(v => ({ w: String(v), a: 'hide' }))) }
  if (w) {
    const i = R.items.find(x => x.key === w.dataset.w); if (!i) return; const others = R.items.filter(x => x !== i);
    openDlg(`<h2>${esc(i.label)}, ${i.c}명</h2>${i.raws.length ? `<p>함께 센 낱말: ${esc(i.raws.join(', '))}</p>` : ''}${others.length ? `<p>같은 뜻인 낱말을 누르면 여기에 합쳐요.</p><div class="mg">${others.map(o => `<button type="button" data-to="${esc(o.key)}">${esc(o.label)}</button>`).join('')}</div>` : ''}<div class="row">${i.raws.length ? '<button class="btn" type="button" id="wSplit">다시 나누기</button>' : ''}<button class="btn" type="button" id="wHide">이 낱말 가리기</button><button class="btn main" type="button" data-close>닫기</button></div>`);
    $('#dlgIn').querySelectorAll('[data-to]').forEach(b => b.onclick = () => setFix([{ w: b.dataset.to, a: 'to', to: i.key }]));
    $('#wHide').onclick = () => setFix([{ w: i.key, a: 'hide' }]); if ($('#wSplit')) $('#wSplit').onclick = () => setFix(i.raws.map(r => ({ w: r })));
  }
};
$('#hidBtn').onclick = () => {
  const q = curQ(), h = count(q, V.rows, V.fix).hidden, mask = s => q.k === 'num' ? s : s[0] + '○'.repeat(Math.max(1, s.length - 1));
  openDlg(`<h2>가린 답</h2><p>누르면 다시 보여요.${q.k === 'word' ? ' 칠판에 비칠 수 있어서 첫 글자만 보여 드려요.' : ''}</p><div class="mg">${h.map((x, i) => `<button type="button" data-h="${i}">${esc(mask(x.label))}</button>`).join('')}</div><div class="row"><button class="btn main" type="button" data-close>닫기</button></div>`);
  $('#dlgIn').querySelectorAll('[data-h]').forEach(b => b.onclick = () => setFix([{ w: h[b.dataset.h].key, a: 'show' }]));
};
// 엑셀에서 바로 열리는 파일: 한 줄이 한 사람, 이름은 없어요
$('#csvBtn').onclick = () => {
  const cell = v => { v = String(v ?? ''); if (/^[=+\-@\t]/.test(v)) v = "'" + v; return `"${v.replace(/"/g, '""')}"` };
  const rows = V.rows.map(r => V.qs.map(q => { const F = fixer(q, V.fix), a = norm(q, r[q.id]); return a == null ? '' : q.k === 'num' ? (F.hid(String(a)) ? '' : a) : q.k === 'pick' ? a.join(', ') : a.filter(w => !F.hid(keyOf(w)) && !F.hid(F.to(keyOf(w)))).join(', ') })).filter(r => r.some(c => c !== '')).sort((a, b) => a.join() < b.join() ? -1 : 1); // 들어온 차례로 누구인지 알 수 없게 답 순서로
  if (!rows.length) return toast('아직 모인 답이 없어요');
  const body = [['번호', ...V.qs.map(q => q.t + (q.k === 'num' && q.u ? ` (${q.u})` : ''))], ...rows.map((r, i) => [i + 1, ...r])].map(r => r.map(cell).join(',')).join('\r\n');
  const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob(['\ufeff' + body], { type: 'text/csv' })); a.download = V.title.replace(/[\\/:*?"<>|]/g, ' ') + '.csv'; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 5000);
};

/* ===== 학생 ===== */
$('#goJoin').onclick = () => openJoin('');
function openJoin(code) { show('join'); $('#jErr').textContent = ''; if (code) $('#jCode').value = code; setTimeout(() => ($('#jCode').value ? $('#jName') : $('#jCode')).focus(), 50) }
$('#jCode').oninput = e => { e.target.value = e.target.value.replace(/\D/g, '').slice(0, 4) };
$('#joinForm').onsubmit = async e => {
  e.preventDefault(); const code = $('#jCode').value, name = $('#jName').value.trim().replace(/\s+/g, ' '), err = $('#jErr'); err.textContent = '';
  if (code.length !== 4) { err.textContent = '방 번호 네 자리를 넣어 주세요.'; return } if (!name) { err.textContent = '이름을 넣어 주세요.'; return }
  $('#jGo').disabled = true;
  try {
    const uid = await ready(), info = await Net.get(`rooms/${code}/info`);
    if (info?.app !== 'data') err.textContent = '그런 방이 없어요. 번호를 다시 확인해 주세요.';
    else { const old = await Net.get(`rooms/${code}/players/${uid}`); await Net.update(`rooms/${code}/players/${uid}`, { name, joined: old?.joined || Net.now() }); kid(code, uid) }
  } catch (x) { oops(x) } $('#jGo').disabled = false;
};
let at = null, kSig = ''; // at: 지금 보는 질문 번호, 'end' 는 다 답함
function kid(code, uid) {
  leave(); Object.assign(S, { role: 'kid', code, uid }); ss.set('dt-kid', code); at = null; kSig = ''; let had = false;
  $('#roomPillCode').textContent = code; $('#roomPill').hidden = false; $('#kid').innerHTML = ''; show('kid');
  S.offs.push(Net.on(path('info'), v => { if (S.role !== 'kid') return; if (!v) { if (S.info) { goHome(); toast('선생님이 방을 닫았어요') } return } S.info = v; kidPaint() }));
  S.offs.push(Net.on(path('players/' + uid), v => { if (S.role !== 'kid') return; if (!v?.name) { if (had) { goHome(); toast('방에서 나왔어요') } return } had = true; S.me = v; kidPaint() }));
}
const nextQ = () => { const i = S.info.qs.findIndex(q => norm(q, S.me.ans?.[q.id]) == null); return i < 0 ? 'end' : i };
function kidPaint() {
  if (!S.info || !S.me) return; const qs = S.info.qs, el = $('#kid');
  // 선생님이 질문을 더하거나 고치면 아직 답하지 않은 질문으로
  if (at === null || at === 'end' || at >= qs.length) at = nextQ();
  const q = qs[at], sig = JSON.stringify([at, q, qs.length]); if (sig === kSig) return; kSig = sig; // 쓰던 답을 지우지 않게
  if (at === 'end') { el.innerHTML = `<div class="card mid"><img src="assets/done.webp" alt=""><h2>다 답했어요</h2><p>칠판에서 우리 반의 답을 함께 봐요.</p><button class="btn" type="button" id="kBack">내 답 고치기</button></div>`; $('#kBack').onclick = () => { at = 0; kidPaint() }; return }
  const a = norm(q, S.me.ans?.[q.id]);
  el.innerHTML = `<form class="card" id="kForm" autocomplete="off"><p class="step">${at + 1} / ${qs.length}</p><h2>${esc(q.t)}</h2>${q.k === 'pick' ? `<p class="hint">${q.m ? '맞는 것을 모두 골라요' : '하나만 골라요'}</p><div class="ops">${q.o.map((o, i) => `<label><input type="${q.m ? 'checkbox' : 'radio'}" name="o" value="${i}" ${a?.includes(o) ? 'checked' : ''}><span>${esc(o)}</span></label>`).join('')}</div>`
    : q.k === 'num' ? `<div class="nb"><button type="button" data-d="-1" aria-label="줄이기">−</button><input id="kNum" inputmode="decimal" maxlength="8" value="${a ?? ''}" placeholder="0" aria-label="숫자"><span>${esc(q.u || '')}</span><button type="button" data-d="1" aria-label="늘리기">+</button></div>${q.u === '시간' ? '<p class="hint">30분은 0.5로 써요. 안 하면 0이에요.</p>' : ''}`
      : `<p class="hint">${(q.n || 3) > 1 ? `한 칸에 낱말 하나씩, ${q.n || 3}개까지 써요` : '짧은 낱말 하나로 써요'}</p><div class="ws">${Array.from({ length: q.n || 3 }, (_, i) => `<input maxlength="16" value="${esc(a?.[i] || '')}" aria-label="낱말 ${i + 1}">`).join('')}</div>`}
    <p class="err" id="kErr" role="alert"></p><div class="row two"><button class="btn" type="button" id="kPrev" ${at ? '' : 'hidden'}>앞 질문</button><button class="btn main">${at === qs.length - 1 ? '다 했어요' : '다음'}</button></div></form>`;
  const f = $('#kForm'), num = $('#kNum'), stp = q.u === '시간' ? .5 : 1;
  f.querySelectorAll('[data-d]').forEach(b => b.onclick = () => { num.value = Math.max(0, Math.min(maxOf(q), round((Number(num.value) || 0) + b.dataset.d * stp))) });
  $('#kPrev').onclick = () => { at--; kidPaint() };
  f.onsubmit = async e => {
    e.preventDefault(); let v;
    if (q.k === 'pick') v = [...f.querySelectorAll('input:checked')].map(i => q.o[i.value]);
    else if (q.k === 'num') { const s = num.value.trim().replace(',', '.'); v = s === '' ? null : Number(s); if (v != null && Number.isNaN(v)) { $('#kErr').textContent = '숫자로만 써 주세요.'; return } if (v > maxOf(q)) { $('#kErr').textContent = q.u === '시간' ? '하루는 24시간이에요. 다시 확인해 볼까요?' : '너무 큰 수예요. 다시 확인해 볼까요?'; return } }
    else v = [...f.querySelectorAll('.ws input')].map(i => i.value.trim().replace(/\s+/g, ' ')).filter(Boolean);
    v = norm(q, v); if (v == null) { $('#kErr').textContent = q.k === 'pick' ? '하나를 골라 주세요.' : q.k === 'num' ? '0이나 0보다 큰 수를 써 주세요.' : '낱말을 하나 써 주세요.'; return }
    const go = f.querySelector('.main'); go.disabled = true;
    try { await Net.set(path(`players/${S.uid}/ans/${q.id}`), v); S.me.ans = { ...S.me.ans, [q.id]: v }; at = at + 1 < S.info.qs.length ? at + 1 : nextQ(); kidPaint(); scrollTo(0, 0) } catch (x) { oops(x); go.disabled = false }
  };
}

/* ===== 열 때: 새로 고침해도 이어서 ===== */
(async () => {
  const room = (new URLSearchParams(location.search).get('room') || '').replace(/\D/g, '').slice(0, 4), h = ss.get('dt-host'), k = ss.get('dt-kid'); home();
  if (h) { try { const uid = await ready(), i = await Net.get(`rooms/${h}/info`); if (i?.app === 'data' && i.owner === uid) return host(h, uid) } catch (e) { oops(e) } }
  else if (k && (!room || room === k)) { try { const uid = await ready(); if ((await Net.get(`rooms/${k}/info`))?.app === 'data' && await Net.get(`rooms/${k}/players/${uid}/name`)) return kid(k, uid) } catch (e) { oops(e) } }
  if (room) openJoin(room);
})();

/* 콕 집어 말해 줘!: 화면 흐름 */
import { SLOTS, draw } from './scene.js';
import { DOGS, ADD, STAGES, GOALS, ROLES, READERS, FORMS, TOPICS, MINE, AIS } from './words.js';

const $ = id => document.getElementById(id);
const el = (tag, cls, ...kids) => { const e = document.createElement(tag); if (cls) e.className = cls; e.append(...kids); if (tag === 'button') e.type = 'button'; return e; };
const pen = (c, text, tag = 'mark') => { const m = el(tag, '', text); m.dataset.c = c; return m; }; // 형광펜
const img = (src, alt = '') => { const i = el('img'); i.src = src; i.alt = alt; return i; };
const mix = a => a.map(v => [Math.random(), v]).sort((x, y) => x[0] - y[0]).map(v => v[1]);
/* 받침에 맞는 말 */
const last = w => { const c = w.charCodeAt(w.length - 1) - 0xac00; return c >= 0 && c < 11172 ? c % 28 : 0; };
const eul = w => last(w) ? '을' : '를', ro = w => last(w) && last(w) !== 8 ? '으로' : '로', wa = w => last(w) ? '과' : '와';
const join = a => a.length === 2 ? a[0] + wa(a[0]) + ' ' + a[1] : a.join(', ');
let store = {}; try { store = JSON.parse(localStorage.getItem('mkjPrompt')) || {}; } catch { }
const save = () => { try { localStorage.setItem('mkjPrompt', JSON.stringify(store)); } catch { } };

/* ================= 순서 ================= */
const STEPS = [['하나씩 더하기', '한마디를 더할 때마다 그림이 어떻게 바뀌는지 봐요.'], ['똑같이 그리기', '그림을 보고 어떤 말이 필요한지 찾아요.'], ['글 부탁하기', '누가, 누구에게, 어떤 모양으로 쓸지 정해요.'], ['내 프롬프트 쓰기', '진짜 AI에게 줄 프롬프트를 써요.']];
STEPS.forEach(([name, say], i) => {
  const a = el('a', '', el('i', '', String(i + 1)), name); a.href = '#' + (i + 1); $('nav').append(a);
  const m = el('a', '', el('b', '', el('i', '', String(i + 1)), name), say); m.href = '#' + (i + 1); $('menu').append(el('li', '', m));
});
function go() {
  const n = /^#[1-4]$/.test(location.hash) ? +location.hash[1] : 0;
  document.body.dataset.step = n; [...$('nav').children].forEach((a, i) => i + 1 === n ? a.setAttribute('aria-current', 'step') : a.removeAttribute('aria-current'));
  scrollTo(0, 0);
}
addEventListener('hashchange', go);

/* ================= 1 하나씩 더하기 ================= */
const dog = i => DOGS[i] ? Promise.resolve(DOGS[i]) : draw(STAGES[i].pic);
let told = 0, seen = 0; // told: 지금 말한 개수, seen: 지금까지 본 가장 뒤 그림
function dogAsk(n, fresh = -1) {
  const m = (k, after) => { const i = ADD.findIndex(a => a.key === k); if (i >= n) return []; const p = pen(k, ADD[i].text); if (i === fresh) p.className = 'new'; return [p, after]; };
  return [...m('look', ' '), pen('who', '강아지'), n > 1 ? '가 ' : '를 ', ...m('place', ' '), ...m('act', '을 '), ...m('style', ' '), '그려 줘.'];
}
async function show1(n, fresh = -1) {
  told = n; seen = Math.max(seen, n);
  $('ask1').replaceChildren(...dogAsk(n, fresh));
  $('adds').replaceChildren(...ADD.map((a, i) => {
    const b = el('button', i < n ? 'on' : i === n ? 'go' : '', el('b', '', a.name), i < n ? a.text : i === n ? '눌러서 더하기' : 'AI 마음대로'); b.dataset.c = a.key; b.disabled = i !== n; b.onclick = () => show1(n + 1, n); return b;
  }));
  $('say1').textContent = STAGES[n].say; $('next1').hidden = n < ADD.length; $('redo1').hidden = !n;
  const all = await Promise.all(STAGES.map((_, i) => dog(i))); if (told !== n) return;
  const p = $('pic1'); p.src = all[n]; p.alt = $('ask1').textContent; p.classList.remove('in'); void p.offsetWidth; p.classList.add('in');
  $('film').replaceChildren(...all.slice(0, seen + 1).map((s, i) => { const b = el('button', '', img(s)); b.setAttribute('aria-label', `${i + 1}번째 그림 다시 보기`); if (i === n) b.setAttribute('aria-current', 'true'); b.onclick = () => show1(i); return b; }));
}
$('redo1').onclick = () => { seen = 0; show1(0); };

/* ================= 고르는 줄 (2, 3에서 같이 씀) ================= */
function rows(box, list, pick, change) {
  box.replaceChildren(...list.map(s => {
    const d = el('div'); d.setAttribute('role', 'group'); d.setAttribute('aria-label', s.name);
    const mark = () => [...d.children].forEach((x, i) => x.setAttribute('aria-pressed', pick[s.key] === s.opts[i][0]));
    for (const [id, name] of s.opts) { const b = el('button', '', name); b.dataset.c = s.key; b.onclick = () => { if (pick[s.key] === id) delete pick[s.key]; else pick[s.key] = id; mark(); change(); }; d.append(b); }
    mark(); return el('div', 'slot', el('b', '', s.name), d);
  }));
}
const wipe = o => { for (const k in o) delete o[k]; };
const tabs = (box, names, now, pick, done = () => false) => box.replaceChildren(...names.map((n, i) => { const b = el('button', done(i) ? 'ok' : '', n); b.setAttribute('aria-pressed', i === now); b.onclick = () => pick(i); return b; }));

/* ================= 2 똑같이 그리기 ================= */
let goalAt = 0, tries = 0, run2 = 0; const pick2 = {}, cleared = new Set(store.goals || []);
function ask2() {
  const w = k => pick2[k] && SLOTS.find(s => s.key === k).opts.find(o => o[0] === pick2[k])[1], out = [];
  for (const k of ['place', 'act', 'look']) if (w(k)) out.push(pen(k, w(k)), ' ');
  out.push(w('who') ? pen('who', w('who')) : '동물', eul(w('who') || '동물') + ' ');
  if (w('style')) out.push(pen('style', w('style')), ro(w('style')) + ' ');
  $('ask2').replaceChildren(...out, '그려 줘.');
}
const face = (n, text) => { $('mk2').src = `assets/${n}.webp`; $('say2').textContent = text; };
async function goal(i) {
  goalAt = i; wipe(pick2); tries = 0; run2++; const free = i === GOALS.length;
  tabs($('goals'), [...GOALS.map((_, j) => String(j + 1)), '자유롭게'], i, goal, j => cleared.has(j));
  document.querySelector('.trio').classList.toggle('free', free); $('goalBox').hidden = free;
  rows($('slots2'), SLOTS, pick2, ask2); ask2();
  $('four').replaceChildren(...[0, 1, 2, 3].map(() => el('span'))); $('next2').hidden = true;
  face('ask', free ? '말하지 않은 것이 있으면 어떻게 될까요?' : '네 장이 모두 목표 그림과 같으면 성공이에요.');
  if (!free) { const src = await draw(GOALS[i]); if (goalAt === i) $('goal').src = src; }
}
$('clear2').onclick = () => { wipe(pick2); rows($('slots2'), SLOTS, pick2, ask2); ask2(); };
$('draw').onclick = async () => {
  const me = ++run2, said = { ...pick2 }, want = GOALS[goalAt]; tries++;
  const deck = Object.fromEntries(SLOTS.map(s => [s.key, mix(s.opts.map(o => o[0]))])); // 말하지 않은 칸은 네 장이 서로 다르게
  const pics = await Promise.all([0, 1, 2, 3].map(i => draw(Object.fromEntries(SLOTS.map(s => [s.key, said[s.key] || deck[s.key][i % s.opts.length]]))))); if (me !== run2) return;
  $('four').replaceChildren(...pics.map((p, i) => { const m = img(p, `그림 ${i + 1}`); m.style.animationDelay = i * .12 + 's'; return el('span', '', m); }));
  if (innerWidth <= 1080) $('four').scrollIntoView({ block: 'center', behavior: 'smooth' });
  const name = s => s.key === 'who' ? '동물' : s.name, miss = SLOTS.filter(s => !said[s.key]).map(name), wrong = want ? SLOTS.filter(s => said[s.key] && said[s.key] !== want[s.key]).map(name) : [];
  $('next2').hidden = true;
  if (miss.length || wrong.length) return face('hmm', [wrong.length && `${join(wrong)}${eul(wrong.at(-1))} 다시 살펴보세요.`, miss.length && `${join(miss)}${eul(miss.at(-1))} 말하지 않아서 네 장이 서로 달라요.`].filter(Boolean).join('\n'));
  if (!want) return face('thumb', '모두 말했더니 네 장이 똑같아요.');
  cleared.add(goalAt); store.goals = [...cleared]; save(); $('goals').children[goalAt].className = 'ok';
  face('thumb', `${tries === 1 ? '한 번' : tries + '번'} 만에 똑같이 그렸어요!`);
  const end = goalAt === GOALS.length - 1, b = $('next2'); b.textContent = end ? '글 부탁하러 가기' : '다음 그림'; b.hidden = false; b.onclick = () => { if (end) location.hash = '#3'; else { goal(goalAt + 1); scrollTo({ top: 0, behavior: 'smooth' }); } };
};

/* ================= 3 글 부탁하기 ================= */
const ROWS3 = [['look', '누구로서', ROLES], ['place', '읽는 사람', READERS], ['style', '모양', FORMS]].map(([key, name, a]) => ({ key, name, opts: a.map(r => [r.id, r.name]) }));
let topicAt = 0; const pick3 = {};
function text3() {
  const t = TOPICS[topicAt], role = ROLES.find(r => r.id === pick3.look), reader = READERS.find(r => r.id === pick3.place), form = FORMS.find(r => r.id === pick3.style);
  const ask = []; if (role) ask.push('너는 ', pen('look', role.be), '. '); if (reader) ask.push(pen('place', reader.name), '에게 '); ask.push(pen('who', t.ask), ' '); if (form) ask.push(pen('style', form.to), ' ');
  $('ask3').replaceChildren(...ask, '알려 줘.');
  const facts = t.facts[reader ? reader.id : 'none'], fact = f => reader ? pen('place', f[1], 'u') : f[1], voice = s => pen('look', s.replace('{about}', t.about), 'u');
  const lead = i => role ? [voice(role.lead[i]), ' '] : [], first = role ? [el('p', '', voice(role.intro))] : [], end = role ? [el('p', '', voice(role.outro))] : [];
  let out;
  if (!form) out = [...first, el('p', '', ...facts.flatMap((f, i) => [...lead(i), fact(f), ' '])), ...end];
  else if (form.id === 'three') out = facts.map((f, i) => el('p', '', ...lead(i), fact(f)));
  else if (form.id === 'list') out = [...first, el('ol', '', ...facts.map((f, i) => el('li', '', pen('style', String(i + 1)), el('span', '', ...lead(i), fact(f))))), ...end];
  else out = [...first, el('table', '', el('tbody', '', ...facts.map(f => el('tr', '', el('th', '', f[0]), el('td', '', fact(f)))))), ...end];
  $('paper').replaceChildren(...out);
  const miss = ROWS3.filter(s => !pick3[s.key]).map(s => s.name);
  $('say3').textContent = miss.length === 3 ? '할 일만 말했더니 어렵고 딱딱한 글이 나왔어요.' : miss.length ? `아직 말하지 않은 것: ${miss.join(', ')}` : '색을 보면 어떤 말이 글의 어디를 바꾸었는지 알 수 있어요.';
}
function topic(i) { topicAt = i; tabs($('topics'), TOPICS.map(t => t.name), i, topic); text3(); }
$('clear3').onclick = () => { wipe(pick3); rows($('slots3'), ROWS3, pick3, text3); text3(); };

/* ================= 4 내 프롬프트 쓰기 ================= */
const KINDS = Object.keys(MINE); let kind = KINDS.includes(store.kind) ? store.kind : 'pic'; store.mine ||= {};
const got = f => ((store.mine[kind] || {})[f.key] || '').trim();
const plain = () => [MINE[kind].head, ...MINE[kind].fields.filter(got).map(f => `- ${f.name}: ${got(f)}`)].join('\n');
function mine() {
  const K = MINE[kind], full = K.fields.filter(got), miss = K.fields.filter(f => !got(f)).map(f => f.name);
  $('mine').replaceChildren(K.head, ...full.flatMap(f => ['\n- ', pen(f.key, f.name), ': ' + got(f)]));
  $('say4').textContent = !full.length ? '칸을 채우면 여기에 프롬프트가 만들어져요.' : miss.length ? `AI가 마음대로 정할 것: ${miss.join(', ')}` : '콕 집어 다 말했어요. 이제 AI에게 부탁해 보세요.';
}
function setKind(i) {
  kind = store.kind = KINDS[i]; save(); const K = MINE[kind];
  tabs($('kinds'), KINDS.map(k => MINE[k].name + ' 부탁하기'), i, setKind);
  $('form').replaceChildren(...K.fields.map(f => {
    const t = el('textarea'); t.rows = 1; t.maxLength = 200; t.placeholder = '예) ' + f.eg; t.value = (store.mine[kind] || {})[f.key] || '';
    t.oninput = () => { (store.mine[kind] ||= {})[f.key] = t.value.replace(/\s*\n\s*/g, ' '); save(); mine(); };
    const l = el('label', '', el('b', '', f.name), t); l.dataset.c = f.key; return l;
  }));
  $('fixes').replaceChildren(...K.fix.map(s => { const b = el('button', '', s); b.onclick = () => copy(s); return b; }));
  mine();
}
let off; const toast = t => { $('toast').textContent = t; $('toast').classList.add('on'); clearTimeout(off); off = setTimeout(() => $('toast').classList.remove('on'), 2200); };
async function copy(s) {
  try { await navigator.clipboard.writeText(s); } catch { // 오래된 브라우저
    const t = el('textarea'); t.value = s; t.style.cssText = 'position:fixed;opacity:0'; document.body.append(t); t.select(); const ok = document.execCommand('copy'); t.remove(); if (!ok) return toast('복사하지 못했어요. 글을 끌어서 직접 복사해 주세요.');
  }
  toast('복사했어요. AI에 붙여 넣어 보세요.');
}
$('copy').onclick = () => { if (MINE[kind].fields.some(got)) return copy(plain()); toast('먼저 칸을 하나 이상 채워 주세요.'); $('form').querySelector('textarea').focus(); };
$('ais').append(...AIS.map(([n, u]) => { const a = el('a', 'line', n + ' 열기'); a.href = u; a.target = '_blank'; a.rel = 'noopener'; return a; }));

/* ================= 시작 ================= */
Promise.all([dog(0), dog(4)]).then(([a, b]) => $('versus').append(el('div', '', img(a), el('p', '', ...dogAsk(0))), el('div', '', img(b), el('p', '', ...dogAsk(4)))));
show1(0); goal(0); rows($('slots3'), ROWS3, pick3, text3); topic(0); setKind(KINDS.indexOf(kind)); go();

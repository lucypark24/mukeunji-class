/* 바이브코딩: 말로 설명하기 → 캔바 코드에 부탁하기 → 코드(또는 게시한 주소)를 가져와 조이스틱으로 하기 → 고쳐 달라고 하기 */
import { dress, pick } from './frame.js';
import { input, PARTS } from './input.js';

/* 여기에 한 줄 더하면 고르는 칸이 늘어요 */
const IDEAS = [['별 모으는 우주선', '우주선을 타고 운석을 피하면서 별을 모으는 게임'], ['얼음 위 강아지', '강아지가 얼음 위를 미끄러지며 뼈다귀를 찾는 게임'], ['김밥 요리사', '요리사가 떨어지는 재료를 받아 김밥을 만드는 게임'], ['바다 청소 잠수함', '잠수함으로 바다 쓰레기를 치우고 물고기를 구하는 게임']];
const FIXES = ['더 쉽게 해 줘', '더 어렵게 해 줘', '주인공을 더 크게 그려 줘', '효과음을 넣어 줘', '다음 단계를 만들어 줘', '이기면 축하 장면을 보여 줘'];
/* 부탁할 글을 붙여 넣는 곳. 캔바 첫 화면에서 '코드'를 누르면 캔바 코드가 열려요 */
const CANVA = 'https://www.canva.com/';
const KEYS = ['Space', 'Enter', '마우스 왼쪽 클릭', '마우스 오른쪽 클릭'], HINT = ['예: 점프해요', '예: 불꽃을 쏴요', '안 쓰면 비워 둬요', '안 쓰면 비워 둬요'];
const WHY = {
  empty: '캔바에서 복사한 코드를 위 칸에 붙여 넣어 주세요.',
  words: '코드가 안 보여요. 캔바에서 코드를 열어 모두 복사했는지 확인해 주세요.',
  part: '코드가 일부만 들어 있어요. 모두 복사했는데도 그러면 캔바에 이렇게 부탁해 봐요.',
  kind: '이 앱에서 바로 할 수 없는 코드예요. 캔바에 이렇게 부탁해 봐요.',
  cut: '코드가 중간에 끊겼어요. 캔바에서 처음부터 끝까지 다시 복사해 주세요.',
};
const ASKWHOLE = '이 게임을 React나 다른 라이브러리 없이 HTML 파일 하나로 바꿔 줘. CSS와 자바스크립트도 그 파일 안에 모두 넣어 줘.';
const KEY = 'mkjJoyVibe', blank = () => ({ id: Date.now().toString(36), name: '', ask: '', btn: ['', '', '', ''], tilt: false, code: '', url: '', fix: '' });
export const list = () => { try { const a = JSON.parse(localStorage.getItem(KEY) || '[]'); return Array.isArray(a) ? a.filter(o => o && o.id).map(o => ({ ...blank(), ...o, btn: [0, 1, 2, 3].map(i => String((o.btn || [])[i] || '')) })) : []; } catch (e) { return []; } };
const store = a => { try { localStorage.setItem(KEY, JSON.stringify(a.slice(0, 20))); return true; } catch (e) { return false; } };
export const remove = id => store(list().filter(o => o.id !== id));

export function makeVibe({ $, el, pic, board, openCheck }) {
  let v = blank(), tab = 'ask', frame = null, shift = 0, from = 1, fault = null, old = [], withCode = false, note = null, inner = {}, sent = {}, later = 0, ear = null;
  const deck = board($('vDeck')), box = $('vStage');
  const save = () => { clearTimeout(later); later = 0; if (!v.ask && !v.code && !v.url) return; if (!store([v, ...list().filter(o => o.id !== v.id)])) $('vTip').textContent = '저장할 자리가 모자라요. 파일로 저장해 주세요.'; };
  const changed = () => { clearTimeout(later); later = setTimeout(save, 400); }; addEventListener('pagehide', () => later && save());
  const btn = (cls, text, fn) => { const b = el('button', cls, text); b.onclick = fn; return b; };
  const copy = async (b, text, done = '복사했어요') => { const was = b.textContent; try { await navigator.clipboard.writeText(text); } catch (e) { const a = el('textarea'); a.value = text; document.body.append(a); a.select(); const ok = document.execCommand('copy'); a.remove(); if (!ok) done = '복사하지 못했어요'; } b.textContent = done; setTimeout(() => { b.textContent = was; }, 1800); };

  /* ---------- 프롬프트 ---------- */
  const sticks = () => ['[조이스틱]', '내 조이스틱은 키보드와 마우스처럼 입력돼.', '- 스틱 위, 아래, 왼쪽, 오른쪽 = ArrowUp, ArrowDown, ArrowLeft, ArrowRight', ...v.btn.flatMap((t, i) => t.trim() ? [`- ${i + 1}번 버튼 = ${KEYS[i]}: ${t.trim()}`] : []), ...(v.tilt ? ['- 보드를 기울이면 마우스 포인터가 움직여. 주인공이 마우스 포인터를 따라가게 해 줘.'] : []),
    '- 키는 keydown과 keyup의 event.code로 읽고, 스틱을 밀고 있으면 계속 움직이게 해 줘.', '- 시작하기와 다시 하기는 1번 버튼(Space)으로 할 수 있게 해 줘.', '- 화면 설명에는 Space나 Enter 대신 1번 버튼, 2번 버튼이라고 써 줘.'].join('\n');
  const prompt = () => `조이스틱으로 하는 게임을 만들어 줘.\n\n[만들고 싶은 게임]\n${v.ask.trim()}${v.name ? `\n게임 이름: ${v.name}` : ''}\n\n${sticks()}\n\n[꼭 지켜 줘]\n- React 없이 HTML 파일 하나로 만들고, CSS와 자바스크립트도 그 안에 넣어 줘. 그림은 캔버스에 도형으로 그려 줘. 다른 라이브러리나 인터넷에 있는 파일은 쓰지 마.\n- 게임 이름과 하는 방법이 나오는 시작 화면을 만들어 줘.\n- 화면 크기가 달라도 게임 전체가 보이게 해 줘.\n- 처음에는 쉽고 점점 어려워지게 해 줘.\n- 모두가 함께 즐길 수 있게 무섭거나 잔인한 장면은 넣지 마.\n- alert 창은 쓰지 마.\n- 글자는 모두 한국어로 써 줘.`;
  const fixing = () => [`${withCode ? '아래 코드로 만든' : '방금 만든'} 조이스틱 게임을 고쳐 줘.`, '', '[고칠 것]', ...v.fix.split('\n').map(s => s.trim()).filter(Boolean).map(s => `- ${s}`), ...(fault ? [`- 게임을 실행하면 이런 오류가 나. 원인을 찾아서 고쳐 줘: ${fault.text}${fault.line ? ` (${fault.line}번째 줄)` : ''}`] : []), '', '[꼭 지켜 줘]', '- 말한 것만 고치고 나머지는 그대로 둬.', '- 조이스틱 키는 바꾸지 마.', '- 지금처럼 React 없이 HTML 파일 하나로 만들어 줘.', ...(withCode ? ['', sticks(), '', '[지금 코드]', '```html', v.code, '```'] : [])].join('\n');

  /* ---------- 말로 쓰기(크롬 음성 인식) ---------- */
  function voice(area, put) {
    const SR = window.SpeechRecognition || window.webkitSpeechRecognition; if (!SR) return [];
    const b = btn('line', '마이크로 말하기', () => {
      if (ear) { ear.stop(); return; } ear = new SR(); ear.lang = 'ko-KR'; ear.interimResults = false; b.textContent = '듣고 있어요. 누르면 끝나요';
      ear.onresult = e => { const t = [...e.results].map(r => r[0].transcript).join(' ').trim(); if (t) { area.value = (area.value.trim() ? area.value.trim() + (put === 'line' ? '\n' : ' ') : '') + t; area.dispatchEvent(new Event('input')); } };
      let bad = ''; ear.onerror = e => { bad = e.error === 'not-allowed' ? '마이크가 막혀 있어요. 자판으로 써 주세요' : e.error === 'no-speech' ? '말소리를 못 들었어요. 다시 눌러요' : '지금은 안 돼요. 자판으로 써 주세요'; }; ear.onend = () => { ear = null; b.textContent = bad || '마이크로 말하기'; }; try { ear.start(); } catch (e) { ear = null; b.textContent = '마이크로 말하기'; }
    }); return [b];
  }

  /* ---------- 오른쪽 판 ---------- */
  const TABS = { ask: '1 말하기', code: '2 게임하기', fix: '3 고치기' };
  const area = (key, label, hint, rows) => { const w = el('label', 'say'), a = el('textarea'); w.append(el('b', '', label), a); a.rows = rows; a.placeholder = hint; a.value = v[key]; a.spellcheck = false; a.oninput = () => { v[key] = a.value; changed(); fresh(); }; return [w, a]; };
  let fresh = () => {};
  function draw() {
    if (ear) ear.abort(); fresh = () => {}; $('vTabs').replaceChildren(...Object.entries(TABS).map(([k, t]) => { const b = btn('', t, () => { tab = k; draw(); }); b.setAttribute('aria-pressed', k === tab); return b; })); $('vBody').replaceChildren(...{ ask: askTab, code: codeTab, fix: fixTab }[tab]()); fresh(); labels();
    $('vPrev').hidden = !old.length; $('vFile').hidden = !v.code; $('vFull').hidden = $('vAgain').hidden = !frame;
  }
  const labels = () => deck.label(i => [v.btn[i].trim() || ['스페이스', '엔터', '마우스 왼쪽', '마우스 오른쪽'][i], !v.btn[i].trim()]);
  function askTab() {
    const [w, a] = area('ask', '어떤 게임을 만들고 싶어요?', '누가 나와요? 무엇을 모으거나 피해요? 어떻게 하면 이겨요?', 4), ideas = el('div', 'ideas'), keys = el('div', 'says'), ais = el('div', 'ais');
    ideas.append(el('span', 'small', '떠오르지 않으면 골라서 고쳐 써요.'), ...IDEAS.map(([n, t]) => btn('idea', n, () => { a.value = t; v.ask = t; changed(); fresh(); })));
    v.btn.forEach((t, i) => { const r = el('label', 'cap'), q = el('input'); r.dataset.i = i; q.value = t; q.placeholder = HINT[i]; q.maxLength = 40; q.setAttribute('aria-label', `${i + 1}번 버튼을 누르면`); q.oninput = () => { v.btn[i] = q.value; changed(); labels(); fresh(); }; r.append(el('b', '', i + 1), q); keys.append(r); });
    const tilt = el('label', 'tick'), c = el('input'); c.type = 'checkbox'; c.checked = v.tilt; c.onchange = () => { v.tilt = c.checked; changed(); fresh(); }; tilt.append(c, '보드를 기울여서 조종하기');
    const go = btn('btn go', '부탁할 글 복사하기', () => copy(go, prompt())), see = el('details'), pre = el('pre'); see.append(el('summary', '', '복사할 글 보기'), pre);
    const open = el('a', 'btn dark wide', '캔바 열기'); open.href = CANVA; open.target = '_blank'; open.rel = 'noopener';
    ais.append(el('p', '', '복사했으면 캔바 첫 화면에서 코드를 누르고 붙여 넣어요.'), open, el('p', 'small', '이름이나 전화번호 같은 내 정보는 쓰지 않아요.'));
    fresh = () => { go.disabled = !v.ask.trim(); pre.textContent = v.ask.trim() ? prompt() : '어떤 게임인지 먼저 써 주세요.'; };
    return [w, ...voice(a), ideas, el('h3', '', '버튼을 누르면?'), keys, tilt, go, see, ais, btn('btn dark wide', '캔바가 게임을 만들었어요', () => { tab = 'code'; draw(); })];
  }
  function problem(why) { const d = el('div', 'bad'); d.append(el('p', '', WHY[why])); if (['part', 'kind'].includes(why)) { d.append(el('q', '', ASKWHOLE)); const b = btn('line', '이 말 복사하기', () => copy(b, ASKWHOLE)); d.append(b); } return d; }
  function codeTab() {
    const [w, a] = area('code', '캔바 코드를 가져와요', '캔바에서 코드를 열어 모두 복사하고, 여기에 Ctrl+V', 8); a.className = 'codes'; a.oninput = null; a.setAttribute('wrap', 'off');
    const use = () => { const r = pick(a.value); note = r.why || null; if (r.code && !r.why) { a.value = r.code; set(r.code); } else draw2(); }, hole = el('div'), draw2 = () => hole.replaceChildren(...(note ? [problem(note)] : []));
    a.onpaste = () => setTimeout(() => { if (pick(a.value).code) use(); else { note = pick(a.value).why; draw2(); } }, 0); draw2();
    const row = el('div', 'row'); row.append(btn('line', '파일 열기', () => $('vOpen').click()), btn('line', '비우기', () => { a.value = ''; note = null; draw2(); a.focus(); }), btn('line', '예시 게임', sample));
    return [w, hole, btn('btn go wide', '게임 실행', use), row, el('p', 'small', '코드 속 숫자를 바꾸고 다시 실행하면 게임이 달라져요.'), ...link()];
  }
  /* 캔바에서 게시한 주소: 새 창에서 열어 조이스틱으로 해요 */
  const site = t => { t = t.trim(); if (!t) return ''; try { const u = new URL(/^[a-z]+:/i.test(t) ? t : 'https://' + t); return u.protocol === 'https:' && u.hostname.includes('.') ? u.href : ''; } catch (e) { return ''; } };
  function link() {
    const w = el('label', 'say'), q = el('input'), go = el('a', 'btn dark wide', '새 창에서 게임하기'), hint = el('p', 'small'); w.append(el('b', '', '캔바에 게시했으면 주소로 해요'), q); q.type = 'url'; q.value = v.url; q.placeholder = '게시한 주소 붙여 넣기'; q.spellcheck = false; go.target = '_blank'; go.rel = 'noopener';
    const show = () => { const u = site(q.value); go.hidden = !u; if (u) go.href = u; else go.removeAttribute('href'); hint.textContent = u ? '게임 화면을 마우스로 한 번 누른 다음 조이스틱을 움직여요.' : q.value.trim() ? '주소를 다시 확인해 주세요. https로 시작하는 주소만 열 수 있어요.' : ''; };
    q.oninput = () => { v.url = site(q.value); changed(); show(); }; show(); return [w, go, hint];
  }
  function fixTab() {
    if (!v.code && !v.url) return [el('p', 'small', '게임을 먼저 실행하면 여기에서 고칠 수 있어요.'), btn('btn dark wide', '게임하러 가기', () => { tab = 'code'; draw(); })];
    const [w, a] = area('fix', '무엇을 고칠까요?', '한 번에 한두 가지만 자세히 말하면 잘 고쳐 줘요.', 4), chips = el('div', 'ideas'); chips.append(...FIXES.map(t => btn('idea', t, () => { const s = v.fix.split('\n').filter(Boolean); v.fix = a.value = (s.includes(t) ? s.filter(q => q !== t) : [...s, t]).join('\n'); changed(); fresh(); })));
    const tick = el('label', 'tick'), c = el('input'); c.type = 'checkbox'; c.checked = withCode; c.onchange = () => { withCode = c.checked; }; tick.append(c, '새 대화창이라서 지금 코드도 같이 보내기'); tick.hidden = !v.code;
    const bug = el('div', 'bad'); if (fault) bug.append(el('p', '', '게임에서 오류가 났어요. 고칠 글에 저절로 들어가요.'), el('code', '', fault.text)); else bug.hidden = true;
    const go = btn('btn go wide', '고칠 글 복사하기', () => copy(go, fixing())); fresh = () => { go.disabled = !v.fix.trim() && !fault; };
    return [bug, w, ...voice(a, 'line'), chips, tick, go, el('p', 'small', '캔바의 같은 대화창에 붙여 넣어요. 다 고쳐지면 코드를 다시 복사해 오거나 다시 게시해요.'), btn('btn dark wide', '캔바가 다 고쳤어요', () => { tab = 'code'; draw(); })];
  }

  /* ---------- 실행 ---------- */
  function set(code) { if (v.code && v.code !== code) { old.push(v.code); if (old.length > 10) old.shift(); } v.code = code; v.fix = ''; note = null; save(); run(); draw(); if (box.getBoundingClientRect().top < 0) scrollTo({ top: 0, behavior: 'smooth' }); }
  function stop() { if (frame) frame.remove(); frame = null; fault = null; inner = {}; sent = {}; $('vWait').hidden = false; $('vFault').hidden = true; }
  function run() {
    stop(); if (!v.code) return; const d = dress(v.code, input.map()); shift = d.shift; from = d.from;
    frame = el('iframe'); frame.title = '내 게임'; frame.setAttribute('sandbox', 'allow-scripts allow-pointer-lock'); frame.allow = 'autoplay; fullscreen'; frame.srcdoc = d.html; $('vWait').hidden = true; box.prepend(frame); $('vTip').textContent = '스틱과 버튼으로 해 봐요. 고치고 싶은 곳은 3번에서 말해요.'; frame.onload = () => { if (frame && !typingHere()) frame.focus(); };
  }
  const typingHere = () => { const a = document.activeElement; return a && a.matches('textarea,input'); };
  addEventListener('message', e => {
    if (!frame || e.source !== frame.contentWindow || !e.data) return; const d = e.data;
    if (d.joy === 'keys') inner = { ...d.on };
    if (d.joy === 'error' && !fault) { const n = +d.line || 0; fault = { text: String(d.text).slice(0, 300), line: n > from + shift ? n - shift : n && n <= from ? n : 0 }; $('vFault').hidden = false; if (tab === 'fix') draw(); }
  });
  async function sample() { const t = await fetch('sample.html').then(r => r.ok ? r.text() : '').catch(() => ''); if (!t) { $('vTip').textContent = '예시를 불러오지 못했어요. 인터넷을 확인해 주세요.'; return; } if (!v.ask) { v.ask = IDEAS[0][1]; v.btn[0] = '방패를 써요'; } tab = 'code'; set(t); }
  $('vSample').onclick = sample; $('vFault').onclick = () => { tab = 'fix'; draw(); };
  $('vAgain').onclick = () => { if (v.code) { run(); draw(); } }; $('vPrev').onclick = () => { const c = old.pop(); if (!c) return; v.code = c; save(); run(); draw(); };
  $('vFull').onclick = () => { if (box.requestFullscreen) box.requestFullscreen().then(() => frame && frame.focus()).catch(() => {}); };
  $('vCheck').onclick = openCheck;
  $('vFile').onclick = () => { const u = URL.createObjectURL(new Blob([v.code], { type: 'text/html' })), a = el('a'); a.href = u; a.download = `${(v.name || '내 조이스틱 게임').replace(/[\\/:*?"<>|]/g, ' ')}.html`; a.click(); setTimeout(() => URL.revokeObjectURL(u), 5000); };
  $('vOpen').onchange = async () => { const f = $('vOpen').files[0]; $('vOpen').value = ''; if (!f) return; const r = pick(await f.text()); if (r.code && !r.why) set(r.code); else { note = r.why; draw(); } };
  $('vName').oninput = () => { v.name = $('vName').value.trim(); changed(); fresh(); };

  return {
    open(o) { v = o ? JSON.parse(JSON.stringify(o)) : blank(); old = []; note = null; withCode = false; tab = v.code ? 'fix' : v.url ? 'code' : 'ask'; stop(); $('vName').value = v.name; $('vTip').textContent = ''; $('vSample').textContent = v.code ? '게임 실행' : '예시 게임 해 보기'; $('vSample').onclick = v.code ? () => { run(); draw(); } : sample; $('vWaitT').textContent = v.code ? v.name || '내 게임' : '여기에 내 게임이 나와요'; draw(); },
    close() { if (later) save(); if (ear) ear.abort(); stop(); },
    /* 게임 화면 밖을 눌러 둔 때나 게임패드, 손으로 누른 조종판도 게임에 전해요 */
    tick(now) { const all = {}; for (const p of PARTS) { all[p] = now[p] || !!inner[p]; if (frame && !!now[p] !== !!sent[p]) { sent[p] = !!now[p]; frame.contentWindow.postMessage({ joy: 'press', p, down: !!now[p] }, '*'); } } deck.show(all); },
    deck,
  };
}

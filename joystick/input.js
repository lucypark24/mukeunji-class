/* 조이스틱 읽기. 네오코딩 게임테마 보드는 자판과 마우스처럼 들어와요.
   스틱 = 화살표, 1번 = Space, 2번 = Enter, 3번 = 마우스 왼쪽, 4번 = 마우스 오른쪽(교재에 없어서 어림한 값), 자이로 = 마우스 움직임.
   일반 게임패드(Gamepad API)도 같이 읽고, 다르게 눌리는 조이스틱은 '하나씩 맞추기'로 바꿔요 */
export const PARTS = ['up', 'down', 'left', 'right', 'b0', 'b1', 'b2', 'b3'];
const BASE = { up: ['ArrowUp'], down: ['ArrowDown'], left: ['ArrowLeft'], right: ['ArrowRight'], b0: ['Space'], b1: ['Enter', 'NumpadEnter'], b2: ['Mouse0'], b3: ['Mouse2'] };
const PAD = { up: ['Pad12', 'Axis1-'], down: ['Pad13', 'Axis1+'], left: ['Pad14', 'Axis0-'], right: ['Pad15', 'Axis0+'], b0: ['Pad0'], b1: ['Pad1'], b2: ['Pad2'], b3: ['Pad3'] };
const KEY = 'mkjJoyKeys';
let mine = {}; try { const o = JSON.parse(localStorage.getItem(KEY) || '{}'); for (const p of PARTS) if (o && typeof o[p] === 'string') mine[p] = o[p]; } catch (e) {}

const down = new Set(), tapped = new Set(), touch = new Set(), padDown = new Set();
let was = {}, grab = null;
const press = c => { down.add(c); tapped.add(c); };
const codeOf = e => e.code || e.key;
const used = new Set(); const index = () => { used.clear(); for (const p of PARTS) codes(p).forEach(c => used.add(c)); };
const codes = p => { const own = mine[p], taken = new Set(Object.values(mine)); return own ? [own] : [...BASE[p], ...PAD[p]].filter(c => !taken.has(c)); };
index();

export const input = {
  /* 지금 조이스틱 입력을 가로챌지: app.js가 정해요. keys는 자판, mouse는 마우스 단추 */
  wants: { keys: () => false, mouse: () => false },
  on: p => touch.has(p) || tapped.has(p) || codes(p).some(c => down.has(c) || tapped.has(c) || padDown.has(c)),
  hold(p, yes) { if (!yes) { touch.delete(p); return; } if (!touch.has(p)) tapped.add(p); touch.add(p); },
  clear() { down.clear(); tapped.clear(); touch.clear(); },
  /* tapped: 한 장면보다 짧게 톡 눌러도 놓치지 않게 적어 둬요.
     한 번 부를 때마다 게임패드를 읽고, 새로 눌린 것을 알려 줘요 */
  poll() {
    padDown.clear();
    for (const g of navigator.getGamepads ? navigator.getGamepads() : []) { if (!g) continue; g.buttons.forEach((b, i) => { if (b.pressed) padDown.add('Pad' + i); }); g.axes.forEach((v, i) => { if (i < 4 && Math.abs(v) > 0.5) padDown.add('Axis' + i + (v > 0 ? '+' : '-')); }); }
    if (grab && !padDown.size) grab.calm = true; if (grab && grab.calm && padDown.size) { const [c] = padDown; grab.calm = false; grab.fn(c); }
    const now = {}, hit = {}; for (const p of PARTS) { now[p] = this.on(p); hit[p] = now[p] && !was[p]; } was = now; tapped.clear(); return { now, hit };
  },
  /* 맞추기: 다음에 눌리는 것을 받아요 */
  grab(fn) { grab = fn ? { fn, calm: false } : null; },
  map: () => Object.fromEntries(PARTS.map(p => [p, codes(p)])),
  get custom() { return Object.keys(mine).length > 0; },
  save(map) { mine = { ...map }; try { Object.keys(mine).length ? localStorage.setItem(KEY, JSON.stringify(mine)) : localStorage.removeItem(KEY); } catch (e) {} index(); this.clear(); },
};
addEventListener('keydown', e => {
  const c = codeOf(e); if (!c) return;
  if (grab) { if (c === 'Escape' || c === 'Tab') return; e.preventDefault(); e.stopPropagation(); if (!e.repeat) grab.fn(c); return; }
  if (!used.has(c) || !input.wants.keys(e)) return; e.preventDefault(); press(c);
}, true);
addEventListener('keyup', e => { const c = codeOf(e); if (grab) { e.preventDefault(); return; } if (down.delete(c)) e.preventDefault(); }, true); // Space는 뗄 때 단추가 눌려서 여기서도 막아요
addEventListener('pointerdown', e => { if (e.pointerType !== 'mouse') return; const c = 'Mouse' + e.button; if (grab) { if (e.target.closest('button')) return; e.preventDefault(); grab.fn(c); return; } if (used.has(c) && input.wants.mouse(e)) { e.preventDefault(); press(c); } }, true);
/* 단추를 하나 누른 채 다른 단추를 누르면 pointerdown이 안 와서 mousedown도 들어요 */
addEventListener('mousedown', e => { const c = 'Mouse' + e.button; if (!grab && used.has(c) && input.wants.mouse(e)) press(c); }, true);
addEventListener('mouseup', e => down.delete('Mouse' + e.button), true);
addEventListener('contextmenu', e => { if (grab || input.wants.mouse(e)) e.preventDefault(); });
addEventListener('blur', () => input.clear()); document.addEventListener('visibilitychange', () => input.clear());

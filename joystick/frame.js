/* AI가 만든 게임을 앱과 떨어진 안전한 틀에서 돌리기 위한 도구 */
const STD = { up: 'ArrowUp', down: 'ArrowDown', left: 'ArrowLeft', right: 'ArrowRight', b0: 'Space', b1: 'Enter' };

/* 게임 안에 먼저 심는 글: 조이스틱 신호 바꿔 주기, 오류 알려 주기, 저장 칸 흉내 내기 */
function inside(MAP, STD) {
  const up = (k, v) => parent.postMessage({ joy: k, ...v }, '*'), on = {}, say = () => up('keys', { on });
  // 떨어진 틀에서는 localStorage가 막혀서 게임이 멈춰요. 창을 닫으면 사라지는 칸으로 바꿔 줘요
  for (const n of ['localStorage', 'sessionStorage']) { const m = new Map(), s = { getItem: k => m.has(String(k)) ? m.get(String(k)) : null, setItem: (k, v) => { m.set(String(k), String(v)); }, removeItem: k => { m.delete(String(k)); }, clear: () => m.clear(), key: i => [...m.keys()][i] ?? null, get length() { return m.size; } }; try { Object.defineProperty(window, n, { value: s, configurable: true }); } catch (e) {} }
  addEventListener('error', e => { if (e.message) up('error', { text: e.message, line: e.lineno || 0 }); });
  addEventListener('unhandledrejection', e => up('error', { text: String(e.reason && e.reason.message || e.reason), line: 0 }));
  const find = c => Object.keys(MAP).find(p => MAP[p].includes(c)); let at = null;
  addEventListener('mousemove', e => { at = [e.clientX, e.clientY]; }, true);
  const spot = () => at || [innerWidth / 2, innerHeight / 2], KEY = { Space: [' ', 32], Enter: ['Enter', 13], ArrowLeft: ['ArrowLeft', 37], ArrowUp: ['ArrowUp', 38], ArrowRight: ['ArrowRight', 39], ArrowDown: ['ArrowDown', 40] };
  function fire(p, down) {
    if (!!on[p] === down) return; on[p] = down; say();
    if (STD[p]) { const [key, keyCode] = KEY[STD[p]]; (document.activeElement || document.body || document).dispatchEvent(new KeyboardEvent(down ? 'keydown' : 'keyup', { key, code: STD[p], keyCode, which: keyCode, bubbles: true, cancelable: true })); return; }
    const [x, y] = spot(), b = p === 'b3' ? 2 : 0, el = document.elementFromPoint(x, y) || document.body, o = { clientX: x, clientY: y, button: b, buttons: down ? (b ? 2 : 1) : 0, bubbles: true, cancelable: true, view: window };
    el.dispatchEvent(new PointerEvent(down ? 'pointerdown' : 'pointerup', { ...o, pointerType: 'mouse', isPrimary: true })); el.dispatchEvent(new MouseEvent(down ? 'mousedown' : 'mouseup', o)); if (!down) el.dispatchEvent(new MouseEvent(b ? 'contextmenu' : 'click', o));
  }
  const free = e => e.target.closest && e.target.closest('input,textarea,select,button');
  for (const t of ['keydown', 'keyup']) addEventListener(t, e => {
    if (!e.isTrusted) return; const c = e.code || e.key, p = find(c), down = t === 'keydown'; if (!p) return;
    if (STD[p] === c) { if (!!on[p] !== down) { on[p] = down; say(); } if (!free(e) && c !== 'Enter') e.preventDefault(); return; }
    e.preventDefault(); e.stopImmediatePropagation(); fire(p, down);
  }, true);
  for (const t of ['mousedown', 'mouseup']) addEventListener(t, e => { if (!e.isTrusted) return; const p = find('Mouse' + e.button); if (!p) return; const down = t === 'mousedown'; if (p === 'b2' && e.button === 0 || p === 'b3' && e.button === 2) { on[p] = down; say(); } else fire(p, down); }, true);
  addEventListener('contextmenu', e => e.preventDefault());
  addEventListener('blur', () => { for (const p in on) if (on[p]) fire(p, false); });
  addEventListener('message', e => { if (e.source === parent && e.data && e.data.joy === 'press' && find && e.data.p in MAP) fire(e.data.p, !!e.data.down); });
  addEventListener('load', () => up('ready', {}));
}
/* 게임은 서버로 아무것도 보낼 수 없어요(connect-src, form-action) */
const RULE = "default-src https: data: blob: 'unsafe-inline' 'unsafe-eval'; connect-src data: blob:; frame-src 'none'; form-action 'none'";
export function dress(code, map) {
  // 캔바 안에서만 열리는 파일(/_sdk/… 같은 상대 주소)은 여기 없어서 엉뚱한 오류가 나요. 줄 수는 그대로 두고 빼요
  code = code.replace(/<script\b[^>]*\ssrc=["'](?!https?:|\/\/|data:|blob:)[^"']*["'][^>]*>\s*<\/script>/gi, m => m.replace(/[^\n]/g, ''));
  const safe = o => JSON.stringify(o).replace(/</g, '\\u003c'), head = `<meta http-equiv="Content-Security-Policy" content="${RULE}"><script>(${String(inside).replace(/\r?\n\s*/g, m => '\n')})(${safe(map)},${safe(STD)});</` + 'script>';
  const m = /<head\b[^>]*>/i.exec(code) || /<html\b[^>]*>/i.exec(code) || /<!doctype[^>]*>/i.exec(code); const at = m ? m.index + m[0].length : 0;
  return { html: code.slice(0, at) + head + code.slice(at), shift: head.split('\n').length - 1, from: code.slice(0, at).split('\n').length };
}

/* 붙여 넣은 글에서 게임 코드만 꺼내기. {code} 또는 {why: 무엇이 문제인지} */
export function pick(text) {
  const t = text.replace(/\r\n/g, '\n').trim(); if (!t) return { why: 'empty' };
  const blocks = [...t.matchAll(/```([\w+-]*)[^\n]*\n([\s\S]*?)(?:\n```|$)/g)].map(m => ({ lang: m[1].toLowerCase(), code: m[2] })), long = a => a.sort((p, q) => q.code.length - p.code.length)[0];
  const page = long(blocks.filter(b => /<(!doctype|html|body|canvas|script)\b/i.test(b.code))), css = blocks.filter(b => b.lang === 'css'), js = blocks.filter(b => /^(js|javascript)$/.test(b.lang));
  let code = page ? page.code : '';
  if (!code) { const i = t.search(/<!doctype\s+html|<html\b/i); if (i >= 0) { const end = t.toLowerCase().lastIndexOf('</html>'); code = end > i ? t.slice(i, end + 7) : t.slice(i); } else if (/<(script|canvas|body|style)\b/i.test(t)) code = t.slice(t.search(/<\w/)); }
  if (!code) return { why: /\bimport\s+.*\bfrom\b|export\s+default|import pygame|def \w+\(/.test(t) ? 'kind' : /[{};]/.test(t) && /function|const |let |=>/.test(t) ? 'part' : 'words' };
  if (css.length || js.length) { // HTML, CSS, JS를 따로 준 경우
    const put = (s, tag, add) => { const i = s.toLowerCase().lastIndexOf(tag); return i < 0 ? s + add : s.slice(0, i) + add + s.slice(i); };
    code = code.replace(/<link\b[^>]*href=["'](?!https?:)[^"']+\.css["'][^>]*>/gi, '').replace(/<script\b[^>]*src=["'](?!https?:)[^"']+\.js["'][^>]*>\s*<\/script>/gi, '');
    if (css.length) code = put(code, '</head>', `<style>\n${css.map(b => b.code).join('\n')}\n</style>\n`); if (js.length) code = put(code, '</body>', `<script>\n${js.map(b => b.code).join('\n')}\n</` + 'script>\n');
  }
  const opens = (code.match(/<script\b/gi) || []).length, shuts = (code.match(/<\/script>/gi) || []).length;
  if (opens > shuts || (/<html\b/i.test(code) && !/<\/html>/i.test(code))) return { why: 'cut', code };
  if (!opens) return { why: 'part' }; return { code };
}

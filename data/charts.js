/* 답을 세고 그리는 곳.
   rows: [{질문id: 답}], fix: [{q, w, a:'hide'|'show'|'to', to}] (선생님이 가리거나 합친 것, 나중 것이 이겨요) */
const PAL = ['#257de0', '#f47230', '#00b894', '#f2a600', '#ee7fac', '#008a17', '#6a4ce2', '#ec4647'], REST = '#9aa1ad';
const BLUES = ['#84b9f3', '#519ced', '#257de0', '#1b64be', '#0f4a96', '#0b2f61'];
const DARKON = ['#f2a600', '#84b9f3', '#ee7fac', '#00b894', '#f47230', '#519ced', REST]; // 위에 짙은 글자를 얹는 색
const CLOUD = ['#1757ac', '#b8420c', '#006e59', '#5a3cd0', '#a62b62', '#8a5a00'];
const keyOf = w => String(w).toLowerCase().replace(/\s+/g, '');
const round = n => Math.round(n * 100) / 100;

// 질문이 바뀌어도 맞는 답만 써요. 맞지 않으면 null
function norm(q, a) {
  if (a == null) return null;
  if (q.k === 'num') { const n = Number(a); return Number.isFinite(n) && n >= 0 && n <= maxOf(q) ? round(n) : null }
  const l = Object.values(typeof a === 'object' ? a : [a]).map(x => String(x).trim()).filter(Boolean);
  if (q.k === 'pick') { const p = l.filter(x => q.o.includes(x)); return p.length ? (q.m ? p : p.slice(0, 1)) : null }
  const seen = new Set(), w = l.map(x => x.slice(0, 16)).filter(x => keyOf(x) && !seen.has(keyOf(x)) && seen.add(keyOf(x))).slice(0, q.n || 3); return w.length ? w : null;
}
const maxOf = q => q.u === '시간' ? 24 : q.u === '분' ? 1440 : 1000000;

function fixer(q, fix) {
  const m = {}; (fix || []).forEach(f => { if (f.q === q.id) m[f.w] = f });
  const to = w => { let k = w; for (let i = 0; i < 8 && m[k]?.a === 'to'; i++) k = m[k].to; return k };
  return { to, hid: k => m[k]?.a === 'hide' || (m[k]?.a !== 'show' && q.k === 'word' && BAD.some(b => k.includes(b))) };
}
/* 세기 → {n 답한 사람, items:[{key,label,c,color}], hidden:[], nums:[]} */
function count(q, rows, fix) {
  const as = rows.map(r => norm(q, r[q.id])).filter(a => a != null), F = fixer(q, fix);
  if (q.k === 'pick') return { n: as.length, items: q.o.map((o, i) => ({ key: o, label: o, c: as.filter(a => a.includes(o)).length, color: PAL[i % PAL.length] })), hidden: [] };
  if (q.k === 'num') { const hidden = [...new Set(as.filter(a => F.hid(String(a))))].sort((a, b) => a - b).map(v => ({ key: String(v), label: v + (q.u || '') })), nums = as.filter(a => !F.hid(String(a))).sort((a, b) => a - b); return { n: nums.length, nums, hidden, items: bins(nums, q.u || '', 16) } }
  const g = {}, hid = {}; let n = 0;
  as.forEach(a => {
    const mine = new Set(); let any = false;
    a.forEach(w => { const raw = keyOf(w), k = F.to(raw); if (F.hid(raw) || F.hid(k)) { const h = F.hid(raw) ? raw : k; hid[h] = { key: h, label: w }; return } any = true; const e = g[k] = g[k] || { key: k, c: 0, own: {}, raws: new Set() }; e.raws.add(raw); if (raw === k) e.own[w] = (e.own[w] || 0) + 1; if (!mine.has(k)) { mine.add(k); e.c++ } });
    if (any) n++;
  });
  const items = Object.values(g).map(e => ({ key: e.key, c: e.c, label: Object.entries(e.own).sort((a, b) => b[1] - a[1])[0]?.[0] || e.key, raws: [...e.raws].filter(r => r !== e.key) }));
  items.sort((a, b) => b.c - a.c || a.label.localeCompare(b.label, 'ko')); return { n, items, hidden: Object.values(hid) };
}
// 숫자를 칸으로: 값이 몇 개 안 되면 값마다, 많으면 '이상~미만'으로 묶어요
function bins(nums, u, most) {
  if (!nums.length) return []; const lo = nums[0], hi = nums[nums.length - 1];
  const step = nums.every(n => Number.isInteger(n)) ? 1 : nums.every(n => Number.isInteger(n * 2)) ? .5 : 0, k = step ? Math.round((hi - lo) / step) + 1 : 99;
  if (k <= most) return Array.from({ length: k }, (_, i) => { const v = round(lo + i * step); return { key: 'n' + v, label: v + u, vals: [v], c: nums.filter(n => n === v).length, color: PAL[0] } });
  const raw = (hi - lo) / Math.min(8, most), p = 10 ** Math.floor(Math.log10(raw)), w = [1, 2, 5, 10].map(x => x * p).find(x => x >= raw), s = Math.floor(lo / w), r = [];
  for (let i = s; i * w <= hi; i++) { const a = round(i * w), b = round((i + 1) * w), vs = nums.filter(n => Math.floor(n / w + 1e-9) === i); r.push({ key: 'b' + a, label: `${a}~${b}${u}`, range: true, vals: [...new Set(vs)], c: vs.length, color: PAL[0] }) }
  return r;
}
const FORMS = { cloud: '낱말 구름', dots: '스티커', bar: '막대그래프', pie: '원그래프', strip: '띠그래프', table: '표' };
const formsOf = q => q.k === 'word' ? ['cloud', 'bar', 'pie', 'strip', 'table'] : q.k === 'pick' && q.m ? ['dots', 'bar', 'table'] : ['dots', 'bar', 'pie', 'strip', 'table'];

/* 한 줄로 읽어 주기 */
function note(q, R) {
  if (!R.n) return '아직 모인 답이 없어요.';
  if (q.k === 'num') { const u = q.u || '', avg = Math.round(R.nums.reduce((a, b) => a + b, 0) / R.n * 10) / 10; return `${R.n}명 답함. 평균 ${avg}${u}, 가장 작은 수 ${R.nums[0]}${u}, 가장 큰 수 ${R.nums[R.n - 1]}${u}` }
  const top = Math.max(...R.items.map(i => i.c)), t = R.items.filter(i => i.c === top);
  return `${R.n}명 답함. ` + (t.length > 3 ? `가장 많은 답이 ${t.length}개예요 (${top}명씩)` : `가장 많은 답: ${t.map(i => i.label).join(', ')} (${top}명${t.length > 1 ? '씩' : ''})`);
}

/* 그리기 */
function draw(box, q, R, form) {
  box.dataset.form = form; const old = form === 'cloud' ? box : null;
  if (!R.items.some(i => i.c)) { box.innerHTML = `<div class="none"><img src="assets/look.webp" alt=""><p>아직 모인 답이 없어요</p></div>`; return }
  if (form === 'cloud') return cloud(old, R.items);
  if (form === 'dots' || (form === 'bar' && q.k !== 'word')) return cols(box, R, form, q);
  if (form === 'bar') return rowsBar(box, R.items);
  if (form === 'table') return table(box, q, R);
  parts(box, q, R, form);
}
function cols(box, R, form, q) {
  const it = R.items, W = box.clientWidth, H = box.clientHeight, top = Math.max(...it.map(i => i.c)), narrow = W / it.length < 90;
  const labH = narrow && W < 600 ? 64 : 58, h = Math.max(120, H - labH - 44), cw = Math.min(W / it.length, 260), max = Math.min(cw - 14, 150);
  let per = 1, d = 0; for (let p = 1; p <= 8; p++) { const x = Math.min(max / p, h / Math.ceil(top / p), 52); if (x > d + .5) { d = x; per = p } }
  const fs = Math.max(13, Math.min(24, cw / 6)), bw = Math.min(max * .62, 90);
  box.innerHTML = `<div class="cols" style="--cw:${cw}px;--fs:${fs}px;--lab:${labH}px">${it.map(i => {
    const hit = q.k === 'num' && i.c ? `<button type="button" class="hit" data-num="${esc(i.key)}" aria-label="${esc(i.label)} ${i.c}명, 이 답 빼기"></button>` : '';
    const mark = form === 'dots' ? `<div class="dots" style="width:${per * d}px;--d:${d}px;--c:${i.color}">${'<i></i>'.repeat(i.c)}</div>` : `<div class="bar1" style="width:${bw}px;height:${i.c / top * h}px;background:${i.color}"></div>`;
    return `<div class="col"><div class="up"><b class="v">${i.c || (it.length > 10 ? '' : 0)}</b>${mark}${hit}</div><span class="lb">${esc(i.label)}</span></div>`;
  }).join('')}</div>`;
}
function rowsBar(box, items) {
  const it = items.slice(0, 10), top = it[0].c, rest = items.length - it.length, rh = Math.min(64, (box.clientHeight - (rest ? 34 : 0)) / it.length);
  box.innerHTML = `<div class="hb" style="--rh:${rh}px">${it.map(i => `<button type="button" class="hr" data-w="${esc(i.key)}"><span class="hl">${esc(i.label)}</span><span class="ht"><i style="width:${i.c / top * 88}%"></i><b>${i.c}</b></span></button>`).join('')}${rest > 0 ? `<p class="more">낱말 ${rest}개가 더 있어요. 표에서 모두 볼 수 있어요.</p>` : ''}</div>`;
}
// 원·띠: 여덟 조각까지만. 넘치면 '그 밖에'로 묶어요
function slices(q, R) {
  let it = R.items.filter(i => i.c);
  if (q.k === 'num') { if (it.length > 6) it = bins(R.nums, q.u || '', 6).filter(i => i.c); const n = it.length; return it.map((i, k) => ({ ...i, color: BLUES[n < 2 ? 2 : Math.round(k * (BLUES.length - 1) / (n - 1))] || REST })) }
  if (q.k === 'pick') return it;
  const a = it.slice(0, it.length > 8 ? 7 : 8).map((i, k) => ({ ...i, color: PAL[k] })), r = it.slice(a.length);
  return r.length ? [...a, { label: `그 밖에 ${r.length}개`, c: r.reduce((s, i) => s + i.c, 0), color: REST }] : a;
}
const pct = (c, t) => Math.round(c / t * 100);
function parts(box, q, R, form) {
  const it = slices(q, R), T = it.reduce((s, i) => s + i.c, 0), on = c => DARKON.includes(c) ? '#16203a' : '#fff';
  const lg = `<ul class="lg">${it.map(i => `<li><i style="background:${i.color}"></i><span>${esc(i.label)}</span><b>${i.c}${q.k === 'word' ? '번' : '명'}</b><em>${pct(i.c, T)}%</em></li>`).join('')}</ul>`;
  let fig;
  if (form === 'strip') {
    const W = box.clientWidth; fig = `<div class="strip"><div class="sb">${it.map(i => { const w = i.c / T * W, t = pct(i.c, T) + '%', name = i.label.length * 21 + 20 < w; return `<div style="flex:${i.c} 0 0;background:${i.color};color:${on(i.color)}">${w > 56 ? `${name ? `<span>${esc(i.label)}</span>` : ''}<b>${t}</b>` : ''}</div>` }).join('')}</div><div class="sc" aria-hidden="true">${[0, 20, 40, 60, 80, 100].map(n => `<span style="left:${n}%">${n}${n === 100 ? '%' : ''}</span>`).join('')}</div></div>`;
  } else {
    let a = -Math.PI / 2; const P = (r, t) => `${(100 + r * Math.cos(t)).toFixed(2)} ${(100 + r * Math.sin(t)).toFixed(2)}`;
    fig = `<svg class="pie" viewBox="0 0 200 200" role="img" aria-label="${esc(it.map(i => `${i.label} ${pct(i.c, T)}%`).join(', '))}">${it.map(i => { const s = i.c / T, b = a + s * 2 * Math.PI, m = (a + b) / 2, d = s > .999 ? `M100 2A98 98 0 1 1 99.99 2Z` : `M100 100L${P(98, a)}A98 98 0 ${s > .5 ? 1 : 0} 1 ${P(98, b)}Z`; a = b; return `<path d="${d}" fill="${i.color}"/>` + (s >= .07 ? `<text x="${100 + (s > .999 ? 0 : 66) * Math.cos(m)}" y="${100 + (s > .999 ? 0 : 66) * Math.sin(m)}" fill="${on(i.color)}">${pct(i.c, T)}%</text>` : '') }).join('')}</svg>`;
  }
  box.innerHTML = `<div class="parts ${form === 'pie' ? 'pie-f' : form}">${fig}${lg}</div>${it.some(i => i.range) ? '<p class="rg">1~2는 1부터 2보다 작은 수까지예요</p>' : ''}`;
}
function table(box, q, R) {
  const T = R.items.reduce((s, i) => s + i.c, 0), share = !(q.k === 'pick' && q.m);
  box.innerHTML = `<div class="tb" tabindex="0"><table><thead><tr><th>${q.k === 'word' ? '낱말' : '답'}</th><th>${q.k === 'word' ? '나온 횟수' : '사람 수'}</th>${share ? '<th>비율</th>' : ''}</tr></thead><tbody>${R.items.map(i => `<tr><td>${esc(i.label)}</td><td>${i.c}</td>${share ? `<td>${pct(i.c, T)}%</td>` : ''}</tr>`).join('')}</tbody><tfoot><tr><td>합계</td><td>${T}</td>${share ? '<td></td>' : ''}</tr></tfoot></table></div>`;
}
/* 낱말 구름: 많이 나온 것부터 가운데에서 바깥으로 돌며 빈자리를 찾아요 */
const mctx = document.createElement('canvas').getContext('2d');
const hues = {}; let hueN = 0; // 처음 나온 차례대로 색을 주고, 순위가 바뀌어도 그 낱말의 색은 그대로
const hue = k => CLOUD[hues[k] ??= hueN++ % CLOUD.length];
function cloud(box, items) {
  const W = box.clientWidth, H = box.clientHeight, it = items.slice(0, 80), top = it[0].c, low = it[it.length - 1].c;
  mctx.font = '100px Jua, sans-serif'; const wd = it.map(i => mctx.measureText(i.label).width / 100);
  // 모두 한 번씩이면 같은 크기, 아니면 횟수에 맞춰 커져요
  const rel = it.map(i => top === low ? .62 : .3 + .7 * Math.sqrt((i.c - low) / (top - low)));
  let pos = null, S = Math.min(H * .34, 190);
  for (; S > 10 && !pos; S *= .92) pos = place(S);
  function place(S) {
    const put = [];
    for (let i = 0; i < it.length; i++) {
      const f = Math.max(13, S * rel[i]), w = wd[i] * f + f * .3, h = f * 1.12; let ok = null; if (w > W || h > H) return null;
      for (let t = 0; t < 1500 && !ok; t++) { const an = t * .32, r = t * .32 * 1.1, x = W / 2 + r * Math.cos(an) * W / H, y = H / 2 + r * Math.sin(an); if (x - w / 2 < 0 || x + w / 2 > W || y - h / 2 < 0 || y + h / 2 > H) { if (r > H && r * W / H > W) break; continue } if (!put.some(p => Math.abs(p.x - x) < (p.w + w) / 2 && Math.abs(p.y - y) < (p.h + h) / 2)) ok = { x, y, w, h, f } }
      if (!ok) return null; put.push(ok);
    }
    return put;
  }
  let c = box.firstElementChild; if (!c?.classList.contains('cloud')) { box.innerHTML = '<div class="cloud"></div>'; c = box.firstElementChild }
  const have = {}; [...c.children].forEach(b => have[b.dataset.w] = b); const fresh = !c.children.length;
  it.forEach((i, k) => { const p = pos?.[k]; if (!p) return; let b = have[i.key]; delete have[i.key]; if (!b) { b = document.createElement('button'); b.type = 'button'; b.dataset.w = i.key; b.style.color = hue(i.key); if (!fresh) b.className = 'new'; c.append(b) } b.textContent = i.label; b.setAttribute('aria-label', `${i.label} ${i.c}명`); b.title = `${i.c}명`; b.style.fontSize = p.f + 'px'; b.style.left = p.x + 'px'; b.style.top = p.y + 'px' });
  Object.values(have).forEach(b => b.remove());
}

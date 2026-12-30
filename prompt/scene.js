/* 콕 집어 말해 줘!: 주문대로 바뀌는 연습용 그림
   draw({who, look, act, place, style}) → 그림 주소(Promise). 진짜 AI가 아니라 코드로 그려요. */
export const SLOTS = [
  { key: 'who', name: '무엇을', opts: [['dog', '강아지'], ['cat', '고양이'], ['rabbit', '토끼']] },
  { key: 'look', name: '생김새', opts: [['brown', '갈색'], ['white', '하얀색'], ['black', '까만색'], ['yellow', '노란색']] },
  { key: 'act', name: '행동', opts: [['run', '빨간 공을 물고 뛰는'], ['sit', '얌전히 앉아 있는'], ['sleep', '새근새근 잠자는'], ['jump', '두 팔 벌려 점프하는']] },
  { key: 'place', name: '장소', opts: [['park', '벚꽃 핀 공원에서'], ['beach', '여름 바닷가에서'], ['snow', '눈 오는 마을에서'], ['space', '깜깜한 우주에서']] },
  { key: 'style', name: '그림체', opts: [['water', '수채화'], ['toon', '굵은 선 만화'], ['pixel', '픽셀 그림'], ['paper', '색종이 그림']] },
];
const FUR = {
  brown: ['#b9763f', '#7d4a24', '#f6dfc0'], white: ['#fbf8f2', '#dccfbf', '#ffffff'],
  black: ['#47434d', '#2b2830', '#8d8794'], yellow: ['#f6c444', '#d99423', '#fff1c4'],
};
const INK = '#2a211d', EDGE = { brown: '#6b3d1c', white: '#a8957f', black: '#1d1a21', yellow: '#b87413' };

function animal(who, look, act, s) {
  const [main, dark, light] = FUR[look], pink = '#f59aa4', line = look === 'black' ? '#17151a' : INK;
  const p = (d, f, x = '') => `<path d="${d}" fill="${f}" ${s} ${x}/>`, e = (x, y, a, b, f, t = '') => `<ellipse cx="${x}" cy="${y}" rx="${a}" ry="${b}" fill="${f}" ${s} ${t}/>`;
  const thin = (d, w = 4, c = line) => `<path d="${d}" fill="none" stroke="${c}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/>`;
  const dot = (x, y, a, b, f) => `<ellipse cx="${x}" cy="${y}" rx="${a}" ry="${b}" fill="${f}"/>`;
  const limb = (d, w = 30, tip = null) => { // 통통한 다리: 굵은 선 두 겹
    const edge = s.match(/stroke="(#\w+)" stroke-width="(\d+)"/), o = edge ? `<path d="${d}" fill="none" stroke="${edge[1]}" stroke-width="${w + 2 * edge[2] - 2}" stroke-linecap="round"/>` : '';
    return o + `<path d="${d}" fill="none" stroke="${main}" stroke-width="${w}" stroke-linecap="round"/>` + (tip ? dot(tip[0], tip[1], w / 2 - 1, w / 2 - 3, light) : '');
  };
  const tail = (x, y, r = 0) => `<g transform="translate(${x} ${y}) rotate(${r})">` + (who === 'rabbit' ? e(0, 0, 21, 20, light) : who === 'cat' ? limb('M0 0C-34 -6-44 -40-28 -66', 17) : p('M8 14C-30 12-52 -14-46 -46-24 -44 4 -28 14 -6Z', dark)) + '</g>';

  /* 머리 (가운데 0,0) */
  const ears = who === 'dog'
    ? [`${p('M-48 -44C-86 -62-106 -22-98 22-94 52-66 50-58 24-54 4-52 -14-40 -34Z', dark)}`, `${p('M48 -44C86 -62 106 -22 98 22 94 52 66 50 58 24 54 4 52 -14 40 -34Z', dark)}`]
    : who === 'cat'
      ? [p('M-66 -28C-74 -66-70 -92-62 -96-48 -92-28 -74-18 -60Z', main) + `<path d="M-56 -44C-60 -64-58 -76-55 -78-46 -74-38 -66-32 -58Z" fill="${pink}"/>`, p('M66 -28C74 -66 70 -92 62 -96 48 -92 28 -74 18 -60Z', main) + `<path d="M56 -44C60 -64 58 -76 55 -78 46 -74 38 -66 32 -58Z" fill="${pink}"/>`]
      : [p('M-46 -44C-70 -96-66 -146-44 -148-22 -148-10 -102-10 -54Z', main) + `<path d="M-37 -58C-50 -98-50 -128-42 -130-30 -128-22 -96-21 -60Z" fill="${pink}"/>`, p('M46 -44C70 -96 66 -146 44 -148 22 -148 10 -102 10 -54Z', main) + `<path d="M37 -58C50 -98 50 -128 42 -130 30 -128 22 -96 21 -60Z" fill="${pink}"/>`];
  const eyes = act === 'sleep' ? thin('M-42 2q12 11 24 0M18 2q12 11 24 0', 5)
    : act === 'jump' ? thin('M-42 4q12 -15 24 0M18 4q12 -15 24 0', 6)
      : dot(-31, -1, 9.5, 12, '#1d1719') + dot(31, -1, 9.5, 12, '#1d1719') + dot(-28, -6, 3.6, 4.2, '#fff') + dot(34, -6, 3.6, 4.2, '#fff');
  const nose = who === 'dog' ? dot(0, 17, 12, 8.500, '#241c1f') : `<path d="M-8 13H8L0 22Z" fill="${who === 'cat' ? '#e8707e' : '#e8707e'}" stroke="#e8707e" stroke-width="4" stroke-linejoin="round"/>`;
  const mouth = act === 'run' ? `<circle cx="0" cy="45" r="21" fill="#e5342b" ${s}/><path d="M-11 38q4 -9 13 -9" fill="none" stroke="#ff9a8f" stroke-width="5" stroke-linecap="round"/>`
    : act === 'jump' ? `<path d="M-17 29H17C16 50 -16 50 -17 29Z" fill="#8c2430" stroke="${line}" stroke-width="3.500" stroke-linejoin="round"/><path d="M-9 41C-4 34 5 34 9 41 5 46 -5 46 -9 41Z" fill="#f47b86"/>`
      : thin('M0 24V29M-15 29q7 10 15 0q8 10 15 0', 4);
  const whisk = who === 'cat' ? thin('M-52 20l-28 -5M-52 29l-27 5M52 20l28 -5M52 29l27 5', 3, look === 'black' ? '#c9c4cf' : line) : '';
  const head = (x, y, r = 0, k = 1) => `<g transform="translate(${x} ${y}) rotate(${r}) scale(${k})">` + (who === 'dog' ? '' : ears.join('')) +
    p('M0 -68C48 -68 76 -38 74 4 72 44 40 62 0 62-40 62-72 44-74 4-76 -38-48 -68 0 -68Z', main) + (who === 'dog' ? ears.join('') : '') +
    dot(0, 28, 36, 27, light) + dot(-50, 24, 12, 8, 'rgba(245,120,130,.55)') + dot(50, 24, 12, 8, 'rgba(245,120,130,.55)') + eyes + nose + mouth + whisk + '</g>';
  const shade = (y, w) => `<ellipse cx="200" cy="${y}" rx="${w}" ry="11" fill="rgba(30,25,50,.22)"/>`;

  if (act === 'run') return shade(352, 112) + tail(98, 208, 4) + limb('M118 252C96 276 78 286 56 290', 29, [54, 290]) + limb('M232 256C256 280 276 288 300 286', 29, [303, 286]) +
    `<g transform="rotate(-9 172 232)">${e(172, 232, 92, 54, main)}${dot(178, 256, 62, 25, light)}</g>` + limb('M140 266C124 292 106 306 84 314', 30, [82, 314]) + limb('M208 270C230 298 248 310 272 312', 30, [275, 312]) + head(258, 186, 6);
  if (act === 'sit') return shade(354, 100) + tail(who === 'rabbit' ? 128 : 134, 322, who === 'cat' ? -30 : -14) + p('M200 208C248 208 278 262 276 310 275 342 250 350 200 350 150 350 125 342 124 310 122 262 152 208 200 208Z', main) +
    dot(200, 286, 40, 50, light) + limb('M178 290V336', 30, [178, 341]) + limb('M222 290V336', 30, [222, 341]) + e(138, 340, 28, 14, main) + e(262, 340, 28, 14, main) + head(200, 178);
  if (act === 'sleep') return shade(352, 136) + p('M96 318C92 250 146 214 214 216 286 218 326 262 324 312 323 342 302 350 262 350H132C108 350 97 340 96 318Z', main) + dot(232, 328, 62, 17, light) +
    (who === 'rabbit' ? e(326, 312, 21, 20, light) : limb('M314 330C340 344 270 356 226 344', who === 'cat' ? 18 : 24)) + head(148, 290, -7, .93) + limb('M116 344H150', 22) +
    thin('M232 188h20l-20 22h20M268 148h26l-26 28h26', 6, '#5a6fd6');
  return shade(360, 74) + tail(144, 268, -10) + limb('M168 292C158 314 146 322 130 324', 30, [128, 324]) + limb('M232 292C242 314 254 322 270 324', 30, [272, 324]) + limb('M156 226C130 218 112 200 96 176', 28, [95, 174]) + limb('M244 226C270 218 288 200 304 176', 28, [305, 174]) +
    p('M200 190C242 190 258 226 256 262 254 296 236 312 200 312 164 312 146 296 144 262 142 226 158 190 200 190Z', main) + dot(200, 264, 36, 38, light) + head(200, 152);
}

function place(id, s) {
  const r = (x, y, w, h, f) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${f}"/>`, c = (x, y, a, f, o = s) => `<circle cx="${x}" cy="${y}" r="${a}" fill="${f}" ${o}/>`, p = (d, f, o = s) => `<path d="${d}" fill="${f}" ${o}/>`;
  if (id === 'park') {
    const puff = (x, y) => `<g>${p(`M${x - 13} 300C${x - 4} 240 ${x - 6} 190 ${x - 10} 140H${x + 12}C${x + 8} 190 ${x + 8} 240 ${x + 18} 300Z`, '#8a5a3c')}${c(x - 44, y + 26, 42, '#f9a9c4')}${c(x + 44, y + 28, 42, '#f7a0be')}${c(x, y, 56, '#fdbcd2')}${c(x - 18, y - 10, 9, '#ffe6ee', '')}${c(x + 26, y + 14, 8, '#ffe6ee', '')}${c(x - 42, y + 32, 7, '#ffe6ee', '')}</g>`;
    return r(0, 0, 400, 400, '#cdeafc') + p('M-10 282C70 246 140 262 210 270 290 278 340 250 410 268V410H-10Z', '#b8dc8a') + puff(56, 96) + puff(352, 88) + p('M-10 326C90 300 300 300 410 326V410H-10Z', '#8fc563') +
      [[150, 60, 20], [206, 34, -30], [252, 92, 60], [176, 128, 0], [30, 226, 30], [376, 226, -20], [120, 376, 10], [330, 372, 40], [44, 356, 70], [226, 382, -20]].map(([x, y, a]) => `<path d="M0 -8C8 -6 8 6 0 9-8 6-8 -6 0 -8Z" transform="translate(${x} ${y}) rotate(${a})" fill="#ff8fb3"/>`).join('');
  }
  if (id === 'beach') return r(0, 0, 400, 400, '#a9e3fb') + c(332, 66, 36, '#ffd23f') + p('M34 74C34 54 62 48 72 62 84 46 112 54 110 74Z', '#fff') + r(0, 176, 400, 110, '#2f9fd8') +
    p('M-10 262C40 244 80 276 130 262 190 246 240 278 290 260 340 246 370 268 410 258V300H-10Z', '#eafaff') + p('M-10 282C60 266 100 292 160 280 230 268 290 296 410 276V410H-10Z', '#f7dc9c') +
    `<g transform="rotate(10 66 200)">${r(62, 130, 8, 190, '#a8794f')}${p('M-20 156C-6 98 138 98 152 156Z', '#ef4a3d')}${p('M32 156C38 104 94 104 100 156Z', '#fff')}</g>` + `<g transform="translate(340 348)">${p('M0 -22L7 -7 23 -6 11 5 15 21 0 12-15 21-11 5-23 -6-7 -7Z', '#f58a3c')}</g>` + c(70, 372, 5, '#dcb56a', '') + c(280, 384, 5, '#dcb56a', '') + c(180, 376, 4, '#dcb56a', '');
  if (id === 'snow') {
    const house = (x, y, k, w) => `<g transform="translate(${x} ${y}) scale(${k})">${p('M0 0H96V84H0Z', w)}${r(16, 26, 26, 28, '#ffd766')}${r(58, 34, 22, 50, '#7a4b33')}${p('M-16 6L48 -54 112 6C98 18 92 4 78 12 64 20 58 4 44 12 30 18 22 4 8 12-4 16-14 14-16 6Z', '#fff')}</g>`;
    return r(0, 0, 400, 400, '#7f9fd6') + p('M-10 236C60 180 120 200 180 230 250 184 330 176 410 232V410H-10Z', '#b9cdf0') + house(20, 196, .95, '#d9694f') + house(288, 190, .95, '#4f7fb0') + p('M-10 292C90 262 290 270 410 288V410H-10Z', '#f4f8ff') +
      [[40, 40], [104, 92], [170, 30], [236, 66], [300, 28], [360, 84], [66, 140], [204, 120], [328, 136], [270, 150], [140, 160], [22, 100], [384, 168]].map(([x, y], i) => c(x, y, i % 3 ? 6 : 9, '#fff', '')).join('');
  }
  return r(0, 0, 400, 400, '#1c1b4b') + [[30, 40], [92, 104], [150, 28], [214, 70], [276, 26], [372, 36], [40, 172], [366, 178], [128, 146], [18, 246], [384, 252], [250, 118]].map(([x, y], i) => c(x, y, i % 3 ? 3 : 5, '#fff6c9', '')).join('') +
    `<g transform="rotate(-16 326 100)">${c(326, 100, 38, '#f08a5d')}<path d="M294 86h64M291 108h70" stroke="#ffc07a" stroke-width="7"/><path d="M280 102C262 122 300 128 340 116 380 104 396 82 368 86" fill="none" stroke="#ffe08a" stroke-width="8" stroke-linecap="round"/></g>` + c(68, 88, 24, '#6fd3e0') +
    p('M-10 312C80 278 320 278 410 312V410H-10Z', '#a7a3c7') + [[56, 340, 24], [350, 352, 28], [120, 384, 18], [262, 388, 15]].map(([x, y, a]) => `<ellipse cx="${x}" cy="${y}" rx="${a}" ry="${a * .4}" fill="#7f7aa8"/>`).join('');
}

/* 그림체 */
const WASH = '<filter id="p" x="-5%" y="-5%" width="110%" height="110%" color-interpolation-filters="sRGB"><feTurbulence type="fractalNoise" baseFrequency=".022" numOctaves="2" seed="4" result="n"/><feDisplacementMap in="SourceGraphic" in2="n" scale="6" xChannelSelector="R" yChannelSelector="G" result="b"/><feTurbulence type="fractalNoise" baseFrequency=".016" numOctaves="3" seed="21"/><feColorMatrix values="0 0 0 0 1  0 0 0 0 .97  0 0 0 0 .9  1.1 0 0 0 -.38" result="m"/><feComposite in="m" in2="b" operator="in" result="mm"/><feMerge><feMergeNode in="b"/><feMergeNode in="mm"/></feMerge></filter>';
function svg(o) {
  const { who, look, act, place: at, style } = o;
  const line = { toon: `stroke="${INK}" stroke-width="7" stroke-linejoin="round"`, water: 'stroke="rgba(70,40,40,.22)" stroke-width="3"', paper: 'filter="url(#cut)"', pixel: `stroke="${EDGE[look]}" stroke-width="8" stroke-linejoin="round"` }[style];
  const back = style === 'toon' ? `stroke="${INK}" stroke-width="5" stroke-linejoin="round"` : style === 'pixel' ? '' : line;
  const defs = style === 'water' ? `<filter id="w" x="-5%" y="-5%" width="110%" height="110%" color-interpolation-filters="sRGB"><feTurbulence type="fractalNoise" baseFrequency=".022" numOctaves="3" seed="4" result="n"/><feDisplacementMap in="SourceGraphic" in2="n" scale="9" xChannelSelector="R" yChannelSelector="G" result="d"/><feGaussianBlur in="d" stdDeviation=".7" result="b"/><feTurbulence type="fractalNoise" baseFrequency=".014" numOctaves="4" seed="9"/><feColorMatrix values="0 0 0 0 1  0 0 0 0 .99  0 0 0 0 .95  1.900 0 0 0 -.66" result="m"/><feComposite in="m" in2="b" operator="in" result="mm"/><feMerge><feMergeNode in="b"/><feMergeNode in="mm"/></feMerge></filter>${WASH}<filter id="g"><feTurbulence type="fractalNoise" baseFrequency=".5" numOctaves="2"/><feColorMatrix values="0 0 0 0 .4  0 0 0 0 .3  0 0 0 0 .2  0 0 0 .55 -.2"/></filter>`
    : style === 'paper' ? '<filter id="cut" x="-15%" y="-15%" width="130%" height="135%"><feTurbulence type="fractalNoise" baseFrequency=".06" numOctaves="1" seed="2" result="n"/><feDisplacementMap in="SourceGraphic" in2="n" scale="5" result="d"/><feDropShadow in="d" dx="2" dy="5" stdDeviation="2.500" flood-color="#1a1030" flood-opacity=".38"/></filter><filter id="g"><feTurbulence type="fractalNoise" baseFrequency=".8" numOctaves="2"/><feColorMatrix values="0 0 0 0 1  0 0 0 0 1  0 0 0 0 1  0 0 0 .7 -.22"/></filter>' : '';
  const scene = place(at, back), pet = animal(who, look, act, line);
  const body = style === 'water' ? `<rect width="400" height="400" fill="#fffaf0"/><g filter="url(#w)" opacity=".86">${scene}</g><g filter="url(#p)">${pet}</g><rect width="400" height="400" filter="url(#g)" opacity=".5"/>`
    : scene + pet + (style === 'paper' ? '<rect width="400" height="400" filter="url(#g)" opacity=".35"/>' : '');
  return `<svg xmlns="http://www.w3.org/2000/svg" width="400" height="400" viewBox="0 0 400 400"><defs>${defs}</defs>${body}</svg>`;
}
const uri = t => 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(t), made = new Map();
const load = src => new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = no; i.src = src; });
export async function draw(o) {
  const id = SLOTS.map(s => o[s.key]).join();
  if (made.has(id)) return made.get(id);
  let src = uri(svg(o));
  if (o.style === 'pixel') { // 작게 그렸다가 네모 칸 그대로 키워요
    const img = await load(src), n = 50, a = Object.assign(document.createElement('canvas'), { width: n, height: n }), x = a.getContext('2d');
    x.imageSmoothingQuality = 'high'; x.drawImage(img, 0, 0, n, n);
    const d = x.getImageData(0, 0, n, n); for (let i = 0; i < d.data.length; i++) if (i % 4 < 3) d.data[i] = Math.round(d.data[i] / 28) * 28; x.putImageData(d, 0, 0);
    const b = Object.assign(document.createElement('canvas'), { width: 400, height: 400 }), y = b.getContext('2d'); y.imageSmoothingEnabled = false; y.drawImage(a, 0, 0, 400, 400); src = b.toDataURL();
  }
  made.set(id, src); return src;
}

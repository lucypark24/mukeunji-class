/* 묵은지의 손 그림. 0 가위, 1 바위, 2 보 */
const INK = '#2b1a17', SKIN = '#ffe0cb', SLEEVE = '#f3e3bd';
// 손가락 하나: 굵은 선 두 겹(테두리 + 살색)
const finger = (x1, y1, x2, y2, w = 34) => [w, `M${x1} ${y1}L${x2} ${y2}`];
const draw = (fingers, palm, lines) => `<svg viewBox="0 0 220 270" aria-hidden="true"><g stroke-linecap="round" stroke-linejoin="round" fill="none">
<g stroke="#fff" fill="#fff">${fingers.map(([w, d]) => `<path d="${d}" stroke-width="${w + 26}"/>`).join('')}<path d="${palm}" stroke-width="26"/><path d="M72 214h76l8 46H64z" stroke-width="26"/></g>
<path d="M78 200h64v30H78z" fill="${SKIN}" stroke="${INK}" stroke-width="9"/>
${fingers.map(([w, d]) => `<path d="${d}" stroke="${INK}" stroke-width="${w + 9}"/>`).join('')}
<path d="${palm}" fill="${SKIN}" stroke="${INK}" stroke-width="9"/>
${fingers.map(([w, d]) => `<path d="${d}" stroke="${SKIN}" stroke-width="${w - 9}"/>`).join('')}
${lines.map(d => `<path d="${d}" stroke="${INK}" stroke-width="7"/>`).join('')}
<path d="M70 222h80l8 40H62z" fill="${SLEEVE}" stroke="${INK}" stroke-width="9"/></g></svg>`;
const PALM = 'M66 128Q64 112 80 112H146Q160 112 160 128V172Q158 206 128 208H96Q68 206 66 172Z';
const HANDS = [
  draw([finger(88, 130, 62, 38), finger(120, 130, 140, 34)], PALM, ['M120 150Q122 128 138 128Q156 130 154 150', 'M78 176Q104 150 130 160Q140 168 128 178L104 190']),
  draw([finger(80, 118, 80, 104, 32), finger(105, 116, 105, 98, 32), finger(130, 116, 130, 98, 32), finger(153, 120, 153, 106, 30)], 'M64 120Q64 108 78 108H154Q168 108 168 122V168Q166 206 132 208H98Q66 206 64 168Z', ['M92 112V136', 'M118 110V136', 'M142 112V136', 'M66 150Q100 138 128 148Q142 158 128 170L98 178']),
  draw([finger(80, 130, 62, 52, 30), finger(102, 126, 96, 32, 31), finger(126, 126, 132, 34, 31), finger(147, 132, 164, 58, 29), finger(82, 176, 32, 132, 32)], PALM, ['M88 176Q104 164 108 146']),
];
export const hand = i => HANDS[i];

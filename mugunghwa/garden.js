/* 무궁화가 핀 한옥 마당. 술래 나무는 TREE_Z에 있어요 */
import * as T from '../ski/vendor/three.min.js';
import { at, paint, join, box, cyl, rng, roof } from '../snow/yard.js';

export const TREE_Z = -14.6;
const WOOD = '#6b4636', TILE = '#3f4a63', WALL = '#fbf1e1';
const ico = new T.IcosahedronGeometry(1, 2);

/* 무궁화 한 송이: 캔버스에 그려요 */
function bloom(petal, edge) {
  const c = document.createElement('canvas'); c.width = c.height = 128; const x = c.getContext('2d'); x.translate(64, 64);
  for (let i = 0; i < 5; i++) {
    x.save(); x.rotate(i * Math.PI * 0.4); const g = x.createRadialGradient(0, 0, 6, 0, 0, 62); g.addColorStop(0, '#b3123f'); g.addColorStop(0.3, '#d8326a'); g.addColorStop(0.48, petal); g.addColorStop(1, edge);
    x.fillStyle = g; x.beginPath(); x.moveTo(0, 0); x.bezierCurveTo(-46, -22, -36, -64, -8, -60); x.quadraticCurveTo(0, -55, 8, -60); x.bezierCurveTo(36, -64, 46, -22, 0, 0); x.fill();
    x.strokeStyle = 'rgba(160,30,90,.28)'; x.lineWidth = 2; x.beginPath(); x.moveTo(0, -12); x.lineTo(-12, -46); x.moveTo(0, -12); x.lineTo(0, -48); x.moveTo(0, -12); x.lineTo(12, -46); x.stroke(); x.restore();
  }
  x.fillStyle = '#ffe27a'; for (const [a, b, r] of [[0, 0, 8], [6, -7, 5], [-5, -8, 5], [2, -14, 5]]) { x.beginPath(); x.arc(a, b, r, 0, 7); x.fill(); }
  const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 4; return t;
}
function house(w, d) { // 눈 없는 한옥
  const g = [paint(box(w + 1, 0.55, d + 1), '#b9b2a6', at(0, 0.27, 0)), paint(box(w, 2.5, d), WALL, at(0, 1.8, 0)), paint(box(w + 0.1, 0.2, d + 0.1), WOOD, at(0, 3, 0)), paint(box(w + 0.1, 0.2, d + 0.1), WOOD, at(0, 0.65, 0))], n = Math.round(w / 1.7);
  for (let i = 0; i <= n; i++) g.push(paint(box(0.2, 2.6, 0.2), WOOD, at(-w / 2 + i * w / n, 1.8, d / 2)));
  for (let i = 0; i < n; i++) {
    const x = -w / 2 + (i + 0.5) * w / n; g.push(paint(box(w / n * 0.66, 1.6, 0.08), '#fffaf0', at(x, 1.75, d / 2 + 0.02)));
    for (let k = -1; k <= 1; k++) g.push(paint(box(0.045, 1.6, 0.05), WOOD, at(x + k * w / n * 0.17, 1.75, d / 2 + 0.08))); for (const y of [1.3, 1.75, 2.2]) g.push(paint(box(w / n * 0.66, 0.045, 0.05), WOOD, at(x, y, d / 2 + 0.08)));
  }
  g.push(roof(w + 3, d + 3, 1.9, 2.95, TILE, 0.75, 0.3), paint(box((w + 2.8) * 0.7, 0.36, 0.42), '#e9e2d6', at(0, 5.1, 0))); return join(g);
}

export class Garden {
  constructor(scene) {
    const r = rng(11); scene.fog = new T.Fog('#dff0ea', 30, 110);
    const sky = new T.SphereGeometry(140, 24, 20), p = sky.attributes.position, c = new Float32Array(p.count * 3), top = new T.Color('#5fb7d9'), low = new T.Color('#f4f3dc'), k = new T.Color();
    for (let i = 0; i < p.count; i++) k.copy(low).lerp(top, Math.min(1, Math.max(0, p.getY(i) / 140 / 0.45))).toArray(c, i * 3);
    sky.setAttribute('color', new T.BufferAttribute(c, 3)); const sm = new T.Mesh(sky, new T.MeshBasicMaterial({ vertexColors: true, side: T.BackSide, fog: false, depthWrite: false })); sm.renderOrder = -3; scene.add(sm);

    const solid = new T.MeshLambertMaterial({ vertexColors: true, flatShading: true });
    const add = (g, x = 0, y = 0, z = 0, ry = 0, s = 1) => { const o = new T.Mesh(g, solid); o.position.set(x, y, z); o.rotation.y = ry; o.scale.setScalar(s); o.castShadow = o.receiveShadow = true; scene.add(o); return o; };
    // 먼 산
    const hills = []; for (let i = 0; i < 9; i++) hills.push(paint(new T.IcosahedronGeometry(1, 2), i % 2 ? '#8fc3a6' : '#a9d3b4', at(-76 + i * 19 + r() * 6, -2, -78 - r() * 10, 18 + r() * 9, 13 + r() * 9, 9)));
    const hm = new T.Mesh(join(hills), new T.MeshLambertMaterial({ vertexColors: true, fog: false })); hm.renderOrder = -2; scene.add(hm);
    // 풀밭과 흙길
    const grass = new T.Mesh(new T.PlaneGeometry(190, 150), new T.MeshLambertMaterial({ color: '#9ccb78' })); grass.rotation.x = -Math.PI / 2; grass.position.z = -40; grass.receiveShadow = true; scene.add(grass);
    const sh = new T.Shape(), E = 60; for (let i = 0; i <= E; i++) { const a = i / E * Math.PI * 2, w = 1 + Math.sin(a * 7) * 0.012 + Math.sin(a * 11) * 0.01; sh[i ? 'lineTo' : 'moveTo'](Math.cos(a) * 7.2 * w * (1 - 0.12 * Math.sin(a)), Math.sin(a) * 14.5 * w); }
    const dirt = new T.Mesh(new T.ExtrudeGeometry(sh, { depth: 0.01, bevelEnabled: false }), new T.MeshLambertMaterial({ color: '#efd9ae' })); dirt.rotation.x = -Math.PI / 2; dirt.position.set(0, 0.015, -6); dirt.receiveShadow = true; scene.add(dirt);
    // 출발선
    const line = new T.Mesh(new T.PlaneGeometry(9, 0.16), new T.MeshLambertMaterial({ color: '#fffdf4' })); line.rotation.x = -Math.PI / 2; line.position.set(0, 0.03, -0.55); line.receiveShadow = true; scene.add(line);
    // 한옥과 돌담
    add(house(13, 4.5), 0, 0, -27); const sm2 = house(6.8, 3.6); add(sm2, -15, 0, -19, 0.7); add(sm2, 15, 0, -19, -0.7);
    const wall = [paint(box(9, 1.1, 0.5), '#d9cdb8', at(0, 0.55, 0)), paint(box(9.2, 0.16, 0.9), TILE, at(0, 1.18, 0)), paint(box(9.1, 0.2, 0.35), TILE, at(0, 1.33, 0))]; for (let i = 0; i < 26; i++) wall.push(paint(box(0.5 + r() * 0.3, 0.26, 0.1), i % 3 ? '#b7a98f' : '#c9bda5', at(-4.1 + (i % 13) * 0.68, 0.3 + (i > 12 ? 0.42 : 0), 0.24)));
    const wg = join(wall); add(wg, -10.2, 0, -7.5, Math.PI / 2 - 0.12); add(wg, 10.2, 0, -7.5, -Math.PI / 2 + 0.12);

    // 무궁화: 줄기 + 잎 뭉치 + 꽃송이
    const spots = [[], []], v = new T.Vector3(), n = new T.Vector3(), q = new T.Quaternion(), Z = new T.Vector3(0, 0, 1);
    const puff = (list, g, x, y, z, s, flat, color, flowers, size) => { // 잎 뭉치 하나와 겉에 핀 꽃
      g.push(paint(ico, color, at(x, y, z, s, s * flat, s)));
      for (let i = 0; i < flowers; i++) { const a = r() * 6.28, u = r() * 1.25 - 0.35; n.set(Math.cos(a) * Math.sqrt(1 - u * u), u, Math.sin(a) * Math.sqrt(1 - u * u)); if (n.z < -0.25) n.z *= -1; v.set(x + n.x * s * 1.01, y + n.y * s * flat * 1.01, z + n.z * s * 1.01); q.setFromUnitVectors(Z, n); const e = size * (0.8 + r() * 0.45); spots[r() < 0.72 ? 0 : 1].push(new T.Matrix4().compose(v, q, new T.Vector3(e, e, e))); }
    };
    const big = [paint(cyl(0.5, 3.4, 9, 0.34), WOOD, at(0, 1.7, 0)), paint(cyl(0.2, 1.7, 7, 0.12), WOOD, at(-0.75, 3.1, 0, 1, 1, 1, 0, 0, 0.8)), paint(cyl(0.2, 1.7, 7, 0.12), WOOD, at(0.75, 3.1, 0, 1, 1, 1, 0, 0, -0.8))];
    for (let i = 0; i < 5; i++) big.push(paint(ico, WOOD, at(Math.cos(i * 1.26) * 0.48, 0.05, Math.sin(i * 1.26) * 0.48, 0.3, 0.2, 0.3)));
    const tx = 0, tz = TREE_Z - 0.55; for (const g of big) g.translate(tx, 0, tz);
    [[0, 5.5, 0, 1.75, '#4f9a55'], [-1.75, 4.35, 0.1, 1.4, '#458c4e'], [1.75, 4.35, 0.1, 1.4, '#458c4e'], [-0.9, 5.1, 0.75, 1.25, '#5aa75e'], [0.95, 5.0, 0.7, 1.25, '#5aa75e'], [0, 4.25, 0.5, 1.15, '#4f9a55']].forEach(([x, y, z, s, col]) => puff(0, big, tx + x, y, tz + z, s, 0.82, col, 17, 0.74));
    add(join(big));
    const hedge = []; for (const s of [-1, 1]) for (let i = 0; i < 8; i++) { const z = 2.4 - i * 2.15, x = s * (7 + Math.sin(i * 1.7) * 0.35); puff(0, hedge, x, 0.62, z, 0.85 + r() * 0.3, 0.95, i % 2 ? '#5aa75e' : '#4a9152', 9, 0.52); }
    add(join(hedge));
    const fg = new T.PlaneGeometry(1, 1);
    [bloom('#f7a6cf', '#fbd0e6'), bloom('#fff4f8', '#ffffff')].forEach((map, i) => { const m = new T.InstancedMesh(fg, new T.MeshLambertMaterial({ map, alphaTest: 0.5, side: T.DoubleSide, emissive: '#5a3040' }), spots[i].length); spots[i].forEach((mt, j) => m.setMatrixAt(j, mt)); m.frustumCulled = false; scene.add(m); });

    // 빛
    scene.add(new T.HemisphereLight('#ffffff', '#cfe0a8', 2.2));
    const sun = this.sun = new T.DirectionalLight('#fff0cf', 2.1); sun.position.set(-11, 17, 6); sun.target.position.set(0, 0, -7); sun.castShadow = true; sun.shadow.mapSize.set(1536, 1536); sun.shadow.bias = -0.0006; sun.shadow.normalBias = 0.04;
    Object.assign(sun.shadow.camera, { left: -14, right: 14, top: 13, bottom: -13, near: 1, far: 50 }); scene.add(sun, sun.target);
  }
}

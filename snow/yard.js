/* 해 질 녘 눈 내린 한옥 마당 */
import * as T from '../ski/vendor/three.min.js';

export const FOE_Z = -9.5, WALL_Z = -7.7, HALF = 4.1; // 상대 자리, 눈 담 자리, 옆으로 갈 수 있는 거리
const col = new T.Color();
export const at = (x, y, z, sx = 1, sy = sx, sz = sx, rx = 0, ry = 0, rz = 0) => new T.Matrix4().compose(new T.Vector3(x, y, z), new T.Quaternion().setFromEuler(new T.Euler(rx, ry, rz)), new T.Vector3(sx, sy, sz));
export function paint(geo, color, m) {
  const g = (geo.index ? geo.toNonIndexed() : geo).clone(); if (m) g.applyMatrix4(m); g.deleteAttribute('uv'); g.computeVertexNormals();
  col.set(color); const n = g.attributes.position.count, a = new Float32Array(n * 3); for (let i = 0; i < n; i++) col.toArray(a, i * 3);
  g.setAttribute('color', new T.BufferAttribute(a, 3)); return g;
}
export const join = l => T.mergeGeometries(l), box = (x, y, z) => new T.BoxGeometry(x, y, z), cyl = (r, h, n = 10, r2 = r) => new T.CylinderGeometry(r2, r, h, n);
const ico = new T.IcosahedronGeometry(1, 2);
const SNOW = '#f4f6ff', WOOD = '#5b3a30', TILE = '#3d4468', PLASTER = '#e9dcd2';
export function rng(a) { return () => { a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }

/* 처마 끝이 살짝 올라간 기와지붕 */
export function roof(w, d, h, y, color, lift, thick) {
  const N = 18, M = 6, pos = [], pt = (i, j, up) => {
    const u = i / N * 2 - 1, v = j / M, s = Math.abs(u), hw = w / 2 * (0.7 + 0.3 * v);           // 위쪽은 좁고 아래쪽은 넓게
    return [u * hw, y + h * (1 - v) ** 1.35 + lift * s ** 3 * v + up, d / 2 * v];
  };
  const quad = (a, b, c, e) => pos.push(...a, ...b, ...c, ...a, ...c, ...e);
  for (const side of [1, -1]) for (let i = 0; i < N; i++) for (let j = 0; j < M; j++) {
    const f = p => [p[0] * side, p[1], p[2] * side], A = f(pt(i, j, thick)), B = f(pt(i, j + 1, thick)), C = f(pt(i + 1, j + 1, thick)), D = f(pt(i + 1, j, thick)); quad(A, B, C, D);
    if (j === M - 1) { const b2 = f(pt(i, M, 0)), c2 = f(pt(i + 1, M, 0)); quad(B, b2, c2, C); }
    if (i === 0) quad(A, f(pt(0, j, -h * 0.2)), f(pt(0, j + 1, 0)), B);
    if (i === N - 1) quad(D, C, f(pt(N, j + 1, 0)), f(pt(N, j, -h * 0.2)));
  }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); return paint(g, color);
}
function hanok(w, d, glow) {
  const g = [paint(box(w + 1, 0.55, d + 1), '#8b90ad', at(0, 0.27, 0)), paint(box(w, 2.5, d), PLASTER, at(0, 1.8, 0)), paint(box(w + 0.1, 0.2, d + 0.1), WOOD, at(0, 3, 0)), paint(box(w + 0.1, 0.2, d + 0.1), WOOD, at(0, 0.65, 0))];
  const n = Math.round(w / 1.7), lights = [];
  for (let i = 0; i <= n; i++) g.push(paint(box(0.2, 2.6, 0.2), WOOD, at(-w / 2 + i * w / n, 1.8, d / 2)));
  for (let i = 0; i < n; i++) {
    const x = -w / 2 + (i + 0.5) * w / n; lights.push(paint(box(w / n * 0.66, 1.6, 0.08), i % 3 === 1 ? '#ffb95e' : '#ffd48a', at(x, 1.75, d / 2 + 0.02)));
    for (let k = -1; k <= 1; k++) g.push(paint(box(0.045, 1.6, 0.05), WOOD, at(x + k * w / n * 0.17, 1.75, d / 2 + 0.08))); for (const y of [1.3, 1.75, 2.2]) g.push(paint(box(w / n * 0.66, 0.045, 0.05), WOOD, at(x, y, d / 2 + 0.08)));
  }
  g.push(roof(w + 3, d + 3, 1.9, 2.95, TILE, 0.75, 0.16), roof(w + 2.7, d + 2.6, 1.95, 3.1, SNOW, 0.73, 0.2));
  g.push(paint(box((w + 2.6) * 0.7, 0.34, 0.42), SNOW, at(0, 5.22, 0)));
  if (glow) glow.push(...lights); return { solid: join(g), light: join(lights) };
}
function pine() {
  const g = [paint(cyl(0.16, 1, 7), WOOD, at(0, 0.5, 0))];
  [[1.35, 1.5, 1.4], [1.05, 1.35, 2.25], [0.7, 1.2, 3.05]].forEach(([r, h, y], i) => { g.push(paint(new T.ConeGeometry(r, h, 8), ['#22506a', '#2a5f74', '#336d7d'][i], at(0, y, 0, 1, 1, 1, 0, i * 0.4))); g.push(paint(new T.ConeGeometry(r * 0.7, h * 0.66, 8), SNOW, at(0, y + h * 0.2, 0, 1, 1, 1, 0, i * 0.4))); });
  return join(g);
}

export class Yard {
  constructor(scene) {
    this.scene = scene; const r = rng(5);
    scene.fog = new T.Fog('#8d8fc9', 26, 95);
    const sky = new T.SphereGeometry(140, 32, 24), p = sky.attributes.position, c = new Float32Array(p.count * 3);
    const top = new T.Color('#1b2a63'), mid = new T.Color('#6b6fc0'), low = new T.Color('#ffb59a'), k = new T.Color();
    for (let i = 0; i < p.count; i++) { const y = p.getY(i) / 140; (y > 0.17 ? k.copy(mid).lerp(top, Math.min(1, (y - 0.17) / 0.4)) : k.copy(low).lerp(mid, Math.max(0, (y - 0.02) / 0.15))).toArray(c, i * 3); }
    sky.setAttribute('color', new T.BufferAttribute(c, 3)); const sm = new T.Mesh(sky, new T.MeshBasicMaterial({ vertexColors: true, side: T.BackSide, fog: false, depthWrite: false })); sm.renderOrder = -3; scene.add(sm);

    const solid = this.solid = new T.MeshLambertMaterial({ vertexColors: true, flatShading: true }), glow = new T.MeshBasicMaterial({ vertexColors: true, fog: false });
    const add = (g, m = solid, x = 0, y = 0, z = 0, ry = 0, s = 1) => { const o = new T.Mesh(g, m); o.position.set(x, y, z); o.rotation.y = ry; o.scale.setScalar(s); o.castShadow = o.receiveShadow = m === solid; scene.add(o); return o; };
    // 먼 산
    const hills = []; for (let i = 0; i < 9; i++) hills.push(paint(new T.ConeGeometry(17 + r() * 12, 13 + r() * 11, 7, 1), i % 2 ? '#8288c6' : '#9a9bd2', at(-72 + i * 18 + r() * 6, 4, -74 - r() * 12, 1, 1, 1, 0, r() * 3)));
    const hm = new T.Mesh(join(hills), new T.MeshLambertMaterial({ vertexColors: true, flatShading: true, fog: false })); hm.renderOrder = -2; scene.add(hm);
    // 눈밭
    const g = new T.PlaneGeometry(150, 110, 100, 74); g.rotateX(-Math.PI / 2); g.translate(0, 0, -35); const q = g.attributes.position;
    for (let i = 0; i < q.count; i++) { const x = q.getX(i), z = q.getZ(i), e = Math.max(0, Math.abs(x) - 6.5, -12.5 - z, z - 6); q.setY(i, Math.min(1, e * 0.25) * (Math.sin(x * 0.7) * Math.cos(z * 0.6) * 0.22 + 0.12)); }
    g.computeVertexNormals(); const ground = new T.Mesh(g, new T.MeshLambertMaterial({ color: '#e9eeff' })); ground.receiveShadow = true; scene.add(ground);
    // 한옥
    const big = hanok(12, 4.5), small = hanok(6.8, 3.6);
    add(big.solid, solid, 0, 0, -21); add(big.light, glow, 0, 0, -21); add(small.solid, solid, -14.5, 0, -14, 0.75); add(small.light, glow, -14.5, 0, -14, 0.75); add(small.solid, solid, 14.5, 0, -14, -0.75); add(small.light, glow, 14.5, 0, -14, -0.75);
    // 소나무와 담
    const pg = pine(); [[-9.5, -21, 1.25], [9.6, -21.5, 1.35], [-20, -24, 1.7], [20.5, -24, 1.6], [-9.2, -6, 0.95], [9.4, -7, 1], [-17, -4, 1.5], [17, -5, 1.4], [-4.5, -31, 1.6], [6, -32, 1.8]].forEach(([x, z, s], i) => add(pg, solid, x, 0, z, i, s));
    // 석등(불빛)
    const lamp = join([paint(cyl(0.42, 0.25, 8), '#7f86a8', at(0, 0.12, 0)), paint(cyl(0.14, 0.9, 8), '#8d94b5', at(0, 0.65, 0)), paint(cyl(0.36, 0.16, 8), '#7f86a8', at(0, 1.15, 0)), paint(cyl(0.52, 0.2, 8, 0.2), '#7f86a8', at(0, 1.84, 0)), paint(new T.SphereGeometry(0.42, 10, 6, 0, 7, 0, Math.PI / 2), SNOW, at(0, 1.88, 0, 1, 0.5, 1)), ...[0, 1, 2, 3].map(i => paint(box(0.08, 0.52, 0.08), '#7f86a8', at(Math.cos(i * 1.571 + 0.785) * 0.27, 1.48, Math.sin(i * 1.571 + 0.785) * 0.27)))]);
    const fire = paint(box(0.32, 0.46, 0.32), '#ffc765', at(0, 1.47, 0)), halo = this.halo();
    for (const [x, z] of [[-5.7, -12], [5.7, -12], [-6.4, -3], [6.4, -3]]) { add(lamp, solid, x, 0, z); add(fire, glow, x, 0, z); const h = new T.Mesh(new T.PlaneGeometry(3.4, 3.4), halo); h.position.set(x, 1.45, z + 0.4); scene.add(h); const f = new T.Mesh(new T.PlaneGeometry(4.4, 4.4), halo); f.rotation.x = -Math.PI / 2; f.position.set(x, 0.05, z + 0.6); scene.add(f); }
    // 가운데 금 대신 눈덩이 줄
    const lumps = []; for (let i = 0; i < 26; i++) { const s = i % 2 ? 1 : -1; lumps.push(paint(ico, SNOW, at(s * (5.5 + r() * 0.8), 0.05, 2 - i * 0.62, 0.35 + r() * 0.3, 0.2 + r() * 0.2, 0.35 + r() * 0.3))); } add(join(lumps));
    // 상대가 숨는 눈 담
    const wg = [paint(box(2.1, 0.8, 0.5), '#e6ebff', at(0, 0.4, 0))]; for (let j = 0; j < 2; j++) for (let i = 0; i < 4; i++) wg.push(paint(box(0.5, 0.36, 0.6), j ? '#f7f9ff' : '#e9eeff', at(-0.8 + i * 0.53 + (j ? 0.04 : -0.04), 0.2 + j * 0.4, 0.01, 1, 1, 1, 0, (r() - 0.5) * 0.12)));
    for (let i = 0; i < 4; i++) wg.push(paint(ico, '#ffffff', at(-0.78 + i * 0.52, 0.84, 0, 0.3, 0.12, 0.3)));
    const wallGeo = join(wg); this.walls = [-2.3, 2.3].map(x => { const m = add(wallGeo, solid, x, 0, WALL_Z); return { x, m, hp: 3, h: 0.95, shake: 0 }; });
    // 빛
    scene.add(new T.HemisphereLight('#c4d2ff', '#a9aede', 2.35));
    const sun = this.sun = new T.DirectionalLight('#ffd2ae', 1.9); sun.position.set(-13, 15, 9); sun.target.position.set(0, 0, -5); sun.castShadow = true; sun.shadow.mapSize.set(1536, 1536); sun.shadow.bias = -0.0006; sun.shadow.normalBias = 0.04;
    Object.assign(sun.shadow.camera, { left: -15, right: 15, top: 13, bottom: -13, near: 1, far: 50 }); scene.add(sun, sun.target);
  }
  halo() {
    const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d'), g = x.createRadialGradient(32, 32, 2, 32, 32, 32); g.addColorStop(0, 'rgba(255,196,104,.6)'); g.addColorStop(0.4, 'rgba(255,176,90,.2)'); g.addColorStop(1, 'rgba(255,170,90,0)'); x.fillStyle = g; x.fillRect(0, 0, 64, 64);
    const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; return new T.MeshBasicMaterial({ map: t, transparent: true, depthWrite: false });
  }
  resetWalls(on = true) { for (const w of this.walls) { w.hp = on ? 3 : 0; w.shake = 0; } }
  /* 공이 담에 맞았는지: 막히면 그 담을 돌려줘요 */
  block(x, y) { return this.walls.find(w => w.hp > 0 && Math.abs(x - w.x) < 1.15 && y < w.h * (0.55 + 0.15 * w.hp)); }
  hitWall(w) { w.hp--; w.shake = 1; }
  update(dt, time) {
    for (const w of this.walls) { w.shake = Math.max(0, w.shake - dt * 3); const s = w.hp > 0 ? 0.55 + 0.15 * w.hp : 0.001; w.m.scale.y += (s - w.m.scale.y) * (1 - Math.exp(-dt * 14)); w.m.position.x = w.x + Math.sin(time * 60) * 0.05 * w.shake; w.m.visible = w.m.scale.y > 0.03; }
  }
}

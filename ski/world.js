/* 설산 코스: 땅, 나무, 장애물, 별, 리프트, 결승선 */
import * as T from './vendor/three.min.js';

export const LENGTH = 1300, HALF = 7.6;   // 코스 길이(m), 가운데에서 끝까지 너비
const V = 230, BACK = 22;                 // 앞으로 보이는 거리, 뒤로 남겨 두는 거리

/* ---------- 길 모양 ---------- */
export const cx = s => 15 * Math.sin(s / 92) + 7 * Math.sin(s / 47 + 1) - 7 * Math.sin(1);
export const base = s => {
  const flat = s > LENGTH ? LENGTH + 34 * (1 - Math.exp(-(s - LENGTH) / 34)) : s; // 결승선 뒤는 평평해짐
  return -0.24 * flat + 1.5 * Math.sin(flat / 31) + 0.8 * Math.sin(flat / 13.7);
};
export function height(s, u) {
  const d = Math.max(0, Math.abs(u) - 8);
  if (!d) return base(s);
  const n = Math.sin(s * 0.09 + u * 0.3) * Math.cos(u * 0.17 - s * 0.05);
  return base(s) + 0.045 * d ** 1.55 + n * Math.min(1.5, d * 0.16);
}
const yaw = s => -Math.atan(cx(s + 0.5) - cx(s - 0.5));
export const heading = yaw;
export const pitch = s => Math.atan(base(s + 0.5) - base(s - 0.5));

export function rng(seed) { let a = seed >>> 0; return () => { a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }

/* ---------- 코스 짜기: 같은 날에는 모두 같은 코스 ---------- */
export function makeCourse(seed) {
  const r = rng(seed), items = [], add = (type, s, u, o = {}) => items.push({ type, s, u, h: 0, ...o });
  const span = (a, b) => a + (b - a) * r();
  const stars = (s, u, n, du = 0, h) => { for (let i = 0; i < n; i++) add('star', s + i * 3, u + du * i, { h: h ? h(i / (n - 1)) : 0 }); };
  const arc = top => t => top * 4 * t * (1 - t);
  let flag = 0;
  const gate = (s, u) => add('gate', s, u, { red: flag++ % 2 === 0 });
  const rows = {
    gate(s) { const u = span(-4.2, 4.2); stars(s - 10, u, 3); gate(s, u); },
    slalom(s) { const d = r() < 0.5 ? -1 : 1; gate(s - 9, d * 3.4); gate(s + 13, -d * 3.4); },
    trees(s) {
      const lanes = [-5.4, -1.8, 1.8, 5.4], free = Math.floor(r() * 4);
      lanes.forEach((u, i) => { if (i !== free && (Math.abs(i - free) === 1 || r() < 0.6)) add(['tree', 'rock', 'snowman'][Math.floor(r() * 3)], s + span(-2, 2), u + span(-0.4, 0.4)); });
      stars(s - 5, lanes[free], 4);
    },
    log(s) { const u = r() < 0.5 ? -3 : 3; add('log', s, u); stars(s - 6, u, 5, 0, arc(1.7)); add('rock', s, -u * 1.9); },
    arch(s) { const u = r() < 0.5 ? -3 : 3; add('arch', s, u); stars(s - 4, u, 4); add('tree', s, -u * 1.9); },
    ramp(s) { const u = span(-3.5, 3.5); add('ramp', s, u); stars(s + 3, u, 6, 0, t => 1.3 + 2.2 * 4 * t * (1 - t)); },
  };
  // 처음에는 하나씩 천천히 익히기
  stars(42, 0, 3); stars(62, -4, 4); stars(86, 4, 4); gate(112, 0);
  rows.log(140); rows.arch(172);
  const bag = []; let s = 204;
  while (s < LENGTH - 45) {
    if (!bag.length) bag.push(...['gate', 'slalom', 'trees', 'trees', 'log', 'arch', 'ramp', 'trees'].sort(() => r() - 0.5));
    const kind = bag.pop(); rows[kind](s);
    s += 27 + s / LENGTH * 6 + (kind === 'ramp' ? 9 : 0) + (kind === 'slalom' ? 6 : 0);
  }
  stars(LENGTH - 24, 0, 5);
  items.sort((a, b) => a.s - b.s);
  return items;
}

/* ---------- 모양 만들기 ---------- */
const col = new T.Color();
function paint(geo, color, m) {
  let g = geo.index ? geo.toNonIndexed() : geo; g = g.clone(); if (m) g.applyMatrix4(m);
  g.deleteAttribute('uv'); g.computeVertexNormals();
  col.set(color); const n = g.attributes.position.count, a = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) col.toArray(a, i * 3);
  g.setAttribute('color', new T.BufferAttribute(a, 3)); return g;
}
const at = (x, y, z, sx = 1, sy = sx, sz = sx, rx = 0, ry = 0, rz = 0) =>
  new T.Matrix4().compose(new T.Vector3(x, y, z), new T.Quaternion().setFromEuler(new T.Euler(rx, ry, rz)), new T.Vector3(sx, sy, sz));
const join = list => T.mergeGeometries(list);
const cone = (r, h, n = 8) => new T.ConeGeometry(r, h, n), cyl = (r, h, n = 8, r2 = r) => new T.CylinderGeometry(r2, r, h, n), box = (x, y, z) => new T.BoxGeometry(x, y, z);
const SNOW = '#ffffff';

function pineGeo() {
  const g = [paint(cyl(0.2, 0.9, 6), '#6b4a3c', at(0, 0.4, 0))];
  [[1.45, 1.7, 1.4], [1.15, 1.5, 2.35], [0.8, 1.4, 3.25]].forEach(([r, h, y], i) => {
    g.push(paint(cone(r, h, 7), ['#1f5f5c', '#26706a', '#2f8076'][i], at(0, y, 0, 1, 1, 1, 0, i * 0.5, 0)));
    g.push(paint(cone(r * 0.62, h * 0.6, 7), SNOW, at(0, y + h * 0.235, 0, 1, 1, 1, 0, i * 0.5, 0)));
  });
  return join(g);
}
function starGeo() {
  const sh = new T.Shape();
  for (let i = 0; i < 10; i++) { const a = i * Math.PI / 5 + Math.PI / 2, r = i % 2 ? 0.24 : 0.5; sh[i ? 'lineTo' : 'moveTo'](Math.cos(a) * r, Math.sin(a) * r); }
  const g = new T.ExtrudeGeometry(sh, { depth: 0.1, bevelEnabled: true, bevelSize: 0.06, bevelThickness: 0.06, bevelSegments: 1 }); g.translate(0, 0, -0.05); return paint(g, '#ffc21f');
}
const ico = new T.IcosahedronGeometry(1, 1), sph = new T.SphereGeometry(1, 14, 10);
const gateGeo = c => join([-2.3, 2.3].flatMap(x => [
  paint(cyl(0.05, 2, 6), c, at(x, 1, 0)), paint(cyl(0.05, 2, 6), c, at(x * 1.32, 1, 0)), paint(box(0.7, 0.75, 0.04), c, at(x * 1.16, 1.45, 0)), paint(box(0.7, 0.14, 0.05), SNOW, at(x * 1.16, 1.45, 0))]));
function archGeo() { // 숙여서 지나가는 낮은 문
  const g = [-2.7, 2.7].map(x => paint(cyl(0.11, 2.2, 8), '#5a4fb0', at(x, 1.1, 0)));
  for (let i = 0; i < 9; i++) g.push(paint(box(0.6, 0.72, 0.16), i % 2 ? '#fff6e4' : '#7f61c9', at(-2.4 + i * 0.6, 1.72, 0)));
  for (const x of [-1.5, 0, 1.5]) g.push(paint(cone(0.26, 0.4, 3), '#ff6b4a', at(x, 1.72, 0.1, 1, 1, 0.3, Math.PI, 0, 0)));
  return join(g);
}
const GEO = {
  tree: pineGeo().scale(0.8, 0.8, 0.8),
  star: starGeo(),
  gateR: gateGeo('#f0503c'), gateB: gateGeo('#2f6fd6'), gateY: gateGeo('#ffc21f'),
  arch: archGeo(),
  rock: join([paint(ico, '#8793b3', at(0, 0.35, 0, 0.95, 0.75, 0.8)), paint(ico, '#74809f', at(0.65, 0.2, 0.2, 0.5, 0.45, 0.5)), paint(ico, SNOW, at(-0.05, 0.75, 0, 0.72, 0.42, 0.6))]),
  snowman: join([paint(sph, SNOW, at(0, 0.5, 0, 0.62)), paint(sph, SNOW, at(0, 1.3, 0, 0.44)), paint(new T.TorusGeometry(0.34, 0.09, 8, 16), '#f0503c', at(0, 0.98, 0, 1, 1, 1, Math.PI / 2)), paint(cone(0.07, 0.34, 6), '#ff8a3c', at(0, 1.32, 0.52, 1, 1, 1, Math.PI / 2)),
    ...[-0.15, 0.15].map(x => paint(sph, '#2b2740', at(x, 1.44, 0.38, 0.055))), paint(cyl(0.4, 0.05, 12), '#3a3358', at(0, 1.66, 0)), paint(cyl(0.26, 0.36, 12), '#3a3358', at(0, 1.84, 0)),
    ...[-1, 1].map(s => paint(cyl(0.035, 0.8, 5), '#6b4a3c', at(s * 0.8, 0.95, 0, 1, 1, 1, 0, 0, -s * 1.1)))]),
  log: join([paint(cyl(0.34, 5, 10), '#80543f', at(0, 0.34, 0, 1, 1, 1, 0, 0, Math.PI / 2)), paint(cyl(0.35, 0.05, 10), '#e8bf8f', at(-2.5, 0.34, 0, 1, 1, 1, 0, 0, Math.PI / 2)), paint(cyl(0.35, 0.05, 10), '#e8bf8f', at(2.5, 0.34, 0, 1, 1, 1, 0, 0, Math.PI / 2)),
    ...[-1.6, 0.2, 1.7].map((x, i) => paint(sph, SNOW, at(x, 0.62, 0, 0.75 - i * 0.08, 0.13, 0.3)))]),
  ramp: (() => { // 앞쪽(-z)으로 갈수록 높아지는 점프대
    const sh = new T.Shape(); sh.moveTo(0, 0); sh.quadraticCurveTo(2.6, 0.1, 4, 1.2); sh.lineTo(4, 0); sh.lineTo(0, 0);
    const mk = (w, x, c) => paint(new T.ExtrudeGeometry(sh, { depth: w, bevelEnabled: false, curveSegments: 6 }), c, new T.Matrix4().makeRotationY(Math.PI / 2).setPosition(x, 0, 4));
    return join([mk(0.35, -1.7, '#ff6b4a'), mk(2.7, -1.35, '#dcebff'), mk(0.35, 1.35, '#ff6b4a')]);
  })(),
};

const flatMat = new T.MeshLambertMaterial({ vertexColors: true, flatShading: true });
const starMat = new T.MeshLambertMaterial({ vertexColors: true, flatShading: true, emissive: '#8a5200' });

function snowTexture() {
  const c = document.createElement('canvas'); c.width = c.height = 128; const x = c.getContext('2d');
  x.fillStyle = '#fff'; x.fillRect(0, 0, 128, 128);
  for (let i = 0; i < 8; i++) { x.fillStyle = 'rgba(120,150,215,.17)'; x.fillRect(i * 16, 0, 6, 128); x.fillStyle = 'rgba(120,150,215,.09)'; x.fillRect(i * 16 + 6, 0, 3, 128); }
  const t = new T.CanvasTexture(c); t.wrapS = t.wrapT = T.RepeatWrapping; t.colorSpace = T.SRGBColorSpace; t.anisotropy = 8; return t;
}

function bannerTexture(text) {
  const c = document.createElement('canvas'); c.width = 1024; c.height = 128; const x = c.getContext('2d');
  x.fillStyle = '#5a3fb0'; x.fillRect(0, 0, 1024, 128);
  for (let i = 0; i < 32; i++) for (let j = 0; j < 2; j++) if ((i + j) % 2) { x.fillStyle = '#fff'; x.fillRect(i < 8 ? i * 22 : 1024 - (32 - i) * 22, j * 64, i < 8 || i >= 24 ? 22 : 0, 64); }
  x.fillStyle = '#ffd24a'; x.font = '88px "Black Han Sans","Noto Sans KR",sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(text, 512, 70);
  const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; return t;
}

export class World {
  constructor(scene) {
    this.scene = scene;
    const sky = new T.SphereGeometry(400, 24, 16), p = sky.attributes.position, c = new Float32Array(p.count * 3);
    const top = new T.Color('#3f8fdc'), mid = new T.Color('#a9d6f7'), low = new T.Color('#ffe9d6');
    for (let i = 0; i < p.count; i++) { const y = p.getY(i) / 400; (y > 0.16 ? col.copy(mid).lerp(top, Math.min(1, (y - 0.16) / 0.5)) : col.copy(low).lerp(mid, Math.max(0, (y + 0.06) / 0.22))).toArray(c, i * 3); }
    sky.setAttribute('color', new T.BufferAttribute(c, 3));
    this.far = new T.Group(); scene.add(this.far);
    this.far.add(new T.Mesh(sky, new T.MeshBasicMaterial({ vertexColors: true, side: T.BackSide, fog: false, depthWrite: false })));
    this.far.children[0].renderOrder = -2;
    this.mountains();

    this.trackMat = new T.MeshLambertMaterial({ map: snowTexture() });
    this.sideMat = new T.MeshLambertMaterial({ color: '#f3f6ff' });
    this.chunks = [];
    for (let i = 0; i < 8; i++) this.chunks.push(this.newChunk());
    this.trees = new T.InstancedMesh(pineGeo(), flatMat, 330); this.trees.castShadow = true; this.trees.frustumCulled = false; scene.add(this.trees);
    const poleGeo = join([paint(cyl(0.05, 1.3, 6), '#ff7a3c', at(0, 0.65, 0)), paint(cyl(0.056, 0.3, 6), SNOW, at(0, 0.95, 0))]);
    this.poles = new T.InstancedMesh(poleGeo, flatMat, 60); this.poles.frustumCulled = false; scene.add(this.poles);
    this.lift(); this.finish();
    this.live = new Map();
    this.setCourse([]);
  }

  setCourse(items) {
    for (const m of this.live.values()) this.scene.remove(m);
    this.live.clear(); this.items = items; this.cell = null;
    for (const c of this.chunks) c.index = null;
  }

  mountains() {
    const r = rng(11), g = [];
    for (let i = 0; i < 26; i++) {
      const a = i / 26 * Math.PI * 2 + r() * 0.12, d = 290 + r() * 50, h = 62 + r() * 62, w = 62 + r() * 32;
      const m = new T.ConeGeometry(w, h, 6, 5).toNonIndexed(), p = m.attributes.position, n = p.count, c = new Float32Array(n * 3);
      const key = {};
      for (let k = 0; k < n; k++) { // 같은 자리 꼭짓점은 같이 움직이기
        const id = [p.getX(k), p.getY(k), p.getZ(k)].map(v => v.toFixed(1)).join(); const y = p.getY(k) / h + 0.5;
        key[id] = key[id] || [(r() - 0.5) * w * 0.34 * (1 - y * 0.8), (r() - 0.5) * h * 0.1, (r() - 0.5) * w * 0.34 * (1 - y * 0.8)];
        const q = key[id]; p.setXYZ(k, p.getX(k) + q[0], p.getY(k) + q[1], p.getZ(k) + q[2]);
      }
      for (let k = 0; k < n; k += 3) {
        const y = (p.getY(k) + p.getY(k + 1) + p.getY(k + 2)) / 3 / h + 0.5;
        col.set(y > 0.42 + r() * 0.12 ? '#ffffff' : '#8fa9d8'); if (y < 0.3) col.lerp(new T.Color('#cfe0f6'), 0.55);
        for (let j = 0; j < 3; j++) col.toArray(c, (k + j) * 3);
      }
      m.deleteAttribute('uv'); m.setAttribute('color', new T.BufferAttribute(c, 3)); m.computeVertexNormals();
      m.translate(Math.sin(a) * d, h / 2 - 62, -Math.cos(a) * d); g.push(m);
    }
    const mesh = new T.Mesh(join(g), new T.MeshLambertMaterial({ vertexColors: true, flatShading: true, fog: false }));
    mesh.renderOrder = -1; this.far.add(mesh);
  }

  newChunk() {
    const N = 17, US = [8, 10, 12.5, 16, 21, 28, 38, 52, 72, 100];
    const strip = us => {
      const g = new T.BufferGeometry(), n = N * us.length, idx = [];
      for (const k of ['position', 'normal']) g.setAttribute(k, new T.BufferAttribute(new Float32Array(n * 3), 3));
      g.setAttribute('uv', new T.BufferAttribute(new Float32Array(n * 2), 2));
      for (let i = 0; i < N - 1; i++) for (let j = 0; j < us.length - 1; j++) { const a = i * us.length + j, b = a + us.length; idx.push(a, a + 1, b, b, a + 1, b + 1); }
      g.setIndex(idx); g.userData.us = us; return g;
    };
    const group = new T.Group();
    [[-8, -5, -2, 2, 5, 8]].concat([US.map(u => -u).reverse()], [US]).forEach((us, i) => {
      const m = new T.Mesh(strip(us), i ? this.sideMat : this.trackMat); m.receiveShadow = true; m.frustumCulled = false; group.add(m);
    });
    this.scene.add(group); return { group, index: null };
  }
  fillChunk(c, index) {
    c.index = index; const S = index * 40;
    for (const m of c.group.children) {
      const g = m.geometry, us = g.userData.us, p = g.attributes.position, nm = g.attributes.normal, uv = g.attributes.uv; let k = 0;
      for (let i = 0; i < 17; i++) { const s = S + i * 2.5, X = cx(s); for (const u of us) {
        const h = height(s, u), e = 0.6, hs = (height(s + e, u + cx(s) - cx(s + e)) - h) / e, hu = (height(s, u + e) - height(s, u - e)) / (2 * e), l = Math.hypot(hs, hu, 1);
        p.setXYZ(k, X + u, h, -s); nm.setXYZ(k, -hu / l, 1 / l, hs / l); uv.setXY(k, u / 1.6, s / 20); k++;
      } }
      p.needsUpdate = nm.needsUpdate = uv.needsUpdate = true;
    }
  }

  lift() { // 코스 옆 리프트
    this.liftG = new T.Group(); this.scene.add(this.liftG); this.towers = []; this.chairs = [];
    const tower = join([paint(cyl(0.22, 11, 8), '#53618a', at(0, 5, 0)), paint(box(4.4, 0.3, 0.4), '#53618a', at(0, 10.3, 0))]);
    const chair = join([paint(cyl(0.04, 2.2, 5), '#53618a', at(0, -1.1, 0)), paint(box(1.7, 0.12, 0.6), '#ff6b4a', at(0, -2.3, 0)), paint(box(1.7, 0.75, 0.1), '#ff6b4a', at(0, -1.95, 0.3))]);
    for (let i = 0; i < 6; i++) { const m = new T.Mesh(tower, flatMat); m.castShadow = true; this.towers.push(m); this.liftG.add(m); }
    for (let i = 0; i < 16; i++) { const m = new T.Mesh(chair, flatMat); this.chairs.push(m); this.liftG.add(m); }
    const mat = new T.MeshBasicMaterial({ color: '#53618a' }); this.cables = [];
    for (let i = 0; i < 12; i++) { const m = new T.Mesh(box(0.05, 0.05, 1), mat); m.frustumCulled = false; this.cables.push(m); this.liftG.add(m); }
  }
  liftAt(s, side, out) { // 기둥 사이는 곧은 줄
    const D = 48, i = Math.floor(s / D), t = s / D - i, P = k => [cx(k * D) - 16, height(k * D, -16) + 10.3, -k * D], a = P(i), b = P(i + 1);
    return out.set(a[0] + (b[0] - a[0]) * t + side * 2, a[1] + (b[1] - a[1]) * t - Math.sin(t * Math.PI) * 0.7, a[2] + (b[2] - a[2]) * t);
  }

  finish() {
    const g = this.finishG = new T.Group();
    g.add(new T.Mesh(join([-8.4, 8.4].map(x => paint(cyl(0.3, 6.4, 10), '#5a3fb0', at(x, 3.2, 0)))), flatMat));
    this.banner = new T.Mesh(box(17.4, 2.1, 0.3), new T.MeshLambertMaterial({ color: '#fff' })); this.banner.position.y = 5.6; g.add(this.banner);
    const line = []; for (let i = 0; i < 20; i++) for (let j = 0; j < 2; j++) line.push(paint(box(0.8, 0.02, 0.8), (i + j) % 2 ? '#2b2740' : '#ffffff', at(-7.6 + i * 0.8, 0.05, j * 0.8)));
    g.add(new T.Mesh(join(line), flatMat));
    const lodge = join([paint(box(7, 3.4, 5), '#a8674a', at(0, 1.7, 0)), paint(box(4.6, 0.35, 7), SNOW, at(-2.2, 4.3, 0, 1, 1, 1, 0, 0, 0.72)), paint(box(4.6, 0.35, 7), SNOW, at(2.2, 4.3, 0, 1, 1, 1, 0, 0, -0.72)), paint(box(4.8, 2.4, 4.8), '#8f543b', at(0, 3.5, 0, 0.7, 1, 1)),
      ...[-2, 2].map(x => paint(box(1.3, 1.2, 0.1), '#ffd884', at(x, 1.9, 2.55))), paint(box(1.2, 2.1, 0.1), '#5e3626', at(0, 1.05, 2.55)), paint(box(0.7, 2, 0.7), '#74809f', at(2.4, 5.4, -1))]);
    [[-15, 40, 0.4], [14, 48, -0.35], [-1, 72, 0]].forEach(([u, d, ry]) => { const m = new T.Mesh(lodge, flatMat); m.position.set(cx(LENGTH + d) - cx(LENGTH) + u, height(LENGTH + d, u) - base(LENGTH) - 0.3, -d); m.rotation.y = ry; m.castShadow = true; g.add(m); });
    g.position.set(cx(LENGTH), base(LENGTH), -LENGTH); g.traverse(o => { o.castShadow = o.isMesh; }); this.scene.add(g);
  }
  paintBanner() { this.banner.material.map = bannerTexture('도착'); this.banner.material.needsUpdate = true; }

  place(it) {
    const key = it.type === 'gate' ? (it.red ? 'gateR' : 'gateB') : it.type;
    const m = new T.Mesh(GEO[key], it.type === 'star' ? starMat : flatMat);
    m.castShadow = true;
    const y = it.type === 'star' ? 0.75 + it.h : 0;
    m.position.set(cx(it.s) + it.u, base(it.s) + y, -it.s); m.rotation.y = yaw(it.s);
    if (it.type === 'ramp' || it.type === 'log') { m.rotation.order = 'YXZ'; m.rotation.x = pitch(it.s); }
    this.scene.add(m); this.live.set(it, m);
  }
  remove(it) { const m = this.live.get(it); if (m) { this.scene.remove(m); this.live.delete(it); } }
  passGate(it) { const m = this.live.get(it); if (m) m.geometry = GEO.gateY; }

  update(s, time, camPos) {
    this.far.position.copy(camPos);
    const cell = Math.floor(s / 12);
    if (cell !== this.cell) { this.cell = cell; this.refill(cell * 12); }
    for (const [it, m] of this.live) if (it.type === 'star') { m.rotation.y = time * 2.6 + it.s; }
    const v = this._v = this._v || new T.Vector3();
    this.chairs.forEach((m, i) => {
      const up = i % 2, span = 8 * 28, k = ((i >> 1) * 28 + (up ? -time * 3 : time * 3)) % span;
      let q = (k - s % span) % span; if (q < 0) q += span; const at = s - 20 + q;
      m.position.copy(this.liftAt(at, up ? 1 : -1, v)); m.rotation.z = Math.sin(time * 1.3 + i) * 0.05;
    });
  }

  refill(s) {
    // 땅
    const first = Math.floor((s - 45) / 40), need = []; for (let i = 0; i < 8; i++) need.push(first + i);
    const free = this.chunks.filter(c => c.index === null || !need.includes(c.index));
    for (const i of need) if (!this.chunks.some(c => c.index === i)) this.fillChunk(free.pop(), i);
    // 옆 숲
    const M = new T.Matrix4(), Q = new T.Quaternion(), P = new T.Vector3(), Z = new T.Vector3(), Y = new T.Vector3(0, 1, 0); let n = 0;
    for (let g = Math.floor((s - BACK) / 6); g < (s + V) / 6; g++) {
      if (g * 6 > LENGTH + 20) break;
      const r = rng(g * 7919 + 5);
      for (let k = 0; k < 8; k++) {
        const side = k % 2 ? 1 : -1, u = side * (11.5 + (k >> 1) * 8 + r() * 8), a = g * 6 + r() * 6, z = 0.8 + r() * 0.75;
        if ((side < 0 && Math.abs(u + 16) < 3.4) || r() < 0.12 || n >= 330) continue;
        M.compose(P.set(cx(a) + u, height(a, u) - 0.15, -a), Q.setFromAxisAngle(Y, r() * 6), Z.set(z, z * (0.9 + r() * 0.35), z)); this.trees.setMatrixAt(n++, M);
      }
    }
    this.trees.count = n; this.trees.instanceMatrix.needsUpdate = true;
    // 코스 끝 막대
    n = 0; Q.identity(); Z.set(1, 1, 1);
    for (let g = Math.floor((s - BACK) / 10); g < (s + V) / 10 && n < 58; g++) if (g * 10 < LENGTH) for (const u of [-8, 8]) { const a = g * 10; M.compose(P.set(cx(a) + u, base(a), -a), Q, Z); this.poles.setMatrixAt(n++, M); }
    this.poles.count = n; this.poles.instanceMatrix.needsUpdate = true;
    // 리프트
    const f = Math.floor((s - BACK) / 48), A = new T.Vector3(), B = new T.Vector3();
    this.towers.forEach((m, i) => { const a = (f + i) * 48; m.position.set(cx(a) - 16, height(a, -16), -a); });
    this.cables.forEach((m, i) => { const a = (f + (i >> 1)) * 48, side = i % 2 ? 1 : -1; this.liftAt(a + 0.01, side, A); this.liftAt(a + 47.99, side, B); m.position.copy(A).add(B).multiplyScalar(0.5); m.lookAt(B); m.scale.z = A.distanceTo(B); });
    // 장애물과 별
    for (const it of [...this.live.keys()]) if (it.s < s - BACK || it.s > s + V + 20) this.remove(it);
    for (const it of this.items) if (!it.got && it.s > s - BACK && it.s < s + V && !this.live.has(it)) this.place(it);
  }
}

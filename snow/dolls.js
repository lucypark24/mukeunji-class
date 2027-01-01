/* 눈싸움 하는 3D 인형: 묵은지, 마우스도령, 눈사람 대장
   makeDoll(이름)이 { group, update(상태, dt), hand(손, 벡터) }를 돌려줘요. 인형은 -z 쪽을 바라봐요. */
import * as T from '../ski/vendor/three.min.js';

const mats = {};
const lam = c => mats[c] = mats[c] || new T.MeshLambertMaterial({ color: c, emissive: new T.Color(c).multiplyScalar(0.16) }); // 그늘진 쪽도 색이 살아 있게
export const ball = new T.SphereGeometry(1, 22, 16);
const HALF = Math.PI / 2;
export function part(geo, color, x = 0, y = 0, z = 0, sx = 1, sy = sx, sz = sx, rx = 0, ry = 0, rz = 0) {
  const m = new T.Mesh(geo, typeof color === 'string' ? lam(color) : color);
  m.position.set(x, y, z); m.scale.set(sx, sy, sz); m.rotation.set(rx, ry, rz); m.castShadow = true; return m;
}
const limb = (r, len) => { const g = new T.CapsuleGeometry(r, len, 5, 12); g.translate(0, -len / 2, 0); return g; };
export const ring = (R, r, color, y, sx = 1, sz = 1) => part(new T.TorusGeometry(R, r, 9, 26), color, 0, y, 0, sx, sz, 1, HALF);

/* ---------- 표정: 캔버스에 그려 얼굴 앞에 붙이기 ---------- */
function faceTexture(draw) {
  const c = document.createElement('canvas'); c.width = c.height = 256; const x = c.getContext('2d');
  x.lineCap = x.lineJoin = 'round'; draw(x); const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 4; return t;
}
const oval = (x, a, b, rx, ry, c, r = 0) => { x.fillStyle = c; x.beginPath(); x.ellipse(a, b, rx, ry, r, 0, 7); x.fill(); };
const line = (x, w, c, ...pts) => { x.lineWidth = w; x.strokeStyle = c; x.beginPath(); x.moveTo(pts[0], pts[1]); for (let i = 2; i < pts.length; i += 2) x.lineTo(pts[i], pts[i + 1]); x.stroke(); };
const arc = (x, w, c, a, b, r, s, e) => { x.lineWidth = w; x.strokeStyle = c; x.beginPath(); x.arc(a, b, r, s, e); x.stroke(); };

function paintFace(x, mood, o) {
  const { ink, eye, gap, eyeY, cheek, mouthY } = o, L = 128 - gap, R = 128 + gap;
  for (const a of [L - o.cheekX, R + o.cheekX]) oval(x, a, eyeY + 34, 21, 13, cheek);
  if (mood === 'hit') {
    line(x, 11, ink, L - 17, eyeY - 14, L + 12, eyeY, L - 17, eyeY + 14); line(x, 11, ink, R + 17, eyeY - 14, R - 12, eyeY, R + 17, eyeY + 14);
    oval(x, 128, mouthY + 10, 12, 15, '#7c2b3b'); 
  } else if (mood === 'happy') {
    arc(x, 11, ink, L, eyeY + 8, 18, Math.PI * 1.1, Math.PI * 1.9); arc(x, 11, ink, R, eyeY + 8, 18, Math.PI * 1.1, Math.PI * 1.9);
    x.fillStyle = '#7c2b3b'; x.beginPath(); x.moveTo(103, mouthY); x.quadraticCurveTo(128, mouthY + 8, 153, mouthY); x.quadraticCurveTo(150, mouthY + 34, 128, mouthY + 35); x.quadraticCurveTo(106, mouthY + 34, 103, mouthY); x.fill(); oval(x, 128, mouthY + 27, 13, 7, '#ff8d97');
  } else {
    for (const a of [L, R]) { oval(x, a, eyeY, eye, eye * 1.35, ink); oval(x, a - eye * 0.3, eyeY - eye * 0.5, eye * 0.36, eye * 0.42, '#fff'); oval(x, a + eye * 0.32, eyeY + eye * 0.55, eye * 0.2, eye * 0.2, '#fff'); }
    if (o.brow && o.mad) { line(x, 6, o.brow, L - 15, eyeY - 35, L + 12, eyeY - 30); line(x, 6, o.brow, R + 15, eyeY - 35, R - 12, eyeY - 30); }
    else if (o.brow) { line(x, 6, o.brow, L - 15, eyeY - 31, L + 11, eyeY - 35); line(x, 6, o.brow, R + 15, eyeY - 31, R - 11, eyeY - 35); }
    if (mood === 'aim') { x.fillStyle = '#7c2b3b'; x.beginPath(); x.moveTo(108, mouthY); x.quadraticCurveTo(128, mouthY + 6, 148, mouthY); x.quadraticCurveTo(144, mouthY + 22, 128, mouthY + 22); x.quadraticCurveTo(112, mouthY + 22, 108, mouthY); x.fill(); }
    else arc(x, 7, ink, 128, mouthY - 8, 18, 0.35, Math.PI - 0.35);
  }
  if (o.extra) o.extra(x);
}
function makeFace(R, o, spanX = 1.9, spanY = 1.75) {
  const tex = {}; for (const m of ['idle', 'aim', 'hit', 'happy']) tex[m] = faceTexture(x => paintFace(x, m, o));
  const g = new T.SphereGeometry(R, 24, 20, HALF * 3 - spanX / 2, spanX, HALF - spanY / 2 + 0.08, spanY);
  const m = new T.Mesh(g, new T.MeshLambertMaterial({ map: tex.idle, emissive: '#2a1c1c', transparent: true, polygonOffset: true, polygonOffsetFactor: -2 })); m.renderOrder = 1;
  return { mesh: m, set(k) { if (m.material.map !== tex[k]) m.material.map = tex[k]; } };
}

/* ---------- 머리 모양 ---------- */
function mkHead(head, K) {
  const HAIR = '#43302f', HAIR2 = '#5a403b', COAT = '#a487e6', CREAM = '#fff6e4', SKIN = '#ffe3d2';
  head.add(part(ball, SKIN, 0, 0, -0.05, 0.36, 0.34, 0.33));
  const face = makeFace(0.345, { ink: '#3a2622', brow: '#5a403b', eye: 15, gap: 42, cheekX: 16, eyeY: 122, mouthY: 164, cheek: 'rgba(255,130,130,.5)', mad: K.mad });
  face.mesh.position.set(0, 0, -0.06); face.mesh.scale.set(1.06, 1, 0.985); head.add(face.mesh);
  head.add(part(ball, HAIR, 0, 0.05, 0.075, 0.415, 0.39, 0.34));
  const hair = new T.Group(); hair.position.set(0, -0.08, 0.14); head.add(hair);
  hair.add(part(ball, HAIR, 0, -0.17, -0.02, 0.38, 0.4, 0.2));
  const lock = (x, z, r, len, i) => { // 물결치는 머리 가닥
    const g = new T.CapsuleGeometry(r, len, 8, 12, 14), p = g.attributes.position;
    for (let k = 0; k < p.count; k++) { const t = 0.5 - p.getY(k) / (len + 2 * r), w = 1 - t * t * 0.45; p.setXYZ(k, p.getX(k) * w + x * (1 - t * 0.12) + Math.sin(t * 8 + i * 1.3) * 0.05 * t, p.getY(k) - len / 2 + 0.06, p.getZ(k) * w * 0.75 + z + Math.cos(t * 8 + i) * 0.03 * t); }
    g.computeVertexNormals(); return part(g, i % 2 ? HAIR2 : HAIR);
  };
  [[-0.31, 0.12, 0.62], [-0.16, 0.14, 0.72], [0, 0.15, 0.78], [0.16, 0.14, 0.72], [0.31, 0.12, 0.62]].forEach(([x, r, len], i) => hair.add(lock(x, 0.05, r, len, i)));
  hair.add(lock(-0.355, -0.24, 0.085, 0.56, 1), lock(0.355, -0.24, 0.085, 0.56, 3));
  // 앞머리
  [[-0.29, 0.1, -0.2, 0.1, 0.17, 0.5], [-0.17, 0.155, -0.31, 0.15, 0.085, 0.42], [-0.02, 0.185, -0.355, 0.13, 0.065, 0.2], [0.13, 0.165, -0.335, 0.15, 0.08, -0.38], [0.29, 0.1, -0.2, 0.1, 0.17, -0.5]].forEach(([x, y, z, w, h, r], i) => head.add(part(ball, i % 2 ? HAIR2 : HAIR, x, y, z, w, h, 0.06, 0.25, -x * 1.9, r)));
  if (K.bare) { // 모자를 벗은 모습('무궁화 꽃이 피었습니다'에서 써요)
    head.add(part(ball, HAIR, 0, 0.13, 0.04, 0.425, 0.35, 0.37)); for (const s of [-1, 1]) head.add(part(ball, '#ffc93c', s * 0.37, -0.16, -0.1, 0.045));
    return { face, sway: hair };
  }
  // 털모자와 귀마개
  head.add(part(new T.SphereGeometry(0.425, 24, 12, 0, Math.PI * 2, 0, HALF), COAT, 0, 0.25, 0.02, 1, 0.76, 0.98));
  const cuff = part(new T.TorusGeometry(0.4, 0.072, 10, 28), CREAM, 0, 0.275, 0.015, 1, 0.96, 1.1, HALF); head.add(cuff);
  head.add(part(ball, CREAM, 0, 0.61, 0.02, 0.135));
  return { face, sway: hair };
}
function drHead(head) {
  const FUR = '#fbf6f1', PINK = '#f7a8a4', HAT = '#3b3a52', GOLD = '#f2b32c';
  head.add(part(ball, FUR, 0, -0.02, 0, 0.42, 0.37, 0.37));
  head.add(part(ball, FUR, 0, -0.13, -0.24, 0.2, 0.14, 0.16));
  for (const s of [-1, 1]) { head.add(part(ball, FUR, s * 0.43, 0.2, 0.05, 0.245, 0.255, 0.075, 0, -s * 0.18)); head.add(part(ball, PINK, s * 0.43, 0.195, 0.0, 0.185, 0.195, 0.05, 0, -s * 0.18)); }
  const face = makeFace(0.4, { ink: '#2b2433', eye: 17, gap: 44, cheekX: 20, eyeY: 116, mouthY: 172, cheek: 'rgba(255,140,140,.55)' }, 1.9, 1.7);
  face.mesh.position.set(0, -0.02, 0); face.mesh.scale.set(1.055, 0.93, 1.08); head.add(face.mesh);
  head.add(part(ball, '#ef7f86', 0, -0.075, -0.405, 0.05, 0.038, 0.035));
  const wh = new T.CylinderGeometry(0.007, 0.004, 0.3, 5);
  for (const s of [-1, 1]) for (const k of [-1, 0, 1]) head.add(part(wh, '#4a4152', s * 0.38, -0.13 - k * 0.055, -0.27, 1, 1, 1, 0, s * 0.35, s * (HALF + k * 0.18)));
  // 전립(모자)
  head.add(part(new T.CylinderGeometry(0.47, 0.5, 0.045, 30), HAT, 0, 0.235, 0, 1, 1, 1, 0.06));
  head.add(part(new T.CylinderGeometry(0.24, 0.29, 0.32, 24), HAT, 0, 0.4, 0.015, 1, 1, 1, 0.06));
  head.add(part(new T.CylinderGeometry(0.293, 0.3, 0.06, 24), GOLD, 0, 0.285, 0.01, 1, 1, 1, 0.06));
  head.add(part(new T.CylinderGeometry(0.085, 0.085, 0.05, 18), GOLD, 0, 0.35, -0.29, 1, 1, 1, HALF)); head.add(part(new T.CylinderGeometry(0.045, 0.045, 0.06, 14), '#e2851d', 0, 0.35, -0.295, 1, 1, 1, HALF));
  const sway = new T.Group(); sway.position.set(0.44, 0.23, -0.12); head.add(sway); sway.add(part(ball, GOLD, 0, -0.04, 0, 0.035), part(new T.ConeGeometry(0.045, 0.17, 8), GOLD, 0, -0.15, 0));
  return { face, sway };
}
function smHead(head) {
  const SNOW = '#f2f5ff';
  head.add(part(ball, SNOW, 0, 0, 0, 0.44, 0.41, 0.42));
  const face = makeFace(0.43, { ink: '#2a2d44', eye: 14, gap: 40, cheekX: 24, eyeY: 108, mouthY: 172, cheek: 'rgba(255,150,130,.5)', brow: '#2a2d44', mad: true }, 1.8, 1.7);
  face.mesh.scale.set(1.03, 0.965, 0.985); head.add(face.mesh);
  head.add(part(new T.ConeGeometry(0.07, 0.36, 10), '#ff8330', 0, -0.03, -0.56, 1, 1, 1, -HALF));
  head.add(part(new T.CylinderGeometry(0.23, 0.33, 0.4, 20), '#c9402f', 0.05, 0.5, 0.02, 1, 1, 1, 0, 0, -0.14)); head.add(part(new T.TorusGeometry(0.33, 0.035, 8, 24), '#8f2a20', 0.022, 0.31, 0.02, 1, 1, 1, HALF, 0.14));
  return { face, sway: null };
}

/* ---------- 몸 ---------- */
const KIND = {
  mk: { head: mkHead, sleeve: '#a487e6', cuff: '#7f61c9', mitt: '#ffc93c', leg: '#3a3358', shoe: '#fff6e4', headY: 0.95,
    torso(t) {
      t.add(part(new T.CapsuleGeometry(0.27, 0.26, 6, 20), '#a487e6', 0, 0.27, 0, 1.06, 1, 0.88)); t.add(ring(0.265, 0.045, '#7f61c9', 0.06, 1.06, 0.88)); t.add(ring(0.2, 0.08, '#ffc93c', 0.58));
      t.add(part(new T.BoxGeometry(0.13, 0.36, 0.05), '#ffc93c', -0.12, 0.4, -0.26, 1, 1, 1, -0.12, 0, 0.12));
      for (const y of [0.36, 0.22]) t.add(part(ball, '#fff6e4', 0.07, y, -0.255, 0.033));
    } },
  dr: { head: drHead, sleeve: '#fbeed8', cuff: '#fff9ee', mitt: '#e2563f', leg: '#fbf6f1', shoe: '#f3e6da', headY: 0.9,
    torso(t, K) {
      const robe = K.robe || '#2c4192';
      t.add(part(new T.CapsuleGeometry(0.255, 0.22, 6, 20), robe, 0, 0.3, 0, 1.06, 1, 0.9)); t.add(part(new T.CylinderGeometry(0.25, 0.39, 0.34, 22, 1), robe, 0, 0.04, 0, 1, 1, 0.9));
      t.add(ring(0.27, 0.045, '#f2b32c', 0.2, 1.05, 0.9)); t.add(part(new T.CylinderGeometry(0.09, 0.09, 0.06, 18), '#f2b32c', 0, 0.2, -0.27, 1, 1, 1, HALF)); t.add(part(new T.CylinderGeometry(0.05, 0.05, 0.07, 14), '#e2851d', 0, 0.2, -0.275, 1, 1, 1, HALF));
      for (const s of [-1, 1]) t.add(part(new T.BoxGeometry(0.05, 0.3, 0.03), '#fff9ee', s * 0.065, 0.44, -0.245, 1, 1, 1, -0.2, 0, -s * 0.42)); t.add(ring(0.19, 0.06, '#e2563f', 0.57));
      const tail = new T.Group(); tail.position.set(0, 0.02, 0.32); t.add(tail);
      let px = 0, py = 0; for (let i = 0; i < 9; i++) { const a = 0.15 + i * 0.2, nx = px + Math.cos(a) * 0.075, ny = py + Math.sin(a * 1.15) * 0.075; tail.add(part(ball, '#f29a96', nx, ny, i * 0.012, 0.042 - i * 0.002, 0.05, 0.042 - i * 0.002)); px = nx; py = ny; }
    } },
  sm: { head: smHead, sleeve: '#7a5138', cuff: '#7a5138', mitt: '#c9402f', headY: 1.13, big: true,
    torso(t) {
      t.add(part(ball, '#eaeffd', 0, -0.02, 0, 0.66, 0.6, 0.64)); t.add(part(ball, '#f2f5ff', 0, 0.55, 0, 0.5, 0.42, 0.48));
      t.add(ring(0.37, 0.085, '#2f8f6d', 0.84)); t.add(part(new T.BoxGeometry(0.17, 0.46, 0.06), '#2f8f6d', 0.2, 0.62, -0.46, 1, 1, 1, 0.12, 0, 0.12));
      for (const y of [0.62, 0.42]) t.add(part(ball, '#2a2d44', 0, y, -0.485 + (y > 0.5 ? 0.0 : 0.01), 0.045)); t.add(part(ball, '#2a2d44', 0, 0.12, -0.655, 0.05));
    } },
};
const SNOWBALL = new T.MeshLambertMaterial({ color: '#fff', emissive: '#8f9cc8' });
const ballGeo = new T.IcosahedronGeometry(0.15, 2);
export const newBall = () => { const m = new T.Mesh(ballGeo, SNOWBALL); m.castShadow = true; return m; };

/* look: 옷과 색을 바꾸고 싶을 때만 (KIND와 같은 이름으로 덮어써요) */
export function makeDoll(name, look = {}) {
  const K = { ...KIND[name], ...look }, big = K.big, group = new T.Group(), body = new T.Group(); group.add(body);
  const legs = [];
  if (!big) for (const s of [-1, 1]) { const leg = new T.Group(); leg.position.set(s * 0.155, 0.6, 0); leg.add(part(limb(0.12, 0.3), K.leg)); leg.add(part(ball, K.shoe, 0, -0.5, -0.05, 0.135, 0.1, 0.19)); body.add(leg); legs.push(leg); }
  const torso = new T.Group(); body.add(torso); K.torso(torso, K);
  const head = new T.Group(); head.position.y = K.headY; torso.add(head); const { face, sway } = K.head(head, K);
  const len = big ? 0.3 : 0.21, r = big ? 0.055 : 0.1;
  const arms = [-1, 1].map(s => {
    const up = new T.Group(); up.position.set(s * (big ? 0.44 : 0.29), big ? 0.66 : 0.45, 0); torso.add(up); up.add(part(limb(r, len), K.sleeve));
    const low = new T.Group(); low.position.y = -len - 0.02; up.add(low); low.add(part(limb(r * 0.9, len * 0.8), K.cuff));
    const y = -len - 0.05; low.add(part(ball, K.mitt, 0, y, 0, big ? 0.16 : 0.12));
    const held = newBall(); held.position.set(0, y - (big ? 0.2 : 0.17), -0.03); held.scale.setScalar(0.01); low.add(held);
    return { s, up, low, held, a: 0.4, b: 0.3, f: 0.2, e: 0.2, g: 0 };
  });
  // 별 도는 어질어질
  const stars = new T.Group(); stars.position.y = K.headY + (big ? 0.75 : 0.6); torso.add(stars); stars.visible = false;
  const starMat = new T.MeshBasicMaterial({ color: '#ffd24a' }), sh = new T.Shape(); for (let i = 0; i < 10; i++) { const a = i * Math.PI / 5 + HALF, r = i % 2 ? 0.05 : 0.11; sh[i ? 'lineTo' : 'moveTo'](Math.cos(a) * r, Math.sin(a) * r); }
  const sg = new T.ExtrudeGeometry(sh, { depth: 0.03, bevelEnabled: false });
  for (let i = 0; i < 3; i++) { const m = new T.Mesh(sg, starMat), a = i * 2.094; m.position.set(Math.cos(a) * 0.42, 0, Math.sin(a) * 0.42); m.rotation.y = HALF - a; stars.add(m); }

  let lean = 0, duck = 0, walk = 0, time = Math.random() * 9;
  const near = (a, b, k) => a + (b - a) * k;
  /* 상태: vx(-1~1), duck, wind(0~1 던지려고 든 만큼), both(두 손으로), toss(던진 뒤 지난 초, 아니면 -1), side(던지는 손 0/1),
     ready(손에 눈이 있나), run(제자리 달리기 0~1), pose({a,f,b,e} 정해 둔 팔 모양), face(정해 둔 표정), hit(맞은 뒤 남은 정도 0~1), out(쓰러짐 0~1), cheer, arms(카메라로 읽은 팔) */
  function update(st, dt) {
    time += dt; const k = 1 - Math.exp(-dt * 13);
    lean = near(lean, st.vx, k); duck = near(duck, st.duck ? 1 : 0, 1 - Math.exp(-dt * 16));
    const go = Math.max(Math.min(1, Math.abs(lean) * 1.6), st.run || 0); walk += dt * (6 + 9 * go) * (go > 0.08 ? 1 : 0);
    const hop = st.cheer ? Math.abs(Math.sin(time * 6.5)) * 0.32 : big ? Math.abs(Math.sin(walk * 0.55)) * 0.16 * go : Math.abs(Math.sin(walk)) * 0.05 * go;
    const hit = st.hit || 0, out = st.out || 0, tossing = st.toss >= 0 && st.toss < 0.32, tw = tossing ? Math.sin(Math.min(1, st.toss / 0.32) * Math.PI) : 0;
    const drop = big ? duck * 0.3 : duck * 0.4;
    body.position.y = hop; body.rotation.z = -lean * 0.16 + Math.sin(time * 24) * 0.07 * hit;
    body.rotation.x = -tw * 0.22 + (st.wind || 0) * 0.12 + hit * 0.28 + out * 1.35; body.scale.setScalar(1);
    if (out) body.position.y = 0.12 * out;
    torso.position.y = (big ? 0.55 : 0.6) - drop + Math.sin(time * 2.6) * 0.008; torso.rotation.x = -duck * 0.42; torso.scale.y = big ? 1 - duck * 0.12 : 1;
    torso.rotation.y = tossing ? (st.side ? 1 : -1) * near(-0.35, 0.45, Math.min(1, st.toss / 0.2)) : near(torso.rotation.y, (st.wind || 0) * (st.both ? 0 : st.side ? -0.35 : 0.35), k);
    head.rotation.x = duck * 0.3 + hit * 0.25; head.rotation.z = lean * 0.12 + Math.sin(time * 9) * 0.16 * hit;
    if (sway) { sway.rotation.z = -lean * 0.3 + Math.sin(time * 3) * 0.03; }
    legs.forEach((l, i) => { const s = i ? 1 : -1; l.position.y = 0.6 - drop; l.scale.y = 1 - drop * 1.35; l.rotation.x = Math.sin(walk + i * Math.PI) * 0.55 * go; l.rotation.z = s * duck * 0.25; });
    arms.forEach((m, i) => {
      // a: 옆으로 벌린 각도, f: 앞으로 든 각도(3.1이면 머리 위), b/e: 팔꿈치 아래
      let a = 0.32, f = 0.35 + Math.sin(walk + i * Math.PI) * 0.4 * go, b = 0.1, e = 0.9; const mine = st.both || i === st.side;
      if (st.arms) { const q = st.arms[i ? 'r' : 'l']; a = q[0]; b = q[1] == null ? a : q[1]; b -= a; f = Math.abs(q[0]) < 1.2 ? 0.35 : 0.1; e = 0.25; }
      if (st.wind > 0 && mine) { a = 0.35; f = near(f, 3.35, st.wind); b = 0; e = 0.55; }
      if (tossing && mine) { const q = Math.min(1, st.toss / 0.16); a = 0.2; f = near(3.4, 0.75, q); b = 0; e = 0.15; }
      if (duck > 0.5 && !(st.wind > 0) && !st.arms) { f = 0.9; e = 1.3; }
      if (st.pose) ({ a, f, b, e } = Array.isArray(st.pose) ? st.pose[i] : st.pose);
      if (hit > 0.2) { a = 1.5; f = 0.2; b = 0.4; e = 0; }
      if (st.cheer) { a = 2.6 + Math.sin(time * 11 + i) * 0.2; f = 0; b = 0.2; e = 0; }
      const kk = tossing ? 1 - Math.exp(-dt * 40) : k; m.a = near(m.a, a, kk); m.b = near(m.b, b, kk); m.f = near(m.f, f, kk); m.e = near(m.e, e, kk);
      m.up.rotation.set(m.f, 0, m.s * m.a); m.low.rotation.set(m.e, 0, m.s * m.b);
      m.g = near(m.g, st.ready && mine && !hit ? 1 : 0, 1 - Math.exp(-dt * (st.ready ? 9 : 60))); m.held.visible = m.g > 0.05; m.held.scale.setScalar(Math.max(0.01, m.g) * (big ? 1.35 : 1));
    });
    face.set(st.face ? st.face : hit > 0.05 || out ? 'hit' : st.cheer ? 'happy' : st.wind > 0.1 || tossing ? 'aim' : 'idle');
    stars.visible = hit > 0.1 || out > 0; stars.rotation.y = time * 5;
  }
  const hand = (i, v) => { group.updateMatrixWorld(true); return arms[i].held.getWorldPosition(v); };
  return { group, update, hand };
}

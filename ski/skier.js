/* 스키 타는 묵은지 (뒷모습).
   그림을 받으면 이 파일만 바꾸면 돼요: createSkier()가 { group, update(상태, dt) }를 돌려주면 돼요. */
import * as T from './vendor/three.min.js';

const lam = (color, flat) => new T.MeshLambertMaterial({ color, flatShading: !!flat });
const HAIR = lam('#43302f'), HAIR2 = lam('#553c38'), JACKET = lam('#a487e6'), JACKET2 = lam('#7f61c9'), PANTS = lam('#3a3358'), SKIN = lam('#ffdcc6'),
  CREAM = lam('#fff6e4'), YEL = lam('#ffc93c'), SKI = lam('#ff6b4a'), DARK = lam('#2b2740'), METAL = lam('#d9deea');

function part(geo, mat, x = 0, y = 0, z = 0, sx = 1, sy = 1, sz = 1) {
  const m = new T.Mesh(geo, mat); m.position.set(x, y, z); m.scale.set(sx, sy, sz); m.castShadow = true; return m;
}
const ball = new T.SphereGeometry(1, 18, 14);
const limb = (r, len) => { const g = new T.CapsuleGeometry(r, len, 4, 10); g.translate(0, -len / 2, 0); return g; };

export function createSkier() {
  const group = new T.Group(), body = new T.Group(); group.add(body);

  // 스키와 다리
  const legs = [], skis = [];
  for (const s of [-1, 1]) {
    const ski = new T.Group(); ski.position.set(s * 0.2, 0, 0);
    ski.add(part(new T.BoxGeometry(0.15, 0.045, 1.75), SKI, 0, 0.03, -0.1));
    ski.add(part(new T.BoxGeometry(0.15, 0.05, 0.2), YEL, 0, 0.032, 0.62));
    const tip = part(new T.BoxGeometry(0.15, 0.045, 0.32), SKI, 0, 0.09, -1.1); tip.rotation.x = 0.42; ski.add(tip);
    ski.add(part(new T.BoxGeometry(0.19, 0.2, 0.34), CREAM, 0, 0.16, 0));
    body.add(ski); skis.push(ski);
    const leg = part(limb(0.125, 0.34), PANTS, s * 0.17, 0.62, 0); body.add(leg); legs.push(leg);
  }

  // 몸통
  const torso = new T.Group(); torso.position.y = 0.6; body.add(torso);
  torso.add(part(new T.CapsuleGeometry(0.27, 0.26, 6, 18), JACKET, 0, 0.27, 0, 1.06, 1, 0.86));
  torso.add(part(new T.TorusGeometry(0.265, 0.045, 8, 22), JACKET2, 0, 0.07, 0, 1.06, 0.86, 1.2)); torso.children[1].rotation.x = Math.PI / 2;
  const scarf = part(new T.TorusGeometry(0.2, 0.075, 8, 18), YEL, 0, 0.6, 0); scarf.rotation.x = Math.PI / 2; torso.add(scarf);
  const tail = new T.Group(); tail.position.set(0.3, 0.58, 0.12); torso.add(tail);
  tail.add(part(new T.BoxGeometry(0.13, 0.42, 0.04), YEL, 0, -0.2, 0));

  // 머리: 긴 웨이브 머리 + 털모자
  const head = new T.Group(); head.position.y = 0.95; torso.add(head);
  head.add(part(ball, SKIN, 0, 0, -0.05, 0.33, 0.32, 0.31));
  head.add(part(ball, HAIR, 0, 0.02, 0.03, 0.385, 0.36, 0.35));
  const hair = new T.Group(); hair.position.set(0, -0.08, 0.14); head.add(hair);
  hair.add(part(ball, HAIR, 0, -0.17, -0.02, 0.37, 0.4, 0.2));
  [[-0.3, 0.12, 0.6], [-0.16, 0.14, 0.72], [0, 0.15, 0.78], [0.16, 0.14, 0.72], [0.3, 0.12, 0.6]].forEach(([x, r, len], i) => { // 물결치는 머리 다섯 가닥
    const lock = new T.CapsuleGeometry(r, len, 8, 12, 14), p = lock.attributes.position;
    for (let k = 0; k < p.count; k++) {
      const t = 0.5 - p.getY(k) / (len + 2 * r), w = 1 - t * t * 0.45;
      p.setXYZ(k, p.getX(k) * w + x * (1 - t * 0.12) + Math.sin(t * 8 + i * 1.3) * 0.045 * t, p.getY(k) - len / 2 + 0.06, p.getZ(k) * w * 0.75 + 0.05 + Math.cos(t * 8 + i) * 0.03 * t);
    }
    lock.computeVertexNormals(); hair.add(part(lock, i % 2 ? HAIR2 : HAIR));
  });
  const dome = part(new T.SphereGeometry(0.405, 22, 12, 0, Math.PI * 2, 0, Math.PI / 2), JACKET, 0, 0.1, 0.01, 1, 0.92, 0.95); head.add(dome);
  const cuff = part(new T.TorusGeometry(0.375, 0.075, 10, 26), CREAM, 0, 0.12, 0.01, 1, 0.95, 1.2); cuff.rotation.x = Math.PI / 2; head.add(cuff);
  head.add(part(ball, CREAM, 0, 0.53, 0.01, 0.13, 0.13, 0.13));

  // 팔과 폴
  const arms = [-1, 1].map(s => {
    const up = new T.Group(); up.position.set(s * 0.29, 0.44, 0); torso.add(up);
    up.add(part(limb(0.1, 0.2), JACKET));
    const low = new T.Group(); low.position.y = -0.24; up.add(low);
    low.add(part(limb(0.088, 0.17), JACKET2)); low.add(part(ball, YEL, 0, -0.27, 0, 0.115, 0.115, 0.115));
    const pole = new T.Group(); pole.position.y = -0.27; low.add(pole);
    pole.add(part(new T.CylinderGeometry(0.016, 0.016, 0.95, 6), METAL, 0, -0.4, 0));
    pole.add(part(new T.CylinderGeometry(0.075, 0.075, 0.02, 10), DARK, 0, -0.78, 0));
    return { s, up, low, pole, a: 0.5, b: 0.3, f: 0.5 };
  });

  let lean = 0, tuck = 0, fall = 0, air = 0, time = 0;
  const near = (a, b, k) => a + (b - a) * k;

  /* 상태: lean(-1~1), tuck, air, crash(0~1 넘어진 진행), speed, arms(카메라로 읽은 팔 각도), cheer */
  function update(st, dt) {
    time += dt;
    const k = 1 - Math.exp(-dt * 12);
    lean = near(lean, st.lean, k); tuck = near(tuck, st.tuck ? 1 : 0, k); air = near(air, st.air ? 1 : 0, k);
    fall = st.crash > 0 ? Math.min(1, st.crash) : 0;

    const bounce = st.air || st.speed < 1 ? 0 : Math.sin(time * 17) * 0.012;
    const bend = 0.1 + tuck * 0.24 + Math.abs(lean) * 0.07 + air * 0.1;
    body.rotation.set(0, -lean * 0.42, -lean * 0.5);
    body.position.y = 0;
    if (fall) { // 데굴 한 바퀴
      const e = Math.sin(fall * Math.PI);
      body.rotation.x = -fall * Math.PI * 2; body.position.y = e * 0.75 + 0.05; body.rotation.z = e * 0.5;
    }
    torso.position.y = 0.6 - bend + bounce;
    torso.rotation.x = -(0.16 + tuck * 0.75 + air * 0.12);
    torso.rotation.z = lean * 0.2;
    head.rotation.x = tuck * 0.6; head.rotation.z = lean * 0.18;
    legs.forEach((l, i) => { l.position.y = 0.62 - bend; l.scale.y = 1 - bend * 1.15; l.rotation.x = 0.12 + bend * 0.6; l.position.z = -bend * 0.5; });
    skis.forEach((g, i) => { const s = i ? 1 : -1; g.rotation.y = s * (air * -0.1); g.rotation.x = air * 0.16; g.position.x = s * (0.2 + fall * 0.15); });
    hair.rotation.x = -(0.05 + Math.min(st.speed, 30) * 0.012 + Math.sin(time * 9) * 0.05 + air * 0.35); hair.rotation.z = -lean * 0.2;
    tail.rotation.x = -(0.5 + Math.min(st.speed, 30) * 0.03 + Math.sin(time * 13) * 0.18);

    for (const m of arms) {
      const side = m.s < 0 ? 'l' : 'r';
      let a = 0.5 + Math.max(0, lean * m.s) * 0.25, b = 0.15, f = 0.55 + tuck * 0.3;
      if (air > 0.3) { a = 1.5; b = 1.7; f = 0.2; }
      if (st.arms && !st.tuck) { a = st.arms[side][0]; b = st.arms[side][1] == null ? a : st.arms[side][1]; f = Math.abs(a) < 1 ? 0.4 : 0.1; }
      if (st.cheer) { a = 2.6 + Math.sin(time * 10) * 0.2; b = 2.9; f = 0; }
      if (fall) { a = 2; b = 2.3; f = 0; }
      m.a = near(m.a, a, k); m.b = near(m.b, b, k); m.f = near(m.f, f, k);
      m.up.rotation.set(m.f, 0, m.s * m.a); m.low.rotation.set(m.f * 0.9, 0, m.s * (m.b - m.a));
      m.pole.rotation.set(-1.9 - tuck * 0.5, 0, 0);
    }
  }
  return { group, update };
}

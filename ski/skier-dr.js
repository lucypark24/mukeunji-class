/* 스키 타는 마우스도령 (그림 6장). createSkier()가 { group, update(상태, dt) }를 돌려줘요. */
import * as T from './vendor/three.min.js';

// 그림마다 [너비(m), 높이(m), 가운데에서 옆으로 밀린 만큼(m)]
const ART = {"go": [1.467, 2.173, 0.003], "left": [1.715, 2.231, 0.132], "right": [1.741, 2.253, -0.082], "jump": [1.835, 2.2, -0.002], "fall": [2.147, 1.924, 0.001], "tuck": [1.159, 1.656, 0.003]};
const GROUND = 0.6; // 스키 꼬리가 닿는 자리(뒤쪽)

export function createSkier() {
  const group = new T.Group(), stand = new T.Group(), art = new T.Group(); group.add(stand); stand.add(art); stand.position.z = GROUND;
  const frames = {};
  for (const [name, [w, h, x]] of Object.entries(ART)) {
    const geo = new T.PlaneGeometry(w, h); geo.translate(x, h / 2, 0);
    const mat = new T.MeshBasicMaterial({ transparent: true, premultipliedAlpha: true, alphaTest: 0.04 });
    const m = frames[name] = new T.Mesh(geo, mat); m.visible = false; m.renderOrder = 2; art.add(m);
    const img = new Image();
    img.onload = () => { const t = new T.CanvasTexture(img); t.colorSpace = T.SRGBColorSpace; t.premultiplyAlpha = true; t.anisotropy = 4; mat.map = t; mat.needsUpdate = true; m.ready = true; };
    img.src = `assets/dr-${name}.webp`;
  }
  // 발밑 그림자
  const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d'), g = x.createRadialGradient(32, 32, 4, 32, 32, 32);
  g.addColorStop(0, 'rgba(88,112,176,.75)'); g.addColorStop(0.6, 'rgba(88,112,176,.5)'); g.addColorStop(1, 'rgba(88,112,176,0)'); x.fillStyle = g; x.fillRect(0, 0, 64, 64);
  const shadow = new T.Mesh(new T.PlaneGeometry(1.7, 1.5), new T.MeshBasicMaterial({ map: new T.CanvasTexture(c), transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 }));
  shadow.rotation.x = -Math.PI / 2; shadow.renderOrder = 1; group.add(shadow);

  let now = 'go', pop = 0, lean = 0, time = 0;
  function pick(st) {
    if (st.crash > 0) return 'fall';
    if (st.cheer) return Math.sin(time * 8) > 0.1 ? 'jump' : 'go';
    if (st.air) return 'jump';
    if (st.tuck) return 'tuck';
    const edge = 0.2; // 바뀐 자세는 조금 더 붙들어 둬서 깜빡이지 않게
    if (lean < (now === 'left' ? -edge : -0.34)) return 'left';
    if (lean > (now === 'right' ? edge : 0.34)) return 'right';
    return 'go';
  }
  function update(st, dt) {
    time += dt; lean += (st.lean - lean) * (1 - Math.exp(-dt * 14));
    const next = pick(st); if (next !== now) { now = next; pop = 1; }
    pop = Math.max(0, pop - dt * 6);
    for (const [n, m] of Object.entries(frames)) m.visible = n === now;
    const rest = now === 'left' ? lean + 0.6 : now === 'right' ? lean - 0.6 : lean; // 그림이 이미 기운 만큼은 빼기
    const hop = st.cheer ? Math.max(0, Math.sin(time * 8)) * 0.45 : 0, roll = st.crash > 0 ? Math.sin(st.crash * 26) * 0.09 * (1 - st.crash) : 0;
    art.rotation.z = -rest * 0.22 + roll;
    art.scale.set(1 + pop * 0.05, 1 - pop * 0.06 + (st.speed > 2 ? Math.sin(time * 17) * 0.006 : 0), 1);
    art.position.y = 0.02 + hop + (st.crash > 0 ? Math.sin(Math.min(1, st.crash * 2.2) * Math.PI) * 0.5 : 0);
    stand.rotation.x = -group.rotation.x; // 늘 똑바로 서 보이게
    const h = st.h + hop, s = Math.max(0.45, 1 - h * 0.16); shadow.position.set(0.12 + h * 0.3, 0.04 - st.h, 0.1); shadow.scale.set(s, s, 1); shadow.material.opacity = Math.max(0.35, 1 - h * 0.2);
  }
  return { group, update };
}

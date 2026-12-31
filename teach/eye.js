/* AI의 눈: 그림 한 장을 숫자로 바꾸는 일꾼. 화면이 끊기지 않게 따로 돌아가요.
   - picture: 그림 전체를 숫자 1024개로 (교실 물건, 그림 카드)
   - hand: 손을 찾아 마디 21곳의 자리를 읽고, 손가락이 뻗은 방향만 숫자로 (가위바위보, 손 신호).
     손의 위치·크기·뒷배경이 달라도 같은 손 모양이면 비슷한 숫자가 나와요.
   - sign: 두 손의 모양과, 얼굴에서 본 두 손의 자리 (수어)
   - body: 팔이 뻗은 방향, 고개와 몸이 기운 정도, 화면 속 자리 (mygame/의 몸 동작)
   그림은 이 기기 안에서만 쓰고 바로 버려요. */
'use strict';
var exports = {};
const VENDOR = '../ski/vendor/';
importScripts(VENDOR + 'mediapipe-vision.js');
const { ImageEmbedder, HandLandmarker, PoseLandmarker } = exports;
const WASM = [VENDOR + 'vision_wasm_internal.wasm', 13793926, 'application/wasm'];
const HAND = ['assets/hand_landmarker.task', 7819105, 'application/octet-stream'];
const POSE = [VENDOR + 'pose_landmarker_lite.task', 5777746, 'application/octet-stream'];
const MODEL = {
  picture: [['assets/mobilenet_v3_small.tflite', 4117670, 'application/octet-stream']],
  hand: [HAND],
  sign: [HAND, POSE],
  body: [POSE],
};
const eyes = {}; let wasmBlob = null, lastTime = 0;

async function fetchBlob([url, , type], onbytes) {
  const res = await fetch(url);
  if (!res.ok) throw new Error(url + ' ' + res.status);
  const reader = res.body.getReader(), parts = [];
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    parts.push(value); onbytes(value.length);
  }
  return new Blob(parts, { type });
}
async function load(kind) {
  const files = wasmBlob ? MODEL[kind] : [...MODEL[kind], WASM], total = files.reduce((n, f) => n + f[1], 0); let got = 0;
  const blobs = await Promise.all(files.map(f => fetchBlob(f, n => { got += n; postMessage({ type: 'progress', value: Math.min(1, got / total) }); })));
  if (!wasmBlob) wasmBlob = blobs.pop();
  const fileset = { wasmLoaderPath: new URL(VENDOR + 'vision_wasm_internal.js', self.location.href).href, wasmBinaryPath: URL.createObjectURL(wasmBlob) };
  const base = async (i, delegate) => ({ modelAssetBuffer: new Uint8Array(await blobs[i].arrayBuffer()), delegate }), baseOptions = await base(0, 'CPU');
  if (kind === 'sign') {
    const hands = await HandLandmarker.createFromOptions(fileset, { baseOptions, runningMode: 'IMAGE', numHands: 2, minHandDetectionConfidence: 0.3, minHandPresenceConfidence: 0.4 });
    const body = await PoseLandmarker.createFromOptions(fileset, { baseOptions: await base(1, 'CPU'), runningMode: 'VIDEO', numPoses: 1 });
    eyes.sign = { hands, body }; return;
  }
  if (kind === 'body') { eyes.body = await PoseLandmarker.createFromOptions(fileset, { baseOptions, runningMode: 'VIDEO', numPoses: 1 }); return; }
  eyes[kind] = kind === 'hand'
    ? await HandLandmarker.createFromOptions(fileset, { baseOptions, runningMode: 'VIDEO', numHands: 1, minHandDetectionConfidence: 0.4, minHandPresenceConfidence: 0.5, minTrackingConfidence: 0.5 })
    : await ImageEmbedder.createFromOptions(fileset, { baseOptions, runningMode: 'IMAGE', l2Normalize: true });
}

/* 손마디를 잇는 선 20개가 뻗은 방향. 맨 끝 숫자는 '손이 없음' 표시 */
const LINKS = [[0, 1], [1, 2], [2, 3], [3, 4], [0, 5], [5, 6], [6, 7], [7, 8], [0, 9], [9, 10], [10, 11], [11, 12], [0, 13], [13, 14], [14, 15], [15, 16], [0, 17], [17, 18], [18, 19], [19, 20]];
function shape(p) {
  const v = new Float32Array(61);
  if (!p) { v[60] = Math.sqrt(20); return v; }
  LINKS.forEach(([a, b], i) => { const x = p[b].x - p[a].x, y = p[b].y - p[a].y, z = p[b].z - p[a].z, n = Math.hypot(x, y, z) || 1; v[i * 3] = x / n; v[i * 3 + 1] = y / n; v[i * 3 + 2] = z / n; });
  return v;
}

/* room: 얼굴 아래로 보이는 곳이 어깨 너비의 몇 배인지. 얼굴이 안 보이면 null. 손을 못 찾아도 몸에서 본 손목 자리는 남겨요 */
async function signs(bitmap) {
  const b = eyes.sign.body.detectForVideo(bitmap, lastTime).landmarks[0]; if (!b || b[0].visibility < 0.5) return { vec: null, pts: [], room: 0 };
  const W = bitmap.width, H = bitmap.height, wide = Math.max(W * 0.08, Math.hypot((b[11].x - b[12].x) * W, (b[11].y - b[12].y) * H)); // 어깨 너비
  const at = (x, y) => [(x * W - b[0].x * W) / wide, (y * H - b[0].y * H) / wide], pts = [], slot = [null, null], arms = [null, null];
  // 0: 화면 왼쪽 어깨에 달린 손, 1: 오른쪽 어깨에 달린 손. [팔꿈치, 손목, 새끼 쪽, 검지 쪽]
  const joints = b[11].x < b[12].x ? [[13, 15, 17, 19], [14, 16, 18, 20]] : [[14, 16, 18, 20], [13, 15, 17, 19]];
  for (const s of [0, 1]) {
    const [e, w, p, q] = joints[s].map(i => b[i]); if (w.visibility < 0.4 || w.y > 1.02) continue;
    const mx = (w.x + p.x + q.x) / 3, my = (w.y + p.y + q.y) / 3; arms[s] = at(mx, my); if (arms[s][1] > 2) continue;
    // 손은 작아서, 손목 둘레만 크게 잘라 찾아요
    const d = wide * 1.05, cx = (mx + (w.x - e.x) * 0.15) * W, cy = (my + (w.y - e.y) * 0.15) * H, x0 = cx - d / 2, y0 = cy - d / 2;
    const cut = await createImageBitmap(bitmap, Math.round(x0), Math.round(y0), Math.round(d), Math.round(d), { resizeWidth: 224, resizeHeight: 224 });
    const found = eyes.sign.hands.detect(cut).landmarks.map(h => ({ h, far: Math.hypot((h[0].x + h[9].x) / 2 * d + x0 - mx * W, (h[0].y + h[9].y) / 2 * d + y0 - my * H) })).sort((a, c) => a.far - c.far)[0]; cut.close();
    if (found) { const h = found.h.map(k => ({ x: (k.x * d + x0) / W, y: (k.y * d + y0) / H })); slot[s] = { h: found.h, p: at((h[0].x + h[5].x + h[17].x) / 3, (h[0].y + h[5].y + h[17].y) / 3) }; pts.push(h.map(k => [k.x, k.y])); }
  }
  // 가까이 앉아 손이 화면 끝에 걸리면 손목을 못 믿어서, 화면 전체에서 한 번 더 찾아요
  const room = (1 - b[0].y) * H / wide;
  if (room < 1.7 && (!slot[0] || !slot[1])) for (const h of eyes.sign.hands.detect(bitmap).landmarks) {
    const p = at((h[0].x + h[5].x + h[17].x) / 3, (h[0].y + h[5].y + h[17].y) / 3); if (slot.some(g => g && Math.hypot(g.p[0] - p[0], g.p[1] - p[1]) < 0.25)) continue;
    const s = slot[0] ? 1 : slot[1] ? 0 : arms[0] && arms[1] ? (Math.hypot(arms[0][0] - p[0], arms[0][1] - p[1]) < Math.hypot(arms[1][0] - p[0], arms[1][1] - p[1]) ? 0 : 1) : p[0] < 0 ? 0 : 1;
    if (!slot[s]) { slot[s] = { h: h.map(k => ({ x: k.x, y: k.y * H / W, z: k.z })), p }; pts.push(h.map(k => [k.x, k.y])); }
  }
  const vec = new Float32Array(128);
  slot.forEach((g, s) => { const o = s * 64, p = g ? g.p : arms[s]; if (!p) return; vec[o] = 1; vec[o + 1] = p[0]; vec[o + 2] = p[1]; if (g) { vec[o + 3] = 1; vec.set(shape(g.h).subarray(0, 60), o + 4); } });
  return { vec, pts, room };
}

/* 온몸: 위팔·아래팔·허벅지가 뻗은 방향, 어깨에서 본 두 손과 코, 화면에서 몸이 있는 자리. 안 보이는 곳은 0 */
const LIMBS = [[11, 13, 1], [13, 15, 1], [12, 14, 1], [14, 16, 1], [23, 25, 0.5], [24, 26, 0.5]];
function bodyVec(b, W, H) {
  const v = new Float32Array(24), P = i => [b[i].x * W, b[i].y * H], see = i => b[i].visibility > 0.5 && b[i].y < 1.03, l = P(11), r = P(12), n = P(0);
  const wide = Math.max(H * 0.06, Math.hypot(l[0] - r[0], l[1] - r[1])), cx = (l[0] + r[0]) / 2, cy = (l[1] + r[1]) / 2;
  LIMBS.forEach(([p, q, w], i) => { if (!see(p) || !see(q)) return; const a = P(p), c = P(q), d = Math.hypot(c[0] - a[0], c[1] - a[1]) || 1; v[i * 2] = (c[0] - a[0]) / d * w; v[i * 2 + 1] = (c[1] - a[1]) / d * w; });
  [15, 16].forEach((i, k) => { if (!see(i)) return; const a = P(i); v[12 + k * 2] = (a[0] - cx) / wide * 0.4; v[13 + k * 2] = (a[1] - cy) / wide * 0.4; });
  v[16] = (n[0] - cx) / wide; v[17] = (n[1] - cy) / wide; v[18] = (l[1] - r[1]) / wide; // 고개와 어깨가 기운 정도
  v[19] = (cx / W - 0.5) * 3; v[20] = (cy / H - 0.5) * 3; // 옆으로 가거나 몸을 낮춘 정도
  return v;
}

onmessage = async e => {
  const { type, kind, bitmap, id } = e.data;
  if (type === 'load') {
    try { if (!eyes[kind]) await load(kind); postMessage({ type: 'ready', kind }); }
    catch (err) { postMessage({ type: 'error', kind, message: String(err && err.message || err) }); }
    return;
  }
  let vec = null, pts = null, room;
  try {
    if (kind === 'sign') { lastTime = Math.max(lastTime + 1, performance.now()); ({ vec, pts, room } = await signs(bitmap)); }
    else if (kind === 'body') {
      lastTime = Math.max(lastTime + 1, performance.now());
      const b = eyes.body.detectForVideo(bitmap, lastTime).landmarks[0];
      if (b && b[11].visibility > 0.5 && b[12].visibility > 0.5) { vec = bodyVec(b, bitmap.width, bitmap.height); pts = b.map(q => [q.x, q.y, q.visibility]); }
    }
    else if (kind === 'hand') {
      lastTime = Math.max(lastTime + 1, performance.now());
      const p = eyes.hand.detectForVideo(bitmap, lastTime).landmarks[0];
      vec = shape(p); if (p) pts = p.map(q => [q.x, q.y]);
    } else vec = Float32Array.from(eyes.picture.embed(bitmap).embeddings[0].floatEmbedding);
  } catch (err) { console.warn(err); }
  bitmap.close();
  postMessage({ type: 'seen', id, vec, pts, room }, vec ? [vec.buffer] : []);
};

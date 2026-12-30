/* AI의 눈: 그림 한 장을 숫자로 바꾸는 일꾼. 화면이 끊기지 않게 따로 돌아가요.
   - picture: 그림 전체를 숫자 1024개로 (교실 물건, 그림 카드)
   - hand: 손을 찾아 마디 21곳의 자리를 읽고, 손가락이 뻗은 방향만 숫자로 (가위바위보, 손 신호).
     손의 위치·크기·뒷배경이 달라도 같은 손 모양이면 비슷한 숫자가 나와요.
   그림은 이 기기 안에서만 쓰고 바로 버려요. */
'use strict';
var exports = {};
const VENDOR = '../ski/vendor/';
importScripts(VENDOR + 'mediapipe-vision.js');
const { ImageEmbedder, HandLandmarker } = exports;
const WASM = [VENDOR + 'vision_wasm_internal.wasm', 13793926, 'application/wasm'];
const MODEL = {
  picture: ['assets/mobilenet_v3_small.tflite', 4117670, 'application/octet-stream'],
  hand: ['assets/hand_landmarker.task', 7819105, 'application/octet-stream'],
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
  const files = wasmBlob ? [MODEL[kind]] : [MODEL[kind], WASM], total = files.reduce((n, f) => n + f[1], 0); let got = 0;
  const blobs = await Promise.all(files.map(f => fetchBlob(f, n => { got += n; postMessage({ type: 'progress', value: Math.min(1, got / total) }); })));
  if (blobs[1]) wasmBlob = blobs[1];
  const fileset = { wasmLoaderPath: new URL(VENDOR + 'vision_wasm_internal.js', self.location.href).href, wasmBinaryPath: URL.createObjectURL(wasmBlob) };
  const baseOptions = { modelAssetBuffer: new Uint8Array(await blobs[0].arrayBuffer()), delegate: 'CPU' };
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

onmessage = async e => {
  const { type, kind, bitmap, id } = e.data;
  if (type === 'load') {
    try { if (!eyes[kind]) await load(kind); postMessage({ type: 'ready', kind }); }
    catch (err) { postMessage({ type: 'error', kind, message: String(err && err.message || err) }); }
    return;
  }
  let vec = null, pts = null;
  try {
    if (kind === 'hand') {
      lastTime = Math.max(lastTime + 1, performance.now());
      const p = eyes.hand.detectForVideo(bitmap, lastTime).landmarks[0];
      vec = shape(p); if (p) pts = p.map(q => [q.x, q.y]);
    } else vec = Float32Array.from(eyes.picture.embed(bitmap).embeddings[0].floatEmbedding);
  } catch (err) { console.warn(err); }
  bitmap.close();
  postMessage({ type: 'seen', id, vec, pts }, vec ? [vec.buffer] : []);
};

/* 몸으로 OX: 카메라 그림에서 사람들의 어깨·코 자리를 찾는 일꾼.
   인식 파일은 스키 앱(ski/vendor)과 같이 써요. 그림은 이 컴퓨터 안에서만 쓰고 바로 버려요. */
'use strict';
var exports = {};
importScripts('../ski/vendor/mediapipe-vision.js');
const { PoseLandmarker } = exports;

const FILES = [
  ['../ski/vendor/vision_wasm_internal.wasm', 13793926, 'application/wasm'],
  ['../ski/vendor/pose_landmarker_lite.task', 5777746, 'application/octet-stream'],
];
const KEEP = [0, 11, 12, 13, 14, 15, 16, 23, 24]; // 코, 어깨, 팔꿈치, 손목, 골반
let pose = null;

async function load() {
  const total = FILES.reduce((n, f) => n + f[1], 0);
  const got = [0, 0];
  const report = () => postMessage({ type: 'progress', value: Math.min(1, (got[0] + got[1]) / total) });
  const blobs = await Promise.all(FILES.map(async ([url, , mime], i) => {
    const res = await fetch(url);
    if (!res.ok) throw new Error(url + ' ' + res.status);
    const reader = res.body.getReader(), parts = [];
    for (;;) {
      const { done, value } = await reader.read();
      if (done) break;
      parts.push(value); got[i] += value.length; report();
    }
    return new Blob(parts, { type: mime });
  }));
  const files = {
    wasmLoaderPath: new URL('../ski/vendor/vision_wasm_internal.js', self.location.href).href,
    wasmBinaryPath: URL.createObjectURL(blobs[0]),
  };
  const make = async delegate => PoseLandmarker.createFromOptions(files, {
    baseOptions: { modelAssetBuffer: new Uint8Array(await blobs[1].arrayBuffer()), delegate },
    runningMode: 'VIDEO', numPoses: 6,
    minPoseDetectionConfidence: 0.5, minPosePresenceConfidence: 0.5, minTrackingConfidence: 0.5,
  });
  try { pose = await make('GPU'); }
  catch (e) { pose = await make('CPU'); }
  postMessage({ type: 'ready' });
}

onmessage = e => {
  const { bitmap, time } = e.data;
  let people = [];
  try {
    const r = pose.detectForVideo(bitmap, time);
    people = (r.landmarks || []).map(l => KEEP.map(i => [l[i].x, l[i].y, l[i].visibility]));
  } catch (err) { console.warn(err); }
  bitmap.close();
  postMessage({ type: 'pose', people, time });
};

load().catch(e => postMessage({ type: 'error', message: String(e && e.message || e) }));

/* 카메라 그림에서 사람의 몸 점(33개)을 찾는 일꾼.
   게임 화면이 끊기지 않게 따로 돌아가요. 그림은 이 컴퓨터 안에서만 쓰고 바로 버려요. */
'use strict';
var exports = {};
importScripts('vendor/mediapipe-vision.js');
const { PoseLandmarker } = exports;

const FILES = [
  ['vendor/vision_wasm_internal.wasm', 13793926, 'application/wasm'],
  ['vendor/pose_landmarker_lite.task', 5777746, 'application/octet-stream'],
];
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
    wasmLoaderPath: new URL('vendor/vision_wasm_internal.js', self.location.href).href,
    wasmBinaryPath: URL.createObjectURL(blobs[0]),
  };
  const make = async delegate => PoseLandmarker.createFromOptions(files, {
    baseOptions: { modelAssetBuffer: new Uint8Array(await blobs[1].arrayBuffer()), delegate },
    runningMode: 'VIDEO', numPoses: 1,
    minPoseDetectionConfidence: 0.5, minPosePresenceConfidence: 0.5, minTrackingConfidence: 0.5,
  });
  try { pose = await make('GPU'); }
  catch (e) { pose = await make('CPU'); }
  postMessage({ type: 'ready' });
}

onmessage = async e => {
  if (e.data.people) { await pose.setOptions({ numPoses: e.data.people }); return; }
  const { bitmap, time } = e.data;
  let people = [];
  try {
    const r = pose.detectForVideo(bitmap, time);
    people = r.landmarks.map(lm => lm.map(p => [p.x, p.y, p.visibility]));
  } catch (err) { console.warn(err); }
  bitmap.close();
  postMessage({ type: 'pose', people, time });
};

load().catch(e => postMessage({ type: 'error', message: String(e && e.message || e) }));

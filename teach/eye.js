/* AI의 눈: 그림 한 장을 숫자 1024개로 바꾸는 일꾼.
   화면이 끊기지 않게 따로 돌아가요. 그림은 이 기기 안에서만 쓰고 바로 버려요. */
'use strict';
var exports = {};
const VENDOR = '../ski/vendor/';
importScripts(VENDOR + 'mediapipe-vision.js');
const { ImageEmbedder } = exports;
const FILES = [
  [VENDOR + 'vision_wasm_internal.wasm', 13793926, 'application/wasm'],
  ['assets/mobilenet_v3_small.tflite', 4117670, 'application/octet-stream'],
];
let eye = null;

async function load() {
  const total = FILES.reduce((n, f) => n + f[1], 0), got = [0, 0];
  const blobs = await Promise.all(FILES.map(async ([url, , type], i) => {
    const res = await fetch(url);
    if (!res.ok) throw new Error(url + ' ' + res.status);
    const reader = res.body.getReader(), parts = [];
    for (;;) {
      const { done, value } = await reader.read();
      if (done) break;
      parts.push(value); got[i] += value.length;
      postMessage({ type: 'progress', value: Math.min(1, (got[0] + got[1]) / total) });
    }
    return new Blob(parts, { type });
  }));
  eye = await ImageEmbedder.createFromOptions({
    wasmLoaderPath: new URL(VENDOR + 'vision_wasm_internal.js', self.location.href).href,
    wasmBinaryPath: URL.createObjectURL(blobs[0]),
  }, {
    baseOptions: { modelAssetBuffer: new Uint8Array(await blobs[1].arrayBuffer()), delegate: 'CPU' },
    runningMode: 'IMAGE', l2Normalize: true,
  });
  postMessage({ type: 'ready' });
}

onmessage = e => {
  const { bitmap, id } = e.data;
  let vec = null;
  try { vec = Float32Array.from(eye.embed(bitmap).embeddings[0].floatEmbedding); }
  catch (err) { console.warn(err); }
  bitmap.close();
  postMessage({ type: 'seen', id, vec }, vec ? [vec.buffer] : []);
};

load().catch(e => postMessage({ type: 'error', message: String(e && e.message || e) }));

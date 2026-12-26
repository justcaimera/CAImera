// Hilo aparte para el detector: así buscar a las personas no frena el dibujo. Las imágenes no salen de aquí.
let lm, last = 0, queue = Promise.resolve();
async function init({ base, model, cpu }) {
  const { PoseLandmarker } = await import(base + 'vision_bundle.mjs'), files = { wasmLoaderPath: base + 'vision_wasm_internal.js', wasmBinaryPath: base + 'vision_wasm_internal.wasm' };
  const make = delegate => PoseLandmarker.createFromOptions(files, { baseOptions: { modelAssetBuffer: model.slice(), delegate }, runningMode: 'VIDEO', numPoses: 1, minPoseDetectionConfidence: .5, minTrackingConfidence: .5 });
  try { lm = await make(cpu ? 'CPU' : 'GPU'); } catch (e) { if (cpu) throw e; lm = await make('CPU'); }
}
self.onmessage = ({ data: d }) => { queue = queue.then(async () => {
  try {
    if (d.init) { await init(d.init); return postMessage({ id: d.id }); }
    if (d.people) { await lm.setOptions({ numPoses: d.people }); return postMessage({ id: d.id }); }
    last = Math.max(last + 1, performance.now()); const { landmarks, worldLandmarks } = lm.detectForVideo(d.frame, last); postMessage({ id: d.id, r: { landmarks, worldLandmarks } });
  } catch (e) { postMessage({ id: d.id, error: String(e?.message || e) }); } finally { d.frame?.close(); }
}); };

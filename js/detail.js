// Hilo aparte para las manos y la cara. Recibe recortes pequeños de la cámara y devuelve solo números: cuánto se cierra cada mano y el gesto de la cara.
let hand, face, queue = Promise.resolve();
async function init({ base, models, cpu }) {
  const M = await import(base + 'vision_bundle.mjs'), files = { wasmLoaderPath: base + 'vision_wasm_internal.js', wasmBinaryPath: base + 'vision_wasm_internal.wasm' };
  const make = async delegate => { hand = await M.HandLandmarker.createFromOptions(files, { baseOptions: { modelAssetBuffer: models[0].slice(), delegate }, runningMode: 'IMAGE', numHands: 1, minHandDetectionConfidence: .4, minHandPresenceConfidence: .4 }); face = await M.FaceLandmarker.createFromOptions(files, { baseOptions: { modelAssetBuffer: models[1].slice(), delegate }, runningMode: 'IMAGE', numFaces: 1, outputFaceBlendshapes: true, minFaceDetectionConfidence: .4, minFacePresenceConfidence: .4 }); };
  try { await make(cpu ? 'CPU' : 'GPU'); } catch (e) { if (cpu) throw e; await make('CPU'); }
}
const far = (a, b) => Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z), clamp = x => Math.min(1, Math.max(0, x));
/** 0 = mano abierta, 1 = puño: lo que se acercan las puntas de los dedos a la muñeca. */
const curlOf = w => { let s = 0; for (const [tip, k] of [[8, 5], [12, 9], [16, 13], [20, 17]]) s += far(w[tip], w[0]) / far(w[k], w[0]); return clamp((1.78 - s / 4) / .72); };
function faceOf(c) { const g = n => c.find(q => q.categoryName === n)?.score || 0, two = n => (g(n + 'Left') + g(n + 'Right')) / 2, lid = v => clamp((v - .35) / .3); return { smile: clamp(two('mouthSmile') * 1.3), jaw: clamp((g('jawOpen') - .04) * 1.7), brow: clamp((g('browInnerUp') + two('browOuterUp')) * .8) - clamp(two('browDown') * .8), blinkL: lid(g('eyeBlinkLeft')), blinkR: lid(g('eyeBlinkRight')) }; }
self.onmessage = ({ data: d }) => { queue = queue.then(async () => {
  try {
    if (d.init) { await init(d.init); return postMessage({ id: d.id }); }
    if (d.kind === 'face') { const r = face.detect(d.frame), c = r.faceBlendshapes?.[0]?.categories; return postMessage({ id: d.id, r: c ? faceOf(c) : null }); }
    const r = hand.detect(d.frame), w = r.worldLandmarks?.[0]; postMessage({ id: d.id, r: w ? curlOf(w) : null });
  } catch (e) { postMessage({ id: d.id, error: String(e?.message || e) }); } finally { d.frame?.close(); }
}); };

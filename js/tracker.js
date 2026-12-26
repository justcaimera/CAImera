// Cámara (o vídeo) + MediaPipe Pose, todo dentro del navegador: ninguna imagen sale del equipo.
import { peopleFrom } from './body.js';
const base = new URL('../vendor/mediapipe/', import.meta.url).href;
let lm, loading, last = 0;

async function fetchModel(url, onP) {
  const r = await fetch(url); if (!r.ok) throw new Error('No se pudo descargar el detector (' + r.status + ')');
  const TOTAL = 9398198, rd = r.body.getReader(), parts = []; let n = 0;
  for (;;) { const { done, value } = await rd.read(); if (done) break; parts.push(value); n += value.length; onP?.(Math.min(1, n / TOTAL)); }
  const u = new Uint8Array(n); let o = 0; for (const p of parts) { u.set(p, o); o += p.length; } return u;
}
// El detector vive en su propio hilo (detector.js); si el navegador no lo permite, trabaja en este.
let wk = null, seq = 0; const jobs = new Map();
const ask = (m, move = []) => new Promise((ok, no) => { const id = ++seq; jobs.set(id, { ok, no }); wk.postMessage({ ...m, id }, move); });
const drop = e => { for (const j of jobs.values()) j.no(e); jobs.clear(); };
async function inWorker(model, cpu) {
  if (!self.Worker || !self.OffscreenCanvas || !self.createImageBitmap) throw new Error('sin hilos');
  wk = new Worker(new URL('./detector.js' + new URL(import.meta.url).search, import.meta.url)); wk.onmessage = ({ data: d }) => { const j = jobs.get(d.id); jobs.delete(d.id); d.error ? j?.no(new Error(d.error)) : j?.ok(d.r); }; wk.onerror = e => { e.preventDefault?.(); drop(new Error(e.message || 'hilo')); };
  let to; try { await Promise.race([ask({ init: { base, model, cpu } }), new Promise((_, no) => { to = setTimeout(() => no(new Error('el hilo no responde')), 25000); })]); } catch (e) { wk.terminate(); wk = null; jobs.clear(); throw e; } finally { clearTimeout(to); }
}
async function inPage(model, cpu) {
  const { PoseLandmarker } = await import('../vendor/mediapipe/vision_bundle.mjs'), files = { wasmLoaderPath: base + 'vision_wasm_internal.js', wasmBinaryPath: base + 'vision_wasm_internal.wasm' };
  const make = delegate => PoseLandmarker.createFromOptions(files, { baseOptions: { modelAssetBuffer: model.slice(), delegate }, runningMode: 'VIDEO', numPoses: 1, minPoseDetectionConfidence: .5, minTrackingConfidence: .5 });
  try { lm = await make(cpu ? 'CPU' : 'GPU'); } catch (e) { if (cpu) throw e; lm = await make('CPU'); }
}
export const ready = () => !!(lm || wk && up), threaded = () => !!wk;
let up = false;
export function loadModel(onP) {
  return loading ||= (async () => {
    const model = await fetchModel(base + 'pose_landmarker_full.task', onP), q = new URLSearchParams(location.search), cpu = q.has('cpu');
    try { if (q.has('hilo0')) throw new Error('desactivado'); await inWorker(model, cpu); } catch (e) { console.info('Detector en el hilo principal:', e.message); await inPage(model, cpu); } up = true;
  })().catch(e => { loading = null; throw e; });
}

export const cam = document.createElement('video'); cam.muted = true; cam.playsInline = true;
let stream;
export const camOn = () => !!stream?.active;
export async function startCam(lite = false) {
  if (camOn()) return;
  if (!navigator.mediaDevices?.getUserMedia) throw Object.assign(new Error(), { name: 'NotAllowedError' });
  stream = await navigator.mediaDevices.getUserMedia({ audio: false, video: { width: { ideal: lite ? 640 : 960 }, height: { ideal: lite ? 360 : 540 }, frameRate: { ideal: 30 }, facingMode: 'user' } });
  cam.srcObject = stream; await cam.play();
}
export function stopCam() { stream?.getTracks().forEach(t => t.stop()); stream = null; cam.srcObject = null; turn++; done = null; }

const seen = new WeakMap();
let max = 1, busy = false, done = null, turn = 0, took = 0;
/** Cuántas personas hay que seguir a la vez (1 a 4). */
export async function setPeople(n) { await loadModel(); if (n !== max) { if (wk) await ask({ people: n }); else await lm.setOptions({ numPoses: n }); max = n; } }
const fresh = v => (lm || wk && up) && v.readyState >= 2 && v.videoWidth && seen.get(v) !== v.currentTime;
/** Milisegundos entre la imagen y su resultado, en el último análisis entregado. */
export const delay = () => took;
/** Analiza el fotograma actual de un vídeo. null = no es nuevo; si no, lista de personas de izquierda a derecha. */
export async function analyze(video) {
  if (!fresh(video)) return null; seen.set(video, video.currentTime); const aspect = video.videoWidth / video.videoHeight;
  if (!wk) { last = Math.max(last + 1, performance.now()); return peopleFrom(lm.detectForVideo(video, last), aspect); }
  const frame = await createImageBitmap(video, video.videoWidth > 1280 ? { resizeWidth: 1280, resizeHeight: Math.round(1280 / aspect) } : undefined); return peopleFrom(await ask({ frame }, [frame]), aspect);
}
/** Para la cámara, en cada imagen dibujada: pide el siguiente análisis y devuelve el último terminado, una sola vez (undefined si no hay). */
export function detect(video = cam) {
  if (!wk) { if (!fresh(video)) return undefined; const at = performance.now(); seen.set(video, video.currentTime); last = Math.max(last + 1, at); const f = peopleFrom(lm.detectForVideo(video, last), video.videoWidth / video.videoHeight); took = performance.now() - at; return f; }
  const out = done; done = null; if (out) took = performance.now() - out.at;
  if (!busy && fresh(video)) { busy = true; const at = performance.now(), k = turn; analyze(video).then(f => { if (f && k === turn) done = { f, at }; }, e => console.info('Detector:', e.message)).finally(() => { busy = false; }); }
  return out?.f;
}

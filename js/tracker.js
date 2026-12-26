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
export const ready = () => !!lm;
export function loadModel(onP) {
  return loading ||= (async () => {
    const [{ PoseLandmarker }, model] = await Promise.all([import('../vendor/mediapipe/vision_bundle.mjs'), fetchModel(base + 'pose_landmarker_full.task', onP)]);
    const files = { wasmLoaderPath: base + 'vision_wasm_internal.js', wasmBinaryPath: base + 'vision_wasm_internal.wasm' };
    const make = delegate => PoseLandmarker.createFromOptions(files, { baseOptions: { modelAssetBuffer: model.slice(), delegate }, runningMode: 'VIDEO', numPoses: 1, minPoseDetectionConfidence: .5, minTrackingConfidence: .5 });
    const cpu = new URLSearchParams(location.search).has('cpu');
    try { lm = await make(cpu ? 'CPU' : 'GPU'); } catch (e) { if (cpu) throw e; lm = await make('CPU'); }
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
export function stopCam() { stream?.getTracks().forEach(t => t.stop()); stream = null; cam.srcObject = null; }

const seen = new WeakMap();
let max = 1;
/** Cuántas personas hay que seguir a la vez (1 a 4). */
export async function setPeople(n) { await loadModel(); if (n !== max) { await lm.setOptions({ numPoses: n }); max = n; } }
/** Analiza el fotograma si es nuevo. undefined = nada nuevo; si no, lista de personas de izquierda a derecha. */
export function detect(video = cam) {
  if (!lm || video.readyState < 2 || !video.videoWidth || seen.get(video) === video.currentTime) return undefined;
  seen.set(video, video.currentTime);
  last = Math.max(last + 1, performance.now());
  return peopleFrom(lm.detectForVideo(video, last), video.videoWidth / video.videoHeight);
}

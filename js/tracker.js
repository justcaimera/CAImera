// Cámara (o vídeo) + MediaPipe Pose, todo dentro del navegador: ninguna imagen sale del equipo.
import { peopleFrom } from './body.js';
const base = new URL('../vendor/mediapipe/', import.meta.url).href;
let lm, loading, last = 0;

/** En móviles y en modo ligero basta el modelo pequeño: pesa casi la mitad y va más rápido. */
let small = matchMedia('(pointer: coarse)').matches && Math.min(screen.width, screen.height) < 600; export const setSmall = on => { if (on) small = true; };
async function fetchModel(url, onP, TOTAL = 9398198) {
  const r = await fetch(url); if (!r.ok) throw new Error('No se pudo descargar el detector (' + r.status + ')');
  const rd = r.body.getReader(), parts = []; let n = 0;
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
    const model = await fetchModel(base + (small ? 'pose_landmarker_lite.task' : 'pose_landmarker_full.task'), onP, small ? 5777746 : 9398198), q = new URLSearchParams(location.search), cpu = q.has('cpu');
    try { if (q.has('hilo0')) throw new Error('desactivado'); await inWorker(model, cpu); } catch (e) { console.info('Detector en el hilo principal:', e.message); await inPage(model, cpu); } up = true;
  })().catch(e => { loading = null; throw e; });
}

// ---------- manos y cara (opcional): se miran por turnos, en recortes hechos alrededor de donde el cuerpo dice que están
let fine = false, dk = null, dLoad = null, dBusy = false, dTurn = 0, dn = 0; const dJobs = new Map();
export const detail = { at: 0, hand: { L: null, R: null }, face: null, seen: { L: 0, R: 0 }, runs: 0 };
export const detailOn = () => fine;
export const setDetail = on => { fine = on; if (!on) { detail.at = 0; detail.face = detail.hand.L = detail.hand.R = null; } }, detailReady = () => !!dk && !dLoad?.wait;
const dAsk = (m, move = []) => new Promise((ok, no) => { const id = ++dn; dJobs.set(id, { ok, no }); dk.postMessage({ ...m, id }, move); });
/** Descarga los dos detectores (unos 12 MB) la primera vez que se usan. */
export function loadDetail(onP) {
  if (!self.Worker || !self.OffscreenCanvas || !self.createImageBitmap) return Promise.reject(new Error('Este navegador no permite seguir las manos y la cara.'));
  if (!dLoad) { const p = (async () => { const part = [0, 0], say = i => k => { part[i] = k; onP?.(part[0] * .68 + part[1] * .32); }, models = await Promise.all([fetchModel(base + 'hand_landmarker.task', say(0), 7819105), fetchModel(base + 'face_landmarker.task', say(1), 3758596)]); dk = new Worker(new URL('./detail.js' + new URL(import.meta.url).search, import.meta.url)); const drop = e => { for (const j of dJobs.values()) j.no(e); dJobs.clear(); }; dk.onmessage = ({ data: d }) => { const j = dJobs.get(d.id); dJobs.delete(d.id); d.error ? j?.no(new Error(d.error)) : j?.ok(d.r); }; dk.onerror = e => { e.preventDefault?.(); drop(new Error(e.message || 'hilo')); }; await dAsk({ init: { base, models, cpu: new URLSearchParams(location.search).has('cpu') } }); p.wait = false; })(); p.wait = true; dLoad = p; p.catch(() => { dk?.terminate(); dk = null; dLoad = null; }); } return dLoad;
}
/** f: la persona recién vista en la imagen de la cámara. Lanza como mucho un recorte cada vez. */
export function lookCloser(f, video = cam, only = '') {
  if (!fine || !detailReady() || dBusy || !f?.img || !video.videoWidth) return; const im = f.img, W = video.videoWidth, H = video.videoHeight, S = f.mag * H, now = performance.now(), kind = ['handL', 'face', 'handR', 'face'][only === 'face' ? 1 : dTurn++ % 4];
  let x, y, side; if (kind === 'face') { x = im[0].x * W; y = im[0].y * H; side = S * .46; } else { const [w, a, b] = kind === 'handL' ? [15, 19, 17] : [16, 20, 18]; if ((im[w].visibility ?? 1) < .5) return; x = (im[w].x * .25 + (im[a].x + im[b].x) * .375) * W; y = (im[w].y * .25 + (im[a].y + im[b].y) * .375) * H; side = S * .42; }
  if (side < 36 || x < 0 || y < 0 || x > W || y > H) return; dBusy = true; side = Math.round(side); const px = side < 224 ? 256 : 320;
  createImageBitmap(video, Math.round(x - side / 2), Math.round(y - side / 2), side, side, { resizeWidth: px, resizeHeight: px }).then(frame => dAsk({ kind: kind === 'face' ? 'face' : 'hand', frame }, [frame])).then(r => {
    detail.runs++; if (kind === 'face') { if (r) { detail.face = r; detail.seen.F = now; } else if (now - (detail.seen.F || 0) > 900) detail.face = null; } else { const s = kind[4]; if (r !== null) { detail.hand[s] = r; detail.seen[s] = now; } else if (now - detail.seen[s] > 900) detail.hand[s] = null; } detail.at = performance.now();
  }).catch(e => console.info('Manos y cara:', e.message)).finally(() => { dBusy = false; });
}

export const cam = document.createElement('video'); cam.muted = true; cam.playsInline = true;
let stream;
export const camOn = () => !!stream?.active;
export async function startCam(lite = false) {
  if (camOn()) return;
  if (!navigator.mediaDevices?.getUserMedia) throw Object.assign(new Error(), { name: 'NotAllowedError' });
  stream = await navigator.mediaDevices.getUserMedia({ audio: false, video: { width: { ideal: fine ? 1280 : lite ? 640 : 960 }, height: { ideal: fine ? 720 : lite ? 360 : 540 }, frameRate: { ideal: 30 }, facingMode: 'user' } });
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

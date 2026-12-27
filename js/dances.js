// Bailes incluidos, escritos a mano con ángulos (0 = abajo, 90 = al lado, 180 = arriba; más de 180 cruza hacia dentro).
import { NJ, poseFromAngles } from './body.js';
import { FPS } from './choreo.js';
import { TRACKS } from './music.js';

export const GAP = 1.15; // distancia entre personajes
const A = {
  rest: {}, upR: { aR: [165, 172], aL: [30, 120], lR: [14, 4], lean: -5, x: .08 }, upL: { aL: [165, 172], aR: [30, 120], lL: [14, 4], lean: 5, x: -.08 },
  T: { aR: [90, 90], aL: [90, 90], lR: [18, 14], lL: [18, 14] }, V: { aR: [150, 155], aL: [150, 155], lR: [18, 14], lL: [18, 14] },
  diskoR: { aR: [140, 142], aL: [60, 140, .3], lR: [22, 16], lL: [8, 2], lean: -8, x: .2, yaw: 15 }, diskoL: { aL: [140, 142], aR: [60, 140, .3], lL: [22, 16], lR: [8, 2], lean: 8, x: -.2, yaw: -15 },
  flexR: { aR: [90, 178], aL: [90, 2], lR: [24, 8], lL: [24, 8] }, flexL: { aL: [90, 178], aR: [90, 2], lR: [24, 8], lL: [24, 8] },
  kneeR: { aR: [95, 175], aL: [95, 175], lR: [35, -5, .9, 0], lL: [4, 2] }, kneeL: { aR: [95, 175], aL: [95, 175], lL: [35, -5, .9, 0], lR: [4, 2] },
  hips: { aR: [50, -50], aL: [50, -50], lR: [18, 8], lL: [18, 8] }, sideR: { aR: [92, 90], aL: [70, -80], lR: [30, 26], lL: [8, 0], lean: 8, x: .25 }, sideL: { aL: [92, 90], aR: [70, -80], lL: [30, 26], lR: [8, 0], lean: -8, x: -.25 },
  clap: { aR: [135, 215], aL: [135, 215], lR: [10, 4], lL: [10, 4] }, star: { aR: [130, 130], aL: [130, 130], lR: [30, 26], lL: [30, 26] },
  // pasos de los bailes nuevos
  low: { aR: [35, 35], aL: [35, 35], lR: [26, 20], lL: [26, 20] }, robotR: { aR: [90, 178], aL: [90, 178], lR: [16, 8], lL: [16, 8], lean: 7 }, robotL: { aR: [90, 2], aL: [90, 2], lR: [16, 8], lL: [16, 8], lean: -7 },
  waveR: { aR: [120, 100], aL: [60, 80], lR: [26, 18], lL: [10, 4], lean: 10, x: .15 }, waveL: { aL: [120, 100], aR: [60, 80], lL: [26, 18], lR: [10, 4], lean: -10, x: -.15 },
  hipR: { aR: [50, -50], aL: [150, 165], lR: [24, 10], lL: [10, 6], lean: -6, x: .14 }, hipL: { aL: [50, -50], aR: [150, 165], lL: [24, 10], lR: [10, 6], lean: 6, x: -.14 },
  crossU: { aR: [165, 200], aL: [165, 200], lR: [20, 14], lL: [20, 14] }, kickR: { aR: [70, 80], aL: [100, 100], lR: [52, 50], lL: [2, 0], lean: -8 }, kickL: { aL: [70, 80], aR: [100, 100], lL: [52, 50], lR: [2, 0], lean: 8 },
  lunR: { aR: [90, 90], aL: [150, 160], lR: [42, 4], lL: [26, 28], lean: 6, x: .22 }, lunL: { aL: [90, 90], aR: [150, 160], lL: [42, 4], lR: [26, 28], lean: -6, x: -.22 },
  roof: { aR: [150, 178], aL: [150, 178], lR: [30, 6], lL: [30, 6] }, tapR: { aR: [40, 160], aL: [40, 20], lR: [30, 24], lL: [4, 2], x: .1 }, tapL: { aL: [40, 160], aR: [40, 20], lL: [30, 24], lR: [4, 2], x: -.1 },
};
Object.assign(A, { delante: { ...A.V, g: 1.3 }, atras: { ...A.hips, g: .82 }, entraR: { ...A.kneeR, g: 1.22, x: .15 }, entraL: { ...A.kneeL, g: 1.38, x: -.15 } }); // g: lo grande que se ve, más de 1 es hacia delante
// pasos de pareja: el de la izquierda usa los que acaban en D y el de la derecha, los que acaban en I
Object.assign(A, { altoD: { aR: [70, 158], aL: [40, 30], lR: [20, 14], lL: [14, 6], x: .1 }, altoI: { aL: [70, 158], aR: [40, 30], lL: [20, 14], lR: [14, 6], x: -.1 }, bajoD: { aR: [48, 62], aL: [60, -60], lR: [26, 16], lL: [18, 10], x: -.06, lean: 6 }, bajoI: { aL: [48, 62], aR: [60, -60], lL: [26, 16], lR: [18, 10], x: .06, lean: -6 }, techoD: { aR: [128, 150], aL: [50, -50], lR: [24, 18], lL: [10, 4], x: .02 }, techoI: { aL: [128, 150], aR: [50, -50], lL: [24, 18], lR: [10, 4], x: -.02 } });
const full = k => ({ aR: [12, 8, 0], aL: [12, 8, 0], lR: [6, 2, 0, 0], lL: [6, 2, 0, 0], lean: 0, yaw: 0, x: 0, off: 0, g: 1, ...k });

/** seq: pasos separados por espacios; «paso:3» dura 3 tiempos en lugar de `every`; «*» marca los de oro. */
function part(bpm, seq, every, bounceK = 9, side = 0) {
  const B = 60 / bpm, keys = [{ b: 0, k: A.rest }, { b: 3, k: A.rest }], moves = []; let at = 4, off = 0; // «!» marca un choque de manos y «>» delante, cruzarse
  for (const w of seq.trim().split(/\s+/)) { const [, cr, n, sg, d] = w.match(/^(>?)(\w+)([*!]*)(?::([\d.]+))?$/), g = sg.includes('*'), tc = sg.includes('!'); if (cr) { const to = off ? 0 : side * GAP; keys.push({ b: at - 1, k: { ...A.kneeR, x: (off + to) / 2, off: (off + to) / 2, g: side > 0 ? 1.25 : .86 } }); off = to; } keys.push({ b: at, k: off ? { ...A[n], x: (A[n].x || 0) + off, off } : A[n] }); moves.push({ t: at * B, gold: g, ...(tc ? { touch: true } : {}), ...(cr ? { cross: (at - 1) * B } : {}) }); at += +(d || every); }
  keys.push({ b: at + 2, k: keys.at(-1).k });
  const dur = keys.at(-1).b * B, n = Math.round(dur * FPS), P = new Float32Array(n * NJ * 3), X = new Float32Array(n), Y = new Float32Array(n), G = new Float32Array(n), O = new Float32Array(n);
  let c = 0;
  for (let i = 0; i < n; i++) {
    const b = i / FPS / B; while (c < keys.length - 2 && keys[c + 1].b <= b) c++;
    const a = full(keys[c].k), z = full(keys[c + 1].k), d = Math.min(1.5, keys[c + 1].b - keys[c].b);
    let u = Math.min(1, Math.max(0, (b - (keys[c + 1].b - d)) / d)); u = u * u * (3 - 2 * u);
    const L = (q, w) => Array.isArray(q) ? Array.from({ length: Math.max(q.length, w.length) }, (_, r) => (q[r] || 0) * (1 - u) + (w[r] || 0) * u) : q * (1 - u) + w * u;
    const k = {}; for (const q in a) k[q] = L(a[q], z[q]); // el antebrazo y el tronco llegan un poco después que el brazo y las piernas
    let w = Math.min(1, Math.max(0, (b - .11 - (keys[c + 1].b - d)) / d)); if (keys[c + 1].b - d < .001 || c === 0) w = u; else w = w * w * (3 - 2 * w); for (const q of ['aR', 'aL']) k[q][1] = (a[q][1] || 0) * (1 - w) + (z[q][1] || 0) * w; k.lean = a.lean * (1 - w) + z.lean * w;
    const bounce = bounceK * (0.5 + 0.5 * Math.cos(b * Math.PI * 2)); // rebote de rodillas al ritmo
    for (const S of ['lR', 'lL']) { k[S][0] += bounce; k[S][1] -= bounce * 0.8; }
    P.set(poseFromAngles(k), i * NJ * 3); X[i] = k.x; G[i] = k.g; O[i] = k.off;
  }
  return { n, P, X, Y, G, legs: true, moves, duration: dur, ...(side ? { X0: X.map((v, i) => v - O[i]) } : {}) };
}
function dance(id, name, level, track, theme, every, ...seqs) {
  const pair = seqs.some(s => s.includes('>')), ps = seqs.map((s, i) => part(TRACKS[track].bpm, s, every, 9, pair ? i % 2 ? -1 : 1 : 0)), dur = Math.min(...ps.map(p => p.duration));
  return { ...ps[0], duration: dur, parts: ps.slice(1), id, name, level, audioStart: 0, theme, audio: { kind: 'track', id: track }, demo: true, ...(pair ? { cross: true } : {}) };
}
/** Bailes de personas reales: captura de movimiento de la Universidad Carnegie Mellon (mocap.cs.cmu.edu), de uso libre. Los prepara tools/mocap.py. */
let stepsP; const steps = () => stepsP ||= fetch(new URL(`../moves/pasos.json${new URL(import.meta.url).search}`, import.meta.url)).then(r => { if (!r.ok) throw new Error(r.status); return r.json(); });
async function real(id) {
  const r = await fetch(new URL(`../moves/${id}.bin${new URL(import.meta.url).search}`, import.meta.url)); if (!r.ok) throw new Error(r.status); const b = await r.arrayBuffer(), n = new DataView(b).getInt32(0, true), q = new Int16Array(b.slice(4)); let at = 0;
  const take = (len, k) => { const o = new Float32Array(len); for (let i = 0; i < len; i++) o[i] = q[at++] / k; return o; }, k = { n, P: take(n * NJ * 3, 25000), X: take(n, 10000), Y: take(n, 10000), G: take(n, 10000), legs: true, duration: n / FPS };
  const list = (await steps())[id], still = Object.fromEntries(list.map(([t, ...v]) => [t, v])), mv = list.map(([t], i) => ({ t, gold: i === list.length - 1 || i === list.length >> 1 })); return { ...k, still, moves: mv };
}
/** Fichas de los bailes reales. Los movimientos se descargan aparte, con load(), para que el juego se abra antes. */
export const realDances = () => [['sesenta', 'Años 60', 'Fácil', 'twist', 'sol'], ['festival', 'Festival', 'Normal', 'festival', 'lima'], ['charleston', 'Charlestón', 'Normal', 'swing', 'turquesa'], ['india', 'Danza india', 'Difícil', 'raga', 'rosa'], ['rusa', 'Danza rusa', 'Difícil', 'estepa', 'coral']].map(([id, name, level, track, theme]) => {
  let p = null; const c = { id, name, level, audioStart: 0, theme, audio: { kind: 'track', id: track }, demo: true, real: true, moves: [], duration: 40 }; c.load = () => p ||= real(id).then(k => Object.assign(c, k)).catch(e => { p = null; console.info('Baile', id, e.message); throw e; }); return c;
});
/** Serie suelta de posturas, sin rebote; la usa Fiesta. */
export const sequence = (bpm, seq, every) => part(bpm, seq, every, 0);
/** Posturas con nombre para el editor de pasos. */
export const poseList = () => ['T', 'V', 'star', 'clap', 'roof', 'low', 'hips', 'crossU', 'upR', 'upL', 'sideR', 'sideL', 'flexR', 'flexL', 'kneeR', 'kneeL', 'diskoR', 'diskoL', 'robotR', 'robotL', 'waveR', 'waveL', 'lunR', 'lunL', 'kickR', 'kickL', 'tapR', 'tapL'].map(n => poseFromAngles(full(A[n])));
export const builtins = () => [
  dance('demo', 'Primeros pasos', 'Fácil', 'disco', 'coral', 2, 'upR upL upR upL sideR sideL sideR sideL flexR flexL flexR flexL V T V hips* kneeR kneeL kneeR kneeL diskoR diskoL diskoR diskoL clap T clap T upR upL hips star*'),
  dance('verano', 'Verano latino', 'Fácil', 'latino', 'sol', 2, 'hipR hipL hipR hipL waveR waveL waveR waveL delante T atras T* hipR hipL hipR hipL tapR tapL tapR tapL clap T clap star* waveR waveL waveR waveL hips V hips star*'),
  dance('barrio', 'Calle arriba', 'Normal', 'urbano', 'turquesa', 2, 'low roof low roof tapR tapL flexR flexL robotR robotL robotR robotL lunR lunL T crossU* tapR tapL tapR tapL low roof lunR lunL hips clap hips crossU*'),
  dance('funky', 'Funk total', 'Normal', 'funk', 'rosa', 2, 'diskoR diskoL sideR sideL tapR tapL clap T diskoR diskoL waveR waveL entraR entraL delante atras* lunR lunL flexR flexL sideR sideL clap crossU diskoR diskoL kneeR kneeL T roof low star*'),
  dance('voltaje', 'Voltaje', 'Difícil', 'electro', 'cielo', 2, 'T V T V flexR:1 flexL:1 flexR:1 flexL kneeR kneeL kickR kickL robotR:1 robotL:1 robotR:1 robotL crossU low crossU low* lunR lunL kickR kickL upR:1 upL:1 upR:1 upL roof T diskoR:1 diskoL:1 diskoR:1 diskoL clap T low star* kneeR:1 kneeL:1 kneeR:1 kneeL flexR flexL V hips crossU star*'),
  dance('guitarra', 'A todo rock', 'Difícil', 'rock', 'lima', 2, 'low roof low roof kickR kickL kickR kickL upR:1 upL:1 upR:1 upL lunR lunL T star* tapR:1 tapL:1 tapR:1 tapL kneeR kneeL flexR flexL delante T atras low* kickR kickL lunR lunL roof:1 low:1 roof:1 low V hips V star*'),
  dance('duo', 'A dúo', 'Normal', 'latino', 'rosa', 2, 'upR T upL T sideR sideL hipR hipL clap T clap T* flexR flexL flexR flexL lunR lunL V low waveR waveL waveR waveL tapR tapL hips star*', 'T upL T upR sideL sideR hipL hipR T clap T clap* flexL flexR flexL flexR lunL lunR low V waveL waveR waveL waveR tapL tapR hips star*'),
  dance('choca', 'Choca esas', 'Para dos', 'funk', 'lima', 2, 'T V altoD! T altoD! V bajoD! hips bajoD! hips* diskoR diskoL >V T techoI! hips techoI! T flexR flexL altoI! V altoI!* >V T sideR sideL bajoD! T altoD! hips techoD! star altoD!*', 'T V altoI! T altoI! V bajoI! hips bajoI! hips* diskoL diskoR >V T techoD! hips techoD! T flexL flexR altoD! V altoD!* >V T sideL sideR bajoI! T altoI! hips techoI! star altoI!*'),
];

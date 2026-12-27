// Segundo repaso de una grabación. Con el baile entero ya medido se mira cada punto hacia delante y hacia atrás:
// se quitan los saltos sueltos, se reconstruye lo tapado y se alisa el temblor sin aplanar los gestos rápidos.
// Trabaja solo con números; aquí no llega ninguna imagen.
const med = a => { const b = Float64Array.from(a).sort(); return b.length ? b[b.length >> 1] : 0; }, sm = (a, b, x) => { x = Math.min(1, Math.max(0, (x - a) / (b - a))); return x * x * (3 - 2 * x); };

/** Ajuste local de segundo grado en el instante t, con los puntos cercanos pesados por distancia y fiabilidad. */
function fit(T, Y, W, a, b, t, s) {
  let w0 = 0, w1 = 0, w2 = 0, w3 = 0, w4 = 0, y0 = 0, y1 = 0, y2 = 0;
  for (let i = a; i < b; i++) { const d = (T[i] - t) / s, w = W[i] * Math.exp(-.5 * d * d); if (w < 1e-4) continue; const wd = w * d, wd2 = wd * d; w0 += w; w1 += wd; w2 += wd2; w3 += wd2 * d; w4 += wd2 * d * d; y0 += w * Y[i]; y1 += wd * Y[i]; y2 += wd2 * Y[i]; }
  if (w0 < .02) return NaN; w2 += w0 * .02; w4 += w0 * .08; // la regularización evita que se dispare con pocos puntos
  const c00 = w2 * w4 - w3 * w3, c01 = w2 * w3 - w1 * w4, c02 = w1 * w3 - w2 * w2, det = w0 * c00 + w1 * c01 + w2 * c02; return det > 1e-9 * w0 ** 3 ? (y0 * c00 + y1 * c01 + y2 * c02) / det : y0 / w0;
}
/** T: segundos; Y: medidas; V: fiabilidad 0-1. Devuelve n valores a fps por segundo. fine y wide: alcance del alisado en segundos. */
export function refine(T, Y, V, n, fps, fine = .06, wide = .13) {
  const N = T.length, W = new Float64Array(N), R = new Float64Array(N), out = new Float32Array(n); for (let i = 0; i < N; i++) W[i] = Math.max(0, Math.min(1, (V[i] - .25) / .5)) ** 2 + 1e-3;
  // cada punto frente a la recta entre sus vecinos: así se mide el temblor propio de esta grabación y se ven los saltos sueltos
  for (let i = 1; i < N - 1; i++) { const u = (T[i] - T[i - 1]) / Math.max(1e-6, T[i + 1] - T[i - 1]); R[i] = Y[i] - Y[i - 1] * (1 - u) - Y[i + 1] * u; }
  const noise = Math.max(.002, med(R.map(Math.abs)) * 1.2), lim = Math.max(.05, noise * 5); for (let i = 1; i < N - 1; i++) if (Math.abs(R[i]) > lim && Math.abs(R[i]) > 1.35 * Math.max(Math.abs(R[i - 1]), Math.abs(R[i + 1]))) W[i] = 0;
  let a = 0, b = 0; for (let i = 0; i < n; i++) {
    const t = i / fps; while (a < N - 1 && T[a] < t - wide * 3) a++; while (b < N && T[b] < t + wide * 3) b++;
    const p = fit(T, Y, W, a, b, t, fine), q = fit(T, Y, W, a, b, t, wide); if (p !== p || q !== q) { out[i] = p === p ? p : q; continue; }
    out[i] = q + (p - q) * sm(noise * 1.2, noise * 4, Math.abs(p - q)); // si el alisado ancho se aparta más que el temblor, es un gesto de verdad
  }
  // huecos largos: se une un lado con el otro sin tirones
  for (let i = 0; i < n; i++) { if (out[i] === out[i]) continue; let j = i; while (j < n && out[j] !== out[j]) j++; const A = i ? out[i - 1] : j < n ? out[j] : 0, B = j < n ? out[j] : A; for (let k = i; k < j; k++) out[k] = A + (B - A) * sm(0, 1, (k - i + 1) / (j - i + 1)); i = j; }
  return out;
}

/** Largos constantes: brazos y piernas no encogen. Corrige sobre todo la profundidad, que es lo que peor mide una sola cámara. chain: [padre, hijo, nieto]. */
export function lengths(P, n, NJ, bones, Z, K = .6) {
  const S = NJ * 3; for (const [a, b, ...kids] of bones) {
    const L = new Float64Array(n), D = new Float32Array(n * 3); for (let i = 0; i < n; i++) { const p = i * S; let q = 0; for (let c = 0; c < 3; c++) { const v = (P[p + b * 3 + c] - P[p + a * 3 + c]) / (c === 2 ? Z : 1); D[i * 3 + c] = v; q += v * v; } L[i] = Math.sqrt(q); }
    const o = Float64Array.from(L).sort(), len = o[Math.floor(n * .6)]; if (!(len > .05)) continue;
    for (let i = 0; i < n; i++) { const x = D[i * 3], y = D[i * 3 + 1], z = D[i * 3 + 2], f = Math.hypot(x, y), full = f < len ? Math.sqrt(len * len - f * f) : 0, to = Math.sign(z || 1) * full, w = K * sm(.02, .12, Math.abs(z)); let nz = z + (to - z) * w, k = f > len ? 1 + (len / f - 1) * K : 1; const d = [x * (k - 1), y * (k - 1), (nz - z) * Z], p = i * S; for (const j of [b, ...kids]) for (let c = 0; c < 3; c++) P[p + j * 3 + c] += d[c]; }
  }
}

// ---------- manos y cara: siete números por fotograma; −1 es «no se veía»
export const GEST = 7; const FACE = ['smile', 'jaw', 'brow', 'blinkL', 'blinkR'];
/** Lo que ven los detectores en este momento, en siete números, o null. */
export function gesture(d, now = performance.now()) { if (!d || !(now - d.at < 400) || !d.face && d.hand?.L == null && d.hand?.R == null) return null; const h = v => v == null ? -1 : v; return [h(d.hand?.L), h(d.hand?.R), ...FACE.map(k => d.face ? h(d.face[k]) : -1)]; }
/** Une lo visto durante el baile; donde no hay nada en medio segundo queda −1. */
export function gestures(samples, n, fps) {
  const H = new Float32Array(n * GEST).fill(-1); let any = 0;
  for (let c = 0; c < GEST; c++) { const K = samples.filter(s => s.d && s.d[c] >= 0); if (K.length < 5) continue; let k = 0; for (let i = 0; i < n; i++) { const t = i / fps; while (k < K.length - 1 && K[k + 1].t <= t) k++; const a = K[k], b = K[Math.min(K.length - 1, k + 1)], da = Math.abs(t - a.t), db = Math.abs(b.t - t); if (Math.min(da, db) > .5) continue; const u = b.t > a.t && b.t - a.t < 1 ? Math.min(1, Math.max(0, (t - a.t) / (b.t - a.t))) : da < db ? 0 : 1; H[i * GEST + c] = a.d[c] * (1 - u) + b.d[c] * u; any++; } }
  return any > n * .2 ? H : null;
}
/** Manos y cara de la coreografía en el segundo t, como las espera el personaje. */
export function gestureAt(k, t, fps) {
  if (!k?.H) return null; const i = Math.min(k.n - 1, Math.max(0, Math.round(t * fps))) * GEST, g = c => k.H[i + c] < 0 ? null : k.H[i + c]; const face = g(2) === null ? null : Object.fromEntries(FACE.map((q, c) => [q, g(2 + c) || 0])), L = g(0), R = g(1); return face || L !== null || R !== null ? { at: performance.now(), hand: { L, R }, face } : null;
}

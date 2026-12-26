// Correcciones sobre una coreografía ya grabada, sin repetirla entera. k se modifica en el sitio.
import { NJ } from './body.js';
import { FPS, poseAt, rootAt } from './choreo.js';
const S = NJ * 3, bell = x => { x = Math.min(1, Math.max(0, x)); return x * x * (3 - 2 * x); };
export const copyTake = k => ({ ...k, P: k.P.slice(), X: k.X.slice(), Y: k.Y.slice(), ...(k.G ? { G: k.G.slice() } : {}) });
/** Cambia la postura del segundo t; se entra y se sale de ella poco a poco. */
export function setPose(k, t, pose, before = .45, after = .5) {
  for (let i = Math.max(0, Math.floor((t - before) * FPS)); i < Math.min(k.n, (t + after) * FPS); i++) { const d = i / FPS - t, w = d < 0 ? bell(1 + d / before) : bell((after - d) / (after - .15)); for (let q = 0; q < S; q++) k.P[i * S + q] += (pose[q] - k.P[i * S + q]) * w; k.Y[i] *= 1 - w; }
}
/** Sustituye el tramo [a, b] por lo grabado en r, que empieza en el segundo from del baile. */
export function setPart(k, r, a, b, from) {
  const edge = .25, p = new Float32Array(S), i0 = Math.max(0, Math.floor(a * FPS)), x0 = rootAt(k, a), r0 = rootAt(r, a - from);
  for (let i = i0; i < Math.min(k.n, b * FPS); i++) {
    const t = i / FPS, w = bell((t - a) / edge) * bell((b - t) / edge), [x, y, g] = rootAt(r, t - from); poseAt(r, t - from, p);
    for (let q = 0; q < S; q++) { if (!r.legs && k.legs && q >= 39) continue; k.P[i * S + q] += (p[q] - k.P[i * S + q]) * w; }
    k.X[i] += (x0[0] + x - r0[0] - k.X[i]) * w; k.Y[i] += (y - k.Y[i]) * w; if (k.G) k.G[i] += (x0[2] * g / r0[2] - k.G[i]) * w;
  }
}

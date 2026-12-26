// Golpes con el brazo: los reconoce por la velocidad de la muñeca respecto al hombro y avisa cuando llega a su punto más rápido.
import { J } from './body.js';
const ARMS = [['R', 1, J.wrR, J.shR], ['L', -1, J.wrL, J.shL]];
export class Swing {
  constructor() { this.arm = { R: {}, L: {} }; this.quiet = -9; }
  /** f: persona; t: segundos; ease: 1 normal, menos de 1 basta con un gesto más suave. Devuelve { t, v, side, high } o null. */
  see(f, t, ease = 1) {
    const dt = t - (this.t ?? t); this.t = t; let best = null; const min = 2.1 * ease;
    for (const [k, side, w, s] of ARMS) {
      const a = this.arm[k], now = [0, 1, 2].map(i => (f.p[w * 3 + i] - f.p[s * 3 + i]) * (i === 2 ? .6 : 1)), was = a.p; a.p = now; if (f.v[w] < .35 || !was || dt <= .004 || dt > .3) { a.top = 0; continue; }
      const v = Math.hypot(now[0] - was[0], now[1] - was[1], now[2] - was[2]) / dt; if (v > min && v > (a.top || 0)) { a.top = v; a.at = t - dt / 2; a.high = now[1] > .05; }
      if (a.top && (v < a.top * .8 || t - a.at > .1)) { if (t > this.quiet && (!best || a.top > best.v)) best = { t: a.at, v: a.top, side, high: a.high }; a.top = 0; }
    }
    if (best) this.quiet = t + .22; return best;
  }
}

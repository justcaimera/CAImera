// De la postura a acciones de juego: zancadas, saltos, agacharse, inclinarse y cuánto se mueve alguien.
import { J } from './body.js';
const WATCH = [J.elL, J.elR, J.wrL, J.wrR, J.knL, J.knR, J.anL, J.anR];
export class Motion {
  constructor() { this.steps = []; this.side = 0; this.jumpAt = this.duckAt = -9; this.ducking = this.air = false; this.lean = this.energy = this.rise = 0; this.base = null; }
  /** f: persona detectada; t: segundos del juego; ease: 1 normal, menos de 1 más fácil; pace: velocidad del reloj del juego. */
  see(f, t, ease = 1, pace = 1) {
    const dt = this.t === undefined ? 0 : t - this.t; if (dt < 0 || dt > 1) { this.prev = null; } this.t = t; this.pace = pace; const v = f.v, y = i => f.p[i * 3 + 1];
    // zancadas: una rodilla sube por encima de la otra, y luego al revés (sin piernas a la vista, los brazos)
    const legs = v[J.knL] > .5 && v[J.knR] > .5, d = legs ? y(J.knL) - y(J.knR) : (y(J.wrL) - y(J.wrR)) * .4, h = .05 * ease; if (Math.abs(d) > h && Math.sign(d) !== this.side) { this.side = Math.sign(d); this.steps.push(t); } while (this.steps.length && this.steps[0] < t - 1.3) this.steps.shift();
    // altura de la cadera frente a la habitual, medida en torsos
    const s = this.size = this.size ? this.size + (f.scale - this.size) * Math.min(1, Math.max(0, dt) * 1.2) : f.scale; if (this.base === null) this.base = f.hy; const up = this.rise = (this.base - f.hy) / s; this.base += (f.hy - this.base) * Math.min(1, Math.max(0, dt) * (Math.abs(up) < .13 ? 1.4 : .16));
    const air = up > .2 * ease; if (air && !this.air) this.jumpAt = t; this.air = air; this.ducking = up < -.32 * ease; if (this.ducking) this.duckAt = t;
    this.lean = (f.sx - f.hx) / s;
    if (this.prev && dt > 0) { let e = 0, n = 0; for (const i of WATCH) { if (v[i] < .5) continue; e += Math.hypot(f.p[i * 3] - this.prev[i * 3], f.p[i * 3 + 1] - this.prev[i * 3 + 1]) / dt; n++; } if (n) this.energy += (e / n * pace - this.energy) * (1 - Math.exp(-dt / .18)); }
    this.prev = f.p;
  }
  /** Zancadas por segundo. */
  cadence(t) { const n = this.steps.length; return n < 2 || t - this.steps[n - 1] > .75 ? 0 : (n - 1) / Math.max(.25, this.steps[n - 1] - this.steps[0]) * (this.pace || 1); }
}

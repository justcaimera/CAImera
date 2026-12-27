// Gestos de juego sobre Motion: además de saltos, agachadas y zancadas, reconoce pasos a los lados, golpes, brazos arriba y lanzamientos.
import { J } from './body.js';
import { Motion } from './motion.js';
import { Swing } from './swing.js';

export class Moves extends Motion {
  constructor() { super(); this.sw = new Swing(); this.off = 0; this.at = { left: -9, right: -9, arms: -9, punch: -9, guard: -9 }; this.hands = 0; this.lifts = {}; this.on = {}; this.high = -1; }
  /** Avisa con fn cuando ocurre algo: punch, lift (la mano sube deprisa) o chop (baja deprisa tras cargar). */
  see(f, t, ease = 1, pace = 1) {
    const dt = Math.max(0, Math.min(.3, t - (this.tt ?? t))); this.tt = t; super.see(f, t, ease, pace); const s = this.size, y = i => f.p[i * 3 + 1], X = i => f.p[i * 3], v = f.v;
    // desplazamiento lateral, en torsos, respecto al sitio habitual
    this.bx ??= f.hx; const off = this.off = (f.hx - this.bx) / s; this.bx += (f.hx - this.bx) * Math.min(1, dt * (Math.abs(off) < .22 ? 1.2 : .1));
    const m = Math.abs(off) / .34 > Math.abs(this.lean) / .3 ? off / .34 : this.lean / .3; this.side2 = Math.abs(m) > ease ? Math.sign(m) : 0; if (this.side2) this.at[this.side2 < 0 ? 'left' : 'right'] = t;
    const sh = (y(J.shL) + y(J.shR)) / 2, wl = v[J.wrL] > .35 ? y(J.wrL) - sh : -.5, wr = v[J.wrR] > .35 ? y(J.wrR) - sh : -.5; if (wl > .2 && wr > .2) this.at.arms = t;
    if (wl > -.12 && wr > -.12 && wl < .34 && wr < .34 && Math.abs(X(J.wrL) - X(J.nose)) < .24 && Math.abs(X(J.wrR) - X(J.nose)) < .24) this.at.guard = t;
    const h = Math.max(wl, wr), dh = dt > .004 ? (h - this.high) / dt : 0; this.high = h; this.vh = dh;
    const p = this.sw.see(f, t, ease * .8 * (this.gentle || 1) / pace); if (p) { this.at.punch = p.t; this.on.punch?.(p, t); }
    // carga: lo más alto de la mano en el último segundo y pico
    this.load = Math.max(h, (this.load ?? h) - dt * .22); const L = this.lifts;
    if (h < Math.min(-.28, (this.liftAt ?? -.1) - .1)) L.low = t; if (L.low > t - .7 && h > (this.liftAt ?? -.1)) { const up = Math.max(.4, (h + .28) / Math.max(.06, t - L.low)), side = wr > wl ? 1 : -1; L.low = -9; this.on.lift?.({ t, v: up, side }, t); }
    if (h > -.12) L.up = t; if (L.up > t - .8 && h < -.32 && dh < -.5) { L.up = -9; this.on.chop?.({ t, power: this.load }, t); this.load = h; }
  }
}
export const ACTIONS = {
  jump: { name: 'Salta', at: m => m.jumpAt }, duck: { name: 'Agáchate', at: m => m.duckAt }, left: { name: 'Izquierda', at: m => m.at.left }, right: { name: 'Derecha', at: m => m.at.right },
  punch: { name: 'Golpea', at: m => m.at.punch }, arms: { name: 'Brazos arriba', at: m => m.at.arms }, run: { name: 'Corre', at: (m, t) => m.cadence(t) > 1 ? t : -9 },
};

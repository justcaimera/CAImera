// Desplazamiento de quien juega por la habitación: a los lados (metros) y cerca o lejos (tamaño respecto al inicial).
/** Lo que se ve de grande una persona, en alturas de imagen por metro, y su posición lateral real. */
export const magOf = f => f.mag || f.scale * 2, sideOf = f => f.wx ?? (f.hx - .889) / magOf(f);
const clamp = (x, a, b) => Math.min(b, Math.max(a, x));
/** Deja pasar los movimientos normales en proporción y frena suavemente al acercarse al límite. */
export const soft = (v, lim) => { const k = Math.abs(v) / lim; return k <= .6 ? v : Math.sign(v) * lim * (.6 + .4 * Math.tanh((k - .6) / .4)); };
export class Walk {
  constructor() { this.x = this.vx = 0; this.g = this.vg = 1; this.fwd = this.vfwd = 0; this.x0 = this.m0 = null; }
  /** t: segundos del juego. Antes de empezar (t < 0) se aprende el sitio de cada uno; después queda fijo. */
  /** Valores para dibujar (vx, vg, vfwd): se acercan a los medidos en cada imagen, sin los saltos de la cámara. */
  step(dt) { const k = 1 - Math.exp(-dt / .05); this.vx += (this.x - this.vx) * k; this.vg += (this.g - this.vg) * k; this.vfwd += (this.fwd - this.vfwd) * k; }
  see(f, t) {
    const m = magOf(f), x = sideOf(f), dt = clamp(t - (this.t ?? t), 0, .3); this.t = t;
    if (this.m0 === null) { this.m0 = this.m = m; this.x0 = this.sx = x; } const k = 1 - Math.exp(-dt / .12); this.m += (m - this.m) * k; this.sx += (x - this.sx) * k;
    if (t < 0) { const q = 1 - Math.exp(-dt / .5); this.m0 += (m - this.m0) * q; this.x0 += (x - this.x0) * q; }
    this.g = clamp(this.m / this.m0, .4, 2.5); this.x = this.sx - this.x0; this.fwd = 1.1 / this.m0 * (1 - 1 / this.g); // metros hacia la cámara
  }
}

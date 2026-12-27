// Dificultad automática: afloja si fallas mucho y aprieta si vas sobrado. Recuerda por dónde ibas en cada juego.
import { ls } from './store.js';
// De Peques (-1) a Difícil (2).
export const STEPS = ['peque', 'facil', 'normal', 'dificil'];
const cl = r => Math.max(-1, Math.min(2, r)), read = (ch, game) => { const v = ls.get('skill', {})[ch.id]?.[game]; return Number.isFinite(v) ? cl(v) : ch.kid ? -.7 : 1; };
/** Nivel con el que se empieza. */
export const levelOf = (ch, game) => STEPS[Math.round(read(ch, game)) + 1];
export class Auto {
  constructor(ch, game) { this.ch = ch; this.game = game; this.r = read(ch, game); this.i = Math.round(this.r); this.n = this.bad = 0; }
  get lv() { return STEPS[this.i + 1]; }
  /** ok: acierto claro (true) o fallo (false). Con unos dos aciertos por fallo se queda como está. Devuelve si ha cambiado de nivel. */
  hit(ok) { this.n++; this.bad = ok ? 0 : this.bad + 1; this.r = cl(this.r + (ok ? .04 : this.bad > 2 ? -.25 : -.085)); // tres fallos seguidos: afloja deprisa
    const was = this.i; while (this.r > this.i + .6 && this.i < 2) this.i++; while (this.r < this.i - .6 && this.i > -1) this.i--; return was !== this.i; }
  /** Al terminar, la puntuación también cuenta: así funciona en los juegos con pocos aciertos y fallos. */
  end(score) { if (score > 8200) this.r = cl(this.r + .3); else if (score < 2200) this.r = cl(this.r - .4); const s = ls.get('skill', {}); (s[this.ch.id] ||= {})[this.game] = +this.r.toFixed(2); ls.set('skill', s); return STEPS[Math.round(this.r) + 1]; }
}

// Dificultad automática: afloja si fallas mucho y aprieta si vas sobrado. Recuerda por dónde ibas en cada juego.
import { ls } from './store.js';
export const STEPS = ['facil', 'normal', 'dificil'];
const cl = r => Math.max(0, Math.min(2, r)), read = (ch, game) => { const v = ls.get('skill', {})[ch.id]?.[game]; return Number.isFinite(v) ? cl(v) : ch.kid ? .3 : 1; };
/** Nivel con el que se empieza. */
export const levelOf = (ch, game) => STEPS[Math.round(read(ch, game))];
export class Auto {
  constructor(ch, game) { this.ch = ch; this.game = game; this.r = read(ch, game); this.i = Math.round(this.r); this.n = 0; }
  get lv() { return STEPS[this.i]; }
  /** ok: acierto claro (true) o fallo (false). Con unos dos aciertos por fallo se queda como está. Devuelve si ha cambiado de nivel. */
  hit(ok) { this.n++; this.r = cl(this.r + (ok ? .04 : -.085)); const was = this.i; while (this.r > this.i + .6 && this.i < 2) this.i++; while (this.r < this.i - .6 && this.i > 0) this.i--; return was !== this.i; }
  /** Al terminar, la puntuación también cuenta: así funciona en los juegos con pocos aciertos y fallos. */
  end(score) { if (score > 8200) this.r = cl(this.r + .3); else if (score < 2200) this.r = cl(this.r - .4); const s = ls.get('skill', {}); (s[this.ch.id] ||= {})[this.game] = +this.r.toFixed(2); ls.set('skill', s); return STEPS[Math.round(this.r)]; }
}

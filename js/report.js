// Informe de la partida: qué ha detectado la cámara, qué ha fallado y si iba fluido. Sin imágenes, nombres ni datos personales.
import { Moves } from './moves.js';
import { legsVisible } from './body.js';
import { WARN } from './watch.js';
const LOOK = { golpes: m => m.at.punch, saltos: m => m.jumpAt, agachadas: m => m.duckAt, 'pasos a la izquierda': m => m.at.left, 'pasos a la derecha': m => m.at.right, 'brazos arriba': m => m.at.arms };
const GOOD = /perfect|super|gold/, BAD = /miss/, CUE = /^(¡(AG[ÁA]CHATE|SALTA|GOLPEA|AHORA)|.*[←→])/i, num = n => String(Math.round(n)).replace(/\B(?=(\d{3})+$)/g, '.');
export class Report {
  constructor(n) { this.t0 = performance.now(); this.frames = this.draws = 0; this.slow = 0; this.p = Array.from({ length: n }, () => ({ m: new Moves(), last: {}, n: {}, seen: 0, legs: 0, size: 0, good: 0, bad: 0, why: {}, x0: 9, x1: -9 })); }
  see(i, f, t) {
    const p = this.p[i]; if (!p) return; p.seen++; if (legsVisible(f)) p.legs++; p.size += f.scale; p.m.see(f, t); if (t < 0) return;
    for (const k in LOOK) { const a = LOOK[k](p.m); if (a > (p.last[k] ?? -9) + .55 && a > 0) p.n[k] = (p.n[k] || 0) + 1; if (a > (p.last[k] ?? -9)) p.last[k] = a; }
  }
  /** Mensaje que ve el jugador: sirve para contar aciertos y fallos en cualquier juego. Devuelve true, false o null. */
  feed(i, cls, text, tip) { const p = this.p[Math.max(0, i)]; if (!p || CUE.test(text)) return null; if (BAD.test(cls)) { p.bad++; const k = (tip || text).slice(0, 60); p.why[k] = (p.why[k] || 0) + 1; return false; } if (GOOD.test(cls)) { p.good++; return true; } return null; }
  text(o) {
    const s = Math.max(1, o.secs), L = ['Just cAImera, informe de partida', `Juego: ${o.name}. Resultado: ${num(o.score)} de 10.000`, `Duración: ${Math.round(s)} s. Jugadores: ${this.p.length}. Dificultad: ${o.levels.join(', ')}`];
    this.p.forEach((p, i) => { const f = Math.max(1, this.frames), n = Object.entries(p.n).map(([k, v]) => `${v} ${k}`).join(', '), w = Object.entries(p.why).sort((a, b) => b[1] - a[1]).slice(0, 4).map(([k, v]) => `«${k}» ×${v}`).join(', '); L.push('', `JUGADOR ${i + 1}`, `Detectado: ${n || 'ningún movimiento'}`, `Aciertos: ${p.good}. Fallos: ${p.bad}${w ? `. Más repetidos: ${w}` : ''}`, `Visible el ${Math.round(p.seen / f * 100)} % del tiempo, pies el ${Math.round(p.legs / Math.max(1, p.seen) * 100)} %. Tamaño en la imagen: ${Math.round(p.size / Math.max(1, p.seen) * 100)} %`); });
    const av = o.lum.length ? Math.round(o.lum.reduce((a, b) => a + b, 0) / o.lum.length) : null, w = Object.entries(o.warn).map(([k, v]) => `${WARN[k]} ×${v}`).join(', '), wall = Math.max(1, (o.now - this.t0) / 1000);
    L.push('', 'EQUIPO', `Cámara: ${o.cam}, ${Math.round(this.frames / wall)} análisis por segundo, ${Math.round(o.lag * 1000)} ms de retraso${o.cal ? ' (calibrado)' : ''}${av === null ? '' : `, luz ${av} de 255`}`, `Dibujo: ${Math.round(1 / Math.max(.001, o.slow))} imágenes por segundo, efectos ${o.gfx}`, `Navegador: ${browser()}. Pantalla: ${innerWidth}×${innerHeight}`, `Avisos de cámara: ${w || 'ninguno'}`); return L.join('\n');
  }
}
function browser() { const u = navigator.userAgent, b = [['Edg', 'Edge'], ['OPR', 'Opera'], ['Firefox', 'Firefox'], ['Chrome', 'Chrome'], ['Version', 'Safari']].map(([k, n]) => [n, u.match(new RegExp(k + '/(\\d+)'))?.[1]]).find(q => q[1]) || ['otro', '']; return `${b.join(' ')} en ${/Android/.test(u) ? 'Android' : /iPhone|iPad/.test(u) ? 'iOS' : /Windows/.test(u) ? 'Windows' : /Mac/.test(u) ? 'Mac' : /CrOS/.test(u) ? 'ChromeOS' : 'Linux'}`; }

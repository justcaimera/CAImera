// Calibración: se suben y bajan los brazos al ritmo, y del desfase con la guía sale el retraso real de la cámara.
import { poseFromAngles, J } from './body.js';
export const BEAT = 1, SECS = 12, FROM = 2; // un movimiento por segundo; los 2 primeros no cuentan
const lift = t => .5 - .5 * Math.cos(Math.PI * Math.max(0, t) / BEAT); // 0 abajo, 1 arriba
export const guide = t => { const a = 25 + 135 * lift(t); return poseFromAngles({ aR: [a, a + 5], aL: [a, a + 5], lR: [14, 8], lL: [14, 8] }); };
export const height = p => (p[J.wrL * 3 + 1] + p[J.wrR * 3 + 1] - p[J.shL * 3 + 1] - p[J.shR * 3 + 1]) / 2;
/** samples: [{t, y}]. Devuelve el retraso en segundos, o null si no se ha seguido el ritmo. */
export function measure(samples) {
  const S = samples.filter(s => s.t >= FROM && s.t <= SECS); if (S.length < 25) return null;
  const fit = f => { // ajuste por mínimos cuadrados de media + seno + coseno
    const w = Math.PI / BEAT, m = [[0, 0, 0], [0, 0, 0], [0, 0, 0]], v = [0, 0, 0]; for (const s of S) { const b = [1, Math.cos(w * s.t), Math.sin(w * s.t)], y = f(s); for (let i = 0; i < 3; i++) { v[i] += b[i] * y; for (let j = 0; j < 3; j++) m[i][j] += b[i] * b[j]; } }
    for (let i = 0; i < 3; i++) for (let r = 0; r < 3; r++) if (r !== i) { const k = m[r][i] / m[i][i]; for (let c = 0; c < 3; c++) m[r][c] -= k * m[i][c]; v[r] -= k * v[i]; }
    const q = v.map((x, i) => x / m[i][i]); let e = 0, tot = 0; for (const s of S) { const y = f(s), g = q[0] + q[1] * Math.cos(w * s.t) + q[2] * Math.sin(w * s.t); e += (y - g) ** 2; tot += (y - q[0]) ** 2; }
    return { amp: Math.hypot(q[1], q[2]), ph: Math.atan2(q[2], q[1]) / w, r2: 1 - e / (tot || 1) };
  };
  const me = fit(s => s.y), ref = fit(s => height(guide(s.t))); if (me.amp < ref.amp * .3 || me.r2 < .5) return null;
  let d = me.ph - ref.ph; while (d > BEAT) d -= 2 * BEAT; while (d < -BEAT) d += 2 * BEAT; return Math.abs(d) > .7 ? null : d;
}

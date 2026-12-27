// Repetición al acabar un baile: tu personaje con tus mejores pasos, vistos desde varios ángulos.
// Se dibuja con los movimientos medidos durante la partida, que se olvidan al salir; la cámara nunca aparece.
const mix = (a, b, u) => a + (b - a) * u, smooth = u => { u = Math.min(1, Math.max(0, u)); return u * u * (3 - 2 * u); }, out = new Float32Array(63);
/** Ángulos: posición y mirada al empezar y al terminar, respecto al personaje; alturas para un adulto. */
const SHOTS = [
  { name: 'De frente', a: [[.5, 1.5, 4.7], [0, 1, 0]], b: [[-.3, 1.2, 3.7], [0, 1.02, 0]] }, { name: 'Desde abajo', a: [[-1.5, .35, 3.1], [0, 1.05, 0]], b: [[-.7, .45, 3], [0, 1.1, 0]] },
  { name: 'Desde la izquierda', a: [[-3, 1.5, 2.7], [0, 1, 0]], b: [[-2.3, 1.3, 2.9], [0, 1.05, 0]] }, { name: 'Primer plano', a: [[.6, 1.5, 2.7], [0, 1.2, 0]], b: [[.2, 1.4, 2.3], [0, 1.25, 0]] },
  { name: 'Desde arriba', a: [[2.2, 3.2, 3.6], [0, .85, 0]], b: [[1.2, 2.9, 3.9], [0, .9, 0]] }, { name: 'Desde la derecha', a: [[2.3, 1.2, 3], [0, 1.02, 0]], b: [[3, 1.5, 2.6], [0, 1, 0]] },
];
export const PRE = 1.35;
/** Guarda lo que han hecho los jugadores alrededor de un paso recién puntuado. */
export function keep(list, ps, who, t, s, name, gold) {
  const same = list.find(c => Math.abs(c.t - t) < 1.2); if (same) { const n = w => list.filter(c => c.who === w).length; if (same.s > s || same.s === s && n(who) >= n(same.who)) return; list.splice(list.indexOf(same), 1); }
  const H = ps.map(p => p.hist.filter(h => h.t > t - PRE - .15).map(h => ({ t: h.t, p: h.p, x: h.x, g: h.g }))); if (H[who].length < 8 || H[who][0].t > t - .7) return;
  list.push({ t, who, s: s + (gold ? .1 : 0), name, H }); if (list.length > 6) list.splice(list.reduce((m, c, i) => c.s < list[m].s ? i : m, 0), 1);
}
function at(H, t) { if (!H.length) return null; let i = 0; while (i < H.length - 1 && H[i + 1].t <= t) i++; const a = H[i], b = H[Math.min(H.length - 1, i + 1)], u = b.t > a.t ? Math.min(1, Math.max(0, (t - a.t) / (b.t - a.t))) : 0; for (let q = 0; q < 63; q++) out[q] = mix(a.p[q], b.p[q], u); return [out, mix(a.x, b.x, u), mix(a.g, b.g, u)]; }
/** x: { stage, clips, c, sound(clip), info(clip, i, n, toma), end(), idle }. Devuelve { tick(dt), next(), stop() }. */
export function replay({ stage, clips, k, sound, info, end, idle }) {
  const L = [...clips].sort((a, b) => a.t - b.t), n = L.length; let i = -1, u = 0, len = 0, hit = false, closed = false; stage.scene.background = stage.u.a.value.clone();
  const go = d => { i += d; if (i >= n) { closed = true; stage.view = null; stage.scene.background = null; return end(); } const c = L[i]; u = 0; hit = false; len = Math.min(PRE + .55, c.H[c.who].at(-1).t - c.t + PRE + .12); for (const a of stage.cast) a.life.reset(); sound(c); info(c, i, n, SHOTS[i % SHOTS.length].name); };
  go(1);
  return { next: () => { if (!closed) go(1); }, stop() { closed = true; stage.view = null; stage.scene.background = null; }, tick(dt) {
    if (closed) return; u += dt; if (u > len) return go(1); const c = L[i], t = c.t - PRE + u, S = SHOTS[i % SHOTS.length], e = smooth(u / len), w = stage.cast[c.who], q = w.char.kid ? .74 : 1, X = w.root.position.x, Z = Math.min(.8, w.root.position.z), P = (a, b, far) => a.map((v, j) => mix(v, b[j], e) * (j === 1 || far ? q ** (j === 1 ? 1 : .8) : 1));
    c.H.forEach((H, j) => { const r = at(H, t) || [idle, 0, 1]; stage.poseOne(j, r[0], r[1], 0, r[2]); });
    this.fx = (this.fx ?? X) + (X - (this.fx ?? X)) * Math.min(1, dt * 4); if (this.ci !== i) { this.ci = i; this.fx = X; } const pos = P(S.a[0], S.b[0], true), look = P(S.a[1], S.b[1]); stage.view = { pos: [pos[0] + this.fx, pos[1], pos[2] + Z], look: [look[0] + this.fx, look[1], look[2] + Z], still: true };
    if (!hit && t >= c.t) { hit = true; stage.show.hit(1, c.s > 1); stage.burst(35); }
  } };
}

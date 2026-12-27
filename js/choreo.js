// De grabación en bruto a coreografía: limpieza, detección de pasos y puntuación.
import { J, NJ, REST, LEGS, sub, norm, jt } from './body.js';
import { magOf, sideOf } from './walk.js';
import { refine, lengths, gestures, gestureAt, GEST } from './refine.js';

export const FPS = 30;

// ---------- limpieza
function smooth(a, n, stride, off, sigma) {
  const r = Math.ceil(sigma * 3), k = [], out = new Float32Array(n);
  let s = 0; for (let i = -r; i <= r; i++) { const w = Math.exp(-i * i / (2 * sigma * sigma)); k.push(w); s += w; }
  for (let i = 0; i < n; i++) {
    let v = 0; for (let q = -r; q <= r; q++) v += k[q + r] * a[Math.min(n - 1, Math.max(0, i + q)) * stride + off];
    out[i] = v / s;
  }
  for (let i = 0; i < n; i++) a[i * stride + off] = out[i];
}
const median = a => { const b = [...a].sort((x, y) => x - y); return b.length ? b[b.length >> 1] : 0; };

/** samples: [{t, f}] con f = fromMediaPipe(). Devuelve { n, P, X, Y, legs, quality }. */
export function buildTake(samples, duration) {
  const n = Math.max(2, Math.round(duration * FPS)), good = samples.filter(s => s.f);
  if (good.length < 10) return null;
  const P = new Float32Array(n * NJ * 3), X = new Float32Array(n), Y = new Float32Array(n), G = new Float32Array(n);
  const resample = (keys, get, set) => {
    if (!keys.length) return false;
    let k = 0;
    for (let i = 0; i < n; i++) {
      const t = i / FPS;
      while (k < keys.length - 1 && keys[k + 1].t <= t) k++;
      const a = keys[k], b = keys[Math.min(keys.length - 1, k + 1)];
      const u = b.t > a.t ? Math.min(1, Math.max(0, (t - a.t) / (b.t - a.t))) : 0;
      set(i, get(a.f) * (1 - u) + get(b.f) * u);
    }
    return true;
  };
  const legs = LEGS.every(j => good.filter(s => s.f.v[j] > 0.5).length > good.length * 0.5);
  for (let j = 0; j < NJ; j++) {
    const leg = j >= J.knL;
    const T = good.map(s => s.t), V = good.map(s => s.f.v[j]);
    for (let c = 0; c < 3; c++) {
      const o = j * 3 + c; if (leg && !legs) { for (let i = 0; i < n; i++) P[i * NJ * 3 + o] = REST[o]; continue; }
      const z = c === 2 ? 2 : 1, q = refine(T, good.map(s => s.f.p[o]), V, n, FPS, .045 * z, .13 * z); for (let i = 0; i < n; i++) P[i * NJ * 3 + o] = q[i];
    }
  }
  lengths(P, n, NJ, [[J.shL, J.elL, J.wrL, J.haL], [J.shR, J.elR, J.wrR, J.haR], [J.elL, J.wrL, J.haL], [J.elR, J.wrR, J.haR], ...(legs ? [[J.hipL, J.knL, J.anL, J.heL, J.toL], [J.hipR, J.knR, J.anR, J.heR, J.toR], [J.knL, J.anL, J.heL, J.toL], [J.knR, J.anR, J.heR, J.toR]] : [])], .7);
  for (let j = J.elL; j < NJ; j++) if (legs || j < J.knL) smooth(P, n, NJ * 3, j * 3 + 2, 2);
  // desplazamiento: a los lados en metros, y cerca o lejos como tamaño respecto al del principio (1)
  const mg = good.map(s => magOf(s.f)), t0 = good[0].t, first = mg.filter((_, i) => good[i].t < t0 + 1.2), m0 = median(first.length > 4 ? first : mg), mx = median(good.map(s => sideOf(s.f)));
  const near3 = (a, i) => median([a[Math.max(0, i - 1)], a[i], a[Math.min(a.length - 1, i + 1)]]);
  resample(good.map((s, i) => ({ t: s.t, f: Math.log(near3(mg, i) / m0) })), v => v, (i, v) => { G[i] = Math.max(-0.9, Math.min(0.9, v)); }); smooth(G, n, 1, 0, 5);
  resample(good, f => sideOf(f) - mx, (i, v) => { X[i] = Math.max(-1.8, Math.min(1.8, v)); });
  smooth(X, n, 1, 0, 3); for (let i = 0; i < n; i++) G[i] = Math.exp(G[i]);
  if (legs) {
    // al acercarse, los pies bajan en la imagen: se descuenta para que andar no parezca un salto
    const fs = good.map(s => s.f.foot), am = mg.reduce((a, b) => a + b) / mg.length, af = fs.reduce((a, b) => a + b) / fs.length; let sxy = 0, sxx = 0; mg.forEach((m, i) => { sxy += (m - am) * (fs[i] - af); sxx += (m - am) ** 2; });
    const slope = Math.sqrt(sxx / mg.length) > .05 * am ? Math.max(0, Math.min(2, sxy / sxx)) : 0;
    resample(good, f => f.foot, (i, v) => { Y[i] = v; });
    smooth(Y, n, 1, 0, 1.5); for (let i = 0; i < n; i++) Y[i] = (Y[i] - slope * (G[i] * m0 - am)) / (G[i] * m0);
    const raw = Y.slice();
    for (let i = 0; i < n; i++) {
      const base = median(raw.subarray(Math.max(0, i - 30), Math.min(n, i + 31)));
      Y[i] = Math.min(0.6, Math.max(0, base - raw[i] - 0.05));
    }
    smooth(Y, n, 1, 0, 1.2);
  }
  const H = gestures(samples, n, FPS); return { n, P, X, Y, G, ...(H ? { H } : {}), legs, quality: good.length / samples.length };
}

/**
 * Movimiento más natural para el muñeco: quita los gestos pequeños y nerviosos y frena los tirones, sin retrasar el baile.
 * level: 0 tal como se midió, 1 natural, 2 suave. Devuelve una copia.
 */
export function soften(k, level = 2) {
  if (!level) return { ...k, soft: 0 }; const S = NJ * 3, n = k.n, copy = (a, s) => { const b = Float32Array.from(a); smooth(b, n, 1, 0, s); return b; }, P = Float32Array.from(k.P), W = Float32Array.from(k.P), A = [0, 2.4, 4][level], B = [0, 4.5, 7.5][level], V = [9, 4.2, 2.8][level], mix = new Float32Array(n);
  for (let q = 0; q < S; q++) { smooth(P, n, S, q, A); smooth(W, n, S, q, B); }
  for (let j = 0; j < NJ; j++) { // donde aun así va demasiado deprisa, se usa el alisado ancho
    for (let i = 0; i < n; i++) { const a = Math.max(0, i - 1) * S + j * 3, b = Math.min(n - 1, i + 1) * S + j * 3; mix[i] = Math.min(1, Math.max(0, (Math.hypot(P[b] - P[a], P[b + 1] - P[a + 1]) * FPS / 2 - V) / (V * .6))); } smooth(mix, n, 1, 0, 4);
    for (let i = 0; i < n; i++) for (let c = 0; c < 3; c++) { const o = i * S + j * 3 + c; P[o] += (W[o] - P[o]) * mix[i]; }
  }
  const out = { ...k, P, X: copy(k.X, level * 2.5), soft: level }, Y = Float32Array.from(k.Y, v => v < .05 ? 0 : v); smooth(Y, n, 1, 0, level); out.Y = Y; if (k.G) out.G = copy(k.G, level * 4);
  if (k.H) { const H = out.H = Float32Array.from(k.H), R = level * 3; for (let c = 0; c < 5; c++) for (let i = 0; i < n; i++) { if (k.H[i * GEST + c] < 0) continue; let s = 0, m = 0; for (let q = Math.max(0, i - R); q <= Math.min(n - 1, i + R); q++) { const v = k.H[q * GEST + c]; if (v >= 0) { s += v; m++; } } H[i * GEST + c] = s / m; } } // manos y cara, sin parpadeos
  return out;
}

export function sliceTake(k, t0, t1) {
  const a = Math.round(t0 * FPS), b = Math.max(a + 2, Math.min(k.n, Math.round(t1 * FPS)));
  return { ...k, n: b - a, P: k.P.slice(a * NJ * 3, b * NJ * 3), X: k.X.slice(a, b), Y: k.Y.slice(a, b), ...(k.G ? { G: k.G.slice(a, b) } : {}), ...(k.H ? { H: k.H.slice(a * GEST, b * GEST) } : {}) };
}

/** Manos y cara grabadas, o null. */
export const detailAt = (k, t) => gestureAt(k, t, FPS);
const buf = new Float32Array(NJ * 3);
/** Postura interpolada en el segundo t (el resultado se reutiliza entre llamadas salvo que pases `out`). */
export function poseAt(k, t, out = buf) {
  const x = Math.min(k.n - 1, Math.max(0, t * FPS)), i = Math.floor(x), j = Math.min(k.n - 1, i + 1), u = x - i, S = NJ * 3;
  for (let q = 0; q < S; q++) out[q] = k.P[i * S + q] * (1 - u) + k.P[j * S + q] * u;
  return out;
}
/** [metros a la derecha, altura del salto, tamaño por cercanía]. */
export function rootAt(k, t) {
  const x = Math.min(k.n - 1, Math.max(0, t * FPS)), i = Math.floor(x), j = Math.min(k.n - 1, i + 1), u = x - i;
  return [k.X[i] * (1 - u) + k.X[j] * u, k.Y[i] * (1 - u) + k.Y[j] * u, k.G ? k.G[i] * (1 - u) + k.G[j] * u : 1];
}

// ---------- comparación de posturas por dirección de cada segmento
const LIMBS = [
  [J.shL, J.elL, 1, 0], [J.elL, J.wrL, 1.1, 0], [J.shR, J.elR, 1, 0], [J.elR, J.wrR, 1.1, 0],
  [J.hipL, J.knL, 0.7, 1], [J.knL, J.anL, 0.5, 1], [J.hipR, J.knR, 0.7, 1], [J.knR, J.anR, 0.5, 1],
];
const dirs = p => {
  const o = LIMBS.map(([a, b]) => { const v = sub(jt(p, b), jt(p, a)); v[2] *= 0.6; return norm(v); });
  const h = [0, 1, 2].map(c => (p[J.shL * 3 + c] + p[J.shR * 3 + c] - p[J.hipL * 3 + c] - p[J.hipR * 3 + c]) * (c === 2 ? 0.3 : 1));
  o.push(norm(h)); return o;
};
const ang = (a, b) => Math.acos(Math.max(-1, Math.min(1, a[0] * b[0] + a[1] * b[1] + a[2] * b[2])));
const WT = [...LIMBS.map(l => l[2]), 0.6];
const poseDiff = (A, B) => A.reduce((s, a, i) => s + ang(a, B[i]) * WT[i], 0) / 3;

/** Paso que da el baile entre el movimiento anterior y este, si es grande: { dx, dg, name }. */
export function stepOf(k, T, prevT) {
  const a = rootAt(k, Math.max(0, prevT, T - 2)), b = rootAt(k, T), dx = b[0] - a[0], dg = Math.log(b[2] / a[2]), side = Math.abs(dx) / .6, deep = Math.abs(dg) / .13; if (Math.max(side, deep) < 1) return null;
  return { dx, dg, from: Math.max(0, prevT, T - 2), name: deep >= side ? dg > 0 ? 'Adelante' : 'Atrás' : dx > 0 ? 'Derecha' : 'Izquierda' };
}

/** Encuentra los pasos: momentos en que el cuerpo "llega" a una postura distinta de la anterior. */
export function findMoves(k, density = 1) {
  const gap = [1.4, 0.75, 0.5][density], thr = [0.6, 0.38, 0.25][density], D = [];
  for (let i = 0; i < k.n; i++) D.push(dirs(k.P.subarray(i * NJ * 3, (i + 1) * NJ * 3)));
  const sp = new Float32Array(k.n);
  for (let i = 1; i < k.n; i++) sp[i] = (poseDiff(D[i], D[i - 1]) + Math.abs(k.X[i] - k.X[i - 1]) * .5 + (k.G ? Math.abs(k.G[i] - k.G[i - 1]) : 0)) * FPS;
  smooth(sp, k.n, 1, 0, 3);
  const cand = [], end = k.n - 1;
  for (let i = Math.round(0.7 * FPS); i <= end - 6; i++) if (sp[i] <= sp[i - 1] && sp[i] < sp[i + 1]) cand.push(i);
  const out = []; let prev = D[0], before = D[0];
  for (const i of cand) {
    const last = out[out.length - 1];
    if (last !== undefined && i - last < gap * FPS) {
      if (poseDiff(D[i], before) > poseDiff(D[last], before) * 1.25) { out[out.length - 1] = i; prev = D[i]; }
    } else if (poseDiff(D[i], prev) > thr) { before = prev; out.push(i); prev = D[i]; }
  }
  // tramos largos sin paradas: se añade la postura más distinta
  const full = [];
  let a = 0;
  for (const b of [...out, end]) {
    if (b - a > 4 * FPS) {
      let best = 0, at = -1;
      for (let i = a + FPS; i < b - FPS; i++) { const d = Math.min(poseDiff(D[i], D[a]), poseDiff(D[i], D[b])); if (d > best) { best = d; at = i; } }
      if (best > thr) full.push(at);
    }
    if (b !== end) full.push(b);
    a = b;
  }
  // el paso se marca cuando el cuerpo llega a la postura, no a mitad de la pausa
  const arrive = i => { let pk = i; for (let j = i; j > Math.max(0, i - 20); j--) if (sp[j] > sp[pk]) pk = j; const lim = sp[i] + (sp[pk] - sp[i]) * 0.15; let j = i; while (j > pk && sp[j - 1] <= lim) j--; return j; };
  return full.map(arrive).map((i, q) => ({ t: i / FPS, gold: q === full.length - 1 && full.length > 3 }));
}

// ---------- puntuación
export const RANKS = [
  { min: 0.84, name: '¡PERFECTO!', pts: 1, key: 'perfect' }, { min: 0.7, name: '¡GENIAL!', pts: 0.8, key: 'super' },
  { min: 0.55, name: 'BIEN', pts: 0.55, key: 'good' }, { min: 0.45, name: 'OK', pts: 0.3, key: 'ok' }, { min: -1, name: 'FALLO', pts: 0, key: 'miss' },
];
const REST_D = dirs(REST);

/** Exigencia por nivel: margen en grados sin penalizar, grados hasta 0 puntos y retraso admitido. */
export const LEVELS = {
  peque: { name: 'Peques', free: 30, range: 74, early: -0.5, late: 0.9, walk: 0 },
  facil: { name: 'Fácil', free: 22, range: 66, early: -0.3, late: 0.6, walk: 0 },
  normal: { name: 'Normal', free: 14, range: 60, early: -0.2, late: 0.45, walk: .12 },
  dificil: { name: 'Difícil', free: 8, range: 46, early: -0.15, late: 0.3, walk: .2 },
};
const PART = ['brazo izquierdo', 'antebrazo izquierdo', 'brazo derecho', 'antebrazo derecho', 'muslo izquierdo', 'pierna izquierda', 'muslo derecho', 'pierna derecha', 'cuerpo'];
const GROUP = [0, 0, 1, 1, 2, 2, 3, 3, 4];
/** Consejo corto a partir de lo que apunta cada segmento y lo que debería apuntar. */
function advice(ref, me, w, seen) {
  let best = -1, err = 0; ref.forEach((r, i) => { if (!seen[i]) return; const e = ang(r, me[i]) * w[i]; if (e > err) { err = e; best = i; } });
  if (best < 0) return null;
  const r = ref[best], m = me[best], dx = r[0] - m[0], dy = r[1] - m[1], g = GROUP[best], S = g % 2 ? 'derech' : 'izquierd', out = (g % 2 ? 1 : -1) * dx;
  let text;
  if (g === 4) text = Math.abs(dx) > 0.12 ? `Inclina el cuerpo a la ${dx > 0 ? 'derecha' : 'izquierda'}` : 'Pon el cuerpo más recto';
  else if (g < 2) { const n = best % 2 ? `la mano ${S}a` : `el brazo ${S}o`; text = Math.abs(dy) >= Math.abs(dx) * 0.7 ? `${dy > 0 ? 'Sube' : 'Baja'} más ${n}` : `${out > 0 ? 'Abre' : 'Acerca'} más ${n}`; }
  else text = dy > 0.2 && best % 2 === 0 ? `Levanta más la pierna ${S}a` : `${out > 0 ? 'Abre' : 'Junta'} más la pierna ${S}a`;
  return { part: PART[best], group: g, text };
}

/** history: [{t, p, v}] posturas del jugador. Devuelve { s: 0..1, tip, lag } para el paso situado en T. */
export function judge(k, T, prevT, history, L = LEVELS.normal) {
  const refs = []; for (let dt = -0.4; dt <= 0.1; dt += 0.1) refs.push([T + dt, dirs(poseAt(k, T + dt, new Float32Array(NJ * 3)))]);
  const target = dirs(poseAt(k, T, new Float32Array(NJ * 3)));
  const from = dirs(poseAt(k, Math.max(prevT, T - 1), new Float32Array(NJ * 3)));
  // pesan más las partes del cuerpo que protagonizan el paso
  const w = target.map((d, i) => WT[i] * (0.2 + Math.min(1, ang(d, from[i])) + 0.8 * Math.min(1, ang(d, REST_D[i]))));
  // postura del jugador en t, interpolada entre fotogramas (importa en equipos lentos)
  const near = t => {
    let a = null, b = null; for (const h of history) { if (h.t <= t) a = h; else { b = h; break; } }
    if (!a || !b) { const h = a || b; return h && Math.abs(h.t - t) < 0.15 ? h : null; }
    if (b.t - a.t > 0.6) return null;
    const u = (t - a.t) / (b.t - a.t), A = a.d ||= dirs(a.p), B = b.d ||= dirs(b.p);
    return { v: u < 0.5 ? a.v : b.v, d: A.map((x, i) => norm(x.map((q, c) => q * (1 - u) + B[i][c] * u), x)) };
  };
  let best = 0, bestLag = 0;
  for (let lag = L.early; lag <= L.late + 1e-6; lag += 0.05) { // margen para ir un poco antes o después
    let s = 0;
    for (const [t, ref] of refs) {
      const h = near(t + lag); if (!h) continue;
      const me = h.d || (h.d = dirs(h.p));
      let a = 0, b = 0;
      ref.forEach((r, i) => {
        const Q = LIMBS[i], leg = Q?.[3], seen = !Q || h.v[Q[1]] > 0.4;
        if (leg && (!k.legs || !seen)) return; // piernas fuera de plano: no cuentan
        b += w[i];
        if (seen) a += w[i] * Math.min(1, Math.max(0, 1 - (ang(r, me[i]) * 57.3 - L.free) / L.range));
      });
      s += b ? a / b : 0;
    }
    const v = s / refs.length - Math.abs(lag) * 0.08; if (v > best) { best = v; bestLag = lag; }
  }
  const h = near(T + bestLag); let tip = null;
  if (!h) tip = { part: 'fuera', group: 5, text: 'Ponte donde te vea la cámara' };
  else if (best < 0.7) tip = advice(target, h.d || (h.d = dirs(h.p)), w, target.map((_, i) => { const Q = LIMBS[i]; return !Q || (h.v[Q[1]] > 0.4 && (!Q[3] || k.legs)); }));
  if (h && best >= 0.45 && best < 0.84 && bestLag >= L.late - 0.06) tip = { part: 'tiempo', group: 6, text: 'Adelántate un poco' };
  // si el baile se desplaza, también cuenta (poco) moverse por la habitación
  const st = L.walk && stepOf(k, T, prevT), at = t => { let q = null; for (const h of history) if (h.g && (!q || Math.abs(h.t - t) < Math.abs(q.t - t))) q = h; return q && Math.abs(q.t - t) < .3 ? q : null; }, A = st && at(st.from + bestLag), B = st && at(T + bestLag);
  if (A && B) { const deep = st.name === 'Adelante' || st.name === 'Atrás', want = deep ? st.dg : st.dx, got = deep ? Math.log(B.g / A.g) : B.x - A.x, m = Math.max(0, Math.min(1, got / want / .6)); best *= 1 - L.walk * (1 - m); if (m < .4 && best >= .45) tip = { part: 'sitio', group: 7, text: deep ? `Da un paso ${want > 0 ? 'adelante' : 'atrás'}` : `Muévete a la ${want > 0 ? 'derecha' : 'izquierda'}` }; }
  // en los bailes reales se descuenta lo que sacaría en este paso alguien que no se mueve
  const still = k.still?.[T]?.[L === LEVELS.facil || L === LEVELS.peque ? 0 : L === LEVELS.dificil ? 2 : 1] || 0; if (still > .3 && best < 1) best = Math.max(0, best - (still - .3) * Math.min(1, (1 - best) / (1 - still)));
  return { s: best, tip, lag: bestLag };
}
/** Compara una postura quieta con la del jugador. ref: postura buscada; f: { p, v }. Devuelve { s: 0..1, tip }. */
export function fitPose(ref, f, L = LEVELS.normal) {
  const R = ref.d ||= dirs(ref.p), M = dirs(f.p), w = ref.w ||= R.map((d, i) => WT[i] * (.15 + 1.6 * Math.min(1, ang(d, REST_D[i])))), legs = LIMBS.some((Q, i) => Q[3] && f.v[Q[1]] > .4 && i < 6) && LIMBS.every(Q => !Q[3] || f.v[Q[1]] > .4);
  let a = 0, b = 0, worst = 1; const seen = R.map((r, i) => { const Q = LIMBS[i], on = !Q || f.v[Q[1]] > .4; if (Q?.[3] && !legs) return false; const s = on ? Math.min(1, Math.max(0, 1 - (ang(r, M[i]) * 57.3 - L.free) / L.range)) : 0; a += s * w[i]; b += w[i]; if (w[i] > .3) worst = Math.min(worst, s); return on; });
  // una sola extremidad muy fuera de sitio también tropieza con el muro
  const s = b ? a / b * (.72 + .28 * Math.min(1, worst * 2)) : 0; return { s, tip: advice(R, M, w, seen)?.text || 'Ponte donde te vea la cámara' };
}
export const scoreMove = (k, T, prevT, history, L) => judge(k, T, prevT, history, L).s;
/** Multiplicador por aciertos seguidos. */
export const comboOf = n => n >= 15 ? 2 : n >= 8 ? 1.5 : n >= 4 ? 1.2 : 1;
/** Puntos en bruto de una partida perfecta, para que el máximo sea siempre 10 000. */
export const maxRaw = moves => moves.reduce((s, m, i) => s + (m.gold ? 2 : 1) * comboOf(i + 1), 0) || 1;
export const rankOf = s => RANKS.find(r => s >= r.min);

// De grabación en bruto a coreografía: limpieza, detección de pasos y puntuación.
import { J, NJ, REST, LEGS, sub, norm, jt } from './body.js';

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
  const P = new Float32Array(n * NJ * 3), X = new Float32Array(n), Y = new Float32Array(n);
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
    // los puntos tapados se descartan y se interpolan entre los fiables
    let keys = good.filter(s => s.f.v[j] > 0.35);
    if (keys.length < good.length * 0.1) keys = good;
    for (let c = 0; c < 3; c++) {
      const o = j * 3 + c;
      if (leg && !legs) { for (let i = 0; i < n; i++) P[i * NJ * 3 + o] = REST[o]; continue; }
      const med = keys.map((s, i) => ({ t: s.t, f: median([keys[Math.max(0, i - 1)].f.p[o], s.f.p[o], keys[Math.min(keys.length - 1, i + 1)].f.p[o]]) }));
      resample(med, v => v, (i, v) => { P[i * NJ * 3 + o] = v; });
      smooth(P, n, NJ * 3, o, c === 2 ? 3 : 1.5);
    }
  }
  // desplazamiento lateral y saltos, medidos en la imagen
  const sc = median(good.map(s => s.f.scale)), mx = median(good.map(s => s.f.hx));
  resample(good, f => (f.hx - mx) / sc * 0.5, (i, v) => { X[i] = Math.max(-0.9, Math.min(0.9, v)); });
  smooth(X, n, 1, 0, 3);
  if (legs) {
    resample(good, f => f.foot / sc * 0.5, (i, v) => { Y[i] = v; });
    smooth(Y, n, 1, 0, 1.5);
    const raw = Y.slice();
    for (let i = 0; i < n; i++) {
      const base = median(raw.subarray(Math.max(0, i - 30), Math.min(n, i + 31)));
      Y[i] = Math.min(0.6, Math.max(0, base - raw[i] - 0.05));
    }
    smooth(Y, n, 1, 0, 1.2);
  }
  return { n, P, X, Y, legs, quality: good.length / samples.length };
}

export function sliceTake(k, t0, t1) {
  const a = Math.round(t0 * FPS), b = Math.max(a + 2, Math.min(k.n, Math.round(t1 * FPS)));
  return { ...k, n: b - a, P: k.P.slice(a * NJ * 3, b * NJ * 3), X: k.X.slice(a, b), Y: k.Y.slice(a, b) };
}

const buf = new Float32Array(NJ * 3);
/** Postura interpolada en el segundo t (el resultado se reutiliza entre llamadas salvo que pases `out`). */
export function poseAt(k, t, out = buf) {
  const x = Math.min(k.n - 1, Math.max(0, t * FPS)), i = Math.floor(x), j = Math.min(k.n - 1, i + 1), u = x - i, S = NJ * 3;
  for (let q = 0; q < S; q++) out[q] = k.P[i * S + q] * (1 - u) + k.P[j * S + q] * u;
  return out;
}
export function rootAt(k, t) {
  const x = Math.min(k.n - 1, Math.max(0, t * FPS)), i = Math.floor(x), j = Math.min(k.n - 1, i + 1), u = x - i;
  return [k.X[i] * (1 - u) + k.X[j] * u, k.Y[i] * (1 - u) + k.Y[j] * u];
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

/** Encuentra los pasos: momentos en que el cuerpo "llega" a una postura distinta de la anterior. */
export function findMoves(k, density = 1) {
  const gap = [1.4, 0.75, 0.5][density], thr = [0.6, 0.38, 0.25][density], D = [];
  for (let i = 0; i < k.n; i++) D.push(dirs(k.P.subarray(i * NJ * 3, (i + 1) * NJ * 3)));
  const sp = new Float32Array(k.n);
  for (let i = 1; i < k.n; i++) sp[i] = poseDiff(D[i], D[i - 1]) * FPS;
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
  facil: { name: 'Fácil', free: 22, range: 66, early: -0.3, late: 0.6 },
  normal: { name: 'Normal', free: 14, range: 60, early: -0.2, late: 0.45 },
  dificil: { name: 'Difícil', free: 8, range: 46, early: -0.15, late: 0.3 },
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

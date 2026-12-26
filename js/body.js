// Esqueleto común: conversión de MediaPipe a nuestro formato y cinemática del personaje.
// Todo está en "espacio espejo": x crece hacia la derecha de la pantalla, y hacia arriba,
// z hacia el espectador. Así, la mano derecha de quien baila se ve a la derecha de la pantalla.

const MP = [0, 7, 8, 11, 12, 13, 14, 15, 16, 19, 20, 23, 24, 25, 26, 27, 28, 29, 30, 31, 32];
export const J = { nose: 0, earL: 1, earR: 2, shL: 3, shR: 4, elL: 5, elR: 6, wrL: 7, wrR: 8, haL: 9, haR: 10,
  hipL: 11, hipR: 12, knL: 13, knR: 14, anL: 15, anR: 16, heL: 17, heR: 18, toL: 19, toR: 20 };
export const NJ = MP.length;
const SIZE = [[11, 23], [12, 24], [11, 12], [23, 24], [11, 24], [12, 23], [23, 25], [24, 26], [25, 27], [26, 28]];
const Z = 0.7; // la profundidad que estima una sola cámara tiene ruido: se atenúa

/** Todas las personas del fotograma, sin duplicados y de izquierda a derecha de la pantalla. */
export function peopleFrom(res, aspect) {
  const all = (res.landmarks || []).map((_, i) => fromMediaPipe(res, aspect, i)).filter(Boolean).sort((a, b) => b.scale - a.scale), out = [];
  for (const f of all) if (!out.some(o => Math.abs(o.hx - f.hx) < o.scale * .45)) out.push(f); // a veces el detector ve dos veces a la misma persona
  return out.sort((a, b) => a.hx - b.hx);
}
/** Reparte las personas vistas entre los jugadores según dónde estaba cada uno, conservando el orden. */
export function assign(people, anchors) {
  const n = anchors.length, out = Array(n).fill(null); if (people.length > n) people = [...people].sort((a, b) => b.scale - a.scale).slice(0, n).sort((a, b) => a.hx - b.hx);
  let best = null, cost = Infinity;
  const go = (i, from, acc, c) => { if (c >= cost) return; if (i === people.length) { cost = c; best = acc; return; } for (let k = from; k <= n - (people.length - i); k++) go(i + 1, k + 1, [...acc, k], c + Math.abs(people[i].hx - anchors[k])); };
  go(0, 0, [], 0); best?.forEach((k, i) => { out[k] = people[i]; }); return out;
}

/** Resultado de PoseLandmarker -> { p, v, hx, foot, scale } o null si no hay nadie. */
export function fromMediaPipe(res, aspect, who = 0) {
  const w = res.worldLandmarks?.[who], im = res.landmarks?.[who];
  if (!w || !im) return null;
  const p = new Float32Array(NJ * 3), v = new Float32Array(NJ);
  MP.forEach((m, i) => {
    p[i * 3] = -w[m].x; p[i * 3 + 1] = -w[m].y; p[i * 3 + 2] = -w[m].z * Z;
    const q = im[m], inside = q.x > -0.03 && q.x < 1.03 && q.y > -0.03 && q.y < 1.03;
    v[i] = inside ? (q.visibility ?? 1) : 0;
  });
  const mid = (a, b, k) => (im[a][k] + im[b][k]) / 2;
  const sx = mid(11, 12, 'x') * aspect, sy = mid(11, 12, 'y'), hx = mid(23, 24, 'x') * aspect, hy = mid(23, 24, 'y');
  // tamaño en la imagen frente al tamaño real: así inclinarse, agacharse o girar no parece alejarse
  let a = 0, b = 0; for (const [i, k] of SIZE) { if (Math.min(im[i].visibility ?? 1, im[k].visibility ?? 1) < .5) continue; const W = Math.hypot(w[i].x - w[k].x, w[i].y - w[k].y); a += Math.hypot((im[i].x - im[k].x) * aspect, im[i].y - im[k].y) * W; b += W * W; }
  const scale = Math.max(0.03, Math.hypot(sx - hx, sy - hy)), mag = b > .02 ? Math.max(.05, a / b) : scale * 2;
  return { mag, wx: (aspect / 2 - hx) / mag, p, v, hx: aspect - hx, hy, sx: aspect - sx, sy, foot: Math.max(im[27].y, im[28].y), scale, img: im };
}

export const LEGS = [J.knL, J.knR, J.anL, J.anR];
export const legsVisible = f => LEGS.every(j => f.v[j] > 0.5);
export const armsVisible = f => [J.shL, J.shR, J.elL, J.elR].every(j => f.v[j] > 0.5);

// ---- vectores pequeños
export const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
export const add = (a, b, k = 1) => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k];
export const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
export const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
export const norm = (a, d = [0, 1, 0]) => { const l = Math.hypot(...a); return l > 1e-5 ? [a[0] / l, a[1] / l, a[2] / l] : d; };
export const mid = (a, b) => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2];
export const jt = (p, i) => [p[i * 3], p[i * 3 + 1], p[i * 3 + 2]];

export const DEFAULT_DIMS = { torso: 0.5, shoulder: 0.175, hip: 0.09, upArm: 0.27, foreArm: 0.25, hand: 0.08, thigh: 0.42, shin: 0.42, foot: 0.15, ankle: 0.07, neck: 0.07, head: 0.14 };

/** Aplica las direcciones de los huesos grabados sobre unas proporciones cualesquiera. */
export function solve(p, d = DEFAULT_DIMS) {
  const g = i => jt(p, i), o = {};
  const hm = mid(g(J.hipL), g(J.hipR)), sm = mid(g(J.shL), g(J.shR));
  const up = norm(sub(sm, hm));
  const hd = norm(sub(g(J.hipR), g(J.hipL)), [1, 0, 0]), sd = norm(sub(g(J.shR), g(J.shL)), [1, 0, 0]);
  o.pelvis = [0, 0, 0]; o.up = up; o.hipDir = hd; o.shDir = sd;
  o.chest = add(o.pelvis, up, d.torso);
  for (const [S, s] of [['L', -1], ['R', 1]]) {
    const b = (a, c, def) => norm(sub(g(J[c + S]), g(J[a + S])), def);
    o['sh' + S] = add(o.chest, sd, s * d.shoulder);
    o['el' + S] = add(o['sh' + S], b('sh', 'el', [0, -1, 0]), d.upArm);
    o['wr' + S] = add(o['el' + S], b('el', 'wr', [0, -1, 0]), d.foreArm);
    o['ha' + S] = add(o['wr' + S], b('wr', 'ha', [0, -1, 0]), d.hand);
    o['hip' + S] = add(o.pelvis, hd, s * d.hip);
    o['kn' + S] = add(o['hip' + S], b('hip', 'kn', [0, -1, 0]), d.thigh);
    o['an' + S] = add(o['kn' + S], b('kn', 'an', [0, -1, 0]), d.shin);
    o['to' + S] = add(o['an' + S], b('he', 'to', [0, 0, 1]), d.foot);
  }
  // cabeza: orejas y nariz, mezcladas con el torso para que no tiemble
  const em = mid(g(J.earL), g(J.earR));
  const ear = norm(sub(g(J.earR), g(J.earL)), sd);
  const tf = norm(cross(sd, up), [0, 0, 1]);
  const nf = norm(add(sub(g(J.nose), em), up, 0.035), tf);
  o.headX = norm(add(ear, sd, 0.5), [1, 0, 0]);
  o.headZ = norm(add(nf, tf, 0.6), [0, 0, 1]);
  o.headY = norm(cross(o.headZ, o.headX), up);
  o.neck = add(o.chest, up, d.neck);
  o.head = add(o.neck, o.headY, d.head);
  o.low = Math.min(o.anL[1], o.anR[1], o.toL[1] + d.ankle * 0.4, o.toR[1] + d.ankle * 0.4) - d.ankle;
  return o;
}

/** Postura de pie con ángulos en grados (0 = abajo, 90 = al lado, 180 = arriba). */
export function poseFromAngles(k) {
  const d = DEFAULT_DIMS, p = new Float32Array(NJ * 3), R = Math.PI / 180;
  const set = (i, a) => { p[i * 3] = a[0]; p[i * 3 + 1] = a[1]; p[i * 3 + 2] = a[2]; };
  const yaw = (k.yaw || 0) * R, lean = (k.lean || 0) * R;
  const side = [Math.cos(yaw), 0, -Math.sin(yaw)], fwd = [Math.sin(yaw), 0, Math.cos(yaw)];
  const up = [Math.sin(lean), Math.cos(lean), 0];
  const dir = (s, a, z = 0) => norm([s * Math.sin(a * R), -Math.cos(a * R), z]);
  const chest = add([0, 0, 0], up, d.torso);
  for (const [S, s] of [['L', -1], ['R', 1]]) {
    const [u, f, z = 0, zf = z] = k['a' + S] || [12, 8], [t, c, tz = 0, cz = 0] = k['l' + S] || [6, 2];
    const sh = add(chest, side, s * d.shoulder), el = add(sh, dir(s, u, z), d.upArm), wr = add(el, dir(s, f, zf), d.foreArm);
    set(J['sh' + S], sh); set(J['el' + S], el); set(J['wr' + S], wr); set(J['ha' + S], add(wr, dir(s, f, zf), d.hand));
    const hp = add([0, 0, 0], side, s * d.hip), kn = add(hp, dir(s, t, tz), d.thigh), an = add(kn, dir(s, c, cz), d.shin);
    set(J['hip' + S], hp); set(J['kn' + S], kn); set(J['an' + S], an);
    const he = add(an, [0, -0.05, -0.03]);
    set(J['he' + S], he); set(J['to' + S], add(he, norm([s * 0.35, 0, 1]), 0.2));
  }
  const head = add(chest, up, d.neck + d.head);
  set(J.earL, add(head, side, -0.08)); set(J.earR, add(head, side, 0.08)); set(J.nose, add(add(head, fwd, 0.1), up, -0.03));
  return p;
}
export const REST = poseFromAngles({});

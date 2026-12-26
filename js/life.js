// Cuerpo con peso: suaviza la postura, fija los pies que pisan, carga la cadera, amortigua las caídas y añade respiración, parpadeo y mirada.
// Solo cambia el dibujo: la puntuación sigue usando los movimientos medidos por la cámara.
import { NJ, cross, dot, norm, sub, add } from './body.js';

const clamp = (x, a, b) => Math.min(b, Math.max(a, x)), sm = (a, b, x) => { x = clamp((x - a) / (b - a), 0, 1); return x * x * (3 - 2 * x); }, fall = (dt, tau) => Math.exp(-dt / tau), len = Math.hypot;
/** Codo o rodilla: articulación entre A y B con los largos l1 y l2, doblada hacia `pole`. */
function joint(A, B, l1, l2, pole) {
  const D = sub(B, A), L = clamp(len(...D), Math.abs(l1 - l2) + .01, (l1 + l2) * .9985), u = norm(D, [0, -1, 0]), p = norm(add(pole, u, -dot(pole, u)), [0, 0, 1]), a = (l1 * l1 - l2 * l2 + L * L) / (2 * L);
  return [add(add(A, u, a), p, Math.sqrt(Math.max(0, l1 * l1 - a * a))), add(A, u, L)];
}
const foot = () => ({ st: 'free', x: 0, z: 0, ex: 0, ez: 0, vx: 0, vz: 0, tx: 0, tz: 0, u: 0, lift: 0, load: 1, dir: null });

export class Life {
  constructor() { this.seed = Math.random() * 100; this.t = 0; this.face = { smile: .7, jaw: 0, brow: 0, blinkL: 0, blinkR: 0 }; this.gaze = [0, 0]; this.look = [0, 0]; this.nextLook = 1; this.nextBlink = 1 + Math.random() * 2; this.bl = 9; this.curl = { L: .35, R: .35 }; this.breath = 0; this.reset(); }
  reset() { this.last = 0; this.P = null; this.f = { L: foot(), R: foot() }; this.h = null; this.s = [0, 0]; this.tilt = 0; this.c = this.cv = 0; this.y0 = this.yp = null; this.still = 0; this.peak = 0; this.act = .5; this.hd = {}; this.hv = { L: 0, R: 0 }; }
  /** Filtro que quita el temblor en los gestos lentos y no retrasa los rápidos. */
  filter(p, x = 0) {
    const now = performance.now() / 1000; let dt = this.last ? now - this.last : 0; if (dt > .35 || this.x !== undefined && Math.abs(x - this.x) > .8) { this.reset(); dt = 0; } this.x = x; this.last = now; this.dt = dt; this.t += dt;
    if (!this.P) { this.P = Float32Array.from(p); this.V = new Float32Array(NJ); return this.P; } if (dt < 1e-4) return this.P;
    const P = this.P, kv = 1 - fall(dt, .05); let sum = 0;
    for (let j = 0; j < NJ; j++) { const q = j * 3, a = p[q] - P[q], b = p[q + 1] - P[q + 1], c = p[q + 2] - P[q + 2], v = Math.min(12, len(a, b, c) / Math.max(dt, .008)); this.V[j] += (v - this.V[j]) * kv; sum += this.V[j]; const k = 1 - Math.exp(-6.283 * (2.6 + this.V[j] * 9) * dt), kz = 1 - Math.exp(-6.283 * (1.5 + this.V[j] * 6) * dt); P[q] += a * k; P[q + 1] += b * k; P[q + 2] += c * kz; }
    this.act += (clamp(sum / NJ / .7, 0, 1) - this.act) * (1 - fall(dt, .5)); this.hv.L += (this.V[7] - this.hv.L) * kv; this.hv.R += (this.V[8] - this.hv.R) * kv; return P;
  }
  /** o: articulaciones resueltas, con la cadera en el origen; d: medidas; (x, y, z): sitio del personaje. Cambia o y devuelve cuánto se mueve la raíz. grip: los pies agarran al suelo. */
  apply(o, d, x, y, z, grip = true) {
    const dt = this.dt || 0, axis = norm(sub(o.hipR, o.hipL), [1, 0, 0]), away = dot(o.hipDir, axis) < 0, fwd = norm(cross(o.hipDir, o.up), [0, 0, away ? -1 : 1]); this.arms(o, d, dt);
    // en el aire: la altura sube respecto a la del sitio donde se está
    if (this.y0 === null) { this.y0 = this.yp = y; } const vy = dt ? (y - this.yp) / dt : 0; this.yp = y; this.still = Math.abs(vy) < .12 ? this.still + dt : 0; if (this.still > .12 || y < this.y0) this.y0 += (y - this.y0) * (1 - fall(dt, .06)); const up = y - this.y0, air = up > .035; if (air) this.peak = Math.max(this.peak, up);
    if (!air && this.peak) { if (this.peak > .07) this.cv += Math.min(1.5, Math.sqrt(2 * 9.8 * this.peak) * .5); this.peak = 0; }
    for (let r = dt; r > 0; r -= .008) { const q = Math.min(r, .008); this.cv += (-190 * this.c - 21 * this.cv) * q; this.c += this.cv * q; } const drop = clamp(this.c, -.012, .1) * (d.thigh / .42);
    const low = o.low, h = -low; this.h = this.h === null || air ? h : this.h + (h - this.h) * (1 - fall(dt, .045)); let H = this.h - drop;

    // peso: con un pie en alto, la cadera se va sobre el otro
    const L = this.f.L, R = this.f.R, up2 = { L: o.anL[1] - low - d.ankle, R: o.anR[1] - low - d.ankle }; for (const S of 'LR') this.f[S].load += ((air ? 1 : 1 - sm(.05, .16, up2[S])) - this.f[S].load) * (1 - fall(dt, .07));
    const one = L.load - R.load, st = one > 0 ? o.anL : o.anR, k = Math.abs(one) * (air ? 0 : 1), calm = 1 - sm(.12, .4, this.act), T = this.t + this.seed, w = grip ? 1 : 0;
    const want = [clamp(st[0] * .4, -.075, .075) * k * w + calm * w * (.013 * Math.sin(T * .9) + .006 * Math.sin(T * 2.1)), clamp((st[2] - .02) * .25, -.04, .04) * k * w + calm * w * .006 * Math.sin(T * .7 + 1)]; const ks = 1 - fall(dt, .13); this.s[0] += (want[0] - this.s[0]) * ks; this.s[1] += (want[1] - this.s[1]) * ks; this.tilt += (clamp(-one * .07, -.07, .07) * (air ? 0 : 1) + calm * .012 * Math.sin(T * .9) - this.tilt) * ks;
    const a = norm(add(axis, o.up, this.tilt)); o.hipL = a.map(v => -v * d.hip); o.hipR = a.map(v => v * d.hip); o.hipDir = away ? a.map(v => -v) : a;
    const X = x + this.s[0], Z = z + this.s[1], out = {}, size = d.thigh / .42;
    for (const S of 'LR') {
      const f = this.f[S], an = o['an' + S], O = this.f[S === 'L' ? 'R' : 'L'], tx = x + an[0], tz = z + an[2], lift = Math.max(0, up2[S]);
      if (dt > 1e-4) { const kv = 1 - fall(dt, .05); f.vx += ((tx - f.tx) / dt - f.vx) * kv; f.vz += ((tz - f.tz) / dt - f.vz) * kv; } f.tx = tx; f.tz = tz; const v = len(f.vx, f.vz); let y1 = lift;
      if (!grip || !dt) { f.st = 'free'; f.ex = f.ez = 0; f.x = tx; f.z = tz; }
      else if (f.st === 'free') {
        const q = fall(dt, .075); f.ex *= q; f.ez *= q; f.x = tx + f.ex; f.z = tz + f.ez; if (!air && lift < .03 * size && v < 1.1 && len(f.ex, f.ez) < .03) { f.st = 'on'; }
      } else if (air || lift > .055 * size) { f.st = 'free'; f.ex = f.x - tx; f.ez = f.z - tz; }
      else if (f.st === 'on') {
        const e = len(tx - f.x, tz - f.z); if (e > (O.st === 'step' ? .26 : .085) * size + (calm > .8 ? .02 : 0)) { f.st = 'step'; f.u = 0; f.ax = f.x; f.az = f.z; f.dur = clamp(.24 - v * .07, .13, .24); }
      } else { // paso corto para recolocar el pie, en vez de arrastrarlo
        f.u += dt / f.dur; const u = Math.min(1, f.u), e = u * u * (3 - 2 * u), px = tx + clamp(f.vx * .07, -.12, .12), pz = tz + clamp(f.vz * .07, -.12, .12); f.x = f.ax + (px - f.ax) * e; f.z = f.az + (pz - f.az) * e; y1 += Math.sin(Math.PI * u) * clamp(.018 + .22 * len(px - f.ax, pz - f.az), 0, .085) * size; if (f.u >= 1) f.st = 'on';
      }
      if (f.st === 'on') y1 = Math.min(y1, .012); f.lift += (y1 - f.lift) * (1 - fall(dt || 1, .03)); if (!dt) f.lift = y1; out[S] = [f.x - X, f.lift + d.ankle, f.z - Z];
    }
    // la cadera baja lo justo para que las dos piernas lleguen a sus pies
    const leg = (d.thigh + d.shin) * .9985; if (!air) for (const S of 'LR') { const p = out[S], q = o['hip' + S], dh = len(p[0] - q[0], p[2] - q[2]); H = Math.min(H, Math.max(this.h - .13 * size, Math.sqrt(Math.max(.01, leg * leg - Math.min(dh, leg * .9) ** 2)) + p[1] - q[1])); }
    for (const S of 'LR') {
      const p = out[S], an = o['an' + S], kn = o['kn' + S], hp = o['hip' + S], to = sub(o['to' + S], an), f = this.f[S], A = [p[0], p[1] - H, p[2]], line = norm(sub(an, hp), [0, -1, 0]), off = sub(kn, hp); let pole = add(off, line, -dot(off, line)); const back = dot(pole, fwd); if (back < 0) pole = add(pole, fwd, -back); pole = add(pole, fwd, .035); // las rodillas nunca doblan hacia atrás
      [o['kn' + S], o['an' + S]] = joint(hp, A, d.thigh, d.shin, pole);
      // el pie apoyado se queda plano y no gira a tirones
      const on = f.st === 'on' ? 1 : 0; f.flat = (f.flat ?? 0) + (on - (f.flat ?? 0)) * (1 - fall(dt || 1, .06)); let q = norm(to, fwd); if (!f.dir || !dt) f.dir = q; else { const g = 1 - fall(dt, on ? .35 : .05); f.dir = norm(f.dir.map((v, i) => v + (q[i] - v) * g), q); } q = norm([f.dir[0], f.dir[1] * (1 - f.flat) - .02, f.dir[2]], fwd); o['to' + S] = add(o['an' + S], q, d.foot);
    }
    o.low = -H; this.alive(o, d, dt, calm, T, air); return this.s;
  }
  /** Codos que no se pliegan de más, brazos que no atraviesan el pecho y manos que acompañan con un poco de retraso. */
  arms(o, d, dt) {
    const f = norm(cross(o.shDir, o.up), [0, 0, 1]), side = norm(sub(o.shR, o.shL), [1, 0, 0]), rx = d.shoulder * .92, rz = d.shoulder * .72;
    for (const S of 'LR') {
      const sh = o['sh' + S], el = o['el' + S]; let u = norm(sub(el, sh)), w = norm(sub(o['wr' + S], el)), c = dot(u, w); if (c < -.88) w = norm(add(add(w, u, -c), u, -.88 * len(...add(w, u, -c)) / .475)); let wr = add(el, w, d.foreArm);
      const y = dot(wr, o.up), lx = dot(wr, side), lz = dot(wr, f), inn = 1 - (lx / rx) ** 2; if (y > -.05 && y < d.torso * 1.02 && inn > 0) { const front = rz * Math.sqrt(inn) + .03; if (lz < front && lz > -rz * .6) { wr = add(wr, f, (front - lz) * sm(-rz * .6, 0, lz)); w = norm(sub(wr, el)); wr = add(el, w, d.foreArm); } }
      let hand = norm(sub(o['ha' + S], o['wr' + S]), w); const m = this.hd[S]; if (m && dt) { const k = 1 - fall(dt, .055); hand = norm(m.map((v, i) => v + (hand[i] - v) * k), hand); } this.hd[S] = hand; const bend = dot(hand, w); if (bend < .35) hand = norm(add(hand, w, .5 - bend)); o['wr' + S] = wr; o['ha' + S] = add(wr, hand, d.hand);
    }
  }
  /** Respiración, mirada, parpadeo, gesto de la cara y dedos. live: lo que ven los detectores de manos y cara, si están activos. */
  alive(o, d, dt, calm, T, air) {
    this.ph = (this.ph || 0) + dt * 6.283 * (.24 + this.act * .35); const b = this.breath = Math.sin(this.ph), rise = .0045 + this.act * .003; for (const S of 'LR') for (const j of ['sh', 'el', 'wr', 'ha']) o[j + S] = add(o[j + S], o.up, b * rise);
    o.headX = norm(add(o.headX, o.up, calm * .035 * Math.sin(T * .53))); o.headZ = norm(add(add(o.headZ, o.headX, calm * .06 * Math.sin(T * .37) + this.gaze[0] * .06), o.up, calm * .025 * Math.sin(T * .61))); o.headY = norm(cross(o.headZ, o.headX), o.up);
    if (this.t > this.nextLook) { const far = Math.random() < .35 * (.4 + calm); this.look = far ? [(Math.random() - .5) * 1.5, (Math.random() - .4) * .6] : [(Math.random() - .5) * .16, (Math.random() - .5) * .1]; this.nextLook = this.t + (far ? .5 + Math.random() : 1.2 + Math.random() * 2.4); if (far && Math.random() < .5) this.bl = 0; }
    const kg = 1 - fall(dt || 1, .035); this.gaze = this.gaze.map((v, i) => v + (this.look[i] - v) * kg); if (this.t > this.nextBlink) { this.bl = 0; this.nextBlink = this.t + (Math.random() < .15 ? .28 : 1.8 + Math.random() * 3.6); } this.bl += dt; const bk = this.bl < .07 ? this.bl / .07 : clamp(1 - (this.bl - .09) / .13, 0, 1);
    const live = this.live && performance.now() - this.live.at < 700 ? this.live : null, F = this.face, L = live?.face, to = L || { smile: clamp(.55 + this.act * .4 + .15 * Math.sin(T * .23), 0, 1), jaw: air ? .35 : this.act > .75 ? .22 : .02, brow: air ? .6 : .15 * Math.sin(T * .31), blinkL: 0, blinkR: 0 }, kf = 1 - fall(dt || 1, L ? .06 : .18); for (const q in F) F[q] += ((to[q] || 0) - F[q]) * (q[0] === 'b' && q[1] === 'l' ? 1 - fall(dt || 1, .03) : kf); this.lids = [Math.max(bk * (L ? 0 : 1), F.blinkL), Math.max(bk * (L ? 0 : 1), F.blinkR)];
    for (const S of 'LR') { const hi = clamp((o['wr' + S][1] - o['sh' + S][1]) / d.upArm * .6 + .45, 0, 1), h = live?.hand?.[S], c = h ?? clamp(.5 - hi * .32 - clamp(this.hv[S] * .07, 0, .2) + .05 * Math.sin(T * .8 + (S === 'L' ? 0 : 2)), .04, .6); this.curl[S] += (c - this.curl[S]) * (1 - fall(dt || 1, h != null ? .05 : .12)); }
  }
}

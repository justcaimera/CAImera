// Reflejos con todo el cuerpo: Ninjas, Topos y Limpiacristales.
import * as T from '../vendor/three.module.js';
import { kit, tex, lam, flat, fill, grain, grad } from './scenes.js';
import { GFX, hot } from './gfx.js';
import { J, solve } from './body.js';
import { renderLoop, beep, sfx } from './music.js';
import { spot, near } from './reflex.js';
import { open, clamp, rnd, pick, BOX, BALL, FLAT, COLS, clap, thud, knock } from './arena.js';

/** Manos, pies y cabeza del personaje a partir de la postura medida, con su velocidad. Medidas desde el centro del cuerpo y el suelo. */
export class Limbs {
  constructor() { this.pts = { L: {}, R: {}, fL: {}, fR: {}, H: {} }; }
  see(f, t, d) {
    const o = solve(f.p, d), P = { L: [o.haL, J.wrL], R: [o.haR, J.wrR], fL: [o.toL, J.anL], fR: [o.toR, J.anR], H: [o.head, J.nose] }; this.arm = d.upArm + d.foreArm + d.hand; this.k = this.arm / .56; this.t = t;
    for (const k in P) { const [h, j] = P[k], a = this.pts[k], q = { t, x: h[0], y: h[1] - o.low }; if (f.v[j] <= .35) { a.ok = !!a.now && t - a.now.t < .22; a.was = null; a.v = 0; continue; } a.was = a.now && t - a.now.t < .3 && t > a.now.t ? a.now : null; a.now = q; a.ok = true; a.v = a.was ? Math.hypot(q.x - a.was.x, q.y - a.was.y) / (t - a.was.t) : 0; }
    return this;
  }
  /** ¿Alguna de esas partes del cuerpo pasa a menos de r del punto (respecto al jugador), con esa velocidad mínima? */
  hit(ks, x, y, r, v = 0) { for (const k of ks) { const a = this.pts[k]; if (!a.ok || !a.now || a.v < v * this.k) continue; if (near([x, y], a.was || a.now, a.now) < r * Math.max(.75, this.k)) return k; } return ''; }
}
export const HANDS = ['L', 'R'], FEET = ['fL', 'fR'], ALL = ['L', 'R', 'fL', 'fR'];
export const lanes = (n, L) => i => (i - (n - 1) / 2) * L, by = (n, a) => a[Math.min(n, 4) - 1];
const plural = (n, a, b) => `${n} ${n === 1 ? a : b}`;

// ---------- Ninjas
function dojo(n, L) {
  const { g, put } = kit(), W = Math.max(18, n * L + 11), mat = tex(256, 256, (q, w, h) => { fill(q, w, h, '#d9c98a'); for (let y = 0; y < h; y += 4) { q.fillStyle = y % 8 ? 'rgba(120,100,40,.18)' : 'rgba(255,250,210,.25)'; q.fillRect(0, y, w, 2); } q.fillStyle = '#2f6b52'; q.fillRect(0, 0, 14, h); q.fillRect(w - 14, 0, 14, h); }, W / 2, 7), paper = tex(256, 512, (q, w, h) => { fill(q, w, h, '#fff4d8'); grain(q, w, h, 900, ['#e8d5a4'], .3, 4); q.fillStyle = '#5a2d18'; for (let x = 0; x <= 4; x++) q.fillRect(x * 64 - 5, 0, 10, h); for (let y = 0; y <= 6; y++) q.fillRect(0, y * 85 - 5, w, 10); }, W / 3, 1);
  put(new T.PlaneGeometry(W, 20), lam({ map: mat, roughness: .85 }), 0, 0, 5.8, { cast: false, rot: FLAT }); put(new T.PlaneGeometry(W, 9), lam({ map: paper, roughness: .9, emissive: '#ffd79a', emissiveIntensity: .18 }), 0, 4.5, -3.6, { cast: false });
  const wood = lam({ color: '#6e2f1c', roughness: .5 }), red = lam({ color: '#e8232f', emissive: '#ff5a2a', emissiveIntensity: .7, roughness: .6 }), dark = lam({ color: '#2b0b1e' }), P = Math.ceil(W / 3.4); for (let i = 0; i <= P; i++) put(BOX, wood, (i - P / 2) * 3.4, 4.5, -3.35, { sc: [.24, 9, .24] }); put(BOX, wood, 0, 3.7, -3.3, { sc: [W, .28, .3] });
  for (let i = 0; i < P; i++) { const x = (i - (P - 1) / 2) * 3.4; put(BALL, red, x, 3.02, -2.9, { sc: [.3, .38, .3] }); put(BOX, dark, x, 3.42, -2.9, { sc: [.24, .06, .24] }); put(BOX, dark, x, 2.63, -2.9, { sc: [.24, .06, .24] }); }
  put(new T.CircleGeometry(1.15, 48), lam({ color: '#ffe08a', emissive: '#ffc24a', emissiveIntensity: .35, roughness: .8 }), 0, 1.75, -3.56, { cast: false });
  return { g, put, fog: ['#5a2d3a', 26, 80], sun: ['#ffe2b8', 3, [-3, 6, 6]], amb: ['#fff3e0', '#b98a5a', GFX.real ? 2.5 : 1.8], look: { fogC: '#ffd9a8', fogK: [0, .3, 20], sunAt: [-3, 9, 6], shafts: 0, exposure: .88 } };
}
const NSECS = 70;
/** Ataques: { t, s: lado, k: low | mid | high, T: segundos hasta llegar }. */
export function raids(lv) { const [g0, g1] = { facil: [2.4, 1.6], normal: [1.95, 1.1], dificil: [1.6, .8] }[lv], [T0, T1] = { facil: [2.3, 1.8], normal: [1.95, 1.35], dificil: [1.65, 1.05] }[lv], o = []; let t = 1, i = 0, last = 0; while (t < NSECS - 2.6) { const u = t / NSECS, s = Math.random() < .72 ? -last || 1 : last || 1, k = i < 3 ? 'mid' : pick(['mid', 'mid', 'high', 'low']), T = T0 + (T1 - T0) * u; last = s; o.push({ t, s, k, T, gold: i % 9 === 8 }); if (u > .4 && Math.random() < (u - .3) * .5) o.push({ t: t + .1, s: -s, k: 'mid', T }); t += (g0 + (g1 - g0) * u) * rnd(.9, 1.1); i++; } return o; }
export function ninjaMode(x) {
  const what = { id: 'ninjas', mode: 'ninjas', name: 'Ninjas', cat: 'reflejos' }, TOL = { facil: .17, normal: .11, dificil: .07 };
  async function start() {
    const music = await renderLoop('ninjas'), n = x.players().length, L = n === 1 ? 3.6 : 2.5, X = lanes(n, L), lv0 = x.levels()[0], list = raids(lv0), w = dojo(n, L), Z = -.1, RD = .21; let k = 0, over = 0;
    const A = open(x, what, start, { world: w, view: { pos: by(n, [[0, 1.5, 3.7], [0, 1.8, 5.1], [0, 2, 6.8], [0, 2.2, 8.2]]), look: [0, 1.2, -2] }, music, name: 'Ninjas: 70 segundos', wait: '¡Apártalos con las manos y los pies antes de que te toquen!', hold: 1, tick, person: (p, f, t) => swat(p, p.b.see(f, t, p.av.d), t) }), { ps, say, card, G } = A;
    const body = lam({ color: '#2a2440', roughness: .7 }), gb = lam({ color: '#ffc21a', metalness: .7, roughness: .25 }), skin = lam({ color: '#f3c19c', roughness: .6 }), white = lam({ color: '#ffffff', roughness: .3 }), ink = lam({ color: '#1a0d16' }), bands = ['#e8232f', '#19c2b5', '#ff8a1f', '#7a4fd0'].map(c => lam({ color: c, roughness: .6, side: T.DoubleSide }));
    ps.forEach(p => { p.b = new Limbs(); p.nj = []; p.hits = p.hurts = p.run = p.top = 0; p.tot = list.length; p.hurt = -9; card(p, 0, ''); }); G.info = () => ({ list });
    function make(o, i) { const g = new T.Group(), in_ = new T.Group(), add = (geo, m, a, b, c, s) => { const q = new T.Mesh(geo, m); q.position.set(a, b, c); q.scale.set(...s); q.castShadow = true; in_.add(q); return q; }, B = o.gold ? gb : body, R = bands[i % 4]; add(BALL, B, 0, 0, 0, [.2, .2, .2]); add(BALL, skin, 0, .045, .085, [.145, .06, .125]); for (const s of [-1, 1]) { add(BALL, white, s * .055, .05, .195, [.034, .042, .02]); add(BALL, ink, s * .05, .047, .212, [.016, .022, .01]); add(BALL, B, s * .2, -.05, .06, [.07, .07, .07]); add(BALL, B, s * .1, -.2, .03, [.08, .055, .1]); } add(new T.TorusGeometry(.192, .028, 8, 30), R, 0, .115, 0, [1, 1, 1]).rotation.x = Math.PI / 2; for (const s of [-1, 1]) { const q = add(BOX, R, s * .05, .12, -.25, [.05, .02, .22]); q.rotation.y = s * .35; } g.add(in_); g.visible = false; w.g.add(g); g.userData.in = in_; return g; }
    /** Posición respecto al jugador, u: de 0 (sale) a 1 (llega). */
    function at(p, q, t) { const u = (t - q.o.t) / q.o.T, d = p.av.d, half = L / 2 + (n > 1 ? .1 : .3), s = q.o.s, e = clamp(u, 0, 1.1), top = d.thigh + d.shin + d.torso; if (q.o.k === 'low') return [s * (half + (.2 - half) * e), .24 + Math.abs(Math.sin(e * Math.PI * 4)) * .1]; if (q.o.k === 'high') { const h = top + d.neck + d.head * 1.4; return [s * (half * .8 + (.1 - half * .8) * e), h + .95 * (1 - e) + .3 * Math.sin(e * Math.PI)]; } return [s * (half + (.2 - half) * e), .3 + (top * .82 - .3) * e + .75 * Math.sin(e * Math.PI) * (1 - e * .4)]; }
    function swat(p, b, t) {
      if (over || t < 0) return; for (const q of p.nj) { if (q.out) continue; const u = (t - q.o.t) / q.o.T; if (u < .3 || u > 1.05) continue; const [a, c] = at(p, q, t - .04), foot = b.hit(FEET, a, c, RD + TOL[p.lv] * 1.3, .45), h = foot || b.hit(HANDS, a, c, RD + TOL[p.lv], .75); if (h) bye(p, q, !!foot); }
    }
    function bye(p, q, foot) { const now = A.clock.time(), v = q.o.gold ? 30 : 10; q.out = now; q.at = at(p, q, now); p.hits++; p.run++; p.top = Math.max(p.top, p.run); const b = p.run >= 5 ? 5 : 0; p.pts += v + b; thud(.7); sfx.hit(Math.min(7, p.run), .6); if (q.o.gold) sfx.gold(); say(p, q.o.gold ? 'gold' : p.run >= 5 ? 'perfect' : 'super', q.o.gold ? '¡NINJA DE ORO!' : p.run % 5 === 0 ? `¡${p.run} SEGUIDOS!` : foot ? '¡PATADÓN!' : pick(['¡FUERA!', '¡ZAS!', '¡TOMA!']), `+${v + b}`); card(p, p.pts, p.run > 2 ? `${p.run} seguidos` : ''); }
    function tick(t, dt) {
      if (!over && t > NSECS) { over = t + 1.8; A.big('¡Tiempo!'); sfx.gold(); clap(1.5); } if (over && t > over) return finish(); A.bar(t / NSECS);
      while (k < list.length && t > list[k].t) { const o = list[k]; ps.forEach(p => p.nj.push({ o, g: make(o, k) })); beep(0, o.k === 'low' ? 260 : o.k === 'high' ? 620 : 420, .06, .08); k++; }
      for (const p of ps) {
        p.ox = clamp(p.walk.vx * .8, -.35, .35); const h = t - p.hurt; x.stage.stand(p.i, A.live(p), X(p.i) + p.ox + (h < .5 ? Math.sin(h * 50) * .05 : 0), p.m.air ? Math.max(0, p.m.rise) * .4 : 0, 0, false);
        p.nj = p.nj.filter(q => {
          const g = q.g, in_ = g.userData.in; if (q.out) { const v = t - q.out, s = q.o.s; if (v > .9) { w.g.remove(g); return false; } g.position.set(X(p.i) + p.ox + q.at[0] + s * v * 4.2, q.at[1] + 3.4 * v - 6 * v * v, Z - v * 2); in_.rotation.z = -s * v * 16; g.scale.setScalar(1 - v * .5); return true; }
          const u = (t - q.o.t) / q.o.T; if (u < 0) return true; const [a, c] = at(p, q, t); g.visible = true; g.position.set(X(p.i) + p.ox + a, c, Z); g.rotation.y = -q.o.s * (1.1 - u * .7); in_.rotation.z = q.o.k === 'low' ? Math.sin(t * 16) * .18 : -q.o.s * Math.max(0, 1 - u * 1.4) * 6;
          if (u > 1 + x.lag() / q.o.T + .05) { w.g.remove(g); if (!over) { p.hurts++; p.run = 0; p.hurt = t; p.pts = Math.max(0, p.pts - 5); thud(1.1); sfx.miss(); say(p, 'miss', '¡AY!', { low: 'Dale con el pie', mid: 'Apártalo con la mano', high: 'Protege la cabeza con las manos' }[q.o.k]); card(p, p.pts, ''); } return false; } return true;
        });
      }
    }
    function finish() { ps.forEach(p => { p.score = clamp((p.hits / p.tot - .05) / .87, 0, 1) * 10000; }); A.end({ rec: p => p.pts, best: v => `${v} puntos`, unit: p => `${p.pts} puntos`, tip: ps.map(p => `${n > 1 ? x.nameOf(p) + ': ' : ''}${plural(p.hits, 'ninja apartado', 'ninjas apartados')} de ${p.tot}, ${p.top} seguidos.`).join(' ') }); }
  }
  return { what, start, warm: () => renderLoop('ninjas') };
}

// ---------- Topos
const MSECS = 62, HOLES = [['fL', -1], ['fR', 1], ['mL', -1], ['mR', 1], ['hL', -1], ['hR', 1]];
const holeAt = (d, i) => { const [k, s] = HOLES[i]; return k[0] === 'f' ? [s * .47, .1] : k[0] === 'm' ? spot(d, s, 84, .84) : spot(d, s, 140, .86); };
export function burrow(lv) { const [g0, g1] = { facil: [1.8, 1.15], normal: [1.4, .78], dificil: [1.1, .55] }[lv], [u0, u1] = { facil: [2.3, 1.75], normal: [1.8, 1.25], dificil: [1.45, .92] }[lv], o = [], busy = Array(6).fill(-9); let t = .8, i = 0; while (t < MSECS - 1.8) { const u = t / MSECS, up = u0 + (u1 - u0) * u, free = busy.map((b, j) => b < t && (i > 3 || j > 1) ? j : -1).filter(j => j >= 0), h = pick(free); if (h !== undefined) { busy[h] = t + up + .5; o.push({ t, h, up, k: i > 5 && Math.random() < .15 ? 'conejo' : i % 10 === 9 ? 'oro' : 'topo' }); } t += (g0 + (g1 - g0) * u) * rnd(.8, 1.15); i++; } return o; }
function garden(n, L) {
  const { g, put } = kit(), W = Math.max(20, n * L + 12); put(new T.PlaneGeometry(150, 60), flat({ map: grad([0, '#3aa0ff'], [.6, '#bfeaff'], [1, '#f2fbff']) }), 0, 14, -26, { cast: false, recv: false });
  put(new T.PlaneGeometry(90, 50), lam({ map: tex(256, 256, (q, w, h) => { fill(q, w, h, '#69c04a'); grain(q, w, h, 6000, ['#3d8f2b', '#b6ee8c'], .3, 4); }, 16, 9), fx: { ground: .8 } }), 0, 0, -8, { cast: false, rot: FLAT }); const leaf = lam({ color: '#3f9a41', roughness: .9, fx: { rock: .8 } }); for (let i = 0; i < 9; i++) put(BALL, leaf, (i - 4) * 4.2, .8, -9 - (i % 3), { sc: [2.4, 1.5 + (i % 3) * .5, 1.3] });
  const wh = lam({ color: '#ffffff', roughness: .6 }); for (let i = 0; i < W / .5; i++) put(BOX, wh, (i - W) * .5 + W / 2, .55, -4.6, { sc: [.32, 1.1, .06] }); put(BOX, wh, 0, .78, -4.65, { sc: [W, .1, .06] }); put(BOX, wh, 0, .35, -4.65, { sc: [W, .1, .06] });
  return { g, put, fog: ['#dff3ff', 30, 90], sun: ['#fff2d6', 3, [-4, 7, 6]], amb: ['#ffffff', '#a8dc8a', GFX.real ? 2.4 : 1.8], look: { fogC: '#ffffff', fogK: [.001, .3, 14], sunAt: [-13, 20, -60], shafts: 0, exposure: .9 } };
}
export function moleMode(x) {
  const what = { id: 'topos', mode: 'topos', name: 'Topos', cat: 'reflejos' }, TOL = { facil: .14, normal: .09, dificil: .05 };
  async function start() {
    const music = await renderLoop('topos'), n = x.players().length, L = n === 1 ? 3 : 2.25, X = lanes(n, L), list = burrow(x.levels()[0]), w = garden(n, L), ZB = -.42; let k = 0, over = 0;
    const A = open(x, what, start, { world: w, view: { pos: by(n, [[0, 1.5, 3.5], [0, 1.8, 4.7], [0, 2.1, 6.4], [0, 2.4, 8.6]]), look: [0, 1.1, -2] }, music, name: 'Topos: un minuto', wait: 'Toca a los topos con la mano y pisa los del suelo. ¡A los conejos no!', hold: 1, tick, person: (p, f, t) => bonk(p, p.b.see(f, t, p.av.d), t) }), { ps, say, card, G } = A; G.info = () => ({ list, holeAt });
    const plank = lam({ map: tex(256, 256, (q, w, h) => { fill(q, w, h, '#d99a5b'); for (let i = 0; i < 6; i++) { q.fillStyle = i % 2 ? '#e2a869' : '#cf8d4d'; q.fillRect(0, i * 43, w, 41); } grain(q, w, h, 1500, ['#8a5225', '#ffd9a8'], .25, 7); }), roughness: .7 }), dirt = lam({ color: '#7a4a26', roughness: 1 }), hole = flat({ color: '#2a130c' }), rim = COLS.map(c => lam({ color: c, roughness: .5 })), fur = lam({ color: '#8a5a3c', roughness: .95 }), gold = lam({ color: '#ffc21a', metalness: .7, roughness: .25 }), wht = lam({ color: '#ffffff', roughness: .8 }), pink = lam({ color: '#ff9db0', roughness: .5 }), ink = lam({ color: '#1a0d16', roughness: .2 }), dizzy = lam({ color: '#c98a6a', roughness: .95 });
    function critter(kind) { const g = new T.Group(), add = (m, a, b, c, s) => { const q = new T.Mesh(BALL, m); q.position.set(a, b, c); q.scale.set(...s); q.castShadow = true; g.add(q); return q; }, F = kind === 'conejo' ? wht : kind === 'oro' ? gold : fur; add(F, 0, 0, 0, [.14, .15, .15]); add(kind === 'conejo' ? pink : pink, 0, -.01, .15, [.034, .026, .03]); for (const s of [-1, 1]) { add(ink, s * .05, .045, .125, [.018, .024, .014]); if (kind === 'conejo') add(wht, s * .06, .2, 0, [.034, .12, .025]); else add(F, s * .11, .08, -.02, [.035, .035, .03]); add(kind === 'conejo' ? wht : pink, s * .11, -.09, .09, [.04, .028, .05]); } add(wht, 0, -.055, .145, [.02, .026, .012]); g.visible = false; w.g.add(g); return g; }
    ps.forEach((p, i) => { p.b = new Limbs(); p.up = []; p.hits = p.bad = p.run = p.top = 0; const good = list.filter(o => o.k !== 'conejo'); p.tot = good.length; const d = p.av.d, m = holeAt(d, 3), hi = holeAt(d, 5), H = hi[1] + .34, WD = (Math.max(m[0], hi[0]) + .3) * 2; for (const s of [-1, 1]) { const a = Math.min(m[0], hi[0]) - .27, b = WD / 2; w.put(BOX, plank, X(i) + s * (a + b) / 2, H / 2, ZB - .14, { sc: [b - a, H, .1] }); } w.put(BOX, rim[i], X(i), H, ZB - .14, { sc: [WD + .1, .1, .16] }); for (let j = 0; j < 6; j++) { const [a, b] = holeAt(d, j), fl = j < 2, c = new T.Mesh(new T.CircleGeometry(.19, 30), hole), r = new T.Mesh(new T.TorusGeometry(.195, .035, 8, 34), fl ? dirt : rim[i]); for (const q of [c, r]) { q.position.set(X(i) + a, fl ? .02 : b, fl ? .1 : ZB - .08); if (fl) q.rotation.x = -Math.PI / 2; w.g.add(q); } } card(p, 0, ''); });
    function bonk(p, b, t) { if (over || t < 0) return; for (const q of p.up) { if (q.hit || t < q.o.t + .12 || t > q.o.t + q.o.up) continue; const [a, c] = holeAt(p.av.d, q.o.h), fl = q.o.h < 2, ox = p.ox || 0; if (!b.hit(fl ? FEET : HANDS, a - ox, c, .19 + TOL[p.lv] * (q.o.k === 'conejo' ? .2 : 1), q.o.k === 'conejo' ? 1 : fl ? .3 : .5)) continue; q.hit = A.clock.time();
      if (q.o.k === 'conejo') { p.bad++; p.run = 0; p.pts = Math.max(0, p.pts - 15); sfx.miss(); say(p, 'miss', '¡ERA UN CONEJO!', '−15'); } else { const v = q.o.k === 'oro' ? 30 : 10; p.hits++; p.run++; p.top = Math.max(p.top, p.run); p.pts += v + (p.run >= 5 ? 5 : 0); knock(1.1); sfx.hit(Math.min(7, p.run), .6); if (q.o.k === 'oro') sfx.gold(); say(p, q.o.k === 'oro' ? 'gold' : p.run >= 5 ? 'perfect' : 'super', q.o.k === 'oro' ? '¡TOPO DE ORO!' : fl ? '¡PISOTÓN!' : p.run % 5 === 0 ? `¡${p.run} SEGUIDOS!` : '¡TOC!'); } card(p, p.pts, p.run > 2 ? `${p.run} seguidos` : ''); } }
    function tick(t, dt) {
      if (!over && t > MSECS) { over = t + 1.8; A.big('¡Tiempo!'); sfx.gold(); clap(1.5); } if (over && t > over) return finish(); A.bar(t / MSECS); while (k < list.length && t > list[k].t) { const o = list[k++]; ps.forEach(p => p.up.push({ o, g: critter(o.k) })); sfx.pop(); }
      for (const p of ps) { p.ox = clamp(p.walk.vx * .9, -.4, .4); x.stage.stand(p.i, A.live(p), X(p.i) + p.ox, p.m.air ? Math.max(0, p.m.rise) * .4 : 0, .05, false);
        p.up = p.up.filter(q => { const u = t - q.o.t, end = q.o.up, [a, b] = holeAt(p.av.d, q.o.h), fl = q.o.h < 2, h = q.hit ? Math.max(0, 1 - (t - q.hit) * 4) : clamp(Math.min(u / .14, (end - u) / .16), 0, 1), g = q.g; if (q.hit ? t > q.hit + .35 : u > end + .05) { w.g.remove(g); if (!q.hit && q.o.k !== 'conejo' && !over) { p.run = 0; card(p, p.pts, ''); } return false; } g.visible = h > .02; const sh = q.hit ? Math.sin(t * 60) * .02 : 0; g.position.set(X(p.i) + a + sh, fl ? -.1 + h * .24 : b, fl ? .1 : ZB - .16 + h * .22); g.scale.set(1, q.hit ? .6 : 1, Math.max(.05, h)); g.rotation.x = fl ? -.35 : 0; g.rotation.z = q.hit ? 0 : Math.sin(t * 9 + q.o.h) * .08; if (fl) g.scale.set(1, Math.max(.1, h) * (q.hit ? .5 : 1), 1); return true; }); }
    }
    void dizzy; function finish() { ps.forEach(p => { p.score = clamp((p.hits / p.tot - p.bad * .02) / .88, 0, 1) * 10000; }); A.end({ rec: p => p.pts, best: v => `${v} puntos`, unit: p => `${p.pts} puntos`, tip: ps.map(p => `${n > 1 ? x.nameOf(p) + ': ' : ''}${plural(p.hits, 'topo', 'topos')} de ${p.tot} y ${plural(p.bad, 'conejo tocado', 'conejos tocados')}.`).join(' ') }); }
  }
  return { what, start, warm: () => renderLoop('topos') };
}

// ---------- Limpiacristales
const WSECS = 65, CW = 180, CH = 240, GX = 15, GY = 20, DIRT = [['Polvo', '#b79a6b', '#8f7345'], ['Barro', '#6f4524', '#4a2a12'], ['Espuma', '#dff6ff', '#9fd8f2'], ['Pintura', '#ff5fa2', '#7a4fd0'], ['Nieve', '#ffffff', '#c4dcf2'], ['Chocolate', '#5a2f1a', '#36190c']];
function tower(n, L) {
  const { g, put } = kit(); put(new T.PlaneGeometry(150, 70), flat({ map: grad([0, '#2f8fff'], [.55, '#a9e2ff'], [1, '#ffe9c9']) }), 0, 10, -40, { cast: false, recv: false });
  const win = tex(128, 256, (q, w, h) => { fill(q, w, h, '#8fa3c4'); for (let y = 0; y < 8; y++) for (let x = 0; x < 4; x++) { q.fillStyle = Math.random() < .3 ? '#ffe9a0' : '#dff1ff'; q.fillRect(x * 32 + 6, y * 32 + 6, 20, 20); } }); const mats = ['#ffffff', '#ffd9c2', '#cfe0ff', '#f3d0e6'].map(c => lam({ map: win, color: c, roughness: .8 })); for (let i = 0; i < 16; i++) { const h = 7 + (i * 7 % 9); put(BOX, mats[i % 4], (i - 7.5) * 4.4, h / 2 - 5, -24 - (i % 3) * 4, { sc: [3.4, h, 3], cast: false }); }
  const metal = lam({ color: '#c3ccd8', metalness: .5, roughness: .35 }), W = n * L + 1.6; put(BOX, lam({ color: '#e0843a', roughness: .6 }), 0, -.08, 0, { sc: [W, .16, 1.5] }); for (const s of [-1, 1]) put(BOX, metal, s * W / 2, 2.4, -.6, { sc: [.06, 5, .06] }); put(BOX, metal, 0, .95, -.7, { sc: [W, .05, .05] });
  return { g, put, metal, fog: ['#dff0ff', 36, 90], sun: ['#fff0d2', 3, [-4, 6, 6]], amb: ['#ffffff', '#b8cfe8', GFX.real ? 2.4 : 1.8], look: { fogC: '#ffffff', fogK: [.001, .3, 14], sunAt: [-13, 18, -40], shafts: 0, exposure: .9 } };
}
export function wipeMode(x) {
  const what = { id: 'cristales', mode: 'cristales', name: 'Limpiacristales', cat: 'reflejos' }, BR = { facil: .34, normal: .28, dificil: .21 }, GOAL = { facil: 10, normal: 11, dificil: 11 };
  async function start() {
    const music = await renderLoop('cristales'), n = x.players().length, L = n === 1 ? 2.6 : 2.05, X = lanes(n, L), w = tower(n, L), order = DIRT.map((_, i) => i).sort(() => Math.random() - .5); let over = 0;
    const A = open(x, what, start, { world: w, view: { pos: by(n, [[0, 1.45, 4], [0, 1.6, 5], [0, 1.8, 6.5], [0, 2, 8.2]]), look: [0, 1.2, -2] }, music, name: 'Limpiacristales: un minuto', wait: 'Frota el cristal con las dos manos hasta dejarlo limpio', hold: 1.2, tick, person: (p, f, t) => rub(p, p.b.see(f, t, p.av.d), t) }), { ps, say, card, G } = A; G.info = () => ({});
    const rub_ = lam({ color: '#ffd23f', roughness: .6 }), pole = lam({ color: '#e8232f' });
    ps.forEach((p, i) => {
      const d = p.av.d, top = d.thigh + d.shin + d.torso, arm = d.upArm + d.foreArm + d.hand; p.b = new Limbs(); p.W = (d.shoulder + arm * .64) * 2; p.y0 = top - arm * .72; p.H = arm * 1.62; p.n = 0; p.pct = 0; p.c = document.createElement('canvas'); p.c.width = CW; p.c.height = CH; p.q = p.c.getContext('2d'); p.tx = new T.CanvasTexture(p.c); p.tx.colorSpace = T.SRGBColorSpace; const px = X(i), cy = p.y0 + p.H / 2;
      p.pane = new T.Mesh(new T.PlaneGeometry(p.W, p.H), new T.MeshBasicMaterial({ map: p.tx, transparent: true, depthWrite: false, fog: false })); p.pane.position.set(px, cy, .42); p.pane.renderOrder = 4; w.g.add(p.pane); const gl = new T.Mesh(new T.PlaneGeometry(p.W, p.H), new T.MeshBasicMaterial({ color: '#dff6ff', transparent: true, opacity: .1, depthWrite: false })); gl.position.set(px, cy, .41); w.g.add(gl);
      const fr = lam({ color: COLS[i], roughness: .45 }); for (const s of [-1, 1]) { w.put(BOX, fr, px + s * (p.W / 2 + .04), cy, .42, { sc: [.09, p.H + .17, .1] }); w.put(BOX, fr, px, cy + s * (p.H / 2 + .04), .42, { sc: [p.W, .09, .1] }); }
      p.tool = HANDS.map(() => { const g = new T.Group(), a = new T.Mesh(BOX, rub_), b = new T.Mesh(BOX, pole); a.scale.set(.2, .07, .09); b.scale.set(.05, .1, .05); b.position.y = -.07; g.add(a, b); w.g.add(g); return g; }); p.flash = -9; fresh(p); card(p, '0 %', 'Ventana 1');
    });
    function fresh(p) { const [, a, b] = DIRT[order[p.n % 6]], q = p.q; q.globalCompositeOperation = 'source-over'; q.globalAlpha = 1; fill(q, CW, CH, a); grain(q, CW, CH, 900, [b, '#ffffff'], .35, 9); for (let i = 0; i < 26; i++) { q.globalAlpha = .55; q.fillStyle = i % 3 ? b : a; q.beginPath(); q.ellipse(rnd(0, CW), rnd(0, CH), rnd(8, 34), rnd(6, 24), rnd(0, 3), 0, 7); q.fill(); } q.globalAlpha = 1; p.cell = new Uint8Array(GX * GY); p.left = GX * GY; p.pct = 0; p.tx.needsUpdate = true; }
    function rub(p, b, t) {
      if (over || t < 0 || t < p.flash + .55) return; const ox = p.ox || 0, r = BR[p.lv] * Math.max(.8, b.k) * CW / p.W; let moved = false; p.q.globalCompositeOperation = 'destination-out'; p.q.lineCap = 'round'; p.q.lineWidth = r * 2;
      for (const h of HANDS) { const a = b.pts[h]; if (!a.ok || !a.now) continue; const U = o => [(o.x + ox + p.W / 2) / p.W * CW, (1 - (o.y - p.y0) / p.H) * CH], u = U(a.was || a.now), v = U(a.now); p.q.beginPath(); p.q.moveTo(...u); p.q.lineTo(v[0] + .1, v[1]); p.q.stroke(); moved = true; const x0 = Math.min(u[0], v[0]) - r, x1 = Math.max(u[0], v[0]) + r, y0 = Math.min(u[1], v[1]) - r, y1 = Math.max(u[1], v[1]) + r; for (let y = Math.max(0, Math.floor(y0 / 12)); y <= Math.min(GY - 1, y1 / 12); y++) for (let c = Math.max(0, Math.floor(x0 / 12)); c <= Math.min(GX - 1, x1 / 12); c++) { if (p.cell[y * GX + c]) continue; if (near([c * 12 + 6, y * 12 + 6], { x: u[0], y: u[1] }, { x: v[0], y: v[1] }) < r) { p.cell[y * GX + c] = 1; p.left--; } } }
      if (moved) p.tx.needsUpdate = true; const was = p.pct; p.pct = 1 - p.left / (GX * GY); if (Math.floor(p.pct * 5) > Math.floor(was * 5)) beep(0, 900 + p.pct * 700, .05, .09); if (p.pct > .72) { p.n++; p.flash = t; p.q.clearRect(0, 0, CW, CH); p.tx.needsUpdate = true; sfx.gold(); say(p, p.n % 3 ? 'perfect' : 'gold', '¡RELUCIENTE!', `${plural(p.n, 'ventana', 'ventanas')}`); p.redo = true; } card(p, `${Math.round(p.redo ? 100 : p.pct / .72 * 100)} %`, `Ventana ${p.n + (p.redo ? 0 : 1)}`);
    }
    function tick(t, dt) {
      if (!over && t > WSECS) { over = t + 1.8; A.big('¡Tiempo!'); clap(1.5); sfx.gold(); } if (over && t > over) return finish(); A.bar(t / WSECS);
      for (const p of ps) { p.ox = clamp(p.walk.vx * .9, -.3, .3); if (p.redo && t > p.flash + .55) { p.redo = false; fresh(p); card(p, '0 %', `Ventana ${p.n + 1}`); } p.pane.position.x = X(p.i) + (p.redo ? 0 : Math.max(0, .5 - (t - p.flash - .55)) * (p.n ? -1.2 : 0)); p.pane.material.opacity = .93; x.stage.stand(p.i, A.live(p), X(p.i) + p.ox, 0, 0, false); HANDS.forEach((s, i) => { const h = A.hand(p, s); p.tool[i].position.set(h[0], h[1], .5); }); }
    }
    function finish() { ps.forEach(p => { p.tot = p.n + Math.min(1, p.pct / .72) * (p.redo ? 0 : 1); p.score = clamp(p.tot / GOAL[p.lv], 0, 1) * 10000; }); A.end({ rec: p => +p.tot.toFixed(1), best: v => `${String(v).replace('.', ',')} ${v === 1 ? 'ventana' : 'ventanas'}`, unit: p => `${p.tot.toFixed(1).replace('.', ',')} ${p.tot.toFixed(1) === '1.0' ? 'ventana' : 'ventanas'}`, tip: 'Con las dos manos a la vez y pasadas largas se limpia mucho más rápido.' }); }
  }
  return { what, start, warm: () => renderLoop('cristales') };
}

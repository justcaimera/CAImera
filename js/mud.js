// Base de las pruebas de El Gran Castillo: barro, salpicaduras, repetición a cámara lenta y comentarista.
import * as T from '../vendor/three.module.js';
import { lam } from './scenes.js';
import { mat } from './venues.js';
import { poseFromAngles } from './body.js';
import { beep, sfx } from './music.js';
import { say as speak } from './voice.js';
import { BOX, BALL, FLAT, rnd, clap, thud } from './arena.js';

export const by = (lv, a) => a[{ facil: 0, normal: 1, dificil: 2 }[lv]], num = (n, a) => a[n - 1], each = (x, ps, f) => ps.map(p => `${ps.length > 1 ? x.nameOf(p) + ': ' : ''}${f(p)}`).join(' '), times = (n, a, b) => `${n} ${n === 1 ? a : b}`;
/** Columna elegida (-1, 0 o 1) según dónde está el jugador o hacia dónde se inclina. */
export function column(p) { const a = p.walk.x / .27, b = p.m.lean / .3, v = Math.abs(a) > Math.abs(b) ? a : b, k = p.peque ? .65 : .85, c = p.col || 0; p.col = v > (c > 0 ? k * .7 : k) ? 1 : v < -(c < 0 ? k * .7 : k) ? -1 : 0; return p.col; }
const SPLASH = [poseFromAngles({ aR: [150, 160], aL: [150, 160], lR: [30, 20], lL: [30, 20] }), poseFromAngles({ aR: [120, 170], aL: [165, 130], lR: [24, 30], lL: [34, 14] })];
export const WAVE = t => SPLASH[Math.floor(t * 3) % 2], OOPS = [poseFromAngles({ aR: [100, 130, .6], aL: [140, 160], lR: [60, 30, .4], lL: [20, 50], lean: 26 }), poseFromAngles({ aL: [100, 130, .6], aR: [140, 160], lL: [60, 30, .4], lR: [20, 50], lean: -26 })];
export const HAPPY = poseFromAngles({ aR: [160, 172], aL: [160, 172], lR: [14, 6], lL: [14, 6] });
const JOKES = ['¡Al barro! Eso no estaba en el plan.', '¡Chof! Alguien necesita una ducha.', 'Aterrizaje perfecto. Lástima del sitio.', 'El barro es muy bueno para la piel.', '¡Qué estilo! Para caerse, digo.', 'Los jueces le dan un diez… en salpicadura.', 'Su familia finge que no le conoce.', 'Venía a ganar y se lleva un baño.', 'La gravedad gana otra vez.', '¡Hasta los patos aplauden!', 'Dice que lo ha hecho a propósito.', 'Eso va a costar dos lavadoras.'];
let bag = [];
/** Un comentario gracioso, sin repetir hasta agotarlos. */
export const joke = () => { if (!bag.length) bag = [...JOKES].sort(() => Math.random() - .5); return bag.pop(); };

/** Charca de barro con su salpicadura. */
export function mud(k, { w, d, x = 0, y = -1.4, z = 0 }) {
  k.put(new T.PlaneGeometry(w, d), mat('tierra', [w / 3, d / 3], { color: '#a8764a', roughness: .55 }, true), x, y, z, { rot: FLAT, cast: false });
  const m = k.many(BALL, lam({ color: '#7a4a26', roughness: .35 }), 60), o = new T.Object3D(), B = Array.from({ length: 60 }, () => ({ t: -9 })); let at = 0, now = 0;
  const M = { y, splash(X, Z, t = now, n = 20) { for (let i = 0; i < n; i++) { const a = rnd(0, 6.283), v = rnd(.5, 2.1); B[at++ % 60] = { t, x: X, z: Z, vx: Math.cos(a) * v, vz: Math.sin(a) * v, vy: rnd(2.4, 5), r: rnd(.03, .1) }; } thud(.9); beep(0, 90, .3, .16); beep(.05, 420, .12, .05); },
    step(t) { now = t; for (let i = 0; i < 60; i++) { const b = B[i], u = t - b.t, on = u >= 0 && u < 1.1; o.position.set(0, -50, 0); o.scale.setScalar(.001); if (on) { const h = b.vy * u - 6 * u * u; if (h > -.1) { o.position.set(b.x + b.vx * u, y + h, b.z + b.vz * u); o.scale.setScalar(b.r); } } o.updateMatrix(); m.setMatrixAt(i, o.matrix); } m.instanceMatrix.needsUpdate = true; } };
  M.step(0); return M;
}
export const DOWN = 1.75;
/** Dibuja a los personajes, recuerda las caídas y al final repite la mejor a cámara lenta. */
export class Tape {
  constructor(x, A, pit) { Object.assign(this, { x, A, pit, log: A.ps.map(() => []), clip: null, cut: null, last: '' }); }
  stand(p, pose, X, y, z, away, t) { const l = this.log[p.i]; l.push({ t, p: Float32Array.from(pose), X, y, z, away }); while (l.length && l[0].t < t - 2.6) l.shift(); this.x.stage.stand(p.i, pose, X, y, z, away); const c = this.cut; if (c?.i === p.i && t > c.t + 1.25) { this.clip = { i: c.i, t: c.t, f: l.filter(q => q.t > c.t - .8) }; this.cut = null; } }
  /** Anota una caída: tip es el consejo que se lee. */
  fall(p, t, tip = '', word = '¡AL BARRO!') { p.fall = t; p.wet = false; p.falls = (p.falls || 0) + 1; sfx.miss(); this.A.say(p, 'miss', word, tip); if (!this.cut) this.cut = { i: p.i, t }; this.last = joke(); speak(this.last, { gap: 5 }); }
  /** Altura y postura de quien ha caído; null si está en pie. */
  drop(p, t, X, z, from = 0) { const u = p.fall === undefined ? 99 : t - p.fall; if (u > DOWN) return null; if (u > DOWN - .3) { const k = (u - DOWN + .3) / .3; return { pose: HAPPY, y: (this.pit.y - .4) * (1 - k) + .5 * Math.sin(k * Math.PI) }; } const T0 = .5; if (u > T0 && !p.wet) { p.wet = true; this.pit.splash(X, z, t); } return u < T0 ? { pose: OOPS[p.i % 2], y: from + .35 * Math.sin(u / T0 * Math.PI) + (this.pit.y - .4 - from) * (u / T0) ** 2 } : { pose: WAVE(t + p.i), y: this.pit.y - .4 + .05 * Math.sin(t * 5) }; }
  /** Repetición: devuelve true mientras dura. */
  play(t) {
    const c = this.clip, S = this.x.stage; if (!c || c.done || c.f.length < 8) return false; if (c.r0 === undefined) { c.r0 = t; c.view = S.view; c.wet = false; this.A.big('Repetición'); this.A.hint(`Repetición: ${this.last || joke()}`); beep(0, 300, .2, .1); }
    const T0 = c.f[0].t + (t - c.r0) * .42; if (T0 > c.f.at(-1).t) { c.done = true; S.view = c.view; return false; } const q = c.f.find(f => f.t >= T0); if (!c.wet && T0 > c.t + .5) { c.wet = true; this.pit.splash(q.X, q.z, t, 34); } const k = (t - c.r0) * .1; S.view = { still: true, pos: [q.X + 1.7 - k, .75, q.z + 3.5 - k], look: [q.X, Math.max(-.35, q.y * .5 + .35), q.z] }; S.stand(c.i, q.p, q.X, q.y, q.z, false); this.pit.step(t); return true;
  }
}
/** Final de partida: primero la repetición y después los resultados. */
export const wrap = (tape, t, over, done) => { if (!over || t <= over) return false; if (!tape.play(t)) done(); return true; };
export const cheer = x => { clap(2); sfx.gold(); x.stage.burst(90); };

/** Castillo de cuento. Devuelve la puerta y los torreones para animarlos. */
export function fort(put, to, { col = '#e9dcc4', roof = '#d42a4a' } = {}) {
  const wall = mat('ladrillo', [4, 2], { color: col, roughness: .9 }, true), tow = mat('ladrillo', [3, 2.4], { color: col, roughness: .9 }, true), red = lam({ color: roof, roughness: .6 }), wood = mat('tablas', [1, 1], { color: '#9a6236' }, true), dark = lam({ color: '#2b1b2e', roughness: .9 }), gold = lam({ color: '#ffd23f', roughness: .3, metalness: .4 });
  put(BOX, wall, 0, 1.5, 0, { sc: [7.4, 3, 1.2], to }); for (let i = 0; i < 9; i++) put(BOX, wall, -3.4 + i * .85, 3.2, .4, { sc: [.46, .42, .4], to }); const flags = [];
  for (const [X, h, r] of [[-3.9, 4.6, .95], [3.9, 4.6, .95], [-1.75, 5.2, .7], [1.75, 5.2, .7]]) { const z = Math.abs(X) > 3 ? .1 : -.7; put(new T.CylinderGeometry(r, r * 1.08, h, 22), tow, X, h / 2, z, { to }); put(new T.ConeGeometry(r * 1.3, r * 1.9, 22), red, X, h + r * .9, z, { to }); put(new T.CylinderGeometry(.03, .03, .9, 6), gold, X, h + r * 2.1, z, { to }); flags.push(put(new T.PlaneGeometry(.6, .36), lam({ color: '#ffd23f', side: T.DoubleSide }), X + .32, h + r * 2.1 + .24, z, { to, cast: false })); }
  put(new T.CylinderGeometry(.95, .95, .1, 30, 1, false, 0, Math.PI).rotateX(Math.PI / 2).rotateZ(Math.PI / 2), dark, 0, 1.35, .6, { to, cast: false }); put(BOX, dark, 0, .68, .6, { sc: [1.9, 1.36, .1], to, cast: false }); const gate = put(BOX, wood, 0, .95, .68, { sc: [1.8, 1.9, .1], to });
  const wins = [-2.75, 0, 2.75].map(X => { put(BOX, dark, X, X ? 1.75 : 2.62, .6, { sc: [1.15, .85, .06], to, cast: false }); return [X, X ? 1.75 : 2.62]; }); return { gate, flags, wins, wave: t => flags.forEach((f, i) => { f.rotation.y = Math.sin(t * 4 + i) * .4; }) };
}

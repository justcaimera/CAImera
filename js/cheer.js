// Celebraciones: cada personaje tiene su gesto de victoria y su manera de encajar la derrota.
import { poseFromAngles as A } from './body.js';
const wave = (t, f = 1) => Math.sin(t * Math.PI * 2 * f), up = (t, f) => Math.max(0, wave(t, f)), stand = [14, 8], w01 = (t, f) => .5 + .5 * wave(t, f);
const WIN = [
  t => [A({ aR: [156 + 12 * wave(t, 1.6), 172], aL: [156 + 12 * wave(t, 1.6), 172], lR: [16, 8], lL: [16, 8] }), up(t, 1.6) * .16], // salta con los brazos arriba
  t => { const k = w01(t, 1.4); return [A({ aR: [120 + 50 * k, 172, .3], aL: [40, -60, .6, .6], lR: [18, 8], lL: [12, 6], lean: 4 - 6 * k }), k * .03]; }, // puño al aire
  t => { const s = wave(t, .8); return [A({ aR: [80 + 50 * Math.max(0, s), 120 + 40 * s], aL: [80 + 50 * Math.max(0, -s), 120 - 40 * s], lR: [16 + 8 * s, 8], lL: [16 - 8 * s, 8], lean: s * 10 }), Math.abs(s) * .04]; }, // baile de lado a lado
  t => { const k = w01(t, .9); return [A({ aR: [92, 178 + 20 * k], aL: [92, 178 + 20 * k], lR: [20, 10], lL: [20, 10], lean: 5 * wave(t, .45) }), 0]; }, // saca músculo
  t => { const u = t % 2.4, r = Math.min(1, u / .8), e = r * r * (3 - 2 * r); return [A({ aR: [100 + 60 * (u > .8), 140 + 30 * (u > .8)], aL: [100 + 60 * (u > .8), 140 + 30 * (u > .8)], lR: stand, lL: stand, yaw: 360 * e }), u < .8 ? .05 : up(u - .8, 1.25) * .1]; }, // vuelta entera
  t => { const k = w01(t, 2); return [A({ aR: [165, 180 + 22 * k], aL: [165, 180 + 22 * k], lR: [14, 8], lL: [14, 8], lean: 5 * wave(t, .5) }), k * .04]; }, // palmas arriba
];
const LOSE = [
  t => { const k = w01(t, 1.8); return [A({ aR: [40, 205 - 60 * k + 40, 1.2, 1.3], aL: [40, 205 - 60 * k + 40, 1.2, 1.3], lR: stand, lL: stand }), 0]; }, // aplaude al ganador
  t => { const k = w01(t, .35); return [A({ aR: [26 + 12 * k, 80 + 25 * k, .5, .9], aL: [26 + 12 * k, 80 + 25 * k, .5, .9], lR: [10, 5], lL: [10, 5], lean: 4 * wave(t, .35) }), 0]; }, // se encoge de hombros
  t => { const k = w01(t, .3); return [A({ aR: [8, 4, .5 + .15 * k, .8], aL: [8, 4, .5 + .15 * k, .8], lR: [8, 3, .3, -.3], lL: [8, 3, .3, -.3], lean: 5 * wave(t, .3) }), 0]; }, // brazos caídos
  t => [A({ aR: [118, 222], aL: [118, 222], lR: [10, 5], lL: [10, 5], lean: 7 * wave(t, .45) }), 0], // manos a la cabeza
];
const hash = id => { let h = 7; for (const c of String(id || '')) h = (h * 31 + c.charCodeAt(0)) >>> 0; return h; };
/** Postura y altura del salto en el instante t. won: si celebra; i: puesto que ocupa, para que no vayan todos a la vez. */
export const cheer = (ch, won, t, i = 0) => { const L = won ? WIN : LOSE; return L[hash(ch.id || ch.name) % L.length](t + i * .37); };

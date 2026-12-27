// Base común de los juegos de movimiento: partida, marcadores, círculo de aviso, robots, público y decorados.
import * as T from '../vendor/three.module.js';
import { tex, lam, flat, fill } from './scenes.js';
import { hot } from './gfx.js';
import { REST, poseFromAngles } from './body.js';
import { Moves } from './moves.js';
import { Player, audio, beep } from './music.js';
import { starsOf, earn } from './prizes.js';

export const clamp = (x, a, b) => Math.min(b, Math.max(a, x)), rnd = (a, b) => a + Math.random() * (b - a), pick = a => a[Math.floor(Math.random() * a.length)], EASE = { facil: .75, normal: 1, dificil: 1.2 }, FLAT = [-Math.PI / 2, 0, 0], BOX = new T.BoxGeometry(1, 1, 1), BALL = new T.SphereGeometry(1, 24, 18), COLS = ['#ffd23f', '#19c2b5', '#ff5fa2', '#7bdc4a'], es = (v, d = 1) => v.toFixed(d).replace('.', ',');
/** Abre una partida con el reloj, la cámara y los avisos ya preparados. o: { world, view, music, lead, name, wait, tick, ready }. */
export function open(x, what, again, o) {
  const cast = x.players(), n = cast.length, mk = { lead: o.lead || 3.5, ticks: true, loop: !!o.music }, clock = o.clock || (o.beat ? new Player(o.music || null, mk) : x.clock(o.music || null, mk)); // beat: el juego va con la música y no se ralentiza
  let was = 0, closed = false;
  const G = x.match(cast, { kind: 'sport', what, again, player: { time: () => clock.time(), pause: () => clock.pause(), resume: () => clock.resume(), get error() { return clock.error; }, get waiting() { return clock.waiting; }, get ended() { return clock.ended; }, stop() { clock.stop(); o.stop?.(); } },
    person(p, f) { const t = clock.time() - x.lag(); p.vis = f.v; p.m?.see(f, t, EASE[p.lv] * (p.peque ? .85 : 1), clock.pace || 1); o.person?.(p, f, t); },
    tick(t) { const dt = clamp(t - was, 0, .25); was = t; x.$('count').textContent = t < 0 && t > -3 ? Math.ceil(-t) : ''; if (t > (o.hold || 0) && x.$('gWait').textContent && !G.keep) x.$('gWait').textContent = ''; if (!closed) o.tick(t, dt); } });
  if (o.world) x.stage.world(o.world, o.view); x.$('game').dataset.n = n; x.$('game').dataset.sport = what.id; x.$('multi').hidden = false; x.$('gScore').hidden = x.$('gStars').hidden = true; x.$('gName').textContent = o.name || what.name; x.$('gWait').textContent = o.wait || '';
  G.ps.forEach((p, i) => { p.i = i; p.m = new Moves(); p.av = x.stage.cast[i]; p.pts = 0; });
  return Object.assign(o.api = {
    G, n, ps: G.ps, clock, live: (p, idle = REST) => p.last && performance.now() - p.lastAt < 900 ? p.view || p.last : idle,
    say: (p, k, s, em) => x.feed(p, x.el('span', { className: k, textContent: s }), em ? x.el('em', { textContent: em }) : ''), big: (s, em) => x.$('feed').replaceChildren(x.el('span', { className: 'gold', textContent: s }), em ? x.el('em', { textContent: em }) : ''),
    bar: k => { x.$('gFill').style.transform = `scaleX(${clamp(k, 0, 1)})`; }, card: (p, a, b) => { p.sc.textContent = a; p.st.textContent = b; }, hint: s => { G.keep = !!s; x.$('gWait').textContent = s; },
    /** Mano del personaje en el mundo. */
    hand: (p, s) => { const h = p.av.joints['ha' + s], r = p.av.root.position; return [h[0] + r.x, h[1] + r.y, h[2] + r.z]; },
    /** Empuñadura: entre las dos manos si están juntas; si no, en la derecha. */
    grip(p) { const a = this.hand(p, 'R'), b = this.hand(p, 'L'), k = clamp((.5 - Math.hypot(a[0] - b[0], a[1] - b[1])) / .25, 0, 1) * .5; return a.map((v, i) => v + (b[i] - v) * k); },
    /** Cierra la partida: cada jugador trae p.score sobre 10 000. */
    end({ name, best, rec, unit, tip, title, rows, noPrize, team }) {
      closed = true; const top = [...G.ps].sort((a, b) => b.score - a.score)[0], old = x.record(what.id) || 0, val = rec ? rec(top) : 0, better = rec && val > old; if (better) x.record(what.id, val);
      x.results({ name: name || what.name, s: Math.round(top.score), title, team: team && G.ps.length > 1, best: best ? (better && old ? '¡Nuevo récord! ' : 'Récord: ') + best(better ? val : old) : '', tip: tip || '', rows, prizes: noPrize ? [] : earn(what.id, starsOf(top.score)), unit: unit ? (v, p) => unit(p || top) : v => v });
    },
  });
}
export const heart = (n, max) => '♥'.repeat(n) + '♡'.repeat(Math.max(0, max - n));
export function clap(k = 1) { const c = audio(), n = c.sampleRate * 1.6, b = c.createBuffer(1, n, c.sampleRate), d = b.getChannelData(0); for (let q = 0; q < 90 * k; q++) { const at = Math.floor(Math.random() * n * .85), a = .25 * Math.sin(Math.PI * at / n); for (let i = 0; i < 500 && at + i < n; i++) d[at + i] += (Math.random() * 2 - 1) * a * Math.exp(-i / 90); } const s = c.createBufferSource(), g = c.createGain(); g.gain.value = .5; s.buffer = b; s.connect(g); g.connect(c.destination); s.start(); }
export const thud = (v = 1) => { beep(0, 120, .35 * v, .12); beep(0, 65, .3 * v, .18); }, knock = (v = 1) => { beep(0, 240, .3 * v, .07); beep(0, 760, .12 * v, .04); };

/** Círculo que se cierra sobre un punto: hay que actuar cuando coincide con el fijo. */
export class Cue {
  constructor(g, r = .24) { const mk = o => { const m = new T.Mesh(new T.TorusGeometry(r, .013, 8, 56), new T.MeshBasicMaterial({ color: '#ffffff', transparent: true, depthTest: false, ...o })); m.renderOrder = 5; m.visible = false; g.add(m); return m; }; this.a = mk({ opacity: .8 }); this.b = mk({}); }
  set(pos, left, win, k = 1, from = .95) { const on = !!pos && left < from; this.a.visible = this.b.visible = on; if (!on) return; this.a.position.set(...pos); this.b.position.set(...pos); this.a.scale.setScalar(k); this.b.scale.setScalar(k * (1 + Math.max(0, left) * 3 / from)); this.b.material.color.set(Math.abs(left) < win * .4 ? '#ffd23f' : Math.abs(left) < win ? '#8dff6a' : '#ffffff'); }
}
/** Pelota con sombra y estela. */
export class Orb {
  constructor(g, r, mat, tail = 0) { this.r = r; this.m = new T.Mesh(BALL, mat); this.m.scale.setScalar(r); this.m.castShadow = true; this.s = new T.Mesh(new T.CircleGeometry(r * 1.5, 24), new T.MeshBasicMaterial({ color: '#2b0b1e', transparent: true, opacity: .35, depthWrite: false })); this.s.rotation.x = -Math.PI / 2; g.add(this.m, this.s); this.log = []; this.t = Array.from({ length: tail }, (_, i) => { const m = new T.Mesh(BALL, new T.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: .28 * (1 - i / tail), depthWrite: false })); g.add(m); return m; }); this.at(null); }
  at(p, spin = 0) { this.m.visible = this.s.visible = !!p; if (p) { this.m.position.set(...p); this.m.rotation.x -= spin; this.s.position.set(p[0], .015, p[2]); this.s.scale.setScalar(.6 + Math.min(1, p[1] * .25)); this.log.unshift(p); this.log.length = Math.min(this.log.length, this.t.length * 2 + 2); } else this.log.length = 0; this.t.forEach((m, i) => { const q = this.log[(i + 1) * 2]; m.visible = !!q && !!p; if (q) { m.position.set(...q); m.scale.setScalar(this.r * (1 - i * .1)); } }); }
}

/** Robot de feria: cuerpo redondo, cara luminosa y brazos de muelle. Mira hacia +z. */
export class Robot {
  constructor(par, col, { k = 1, gloves = '#e8232f', legs = true } = {}) {
    const g = this.g = new T.Group(); this.k = k; const add = (geo, m, x, y, z, sx = 1, sy = sx, sz = sx, to = g) => { const q = new T.Mesh(geo, m); q.position.set(x, y, z); q.scale.set(sx, sy, sz); q.castShadow = true; q.receiveShadow = true; to.add(q); return q; };
    const steel = lam({ color: '#c9d2de', roughness: .3, metalness: .6 }), dark = lam({ color: '#2a2f3f', roughness: .4 }); this.body = lam({ color: col, roughness: .35, metalness: .15 }); this.eyeM = flat({ color: hot('#7df5ff', 2.4) }); this.gl = lam({ color: gloves, roughness: .35 });
    if (legs) for (const s of [-1, 1]) { this[s < 0 ? 'legL' : 'legR'] = add(new T.CylinderGeometry(.07, .08, .62, 14), steel, s * .16, .36, 0); add(BALL, dark, 0, -.34, .06, .13, .08, .2, this[s < 0 ? 'legL' : 'legR']); }
    this.top = new T.Group(); this.top.position.y = .62; g.add(this.top); const t = this.top; add(BALL, this.body, 0, .36, 0, .36, .4, .3, t); add(new T.TorusGeometry(.3, .035, 10, 40), steel, 0, .24, 0, 1, 1, 1, t).rotation.x = Math.PI / 2; add(new T.CircleGeometry(.11, 30), flat({ color: hot('#ffd23f', 1.8) }), 0, .44, .295, 1, 1, 1, t).rotation.x = -.22;
    this.head = new T.Group(); this.head.position.y = .95; t.add(this.head); const hd = this.head; add(BALL, this.body, 0, .02, 0, .28, .23, .24, hd); add(BALL, dark, 0, .02, .07, .22, .155, .19, hd); this.eyes = [-1, 1].map(s => add(BALL, this.eyeM, s * .085, .04, .245, .035, .05, .02, hd)); add(new T.CylinderGeometry(.012, .012, .16, 8), steel, 0, .3, 0, 1, 1, 1, hd); add(BALL, this.gl, 0, .4, 0, .045, .045, .045, hd);
    const rod = new T.CylinderGeometry(.05, .05, 1, 12); this.arm = {}; for (const [q, s] of [['L', -1], ['R', 1]]) { add(BALL, steel, s * .36, .55, 0, .09, .09, .09, t); this.arm[q] = { s, rod: add(rod, steel, 0, 0, 0, 1, 1, 1, t), g: add(BALL, this.gl, 0, 0, 0, .15, .15, .17, t), p: [s * .3, .62, .35] }; this.reach(q, this.arm[q].p); }
    g.scale.setScalar(k); par.add(g);
  }
  /** Lleva un guante a un punto, relativo al tronco. L queda a la izquierda de la pantalla. */
  reach(q, p) { const a = this.arm[q], v = new T.Vector3(a.s * .36, .55, 0), w = new T.Vector3(...p), d = w.clone().sub(v); a.g.position.copy(w); a.rod.position.copy(v).addScaledVector(d, .5); a.rod.scale.y = d.length(); a.rod.quaternion.setFromUnitVectors(UP, d.normalize()); }
  face(c) { this.eyeM.color.copy(hot(c, 2.4)); }
}
const UP = new T.Vector3(0, 1, 0);
/** Cartel del juego repetido. */
export const sign = (bg, ink = '#fff', rx = 3) => tex(1024, 128, (q, w, h) => { fill(q, w, h, bg); q.fillStyle = '#ffd23f'; q.fillRect(0, 0, w, 9); q.fillStyle = ink; q.font = '400 62px "Bowlby One",Impact,sans-serif'; q.textAlign = 'center'; q.textBaseline = 'middle'; q.fillText('Just cAImera', w / 2, h / 2 + 8); }, rx, 1);

export const IDLE = [poseFromAngles({ aR: [150, 172], aL: [16, 8], lR: [10, 4], lL: [10, 4] }), poseFromAngles({ aR: [35, -70, .4, .6], aL: [35, -70, .4, .6], lR: [8, 3], lL: [12, 5] })];

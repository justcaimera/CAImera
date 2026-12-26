// Tenis: el personaje corre solo hasta la pelota y quien juega la golpea con el brazo en el momento justo.
import * as T from '../vendor/three.module.js';
import { kit, tex, lam, flat, fill, grain, grad } from './scenes.js';
import { GFX } from './gfx.js';
import { poseFromAngles, norm, cross } from './body.js';
import { Swing } from './swing.js';
import { Player, audio, beep, sfx } from './music.js';
import { starsOf, earn } from './prizes.js';

const LV = { facil: { win: .42, ease: .8, F: 1.95, cpu: .74 }, normal: { win: .32, ease: 1, F: 1.65, cpu: .86 }, dificil: { win: .24, ease: 1.2, F: 1.35, cpu: .95 } };
const ZN = 0, ZF = -8.4, NET = -4.2, HALF = 2.55, GAMES = 2, clamp = (x, a, b) => Math.min(b, Math.max(a, x)), rnd = (a, b) => a + Math.random() * (b - a);
/** Tanteo de tenis: a cuatro puntos cada juego (con 40 iguales, punto decisivo) y a dos juegos el partido. */
export class Score {
  constructor() { this.pts = [0, 0]; this.games = [0, 0]; this.all = [0, 0]; }
  /** Devuelve 'punto', 'juego' o 'partido'. */
  win(k) { this.all[k]++; if (++this.pts[k] < 4) return 'punto'; this.pts = [0, 0]; return ++this.games[k] >= GAMES ? 'partido' : 'juego'; }
  text(k) { return ['0', '15', '30', '40'][this.pts[k]]; }
}
/** Trayectoria con un bote. u pasa de 0 a 1; más allá, la pelota sigue de largo. */
export function flight(s, t) {
  const u = Math.max(0, (t - s.t0) / s.F), b = .7, y = u < b ? (q => s.a[1] * (1 - q) + .09 * q + 4 * s.h * q * (1 - q))(u / b) : (q => .09 * (1 - q) + s.b[1] * q + 1.5 * q * (1 - q))((u - b) / (1 - b));
  return [s.a[0] + (s.b[0] - s.a[0]) * u, Math.max(.09, y), s.a[2] + (s.b[2] - s.a[2]) * u];
}

const mixA = (a, b, k) => { const o = {}; for (const q in a) o[q] = Array.isArray(a[q]) ? a[q].map((v, i) => v + ((b[q]?.[i] ?? v) - v) * k) : a[q] + ((b[q] ?? a[q]) - a[q]) * k; return o; }, legs = { lR: [15, 4, .35, -.25], lL: [15, 4, .35, -.25] };
const READY = { ...legs, aR: [32, 62, .7, 1.4], aL: [32, 40, .7, 1.3], yaw: 0, lean: 0 }, BACK = { ...legs, aR: [92, 112, -.7, -.5], aL: [70, 60, .8, .9], yaw: 28, lean: 0 }, HIT = { ...legs, aR: [82, 88, .8, .7], aL: [60, 70, .2, .4], yaw: -8, lean: 3 }, AFTER = { ...legs, aR: [70, -70, 1.1, 1], aL: [40, 50, .2, .4], yaw: -26, lean: 0 };
const TOSS = { ...legs, aR: [100, 175, -.4, -.4], aL: [160, 172, .4, .3], yaw: 14, lean: -5 }, SMASH = { ...legs, aR: [165, 172, .5, .6], aL: [80, 60, .4, .5], yaw: -6, lean: 4 };
const KEYS = { drive: [[-.55, READY], [-.2, BACK], [0, HIT], [.2, AFTER], [.6, READY]], serve: [[-1, READY], [-.35, TOSS], [0, SMASH], [.22, AFTER], [.65, READY]] };
/** Postura de quien controla la máquina; d: segundos desde el golpe. */
function cpuPose(d, kind, run, ph) {
  const K = KEYS[kind] || KEYS.drive; let k = K.at(-1)[1]; if (d <= K[0][0]) k = K[0][1]; else for (let i = 1; i < K.length; i++) if (d <= K[i][0]) { k = mixA(K[i - 1][1], K[i][1], (d - K[i - 1][0]) / (K[i][0] - K[i - 1][0])); break; }
  return poseFromAngles(run > .3 ? { ...k, ...runLegs(run, ph) } : k);
}
const runLegs = (v, ph) => { const a = Math.min(1, v / 3), s = Math.sin(ph), c = Math.cos(ph), leg = (q, w) => [10, 4, q * .7 * a, q * .7 * a - (.2 + Math.max(0, w)) * a]; return { lR: leg(s, c), lL: leg(-s, -c) }; };

function world() {
  const { g, put } = kit(), flatR = [-Math.PI / 2, 0, 0], box = new T.BoxGeometry(1, 1, 1);
  put(new T.PlaneGeometry(120, 60), flat({ map: grad([0, '#3b9bff'], [.6, '#a9e2ff'], [1, '#e9f8ff']) }), 0, 16, -46, { cast: false, recv: false });
  put(new T.PlaneGeometry(60, 50), lam({ map: tex(256, 256, (q, w, h) => { fill(q, w, h, '#1f8a5f'); grain(q, w, h, 5000, ['#0f5a3c', '#4fc08e'], .25, 3); }, 14, 12), roughness: .9, fx: { ground: .5 } }), 0, -.02, -8, { cast: false, rot: flatR });
  // pista de tierra batida: 512 puntos de ancho para 2×3,1 unidades
  const W = 3.1, Z0 = 1.15, Z1 = ZF - 1.15, L = Z0 - Z1, court = tex(1024, 2048, (q, w, h) => {
    fill(q, w, h, '#d5683a'); grain(q, w, h, 26000, ['#8f3514', '#ffb58a', '#b84d22'], .28, 4); q.fillStyle = '#fff'; const X = x => (x + W) / (2 * W) * w, Y = z => (z - Z1) / L * h, l = 9, line = (x0, z0, x1, z1) => q.fillRect(X(x0) - l / 2, Y(z0) - l / 2, X(x1) - X(x0) + l, Y(z1) - Y(z0) + l);
    const s = 2.15, a = ZN + .45, b = ZF - .45, m = 2.1; for (const x of [-HALF, -s, s, HALF]) line(x, b, x, a); for (const z of [a, b]) line(-HALF, z, HALF, z); line(-s, NET - m, s, NET - m); line(-s, NET + m, s, NET + m); line(0, NET - m, 0, NET + m);
  }); put(new T.PlaneGeometry(W * 2, L), lam({ map: court, roughness: .95, fx: { ground: .35 } }), 0, 0, (Z0 + Z1) / 2, { cast: false, rot: flatR });
  const white = lam({ color: '#ffffff' }), dark = lam({ color: '#23413a' }), net = tex(512, 128, (q, w, h) => { q.clearRect(0, 0, w, h); q.strokeStyle = 'rgba(20,24,30,.8)'; q.lineWidth = 2; for (let i = 0; i <= w; i += 10) { q.beginPath(); q.moveTo(i, 0); q.lineTo(i, h); q.stroke(); } for (let i = 0; i <= h; i += 10) { q.beginPath(); q.moveTo(0, i); q.lineTo(w, i); q.stroke(); } });
  put(new T.PlaneGeometry(W * 2, .8), new T.MeshBasicMaterial({ map: net, transparent: true, side: T.DoubleSide }), 0, .42, NET, { cast: false, recv: false }); put(box, white, 0, .84, NET, { sc: [W * 2, .08, .04] }); for (const s of [-1, 1]) put(new T.CylinderGeometry(.05, .05, .95, 12), dark, s * W, .47, NET);
  // muro y gradas con público
  const wall = tex(1024, 128, (q, w, h) => { fill(q, w, h, '#0f5c47'); q.fillStyle = '#ffd23f'; q.fillRect(0, 0, w, 9); q.fillStyle = '#fff'; q.font = '400 62px "Bowlby One",Impact,sans-serif'; q.textAlign = 'center'; q.textBaseline = 'middle'; q.fillText('Just cAImera', w / 2, h / 2 + 8); }, 3, 1);
  put(new T.PlaneGeometry(24, 1.1), lam({ map: wall }), 0, .55, ZF - 3.6, { cast: false });
  const crowd = tex(1024, 512, (q, w, h) => { fill(q, w, h, '#4b5563'); const sk = ['#f3c19c', '#dea077', '#99603c', '#4b2a1a'], cl = ['#e8232f', '#2f6bff', '#ffd23f', '#ffffff', '#19c2b5', '#ff5fa2', '#7a4fd0', '#ff9f3a']; for (let r = 0; r < 8; r++) { q.fillStyle = r % 2 ? '#3f4854' : '#566072'; q.fillRect(0, r * 64, w, 64); for (let i = 0; i < 28; i++) { if (Math.random() < .12) continue; const x = i * 37 + 18 + rnd(-5, 5), y = r * 64 + 40 + rnd(-3, 3); q.fillStyle = cl[Math.floor(Math.random() * 8)]; q.beginPath(); q.ellipse(x, y + 16, 15, 17, 0, 0, 7); q.fill(); q.fillStyle = sk[Math.floor(Math.random() * 4)]; q.beginPath(); q.arc(x, y - 8, 9.5, 0, 7); q.fill(); q.fillStyle = ['#2a1a12', '#6b4423', '#d9a441', '#1d1417'][Math.floor(Math.random() * 4)]; q.beginPath(); q.arc(x, y - 11, 9.5, Math.PI, 0); q.fill(); } } }, 2, 1), cm = lam({ map: crowd, color: '#8d8a9c', roughness: 1 });
  const back = put(new T.PlaneGeometry(26, 7), cm, 0, 3.3, ZF - 6.2, { cast: false, rot: [-.75, 0, 0] }), sides = [-1, 1].map(s => { const q = new T.Group(); q.position.set(s * 8.4, 0, -6); q.rotation.y = -s * Math.PI / 2; put(new T.PlaneGeometry(24, 1), lam({ map: wall }), 0, .5, 2.1, { cast: false, to: q }); put(new T.PlaneGeometry(26, 7), cm, 0, 3, -.6, { cast: false, rot: [-.75, 0, 0], to: q }); g.add(q); return q; });
  return { g, crowd: [back, ...sides], fog: ['#dff3ff', 30, 80], sun: ['#fff2d6', 3, [-5, 8, 3]], amb: ['#ffffff', '#c98a62', GFX.real ? 2.3 : 1.7], look: { fogC: '#ffffff', fogK: [.002, .3, 14], sunAt: [-13, 20, -60], shafts: 0, exposure: .9 } };
}
function racket(col) {
  const q = new T.Group(), m = lam({ color: col, roughness: .35 }), grip = lam({ color: '#2b0b1e' }), rim = new T.Mesh(new T.TorusGeometry(.15, .016, 10, 36), m); rim.scale.y = 1.25; rim.position.y = .5; const str = new T.Mesh(new T.CircleGeometry(.15, 28), new T.MeshBasicMaterial({ transparent: true, side: T.DoubleSide, map: tex(128, 128, g => { g.strokeStyle = 'rgba(255,255,255,.95)'; g.lineWidth = 2; for (let i = 4; i < 128; i += 10) { g.beginPath(); g.moveTo(i, 0); g.lineTo(i, 128); g.moveTo(0, i); g.lineTo(128, i); g.stroke(); } }) })); str.scale.y = 1.25; str.position.y = .5;
  const h = new T.Mesh(new T.CylinderGeometry(.02, .024, .26, 10), grip), n = new T.Mesh(new T.CylinderGeometry(.013, .018, .14, 8), m); h.position.y = .1; n.position.y = .27; q.add(rim, str, h, n); q.traverse(o => { if (o !== str) o.castShadow = true; }); return q;
}
const MB = new T.Matrix4(), vA = new T.Vector3(), vB = new T.Vector3(), vC = new T.Vector3();
/** Coloca la raqueta en la mano, con las cuerdas mirando a la red. */
function hold(rk, av, side) {
  const o = av.joints, S = side > 0 ? 'R' : 'L', d = norm([0, 1, 2].map(i => o['ha' + S][i] - o['wr' + S][i])), y = norm([d[0] * .85, d[1] * .85 + .38, d[2] * .85]), xx = norm(cross(y, [0, 0, 1]), [1, 0, 0]), z = cross(xx, y); rk.quaternion.setFromRotationMatrix(MB.makeBasis(vA.set(...xx), vB.set(...y), vC.set(...z))); rk.position.set(...o['ha' + S]).add(av.root.position);
}
function clap(k = 1) { const c = audio(), n = c.sampleRate * 1.6, b = c.createBuffer(1, n, c.sampleRate), d = b.getChannelData(0); for (let q = 0; q < 90 * k; q++) { const at = Math.floor(Math.random() * n * .85), a = .25 * Math.sin(Math.PI * at / n); for (let i = 0; i < 500 && at + i < n; i++) d[at + i] += (Math.random() * 2 - 1) * a * Math.exp(-i / 90); } const s = c.createBufferSource(), g = c.createGain(); g.gain.value = .5; s.buffer = b; s.connect(g); g.connect(c.destination); s.start(); }
const pock = v => { beep(0, 240, .3 * v, .07); beep(0, 760, .12 * v, .04); };

/** x: utilidades de main.js (partida, marcadores, resultados). */
export function tennisMode(x) {
  const what = { id: 'tenis', mode: 'tenis', name: 'Tenis', sport: true, sides: true };
  async function start() {
    const ps = x.players(), n = ps.length, coop = n === 2 && x.rule() === 'equipo', pool = x.chars().filter(c => !ps.includes(c) && !!c.model === !!ps[0].model).sort(() => Math.random() - .5), cpu = k => pool[k] || ps[0];
    // cast: primero el lado de cerca y luego el de lejos
    const near = n === 1 ? 1 : n === 2 && !coop ? 1 : 2, cast = n === 1 ? [ps[0], cpu(0)] : n === 2 ? (coop ? [...ps, cpu(0), cpu(1)] : ps) : n === 3 ? [...ps, cpu(0)] : ps, hum = ps.map((_, i) => i), dbl = near === 2, vsCpu = n === 1 || coop;
    const lvs = x.levels(), sc = new Score(), clock = new Player(null, { lead: 3.5, ticks: true }), w = world();
    const pl = cast.map((ch, i) => { const side = i < near ? 0 : 1, k = side ? i - near : i, home = dbl ? (k ? 1.3 : -1.3) : 0; return { i, side, home, x: home, to: home, z: side ? ZF : ZN, human: i < n, lv: LV[lvs[i < n ? i : 0]], hand: 1, v: 0, ph: 0, hitAt: -9, kind: 'drive', sw: new Swing(), good: 0, great: 0, miss: 0, kid: ch.kid }; });
    const G = x.match(cast, { kind: 'tenis', what, hum, again: start, player: { time: () => clock.time(), pause: () => clock.pause(), resume: () => clock.resume(), stop() { clock.stop(); x.stage.extra(null); } }, tick,
      person(p, f, now) { const q = pl[G.ps.indexOf(p)], s = q.sw.see(f, now, q.lv.ease); q.seen = now; if (s) swing(q, clock.time() - x.lag() - (now - s.t), s); } });
    G.pl = pl; G.sc = sc; G.cue = i => phase === 'toss' && server() === pl[i] ? at : phase === 'rally' && shot?.to === pl[i] ? shot.T : null; x.stage.world(w, { pos: [0, 3.05, 5.3], look: [0, 1, -4.2] });
    const g = new T.Group(), COL = ['#ffd23f', '#19c2b5', '#ff5fa2', '#7bdc4a'], rks = pl.map(q => { const r = racket(COL[q.i]); g.add(r); return r; }), bm = lam({ color: '#e6ff3a', emissive: '#a8c800', emissiveIntensity: .45 }), bg = new T.SphereGeometry(1, 20, 14), ball = new T.Mesh(bg, bm); ball.castShadow = true; g.add(ball);
    const tail = Array.from({ length: 7 }, (_, i) => { const m = new T.Mesh(bg, new T.MeshBasicMaterial({ color: '#f4ff9a', transparent: true, opacity: .3 * (1 - i / 7), depthWrite: false })); g.add(m); return m; }), spot = new T.Mesh(new T.CircleGeometry(.13, 24), new T.MeshBasicMaterial({ color: '#2b0b1e', transparent: true, opacity: .4, depthWrite: false })); spot.rotation.x = -Math.PI / 2; g.add(spot);
    const ringM = new T.MeshBasicMaterial({ color: '#ffffff', transparent: true, depthTest: false }), ring = new T.Mesh(new T.TorusGeometry(.24, .011, 8, 56), ringM), aim = new T.Mesh(new T.TorusGeometry(.24, .012, 8, 48), new T.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: .75, depthTest: false })); ring.renderOrder = aim.renderOrder = 5; g.add(ring, aim); x.stage.extra(g);
    let phase = 'wait', at = 0, srv = 0, turn = [0, 0], shot = null, rally = 0, tries = 0, long = 0, was = 0, over = false; const trail = [];
    const say = (q, k, s, em) => x.feed(G.ps[q.i], x.el('span', { className: k, textContent: s }), em ? x.el('em', { textContent: em }) : ''), big = (s, em) => x.$('feed').replaceChildren(x.el('span', { className: 'gold', textContent: s }), em ? x.el('em', { textContent: em }) : ''), team = k => pl.filter(q => q.side === k), names = k => { const a = team(k).map(q => x.nameOf(G.ps[q.i])); return a.join(' y '); };
    const card = () => { G.ps.forEach((p, i) => { const k = pl[i].side; p.sc.textContent = sc.text(k); p.st.textContent = sc.games[k] === 1 ? '1 juego' : `${sc.games[k]} juegos`; }); x.$('gFill').style.transform = `scaleX(${Math.min(1, Math.max(...[0, 1].map(k => (sc.games[k] * 4 + sc.pts[k]) / (GAMES * 4))))})`; };
    card(); x.$('gName').textContent = 'Tenis: gana quien llegue antes a dos juegos'; x.$('gWait').textContent = 'Golpea con el brazo cuando el círculo se cierre sobre la pelota';
    const server = () => { const t = team(srv); return t[turn[srv] % t.length]; }, sz = q => q.side ? .4 : -.4;
    /** Prepara un golpe desde a hacia el punto X del campo contrario. */
    function send(q, t0, a, X, fast = 1) {
      const side = 1 - q.side, foes = team(side), to = foes.length > 1 ? foes[X > 0 ? 1 : 0] : foes[0], F = to.lv.F * (vsCpu && to.human ? 1 : .96) * fast * Math.max(.78, 1 - rally * .018); X = clamp(X, -2.2, 2.2); q.hitAt = t0; q.kind = phase === 'toss' ? 'serve' : 'drive'; rally++; long = Math.max(long, rally);
      shot = { q, to, t0, F, T: t0 + F, a, b: [X, to.kid ? .85 : 1, to.z + sz(to)], h: 1.05, from: side, bounced: false }; to.to = X - to.hand * .55; for (const o of pl) if (o !== to) o.to = o.home; phase = 'rally';
      if (!to.human) { let p = to.lv.cpu; if (q.great3) p -= .34; if (fast < .95) p -= .12; p -= Math.max(0, rally - 6) * .03; shot.ret = Math.random() < p; if (!shot.ret) to.to += (X > to.x ? -1 : 1) * rnd(1, 1.4); }
      q.great3 = false;
    }
    function swing(q, t, s) {
      if (over) return; const mine = (phase === 'toss' && server() === q) || (phase === 'rally' && shot?.to === q); if (!mine) return; const T1 = phase === 'toss' ? at : shot.T, err = t - T1, W = q.lv.win; if (Math.abs(err) > W) { if (err < 0 && err > -W * 2.4) say(q, 'miss', 'Pronto', 'Espera a que se cierre el círculo'); return; }
      const k = Math.abs(err) / W, great = k < .36, strong = s.v > 4.6, now = clock.time(), pos = phase === 'toss' ? tossAt(now) : flight(shot, now); if (phase === 'rally') q.hand = s.side; pos[1] = Math.max(.35, pos[1]);
      // pronto cruza la pelota hacia el lado contrario de la mano; tarde la abre hacia ese lado
      const foe = team(1 - q.side), away = foe.length > 1 ? (Math.random() < .5 ? -1 : 1) : (foe[0].x > 0 ? -1 : 1), X = great ? away * rnd(1.4, 2.1) : Math.sign(err || 1) * s.side * (.5 + k * 1.6);
      if (great) q.great++; q.good++; q.great3 = great; q.tries = 0; tries = 0; say(q, great ? 'perfect' : k < .7 ? 'super' : 'good', great ? '¡PERFECTO!' : strong ? '¡FUERTE!' : k < .7 ? '¡BIEN!' : 'Por poco'); pock(1); if (great) sfx.hit(Math.min(7, rally), .5); send(q, now, pos, X, (great ? .9 : 1) * (strong ? .92 : 1));
    }
    const tossAt = t => { const q = server(), u = clamp((t - (at - 1.05)) / 1.05, 0, 1.35), h = q.kid ? 1.55 : 2.05; return [q.x + q.hand * .28, 1.1 + (h - 1.1) * u + 4 * .75 * u * (1 - u), q.z + sz(q) * .6]; };
    function serve(t) { const q = server(); phase = 'toss'; q.kind = 'serve'; at = t + (q.human ? 1.7 : 1.4); shot = null; rally = 0; q.hitAt = q.human ? -9 : at; for (const o of pl) o.to = o.home; if (q.human) say(q, 'perfect', '¡SACA!', 'Sube el brazo y golpea'); }
    function point(k, t, why) {
      const r = sc.win(k); phase = 'dead'; at = t + (r === 'punto' ? 2.3 : 3.2); ring.visible = aim.visible = false; card(); const a = sc.text(0), b = sc.text(1), mine = team(k).some(q => q.human);
      if (r === 'partido') { big('¡Partido!', `Gana ${names(k)}`); over = true; at = t + 3; sfx.gold(); clap(2); x.stage.burst(120); } else if (r === 'juego') { big(`Juego para ${names(k)}`, `${sc.games[0]} a ${sc.games[1]}`); srv = 1 - srv; if (srv === 0) { turn[0]++; turn[1]++; } sfx.gold(); clap(1.4); } else { big(a === b ? (a === '40' ? 'Punto decisivo' : `${a} iguales`) : `${a} - ${b}`, why); if (mine) clap(.8); if (vsCpu && !mine) sfx.miss(); }
    }
    function tick(t) {
      const dt = Math.min(.25, Math.max(0, t - was)); was = t; x.$('count').textContent = t < 0 && t > -3 ? Math.ceil(-t) : ''; if (t >= 0 && phase === 'wait') { x.$('gWait').textContent = ''; serve(t); }
      const lag = x.lag() + .14; let pos = null, cue = null;
      if (phase === 'toss') { const q = server(); pos = tossAt(t); cue = q.human && t < at + q.lv.win ? [q, at, [q.x + q.hand * .28, q.kid ? 1.55 : 2.05, q.z + sz(q) * .6]] : null;
        if (!q.human && t >= at) { pock(.8); send(q, at, tossAt(at), rnd(-1.7, 1.7), 1.04); } else if (q.human && t > at + q.lv.win + lag) { if (++tries < 2) { say(q, 'miss', 'Otra vez', 'Golpea cuando se cierre el círculo'); at = t + 1.5; } else { tries = 0; pock(.5); say(q, 'good', 'Saque suave'); send(q, t, tossAt(at), rnd(-1, 1), 1.12); } } }
      else if (phase === 'rally' && shot) { const s = shot, q = s.to; pos = flight(s, t); if (!s.bounced && t > s.t0 + s.F * .7) { s.bounced = true; beep(0, 170, .1, .06); }
        if (q.human) { if (t < s.T + q.lv.win) cue = [q, s.T, s.b]; if (t > s.T + q.lv.win + lag) { q.miss++; say(q, 'miss', 'Se te escapa'); point(s.from ? 0 : 1, t, rally > 1 ? `Peloteo de ${rally} golpes` : 'Saque directo'); } }
        else if (s.ret && t >= s.T) { q.hitAt = s.T; pock(.8); const wide = lvs[0] === 'facil' ? 1.1 : lvs[0] === 'normal' ? 1.7 : 2.1; send(q, s.T, s.b.slice(), rnd(-wide, wide)); pos = flight(shot, t); } else if (!s.ret) { if (t > s.T - .25) q.hitAt = s.T + .1; if (t > s.T + .3) { say(s.q, 'gold', '¡PUNTO!'); point(s.from ? 0 : 1, t, rally > 1 ? `Peloteo de ${rally} golpes` : 'Saque directo'); } } }
      else if (phase === 'dead') { if (shot && t < shot.T + 1.6) pos = flight(shot, t); if (t > at) { if (over) return finish(); serve(t); } }
      // personajes: corren hacia su sitio y golpean
      pl.forEach((q, i) => {
        const d = q.to - q.x, v = clamp(d * 4.5, -3.6, 3.6); q.x += v * dt; q.v += (Math.abs(v) - q.v) * Math.min(1, dt * 10); q.ph += dt * (4 + q.v * 3.2); if (Math.abs(d) < .02) q.v *= .8; const p = G.ps[i], lift = 0; let pose;
        const live = q.human && p.last && performance.now() - p.lastAt < 900; if (live) { pose = p.last; if (q.v > .5) { const r = poseFromAngles(runLegs(q.v, q.ph)); pose = Float32Array.from(p.last); for (let j = 33; j < 63; j++) pose[j] = r[j]; } } else pose = cpuPose(t - q.hitAt, q.kind, q.v, q.ph);
        x.stage.stand(i, pose, q.x, lift, q.z, !q.side); hold(rks[i], x.stage.cast[i], q.human ? q.hand : 1);
      });
      const R = .085; ball.visible = spot.visible = !!pos; if (pos) { ball.position.set(...pos); ball.scale.setScalar(pos[2] < -5 ? R * 1.25 : R); spot.position.set(pos[0], .012, pos[2]); spot.scale.setScalar(.6 + Math.min(1, pos[1] * .3)); trail.unshift(pos); trail.length = Math.min(trail.length, 15); } else trail.length = 0;
      tail.forEach((m, i) => { const p = trail[(i + 1) * 2]; m.visible = !!p && phase === 'rally'; if (p) { m.position.set(...p); m.scale.setScalar(R * (1 - i * .1)); } });
      ring.visible = aim.visible = false; if (cue) { const [q, T1, p] = cue, left = T1 - t; if (left < .95) { const f = q.side ? 1.7 : 1; ring.visible = aim.visible = true; ring.position.set(...p); aim.position.set(...p); aim.scale.setScalar(f); ring.scale.setScalar(f * (1 + Math.max(0, left) * 3.4)); ringM.color.set(Math.abs(left) < q.lv.win * .4 ? '#ffd23f' : Math.abs(left) < q.lv.win ? '#8dff6a' : '#ffffff'); } }
    }
    function finish() {
      const won = sc.games[0] > sc.games[1] ? 0 : 1, tot = sc.all[0] + sc.all[1], val = k => { const h = team(k).reduce((a, q) => ({ g: a.g + q.good, m: a.m + q.miss, p: a.p + q.great }), { g: 0, m: 0, p: 0 }); return Math.round(10000 * Math.min(1, .55 * sc.all[k] / tot + (won === k ? .28 : 0) + .17 * Math.min(1, 2.2 * h.p / Math.max(1, h.g + h.m)) + (sc.games[1 - k] === 0 && won === k ? .1 : 0))); };
      G.ps.forEach((p, i) => { p.score = val(pl[i].side) + (pl[i].side === won ? .4 : 0); }); const s = val(0), old = x.record('tenis') || 0, best = vsCpu ? Math.max(old, long) : 0; if (vsCpu && long > old) x.record('tenis', long);
      x.results({ name: `Tenis: ${sc.games[0]} a ${sc.games[1]}`, s, stars: vsCpu, title: vsCpu ? (won ? '¡A por la revancha!' : n > 1 ? '¡Habéis ganado!' : '¡Has ganado!') : `¡Gana${dbl ? 'n' : ''} ${names(won)}!`, best: vsCpu ? (long > old && old ? `¡Nuevo récord! Peloteo de ${long} golpes` : `Peloteo más largo: ${best} golpes`) : `Peloteo más largo: ${long} golpes`, tip: pl.filter(q => q.human).map(q => `${n > 1 ? x.nameOf(G.ps[q.i]) + ': ' : ''}${q.good} ${q.good === 1 ? 'golpe' : 'golpes'}, ${q.great} ${q.great === 1 ? 'perfecto' : 'perfectos'}`).join('. ') + '.', prizes: vsCpu ? earn('tenis', starsOf(s)) : [], unit: (_, p) => { const k = sc.games[pl[G.ps.indexOf(p)].side]; return k === 1 ? '1 juego' : `${k} juegos`; } });
    }
  }
  return { what, start, warm: async () => null };
}

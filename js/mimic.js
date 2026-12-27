// Posturas locas: el juego dice una postura (un animal o algo raro) y hay que ponerla. Da puntos por parecido y rapidez.
import * as T from '../vendor/three.module.js';
import { J, REST, poseFromAngles } from './body.js';
import { lam, flat } from './scenes.js';
import { hot, GFX } from './gfx.js';
import { venue } from './venues.js';
import { renderLoop, beep, sfx } from './music.js';
import { say as speak } from './voice.js';
import { icon } from './walls.js';
import { podiums } from './statues.js';
import { open, clamp, clap, BOX, BALL, COLS } from './arena.js';

const U = [8, 4], D = [14, 8], two = (a, l = U, o) => ({ aR: a, aL: a, lR: l, lL: l, ...o }), s = (aR, aL, l = U, m = l, o) => ({ aR, aL, lR: l, lL: m, ...o }), flip = k => ({ ...k, aR: k.aL, aL: k.aR, lR: k.lL, lL: k.lR, lean: -(k.lean || 0) });
const A_ = (id, name, em, tip, k, hard) => ({ id, name, em, tip, k, hard: !!hard, set: 'animales' }), B_ = (...a) => ({ ...A_(...a), set: 'raras' });
/** Catálogo. Ángulos: 0 brazo abajo, 90 en cruz, 180 arriba. Los lados valen al revés. */
export const LIST = [
  A_('flamenco', 'el flamenco', '🦩', 'A la pata coja', s([36, 30], [36, 30], [36, -48], [2, 0]), 1),
  A_('aguila', 'el águila', '🦅', 'Alas abiertas y en alto', two([112, 84])),
  A_('mono', 'el mono', '🐵', 'Una mano a la cabeza y otra a la axila', s([122, 215], [62, -112], [26, 4])),
  A_('gorila', 'el gorila', '🦍', 'Brazos colgando y piernas abiertas', two([54, 16], [36, 14])),
  A_('cangrejo', 'el cangrejo', '🦀', 'Pinzas arriba y piernas dobladas', two([62, 155], [46, 2])),
  A_('elefante', 'el elefante', '🐘', 'Un brazo arriba, como la trompa', s([166, 172], D)),
  A_('jirafa', 'la jirafa', '🦒', 'Un brazo de cuello, con la mano de cabeza', s([176, 92], D, [4, 2])),
  A_('pinguino', 'el pingüino', '🐧', 'Brazos pegados y manos hacia fuera', two([22, 84], [2, 2])),
  A_('rana', 'la rana', '🐸', 'Bien agachada, con las rodillas abiertas', two([58, 14], [64, -6]), 1),
  A_('conejo', 'el conejo', '🐰', 'Los brazos son las orejas', two([146, 184], [5, 2])),
  A_('gallina', 'la gallina', '🐔', 'Manos a las axilas y codos fuera', two([78, -72], [24, 4])),
  A_('cocodrilo', 'el cocodrilo', '🐊', 'Los dos brazos a un lado, como una boca', s([118, 120], [-58, -66], [16, 10]), 1),
  A_('serpiente', 'la serpiente', '🐍', 'Manos juntas arriba y cuerpo inclinado', two([166, 198], [3, 1], { lean: 15 })),
  A_('oso', 'el oso', '🐻', 'Garras arriba y piernas abiertas', two([112, 160], [24, 18])),
  A_('pulpo', 'el pulpo', '🐙', 'Brazos ondulados y rodillas dobladas', two([108, 48], [32, 12])),
  A_('mariposa', 'la mariposa', '🦋', 'Alas abiertas hacia arriba', two([142, 112], [16, 10])),
  A_('tiburon', 'el tiburón', '🦈', 'Las manos juntas son la aleta', two([150, 214], [3, 1])),
  A_('arana', 'la araña', '🕷️', 'Codos altos, manos abajo y piernas abiertas', two([130, 40], [44, 2]), 1),
  A_('gato', 'el gato que saluda', '🐱', 'Una pata arriba, junto a la cara', s([72, 178], D)),
  A_('murcielago', 'el murciélago', '🦇', 'Codos en alto y manos colgando', two([82, 6], [3, 1])),
  A_('leon', 'el león', '🦁', 'Las manos hacen la melena', two([128, 206], [20, 14])),
  A_('cisne', 'el cisne', '🦢', 'Un brazo es el cuello, curvado sobre la cabeza', s([164, 238], [62, 50], [4, 2])),
  A_('estrellamar', 'la estrella de mar', '⭐', 'Brazos y piernas bien abiertos', two([124, 124], [34, 30])),
  A_('grulla', 'la grulla', '🐦', 'Alas dobladas y una pierna arriba', s([112, 66], [112, 66], [48, -34], [2, 0]), 1),
  A_('dino', 'el tiranosaurio', '🦖', 'Codos pegados y manitas arriba', two([12, 138], [24, 4])),
  A_('lagartija', 'la lagartija', '🦎', 'Un brazo hacia arriba, otro hacia abajo y una pierna abierta', s([90, 176], [90, 4], [42, 6], [6, 2]), 1),
  B_('espantapajaros', 'el espantapájaros', '🌾', 'Codos en cruz y manos colgando', two([90, 4], [14, 10])),
  B_('forzudo', 'el forzudo', '💪', 'Saca los dos músculos', two([90, 178], [14, 10])),
  B_('heroe', 'el superhéroe', '🦸', 'Un puño arriba y otro en la cintura', s([168, 174], [52, -52], [18, 14])),
  B_('tetera', 'la tetera', '🫖', 'Una mano en la cintura y la otra es el pitorro', s([52, -52], [96, 142])),
  B_('arbol', 'el árbol', '🌳', 'Manos juntas arriba y un pie en la rodilla', s([160, 200], [160, 200], [48, -56], [1, 0]), 1),
  B_('egipcio', 'el egipcio', '🏺', 'Una mano mira arriba y la otra abajo', s([90, 176], [90, 4])),
  B_('avion', 'el avión', '✈️', 'Brazos en cruz y cuerpo inclinado', two([90, 90], [10, 4], { lean: 16 })),
  B_('cohete', 'el cohete', '🚀', 'Brazos arriba y piernas juntas', two([172, 178], [2, 1])),
  B_('reloj', 'el reloj a las tres', '🕒', 'Un brazo arriba y otro en horizontal', s([174, 178], [90, 90])),
  B_('bailarina', 'la bailarina', '🩰', 'Brazos redondos arriba y una pierna a un lado', s([146, 206], [146, 206], [42, 40], [2, 0]), 1),
  B_('sumo', 'el luchador de sumo', '🥋', 'Muy agachado, manos en las rodillas', two([44, 8], [54, 0]), 1),
  B_('surfista', 'el surfista', '🏄', 'Piernas abiertas y brazos en equilibrio', s([112, 108], [68, 72], [36, 26], [30, 16], { lean: 9 })),
  B_('arquero', 'el arquero', '🏹', 'Un brazo estirado y el otro tensa la cuerda', s([92, 92], [92, -90], [18, 14])),
  B_('guitarra', 'el guitarrista', '🎸', 'Una mano en el mástil y otra en las cuerdas', s([44, -76], [58, 116], [24, 14])),
  B_('portero', 'el portero', '🧤', 'Brazos en alto y piernas listas', two([134, 146], [32, 8])),
  B_('molino', 'el molino', '🌬️', 'Los brazos hacen una diagonal', s([140, 140], [40, 40], [16, 12])),
  B_('equilibrista', 'el equilibrista', '🎪', 'Brazos en cruz y una pierna fuera', s([90, 90], [90, 90], [32, 28], [1, 0]), 1),
  B_('letray', 'la letra i griega', '🔤', 'Brazos arriba y abiertos, piernas juntas', two([138, 140], [2, 1])),
  B_('interrogacion', 'el signo de interrogación', '❓', 'Un brazo curvado sobre la cabeza', s([134, 236], D, [3, 1])),
  B_('jarron', 'el jarrón', '⚱️', 'Las dos manos en la cintura', two([52, -52], [5, 2])),
  B_('pensador', 'el pensador', '🤔', 'Una mano en la barbilla y otra bajo el codo', s([20, -154], [24, -84])),
  B_('vaquero', 'el vaquero', '🤠', 'Piernas arqueadas y manos listas', two([42, 14], [40, -10])),
  B_('disco', 'el rey de la discoteca', '🕺', 'Un dedo al cielo y la otra mano en la cintura', s([142, 144], [52, -52], [26, 22], [8, 2], { lean: -6 })),
  B_('balanza', 'la balanza', '⚖️', 'Un brazo más alto que el otro', s([118, 118], [64, 64])),
  B_('karateka', 'el karateka', '🥷', 'Patada a un lado', s([70, 120], [70, 120], [60, 60], [2, 0], { lean: -12 }), 1),
  B_('antorcha', 'el de la antorcha', '🔥', 'Un brazo arriba y el otro sujeta un libro', s([168, 176], [18, -112], [6, 2])),
].map(o => ({ ...o, g: { k: o.k, p: poseFromAngles(o.k) }, h: (q => ({ k: q, p: poseFromAngles(q) }))(flip(o.k)) }));
export const N = 16, LV = { facil: { T: [8, 6.5], ok: .62, hold: .35 }, normal: { T: [6.5, 4.8], ok: .67, hold: .45 }, dificil: { T: [5, 3.6], ok: .72, hold: .5 } };
// Se compara la dirección de cada brazo y cada pierna tal como se ve de frente, todas con peso: así un águila no pasa por mariposa.
const STAND = { p: REST, v: new Float32Array(REST.length / 3).fill(1) }, SEG = [[J.shL, J.elL, 1], [J.elL, J.wrL, 1], [J.shR, J.elR, 1], [J.elR, J.wrR, 1], [J.hipL, J.knL, .7], [J.knL, J.anL, .5], [J.hipR, J.knR, .7], [J.knR, J.anR, .5]], TOL = { facil: [21, 50], normal: [16, 42], dificil: [12, 38] };
const ang = (p, a, b) => { const x = p[b * 3] - p[a * 3], y = p[b * 3 + 1] - p[a * 3 + 1]; return [Math.atan2(x, -y) * 57.3, Math.hypot(x, y)]; }, mid = (p, a, b) => [(p[a * 3] + p[b * 3]) / 2, (p[a * 3 + 1] + p[b * 3 + 1]) / 2], tilt = p => { const a = mid(p, J.hipL, J.hipR), b = mid(p, J.shL, J.shR); return Math.atan2(b[0] - a[0], b[1] - a[1]) * 57.3; };
function one(g, f, [free, range]) {
  const R = g.r ||= SEG.map(([a, b]) => ang(g.p, a, b)), legs = [J.knL, J.knR, J.anL, J.anR].every(i => f.v[i] > .4); let s = 0, w = 0, worst = 1;
  SEG.forEach(([a, b, k], i) => { if (i > 3 && !legs) return; const q = ang(f.p, a, b), short = Math.min(1, q[1] / (R[i][1] * .55)); let d = Math.abs(q[0] - R[i][0]) % 360; if (d > 180) d = 360 - d; const v = f.v[b] > .3 ? clamp(1 - (d - free) / range, 0, 1) * (.6 + .4 * short) : .3; s += v * k; w += k; worst = Math.min(worst, v + (i > 3 ? .1 : 0)); });
  if (Math.abs(g.k.lean || 0) > 7) { const v = clamp(1 - (Math.abs(tilt(f.p) - tilt(g.p)) - 6) / 10, 0, 1); s += v; w++; worst = Math.min(worst, v); } return s / w * (.45 + .55 * Math.min(1, worst * 1.6));
}
/** Parecido de 0 a 1 de una persona con una postura; sirve igual hecha hacia el otro lado. */
export const like = (o, f, lv) => {
  const s = Math.max(one(o.g, f, TOL[lv]), one(o.h, f, TOL[lv])), z = (o.z ||= {})[lv] ??= Math.max(one(o.g, STAND, TOL[lv]), one(o.h, STAND, TOL[lv]));
  return z > .42 ? Math.max(0, 1 - (1 - s) * .58 / Math.max(.04, 1 - z)) : s; // estar de pie sin más nunca llega a valer
};
/** Serie sin repeticiones: las difíciles llegan después. En Fácil salen pocas. */
export function series(set, lv, n = N) { const mix = a => a.map(v => [Math.random(), v]).sort((p, q) => p[0] - q[0]).map(v => v[1]), all = mix(LIST.filter(o => set === 'mezcla' || o.set === set)), H = all.filter(o => o.hard).slice(0, { facil: 2, normal: 5, dificil: 7 }[lv]), E = all.filter(o => !o.hard).slice(0, n - H.length), a = Math.ceil(n * .3); return [...E.slice(0, a), ...mix([...E.slice(a), ...H])]; }

const by = (n, a) => a[n - 1], W = 1000, H = 560;
export function mimicMode(x) {
  const what = { id: 'posturas', mode: 'posturas', name: 'Posturas locas', cat: 'reflejos', opt: { key: 'posSet', title: 'Posturas', items: [['mezcla', 'De todo'], ['animales', 'Animales'], ['raras', 'Raras']] }, opt2: { key: 'posVer', title: 'Pista', items: [['dibujo', 'Con dibujo'], ['voz', 'Sin dibujo']] } };
  async function start() {
    const n = x.players().length, lv0 = x.levels()[0], C = LV[lv0], L = by(n, [2, 1.95, 1.8, 1.7]), all = series(x.option(what), lv0, lv0 === 'facil' ? 12 : N), blind = x.option(what, 2) === 'voz', w = venue('fauna', { far: 15, C: [0, 1.7, 5], cap: 1.4, dim: .95, shade: .5 }, { sun: ['#fff1dc', 2.6, [-3, 7, 6]], look: { bloom: .22 } }), { put } = w, pods = podiums(w, n, L); let k = -1, o = null, t0 = 0, T1 = 0, st = 'wait', at = 1, over = 0;
    const SY = by(n, [2.95, 3, 3.1, 3.2]), SK = by(n, [1, .97, 1.15, 1.25]), c = document.createElement('canvas'); c.width = W; c.height = H; const q = c.getContext('2d'), tx = new T.CanvasTexture(c); tx.colorSpace = T.SRGBColorSpace; put(BOX, lam({ color: '#2b0b1e', roughness: .4 }), 0, SY, -3.4, { sc: [3.7 * SK, 2.16 * SK, .14] }); put(new T.PlaneGeometry(3.5 * SK, 1.96 * SK), new T.MeshBasicMaterial({ map: tx, fog: false }), 0, SY, -3.32, { cast: false, recv: false }); const bulb = flat({ color: hot('#fff3cf', GFX.real ? 2.4 : 1) }); for (let i = 0; i < 12; i++) for (const s of [-1, 1]) put(BALL, bulb, (i - 5.5) * .32 * SK, SY + s * 1.05 * SK, -3.3, { sc: .045, cast: false, recv: false });
    const pics = {}, BG = ['#19967a', '#2f6bff', '#d9480f', '#8c3fc4', '#c92a55'];
    /** Pantalla: nombre arriba, figura a un lado y dibujo del animal al otro. */
    function draw(o, pic, i = 0) {
      const cap = o ? o.name[0].toUpperCase() + o.name.slice(1) : 'Posturas locas'; q.fillStyle = BG[Math.max(0, i) % BG.length]; q.fillRect(0, 0, W, H); q.fillStyle = '#fff'; q.textAlign = 'center'; q.textBaseline = 'middle'; let z = 92; do { q.font = `400 ${z}px "Bowlby One",Impact,sans-serif`; z -= 4; } while (q.measureText(cap).width > W - 60 && z > 30); q.fillText(cap, W / 2, 72);
      if (o) { if (pic) q.drawImage(pics[o.id] ||= icon(o.g, '#ffffff00'), 90, 126, 420, 420); q.font = '230px "Apple Color Emoji","Segoe UI Emoji","Noto Color Emoji",sans-serif'; q.fillText(o.em, pic ? 730 : W / 2, 275); q.font = '700 40px Figtree,system-ui,sans-serif'; if (pic) { const ws = o.tip.split(' '), ls = ['']; for (const v of ws) { const u = (ls.at(-1) + ' ' + v).trim(); if (q.measureText(u).width > 470 && ls.at(-1)) ls.push(v); else ls[ls.length - 1] = u; } ls.forEach((v, j) => q.fillText(v, 730, 478 + (j - (ls.length - 1) / 2) * 46)); } } tx.needsUpdate = true;
    }
    draw(null);
    const A = open(x, what, start, { world: w, view: { pos: by(n, [[0, 1.8, 5], [0, 2, 5.6], [0, 2.2, 6.9], [0, 2.4, 8.4]]), look: [0, by(n, [1.62, 1.85, 1.95, 2.1]), -2] }, music: await renderLoop('posturas'), name: 'Posturas locas', wait: 'Pon el cuerpo como diga la pantalla y aguanta un momento', hold: .8, tick, person }), { ps, say, card, G } = A; G.info = () => ({ o, st, k, all }); ps.forEach(p => { p.sum = p.ok = p.run = 0; p.fit = 0; card(p, 0, ''); });
    function person(p, f, t) {
      if (st !== 'go' || p.done || t < t0 + .25) return; const r = like(o, f, p.lv), dt = clamp(t - (p.pt ?? t), 0, .2), need = LV[p.lv]; p.pt = t; p.fit += (r - p.fit) * (1 - Math.exp(-dt / .08)); if (r < need.ok * (p.peque ? .93 : 1)) { p.held = Math.max(0, p.held - dt * 2); return; } p.held += dt; p.best = Math.max(p.best, r); if (p.held < need.hold) return;
      const fast = clamp(1 - (t - t0 - 1.2) / (T1 - t0 - 1.2), 0, 1), pts = Math.round(50 + 30 * clamp((p.best - need.ok) / (.97 - need.ok), 0, 1) + 20 * fast); p.done = true; p.sum += pts; p.pts = p.sum; p.ok++; p.run++; sfx.hit(Math.min(7, p.run), .8); say(p, pts > 86 ? 'perfect' : 'super', `${pts > 86 ? '¡CLAVADA!' : '¡BIEN!'} +${pts}`); card(p, p.sum, `${p.ok} de ${k + 1}`);
    }
    function tick(t, dt) {
      if (over && t > over) return finish(); A.bar(st === 'go' ? 1 - (t - t0) / (T1 - t0) : 0);
      if (st === 'go' && (t > T1 + x.lag() + .1 || ps.every(p => p.done))) {
        for (const p of ps) if (!p.done) { p.run = 0; sfx.miss(); say(p, p.fit > LV[p.lv].ok * .8 ? 'ok' : 'miss', p.fit > LV[p.lv].ok * .8 ? '¡CASI!' : 'NO SALIÓ', o.tip); card(p, p.sum, `${p.ok} de ${k + 1}`); } if (blind) draw(o, true, k); st = 'gap'; at = t + (blind || ps.some(p => !p.done) ? 2 : 1.25); A.hint('');
      } else if (st !== 'go' && !over && t >= at) {
        k++; if (k >= all.length) { over = t + 1.8; st = 'end'; draw(null); A.big('¡Bravo!'); clap(2); sfx.gold(); x.stage.burst(90); return; }
        o = all[k]; st = 'go'; t0 = t; T1 = t + C.T[0] + (C.T[1] - C.T[0]) * k / (all.length - 1); for (const p of ps) { p.done = false; p.held = p.best = p.fit = 0; p.pt = undefined; } draw(o, !blind, k); beep(0, 560, .1, .1); speak(`¡Haz ${o.name}!${blind ? ' ' + o.tip : ''}`, { now: true });
      }
      for (const p of ps) { const d = pods[p.i], u = p.done ? 1 : st === 'go' ? clamp(p.fit / LV[p.lv].ok, 0, 1) : 0; d.y = .1; d.g.position.y = .1; d.light(p.done && st !== 'end' ? '#3ddc6a' : COLS[p.i], .5 + u * 2.2); x.stage.stand(p.i, A.live(p), d.x + clamp(p.walk.vx * .5, -.3, .3), .1 + (p.m.air ? Math.max(0, p.m.rise) * .6 : 0), 0, false); }
    }
    function finish() { ps.forEach(p => { p.score = p.sum / all.length * 100; }); A.end({ rec: p => p.ok, best: v => `${v} posturas`, unit: p => `${p.sum} puntos`, tip: ps.map(p => `${n > 1 ? x.nameOf(p) + ': ' : ''}${p.ok} de ${all.length} posturas conseguidas.`).join(' ') }); }
  }
  return { what, start, warm: () => renderLoop('posturas') };
}

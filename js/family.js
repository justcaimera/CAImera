// Juegos para la familia: Pasa la bomba (con espejo), Sombras chinescas (solo sombras) y El escondite inglés (en 3D).
import * as T from '../vendor/three.module.js';
import { poseFromAngles, DEFAULT_DIMS } from './body.js';
import { hot } from './gfx.js';
import { venue, ground, forest, mat, paint, glow } from './venues.js';
import { beep, sfx, renderLoop } from './music.js';
import { say as speak } from './voice.js';
import { open, clamp, rnd, pick, Robot, thud, clap, COLS, BOX, FLAT } from './arena.js';
import { mirror, mode, reach, circle, ring, label, starPath, night, TAU, INK, EASY } from './magic.js';
import { shape, skeleton, PX, W as SW, H as SH } from './walls.js';
import { like, LV as FIT } from './mimic.js';
import { Still, LV as STILL } from './statues.js';
import { runPose } from './adventure.js';

const by = (lv, a) => a[{ facil: 0, normal: 1, dificil: 2 }[lv]], num = (n, a) => a[n - 1], mix = a => a.map(v => [Math.random(), v]).sort((p, q) => p[0] - q[0]).map(v => v[1]);

// ---------- Pasa la bomba
const INKS = ['#ff4fa0', '#38c6f0', '#8be04a', '#ffb01f', '#a56bff'];
function robotFace(g, X, Y, s, t, sad) { g.save(); g.translate(X, Y); g.scale(s, s); g.lineWidth = .08; g.strokeStyle = INK; g.fillStyle = '#ff7a2f'; g.beginPath(); g.roundRect(-1, -.85, 2, 1.7, .5); g.fill(); g.stroke(); g.fillStyle = '#23182c'; g.beginPath(); g.roundRect(-.72, -.55, 1.44, 1, .3); g.fill(); g.strokeStyle = '#7df5ff'; g.lineWidth = .13; g.lineCap = 'round'; for (const q of [-1, 1]) { if (sad) { g.beginPath(); g.moveTo(q * .34 - .13, -.28); g.lineTo(q * .34 + .13, -.02); g.moveTo(q * .34 + .13, -.28); g.lineTo(q * .34 - .13, -.02); g.stroke(); } else { g.fillStyle = '#7df5ff'; g.beginPath(); g.ellipse(q * .34, -.16, .13, Math.sin(t * 1.3) > .97 ? .02 : .19, 0, 0, TAU); g.fill(); } } g.beginPath(); g.arc(0, sad ? .38 : .02, .22, sad ? Math.PI * 1.15 : .3, sad ? Math.PI * 1.85 : Math.PI - .3); g.stroke(); g.strokeStyle = INK; g.lineWidth = .08; g.beginPath(); g.moveTo(0, -.85); g.lineTo(0, -1.15); g.stroke(); circle(g, 0, -1.25, .15, '#ffd23f'); g.restore(); }
export function bombMode(x) {
  return mode(x, 'bomba', 'Pasa la bomba', 'La bomba es de pintura. Si la tienes delante, dale un manotazo para pasarla antes de que explote. Si juegas a solas, te la devuelve un robot.', (what, again) => {
    let b = null, splats = [], round = 0; const seat = (S, k) => { if (k < 0) return [S.W * .86, S.H * .36]; const p = S.ps[k], [a, c] = S.lane(p), u = p.u || S.H * .25; return [clamp(p.head?.x ?? (a + c) / 2, a + u * .4, c - u * .4), clamp((p.head?.y ?? S.H * .35) + u * .72, S.H * .3, S.H * .7)]; };
    const fresh = (t, S) => { round++; const k = S.n === 1 ? 0 : Math.floor(Math.random() * S.n), q = seat(S, k); b = { k, x: q[0], y: -S.H * .1, at: t, from: [q[0], -S.H * .1], fly: .8, boom: t + rnd(8, 15), c: pick(INKS), tick: 0 }; if (S.n > 1) S.A.big(`¡Para ${x.nameOf(S.ps[k])}!`); };
    const send = (t, S, dir) => { const k = b.k; let to; if (S.n === 1) to = k < 0 ? 0 : -1; else { to = k + (dir || 1); if (to < 0 || to >= S.n) to = k - (dir || 1); } Object.assign(b, { k: to, at: t, from: [b.x, b.y], fly: S.n === 1 ? .75 : .55, back: t + rnd(1.3, 2.6) }); beep(0, 420 + Math.random() * 160, .14, .1); };
    return mirror(x, what, again, {
      cmd: '¡Pasa la bomba!', secs: 80, top: { facil: 170, normal: 200, dificil: 230 }, sum: p => `${p.passes || 0} pases y ${p.hits || 0} ${p.hits === 1 ? 'mancha' : 'manchas'}.`,
      begin(t, S) { S.ps.forEach(p => { p.passes = p.hits = 0; p.sad = -9; }); S.next = t + 1.4; S.bot = -9; },
      hand(p, hs, t, S) {
        if (!b || b.k !== p.i || t < b.at + b.fly * .8) return; const r = p.w * .55 * EASY[p.lv]; for (const h of hs) if (h.v > by(p.lv, [.45, .6, .75]) && reach(b.x, b.y, h.was, h.at) < b.s + r) { const vx = h.at[0] - h.was[0]; p.passes++; S.add(p, 5, '¡FUERA!'); S.pop(b.x, b.y, ['#fff', '#ffd23f'], 6, b.s * 2); send(t, S, Math.abs(vx) > p.u * .04 ? Math.sign(vx) : 0); return; }
      },
      step(p, t, dt, S) {
        if (p.i) return; if (!b) { if (t > S.next && t < 74) fresh(t, S); return; } const q = seat(S, b.k), k = clamp((t - b.at) / b.fly, 0, 1), e = k * k * (3 - 2 * k), f = k < 1 ? 0 : 1; b.s = S.H * .055 * (S.n > 2 ? .85 : 1); if (f) { const j = 1 - Math.exp(-dt / .12); b.x += (q[0] - b.x) * j; b.y += (q[1] + Math.sin(t * 3) * S.H * .01 - b.y) * j; } else { b.x = b.from[0] + (q[0] - b.from[0]) * e; b.y = b.from[1] + (q[1] - b.from[1]) * e - Math.sin(Math.PI * k) * S.H * .16; }
        if (b.k < 0 && t > b.back && t < b.boom) send(t, S); const left = b.boom - t; if (t > b.tick) { b.tick = t + clamp(left / 9, .13, .8); beep(0, left < 3 ? 980 : 720, .06, .04); }
        if (left <= 0) { const who = b.k; thud(1.5); S.pop(b.x, b.y, [b.c, '#fff', b.c], 60, S.H * .5); splats = Array.from({ length: 9 }, () => ({ a: rnd(0, TAU), d: rnd(.1, 1.3), r: rnd(.2, .5) })); S.sp = { who, t, c: b.c, s: S.H * .1 }; if (who < 0) S.bot = t; for (const o of S.ps) if (o.i === who) { o.hits++; o.sad = t; S.A.say(o, 'miss', '¡PLOF!', 'Te has llenado de pintura'); } else S.add(o, 20, '¡A SALVO!', 'gold'); speak(who < 0 ? '¡El robot se ha manchado!' : S.n > 1 ? `¡Plof! ¡${x.nameOf(S.ps[who])} se ha llenado de pintura!` : '¡Plof! ¡Te has llenado de pintura!', { now: true }); b = null; S.next = t + 3.2; }
      },
      end() { b = null; },
      back(t, S) { night(S.g, S.W, S.H, '#ffd23f', '#ff7a2f', .1); },
      front(t, S) {
        const { g, W, H } = S; if (S.n === 1) robotFace(g, W * .86, H * .36 - H * .02 + Math.sin(t * 2) * H * .008, H * .1, t, t - S.bot < 2.6); if (S.sp && t - S.sp.t < 2.8) { const q = S.sp, p = S.ps[q.who], X = q.who < 0 ? W * .86 : p.head?.x, Y = q.who < 0 ? H * .36 : p.head?.y, s = q.who < 0 ? H * .1 : p.w; if (X) { g.globalAlpha = clamp((2.8 - (t - q.t)) * 1.6, 0, 1); for (const o of splats) { const a = X + Math.cos(o.a) * o.d * s, c = Y + Math.sin(o.a) * o.d * s, r = o.r * s; circle(g, a, c, r, q.c); g.fillStyle = q.c; g.fillRect(a - r * .22, c, r * .44, r * (1 + (t - q.t) * .7)); circle(g, a, c + r * (1 + (t - q.t) * .7), r * .22, q.c); } g.globalAlpha = 1; } }
        if (b) { const left = b.boom - t, hurry = left < 3.5, s = b.s * (1 + (hurry ? .12 : .04) * Math.sin(t * (hurry ? 26 : 8))); circle(g, b.x, b.y, s * 1.15, INK); circle(g, b.x, b.y, s, hurry && Math.sin(t * 26) > 0 ? '#ff5a4f' : b.c); circle(g, b.x - s * .35, b.y - s * .35, s * .2, 'rgba(255,255,255,.8)'); for (const q of [-1, 1]) circle(g, b.x + q * s * .3, b.y + s * .02, s * .12, INK); g.lineWidth = s * .1; g.lineCap = 'round'; g.strokeStyle = INK; g.beginPath(); g.arc(b.x, b.y + s * .22, s * .28, .2, Math.PI - .2); g.stroke(); g.strokeStyle = '#8a5a2f'; g.lineWidth = s * .16; g.beginPath(); g.moveTo(b.x + s * .35, b.y - s * .95); g.quadraticCurveTo(b.x + s * .5, b.y - s * 1.5, b.x + s * .95, b.y - s * 1.4); g.stroke(); g.fillStyle = '#ffd23f'; starPath(g, b.x + s * .95, b.y - s * 1.4, s * (.4 + .14 * Math.sin(t * 30)), t * 5); g.fill(); if (b.k >= 0 && t > b.at + b.fly) ring(g, b.x, b.y, s * (1.45 + .15 * Math.sin(t * 7)), s * .1, '#fff'); }
        for (const p of S.ps) for (const h of p.H) if (h.at) { ring(g, ...h.at, p.w * .24, p.w * .08, COLS[p.i]); }
      },
    });
  });
}

// ---------- Sombras chinescas
const solo = (say, em, k, tip) => ({ say, em, tip, one: k }), fam = (say, em, inn, out, leg = [8, 4], tip = '') => ({ say, em, tip, inn, out, leg }), two = (a, l = [8, 4], o) => ({ aR: a, aL: a, lR: l, lL: l, ...o });
/** Figuras para una persona y para varias (inn: brazo del lado de otra persona; out: brazo de fuera). */
export const SOLO = [solo('un árbol', '🌳', two([140, 158]), 'Brazos arriba, como ramas'), solo('una estrella', '⭐', two([106, 106], [32, 30]), 'Brazos y piernas abiertos'), solo('un avión', '✈️', two([90, 90], [5, 2]), 'Brazos en cruz'), solo('una casa', '🏠', two([140, 222], [12, 6]), 'Las manos juntas arriba, como un tejado'), solo('un cohete', '🚀', two([174, 180], [4, 2]), 'Brazos bien estirados hacia arriba'), solo('un cactus', '🌵', two([90, 178], [5, 2]), 'Codos en cruz y manos arriba'), solo('un jarrón', '🏺', two([50, -50], [5, 2]), 'Manos en la cintura'), solo('una tetera', '🫖', { aR: [95, 150], aL: [50, -50], lR: [6, 3], lL: [6, 3] }, 'Una mano en la cintura y la otra en alto'), solo('un pingüino', '🐧', two([26, 40], [6, 3]), 'Brazos un poco separados'), solo('una montaña', '⛰️', two([38, 38], [34, 30]), 'Brazos y piernas abiertos hacia abajo')];
export const GROUP = [fam('un puente', '🌉', [90, 90], [16, 8], [8, 4], 'Daos la mano con el brazo recto'), fam('una casa', '🏠', [138, 138], [16, 8], [8, 4], 'Juntad los brazos arriba, como un tejado'), fam('una araña', '🕷️', [62, 135], [62, 135], [30, 26], 'Todos con los brazos doblados y las piernas abiertas'), fam('un castillo', '🏰', [90, 178], [90, 178], [10, 4], 'Codos en cruz y manos arriba'), fam('una valla', '🚧', [90, 90], [90, 90], [5, 2], 'Todos con los brazos en cruz'), fam('un bosque', '🌲', [150, 165], [150, 165], [6, 3], 'Todos con los brazos arriba'), fam('un barco', '⛵', [45, 45], [128, 128], [8, 4], 'Los brazos de fuera arriba y los de dentro abajo'), fam('una corona', '👑', [136, 136], [136, 136], [12, 6], 'Todos los brazos en diagonal hacia arriba'), fam('una mesa', '🍽️', [90, 90], [90, 2], [8, 4], 'Juntad los brazos y doblad el de fuera hacia abajo'), fam('unas montañas', '⛰️', [42, 42], [42, 42], [30, 26], 'Brazos y piernas abiertos hacia abajo')];
const refOf = k => ({ k, p: poseFromAngles(k) }), flip = k => ({ ...k, aR: k.aL, aL: k.aR, lR: k.lL, lL: k.lR });
export const partsOf = (f, n) => Array.from({ length: n }, (_, i) => { const k = f.one || { aL: i ? f.inn : f.out, aR: i < n - 1 ? f.inn : f.out, lR: f.leg, lL: f.leg }; return { k, g: refOf(k), h: refOf(flip(k)) }; });
export function shadowMode(x) {
  const M = mode(x, 'sombras', 'Sombras chinescas', '', (what, again) => {
    const n = x.players().length, deck = []; let cur = null; const next = (t, S) => { if (!deck.length) deck.push(...mix(n > 1 ? GROUP : SOLO)); const f = deck.pop(); cur = S.cur = { f, P: partsOf(f, n), t0: t, T: Math.max(...S.ps.map(p => by(p.lv, [11, 8.5, 6.5]))), hold: 0 }; S.ps.forEach(p => { p.fit = 0; p.ok = -9; }); speak(`¡Haced ${f.say}!`.replace('Haced', n > 1 ? 'Haced' : 'Haz'), { now: true }); };
    const stage = S => { const u = Math.min(S.H * (n > 2 ? .2 : .235), S.W / (n * 1.46 + .9)); return { u, X: i => S.W / 2 + (i - (n - 1) / 2) * u * 1.5, Y: S.H * (S.W < S.H ? .7 : .79) }; };
    /** Silueta con los pies en el suelo. */
    const draw = (g, o, X, Y, u, m, col) => { g.save(); g.translate(X, Y); g.scale(u / PX, u / PX); g.translate(-SW / 2 * PX, -SH * PX); shape(g, o, m, col); g.restore(); };
    return mirror(x, what, again, {
      plain: true, team: true, wait: 'Tu sombra se mueve contigo', cmd: n > 1 ? '¡Haced la figura entre todos!' : '¡Haz la figura con tu sombra!', secs: 84, top: { facil: 140, normal: 180, dificil: 220 }, sum: p => `${p.figs || 0} ${p.figs === 1 ? 'figura completada' : 'figuras completadas'}.`,
      begin(t, S) { S.ps.forEach(p => { p.figs = 0; p.fit = 0; }); S.next = t + 1.6; },
      hand(p, hs, t) { if (!cur || cur.win || !p.last) return; const q = like(cur.P[p.i], { p: p.last, v: p.f.v }, p.lv); p.fit += (q - p.fit) * .5; if (p.fit > FIT[p.lv].ok * (p.peque ? .92 : 1)) p.ok = t; },
      step(p, t, dt, S) {
        if (p.i) return; if (!cur) { if (t > S.next && t < 80) next(t, S); return; } if (cur.win) { if (t > cur.win + 2) { cur = null; S.next = t; } return; }
        const all = S.ps.every(o => t - (o.ok ?? -9) < (n > 1 ? .9 : .25)); cur.hold = all ? cur.hold + dt : Math.max(0, cur.hold - dt); if (cur.hold > .5) { cur.win = t; const fast = t - cur.t0 < cur.T * .5; S.ps.forEach(o => { o.figs++; S.add(o, fast ? 25 : 20, pick(['¡ESO ES!', '¡GENIAL!', '¡PERFECTO!']), 'gold'); }); sfx.gold(); const q = stage(S); S.pop(S.W / 2, q.Y - q.u * 1.2, ['#ffd23f', '#ff8a3d', '#fff', '#ff5fa2'], 60, q.u * 1.6); } else if (t > cur.t0 + cur.T) { cur = null; S.next = t + .9; S.A.big('¡Otra!'); }
      },
      end() { cur = null; },
      back(t, S) { const { g, W, H } = S, r = g.createRadialGradient(W / 2, H * .5, H * .1, W / 2, H * .5, Math.max(W, H) * .62); r.addColorStop(0, '#fff0c4'); r.addColorStop(.55, '#ffc56b'); r.addColorStop(1, '#8a3a1c'); g.fillStyle = r; g.fillRect(0, 0, W, H); const Y = stage(S).Y; g.fillStyle = 'rgba(60,18,20,.55)'; g.fillRect(0, Y, W, H - Y); for (const q of [0, 1]) { g.save(); if (q) { g.translate(W, 0); g.scale(-1, 1); } const w = W * .07; for (let i = 0; i < 3; i++) { const e = g.createLinearGradient(i * w / 3, 0, (i + 1) * w / 3, 0); e.addColorStop(0, '#6e1020'); e.addColorStop(.5, '#c2253a'); e.addColorStop(1, '#5a0c1a'); g.fillStyle = e; g.fillRect(i * w / 3, 0, w / 3 + 1, H); } g.restore(); } },
      front(t, S) {
        const { g, W, H } = S, q = stage(S); if (cur && !cur.win) for (const p of S.ps) { const o = cur.P[p.i].sk ||= skeleton(cur.P[p.i].g, DEFAULT_DIMS), ok = t - (p.ok ?? -9) < .3; draw(g, o, q.X(p.i), q.Y, q.u, .11, ok ? '#3fae4a' : '#fff'); draw(g, o, q.X(p.i), q.Y, q.u, .045, ok ? '#a8ec8f' : '#ffe08a'); }
        for (const p of S.ps) if (p.last && t - p.seenAt < 1) { const X = q.X(p.i), hop = cur?.win ? Math.abs(Math.sin((t - cur.win) * 8)) * q.u * .08 : 0; draw(g, skeleton({ p: p.last }, DEFAULT_DIMS), X, q.Y - hop, q.u, 0, '#451c22'); if (n > 1) circle(g, X, q.Y + q.u * .14, q.u * .06, COLS[p.i]); }
        if (!cur) return; const tall = W < H, side = !tall && n < 3, s = Math.min(H * (side || tall ? .085 : .06), W * .1), X = side ? W * .2 : W / 2, Y = H * (tall ? .2 : side ? .3 : .11), k = Math.min(1, (t - cur.t0) * 4) * (cur.win ? 1.5 + .15 * Math.sin(t * 14) : 1); circle(g, X, Y, s * k, '#fff'); g.lineWidth = s * .16; g.lineCap = 'butt'; g.strokeStyle = cur.win || cur.hold > 0 ? '#3fae4a' : '#e8232f'; g.beginPath(); g.arc(X, Y, s * k, -Math.PI / 2, -Math.PI / 2 + TAU * (cur.win ? 1 : clamp(1 - (t - cur.t0) / cur.T, 0, 1))); g.stroke(); g.fillStyle = INK; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = `${s * 1.05 * k}px system-ui,"Apple Color Emoji","Segoe UI Emoji","Noto Color Emoji",sans-serif`; g.fillText(cur.f.em, X, Y + s * .06); const nm = cur.f.say[0].toUpperCase() + cur.f.say.slice(1); if (!cur.win) { label(g, nm, X, Y + s * 1.55, Math.min(H * .055, W * .06), '#ffd23f'); const wd = cur.f.tip.split(' '), z = Math.min(H * .034, W * .036), L = side && cur.f.tip.length > 22 ? [wd.slice(0, Math.ceil(wd.length / 2)), wd.slice(Math.ceil(wd.length / 2))] : [wd]; L.forEach((q, i) => label(g, q.join(' '), X, Y + s * 1.55 + Math.min(H * .055, W * .06) + i * z * 1.25, z)); } else label(g, `¡${nm}!`, X, Y + s * 2.1, Math.min(H * .06, W * .06), '#ffd23f');
      },
    });
  });
  M.what.how = 'En la pared aparece una figura. Colócate para que tu sombra encaje en ella; con más personas, la hacéis entre todos. Aquí no sale tu imagen, solo tu sombra.'; M.what.cam = false; return M;
}

// ---------- El escondite inglés
const LEN = 100, GO = { facil: 4.5, normal: 3.7, dificil: 3.2 }, BACK = { facil: 10, normal: 18, dificil: 25 }, SECS = 110;
export function redlightMode(x) {
  const what = { id: 'escondite', mode: 'escondite', name: 'El escondite inglés', cat: 'accion' };
  async function start() {
    const music = await renderLoop('escondite'), n = x.players().length, L = num(n, [2, 1.7, 1.6, 1.5]), Z0 = 0, Z1 = -9, w = venue('campo', { far: 40, C: [0, 1.7, 5], floor: false, dim: 1.05, cap: 1.5 }, { sun: ['#fff0d0', 2.8, [-4, 7, 6]], look: { bloom: .2 } }), { put } = w, tree = forest(put); ground(put, 'pasto', 90, 80, { y: -.02, z: -20, tile: 4, color: '#c9d48a' });
    const line = paint(256, 64, (g, W, H) => { for (let i = 0; i < 16; i++) for (let j = 0; j < 4; j++) { g.fillStyle = (i + j) % 2 ? '#fff' : '#23182c'; g.fillRect(i * W / 16, j * H / 4, W / 16, H / 4); } }); put(new T.PlaneGeometry(n * L + 1.6, .55), line, 0, .01, Z1, { rot: FLAT, cast: false }); const white = paint(64, 64, (g, W, H) => { g.fillStyle = '#fff'; g.fillRect(0, 0, W, H); }); for (let i = 0; i <= n; i++) put(new T.PlaneGeometry(.06, 9.4), white, (i - n / 2) * L, .01, -4.5, { rot: FLAT, cast: false });
    const wall = mat('ladrillo', [3, 1], {}, true); put(BOX, wall, 0, .75, Z1 - 1.9, { sc: [n * L + 3.2, 1.5, .35] }); const cap = mat('roca', [3, .3], { color: '#efe6d8' }, true); put(BOX, cap, 0, 1.55, Z1 - 1.9, { sc: [n * L + 3.5, .14, .5] }); for (const [a, b, c] of [[-6.5, -8, 5], [6.8, -9, 5.6], [-8.5, -14, 6.5], [9, -15, 6], [-3.4, -17, 5.5], [4, -18, 6]]) tree(w.g, a > 0 ? 'arbol0' : 'arbol1', c, a * (n > 2 ? 1.15 : 1), b);
    const rob = new Robot(w.g, '#ff7a2f', { k: 1.45 }); rob.g.position.set(0, 0, Z1 - .9); const halo = new T.Mesh(new T.TorusGeometry(.95, .05, 10, 60).rotateX(Math.PI / 2), new T.MeshBasicMaterial({ color: '#3ddc6a' })); halo.position.set(0, .03, Z1 - .9); w.g.add(halo);
    let st = 'wait', at = 1.4, off = 0, turn = 0, turns = 0, over = 0, place = 0, word = -1, lost = false, t0 = 0;
    const A = open(x, what, start, { world: w, view: { pos: num(n, [[0, 2.5, 4.6], [0, 2.7, 5], [0, 3, 5.8], [0, 3.2, 6.6]]), look: [0, 1.1, -4] }, music, name: what.name, wait: 'Corre en el sitio. Cuando el robot se gire, ¡quieto!', hold: 1, tick, person: watch }), { ps, say, card, G } = A; G.info = () => ({ st, off, at, turns });
    ps.forEach(p => { p.d = 0; p.vel = 0; p.ph = 0; p.falls = 0; p.still = new Still(); card(p, '0 m', ''); });
    function watch(p, f, t) { if (over || p.end) return; if (st !== 'look') { p.still.reset(); return; } if (p.caught) return; const lv = STILL[p.lv]; if (t < off + lv.grace * (p.peque ? 1.45 : 1.15)) return; p.still.see(f, t, lv.lim * (p.peque ? 1.3 : 1.1)); const trot = p.m.steps.filter(s => s > off + lv.grace * (p.peque ? 1.45 : 1.15) + .25).length > (p.peque ? 2 : 1); if (p.still.over > .15 || trot) { p.caught = true; p.falls++; p.hurt = t; p.goal = Math.max(0, p.d - BACK[p.lv] * (p.peque ? .6 : 1)); thud(1.1); sfx.miss(); say(p, 'miss', n > 2 ? '¡TE VI!' : '¡TE HE VISTO!', 'Unos pasos atrás'); rob.face('#ff2a3a'); if (!lost) { lost = true; speak(n > 1 ? `¡Te he visto, ${x.nameOf(p)}!` : '¡Te he visto!', { now: true }); } } }
    function tick(t, dt) {
      if (over && t > over) return finish(); A.bar(clamp(Math.max(...ps.map(p => p.d)) / LEN, 0, 1));
      if (!over && t >= at) {
        if (st === 'look') { for (const p of ps) if (!p.end && !p.caught) { p.good = (p.good || 0) + 1; say(p, 'super', '¡ESTATUA!'); sfx.hit(Math.min(7, p.good), .5); } st = 'wait'; at = t + .9; rob.face('#7df5ff'); }
        else if (st === 'wait') { st = 'go'; t0 = t; at = t + (turns && Math.random() < .25 ? rnd(2, 2.6) : rnd(3, 5.4)); word = -1; lost = false; for (const p of ps) p.caught = false; speak('Un, dos, tres…', { now: true }); }
        else { st = 'look'; off = t; at = t + rnd(3, 4.2); turns++; A.big('¡Escondite inglés!', '¡QUIETOS!'); speak('¡Escondite inglés!', { now: true }); beep(0, 220, .16, .1); rob.face('#ffd23f'); }
      }
      if (st === 'go') { const k = Math.min(2, Math.floor((t - t0) / (at - t0) * 3.2)); if (k !== word) { word = k; A.big(['Un…', 'Un, dos…', 'Un, dos, tres…'][k], '¡Corre en el sitio!'); beep(0, 480 + k * 110, .1, .08); } }
      const want = st === 'look' ? 0 : Math.PI; turn += (want - turn) * (1 - Math.exp(-dt / (want ? .22 : .1))); rob.g.rotation.y = turn; halo.material.color.copy(hot(new T.Color(st === 'look' ? '#ff2a3a' : '#3ddc6a'), 2)); if (st === 'go') { rob.reach('L', [-.14, 1.02, .34]); rob.reach('R', [.14, 1.02, .34]); } else { rob.reach('L', [-.5, .5, .3]); rob.reach('R', [.5, .5, .3]); } rob.head.rotation.y = st === 'look' ? Math.sin((t - off) * 2.6) * .55 : 0;
      for (const p of ps) {
        const cad = t > 0 && !p.end && st === 'go' ? p.m.cadence(t) : 0; let v = 0; if (st === 'go' && !over) { v = cad > .4 ? GO[p.lv] * clamp(cad / 2.4, .35, 1.35) : p.peque && p.m.energy > .5 ? GO.facil * .45 : 0; } p.vel += (v - p.vel) * (1 - Math.exp(-dt / .16)); if (p.goal !== undefined) { p.d += (p.goal - p.d) * (1 - Math.exp(-dt / .4)); if (p.d - p.goal < .4) p.goal = undefined; } else if (!p.end && st !== 'look') p.d = Math.min(LEN, p.d + p.vel * dt); p.ph += dt * (4 + p.vel * 1.6) * (p.vel > .3 ? 1 : 0);
        if (p.d >= LEN && !p.end) { p.end = t; p.place = ++place; say(p, 'gold', place === 1 ? '¡HAS LLEGADO!' : '¡LLEGASTE!', n > 1 ? `Puesto ${place}` : ''); clap(1.4); sfx.gold(); if (place === 1) { x.stage.burst(80); speak(n > 1 ? `¡${x.nameOf(p)} ha llegado!` : '¡Has llegado!', { now: true }); } if (place === n) { over = t + 3; st = 'end'; } else if (place === 1) G.stop = t + 25; }
        card(p, p.end ? '¡Meta!' : `${Math.floor(p.d)} m`, ''); const X = (p.i - (n - 1) / 2) * L, z = Z0 + (Z1 - Z0) * p.d / LEN, shake = p.hurt && t - p.hurt < .5 ? Math.sin((t - p.hurt) * 46) * .05 : 0; if (p.vel > .5 && st === 'go' && !p.end) x.stage.runner(p.i, runPose(p.ph, 1, {}), X, 0, z); else x.stage.stand(p.i, A.live(p), X + shake, 0, z, !p.end);
      }
      if (!over && (t > SECS || G.stop && t > G.stop)) { over = t + 2.6; st = 'end'; A.big('¡Se acabó!'); clap(1); }
    }
    function finish() { ps.forEach(p => { p.score = p.end ? clamp(10000 - (p.end - 45) * 45 - p.falls * 250 - (p.place - 1) * 500, 6000, 10000) : p.d * 55; }); const win = ps.find(p => p.place === 1); A.end({ rec: p => p.end ? Math.round(200 - p.end) : 0, best: v => `${200 - v} s`, unit: p => p.end ? `${Math.round(p.end)} s` : `${Math.floor(p.d)} m`, title: win ? n > 1 ? `Gana ${x.nameOf(win)}` : '¡Has llegado!' : undefined, tip: ps.map(p => `${n > 1 ? x.nameOf(p) + ': ' : ''}${p.falls ? `el robot te vio ${p.falls} ${p.falls === 1 ? 'vez' : 'veces'}.` : 'el robot no te vio ni una vez.'}`).map(s => n > 1 ? s : s[0].toUpperCase() + s.slice(1)).join(' ') }); }
  }
  return { what, start, warm: () => renderLoop('escondite') };
}

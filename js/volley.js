// Voleibol con un balón gigante, de 1 a 4 jugadores. Los huecos los ocupan robots.
import * as T from '../vendor/three.module.js';
import { tex, lam } from './scenes.js';
import { venue } from './venues.js';
import { birds } from './places.js';
import { renderLoop, beep, sfx } from './music.js';
import { spot } from './reflex.js';
import { Limbs, HANDS } from './swat.js';
import { open, clamp, rnd, pick, BOX, clap, thud, Robot, Cue, Orb } from './arena.js';

const GOAL = 9, R = .34, MAX = 210, FLY = { facil: 2.1, normal: 1.75, dificil: 1.45 }, WIN = { facil: .58, normal: .46, dificil: .31 }, BOT = { facil: .74, normal: .82, dificil: .89 };
function beach(half) {
  const w = venue('playa', { far: 60, C: [0, 1.75, 6], shade: .5, box: [16, 12], cap: 1.5 }, { sun: ['#fff1d0', 2.9, [-4, 8, 5]] }), { put } = w; const B = birds({ g: w.g, put, many: w.many }, 9, '#f6f1ea', { y: 4.6, z: -16, w: 9, d: 4, s: .34, sp: .22 }); w.live = (t, q) => B.tick(t, q);
  const line = lam({ color: '#2f6bff', roughness: .7 }); for (const s of [-1, 1]) { put(BOX, line, 0, .02, s * 1.9, { sc: [half * 2 + .1, .015, .08], cast: false }); put(BOX, line, s * half, .02, 0, { sc: [.08, .015, 3.8], cast: false }); }
  const post = lam({ color: '#e8232f', roughness: .4 }), net = lam({ map: tex(256, 128, (q, a, b) => { q.clearRect(0, 0, a, b); q.strokeStyle = '#ffffff'; q.lineWidth = 3; for (let i = 0; i <= 16; i++) { q.beginPath(); q.moveTo(i * 16, 0); q.lineTo(i * 16, b); q.stroke(); } for (let i = 0; i <= 8; i++) { q.beginPath(); q.moveTo(0, i * 16); q.lineTo(a, i * 16); q.stroke(); } }, 2, 1), transparent: true, side: T.DoubleSide }), white = lam({ color: '#ffffff' });
  for (const s of [-1, 1]) put(new T.CylinderGeometry(.035, .035, 2.1, 14), post, 0, 1.05, s * 1.9); const m = put(new T.PlaneGeometry(3.8, .9), net, 0, 1.55, 0, { cast: false }); m.rotation.y = Math.PI / 2; put(BOX, white, 0, 2.02, 0, { sc: [.05, .08, 3.8] }); return w;
}
export function volleyMode(x) {
  const what = { id: 'voley', mode: 'voley', name: 'Voleibol', cat: 'deportes', sides: true };
  async function start() {
    const music = await renderLoop('voley'), n = x.players().length, coop = n === 2 && x.rule() === 'equipo', two = n > 2 || coop, N = two ? 4 : 2, XS = two ? [-3.05, -1.25, 1.25, 3.05] : [-1.6, 1.6], half = two ? 4.2 : 3, w = beach(half), lv0 = x.levels()[0]; let over = 0, pt = [0, 0], shot = null, next = .4, rally = 0, best = 0, touch = 0, serve = 0, last = 0;
    const A = open(x, what, start, { world: w, view: { pos: two ? [1.2, 2.6, 7.8] : [.8, 2.2, 5.2], look: [0, 1.55, -2] }, music, name: `Voleibol a ${GOAL} puntos`, wait: 'Golpea el balón con las manos cuando el círculo se cierre', hold: 1, tick, person: (p, f, t) => { p.b.see(f, t, p.av.d); hitBy(p, t); } }), { ps, say, card, G } = A;
    const S = XS.map((X, i) => ({ i, X, side: i < N / 2 ? 0 : 1, p: ps[i] || null, bot: null, hit: -9 })); S.forEach(q => { if (!q.p) { q.bot = new Robot(w.g, q.side ? '#2f6bff' : '#19a69a', { k: 1.05 }); q.bot.g.position.set(q.X, 0, 0); } }); ps.forEach((p, i) => { p.b = new Limbs(); p.q = S[i]; p.good = p.spk = 0; });
    const bt = tex(256, 128, (q, a, b) => { ['#e8232f', '#ffffff', '#ffd23f', '#ffffff', '#2f6bff', '#ffffff'].forEach((c, i) => { q.fillStyle = c; q.fillRect(i * a / 6, 0, a / 6 + 1, b); }); }), ball = new Orb(w.g, R, lam({ map: bt, roughness: .35 }), 4), cue = new Cue(w.g, R + .06), team = s => S.filter(q => q.side === s), names = s => team(s).map(q => q.p ? x.nameOf(q.p) : 'la máquina').join(' y '); G.info = () => ({ shot, S });
    const cards = () => ps.forEach(p => card(p, `${pt[p.q.side]} - ${pt[1 - p.q.side]}`, p.good ? `${p.good} ${p.good === 1 ? 'toque' : 'toques'}` : '')); cards();
    /** Manda el balón de a al sitio q. */
    function send(a, q, t, fast = 1) { const lv = q.p ? q.p.lv : lv0, F = FLY[lv] * fast * Math.max(.78, 1 - rally * .012); let b; if (q.p) { const [sx, sy] = spot(q.p.av.d, pick([-1, 1]), 158, .92), d = lv === 'facil' ? 0 : rnd(-.25, .25); b = [q.X + sx + d, sy + .1]; } else b = [q.X + rnd(-.15, .15), 2]; shot = { q, t0: t, T: t + F, a, b, h: Math.max(.5, 2.9 - (a[1] + b[1]) / 2) * (fast < 1 ? .6 : 1), done: false }; }
    const pos = t => { const u = (t - shot.t0) / (shot.T - shot.t0), y = shot.a[1] + (shot.b[1] - shot.a[1]) * u + 4 * shot.h * u * (1 - u); return [shot.a[0] + (shot.b[0] - shot.a[0]) * u, y, 0]; };
    function hitBy(p, t) { if (!shot || shot.done || shot.q.p !== p || over) return; const u = t - shot.T; if (u < -WIN[p.lv] || u > WIN[p.lv]) return; const c = pos(t), h = p.b.hit(HANDS, c[0] - p.q.X - (p.ox || 0), c[1], R + { facil: .34, normal: .26, dificil: .16 }[p.lv], .3); if (!h) return; const v = p.b.pts[h].v, spike = (p.m.air || p.m.jumpAt > t - .4 || v > 4.2 * p.b.k) && touch > 0 || p.m.jumpAt > t - .35; p.good++; strike(p.q, A.clock.time(), spike); say(p, spike ? 'gold' : Math.abs(u) < WIN[p.lv] * .4 ? 'perfect' : 'super', spike ? '¡REMATE!' : Math.abs(u) < WIN[p.lv] * .4 ? '¡PERFECTO!' : '¡BIEN!'); if (spike) p.spk++; cards(); }
    function strike(q, t, spike) { const a = pos(t); shot.done = true; q.hit = t; rally++; best = Math.max(best, rally); thud(spike ? 1.3 : .7); beep(0, 330, .12, .1); touch++; const mate = team(q.side).find(o => o !== q); if (mate && touch < 2 && !spike) send(a, mate, t, .95); else { touch = 0; send(a, pick(team(1 - q.side)), t, spike ? .72 : 1); shot.spike = spike; } }
    function point(s, t) { pt[s]++; last = s; serve = s; touch = 0; rally = 0; shot.done = true; next = t + 1.9; const cpu = team(s).every(q => !q.p); (cpu ? sfx.miss : sfx.gold)(); if (!cpu) clap(.8); A.big(`${pt[0]} - ${pt[1]}`, `Punto para ${names(s)}`); cards(); if (pt[s] >= GOAL) { over = t + 2.8; A.big(`¡${team(s).length > 1 ? 'Ganan' : 'Gana'} ${names(s)}!`); if (!cpu) { x.stage.burst(120); sfx.prize(); clap(2); } } }
    function tick(t, dt) {
      if (over && t > over) return finish(); if (!over && t > MAX) { over = t + 1.5; A.big('¡Tiempo!'); } A.bar(Math.max(...pt) / GOAL);
      if (!over && t > next && (!shot || shot.done && next > 0)) { send([0, 3.6], pick(team(1 - serve)), t, 1.15); next = 0; }
      if (shot && !shot.done && !over) { const q = shot.q; if (q.bot && t >= shot.T) { if (shot.ok ??= Math.random() < BOT[lv0] - rally * .012 - (shot.spike ? .3 : 0)) strike(q, t, touch > 0 && Math.random() < .22); else if (t > shot.T + .32) { x.feed(null, ''); point(1 - q.side, t); } } else if (q.p && t > shot.T + WIN[q.p.lv] + x.lag()) { say(q.p, 'miss', '¡AL SUELO!', 'Sube las manos cuando se cierre el círculo'); point(1 - q.side, t); } }
      if (shot) { const c = pos(t); if (shot.done && next) c[1] = Math.max(R, c[1]); ball.at([c[0], Math.max(R, c[1]), 0], dt * 5); const me = shot.q.p && !shot.done; cue.set(me ? [...shot.b, .1] : null, shot.T - t, me ? WIN[shot.q.p.lv] : 1, 1); } else { ball.at(null); cue.set(null); }
      for (const p of ps) { p.ox = clamp(p.walk.vx * .9, -.5, .5); x.stage.stand(p.i, A.live(p), p.q.X + p.ox, p.m.air ? Math.max(0, p.m.rise) * .6 : 0, 0, false); } for (const q of S) if (q.bot) { const near = shot && !shot.done && shot.q === q, u = near ? clamp(1 - (shot.T - t) / .5, 0, 1) : 0, h = clamp(1 - (t - q.hit) * 4, 0, 1), up = Math.max(u, h), to = near ? shot.b[0] : q.X; q.bot.g.position.x += (to - q.bot.g.position.x) * Math.min(1, dt * 6); q.bot.g.position.y = h * .18 + (over && last === q.side ? Math.abs(Math.sin(t * 7)) * .25 : 0); for (const [k, s] of [['L', -1], ['R', 1]]) q.bot.reach(k, [s * (.42 - up * .2), .45 + up * .92, .3 - up * .1]); }
    }
    function finish() { const w = pt[0] === pt[1] ? -1 : pt[0] > pt[1] ? 0 : 1; ps.forEach(p => { const s = p.q.side; p.score = s === w ? 6000 + 4000 * (pt[s] - pt[1 - s]) / GOAL : w < 0 ? 5000 : 5500 * pt[s] / GOAL; }); const cpu = w >= 0 && team(w).every(q => !q.p); A.end({ team: coop, title: w < 0 ? '¡Empate!' : cpu ? '¡Casi! Gana la máquina' : n === 1 || coop ? '¡Victoria!' : `¡${team(w).length > 1 ? 'Ganan' : 'Gana'} ${names(w)}!`, unit: p => `${pt[p.q.side]} puntos`, tip: `Resultado: ${pt[0]} a ${pt[1]}. La jugada más larga tuvo ${best} toques.` }); }
  }
  return { what, start, warm: () => renderLoop('voley') };
}

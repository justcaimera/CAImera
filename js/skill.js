// Pruebas de La Gran Prueba, segunda parte: La galleta (sin imagen de la cámara, solo las manos) y Canicas.
import * as T from '../vendor/three.module.js';
import { lam } from './scenes.js';
import { venue, ground, paint, mat } from './venues.js';
import { renderLoop, beep, sfx } from './music.js';
import { say as speak } from './voice.js';
import { mirror, mode, circle, ring, label, TAU, INK } from './magic.js';
import { RULE, strict } from './trials.js';
import { open, clamp, rnd, clap, knock, BOX, BALL, COLS, FLAT, IDLE } from './arena.js';

const by = (lv, a) => a[{ facil: 0, normal: 1, dificil: 2 }[lv]];

// ---------- La galleta
const arc = (cx, cy, r, a, b, n = 16) => Array.from({ length: n + 1 }, (_, i) => { const q = a + (b - a) * i / n; return [cx + Math.cos(q) * r, cy + Math.sin(q) * r]; }), star = Array.from({ length: 11 }, (_, i) => { const a = -Math.PI / 2 + i * Math.PI / 5, r = i % 2 ? .46 : .95; return [Math.cos(a) * r, Math.sin(a) * r]; });
/** Figuras como líneas cerradas; miden 1 de radio. */
export const CUTS = {
  circulo: ['un círculo', arc(0, 0, .8, -Math.PI / 2, Math.PI * 1.5, 40)], triangulo: ['un triángulo', [[0, -.9], [.86, .66], [-.86, .66], [0, -.9]]], casa: ['una casa', [[0, -.9], [.8, -.15], [.6, -.15], [.6, .75], [-.6, .75], [-.6, -.15], [-.8, -.15], [0, -.9]]],
  corazon: ['un corazón', Array.from({ length: 41 }, (_, i) => { const a = i / 40 * TAU; return [.84 * Math.sin(a) ** 3, -.055 * (13 * Math.cos(a) - 5 * Math.cos(2 * a) - 2 * Math.cos(3 * a) - Math.cos(4 * a)) - .05]; })], estrella: ['una estrella', star],
  paraguas: ['un paraguas', [...arc(0, -.05, .85, Math.PI, TAU, 22), ...arc(.57, -.05, .28, 0, -Math.PI, 7).slice(1), [.07, -.05], [.07, .6], ...arc(-.12, .6, .19, 0, Math.PI, 9), [-.2, .6], ...arc(-.12, .6, .07, Math.PI, 0, 5), [-.05, -.05], ...arc(-.31, -.05, .27, 0, -Math.PI, 7), [-.85, -.05]]],
};
/** Reparte n puntos a la misma distancia sobre una línea. */
export function even(pts, n = 72) { const d = [0]; for (let i = 1; i < pts.length; i++) d.push(d[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1])); const o = []; let j = 1; for (let i = 0; i <= n; i++) { const q = d.at(-1) * i / n; while (j < d.length - 1 && d[j] < q) j++; const k = (q - d[j - 1]) / (d[j] - d[j - 1] || 1); o.push([pts[j - 1][0] + (pts[j][0] - pts[j - 1][0]) * k, pts[j - 1][1] + (pts[j][1] - pts[j - 1][1]) * k]); } o.len = d.at(-1); return o; }
const ORDER = ['circulo', 'triangulo', 'corazon', 'casa', 'estrella', 'paraguas'], SHAPES = Object.fromEntries(ORDER.map(k => [k, even(CUTS[k][1])])), CRACKS = [[-.9, .2], [.75, -.6], [.15, .95]], NP = 72, GOAL = { facil: 3, normal: 4, dificil: 5 };
export function cookieMode(x) {
  const M = mode(x, 'galleta', 'La galleta', '', (what, again) => {
    const hard = strict(x, what);
    const fresh = (p, S, keep = 0) => { const k = ORDER[p.cut % ORDER.length]; p.k = { id: k, P: SHAPES[k], i: keep, bad: 0, fast: 0, hot: 0, t0: S.t || 0 }; };
    const seat = (p, S) => { const [a, b] = S.lane(p), u = p.u || S.H * .22, R = Math.min(u * 1.02, (b - a) * .37, S.H * .3), X = clamp(p.head?.x ?? (a + b) / 2, a + R * 1.33, b - R * 1.33), Y = clamp((p.head?.y ?? S.H * .3) + u * .85, S.H * .2 + R, S.H * .84 - R), k = p.R ? .04 : 1; p.R = p.R ? p.R + (R - p.R) * k : R; p.cx = p.R && p.cx !== undefined ? p.cx + (X - p.cx) * k : X; p.cy = p.cy !== undefined ? p.cy + (Y - p.cy) * k : Y; }, at = (p, i) => { const q = p.k.P[Math.min(NP, i)]; return [p.cx + q[0] * p.R * .82, p.cy + q[1] * p.R * .82]; };
    const crack = (p, t, S, s) => { const k = p.k; k.bad++; k.fast = 0; k.off = 0; k.hurt = t; for (let i = 0; i < 3; i++) beep(i * .05, 900 - i * 260, .1, .12); S.pop(...at(p, k.i), ['#e2a45a', '#c98338'], 8, p.R * .6); if (k.bad >= 3) { sfx.miss(); if (hard) { p.failed = p.out = true; S.A.say(p, 'miss', '¡SE ROMPIÓ!', 'Fuera de la prueba'); S.A.card(p, p.pts, 'Fuera'); if (S.ps.every(q => q.out)) S.quit = '¡Fin!'; } else { S.A.say(p, 'miss', '¡SE ROMPIÓ!', 'Toma otra galleta'); k.gone = t; } } else S.A.say(p, 'miss', '¡CRAC!', s); };
    return mirror(x, what, again, {
      plain: true, wait: 'Solo se ven tus manos', cmd: '¡Recorta la figura con calma!', secs: 80, top: { facil: 1, normal: 1, dificil: 1 }, sum: p => `${p.cut} ${p.cut === 1 ? 'figura recortada' : 'figuras recortadas'}${p.broke ? ` y ${p.broke} ${p.broke === 1 ? 'galleta rota' : 'galletas rotas'}` : ''}.`, score: p => (p.failed ||= hard && !p.cut) && !p.cut ? 0 : clamp((p.cut + (p.out ? 0 : (p.k?.i || 0) / NP)) / GOAL[p.lv], 0, 1) * (hard && p.failed ? .5 : 1) * 10000,
      begin(t, S) { S.ps.forEach(p => { p.cut = 0; p.broke = 0; fresh(p, S); }); speak('Recorta la línea despacio', { now: false }); },
      hand(p, hs, t, S) {
        const k = p.k; if (!k || k.gone || k.done || p.out || !p.R) return; const e = by(p.lv, [1.35, 1.1, .9]) * (p.peque ? 1.25 : 1), r = p.R * .24 * e, lim = by(p.lv, [4.2, 3, 2.3]), H = at(p, k.i); let b = null, bd = 1e9; for (const h of hs) { const d = Math.hypot(h.at[0] - H[0], h.at[1] - H[1]); if (d < bd) { bd = d; b = h; } } if (!b) { k.on = false; return; }
        // la aguja avanza hasta el punto más lejano que toca la mano, dentro de un tramo corto
        let far = -1; for (let i = k.i; i <= Math.min(NP, k.i + 9); i++) { const q = at(p, i); if (Math.hypot(b.at[0] - q[0], b.at[1] - q[1]) < r) far = i; } const was = k.on; k.on = far >= 0;
        if (far > k.i) { k.i = far; if (t > (k.snd || 0)) { k.snd = t + .11; beep(0, 1500 + rnd(-200, 200), .03, .05); } } if (k.i >= NP) { k.done = t; p.cut++; const v = 20 + (k.bad ? 0 : 10); S.add(p, v, k.bad ? '¡CORTADA!' : '¡PERFECTA!', k.bad ? 'super' : 'gold'); S.pop(p.cx, p.cy, ['#ffd23f', '#fff', '#ff5fa2'], 26, p.R); if (!k.bad) sfx.gold(); return; }
        k.fast = k.on && b.v > lim ? k.fast + 1 : Math.max(0, k.fast - 1); if (k.fast > (p.lv === 'facil' ? 5 : 3)) return crack(p, t, S, 'Más despacio'); if (was && !k.on && b.v > lim * .8 && k.i > 2 && t > (k.hurt || -9) + 1.2) crack(p, t, S, 'Sin salirte de la línea');
      },
      step(p, t, dt, S) { S.t = t; seat(p, S); const k = p.k; if (!k) return; if (k.done && t > k.done + 1.1) { if (S.ps.every(q => q.out || q.cut >= 6)) S.quit = '¡Todas recortadas!'; fresh(p, S); } if (k.gone && t > k.gone + 1.2) { p.broke++; fresh(p, S); } },
      back(t, S) { const { g, W, H } = S, l = g.createLinearGradient(0, 0, 0, H); l.addColorStop(0, '#2f8f8a'); l.addColorStop(1, '#1b5560'); g.fillStyle = l; g.fillRect(0, 0, W, H); g.fillStyle = 'rgba(255,255,255,.07)'; const s = H / 7; for (let i = 0; i * s < W + s; i++) for (let j = 0; j < 8; j++) if ((i + j) % 2) g.fillRect(i * s, j * s, s, s); },
      front(t, S) {
        const { g } = S; for (const p of S.ps) {
          const k = p.k; if (!k || !p.R) continue; const R = p.R * 1.12, shake = k.hurt && t - k.hurt < .35 ? Math.sin(t * 70) * R * .02 : 0, X = p.cx + shake, Y = p.cy, gone = k.gone || p.out; g.save(); if (gone) g.globalAlpha = p.out ? .5 : clamp(1.2 - (t - k.gone), 0, 1); circle(g, X, Y, R * 1.16, '#dfe7ee'); ring(g, X, Y, R * 1.16, R * .03, INK); ring(g, X, Y, R * 1.05, R * .02, '#aab7c4');
          circle(g, X + R * .02, Y + R * .03, R, '#8a5220'); const q = g.createRadialGradient(X - R * .3, Y - R * .35, R * .1, X, Y, R); q.addColorStop(0, '#f3c27a'); q.addColorStop(1, '#d08b3c'); circle(g, X, Y, R, q); ring(g, X, Y, R, R * .025, '#8a5220'); for (let i = 0; i < 26; i++) { const a = i * 2.4, d = R * (.2 + (i * 7 % 10) / 13); circle(g, X + Math.cos(a) * d, Y + Math.sin(a) * d, R * .013, 'rgba(120,66,20,.35)'); }
          const path = (a, b) => { g.beginPath(); for (let i = a; i <= b; i++) { const c = k.P[i]; g.lineTo(X + c[0] * p.R * .82, Y + c[1] * p.R * .82); } }; g.lineCap = g.lineJoin = 'round'; if (k.done) { path(0, NP); g.fillStyle = '#ffe2a3'; g.fill(); } path(0, NP); g.lineWidth = R * .085; g.strokeStyle = '#a9692a'; g.stroke(); g.lineWidth = R * .03; g.strokeStyle = '#ffe9c2'; g.setLineDash([R * .06, R * .07]); g.stroke(); g.setLineDash([]); if (k.i > 0) { path(0, k.i); g.lineWidth = R * .07; g.strokeStyle = k.done ? '#3fae4a' : '#4a2408'; g.stroke(); }
          g.strokeStyle = '#4a2408'; g.lineWidth = R * .025; for (let i = 0; i < k.bad; i++) { const [a, b] = CRACKS[i % 3]; g.beginPath(); g.moveTo(X + a * R, Y + b * R); for (let j = 1; j < 6; j++) g.lineTo(X + a * R * (1 - j * .17) + ((i * 5 + j * 3) % 5 - 2) * R * .04, Y + b * R * (1 - j * .17) + ((i * 3 + j * 7) % 5 - 2) * R * .04); g.stroke(); } if (gone) { g.lineWidth = R * .05; g.beginPath(); g.moveTo(X - R * .1, Y - R); g.lineTo(X + R * .12, Y - R * .3); g.lineTo(X - R * .14, Y + R * .2); g.lineTo(X + R * .06, Y + R); g.stroke(); } g.restore();
          if (!gone && !k.done) { const h = at(p, k.i), s = p.R * (.12 + .02 * Math.sin(t * 9)); ring(g, ...h, s * 1.5, s * .3, k.on ? '#3fae4a' : '#fff'); circle(g, ...h, s * .8, COLS[p.i]); const nx = at(p, k.i + 4), a = Math.atan2(nx[1] - h[1], nx[0] - h[0]); g.save(); g.translate(h[0], h[1]); g.rotate(a); g.fillStyle = INK; g.beginPath(); g.moveTo(s * .5, 0); g.lineTo(-s * .25, -s * .4); g.lineTo(-s * .25, s * .4); g.fill(); g.restore(); }
          for (const h of p.H) if (h.at && t - h.t < .4) { const s = p.R * .1; g.strokeStyle = INK; g.lineWidth = s * .9; g.lineCap = 'round'; g.beginPath(); g.moveTo(h.at[0], h.at[1]); g.lineTo(h.at[0] + s * 3, h.at[1] - s * 3.4); g.stroke(); g.strokeStyle = COLS[p.i]; g.lineWidth = s * .5; g.stroke(); circle(g, ...h.at, s * .55, '#fff'); ring(g, ...h.at, s * .55, s * .2, INK); }
          if (!p.out) label(g, CUTS[k.id][0][0].toUpperCase() + CUTS[k.id][0].slice(1), p.cx, p.cy - R * 1.32, Math.min(S.H * .045, R * .24), '#ffe08a');
        }
      },
    });
  }, { opt: RULE });
  M.what.cat = 'pruebas'; M.what.cam = false; M.what.how = 'Pasa la mano por la línea, desde el punto y siguiendo la flecha, hasta recortar la figura. Si vas muy deprisa o te sales, la galleta se agrieta. No sale tu imagen, solo tus manos.'; return M;
}

// ---------- Canicas
const SHOTS = 5, FAR = [4.6, 6.6, 5.4, 7.8, 6], RING = [[.24, 10, '¡AL HOYO!'], [.62, 6, '¡CASI!'], [1.1, 3, '¡CERCA!'], [1.7, 1, 'Dentro del círculo']];
/** Puntos según la distancia al hoyo. */
export const marble = d => RING.find(r => d <= r[0]) || [0, 0, ''];
export function marbleMode(x) {
  const what = { id: 'canicas', mode: 'canicas', name: 'Canicas', cat: 'pruebas', opt: RULE, how: 'Muévete a los lados para apuntar y balancea el brazo de abajo arriba. Más deprisa, más lejos: acércala al hoyo todo lo que puedas.' };
  async function start() {
    const music = await renderLoop('canicas'), n = x.players().length, hard = strict(x, what), Z0 = -.5, w = venue('merendero', { far: 20, C: [0, 1.65, 4.8], floor: false, dim: 1, cap: 1.5 }, { sun: ['#fff0d0', 2.7, [-4, 7, 5]], look: { bloom: .2 } }), { put, g } = w; ground(put, 'arena', 26, 30, { y: -.01, z: -5, tile: 3 });
    const wood = mat('tablas', [6, .3], { color: '#b5763e' }, true); for (const s of [-1, 1]) put(BOX, wood, s * 2.5, .1, -5.2, { sc: [.18, .24, 10.4] }); put(BOX, wood, 0, .1, -10.4, { sc: [5.2, .24, .18] });
    const goal = new T.Group(); g.add(goal); const RC = ['#ffffff', '#ffd23f', '#ff8a2a', '#e8232f']; put(new T.CircleGeometry(1.7, 60), paint(512, 512, (q, W) => { [[1.7, 3], [1.1, 2], [.62, 1]].forEach(([r, i]) => { q.fillStyle = RC[i]; q.globalAlpha = .38; q.beginPath(); q.arc(W / 2, W / 2, W / 2 * r / 1.7 - 2, 0, 7); q.fill(); q.globalAlpha = 1; q.lineWidth = 7; q.strokeStyle = '#fff'; q.stroke(); }); }), 0, .006, 0, { rot: FLAT, to: goal, cast: false }); put(new T.CircleGeometry(.2, 36), new T.MeshBasicMaterial({ color: '#1a0d10', polygonOffset: true, polygonOffsetFactor: -4 }), 0, .012, 0, { rot: FLAT, to: goal, cast: false }); put(new T.TorusGeometry(.21, .025, 8, 40), lam({ color: '#8a5a30' }), 0, .012, 0, { rot: FLAT, to: goal, cast: false }); const pole = lam({ color: '#fff' }); put(new T.CylinderGeometry(.015, .015, 1.1, 8), pole, 0, .55, -.24, { to: goal }); put(new T.PlaneGeometry(.42, .26), lam({ color: '#e8232f', side: T.DoubleSide }), .22, .97, -.24, { to: goal });
    const A = open(x, what, start, { music, world: w, view: { pos: [0, 2.35, 4], look: [0, .3, -4.2] }, name: `Canicas: ${n > 2 ? 4 : SHOTS} tiros`, wait: 'Apunta a los lados y lanza balanceando el brazo', hold: 1, tick }), { ps, say, card, G } = A, N = n > 2 ? 4 : SHOTS, glassy = COLS.map(c => lam({ color: c, roughness: .06, metalness: .1, emissive: c, emissiveIntensity: .12 }));
    const aim = new T.Mesh(new T.PlaneGeometry(.09, 1).translate(0, .5, 0).rotateX(-Math.PI / 2), new T.MeshBasicMaterial({ color: '#7df5e6', transparent: true, opacity: .75, depthWrite: false })); g.add(aim); let cur = 0, rd = 0, ph = 'aim', at = .6, over = 0, tx = 0, D = FAR[0], b = null, balls = []; ps.forEach(p => card(p, 0, '')); G.info = () => ({ cur, ph, tx, D });
    const R = .13, seat = (i, c) => { const j = i < c ? i : i - 1; return [(j % 2 ? 1 : -1) * (3.1 + Math.floor(j / 2) * .8), 0, -.6 - Math.floor(j / 2) * .6]; };
    function hole() { tx = rd ? rnd(-1, 1) : 0; D = FAR[rd % FAR.length]; goal.position.set(tx, 0, Z0 - D); for (const m of balls) g.remove(m); balls = []; } hole(); turn(.4);
    function turn(t) { ph = 'aim'; at = t; const p = ps[cur]; p.m.liftAt = -.22; ps.forEach(q => { q.m.on.lift = q === p ? s => go(s.v, s.t) : null; }); b = new T.Mesh(BALL, glassy[cur]); b.scale.setScalar(R); b.castShadow = true; g.add(b); balls.push(b); if (n > 1) { A.big(`Tira ${x.nameOf(p)}`); if (t > 1) speak(`Tira ${x.nameOf(p)}`, { now: true }); } }
    const line = p => { const v = clamp(p.m.off * 1.5 + p.m.lean * 1.3, -1.9, 1.9); p.ax = p.ax === undefined ? v : p.ax + (v - p.ax) * .3; const e = Math.abs(p.ax - tx), s = by(p.lv, [.8, .5, .3]); return e < s ? p.ax + (tx - p.ax) * by(p.lv, [.75, .55, .35]) : p.ax; };
    function go(v, t) { if (ph !== 'aim' || over || t < at + 1 || t < .8) return; const p = ps[cur], raw = 2.6 + v * 1.15, d = D + clamp(raw - D, -4, 4) * by(p.lv, [.18, .32, .46]) + rnd(-.1, .1); b.u = { x0: 0, x1: line(p), d: clamp(d, 1.5, 9.6), t0: A.clock.time(), T: .9 + d * .13 }; ph = 'roll'; beep(0, 320, .08, .2); }
    function done(p, t) { const u = b.u, dx = u.x1 - tx, dz = u.d - D, d = Math.hypot(dx, dz), [, v, s] = marble(d); ph = 'done'; at = t; p.pts += v; if (v === 10) { b.hole = t; sfx.gold(); clap(1); x.stage.burst(50); } else v ? sfx.hit(v, .6) : sfx.miss(); if (!v || v === 10) p.zero = !v; say(p, v === 10 ? 'gold' : v > 5 ? 'perfect' : v ? 'good' : 'miss', v ? `${s} +${v}` : Math.abs(dx) > Math.abs(dz) ? '¡Desviada!' : dz > 0 ? '¡Muy larga!' : '¡Corta!', v === 10 ? '' : Math.abs(dx) > Math.abs(dz) ? `Apunta más a la ${dx > 0 ? 'izquierda' : 'derecha'}` : dz > 0 ? 'Un poco más suave' : 'Un poco más fuerte'); card(p, p.pts, ''); }
    function tick(t, dt) {
      if (over && t > over) return finish(); const p = ps[cur]; A.bar((rd * n + cur) / (N * n)); ps.forEach((q, i) => { if (i === cur) x.stage.stand(i, A.live(q), -.42, 0, .2, true); else x.stage.stand(i, IDLE[1], ...seat(i, cur), false); });
      aim.visible = ph === 'aim' && t > 0; if (ph === 'aim') { const X = line(p), len = Math.hypot(X, D); aim.position.set(0, .02, Z0); aim.scale.set(1, 1, len); aim.rotation.y = Math.atan2(-X, D); const h = A.hand(p, 'R'); t > 0 ? b.position.set(h[0], Math.max(R, h[1] - .08), h[2] - .1) : b.position.set(0, R, Z0); if (t > at + 14 && t > 14) { say(p, 'ok', 'Tiro suave'); b.u = { x0: 0, x1: rnd(-1.5, 1.5), d: D * .5, t0: t, T: 1.4 }; ph = 'roll'; } else if (t > at + 6 && t - dt <= at + 6) say(p, 'good', 'Lanza', 'Brazo abajo y arriba'); }
      else if (ph === 'roll') { const u = b.u, k = clamp((t - u.t0) / u.T, 0, 1), e = 1 - (1 - k) ** 2; b.position.set(u.x0 + (u.x1 - u.x0) * e, R + Math.max(0, .35 * (1 - k * 5)), Z0 - u.d * e); b.rotation.x -= dt * 14 * (1 - k); for (const m of balls) if (m !== b && !m.hole && Math.hypot(m.position.x - b.position.x, m.position.z - b.position.z) < R * 2) { const a = Math.atan2(m.position.x - b.position.x, m.position.z - b.position.z); m.position.x = b.position.x + Math.sin(a) * R * 2.05; m.position.z = b.position.z + Math.cos(a) * R * 2.05; if (!m.tk) { m.tk = 1; knock(.6); } } if (k >= 1) done(p, t); }
      else if (t > at + 1.5 && !over) { cur++; if (cur >= n) { cur = 0; rd++; if (rd >= N) { over = t + 1.6; A.big('¡Final!'); clap(1.6); cur = n - 1; return; } hole(); } turn(t); }
      for (const m of balls) if (m.hole) { const k = clamp((t - m.hole) / .3, 0, 1); m.position.x += (tx - m.position.x) * k; m.position.z += (Z0 - D - m.position.z) * k; m.position.y = R - k * .24; }
    }
    function finish() { const lo = Math.min(...ps.map(p => p.pts)), hi = Math.max(...ps.map(p => p.pts)); ps.forEach(p => { p.score = clamp(p.pts / (N * 7.5), 0, 1) * 10000; p.failed = hard && (n > 1 ? lo < hi && p.pts === lo : p.pts < N * 3); }); A.end({ rec: p => p.pts, best: v => `${v} puntos`, unit: p => `${p.pts} puntos`, tip: ps.map(p => `${n > 1 ? x.nameOf(p) + ': ' : ''}${p.pts} de ${N * 10} puntos${p.failed ? ', fuera de la prueba' : ''}.`).join(' ') }); }
  }
  return { what, start, warm: () => renderLoop('canicas') };
}

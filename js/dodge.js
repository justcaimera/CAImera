// Esquiva las X: quien juega se ve en la pantalla y unas cajas con una X vienen desde el fondo. Hay que apartar el cuerpo antes de que lleguen.
import { beep, sfx } from './music.js';
import { say as speak } from './voice.js';
import { mirror, mode, night, circle, label, INK } from './magic.js';
import { clamp, rnd, pick, COLS } from './arena.js';

const LV = { facil: { T: 3.5, gap: 1.1, hit: 5, size: .54, ease: .62, max: 2 }, normal: { T: 2.6, gap: .7, hit: 10, size: .64, ease: .8, max: 3 }, dificil: { T: 2, gap: .45, hit: 10, size: .7, ease: .92, max: 4 } };
const BONES = [[11, 12, .2], [23, 24, .22], [11, 23, .24], [12, 24, .24], [11, 24, .3], [12, 23, .3], [11, 13, .15], [13, 15, .13], [12, 14, .15], [14, 16, .13], [23, 25, .18], [25, 27, .14], [24, 26, .18], [26, 28, .14]];
const toSeg = (x, y, a, b) => { const vx = b[0] - a[0], vy = b[1] - a[1], l = vx * vx + vy * vy, k = l ? clamp(((x - a[0]) * vx + (y - a[1]) * vy) / l, 0, 1) : 0; return Math.hypot(x - a[0] - vx * k, y - a[1] - vy * k); };
/** Si una caja (centro x,y y medio lado s) toca alguna parte del cuerpo. */
export function touches(p, x, y, s) { if (!p.J || !p.head) return false; const w = p.w; if (Math.hypot(x - p.head.x, y - p.head.y) < s + w * .5) return true; return BONES.some(([a, b, r]) => toSeg(x, y, p.J[a], p.J[b]) < s + w * r); }
/** Caja con franjas de peligro y una X. */
export function crate(g, s, red) {
  g.lineJoin = 'round'; g.fillStyle = '#ffc91f'; g.beginPath(); g.roundRect(-s, -s, s * 2, s * 2, s * .16); g.fill(); g.save(); g.clip(); g.fillStyle = '#1c1216'; for (let i = -5; i < 6; i++) { const a = i * s * .56; g.beginPath(); g.moveTo(a - s, s); g.lineTo(a - s + s * .28, s); g.lineTo(a + s + s * .28, -s); g.lineTo(a + s, -s); g.fill(); } g.restore();
  g.fillStyle = red ? '#ffe9e9' : '#3b0d14'; g.beginPath(); g.roundRect(-s * .74, -s * .74, s * 1.48, s * 1.48, s * .1); g.fill(); g.lineCap = 'round'; for (const [w, c] of [[.5, INK], [.34, '#ff2f3d']]) { g.lineWidth = s * w; g.strokeStyle = c; g.beginPath(); g.moveTo(-s * .42, -s * .42); g.lineTo(s * .42, s * .42); g.moveTo(s * .42, -s * .42); g.lineTo(-s * .42, s * .42); g.stroke(); }
  g.lineWidth = s * .1; g.strokeStyle = INK; g.beginPath(); g.roundRect(-s, -s, s * 2, s * 2, s * .16); g.stroke();
}
export function dodgeMode(x) {
  const SECS = 60;
  /** Reparte las X de una oleada: la primera va siempre al cuerpo, para que haya que moverse. */
  function wave(p, t, S) {
    const L = LV[p.lv], [a, b] = S.lane(p), w = p.w, s = w * L.size, J = p.J, mid = (i, j) => [(J[i][0] + J[j][0]) / 2, (J[i][1] + J[j][1]) / 2], X = p.head.x, Y = p.head.y, sh = mid(11, 12), hip = mid(23, 24), chest = [(sh[0] + hip[0]) / 2, (sh[1] + hip[1]) / 2], n = clamp(1 + Math.floor((t - 6) / (p.lv === 'facil' ? 26 : 15)), 1, L.max), pts = [];
    const ok = q => q[0] > a + s * .5 && q[0] < b - s * .5 && q[1] > S.H * .12 && q[1] < S.H * .93, add = q => { if (ok(q) && pts.every(o => Math.hypot(o[0] - q[0], o[1] - q[1]) > s * 2.1)) pts.push(q); };
    if (n > 1 && p.k % 4 === 3) for (const d of [0, -1, 1]) add([X + d * s * 2.15, Y - w * .1]); // una fila a la altura de la cabeza: toca agacharse
    else { const o = S.n > 2 ? pick([-1, 1]) * w * .42 : 0; add(pick([[X + o, Y], [chest[0] + o, chest[1]], [chest[0] + o, chest[1]]])); // con poco sitio, un poco ladeada: basta un paso corto
      const more = [J[15], J[16], J[25], J[26], hip, [X, Y], [chest[0] + rnd(.9, 1.5) * w * pick([-1, 1]), chest[1]]].sort(() => Math.random() - .5); while (pts.length < n && more.length) add(more.pop()); }
    if (!pts.length) pts.push([clamp(X, a + s, b - s), clamp(chest[1], S.H * .15, S.H * .85)]); const T = L.T * (1 - .28 * clamp(t / SECS, 0, 1)); p.k++; p.it = pts.map(q => ({ x: q[0], y: q[1], s, t0: t, T: t + T })); p.at = t + T; p.done = false; p.next = t + T + L.gap;
  }
  const run = (what, again) => mirror(x, what, again, {
    limbs: true, cmd: '¡Esquiva las X!', secs: SECS, score: p => p.pts * 100, sum: p => `${p.n} de ${p.all} oleadas esquivadas.`,
    begin(t, S) { S.ps.forEach(p => { p.pts = 100; p.k = p.all = p.run = 0; p.next = t + 1.6; p.at = 0; p.done = true; p.red = -9; S.A.card(p, 100, ''); }); },
    hand() {},
    step(p, t, dt, S) {
      const L = LV[p.lv]; if (p.done) { p.it = p.it.filter(q => t < q.T + .3); if (t > p.next && t < SECS - L.T - .4 && p.J && t - p.seenAt < .4) wave(p, t, S); return; }
      const T = p.at, lag = x.lag(); if (!p.b1 && t > T - .5) { p.b1 = 1; beep(0, 520, .07, .05); } if (t < T + lag || p.seenAt < T + lag && t < T + lag + .5) return; p.done = true; p.b1 = 0; if (t - p.seenAt > .5) return; // si la cámara no le ve, no cuenta
      p.all++; const hit = p.it.filter(q => touches(p, q.x, q.y, q.s * L.ease)); if (hit.length) { p.run = 0; p.red = t; hit.forEach(q => { q.hit = 1; S.pop(q.x, q.y, ['#ff2f3d', '#ffc91f', '#fff'], 22, p.w * 2); }); const v = Math.min(L.hit, p.pts); if (v) S.add(p, -v, pick(['¡TOCADO!', '¡AY!', '¡POR POCO!'])); else { S.A.say(p, 'miss', '¡TOCADO!'); sfx.miss(); } return; }
      p.n++; p.run++; sfx.hit(p.run % 8, .5); if (p.run % 5 === 0 && p.pts < 100) { p.pts = Math.min(100, p.pts + 10); S.A.card(p, p.pts, ''); S.A.say(p, 'gold', '¡5 SEGUIDAS! +10'); if (S.n === 1) speak('¡Recuperas diez puntos!'); } else S.A.say(p, 'super', pick(['¡ESQUIVADO!', '¡BIEN!', '¡FUERA!']));
    },
    end(t, S) { S.ps.forEach(p => { p.it = []; }); },
    back(t, S) {
      const { g, W, H } = S; night(g, W, H, '#2a1150', '#0d3a6b', .3); g.lineWidth = Math.max(1.5, H * .003);
      for (const p of S.ps) { const [a, b] = S.lane(p), cx = (a + b) / 2, cy = H * .42; for (let i = 0; i < 5; i++) { const u = (t * .35 + i / 5) % 1, k = 1 / (1 + (1 - u) * 3.6); g.globalAlpha = u * .55; g.strokeStyle = COLS[p.i]; g.strokeRect(cx + (a - cx) * k, cy - cy * k, (b - a) * k, H * k); } if (t - p.red < .45) { g.globalAlpha = .5 * (1 - (t - p.red) / .45); g.fillStyle = '#ff2f3d'; g.fillRect(a, 0, b - a, H); } g.globalAlpha = 1; }
    },
    front(t, S) {
      const { g, H } = S; for (const p of S.ps) { const [a, b] = S.lane(p), cx = (a + b) / 2, cy = H * .42; g.save(); g.beginPath(); g.rect(a, 0, b - a, H); g.clip();
        for (const q of p.it) { const u = clamp((t - q.t0) / (q.T - q.t0), 0, 1), out = Math.max(0, t - q.T), k = 1 / (1 + (1 - u) * 3.6), z = 1 + out * 2.2;
          if (!out) { g.globalAlpha = .35 + .5 * u; g.setLineDash([q.s * .35, q.s * .25]); g.lineDashOffset = -t * q.s; g.lineWidth = q.s * .13; g.strokeStyle = '#fff'; g.beginPath(); g.roundRect(q.x - q.s, q.y - q.s, q.s * 2, q.s * 2, q.s * .16); g.stroke(); g.setLineDash([]); g.globalAlpha = .16 + .2 * u; g.fillStyle = '#ff2f3d'; g.fill(); } // aquí va a llegar
          g.save(); g.globalAlpha = out ? clamp(1 - out / .3, 0, 1) : Math.min(1, .45 + u); g.translate(cx + (q.x - cx) * k, cy + (q.y - cy) * k); g.scale(k * z, k * z); crate(g, q.s, q.hit); g.restore(); }
        g.restore(); if (p.J && t - p.seenAt < .5 && p.it.length && !p.done && t > p.at - .8) { const bad = p.it.some(q => touches(p, q.x, q.y, q.s * LV[p.lv].ease)); circle(g, p.head.x, p.head.y - p.w * 1.15, p.w * .3, INK); circle(g, p.head.x, p.head.y - p.w * 1.15, p.w * .24, bad ? '#ff2f3d' : '#3ddc6b'); label(g, bad ? '!' : '✓', p.head.x, p.head.y - p.w * 1.13, p.w * .3); } }
    },
  });
  return mode(x, 'equis', 'Esquiva las X', 'Las cajas con una X vienen hacia ti. El recuadro blanco avisa de dónde va a llegar cada una: aparta el cuerpo, agáchate o encoge los brazos. Empiezas con 100 puntos y pierdes si te tocan.', run);
}

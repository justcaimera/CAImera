// Pictogramas: la figurita que anuncia cada paso.
import { solve } from './body.js';
import { poseAt, stepOf } from './choreo.js';
const INK = '#2b0b1e';

export function drawPicto(k, move, { size = 220, body = '#ffffff', card = null } = {}) {
  const c = document.createElement('canvas'); c.width = c.height = size;
  const g = c.getContext('2d'), s = size / 2.15;
  if (card) { g.fillStyle = card; g.beginPath(); g.roundRect(0, 0, size, size, size * .14); g.fill(); }
  const o = solve(poseAt(k, move.t)), oy = o.low;
  // centrar la figura y ajustarla al cuadro
  const pts = ['wrL', 'wrR', 'elL', 'elR', 'anL', 'anR', 'head'].map(q => o[q]);
  const cx = (Math.min(...pts.map(p => p[0])) + Math.max(...pts.map(p => p[0]))) / 2;
  const top = Math.max(...pts.map(p => p[1] - oy)) + .16, w = Math.max(...pts.map(p => p[0])) - Math.min(...pts.map(p => p[0])) + .3;
  const f = Math.min(1, (size * .93) / (top * s), (size * .93) / (w * s)) * s;
  const X = p => size / 2 + (p[0] - cx) * f, Y = p => size * .965 - (p[1] - oy) * f;
  g.lineCap = g.lineJoin = 'round';
  const line = (ps, lw, col) => { g.strokeStyle = col; g.lineWidth = lw * f; g.beginPath(); ps.forEach((p, i) => i ? g.lineTo(X(p), Y(p)) : g.moveTo(X(p), Y(p))); g.stroke(); };
  const parts = (e, cb) => {
    line([o.hipL, o.knL, o.anL, o.toL], .13 + e, cb); line([o.hipR, o.knR, o.anR, o.toR], .13 + e, cb);
    line([o.shL, o.elL, o.wrL, o.haL], .1 + e, cb);
    g.fillStyle = g.strokeStyle = cb; g.lineWidth = (.13 + e) * f;
    g.beginPath(); [o.shL, o.shR, o.hipR, o.hipL].forEach((p, i) => i ? g.lineTo(X(p), Y(p)) : g.moveTo(X(p), Y(p))); g.closePath(); g.fill(); g.stroke();
    g.beginPath(); g.arc(X(o.head), Y(o.head), (.125 + e / 2) * f, 0, 7); g.fill();
    line([o.shR, o.elR, o.wrR, o.haR], .1 + e, cb);
  };
  parts(.075, INK); parts(0, body);
  // una sola silueta: los antebrazos llevan borde para que se lean al pasar por delante del cuerpo
  for (const h of 'LR') { const lo = [o['el' + h], o['wr' + h], o['ha' + h]]; line(lo, .15, INK); line([o['sh' + h], ...lo], .1, body); }
  // flecha con el recorrido de cada mano
  for (const h of ['haL', 'haR']) {
    const path = []; for (let q = -.5; q <= .001; q += .05) { const a = solve(poseAt(k, Math.max(0, move.t + q))); path.push([a[h][0], a[h][1] - a.low + oy]); }
    let len = 0; path.forEach((p, i) => { if (i) len += Math.hypot(p[0] - path[i - 1][0], p[1] - path[i - 1][1]); });
    if (len < .4) continue;
    const e = path.at(-1), q = path[path.length - 4], a = Math.atan2(Y(e) - Y(q), X(e) - X(q)), r = .15 * f, col = body;
    const cut = path.slice(2, -1);
    for (const [lw, cc, ex] of [[.1, INK, .05 * f], [.045, col, 0]]) {
      line(cut, lw, cc);
      g.save(); g.translate(X(e), Y(e)); g.rotate(a); g.fillStyle = g.strokeStyle = cc; g.lineWidth = Math.max(1, ex);
      g.beginPath(); g.moveTo(r * .9, 0); g.lineTo(-r * .5, -r * .75); g.lineTo(-r * .5, r * .75); g.closePath(); g.fill(); if (ex) g.stroke(); g.restore();
    }
  }
  // etiqueta cuando el paso se desplaza por la habitación
  const i = k.moves ? k.moves.findIndex(m => Math.abs(m.t - move.t) < 1e-6) : -1, st = i >= 0 && (move.touch ? { name: '¡Choca!' } : move.cross ? { name: 'Cruza' } : stepOf(k, move.t, i ? k.moves[i - 1].t : 0));
  if (st) { g.font = `800 ${size * .115}px Figtree,system-ui,sans-serif`; const h = size * .17, wd = Math.min(size * .74, g.measureText(st.name).width + size * .1); g.fillStyle = INK; g.beginPath(); g.roundRect(0, 0, wd, h, h / 2); g.fill(); g.fillStyle = '#ffd23f'; g.textBaseline = 'middle'; g.fillText(st.name, size * .05, h * .53, wd - size * .1); }
  if (move.gold) {
    g.fillStyle = '#ffd23f'; g.strokeStyle = INK; g.lineWidth = size * .02; g.beginPath();
    for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, r = size * (i % 2 ? .045 : .1); g.lineTo(size * .87 + Math.cos(a) * r, size * .13 + Math.sin(a) * r); }
    g.closePath(); g.stroke(); g.fill();
  }
  return c;
}

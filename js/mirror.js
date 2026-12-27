// Espejo loco: quien juega se ve en la pantalla con disfraces y supera pruebas cortas.
// La imagen de la cámara solo se dibuja en un lienzo de esta página: no se guarda, no se graba y no se envía.
import { renderLoop, beep, sfx } from './music.js';
import { say as speak } from './voice.js';
import { cam } from './tracker.js';
import { open, clamp, rnd, pick, COLS, clap, thud } from './arena.js';

const PART = 17, GAP = 4, TAU = Math.PI * 2, INK = '#2b0b1e';
const PARTS = {
  boca: { name: 'Lluvia de comida', cmd: 'Atrapa la comida con la cara', tip: 'El brócoli no', hat: 'chef', tint: '#ffb35a' }, burbujas: { name: 'Burbujas', cmd: 'Explota las burbujas con las manos', tip: 'Las doradas valen triple', hat: 'buzo', tint: '#38b6e8' },
  tartas: { name: 'Guerra de tartas', cmd: 'Esquiva las tartas', tip: 'Mueve la cabeza a los lados o agáchate', hat: 'bigote', tint: '#ff7ab5' }, globo: { name: 'Que no caiga', cmd: 'Da toques al globo con la cabeza o las manos', tip: 'Cada toque suma', hat: 'gato', tint: '#9b6bff' },
};
const circle = (g, x, y, r, c) => { g.fillStyle = c; g.beginPath(); g.arc(x, y, r, 0, TAU); g.fill(); }, line = (g, w = .05) => { g.lineWidth = w; g.strokeStyle = INK; g.lineJoin = g.lineCap = 'round'; g.stroke(); };
const ell = (g, x, y, a, b, c, r = 0) => { g.fillStyle = c; g.beginPath(); g.ellipse(x, y, a, b, r, 0, TAU); g.fill(); };
/** Disfraces, en unidades de ancho de cabeza y con el origen entre las orejas. */
export const HATS = {
  chef(g) { for (const [x, y, r] of [[-.42, -1.35, .36], [0, -1.55, .44], [.42, -1.35, .36]]) { circle(g, x, y, r, '#fff'); line(g); } g.fillStyle = '#fff'; g.beginPath(); g.roundRect(-.55, -1.35, 1.1, .75, .08); g.fill(); g.beginPath(); g.moveTo(-.55, -1.2); g.lineTo(-.55, -.6); g.lineTo(.55, -.6); g.lineTo(.55, -1.2); line(g); ell(g, -.2, .34, .22, .09, '#5a2d18', .25); ell(g, .2, .34, .22, .09, '#5a2d18', -.25); },
  buzo(g) { g.strokeStyle = '#ffd23f'; g.lineWidth = .16; g.beginPath(); g.ellipse(0, -.05, .95, 1.05, 0, 0, TAU); g.stroke(); g.fillStyle = 'rgba(190,240,255,.2)'; g.fill(); g.lineWidth = .04; g.strokeStyle = INK; g.beginPath(); g.ellipse(0, -.05, 1.04, 1.14, 0, 0, TAU); g.stroke(); g.strokeStyle = 'rgba(255,255,255,.85)'; g.lineWidth = .07; g.beginPath(); g.arc(-.12, -.15, .74, 3.5, 4.4); g.stroke(); for (let i = 0; i < 6; i++) { const a = i * TAU / 6 + .5; circle(g, Math.cos(a) * .96, -.05 + Math.sin(a) * 1.05, .06, '#a86c10'); } g.fillStyle = '#e8232f'; g.beginPath(); g.roundRect(-.14, -1.5, .28, .38, .08); g.fill(); line(g); },
  bigote(g) { g.fillStyle = '#23182c'; g.beginPath(); g.roundRect(-.52, -1.65, 1.04, .95, .06); g.fill(); line(g); g.fillStyle = '#e8232f'; g.fillRect(-.52, -.98, 1.04, .2); ell(g, 0, -.7, .9, .13, '#23182c'); g.fillStyle = '#23182c'; for (const s of [-1, 1]) { g.beginPath(); g.moveTo(0, .3); g.quadraticCurveTo(s * .3, .18, s * .5, .36); g.quadraticCurveTo(s * .66, .44, s * .72, .24); g.quadraticCurveTo(s * .74, .58, s * .42, .55); g.quadraticCurveTo(s * .16, .54, 0, .4); g.fill(); } g.strokeStyle = '#ffd23f'; g.lineWidth = .05; g.beginPath(); g.arc(.23, -.12, .21, 0, TAU); g.stroke(); g.beginPath(); g.moveTo(.43, -.06); g.quadraticCurveTo(.56, .4, .5, .8); g.stroke(); },
  gato(g) { for (const s of [-1, 1]) { g.fillStyle = '#ff9a3a'; g.beginPath(); g.moveTo(s * .18, -.72); g.lineTo(s * .62, -1.42); g.lineTo(s * .74, -.5); g.closePath(); g.fill(); line(g); g.fillStyle = '#ffc6d6'; g.beginPath(); g.moveTo(s * .33, -.78); g.lineTo(s * .59, -1.16); g.lineTo(s * .64, -.62); g.fill(); g.strokeStyle = '#fff'; g.lineWidth = .045; for (let i = -1; i < 2; i++) { g.beginPath(); g.moveTo(s * .3, .26 + i * .07); g.lineTo(s * .95, .2 + i * .17); g.stroke(); } } ell(g, 0, .14, .13, .09, '#ff5f8a'); },
};
export const FOOD = {
  hamburguesa(g) { ell(g, 0, -.18, .8, .52, '#e09a3f'); line(g); g.fillStyle = '#5cc43c'; g.fillRect(-.82, .02, 1.64, .14); g.fillStyle = '#6b3418'; g.fillRect(-.76, .14, 1.52, .2); g.fillStyle = '#ffd23f'; g.fillRect(-.78, .32, 1.56, .08); g.fillStyle = '#e09a3f'; g.beginPath(); g.roundRect(-.78, .4, 1.56, .28, .14); g.fill(); line(g); for (const [x, y] of [[-.35, -.4], [0, -.52], [.35, -.38]]) ell(g, x, y, .07, .045, '#fff3cf'); },
  donut(g) { circle(g, 0, 0, .74, '#e0a45c'); line(g); circle(g, 0, -.03, .64, '#ff7ab5'); for (let i = 0; i < 12; i++) { const a = i * 2.4, r = .38 + i % 3 * .07; ell(g, Math.cos(a) * r, Math.sin(a) * r, .08, .035, ['#fff', '#ffd23f', '#38b6e8'][i % 3], a * 2); } circle(g, 0, 0, .22, 'rgba(43,11,30,.75)'); },
  fresa(g) { g.fillStyle = '#e8232f'; g.beginPath(); g.moveTo(0, .8); g.bezierCurveTo(-1, .2, -.75, -.6, 0, -.42); g.bezierCurveTo(.75, -.6, 1, .2, 0, .8); g.fill(); line(g); for (let i = 0; i < 9; i++) ell(g, ((i % 3) - 1) * .32, -.18 + Math.floor(i / 3) * .24, .035, .06, '#ffe28a'); g.fillStyle = '#3f9a41'; for (let i = -2; i < 3; i++) ell(g, i * .16, -.5, .1, .24, '#3f9a41', i * .5); },
  brocoli(g) { g.fillStyle = '#9ccf6a'; g.beginPath(); g.roundRect(-.18, 0, .36, .75, .1); g.fill(); line(g); for (const [x, y, r] of [[-.42, -.1, .34], [.42, -.1, .34], [0, -.38, .42], [0, 0, .3]]) { circle(g, x, y, r, '#2f8a3a'); } },
}, GOOD = ['hamburguesa', 'donut', 'fresa'];
function pie(g) { ell(g, 0, .2, .9, .4, '#c98d58'); line(g); for (const [x, y, r] of [[-.5, 0, .36], [.5, 0, .36], [-.15, -.2, .42], [.25, -.15, .4]]) circle(g, x, y, r, '#fffaf0'); circle(g, .05, -.55, .16, '#e8232f'); }
export function balloon(g, c) { g.strokeStyle = '#fff'; g.lineWidth = .04; g.beginPath(); g.moveTo(0, 1); g.quadraticCurveTo(.2, 1.4, 0, 1.8); g.stroke(); ell(g, 0, 0, .86, 1, c); line(g); g.fillStyle = c; g.beginPath(); g.moveTo(-.12, 1.13); g.lineTo(.12, 1.13); g.lineTo(0, .96); g.fill(); ell(g, -.32, -.42, .16, .26, 'rgba(255,255,255,.6)', .5); }

export function mirrorMode(x) {
  const what = { id: 'espejo', mode: 'espejo', name: 'Espejo loco', cat: 'espejo', cam: true, how: 'Te verás en la pantalla con disfraces y superarás cuatro pruebas cortas. Tu imagen solo se usa en este dispositivo para mostrarla: no se guarda, no se graba ni se envía.' };
  async function start() {
    const music = await renderLoop('espejo'), n = x.players().length, order = Object.keys(PARTS).sort(() => Math.random() - .5), c = x.el('canvas', { id: 'mirror' }), g = c.getContext('2d', { alpha: false }); x.$('mirror')?.remove(); x.$('game').prepend(c); let r = 0, t0 = 1.2, on = false, over = 0, W = 0, H = 0;
    const A = open(x, what, start, { music, name: 'Espejo loco', wait: 'Tu imagen no se guarda ni se envía', hold: 0, tick, stop: () => { c.remove(); if (x.$('game').dataset.sport === 'espejo') delete x.$('game').dataset.sport; } , person: see }), { ps, say, card, G } = A; G.flat = true; const bits = []; G.info = () => ({ part: order[r], on, t0 }); G.order = order;
    ps.forEach(p => { p.it = []; p.n = 0; p.by = {}; card(p, 0, ''); });
    /** De la imagen de la cámara (sin espejo, 0 a 1) a píxeles del lienzo, que llena la pantalla recortando lo que sobra. */
    let ox = 0, oy = 0, vw = 1, vh = 1; const px = q => [ox + (1 - q.x) * vw, oy + q.y * vh];
    function see(p, f, t) {
      if (!W) size(); const I = f.img, a = px(I[7]), b = px(I[8]), nose = px(I[0]), u = f.scale * vh, m = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2], w = Math.max(u * .36, Math.hypot(a[0] - b[0], a[1] - b[1]) * 1.02), k = p.head ? .55 : 1, hd = p.head ||= { x: m[0], y: m[1], w, a: 0 }, side = a[0] < b[0] ? 1 : -1, an = Math.atan2((b[1] - a[1]) * side, Math.abs(b[0] - a[0]) + w * .2); hd.x += ((m[0] + nose[0]) / 2 - hd.x) * k; hd.y += (m[1] - hd.y) * k; hd.w += (w - hd.w) * k * .6; hd.a += (clamp(an, -.7, .7) - hd.a) * k; p.u = p.u ? p.u + (u - p.u) * .2 : u;
      p.hands = [15, 16].map((i, j) => { if (f.v[j ? 8 : 7] < .35) return null; const q = px(I[i]), e = px(I[i - 2]); return [q[0] + (q[0] - e[0]) * .3, q[1] + (q[1] - e[1]) * .3]; }).filter(Boolean); p.seenAt = t; if (on && !over) play(p, t);
    }
    const face = p => [p.head.x + Math.sin(-p.head.a) * p.head.w * .3, p.head.y + p.head.w * .3], fz = (p, a = 1) => p.lv === 'facil' ? a * 1.25 : p.lv === 'dificil' ? a * .85 : a, SP = { facil: .8, normal: 1, dificil: 1.25 }, laneOf = p => [(p.i) / n * W, (p.i + 1) / n * W];
    function add(p, v, s, k = 'super', em) { p.pts = Math.max(0, p.pts + v); p.by[order[r]] = (p.by[order[r]] || 0) + v; say(p, v < 0 ? 'miss' : k, s, em || `${v > 0 ? '+' : '−'}${Math.abs(v)}`); card(p, p.pts, ''); if (v > 0) { p.n++; sfx.hit(p.n % 8, .6); } else sfx.miss(); }
    function pop(a, b, col, m = 9, z = 1) { for (let i = 0; i < m; i++) bits.push({ x: a, y: b, vx: rnd(-1, 1) * z, vy: rnd(-1.3, .4) * z, c: col, r: rnd(.03, .09) * z, t: 0 }); }
    /** Con cada imagen de la cámara: ¿ha tocado algo? */
    function play(p, t) {
      const k = order[r], [fx, fy] = face(p), w = p.head.w;
      for (const q of p.it) { if (q.off || t < q.t0) continue; const near = (a, b, R) => Math.hypot(q.x - a, q.y - b) < R;
        if (k === 'boca' && near(fx, fy, fz(p, w * .55 + q.s * .5))) { q.off = 1; const bad = q.k === 'brocoli'; add(p, bad ? -10 : 10, bad ? '¡PUAJ!' : '¡ÑAM!'); pop(q.x, q.y, bad ? '#2f8a3a' : '#ffd23f', 9, w); }
        else if (k === 'burbujas' && p.hands?.some(h => near(...h, fz(p, q.s + w * .16)))) { q.off = 1; sfx.pop(); add(p, q.gold ? 30 : 10, q.gold ? '¡DORADA!' : '¡PLOP!', q.gold ? 'gold' : 'super'); pop(q.x, q.y, q.gold ? '#ffd23f' : '#bff0ff', 10, w); }
        else if (k === 'globo' && q.vy > -W * .02 && t > (q.hit || 0) + .28) { const hs = [[fx, p.head.y - w * .55, w * .62], ...(p.hands || []).map(h => [...h, w * .34])]; const h = hs.find(h => near(h[0], h[1], fz(p, h[2] + q.s * .85))); if (h) { q.hit = t; q.vy = -p.u * 1.55 * SP[p.lv]; q.vx = clamp((q.x - h[0]) * 1.5 + rnd(-.4, .4) * p.u, -p.u * .6, p.u * .6); q.run = (q.run || 0) + 1; thud(.35); add(p, 5, q.run % 5 ? '¡TOC!' : `¡${q.run} TOQUES!`, q.run % 5 ? 'super' : 'perfect'); } } }
    }
    function spawn(p, t) { // lo que cae sale cerca de cada jugador y sin salirse de su parte de la pantalla
      const k = order[r], [a, b] = laneOf(p), w = p.head?.w || H * .12, u = p.u || H * .25, near = clamp((p.head?.x ?? (a + b) / 2) + rnd(-1, 1) * u * 1.25, a + w * .7, b - w * .7), S = SP[p.lv], left = t0 + PART - t; if (left < 1.4) return 9;
      if (k === 'boca') { const top = p.it.at(-1); p.it.push({ t0: t, k: p.it.length > 1 && Math.random() < .24 && top?.k !== 'brocoli' ? 'brocoli' : pick(GOOD), x: near, y: -w * .5, vy: H * .36 * S, s: w * .5, a: rnd(-1, 1) }); return 1.05 / S; }
      if (k === 'burbujas') { const s = pick([-1, 1]); p.it.push({ t0: t, x: clamp((p.head?.x ?? (a + b) / 2) + s * rnd(.5, 1.45) * u, a + w * .5, b - w * .5), y: H + w * .5, vy: -H * .3 * S, s: w * rnd(.32, .5), gold: Math.random() < .12, a: rnd(0, 6) }); return .72 / S; }
      if (k === 'tartas') { p.it.push({ t0: t, x: near, y: H * .1, tx: p.head?.x ?? near, ty: p.head?.y ?? H * .4, s: w * .6, T: 1.65 / S, a: rnd(-1, 1) }); beep(0, 300, .07, .12); return 1.75 / S; }
      if (!p.it.length) p.it.push({ t0: t, x: clamp(p.head?.x ?? (a + b) / 2, a + w, b - w), y: H * .04, vx: 0, vy: 0, s: w * .5, c: COLS[p.i] }); return .5;
    }
    function step(p, t, dt) {
      const k = order[r], [a, b] = laneOf(p), w = p.head?.w || H * .12, u = p.u || H * .25; p.it = p.it.filter(q => {
        if (q.off) return false; q.a += dt * (k === 'tartas' ? 5 : 1.2); if (k === 'boca' || k === 'burbujas') { q.y += q.vy * dt; if (k === 'burbujas') q.x += Math.sin(t * 2 + q.a) * w * .25 * dt; return q.y > -w * 2 && q.y < H + w; }
        if (k === 'tartas') { const v = (t - q.t0) / q.T; q.z = clamp(v, 0, 1); if (v < 1 + x.lag() / q.T) return true; const h = p.head; if (h && Math.hypot(h.x - q.tx, h.y - q.ty) < fz(p, .001) * 0 + w * (p.lv === 'facil' ? .72 : .9)) { add(p, -5, '¡PLAF!', 'miss', 'Muévete a un lado'); p.cream = t; thud(1); } else add(p, 10, '¡ESQUIVADA!'); pop(q.tx, q.ty, '#fffaf0', 12, w); return false; }
        q.vy = Math.min(u * 1.05, q.vy + u * 1.7 * SP[p.lv] * dt); q.x += q.vx * dt; q.vx *= 1 - dt * .9; q.y += q.vy * dt; if (q.x < a + q.s || q.x > b - q.s) { q.x = clamp(q.x, a + q.s, b - q.s); q.vx *= -.6; } if (q.y < q.s) { q.y = q.s; q.vy = Math.max(0, q.vy); } if (q.y > H - q.s) { pop(q.x, q.y, q.c, 12, w); say(p, 'miss', '¡AL SUELO!'); sfx.miss(); return false; } return true;
      });
    }
    function size() { const s = Math.min(1, 1280 / innerWidth) * Math.min(1.5, devicePixelRatio || 1), w = Math.round(innerWidth * s), h = Math.round(innerHeight * s); if (c.width !== w || c.height !== h) { c.width = w; c.height = h; } W = w; H = h; const a = cam.videoWidth ? cam.videoWidth / cam.videoHeight : 16 / 9; if (W / H > a) { vw = W; vh = W / a; } else { vh = H; vw = H * a; } ox = (W - vw) / 2; oy = (H - vh) / 2; }
    function put(q, s, a, f) { g.save(); g.translate(q.x, q.y); g.rotate(a); g.scale(s, s); f(g); g.restore(); }
    function draw(t) {
      const k = PARTS[order[Math.min(r, 3)]]; if (cam.readyState >= 2 && cam.videoWidth) { g.save(); g.translate(ox + vw, oy); g.scale(-1, 1); g.drawImage(cam, 0, 0, vw, vh); g.restore(); } else { g.fillStyle = '#3a2a66'; g.fillRect(0, 0, W, H); }
      g.globalAlpha = .16; g.fillStyle = k.tint; g.fillRect(0, 0, W, H); g.globalAlpha = 1; g.lineWidth = H * .035; g.strokeStyle = k.tint; g.strokeRect(0, 0, W, H); if (n > 1) { g.setLineDash([H * .02, H * .02]); g.lineWidth = 3; g.strokeStyle = 'rgba(255,255,255,.6)'; for (let i = 1; i < n; i++) { g.beginPath(); g.moveTo(W * i / n, 0); g.lineTo(W * i / n, H); g.stroke(); } g.setLineDash([]); }
      for (const p of ps) { if (!p.head || t - p.seenAt > 1) continue; const h = p.head; g.save(); g.translate(h.x, h.y); g.rotate(h.a); g.scale(h.w, h.w); HATS[k.hat](g); if (p.cream && t - p.cream < 1.6) { g.globalAlpha = clamp((1.6 - t + p.cream) * 2, 0, 1); for (const [a, b, s] of [[-.2, -.1, .34], [.2, .05, .36], [0, .3, .32], [-.05, -.3, .26]]) circle(g, a, b, s, '#fffaf0'); circle(g, .1, .1, .1, '#e8232f'); } g.restore(); if (order[r] === 'burbujas') for (const q of p.hands || []) { g.lineWidth = h.w * .06; g.strokeStyle = COLS[p.i]; g.beginPath(); g.arc(q[0], q[1], h.w * .22, 0, TAU); g.stroke(); } }
      for (const p of ps) for (const q of p.it) { const id = order[r]; if (id === 'boca') put(q, q.s, Math.sin(q.a) * .3, FOOD[q.k]); else if (id === 'burbujas') { ell(g, q.x, q.y, q.s, q.s, q.gold ? 'rgba(255,210,63,.55)' : 'rgba(170,235,255,.38)'); g.lineWidth = q.s * .09; g.strokeStyle = q.gold ? '#ffe28a' : '#fff'; g.stroke(); ell(g, q.x - q.s * .35, q.y - q.s * .4, q.s * .2, q.s * .12, 'rgba(255,255,255,.9)', -.6); } else if (id === 'tartas') { const z = q.z || 0; g.lineWidth = q.s * .12; g.strokeStyle = z > .6 ? '#e8232f' : '#ffd23f'; g.setLineDash([q.s * .3, q.s * .2]); g.beginPath(); g.arc(q.tx, q.ty, q.s * 1.3, 0, TAU); g.stroke(); g.setLineDash([]); put({ x: q.x + (q.tx - q.x) * z, y: q.y + (q.ty - q.y) * z - Math.sin(z * Math.PI) * H * .12 }, q.s * (.35 + z * .85), q.a, pie); } else put(q, q.s, Math.sin(t * 2) * .12, o => balloon(o, q.c)); }
      for (let i = bits.length - 1; i >= 0; i--) { const b = bits[i]; b.t += 1 / 60; if (b.t > .7) { bits.splice(i, 1); continue; } b.x += b.vx / 22; b.y += b.vy / 22; b.vy += .05 * Math.abs(b.vx || 1); circle(g, b.x, b.y, b.r * (1 - b.t), b.c); }
    }
    function tick(t, dt) {
      size(); if (over && t > over) return finish(); const T = PARTS[order[r]];
      if (!over) { if (!on && t > t0 - GAP + 1.4 && !T.told && t > .1) { order.told ||= {}; if (!order.told[r]) { order.told[r] = 1; t0 = t + 2.8; A.hint(`${T.cmd}. ${T.tip}`); A.big(T.name); speak(T.cmd, { now: true }); } } if (!on && order.told?.[r] && t >= t0) { on = true; A.hint(''); A.big('¡Ya!'); beep(0, 880, .14, .2); ps.forEach(p => { p.it = []; p.next = t; }); } if (on) { for (const p of ps) { if (t > p.next) p.next = t + spawn(p, t); step(p, t, dt); } if (t > t0 + PART) { on = false; ps.forEach(p => { p.it = []; }); sfx.gold(); clap(.8); if (r === 3) { over = t + 1.9; A.big('¡Fin!'); } else { r++; t0 = t + GAP; } } } }
      x.$('gName').textContent = `Espejo loco: prueba ${r + 1} de 4`; A.bar((r + (on ? clamp((t - t0) / PART, 0, 1) : over ? 1 : 0)) / 4); draw(t);
    }
    function finish() { ps.forEach(p => { p.score = clamp(p.pts / { facil: 400, normal: 500, dificil: 580 }[p.lv], 0, 1) * 10000; }); c.remove(); A.end({ rec: p => p.pts, best: v => `${v} puntos`, unit: p => `${p.pts} puntos`, tip: 'Tu imagen no se ha guardado ni enviado.' }); }
  }
  return { what, start, warm: () => renderLoop('espejo') };
}

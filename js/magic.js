// Espejo mágico: cuatro juegos en los que quien juega se ve en la pantalla y toca cosas con las manos.
// La imagen de la cámara solo se dibuja en un lienzo de esta página: no se guarda, no se graba y no se envía.
import { renderLoop, beep, sfx } from './music.js';
import { say as speak } from './voice.js';
import { cam, detail, detailOn, setDetail, loadDetail, lookCloser } from './tracker.js';
import { HATS, balloon } from './mirror.js';
import { open, clamp, rnd, pick, COLS, clap } from './arena.js';

export const TAU = Math.PI * 2, INK = '#2b0b1e', SP = { facil: .8, normal: 1, dificil: 1.25 }, EASY = { facil: 1.35, normal: 1, dificil: .85 };
export const circle = (g, x, y, r, c) => { g.fillStyle = c; g.beginPath(); g.arc(x, y, Math.max(0, r), 0, TAU); g.fill(); }, ring = (g, x, y, r, w, c) => { g.lineWidth = w; g.strokeStyle = c; g.beginPath(); g.arc(x, y, Math.max(0, r), 0, TAU); g.stroke(); };
export function starPath(g, x, y, r, a = 0, k = .45) { g.beginPath(); for (let i = 0; i < 10; i++) { const q = a - Math.PI / 2 + i * Math.PI / 5, s = i % 2 ? r * k : r; g.lineTo(x + Math.cos(q) * s, y + Math.sin(q) * s); } g.closePath(); }
/** Distancia de un punto al tramo que ha recorrido una mano, para que un gesto rápido no se salte nada. */
export const reach = (x, y, a, b) => { const vx = b[0] - a[0], vy = b[1] - a[1], l = vx * vx + vy * vy, k = l ? clamp(((x - a[0]) * vx + (y - a[1]) * vy) / l, 0, 1) : 0; return Math.hypot(x - a[0] - vx * k, y - a[1] - vy * k); };
export function label(g, txt, x, y, s, c = '#fff') { g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = `800 ${s}px Figtree,system-ui,sans-serif`; g.lineJoin = 'round'; g.lineWidth = s * .28; g.strokeStyle = INK; g.strokeText(txt, x, y); g.fillStyle = c; g.fillText(txt, x, y); }
const WEAR = {
  ...HATS,
  mago(g) { g.lineJoin = 'round'; g.lineWidth = .05; g.strokeStyle = INK; g.fillStyle = '#5b34c9'; g.beginPath(); g.moveTo(-.62, -.62); g.quadraticCurveTo(-.2, -1.3, .12, -2.05); g.quadraticCurveTo(.3, -1.3, .62, -.62); g.closePath(); g.fill(); g.stroke(); g.beginPath(); g.ellipse(0, -.62, .95, .17, 0, 0, TAU); g.fill(); g.stroke(); g.fillStyle = '#ffd23f'; for (const [x, y, r] of [[-.12, -.95, .15], [.2, -1.25, .11], [.05, -1.62, .08]]) { starPath(g, x, y, r); g.fill(); } },
  antenas(g) { g.lineCap = 'round'; for (const s of [-1, 1]) { g.lineWidth = .07; g.strokeStyle = INK; g.beginPath(); g.moveTo(s * .22, -.66); g.quadraticCurveTo(s * .26, -1.2, s * .56, -1.36); g.stroke(); circle(g, s * .58, -1.4, .3, 'rgba(255,236,120,.35)'); circle(g, s * .58, -1.4, .15, '#ffe45c'); } g.lineWidth = .1; g.strokeStyle = '#ffd23f'; g.beginPath(); g.arc(0, -.05, .78, Math.PI * 1.17, Math.PI * 1.83); g.stroke(); },
};

/** Lienzo con la cámara en espejo, cabezas y manos en píxeles, chispas y final de partida. o.hand / o.step / o.back / o.front dan vida a cada juego. */
export async function mirror(x, what, again, o) {
  const music = await renderLoop(what.id), n = x.players().length, c = x.el('canvas', { id: 'mirror' }), g = c.getContext('2d', { alpha: false }), bits = []; x.$('mirror')?.remove(); x.$('game').prepend(c); let over = 0, ox = 0, oy = 0, vw = 1, vh = 1, on = false;
  const S = { n, g, W: 0, H: 0, bits, lane: p => [p.i / n * S.W, (p.i + 1) / n * S.W], get on() { return on && !over; } };
  const A = S.A = open(x, what, again, { music, name: what.name, wait: o.wait || 'Tu imagen no se guarda ni se envía', hold: 0, tick, person: see, stop() { c.remove(); o.stop?.(); if (x.$('game').dataset.sport === what.id) delete x.$('game').dataset.sport; } }), { ps, say, card, G } = A; G.flat = true; S.ps = ps; G.info = () => ({ S, on: S.on, map: { ox, oy, vw, vh } });
  ps.forEach(p => { p.n = 0; p.H = [{}, {}]; p.it = []; card(p, 0, ''); });
  const px = q => [ox + (1 - q.x) * vw, oy + q.y * vh];
  function see(p, f, t) {
    if (!S.W) size(); const I = f.img, a = px(I[7]), b = px(I[8]), nose = px(I[0]), u = f.scale * vh, w = Math.max(u * .36, Math.hypot(a[0] - b[0], a[1] - b[1]) * 1.02), k = p.head ? .55 : 1, hd = p.head ||= { x: nose[0], y: a[1], w, a: 0 }, side = a[0] < b[0] ? 1 : -1, an = Math.atan2((b[1] - a[1]) * side, Math.abs(b[0] - a[0]) + w * .2);
    hd.x += (((a[0] + b[0]) / 2 + nose[0]) / 2 - hd.x) * k; hd.y += ((a[1] + b[1]) / 2 - hd.y) * k; hd.w += (w - hd.w) * k * .6; hd.a += (clamp(an, -.7, .7) - hd.a) * k; p.u = p.u ? p.u + (u - p.u) * .2 : u; p.w = hd.w; p.mouth = [hd.x - Math.sin(hd.a) * hd.w * .42, hd.y + hd.w * .42]; p.seenAt = t; p.f = f; if (o.limbs) { p.J = {}; for (const i of [11, 12, 13, 14, 15, 16, 23, 24, 25, 26, 27, 28]) p.J[i] = px(I[i]); }
    [15, 16].forEach((i, j) => { const h = p.H[j]; if (f.v[j ? 8 : 7] < .35) { if (t - (h.t ?? -9) > .35) h.at = h.was = null; return; } const q = px(I[i]), e = px(I[i - 2]), at = [q[0] + (q[0] - e[0]) * .3, q[1] + (q[1] - e[1]) * .3]; h.was = h.at && t - h.t < .3 ? h.at : at; h.at = at; h.v = h.t && t > h.t ? Math.hypot(at[0] - h.was[0], at[1] - h.was[1]) / (t - h.t) / p.u : 0; h.t = t; });
    if (S.on && t > 0) o.hand(p, p.H.filter(h => h.at && h.t === t), t, S);
  }
  Object.assign(S, {
    /** Suma puntos con su rótulo. */
    add(p, v, s, k = 'super') { p.pts = Math.max(0, p.pts + v); say(p, v < 0 ? 'miss' : k, `${s} ${v > 0 ? '+' : '−'}${Math.abs(v)}`); card(p, p.pts, p.note || ''); if (v > 0) { p.n++; sfx.hit(p.n % 8, .55); } else sfx.miss(); },
    pop(x, y, col, m = 10, z = 1, up = .4) { for (let i = 0; i < m && bits.length < 420; i++) { const a = rnd(0, TAU), v = rnd(.35, 1) * z; bits.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - up * z, c: Array.isArray(col) ? pick(col) : col, r: rnd(.03, .075) * z, t: 0, T: rnd(.5, .95), G: z }); } },
    /** Sitio al alcance de los brazos de un jugador, dentro de su parte de la pantalla. */
    spot(p, lo = .6, hi = 1.45, m = .5) { const [a, b] = S.lane(p), u = p.u || S.H * .25, w = p.w || S.H * .12, X = p.head?.x ?? (a + b) / 2, Y = (p.head?.y ?? S.H * .35) + u * .45; let q; for (let i = 0; i < 9; i++) { const an = rnd(-.25, Math.PI + .25), d = rnd(lo, hi) * u; q = [clamp(X + Math.cos(an) * d, a + w * m, b - w * m), clamp(Y - Math.sin(an) * d, S.H * .15, S.H * .84)]; if (p.it.every(o => o.off || Math.hypot(o.x - q[0], o.y - q[1]) > w * 1.1)) break; } return q; },
  });
  function size() { const s = Math.min(1, 1280 / innerWidth) * Math.min(1.5, devicePixelRatio || 1), w = Math.round(innerWidth * s), h = Math.round(innerHeight * s); if (c.width !== w || c.height !== h) { c.width = w; c.height = h; } S.W = w; S.H = h; const a = cam.videoWidth ? cam.videoWidth / cam.videoHeight : 16 / 9; if (w / h > a) { vw = w; vh = w / a; } else { vh = h; vw = h * a; } ox = (w - vw) / 2; oy = (h - vh) / 2; }
  function draw(t, dt) {
    const { W, H } = S; if (!o.plain && cam.readyState >= 2 && cam.videoWidth) { g.save(); g.translate(ox + vw, oy); g.scale(-1, 1); g.drawImage(cam, 0, 0, vw, vh); g.restore(); } else { g.fillStyle = '#3a2a66'; g.fillRect(0, 0, W, H); } o.back(t, S, dt);
    if (n > 1 && !o.plain) { g.setLineDash([H * .02, H * .02]); g.lineWidth = 3; g.strokeStyle = 'rgba(255,255,255,.55)'; for (let i = 1; i < n; i++) { g.beginPath(); g.moveTo(W * i / n, 0); g.lineTo(W * i / n, H); g.stroke(); } g.setLineDash([]); }
    for (const p of ps) { if (!o.wear || !p.head || t - p.seenAt > 1) continue; const h = p.head; g.save(); g.translate(h.x, h.y); g.rotate(h.a); g.scale(h.w, h.w); WEAR[o.wear](g); g.restore(); } o.front(t, S, dt);
    for (let i = bits.length - 1; i >= 0; i--) { const b = bits[i]; b.t += dt; if (b.t > b.T) { bits.splice(i, 1); continue; } const q = 1 - dt * 1.8; b.x += b.vx * dt * 2.4; b.y += b.vy * dt * 2.4; b.vx *= q; b.vy = b.vy * q + b.G * dt * 1.1; circle(g, b.x, b.y, b.r * (1 - b.t / b.T * .8), b.c); }
  }
  function tick(t, dt) {
    size(); if (over && t > over) return finish(); if (!on && t > .1) { on = true; A.hint(''); A.big(o.cmd); speak(o.cmd, { now: true }); o.begin?.(t, S); }
    if (S.on) { for (const p of ps) o.step(p, t, dt, S); if (t > o.secs || S.quit) { over = t + 2.6; A.hint(''); A.big(S.quit || '¡Bravo!'); sfx.gold(); clap(1.6); o.end?.(t, S); } } A.bar(clamp(t / o.secs, 0, 1)); draw(t, dt);
  }
  function finish() { ps.forEach(p => { p.score = o.score ? o.score(p) : clamp(p.pts / o.top[p.lv], 0, 1) * 10000; }); A.end({ ...(o.free ? { unit: () => '¡Qué arte!', title: '¡Obra terminada!' } : { rec: p => p.pts, best: v => `${v} puntos`, unit: p => `${p.pts} puntos` }), team: o.team, tip: `${o.team ? o.sum(ps[0]) : ps.map(p => `${n > 1 ? x.nameOf(p) + ': ' : ''}${o.sum(p)}`).join(' ')}${o.plain ? '' : ' Tu imagen no se ha guardado ni enviado.'}` }); }
  return S;
}
export const PRIV = ' Tu imagen solo se usa en este dispositivo para mostrarla: no se guarda, no se graba ni se envía.', mode = (x, id, name, how, start, more) => { const what = { id, mode: id, name, cat: 'espejo', cam: true, how: how + PRIV, ...more }, go = () => start(what, go); return { what, start: go, warm: () => renderLoop(id) }; };
/** De noche: primero oscurece la imagen conservando la figura y luego la tiñe. */
const dusk = (g, W, H, a, b, k) => { g.globalCompositeOperation = 'multiply'; g.fillStyle = '#8f94d2'; g.fillRect(0, 0, W, H); g.globalCompositeOperation = 'source-over'; night(g, W, H, a, b, k); };
export const night = (g, W, H, a, b, k) => { const l = g.createLinearGradient(0, 0, 0, H); l.addColorStop(0, a); l.addColorStop(1, b); g.globalAlpha = k; g.fillStyle = l; g.fillRect(0, 0, W, H); g.globalAlpha = 1; };

// ---------- Pinta el cielo
export function skyMode(x) {
  const FIRE = [['#ffd23f', '#fff3c4', '#ff9a3a'], ['#ff5fa2', '#ffd0e4', '#ffffff'], ['#5fe3ff', '#d6f8ff', '#7d8bff'], ['#8dff7a', '#e6ffd9', '#ffd23f']];
  const run = async (what, again) => {
    let far = [], nextBig = 11; const trails = [];
    const S = await mirror(x, what, again, {
      wear: 'mago', cmd: '¡Pinta el cielo con las manos!', secs: 60, top: { facil: 430, normal: 560, dificil: 700 }, sum: p => `${p.n} ${p.n === 1 ? 'estrella encendida' : 'estrellas encendidas'}.`,
      begin(t, S) { S.ps.forEach(p => { p.next = t; p.run = 0; p.lastAt = -9; }); },
      hand(p, hs, t, S) {
        hs.forEach(h => { const j = p.H.indexOf(h); if (h.was !== h.at) trails.push({ a: h.was, b: h.at, t, c: (t * 55 + j * 150 + p.i * 80) % 360, w: p.w * .2 }); });
        for (const q of p.it) { if (q.off || t < q.t0 + .12) continue; const R = q.s + p.w * .3 * EASY[p.lv], on = hs.filter(h => reach(q.x, q.y, h.was, h.at) < R); if (q.k === 'grande' ? on.length < 2 : !on.length) { q.near = on.length; continue; } q.off = 1; p.run = t - p.lastAt < 1.6 ? p.run + 1 : 1; p.lastAt = t; const v = q.k === 'grande' ? 40 : q.k === 'fugaz' ? 25 : 10, five = p.run % 5 === 0; S.add(p, v + (five ? 10 : 0), five ? `¡${p.run} SEGUIDAS!` : q.k === 'grande' ? '¡FUEGOS ARTIFICIALES!' : q.k === 'fugaz' ? '¡ESTRELLA FUGAZ!' : '¡PUM!', q.k === 'estrella' && !five ? 'super' : 'gold'); const C = pick(FIRE); S.pop(q.x, q.y, C, q.k === 'grande' ? 70 : 26, p.w * (q.k === 'grande' ? 3.2 : 1.9), .15); sfx.pop(); if (q.k === 'grande') clap(.7); }
      },
      step(p, t, dt, S) {
        const sp = SP[p.lv]; if (t > p.next && t < 58.5) { const alive = p.it.filter(q => !q.off).length; if (alive < 4) { const w = p.w || S.H * .12; if (t > nextBig + p.i * .01 && p.big !== nextBig) { p.big = nextBig; const [X, Y] = S.spot(p, .5, 1.1, 1); p.it.push({ k: 'grande', t0: t, T: 7, x: X, y: Y, s: w * .62 }); } else if (Math.random() < .16) { const [a, b] = S.lane(p), d = pick([-1, 1]), y = clamp((p.head?.y ?? S.H * .4) - rnd(.1, .7) * (p.u || 0), S.H * .16, S.H * .6); p.it.push({ k: 'fugaz', t0: t, T: 4.4, x: d > 0 ? a : b, y, vx: d * (b - a) / 4 * sp, vy: S.H * .03, s: w * .3 }); beep(0, 1200, .12, .06); } else { const [X, Y] = S.spot(p); p.it.push({ k: 'estrella', t0: t, T: 5.5 / sp, x: X, y: Y, s: w * .34 }); } } p.next = t + .85 / sp; }
        if (p.i === S.n - 1 && t > nextBig + .9) nextBig += 12; p.it = p.it.filter(q => { if (q.vx) { q.x += q.vx * dt; q.y += q.vy * dt; } return !q.off && t < q.t0 + q.T; });
      },
      end(t, S) { S.ps.forEach(p => { p.it = []; }); for (let i = 0; i < 6; i++) S.pop(rnd(.1, .9) * S.W, rnd(.12, .5) * S.H, pick(FIRE), 45, S.H * .3, .1); },
      back(t, S) { const { g, W, H } = S; dusk(g, W, H, '#0a0b3d', '#4a1a78', .4); if (!far.length) far = Array.from({ length: 70 }, () => [Math.random(), Math.random() * .9, rnd(.6, 2), rnd(0, 6)]); for (const [a, b, r, f] of far) { g.globalAlpha = .35 + .35 * Math.sin(t * 2 + f); circle(g, a * W, b * H, r * H / 700, '#fff'); } g.globalAlpha = 1; },
      front(t, S) {
        const { g } = S; while (trails.length && t - trails[0].t > 1.5) trails.shift(); g.lineCap = 'round'; g.globalCompositeOperation = 'lighter'; for (const q of trails) { const k = 1 - (t - q.t) / 1.5; for (const [w, a, l] of [[2.4, .16, 60], [1, .6, 62], [.35, .9, 88]]) { g.lineWidth = q.w * w * (.25 + .75 * k); g.strokeStyle = `hsla(${q.c},95%,${l}%,${a * k})`; g.beginPath(); g.moveTo(...q.a); g.lineTo(...q.b); g.stroke(); } } g.globalCompositeOperation = 'source-over';
        for (const p of S.ps) { for (const h of p.H) if (h.at) { circle(g, ...h.at, p.w * .2, 'rgba(255,255,255,.35)'); circle(g, ...h.at, p.w * .1, '#fff'); } for (const q of p.it) { const a = Math.min(1, (t - q.t0) * 4, (q.t0 + q.T - t) * 2.5), s = q.s * (.6 + .4 * a) * (1 + .08 * Math.sin(t * 6 + q.x)); g.globalAlpha = Math.max(0, a); if (q.k === 'fugaz') { g.lineWidth = s * .8; g.strokeStyle = 'rgba(255,240,180,.35)'; g.beginPath(); g.moveTo(q.x, q.y); g.lineTo(q.x - Math.sign(q.vx) * s * 5, q.y - s * .7); g.stroke(); } circle(g, q.x, q.y, s * 1.5, 'rgba(255,240,170,.22)'); starPath(g, q.x, q.y, s * 1.12, q.k === 'fugaz' ? t * 4 : Math.sin(t + q.y) * .2); g.fillStyle = q.k === 'grande' ? '#ff9ccd' : '#ffe45c'; g.fill(); g.lineJoin = 'round'; g.lineWidth = s * .12; g.strokeStyle = INK; g.stroke(); if (q.k === 'grande') { label(g, q.near === 1 ? '¡Y la otra!' : '2 manos', q.x, q.y + s * 1.55, s * .62); } g.globalAlpha = 1; } }
      },
    }); return S;
  };
  return mode(x, 'cielo', 'Pinta el cielo', 'Tus manos dejan estelas de colores. Toca las estrellas para que exploten en fuegos artificiales; las grandes, con las dos manos a la vez.', run);
}

// ---------- Globos de colores
export const HUES = [['rojo', 'rojos', '#ec2436'], ['azul', 'azules', '#2464f0'], ['amarillo', 'amarillos', '#ffd91f'], ['verde', 'verdes', '#23a845'], ['morado', 'morados', '#8a35d6'], ['naranja', 'naranjas', '#ff8614'], ['rosa', 'rosas', '#ff82bd']];
/** Colores en juego: pocos y muy distintos en los niveles fáciles. */
export const hues = lv => HUES.slice(0, { facil: 4, normal: 5, dificil: 7 }[lv]);
export function balloonMode(x) {
  const run = async (what, again) => {
    let want = 0, till = 0; const lv0 = x.levels()[0], pool = hues(lv0), turn = lv0 === 'facil' ? 10 : 8;
    const call = (t, S) => { let k; do k = Math.floor(Math.random() * pool.length); while (k === want && till); want = S.want = k; till = t + turn; S.A.big(`¡Los ${pool[k][1]}!`); speak(`¡Explota los ${pool[k][1]}!`, { now: true }); S.freeUntil = t + 1.1; beep(0, 760, .12, .14); };
    return mirror(x, what, again, {
      wear: 'gato', cmd: 'Explota solo el color que diga la voz', secs: 62, top: { facil: 330, normal: 440, dificil: 560 }, sum: p => `${p.ok || 0} ${p.ok === 1 ? 'globo acertado' : 'globos acertados'}${p.bad ? ` y ${p.bad} de otro color` : ''}.`,
      begin(t, S) { S.ps.forEach(p => { p.next = t + .4; p.ok = p.bad = 0; }); till = t + 2.4; want = -1; },
      hand(p, hs, t, S) {
        if (want < 0) return; for (const q of p.it) { if (q.off || q.y > S.H * .97) continue; const R = q.s * 1.02 + p.w * .16 * EASY[p.lv]; if (!hs.some(h => reach(q.x, q.y, h.was, h.at) < R)) continue; const good = q.k === want; if (!good && (t < S.freeUntil || hs.every(h => h.v < .35))) continue; // al cambiar de color, o con la mano quieta, los demás no cuentan como fallo
          q.off = 1; sfx.pop(); S.pop(q.x, q.y, [pool[q.k][2], '#fff'], 16, p.w * 1.3); if (good) { p.ok++; S.add(p, 10, p.ok % 5 ? `¡${pool[q.k][0].toUpperCase()}!` : `¡${p.ok} GLOBOS!`, p.ok % 5 ? 'super' : 'gold'); } else { p.bad++; S.add(p, -5, `ESE ES ${pool[q.k][0].toUpperCase()}`); if (t > (S.saidAt || 0) + 2) { S.saidAt = t; speak(`Ese es ${pool[q.k][0]}`); } } }
      },
      step(p, t, dt, S) {
        if (p.i === 0 && t > till && t < 57) call(t, S); const sp = SP[p.lv], w = p.w || S.H * .12, [a, b] = S.lane(p), u = p.u || S.H * .25;
        if (t > p.next && t < 58) { const good = want >= 0 && (Math.random() < .5 || !p.it.some(q => q.k === want)); let k = good ? want : Math.floor(Math.random() * pool.length); const X = p.head?.x ?? (a + b) / 2, side = p.side = -(p.side || 1), s = w * rnd(.46, .62); p.it.push({ k, t0: t, x: clamp(X + side * rnd(.45, 1.5) * u, a + s, b - s), y: S.H + s * 1.3, vy: -S.H * .21 * sp * rnd(.9, 1.15), s, f: rnd(0, 6) }); p.next = t + .82 / sp; }
        p.it = p.it.filter(q => { q.y += q.vy * dt; q.x = clamp(q.x + Math.sin(t * 1.6 + q.f) * w * .2 * dt, a + q.s, b - q.s); return !q.off && q.y > -q.s * 2; });
      },
      end(t, S) { S.ps.forEach(p => { p.it.forEach(q => S.pop(q.x, q.y, [pool[q.k][2], '#fff'], 14, p.w * 1.2)); p.it = []; }); },
      back(t, S) { const { g, W, H } = S; g.globalAlpha = .12; g.fillStyle = '#fff'; g.fillRect(0, 0, W, H); g.globalAlpha = 1; },
      front(t, S) {
        const { g, W, H } = S; for (const p of S.ps) for (const q of p.it) { g.save(); g.translate(q.x, q.y); g.rotate(Math.sin(t * 1.4 + q.f) * .1); g.scale(q.s, q.s); balloon(g, pool[q.k][2]); g.restore(); } for (const p of S.ps) for (const h of p.H) if (h.at) ring(g, ...h.at, p.w * .22, p.w * .07, COLS[p.i]);
        if (want >= 0 && S.on) { const s = Math.min(H * .055, W * .06), X = S.n % 2 ? s * 2.4 : W / 2, y = H * (W < H ? .165 : .2), left = clamp((till - t) / turn, 0, 1), beat = 1 + .06 * Math.sin(t * 5); g.fillStyle = INK; g.beginPath(); g.roundRect(X - s * 1.9, y - s * 1.55, s * 3.8, s * 4, s * .6); g.fill(); g.fillStyle = pool[want][2]; g.fillRect(X - s * 1.5, y + s * 2.1, s * 3 * left, s * .14); label(g, pool[want][1], X, y + s * 1.55, s * .72); g.save(); g.translate(X, y - s * .3); g.scale(s * .95 * beat, s * .95 * beat); balloon(g, pool[want][2]); g.restore(); }
      },
    });
  };
  return mode(x, 'globos', 'Globos de colores', 'La voz dice un color: explota con las manos solo los globos de ese color. Cambia cada pocos segundos.', run);
}

// ---------- Pompas con la boca
export function bubbleMode(x) {
  const run = async (what, again) => {
    const solo = x.players().length === 1, was = detailOn(); let alive = true, face = false; if (solo) { setDetail(true); loadDetail().then(() => { face = true; if (!alive && !was) setDetail(false); }).catch(e => console.info('Pompas, sin gestos de la cara:', e.message)); }
    const BIG = 1.05, value = k => k < .5 ? 10 : k < .8 ? 20 : 30;
    return mirror(x, what, again, {
      wear: 'buzo', cmd: solo ? 'Abre la boca para hacer pompas' : 'Acerca una mano a la boca para hacer pompas', secs: 62, top: { facil: 330, normal: 450, dificil: 580 }, sum: p => `${p.n} ${p.n === 1 ? 'pompa explotada' : 'pompas explotadas'}.`, stop() { alive = false; if (solo && !was) setDetail(false); },
      begin(t, S) { S.ps.forEach(p => { p.blowAt = -9; p.made = 0; p.wait = t; p.rest = 0; }); },
      hand(p, hs, t, S) {
        if (solo && face) lookCloser(p.f, cam, 'face'); const open = solo && detail.face && performance.now() - detail.seen.F < 700 && detail.face.jaw > (p.puff ? .2 : .32), near = p.H.some(h => h.at && Math.hypot(h.at[0] - p.mouth[0], h.at[1] - p.mouth[1]) < p.w * .8 * EASY[p.lv]); p.gap = p.sawAt ? (p.gap || .1) * .7 + (t - p.sawAt) * .3 : .1; p.sawAt = t; if (open || near) p.blowAt = t;
        for (const q of p.it) { if (q.off || t < q.free + .75) continue; if (!hs.some(h => reach(q.x, q.y, h.was, h.at) < q.s + p.w * .2 * EASY[p.lv] && Math.hypot(h.at[0] - p.mouth[0], h.at[1] - p.mouth[1]) > p.w * .8)) continue; q.off = 1; sfx.pop(); const v = value(q.k); S.add(p, v, v > 20 ? '¡POMPÓN!' : '¡PLOP!', v > 20 ? 'gold' : 'super'); S.pop(q.x, q.y, ['#bff0ff', '#ffd0ef', '#fff'], 10 + v, p.w * (.9 + q.k)); }
      },
      step(p, t, dt, S) {
        const w = p.w || S.H * .12, sp = SP[p.lv], [a, b] = S.lane(p), u = p.u || S.H * .25, blow = t - p.blowAt < Math.max(.25, Math.min(.7, (p.gap || 0) * 1.8)) && p.mouth && t < 60; const go = () => { const q = p.puff; p.puff = null; p.rest = t + .3; q.k = Math.max(.34, q.k); q.s = w * .72 * q.k; const d = p.dir = -(p.dir || 1); p.made++; p.wait = t; q.free = t; q.tx = clamp(p.head.x + d * rnd(.7, 1.45) * u, a + q.s, b - q.s); q.ty = clamp(p.head.y + rnd(-.65, .55) * u, S.H * .16 + q.s, S.H * .8); q.f = rnd(0, 6); p.it.push(q); beep(0, 500 + 500 * (1 - q.k), .1, .07); };
        if (p.puff) { p.puff.k = Math.min(BIG, p.puff.k + dt * .62 * sp); p.puff.s = w * .72 * p.puff.k; p.puff.x = p.mouth[0]; p.puff.y = p.mouth[1] + p.puff.s * .3; if (!blow || p.puff.k >= BIG) go(); } else if (blow && t > p.rest) { if (p.it.length < 6) p.puff = { k: .1, s: 0, x: p.mouth[0], y: p.mouth[1] }; else if (t > (p.full || 0) + 3) { p.full = t; S.A.say(p, 'ok', '¡EXPLÓTALAS!'); } }
        if (t > p.wait + 6 && !p.it.length && !p.puff) { p.wait = t; S.A.say(p, 'ok', solo && face ? '¡ABRE LA BOCA!' : 'ACERCA UNA MANO A LA BOCA'); }
        p.it = p.it.filter(q => { const k = 1 - Math.exp(-dt / .7); q.x += (q.tx - q.x) * k; q.y += (q.ty + Math.sin(t * 1.3 + q.f) * w * .25 - q.y) * k; q.ty -= S.H * .012 * sp * dt; return !q.off && t < q.free + 11; });
      },
      end(t, S) { S.ps.forEach(p => { p.it.forEach(q => S.pop(q.x, q.y, ['#bff0ff', '#ffd0ef', '#fff'], 18, p.w * 1.4)); p.it = []; p.puff = null; }); },
      back(t, S) { night(S.g, S.W, S.H, '#38a8e8', '#e070c0', .3); },
      front(t, S) {
        const { g } = S, film = (x, y, s, f) => { const l = g.createRadialGradient(x - s * .2, y - s * .25, s * .1, x, y, Math.max(1, s)); l.addColorStop(0, 'rgba(255,255,255,.06)'); l.addColorStop(.72, 'rgba(170,230,255,.22)'); l.addColorStop(.88, `hsla(${(t * 40 + f * 60) % 360},90%,80%,.5)`); l.addColorStop(1, 'rgba(255,255,255,.85)'); const j = 1 + .03 * Math.sin(t * 5 + f); g.fillStyle = l; g.beginPath(); g.ellipse(x, y, s * j, s / j, 0, 0, TAU); g.fill(); g.lineWidth = Math.max(3, s * .09); g.strokeStyle = 'rgba(60,90,190,.3)'; g.stroke(); g.lineWidth = Math.max(1.5, s * .04); g.strokeStyle = 'rgba(255,255,255,.95)'; g.stroke(); g.fillStyle = 'rgba(255,255,255,.9)'; g.beginPath(); g.ellipse(x - s * .38, y - s * .42, s * .2, s * .1, -.7, 0, TAU); g.fill(); };
        for (const p of S.ps) { if (!p.head) continue; if (!p.puff && p.it.length < 6 && S.on) ring(g, ...p.mouth, p.w * (.24 + .04 * Math.sin(t * 6)), p.w * .05, 'rgba(255,255,255,.85)'); for (const q of p.it) film(q.x, q.y, q.s, q.f); if (p.puff) film(p.puff.x, p.puff.y, p.puff.s, 0); for (const h of p.H) if (h.at) ring(g, ...h.at, p.w * .2, p.w * .06, COLS[p.i]); }
      },
    });
  };
  return mode(x, 'pompas', 'Pompas con la boca', 'Abre la boca, o acerca una mano a ella, para hacer una pompa. Cuanto más aguantes, más grande sale. Luego explótalas con las manos. Con un jugador, la primera vez descarga unos 12 MB para ver la boca.', run);
}

// ---------- Atrapa luciérnagas
export function fireflyMode(x) {
  const run = async (what, again) => {
    let grass = []; const jar = (p, S) => { const [a, b] = S.lane(p), s = Math.min(S.H * .085, (b - a) * .16); return [S.n > 1 ? b - s * 1.25 : S.W * .84, S.H * (S.W < S.H ? .8 : .83), s]; };
    return mirror(x, what, again, {
      wear: 'antenas', cmd: 'Júntalas entre las dos manos', secs: 62, top: { facil: 260, normal: 340, dificil: 430 }, sum: p => `${p.n} ${p.n === 1 ? 'luciérnaga' : 'luciérnagas'} en el tarro.`,
      begin(t, S) { S.ps.forEach(p => { p.next = t; p.jar = []; p.fly = []; p.tip = t; }); },
      hand(p, hs, t, S) {
        const [A, B] = p.H; p.cup = null; if (!A.at || !B.at) return; const d = Math.hypot(A.at[0] - B.at[0], A.at[1] - B.at[1]), m = [(A.at[0] + B.at[0]) / 2, (A.at[1] + B.at[1]) / 2], K = EASY[p.lv], shut = d < p.w * 1.35 * K; p.cup = { m, d, shut }; if (!shut) return;
        for (const q of p.it) { if (q.off || t < q.t0 + .25 || Math.hypot(q.x - m[0], q.y - m[1]) > p.w * .85 * K) continue; q.off = 1; p.tip = t; S.add(p, q.gold ? 30 : 10, q.gold ? '¡DORADA!' : '¡ATRAPADA!', q.gold ? 'gold' : 'super'); S.pop(q.x, q.y, ['#fff6a8', '#ffe45c'], 12, p.w * .9); p.fly.push({ x: q.x, y: q.y, t, gold: q.gold }); if (p.n % 8 === 0) { S.A.big('¡Cómo brilla el tarro!'); clap(.6); const [jx, jy, js] = jar(p, S); S.pop(jx, jy - js, ['#fff6a8', '#ffd23f', '#b8ff7a'], 34, js * 3); } }
      },
      step(p, t, dt, S) {
        const sp = SP[p.lv], w = p.w || S.H * .12, [a, b] = S.lane(p); if (t > p.next && t < 58 && p.it.length < 4) { const [X, Y] = S.spot(p, .3, 1.05, .8); p.it.push({ t0: t, T: 7.5 / sp, bx: X, by: Y, x: X, y: Y, f: rnd(0, 6), r: w * rnd(.25, .55) * sp, gold: Math.random() < .13 }); p.next = t + 1.35 / sp; }
        if (t > p.tip + 8) { p.tip = t; S.A.say(p, 'ok', 'JUNTA LAS DOS MANOS'); }
        p.it = p.it.filter(q => { const left = q.t0 + q.T - t; q.x = clamp(q.bx + Math.sin(t * 1.1 * sp + q.f) * q.r + Math.sin(t * 2.7 + q.f * 2) * q.r * .3, a + w * .3, b - w * .3); q.y = q.by + Math.cos(t * 1.4 * sp + q.f) * q.r * .7; if (left < .9) q.by -= S.H * .9 * dt; return !q.off && left > 0; });
        p.fly = p.fly.filter(q => { if (t - q.t < .6) return true; if (p.jar.length < 26) p.jar.push({ x: rnd(-.55, .55), y: rnd(-1.2, -.15), f: rnd(0, 6), gold: q.gold }); return false; });
      },
      end(t, S) { S.ps.forEach(p => { p.it = []; const [a, b, s] = jar(p, S); S.pop(a, b - s, ['#fff6a8', '#ffd23f', '#b8ff7a'], 60, s * 4, .8); }); },
      back(t, S) { const { g, W, H } = S; dusk(g, W, H, '#06163a', '#0d3b2c', .44); { const R = H * .06, d = R * .5, cx = R * Math.cos(.8) - d, sy = R * Math.sin(.8), a = Math.atan2(sy, cx); g.save(); g.translate(W * .1, H * .2); g.rotate(-.45); g.fillStyle = '#fff6d6'; g.beginPath(); g.arc(0, 0, R, .8, TAU - .8); g.arc(d, 0, Math.hypot(cx, sy), -a, a, true); g.fill(); g.restore(); } if (!grass.length) grass = Array.from({ length: 90 }, (_, i) => [i / 89, rnd(.04, .11), rnd(-.02, .02), rnd(0, 6)]); g.fillStyle = '#04160f'; g.beginPath(); for (const [a, h, l, f] of grass) { const X = a * W, s = Math.sin(t * 1.2 + f) * W * .004; g.moveTo(X - W * .012, H); g.quadraticCurveTo(X, H - h * H * .5, X + l * W + s, H - h * H); g.quadraticCurveTo(X + W * .006, H - h * H * .4, X + W * .012, H); } g.fill(); },
      front(t, S) {
        const { g } = S, bug = (x, y, s, f, gold) => { const k = .65 + .35 * Math.sin(t * 5 + f), c = gold ? '255,190,60' : '225,255,110'; for (const [r, a] of [[2.7, .13], [1.7, .22], [1, .5]]) circle(g, x, y, s * r * (.85 + .15 * k), `rgba(${c},${a * k})`); circle(g, x, y, s * .45, '#fffbd6'); g.fillStyle = 'rgba(255,255,255,.55)'; for (const v of [-1, 1]) { g.beginPath(); g.ellipse(x + v * s * .4, y - s * .45, s * .42, s * .2, v * (.5 + .4 * Math.sin(t * 40)), 0, TAU); g.fill(); } g.fillStyle = INK; g.beginPath(); g.ellipse(x, y - s * .5, s * .2, s * .26, 0, 0, TAU); g.fill(); };
        for (const p of S.ps) {
          const w = p.w || S.H * .12, [jx, jy, js] = jar(p, S), full = clamp((p.jar?.length || 0) / 26, 0, 1); { const R = js * (1.9 + full * 1.6), l = g.createRadialGradient(jx, jy - js * .7, 0, jx, jy - js * .7, R); l.addColorStop(0, `rgba(230,255,120,${.12 + full * .6})`); l.addColorStop(1, 'rgba(230,255,120,0)'); circle(g, jx, jy - js * .7, R, l); } g.fillStyle = 'rgba(200,235,255,.2)'; g.strokeStyle = 'rgba(255,255,255,.85)'; g.lineWidth = js * .07; g.beginPath(); g.roundRect(jx - js * .8, jy - js * 1.5, js * 1.6, js * 1.75, js * .3); g.fill(); g.stroke(); g.fillStyle = '#c98d58'; g.beginPath(); g.roundRect(jx - js * .62, jy - js * 1.78, js * 1.24, js * .32, js * .08); g.fill(); for (const q of p.jar || []) bug(jx + q.x * js + Math.sin(t * 2 + q.f) * js * .06, jy + q.y * js + Math.cos(t * 1.7 + q.f) * js * .06, js * .1, q.f, q.gold);
          for (const q of p.fly || []) { const k = clamp((t - q.t) / .6, 0, 1), e = k * k; bug(q.x + (jx - q.x) * e, q.y + (jy - js - q.y) * e - Math.sin(k * Math.PI) * S.H * .08, w * .2 * (1 - k * .5), 0, q.gold); } for (const q of p.it) bug(q.x, q.y, w * .24 * Math.min(1, (t - q.t0) * 3), q.f, q.gold);
          for (const h of p.H) if (h.at) ring(g, ...h.at, w * .24, w * .07, p.cup?.shut ? '#fff6a8' : COLS[p.i]); if (p.cup && !p.cup.shut && p.cup.d < w * 4) { g.setLineDash([w * .1, w * .14]); g.lineWidth = w * .04; g.strokeStyle = 'rgba(255,255,255,.5)'; g.beginPath(); g.moveTo(...p.H[0].at); g.lineTo(...p.H[1].at); g.stroke(); g.setLineDash([]); }
        }
      },
    });
  };
  return mode(x, 'luciernagas', 'Atrapa luciérnagas', 'Junta las dos manos alrededor de cada luciérnaga antes de que se vaya volando. Las atrapadas iluminan tu tarro.', run);
}

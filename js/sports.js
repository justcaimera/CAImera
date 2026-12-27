// Deportes en calles paralelas: todos juegan a la vez. Boxeo, Portero, Béisbol y Baloncesto.
import * as T from '../vendor/three.module.js';
import { tex, lam, fill, grain } from './scenes.js';
import { hot } from './gfx.js';
import { venue, mat } from './venues.js';
import { renderLoop, beep, sfx } from './music.js';
import { open, clamp, rnd, pick, COLS, BOX, FLAT, heart, clap, thud, knock, Cue, Orb, Robot } from './arena.js';

const lanes = (n, L) => i => (i - (n - 1) / 2) * L, cam = (n, a) => a[Math.min(n, 4) - 1];
const wood = (c = '#d99a5b', rx = 6, ry = 8) => lam({ map: tex(512, 512, (q, w, h) => { fill(q, w, h, c); for (let i = 0; i < 8; i++) { q.fillStyle = `rgba(${i % 2 ? '255,225,180' : '90,40,10'},${.05 + (i * 7 % 5) * .02})`; q.fillRect(i * 64, 0, 64, h); q.fillStyle = 'rgba(60,25,5,.35)'; q.fillRect(i * 64, 0, 2, h); q.fillRect(i * 64, (i * 197) % 512, 64, 2); } grain(q, w, h, 5000, ['#5a2a0a', '#ffe2b8'], .12, 6); }, rx, ry), roughness: .35 });

/** Boxeo: golpea la diana del robot y esquiva sus golpes. */
export function boxMode(x) {
  const what = { id: 'boxeo', mode: 'boxeo', name: 'Boxeo', cat: 'deportes', how: 'Da puñetazos a la diana. Cuando el robot ataque, inclínate al lado libre o agáchate.' }, SECS = 75, TELE = { facil: 1.35, normal: 1.1, dificil: .85 };
  async function start() {
    const music = await renderLoop('boxeo'), n = x.players().length, L = 2.25, X = lanes(n, L), w = venue('ring', { far: 10.5, C: [0, 1.6, 4.5], y: -.49, shade: 0, cap: 1.5 }, { sun: ['#fff3e2', 2.6, [-2.5, 7, 5]] }), { put } = w, half = n * L / 2 + .5; put(new T.PlaneGeometry(8.4, 2.1), lam({ map: tex(1024, 256, (q, a, b) => { fill(q, a, b, '#a81626'); for (let i = 0; i < 16; i++) { q.fillStyle = i % 2 ? '#c81f2f' : '#97101f'; q.beginPath(); q.moveTo(a / 2, b / 2); q.arc(a / 2, b / 2, a, i * Math.PI / 8, (i + 1) * Math.PI / 8); q.fill(); } q.strokeStyle = '#ffd23f'; q.lineWidth = 10; q.strokeRect(12, 12, a - 24, b - 24); q.fillStyle = '#fff'; q.font = '400 116px "Bowlby One",Impact'; q.textAlign = 'center'; q.textBaseline = 'middle'; q.fillText('Just cAImera', a / 2, b / 2 + 4); }), roughness: .85, fx: { weave: 1.4 } }), 0, 2.2, -4.05);
    put(BOX, lam({ map: tex(512, 512, (q, W, H) => { fill(q, W, H, '#3f7de8'); grain(q, W, H, 7000, ['#1c3f8f', '#a8c8ff'], .15, 3); q.strokeStyle = '#fff'; q.lineWidth = 8; q.strokeRect(20, 20, W - 40, H - 40); q.font = '400 54px "Bowlby One",Impact'; q.textAlign = 'center'; q.fillStyle = 'rgba(255,255,255,.85)'; q.fillText('Just cAImera', W / 2, H * .54); }), roughness: .8, fx: { weave: 1.2 } }), 0, -.24, -.7, { sc: [half * 2, .5, 4.4] });
    for (const s of [-1, 1]) { put(new T.CylinderGeometry(.07, .07, 1.6, 14), lam({ color: s < 0 ? '#e8232f' : '#2f6bff' }), s * half, .75, -2.8); [.5, .9, 1.3].forEach((y, i) => put(BOX, lam({ color: ['#ffffff', '#e8232f', '#2f6bff'][i] }), s * half, y, -.8, { sc: [.05, .05, 4] })); } [.5, .9, 1.3].forEach((y, i) => put(BOX, lam({ color: ['#ffffff', '#e8232f', '#2f6bff'][i] }), 0, y, -2.8, { sc: [half * 2, .05, .05] }));
    const A = open(x, what, start, { world: w, view: { pos: cam(n, [[.75, 2.35, 3.7], [0, 2.6, 4.6], [0, 2.7, 5.6], [0, 2.8, 6.7]]), look: [n === 1 ? .1 : 0, 1.35, -1.2] }, music, name: 'Boxeo: 75 segundos', wait: 'Golpea la diana amarilla. Si el robot se enciende en rojo, ¡esquiva!', hold: 1.4, tick }), { ps, say, card, G } = A; let over = 0;
    const tone = ['#3d8bff', '#19b8a6', '#ff9f2f', '#8a4fe0', '#ff4f45'];
    for (const p of ps) { p.r = new Robot(w.g, tone[p.i], { k: 1.36 }); p.r.g.position.set(X(p.i), 0, -1.55); p.aim = new T.Mesh(new T.TorusGeometry(.17, .035, 10, 40), new T.MeshBasicMaterial({ color: '#ffd23f', depthTest: false, transparent: true })); p.aim.renderOrder = 4; w.g.add(p.aim); p.hp = p.full = 100; p.kos = p.hits = p.dodged = 0; p.life = 5; p.ph = 'wait'; p.shake = p.hurt = p.stun = -9; p.arm = { L: 0, R: 0 }; p.m.on.punch = q => punch(p, q); openUp(p, .4); }
    G.st = ps;
    function openUp(p, t) { p.ph = 'open'; p.s = pick([-1, 1]); p.y = pick([.95, .42]); p.till = t + 2.3; p.n = 0; }
    function attack(p, t) { p.ph = 'tele'; p.kind = pick(['L', 'R', 'C']); p.T = t + TELE[p.lv] * Math.max(.72, 1 - p.kos * .07); beep(0, 300, .12, .12); say(p, 'perfect', p.kind === 'C' ? '¡Agáchate!' : p.kind === 'L' ? 'Esquiva →' : '← Esquiva'); }
    function punch(p, q) {
      if (over || p.stun > q.t || q.t < 0) return; p.arm[q.side > 0 ? 'R' : 'L'] = 1; if (p.ph !== 'open' && p.ph !== 'dizzy') return; const crit = p.ph === 'open' && q.side === p.s, d = p.ph === 'dizzy' ? 9 : crit ? 12 : 7, pt = p.ph === 'dizzy' ? 12 : crit ? 15 : 8;
      p.hp -= d; p.pts += pt; p.hits++; p.n++; p.shake = A.clock.time(); p.push = q.side; thud(crit ? 1 : .7); if (crit) sfx.hit(p.n, .5); say(p, crit ? 'perfect' : 'super', p.ph === 'dizzy' ? '¡OTRO!' : crit ? '¡DIANA!' : '¡BIEN!');
      if (p.hp <= 0) { p.kos++; p.pts += 100; p.ph = 'ko'; p.till = A.clock.time() + 2.4; say(p, 'gold', '¡K. O.!'); sfx.gold(); clap(1.5); x.stage.burst(70); } else if (p.ph === 'open') { p.s = -p.s; p.y = pick([.95, .42]); }
    }
    function tick(t) {
      if (!over && t > SECS) { over = t + 1.8; A.big('¡Campana!'); sfx.gold(); clap(2); } if (over && t > over) return finish(); A.bar(t / SECS);
      for (const p of ps) {
        const r = p.r, S = r.arm, lag = x.lag() + .12;
        if (!over && t > 0) {
          if (p.ph === 'open' && t > p.till) attack(p, t); else if (p.ph === 'dizzy' && t > p.till) openUp(p, t);
          else if (p.ph === 'tele' && t > p.T + lag) { const m = p.m, ok = m.at[p.kind === 'L' ? 'right' : 'left'] > p.T - .5, down = m.duckAt > p.T - .5, good = p.kind === 'C' ? down : ok || down, g = m.at.guard > p.T - .3; if (good) { p.dodged++; p.pts += 10; p.ph = 'dizzy'; p.till = t + 2.1; say(p, 'super', '¡ESQUIVADO!', '¡Aprovecha y pega!'); sfx.hit(4, .7); } else if (g) { p.pts += 4; say(p, 'good', 'Bloqueado'); knock(.8); openUp(p, t); } else { p.life--; p.hurt = t; thud(1); say(p, 'miss', '¡AY!', p.kind === 'C' ? 'Agáchate' : `Inclínate a la ${p.kind === 'L' ? 'derecha' : 'izquierda'}`); if (p.life <= 0) { p.life = 5; p.stun = t + 3; p.pts = Math.max(0, p.pts - 40); say(p, 'miss', '¡Al suelo!', 'Levántate en 3 segundos'); } openUp(p, t + (p.stun > t ? 3 : .3)); } }
          else if (p.ph === 'ko' && t > p.till) { p.full = 100 + p.kos * 25; p.hp = p.full; r.body.color.set(tone[(p.i + p.kos) % 5]); r.g.rotation.x = 0; openUp(p, t); }
        }
        // robot: respira, enseña el golpe, se marea o cae
        const sh = Math.max(0, 1 - (t - p.shake) * 4), b = Math.sin(t * 5 + p.i) * .02; r.top.position.y = .62 + b; r.top.rotation.set(-sh * .3, 0, -sh * .22 * (p.push || 0)); r.head.rotation.z = p.ph === 'dizzy' ? Math.sin(t * 9) * .3 : 0; r.g.rotation.x = p.ph === 'ko' ? -Math.min(1.45, (t - p.till + 2.4) * 3) : 0; r.face(p.ph === 'tele' ? '#ff3020' : p.ph === 'dizzy' ? '#ffd23f' : p.ph === 'ko' ? '#50506a' : '#7df5ff'); const rest = s => [s * .34, .72 + b, .34];
        for (const q of ['L', 'R']) { const s = S[q].s; let g = rest(s); if (p.ph === 'tele') { const u = (p.T - t), hit = u < .12 ? 1 - clamp((u + .12) / .24, 0, 1) : 0, on = p.kind === q || p.kind === 'C'; if (on) g = p.kind === 'C' ? [s * (.7 - .55 * hit), 1.05, .15 + 1.1 * hit] : [s * (.55 - .2 * hit), .85 + .1 * hit, -.25 + 1.45 * hit]; } else if (p.ph === 'dizzy') g = [s * .55, .1 + Math.sin(t * 7 + s) * .06, .15]; else if (p.ph === 'open') g = s === p.s ? [s * .72, .3, .1] : g; r.reach(q, g); }
        p.aim.visible = !over && t > 0 && (p.ph === 'open' || p.ph === 'dizzy'); const k = 1.36, ax = p.ph === 'dizzy' ? 0 : p.s * (p.y > .7 ? .1 : .19), ay = p.ph === 'dizzy' ? .95 : p.y; p.aim.position.set(X(p.i) + ax * k, (.62 + ay) * k, -1.55 + .4 * k); p.aim.scale.setScalar(1 + Math.sin(t * 10) * .12);
        const hurt = t - p.hurt, down = p.stun > t; x.stage.stand(p.i, A.live(p), X(p.i) + clamp(p.m.off * .4, -.5, .5), hurt < .4 ? .1 * Math.sin(hurt * 8) : 0, (down ? .5 : hurt < .4 ? .3 * Math.sin(hurt * 8) : 0) - clamp(p.walk.vfwd * .6, -.5, .35), true);
        card(p, p.pts, `${heart(p.life, 5)}${p.kos ? ` ${p.kos} K. O.` : ''}`);
      }
    }
    function finish() { ps.forEach(p => { p.score = clamp(p.pts / 900 * 10000, 0, 10000); }); A.end({ name: 'Boxeo', rec: p => p.pts, best: v => `${v} puntos`, unit: p => `${p.pts} puntos`, tip: ps.map(p => `${n > 1 ? x.nameOf(p) + ': ' : ''}${p.hits} golpes, ${p.dodged} esquivas y ${p.kos} K. O.`).join(' ') }); }
  }
  return { what, start, warm: () => renderLoop('boxeo') };
}

/** Portero: lleva una mano al círculo antes de que llegue el balón. */
export function keeperMode(x) {
  const what = { id: 'portero', mode: 'portero', name: 'Portero', cat: 'deportes', how: 'Lleva una mano al círculo antes de que llegue el balón. Da un paso si va lejos.' }, SHOTS = 15, LIM = { facil: .36, normal: .28, dificil: .22 }, FL = { facil: 1.5, normal: 1.2, dificil: .95 };
  async function start() {
    const music = await renderLoop('portero'), n = x.players().length, L = n === 1 ? 3.6 : 2.75, X = lanes(n, L), w = venue('futbol', { far: 60, C: [0, 1.8, 6], dim: 1.5, shade: .5, box: [18, 26], cap: 1.7 }, { sun: ['#fff4dc', 2.7, [-4, 8, 5]] }), { put } = w, white = lam({ color: '#ffffff', roughness: .35 }), gw = L - .3;
    const net = new T.MeshBasicMaterial({ transparent: true, opacity: .55, side: T.DoubleSide, depthWrite: false, map: tex(256, 256, (q, a, b) => { q.clearRect(0, 0, a, b); q.strokeStyle = '#fff'; q.lineWidth = 2; for (let i = 0; i <= a; i += 21) { q.beginPath(); q.moveTo(i, 0); q.lineTo(i, b); q.moveTo(0, i); q.lineTo(a, i); q.stroke(); } }) });
    put(new T.PlaneGeometry(n * L + 5, .1), white, 0, .012, -1.7, { rot: FLAT, cast: false });
    const A = open(x, what, start, { music, world: w, view: { pos: cam(n, [[0, 1.75, 4.5], [0, 2, 5.6], [0, 2.2, 7.4], [0, 2.4, 9.2]]), look: [0, 1.15, -3] }, name: 'Portero: 15 lanzamientos', wait: 'Pon una mano en el círculo antes de que llegue el balón', hold: 1, tick }), { ps, say, card, G } = A;
    const bm = lam({ map: tex(256, 128, (q, a, b) => { fill(q, a, b, '#fff'); q.fillStyle = '#20222e'; for (let i = 0; i < 9; i++) { q.beginPath(); q.arc((i % 5) * 56 + (i > 4 ? 44 : 16), i > 4 ? 92 : 36, 13, 0, 7); q.fill(); } }), roughness: .4 });
    for (const p of ps) { const X0 = X(p.i); for (const s of [-1, 1]) put(new T.CylinderGeometry(.05, .05, 2.25, 14), white, X0 + s * gw / 2, 1.12, .55); put(BOX, white, X0, 2.25, .55, { sc: [gw + .1, .1, .1] }); for (const s of [-1, 1]) { const q = put(new T.PlaneGeometry(1.1, 2.2), net, X0 + s * gw / 2, 1.1, 1.05, { cast: false, recv: false }); q.rotation.y = Math.PI / 2; } p.r = new Robot(w.g, COLS[p.i], { k: 1.05, gloves: '#fff' }); p.r.g.position.set(X0 + .35, 0, -10.2); p.ball = new Orb(w.g, .12, bm, 5); p.cue = new Cue(w.g, .2); p.saves = 0; p.run = 0; }
    let k = 0, T0 = 0, tg = null, done = null, over = 0; next(1.6); G.info = () => ({ tg, T0, k });
    /** Destino relativo al cuerpo, para que grandes y pequeños lleguen igual. */
    function next(t) { const u = k / SHOTS; T0 = t + 1.1 + rnd(0, .5); tg = { s: pick([-1, 1]), a: rnd(38, 168), r: rnd(.75, .98), step: Math.random() < .25 + u * .4 ? rnd(.1, .3 + u * .25) : 0, F: 0, gold: k % 5 === 4, h: rnd(.3, 1.1), c: rnd(-.6, .6) }; done = new Map(); for (const p of ps) { p.near = 9; p.T = T0 + FL[p.lv] * (1.12 - .3 * u); } beep(0, 420, .06); }
    const goal = p => { const d = p.av.d, R = (d.upArm + d.foreArm + .06) * tg.r, a = tg.a * Math.PI / 180; return [X(p.i) + tg.s * (d.shoulder + Math.sin(a) * R + tg.step), Math.max(.35, d.thigh + d.shin + (d.ankle || .07) + d.torso - Math.cos(a) * R), .05]; };
    function tick(t) {
      const lag = x.lag() + .1; if (over && t > over) return finish(); A.bar(k / SHOTS);
      for (const p of ps) {
        const off = clamp(p.m.off * .55 + p.m.lean * .25, -.95, .95), up = p.m.air ? Math.max(0, p.m.rise) * .5 : 0; x.stage.stand(p.i, A.live(p), X(p.i) + off, up, 0, true); if (over) { p.cue.set(null); if (t > p.T + 1) p.ball.at(null); }
        const b = goal(p), left = p.T - t, a = [X(p.i), .12, -9.4], st = done.get(p); if (!over && !st && t > p.T - .45 && t < p.T + lag + .05) { for (const s of 'LR') { const h = A.hand(p, s); p.near = Math.min(p.near, Math.hypot(h[0] - b[0], h[1] - b[1])); } if (p.near < LIM[p.lv] && t > p.T - .06) res(p, true, t, b); }
        if (!over && !done.get(p) && t > p.T + lag + .05) res(p, false, t, b); const q = done.get(p); const kick = t - T0; p.r.legR.rotation.x = kick > -.5 && kick < .35 ? (kick < 0 ? .9 * (kick + .5) * 2 : -1.1 * (1 - kick / .35)) : 0; p.r.g.position.z = -10.2 + (kick > -.5 && kick < .5 ? .35 : 0);
        p.cue.set(!over && !q ? b : null, left, .22, 1, 1.3); p.ball.m.material.color?.set(tg.gold ? '#ffe27d' : '#ffffff');
        if (t < T0) p.ball.at(a); else if (q?.ok) { const v = t - q.t; p.ball.at(v < 1.2 ? [q.at[0] + q.dx * v, Math.max(.12, q.at[1] + 3 * v - 5 * v * v), q.at[2] - 4.5 * v] : null, .2); } else { const u = (t - T0) / (p.T - T0); if (u <= 1) p.ball.at([a[0] + (b[0] - a[0]) * u + tg.c * Math.sin(Math.PI * u), a[1] + (b[1] - a[1]) * u + tg.h * 4 * u * (1 - u) * .5, a[2] + (b[2] - a[2]) * u], .25); else { const v = t - p.T; p.ball.at(v < .9 ? [b[0], Math.max(.12, b[1] - 4 * v * v), Math.min(1.35, b[2] + v * 5)] : null, .1); } }
      }
      if (!over && done.size === ps.length) { const T9 = Math.max(...[...done.values()].map(q => q.t)); if (t > T9 + .8) { if (++k >= SHOTS) { over = t + 1.2; A.big('¡Final!'); clap(2); } else next(t); } }
    }
    function res(p, ok, t, b) { done.set(p, { ok, t, at: b, dx: tg.s * rnd(1, 3) }); if (ok) { p.saves++; p.run++; p.pts += tg.gold ? 2 : 1; thud(.6); sfx.hit(p.run, .7); say(p, tg.gold ? 'gold' : p.near < LIM[p.lv] * .45 ? 'perfect' : 'super', tg.gold ? '¡PARADÓN DE ORO!' : p.near < LIM[p.lv] * .45 ? '¡PARADÓN!' : '¡PARADA!'); if (p.run === 5) clap(1); } else { p.run = 0; sfx.miss(); say(p, 'miss', '¡GOL!', p.near > 8 ? 'Ponte donde te vea la cámara' : tg.step ? `Da un paso a la ${tg.s > 0 ? 'derecha' : 'izquierda'}` : tg.a > 100 ? 'La mano más arriba' : 'La mano más abajo'); } card(p, p.pts, `${p.saves} de ${k + 1}`); }
    ps.forEach(p => card(p, 0, `${SHOTS} tiros`));
    function finish() { const max = SHOTS + 3; ps.forEach(p => { p.score = p.pts / max * 10000; }); A.end({ name: 'Portero', rec: p => p.pts, best: v => `${v} puntos`, unit: p => `${p.saves} ${p.saves === 1 ? 'parada' : 'paradas'}`, tip: n === 1 ? `Has parado ${ps[0].saves} de ${SHOTS}. Los balones dorados valen doble.` : 'Los balones dorados valen doble.' }); }
  }
  return { what, start, warm: () => renderLoop('portero') };
}

/** Béisbol: batea cuando el círculo se cierre sobre la pelota. */
export function baseballMode(x) {
  const what = { id: 'beisbol', mode: 'beisbol', name: 'Béisbol', cat: 'deportes', how: 'Mueve los brazos como si batearas cuando el círculo se cierre sobre la pelota.' }, N = 12, WIN = { facil: .36, normal: .27, dificil: .2 }, FL = { facil: 1.7, normal: 1.4, dificil: 1.1 };
  async function start() {
    const music = await renderLoop('beisbol'), n = x.players().length, L = 2.5, X = lanes(n, L), w = venue('grada', { far: 62, C: [0, 1.9, 6], shade: .45, box: [18, 24] }, { sun: ['#fff0d2', 2.7, [-5, 8, 5]], look: { bloom: .16 } }), { put } = w, dirt = mat('arcilla', [3, 3], { color: '#f0b088', roughness: .95 }, true);
    put(new T.CircleGeometry(n * L / 2 + 2, 48), dirt, 0, .01, -.3, { rot: FLAT, cast: false }); for (const s of [-1, 1]) put(BOX, lam({ color: '#c9c9c4' }), s * 9.6, .012, -9, { sc: [.08, .01, 26], rot: [0, -s * .75, 0], cast: false });
    const A = open(x, what, start, { music, world: w, view: { pos: cam(n, [[0, 2.3, 4.6], [0, 2.6, 5.6], [0, 2.9, 7.1], [0, 3.1, 8.8]]), look: [0, 1.5, -5] }, name: 'Béisbol: 12 lanzamientos', wait: 'Batea cuando el círculo se cierre sobre la pelota', hold: 1, tick }), { ps, say, card, G } = A;
    const bat = c => { const q = new T.Group(), pts = [[0, 0], [.03, 0], [.02, .03], [.016, .3], [.035, .55], [.045, .8], [.03, .9], [0, .91]].map(v => new T.Vector2(...v)), m = new T.Mesh(new T.LatheGeometry(pts, 18), lam({ color: c, roughness: .4 })); m.castShadow = true; q.add(m); w.g.add(q); return q; }, bm = lam({ color: '#ffffff', roughness: .5 });
    for (const p of ps) { put(new T.CircleGeometry(.7, 30), dirt, X(p.i) + .3, .012, -9, { rot: FLAT, cast: false }); put(BOX, lam({ color: '#ffffff' }), X(p.i) + .32, .02, -.2, { sc: [.4, .03, .4] }); p.r = new Robot(w.g, COLS[p.i], { gloves: '#7a3f1c' }); p.r.g.position.set(X(p.i) + .3, 0, -9.2); p.bat = bat(['#e0a45c', '#3fb8ff', '#ff6fae', '#8be04a'][p.i]); p.ball = new Orb(w.g, .085, bm, 7); p.cue = new Cue(w.g, .2); p.hr = p.hits = p.far = 0; p.m.on.punch = q => swing(p, q); }
    let k = 0, T0 = 0, kind = 0, over = 0; G.cueAt = i => ps[i].hit || t0() < T0 ? null : ps[i].T; const t0 = () => A.clock.time(); next(1.4);
    function next(t) { T0 = t + 1.2 + rnd(0, .6); kind = k < 2 ? 0 : pick([0, 0, 1, 2]); for (const p of ps) { p.T = T0 + FL[p.lv] * (kind === 1 ? 1.35 : kind === 2 ? .82 : 1) * (1 - .12 * k / N); p.hit = null; p.done = 0; } }
    const spot = p => [X(p.i) + .32, .98 * (p.ch.kid ? .82 : 1), -.25];
    function swing(p, q) {
      const now = t0(); if (over || p.hit || p.done || q.t < T0) return; const err = q.t - p.T, W = WIN[p.lv]; if (Math.abs(err) > W) { if (err > -.7) { p.done = Math.max(now, p.T); p.miss = 1; say(p, 'miss', err < 0 ? 'Pronto' : 'Tarde', 'Espera a que se cierre el círculo'); } return; }
      const u = err / W, a = Math.abs(u), foul = a > .88, v = clamp(q.v / 4.5, .85, 1.12), d = foul ? rnd(15, 40) : clamp((a < .3 ? rnd(104, 138) : 104 - 78 * (a - .3) / .7 + rnd(-6, 6)) * v, 12, 150); p.hit = { t: now, d, ang: (foul ? Math.sign(u) * 62 : u * 38) * Math.PI / 180, F: .9 + d / 75, foul, at: spot(p) }; p.done = now; knock(1.2); if (d > 60) thud(.7);
      const pt = foul ? 0 : d >= 100 ? 4 : d >= 60 ? 2 : 1; p.pts += pt; if (pt) p.hits++; p.far = foul ? p.far : Math.max(p.far, d); if (pt === 4) { p.hr++; sfx.gold(); clap(1.4); x.stage.burst(60); } else if (pt) sfx.hit(pt, .7); say(p, pt === 4 ? 'gold' : pt === 2 ? 'perfect' : pt ? 'super' : 'ok', pt === 4 ? '¡JONRÓN!' : pt === 2 ? '¡PELOTAZO!' : pt ? '¡GOLPE!' : 'Fuera', foul ? 'Un poco más a tiempo' : `${Math.round(d)} metros`);
    }
    function tick(t) {
      if (over && t > over) return finish(); A.bar(k / N); const lag = x.lag() + .12;
      for (const p of ps) {
        const pose = A.live(p); x.stage.stand(p.i, pose, X(p.i) - .3, 0, 0, true); const o = p.av.joints, m = A.grip(p), dir = new T.Vector3((o.haR[0] - o.elR[0]) * 2.4 + .12, Math.max(-.1, o.haR[1] - o.elR[1]) + .32, -.2).normalize(); p.bat.position.set(m[0], m[1], m[2]); p.bat.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), dir);
        if (!over && !p.done && t > p.T + WIN[p.lv] + lag) { p.done = t; sfx.miss(); say(p, 'miss', 'Se te ha pasado'); }
        const u = (t - T0) / (p.T - T0), b = spot(p), a = [X(p.i) + .52, 1.5, -8.8], wind = t - T0; p.r.reach('R', wind > -.6 && wind < 0 ? [.5, 1.15, -.35] : wind >= 0 && wind < .3 ? [.3, .5, .7] : [.32, .6, .3]); const h = p.hit;
        if (h) { const q = Math.min(1.12, (t - h.t) / h.F), D = h.d * .29; p.ball.at(q < 1.12 ? [h.at[0] + Math.sin(h.ang) * D * q, Math.max(.09, h.at[1] * (1 - q) + 4 * (1.1 + h.d * .055) * q * (1 - q)), h.at[2] - Math.cos(h.ang) * D * q] : null); } else if (t < T0) p.ball.at(null); else p.ball.at(u < 1.25 ? [a[0] + (b[0] - a[0]) * u + (kind === 2 ? .35 * Math.sin(Math.PI * u) : 0), a[1] + (b[1] - a[1]) * u + (kind === 1 ? 1.2 : .35) * 4 * u * (1 - u) * .5, a[2] + (b[2] - a[2]) * u] : null);
        p.cue.set(!over && !p.done && t > T0 ? b : null, p.T - t, WIN[p.lv]);
        card(p, p.pts, `${p.hr} ${p.hr === 1 ? 'jonrón' : 'jonrones'}`);
      }
      if (!over && ps.every(p => p.done && t > p.done + (p.hit ? Math.min(2.4, p.hit.F) : .6))) { if (++k >= N) { over = t + 1.2; A.big('¡Final!'); clap(2); } else next(t); }
    }
    function finish() { ps.forEach(p => { p.score = clamp(p.pts / (N * 4 * .72), 0, 1) * 10000; }); A.end({ name: 'Béisbol', rec: p => Math.round(p.far), best: v => `golpe de ${v} metros`, unit: p => `${p.pts} puntos`, tip: ps.map(p => `${n > 1 ? x.nameOf(p) + ': ' : ''}${p.hits} golpes, ${p.hr} ${p.hr === 1 ? 'jonrón' : 'jonrones'}, el más largo de ${Math.round(p.far)} m.`).join(' ') }); }
  }
  return { what, start, warm: () => renderLoop('beisbol') };
}

/** Baloncesto: tira con las manos por encima de la cabeza cuando el círculo se cierre sobre el aro. */
export function basketMode(x) {
  const what = { id: 'basket', mode: 'basket', name: 'Baloncesto', cat: 'deportes', how: 'Baja las manos y súbelas por encima de la cabeza cuando el círculo se cierre sobre el aro.' }, SECS = 60, CY = { facil: 2.3, normal: 2, dificil: 1.7 }, WIN = { facil: .36, normal: .27, dificil: .2 };
  async function start() {
    const music = await renderLoop('basket'), n = x.players().length, L = 2.5, X = lanes(n, L), w = venue('cancha', { far: 24, C: [0, 1.7, 5.5], dim: 1.15, shade: .5 }, { sun: ['#ffe9c8', 2.5, [-4, 7, 5]] }), { put } = w, red = lam({ color: '#ff5a1f', emissive: '#7a1c00' }), white = lam({ color: '#ffffff' }), pole = lam({ color: '#2a2f55', roughness: .4 });
    const board = lam({ map: tex(256, 160, (q, a, b) => { fill(q, a, b, '#f7f9ff'); q.lineWidth = 9; q.strokeStyle = '#e8232f'; q.strokeRect(6, 6, a - 12, b - 12); q.strokeRect(86, 66, 84, 62); }), roughness: .3 }), netM = new T.MeshBasicMaterial({ transparent: true, side: T.DoubleSide, depthWrite: false, map: tex(256, 128, (q, a, b) => { q.clearRect(0, 0, a, b); q.strokeStyle = '#fff'; q.lineWidth = 5; for (let i = -4; i < 16; i++) { q.beginPath(); q.moveTo(i * 21, 0); q.lineTo(i * 21 + 64, b); q.moveTo(i * 21, 0); q.lineTo(i * 21 - 64, b); q.stroke(); } }) });
    const A = open(x, what, start, { world: w, view: { pos: cam(n, [[0, 2.1, 4.7], [0, 2.4, 5.7], [0, 2.6, 7.2], [0, 2.8, 8.9]]), look: [0, 1.75, -3] }, music, name: 'Baloncesto: 60 segundos', wait: 'Tira cuando el círculo se cierre sobre el aro', hold: 1.4, tick }), { ps, say, card, G } = A, HY = 2.72, HZ = -3.7;
    const bm = lam({ map: tex(256, 128, (q, a, b) => { fill(q, a, b, '#e8762c'); grain(q, a, b, 2500, ['#8f3a0c', '#ffb27a'], .25, 2); q.strokeStyle = '#2b1206'; q.lineWidth = 4; for (const v of [0, 64, 128, 192]) { q.beginPath(); q.moveTo(v, 0); q.lineTo(v, b); q.stroke(); } q.beginPath(); q.moveTo(0, 64); q.lineTo(a, 64); q.stroke(); }), roughness: .7 });
    for (const p of ps) { p.hoop = new T.Group(); w.g.add(p.hoop); put(BOX, board, 0, HY + .33, -.42, { sc: [1.25, .8, .05], to: p.hoop }); const rim = put(new T.TorusGeometry(.24, .022, 10, 40), red, 0, HY, 0, { to: p.hoop }); rim.rotation.x = Math.PI / 2; put(new T.CylinderGeometry(.24, .16, .36, 26, 1, true), netM, 0, HY - .18, 0, { cast: false, recv: false, to: p.hoop }); put(new T.CylinderGeometry(.07, .09, HY + .2, 12), pole, 0, (HY + .2) / 2, -.75, { to: p.hoop }); put(new T.PlaneGeometry(L - .5, .08), white, X(p.i), .012, -.55, { rot: FLAT, cast: false }); p.cue = new Cue(w.g, .3); p.balls = [new Orb(w.g, .13, bm, 0), new Orb(w.g, .13, bm, 0)]; p.shots = []; p.tries = p.in = p.run = p.top = 0; p.free = 0; p.m.liftAt = .16; p.m.on.lift = q => shoot(p, q); }
    let over = 0; const T1 = (p, t) => { const C = CY[p.lv], h = C * .72; return Math.round((t - h) / C) * C + h; }; G.cueAt = (i, t) => T1(ps[i], t); const hx = (p, t) => X(p.i) + (t > 25 ? Math.sin((t - 25) * .8) * Math.min(.45, (t - 25) * .05) : 0);
    function shoot(p, q) {
      const t = A.clock.time(); if (over || q.t < 0 || t > SECS || t < p.free) return; const err = q.t - T1(p, q.t), W = WIN[p.lv], a = Math.abs(err) / W, ok = a < 1, clean = a < .4, hot2 = t > SECS - 15; p.free = t + .75; p.tries++; const h = A.hand(p, 'R'), g = A.hand(p, 'L'); p.shots.unshift({ t, a: h.map((v, i) => (v + g[i]) / 2 + (i === 1 ? .1 : 0)), ok, clean, err: Math.sign(err) || 1, F: .8 }); p.shots.length = Math.min(2, p.shots.length);
      const pt = ok ? (clean ? 3 : 2) * (hot2 ? 2 : 1) : 0; p.pend = { t: t + .8, pt, ok, clean, late: err > 0 };
    }
    function tick(t) {
      if (!over && t > SECS + .8) { over = t + 1.8; A.big('¡Final!'); clap(2); } if (over && t > over) return finish(); A.bar(t / SECS); if (t > SECS - 15 && !G.hot) { G.hot = 1; A.big('¡Canastas dobles!'); sfx.gold(); }
      for (const p of ps) {
        const H = hx(p, Math.min(t, SECS)); p.hoop.position.set(H, 0, HZ); x.stage.stand(p.i, A.live(p), X(p.i) + clamp(p.walk.vx, -.4, .4), p.m.air ? Math.max(0, p.m.rise) * .5 : 0, -clamp(p.walk.vfwd, -.6, .6), true); const near = T1(p, t + .2);
        p.cue.set(!over && t > 0 && t < SECS ? [H, HY, HZ] : null, near - t, WIN[p.lv], 1, CY[p.lv] * .6);
        if (p.pend && t > p.pend.t) { const q = p.pend; p.pend = null; if (q.ok) { p.pts += q.pt; p.in++; p.run++; p.top = Math.max(p.top, p.run); sfx.hit(p.run, .8); say(p, q.clean ? 'perfect' : 'super', q.clean ? '¡LIMPIA!' : '¡DENTRO!', p.run > 2 ? `${p.run} seguidas` : ''); if (p.run % 5 === 0) clap(1); } else { p.run = 0; knock(.7); say(p, 'miss', 'Aro', q.late ? 'Un poco antes' : 'Un poco después'); } }
        p.balls.forEach((b, i) => { const s = p.shots[i]; if (!s) { if (i === 0) hold(p, b, t); else b.at(null); return; } const u = (t - s.t) / s.F; if (i === 0 && u > 1.7) { hold(p, b, t); return; } const e = s.ok ? [H, HY + .02, HZ] : [H + s.err * .26, HY + .06, HZ + (s.err < 0 ? .22 : -.2)]; if (u < 1) b.at([s.a[0] + (e[0] - s.a[0]) * u, s.a[1] + (e[1] - s.a[1]) * u + 4 * .95 * u * (1 - u), s.a[2] + (e[2] - s.a[2]) * u], .2); else { const v = (u - 1) * s.F; b.at(v < 1 ? [e[0] + (s.ok ? 0 : s.err * 1.6 * v), Math.max(.13, e[1] + (s.ok ? -1 * v : 1.5 * v) - 4.9 * v * v), e[2] + (s.ok ? .1 * v : .9 * v)] : null, .1); } });
        card(p, p.pts, p.run > 1 ? `${p.run} seguidas` : `${p.in} de ${p.tries}`);
      }
    }
    const hold = (p, b, t) => { if (t < p.free - .3) return b.at(null); const h = A.hand(p, 'R'), g = A.hand(p, 'L'); b.at(h.map((v, i) => (v + g[i]) / 2 + (i === 2 ? -.08 : 0))); };
    function finish() { ps.forEach(p => { p.score = clamp(p.pts / 62, 0, 1) * 10000; }); A.end({ name: 'Baloncesto', rec: p => p.pts, best: v => `${v} puntos`, unit: p => `${p.pts} puntos`, tip: ps.map(p => `${n > 1 ? x.nameOf(p) + ': ' : ''}${p.in} canastas de ${p.tries} tiros, ${p.top} seguidas.`).join(' ') }); }
  }
  return { what, start, warm: () => renderLoop('basket') };
}
export { wood, lanes, cam };

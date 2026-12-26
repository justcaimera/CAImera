// El suelo es lava y Relevos locos.
import * as T from '../vendor/three.module.js';
import { kit, tex, lam, flat, fill, grain, grad } from './scenes.js';
import { GFX, hot } from './gfx.js';
import { poseFromAngles } from './body.js';
import { fitPose, LEVELS } from './choreo.js';
import { renderLoop, beep, sfx } from './music.js';
import { say as speak } from './voice.js';
import { icon } from './walls.js';
import { spot } from './reflex.js';
import { Limbs, HANDS, FEET, lanes, by } from './swat.js';
import { open, clamp, rnd, pick, BOX, BALL, FLAT, COLS, clap, thud, heart } from './arena.js';

// ---------- El suelo es lava
const ROUNDS = 26, LIFE = { facil: 5, normal: 4, dificil: 3 }, KEY = { L: ['← Izquierda', 'Izquierda'], C: ['Centro', 'Al centro'], R: ['Derecha →', 'Derecha'], J: ['¡Salta!', '¡Salta!'] };
/** Rondas: { t: aviso, T: sube la lava, k: L | C | R | J }. */
export function eruptions(lv) { const [a, b] = { facil: [3.1, 2.1], normal: [2.6, 1.55], dificil: [2.2, 1.2] }[lv], o = []; let t = 1, l = 'C'; for (let i = 0; i < ROUNDS; i++) { const d = a + (b - a) * Math.min(1, i / 18); let k; if (i > 3 && i % 5 === 4) k = 'J'; else { do k = pick(['L', 'C', 'R']); while (k === l); l = k; } o.push({ t, T: t + d, k }); t += d + 1.05; } return o; }
function volcano(n, L) {
  const { g, put } = kit(), W = Math.max(30, n * L + 20), lt = tex(512, 512, (q, w, h) => { fill(q, w, h, '#ff6a12'); for (let i = 0; i < 90; i++) { q.globalAlpha = .55; q.fillStyle = pick(['#ffd23f', '#ff9a1f', '#c92a08', '#7d1505']); q.beginPath(); q.ellipse(Math.random() * w, Math.random() * h, 18 + Math.random() * 60, 8 + Math.random() * 24, Math.random() * 3, 0, 7); q.fill(); } q.globalAlpha = 1; grain(q, w, h, 700, ['#fff0a0', '#5a0f04'], .5, 6); }, W / 6, 6), lava = flat({ map: lt, color: hot('#ffffff', GFX.real ? 1.25 : 1) }), sea = put(new T.PlaneGeometry(W, 34), lava, 0, -.32, -8, { cast: false, recv: false, rot: FLAT });
  put(new T.PlaneGeometry(150, 60), flat({ map: grad([0, '#2a0f3a'], [.5, '#8a2a4a'], [.75, '#ff7a3a'], [1, '#ffb04a']) }), 0, 12, -34, { cast: false, recv: false }); const rock = lam({ color: '#4a3038', roughness: .95, fx: { rock: 1.5 } }), hotM = flat({ color: hot('#ff8a1f', 2) }); for (const [a, z, s] of [[-14, -26, 9], [13, -28, 11], [0, -31, 7]]) { put(new T.CylinderGeometry(s * .22, s, s * 1.2, 14), rock, a, s * .45, z, { cast: false }); put(new T.CylinderGeometry(s * .2, s * .2, .2, 14), hotM, a, s * 1.05, z, { cast: false }); } for (let i = 0; i < 14; i++) put(BALL, rock, (i - 6.5) * 2.9, -.2, -6 - (i * 5 % 7), { sc: [1.1, .5 + (i % 3) * .5, .9] });
  return { g, put, lt, sea, fog: ['#a03a3a', 30, 80], sun: ['#ffd9a8', 3, [-3, 7, 6]], amb: ['#ffd9c2', '#ff6a2a', GFX.real ? 2.6 : 1.9], look: { fogC: '#ff9a5a', fogK: [.003, .3, 14], sunAt: [-13, 10, -40], shafts: 0, exposure: .9 } };
}
/** Casilla que pisa cada uno: un paso al lado de verdad, o inclinarse mucho si no hay sitio. */
export const cell = (p, lv) => { const e = lv === 'facil' ? .85 : 1, a = p.walk.x / (.3 * e), b = p.m.lean / (.34 * e), v = Math.abs(a) > Math.abs(b) ? a : b; return v < -1 ? 'L' : v > 1 ? 'R' : 'C'; };
export function lavaMode(x) {
  const what = { id: 'lava', mode: 'lava', name: 'El suelo es lava', cat: 'accion' }, SIDE = { L: -1, C: 0, R: 1 };
  async function start() {
    const music = await renderLoop('lava'), n = x.players().length, D = by(n, [.86, .72, .62, .56]), L = D * 3 + .55, X = lanes(n, L), list = eruptions(x.levels()[0]), w = volcano(n, L), LAG = () => x.lag() + .1; let k = 0, over = 0, doneAt = 0;
    const A = open(x, what, start, { world: w, view: { pos: by(n, [[0, 2.5, 4], [0, 2.8, 5.4], [0, 3.2, 7.2], [0, 3.6, 9]]), look: [0, .75, -1.6] }, music, name: 'El suelo es lava', wait: 'Pasa a la piedra que brille antes de que suba la lava', hold: 1, tick }), { ps, say, card, G } = A; G.info = () => ({ list, k });
    const geo = new T.CylinderGeometry(D * .47, D * .42, .34, 9), arrow = c => tex(128, 128, (q, a, b) => { fill(q, a, b, '#8b7a80'); grain(q, a, b, 900, ['#5a4a50', '#c9b8bd'], .4, 5); void c; });
    ps.forEach((p, i) => { p.life = LIFE[p.lv]; p.max = p.life; p.ok = 0; p.sx = 0; p.hurt = -9; p.out = 0; p.tiles = {}; const st = arrow(); for (const q of 'LCR') { const m = lam({ map: st, color: '#ffffff', emissive: COLS[i], emissiveIntensity: 0, roughness: .8 }), t = new T.Mesh(geo, m); t.position.set(X(i) + SIDE[q] * D, -.17, 0); t.castShadow = t.receiveShadow = true; w.g.add(t); p.tiles[q] = t; } card(p, 0, heart(p.life, p.max)); });
    const wave = new T.Mesh(new T.CylinderGeometry(.2, .2, n * L + 4, 14).rotateZ(Math.PI / 2), flat({ color: hot('#ffb52e', 2) })); wave.visible = false; w.g.add(wave);
    function judge(o, t) { for (const p of ps) { if (p.out) continue; const good = o.k === 'J' ? p.m.jumpAt > o.T - .75 : p.at === o.k; if (good) { p.ok++; p.pts = p.ok; sfx.hit(Math.min(7, p.ok % 8), .6); say(p, 'super', o.k === 'J' ? '¡SALTADO!' : '¡A SALVO!'); } else { p.life--; p.hurt = t; thud(1.1); sfx.miss(); say(p, 'miss', '¡QUEMA!', o.k === 'J' ? 'Había que saltar' : `La buena era: ${KEY[o.k][1].toLowerCase()}`); if (p.life <= 0) { p.out = t; say(p, 'miss', '¡A LA BARRERA!', n > 1 ? 'Anima a los demás' : ''); } } card(p, p.ok, p.out ? 'Eliminado' : heart(p.life, p.max)); } }
    function tick(t, dt) {
      if (over && t > over) return finish(); w.lt.offset.set(t * .012, t * .02); const o = list[k]; if (o && !over && t > o.t && !o.told) { o.told = true; const [a, b] = KEY[o.k]; A.big(a); speak(b, { now: true }); beep(0, { L: 340, C: 440, R: 540, J: 700 }[o.k], .1, .14); }
      const T0 = o ? o.T : 1e9; if (o && !over) for (const p of ps) p.at = cell(p, p.lv); if (o && !over && t > T0 + LAG()) { judge(o, t); k++; doneAt = t; if (k >= list.length || ps.every(p => p.out)) { over = t + 2.2; const alive = ps.some(p => !p.out); A.big(alive ? '¡Habéis sobrevivido!'.replace(n > 1 ? '~' : 'Habéis', 'Has') : '¡Fin!'); if (alive) { clap(2); sfx.prize(); x.stage.burst(90); } } }
      const cur = o && t > o.t ? o : null, rise = cur && cur.k !== 'J' ? clamp((t - cur.t) / (cur.T - cur.t), 0, 1) : 0, back = clamp((t - doneAt) / .5, 0, 1), was = list[k - 1]; A.bar(k / ROUNDS);
      for (const p of ps) for (const q in p.tiles) { const m = p.tiles[q], good = cur && cur.k === q, bad = cur && cur.k !== 'J' && !good; let y = -.17; if (bad) y = -.17 - Math.max(0, rise - .82) * 2.6 + (rise > .35 ? Math.sin(t * 34 + SIDE[q]) * .012 * rise : 0); else if (was && !cur && was.k !== 'J' && was.k !== q) y = -.17 - .47 * (1 - back); if (p.out) y = -.75; m.position.y += (y - m.position.y) * Math.min(1, dt * 16); m.material.emissiveIntensity = good ? .55 + .35 * Math.sin(t * 9) : 0; m.material.color.set(bad ? '#d08a78' : '#ffffff'); }
      const u = cur?.k === 'J' ? (t - cur.T) / .55 : 9; wave.visible = u > -2.4 && u < 1.6; if (wave.visible) wave.position.set(0, .05, u * 2.6);
      for (const p of ps) { const to = SIDE[p.at || 'C'] * D, free = clamp(p.walk.vx * D / .5, -D, D); p.sx += ((p.out ? 0 : to * .75 + free * .25) - p.sx) * (1 - Math.exp(-dt / .09)); const h = t - p.hurt, hop = h < .7 ? Math.sin(h / .7 * Math.PI) * .7 : 0; x.stage.stand(p.i, A.live(p), X(p.i) + p.sx, p.out ? .25 + Math.sin(t * 2) * .05 : p.m.air ? Math.max(0, p.m.rise) * .6 : hop, p.out ? -2.6 : 0, false); }
    }
    function finish() { ps.forEach(p => { p.score = p.ok / ROUNDS * 9000 + (p.out ? 0 : 1000 * p.life / p.max); }); A.end({ rec: p => p.ok, best: v => `${v} rondas`, unit: p => `${p.ok} rondas`, tip: ps.map(p => `${n > 1 ? x.nameOf(p) + ': ' : ''}${p.ok} de ${ROUNDS} rondas a salvo.`).join(' ') }); }
  }
  return { what, start, warm: () => renderLoop('lava') };
}

// ---------- Relevos locos
const P = poseFromAngles, U = [8, 4], pair = (a, l = U, o) => ({ aR: a, aL: a, lR: l, lL: l, ...o }), SQ = [16, 6, 1.7, -.7], ref = k => ({ k, p: P(k) });
/** Pruebas de cinco segundos. how: se cumple al hacer el gesto; hold: hay que aguantar hasta el final. */
export const MICRO = [
  { id: 'jump', cmd: '¡Salta!', pic: pair([150, 165], [24, 4]), ok: (p, t, s) => p.m.jumpAt > s }, { id: 'duck', cmd: '¡Agáchate!', pic: pair([30, 30, 1.6], SQ), ok: (p, t, s) => p.m.duckAt > s },
  { id: 'arms', cmd: '¡Manos arriba!', pic: pair([168, 176]), ok: (p, t, s) => p.m.at.arms > s }, { id: 'cross', cmd: '¡Brazos en cruz!', pose: pair([90, 90]) }, { id: 'muscle', cmd: '¡Saca músculo!', pose: pair([90, 178], [16, 10]) }, { id: 'star', cmd: '¡Haz la estrella!', pose: pair([138, 140], [28, 26]) }, { id: 'head', cmd: '¡Manos a la cabeza!', pose: pair([120, 215]) }, { id: 'hips', cmd: '¡Manos a la cintura!', pose: pair([50, -50], [14, 8]) },
  { id: 'right', cmd: '¡A la derecha!', pic: { ...pair([60, 80]), lean: 16, lR: [24, 14] }, ok: (p, t, s) => p.m.at.right > s }, { id: 'left', cmd: '¡A la izquierda!', pic: { ...pair([60, 80]), lean: -16, lL: [24, 14] }, ok: (p, t, s) => p.m.at.left > s },
  { id: 'punch', cmd: '¡Tres puñetazos!', pic: { aR: [90, 90], aL: [40, 130], lR: [20, 10], lL: [14, 8] }, need: 3 }, { id: 'run', cmd: '¡Corre!', pic: { aR: [40, 130], aL: [30, -30], lR: [40, -10], lL: [6, 2], lean: 6 }, ok: (p, t, s) => { if (t - s > .5 && p.m.cadence(t) > 1.5) p.cnt += p.dt; return p.cnt > .9; } },
  { id: 'freeze', cmd: '¡Quieto!', hold: true, pic: pair([14, 10]), bad: (p, t, s) => t - s > 1 && p.m.energy > .55 / p.ease }, { id: 'grab', cmd: '¡Coge la estrella!', target: 'hand' }, { id: 'kick', cmd: '¡Chuta el balón!', target: 'foot' },
];
const TOTAL = 24;
/** Orden de las pruebas y su duración: cada seis van más rápido. */
export function relay(lv) { const k = { facil: 1.3, normal: 1, dificil: .82 }[lv], o = []; let bag = [], t = .8; for (let i = 0; i < TOTAL; i++) { if (!bag.length) bag = MICRO.map((_, j) => j).sort(() => Math.random() - .5); let j = bag.pop(); if (o.length && MICRO[j].id === MICRO[o.at(-1).j].id) j = bag.pop() ?? j; const D = [4.4, 3.6, 2.9, 2.4][Math.floor(i / 6)] * k; if (i && i % 6 === 0) t += 1.7; o.push({ j, t, D, s: pick([-1, 1]), a: pick([70, 110, 145]) }); t += D + 1.05; } return o; }
function studio(n, L) {
  const { g, put } = kit(), W = Math.max(24, n * L + 14), rays = tex(1024, 1024, (q, w, h) => { fill(q, w, h, '#ff5fa2'); q.translate(w / 2, h * .55); for (let i = 0; i < 24; i++) { q.fillStyle = i % 2 ? '#ff7ab5' : '#ffd23f'; q.beginPath(); q.moveTo(0, 0); q.arc(0, 0, w, i * Math.PI / 12, (i + 1) * Math.PI / 12); q.fill(); } }); put(new T.PlaneGeometry(W, W * .7), lam({ map: rays, roughness: .9 }), 0, 4, -4.6, { cast: false }); put(new T.PlaneGeometry(W, 20), lam({ color: '#7a4fd0', roughness: .3, fx: { mirror: .4 } }), 0, 0, 5, { cast: false, rot: FLAT }); for (let i = 0; i < n; i++) { const c = lam({ color: COLS[i], roughness: .4 }), px = (i - (n - 1) / 2) * L; put(new T.CylinderGeometry(.8, .88, .1, 40), c, px, .05, 0); }
  const fr = lam({ color: '#2b0b1e', roughness: .4 }), bulb = flat({ color: hot('#fff3cf', 2.6) }); put(BOX, fr, 0, 3.35, -3.4, { sc: [3.5, 1.9, .14] }); for (let i = 0; i < 26; i++) { const a = i / 26 * 10.8, [px, py] = a < 3.5 ? [a - 1.75, .95] : a < 5.4 ? [1.75, .95 - (a - 3.5)] : a < 8.9 ? [1.75 - (a - 5.4), -.95] : [-1.75, -.95 + (a - 8.9)]; put(BALL, bulb, px, 3.35 + py, -3.3, { sc: [.055, .055, .055], cast: false, recv: false }); }
  return { g, put, fog: ['#ff9ac8', 30, 80], sun: ['#fff1dc', 3, [-3, 7, 6]], amb: ['#ffffff', '#b48ae0', GFX.real ? 2.5 : 1.8], look: { fogC: '#ffd0e4', fogK: [0, .3, 20], sunAt: [-3, 9, 6], shafts: 0, exposure: .88 } };
}
export function relayMode(x) {
  const what = { id: 'relevos', mode: 'relevos', name: 'Relevos locos', cat: 'reflejos' };
  async function start() {
    const music = await renderLoop('relevos'), n = x.players().length, L = n === 1 ? 2.6 : 2.05, X = lanes(n, L), list = relay(x.levels()[0]), w = studio(n, L); let k = 0, over = 0, st = 'wait', cur = null, endAt = 0;
    const A = open(x, what, start, { world: w, view: { pos: by(n, [[0, 1.8, 5], [0, 2, 5.6], [0, 2.2, 6.9], [0, 2.4, 8.4]]), look: [0, 1.7, -2] }, music, name: 'Relevos locos', wait: 'Haz lo que diga la pantalla antes de que se acabe el tiempo', hold: .7, tick, person: (p, f, t) => { p.f = f; p.b.see(f, t, p.av.d); if (cur && st === 'play' && p.st_ === 0) check(p, t); } }), { ps, say, card, G } = A; G.info = () => ({ list, k, cur, st, MICRO });
    const c = document.createElement('canvas'); c.width = 660; c.height = 340; const q = c.getContext('2d'), tx = new T.CanvasTexture(c); tx.colorSpace = T.SRGBColorSpace; const scr = new T.Mesh(new T.PlaneGeometry(3.3, 1.7), new T.MeshBasicMaterial({ map: tx, fog: false })); scr.position.set(0, 3.35, -3.32); w.g.add(scr);
    const pics = {}, picOf = m => pics[m.id] ||= icon(ref(m.pose || m.pic), '#ffffff00'), bg = ['#2f6bff', '#19a69a', '#e8232f', '#7a4fd0', '#e0702a'];
    const star = new T.Mesh(starGeo(), lam({ color: '#ffd23f', emissive: '#ff9d00', emissiveIntensity: .5, metalness: .3, roughness: .3 })), ballM = lam({ map: tex(128, 64, (g, a, b) => { fill(g, a, b, '#fff'); g.fillStyle = '#2b0b1e'; for (let i = 0; i < 8; i++) { g.beginPath(); g.arc((i % 4) * 32 + (i > 3 ? 16 : 0), i > 3 ? 44 : 18, 8, 0, 7); g.fill(); } }), roughness: .4 });
    ps.forEach((p, i) => { p.b = new Limbs(); p.won = p.run = 0; p.st_ = 9; p.m.on.punch = () => { p.cnt++; }; p.tg = star.clone(); p.bl = new T.Mesh(BALL, ballM); p.bl.scale.setScalar(.17); p.bl.castShadow = true; p.tg.visible = p.bl.visible = false; w.g.add(p.tg, p.bl); card(p, 0, ''); void i; });
    function screenOf(txt, m) { fill(q, 660, 340, bg[k % 5]); q.fillStyle = 'rgba(255,255,255,.14)'; for (let i = 0; i < 7; i++) q.fillRect(i * 110 - 20, 0, 50, 340); q.fillStyle = '#fff'; q.textAlign = 'center'; q.textBaseline = 'middle'; const pic = m && (m.pose || m.pic); let s = 78; q.font = `400 ${s}px "Bowlby One",Impact,sans-serif`; const words = txt.split(' '), lines = pic && words.length > 1 ? [words.slice(0, Math.ceil(words.length / 2)).join(' '), words.slice(Math.ceil(words.length / 2)).join(' ')] : [txt], W = pic ? 370 : 620; while (Math.max(...lines.map(l => q.measureText(l).width)) > W && s > 24) q.font = `400 ${s -= 3}px "Bowlby One",Impact,sans-serif`; lines.forEach((l, i) => q.fillText(l, pic ? 445 : 330, 170 + (i - (lines.length - 1) / 2) * s * 1.1)); if (pic) q.drawImage(picOf(m), 5, 20, 300, 300); tx.needsUpdate = true; }
    const need = o => MICRO[o.j], place = (p, o) => { const m = need(o), d = p.av.d; return m.target === 'hand' ? spot(d, o.s, o.a, .92) : [o.s * .52, .2]; };
    function check(p, t) {
      const o = cur, m = need(o), s = o.t; if (t < s + .12) return; p.ease = LEVELS[p.lv] === LEVELS.facil ? .7 : 1; p.dt = Math.min(.2, Math.max(0, t - (p.pt ?? t))); p.pt = t; if (m.hold) { if (m.bad(p, t, s)) lose(p, '¡Te has movido!'); return; }
      const good = m.pose ? fitPose(ref_(m), p.f, LEVELS[p.lv]).s > .62 : m.target ? !!p.b.hit(m.target === 'hand' ? HANDS : FEET, place(p, o)[0] - (p.ox || 0), place(p, o)[1], .22, m.target === 'foot' ? .3 : .3) : m.need ? p.cnt >= m.need : m.ok(p, t, s); if (good) win(p, t);
    }
    const refs = {}, ref_ = m => refs[m.id] ||= ref(m.pose);
    function win(p, t) { if (p.st_ === 1) return; p.st_ = 1; p.won++; p.run++; const left = clamp((cur.t + cur.D - t) / cur.D, 0, 1), v = 100 + Math.round(left * 50); p.pts += v; sfx.hit(Math.min(7, p.run), .7); say(p, p.run >= 5 ? 'perfect' : 'super', p.run >= 5 ? `¡${p.run} SEGUIDAS!` : pick(['¡SÍ!', '¡BIEN!', '¡HECHO!']), `+${v}`); card(p, p.pts, `${p.won} de ${k + 1}`); if (need(cur).target === 'foot') p.kick = t; }
    function lose(p, s) { if (p.st_ !== 0) return; p.st_ = 2; p.run = 0; sfx.miss(); say(p, 'miss', s); card(p, p.pts, `${p.won} de ${k + 1}`); }
    function tick(t, dt) {
      if (over && t > over) return finish(); const LAG = x.lag() + .08; A.bar(cur && st === 'play' ? 1 - (t - cur.t) / cur.D : k / TOTAL);
      if (!over && st === 'wait') { const o = list[k]; if (k && k % 6 === 0 && !o.fast && t > o.t - 1.6) { o.fast = true; screenOf('¡Más rápido!'); speak('¡Más rápido!', { now: true }); A.big('¡MÁS RÁPIDO!'); sfx.gold(); } if (t > o.t) { cur = o; st = 'play'; const m = need(o); ps.forEach(p => { p.st_ = 0; p.cnt = 0; p.pt = undefined; p.kick = 0; }); screenOf(m.cmd, m); A.big(m.cmd); speak(m.cmd, { now: true }); beep(0, 560, .1, .12); } }
      else if (st === 'play') { const m = need(cur), late = t > cur.t + cur.D + LAG; if (late) ps.forEach(p => { if (p.st_ === 0) m.hold ? win(p, t) : lose(p, '¡TARDE!'); }); if (ps.every(p => p.st_) && (late || !m.hold)) { st = 'gap'; endAt = t; } }
      else if (st === 'gap' && t > endAt + .75) { const shift = Math.max(0, cur.t + cur.D + 1.05 - t); k++; st = 'wait'; if (k >= TOTAL) { st = 'end'; over = t + 1.8; cur = null; screenOf('¡Fin!'); A.big('¡Fin!'); clap(2); sfx.prize(); } else { for (let i = k; i < TOTAL; i++) list[i].t -= shift; if (n > 1 && ps.every(p => p.st_ === 1)) clap(.6); } }
      for (const p of ps) { p.ox = clamp(p.walk.vx * .8, -.35, .35); x.stage.stand(p.i, A.live(p), X(p.i) + p.ox, .1 + (p.m.air ? Math.max(0, p.m.rise) * .5 : 0), 0, false); const m = cur && need(cur), on = !!m?.target && st !== 'wait'; p.tg.visible = on && m.target === 'hand' && p.st_ !== 1; p.bl.visible = on && m.target === 'foot'; if (on) { const [a, b] = place(p, cur), o = m.target === 'hand' ? p.tg : p.bl; o.position.set(X(p.i) + a, b + .1, .12); o.rotation.y = m.target === 'hand' ? Math.sin(t * 3) * .5 : 0; if (m.target === 'hand') o.scale.setScalar(1 + Math.sin(t * 8) * .08); else if (p.kick) { const u = t - p.kick; o.position.x += cur.s * u * 5; o.position.y += u * 3 - u * u * 4; o.position.z -= u * 3; } } }
    }
    function finish() { ps.forEach(p => { p.score = clamp(p.won / TOTAL * .85 + p.pts / (TOTAL * 135) * .15, 0, 1) * 10000; }); A.end({ rec: p => p.won, best: v => `${v} de ${TOTAL} pruebas`, unit: p => `${p.won} de ${TOTAL}`, tip: ps.map(p => `${n > 1 ? x.nameOf(p) + ': ' : ''}${p.won} de ${TOTAL} pruebas superadas.`).join(' ') }); }
  }
  return { what, start, warm: () => renderLoop('relevos') };
}
function starGeo() { const s = new T.Shape(); for (let i = 0; i < 10; i++) { const r = i % 2 ? .1 : .22, a = Math.PI / 2 + i * Math.PI / 5; s[i ? 'lineTo' : 'moveTo'](Math.cos(a) * r, Math.sin(a) * r); } return new T.ExtrudeGeometry(s, { depth: .05, bevelSize: .015, bevelThickness: .015, bevelSegments: 2 }); }

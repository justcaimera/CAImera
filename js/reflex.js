// Reflejos: Corta la fruta y Simón dice.
import * as T from '../vendor/three.module.js';
import { kit, tex, lam, flat, fill, grain } from './scenes.js';
import { GFX, hot } from './gfx.js';
import { J, solve, poseFromAngles } from './body.js';
import { fitPose, LEVELS } from './choreo.js';
import { renderLoop, beep, sfx } from './music.js';
import { say as speak } from './voice.js';
import { icon } from './walls.js';
import { open, clamp, rnd, pick, BOX, BALL, FLAT, heart, clap, thud, Robot, indoor } from './arena.js';

/** Manos del personaje a partir de la postura medida, con el instante en que las vio la cámara. */
export class Hands {
  constructor() { this.L = {}; this.R = {}; }
  see(f, t, d) {
    const o = solve(f.p, d); this.sh = o.chest[1] - o.low; this.arm = d.upArm + d.foreArm + d.hand;
    for (const s of 'LR') { const h = o['ha' + s], a = this[s], q = { t, x: h[0], y: h[1] - o.low, rx: (h[0] - o['sh' + s][0]) / this.arm, ry: (h[1] - o['sh' + s][1]) / this.arm }; if (f.v[J['wr' + s]] <= .35) { a.ok = !!a.now && t - a.now.t < .22; a.was = null; a.v = 0; continue; } a.was = a.now && t - a.now.t < .3 && t > a.now.t ? a.now : null; a.now = q; a.ok = true; a.v = a.was ? Math.hypot(q.x - a.was.x, q.y - a.was.y) / (t - a.was.t) : 0; }
    return this;
  }
}
/** Punto que se alcanza con el brazo: s lado, a grados desde abajo, r fracción del brazo. Igual de fácil para grandes y pequeños. */
export const spot = (d, s, a, r) => { const R = (d.upArm + d.foreArm + d.hand) * r, q = a * Math.PI / 180; return [s * (d.shoulder + Math.sin(q) * R), d.thigh + d.shin + (d.ankle || .07) + d.torso - Math.cos(q) * R]; };
/** Distancia de un punto a un segmento. */
export const near = (p, a, b) => { const x = b.x - a.x, y = b.y - a.y, u = clamp(((p[0] - a.x) * x + (p[1] - a.y) * y) / (x * x + y * y || 1), 0, 1); return Math.hypot(p[0] - a.x - x * u, p[1] - a.y - y * u); };
const lanes = (n, L) => i => (i - (n - 1) / 2) * L, cam = (n, a) => a[Math.min(n, 4) - 1];

// ---------- Corta la fruta
const disc = (c, draw) => tex(128, 128, (q, w, h) => { fill(q, w, h, c); q.translate(64, 64); draw(q); });
const wedges = (n, c, r = 48) => q => { q.fillStyle = c; for (let i = 0; i < n; i++) { q.save(); q.rotate(i * Math.PI * 2 / n); q.beginPath(); q.moveTo(0, -6); q.lineTo(-r * Math.sin(Math.PI / n) * .82, -r); q.quadraticCurveTo(0, -r * 1.12, r * Math.sin(Math.PI / n) * .82, -r); q.fill(); q.restore(); } };
const seeds = (n, R, c, l = 5) => q => { q.fillStyle = c; for (let i = 0; i < n; i++) { q.save(); q.rotate(i * Math.PI * 2 / n + R); q.beginPath(); q.ellipse(0, -R, l * .45, l, 0, 0, 7); q.fill(); q.restore(); } }, circ = (r, c) => q => { q.fillStyle = c; q.beginPath(); q.arc(0, 0, r, 0, 7); q.fill(); }, all = (...f) => q => f.forEach(g => g(q));
/** r: tamaño, sc: proporciones, skin: piel, cut: interior, juice: color del zumo. */
const FRUIT = {
  sandia: { r: .2, sc: [1.18, 1, 1], juice: '#ff4a58', rough: .35, skin: () => tex(256, 128, (q, w, h) => { fill(q, w, h, '#2f9a3f'); q.fillStyle = '#176327'; for (let i = 0; i < 8; i++) { q.beginPath(); for (let y = 0; y <= h; y += 8) q.lineTo(i * 32 + 6 + Math.sin(y * .2 + i) * 4, y); for (let y = h; y >= 0; y -= 8) q.lineTo(i * 32 + 19 + Math.sin(y * .23 + i * 2) * 4, y); q.fill(); } }), cut: () => disc('#1f7a30', all(circ(59, '#eaf7cf'), circ(53, '#ff4a58'), seeds(11, 36, '#2b0b1e'), seeds(6, 20, '#2b0b1e'))) },
  naranja: { r: .145, sc: [1, 1, 1], juice: '#ffa62b', rough: .55, skin: () => tex(128, 128, (q, w, h) => { fill(q, w, h, '#ff961c'); grain(q, w, h, 700, ['#e87400', '#ffc061'], .5, 3); }), cut: () => disc('#ff961c', all(circ(59, '#fff0cc'), wedges(9, '#ffae35', 52))) },
  manzana: { r: .15, sc: [1.05, .96, 1.05], juice: '#fff2c4', rough: .2, stem: true, skin: () => tex(128, 128, (q, w, h) => { fill(q, w, h, '#e0202f'); grain(q, w, h, 260, ['#ffb35a', '#a80d1c'], .4, 3); }), cut: () => disc('#c9182a', all(circ(60, '#fff6d8'), circ(20, '#f3e2a8'), seeds(5, 11, '#5a2a12', 6))) },
  kiwi: { r: .13, sc: [1.2, 1, 1], juice: '#9be03a', rough: .95, skin: () => tex(128, 128, (q, w, h) => { fill(q, w, h, '#8a6233'); grain(q, w, h, 1800, ['#5c3d1a', '#b98d52'], .6, 2); }), cut: () => disc('#8a6233', all(circ(60, '#8fd035'), circ(34, '#b6e85a'), seeds(18, 29, '#20160a', 5), circ(18, '#f3f8d0'))) },
  limon: { r: .125, sc: [1.28, 1, 1], juice: '#ffee4d', rough: .4, skin: () => tex(128, 128, (q, w, h) => { fill(q, w, h, '#ffe02b'); grain(q, w, h, 600, ['#e0b800', '#fff59a'], .5, 3); }), cut: () => disc('#ffe02b', all(circ(59, '#fffbe0'), wedges(8, '#ffec5c', 52))) },
  coco: { r: .165, sc: [1, 1, 1], juice: '#ffffff', rough: 1, skin: () => tex(128, 128, (q, w, h) => { fill(q, w, h, '#6b4423'); grain(q, w, h, 2200, ['#3b220d', '#a5764a'], .6, 5); }), cut: () => disc('#5a3719', all(circ(58, '#ffffff'), circ(40, '#e3eef0'))) },
};
const KINDS = Object.keys(FRUIT), SECS = 70, HALF = new T.SphereGeometry(1, 20, 16, 0, Math.PI), CAP = new T.CircleGeometry(1, 28).rotateY(Math.PI);
/** Tandas de fruta: { t, list: [{ k, s, a, r, d }] }. Cada vez hay más piezas y alguna bomba. */
export function waves(lv) {
  const gap = { facil: [2.7, 1.9], normal: [2.3, 1.35], dificil: [1.95, 1.05] }[lv], bomb = { facil: .22, normal: .38, dificil: .5 }[lv], out = []; let t = 1, i = 0;
  while (t < SECS - 2.4) { const u = t / SECS, n = 1 + Math.floor(Math.random() * (1.4 + u * 2.6)), list = [], s0 = pick([-1, 1]); for (let j = 0; j < n; j++) list.push({ k: pick(KINDS), s: j % 2 ? -s0 : s0, a: rnd(55, 158), r: rnd(.62, .98), d: j * .16, vx: rnd(-.12, .12), spin: rnd(-3, 3) }); if (i % 6 === 5) list[0].gold = true; if (t > 8 && Math.random() < bomb) list.push({ k: 'bomba', s: -list.at(-1).s, a: rnd(60, 150), r: rnd(.7, .95), d: rnd(.1, .5), vx: 0, spin: 2 }); out.push({ t, list }); t += gap[0] + (gap[1] - gap[0]) * u + (n > 3 ? .5 : 0); i++; } return out;
}
function market(n, L) {
  const { g, put } = kit(), W = Math.max(16, n * L + 9), tile = tex(256, 256, (q, w, h) => { fill(q, w, h, '#e9fbf7'); for (let y = 0; y < 4; y++) for (let x = 0; x < 4; x++) { q.fillStyle = ['#8fdccf', '#a5e6db', '#7fd3c5', '#b7ece3'][(x * 3 + y * 5) % 4]; q.fillRect(x * 64 + 2, y * 64 + 2, 60, 60); q.fillStyle = 'rgba(255,255,255,.35)'; q.fillRect(x * 64 + 6, y * 64 + 6, 52, 5); } }, W / 2.4, 10.4);
  put(new T.PlaneGeometry(W, 28), lam({ map: tile, roughness: .25 }), 0, 13.9, -3.4, { cast: false }); put(new T.PlaneGeometry(W, 21), lam({ map: tex(256, 256, (q, w, h) => { fill(q, w, h, '#c98d58'); for (let i = 0; i < 4; i++) { q.fillStyle = i % 2 ? '#d49a64' : '#bd8049'; q.fillRect(i * 64, 0, 62, h); } grain(q, w, h, 2600, ['#7a4a20', '#f0c79a'], .2, 6); }, W / 3, 7), roughness: .6 }), 0, 0, 6.6, { cast: false, rot: FLAT });
  const wood = lam({ color: '#a8632f', roughness: .7 }), dark = lam({ color: '#6e3b18', roughness: .8 }); put(BOX, wood, 0, .42, -2.9, { sc: [W, .84, .7] }); put(BOX, dark, 0, .88, -2.9, { sc: [W, .09, .84] });
  const cols = ['#ff961c', '#e0202f', '#ffe02b', '#8a6233', '#5cc43c', '#8c3fc4'], N = Math.ceil(W / 1.5), geo = new T.SphereGeometry(.12, 14, 10), mats = cols.map(c => lam({ color: c, roughness: .4 })); for (let i = 0; i < N; i++) { const x = (i - (N - 1) / 2) * 1.5; put(BOX, wood, x, 1.02, -2.85, { sc: [1.2, .2, .55], cast: false }); for (let k = 0; k < 9; k++) put(geo, mats[i % 6], x - .44 + (k % 5) * .22 + (k > 4 ? .11 : 0), 1.15 + (k > 4 ? .15 : 0), -2.78 - (k % 2) * .12, { cast: false }); }
  return { g, put, fog: ['#fff4dc', 30, 90], sun: ['#fff0d2', 3, [-3, 6, 6]], amb: ['#ffffff', '#ffd9a8', GFX.real ? 2.5 : 1.8], look: { fogC: '#fff0d0', fogK: [0, .3, 20], sunAt: [-3, 9, 6], shafts: 0, exposure: .88 } };
}
/** Estela de la mano: una cinta que se afina. */
class Blade {
  constructor(g, c) { this.n = 12; this.p = []; const b = this.b = new T.BufferGeometry(); b.setAttribute('position', new T.BufferAttribute(new Float32Array(this.n * 6), 3)); const ix = []; for (let i = 0; i < this.n - 1; i++) { const a = i * 2; ix.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); } b.setIndex(ix); this.m = new T.Mesh(b, new T.MeshBasicMaterial({ color: hot(c, 1.7), transparent: true, opacity: .85, side: T.DoubleSide, depthTest: false })); this.m.frustumCulled = false; this.m.renderOrder = 6; g.add(this.m); this.w = 0; }
  move(p, dt) { const last = this.p[0], v = last ? Math.hypot(p[0] - last[0], p[1] - last[1]) / Math.max(.004, dt) : 0; this.w += (clamp((v - .8) / 2.4, 0, 1) - this.w) * Math.min(1, dt * 14); this.p.unshift(p); if (this.p.length > this.n) this.p.pop(); this.m.visible = this.w > .04 && this.p.length > 3; if (!this.m.visible) return; const a = this.b.attributes.position; for (let i = 0; i < this.n; i++) { const q = this.p[Math.min(i, this.p.length - 1)], r = this.p[Math.min(i + 1, this.p.length - 1)], x = r[0] - q[0], y = r[1] - q[1], l = Math.hypot(x, y) || 1, w = .055 * this.w * Math.sin(Math.PI * (i + .6) / (this.n + .6)); a.setXYZ(i * 2, q[0] - y / l * w, q[1] + x / l * w, q[2]); a.setXYZ(i * 2 + 1, q[0] + y / l * w, q[1] - x / l * w, q[2]); } a.needsUpdate = true; }
}
export function fruitMode(x) {
  const what = { id: 'fruta', mode: 'fruta', name: 'Corta la fruta', cat: 'reflejos' }, GRAV = { facil: 2.5, normal: 3.1, dificil: 4 }, TOL = { facil: .16, normal: .1, dificil: .06 };
  async function start() {
    const music = await renderLoop('fruta'), n = x.players().length, L = n === 1 ? 3 : 2.3, X = lanes(n, L), lv0 = x.levels()[0], list = waves(lv0), w = market(n, L), GR = GRAV[lv0], Z = -.45;
    const A = open(x, what, start, { world: w, view: { pos: cam(n, [[0, 1.6, 3.9], [0, 1.9, 5.3], [0, 2.1, 7], [0, 2.3, 8.8]]), look: [0, 1.25, -2] }, music, name: 'Corta la fruta: 70 segundos', wait: 'Corta la fruta con las manos. ¡Cuidado con las bombas!', hold: 1, tick, person: (p, f, t) => cut(p, p.h.see(f, t, p.av.d), t) }), { ps, say, card, G } = A; let k = 0, over = 0;
    const M = Object.fromEntries(KINDS.map(q => [q, { skin: lam({ map: FRUIT[q].skin(), roughness: FRUIT[q].rough }), cut: lam({ map: FRUIT[q].cut(), roughness: .3 }) }])), gold = lam({ color: '#ffc21a', metalness: .8, roughness: .2 }), goldCut = lam({ color: '#fff0a0', roughness: .3 }), black = lam({ color: '#23202e', roughness: .3, metalness: .3 }), red = lam({ color: '#e8232f' }), fuse = flat({ color: hot('#ffb52e', 3) }), stem = lam({ color: '#5a3a18' }), leaf = lam({ color: '#4fae3a', side: T.DoubleSide });
    const drops = Array.from({ length: 56 }, () => { const m = new T.Mesh(BALL, new T.MeshBasicMaterial()); m.visible = false; w.g.add(m); return { m, t: -9 }; }); let di = 0; ps.forEach(p => { p.h = new Hands(); p.fr = []; p.run = p.top = p.cuts = p.bombs = 0; p.multi = { t: -9, n: 0 }; p.max = 0; p.bl = { L: new Blade(w.g, '#ffffff'), R: new Blade(w.g, '#ffffff') }; card(p, 0, ''); });
    function make(o) {
      const g = new T.Group(), F = FRUIT[o.k]; if (!F) { const b = new T.Mesh(BALL, black); b.scale.setScalar(.15); b.castShadow = true; const r = new T.Mesh(new T.TorusGeometry(.151, .018, 8, 30), red), c = new T.Mesh(new T.CylinderGeometry(.045, .05, .06, 12), black), f = new T.Mesh(BALL, fuse); c.position.y = .16; f.position.y = .23; f.scale.setScalar(.035); g.add(b, r, c, f); g.userData.f = f; w.g.add(g); return { g, R: .15 }; }
      const h = [0, 1].map(i => { const q = new T.Group(), s = new T.Mesh(HALF, o.gold ? gold : M[o.k].skin), c = new T.Mesh(CAP, o.gold ? goldCut : M[o.k].cut); s.castShadow = true; q.add(s, c); q.rotation.y = i * Math.PI; const wrap = new T.Group(); wrap.add(q); wrap.scale.set(...F.sc.map(v => v * F.r * 1.12)); g.add(wrap); return wrap; }); if (F.stem && !o.gold) { const s = new T.Mesh(new T.CylinderGeometry(.008, .01, .07, 8), stem), l = new T.Mesh(new T.CircleGeometry(.04, 12), leaf); s.position.y = .17; l.position.set(.04, .19, 0); l.scale.y = .5; h[0].parent.add(s, l); h.extra = [s, l]; } w.g.add(g); return { g, h, R: F.r * 1.12 };
    }
    const Y0 = -.35, at = (p, q, t) => { const u = t - q.t0; return [q.x + q.o.vx * u, Y0 + q.v * u - GR * u * u / 2]; };
    function splash(c, p, m) { for (let i = 0; i < m; i++) { const d = drops[di++ % drops.length]; d.t = A.clock.time(); d.p = [p[0], p[1], Z + .1]; d.v = [rnd(-2, 2), rnd(-.5, 3), rnd(0, 1.2)]; d.m.material.color.set(c); d.s = rnd(.015, .045); } }
    /** Se llama con cada imagen de la cámara: ¿pasa alguna mano deprisa por una fruta? */
    function cut(p, H, t) {
      if (over || t < 0) return; const scale = H.arm / .56; for (const s of 'LR') { const a = H[s]; if (!a.was || !a.ok || a.v < 1.05 * scale) continue; const ox = X(p.i) + (p.ox || 0), q0 = { x: a.was.x + ox, y: a.was.y }, q1 = { x: a.now.x + ox, y: a.now.y };
        for (const q of p.fr) { if (q.cut) continue; const c = at(p, q, (a.was.t + a.now.t) / 2); if (c[1] < .15 || near(c, q0, q1) > q.R + TOL[p.lv] * scale * (q.o.k === 'bomba' ? .2 : 1)) continue; chop(p, q, Math.atan2(q1.y - q0.y, q1.x - q0.x), t); } }
    }
    function chop(p, q, ang, t) {
      const now = A.clock.time(), pos = at(p, q, now); q.cut = now; q.at = pos; q.vy = q.v - GR * (now - q.t0); q.ang = ang;
      if (q.o.k === 'bomba') { p.bombs++; p.run = 0; p.pts = Math.max(0, p.pts - 25); p.hurt = now; thud(1.4); beep(0, 60, .4, .4); splash('#ff8a1f', pos, 14); say(p, 'miss', '¡BUM!', '−25 puntos'); q.g.visible = false; return card(p, p.pts, ''); }
      p.cuts++; p.run++; p.top = Math.max(p.top, p.run); p.multi = now - p.multi.t < .5 ? { t: now, n: p.multi.n + 1 } : { t: now, n: 1 }; const m = p.multi.n, v = (q.o.gold ? 30 : 10) + (m > 1 ? 5 * (m - 1) : 0); p.pts += v; splash(FRUIT[q.o.k].juice, pos, 9); beep(0, 900 + Math.random() * 300, .06, .05); sfx.hit(Math.min(7, m > 1 ? m + 2 : p.run), .6); if (q.o.gold) sfx.gold();
      if (h2(q)) q.h.extra.forEach(e => { e.visible = false; }); if (q.o.gold) say(p, 'gold', '¡FRUTA DE ORO!', '+30'); else if (m > 1) say(p, 'perfect', ['', '', '¡DOBLE!', '¡TRIPLE!', '¡CUÁDRUPLE!'][Math.min(4, m)], `+${v}`); else if (p.run % 10 === 0) say(p, 'perfect', `¡${p.run} SEGUIDAS!`); else say(p, 'super', '¡ZAS!'); card(p, p.pts, p.run > 2 ? `${p.run} seguidas` : '');
    }
    const h2 = q => q.h?.extra; G.info = () => ({ list });
    function tick(t, dt) {
      if (!over && t > SECS) { over = t + 1.6; A.big('¡Tiempo!'); sfx.gold(); clap(1.5); } if (over && t > over) return finish(); A.bar(t / SECS);
      while (k < list.length && t > list[k].t) { const wv = list[k++]; beep(0, 300, .05, .1); for (const p of ps) for (const o of wv.list) { const [sx, sy] = spot(p.av.d, o.s, o.a, o.r), v = Math.sqrt(2 * GR * (sy - Y0)), q = { o, t0: wv.t + o.d, v, x: X(p.i) + sx - o.vx * v / GR, ...make(o) }; q.g.visible = false; p.fr.push(q); if (o.k !== 'bomba') p.max += o.gold ? 30 : 10; } }
      for (const p of ps) {
        p.ox = clamp(p.walk.vx * .8, -.45, .45); const hurt = t - (p.hurt ?? -9); x.stage.stand(p.i, A.live(p), X(p.i) + p.ox + (hurt < .5 ? Math.sin(hurt * 50) * .04 : 0), p.m.air ? Math.max(0, p.m.rise) * .4 : 0, 0, true); for (const s of 'LR') { const h = A.hand(p, s); p.bl[s].move([h[0], h[1], Z + .2], dt); }
        p.fr = p.fr.filter(q => {
          const u = t - q.t0, g = q.g; if (u < 0) return true; if (!q.cut) { const c = at(p, q, t); if (c[1] < Y0 && u > .3) { w.g.remove(g); if (q.o.k !== 'bomba' && !over) { p.run = 0; card(p, p.pts, ''); } return false; } g.visible = true; g.position.set(c[0], c[1], Z); g.rotation.set(u * q.o.spin * .6, u * q.o.spin, u * .5); if (g.userData.f) g.userData.f.scale.setScalar(.035 + Math.random() * .02); return true; }
          const v = t - q.cut; if (v > 1.3 || q.o.k === 'bomba') { w.g.remove(g); return false; } g.position.set(q.at[0], q.at[1] + q.vy * v * .6 - 3.4 * v * v, Z); g.rotation.set(0, 0, q.ang); q.h.forEach((h, i) => { const s = i ? -1 : 1; h.rotation.set(-Math.PI / 2 - s * Math.min(1.15, .35 + v * 5), 0, 0); h.position.set(0, s * (.02 + v * 1.1), 0); }); return true;
        });
      }
      for (const d of drops) { const v = t - d.t, on = v >= 0 && v < .8; d.m.visible = on; if (on) { d.m.position.set(d.p[0] + d.v[0] * v, d.p[1] + d.v[1] * v - 5 * v * v, d.p[2] + d.v[2] * v); d.m.scale.setScalar(d.s * (1 - v)); } }
    }
    function finish() { ps.forEach(p => { p.score = clamp(p.pts / (p.max * .95 || 1), 0, 1) * 10000; }); A.end({ rec: p => p.pts, best: v => `${v} puntos`, unit: p => `${p.pts} puntos`, tip: ps.map(p => `${n > 1 ? x.nameOf(p) + ': ' : ''}${p.cuts} frutas cortadas, ${p.top} seguidas y ${p.bombs === 1 ? '1 bomba' : p.bombs + ' bombas'}.`).join(' ') }); }
  }
  return { what, start, warm: () => renderLoop('fruta') };
}

// ---------- Simón dice
const two = (a, l = [8, 4]) => ({ aR: a, aL: a, lR: l, lL: l }), down = [14, 8], one = (s, a) => ({ aR: s > 0 ? a : down, aL: s < 0 ? a : down, lR: [8, 4], lL: [8, 4] });
/** Órdenes: postura y dónde pone Simón los guantes. */
export const ORDERS = [
  { id: 'arriba', name: 'brazos arriba', k: two([168, 176]), bot: { L: [-.42, 1.35, .05], R: [.42, 1.35, .05] } },
  { id: 'cruz', name: 'brazos en cruz', k: two([90, 90]), bot: { L: [-1, .56, .05], R: [1, .56, .05] } },
  { id: 'cabeza', name: 'manos a la cabeza', k: two([120, 215]), bot: { L: [-.33, 1.12, .12], R: [.33, 1.12, .12] } },
  { id: 'cintura', name: 'manos a la cintura', k: two([50, -50]), bot: { L: [-.42, .16, .24], R: [.42, .16, .24] } },
  { id: 'musculo', name: 'saca músculo', k: two([90, 178]), bot: { L: [-.72, 1.02, .05], R: [.72, 1.02, .05] } },
  { id: 'derecha', name: 'arriba la mano derecha', k: one(1, [168, 174]), bot: { L: [-.42, .05, .1], R: [.42, 1.35, .05] } },
  { id: 'izquierda', name: 'arriba la mano izquierda', k: one(-1, [168, 174]), bot: { L: [-.42, 1.35, .05], R: [.42, .05, .1] } },
].map(o => ({ ...o, g: { k: o.k, p: poseFromAngles(o.k) } })), REST_BOT = { L: [-.36, .3, .3], R: [.36, .3, .3] };
/** Qué orden se parece más a la postura, y cuánto. */
export function guess(f, lv = 'normal') { let b = -1, s = 0; ORDERS.forEach((o, i) => { const q = fitPose(o.g, f, LEVELS[lv]).s; if (q > s) { s = q; b = i; } }); return [b, s]; }
const Cap = s => s[0].toUpperCase() + s.slice(1);
/** Partida: series cada vez más largas y, entre ellas, órdenes sueltas con trampa. */
export function script(lv) {
  const lens = { facil: [2, 2, 3, 3, 4], normal: [2, 3, 4, 5, 6], dificil: [3, 4, 5, 6, 7] }[lv], seq = [], next = l => { let i; do i = Math.floor(Math.random() * ORDERS.length); while (i === l); return i; }; while (seq.length < lens.at(-1)) seq.push(next(seq.at(-1))); const out = []; let last = -1;
  lens.forEach((n, r) => { out.push({ seq: seq.slice(0, n) }); const m = 3, trick = Math.floor(Math.random() * m), o = []; for (let i = 0; i < m; i++) { last = next(i ? last : seq[n - 1]); o.push({ i: last, real: i !== trick && !(r > 1 && i === (trick + 2) % m && Math.random() < .4) }); } out.push({ orders: o }); }); return out;
}
export function simonMode(x) {
  const what = { id: 'simon', mode: 'simon', name: 'Simón dice', cat: 'reflejos' }, LV = { facil: { show: 1.35, lim: 4, order: 3, lives: 4, ok: .6 }, normal: { show: 1.05, lim: 3.1, order: 2.5, lives: 3, ok: .64 }, dificil: { show: .8, lim: 2.4, order: 2.1, lives: 3, ok: .67 } };
  async function start() {
    const n = x.players().length, L = n === 1 ? 2.4 : 1.9, X = lanes(n, L), lv0 = x.levels()[0], C = LV[lv0], plan = script(lv0), w = indoor({ floor: lam({ color: '#5b2fb0', roughness: .3 }), wall: '#19967a', depth: 6.5, seats: false }), { put } = w, TOTAL = plan.reduce((s, q) => s + (q.seq || q.orders).length, 0);
    const BX = [-2.1, 0, .95, 0][n - 1] || 0, c = document.createElement('canvas'); c.width = 768; c.height = 512; const q2 = c.getContext('2d'), ct = new T.CanvasTexture(c); ct.colorSpace = T.SRGBColorSpace; put(BOX, lam({ color: '#20153f', roughness: .4 }), 0, 3.05, -5.6, { sc: [5.5, 3.75, .2] }); put(new T.PlaneGeometry(5.1, 3.4), flat({ map: ct }), 0, 3.05, -5.48, { cast: false, recv: false }); for (const s of [-1, 1]) for (let i = 0; i < 5; i++) put(BALL, flat({ color: hot(['#ffd23f', '#ff5fa2', '#7df5e6'][i % 3], 2) }), s * 2.95, 1.6 + i * .72, -5.5, { sc: .11, cast: false, recv: false });
    put(new T.CylinderGeometry(1.15, 1.3, .32, 40), lam({ color: '#ffd23f', roughness: .35 }), BX, .16, -3.5); const bot = new Robot(w.g, '#2f7bff', { k: 1.05, gloves: '#ffffff' }); bot.g.position.set(BX, .32, -3.5); const arm = { L: [...REST_BOT.L], R: [...REST_BOT.R] };
    const pics = ORDERS.map(o => icon(o.g, '#19967a')), draw = (title, i = -1, col = '#19967a', big = '') => { q2.fillStyle = col; q2.fillRect(0, 0, 768, 512); q2.fillStyle = '#fff'; q2.textAlign = 'center'; q2.textBaseline = 'middle'; let z = 54; do { q2.font = `400 ${z}px "Bowlby One",Impact,sans-serif`; z -= 3; } while (q2.measureText(title).width > 730 && z > 20); q2.fillText(title, 384, 52); if (i >= 0) { q2.save(); q2.beginPath(); q2.roundRect(192, 104, 384, 392, 34); q2.clip(); q2.drawImage(pics[i], 188, 104, 392, 392); q2.restore(); q2.lineWidth = 10; q2.strokeStyle = '#fff'; q2.beginPath(); q2.roundRect(192, 104, 384, 392, 34); q2.stroke(); } else if (big) { q2.font = '400 230px "Bowlby One",Impact,sans-serif'; q2.fillText(big, 384, 300); } ct.needsUpdate = true; };
    const A = open(x, what, start, { world: w, view: { pos: cam(n, [[0, 2.05, 4.3], [0, 2.15, 4.7], [0, 2.3, 5.8], [0, 2.4, 7]]), look: [0, 1.75, -3] }, music: await renderLoop('simon'), name: 'Simón dice', wait: 'Memoriza la serie de Simón y repítela', hold: 1.5, tick }), { ps, say, card, G } = A; let k = -1, st = null, over = 0, shown = -1;
    ps.forEach(p => { p.life = p.max = LV[p.lv].lives; p.ok = 0; p.k = 0; p.hold = { i: -1, t: 0 }; p.long = 0; card(p, 0, heart(p.life, p.max)); }); draw('¡Hola! Soy Simón', -1, '#19967a', '♥'); const alive = () => ps.filter(p => p.life > 0), pose = i => { shown = i; };
    G.info = () => ({ st, want: p => !st ? -1 : st.kind === 'go' ? (p.k < st.seq.length ? st.seq[p.k] : -1) : st.kind === 'order' && st.o.real ? st.o.i : -1 });
    function step(t) {
      if (st?.kind === 'show') return begin(t); if (st?.kind === 'order' && st.j + 1 < st.list.length) return order(t, st.list, st.j + 1); k++; pose(-1); if (k >= plan.length || !alive().length) { over = t + 1.8; st = null; draw('¡Fin!', -1, '#8c3fc4', '★'); A.hint(''); A.big(alive().length ? '¡Simón se rinde!' : '¡Se acabó!'); if (alive().length) { sfx.gold(); clap(2); x.stage.burst(90); } return; }
      const q = plan[k]; if (q.seq) { st = { kind: 'show', seq: q.seq, i: -1, t: t + .9 }; draw('Memoriza', -1, '#d9660a', String(q.seq.length)); A.hint(`Memoriza: ${q.seq.length} posturas`); speak('Memoriza', { now: true }); } else { st = { kind: 'pre', t: t + 2.3, list: q.orders }; draw('Ahora, órdenes sueltas', -1, '#8c3fc4', '?'); A.hint('Hazlo solo si empieza por «Simón dice»'); speak('Hazlo solo si digo Simón dice', { now: true }); }
    }
    function begin(t) { st = { kind: 'go', seq: st.seq, t0: t }; pose(-1); draw('¡Te toca!', -1, '#2f6bff', '?'); A.hint('¡Repite la serie!'); speak('¡Te toca!', { now: true }); for (const p of ps) { p.k = p.life > 0 ? 0 : 99; p.out = false; p.dl = t + C.lim + 1; p.was = see(p)[0]; p.hold = { i: p.was, t }; } }
    function order(t, list, j) { const o = list[j], N = ORDERS[o.i].name; st = { kind: 'order', list, j, o, t: t + C.order + x.lag() }; const s = o.real ? `Simón dice: ${N}` : `¡${Cap(N)}!`; draw(s, o.i, o.real ? '#19967a' : '#19967a'); A.hint(s); speak(s, { now: true }); pose(o.i); beep(0, 520, .08); for (const p of ps) { p.done = p.life <= 0; p.hold = { i: -1, t }; } }
    const see = p => p.last && performance.now() - p.lastAt < 500 ? guess(p.hist.at(-1), p.lv) : [-1, 0];
    function hurt(p, t, s, em) { p.life--; p.hurt = t; sfx.miss(); thud(.7); say(p, 'miss', s, p.life ? em : '¡Eliminado!'); if (!p.life) p.sc.closest('.pl')?.classList.add('out'); }
    function good(p, s, em) { p.ok++; sfx.hit(Math.min(7, p.k), .7); say(p, 'super', s, em); }
    function tick(t) {
      if (over && t > over) return finish(); A.bar(clamp(k, 0, plan.length) / plan.length); if (t > 1.5 && k < 0) step(t); const lag = x.lag();
      for (const p of ps) { const [i, s] = see(p), ok = s >= LV[p.lv].ok ? i : -1; if (ok !== p.hold.i) p.hold = { i: ok, t }; p.now = ok; }
      if (st?.kind === 'show') { if (t > st.t) { st.i++; if (st.i >= st.seq.length) step(t); else { st.t = t + C.show; const o = ORDERS[st.seq[st.i]]; pose(st.seq[st.i]); draw(`${st.i + 1}. ${Cap(o.name)}`, st.seq[st.i], '#d9660a'); beep(0, 392 * 2 ** (st.seq[st.i] / 7), .14, .25); } } else if (st.i >= 0 && t > st.t - .14) pose(-1); }
      else if (st?.kind === 'pre') { if (t > st.t) order(t, st.list, 0); }
      else if (st?.kind === 'go') {
        let left = 0; for (const p of ps) { if (p.k >= st.seq.length) continue; const want = st.seq[p.k], h = p.hold, held = t - h.t; if (h.i === want && held > .1) { p.was = want; p.k++; p.dl = t + C.lim; p.long = Math.max(p.long, p.k); good(p, p.k === st.seq.length ? '¡SERIE COMPLETA!' : '¡BIEN!', p.k < st.seq.length ? `${p.k} de ${st.seq.length}` : ''); beep(0, 392 * 2 ** (want / 7), .12, .2); } else if (h.i >= 0 && h.i !== want && h.i !== p.was && held > (p.lv === 'facil' ? 1 : .65)) { hurt(p, t, '¡ESA NO ERA!', `Tocaba: ${ORDERS[want].name}`); p.k = 99; } else if (t > p.dl + lag) { hurt(p, t, '¡Tiempo!', `Tocaba: ${ORDERS[want].name}`); p.k = 99; } if (p.k < st.seq.length) left++; card(p, p.ok, heart(p.life, p.max)); }
        if (!left) { st = { kind: 'rest', t: t + 1.2 }; A.hint(''); }
      } else if (st?.kind === 'order') {
        const o = st.o; for (const p of ps) { if (p.done) continue; const hit = p.hold.i === o.i && t - p.hold.t > (o.real ? .1 : .22); if (o.real && hit) { p.done = true; good(p, '¡BIEN!'); } else if (!o.real && hit) { p.done = true; hurt(p, t, '¡TRAMPA!', 'No ha dicho «Simón dice»'); } else if (t > st.t) { p.done = true; if (o.real) hurt(p, t, '¡Tarde!', `Simón ha dicho ${ORDERS[o.i].name}`); else good(p, '¡BIEN VISTO!', 'No lo ha dicho Simón'); } card(p, p.ok, heart(p.life, p.max)); } if (t > st.t + .35 || (o.real && ps.every(p => p.done) && t > st.t - C.order + 1.2)) { if (!alive().length) st = { kind: 'rest', t }; else step(t); }
      } else if (st?.kind === 'rest' && t > st.t) step(t);
      // Simón mueve los brazos hacia la postura que enseña
      const B = shown >= 0 ? ORDERS[shown].bot : REST_BOT; for (const s of 'LR') { arm[s] = arm[s].map((v, i) => v + (B[s][i] - v) * .22); bot.reach(s, arm[s].map((v, i) => v + (i === 1 ? Math.sin(t * 4) * .02 : 0))); } bot.top.position.y = .62 + Math.sin(t * 4) * .015; bot.head.rotation.z = Math.sin(t * 1.7) * .08; bot.face(st?.kind === 'go' ? '#ffd23f' : over ? '#ff5fa2' : '#7df5ff');
      for (const p of ps) { const h = t - (p.hurt ?? -9); x.stage.stand(p.i, A.live(p), X(p.i) + (h < .5 ? Math.sin(h * 45) * .05 : 0), 0, 0, true); x.stage.cast[p.i].root.visible = p.life > 0 || h < 1.2; }
    }
    function finish() { ps.forEach(p => { p.score = p.ok / TOTAL * 10000; }); A.end({ rec: p => p.ok, best: v => `${v} aciertos de ${TOTAL}`, unit: p => `${p.ok} ${p.ok === 1 ? 'acierto' : 'aciertos'}`, title: n === 1 ? (ps[0].life > 0 ? '¡Has podido con Simón!' : undefined) : undefined, tip: ps.map(p => `${n > 1 ? x.nameOf(p) + ': ' : ''}serie más larga, ${p.long}.`).join(' ') }); }
  }
  return { what, start, warm: () => renderLoop('simon') };
}

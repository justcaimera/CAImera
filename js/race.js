// Carrera: se corre en el sitio, se saltan vallas y se pasa agachado bajo las barras.
import { say as speak } from './voice.js';
import * as T from '../vendor/three.module.js';
import { tex, lam, flat, fill } from './scenes.js';
import { GFX, water, flame } from './gfx.js';
import { venue, mat, ground, forest, slide, stone, rockGeo } from './venues.js';
import { poseFromAngles } from './body.js';
import { Motion } from './motion.js';
import { renderLoop, beep, sfx } from './music.js';
import { starsOf, earn } from './prizes.js';

export const LEN = 260, LIMIT = 90;
const SPEED = { facil: { auto: 3.6, k: .95, ease: .75, cpu: 5.1, warn: 1.9, late: .55 }, normal: { auto: 2.6, k: 1.1, ease: 1, cpu: 6, warn: 1.45, late: .4 }, dificil: { auto: 1.8, k: 1.2, ease: 1.1, cpu: 7, warn: 1.15, late: .32 } };
/** Obstáculos iguales para todos: { d, kind }. */
export function course() { const o = []; let last = ''; for (let d = 30; d < LEN - 14; d += 23 + Math.random() * 7) { let kind = Math.random() < .55 ? 'jump' : 'duck'; if (o.length > 1 && kind === last && o.at(-2).kind === kind) kind = kind === 'jump' ? 'duck' : 'jump'; last = kind; o.push({ d, kind }); } return o; }
/** Corredor sin gráficos: avanza según la cadencia y las acciones. */
export class Runner {
  constructor(lv, cpu = false) { Object.assign(this, { cfg: SPEED[lv], cpu, d: 0, v: 0, stun: 0, boost: 0, next: 0, wait: null, m: new Motion(), jumpAt: -9, duckAt: -9, hopJ: -9, hopD: -9, end: 0, phase: 0, ok: 0, bad: 0 }); }
  /** Devuelve 'ok', 'bad', 'end' o ''. */
  step(t, dt, obs) {
    if (this.end) { this.v = Math.max(0, this.v - dt * 5); this.d += this.v * dt; this.phase += dt * this.v * 1.5; return ''; }
    const c = this.cfg; let ev = '', want = this.cpu ? c.cpu + Math.sin(t * .5 + this.cpu * 2) * .7 : c.auto + c.k * Math.min(5.5, this.m.cadence(t)); if (this.stun > t) want *= .3; else if (this.boost > t) want += 1.4;
    this.v += (want - this.v) * Math.min(1, dt * 3.5); this.d += this.v * dt; this.phase += dt * (2.5 + this.v * 1.35);
    if (!this.cpu) { this.jumpAt = Math.max(this.m.jumpAt, this.hopJ); this.duckAt = Math.max(this.m.duckAt, this.hopD); }
    const o = obs[this.next]; if (o && this.cpu && !o['c' + this.cpu] && o.d - this.d < this.v * .28) { o['c' + this.cpu] = 1; if (Math.random() < .82) this[o.kind + 'At'] = t; }
    if (o && this.d >= o.d) { this.wait = { o, t, from: Math.min(t - .75, c.warn > 1.15 ? (o['t' + this.id] ?? 1e9) + .1 : 1e9) }; this.next++; } // vale moverse desde que sale el aviso
    // se juzga un poco después de pasar, para perdonar el retraso de la cámara
    if (this.wait) { const up = this.wait.o.kind === 'jump', at = this[this.wait.o.kind + 'At'], T0 = this.wait.t; if (at > this.wait.from) { ev = 'ok'; if (at < T0 - .35) this[up ? 'hopJ' : 'hopD'] = t; /* se adelantó: el muñeco salta al llegar */ this.ok++; this.boost = t + .8; this.wait = null; } else if (t > T0 + c.late) { ev = 'bad'; this.bad++; this.stun = t + 1; this.wait = null; } }
    if (this.d >= LEN) { this.end = t; ev = 'end'; } return ev;
  }
  get score() { return this.end ? Math.max(2600, Math.min(10000, 10000 - (this.end - 36) * 150)) : Math.min(2500, this.d / LEN * 2500); }
}
function runPose(r, t) {
  const s = Math.sin(r.phase), c = Math.cos(r.phase), a = Math.min(1, r.v / 5), leg = (q, w) => [5, 3, q * a, q * a - (.25 + 1.3 * Math.max(0, w)) * a], arm = q => [16, 12, q * .8 * a, .5 + 1.6 * a];
  if (t - r.duckAt < .35) return poseFromAngles({ lR: [12, 4, 2.4, -1.5], lL: [12, 4, 2.4, -1.5], aR: [30, 20, .8, 2.5], aL: [30, 20, .8, 2.5] });
  if (t - r.jumpAt < .62) return poseFromAngles({ lR: [14, 8, 1.6, -.9], lL: [14, 8, .3, -1.4], aR: [120, 150], aL: [120, 150] });
  if (r.stun > t) return poseFromAngles({ lR: [16, 6, .5, -.4], lL: [16, 6, .2, -.5], aR: [70, 100, .5], aL: [80, 60, .5], lean: Math.sin(t * 18) * 9 });
  return poseFromAngles({ lR: leg(s, c), lL: leg(-s, -c), aR: arm(-s), aL: arm(s) });
}

function world(n, obs) {
  const w = venue('parque', { far: 76, C: [0, 1.75, 6], floor: false, dim: 1.1, cap: 1.6 }, { sun: ['#fff0c8', 2.9, [-5, 6, 4]], look: { mirror: true, fogC: '#b9bf8e', fogK: [.0022, .3, 26] } }), { g, put } = w, W = 1.7, X = i => (i - (n - 1) / 2) * W, far = 62, goff = { value: 0 }, tree = forest(put), land = ground(put, 'pasto', 130, 100, { y: -.02, z: -36, tile: 4, color: '#c9d48a' });
  const lineM = lam({ color: '#f4f0ea', roughness: .7 }), lanes = Array.from({ length: n }, (_, i) => { const m = mat('goma', [1, 100 / W], { color: i % 2 ? '#ffb08a' : '#ff9a72', roughness: .85 }, true); put(new T.PlaneGeometry(W, 100), m, X(i), 0, -36, { cast: false, rot: [-Math.PI / 2, 0, 0] }); return m; }); for (let i = 0; i <= n; i++) put(new T.PlaneGeometry(.07, 100), lineM, X(i) - W / 2, .006, -36, { cast: false, rot: [-Math.PI / 2, 0, 0] });
  const wood = lam({ color: '#ffffff' }), red = lam({ color: '#e8232f' }), blue = lam({ color: '#2f6bff' }), yel = lam({ color: '#ffd23f' }), post = new T.CylinderGeometry(.045, .045, 1, 10), box = new T.BoxGeometry(1, 1, 1);
  const sign = (up) => flat({ map: tex(128, 128, q => { q.fillStyle = up ? '#e8232f' : '#2f6bff'; q.beginPath(); q.arc(64, 64, 60, 0, 7); q.fill(); q.fillStyle = '#fff'; q.beginPath(); (up ? [[64, 20], [104, 66], [78, 66], [78, 106], [50, 106], [50, 66], [24, 66]] : [[64, 108], [104, 62], [78, 62], [78, 22], [50, 22], [50, 62], [24, 62]]).forEach((p, i) => i ? q.lineTo(...p) : q.moveTo(...p)); q.fill(); }), transparent: true }), su = sign(true), sd = sign(false);
  const hurdle = () => { const h = new T.Group(); for (const s of [-1, 1]) put(post, wood, s * .62, .24, 0, { sc: [1, .48, 1], to: h }); for (let k = 0; k < 6; k++) put(box, k % 2 ? wood : red, -.55 + k * .22, .42, 0, { sc: [.22, .15, .07], to: h }); put(new T.PlaneGeometry(.55, .55), su, 0, 1.25, 0, { cast: false, recv: false, to: h }); return h; };
  const bar = () => { const h = new T.Group(); for (const s of [-1, 1]) put(post, wood, s * .7, .78, 0, { sc: [1, 1.56, 1], to: h }); for (let k = 0; k < 6; k++) put(box, k % 2 ? yel : blue, -.6 + k * .24, 1.38, 0, { sc: [.24, .4, .1], to: h }); put(new T.PlaneGeometry(.55, .55), sd, 0, 1.95, 0, { cast: false, recv: false, to: h }); return h; };
  const proto = { jump: hurdle(), duck: bar() }, things = lanes.map((_, i) => obs.map(o => { const m = proto[o.kind].clone(); m.position.x = X(i); g.add(m); return m; }));
  const flag = tex(256, 64, (q, w, h) => { fill(q, w, h, '#fff'); q.fillStyle = '#2b0b1e'; for (let y = 0; y < 2; y++) for (let x = 0; x < 8; x++) if ((x + y) % 2) q.fillRect(x * 32, y * 32, 32, 32); }), goals = lanes.map((_, i) => { const q = new T.Group(); q.position.x = X(i); put(new T.PlaneGeometry(W, .9), lam({ map: flag }), 0, .012, 0, { cast: false, rot: [-Math.PI / 2, 0, 0], to: q }); for (const s of [-1, 1]) put(post, red, s * W / 2, 1.5, 0, { sc: [1.4, 3, 1.4], to: q }); put(box, lam({ map: flag }), 0, 2.8, 0, { sc: [W, .5, .12], to: q }); g.add(q); return q; });
  const rockG = rockGeo(3), rockM = stone({ color: '#efe4d4' }), pondG = new T.CircleGeometry(1, 48).scale(2.2, 1.6, 1), pondM = GFX.real && water({ shore: 'clamp((1.-length(vU-.5)*2.+(ns(vec3(p*1.7,1.))-.5)*.22)*1.3,0.,1.)', off: goff, sand: '#c9a878', deep: '#1a7f8c', sun: [-13, 13.5, -68] }), fireG = new T.PlaneGeometry(.7, 1.1), fireM = flame(), flagG = new T.PlaneGeometry(.9, .7, 14, 1), cloths = ['#e8232f', '#2f6bff', '#ffd23f'].map(color => lam({ color, side: T.DoubleSide, fx: { sss: 1.2, wave: 1 } })), glowM = new T.MeshBasicMaterial({ color: '#ff8a30', transparent: true, opacity: .55, depthWrite: false, blending: T.AdditiveBlending, map: tex(64, 64, q => { const a = q.createRadialGradient(32, 32, 0, 32, 32, 32); a.addColorStop(0, '#fff'); a.addColorStop(1, '#000'); q.fillStyle = a; q.fillRect(0, 0, 64, 64); }) });
  const side = [], trunk = lam({ color: '#8a5a33' }), edge = n * W / 2;
  for (let i = 0; i < 26; i++) { const q = new T.Group(), s = i % 2 ? 1 : -1, far2 = i % 4 > 1; tree(q, i % 3 ? 'arbol0' : 'arbol1', 3.2 + (i * 7 % 5) * .6, s * (9 + (i * 5 % 7) * 1.7), 1.1); if (GFX.real && i % 13 === 7) { put(pondG, pondM, 0, .004, 0, { cast: false, recv: false, rot: [-Math.PI / 2, 0, 0], to: q }); for (let k = 0; k < 9; k++) { const a = k * .7 + i, z = .16 + (k * 5 % 4) * .07; put(rockG, rockM, Math.cos(a) * 2.05, z * .3, Math.sin(a) * 1.45, { sc: [z * 1.4, z, z], rot: [k, a, 0], to: q }); } q.position.x = s * (edge + 2.9); } else if (GFX.real && i % 5 === 3) { put(post, trunk, 0, .55, 0, { sc: [1.5, 1.1, 1.5], to: q }); for (const a of [0, Math.PI / 2]) put(fireG, fireM, 0, 1.5, 0, { cast: false, recv: false, rot: [0, a, 0], to: q }); put(new T.PlaneGeometry(2.2, 2.2), glowM, 0, .02, 0, { cast: false, recv: false, rot: [-Math.PI / 2, 0, 0], to: q }); q.position.x = s * (edge + .75); } else if (GFX.real && i % 6 === 4) { const k = 1.4 + (i % 4) * .5; for (const [x, y, z] of [[0, 1.5, 0], [s * 1.5, 1, .8], [s * 1.1, 1.9, -1]]) put(rockG, rockM, x * k, y * k * .4, z * k, { sc: [k * .95, y * k * .85, k * .8], rot: [0, x + i, 0], to: q }); q.position.x = s * (edge + 8.5); } else if (i % 5 === 0) { put(post, wood, 0, 1.2, 0, { sc: [1.2, 2.4, 1.2], to: q }); if (GFX.real) { const f = put(flagG, cloths[i % 3], s < 0 ? -.45 : .45, 2, 0, { to: q }); if (s < 0) f.scale.x = -1; } else put(box, [red, blue, yel][i % 3], s * .45, 2, 0, { sc: [.9, .7, .05], to: q }); q.position.x = s * (edge + .9); } else { tree(q, ['arbol0', 'abeto1', 'arbol1', 'arbol0'][i % 4], 2.6 + (i * 7 % 5) * .45); q.position.x = s * (edge + (far2 ? 6 : 2.6) + (i * 13 % 7) * .35); } q.userData.o = i * far / 26; g.add(q); side.push(q); }
  return Object.assign(w, { X, fog: ['#b9bf8e', 55, 150],
    move(rs, avg, z) { land.move(avg); goff.value = -avg; side.forEach(q => { q.position.z = 7 - ((q.userData.o - avg) % far + far) % far; }); rs.forEach((r, i) => { slide(lanes[i], r.d / W); things[i].forEach((m, k) => { const q = z[i] - (obs[k].d - r.d); m.position.z = q; m.visible = q > -48 && q < z[i] + 1.3; }); const e = z[i] - (LEN - r.d); goals[i].position.z = e; goals[i].visible = e > -55 && e < 8; }); } });
}

/** x: utilidades de main.js (partida, marcadores, resultados). */
export function raceMode(x) {
  const what = { id: 'race', mode: 'race', name: 'Carrera' };
  async function start() {
    const buffer = await renderLoop('race'), ps = x.players(), solo = ps.length === 1, pool = x.chars().filter(c => !ps.includes(c)).sort(() => Math.random() - .5), cast = solo ? [pool[0] || ps[0], ps[0], pool[1] || ps[0]] : ps, hum = solo ? [1] : ps.map((_, i) => i);
    const obs = course(), rs = cast.map((_, i) => { const h = hum.indexOf(i); return h < 0 ? new Runner(x.levels()[0], i + 1) : new Runner(x.levels()[h]); }), w = world(cast.length, obs); rs.forEach((r, i) => { r.id = i; }); let said = 0, done = 0, first = 0;
    const G = x.match(cast, { kind: 'race', what, hum, again: start, player: x.clock(buffer, { lead: 4, ticks: true, loop: true }), person(p, f) { const r = rs[G.ps.indexOf(p)]; r.m.see(f, G.player.time() - x.lag(), r.cfg.ease * (p.peque ? .85 : 1), G.player.pace); }, tick });
    G.rs = rs; G.obs = obs; x.stage.world(w, { pos: [0, 2.9, cast.length > 2 ? 6.6 : 5.6], look: [0, .95, -4] }); x.$('gName').textContent = 'Corre en el sitio, salta y agáchate';
    // avanza según el reloj, en pasos cortos: en equipos lentos la carrera dura lo mismo
    let was = 0; const advance = (r, t, gap) => { const n = Math.max(1, Math.ceil(gap / .04)); let ev = ''; for (let k = 1; k <= n; k++) ev = r.step(t - gap + gap * k / n, gap / n, obs) || ev; return ev; };
    function tick(t) {
      const gap = Math.min(1, Math.max(0, t - was)); if (t > 0) was = t;
      x.$('count').textContent = t < 0 && t > -3 ? Math.ceil(-t) : ''; const go = t >= 0; if (go && !said) { said = 1; G.ps[hum[0]].fd.replaceChildren(x.el('span', { className: 'perfect', textContent: '¡CORRE!' })); }
      const avg = rs.reduce((s, r) => s + r.d, 0) / rs.length, z = rs.map(r => -Math.max(-1.7, Math.min(1.7, (r.d - avg) * .22))), order = [...rs].sort((a, b) => (a.end || 999) - (b.end || 999) || b.d - a.d);
      rs.forEach((r, i) => {
        const p = G.ps[i], me = !r.cpu, ev = go ? advance(r, t, gap) : ''; if (!go) r.v = 0;
        if (me) { const say = (k, s, em) => x.feed(p, x.el('span', { className: k, textContent: s }), em ? x.el('em', { textContent: em }) : ''); if (ev === 'ok') { say('super', '¡BIEN!'); sfx.hit(r.ok, .8); } else if (ev === 'bad') { say('miss', '¡AY!', obs[r.next - 1].kind === 'jump' ? 'Salta la valla' : 'Agáchate bajo la barra'); sfx.miss(); } else if (ev === 'end') { say('gold', `${order.indexOf(r) + 1}.º`); sfx.gold(); x.stage.burst(90); first ||= t; }
          const o = obs[r.next]; if (o && !o['w' + i] && o.d - r.d < Math.max(r.v, 3) * r.cfg.warn) { o['w' + i] = 1; o['t' + i] = t; say('perfect', o.kind === 'jump' ? '↑ ¡SALTA!' : '↓ ¡AGÁCHATE!'); if (hum.length < 3) speak(o.kind === 'jump' ? '¡Salta!' : '¡Agáchate!', { now: true }); beep(0, o.kind === 'jump' ? 880 : 330, .07); } }
        p.sc.textContent = r.end ? `${r.end.toFixed(1).replace('.', ',')} s` : `${Math.floor(Math.min(LEN, r.d))} m`; const j = t - r.jumpAt; x.stage.runner(i, runPose(r, t), w.X(i), j > 0 && j < .62 ? .72 * Math.sin(Math.PI * j / .62) : 0, z[i]);
      });
      w.move(rs, avg, z); const me = hum.map(i => rs[i]); x.$('gFill').style.transform = `scaleX(${Math.min(1, Math.max(...me.map(r => r.d)) / LEN)})`;
      if (!done && go && (me.every(r => r.end) || t > LIMIT || (first && t > first + 20))) done = t; if (done && t > done + 1.8) finish();
    }
    function finish() {
      rs.forEach((r, i) => { G.ps[i].score = r.score; }); const my = hum.map(i => rs[i]), best = [...my].sort((a, b) => b.score - a.score)[0], old = x.record('race'), rec = best.end && (!old || best.end < old); if (rec) x.record('race', best.end); const f = s => s.toFixed(1).replace('.', ',') + ' s';
      const place = [...rs].sort((a, b) => b.score - a.score).indexOf(rs[hum[0]]) + 1; x.results({ name: 'Carrera', s: Math.round(best.score), stars: solo, title: solo ? (place === 1 ? '¡Has ganado!' : place === 2 ? '¡Segundo puesto!' : '¡A por otra!') : undefined, best: rec ? `¡Nuevo récord! ${f(best.end)}` : old ? `Mejor tiempo: ${f(old)}` : '', tip: hum.map(i => `${solo ? '' : x.nameOf(G.ps[i]) + ': '}${rs[i].ok} de ${rs[i].ok + rs[i].bad} obstáculos superados`).join('. ') + '.', prizes: earn('race', starsOf(best.score)), unit: (_, p) => { const r = rs[G.ps.indexOf(p)]; return r.end ? f(r.end) : `${Math.floor(r.d)} m`; } });
    }
  }
  return { what, start, warm: () => renderLoop('race') };
}

// Carrera: se corre en el sitio, se saltan vallas y se pasa agachado bajo las barras.
import * as T from '../vendor/three.module.js';
import { kit, tex, lam, flat, fill, grain, grad, ball } from './scenes.js';
import { GFX, hot, water, flame } from './gfx.js';
import { poseFromAngles } from './body.js';
import { Motion } from './motion.js';
import { renderLoop, Player, beep, sfx } from './music.js';
import { starsOf, earn } from './prizes.js';

export const LEN = 260, LIMIT = 90;
const SPEED = { facil: { auto: 3.6, k: .95, ease: .75, cpu: 5.1 }, normal: { auto: 2.6, k: 1.1, ease: 1, cpu: 6 }, dificil: { auto: 1.8, k: 1.2, ease: 1.1, cpu: 7 } };
/** Obstáculos iguales para todos: { d, kind }. */
export function course() { const o = []; let last = ''; for (let d = 30; d < LEN - 14; d += 23 + Math.random() * 7) { let kind = Math.random() < .55 ? 'jump' : 'duck'; if (o.length > 1 && kind === last && o.at(-2).kind === kind) kind = kind === 'jump' ? 'duck' : 'jump'; last = kind; o.push({ d, kind }); } return o; }
/** Corredor sin gráficos: avanza según la cadencia y las acciones. */
export class Runner {
  constructor(lv, cpu = false) { Object.assign(this, { cfg: SPEED[lv], cpu, d: 0, v: 0, stun: 0, boost: 0, next: 0, wait: null, m: new Motion(), jumpAt: -9, duckAt: -9, end: 0, phase: 0, ok: 0, bad: 0 }); }
  /** Devuelve 'ok', 'bad', 'end' o ''. */
  step(t, dt, obs) {
    if (this.end) { this.v = Math.max(0, this.v - dt * 5); this.d += this.v * dt; this.phase += dt * this.v * 1.5; return ''; }
    const c = this.cfg; let ev = '', want = this.cpu ? c.cpu + Math.sin(t * .5 + this.cpu * 2) * .7 : c.auto + c.k * Math.min(5.5, this.m.cadence(t)); if (this.stun > t) want *= .3; else if (this.boost > t) want += 1.4;
    this.v += (want - this.v) * Math.min(1, dt * 3.5); this.d += this.v * dt; this.phase += dt * (2.5 + this.v * 1.35);
    if (!this.cpu) { this.jumpAt = this.m.jumpAt; this.duckAt = this.m.duckAt; }
    const o = obs[this.next]; if (o && this.cpu && !o['c' + this.cpu] && o.d - this.d < this.v * .28) { o['c' + this.cpu] = 1; if (Math.random() < .82) this[o.kind + 'At'] = t; }
    if (o && this.d >= o.d) { this.wait = { o, t }; this.next++; }
    // se juzga un poco después de pasar, para perdonar el retraso de la cámara
    if (this.wait) { const at = this[this.wait.o.kind + 'At'], T0 = this.wait.t; if (at > T0 - .75) { ev = 'ok'; this.ok++; this.boost = t + .8; this.wait = null; } else if (t > T0 + .32) { ev = 'bad'; this.bad++; this.stun = t + 1; this.wait = null; } }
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
  const { g, put } = kit(), W = 1.7, X = i => (i - (n - 1) / 2) * W, far = 62, goff = { value: 0 }, loff = Array.from({ length: n }, () => ({ value: 0 }));
  if (GFX.real) put(new T.CircleGeometry(2.4, 40), flat({ color: hot('#fff0c0', 6) }), -13, 13.5, -68, { cast: false, recv: false });
  put(new T.PlaneGeometry(170, 85), flat({ map: grad([0, '#2f8fff'], [.45, '#9fe0ff'], [.62, '#fff3cf'], [1, '#fff3cf']) }), 0, 14, -70, { cast: false, recv: false });
  const grass = tex(256, 256, (q, w, h) => { fill(q, w, h, '#62c24a'); fill(q, w, h / 2, '#54b340'); grain(q, w, h, 7000, ['#2c7a26', '#b6f08a'], .3, 4); }, 16, 17), gm = put(new T.PlaneGeometry(130, 136), lam({ map: grass, fx: { ground: 1, off: goff } }), 0, -.02, -20, { cast: false, rot: [-Math.PI / 2, 0, 0] });
  for (const [x, z, s, c] of [[-26, -58, 13, '#7fcf8c'], [6, -64, 16, '#9bdcae'], [34, -60, 14, '#7fcf8c']]) put(ball, lam({ color: c }), x, -3, z, { sc: [s, s * .62, s * .5], cast: false });
  const lane = i => tex(128, 512, (q, w, h) => { fill(q, w, h, ['#e2613f', '#d9552f'][i % 2]); grain(q, w, h, 6000, ['#7a1f10', '#ffc6a6'], .3, 3); q.fillStyle = '#fff'; q.fillRect(0, 0, 5, h); q.fillRect(w - 5, 0, 5, h); q.fillStyle = 'rgba(255,255,255,.32)'; q.fillRect(w * .3, 0, w * .4, 14); }, 1, 12.5);
  const lanes = Array.from({ length: n }, (_, i) => { const m = put(new T.PlaneGeometry(W, 100), lam({ map: lane(i), roughness: .7, fx: { ground: .55, off: loff[i] } }), X(i), 0, -20, { cast: false, rot: [-Math.PI / 2, 0, 0] }); return m; });
  const wood = lam({ color: '#ffffff' }), red = lam({ color: '#e8232f' }), blue = lam({ color: '#2f6bff' }), yel = lam({ color: '#ffd23f' }), post = new T.CylinderGeometry(.045, .045, 1, 10), box = new T.BoxGeometry(1, 1, 1);
  const sign = (up) => flat({ map: tex(128, 128, q => { q.fillStyle = up ? '#e8232f' : '#2f6bff'; q.beginPath(); q.arc(64, 64, 60, 0, 7); q.fill(); q.fillStyle = '#fff'; q.beginPath(); (up ? [[64, 20], [104, 66], [78, 66], [78, 106], [50, 106], [50, 66], [24, 66]] : [[64, 108], [104, 62], [78, 62], [78, 22], [50, 22], [50, 62], [24, 62]]).forEach((p, i) => i ? q.lineTo(...p) : q.moveTo(...p)); q.fill(); }), transparent: true }), su = sign(true), sd = sign(false);
  const hurdle = () => { const h = new T.Group(); for (const s of [-1, 1]) put(post, wood, s * .62, .24, 0, { sc: [1, .48, 1], to: h }); for (let k = 0; k < 6; k++) put(box, k % 2 ? wood : red, -.55 + k * .22, .42, 0, { sc: [.22, .15, .07], to: h }); put(new T.PlaneGeometry(.55, .55), su, 0, 1.25, 0, { cast: false, recv: false, to: h }); return h; };
  const bar = () => { const h = new T.Group(); for (const s of [-1, 1]) put(post, wood, s * .7, .78, 0, { sc: [1, 1.56, 1], to: h }); for (let k = 0; k < 6; k++) put(box, k % 2 ? yel : blue, -.6 + k * .24, 1.38, 0, { sc: [.24, .4, .1], to: h }); put(new T.PlaneGeometry(.55, .55), sd, 0, 1.95, 0, { cast: false, recv: false, to: h }); return h; };
  const proto = { jump: hurdle(), duck: bar() }, things = lanes.map((_, i) => obs.map(o => { const m = proto[o.kind].clone(); m.position.x = X(i); g.add(m); return m; }));
  const flag = tex(256, 64, (q, w, h) => { fill(q, w, h, '#fff'); q.fillStyle = '#2b0b1e'; for (let y = 0; y < 2; y++) for (let x = 0; x < 8; x++) if ((x + y) % 2) q.fillRect(x * 32, y * 32, 32, 32); }), goals = lanes.map((_, i) => { const q = new T.Group(); q.position.x = X(i); put(new T.PlaneGeometry(W, .9), lam({ map: flag }), 0, .012, 0, { cast: false, rot: [-Math.PI / 2, 0, 0], to: q }); for (const s of [-1, 1]) put(post, red, s * W / 2, 1.5, 0, { sc: [1.4, 3, 1.4], to: q }); put(box, lam({ map: flag }), 0, 2.8, 0, { sc: [W, .5, .12], to: q }); g.add(q); return q; });
  const rockG = new T.IcosahedronGeometry(1, 2), rockM = lam({ color: '#b98d6c', roughness: .92, fx: { rock: 1.5, off: goff } }), pondG = new T.CircleGeometry(1, 48).scale(2.2, 1.6, 1), pondM = GFX.real && water({ shore: 'clamp((1.-length(vU-.5)*2.+(ns(vec3(p*1.7,1.))-.5)*.22)*1.3,0.,1.)', off: goff, sand: '#c9a878', deep: '#1a7f8c', sun: [-13, 13.5, -68] }), fireG = new T.PlaneGeometry(.7, 1.1), fireM = flame(), flagG = new T.PlaneGeometry(.9, .7, 14, 1), cloths = ['#e8232f', '#2f6bff', '#ffd23f'].map(color => lam({ color, side: T.DoubleSide, fx: { sss: 1.2, wave: 1 } })), glowM = new T.MeshBasicMaterial({ color: '#ff8a30', transparent: true, opacity: .55, depthWrite: false, blending: T.AdditiveBlending, map: tex(64, 64, q => { const a = q.createRadialGradient(32, 32, 0, 32, 32, 32); a.addColorStop(0, '#fff'); a.addColorStop(1, '#000'); q.fillStyle = a; q.fillRect(0, 0, 64, 64); }) });
  const side = [], trunk = lam({ color: '#8a5a33' }), leaf = ['#2f9e4f', '#48b85a', '#1f8a55'].map(c => lam({ color: c, flatShading: !GFX.real, fx: { sss: .5, rock: .8, off: goff } })), cone = new T.ConeGeometry(1, 1.8, 7), edge = n * W / 2;
  for (let i = 0; i < 26; i++) { const q = new T.Group(), s = i % 2 ? 1 : -1, far2 = i % 4 > 1; if (GFX.real && i % 13 === 7) { put(pondG, pondM, 0, .004, 0, { cast: false, recv: false, rot: [-Math.PI / 2, 0, 0], to: q }); for (let k = 0; k < 9; k++) { const a = k * .7 + i, z = .16 + (k * 5 % 4) * .07; put(rockG, rockM, Math.cos(a) * 2.05, z * .3, Math.sin(a) * 1.45, { sc: [z * 1.4, z, z], rot: [k, a, 0], to: q }); } q.position.x = s * (edge + 2.9); } else if (GFX.real && i % 5 === 3) { put(post, trunk, 0, .55, 0, { sc: [1.5, 1.1, 1.5], to: q }); for (const a of [0, Math.PI / 2]) put(fireG, fireM, 0, 1.5, 0, { cast: false, recv: false, rot: [0, a, 0], to: q }); put(new T.PlaneGeometry(2.2, 2.2), glowM, 0, .02, 0, { cast: false, recv: false, rot: [-Math.PI / 2, 0, 0], to: q }); q.position.x = s * (edge + .75); } else if (GFX.real && i % 6 === 4) { const k = 1.4 + (i % 4) * .5; for (const [x, y, z] of [[0, 1.5, 0], [s * 1.5, 1, .8], [s * 1.1, 1.9, -1]]) put(rockG, rockM, x * k, y * k * .4, z * k, { sc: [k * .95, y * k * .85, k * .8], rot: [0, x + i, 0], to: q }); q.position.x = s * (edge + 8.5); } else if (i % 5 === 0) { put(post, wood, 0, 1.2, 0, { sc: [1.2, 2.4, 1.2], to: q }); if (GFX.real) { const f = put(flagG, cloths[i % 3], s < 0 ? -.45 : .45, 2, 0, { to: q }); if (s < 0) f.scale.x = -1; } else put(box, [red, blue, yel][i % 3], s * .45, 2, 0, { sc: [.9, .7, .05], to: q }); q.position.x = s * (edge + .9); } else { const k = .8 + (i * 7 % 5) * .18; put(new T.CylinderGeometry(.13, .18, .8, 8), trunk, 0, .4, 0, { to: q }); put(cone, leaf[i % 3], 0, 1.5 * k, 0, { sc: k, to: q }); put(cone, leaf[(i + 1) % 3], 0, 2.35 * k, 0, { sc: k * .72, to: q }); q.position.x = s * (edge + (far2 ? 6 : 2.6) + (i * 13 % 7) * .35); } q.userData.o = i * far / 26; g.add(q); side.push(q); }
  return { g, X, fog: ['#dff3ff', GFX.real ? 34 : 26, GFX.real ? 80 : 66], sun: GFX.real ? ['#ffe2ae', 3.4, [-5, 4.6, -7]] : ['#fff3d8', 2.8, [-4, 7, 4]], amb: ['#ffffff', '#8fce7a', GFX.real ? 2.4 : 1.7], look: { mirror: true, fogC: '#ffe9c4', fogK: [.0055, .3, 14], sunAt: [-13, 13.5, -68], shafts: .3, exposure: .92 },
    move(rs, avg, z) { gm.material.map.offset.y = avg / 8 % 1; goff.value = -avg; side.forEach(q => { q.position.z = 7 - ((q.userData.o - avg) % far + far) % far; }); rs.forEach((r, i) => { lanes[i].material.map.offset.y = r.d / 8 % 1; loff[i].value = -r.d; things[i].forEach((m, k) => { const q = z[i] - (obs[k].d - r.d); m.position.z = q; m.visible = q > -48 && q < z[i] + 1.3; }); const e = z[i] - (LEN - r.d); goals[i].position.z = e; goals[i].visible = e > -55 && e < 8; }); } };
}

/** x: utilidades de main.js (partida, marcadores, resultados). */
export function raceMode(x) {
  const what = { id: 'race', mode: 'race', name: 'Carrera' };
  async function start() {
    const buffer = await renderLoop('electro'), ps = x.players(), solo = ps.length === 1, pool = x.chars().filter(c => !ps.includes(c)).sort(() => Math.random() - .5), cast = solo ? [pool[0] || ps[0], ps[0], pool[1] || ps[0]] : ps, hum = solo ? [1] : ps.map((_, i) => i);
    const obs = course(), rs = cast.map((_, i) => { const h = hum.indexOf(i); return h < 0 ? new Runner(x.levels()[0], i + 1) : new Runner(x.levels()[h]); }), w = world(cast.length, obs); let said = 0, done = 0, first = 0;
    const G = x.match(cast, { kind: 'race', what, hum, again: start, player: new Player(buffer, { lead: 4, ticks: true, loop: true }), person(p, f, t) { const r = rs[G.ps.indexOf(p)]; r.m.see(f, t, r.cfg.ease); }, tick });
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
          const o = obs[r.next]; if (o && !o['w' + i] && o.d - r.d < r.v * 1.15) { o['w' + i] = 1; say('perfect', o.kind === 'jump' ? '¡SALTA!' : '¡AGÁCHATE!'); beep(0, o.kind === 'jump' ? 880 : 330, .07); } }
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
  return { what, start, warm: () => renderLoop('electro') };
}

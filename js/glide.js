// Deslizarse: Esquí y surf (inclinarse, agacharse y saltar) y Vuela (batir los brazos y pasar por aros). De 1 a 2 jugadores.
import * as T from '../vendor/three.module.js';
import { tex, lam, flat, fill, ball } from './scenes.js';
import { GFX, hot, NOISE } from './gfx.js';
import { venue, whereOf, mat, ground, forest, stone, rockGeo, cloudMat, balloon } from './venues.js';
import { J, poseFromAngles } from './body.js';
import { renderLoop, beep, sfx } from './music.js';
import { open, clamp, rnd, pick, BOX, FLAT, COLS, clap, thud } from './arena.js';

const cyl = new T.CylinderGeometry(1, 1, 1, 16), cone = new T.ConeGeometry(1, 1.8, 9), FAR = 78, RIDE = poseFromAngles({ lR: [16, 2, .5, -.3], lL: [16, 2, .5, -.3], aR: [38, 60, .7, 1], aL: [38, 60, .7, 1] }), WING = poseFromAngles({ aR: [88, 88], aL: [88, 88], lR: [10, 6], lL: [10, 6] }), secs = s => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;
/** Hoja de palmera: sale del centro y cae hacia la punta. */
const PALM = new T.PlaneGeometry(1.5, .42, 8, 2).rotateX(-Math.PI / 2).translate(.75, 0, 0); { const a = PALM.attributes.position; for (let i = 0; i < a.count; i++) { const u = a.getX(i) / 1.5; a.setY(i, .28 * Math.sin(u * 2.6) - .55 * u * u - Math.abs(a.getZ(i)) * .35); a.setZ(i, a.getZ(i) * (1.15 - u) * Math.min(1, .3 + u * 3)); } PALM.computeVertexNormals(); }
/** Giro entre −1 y 1: inclinar el cuerpo o dar un paso al lado, con zona muerta en el centro. */
export const steer = (m, ease = 1) => { const v = m.lean / (.3 * ease) + m.off / (.75 * ease), a = Math.max(0, Math.abs(v) - .22) / .78; return Math.sign(v) * Math.min(1, a); };
const ringTex = () => tex(64, 64, q => { const a = q.createRadialGradient(32, 32, 0, 32, 32, 32); a.addColorStop(0, 'rgba(255,255,255,.95)'); a.addColorStop(1, 'rgba(255,255,255,0)'); q.fillStyle = a; q.fillRect(0, 0, 64, 64); });
/** Estela de partículas (nieve, espuma) de cada jugador. */
class Spray {
  constructor(g, color, n = 26) { const map = ringTex(); this.a = Array.from({ length: n }, () => { const s = new T.Sprite(new T.SpriteMaterial({ map, color, transparent: true, opacity: 0, depthWrite: false })); g.add(s); return { s, t: 9 }; }); this.i = 0; this.w = 0; }
  puff(x, y, z, k, side = 0) { const q = this.a[this.i++ % this.a.length]; q.t = 0; q.p = [x, y, z]; q.v = [side * rnd(1, 2.6) + rnd(-.5, .5), rnd(.8, 2) * k, rnd(1.5, 3)]; q.k = k; }
  step(dt) { for (const q of this.a) { q.t += dt; const u = q.t / .6; q.s.visible = u < 1; if (u < 1) { q.s.position.set(q.p[0] + q.v[0] * q.t, q.p[1] + q.v[1] * q.t - 3 * q.t * q.t, q.p[2] + q.v[2] * q.t); q.s.scale.setScalar((.16 + u * .5) * q.k); q.s.material.opacity = .8 * (1 - u); } } }
}

// ---------- Esquí y surf
const LEN = 640;
/** Recorrido: puertas, rampas, obstáculos y monedas. x va de −1 a 1. */
export function course(lv, len = LEN) {
  const step = { facil: 25, normal: 21, dificil: 18 }[lv], o = []; let d = 42, x = 0, i = 0; while (d < len - 24) {
    const q = i % 5 === 3 ? 'ramp' : i % 5 === 1 ? 'rock' : 'gate', reach = { facil: .75, normal: 1, dificil: 1.25 }[lv];
    if (q === 'gate') { x = clamp(x + pick([-1, 1]) * rnd(.4, reach), -.72, .72); o.push({ d, k: 'gate', x }); for (let j = 1; j < 3; j++) o.push({ d: d + j * 3, k: 'coin', x }); } else if (q === 'ramp') { x = clamp(x + rnd(-.45, .45), -.6, .6); o.push({ d, k: 'ramp', x }); for (let j = 0; j < 4; j++) o.push({ d: d + 5 + j * 2.6, k: 'coin', x, h: 1.05 }); d += 8; } else { const r = clamp(x + rnd(-.15, .15), -.6, .6); o.push({ d, k: 'rock', x: r }); if (lv === 'dificil') o.push({ d: d + 2, k: 'rock', x: r > 0 ? r - 1.1 : r + 1.1 }); x = r > 0 ? clamp(r - .8, -.7, .7) : clamp(r + .8, -.7, .7); o.push({ d: d + .1, k: 'coin', x }); }
    d += step * rnd(.9, 1.15); i++; } return o;
}
const WORLD = {
  nieve: { name: 'Esquí en la nieve', music: 'pista', fog: '#e6f1ff', gate: ['#e8232f', '#2f6bff'], spray: '#ffffff',
    prop(i, put, q, tree, rk) { if (i % 7 === 3) { put(rk[i % 3], rk.m, 0, .35, 0, { sc: [1.3, .95, 1.05], rot: [0, i, 0], to: q }); put(ball, rk.w, 0, .92, 0, { sc: [.9, .38, .75], to: q }); return; } tree(q, i % 2 ? 'abeto0n' : 'abeto1n', 3.2 + (i * 7 % 5) * .75); },
    rock(put, q, rk) { put(rk[0], rk.m, 0, .3, 0, { sc: [.8, .72, .6], to: q }); put(rk[1], rk.m, .52, .18, .1, { sc: [.42, .4, .4], to: q }); put(ball, rk.w, -.05, .82, 0, { sc: [.48, .16, .36], to: q }); } },
  mar: { name: 'Surf en el mar', music: 'ola', fog: '#d6f4ff', gate: ['#ff8a1f', '#ffd23f'], spray: '#ffffff',
    prop(i, put, q, tree, rk) { const s = rk.s, t = lam({ color: '#8a5a33' }), l = lam({ color: '#2f9e4f', side: T.DoubleSide, fx: { sss: .8 } }); if (i % 4 === 2) { const c = COLS[i % 4]; put(BOX, lam({ color: '#ffffff', roughness: .4 }), 0, .3, 0, { sc: [.9, .5, 2.2], to: q }); put(cyl, t, 0, 1.7, 0, { sc: [.05, 2.6, .05], to: q }); const v = put(new T.CircleGeometry(1.5, 3), lam({ color: c, side: T.DoubleSide }), .5, 1.8, 0, { to: q }); v.scale.x = .7; return; } put(ball, s, 0, -.25, 0, { sc: [2.1, .7, 1.7], to: q }); if (i % 4 === 1) { put(rk[1], rk.m, .4, .7, 0, { sc: [1, 1.1, .85], to: q }); return; } put(cyl, t, .1, 1.5, 0, { sc: [.11, 2.8, .11], rot: [0, 0, -.12], to: q }); for (let k = 0; k < 7; k++) put(PALM, l, .27, 2.85, 0, { rot: [0, k * Math.PI * 2 / 7, 0], to: q }); },
    rock(put, q, rk) { const f = lam({ color: '#ffffff', transparent: true, opacity: .8 }); put(rk[0], rk.m, 0, .25, 0, { sc: [.8, .95, .65], to: q }); put(rk[2], rk.m, .5, .1, .1, { sc: [.46, .5, .42], to: q }); put(cyl, f, .1, .015, 0, { sc: [1.05, .02, .8], to: q, cast: false }); } },
};
const ACC = { facil: [8.5, 13], normal: [10, 15.5], dificil: [11.5, 18] };
function slope(id, n, W, HW, X, obs) {
  const half = (n - 1) / 2 * (HW * 2 + 1) + HW, snow = id === 'nieve', w = venue(whereOf('esqui', id), { far: 88, C: [0, 2.2, 6], floor: false, cap: 1.5 }, { sun: ['#fff0d0', 2.8, [-5, 7, 4]], look: { fogC: snow ? '#c6d0e2' : '#9fc0d6', fogK: [.0018, .25, 26] } }), { g, put } = w, tree = forest(put), rk = [1, 2, 3].map(i => rockGeo(i + 4)); rk.m = stone({ color: snow ? '#dfe6f0' : '#b9aa98' }); rk.w = lam({ color: '#ffffff', roughness: .9 }); rk.s = mat('arena', [3, 2], { roughness: 1 }, true);
  let mv; if (snow) mv = ground(put, 'nevado', 170, 110, { y: -.03, z: -40, tile: 5, color: '#f2f6ff' }).move; else { const m = sea(), S = put(new T.PlaneGeometry(170, 110), m, 0, -.03, -40, { cast: false, rot: FLAT }); void S; w.look.mirror = false; w.live = t => { m.uniforms.t.value = t; }; mv = d => { m.uniforms.d.value = d; }; }
  const groom = snow && tex(256, 256, (q, a, b) => { q.clearRect(0, 0, a, b); for (let i = 0; i < 32; i++) { q.fillStyle = i % 2 ? 'rgba(120,155,205,.2)' : 'rgba(255,255,255,.22)'; q.fillRect(i * 8, 0, 4, b); } }, HW * 2, 1);
  const lanes = [...Array(n).keys()].map(i => { if (snow) put(new T.PlaneGeometry(HW * 2 + .5, 110), new T.MeshBasicMaterial({ map: groom, transparent: true, depthWrite: false }), X(i), 0, -40, { cast: false, recv: false, rot: FLAT }); for (const s of [-1, 1]) put(new T.PlaneGeometry(snow ? .12 : .1, 110), new T.MeshBasicMaterial({ color: snow ? '#5b93dc' : '#ffffff', transparent: true, opacity: snow ? .9 : .55 }), X(i) + s * (HW + .25), .012, -40, { cast: false, recv: false, rot: FLAT }); return () => {}; });
  const mats = W.gate.map(c => lam({ color: c, roughness: .4, side: T.DoubleSide })), white = lam({ color: '#ffffff', roughness: .5 }), gold = new T.MeshStandardMaterial({ color: '#ffc21a', emissive: '#ff9d00', emissiveIntensity: .55, metalness: .3, roughness: .25 }), coinG = new T.CylinderGeometry(.2, .2, .05, 24).rotateX(Math.PI / 2), rampM = lam({ map: tex(128, 128, (q, w, h) => { fill(q, w, h, snow ? '#ff8a1f' : '#7df5e6'); q.fillStyle = '#fff'; for (let y = 0; y < 3; y++) { q.beginPath(); q.moveTo(20, y * 42 + 38); q.lineTo(64, y * 42 + 8); q.lineTo(108, y * 42 + 38); q.lineTo(108, y * 42 + 22); q.lineTo(64, y * 42 - 8); q.lineTo(20, y * 42 + 22); q.fill(); } }) });
  const make = { gate(q, k) { const m = mats[k % 2]; for (const s of [-1, 1]) { if (snow) { put(cyl, white, s * GATE, .75, 0, { sc: [.035, 1.5, .035], to: q }); put(BOX, m, s * (GATE + .3), 1.15, 0, { sc: [.6, .5, .03], to: q }); } else { put(ball, m, s * GATE, .28, 0, { sc: [.26, .32, .26], to: q }); put(cyl, white, s * GATE, .85, 0, { sc: [.03, .8, .03], to: q }); put(BOX, m, s * (GATE + .2), 1.1, 0, { sc: [.4, .3, .03], to: q }); } } }, coin(q) { put(coinG, gold, 0, .75, 0, { to: q }); }, ramp(q) { const r = put(BOX, rampM, 0, .3, -.2, { sc: [1.7, .1, 2.3], to: q }); r.rotation.x = .3; for (const s of [-1, 1]) put(BOX, white, s * .8, .28, -1.1, { sc: [.1, .7, .1], to: q }); }, rock(q) { W.rock(put, q, rk); } };
  let k = 0; const proto = {}, things = lanes.map((_, i) => obs.map(o => { const key = o.k + (o.k === 'gate' ? k++ % 2 : ''); if (!proto[key]) { const q = proto[key] = new T.Group(); make[o.k](q, k - 1); } const q = proto[key].clone(); q.position.set(X(i) + o.x * HW, o.h || 0, 9); q.visible = false; g.add(q); return q; }));
  const goal = lanes.map((_, i) => { const q = new T.Group(); for (const s of [-1, 1]) put(cyl, white, s * HW, 1.7, 0, { sc: [.09, 3.4, .09], to: q }); put(BOX, lam({ map: tex(512, 64, (c, w, h) => { fill(c, w, h, '#fff'); c.fillStyle = '#2b0b1e'; for (let y = 0; y < 2; y++) for (let x = 0; x < 16; x++) if ((x + y) % 2) c.fillRect(x * 32, y * 32, 32, 32); }) }), 0, 3.2, 0, { sc: [HW * 2, .6, .12], to: q }); q.position.x = X(i); g.add(q); return q; });
  const side = []; for (let i = 0; i < 26; i++) { const q = new T.Group(), s = i % 2 ? 1 : -1; W.prop(i, put, q, tree, rk); q.position.x = s * (half + 2.2 + (i * 5 % 7) * (i % 4 > 1 ? 1.7 : .35)); q.userData.o = i * FAR / 26; g.add(q); side.push(q); }
  return Object.assign(w, { fog: [W.fog, 60, 160], things,
    move(ps, avg, t) { mv(avg); side.forEach(q => { q.position.z = 8 - ((q.userData.o - avg) % FAR + FAR) % FAR; }); ps.forEach((p, i) => { lanes[i](p.d); things[i].forEach((q, j) => { const z = p.d - obs[j].d; q.position.z = z; q.visible = z > -FAR && z < 5 && !p.got.has(j); if (obs[j].k === 'coin') q.rotation.y = t * 3 + j; }); goal[i].position.z = p.d - LEN; goal[i].visible = p.d - LEN > -FAR && p.d - LEN < 6; }); } });
}
const GATE = .95;
/** Mar abierto que avanza hacia la cámara: olas, brillo del cielo y espuma. */
function sea() {
  return new T.ShaderMaterial({ uniforms: { t: { value: 0 }, d: { value: 0 } }, vertexShader: 'varying vec3 w; void main(){ vec4 p=modelMatrix*vec4(position,1.); w=p.xyz; gl_Position=projectionMatrix*viewMatrix*p; }', fragmentShader: `varying vec3 w; uniform float t,d; ${NOISE}
    float h(vec2 p){ return ns(vec3(p*.55,t*.45))*.55+ns(vec3(p*vec2(1.3,2.1)+7.,t*.8))*.3+ns(vec3(p*vec2(3.6,5.2),t*1.3))*.15; }
    void main(){ vec2 p=vec2(w.x,w.z-d); vec3 V=cameraPosition-w; float L=length(V); V/=L; float e=.09, a=h(p), k=1.5/(1.+L*.05); vec3 n=normalize(vec3((a-h(p+vec2(e,0.)))*k/e*.4,1.,(a-h(p+vec2(0.,e)))*k/e*.4)); float F=.03+.97*pow(1.-max(0.,dot(n,V)),5.); vec3 r=reflect(-V,n);
      vec3 sky=mix(vec3(.42,.62,.82),vec3(.07,.2,.48),clamp(r.y*1.6,0.,1.)), c=mix(vec3(.004,.07,.14),vec3(.02,.3,.36),smoothstep(.35,.85,a)); c=mix(c,sky,min(F,.75)); c+=vec3(1.,.95,.8)*pow(max(0.,dot(r,normalize(vec3(-.5,.75,-.6)))),180.)*2.;
      float f=smoothstep(.72,.86,a+.12*ns(vec3(p*9.,t)))*smoothstep(46.,8.,L); c=mix(c,vec3(.85,.93,.96),f*.75); gl_FragColor=vec4(c,1.); ${GFX.real ? '' : '\n#include <colorspace_fragment>\n'} }` });
}
export function rideMode(x) {
  const what = { id: 'esqui', mode: 'esqui', name: 'Esquí y surf', cat: 'accion', max: 2, opt: { key: 'pista', title: 'Pista', items: [['nieve', 'Esquí en la nieve'], ['mar', 'Surf en el mar']] } };
  async function start() {
    const id = x.option(what), W = WORLD[id], music = await renderLoop(W.music), n = x.players().length, HW = n === 1 ? 3 : 2.4, X = i => (i - (n - 1) / 2) * (HW * 2 + 1), obs = course(x.levels()[0]), w = slope(id, n, W, HW, X, obs), view = { pos: n === 1 ? [0, 2.7, 5.2] : [0, 3.3, 7.6], look: [0, .9, -5] }, LIM = 95;
    const A = open(x, what, start, { world: w, view, music, name: W.name, wait: 'Inclínate para girar, agáchate para correr más y salta en las rampas', hold: 3, tick }), { ps, say, card, G } = A, V = p => ACC[p.lv]; let over = 0;
    const max = obs.reduce((s, o) => s + ({ gate: 3, coin: 1, ramp: 4 }[o.k] || 0), 0);
    ps.forEach((p, i) => { p.x = p.vx = p.y = p.vy = p.d = p.v = p.run = p.gates = p.falls = p.jumps = 0; p.got = new Set(); p.hurt = -9; p.used = -9; p.fly = null; p.spray = new Spray(w.g, W.spray); const col = lam({ color: COLS[i], roughness: .25 }), wh = lam({ color: '#ffffff', roughness: .3 }); p.gear = new T.Group(); if (id === 'nieve') for (const s of [0, 1]) { const q = new T.Group(); w.put(BOX, col, 0, 0, -.1, { sc: [.1, .035, 1.55], to: q }); const tip = w.put(BOX, wh, 0, .07, -.95, { sc: [.1, .03, .28], to: q }); tip.rotation.x = .55; p.gear.add(q); } else { const b = w.put(ball, col, 0, 0, -.05, { sc: [.3, .045, 1.05], to: p.gear }); void b; w.put(ball, wh, 0, .012, -.05, { sc: [.09, .045, .98], to: p.gear }); w.put(BOX, wh, 0, -.1, .7, { sc: [.03, .2, .2], to: p.gear }); } w.g.add(p.gear); card(p, 0, ''); });
    G.info = () => ({ obs, HW, LEN });
    function tick(t, dt) {
      if (over && t > over) return finish(); if (t < 0) dt = 0; const pos = () => [...ps].sort((a, b) => (a.end ?? 999) - (b.end ?? 999) || b.d - a.d);
      for (const p of ps) {
        const m = p.m, hurt = t - p.hurt < .9, s = p.end || t < 0 ? 0 : steer(m, p.lv === 'facil' ? .85 : 1), low = m.ducking && !p.fly, [v0, v1] = V(p), want = p.end ? 0 : hurt ? v0 * .35 : low ? v1 : v0; p.v += (want - p.v) * (1 - Math.exp(-dt / (hurt ? .12 : p.end ? .6 : 1.1))); const d0 = p.d; p.d += p.v * dt;
        let help = 0; if (p.lv === 'facil' && Math.abs(s) < .35) { const nx = obs.find((o, j) => o.d > p.d && o.d < p.d + 9 && o.k === 'gate' && !p.got.has(j)); if (nx) help = clamp((nx.x * HW - p.x) * .5, -.35, .35); } p.vx += ((s + help) * HW * (p.fly ? .7 : 1.25) - p.vx) * (1 - Math.exp(-dt / .16)); p.x = clamp(p.x + p.vx * dt, -HW + .1, HW - .1);
        if (p.fly) { p.fly.t += dt; const u = p.fly.t / p.fly.T; p.y = u < 1 ? p.fly.h * 4 * u * (1 - u) + .45 * (1 - u) : 0; if (!p.fly.trick && u > .1 && t - m.at.arms < .15) { p.fly.trick = true; p.pts += 2; say(p, 'gold', '¡TRUCO!', '+2, brazos arriba en el aire'); sfx.gold(); card(p, p.pts, spd(p)); } if (u >= 1) { p.fly = null; thud(.5); for (let k = 0; k < 8; k++) p.spray.puff(X(p.i) + p.x, .1, .1, 1.3, pick([-1, 1])); } } else p.y = m.air && !p.end ? Math.max(0, m.rise) * .5 : 0;
        if (m.jumpAt > p.used && p.fly && !p.fly.big && p.fly.t < .4) { p.fly.big = true; p.fly.h = 1.25; p.fly.T = 1.35; p.used = m.jumpAt; boost(p); }
        obs.forEach((o, j) => {
          if (o.d <= d0 || o.d > p.d) return; const dx = Math.abs(o.x * HW - p.x);
          if (o.k === 'gate') { if (dx < GATE) { p.gates++; p.run++; p.pts += 3; sfx.hit(p.run, .6); say(p, p.run > 4 ? 'perfect' : 'super', p.run > 1 ? `¡${p.run} PUERTAS!` : '¡PUERTA!', '+3'); } else { p.run = 0; sfx.miss(); say(p, 'miss', 'Puerta fallada', o.x * HW > p.x ? 'Inclínate más a la derecha' : 'Inclínate más a la izquierda'); } }
          else if (o.k === 'coin') { if (dx < .62 && Math.abs(p.y - (o.h || 0)) < (o.h ? .75 : .8)) { p.got.add(j); p.pts++; beep(0, 1180, .08, .1); beep(.06, 1560, .1, .1); } }
          else if (o.k === 'ramp') { if (dx < 1) { const big = t - m.jumpAt < .55 && m.jumpAt > p.used; if (big) p.used = m.jumpAt; p.fly = { t: 0, T: big ? 1.35 : .7, h: big ? 1.25 : .35, big }; if (big) boost(p); else say(p, 'good', '¡Salta!'); } }
          else if (dx < .82 && p.y < .75 && !hurt) { p.hurt = t; p.falls++; p.run = 0; p.vx = (p.x >= o.x * HW ? 1 : -1) * 3; thud(1.1); sfx.miss(); say(p, 'miss', id === 'mar' ? '¡Al agua!' : '¡Porrazo!', 'Esquiva las rocas inclinándote'); }
          card(p, p.pts, spd(p));
        });
        if (!p.end && p.d >= LEN) { p.end = t; clap(1.5); sfx.gold(); x.stage.burst(50); const r = pos().indexOf(p) + 1; say(p, 'gold', n > 1 ? `¡${r}.º EN LA META!` : '¡META!', secs(t)); } if (!p.end) { p.st.textContent = spd(p); }
        const wob = id === 'mar' ? Math.sin(t * 2.4 + p.i) * .05 : 0, sh = hurt ? Math.sin((t - p.hurt) * 34) * .07 : 0, X0 = X(p.i) + p.x + sh, up = id === 'mar' ? .1 : .055; x.stage.runner(p.i, A.live(p, RIDE), X0, p.y + up + wob, 0); feet(p, up, wob); p.spray.w += dt * p.v * (low ? 2.2 : 1.2) * (1 + Math.abs(p.vx) * .4) * (p.fly ? 0 : 1); while (p.spray.w > 1.6) { p.spray.w -= 1.6; p.spray.puff(X0 + rnd(-.2, .2), .06, .5, id === 'mar' ? 1.2 : .9, Math.abs(p.vx) > .8 ? -Math.sign(p.vx) : pick([-1, 1]) * .5); } p.spray.step(dt);
      }
      const avg = ps.reduce((s, p) => s + p.d, 0) / n; w.move(ps, avg, t); A.bar(Math.max(...ps.map(p => p.d)) / LEN); if (n === 1) { view.pos[0] += (ps[0].x * .55 - view.pos[0]) * Math.min(1, dt * 4); view.look[0] = view.pos[0] * .7; view.pos[2] = 5.2 + (ps[0].v - 10) * .05; }
      if (!over && (t > LIM || ps.every(p => p.end))) { over = t + 1.8; if (t > LIM) A.big('¡Tiempo!'); }
    }
    const spd = p => `${Math.round(p.v * 4.2)} km/h`; function boost(p) { p.jumps++; p.pts += 4; sfx.gold(); say(p, 'perfect', '¡SALTAZO!', '+4'); }
    /** Los esquís siguen a cada pie; la tabla, al punto medio. */
    function feet(p, up, wob) { const j = p.av.joints, r = p.av.root.position, yaw = clamp(-p.vx * .09, -.45, .45); if (id === 'nieve') p.gear.children.forEach((q, i) => { const a = j[i ? 'anR' : 'anL']; q.position.set(a[0] + r.x, Math.max(.03, p.y + .03), r.z + a[2] - .05); q.rotation.set(p.fly ? .15 : 0, yaw, -yaw * .6); }); else { p.gear.position.set(r.x + (j.anL[0] + j.anR[0]) / 2, p.y + up - .05 + wob, r.z); p.gear.rotation.set(p.fly ? .22 : .06, yaw, -yaw * .8); } }
    function finish() { ps.forEach(p => { const best = LEN / (V(p)[0] + (V(p)[1] - V(p)[0]) * .45), tm = p.end ? clamp(1.35 - .35 * p.end / best, 0, 1) : 0; p.score = clamp(p.pts / (max * .85) * .75 + tm * .25 * Math.min(1, p.pts / (max * .4)), 0, 1) * 10000; }); A.end({ name: W.name, rec: p => p.pts, best: v => `${v} puntos`, unit: p => `${p.pts} puntos`, tip: ps.map(p => `${n > 1 ? x.nameOf(p) + ': ' : ''}${p.gates} puertas, ${p.jumps} ${p.jumps === 1 ? 'saltazo' : 'saltazos'} y ${p.falls} ${p.falls === 1 ? 'caída' : 'caídas'}${p.end ? `, en ${secs(p.end)}` : ''}.`).join(' ') }); }
  }
  return { what, start, warm: () => renderLoop(WORLD[x.option(what)].music) };
}

// ---------- Vuela
/** Alas: detecta brazos abiertos y aleteos a partir de la altura de las manos. */
export class Wings {
  constructor() { this.top = -1; this.low = 1; this.open = false; this.h = -.5; this.at = -9; this.n = 0; }
  /** Todo se mide en largos de brazo, para que un niño vuele igual que un adulto. */
  see(f, t) {
    const y = i => f.p[i * 3 + 1], X = i => f.p[i * 3], ok = f.v[J.wrL] > .35 && f.v[J.wrR] > .35; if (!ok) return 0; const seg = (a, b) => Math.hypot(X(a) - X(b), y(a) - y(b)), arm = Math.max(seg(J.shL, J.elL) + seg(J.elL, J.wrL), seg(J.shR, J.elR) + seg(J.elR, J.wrR)); this.arm = Math.max(arm, (this.arm || .3) * .9995); const K = clamp(this.arm / .5, .55, 1.15);
    const h = this.h = (y(J.wrL) + y(J.wrR) - y(J.shL) - y(J.shR)) / 2 / K, span = (X(J.wrR) - X(J.wrL)) / K; this.open = span > .72 && h > -.38;
    if (h > this.top) { this.top = h; this.tt = t; } this.low = Math.min(this.low, h); if (h > this.low + .13 && this.done) { this.done = false; this.top = h; this.tt = t; }
    if (!this.done && this.top > -.2 && this.top - h > .19) { const k = clamp((this.top - h) / Math.max(.05, t - this.tt) / 1.8, .55, 1.15); this.done = true; this.low = h; if (t - this.tt < .95) { this.at = t; this.n++; return k; } } return 0;
  }
}
const SPEED = { facil: 7.5, normal: 9, dificil: 10.5 }, RAD = { facil: 1.05, normal: .86, dificil: .72 }, FLY = 72;
/** Aros: d distancia, x de −1 a 1, y altura. El siguiente siempre queda a tiro. */
export function rings(lv) { const v = SPEED[lv], gap = { facil: 3, normal: 2.5, dificil: 2.1 }[lv], o = []; let t = 5, x = 0, y = 1.6; for (let i = 0; t < FLY - 1; i++) { o.push({ d: t * v, x, y, gold: i % 6 === 5, k: 'ring' }); x = clamp(x + pick([-1, 1]) * rnd(.25, .85), -.8, .8); y = clamp(y + rnd(-1.3, 1.2), .7, 4.1); t += gap * rnd(.92, 1.12); if (i > 2 && i % 4 === 3) o.push({ d: (t - gap * .5) * v, x: x > 0 ? x - 1 : x + 1, y: y + rnd(-.3, .3), k: 'storm' }); } return o; }
function heaven(n, HW, X, obs) {
  const w = venue('cabo', { far: 92, C: [0, 2.6, 6], floor: false, cap: 1.5, dim: 1.1 }, { sun: ['#ffe9bc', 2.8, [-4, 7, 4]], look: { fogC: '#e4dcb4', fogK: [.0035, .06, 18] } }), { g, put } = w, tree = forest(put, '#d8dcb0'), land = ground(put, 'pasto', 200, 120, { y: -7.2, z: -42, tile: 7, color: '#a9b06a' });
  const white = cloudMat(), dark = cloudMat(true), quad = new T.PlaneGeometry(1, .62), rk = [1, 2, 3].map(i => rockGeo(i + 8)), rm = stone({ color: '#d9cbb0' }), bolt = flat({ color: hot('#ffe14d', 2.5) }), side = [], e = (n - 1) / 2 * (HW * 2 + 1) + HW, B = [['#e8323a', '#fff3dc'], ['#1f7fd0', '#ffd23f'], ['#19a08a', '#fff3dc']];
  const cloud = (q, m, s) => { put(quad, m, 0, 0, 0, { sc: s * 3.4, to: q, cast: false, recv: false }); };
  for (let i = 0; i < 40; i++) { const q = new T.Group(), s = i % 2 ? 1 : -1; if (i < 10) { cloud(q, white, .9 + (i % 5) * .35); q.position.set(s * (e + 3 + (i * 3 % 5) * 2.4), rnd(1.5, 6.5), 0); } else if (i < 16) { const b = new T.Group(); balloon(put, b, ...B[i % 3]); b.scale.setScalar(1.1); q.add(b); q.position.set(s * (e + 3.2 + (i * 5 % 4) * 2.2), rnd(.6, 3.6), 0); q.userData.f = i; } else if (i < 21) { put(rk[i % 3], rm, 0, 0, 0, { sc: [2.4, 1.7, 2], rot: [0, i, 0], to: q, cast: false }); q.position.set(s * (3 + i * 7 % 12), -7, 0); } else { tree(q, ['arbol0', 'arbol1', 'abeto0', 'abeto1'][i % 4], 3 + (i * 7 % 5) * .5); q.position.set(s * (1.5 + (i * 11 % 17) * 1.35), -7.2, 0); } q.userData.o = i * 13.7 % FAR; g.add(q); side.push(q); }
  const ringG = new T.TorusGeometry(1, .09, 12, 44), m1 = COLS.map(c => new T.MeshStandardMaterial({ color: c, emissive: c, emissiveIntensity: .45, roughness: .3 })), m2 = new T.MeshStandardMaterial({ color: '#ffc21a', emissive: '#ffb000', emissiveIntensity: .8, roughness: .2, metalness: .4 });
  const things = [...Array(n).keys()].map(i => obs.map(o => { const q = new T.Group(); if (o.k === 'ring') put(ringG, (o.gold ? m2 : m1[i]).clone(), 0, 0, 0, { to: q, recv: false }); else { cloud(q, dark, .62); const b = put(new T.ConeGeometry(.1, .7, 4), bolt, 0, -.75, .1, { rot: [Math.PI, 0, .25], to: q, cast: false }); void b; } q.position.set(X(i) + o.x * HW, o.y + 1, 9); q.visible = false; g.add(q); return q; }));
  return Object.assign(w, { things, fog: ['#d8cfa0', 60, 170],
    move(d, ps, t) { land.move(d); side.forEach(q => { if (q.userData.f) q.children[0].position.y = Math.sin(t * .7 + q.userData.f) * .25; q.position.z = 9 - ((q.userData.o - d) % FAR + FAR) % FAR; }); ps.forEach((p, i) => things[i].forEach((q, j) => { const z = d - obs[j].d; q.position.z = z; q.visible = z > -FAR && z < 5; const h = p.hit.get(j); if (obs[j].k === 'ring') { const u = h ? clamp((t - h) * 3, 0, 1) : 0, near = j === p.next ? 1 + Math.sin(t * 7) * .05 : 1; q.scale.setScalar(p.R * near * (1 + u * .7)); const m = q.children[0].material; m.transparent = u > 0; m.opacity = 1 - u; if (u === 1) q.visible = false; } })); } });
}
export function flyMode(x) {
  const what = { id: 'vuela', mode: 'vuela', name: 'Vuela', cat: 'accion', max: 2 };
  async function start() {
    const music = await renderLoop('vuela'), n = x.players().length, HW = n === 1 ? 2.9 : 2.2, X = i => (i - (n - 1) / 2) * (HW * 2 + 1), lv = x.levels()[0], obs = rings(lv), V = SPEED[lv], w = heaven(n, HW, X, obs), view = { pos: n === 1 ? [0, 3.2, 5.6] : [0, 3.4, 8.2], look: [0, 2.2, -6] };
    const A = open(x, what, start, { world: w, view, music, name: 'Vuela', wait: 'Abre los brazos para planear, bátelos para subir e inclínate para girar', hold: 4, tick, person: (p, f, t) => { const k = p.wg.see(f, t); if (k && t > -1 && !over) { p.vy = Math.min(4.6, Math.max(p.vy, .2) + 2.5 * k); p.beat = 1; beep(0, 170, .12, .12); } } }), { ps, say, card, G } = A; let over = 0; const max = obs.reduce((s, o) => s + (o.k === 'ring' ? (o.gold ? 2 : 1) : 0), 0);
    ps.forEach((p, i) => { p.x = p.vx = p.vy = 0; p.y = 1.6; p.R = RAD[p.lv]; p.wg = new Wings(); p.hit = new Map(); p.next = 0; p.run = p.top = p.ok = p.zaps = 0; p.beat = 0; const b = p.sail = new T.BufferGeometry(); b.setAttribute('position', new T.BufferAttribute(new Float32Array(36), 3)); b.setIndex([0, 1, 2, 0, 2, 3, 0, 3, 4, 6, 8, 7, 6, 9, 8, 6, 10, 9]); p.cloth = new T.Mesh(b, lam({ color: COLS[i], side: T.DoubleSide, roughness: .6, fx: { sss: .9 } })); p.cloth.castShadow = true; p.cloth.frustumCulled = false; w.g.add(p.cloth); x.stage.shadows[i].visible = false; card(p, 0, ''); }); G.info = () => ({ obs, HW, V });
    function tick(t, dt) {
      if (over && t > over) return finish(); if (t < 0) dt = 0; const d = Math.max(0, t) * V, d0 = Math.max(0, t - dt) * V; w.move(d, ps, t); A.bar(t / FLY);
      for (const p of ps) {
        const zap = t - (p.zap ?? -9) < .8, s = over ? 0 : steer(p.m, p.lv === 'facil' ? .85 : 1), nx = obs.findIndex((o, j) => o.k === 'ring' && o.d > d && !p.hit.has(j)); p.next = nx; const o = obs[nx], near = o && o.d - d < V * 1.5 && p.lv !== 'dificil' ? (p.lv === 'facil' ? .5 : .2) : 0;
        p.vx += ((s * HW * 1.15 + (near && Math.abs(s) < .4 ? clamp((o.x * HW - p.x) * near * 2, -.8, .8) : 0)) - p.vx) * (1 - Math.exp(-dt / .2)); p.x = clamp(p.x + p.vx * dt, -HW, HW);
        const sink = zap ? -2.4 : p.wg.open ? -.75 : -1.9; p.vy += (sink - p.vy) * (1 - Math.exp(-dt / (p.vy > 0 ? .42 : .5))); if (t > 0 && !over) p.y += p.vy * dt; if (p.y < .1) { p.y = .1; p.vy = Math.max(p.vy, .4); } if (p.y > 4.7) { p.y = 4.7; p.vy = Math.min(0, p.vy); }
        obs.forEach((o, j) => {
          if (o.d <= d0 || o.d > d || over) return; const e = Math.hypot(o.x * HW - p.x, o.y - p.y); if (o.k === 'storm') { if (e < .95) { p.zap = t; p.zaps++; p.run = 0; thud(1); sfx.miss(); say(p, 'miss', '¡Tormenta!', 'Esquiva las nubes negras'); } return; }
          if (e < p.R + .12) { p.hit.set(j, t); p.ok++; p.run++; p.top = Math.max(p.top, p.run); p.pts += o.gold ? 2 : 1; sfx.hit(p.run, .7); if (o.gold) sfx.gold(); say(p, o.gold ? 'gold' : p.run > 4 ? 'perfect' : 'super', o.gold ? '¡ARO DE ORO!' : p.run > 2 ? `¡${p.run} SEGUIDOS!` : '¡ARO!', o.gold ? '+2' : ''); } else { p.run = 0; const a = o.y - p.y, b = o.x * HW - p.x; say(p, 'miss', 'Aro fallado', Math.abs(a) > Math.abs(b) ? (a > 0 ? 'Bate los brazos para subir' : 'Baja los brazos para bajar') : b > 0 ? 'Inclínate a la derecha' : 'Inclínate a la izquierda'); } card(p, p.pts, p.run > 2 ? `${p.run} seguidos` : '');
        });
        x.stage.runner(p.i, A.live(p, WING), X(p.i) + p.x + (zap ? Math.sin(t * 60) * .05 : 0), p.y + Math.sin(t * 2 + p.i) * .03, 0); sail(p); x.stage.shadows[p.i].visible = false;
      }
      if (n === 1) { const p = ps[0], k = Math.min(1, dt * 3.5); view.pos[0] += (p.x * .5 - view.pos[0]) * k; view.pos[1] += (p.y * .8 + 1.9 - view.pos[1]) * k; view.look[0] = view.pos[0] * .8; view.look[1] = view.pos[1] - 1; } if (!over && t > FLY) { over = t + 1.6; A.big('¡Aterrizaje!'); clap(1.6); sfx.gold(); }
    }
    /** Alas de tela entre el brazo y la cadera. */
    function sail(p) { const j = p.av.joints, r = p.av.root.position, a = p.sail.attributes.position, z = .07; for (const [k, s] of [[0, 'L'], [6, 'R']]) { const S = j['sh' + s], E = j['el' + s], H = j['ha' + s], C = j['hip' + s], v = (q, i, dx = 0, dy = 0) => a.setXYZ(k + i, q[0] + r.x + dx, q[1] + r.y + dy, q[2] + r.z + z); const o = s === 'L' ? -1 : 1; v(S, 0); v(E, 1, 0, .02); v(H, 2, o * .12, .02); v(E.map((q, i) => (q + H[i]) / 2), 3, o * .04, -.36); v(C.map((q, i) => (q * 1.4 + E[i] * .6) / 2), 4, o * .06, .02); } a.needsUpdate = true; p.sail.computeVertexNormals(); }
    function finish() { x.stage.shadows.forEach((q, i) => { q.visible = i < n; }); ps.forEach(p => { p.score = clamp(p.pts / (max * .92), 0, 1) * 10000; }); A.end({ rec: p => p.pts, best: v => `${v} puntos`, unit: p => `${p.pts} puntos`, tip: ps.map(p => `${n > 1 ? x.nameOf(p) + ': ' : ''}${p.ok} aros, ${p.top} seguidos.`).join(' ') }); }
  }
  return { what, start, warm: () => renderLoop('vuela') };
}

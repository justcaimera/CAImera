// Muros: se acercan muros con la silueta de una postura; hay que adoptarla para pasar por el hueco. Cada fallo cuesta una vida.
import * as T from '../vendor/three.module.js';
import { lam, flat, fill, grain } from './scenes.js';
import { GFX, hot, flame } from './gfx.js';
import { venue, mat, slide } from './venues.js';
import { poseFromAngles, solve, REST, DEFAULT_DIMS } from './body.js';
import { fitPose, LEVELS } from './choreo.js';
import { renderLoop, Player, beep, sfx } from './music.js';
import { starsOf, earn } from './prizes.js';

const TOTAL = 20, LV = { facil: { lives: 4, ok: .68 }, normal: { lives: 3, ok: .64 }, dificil: { lives: 3, ok: .68 } }, PACE = { facil: [6.2, 4.2], normal: [5.4, 3.2], dificil: [4.6, 2.5] };
const two = (a, l, o) => ({ aR: a, aL: a, lR: l, lL: l, ...o }), flip = k => ({ aR: k.aL, aL: k.aR, lR: k.lL, lL: k.lR, lean: -(k.lean || 0) });
/** Posturas de frente, que una sola cámara distingue bien. Las primeras son más fáciles. */
const EASY = [two([90, 90], [6, 2]), two([152, 160], [18, 14]), two([170, 178], [6, 2]), two([90, 178], [16, 10]), two([130, 130], [30, 26]), two([50, -50], [16, 10]), { aR: [168, 174], aL: [14, 8], lR: [8, 3], lL: [8, 3] }, { aR: [90, 90], aL: [14, 8], lR: [8, 3], lL: [8, 3] }],
  HARD = [two([90, 2], [18, 12]), { aR: [90, 178], aL: [90, 2], lR: [16, 8], lL: [16, 8] }, { aR: [168, 174], aL: [90, 90], lR: [8, 3], lL: [26, 22] }, { aR: [140, 142], aL: [40, 40], lR: [26, 22], lL: [6, 2], lean: -8 }, two([120, 215], [12, 6]), { aR: [90, 90], aL: [90, 90], lR: [44, 42], lL: [2, 0], lean: -8 }, { aR: [165, 200], aL: [50, -50], lR: [22, 16], lL: [10, 4], lean: -6 }, two([90, 90], [44, 4]), { aR: [150, 155], aL: [90, 178], lR: [30, 26], lL: [8, 2], lean: 5 }];
/** Serie de posturas sin repetir la anterior: de fáciles a difíciles, unas reflejadas. */
export function course(n = TOTAL) { const o = []; let last = null; for (let i = 0; i < n; i++) { const set = Math.random() < (i - 3) / 11 ? HARD : EASY; let k; do k = set[Math.floor(Math.random() * set.length)]; while (k === last); last = k; const q = Math.random() < .5 ? k : flip(k); o.push({ k: q, p: poseFromAngles(q) }); } return o; }
const STUN = poseFromAngles({ aR: [60, 100, -.6], aL: [75, 60, -.6], lR: [20, 8, .5, -.4], lL: [22, 6, .2, -.6], lean: 8 }), COLS = ['#ff5a4f', '#2f6bff', '#19b8a6', '#ff9f2f', '#8a4fe0', '#f0428f'];

export const W = 2.24, H = 2.7, PX = 230;
/** Traza la silueta (con el margen m) en el lienzo de un muro. */
export function shape(g, o, m, col) {
  const X = p => (p[0] + W / 2) * PX, Y = p => (H - (p[1] - o.low)) * PX, k = o.k; g.strokeStyle = g.fillStyle = col; g.lineCap = g.lineJoin = 'round';
  const line = (ps, w) => { g.lineWidth = (w * k + m * 2) * PX; g.beginPath(); ps.forEach((p, i) => i ? g.lineTo(X(p), Y(p)) : g.moveTo(X(p), Y(p))); g.stroke(); };
  for (const s of 'LR') { line([o['hip' + s], o['kn' + s], o['an' + s]], .2); line([o['an' + s], [o['an' + s][0], o.low + .03, 0]], .22); line([o['sh' + s], o['el' + s], o['wr' + s], o['ha' + s]], .15); }
  g.lineWidth = (.2 * k + m * 2) * PX; g.beginPath(); [o.shL, o.shR, o.hipR, o.hipL].forEach((p, i) => i ? g.lineTo(X(p), Y(p)) : g.moveTo(X(p), Y(p))); g.closePath(); g.fill(); g.stroke(); line([o.chest, o.head], .16); g.beginPath(); g.arc(X(o.head), Y(o.head) - .02 * PX, (.17 * k + m) * PX, 0, 7); g.fill();
}
export const skeleton = (ref, d) => { const o = solve(ref.p, d); o.k = Math.max(.8, (d.torso + d.thigh + d.shin) / 1.34); return o; };
/** Tarjeta con la figura en blanco. */
export function icon(ref, col) { const c = document.createElement('canvas'), o = skeleton(ref, DEFAULT_DIMS), g = c.getContext('2d'); c.width = c.height = 300; g.fillStyle = col; g.fillRect(0, 0, 300, 300); g.translate(150 - W / 2 * PX * .5, 285 - H * PX * .5); g.scale(.5, .5); shape(g, o, 0, '#fff');
  // borde en los antebrazos, para que se lean por delante del cuerpo
  const clear = col.length > 7, arm = (h, w) => { const P = [o['el' + h], o['wr' + h], o['ha' + h]]; g.lineWidth = w * o.k * PX; g.beginPath(); P.forEach((p, i) => { const x = (p[0] + W / 2) * PX, y = (H - (p[1] - o.low)) * PX; i ? g.lineTo(x, y) : g.moveTo(x, y); }); g.stroke(); };
  for (const h of 'LR') { g.globalCompositeOperation = clear ? 'destination-out' : 'source-over'; g.strokeStyle = clear ? '#000' : col; arm(h, .235); g.globalCompositeOperation = 'source-over'; g.strokeStyle = '#fff'; arm(h, .15); const e = [o['sh' + h], o['el' + h]].map(p => [(p[0] + W / 2) * PX, (H - (p[1] - o.low)) * PX]); g.beginPath(); g.moveTo(...e[0]); g.lineTo(...e[1]); g.stroke(); }
  return c; }

class Wall {
  constructor(par) {
    this.c = document.createElement('canvas'); this.c.width = W * PX; this.c.height = H * PX; this.l = this.c.cloneNode(); this.t = new T.CanvasTexture(this.c); this.t.colorSpace = T.SRGBColorSpace; this.t.anisotropy = 8; this.lt = new T.CanvasTexture(this.l); const geo = new T.PlaneGeometry(W, H);
    this.g = new T.Group(); this.m = lam({ map: this.t, alphaTest: .5, roughness: .75, side: T.DoubleSide }); this.dark = lam({ map: this.t, alphaTest: .5, color: '#6d6276', roughness: .9, side: T.DoubleSide }); this.glow = new T.MeshBasicMaterial({ map: this.lt, transparent: true, depthWrite: false, fog: false });
    for (let i = 4; i >= 0; i--) { const q = new T.Mesh(geo, i ? this.dark : this.m); q.position.set(0, H / 2, -i * .045); q.castShadow = !i; q.receiveShadow = true; this.g.add(q); } const r = new T.Mesh(geo, this.glow); r.position.set(0, H / 2, .012); this.g.add(r); par.add(this.g); this.g.visible = false; this.n = -1;
  }
  draw(n, ref, d) {
    this.n = n; const g = this.c.getContext('2d'), w = this.c.width, h = this.c.height, o = skeleton(ref, d), bh = h / 9, bw = w / 4; g.globalCompositeOperation = 'source-over'; fill(g, w, h, '#2b0b1e'); const col = new T.Color(COLS[n % COLS.length]), hs = {}; col.getHSL(hs);
    for (let y = 0; y < 9; y++) for (let x = -1; x < 5; x++) { g.fillStyle = `hsl(${hs.h * 360} ${hs.s * 88}% ${hs.l * 100 + ((x * 3 + y * 7) % 5 - 2) * 2.2}%)`; g.beginPath(); g.roundRect(x * bw + (y % 2) * bw / 2 + 2, y * bh + 2, bw - 4, bh - 4, 7); g.fill(); g.fillStyle = 'rgba(255,255,255,.2)'; g.fillRect(x * bw + (y % 2) * bw / 2 + 8, y * bh + 5, bw - 16, 4); }
    grain(g, w, h, 1800, ['#000', '#fff'], .14, 3); g.globalCompositeOperation = 'destination-out'; shape(g, o, .075, '#000'); this.t.needsUpdate = true;
    const q = this.l.getContext('2d'); q.globalCompositeOperation = 'source-over'; q.clearRect(0, 0, w, h); shape(q, o, .115, '#fff'); q.globalCompositeOperation = 'destination-out'; shape(q, o, .07, '#000'); this.lt.needsUpdate = true;
  }
}

function world(n) {
  const w = venue('claustro', { far: 34, C: [0, 1.7, 5], cap: 1.7, dim: 1.1, box: [12, 34] }, { sun: ['#fff0d2', 2.6, [-3, 7, 6]], look: { fogC: '#d8c7a0', fogK: [.004, .3, 12] } }), { g, put } = w, flatR = [-Math.PI / 2, 0, 0], L = 2.36, X = i => (i - (n - 1) / 2) * L, half = n * L / 2 + .15, box = new T.BoxGeometry(1, 1, 1);
  const bm = mat('volcan', [1, 13], { color: '#ffffff', roughness: .6 }, true); for (let i = 0; i < n; i++) put(new T.PlaneGeometry(L - .06, 34), bm, X(i), .03, -12, { cast: false, rot: flatR });
put(box, lam({ color: '#4a3d2c', roughness: .8 }), 0, -.29, -12, { sc: [half * 2, .6, 34], cast: false });
  const edge = flat({ color: hot('#ffd23f', 1.7) }); for (const s of [-1, 1]) put(box, edge, s * half, .03, -12, { sc: [.07, .07, 34], cast: false });
  const torch = new T.CylinderGeometry(.05, .035, .5, 8), iron = lam({ color: '#1c1714', roughness: .5 }), fire = []; for (let i = 0; i < 8; i++) { const q = new T.Group(); for (const s of [-1, 1]) { put(box, iron, s * (half + .16), .75, 0, { sc: [.05, 1.5, .05], to: q }); put(torch, iron, s * (half + .16), 1.65, 0, { to: q }); const f = put(new T.PlaneGeometry(.42, .7), flame(), s * (half + .16), 2.12, 0, { cast: false, recv: false, to: q }); fire.push(f); } g.add(q); q.userData.i = i; }
  const posts = g.children.filter(q => q.isGroup);
  return Object.assign(w, { X, L, move(d) { slide(bm, d / 2.6); posts.forEach((q, i) => { q.position.z = 1.5 - ((i * 4 - d) % 32 + 32) % 32; }); } });
}

/** x: utilidades de main.js (partida, marcadores, resultados). */
export function wallMode(x) {
  const what = { id: 'muros', mode: 'muros', name: 'Muros' };
  async function start() {
    const buffer = await renderLoop('muros'), cast = x.players(), n = cast.length, lv = x.levels()[0], [p0, p1] = PACE[lv], refs = course(), at = []; let sum = 5.5; for (let i = 0; i < TOTAL; i++) { at.push(sum); sum += p0 + (p1 - p0) * Math.min(1, i / 13); }
    const w = world(n), FAR = 17, G = x.match(cast, { kind: 'muros', what, again: start, player: x.clock(buffer, { lead: 3.5, ticks: true, loop: true }), person(p, f) { p.vis = f.v; }, tick }); G.at = at; G.refs = refs;
    x.stage.world(w, { pos: [0, 2.75, n > 2 ? 7.2 : n > 1 ? 5.6 : 4.7], look: [0, 1.05, -2.6] }); const card = (pic, k = 0) => { const b = x.$('ptCard'); b.hidden = !pic; if (pic) { if (b.firstChild !== pic) b.replaceChildren(pic, x.el('i')); b.lastChild.style.transform = `scaleX(${k})`; } }, stop = G.player.stop.bind(G.player); G.player.stop = () => { stop(); card(null); };
    x.$('multi').hidden = false; x.$('gScore').hidden = x.$('gStars').hidden = true; x.$('gName').textContent = 'Muros'; x.$('game').dataset.n = n; x.$('gWait').textContent = 'Copia la forma del hueco con todo el cuerpo';
    const chunk = new T.BoxGeometry(.3, .22, .16), ps = G.ps.map((p, i) => { p.i = i; p.ok = LV[p.lv].ok; p.lives = p.max = LV[p.lv].lives; p.pass = p.best = p.hold = 0; p.hurt = -9; p.fit = 0; p.walls = [new Wall(w.g), new Wall(w.g)]; p.walls.forEach(q => { q.g.position.x = w.X(i); }); p.bits = Array.from({ length: 14 }, () => { const m = new T.Mesh(chunk, lam({ color: '#ffffff' })); m.visible = false; m.castShadow = true; w.g.add(m); return m; }); return p; }), pics = refs.map((r, i) => icon(r, COLS[i % COLS.length]));
    let cur = 0, over = 0, was = 0, dist = 0; const say = (p, k, s, em) => x.feed(p, x.el('span', { className: k, textContent: s }), em ? x.el('em', { textContent: em }) : '');
    const hearts = p => { p.sc.textContent = `${p.pass}`; p.st.replaceChildren('♥'.repeat(p.lives), x.el('s', { textContent: '♥'.repeat(p.max - p.lives) })); p.st.setAttribute('aria-label', `${p.lives} vidas`); }; ps.forEach(hearts);
    /** Mejor encaje del jugador alrededor del momento T. */
    const best = (p, T0, ref, a = -.4, b = .25) => { let r = { s: 0, tip: 'Ponte donde te vea la cámara' }; for (const h of p.hist) if (h.t > T0 + a && h.t < T0 + b) { const q = fitPose(ref, h, LEVELS[p.lv]); if (q.s > r.s) r = q; } return r; };
    function crash(p, t) { const c = COLS[cur % COLS.length]; p.bits.forEach((m, i) => { m.visible = true; m.material.color.set(c); m.position.set(w.X(p.i) + (Math.random() - .5) * 1.5, .4 + Math.random() * 2, -.2); m.userData.v = [(Math.random() - .5) * 4, 1.5 + Math.random() * 3, -1 - Math.random() * 3]; m.userData.t = t; }); }
    function judge(t) {
      const T0 = at[cur], ref = refs[cur]; let good = 0;
      for (const p of ps) {
        if (p.lives <= 0) continue; const r = best(p, T0, ref); p.sumFit = (p.sumFit || 0) + r.s;
        if (r.s >= p.ok) { p.pass++; const top = r.s > .82; if (top) p.best++; good++; say(p, top ? 'perfect' : 'super', top ? '¡PERFECTO!' : '¡PASAS!'); }
        else { p.lives--; p.hurt = t; crash(p, t); say(p, 'miss', p.lives ? '¡Choque!' : '¡Eliminado!', r.tip); if (!p.lives) { p.outAt = t; p.fell = cur; p.sc.closest('.pl').classList.add('out'); } p.walls[cur % 2].g.visible = false; p.walls[cur % 2].hit = true; }
        hearts(p);
      }
      if (good) sfx.hit(Math.min(7, cur), .9); if (good < ps.filter(p => p.lives > 0 || p.outAt === t).length) sfx.miss(); if (good && ps.length === 1 && cur % 5 === 4) x.stage.burst(50); cur++;
      if (cur >= TOTAL || ps.every(p => p.lives <= 0)) { over = t + 1.8; card(null); if (cur >= TOTAL && good) { sfx.gold(); x.stage.burst(120); } }
    }
    const spanOf = i => (i ? at[i] - at[i - 1] : 5) * 1.25;
    function tick(t) {
      const dt = Math.min(.2, Math.max(0, t - was)); was = t; x.$('count').textContent = t < 0 && t > -3 ? Math.ceil(-t) : ''; if (t > 1.6 && x.$('gWait').textContent) x.$('gWait').textContent = ''; if (over && t > over) return finish();
      const lag = x.lag() + .27; if (!over && t > at[cur] + lag) judge(t);
      const ref = refs[cur]; if (!over && ref) { card(pics[cur], Math.max(0, Math.min(1, (at[cur] - t) / spanOf(cur)))); x.$('gFill').style.transform = `scaleX(${cur / TOTAL})`; const left = at[cur] - t; for (const s of [2, 1]) if (left < s * .5 && !G['b' + cur + s]) { G['b' + cur + s] = 1; beep(0, 520, .05, .05); } }
      const V = FAR / (over ? 4 : spanOf(cur)); dist += V * dt; w.move(dist);
      for (const p of ps) {
        const live = p.last && performance.now() - p.lastAt < 900, hurt = t - p.hurt, pose = hurt < .8 ? STUN : live ? p.view || p.last : REST; if (ref && live && p.lives > 0) { const f = fitPose(ref, { p: p.last, v: p.vis || new Float32Array(21).fill(1) }, LEVELS[p.lv]); p.fit = f.s; } else p.fit = 0;
        const out = p.lives <= 0 ? Math.min(1, Math.max(0, (t - p.outAt - .7) * 1.4)) : 0; x.stage.stand(p.i, pose, w.X(p.i), hurt < .8 ? .12 * Math.sin(hurt * Math.PI / .8) : -out * 3, hurt < .8 ? .35 * Math.sin(hurt * Math.PI / .8) : 0, true); x.stage.shadows[p.i].visible = out < .3;
        // cada carril alterna dos muros: el que llega y el siguiente
        for (const i of [cur - 1, cur, cur + 1]) { if (i < 0 || i >= TOTAL) continue; const q = p.walls[i % 2]; if (i === cur + 1 && q.n === i - 2 && t < at[i - 2] + .5) continue; if (i === cur - 1 && q.n !== i) continue; if (q.n !== i) { if (p.lives <= 0) { q.g.visible = false; continue; } q.draw(i, refs[i], x.stage.cast[p.i].d); q.hit = false; }
          const u = (at[i] - t) / spanOf(i), z = -u * FAR, wait = i === cur && t > at[i] && p.fit < p.ok; q.g.position.z = wait ? -.12 : z; q.g.visible = !q.hit && p.lives > 0 && u < 1.05 && z < 1.7; if (i === cur) { q.glow.color.set(p.fit >= p.ok ? '#7dff5a' : p.fit > p.ok * .72 ? '#ffd23f' : '#ffffff'); if (GFX.real) q.glow.color.multiplyScalar(1.5); } else q.glow.color.set('#ffffff'); }
        for (const m of p.bits) { if (!m.visible) continue; const v = m.userData.v; v[1] -= 9 * dt; m.position.x += v[0] * dt; m.position.y += v[1] * dt; m.position.z += v[2] * dt; m.rotation.x += dt * 6; m.rotation.z += dt * 4; if (m.position.y < -.5 || t - m.userData.t > 1.6) m.visible = false; }
      }
    }
    function finish() {
      const solo = n === 1; for (const p of ps) p.score = Math.round(10000 * Math.min(1, .78 * p.pass / TOTAL + .12 * p.best / Math.max(1, p.pass) * p.pass / TOTAL * 1.6 + (p.lives > 0 ? .06 + .04 * p.lives / p.max : 0))); const top = [...ps].sort((a, b) => b.score - a.score)[0], old = x.record('muros') || 0, rec = top.pass > old; if (rec) x.record('muros', top.pass); card(null);
      x.results({ name: `Muros: ${top.pass} de ${TOTAL}`, s: top.score, title: solo && top.lives > 0 ? (top.pass === TOTAL ? '¡Los has pasado todos!' : '¡Has llegado al final!') : undefined, best: rec ? `¡Nuevo récord! ${top.pass} muros` : `Récord: ${old} muros`, tip: solo ? `${top.best} ${top.best === 1 ? 'postura perfecta' : 'posturas perfectas'}. ${top.lives ? `Te han sobrado ${top.lives} ${top.lives === 1 ? 'vida' : 'vidas'}.` : 'Te has quedado sin vidas.'}` : ps.map(p => `${x.nameOf(p)}: ${p.best} perfectas`).join('. ') + '.', prizes: earn('muros', starsOf(top.score)), unit: (v, p) => solo ? v : `${p.pass} muros` });
    }
  }
  return { what, start, warm: () => renderLoop('muros') };
}

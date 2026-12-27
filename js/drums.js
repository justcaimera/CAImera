// Batería: tambores en el aire al ritmo de los temas del juego o de una canción de YouTube, a la que se le toma el pulso.
import * as T from '../vendor/three.module.js';
import { lam } from './scenes.js';
import { hot } from './gfx.js';
import { venue, mat } from './venues.js';
import { TRACKS, renderLoop, Player, audio, beep, sfx } from './music.js';
import { YTPlayer, parseLink } from './youtube.js';
import * as yts from './ytsearch.js';
import { ls } from './store.js';
import { Hands, spot, near } from './reflex.js';
import { open, clamp, BALL, Cue, clap } from './arena.js';

const lanes = (n, L) => i => (i - (n - 1) / 2) * L, cam = (n, a) => a[Math.min(n, 4) - 1];
/** Los cuatro golpes del set: caja, timbal y dos platos. s: lado; a: grados desde abajo; r: parte del brazo. */
export const PADS = [{ s: -1, a: 66, r: .84, name: 'caja' }, { s: 1, a: 66, r: .84, name: 'timbal' }, { s: -1, a: 134, r: .88, name: 'plato' }, { s: 1, a: 134, r: .88, name: 'plato' }];

/** Recta por mínimos cuadrados: [pendiente, origen]. */
function line(P) { const n = P.length, mb = P.reduce((a, p) => a + p[0], 0) / n, mt = P.reduce((a, p) => a + p[1], 0) / n; let a = 0, b = 0; for (const [x, y] of P) { a += (x - mb) * (y - mt); b += (x - mb) ** 2; } return [a / b, mt - mb * a / b]; }
/** Pulso tomado de unos golpes: { per, ph } cuando los últimos son regulares; null si aún no. */
export function pulse(ts, need = 8) {
  if (ts.length < need) return null; const q = ts.slice(-need), d = q.slice(1).map((t, i) => t - q[i]), m = [...d].sort((a, b) => a - b)[d.length >> 1]; if (m < .28 || m > 1.5 || d.some(v => Math.abs(v - m) > m * .22)) return null;
  let [per, ph] = line(q.map((t, i) => [i, t])), k = 1; if (per < .4) k = .5; else if (per > 1) k = 2; per /= k; return { per, ph, pts: q.map((t, i) => [i * k, t]) };
}
/** Pulso que sigue a la canción. Los golpes del principio fijan la fase. El tempo se afina por tandas con el pulso quieto: si los golpes se van adelantando o atrasando, manda la canción; si no, quien juega solo sigue los círculos y no se toca nada. */
export class Tempo {
  constructor({ per, ph, pts }) { this.per = this.p0 = per; this.t0 = ph; this.G = [pts || []]; this.now = []; this.size = 8; }
  at(b) { return this.t0 + b * this.per; }
  get n() { return this.G.length; }
  fix(b, err) {
    this.now.push([b, this.at(b) + err]); if (this.now.length < this.size || !this.G[0].length) return; this.G.push(this.now); this.now = []; this.size = Math.min(48, this.size * 2); let a = 0, q = 0, m;
    for (const G of this.G) { const n = G.length, mb = G.reduce((s, p) => s + p[0], 0) / n, mt = G.reduce((s, p) => s + p[1], 0) / n; m ||= [mb, mt]; for (const [x, y] of G) { a += (x - mb) * (y - mt); q += (x - mb) ** 2; } }
    const per = a / q; if (Math.abs(per / this.p0 - 1) < .025) { this.per = per; this.t0 = m[1] - m[0] * per; }
  }
}
/** Golpes de un pulso: medios y corcheas según el nivel, sin repetir el mismo tambor demasiado seguido. */
export function beatNotes(b, lv, last, R = Math.random) {
  const any = l => { let k; do k = Math.floor(R() * 4); while (k === l); return k; }, k = any(last), over = q => PADS[q].s < 0 ? (R() < .5 ? 1 : 3) : (R() < .5 ? 0 : 2);
  if (lv === 'facil') return b % 2 ? [] : b % 16 === 14 ? [[b, 0], [b, 1]] : [[b, k]];
  if (lv === 'normal') return b % 8 === 7 ? [] : b % 16 === 14 ? [[b, 2], [b, 3]] : b % 8 === 5 ? [[b, k], [b + .5, over(k)]] : [[b, k]];
  return b % 16 === 14 ? [[b, 2], [b, 3]] : b % 16 === 15 ? [] : b % 4 === 1 || b % 4 === 3 ? [[b, k], [b + .5, over(k)]] : [[b, k]];
}
// Sonidos del set, hechos al momento
let noise; function hiss(f, v, d, type = 'highpass') { const c = audio(); if (!noise) { noise = c.createBuffer(1, c.sampleRate, c.sampleRate); const n = noise.getChannelData(0); for (let i = 0; i < n.length; i++) n[i] = Math.random() * 2 - 1; } const s = c.createBufferSource(), q = c.createBiquadFilter(), g = c.createGain(); s.buffer = noise; q.type = type; q.frequency.value = f; g.gain.setValueAtTime(v, c.currentTime); g.gain.exponentialRampToValueAtTime(.001, c.currentTime + d); s.connect(q); q.connect(g); g.connect(c.destination); s.start(0, Math.random() * .4, d); }
const SOUND = [() => { hiss(1700, .32, .16, 'bandpass'); beep(0, 190, .2, .09); }, () => { const c = audio(), o = c.createOscillator(), g = c.createGain(), t = c.currentTime; o.frequency.setValueAtTime(170, t); o.frequency.exponentialRampToValueAtTime(70, t + .22); g.gain.setValueAtTime(.42, t); g.gain.exponentialRampToValueAtTime(.001, t + .28); o.connect(g); g.connect(c.destination); o.start(t); o.stop(t + .3); }, () => hiss(5200, .2, .7), () => { hiss(7600, .16, .42); beep(0, 2400, .03, .2); }];

const mmss = s => Math.floor(s / 60) + ':' + String(Math.floor(s % 60)).padStart(2, '0'), song = () => { const s = ls.get('drumSong', null); return /^[\w-]{11}$/.test(s?.id || '') ? s : null; };
export function drumMode(x) {
  const { el } = x, WIN = { facil: .32, normal: .25, dificil: .165 }, SECS = 72, YSECS = 95, yt = () => x.option(what) === 'yt';
  const what = { id: 'bateria', mode: 'bateria', name: 'Batería', cat: 'reflejos', opt: { key: 'ritmo', title: 'Música', items: [...Object.entries(TRACKS).map(([k, t]) => [k, t.name]), ['yt', 'YouTube']] },
    get audio() { const s = song(); return yt() && s ? { kind: 'yt', id: s.id, from: s.from || 0 } : undefined; }, blocked: () => yt() && !song() ? 'Busca una canción y elige un vídeo, o pega un enlace.' : '', extra: finder };
  /** Buscador que sale debajo de las opciones al elegir YouTube. */
  function finder() {
    const box = el('div', { className: 'drf', hidden: !yt() }), input = el('input', { type: 'search', id: 'drLink', autocomplete: 'off', enterKeyHint: 'search', placeholder: 'Canción o artista, o pega un enlace' }), go = el('button', { type: 'button', className: 'btn small', textContent: 'Buscar' }), msg = el('p', { className: 'note' }), list = el('div', { className: 'vids' }), now = el('div', { className: 'row' }), lab = el('label', { textContent: 'Busca una canción en YouTube' }); lab.htmlFor = 'drLink'; msg.setAttribute('role', 'status');
    const cur = () => { const s = song(); now.replaceChildren(); if (!s) return; now.append(el('b', { textContent: `Elegida: ${s.title}${s.from ? `, desde ${mmss(s.from)}` : ''}` })); if (ls.get('pulse', {})[s.id]) { const b = el('button', { type: 'button', className: 'btn small ghost', textContent: 'Volver a marcar el ritmo' }); b.onclick = () => { const p = ls.get('pulse', {}); delete p[s.id]; ls.set('pulse', p); cur(); msg.textContent = 'Lo marcarás al empezar.'; }; now.append(b); } }, set = s => { ls.set('drumSong', s); list.replaceChildren(); msg.textContent = ''; input.value = ''; cur(); };
    async function find() { const q = input.value.trim(), v = parseLink(q); if (!q) { msg.textContent = 'Escribe qué canción buscas o pega un enlace.'; return; } if (v) return set({ ...v, title: 'tu enlace' }); if (!yts.hasKey()) { msg.textContent = 'Para buscar falta la clave de YouTube, en Ajustes. También puedes pegar un enlace.'; return; } msg.textContent = 'Buscando…'; try { const vs = await yts.search(q); msg.textContent = vs.length ? 'Elige un vídeo:' : 'No hay resultados. Prueba con otras palabras.'; list.replaceChildren(...vs.map(o => { const b = el('button', { type: 'button', className: 'vid' }, el('img', { src: o.img, alt: '', loading: 'lazy' }), el('span', { className: 'len', textContent: o.time, hidden: !o.time }), el('b', { textContent: o.title }), el('small', { textContent: o.by })); b.onclick = () => set({ id: o.id, from: 0, title: o.title.slice(0, 60) }); return b; })); } catch (e) { msg.textContent = e.message; } }
    go.onclick = find; input.onkeydown = e => { if (e.key === 'Enter') { e.preventDefault(); find(); } }; cur(); box.append(lab, el('div', { className: 'find' }, input, go), msg, now, list, el('p', { className: 'note', textContent: 'Suena con el reproductor de YouTube, que se ve en pequeño. La primera vez marcarás el ritmo golpeando los tambores; después, el juego lo recuerda.' })); box.sync = () => { box.hidden = !yt(); }; return box;
  }
  async function start() {
    const au = what.audio, id = au ? null : TRACKS[x.option(what)] ? x.option(what) : 'disco', music = id && await renderLoop(id), n = x.players().length, L = n === 1 ? 3 : 2.4, X = lanes(n, L), END = au ? YSECS : SECS;
    const w = venue('teatro', { far: 14, C: [0, 1.7, 5], y: -.9, cap: 1.5, dim: .85, shade: 0 }, { sun: ['#ffe6c0', 2.6, [-3, 7, 5]], look: { bloom: .28 } }), { put } = w; put(new T.BoxGeometry(24, .9, 15), mat('tablas', [9, 5], { color: '#c08a5a', roughness: .4 }, true), 0, -.45, 1.6, { cast: false }); const cv = new T.PlaneGeometry(2.2, 7, 24, 1), a = cv.attributes.position; for (let i = 0; i < a.count; i++) a.setZ(i, Math.sin(a.getX(i) * 9) * .11); cv.computeVertexNormals(); const vel = lam({ color: '#a3102a', roughness: .85, side: T.DoubleSide, fx: { sss: .5, weave: 1 } }); for (const s of [-1, 1]) for (let i = 0; i < 2; i++) put(cv, vel, s * (5.2 + i * 1.7 + n * .25), 3.4, -3.6 - i * .5);
    const A = open(x, what, start, { world: w, view: { pos: cam(n, [[0, 1.75, 4.3], [0, 1.95, 5.2], [0, 2.15, 7], [0, 2.35, 8.8]]), look: [0, 1.2, -2] }, music, clock: au ? new YTPlayer(au, { start: 0, lead: 3 }) : new Player(music, { lead: 3.5, ticks: true, loop: true }), name: id ? `Batería: ${TRACKS[id].name}` : 'Batería', wait: id ? 'Golpea cada tambor cuando se cierre su círculo' : '', hold: 1, tick, stop: () => removeEventListener('keydown', key), person: (p, f, t) => hits(p, p.h.see(f, t, p.av.d), t) }), { ps, say, card, G } = A; let over = 0, tempo = null, told = '';
    const shell = ['#e8232f', '#2f6bff', '#ffd23f', '#19c2b5'], skin = lam({ color: '#fff8ec', roughness: .5 }), steel = lam({ color: '#cfd6e2', metalness: .8, roughness: .2 }), brass = lam({ color: '#ffc545', metalness: .75, roughness: .22 }), Z = -.55;
    for (const p of ps) {
      const X0 = X(p.i), col = lam({ color: shell[p.i], roughness: .25 }), d = p.av.d, k = (d.upArm + d.foreArm + d.hand) / .57; p.h = new Hands(); p.ok = p.run = p.top = p.max = 0; p.notes = []; p.nb = 0; p.last = null; p.lastPad = -1; p.sum = 0;
      p.pads = PADS.map((q, i) => { const [sx, sy] = spot(d, q.s, q.a, q.r), g = new T.Group(), at = [X0 + sx, sy, Z]; g.position.set(...at); w.g.add(g); if (i < 2) { put(new T.CylinderGeometry(.2 * k, .19 * k, .2 * k, 30), col, 0, -.1 * k, 0, { to: g }); put(new T.CylinderGeometry(.192 * k, .192 * k, .012, 30), skin, 0, .006, 0, { to: g }); for (const y of [0, -.2 * k]) put(new T.TorusGeometry(.2 * k, .013, 8, 36), steel, 0, y, 0, { to: g, rot: [Math.PI / 2, 0, 0] }); g.rotation.x = .75; } else { put(new T.CylinderGeometry(.02, .25 * k, .035, 36), brass, 0, 0, 0, { to: g }); put(BALL, steel, 0, .03, 0, { to: g, sc: .022 }); g.rotation.x = .6; } g.userData.r = g.rotation.x; const leg = Math.max(.1, sy - .1); put(new T.CylinderGeometry(.014, .014, leg, 8), steel, at[0], leg / 2, Z - .12); return { ...q, g, x: sx, y: sy, R: .2 * k, cue: new Cue(w.g, .2 * k), at, in: {}, hit: -9, glow: put(new T.CircleGeometry(.24 * k, 30), new T.MeshBasicMaterial({ color: hot('#ffe27d', 1.5), transparent: true, opacity: 0, depthWrite: false, depthTest: false }), at[0], at[1], Z + .02, { cast: false, recv: false }) }; });
      put(new T.CylinderGeometry(.38 * k, .38 * k, .4, 36), col, X0, .4 * k, Z - .75, { rot: [Math.PI / 2, 0, 0] }); card(p, 0, '');
    }
    const saved = au && ls.get('pulse', {})[au.id]; let mode = 'play', taps = [], beats = 0;
    if (!au) { tempo = new Tempo({ per: 60 / TRACKS[id].bpm, ph: 0 }); ps.forEach(p => { p.nb = 4; }); } else if (saved?.per > .3 && saved.per < 1.2 && Number.isFinite(saved.ph)) lock({ per: saved.per, ph: saved.ph - au.from, pts: Array.from({ length: 12 }, (_, i) => [i * 6, saved.ph - au.from + i * 6 * saved.per]) }, .5); else { mode = 'tap'; A.hint('Marca el ritmo de la canción: un golpe por pulso'); }
    G.info = () => ({ mode, tempo, taps, notes: p => p.notes });
    function lock(q, t) { tempo = new Tempo(q); mode = 'play'; const b = Math.ceil((t - q.ph) / q.per) + 3; beats = b; ps.forEach(p => { p.nb = b; }); }
    function tap(t) { if (mode !== 'tap' || t < .2 || (taps.length && t - taps.at(-1) < .22)) return; if (taps.length && t - taps.at(-1) > 2) taps = []; taps.push(t); const q = pulse(taps); x.$('count').textContent = q ? '' : Math.min(8, taps.length) + ' / 8'; if (!q) { if (taps.length >= 14) A.hint('Golpea siempre igual de seguido. También vale la barra espaciadora'); return; } lock(q, t); keep(q.per, q.ph); A.hint(''); A.big('¡Ritmo pillado!', `${Math.round(60 / q.per)} golpes por minuto`); sfx.gold(); }
    function keep(per, ph) { const all = Object.entries(ls.get('pulse', {})).filter(q => q[0] !== au.id).slice(-60); ls.set('pulse', Object.fromEntries([...all, [au.id, { per, ph: ph + au.from }]])); }
    function key(e) { if (e.code !== 'Space' || e.repeat || mode !== 'tap') return; e.preventDefault(); beep(0, 700, .12, .06); tap(A.clock.time()); } addEventListener('keydown', key);
    /** Con cada imagen de la cámara: una mano que entra en un tambor lo hace sonar. */
    function hits(p, H, t) {
      if (over) return; for (const s of 'LR') { const a = H[s]; if (!a.ok || !a.was) continue; const ox = p.ox || 0, q0 = { x: a.was.x + ox, y: a.was.y }, q1 = { x: a.now.x + ox, y: a.now.y }; p.pads.forEach((d, i) => { const D = Math.hypot(q1.x - d.x, q1.y - d.y), touch = near([d.x, d.y], q0, q1) < d.R; if (d.in[s]) { if (D > d.R * 1.12) d.in[s] = false; else return; } if (!touch) return; d.in[s] = D < d.R * 1.12; if (a.v < .7 * H.arm || t - d.hit < .14) return; d.hit = t; d.vis = A.clock.time(); SOUND[i](); mode === 'tap' ? tap(t) : judge(p, i, t); }); }
    }
    function judge(p, i, t) {
      let b = null; for (const q of p.notes) if (q.i === i && !q.done && Math.abs(q.t - t) < WIN[p.lv] && (!b || Math.abs(q.t - t) < Math.abs(b.t - t))) b = q; if (!b) return; const e = t - b.t, k = Math.abs(e) / WIN[p.lv]; b.done = true; p.ok++; p.run++; p.top = Math.max(p.top, p.run); const v = k < .45 ? 1 : k < .75 ? .8 : .6; p.sum += v; if (au && Number.isInteger(b.b)) tempo.fix(b.b, e);
      say(p, v === 1 ? 'perfect' : v > .7 ? 'super' : 'good', p.run && p.run % 10 === 0 ? `¡${p.run} SEGUIDOS!` : v === 1 ? '¡PERFECTO!' : v > .7 ? '¡GENIAL!' : e > 0 ? 'Un poco tarde' : 'Un poco pronto'); if (p.run % 10 === 0) { x.stage.burst(25); } card(p, Math.round(p.sum * 10), p.run > 2 ? `${p.run} seguidos` : '');
    }
    function tick(t) {
      if (A.clock.error) { const m = A.clock.error.message; A.clock.stop(); G.player.stop(); x.who(what, m); return; } const wait = !!A.clock.waiting; if (au && wait !== G.w) { G.w = wait; if (mode !== 'tap' || wait) A.hint(wait ? 'Esperando al vídeo…' : ''); else A.hint('Marca el ritmo de la canción: un golpe por pulso'); }
      if (!over && (t > END || A.clock.ended)) { over = t + 1.4; A.hint(''); A.big('¡Bravo!'); clap(2); sfx.gold(); x.stage.burst(80); G.o9 = performance.now(); } if (over && (t > over || performance.now() - G.o9 > 2500)) return finish(); A.bar(t / END); const lag = x.lag() + .05;
      if (tempo && !over) for (const p of ps) { while (tempo.at(p.nb) < Math.min(t + 3, END - 1)) { for (const [b, i] of beatNotes(p.nb - (au ? beats : 0), p.lv, p.lastPad)) { p.notes.push({ b: b + (au ? beats : 0), i }); p.lastPad = i; } p.nb++; } }
      for (const p of ps) {
        p.ox = clamp(p.walk.vx * .5, -.25, .25); x.stage.stand(p.i, A.live(p), X(p.i) + p.ox, 0, 0, true);
        for (const q of p.notes) { if (tempo) q.t = tempo.at(q.b); if (!q.done && t > q.t + WIN[p.lv] + lag) { q.done = q.miss = true; p.run = 0; p.max++; card(p, Math.round(p.sum * 10), ''); if (++p.dry % 4 === 0) say(p, 'miss', 'Fallo', 'Golpea cuando se cierre el círculo'); } else if (q.done && !q.cnt && !q.miss) { q.cnt = true; p.max++; p.dry = 0; } } p.dry ??= 0; p.notes = p.notes.filter(q => t < q.t + 1.2);
        p.pads.forEach((d, i) => { const q = p.notes.find(q => q.i === i && !q.done && q.t > t - WIN[p.lv]); d.cue.set(q && !over ? d.at : null, q ? q.t - t : 9, WIN[p.lv], 1, 1.15); const v = t - (d.vis ?? -9), z = v >= 0 && v < .5 ? 1 - v * 2 : 0; d.g.rotation.x = d.g.userData.r + (i > 1 ? Math.sin(v * 24) * .28 * z : 0); d.g.position.y = d.at[1] - (i < 2 ? .04 * z : 0); d.glow.material.opacity = z * .55; });
      }
    }
    function finish() { if (au && tempo?.n > 2) keep(tempo.per, tempo.t0); ps.forEach(p => { p.score = p.max ? clamp(p.sum / p.max, 0, 1) * 10000 : 0; }); const pc = p => Math.round(p.score / 100); if (au && !tempo) { x.who(what, 'No he pillado el ritmo. Golpea un tambor en cada pulso de la canción, sin parar.'); return; } A.end({ name: id ? `Batería: ${TRACKS[id].name}` : 'Batería: YouTube', rec: pc, best: v => `${v} % a ritmo`, unit: p => `${pc(p)} %`, tip: ps.map(p => `${n > 1 ? x.nameOf(p) + ': ' : ''}${p.ok} golpes a tiempo, ${p.top} seguidos.`).join(' ') }); }
  }
  return { what, start, warm: () => what.audio ? Promise.resolve() : renderLoop(TRACKS[x.option(what)] ? x.option(what) : 'disco') };
}

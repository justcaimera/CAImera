// Estatuas: baila mientras suena la música y quédate quieto cuando se pare. Quien se mueva, pierde.
import * as T from '../vendor/three.module.js';
import { J } from './body.js';
import { hot } from './gfx.js';
import { venue, mat } from './venues.js';
import { TRACKS, renderLoop, decode, Player, beep, sfx } from './music.js';
import { say as speak } from './voice.js';
import { YTMusic } from './youtube.js';
import { songFinder, picked } from './finder.js';
import { open, clamp, rnd, pick, heart, clap, thud, COLS } from './arena.js';

const ROUNDS = 10, by = (n, a) => a[n - 1], WATCH = [J.nose, J.elL, J.elR, J.wrL, J.wrR, J.knL, J.knR, J.anL, J.anR];
/** grace: segundos para frenar desde que calla la música; lim: metros que se puede mover una parte del cuerpo. */
export const LV = { facil: { grace: 1.15, lim: .17 }, normal: { grace: .85, lim: .135 }, dificil: { grace: .6, lim: .095 } };
/** Cuánto baila la música y cuánto dura el silencio en cada ronda. */
export const plan = (long = 8.5) => Array.from({ length: ROUNDS }, (_, i) => ({ on: i && Math.random() < .22 ? rnd(2, 2.8) : rnd(4, long), hold: rnd(2.6, 3.4) + i * .16 }));

/** Vigila a una persona quieta: compara cada parte del cuerpo con su sitio al empezar el silencio. */
export class Still {
  constructor() { this.reset(); }
  reset() { this.ref = this.now = null; this.k = 0; this.over = 0; }
  /** Devuelve 0 quieto, 1 en el límite. Pide dos partes del cuerpo a la vez, para que un fallo suelto de la cámara no elimine a nadie. */
  see(f, t, lim) {
    const s = Math.max(.02, f.scale), q = []; for (const j of WATCH) q.push(f.p[j * 3] + f.hx / s * .47, f.p[j * 3 + 1] - f.hy / s * .47);
    const dt = clamp(t - (this.t ?? t), 0, .3); this.t = t; if (!this.ref) { this.s = s; this.ref = q.slice(); this.now = q.slice(); return this.k = 0; }
    const a = 1 - Math.exp(-dt / .11), b = 1 - Math.exp(-dt / 5); let m1 = 0, m2 = 0;
    for (let i = 0; i < WATCH.length; i++) { if (f.v[WATCH[i]] < .5) continue; let d = 0; for (let c = 0; c < 2; c++) { const o = i * 2 + c; this.now[o] += (q[o] - this.now[o]) * a; const e = this.now[o] - this.ref[o]; d += e * e; this.ref[o] += e * b; } d = Math.sqrt(d); if (d > m1) { m2 = m1; m1 = d; } else if (d > m2) m2 = d; }
    this.k = m2 / lim; this.over = this.k > 1 ? this.over + dt : 0; return this.k;
  }
}

/** Tarimas redondas con un aro de luz: suben cuando toca ser estatua. */
export function podiums({ g: world, put }, n, L) {
  const stone = mat('roca', [2, .6], { color: '#efe6d8', roughness: .7 }, true), geo = new T.CylinderGeometry(.74, .8, .5, 56), ring = new T.TorusGeometry(.77, .035, 10, 80).rotateX(Math.PI / 2);
  return Array.from({ length: n }, (_, i) => { const g = new T.Group(), m = new T.MeshBasicMaterial({ color: '#ffffff' }), x = (i - (n - 1) / 2) * L; put(geo, stone, 0, -.25, 0, { to: g }); put(ring, m, 0, 0, 0, { to: g, cast: false, recv: false }); g.position.set(x, 0, 0); world.add(g); return { g, x, y: 0, light(c, k = 2) { m.color.copy(hot(new T.Color(c), k)); } }; });
}
const GREEN = new T.Color('#3ddc6a'), YEL = new T.Color('#ffd23f'), RED = new T.Color('#ff2a3a'), tone = new T.Color(), meter = k => k < .55 ? tone.copy(GREEN).lerp(YEL, k / .55) : tone.copy(YEL).lerp(RED, clamp((k - .55) / .45, 0, 1));
const TEASE = ['Te estoy viendo', 'No vale reírse', 'Ni una pestaña', 'Quieto, quieto', 'Uy, uy, uy'], list = a => a.length < 2 ? a[0] : a.slice(0, -1).join(', ') + ' y ' + a.at(-1);

export function statueMode(x) {
  let next = pick(Object.keys(TRACKS)), was = '', file = null; const { el } = x, opt = () => x.option(what);
  const what = { id: 'estatuas', mode: 'estatuas', name: 'Estatuas', cat: 'reflejos', opt: { key: 'estMus', title: 'Música', items: [['sorpresa', 'Sorpresa'], ['yt', 'YouTube'], ['file', 'Tu canción'], ...Object.entries(TRACKS).map(([k, t]) => [k, t.name])] }, opt2: { key: 'estVid', title: 'Si te mueves', items: [['una', 'Pierdes'], ['tres', 'Tres vidas']] },
    get audio() { const s = picked('estSong'); return opt() === 'yt' && s ? { kind: 'yt', id: s.id, from: s.from || 0 } : undefined; },
    blocked: () => opt() === 'yt' && !picked('estSong') ? 'Busca una canción y elige un vídeo, o pega un enlace.' : opt() === 'file' && !file ? 'Elige una canción de tu dispositivo.' : '', extra };
  /** Debajo de «Música»: el buscador de YouTube o el botón para subir una canción. */
  function extra() {
    const yt = songFinder(x, { key: 'estSong', on: () => opt() === 'yt', id: 'esLink', note: 'Suena con el reproductor de YouTube, que se ve en pequeño. El juego la para cuando quiere y luego sigue por donde iba.' });
    const inp = el('input', { type: 'file', accept: 'audio/*', hidden: true }), b = el('button', { type: 'button', className: 'btn small', textContent: 'Elegir canción' }), nm = el('b'), up = el('div', { className: 'drf' }, el('div', { className: 'row' }, b, nm), inp, el('p', { className: 'note', textContent: 'La canción no sale de tu dispositivo. Tendrás que elegirla otra vez si cierras la página.' })), show = () => { up.hidden = opt() !== 'file'; nm.textContent = file ? file.name : ''; };
    b.onclick = () => inp.click(); inp.onchange = () => { file = inp.files[0] || file; x.$('whoMsg').textContent = ''; show(); }; show(); const box = el('div', {}, yt, up); box.sync = () => { yt.sync(); show(); }; return box;
  }
  const song = () => { const o = opt(); return TRACKS[o] ? o : next; };
  async function start() {
    const au = what.audio, own = !au && opt() === 'file' && file, id = song(); let tune = null;
    if (own) { try { tune = await decode(own); } catch { x.who(what, 'No se puede leer esa canción. Prueba con un MP3.'); return; } } else if (!au) { tune = await renderLoop(id); if (opt() === 'sorpresa') { was = id; do next = pick(Object.keys(TRACKS)); while (next === was); } }
    const yt = au ? new YTMusic(au) : null, title = au ? picked('estSong').title : own ? own.name.replace(/\.\w+$/, '') : TRACKS[id].name;
    const n = x.players().length, L = by(n, [2, 1.95, 1.8, 1.7]), lives = x.option(what, 2) === 'tres' ? 3 : 1, rs = plan(au || own ? 12 : 8.5), w = venue('gala', { far: 16, C: [0, 1.7, 5], cap: 1.4, dim: 1, shade: .55 }, { sun: ['#fff0d8', 2.7, [-3, 7, 6]], look: { bloom: .25 } }), pods = podiums(w, n, L); let k = -1, st = 'wait', at = 1.2, off = 0, over = 0, mus = null, pos = 0, lost = [], told = 0;
    const music = on => { if (yt) return on ? yt.play() : yt.pause(); if (on) { mus = new Player(tune, { start: pos, loop: true }); } else if (mus) { pos = (pos + Math.max(0, mus.time())) % tune.duration; mus.stop(); mus = null; } };
    // el reloj del juego va aparte de la canción: al pausar la partida se paran los dos
    const base = new Player(null, { lead: 3.5, ticks: true }), clock = { time: () => base.time(), pause() { base.pause(); mus?.pause(); if (yt?.want) { yt.pause(); yt.back = true; } }, resume() { base.resume(); mus?.resume(); if (yt?.back) { yt.back = false; yt.play(); } }, stop() { base.stop(); mus?.stop(); mus = null; yt?.stop(); }, get error() { return yt?.error; }, get waiting() { return st === 'load'; } };
    const A = open(x, what, start, { world: w, view: { pos: by(n, [[0, 1.75, 4.5], [0, 1.9, 5.1], [0, 2.1, 6.5], [0, 2.3, 8.1]]), look: [0, 1.05, -1.4] }, clock, name: `Estatuas: ${title}`, wait: 'Baila con la música. Cuando se pare, ¡quieto como una estatua!', hold: .8, tick, person: watch }), { ps, say, card, G } = A; G.info = () => ({ st, k, off, at });
    const alive = () => ps.filter(p => !p.out), show = p => card(p, p.ok, p.out ? 'Eliminado' : lives > 1 ? heart(p.life, p.max) : '');
    ps.forEach(p => { p.life = p.max = lives; p.still = new Still(); p.ok = p.good = 0; p.out = 0; p.sum = p.num = 0; show(p); });
    /** Cada imagen de la cámara: al bailar mide el movimiento; en silencio, busca a quien no se está quieto. */
    function watch(p, f, t) {
      if (over || p.out) return; if (st === 'dance') { p.sum += p.m.energy; p.num++; p.still.reset(); return; } if (st !== 'hold' || p.caught) return; const lv = LV[p.lv], soft = p.peque ? 1.4 : 1;
      if (t < off + lv.grace * (p.peque ? 1.25 : 1)) return; p.still.see(f, t, lv.lim * soft); if (p.still.over > .13) catchIt(p);
    }
    function catchIt(p) {
      p.caught = true; p.life--; if (p.life <= 0) p.out = k + 1; p.hurt = performance.now(); lost.push(p); told ||= performance.now() + 260; thud(1.2); sfx.miss(); say(p, 'miss', n > 2 ? '¡MOVIDO!' : '¡TE HAS MOVIDO!', p.out ? 'Has perdido' : `Te quedan ${p.life === 1 ? 'una vida' : p.life + ' vidas'}`); show(p);
    }
    function tick(t, dt) {
      if (over && t > over) return finish(); A.bar(clamp((k + (st === 'hold' ? .7 : 0)) / ROUNDS, 0, 1));
      if (told && performance.now() > told) { told = 0; const out = lost.filter(p => p.out), who = list((out.length ? out : lost).map(p => n > 1 ? x.nameOf(p) : '')); speak(n > 1 ? `¡${who}! ${lost.length > 1 ? 'Os habéis' : 'Te has'} movido. ${out.length ? out.length > 1 ? 'Habéis perdido' : 'Has perdido' : ''}` : `¡Te has movido! ${out.length ? 'Has perdido' : ''}`, { now: true }); }
      if (st === 'load') { if (yt.playing) { st = 'dance'; at = t + rs[k].on; A.hint(''); A.big(k ? '¡A bailar!' : '¡Baila!'); if (!k) speak('¡A bailar!'); } else if (yt.stuck) A.hint('Si el vídeo no empieza, pulsa el botón de reproducir'); }
      else if (!over && t >= at) {
        if (st === 'hold') { // se acaba el silencio
          for (const p of alive()) if (!p.caught) { const danced = p.num && p.sum / p.num > .16 * (p.lv === 'facil' ? .7 : 1); p.ok++; if (danced) p.good++; p.pts = p.ok; sfx.hit(Math.min(7, p.ok), .7); say(p, danced ? 'super' : 'ok', danced ? '¡ESTATUA!' : 'BIEN', danced ? '' : 'Pero baila más'); show(p); }
          const left = alive(); if (!left.length || n > 1 && left.length === 1 || k + 1 >= ROUNDS) { const win = left.length > 0; over = t + (told ? 3 : 2.4); st = 'end'; if (win) { A.big(n > 1 && left.length === 1 ? `¡Gana ${x.nameOf(left[0])}!` : '¡Estatua perfecta!'); if (n > 1 && left.length === 1 && !lost.length) speak(`Gana ${x.nameOf(left[0])}`); clap(2); sfx.gold(); x.stage.burst(90); music(true); } else A.big(n > 1 ? '¡Todos fuera!' : '¡Se acabó!'); }
          else st = 'gap', at = t + (lost.length ? 1.7 : .7);
        } else if (st === 'dance') { st = 'hold'; off = t; at = t + rs[k].hold + 1; music(false); beep(0, 220, .16, .1); A.hint(''); A.big('¡QUIETO!'); lost = []; for (const p of ps) { p.caught = false; p.still.reset(); } if (k > 2 && Math.random() < .5) G.tease = t + 1.9; }
        else { k++; for (const p of ps) p.sum = p.num = 0; music(true); if (yt) { st = 'load'; if (!k) A.hint('Esperando al vídeo…'); return; } st = 'dance'; at = t + rs[k].on; A.hint(''); A.big(k ? '¡A bailar!' : '¡Baila!'); if (!k) speak('¡A bailar!'); }
      }
      if (G.tease && t > G.tease) { G.tease = 0; if (st === 'hold' && !lost.length) speak(pick(TEASE)); }
      const up = st === 'hold' ? 1 : 0; for (const p of ps) {
        const q = pods[p.i], hurt = (performance.now() - (p.hurt || -1e5)) / 1000, gone = p.out && hurt > .9; q.y += ((gone ? -.02 : .1 + up * .34) - q.y) * (1 - Math.exp(-dt / .16)); q.g.position.y = q.y;
        if (p.out) q.light(RED, .7); else if (st === 'hold') q.light(p.caught ? RED : meter(p.still.k), 2.2); else q.light(st === 'dance' ? COLS[p.i] : '#ffffff', 1 + (st === 'dance' ? x.stage.pulse : 0) * 1.6);
        const shake = hurt < .5 ? Math.sin(hurt * 46) * .05 * (1 - hurt / .5) : 0; p.back = (p.back || 0) + ((gone ? 1 : 0) - (p.back || 0)) * (1 - Math.exp(-dt / .35));
        x.stage.stand(p.i, A.live(p), q.x + clamp(p.walk.vx * .5, -.35, .35) + shake, q.y * (1 - p.back) + (p.m.air ? Math.max(0, p.m.rise) * .6 : 0), -1.35 * p.back, false);
      }
    }
    function finish() {
      const done = Math.max(1, k + 1), last = alive(); ps.forEach(p => { const R = n > 1 ? done : ROUNDS; p.score = n > 1 && last.length === 1 && last[0] === p ? 9000 + 1000 * p.good / done : (p.ok * 8000 + p.good * 1000) / R + (p.out ? 0 : 1000); });
      A.end({ rec: p => p.ok, best: v => `${v} rondas`, unit: p => `${p.ok} ${p.ok === 1 ? 'ronda' : 'rondas'}`, title: n > 1 ? last.length === 1 ? `Gana ${x.nameOf(last[0])}` : last.length ? 'Empate entre estatuas' : 'Os habéis movido todos' : last.length ? 'Estatua perfecta' : undefined, tip: ps.map(p => `${n > 1 ? x.nameOf(p) + ': ' : ''}${p.out ? `se movió en la ronda ${p.out}.` : `aguantó las ${done} rondas.`}`).map(s => n > 1 ? s : s[0].toUpperCase() + s.slice(1)).join(' ') });
    }
  }
  return { what, start, warm: () => renderLoop(song()) };
}

// Fiesta: tres minijuegos cortos al azar por partida, para una a cuatro personas.
import * as T from '../vendor/three.module.js';
import { lam } from './scenes.js';
import { venue } from './venues.js';
import { bulbs, drift } from './places.js';
import { REST } from './body.js';
import { judge, rankOf, LEVELS } from './choreo.js';
import { sequence } from './dances.js';
import { drawPicto } from './picto.js';
import { Motion } from './motion.js';
import { renderLoop, Player, beep, sfx } from './music.js';
import { starsOf, earn } from './prizes.js';

const EASE = { facil: .72, normal: 1, dificil: 1.25 }, pick = a => a[Math.floor(Math.random() * a.length)], rnd = (a, b) => a + Math.random() * (b - a), COL = ['#ffd23f', '#19c2b5', '#ff5fa2', '#9dff6a', '#ff5a4f'];
const outline = new T.MeshBasicMaterial({ color: '#2b0b1e', side: T.BackSide }), sphere = new T.SphereGeometry(1, 22, 16);
const orb = (r, c) => { const m = new T.Mesh(sphere, lam({ color: c, emissive: c, emissiveIntensity: .25 })); m.add(new T.Mesh(sphere, outline)); m.children[0].scale.setScalar(1.09); m.scale.setScalar(r); m.castShadow = true; return m; };

/* Cada minijuego: { name, how, secs, init(c), tick(t, c), done(c) }. c = { ps, g (grupo 3D), say, at(p) }.
   p.pt acumula puntos y p.of el máximo posible: la nota de la ronda es p.pt / p.of. */
export const GAMES = {
  globos: { name: 'Globos', how: 'Explota los globos de tu lado con las manos.', secs: 20,
    init(c) { c.list = []; let t = .6; while (t < 17.6) { c.list.push({ t, s: Math.random() < .5 ? -1 : 1, a: rnd(35, 172), r: rnd(.78, .98), col: pick(COL), hit: new Map() }); t += 1.05 - t * .02; } },
    tick(t, c) {
      for (const b of c.list) for (const p of c.ps) {
        const on = t > b.t && t < b.t + 2.3 && !b.hit.has(p), o = p.av.joints; let m = b.hit.get(p) === undefined ? p.balls.get(b) : null; if (!on || !o) { if (p.balls.has(b)) { c.g.remove(p.balls.get(b)); p.balls.delete(b); if (!b.hit.has(p)) b.hit.set(p, 0); } continue; }
        const L = (p.av.d.upArm + p.av.d.foreArm + .06) * b.r, A = b.a * Math.PI / 180, bx = b.s * (p.av.d.shoulder + Math.sin(A) * L), by = p.av.d.torso - Math.cos(A) * L, R = p.av.root.position; if (!m) { m = orb(.1, b.col); c.g.add(m); p.balls.set(b, m); p.of++; } // relativo a la cadera
        m.position.set(p.x + bx, by - (p.floor ?? o.low) + Math.sin(t * 3 + b.t) * .015, .12 + (p.z || 0)); m.scale.setScalar(.1 * Math.min(1, (t - b.t) * 6)); const lim = .19 / EASE[p.lv];
        for (const h of [o.haL, o.haR]) if (Math.hypot(R.x + h[0] - m.position.x, R.y + h[1] - m.position.y) < lim) { b.hit.set(p, 1); p.pt++; c.g.remove(m); p.balls.delete(b); sfx.pop(); c.say(p, 'super', '¡POP!'); break; }
      }
    }, init1(p) { p.balls = new Map(); } },
  estatuas: { name: 'Estatuas', how: 'Baila mientras suene la música. Cuando pare, ¡quieto como una estatua!', secs: 23,
    init(c) { c.parts = []; let t = 0; while (t < 20) { const a = rnd(2.6, 4.2); c.parts.push({ on: t, off: t + a, end: t + a + 2.5 }); t += a + 2.5; } c.k = 0; },
    tick(t, c) {
      const q = c.parts[c.k]; if (!q) return; if (!q.start) { q.start = true; c.music(true); c.big('¡Baila!'); for (const p of c.ps) { p.of += 2; p.sum = p.num = 0; p.moved = false; } } if (t > q.off && !q.stop) { q.stop = true; c.music(false); c.big('¡Quieto!'); }
      for (const p of c.ps) { const e = p.m.energy; if (t > q.on + .8 && t < q.off) { p.sum += e; p.num++; } if (t > q.off + 1.3 && t < q.end - .1 && !p.moved && e > .4 / EASE[p.lv]) { p.moved = true; sfx.miss(); c.say(p, 'miss', '¡TE HAS MOVIDO!'); } }
      if (t > q.end) { for (const p of c.ps) { const danced = p.num && p.sum / p.num > .24 * EASE[p.lv]; if (danced) p.pt++; if (!p.moved && p.seen) { p.pt++; } c.say(p, !p.moved && danced ? 'perfect' : 'ok', p.moved ? 'CASI' : danced ? '¡ESTATUA!' : 'BAILA MÁS'); } sfx.hit(3); c.k++; }
    } },
  posturas: { name: 'Posturas', how: 'Copia la figura antes de que se acabe el tiempo.', secs: 21.5,
    init(c) { const all = 'T V star clap flexR flexL upR upL kneeR kneeL crossU lunR lunL hips roof low diskoR diskoL waveR waveL'.split(' ').sort(() => Math.random() - .5).slice(0, 5); c.k = sequence(60, all.join(' '), 4); c.pic = c.k.moves.map(m => drawPicto(c.k, { t: m.t }, { size: 420, card: '#c92a35' })); c.i = 0; },
    tick(t, c) {
      const m = c.k.moves[c.i]; if (!m) return c.card(null); c.card(c.pic[c.i], Math.max(0, Math.min(1, (m.t - t) / 4))); if (t < m.t + .55) return;
      for (const p of c.ps) { const r = rankOf(judge(c.k, m.t, Math.max(0, m.t - 4), p.hist.map(h => ({ ...h, t: h.t - c.T0 })), LEVELS[p.lv]).s); p.of++; p.pt += r.pts; c.say(p, r.key, r.name); if (r.pts > .5) sfx.hit(c.i); } c.i++;
    } },
  comba: { name: 'Comba', how: 'Salta cada vez que la cuerda pase por tus pies.', secs: 23,
    init(c) {
      c.T = []; let t = 3; while (t < 21.5) { c.T.push(t); t += Math.max(1.5, 2.3 - c.T.length * .08); } c.i = 0; const w = c.span / 2 + .9, pts = []; for (let i = 0; i <= 24; i++) { const u = i / 24 * 2 - 1; pts.push(new T.Vector3(u * w, -(1 - u * u) * 1.12, 0)); }
      c.rope = new T.Mesh(new T.TubeGeometry(new T.CatmullRomCurve3(pts), 60, .028, 8), lam({ color: '#ffd23f', emissive: '#7a5200' })); c.rope.position.y = 1.16; c.rope.castShadow = true; c.g.add(c.rope); for (const s of [-1, 1]) { const q = new T.Mesh(new T.CylinderGeometry(.06, .09, 1.2, 14), lam({ color: '#2f6bff' })); q.position.set(s * w, .6, 0); q.castShadow = true; c.g.add(q); }
    },
    tick(t, c) {
      const k = c.T.findIndex(v => v > t), b = k < 0 ? c.T.at(-1) + 2 : c.T[k], a = k > 0 ? c.T[k - 1] : k < 0 ? c.T.at(-1) : b - 2.3; c.rope.rotation.x = -(t - a) / (b - a) * Math.PI * 2; if (k >= 0 && b - t < .45 && c.warn !== k) { c.warn = k; beep(0, 760, .09); }
      const m = c.T[c.i]; if (m === undefined || t < m + .45) return; c.i++; for (const p of c.ps) { const ok = p.m.jumpAt > m - .5 && p.m.jumpAt < m + .4; p.of++; if (ok) { p.pt++; p.run = (p.run || 0) + 1; sfx.hit(p.run, .7); } else { p.run = 0; sfx.miss(); } c.say(p, ok ? 'super' : 'miss', ok ? '¡SALTO!' : '¡AY!', ok || t - p.m.jumpAt > .9 ? '' : 'Un poco antes'); }
    } },
  esquiva: { name: 'Esquiva', how: 'Inclínate al lado contrario de la bola. Si viene por el centro, ¡agáchate!', secs: 22,
    init(c) { c.list = []; let t = 2.6; while (t < 20.5) { c.list.push({ t, s: pick([-1, 1, -1, 1, 0]), col: pick(COL) }); t += Math.max(1.55, 2.3 - c.list.length * .08); } },
    tick(t, c) {
      for (const b of c.list) {
        const dt = b.t - t; if (dt > 1.6 || b.gone) continue; b.m ||= c.ps.map(p => { const m = orb(.13, b.col); c.g.add(m); m.userData.p = p; return m; });
        for (const m of b.m) { const p = m.userData.p, d = p.av.d; m.position.set(p.x + b.s * .24, d.thigh + d.shin + d.torso + .16 + Math.max(0, dt) * .25, dt * 3.4 + (p.z || 0)); } if (dt < .35 && !b.w) { b.w = 1; beep(0, b.s ? 620 : 330, .07); }
        for (const p of c.ps) if (dt < .35 && dt > -.4) { const lim = .15 * EASE[p.lv]; if (b.s ? p.m.lean * -b.s > lim : p.m.duckAt > b.t - .4) (b.ok ||= new Set()).add(p); }
        if (dt < -.4) { b.gone = true; b.m.forEach(m => c.g.remove(m)); for (const p of c.ps) { const ok = b.ok?.has(p); p.of++; if (ok) p.pt++; ok ? sfx.hit(2, .7) : sfx.miss(); c.say(p, ok ? 'super' : 'miss', ok ? '¡ESQUIVADA!' : '¡PUM!', ok ? '' : b.s ? `Inclínate a la ${b.s < 0 ? 'derecha' : 'izquierda'}` : 'Agáchate'); } }
      }
    } },
};

/** Pista de circo con confeti y bombillas. */
function tent() {
  const w = venue('circo', { far: 18, C: [0, 1.8, 5.5], y: -.9, cap: 1.3, dim: .46, shade: 0 }, { sun: ['#fff0e0', 2.7, [-3, 7, 5]], look: { bloom: .3 } }), k = { g: w.g, put: w.put, many: w.many }, flo = lam({ color: '#c8323c', roughness: .8, fx: { weave: 1.2 } }), gold = lam({ color: '#ffcf5a', roughness: .3, metalness: .5 });
  w.put(new T.CylinderGeometry(4.6, 4.7, .9, 72), flo, 0, -.46, -.6, { cast: false }); w.put(new T.TorusGeometry(4.6, .09, 12, 90), gold, 0, 0, -.6, { cast: false, rot: [Math.PI / 2, 0, 0] }); for (const [r, c] of [[3.7, '#fff1dc'], [3.4, '#c8323c'], [1.5, '#ffcf5a'], [1.38, '#c8323c']]) w.put(new T.CircleGeometry(r, 64), lam({ color: c, roughness: .8 }), 0, .002 + (4 - r) * .0016, -.6, { cast: false, rot: [-Math.PI / 2, 0, 0] });
  const B = [bulbs(k, [-7, 4.3, -5], [0, 3.7, -6.4], 16), bulbs(k, [0, 3.7, -6.4], [7, 4.4, -5], 16)]; drift(k, 60, { col: '#ffe08a', size: 40, v: [.1, -.35, 0], wob: .5, box: [12, 6, 7], op: .8 }); w.live = (t, q) => B.forEach(b => b.tick(t, q)); return w;
}
export function partyMode(x) {
  const what = { id: 'party', mode: 'party', name: 'Fiesta' }; let lastSet = [];
  async function start(only) {
    const tune = await renderLoop('party'), ids = Array.isArray(only) ? only : (() => { const a = Object.keys(GAMES).sort(() => Math.random() - .5); a.sort((p, q) => lastSet.includes(p) - lastSet.includes(q)); return a.slice(0, 3); })(); lastSet = ids;
    const cast = x.players(), INTRO = 4.5, OUT = 2.6, g = new T.Group(); let r = -1, T0 = 0, c = null, music = null, phase = '';
    const clock = x.clock(null, {}), G = x.match(cast, { kind: 'party', what, again: () => start(), person(p, f, t) { p.m.see(f, G.player.time() - x.lag(), EASE[p.lv] * (p.peque ? .85 : 1), clock.pace); p.seen = true; }, tick, player: { time: () => clock.time(), pause: () => clock.pause(), resume: () => clock.resume(), stop() { clock.stop(); music?.stop(); x.stage.extra(null); x.stage.gap = 1.15; card(null); } } });
    x.stage.gap = 1.6; if (x.tour()) x.stage.world(tent()); x.stage.extra(g); if (cast.length < 2) x.stage.frame(0, -.02, .8);
    G.ps.forEach((p, i) => { p.m = new Motion(); p.av = x.stage.cast[i]; p.sum3 = 0; }); G.ids = ids;
    const card = (pic, k = 0) => { const b = x.$('ptCard'); b.hidden = !pic; if (pic) { if (b.firstChild !== pic) b.replaceChildren(pic, x.el('i')); b.lastChild.style.transform = `scaleX(${k})`; } };
    const big = s => x.$('feed').replaceChildren(x.el('span', { className: 'perfect', textContent: s })), say = (p, k, s, em) => x.feed(p, x.el('span', { className: k, textContent: s }), em ? x.el('em', { textContent: em }) : '');
    const setMusic = on => { music?.stop(); music = on ? new Player(tune, { start: rnd(2, 12), loop: true }) : null; };
    function next(t) {
      if (++r >= ids.length) return finish(); const d = GAMES[ids[r]]; T0 = t + INTRO; phase = 'intro'; g.clear(); setMusic(false); card(null); c = { T0, ps: G.ps, g, say, big, card, music: setMusic, span: (G.ps.length - 1) * x.stage.gap };
      G.ps.forEach((p, i) => { p.pt = p.of = 0; p.hist = []; p.m.jumpAt = p.m.duckAt = -9; p.x = x.stage.slotX(i); p.seen = false; p.run = 0; d.init1?.(p); }); d.init(c); G.round = c; G.t0 = T0; x.$('gName').textContent = `Ronda ${r + 1} de ${ids.length}: ${d.name}`; x.$('gWait').textContent = d.how;
    }
    function tick(t) {
      if (r < 0) next(t); if (screenOver) return; const d = GAMES[ids[r]], q = t - T0;
      G.ps.forEach((p, i) => { const up = p.m.air ? Math.max(0, p.m.rise) * .55 : 0, k = p.view || p.last || REST; const go = ids[r] !== 'comba' && p.walk; x.stage.poseOne(i, k, go ? go.vx : 0, up, go ? go.vg : 1); const at = p.av.root.position; p.x = at.x; p.z = at.z; });
      x.$('count').textContent = q < 0 && q > -3 ? Math.ceil(-q) : ''; if (phase === 'intro' && q > -3 && !G.beeps?.has(Math.ceil(q))) { (G.beeps ||= new Set()).add(Math.ceil(q)); beep(0, 660); }
      if (phase === 'intro' && q >= 0) { phase = 'play'; G.beeps = null; x.$('gWait').textContent = ''; beep(0, 990); if (ids[r] !== 'estatuas') setMusic(true); }
      if (phase === 'play') { play(q); x.$('gFill').style.transform = `scaleX(${Math.min(1, q / d.secs)})`; }
      if (phase === 'out' && t > T0) next(t);
    }
    function play(q) {
      const d = GAMES[ids[r]], shift = m => { m.t -= T0; m.jumpAt -= T0; m.duckAt -= T0; }, back = m => { m.t += T0; m.jumpAt += T0; m.duckAt += T0; };
      G.ps.forEach(p => shift(p.m)); d.tick(q, c); G.ps.forEach(p => back(p.m)); G.ps.forEach(p => x.setScore(p, (p.sum3 + (p.of ? p.pt / p.of : 0) * (q / d.secs)) / ids.length * 10000));
      if (q > d.secs) { phase = 'out'; setMusic(false); card(null); g.clear(); T0 = T0 + q + OUT; G.ps.forEach(p => { const v = p.of ? p.pt / p.of : 0; (p.marks ||= []).push(Math.round(v * 100)); p.sum3 += v; x.setScore(p, p.sum3 / ids.length * 10000); say(p, v > .7 ? 'perfect' : 'super', `${Math.round(v * 100)} puntos`); }); sfx.gold(); x.stage.burst(70); }
    }
    let screenOver = false;
    function finish() {
      screenOver = true; const top = [...G.ps].sort((a, b) => b.score - a.score)[0], s = Math.round(top.score), old = x.record('party') || 0, rec = s > old; if (rec) x.record('party', s);
      x.results({ name: `Fiesta: ${ids.map(i => GAMES[i].name).join(', ')}`, s, best: rec && s ? '¡Nuevo récord!' : `Récord: ${old}`, tip: G.ps.length > 1 ? '' : 'Tu nota en cada ronda, sobre 100:', rows: G.ps.length > 1 ? null : ids.map((id, i) => [GAMES[id].name, G.ps[0].marks[i]]), prizes: earn('party', starsOf(s)) });
    }
  }
  return { what, start, warm: () => renderLoop('party') };
}

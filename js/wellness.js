// Bienestar: Entrenamiento funcional, al ritmo de la música, y Estiramientos, con calma y también en silla.
import * as T from '../vendor/three.module.js';
import { lam } from './scenes.js';
import { venue } from './venues.js';
import { J, poseFromAngles } from './body.js';
import { fitPose, LEVELS } from './choreo.js';
import { bpmOf, renderLoop, beep, sfx } from './music.js';
import { open, clamp, BOX, clap } from './arena.js';
import { icon } from './walls.js';

const P = k => ({ k, p: poseFromAngles(k) }), two = (a, l, o) => P({ aR: a, aL: a, lR: l, lL: l, ...o }), REST2 = two([14, 9], [7, 3]), sq = [16, 6, 1.7, -.7];
const mix = (a, b, u) => { const o = {}; for (const q of ['aR', 'aL', 'lR', 'lL']) { const A = a[q] || [12, 8], B = b[q] || [12, 8]; o[q] = [0, 1, 2, 3].map(i => { const g = v => v[i] ?? (i === 3 ? v[2] ?? 0 : 0); return g(A) + (g(B) - g(A)) * u; }); } for (const q of ['lean', 'yaw']) o[q] = (a[q] || 0) + ((b[q] || 0) - (a[q] || 0)) * u; return poseFromAngles(o); };
const y = (h, i) => h.p[i * 3 + 1], knee = s => (h, E) => y(h, s > 0 ? J.knR : J.knL) - y(h, s > 0 ? J.knL : J.knR) > .1 * E, by = k => ({ ev: k });
/** Ejercicios: pasos que se alternan, uno por golpe de ritmo. ref se compara con la postura; test o ev miran un gesto concreto. */
export const MOVES = {
  jacks: { name: 'Saltos de tijera', tip: 'Abre y cierra brazos y piernas', steps: [{ g: two([152, 160], [28, 25]) }, { g: REST2 }] },
  star: { name: 'Estrella sin saltar', tip: 'Abre brazos y un pie, y vuelve', steps: [{ g: two([135, 140], [24, 21]) }, { g: REST2 }] },
  squat: { name: 'Sentadillas', tip: 'Baja la cadera y sube', steps: [{ g: P({ aR: [30, 30, 1.6, 1.6], aL: [30, 30, 1.6, 1.6], lR: sq, lL: sq }), ...by('duck') }, { g: REST2, rest: true }] },
  knees: { name: 'Rodillas arriba', tip: 'Sube una rodilla y luego la otra', steps: [{ g: P({ aR: [30, 40, .4, 1.4], aL: [30, 60, .9, 2], lR: [10, 4, 2.2, -.2], lL: [4, 2] }), test: knee(1) }, { g: P({ aL: [30, 40, .4, 1.4], aR: [30, 60, .9, 2], lL: [10, 4, 2.2, -.2], lR: [4, 2] }), test: knee(-1) }] },
  punch: { name: 'Golpes al frente', tip: 'Un puño y luego el otro', steps: [{ g: P({ aR: [70, 80, 1.8, 2], aL: [30, 130, .5, .9], lR: [16, 8], lL: [16, 8], yaw: -16 }), ...by('punch') }, { g: P({ aL: [70, 80, 1.8, 2], aR: [30, 130, .5, .9], lR: [16, 8], lL: [16, 8], yaw: 16 }), ...by('punch') }] },
  lunge: { name: 'Zancadas laterales', tip: 'Dobla una pierna y estira la otra', steps: [{ g: P({ aR: [90, 90], aL: [90, 90], lR: [44, 2], lL: [28, 30] }) }, { g: P({ aR: [90, 90], aL: [90, 90], lL: [44, 2], lR: [28, 30] }) }] },
  press: { name: 'Empuja el techo', tip: 'De los hombros hacia arriba', steps: [{ g: two([168, 176], [14, 8]) }, { g: two([62, 172], [14, 8]) }] },
  bend: { name: 'Costados', tip: 'Inclínate a un lado y al otro', steps: [{ g: P({ aL: [165, 192], aR: [22, 14], lR: [16, 10], lL: [16, 10], lean: 15 }) }, { g: P({ aR: [165, 192], aL: [22, 14], lR: [16, 10], lL: [16, 10], lean: -15 }) }] },
  skate: { name: 'Pasos laterales', tip: 'Un paso a un lado y otro al contrario', steps: [{ g: P({ aR: [70, 60], aL: [40, -50, .5], lR: [26, 10], lL: [18, 24], lean: 9 }), ...by('right'), x: .32 }, { g: P({ aL: [70, 60], aR: [40, -50, .5], lL: [26, 10], lR: [18, 24], lean: -9 }), ...by('left'), x: -.32 }] },
  jump: { name: 'Saltos', tip: 'Flexiona y salta', steps: [{ g: two([150, 160], [10, 6]), ...by('jump'), up: .34 }, { g: P({ aR: [30, 25], aL: [30, 25], lR: sq, lL: sq }), rest: true }] },
};
export const PLANS = { suave: { name: 'Suave, sin saltos', track: 'suave', every: 2, list: ['star', 'press', 'squat', 'bend', 'knees'] }, completo: { name: 'Completo', track: 'completo', every: 2, list: ['jacks', 'squat', 'punch', 'lunge', 'knees', 'press'] }, fuerte: { name: 'Intenso', track: 'fuerte', every: 2, list: ['jacks', 'squat', 'skate', 'punch', 'jump', 'knees', 'lunge'] } };
const STEPS = 24, OK = { facil: .55, normal: .62, dificil: .7 }, EASE = { facil: .8, normal: 1, dificil: 1.2 };
const legsIn = h => [J.knL, J.knR, J.anL, J.anR].every(j => h.v[j] > .4);
function cardOf(x) { return (pic, k = 0) => { const b = x.$('ptCard'); b.hidden = !pic; if (pic) { if (b.firstChild !== pic) b.replaceChildren(pic, x.el('i')); b.lastChild.style.transform = `scaleX(${k})`; } }; }
const layout = (x, n) => { if (n === 1) x.stage.frame(innerWidth > 760 ? -.02 : 0, innerWidth > 760 ? 0 : -.03, .86); };

export function fitMode(x) {
  const what = { id: 'funcional', mode: 'funcional', name: 'Entrenamiento funcional', cat: 'forma', how: 'Copia cada ejercicio a la vez que tu personaje. El ritmo lo marca la música.', opt: { key: 'plan', title: 'Sesión', items: Object.entries(PLANS).map(([k, p]) => [k, p.name]) } };
  async function start() {
    const plan = PLANS[x.option(what)] || PLANS.suave, music = await renderLoop(plan.track), n = x.players().length, B = 60 / bpmOf(plan.track), S = B * plan.every, bar = B * 4, REST = Math.ceil(7 / bar) * bar, show = cardOf(x);
    const parts = []; let at = REST; for (const id of plan.list) { parts.push({ m: MOVES[id], t: at }); at += STEPS * S; at = Math.ceil(at / bar - 1e-6) * bar + REST; } const pics = parts.map(q => icon(q.m.steps[0].g, '#19967a')), END = parts.at(-1).t + STEPS * S;
    const A = open(x, what, start, { world: x.tour() ? venue('gimnasio', { far: 11, C: [0, 1.6, 5.3], cap: 1.4, dim: 1.05 }, { sun: ['#fff3e0', 2.6, [-3, 7, 5]] }) : null, view: null, music, lead: 3.5, beat: true, name: 'Entrenamiento funcional', wait: '', tick, stop: () => show(null) }), { ps, say, card, G } = A; layout(x, n); let k = 0, i = 0, over = 0, called = -1; ps.forEach(p => { p.ok = p.run = p.top = 0; p.marks = []; p.sum = 0; }); G.info = () => ({ parts, k, i, S });
    /** ¿Ha hecho este paso a tiempo? Devuelve la nota de 0 a 1. */
    function rate(p, st, T0) {
      const E = EASE[p.lv], a = T0 - .42, b = T0 + .38, H = p.hist.filter(h => h.t > a && h.t < b); if (!H.length) return 0; if (st.rest) return !p.m.ducking || p.m.duckAt < T0 ? 1 : .4; if (st.ev === 'duck') return p.m.duckAt > a ? 1 : 0; if (st.ev === 'jump') return p.m.jumpAt > a ? 1 : 0; if (st.ev) return p.m.at[st.ev] > a ? 1 : 0; if (st.test) return H.some(h => st.test(h, E)) ? 1 : 0;
      let s = 0; for (const h of H) s = Math.max(s, fitPose(st.g, h, LEVELS[p.lv]).s); return s >= OK[p.lv] ? (s > .84 ? 1 : .75) : 0;
    }
    function tick(t) {
      if (over && t > over) return finish(); const q = parts[k], lag = x.lag() + .42; A.bar(t / END);
      // el paso i llega a su postura justo en el golpe
      const pose = c => { const u = (c - q.t) / S, a = Math.floor(u), f = u - a, st = q.m.steps, A0 = a < 0 ? { g: REST2 } : st[a % st.length], B0 = a + 1 < 0 || a + 1 >= STEPS + 1 ? { g: REST2 } : st[(a + 1) % st.length], e = f < .35 ? 0 : (v => v * v * (3 - 2 * v))((f - .35) / .65); return [mix(A0.g.k, B0.g.k, e), (A0.x || 0) * (1 - e) + (B0.x || 0) * e, (A0.up || 0) * Math.max(0, 1 - f * 2.4) + (B0.up || 0) * Math.max(0, (f - .7) / .3)]; };
      if (q && !over) {
        const demo = t < q.t ? q.t + ((t % (S * 2)) + S * 2) % (S * 2) : t, [ps0, X, up] = pose(demo); ps.forEach((_, j) => x.stage.poseOne(j, ps0, X, up)); const left = q.t - t;
        if (called !== k) { called = k; A.hint(''); x.$('gName').textContent = `Ejercicio ${k + 1} de ${parts.length}: ${q.m.name}`; } if (left > 0 && t > 0) { A.hint(left > .5 ? `${q.m.name}. ${q.m.tip}` : ''); x.$('count').textContent = left < 3 ? Math.ceil(left) : ''; const c = Math.ceil(left); if (left < 3 && G.b !== k + '.' + c) { G.b = k + '.' + c; beep(0, 660, .1); } } else if (t > 0) { A.hint(''); x.$('count').textContent = ''; }
        show(pics[k], t < q.t ? 1 - clamp(left / REST, 0, 1) : 1 - i / STEPS); const T0 = q.t + i * S;
        if (t > T0 + lag) { const st = q.m.steps[i % q.m.steps.length]; let good = 0; for (const p of ps) { const r = rate(p, st, T0); p.sum += r; (p.marks[k] ||= [0]); p.marks[k][0] += r; if (r) { p.ok++; p.run++; p.top = Math.max(p.top, p.run); good++; } else p.run = 0; if (!st.rest || !r) say(p, r === 1 ? 'perfect' : r ? 'super' : 'miss', r === 1 ? '¡ESO ES!' : r ? '¡BIEN!' : 'Sigue el ritmo', r ? (p.run > 0 && p.run % 8 === 0 ? `${p.run} seguidos` : '') : legsIn(p.hist.at(-1) || { v: [] }) ? q.m.tip : 'Aléjate: no se te ven los pies'); card(p, p.ok, `${p.run} seguidos`); } if (good) sfx.hit(Math.min(7, ps[0].run), .35); if (++i >= STEPS) { i = 0; k++; sfx.gold(); x.stage.burst(50); if (k >= parts.length) { over = t + 1.6; k = parts.length - 1; A.big('¡Sesión terminada!'); clap(1.5); show(null); } else A.big('¡Bien hecho!', 'Respira y prepárate'); } }
      } else ps.forEach((_, j) => x.stage.poseOne(j, two([152, 160], [12, 6]).p, 0, 0));
    }
    function finish() { const N = parts.length * STEPS; ps.forEach(p => { p.score = p.sum / N * 10000; }); A.end({ name: `Entrenamiento: ${plan.name}`, rec: p => Math.round(p.sum / N * 100), best: v => `${v} % a ritmo`, unit: p => `${Math.round(p.sum / N * 100)} %`, tip: `Racha más larga: ${ps[0].top}. Bebe agua y descansa un poco.`, rows: n > 1 ? null : parts.map((q, j) => [q.m.name, Math.round((ps[0].marks[j]?.[0] || 0) / STEPS * 100)]) }); }
  }
  return { what, start, warm: () => renderLoop((PLANS[x.option(what)] || PLANS.suave).track) };
}

const SIT = [9, 4, 2.6, .05], Z = { aire: ['Brazos al cielo', 'Crece hacia arriba al coger aire', { aR: [170, 177], aL: [170, 177] }], cruz: ['Abre los brazos', 'Hombros lejos de las orejas', { aR: [90, 90], aL: [90, 90] }], pecho: ['Abre el pecho', 'Codos atrás, como un cactus', { aR: [88, 178], aL: [88, 178] }], nuca: ['Manos juntas arriba', 'Junta las manos sobre la cabeza', { aR: [142, 208], aL: [142, 208] }], ladoR: ['Costado izquierdo', 'Inclínate a la derecha', { aL: [160, 196], aR: [18, 12], lean: 15 }], ladoL: ['Costado derecho', 'Inclínate a la izquierda', { aR: [160, 196], aL: [18, 12], lean: -15 }], uve: ['Uve amplia', 'Brazos en uve y respira', { aR: [140, 145], aL: [140, 145] }], abajo: ['Suelta los brazos', 'Deja caer los hombros', { aR: [22, 16], aL: [22, 16] }], diagR: ['Diagonal derecha', 'Un brazo arriba y otro abajo', { aR: [138, 140], aL: [42, 40] }], diagL: ['Diagonal izquierda', 'Cambia de lado', { aL: [138, 140], aR: [42, 40] }], jarra: ['Manos a la cintura', 'Espalda larga', { aR: [48, -48], aL: [48, -48] }] };
export const CALM = { hombros: { name: 'Cuello y hombros', hold: 8, list: 'aire abajo pecho nuca cruz jarra' }, espalda: { name: 'Espalda y costados', hold: 11, list: 'aire ladoR ladoL uve diagR diagL pecho aire abajo jarra' }, todo: { name: 'Cuerpo entero', hold: 14, list: 'abajo aire cruz pecho ladoR ladoL nuca uve diagR diagL jarra ladoR ladoL pecho aire abajo' } };
let calm; /** Acordes suaves sintetizados que se repiten sin corte. */
function pad() { return calm ||= (async () => { const sr = 32000, D = 24, c = new OfflineAudioContext(2, D * sr, sr), hz = m => 440 * 2 ** ((m - 69) / 12); [[48, 55, 60, 64, 67], [45, 52, 57, 60, 64], [41, 48, 57, 60, 65], [43, 50, 55, 59, 62]].forEach((ch, i) => ch.forEach((m, j) => { const o = c.createOscillator(), g = c.createGain(), t = i * 6; o.type = j ? 'sine' : 'triangle'; o.frequency.value = hz(m); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(.085, t + 2); g.gain.linearRampToValueAtTime(0, t + 5.98); o.connect(g); g.connect(c.destination); o.start(t); o.stop(t + 6); if (j > 1) { const b = c.createOscillator(), e = c.createGain(), s = t + j * 1.05; b.frequency.value = hz(m + 12); e.gain.setValueAtTime(.05, s); e.gain.exponentialRampToValueAtTime(.0008, s + 1.8 > D ? D : s + 1.8); b.connect(e); e.connect(c.destination); b.start(s); b.stop(Math.min(D, s + 1.8)); } })); return c.startRendering(); })(); }
export function stretchMode(x) {
  const what = { id: 'estirar', mode: 'estirar', name: 'Estiramientos', cat: 'forma', how: 'Copia la postura y mantenla mientras se llena el círculo. Sin prisa y sin dolor.', opt: { key: 'calma', title: 'Sesión', items: Object.entries(CALM).map(([k, s]) => [k, s.name]) }, opt2: { key: 'silla', title: 'Cómo', items: [['pie', 'De pie'], ['silla', 'En una silla']] } };
  async function start() {
    const id = CALM[x.option(what)] ? x.option(what) : 'hombros', se = CALM[id], chair = x.option(what, 2) === 'silla', music = await pad(), n = x.players().length, show = cardOf(x), leg = chair ? SIT : [9, 4], list = se.list.split(' ').map(k => { const [name, tip, a] = Z[k]; return { name, tip, ...P({ ...a, lR: leg, lL: leg }) }; }), pics = list.map(q => icon(q, '#0c8f87')), base = P({ aR: [14, 9], aL: [14, 9], lR: leg, lL: leg });
    const A = open(x, what, start, { world: x.tour() ? venue('yoga', { far: 5.2, C: [0, 2.4, 3.4], cap: 1.4, dim: 1.05 }, { sun: ['#fff0dc', 2.4, [-3, 7, 5]], look: { bloom: .18 } }) : null, view: null, music, lead: 3.5, name: `Estiramientos: ${se.name}`, wait: '', tick, stop() { show(null); x.stage.extra(null); } }), { ps, say, card, G } = A; layout(x, n);
    if (chair) { const g = new T.Group(), m = lam({ color: '#ffd23f', roughness: .5 }), d = lam({ color: '#2b0b1e' }), put = (mt, X, y, z, s) => { const q = new T.Mesh(BOX, mt); q.position.set(X, y, z); q.scale.set(...s); q.castShadow = true; g.add(q); }; ps.forEach((p, i) => { const X = x.stage.slotX(i), h = (p.av.d.shin + (p.av.d.ankle || .07)) * .97; put(m, X, h - .1, -.02, [.5, .07, .46]); put(m, X, h + .35, -.25, [.5, .5, .06]); for (const a of [-1, 1]) for (const b of [-.22, .18]) put(d, X + a * .21, (h - .12) / 2, b, [.05, h - .12, .05]); }); x.stage.extra(g); }
    let k = 0, held = 0, at = 2.5, was = base, over = 0, soft = 0; ps.forEach(p => { p.held = p.tot = 0; card(p, '0 s', ''); }); G.info = () => ({ q: list[k], k, over });
    const NEED = { facil: .5, normal: .58, dificil: .66 };
    function tick(t, dt) {
      if (over && t > over) return finish(); const q = list[k], u = clamp((t - at + 2.5) / 2.2, 0, 1), e = u * u * (3 - 2 * u), br = Math.sin(t * Math.PI / 4) * 1.5, tgt = over ? base : q; ps.forEach((_, i) => x.stage.poseOne(i, mix(was.k, { ...tgt.k, lean: (tgt.k.lean || 0) + (tgt.k.lean ? br * .5 : 0) }, e), 0, 0)); if (over || t < 0) return;
      A.bar((k + held / se.hold) / list.length); let good = 0; for (const p of ps) { const live = p.last && performance.now() - p.lastAt < 900, v = p.vis ? Float32Array.from(p.vis) : new Float32Array(21); for (const j of [13, 14, 15, 16, 17, 18, 19, 20]) v[j] = 0; const f = live && fitPose(q, { p: p.last, v }, LEVELS[p.lv]); p.good = !!f && f.s >= NEED[p.lv]; p.tip = f ? f.tip : 'Ponte donde te vea la cámara'; if (p.good && t > at) { good++; p.held += dt; p.tot += dt; } card(p, `${Math.round(p.tot)} s`, p.good ? '¡Mantén!' : 'Ajusta'); }
      if (t > at) { held += dt * (good ? 1 : .22); if (!good) { soft += dt; if (soft > 2.4) { soft = 0; for (const p of ps) say(p, 'good', 'Casi', p.tip); } } else soft = 0; }
      show(pics[k], clamp(held / se.hold, 0, 1)); x.$('gName').textContent = `${k + 1} de ${list.length}: ${q.name}`; A.hint(t < at ? `${q.name}. ${q.tip}` : t % 8 < 4 ? 'Coge aire…' : 'Suelta el aire…');
      if (held >= se.hold) { const all = ps.map(p => clamp(p.held / se.hold, 0, 1)); ps.forEach((p, i) => { p.pts += all[i]; p.held = 0; say(p, all[i] > .75 ? 'perfect' : 'super', all[i] > .75 ? '¡Muy bien!' : 'Bien'); }); sfx.hit(3, .5); was = q; held = 0; at = t + 3; if (++k >= list.length) { k = list.length - 1; over = t + 2.4; at = t + 2.5; A.hint(''); A.big('¡Qué bien sienta!'); show(null); } }
    }
    function finish() { const N = list.length; ps.forEach(p => { p.score = p.pts / N * 10000; }); A.end({ name: `Estiramientos: ${se.name}`, title: '¡Qué bien sienta!', rec: p => Math.round(p.tot), best: v => `${v} segundos estirando`, unit: p => `${Math.round(p.pts / N * 100)} %`, tip: `Has mantenido las posturas ${Math.round(ps[0].tot)} segundos.` }); }
  }
  return { what, start, warm: pad };
}

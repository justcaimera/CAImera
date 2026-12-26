// Pantalla de prueba: enseña al momento qué movimientos reconoce el juego. También es la guía de la primera partida.
import { Moves } from './moves.js';
import { Walk } from './walk.js';
import { REST, legsVisible, armsVisible } from './body.js';
import { sfx } from './music.js';
import { say } from './voice.js';

// cada movimiento: nombre, qué hay que hacer y cuándo ha ocurrido por última vez (segundos)
const LIST = {
  arms: ['Brazos arriba', 'Levanta los dos brazos', m => m.at.arms], right: ['Derecha', 'Da un paso a tu derecha', m => m.at.right], left: ['Izquierda', 'Da un paso a tu izquierda', m => m.at.left],
  jump: ['Salto', 'Salta', m => m.jumpAt], duck: ['Agacharse', 'Agáchate', m => m.duckAt], fwd: ['Adelante', 'Da un paso hacia la cámara', (m, w, t) => w.fwd > .3 ? t : -9], back: ['Atrás', 'Da un paso hacia atrás', (m, w, t) => w.fwd < -.3 ? t : -9],
  run: ['Correr', 'Corre en el sitio', (m, w, t) => m.cadence(t) > 1 ? t : -9], punch: ['Puñetazo', 'Da un puñetazo', m => m.at.punch], lift: ['Lanzar', 'Baja la mano y súbela deprisa', m => m.liftOk ?? -9],
};
const GUIDE = ['arms', 'right', 'left', 'jump', 'duck'];

export function probe(x) {
  const { $, el } = x; let S = null;
  function open(guided, done) {
    S = { guided, done, i: 0, m: new Moves(), w: new Walk(), t0: performance.now() / 1000 + 1.6, n: {}, seen: {}, bad: new Set(), peak: { sube: 0, baja: 0, der: 0, izq: 0, cerca: 0, lejos: 0, zancadas: 0 }, fr: 0, feet: 0, wait: 0, spoke: -1 };
    S.m.on.lift = (_, t) => { S.m.liftOk = t; }; for (const k in LIST) S.n[k] = 0;
    x.show('probe'); $('prT').textContent = guided ? 'Aprende en 30 segundos' : 'Prueba de movimientos'; $('prGuide').hidden = !guided; $('prFree').hidden = guided; $('prOk').textContent = guided ? 'Saltar la guía' : 'Terminar'; $('prMsg').textContent = '';
    $('prList').replaceChildren(...Object.entries(LIST).map(([k, [name]]) => { const b = el('button', { type: 'button' }, el('b', { textContent: name }), el('span', { textContent: '0' })); b.dataset.k = k; b.setAttribute('aria-pressed', 'false'); b.onclick = () => { S.bad.has(k) ? S.bad.delete(k) : S.bad.add(k); b.setAttribute('aria-pressed', S.bad.has(k)); }; return b; }));
    $('prSteps').replaceChildren(...GUIDE.map(() => el('i'))); step(); return see;
  }
  function step() { if (!S.guided) return; const k = GUIDE[S.i]; $('prSay').textContent = k ? LIST[k][1] : '¡Ya sabes jugar!'; [...$('prSteps').children].forEach((d, i) => d.classList.toggle('on', i < S.i)); S.from = performance.now() / 1000 - S.t0 + .7; }
  function see(fs) {
    if (!S) return; const f = fs[0], t = performance.now() / 1000 - S.t0; S.fr++; if (!f) { $('prSt').textContent = 'No te veo. Ponte delante de la cámara.'; return; }
    const dt = Math.min(.3, t - (S.lt ?? t)); S.lt = t; if (S.last) { const k = Math.exp(-dt / .032); for (let q = 0; q < f.p.length; q++) f.p[q] = S.last[q] * k + f.p[q] * (1 - k); } S.last = f.p; S.w.see(f, t); S.m.see(f, t, 1);
    if (legsVisible(f)) S.feet++; $('prSt').textContent = !armsVisible(f) ? 'Que se te vean los brazos.' : !legsVisible(f) ? 'Aléjate un poco: no se te ven los pies.' : 'Te veo bien, de la cabeza a los pies.'; if (t < 0) return;
    const P = S.peak; P.sube = Math.max(P.sube, S.m.rise); P.baja = Math.min(P.baja, S.m.rise); P.der = Math.max(P.der, S.m.off); P.izq = Math.min(P.izq, S.m.off); P.cerca = Math.max(P.cerca, S.w.fwd); P.lejos = Math.min(P.lejos, S.w.fwd); P.zancadas = Math.max(P.zancadas, S.m.cadence(t));
    for (const k in LIST) {
      const at = LIST[k][2](S.m, S.w, t); if (!(at > 0)) { continue; } const was = S.seen[k] ?? -9; S.seen[k] = at; if (at - was < .5) continue; S.n[k]++; const b = $('prList').querySelector(`[data-k=${k}]`); b.lastChild.textContent = S.n[k]; b.classList.remove('hit'); void b.offsetWidth; b.classList.add('hit');
      if (!S.guided) sfx.hit(2, .5); else if (k === GUIDE[S.i] && at > S.from) { sfx.gold(); x.stage.burst(30); S.i++; step(); if (S.i >= GUIDE.length) { S.end = t + 2.2; $('prOk').textContent = '¡A jugar!'; } }
    }
  }
  /** Se llama en cada imagen: mueve el personaje y avisa con la voz. */
  function tick(dt) {
    if (!S) return; const t = performance.now() / 1000 - S.t0; S.w.step(dt); if (S.last) { S.view ||= Float32Array.from(S.last); const k = 1 - Math.exp(-dt / .045); for (let i = 0; i < S.view.length; i++) S.view[i] += (S.last[i] - S.view[i]) * k; }
    x.stage.poseOne(0, S.view || REST, S.w.vx, S.m.air ? Math.max(0, S.m.rise) * .5 : 0, S.w.vg); if (S.guided && t > 0 && S.spoke !== S.i) { S.spoke = S.i; say($('prSay').textContent, { now: true }); } if (S.end && t > S.end) close();
  }
  function report() {
    const P = S.peak, s = Math.max(1, performance.now() / 1000 - S.t0 + 1.6), n = v => v.toFixed(2), bad = [...S.bad].map(k => LIST[k][0]);
    return ['Prueba de Just cAImera', ...Object.keys(LIST).map(k => `${LIST[k][0]}: ${S.n[k]}`), `No me reconoce bien: ${bad.join(', ') || 'nada marcado'}`, `Máximos: sube ${n(P.sube)}, baja ${n(P.baja)}, derecha ${n(P.der)}, izquierda ${n(P.izq)}, cerca ${n(P.cerca)}, lejos ${n(P.lejos)}, zancadas ${n(P.zancadas)}`, `Cámara: ${(S.fr / s).toFixed(0)} análisis por segundo, retraso ${Math.round(x.lag() * 1000)} ms, pies a la vista ${Math.round(S.feet / Math.max(1, S.fr) * 100)} %`].join('\n');
  }
  function close() { const d = S?.done; S = null; d?.(); }
  $('prOk').onclick = close;
  $('prCopy').onclick = async () => { const r = report(); try { await navigator.clipboard.writeText(r); $('prMsg').textContent = 'Resultado copiado. Ya puedes pegarlo en un mensaje.'; } catch { $('prMsg').textContent = r; } };
  return { open, tick, close, report, get on() { return !!S; }, get S() { return S; } };
}

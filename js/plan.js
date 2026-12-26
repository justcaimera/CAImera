// Plan semanal: sesiones cortas que mezclan baile, deporte, acción y estiramientos. Cambia cada semana.
import { GAMES, IMG, MINS } from './games.js';
import { ls } from './store.js';
const KINDS = { suave: ['Suave', '3 sesiones de unos 10 minutos', 3], media: ['Media', '3 sesiones de unos 15 minutos', 3], alta: ['Intensa', '4 sesiones de unos 20 minutos', 4] };
const POOL = { suave: { sport: ['bolos', 'golf', 'tenis'], play: ['simon', 'bateria', 'fruta', 'vuela'] }, media: { sport: ['tenis', 'portero', 'beisbol', 'basket'], play: ['fruta', 'esqui', 'muros', 'party', 'vuela'] }, alta: { sport: ['boxeo', 'tenis', 'basket'], play: ['aventura', 'race', 'jefe', 'esqui'] } };
const SHAPE = { suave: ['dance', 'sport', 'play', 'stretch'], media: ['dance', 'sport', 'fit', 'play', 'stretch'], alta: ['dance', 'fit', 'sport', 'play', 'dance', 'stretch'] };
export const week = (d = new Date()) => { const q = new Date(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate())); q.setUTCDate(q.getUTCDate() + 4 - (q.getUTCDay() || 7)); return `${q.getUTCFullYear()}-${Math.ceil(((q - Date.UTC(q.getUTCFullYear(), 0, 1)) / 864e5 + 1) / 7)}`; };
/** Sesiones de una semana: siempre las mismas para la misma semana e intensidad. */
export function sessions(kind, wk, dances) {
  const seed = [...wk + kind].reduce((h, c) => (h * 31 + c.charCodeAt(0)) >>> 0, 7), P = POOL[kind], easy = dances.filter(d => d.level !== 'Difícil'), D = kind === 'alta' ? dances : easy.length ? easy : dances, at = (a, i) => a[(seed + i) % a.length];
  return Array.from({ length: KINDS[kind][2] }, (_, s) => { let nd = 0; return SHAPE[kind].map(k => k === 'dance' ? { id: at(D, s * 2 + nd++).id, dance: true } : k === 'fit' ? { id: 'funcional', op: ['plan', kind === 'alta' ? 'fuerte' : s % 2 ? 'completo' : 'suave'] } : k === 'stretch' ? { id: 'estirar', op: ['calma', s % 2 ? 'espalda' : 'hombros'] } : { id: at(P[k], s) }); });
}
export function planner(x) {
  const { $, el } = x; let run = null; // sesión en marcha
  const dances = () => x.dances().filter(d => d.id !== 'demo' && !d.parts?.length), state = () => { const p = ls.get('plan', {}), kind = KINDS[p.kind] ? p.kind : 'suave', wk = week(); return p.week === wk && p.kind === kind && Array.isArray(p.done) ? p : { kind, week: wk, done: [] }; }, list = p => sessions(p.kind, p.week, dances());
  const info = q => q.dance ? { name: dances().find(d => d.id === q.id)?.name || 'Baile', img: IMG('baile'), mins: 2 } : { name: GAMES.find(g => g.id === q.id).name, img: IMG(q.id), mins: MINS[q.id] };
  function ui() {
    const p = state(), S = list(p); x.chips($('plKind'), Object.entries(KINDS).map(([k, v]) => [k, v[0]]), p.kind, k => { ls.set('plan', { kind: k, week: week(), done: [] }); ui(); });
    const full = S.filter((s, i) => (p.done[i] || 0) >= s.length).length; $('plSub').textContent = full === S.length ? '¡Plan de la semana completado! El lunes tendrás uno nuevo.' : `${KINDS[p.kind][1]}. Llevas ${full} de ${S.length}.`;
    const cur = S.findIndex((s, i) => (p.done[i] || 0) < s.length);
    $('plList').replaceChildren(...S.map((s, i) => { const n = Math.min(s.length, p.done[i] || 0), ok = n >= s.length, go = el('button', { type: 'button', className: 'btn' + (i === cur ? ' main' : ' ghost'), textContent: ok ? 'Repetir' : n ? 'Seguir' : 'Empezar' }); go.onclick = () => begin(i, ok);
      return el('li', { className: ok ? 'ok' : '' }, el('div', { className: 'plH' }, el('h3', { textContent: `Sesión ${i + 1}` }), el('span', { textContent: ok ? 'Hecha' : `Unos ${s.reduce((m, q) => m + info(q).mins, 0)} minutos` }), go), el('ol', {}, ...s.map((q, j) => { const f = info(q); return el('li', { className: j < n ? 'ok' : '' }, el('img', { src: f.img, alt: '', width: 640, height: 400 }), el('b', { textContent: f.name })); }))); }));
  }
  function begin(i, again) { const p = state(); if (again) { p.done[i] = 0; ls.set('plan', p); } run = { i }; next(); }
  function next() { const p = state(), s = list(p)[run.i], q = s?.[p.done[run.i] || 0]; if (!q) { run = null; x.show('plan'); return ui(); } if (q.op) ls.set('op.' + q.op[0], q.op[1]); run.id = q.id; x.play(q.id); }
  /** Al terminar una partida. Devuelve la nota para la pantalla final. */
  function after(id) {
    if (!run || run.id !== id) { run = null; return ''; } const p = state(), s = list(p)[run.i], n = p.done[run.i] = Math.min(s.length, (p.done[run.i] || 0) + 1); ls.set('plan', p); const q = s[n]; run.next = true;
    $('eNext').hidden = false; $('eNext').textContent = q ? `Siguiente: ${info(q).name}` : 'Ver mi plan'; $('eAgain').classList.remove('main'); return q ? `Plan semanal: ${n} de ${s.length} de esta sesión.` : '¡Sesión del plan completada!';
  }
  const stop = () => { if (run) { run = null; $('eNext').hidden = true; $('eAgain').classList.add('main'); } };
  return { ui, after, stop, next: () => { $('eNext').hidden = true; $('eAgain').classList.add('main'); next(); }, get run() { return run; } };
}

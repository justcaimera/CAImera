// Lo que une unos juegos con otros: el reto del día, el torneo y el perfil de cada jugador.
import * as T from '../vendor/three.module.js';
import { GAMES, IMG } from './games.js';
import { ls } from './store.js';
import { STARS, starsOf, earn } from './prizes.js';
import { poseFromAngles, REST } from './body.js';
import { say } from './voice.js';
import { sfx } from './music.js';

const pad = n => String(n).padStart(2, '0'), day = (d = new Date()) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`, ago = n => { const d = new Date(); d.setHours(12); d.setDate(d.getDate() - n); return day(d); };
const days = n => `${n} ${n === 1 ? 'día' : 'días'}`, PTS = [10, 7, 5, 3], WIN = [0, 1].map(k => poseFromAngles({ aR: [158 - k * 14, 170], aL: [158 - k * 14, 170], lR: [16, 8], lL: [16, 8], lean: k * 8 - 4 })), CLAP = [poseFromAngles({ aR: [40, 215, 1.2, 1.4], aL: [40, 215, 1.2, 1.4] }), poseFromAngles({ aR: [55, 150, 1.2, 1.2], aL: [55, 150, 1.2, 1.2] })];

export function club(x) {
  const { $, el } = x; let cup = null;
  // ---------- reto del día: el mismo para todo el mundo, según la fecha
  const pool = () => [...GAMES.filter(g => g.id !== 'reto').map(g => ({ id: g.id, name: g.name, game: true })), ...x.dances().filter(d => d.id !== 'demo' && !d.parts?.length).map(d => ({ id: d.id, name: d.name }))];
  function today() { const l = pool(), n = Math.floor(Date.parse(day() + 'T12:00:00Z') / 864e5); return l[(n * 7) % l.length]; }
  const daily = () => { const d = ls.get('daily', {}); return { last: d.last || '', best: +d.best || 0, n: d.last === ago(0) || d.last === ago(1) ? +d.n || 0 : 0, done: d.last === ago(0) }; };
  function dailyUI() { const t = today(), d = daily(); $('goDay').lastChild.replaceChildren(el('b', { textContent: d.done ? 'Reto de hoy, hecho' : `Reto de hoy: ${t.name}` }), el('small', { textContent: d.n ? `Racha de ${days(d.n)}` : 'Empieza tu racha' })); $('goDay').classList.toggle('done', d.done); }
  $('goDay').onclick = () => { x.unlock(); const t = today(); x.go(t.id); };
  function markDay(id) { const d = daily(); if (d.done || id !== today().id) return null; const n = d.n + 1, best = Math.max(n, d.best); ls.set('daily', { last: day(), n, best }); return { text: `¡Reto de hoy superado! Racha de ${days(n)}.`, prizes: earn('racha', Math.min(10, best)) }; }

  // ---------- perfil: tiempo jugado, partidas y mejores resultados de cada personaje
  function log(G, id, name) {
    const all = ls.get('profile', {}), seen = new Set(), secs = Math.min(3600, G.active || 0), now = day();
    for (const i of G.hum || G.ps.keys()) { const p = G.ps[i], k = p.ch.id; if (!k || seen.has(k)) continue; seen.add(k); const q = all[k] ||= { secs: 0, plays: 0, days: [], by: {} }; q.secs += secs; q.plays++; if (!q.days.includes(now)) q.days = [...q.days, now].slice(-60); const b = q.by[id] ||= { n: 0, s: 0 }; b.n++; b.name = name; b.s = Math.max(b.s, Math.round(p.score) || 0); }
    ls.set('profile', all);
  }
  let who = null;
  function profileUI() {
    const all = ls.get('profile', {}), list = x.chars().filter(c => all[c.id]).sort((a, b) => all[b.id].secs - all[a.id].secs); $('pfNone').hidden = list.length > 0; $('pfBox').hidden = !list.length; $('pfWho').replaceChildren(); if (!list.length) return; if (!list.some(c => c.id === who)) who = list[0].id;
    $('pfWho').replaceChildren(...list.map(c => { const b = el('button', { type: 'button' }, x.portrait(c), el('b', { textContent: c.name || 'Sin nombre' })); b.setAttribute('aria-pressed', c.id === who); b.onclick = () => { who = c.id; profileUI(); }; return b; }));
    const q = all[who], m = Math.floor(q.secs / 60), lv = Math.floor(m / 15) + 1, wk = Array.from({ length: 7 }, (_, i) => ago(6 - i)); $('pfLv').textContent = `Nivel ${lv}`; $('pfBar').value = (q.secs / 60 % 15) / 15; $('pfNext').textContent = `Te faltan ${Math.max(1, Math.ceil(lv * 15 - q.secs / 60))} minutos de juego para el nivel ${lv + 1}.`;
    $('pfNums').replaceChildren(...[[m, m === 1 ? 'minuto en movimiento' : 'minutos en movimiento'], [q.plays, q.plays === 1 ? 'partida' : 'partidas'], [wk.filter(d => q.days.includes(d)).length, 'días activos de los últimos 7']].map(([n, t]) => el('li', {}, el('b', { textContent: n }), el('span', { textContent: t }))));
    $('pfWeek').replaceChildren(...wk.map(d => { const on = q.days.includes(d), i = el('li', { className: on ? 'on' : '' }, el('i'), el('span', { textContent: new Date(d + 'T12:00').toLocaleDateString('es', { weekday: 'narrow' }).toUpperCase() })); i.setAttribute('aria-label', `${new Date(d + 'T12:00').toLocaleDateString('es', { weekday: 'long' })}: ${on ? 'activo' : 'sin jugar'}`); return i; }));
    $('pfBy').replaceChildren(...Object.values(q.by).sort((a, b) => b.n - a.n).map(b => { const st = el('div', { className: 'stars' }), n = starsOf(b.s); x.starRow(st, n); st.setAttribute('role', 'img'); st.setAttribute('aria-label', `${n} de ${STARS} estrellas`); return el('li', {}, el('b', { textContent: b.name }), el('span', { textContent: `${b.n} ${b.n === 1 ? 'vez' : 'veces'}` }), st); }));
  }

  // ---------- torneo
  const what = { id: 'torneo', mode: 'torneo', name: 'Torneo', how: 'Varias pruebas seguidas y un podio al final. En cada una se reparten puntos según el puesto; si juegas solo, puntúas de 0 a 100.', opt: { key: 'cupN', title: 'Duración', items: [['3', '3 pruebas'], ['5', '5 pruebas'], ['7', '7 pruebas']] }, opt2: { key: 'cupK', title: 'Pruebas', items: [['mix', 'De todo'], ['deportes', 'Deportes'], ['bailar', 'Bailes'], ['accion', 'Acción'], ['reflejos', 'Reflejos']] } };
  const mix = a => { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  function start() {
    const n = +x.option(what), kind = x.option(what, 2), of = c => mix(c === 'bailar' ? x.dances().filter(d => !d.parts?.length) : GAMES.filter(g => g.cat === c && g.id !== 'reto' && x.players().length <= (x.modes()[g.id].what.max || 4)).map(g => x.modes()[g.id].what)), decks = { bailar: of('bailar'), deportes: of('deportes'), accion: of('accion'), reflejos: of('reflejos') };
    const order = kind === 'mix' ? mix(['bailar', 'deportes', 'accion', 'reflejos']) : [kind], list = []; for (let i = 0; list.length < n; i++) { const k = order[i % order.length]; if (!decks[k].length) decks[k] = of(k).filter(c => c.id !== list.at(-1)?.id); list.push(decks[k].pop()); }
    cup = { list, i: 0, pts: x.players().map(() => 0), marks: [], cast: x.players() }; x.show('cup'); cupUI();
  }
  const top = () => Math.max(...cup.pts), rank = i => cup.pts.filter(v => v > cup.pts[i]).length + 1;
  function table(box) { const n = cup.cast.length, o = [...cup.pts.keys()].sort((a, b) => cup.pts[b] - cup.pts[a]); box.replaceChildren(...o.map(i => { const l = el('li', {}, el('b', { className: 'pos', textContent: n > 1 ? rank(i) : '★' }), x.portrait(cup.cast[i]), el('b', { textContent: cup.cast[i].name || `J${i + 1}` }), el('strong', { textContent: `${cup.pts[i]}` })); l.style.setProperty('--j', x.color(i)); return l; })); }
  const pic = c => IMG(c.mode ? c.id : 'baile');
  function cupUI() {
    const n = cup.list.length, end = cup.i >= n, c = cup.list[cup.i], solo = cup.cast.length < 2; $('cuT').textContent = end ? 'Podio' : `Prueba ${cup.i + 1} de ${n}`; $('cuNow').hidden = end; $('cuGo').textContent = end ? 'Otro torneo' : '¡A jugar!'; $('cuOut').textContent = end ? 'Menú principal' : 'Salir del torneo';
    if (!end) { $('cuImg').src = pic(c); $('cuName').textContent = c.name; $('cuHow').textContent = c.how || GAMES.find(g => g.id === c.mode)?.how || 'Copia los pasos de tu personaje.'; }
    $('cuList').replaceChildren(...cup.list.map((q, i) => el('li', { className: i < cup.i ? 'ok' : i === cup.i ? 'now' : '' }, el('b', { textContent: q.name }), el('span', { textContent: i < cup.i ? cup.marks[i].join(' · ') : '' })))); $('cuRank').hidden = !cup.i; table($('cuRank'));
    $('cuEnd').hidden = !end; if (!end) return; let msg, prizes = [];
    if (solo) { const avg = cup.pts[0] / n, m = avg >= 70 ? 3 : avg >= 50 ? 2 : avg >= 30 ? 1 : 0, r = ls.get('cups', {}), old = +r[n] || 0; if (cup.pts[0] > old) ls.set('cups', { ...r, [n]: cup.pts[0] }); msg = ['¡Torneo completado!', '¡Medalla de bronce!', '¡Medalla de plata!', '¡Medalla de oro!'][m]; prizes = earn('torneo', Math.min(5, m + (m ? 2 : 1))); $('cuEnd').textContent = `${msg} ${cup.pts[0]} puntos de ${n * 100}. ${cup.pts[0] > old && old ? '¡Nuevo récord!' : old ? `Tu récord: ${Math.max(old, cup.pts[0])}.` : ''}`; }
    else { const w = [...cup.pts.keys()].filter(i => cup.pts[i] === top()).map(i => cup.cast[i].name || `J${i + 1}`); msg = w.length > 1 ? `¡Empate entre ${w.slice(0, -1).join(', ')} y ${w.at(-1)}!` : `¡${w[0]} gana el torneo!`; prizes = earn('torneo', 3); $('cuEnd').textContent = msg; }
    if (prizes.length) { $('cuEnd').textContent += ` Premio nuevo: ${prizes.map(p => p.name).join(', ')}.`; x.newPrizes(); } sfx.prize(); say(msg, { now: true }); podium();
  }
  let blocks = null; const SPOT = [[0, .5], [-.95, .32], [.95, .18], [1.75, 0]];
  function podium() {
    x.stage.setCast(cup.cast); const g = new T.Group(), n = cup.cast.length, tex = t => { const c = document.createElement('canvas'); c.width = c.height = 128; const q = c.getContext('2d'); q.fillStyle = ['#ffd23f', '#dfe6ee', '#e2a06a'][t - 1]; q.fillRect(0, 0, 128, 128); q.fillStyle = '#2b0b1e'; q.font = '400 92px "Bowlby One", sans-serif'; q.textAlign = 'center'; q.textBaseline = 'middle'; q.fillText(t, 64, 70); const m = new T.CanvasTexture(c); m.colorSpace = T.SRGBColorSpace; return m; };
    const used = Math.min(3, Math.max(n, 1)); for (let i = 0; i < used; i++) { const [X, h] = SPOT[i], side = new T.MeshStandardMaterial({ color: ['#e0b01f', '#b6c0cc', '#b97a45'][i], roughness: .6 }), m = new T.Mesh(new T.BoxGeometry(.86, h, .8), [side, side, side, side, new T.MeshStandardMaterial({ map: tex(i + 1), roughness: .6 }), side]); m.position.set(X, h / 2, 0); m.castShadow = m.receiveShadow = true; g.add(m); }
    x.stage.extra(g); blocks = g; const o = [...cup.pts.keys()].sort((a, b) => cup.pts[b] - cup.pts[a]); cup.spot = []; o.forEach((i, k) => { cup.spot[i] = [k, rank(i)]; }); x.stage.burst(140);
  }
  /** Mueve a los personajes en el podio; devuelve false si no toca. */
  function tick(t) { if (!blocks || !cup?.spot) return false; cup.cast.forEach((_, i) => { const [k, r] = cup.spot[i], [X, h] = SPOT[k], q = Math.sin(t * 6 + k), p = (r === 1 ? WIN : CLAP)[q > 0 ? 1 : 0]; const s = (cup.soft ||= [])[i] ||= Float32Array.from(REST); for (let j = 0; j < s.length; j++) s[j] += (p[j] - s[j]) * .22; x.stage.stand(i, s, X, h + (r === 1 ? Math.max(0, q) * .1 : 0), 0, false); }); return true; }
  $('cuGo').onclick = () => { if (cup.i >= cup.list.length) { leave(); x.go('torneo'); } else x.play(cup.list[cup.i]); }; $('cuOut').onclick = () => x.show('home');
  function leave() { if (blocks) { x.stage.extra(null); blocks = null; } cup = null; $('eNext').hidden = true; for (const b of ['eAgain', 'eHome', 'eMore', 'eHand']) $(b).hidden = false; }

  /** Se llama al terminar cualquier partida. Devuelve lo que hay que añadir a la pantalla final. */
  function after(G, { s, name }) {
    const w = G.c || G.what, id = w.id; log(G, id, w.name || name); const d = markDay(id), out = { note: d?.text || '', prizes: d?.prizes || [] }; $('eCup').hidden = !cup; if (!cup) return out;
    const n = cup.cast.length; let pts; if (n < 2) pts = [Math.min(100, Math.round(s / 100))]; else { const v = G.ps.slice(0, n).map(p => Math.round(p.score)); pts = v.map(q => PTS[v.filter(o => o > q).length]); }
    cup.pts = cup.pts.map((q, i) => q + (pts[i] || 0)); cup.marks.push(pts); cup.i++; $('eCupT').textContent = `Clasificación del torneo tras ${cup.i} de ${cup.list.length} pruebas`; if (n > 1) $('eCup').lastChild.replaceChildren(); table($('eCup').lastChild);
    $('eNext').hidden = false; $('eNext').textContent = cup.i < cup.list.length ? `Siguiente: ${cup.list[cup.i].name}` : 'Ver el podio'; for (const b of ['eAgain', 'eHome', 'eMore']) $(b).hidden = true; return out;
  }
  $('eNext').onclick = () => { x.show('cup'); cupUI(); };
  return { what, start, after, tick, dailyUI, profileUI, leave, today, daily, resume: () => { x.show('cup'); cupUI(); }, get cup() { return cup; } };
}

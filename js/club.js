// Lo que une unos juegos con otros: el reto del día, el torneo y el perfil de cada jugador.
import * as T from '../vendor/three.module.js';
import { Troop } from './castle2.js';
import { GAMES, IMG } from './games.js';
import { ls } from './store.js';
import { STARS, starsOf, earn } from './prizes.js';
import { poseFromAngles, REST } from './body.js';
import { say } from './voice.js';
import { RULE } from './trials.js';
import { sfx } from './music.js';

const pad = n => String(n).padStart(2, '0'), day = (d = new Date()) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`, ago = n => { const d = new Date(); d.setHours(12); d.setDate(d.getDate() - n); return day(d); };
const days = n => `${n} ${n === 1 ? 'día' : 'días'}`, PTS = [10, 7, 5, 3], WIN = [0, 1].map(k => poseFromAngles({ aR: [158 - k * 14, 170], aL: [158 - k * 14, 170], lR: [16, 8], lL: [16, 8], lean: k * 8 - 4 })), CLAP = [poseFromAngles({ aR: [40, 215, 1.2, 1.4], aL: [40, 215, 1.2, 1.4] }), poseFromAngles({ aR: [55, 150, 1.2, 1.2], aL: [55, 150, 1.2, 1.2] })];

export function club(x) {
  const { $, el } = x; let cup = null;
  // ---------- reto del día: el mismo para todo el mundo, según la fecha
  const pool = () => [...GAMES.filter(g => g.id !== 'reto' && g.cat !== 'espejo').map(g => ({ id: g.id, name: g.name, game: true })), ...x.dances().filter(d => d.id !== 'demo' && !d.parts?.length).map(d => ({ id: d.id, name: d.name }))];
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
    const n = +x.option(what), kind = x.option(what, 2), of = c => mix(c === 'bailar' ? x.dances().filter(d => !d.parts?.length) : GAMES.filter(g => g.cat === c && g.id !== 'reto' && g.cat !== 'espejo' && x.players().length <= (x.modes()[g.id].what.max || 4)).map(g => x.modes()[g.id].what)), decks = { bailar: of('bailar'), deportes: of('deportes'), accion: of('accion'), reflejos: of('reflejos') };
    const order = kind === 'mix' ? mix(['bailar', 'deportes', 'accion', 'reflejos']) : [kind], list = []; for (let i = 0; list.length < n; i++) { const k = order[i % order.length]; if (!decks[k].length) decks[k] = of(k).filter(c => c.id !== list.at(-1)?.id); list.push(decks[k].pop()); }
    cup = { list, i: 0, pts: x.players().map(() => 0), marks: [], cast: x.players() }; x.show('cup'); cupUI();
  }
  // ---------- La Gran Prueba: las siete pruebas seguidas, con una hucha de monedas
  const gran = { id: 'gran', mode: 'gran', name: 'La Gran Prueba', how: 'Todas las pruebas seguidas. Cada una llena la hucha con hasta 100 monedas por jugador, y gana quien más reúna. Quien falla cae en la piscina de bolas y sigue jugando; si elegís «Quedas fuera», gana quien resista hasta el final.', opt: RULE, opt2: { key: 'gpN', title: 'Duración', items: [['7', 'Las siete pruebas'], ['4', 'Corta: cuatro']] } };
  function startGran() { const two = (...a) => a[Math.floor(Math.random() * 2)], ids = x.option(gran, 2) === '4' ? ['semaforo', two('galleta', 'canicas'), two('cuerda', 'comba'), two('puente', 'puertas')] : ['semaforo', 'galleta', 'cuerda', 'canicas', 'comba', 'puente', 'puertas'], cast = x.players(); cup = { gran: true, hard: x.option(gran) === 'out', list: ids.map(k => x.modes()[k].what), i: 0, pts: cast.map(() => 0), marks: [], cast, in: cast.map((_, i) => i), out: {}, pot: 0 }; x.show('cup'); cupUI(); }
  const castle = { id: 'castillo', mode: 'castillo', name: 'El Gran Castillo', how: 'Empiezas con una tropa de ayudantes. En cada prueba se quedan algunos en el barro: cuanto mejor lo hagas, menos pierdes. Con los que queden asaltas el castillo. Todos vais en el mismo equipo.', opt: { key: 'gcN', title: 'Duración', items: [['4', 'Corta: cuatro pruebas y el asalto'], ['8', 'Las ocho y el asalto']] } };
  function startCastle() { const one = (...a) => a[Math.floor(Math.random() * a.length)], ids = x.option(castle) === '8' ? ['piedras', 'canones', 'laberinto', 'rodillos', 'sumo', 'cuesta', 'seta', 'bollo'] : ['piedras', one('canones', 'rodillos'), one('sumo', 'seta', 'bollo'), one('laberinto', 'cuesta')], cast = x.players(), max = ids.length > 4 ? 24 : 14; cup = { castle: true, list: [...ids, 'asalto'].map(k => x.modes()[k].what), i: 0, pts: cast.map(() => 0), marks: [], cast, left: max, max, line: '' }; x.show('cup'); cupUI(); say('¡Empieza El Gran Castillo! Que nadie se manche… demasiado.', { now: true }); }
  /** Cuántos ayudantes se quedan en el barro según lo bien que ha ido la prueba. */
  function mudded(G) {
    const v = cup.cast.map((_, i) => Math.max(0, Math.min(100, Math.round((G.ps[i]?.score || 0) / 100)))), a = v.reduce((s, q) => s + q, 0) / v.length, last = cup.i === cup.list.length - 1; cup.pts = cup.pts.map((q, i) => q + v[i]); cup.i++; if (last) { cup.won = !!G.won; cup.left = G.left ?? cup.left; cup.marks.push([cup.won ? 'Conquistado' : 'Resiste']); return cup.line = cup.won ? '¡El castillo ha caído!' : 'El castillo resiste… por hoy.'; }
    const k = Math.min(cup.left - 2, a >= 80 ? 0 : a >= 60 ? 1 : a >= 35 ? 2 : 3); cup.left -= k; cup.marks.push([k ? `−${k}` : 'Nadie cae']); return cup.line = k ? k === 1 ? 'Uno se ha quedado en el barro. Dice que está calentito.' : `${k} se han quedado en el barro. ${['Han pedido toallas.', 'Dicen que es un balneario.', 'Mandan saludos.', 'Han fundado un club de cerditos.'][cup.i % 4]}` : '¡Nadie se ha manchado! Las lavadoras respiran.';
  }
  let army = null;
  /** La tropa que queda, formada detrás de los personajes. */
  function parade() { const g = new T.Group(); army = new Troop(g, cup.max, i => { const c = 7, r = i / c | 0; return [((i % c) - (c - 1) / 2) * .42 + (r % 2) * .2, 1.95, -1.2 - r * .5]; }, .95); army.at.forEach((p, i) => { p[1] = .02 + (i / 7 | 0) * .26; }); army.set(cup.left, -9); army.step(0); return g; }
  /** Reparte las monedas de una prueba y decide quién sigue. */
  function coins(G) {
    const got = cup.cast.map(() => '–'); cup.in.forEach((c, j) => { const v = Math.max(0, Math.min(100, Math.round((G.ps[j]?.score || 0) / 100))); got[c] = v; cup.pts[c] += v; cup.pot += v; }); cup.marks.push(got); cup.i++; let note = '';
    if (cup.hard) { const lost = cup.in.filter((_, j) => G.ps[j]?.failed), many = cup.cast.length > 1; if (lost.length && lost.length < cup.in.length) { for (const c of lost) cup.out[c] = cup.i; cup.in = cup.in.filter(c => !lost.includes(c)); note = `${lost.map(c => cup.cast[c].name || `J${c + 1}`).join(' y ')} ${lost.length > 1 ? 'quedan' : 'queda'} fuera.`; } else if (lost.length && !many) { cup.dead = cup.list[cup.i - 1].name; cup.i = cup.list.length; } else if (lost.length && cup.in.length > 1) note = 'Nadie la ha superado, así que seguís todos.'; if (many && cup.in.length === 1) cup.i = cup.list.length; }
    return note;
  }
  const val = i => cup.hard ? (cup.out[i] ?? 99) * 1e5 + cup.pts[i] : cup.pts[i], vals = () => cup.pts.map((_, i) => val(i)), top = () => Math.max(...vals()), rank = i => vals().filter(v => v > val(i)).length + 1, tag = i => cup.gran && cup.out[i] ? ' (fuera)' : '';
  let bank = null;
  /** Hucha de cristal que se llena con las monedas ganadas. */
  function piggy() {
    const g = new T.Group(), k = Math.min(1, cup.pot / (cup.cast.length * cup.list.length * 62)), n = Math.round(k * 420), R = .82, o = new T.Object3D(), m = new T.InstancedMesh(new T.CylinderGeometry(.085, .085, .022, 18), new T.MeshStandardMaterial({ color: '#ffc928', metalness: .75, roughness: .28, emissive: '#8a5200', emissiveIntensity: .45 }), Math.max(1, n)); let s = 5; const r = () => { s = s * 16807 % 2147483647; return s / 2147483647; };
    for (let i = 0; i < Math.max(1, n); i++) { const y = -R * .92 + 1.5 * R * k * (i / Math.max(1, n)), q = Math.sqrt(Math.max(0, (R * .9) ** 2 - y * y)) * Math.sqrt(r()), a = r() * 6.283; o.position.set(Math.cos(a) * q, y, Math.sin(a) * q); o.rotation.set(r() * 1.2 - .6, r() * 3, r() * 1.2 - .6); o.scale.setScalar(n ? 1 : 0); o.updateMatrix(); m.setMatrixAt(i, o.matrix); } m.frustumCulled = false; g.add(m);
    const ball = new T.Mesh(new T.SphereGeometry(R, 40, 28), new T.MeshStandardMaterial({ color: '#dff6ff', transparent: true, opacity: .24, roughness: .03, metalness: .1, depthWrite: false })), rim = new T.MeshStandardMaterial({ color: '#ff5fa2', roughness: .35 }), cap = new T.Mesh(new T.CylinderGeometry(.24, .3, .16, 28), rim), ring = new T.Mesh(new T.TorusGeometry(R * .55, .07, 12, 40).rotateX(Math.PI / 2), rim); cap.position.y = R + .03; ring.position.y = -R * .86; g.add(ball, cap, ring); g.position.set(0, 2.72, -.9); g.scale.setScalar(.85); return g;
  }
  function table(box) { const n = cup.cast.length, o = [...cup.pts.keys()].sort((a, b) => val(b) - val(a)); box.replaceChildren(...o.map(i => { const l = el('li', {}, el('b', { className: 'pos', textContent: n > 1 ? rank(i) : '★' }), x.portrait(cup.cast[i]), el('b', { textContent: (cup.cast[i].name || `J${i + 1}`) + tag(i) }), el('strong', { className: cup.gran ? 'coin' : '', textContent: `${cup.pts[i]}` })); l.style.setProperty('--j', x.color(i)); return l; })); }
  const pic = c => IMG(c.mode ? c.id : 'baile');
  function cupUI() {
    const n = cup.list.length, end = cup.i >= n, c = cup.list[cup.i], solo = cup.cast.length < 2; if (cup.gran) end ? x.seat(null) : x.seat(cup.in); if (cup.gran && !end && innerWidth > 760) x.stage.extra(bank = piggy()); $('cuT').textContent = end ? 'Podio' : `Prueba ${cup.i + 1} de ${n}`; $('cuNow').hidden = end; $('cuGo').textContent = end ? cup.gran ? 'Jugar otra vez' : 'Otro torneo' : '¡A jugar!'; $('cuOut').textContent = end ? 'Menú principal' : cup.gran ? 'Salir' : 'Salir del torneo'; $('cuPot').hidden = !cup.gran && !cup.castle; $('cuPot').className = cup.castle ? '' : 'coin'; $('cuPot').textContent = cup.castle ? `Tropa: ${cup.left} de ${cup.max}. ${cup.line}` : `Hucha: ${cup.pot} monedas`; if (cup.castle) { $('cuT').textContent = end ? cup.won ? '¡Conquistado!' : 'Fin del asalto' : cup.i === n - 1 ? 'El asalto final' : $('cuT').textContent; $('cuGo').textContent = end ? 'Jugar otra vez' : '¡A jugar!'; $('cuOut').textContent = end ? 'Menú principal' : 'Salir'; if (!end && innerWidth > 760) x.stage.extra(bank = parade()); }
    if (!end) { $('cuImg').src = pic(c); $('cuName').textContent = c.name; $('cuHow').textContent = c.how || GAMES.find(g => g.id === c.mode)?.how || 'Copia los pasos de tu personaje.'; }
    $('cuList').replaceChildren(...cup.list.map((q, i) => el('li', { className: i < cup.i ? 'ok' : i === cup.i ? 'now' : '' }, el('b', { textContent: q.name }), el('span', { textContent: cup.marks[i] ? cup.marks[i].join(' · ') : '' })))); $('cuRank').hidden = !cup.i; table($('cuRank'));
    $('cuEnd').hidden = !end; if (!end) return; let msg, prizes = [];
    if (cup.castle) {
      const r = ls.get('castillo', {}), k = cup.max, old = +r[k] || 0; if (cup.won && cup.left > old) ls.set('castillo', { ...r, [k]: cup.left }); msg = cup.won ? '¡Habéis conquistado El Gran Castillo!'.replace(solo ? 'Habéis' : '~', 'Has') : 'El castillo ha resistido. ¡A por la revancha!'; $('cuEnd').textContent = `${msg} ${cup.won ? `Llegan ${cup.left} de ${cup.max} compañeros.` : ''} ${cup.won && cup.left > old && old ? '¡Nuevo récord!' : ''}`.trim(); prizes = earn('castillo', cup.won ? cup.left > cup.max * .7 ? 5 : 4 : 2);
    } else if (cup.gran) {
      const max = cup.list.length * 100, r = ls.get('gran', {}), k = `${cup.list.length}${cup.hard ? 'x' : ''}`, best = Math.max(...cup.pts), old = +r[k] || 0; if (best > old) ls.set('gran', { ...r, [k]: best }); const w = [...cup.pts.keys()].filter(i => val(i) === top()).map(i => cup.cast[i].name || `J${i + 1}`);
      msg = solo ? cup.dead ? `Has llegado hasta «${cup.dead}».` : '¡Has superado La Gran Prueba!' : w.length > 1 ? `¡Empate entre ${w.slice(0, -1).join(', ')} y ${w.at(-1)}!` : `¡${w[0]} gana La Gran Prueba!`; $('cuEnd').textContent = `${msg} ${solo ? `${cup.pts[0]} monedas de ${max}.` : `La hucha tiene ${cup.pot} monedas.`} ${best > old && old ? '¡Nuevo récord!' : ''}`.trim(); prizes = earn('gran', cup.dead ? 1 : Math.max(1, Math.min(5, Math.round(best / max * 6))));
    } else if (solo) { const avg = cup.pts[0] / n, m = avg >= 70 ? 3 : avg >= 50 ? 2 : avg >= 30 ? 1 : 0, r = ls.get('cups', {}), old = +r[n] || 0; if (cup.pts[0] > old) ls.set('cups', { ...r, [n]: cup.pts[0] }); msg = ['¡Torneo completado!', '¡Medalla de bronce!', '¡Medalla de plata!', '¡Medalla de oro!'][m]; prizes = earn('torneo', Math.min(5, m + (m ? 2 : 1))); $('cuEnd').textContent = `${msg} ${cup.pts[0]} puntos de ${n * 100}. ${cup.pts[0] > old && old ? '¡Nuevo récord!' : old ? `Tu récord: ${Math.max(old, cup.pts[0])}.` : ''}`; }
    else { const w = [...cup.pts.keys()].filter(i => cup.pts[i] === top()).map(i => cup.cast[i].name || `J${i + 1}`); msg = w.length > 1 ? `¡Empate entre ${w.slice(0, -1).join(', ')} y ${w.at(-1)}!` : `¡${w[0]} gana el torneo!`; prizes = earn('torneo', 3); $('cuEnd').textContent = msg; }
    if (prizes.length) { $('cuEnd').textContent += ` Premio nuevo: ${prizes.map(p => p.name).join(', ')}.`; x.newPrizes(); } sfx.prize(); say(msg, { now: true }); podium();
  }
  let blocks = null; const SPOT = [[0, .5], [-.95, .32], [.95, .18], [1.75, 0]];
  function podium() {
    x.stage.setCast(cup.cast); const g = new T.Group(), n = cup.cast.length, tex = t => { const c = document.createElement('canvas'); c.width = c.height = 128; const q = c.getContext('2d'); q.fillStyle = ['#ffd23f', '#dfe6ee', '#e2a06a'][t - 1]; q.fillRect(0, 0, 128, 128); q.fillStyle = '#2b0b1e'; q.font = '400 92px "Bowlby One", sans-serif'; q.textAlign = 'center'; q.textBaseline = 'middle'; q.fillText(t, 64, 70); const m = new T.CanvasTexture(c); m.colorSpace = T.SRGBColorSpace; return m; };
    const used = Math.min(3, Math.max(n, 1)); for (let i = 0; i < used; i++) { const [X, h] = SPOT[i], side = new T.MeshStandardMaterial({ color: ['#e0b01f', '#b6c0cc', '#b97a45'][i], roughness: .6 }), m = new T.Mesh(new T.BoxGeometry(.86, h, .8), [side, side, side, side, new T.MeshStandardMaterial({ map: tex(i + 1), roughness: .6 }), side]); m.position.set(X, h / 2, 0); m.castShadow = m.receiveShadow = true; g.add(m); }
    x.stage.extra(g); blocks = g; const o = [...cup.pts.keys()].sort((a, b) => val(b) - val(a)); cup.spot = []; o.forEach((i, k) => { cup.spot[i] = [k, rank(i)]; }); x.stage.burst(140);
  }
  /** Mueve a los personajes en el podio; devuelve false si no toca. */
  function tick(t) { army?.step(t); if (!blocks || !cup?.spot) return false; cup.cast.forEach((_, i) => { const [k, r] = cup.spot[i], [X, h] = SPOT[k], q = Math.sin(t * 6 + k), p = (r === 1 ? WIN : CLAP)[q > 0 ? 1 : 0]; const s = (cup.soft ||= [])[i] ||= Float32Array.from(REST); for (let j = 0; j < s.length; j++) s[j] += (p[j] - s[j]) * .22; x.stage.stand(i, s, X, h + (r === 1 ? Math.max(0, q) * .1 : 0), 0, false); }); return true; }
  $('cuGo').onclick = () => { if (cup.i >= cup.list.length) { const id = cup.gran ? 'gran' : cup.castle ? 'castillo' : 'torneo'; leave(); x.go(id); } else { unbank(); x.play(cup.list[cup.i]); } }; $('cuOut').onclick = () => x.show('home');
  const unbank = () => { if (bank) { x.stage.extra(null); bank = army = null; } };
  function leave() { unbank(); x.seat(null); if (blocks) { x.stage.extra(null); blocks = null; } cup = null; $('eNext').hidden = true; for (const b of ['eAgain', 'eHome', 'eMore', 'eHand']) $(b).hidden = false; }

  /** Se llama al terminar cualquier partida. Devuelve lo que hay que añadir a la pantalla final. */
  function after(G, { s, name }) {
    const w = G.c || G.what, id = w.id; log(G, id, w.name || name); const d = markDay(id), out = { note: d?.text || '', prizes: d?.prizes || [] }; $('eCup').hidden = !cup; if (!cup) return out;
    if (cup.castle) { const note = mudded(G); $('eCupT').textContent = `${note} Tropa: ${cup.left} de ${cup.max}.`; say(note); } else if (cup.gran) { const note = coins(G); $('eCupT').textContent = `${note} Hucha: ${cup.pot} monedas`.trim(); if (note) say(note); } else {
    const n = cup.cast.length; let pts; if (n < 2) pts = [Math.min(100, Math.round(s / 100))]; else { const v = G.ps.slice(0, n).map(p => Math.round(p.score)); pts = v.map(q => PTS[v.filter(o => o > q).length]); }
    cup.pts = cup.pts.map((q, i) => q + (pts[i] || 0)); cup.marks.push(pts); cup.i++; $('eCupT').textContent = `Clasificación del torneo tras ${cup.i} de ${cup.list.length} pruebas`; } table($('eCup').lastChild);
    $('eNext').hidden = false; $('eNext').textContent = cup.i < cup.list.length ? `Siguiente: ${cup.list[cup.i].name}` : 'Ver el podio'; for (const b of ['eAgain', 'eHome', 'eMore']) $(b).hidden = true; return out;
  }
  
  return { what, gran, castle, start, startGran, startCastle, army: () => cup?.castle ? { n: cup.left, max: cup.max } : null, after, tick, dailyUI, profileUI, leave, today, daily, resume: () => { x.show('cup'); cupUI(); }, get cup() { return cup; } };
}

import { solve, legsVisible, armsVisible, assign, REST } from './body.js';
import { Walk, magOf } from './walk.js';
import { gesture } from './refine.js';
import { keep, replay } from './replay.js';
import { FPS, detailAt, buildTake, soften, sliceTake, poseAt, rootAt, findMoves, judge, rankOf, RANKS, LEVELS, comboOf, maxRaw, stepOf } from './choreo.js';
import { builtins, realDances, poseList } from './dances.js';
import { hand } from './hand.js';
import * as cal from './calib.js';
import { exportFile, importFile, exportDance } from './backup.js';
import { copyTake, setPose, setPart } from './edit.js';
import { raceMode } from './race.js';
import { partyMode } from './party.js';
import { tennisMode } from './tennis.js';
import { wallMode } from './walls.js';
import { boxMode, keeperMode, baseballMode, basketMode } from './sports.js';
import { bowlMode, golfMode } from './turns.js';
import { adventureMode } from './adventure.js';
import { fitMode, stretchMode } from './wellness.js';
import { challengeMode, list as retos } from './challenge.js';
import { CATS, GAMES, PACE, IMG, RECO } from './games.js';
import { PRIZES, KIND, STARS, starsOf, total, locked, earn } from './prizes.js';
import { fruitMode, simonMode } from './reflex.js';
import { drumMode } from './drums.js';
import { rideMode, flyMode } from './glide.js';
import { drawPicto } from './picto.js';
import { TRACKS, Player, renderTrack, decode, toWav, unlock, audio, bass, beep, sfx, menuMusic } from './music.js';
import { statueMode } from './statues.js';
import { mimicMode } from './mimic.js';
import { ls, saveChoreo, deleteChoreo, allChoreos } from './store.js';
import * as yts from './ytsearch.js';
import { YTPlayer, parseLink, prepare as ytPrepare } from './youtube.js';
import * as trk from './tracker.js';
import { Stage, THEMES } from './stage.js';
import { SCENES } from './scenes.js';
import { PLACES, placeOf, preload } from './places.js';
import { WHERE, whereOf } from './venues.js';
import { OPTIONS, DEFAULT_CHAR, PRESETS, randomChar } from './avatar.js';
import { face } from './rig.js';
import { GFX } from './gfx.js';
import { probe } from './probe.js';
import * as voice from './voice.js';
import { club } from './club.js';
import * as inst from './install.js';
import { cheer } from './cheer.js';
import { Auto, levelOf } from './adapt.js';
import { Watch, warnText } from './watch.js';
import { Report } from './report.js';
import * as how from './howto.js';
import { planner } from './plan.js';
import { bossMode } from './boss.js';
import { ninjaMode, moleMode, wipeMode } from './swat.js';
import { raftMode, leakMode } from './crew.js';
import { lavaMode, relayMode } from './floor.js';
import { volleyMode } from './volley.js';
import { mirrorMode } from './mirror.js';
import { skyMode, balloonMode, bubbleMode, fireflyMode } from './magic.js';
import { monsterMode, bandMode, faceMode, snowMode, paintMode } from './wonder.js';
import { bridgeMode, ropeMode, doorMode, tugMode } from './trials.js';
import { cookieMode, marbleMode } from './skill.js';
import { stonesMode, cannonMode, mazeMode, logMode } from './castle.js';
import { sumoMode, hillMode, mushroomMode, bunMode, siegeMode } from './castle2.js';
import { bombMode, shadowMode, redlightMode } from './family.js';
import { dodgeMode } from './dodge.js';

const $ = id => document.getElementById(id), el = (t, p = {}, ...k) => { const e = Object.assign(document.createElement(t), p); e.append(...k); return e; };
const mmss = s => Math.floor(s / 60) + ':' + String(Math.floor(s % 60)).padStart(2, '0');
let stage; try { stage = new Stage($('stage')); } catch (e) { $('no3d').hidden = false; throw e; }
const pip = $('pip'), pg = pip.getContext('2d');
const PCOL = ['#ffd23f', '#5ff0e0', '#ff8fc4', '#9dff6a']; // un color por jugador
// personajes: los creados, los retocados y los propios (el de versiones anteriores se conserva)
const old = ls.get('char', null), saved = ls.get('chars', null) || (old ? [{ ...DEFAULT_CHAR, ...old, id: 'mio', name: old.name || 'Mi personaje', kind: 'Propio' }] : []);
let chars = [...saved.filter(c => !c.preset), ...PRESETS.map(p => ({ ...p, ...saved.find(c => c.id === p.id) }))];
const byId = id => chars.find(c => c.id === id) || chars[0];
let players = (ls.get('players', null) || [chars[0].id]).slice(0, 4).map(id => byId(id).id), char = byId(players[0]);
const boot = window.cover || { step() {}, done() {} }; boot.step(.72, 'Montando el escenario');
let screen = '', live = [], liveAt = 0, onFrame = null, lagS = .08; // retraso de cámara y análisis, en segundos
const dances = builtins(), demo = dances[0]; const reals = realDances(); dances.splice(3, 0, ...reals);
const realsIn = () => Promise.all(reals.map(c => c.load().catch(() => null)));
let levels = [0, 1, 2, 3].map(i => { const v = ls.get('levels', [])[i]; return LEVELS[v] ? v : 'auto'; }), rule = ls.get('rule', 'duelo'), playing = ''; const LVN = { auto: 'Automática', ...Object.fromEntries(Object.entries(LEVELS).map(([k, l]) => [k, l.name])) };
const cfg = { lag: 0, lite: false, ...ls.get('cfg', {}) }, saveCfg = () => ls.set('cfg', cfg), lag = () => lagS + cfg.lag; voice.setVoice(cfg.voice !== false);
cfg.gfx ||= cfg.lite ? 'lite' : 'auto'; stage.setQuality(cfg.gfx);
// récords por baile y dificultad; los de versiones anteriores cuentan como «Normal»
const bests = ls.get('bests', {}), bestOf = (c, k) => bests[c.id]?.[k] || (k === 'normal' && (c.id === 'demo' ? ls.get('demoBest', 0) : c.best)) || 0;
const setBest = (c, k, v) => { (bests[c.id] ||= {})[k] = v; ls.set('bests', bests); };
earn('b.demo', starsOf(ls.get('demoBest', 0)));
stage.setCast([char]);

// ---------- pantallas
// música de los menús: calla al grabar, jugar o ver vídeos
const MENU = ['you', 'plan', 'how', 'home', 'cat', 'dance', 'char', 'who', 'bgs', 'prizes', 'cfg', 'about', 'retos', 'end', 'cup']; let heard = false;
function music() { const at = MENU.includes(screen), on = cfg.music !== false; $('goSnd').hidden = !at; $('goFull').hidden = !at || !canFull; $('goSnd').setAttribute('aria-pressed', on); $('goSnd').setAttribute('aria-label', on ? 'Quitar la música' : 'Poner la música'); $('goSnd').title = on ? 'Quitar la música' : 'Poner la música'; if (heard) menuMusic(at && on && !document.hidden); }
// pantalla completa: el botón solo sale donde el navegador la permite (en iPhone no)
const D = document, fullEl = () => D.fullscreenElement || D.webkitFullscreenElement, canFull = !!(D.fullscreenEnabled || D.webkitFullscreenEnabled);
function fullUI() { const on = !!fullEl(), b = $('goFull'), t = on ? 'Salir de pantalla completa' : 'Pantalla completa'; b.classList.toggle('on', on); b.setAttribute('aria-label', t); b.title = t; }
$('goFull').onclick = async () => { try { if (fullEl()) await (D.exitFullscreen || D.webkitExitFullscreen).call(D); else { const e = D.documentElement; await (e.requestFullscreen || e.webkitRequestFullscreen).call(e); } } catch { toast('El navegador no ha dejado abrir la pantalla completa. Prueba con la tecla F11.'); } };
for (const e of ['fullscreenchange', 'webkitfullscreenchange']) D.addEventListener(e, fullUI);
$('goSnd').onclick = () => { heard = true; unlock(); cfg.music = cfg.music === false; saveCfg(); music(); };
addEventListener('pointerdown', () => { if (!heard) { heard = true; music(); } }, { capture: true }); addEventListener('keydown', () => { if (!heard) { heard = true; music(); } });
let G = null; // partida en curso
const LAYOUT = { you: [.24, .02, 1], plan: [.24, .02, 1], how: [.24, .02, .95], home: [.19, .02, 1], char: [.24, .02, 1.1], dance: [.24, .02, 1], cat: [.24, .02, 1], retos: [.24, .02, 1], retoEd: [.34, .02, .7], about: [.24, .02, 1], who: [.24, .02, 1], bgs: [.24, .02, 1], setup: [.24, .02, 1], end: [.24, .02, 1], review: [.14, -.17, .68], game: [-.05, -.05, .9], prizes: [.24, .02, 1], cfg: [.24, .02, 1], calib: [0, -.02, .85], probe: [.24, .02, .95], cup: [.24, .02, .86], prep: [0, 0, 1], rec: [0, 0, 1], busy: [0, 0, 1] };
function show(n) {
  if (n !== 'game' && stage.own) stage.world(null); if (cl.cup && !['cup', 'how', 'prep', 'game', 'end'].includes(n)) cl.leave(); if (!['how', 'prep', 'game', 'end'].includes(n)) plan.stop();
  screen = n; document.querySelectorAll('.scr').forEach(s => s.classList.toggle('on', s.id === n)); layout();
  voice.hush(); const where = { prep: 'prep', probe: 'prep', rec: 'rec', game: 'game', calib: 'game' }[n] || (hand.on && 'menu'); pip.className = where || ''; pip.hidden = !where;
  if (n === 'prep' || n === 'probe') $(n === 'prep' ? 'slotPrep' : 'slotPr').append(pip); else if (pip.parentNode !== document.body) document.body.append(pip);
  if (['you', 'plan', 'how', 'home', 'dance', 'cat', 'retos', 'retoEd', 'about', 'char', 'end', 'bgs', 'who', 'prizes', 'cfg', 'cup'].includes(n)) { onFrame = null; if (!hand.on) { trk.stopCam(); live = []; } }
  if (n !== 'replay' && rp) { rp.stop(); rp = null; rpP?.stop(); rpP = null; } if (!['game', 'end'].includes(n)) stage.party(n === 'replay'); if (!['game', 'end', 'replay'].includes(n) && stage.bgId !== myBg()) stage.background(myBg()); if (!['game', 'end', 'replay'].includes(n)) stage.setCast(n === 'cup' ? players.map(byId) : [char]);
  music(); if (n === 'dance') { renderList(); tabs($('dTabs'), 'bailar'); } if (n === 'home') homeUI();
  if (n === 'home' || n === 'you' || n === 'plan' || n === 'cat' || n === 'retos' || n === 'about' || n === 'char' || n === 'dance' || n === 'setup' || n === 'cfg' || n === 'prizes') stage.theme('coral');
}
// en el móvil, el personaje ocupa el hueco que deja libre cada pantalla
const rect = q => document.querySelector(q).getBoundingClientRect(), FREE = { home: () => [rect('#home h1').bottom - 6, rect('.tiles').top, -.08], review: () => [rect(rvPick ? '#rvFix' : '.rvTop').bottom, rect('.rvBot').top] };
function layout() { if (screen === 'game' && G?.ps.length > 1 && innerWidth > 760) return stage.frame(-.03, .015, .76); const [x, y, z] = LAYOUT[screen] || [0, 0, 1]; if (innerWidth <= 760) { const box = FREE[screen]?.(); if (box) return stage.fit(...box); stage.frame(0, { game: -.04, prep: 0 }[screen] ?? -.27, { game: 1 }[screen] ?? .62); } else stage.frame(x, y, screen === 'cup' ? (cl.cup?.gran || cl.cup?.castle ? [.62, .62, .56, .46] : [1, .92, .66, .5])[players.length - 1] : z); }
addEventListener('resize', layout); $('creds').addEventListener('toggle', layout);
document.addEventListener('click', e => { const g = e.target.closest?.('[data-go]'); if (g) show(g.dataset.go); });
document.querySelectorAll('[data-cat]').forEach(b => { b.onclick = () => { unlock(); openCat(b.dataset.cat); }; }); $('goAbout').onclick = () => show('about');
$('goChar').onclick = () => { show('char'); charForm(); };
// ---------- fondos
const myBg = () => { const b = ls.get('bg', 'rayos'); return locked('bg', b) ? 'rayos' : b; }, tour = () => ls.get('tour', true); stage.background(myBg());
let bgsFrom = 'home', thumbs = false;
function openBgs(from) {
  bgsFrom = from; show('bgs'); const T0 = () => { $('bgTourT').textContent = tour() ? 'Cada baile ocurre en su propio lugar. El fondo que elijas abajo se ve en el menú y en los juegos que no tienen escenario.' : 'El fondo que elijas se verá también en todos los bailes.'; }; T0(); chips($('bgTour'), [[true, 'Un lugar para cada baile'], [false, 'Siempre mi fondo']], tour(), v => { ls.set('tour', v); T0(); }); if (thumbs) return; thumbs = true; const ids = Object.keys(SCENES);
  $('bgList').replaceChildren(...ids.map(id => { const need = locked('bg', id), b = el('button', { type: 'button', disabled: !!need }, el('i'), el('b', { textContent: SCENES[id][0] + (need ? ` (${need} ★)` : '') })); b.dataset.id = id; b.setAttribute('aria-pressed', id === stage.bgId); b.onclick = () => { stage.background(id); ls.set('bg', id); for (const x of $('bgList').querySelectorAll('button')) x.setAttribute('aria-pressed', x === b); }; if (PLACES[id]) b.firstChild.replaceWith(el('img', { src: `img/l-${id}.webp`, alt: '', loading: 'lazy' })); return b; }));
  $('bgList').children[0].before(el('h3', { textContent: 'Lugares reales' })); $('bgList').querySelector('[data-id=rayos]').before(el('h3', { textContent: 'Escenarios dibujados' }));
  const next = i => { if (i >= ids.length) return; requestAnimationFrame(() => { if (!PLACES[ids[i]]) $('bgList').querySelector(`[data-id=${ids[i]}]`).firstChild.replaceWith(stage.thumb(ids[i])); setTimeout(next, PLACES[ids[i]] ? 0 : 30, i + 1); }); }; next(0);
}
$('goBg').onclick = () => openBgs('home'); $('goBg2').onclick = () => openBgs('dance'); $('bgOk').onclick = () => show(bgsFrom);
$('full').onclick = () => (document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen?.())?.catch?.(() => { $('full').hidden = true; });

// ---------- controles reutilizables
function chips(box, items, value, cb) { box.replaceChildren(...items.map(([v, t, need]) => { const b = el('button', { type: 'button', textContent: need ? `${t} (${need} ★)` : t, disabled: !!need }); b.setAttribute('aria-pressed', v === value); b.onclick = () => { for (const x of box.children) x.setAttribute('aria-pressed', x === b); cb(v); }; return b; })); }
function swatches(box, items, value, cb, label) { box.replaceChildren(...items.map(([v, c], i) => { const b = el('button', { type: 'button' }); b.style.background = c; b.setAttribute('aria-label', `${label} ${i + 1}`); b.setAttribute('aria-pressed', v === value); b.onclick = () => { for (const x of box.children) x.setAttribute('aria-pressed', x === b); cb(v); }; return b; })); }

// ---------- personaje
const pics = new Map();
const faces = new Map();
/** Las personas realistas traen su foto; en modo ligero se dibujan como muñecos. */
function photo(c) { const d = el('canvas', { width: 168, height: 168 }), g = d.getContext('2d'); if (!faces.has(c.model)) { const m = new Image(); m.src = face(c.model); faces.set(c.model, m); } const m = faces.get(c.model), put = () => g.drawImage(m, 0, 0, 168, 168); if (m.complete && m.naturalWidth) put(); else m.addEventListener('load', put); return d; }
const portrait = c => { if (c.model && GFX.real) return photo(c); const k = JSON.stringify({ ...c, name: '' }); if (!pics.has(k)) pics.set(k, stage.portrait(c, REST)); const s = pics.get(k), d = el('canvas', { width: s.width, height: s.height }); d.getContext('2d').drawImage(s, 0, 0); return d; };
const saveChars = () => ls.set('chars', chars);
/** Galería de personajes; cada uno es un botón con su retrato. */
function gallery(box, active, cb, only = () => true) { box.replaceChildren(...chars.filter(only).map(c => { const b = el('button', { type: 'button' }, portrait(c), el('b', { textContent: c.name || 'Sin nombre' }), el('span', { textContent: c.kind || 'Propio' })); b.setAttribute('aria-pressed', c.id === active); b.onclick = () => cb(c); return b; })); }
const lastOf = {}; // último personaje usado de cada estilo
let picT; function setChar(k, v) { char[k] = v; saveChars(); if (k !== 'name') stage.setCast([char]); clearTimeout(picT); picT = setTimeout(charGallery, 350); }
function useChar(c) { char = c; players[0] = c.id; ls.set('players', players); stage.setCast([char]); charForm(); }
const styleOf = c => c.model ? 'real' : c.style === 'anim' ? 'anim' : 'toy';
function charGallery() { if (screen === 'char') { const now = styleOf(char); chips($('charKind'), [['real', 'Realistas'], ['anim', 'Animación'], ['toy', 'Infantiles']], now, v => { if (v === styleOf(char)) return; lastOf[now] = char.id; useChar(chars.find(c => c.id === lastOf[v]) || chars.find(c => styleOf(c) === v)); $('charPick').scrollLeft = 0; }); gallery($('charPick'), char.id, useChar, c => styleOf(c) === now); } $('delChar').hidden = !!char.preset || chars.length < 2; }
$('newChar').onclick = () => { const c = { ...randomChar('Personaje ' + (chars.filter(x => !x.preset).length + 1), styleOf(char) === 'toy' ? '' : 'anim'), id: 'p' + Date.now(), kind: 'Propio' }; chars.unshift(c); saveChars(); useChar(c); $('charPick').scrollLeft = 0; };
$('delChar').onclick = () => { const b = $('delChar'); if (b.textContent !== '¿Seguro?') { b.textContent = '¿Seguro?'; setTimeout(() => { b.textContent = 'Borrar'; }, 2500); return; } b.textContent = 'Borrar'; chars = chars.filter(c => c !== char); saveChars(); players = players.map(id => byId(id).id); useChar(byId(players[0])); };
function charForm() {
  const F = $('charForm'), out = [], name = el('input', { id: 'cname', maxLength: 16, value: char.name, autocomplete: 'off', placeholder: 'Escribe tu nombre' });
  name.oninput = () => setChar('name', name.value); out.push(el('label', {}, 'Nombre', name));
  const sl = el('div', { className: 'grid2' });
  for (const [k, t] of [['height', 'Altura'], ...(char.model ? [] : [['build', 'Complexión'], ['shoulders', 'Hombros'], ['hips', 'Caderas']])]) { const r = el('input', { type: 'range', min: 0, max: 1, step: .05, value: char[k], id: 'c-' + k }); r.oninput = () => setChar(k, +r.value); sl.append(el('label', {}, t, r)); }
  if (char.model) {
    const wear = (k, t) => { const b = el('div', { className: 'sw' }); swatches(b, [['', 'repeating-linear-gradient(45deg,#fff 0 7px,#c9b3ab 7px 14px)'], ...OPTIONS.cloth.map(c => [c, c])], char[k] || '', v => setChar(k, v), t); b.firstChild.setAttribute('aria-label', `${t}: original`); return el('fieldset', {}, el('legend', { textContent: t }), b); };
    F.replaceChildren(...out, sl, wear('wearA', 'Color de la ropa de arriba'), wear('wearB', 'Color de la ropa de abajo'), el('p', { className: 'note', textContent: 'La cara y el pelo de las personas realistas vienen con el modelo; la primera muestra devuelve la ropa original. Para cambiarlo todo, elige un personaje de Animación o Infantil.' + (GFX.real ? '' : ' Tienes puesto el modo ligero, que las dibuja como muñecos: puedes quitarlo en Ajustes.') })); charGallery(); return;
  }
  const colors = (k, t, list) => { const b = el('div', { className: 'sw' }); swatches(b, list.map(c => [c, c]), char[k], v => setChar(k, v), t); out.push(el('fieldset', {}, el('legend', { textContent: t }), b)); };
  const opts = (k, t, o) => { const b = el('div', { className: 'chips' }); chips(b, Object.entries(o).map(([v, n]) => [v, n, locked(k, v)]), char[k], v => setChar(k, v)); out.push(el('fieldset', {}, el('legend', { textContent: t }), b)); };
  const age = el('div', { className: 'chips' }); chips(age, [[true, char.style ? 'Niño o niña' : 'Infantil'], [false, 'Adulto']], !!char.kid, v => setChar('kid', v)); out.push(el('fieldset', {}, el('legend', { textContent: 'Edad' }), age));
  out.push(sl); colors('skin', 'Piel', OPTIONS.skin); if (char.style) colors('eyes', 'Ojos', OPTIONS.eyes); opts('hair', 'Peinado', OPTIONS.hair); colors('hairColor', 'Color de pelo', OPTIONS.hairColor);
  opts('top', 'Parte de arriba', OPTIONS.top); colors('topColor', 'Color de arriba', OPTIONS.cloth); opts('bottom', 'Parte de abajo', OPTIONS.bottom); colors('bottomColor', 'Color de abajo', OPTIONS.cloth);
  colors('shoes', 'Zapatillas', OPTIONS.cloth); opts('extra', 'Complemento', OPTIONS.extra); colors('glove', 'Color del complemento', OPTIONS.cloth); F.replaceChildren(...out); charGallery();
}
$('random').onclick = () => { if (char.model) { const o = chars.filter(c => c.model && c !== char); useChar(o[Math.floor(Math.random() * o.length)]); stage.burst(30); return; } Object.assign(char, randomChar(char.name, char.style)); saveChars(); stage.setCast([char]); charForm(); stage.burst(30); };

// ---------- lista de coreografías
let choreos = [], listed = 0;
// Versiones anteriores guardaban el vídeo subido entero: se sustituye por su sonido.
async function purgeVideos() {
  for (const c of await allChoreos()) {
    if (c.audio?.kind !== 'blob' || c.audio.blob.type.startsWith('audio/')) continue;
    try { c.audio = { kind: 'blob', blob: toWav(await decode(c.audio.blob), 240) }; } catch { c.audio = { kind: 'none' }; }
    await saveChoreo(c);
  }
}
const purged = purgeVideos().catch(() => {});
async function renderList() {
  const my = ++listed; await purged; const own = await allChoreos(); await Promise.race([realsIn(), new Promise(ok => setTimeout(ok, $('list').children.length ? 0 : 2500))]); if (my !== listed) return; choreos = [...own, ...dances.filter(c => c.P)]; if (reals.some(c => !c.P)) realsIn().then(L => { if (my === listed && screen === 'dance' && L.some(Boolean)) renderList(); });
  $('list').replaceChildren(...choreos.map(c => {
    const pic = drawPicto(c, c.moves.find(m => m.gold) || c.moves[0] || { t: 1 }, { size: 184, card: (THEMES[c.theme] || THEMES.coral)[0] }), voices = 1 + (c.parts?.length || 0);
    const go = el('button', { className: 'btn main', textContent: 'Jugar' }); go.onclick = () => openWho(c);
    const pr = el('button', { className: 'btn ghost', textContent: 'Practicar' }); pr.onclick = () => startPlay(c, true); const row = el('div', { className: 'row' }, go, pr);
    const more = el('div', { className: 'row more', hidden: true }); if (!c.demo) {
      const o = el('button', { className: 'btn ghost', textContent: 'Más opciones' }); o.setAttribute('aria-expanded', 'false'); o.onclick = () => { more.hidden = !more.hidden; o.setAttribute('aria-expanded', !more.hidden); }; row.append(o);
      const ed = el('button', { className: 'btn ghost', textContent: 'Corregir pasos' }); ed.onclick = () => editChoreo(c); const sh = el('button', { className: 'btn ghost', textContent: 'Enviar a un amigo' }); sh.onclick = () => shareDance(c); more.append(ed, sh);
      if (voices < 4) { const q = el('button', { className: 'btn ghost', textContent: 'Añadir pareja' }); q.onclick = () => recordPart(c); more.append(q); }
      const d = el('button', { className: 'btn ghost', textContent: 'Borrar' }); sure(d, async () => { await deleteChoreo(c.id); renderList(); }); more.append(d);
    }
    const best = Object.keys(LVN).filter(k => bestOf(c, k)).map(k => `${LVN[k]} ${bestOf(c, k)}`).join(', ');
    return el('li', {}, pic, el('div', {}, el('div', { className: 'nm' }, el('h3', { textContent: c.name }), c.demo ? favBtn('b.' + c.id, c.name) : ''), el('span', { textContent: [c.level, ...(c.real ? ['Bailarines reales'] : []), mmss(c.duration), `${c.moves.length} pasos`, voices > 1 && `${voices} coreografías a la vez`].filter(Boolean).join(', ') + (best ? `. Récord: ${best}` : '') }), row, more));
  }));
}
/** Un baile en un archivo: solo los movimientos y qué canción lleva. */
async function shareDance(c) {
  const slug = c.name.normalize('NFD').replace(/[^\w ]/g, '').trim().replace(/ +/g, '-').toLowerCase() || 'baile', f = new File([await exportDance(c)], `baile-${slug}.json`, { type: 'application/json' }), own = c.audio.kind === 'blob' ? ' Tu canción no va incluida: se bailará sin música.' : '';
  if (navigator.canShare?.({ files: [f] })) { try { await navigator.share({ files: [f], title: `Baile: ${c.name}` }); return toast('Baile compartido.' + own); } catch (e) { if (e.name === 'AbortError') return; } }
  const a = el('a', { href: URL.createObjectURL(f), download: f.name }); a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 60000); $('listMsg').textContent = `Archivo «${f.name}» descargado. Envíaselo a tu amigo, que tendrá que pulsar «Abrir un baile recibido».${own}`;
}
$('dOpen').onclick = () => $('dFile').click();
$('dFile').onchange = async () => { const f = $('dFile').files[0]; $('dFile').value = ''; if (!f) return; try { const r = await importFile(f); await renderList(); $('listMsg').textContent = r.choreos === 1 ? `Ya tienes el baile «${r.names[0]}».` : `Añadidos ${r.choreos} bailes.`; } catch { $('listMsg').textContent = 'Ese archivo no es un baile de Just cAImera o está dañado.'; } };
/** Botón que pide una segunda pulsación antes de hacer algo que no se puede deshacer. */
function sure(b, fn) { const t = b.textContent; b.onclick = () => { if (b.textContent !== '¿Seguro?') { b.textContent = '¿Seguro?'; setTimeout(() => { b.textContent = t; }, 2500); return; } b.textContent = t; fn(); }; }

// ---------- quién baila
let whoFor = null, slot = 0, spare = null; const optionOf = (c, i = 1) => { const o = i === 2 ? c.opt2 : c.opt, v = ls.get('op.' + o.key, ''); return o.items.some(q => q[0] === v) ? v : o.items[0][0]; };
function openWho(c, msg = '') { if (c?.moves) { if (tour()) preload(placeOf(c)); } else if (WHERE[c?.mode]) preload(whereOf(c.mode, c.opt && optionOf(c))); $('whoMsg').textContent = msg; $('whoT').textContent = c.name; $('whoHow').textContent = c.how || GAMES.find(g => g.id === c.mode)?.how || ''; const more = c.extra?.(); $('whoOpt').replaceChildren(...[c.opt, c.opt2].filter(Boolean).map((o, i) => { const b = el('div', { className: 'chips' }); chips(b, o.items, optionOf(c, i + 1), v => { ls.set('op.' + o.key, v); more?.sync(); }); return [el('fieldset', {}, el('legend', { textContent: o.title }), b), ...(i || !more ? [] : [more])]; }).flat()); capPlayers(c); $('whoDemo').hidden = !how.hasHow(c); whoFor = c; slot = 0; show('who'); whoUI(); }
const capPlayers = c => { if (spare) { players.push(...spare); spare = null; } if (c.max && players.length > c.max) spare = players.splice(c.max); };
function whoUI() {
  const n = players.length, voices = 1 + (whoFor.parts?.length || 0);
  $('whoN').parentNode.dataset.max = whoFor.max || 4; chips($('whoN'), [1, 2, 3, 4].slice(0, whoFor.max || 4).map(q => [q, q === 1 ? '1 jugador' : `${q}`]), n, q => { while (players.length < q) players.push((chars.find(c => !players.includes(c.id)) || chars[0]).id); players.length = q; spare = null; slot = Math.min(slot, q - 1); whoUI(); });
  ls.set('players', [...players, ...(spare || [])]); char = byId(players[0]); stage.setCast(players.map(byId)); stage.frame(...(innerWidth <= 760 ? [0, -.27, .62] : [.24, .02, [1, 1, .72, .52][n - 1]]));
  const pairs = canPair(whoFor), rules = whoFor.sides ? [['duelo', 'Uno contra otro'], ['equipo', 'Juntos contra la máquina']] : [['duelo', 'Cada uno por su cuenta'], ...(whoFor.mode ? [] : [['equipo', 'En equipo']]), ...(pairs ? [['parejas', '2 contra 2']] : [])]; $('whoRule').hidden = n < 2 || (!!whoFor.mode && !(whoFor.sides && n === 2) && !pairs); $('whoRuleT').textContent = whoFor.sides ? 'Equipos' : 'Puntuación'; chips($('whoRuleC'), rules, rules.some(q => q[0] === rule) ? rule : 'duelo', v => { rule = v; ls.set('rule', v); whoUI(); });
  $('whoLvT').textContent = n < 2 ? 'Dificultad' : `Dificultad del jugador ${slot + 1}`; chips($('whoLv'), Object.entries(LVN), levels[slot], v => { levels[slot] = v; ls.set('levels', levels); whoUI(); });
  $('whoSlots').hidden = n < 2; $('whoHint').textContent = (n < 2 ? 'Elige tu personaje.' : `Poneos en este orden, de izquierda a derecha de la pantalla. Elige el personaje del jugador ${slot + 1}.`) + (voices > 1 && n > 1 ? ' Cada uno tiene sus propios pasos: sigue la fila de tu color.' : '') + (whoFor.sides && n > 2 ? ` Los jugadores 1 y 2 van juntos contra ${n === 3 ? 'el 3 y la máquina' : 'el 3 y el 4'}.` : '') + (pairs && rule === 'parejas' ? ' Equipo rojo: jugadores 1 y 2. Equipo azul: jugadores 3 y 4.' : '');
  $('whoSlots').replaceChildren(...players.map((id, i) => { const c = byId(id), b = el('button', { type: 'button' }, portrait(c), el('b', { textContent: 'J' + (i + 1) }), el('span', { textContent: c.name }), el('span', { textContent: LVN[levels[i]] })); b.style.setProperty('--j', PCOL[i]); b.setAttribute('aria-pressed', i === slot); b.onclick = () => { slot = i; whoUI(); }; return b; }));
  gallery($('whoPick'), players[slot], c => { players[slot] = c.id; if (slot < players.length - 1) slot++; whoUI(); });
}
$('whoGo').onclick = () => { const no = whoFor.blocked?.(); if (no) { $('whoMsg').textContent = no; return; } startPlay(whoFor); }; $('whoBack').onclick = () => show(homeOf(whoFor));

// ---------- cámara y vista previa
const BONES = [[11, 12], [11, 23], [12, 24], [23, 24], [11, 13], [13, 15], [12, 14], [14, 16], [23, 25], [25, 27], [24, 26], [26, 28]];
function drawPip() {
  const v = trk.cam, w = v.videoWidth || 640, h = v.videoHeight || 360; if (pip.width !== w || pip.height !== h) { pip.width = w; pip.height = h; }
  pg.save(); pg.translate(w, 0); pg.scale(-1, 1); if (v.videoWidth) pg.drawImage(v, 0, 0, w, h); else { pg.fillStyle = '#2b0b1e'; pg.fillRect(0, 0, w, h); }
  live.forEach((one, who) => { if (!one) return; pg.lineCap = 'round'; for (const [lw, c] of [[h * .022, '#2b0b1e'], [h * .012, PCOL[who] || '#fff']]) { pg.lineWidth = lw; pg.strokeStyle = c; for (const [a, b] of BONES) { const p = one.img[a], q = one.img[b]; if ((p.visibility ?? 1) < .4 || (q.visibility ?? 1) < .4) continue; pg.beginPath(); pg.moveTo(p.x * w, p.y * h); pg.lineTo(q.x * w, q.y * h); pg.stroke(); } } });
  pg.restore();
}

/** Espera a que haya cámara y alguien bien colocado; resuelve true, o false si se cancela. */
let prepEnd = null;
function prep(title, resume, n = 1) {
  show('prep'); $('prepTitle').textContent = title; $('prepSkip').hidden = true; $('prepCam').hidden = trk.camOn(); $('prepBar').hidden = trk.ready();
  const msg = t => { if ($('prepMsg').textContent !== t) $('prepMsg').textContent = t; };
  let hold = 0, prev = performance.now(), failed = false; msg(trk.camOn() ? 'Preparando el detector…' : 'Necesito la cámara para seguir tus movimientos.');
  trk.loadModel(p => { $('prepBar').value = p; }).then(() => trk.setPeople(n)).then(() => { $('prepBar').hidden = true; }).catch(() => { failed = true; msg('No se pudo cargar el detector de movimiento. Revisa la conexión y vuelve a intentarlo.'); });
  return new Promise(done => {
    prepEnd = ok => { prepEnd = null; onFrame = null; ls.set('resume', null); done(ok); };
    $('prepCam').onclick = async () => {
      unlock(); ls.set('resume', { ...resume, at: Date.now() }); // al dar permiso, la página puede recargarse
      try { await trk.startCam(cfg.lite); $('prepCam').hidden = true; if (!trk.ready() && !failed) msg('Preparando el detector…'); }
      catch (e) { msg(e.name === 'NotFoundError' ? 'No encuentro ninguna cámara conectada.' : e.name === 'NotReadableError' ? 'Otra aplicación está usando la cámara. Ciérrala y prueba de nuevo.' : 'No hay permiso para usar la cámara. Actívalo en el navegador; en la app móvil no está disponible, abre el juego en un navegador de ordenador.'); }
    };
    $('prepSkip').onclick = () => prepEnd?.(true); $('prepBack').onclick = () => prepEnd?.(false);
    onFrame = fs => {
      const now = performance.now(), dt = now - prev; prev = now; const seen = fs.length, all = seen >= n, arms = all && fs.every(armsVisible), legs = all && fs.every(legsVisible);
      $('prepSkip').hidden = !arms;
      if (!seen) { hold = 0; msg(n > 1 ? 'Poneos delante de la cámara.' : 'Ponte delante de la cámara.'); } else if (!all) { hold = 0; msg(`Veo a ${seen} de ${n} jugadores. Dejad espacio entre vosotros.`); }
      else if (n > 1 && !arms) { hold = 0; msg('Que se os vean los brazos enteros.'); } else if (n > 1 && !legs) { hold = 0; msg('Dad unos pasos atrás para que se os vean los pies.'); } else if (!arms) { hold = 0; msg('Que se te vean los brazos enteros.'); }
      else if (!legs) { hold = 0; msg('Da unos pasos atrás para que se te vean los pies.'); }
      else { hold += Math.min(dt, 200); msg(n > 1 ? '¡Perfecto! Quedaos ahí…' : '¡Perfecto! Quédate ahí…'); if (hold > 1400) prepEnd?.(true); }
    };
  });
}

const play = (aud, buffer, o) => aud.kind === 'yt' ? new YTPlayer(aud, o) : new Player(buffer, o);
const waitText = p => p.waiting ? (p.stuck ? 'Si el vídeo no arranca, pulsa ▶ en él.' : 'Esperando al vídeo…') : '';

// ---------- grabar
const setup = { music: 'disco', secs: 30, yt: 0, file: null }, LONG = 900; // yt: 0 es el vídeo entero, hasta 15 minutos
$('ytGo').onclick = () => { const shut = setup.music === 'yt' && !ytSel && !$('ytLink').value.trim(); setup.music = shut ? 'disco' : 'yt'; setupUI(); if (shut) return; if (!ytSel && matchMedia('(hover: hover)').matches) $('ytLink').focus(); };
function setupUI() {
  fineUI(); chips($('music'), [...Object.entries(TRACKS).map(([k, t]) => [k, t.name]), ['none', 'Sin música']], setup.music, v => { setup.music = v; note(); });
  note();
}
/** Con YouTube, el baile dura lo que el vídeo salvo que se elija menos. */
function secsUI() {
  const yt = setup.music === 'yt', all = [[15, '15 s'], [30, '30 s'], [45, '45 s'], [60, '1 min'], [120, '2 min'], [240, '4 min']], left = yt && ytSel?.time ? Math.max(0, toSecs(ytSel.time) - toSecs($('ytFrom')?.value)) : 0;
  if (!yt) return chips($('secs'), all, setup.secs, v => { setup.secs = v; }); if (left && setup.yt >= left) setup.yt = 0;
  chips($('secs'), [[0, left > LONG ? 'Máximo (15 min)' : left ? `Todo el vídeo (${mmss(left)})` : 'Todo el vídeo'], ...all.filter(q => !left || q[0] < left)], setup.yt, v => { setup.yt = v; });
}
// buscador de YouTube: la misma casilla admite un texto o un enlace
let ytSel = null, ytTurn = 0; const toSecs = t => (t || '').split(':').reduce((a, b) => a * 60 + (parseInt(b, 10) || 0), 0);
const ytCard = v => [el('img', { src: v.img, alt: '', loading: 'lazy' }), el('span', { className: 'len', textContent: v.time, hidden: !v.time }), el('b', { textContent: v.title }), el('small', { textContent: v.by })];
function ytChoose(v) {
  ytSel = v; setup.yt = 0; secsUI(); $('ytList').replaceChildren(); $('ytMsg').textContent = ''; $('setupMsg').textContent = ''; const p = $('ytPick'); p.hidden = !v; if (!v) return;
  const from = el('input', { type: 'text', id: 'ytFrom', value: '0:00', inputMode: 'numeric' }), again = el('button', { type: 'button', className: 'btn ghost small', textContent: 'Cambiar' }); again.onclick = () => { ytChoose(null); $('ytLink').focus(); };
  const lab = el('label', {}, 'Empieza en (min:seg) ', from); $('ytLink').value = ''; p.replaceChildren(el('div', { className: 'vid' }, ...ytCard(v)), el('div', { className: 'opt' }, lab, again)); from.oninput = secsUI; secsUI();
}
async function ytSearch() {
  const q = $('ytLink').value.trim(), out = $('ytMsg'), me = ++ytTurn; $('setupMsg').textContent = ''; if (!q) { out.textContent = 'Escribe una canción o un artista.'; return; }
  if (parseLink(q)) { ytChoose(null); $('ytLink').value = q; out.textContent = 'Enlace reconocido. Ya puedes ir a la cámara.'; return; }
  if (!yts.hasKey()) { out.replaceChildren('Para buscar aquí falta la clave gratuita de YouTube. Ponla en Ajustes o ', el('a', { href: 'https://www.youtube.com/results?search_query=' + encodeURIComponent(q), target: '_blank', rel: 'noopener', textContent: 'busca en YouTube' }), ' y pega el enlace.'); return; }
  out.textContent = 'Buscando…'; $('ytFind').disabled = true;
  try { const vs = await yts.search(q); if (me !== ytTurn) return; ytChoose(null); $('ytLink').value = q; out.textContent = vs.length ? 'Elige un vídeo:' : 'No hay resultados. Prueba con otras palabras.'; $('ytList').replaceChildren(...vs.map(v => { const b = el('button', { type: 'button', className: 'vid' }, ...ytCard(v)); b.onclick = () => ytChoose(v); return b; })); }
  catch (e) { if (me === ytTurn) { $('ytList').replaceChildren(); out.textContent = e.message; } } finally { $('ytFind').disabled = false; }
}
$('ytFind').onclick = ytSearch; $('ytLink').onkeydown = e => { if (e.key === 'Enter') { e.preventDefault(); ytSearch(); } };
const keyNote = () => { $('ytKeyNote').textContent = yts.ownKey() ? 'Clave guardada en este navegador.' : yts.hasKey() ? 'El juego ya tiene una clave. Pon la tuya solo si quieres usar otra.' : 'Sin clave: puedes seguir pegando enlaces.'; };
$('ytKey').value = yts.ownKey(); $('ytKey').onchange = () => { yts.setKey($('ytKey').value); keyNote(); }; keyNote();
const note = () => { const yt = setup.music === 'yt'; $('ytField').hidden = !yt; $('ytGo').setAttribute('aria-expanded', yt); $('ytGo').setAttribute('aria-pressed', yt); $('songGo').setAttribute('aria-pressed', setup.music === 'file'); $('songNote').textContent = setup.music !== 'file' ? '' : setup.file ? `Canción: ${setup.file.name}. Si es más corta, la grabación acaba con ella.` : 'Aún no has elegido ningún archivo.'; secsUI(); };
$('songGo').onclick = () => { setup.music = 'file'; setupUI(); $('song').click(); };
$('song').onchange = () => { setup.file = $('song').files[0] || setup.file; note(); };
$('goRec').onclick = () => { unlock(); $('setupMsg').textContent = ''; if (setup.music === 'yt' && !ytSel) setup.music = 'disco'; setupUI(); show('setup'); };
let samples = [], recPlayer = null, take = null;

// los avisos salen al final del panel: se desplaza hasta ellos
new MutationObserver(() => { if ($('setupMsg').textContent) $('setupMsg').scrollIntoView({ block: 'nearest' }); }).observe($('setupMsg'), { childList: true, characterData: true, subtree: true });
$('recGo').onclick = async () => {
  unlock(); let buffer = null, secs = setup.secs, aud = { kind: 'none' };
  $('setupMsg').textContent = '';
  if (setup.music === 'file') {
    if (!setup.file) { $('song').click(); return; }
    try { buffer = await decode(setup.file); secs = Math.min(secs, buffer.duration); aud = { kind: 'blob', blob: setup.file.type.startsWith('audio/') ? setup.file : toWav(buffer, secs) }; } catch { $('setupMsg').textContent = 'No se puede leer esa canción. Prueba con un MP3 o un WAV.'; return; }
  } else if (setup.music === 'yt') {
    const link = parseLink($('ytLink').value), v = link || (ytSel && { id: ytSel.id, from: toSecs($('ytFrom')?.value) }); if (!v) { $('setupMsg').textContent = 'Busca una canción y elige un vídeo, o pega un enlace de YouTube.'; $('ytLink').focus(); return; }
    $('recGo').disabled = true; $('recGo').textContent = 'Abriendo YouTube…'; try { await ytPrepare(v.id); } catch (e) { $('setupMsg').textContent = e.message; return; } finally { $('recGo').disabled = false; $('recGo').textContent = 'Ir a la cámara'; }
    aud = { kind: 'yt', ...v }; secs = setup.yt || LONG;
  } else if (setup.music !== 'none') { aud = { kind: 'track', id: setup.music }; buffer = await renderTrack(setup.music, secs); }
  if (!await prep('Colócate para grabar', { to: 'setup' })) return show('setup');
  record({ aud, buffer, secs, start: 0, fail: m => { setupUI(); show('setup'); $('setupMsg').textContent = m; } });
};
function record({ aud, buffer, secs, start, fail, partner = null, min = 3, done = null }) {
  show('rec'); samples = []; recPlayer = play(aud, buffer, { start, lead: 4, ticks: true });
  onFrame = fs => { const t = recPlayer.time() - lag(); if (t >= -.2 && t <= secs) samples.push({ t, f: fs[0] ? { ...fs[0], img: null } : null, d: cfg.fine ? gesture(trk.detail) : null }); };
  const end = () => { const d = aud.kind === 'yt' && recPlayer.time() > 0 ? recPlayer.duration - recPlayer.start : 0; return d > 0 ? Math.min(secs, d) : secs; }; // lo que queda de vídeo
  const stop = async () => { if (screen !== 'rec') return; const t = Math.min(end(), recPlayer.time()); recPlayer.stop(); onFrame = null; if (t < min) return fail(done ? 'El tramo no se ha grabado entero.' : 'La grabación debe durar al menos 3 segundos.'); beep(0, 1200); if (done) return done(samples, t); finishTake(samples, t, aud, buffer, partner); };
  $('recStop').onclick = stop; recTick = () => { const t = recPlayer.time(); if (recPlayer.error) { recPlayer.stop(); onFrame = null; return fail(recPlayer.error.message); } $('recWait').textContent = waitText(recPlayer); $('recLive').textContent = t < 0 ? 'Prepárate' : 'Grabando'; $('recTime').textContent = t < -4.2 ? '' : t < 0 ? String(Math.ceil(-t)) : aud.kind === 'yt' && end() < LONG ? `${mmss(t)} de ${mmss(end())}` : mmss(t); $('recFill').style.transform = `scaleX(${Math.max(0, Math.min(1, t / end()))})`; if (t >= end() || recPlayer.ended) stop(); };
}
const listMsg = m => { show('dance'); $('listMsg').textContent = m; };
/** Graba otra coreografía sobre la misma música, para que la baile la pareja. */
async function recordPart(c) {
  unlock(); $('listMsg').textContent = ''; if (c.audio.kind === 'yt') try { await ytPrepare(c.audio.id); } catch (e) { return listMsg(e.message); }
  const buffer = await Promise.resolve(bufferFor(c)).catch(() => null); if (!await prep(`Colócate para grabar la pareja de «${c.name}»`, { to: 'dance' })) return show('dance');
  record({ aud: c.audio, buffer, secs: c.duration, start: c.audioStart, partner: c, fail: listMsg });
}
let recTick = null;

$('vidGo').onclick = () => $('vid').click();
$('vid').onchange = async () => {
  const file = $('vid').files[0]; $('vid').value = ''; if (!file) return;
  unlock(); show('busy'); $('busyTitle').textContent = 'Preparando el detector'; $('busyBar').value = 0;
  const v = document.createElement('video'); v.muted = true; v.playsInline = true; v.src = URL.createObjectURL(file);
  const fail = m => { URL.revokeObjectURL(v.src); setupUI(); show('setup'); $('setupMsg').textContent = m; };
  try { await new Promise((ok, no) => { v.onloadeddata = ok; v.onerror = no; }); } catch { return fail('No se puede leer ese vídeo. Prueba con un MP4.'); }
  try { await trk.loadModel(p => { $('busyBar').value = p; }); await trk.setPeople(1); } catch { return fail('No se pudo cargar el detector de movimiento.'); }
  let buffer = null, aud = { kind: 'none' }; try { buffer = await decode(file); aud = { kind: 'blob', blob: toWav(buffer, 240) }; /* nunca el vídeo */ } catch { /* vídeo sin sonido */ }
  $('busyTitle').textContent = 'Aprendiendo los pasos del vídeo'; $('busyStop').hidden = false; const S = [], max = Math.min(240, v.duration);
  await v.play(); let halt = false; $('busyStop').onclick = () => { halt = true; };
  await new Promise(ok => { let cost = 0; const go = async () => { const a = performance.now(), t = v.currentTime, f = await trk.analyze(v).catch(() => null); if (f) { if (cfg.fine && f[0]) trk.lookCloser(f[0], v); S.push({ t, f: f[0] ? { ...f[0], img: null } : null, d: cfg.fine ? gesture(trk.detail) : null }); cost += (performance.now() - a - cost) * .2; const rate = Math.min(1, Math.max(.2, 32 / cost)); if (Math.abs(rate / v.playbackRate - 1) > .15) v.playbackRate = rate; } // el vídeo va todo lo despacio que haga falta para mirar unas 30 imágenes de cada segundo
    $('busyBar').value = v.currentTime / max; if (v.ended || halt || v.currentTime >= max) ok(); else requestAnimationFrame(go); }; go(); });
  const d = Math.min(max, v.currentTime); v.pause(); $('busyStop').hidden = true; URL.revokeObjectURL(v.src); if (d < 3) return fail('El vídeo debe durar al menos 3 segundos.'); finishTake(S, d, aud, buffer);
};

async function finishTake(S, dur, aud, buffer, partner = null) {
  show('busy'); $('busyTitle').textContent = 'Creando la coreografía'; $('busyBar').removeAttribute('value'); if (!hand.on) trk.stopCam(); await new Promise(r => setTimeout(r, 60));
  const k = buildTake(S, dur);
  if (!k) { const m = 'No he podido ver a nadie bailando. Prueba con más luz y todo el cuerpo a la vista.'; if (partner) return listMsg(m); setupUI(); show('setup'); $('setupMsg').textContent = m; return; }
  take = { k, soft: 2, moves: findMoves(soften(k, 2), 1), aud, buffer, dur, dens: 1, t0: 0, t1: dur, partner, base: partner?.audioStart || 0, theme: partner?.theme || Object.keys(THEMES)[Math.floor(Math.random() * 6)] }; openReview();
}

// ---------- repaso
let draft = null, rv = null;
function openReview() {
  show('review'); rvPick = null; $('rvName').value = take.partner ? take.partner.name : take.edit ? take.edit.name : 'Mi coreografía'; $('rvDrop').textContent = take.edit ? 'No guardar' : 'Descartar'; for (const q of document.querySelectorAll('.solo')) q.hidden = !!take.partner; stage.theme(take.theme);
  $('rvMsg').textContent = !take.k.legs ? 'No se veían las piernas: solo contarán los brazos y el torso.' : take.k.quality < .7 ? 'Se te perdió de vista en algunos momentos. Con más luz saldrá mejor.' : '';
  for (const i of ['t0', 't1']) { $(i).max = take.dur; $(i).value = take[i]; }
  swatches($('rvTheme'), Object.entries(THEMES).map(([k, c]) => [k, c[0]]), take.theme, v => { take.theme = draft.theme = v; stage.theme(v); }, 'Color');
  $('rvSoftF').hidden = !!take.edit?.soft; chips($('rvSoft'), [[2, 'Suave'], [1, 'Natural'], [0, 'Exacto']], take.soft, v => { take.soft = v; remake(); });
  chips($('rvDens'), [[0, 'Pocos'], [1, 'Normal'], [2, 'Muchos']], take.dens, v => { take.dens = v; take.moves = findMoves(soften(take.k, take.soft), v); rvPick = null; remake(); }); if (take.edit) for (const b of $('rvDens').children) b.setAttribute('aria-pressed', 'false'); remake();
}
/** Pasa al baile completo lo que se ha tocado en el recorte. */
const keepMoves = () => { take.moves = [...take.moves.filter(m => m.t < take.at || m.t >= take.to), ...draft.moves.map(m => ({ ...m, t: m.t + take.at }))].sort((a, b) => a.t - b.t); };
function remake() {
  const k = sliceTake(soften(take.k, take.soft), take.t0, take.t1); take.at = take.t0; take.to = take.t1; draft = { ...k, moves: take.moves.filter(m => m.t >= take.t0 && m.t < take.t1).map(m => ({ ...m, t: m.t - take.t0 })), duration: k.n / FPS, audioStart: take.base + take.t0, audio: take.aud, theme: take.theme };
  $('o0').textContent = take.t0.toFixed(1) + ' s'; $('o1').textContent = take.t1.toFixed(1) + ' s'; movesUI(); rvPlay();
}
// con YouTube se revisa sin vídeo, para que no tape nada; se puede pedir con su botón
let rvSong = false;
function rvPlay(at = 0) { rv?.stop(); const yt = take.aud.kind === 'yt'; $('rvSong').hidden = !yt; $('rvSong').textContent = rvSong ? 'Quitar la canción' : 'Ver con la canción'; $('rvSong').setAttribute('aria-pressed', rvSong); rv = yt && !rvSong ? new Player(null, { at }) : play(take.aud, take.buffer, { start: take.base + take.t0, at }); if (screen === 'review') layout(); }
$('rvSong').onclick = () => { rvSong = !rvSong; rvPlay(); };
function movesUI() {
  $('rvCount').textContent = `${draft.moves.length} pasos`;
  if (!draft.moves.includes(rvPick)) rvPick = null; fixUI(); const at = $('rvMoves').scrollLeft; lazy?.disconnect(); lazy = new IntersectionObserver(es => { for (const e of es) if (e.isIntersecting) { lazy.unobserve(e.target); e.target.draw(); } }, { root: $('rvMoves'), rootMargin: '0px 300px' });
  $('rvMoves').replaceChildren(...draft.moves.map(m => {
    const pic = el('canvas', { width: 200, height: 200 }); pic.draw = () => pic.getContext('2d').drawImage(drawPicto(draft, { ...m, gold: false }, { size: 200 }), 0, 0); lazy.observe(pic); pic.onclick = () => { rvPick = m; for (const l of $('rvMoves').children) l.classList.toggle('pick', l === li); fixUI(); rvPlay(Math.max(0, m.t - 1)); };
    const g = el('button', { textContent: 'Oro' }); g.setAttribute('aria-pressed', !!m.gold); g.onclick = () => { m.gold = !m.gold; g.setAttribute('aria-pressed', m.gold); keepMoves(); };
    const x = el('button', { textContent: 'Quitar' }); x.onclick = () => { draft.moves = draft.moves.filter(q => q !== m); keepMoves(); movesUI(); };
    const li = el('li', { className: m === rvPick ? 'pick' : '' }, pic, el('div', {}, g, x)); return li;
  })); $('rvMoves').scrollLeft = at;
}
// corregir un paso suelto
let rvPick = null, lazy = null, poses = null;
function fixUI() { $('rvFix').hidden = !rvPick; if (innerWidth <= 760) layout(); if (rvPick) $('rvFixT').textContent = `Paso ${draft.moves.indexOf(rvPick) + 1}, segundo ${rvPick.t.toFixed(1).replace('.', ',')}`; }
function fixed(msg, t) { const T = t + take.t0; keepMoves(); remake(); rvPick = draft.moves.reduce((a, m) => !a || Math.abs(m.t - T + take.t0) < Math.abs(a.t - T + take.t0) ? m : a, null); movesUI(); $('rvMsg').textContent = msg; rvPlay(Math.max(0, t - 1)); }
const nudge = d => { const m = rvPick, i = draft.moves.indexOf(m), lo = i ? draft.moves[i - 1].t + .3 : .2, hi = i < draft.moves.length - 1 ? draft.moves[i + 1].t - .3 : draft.duration - .1; m.t = Math.min(hi, Math.max(lo, m.t + d)); fixed('', m.t); };
$('fxEarly').onclick = () => nudge(-.1); $('fxLate').onclick = () => nudge(.1);
$('fxBack').onclick = () => { rvPick = null; for (const l of $('rvMoves').children) l.classList.remove('pick'); fixUI(); $('rvMsg').textContent = ''; };
$('fxPose').onclick = () => { poses ||= poseList(); $('poList').replaceChildren(...poses.map((p, i) => { const b = el('button', { type: 'button' }, drawPicto({ n: 2, P: Float32Array.from([...p, ...p]), X: [0, 0], Y: [0, 0] }, { t: 0 }, { size: 180 })); b.setAttribute('aria-label', `Postura ${i + 1}`); b.onclick = () => { $('pose').hidden = true; setPose(take.k, rvPick.t + take.t0, p); fixed('Postura cambiada.', rvPick.t); }; return b; })); $('pose').hidden = false; };
$('poNo').onclick = () => { $('pose').hidden = true; };
$('fxRec').onclick = async () => {
  const m = rvPick, T = m.t + take.t0, a = Math.max(0, T - 1.6), b = Math.min(take.dur, T + 1), from = Math.max(0, a - 1.5), back = msg => { if (!hand.on) trk.stopCam(); show('review'); fixUI(); $('rvMsg').textContent = msg; rvPlay(Math.max(0, m.t - 1)); }; rv.stop(); unlock();
  if (take.aud.kind === 'yt') { try { await ytPrepare(take.aud.id); } catch (e) { return back(e.message); } } if (!await prep('Colócate para repetir el paso', { to: 'dance' })) return back('');
  record({ aud: take.aud, buffer: take.buffer, secs: b - from + .2, start: take.base + from, min: b - from - .3, fail: back, done: (S, d) => { const r = buildTake(S, d); if (!r) return back('No te he visto bien. Prueba otra vez con todo el cuerpo a la vista.'); setPart(take.k, take.edit?.soft ? soften(r, take.edit.soft) : r, a, b, from); if (!hand.on) trk.stopCam(); show('review'); fixed('Paso repetido.', m.t); } });
};
/** Abre un baile guardado para retocarlo. */
async function editChoreo(c) { const { n, P, X, Y, G: g, H: h, legs } = c; take = { k: copyTake({ n, P, X, Y, legs, quality: 1, ...(g ? { G: g } : {}), ...(h ? { H: h } : {}) }), moves: c.moves.map(m => ({ ...m })), aud: c.audio, buffer: await Promise.resolve(bufferFor(c)).catch(() => null), dur: c.duration, soft: c.soft === undefined ? 2 : 0, dens: 1, t0: 0, t1: c.duration, base: c.audioStart, theme: c.theme, edit: c }; unlock(); if (c.audio.kind === 'yt') await ytPrepare(c.audio.id).catch(() => {}); openReview(); }
for (const i of ['t0', 't1']) { $(i).oninput = () => { take[i] = +$(i).value; if (take.t1 - take.t0 < 3) { if (i === 't0') take.t0 = Math.max(0, take.t1 - 3); else take.t1 = Math.min(take.dur, take.t0 + 3); if (take.t1 - take.t0 < 3) { take.t0 = Math.max(0, take.t1 - 3); } } $('o0').textContent = take.t0.toFixed(1) + ' s'; $('o1').textContent = take.t1.toFixed(1) + ' s'; }; $(i).onchange = () => { const a = take.t0, b = take.t1; take.t0 = take.at; take.t1 = take.to; keepMoves(); take.t0 = a; take.t1 = b; $('t0').value = a; $('t1').value = b; rvPick = null; remake(); }; }
$('rvAdd').onclick = () => { const t = Math.min(draft.duration - .1, Math.max(.3, rv.time())); if (draft.moves.some(m => Math.abs(m.t - t) < .35)) { $('rvMsg').textContent = 'Ya hay un paso en ese momento.'; return; } draft.moves.push({ t, gold: false }); draft.moves.sort((a, b) => a.t - b.t); keepMoves(); movesUI(); };
sure($('rvDrop'), () => { rv.stop(); take = draft = null; show('dance'); });
$('rvSave').onclick = async () => {
  if (!draft.moves.length) { $('rvMsg').textContent = 'Añade al menos un paso antes de guardar.'; return; }
  const c = { ...draft, soft: take.edit?.soft || take.soft, id: 'c' + Date.now(), created: Date.now(), name: $('rvName').value.trim() || 'Mi coreografía', best: 0 }; rv.stop();
  if (take.partner) { const p = take.partner, { n, P, X, Y, G: g, H: h, legs, moves } = draft; p.parts = [...(p.parts || []), { soft: take.soft, n, P, X, Y, legs, moves, ...(g ? { G: g } : {}), ...(h ? { H: h } : {}) }]; $('memo').hidden = await saveChoreo(p); take = draft = null; return show('dance'); }
  if (take.edit) { const e = take.edit, a = take.t0, b = take.t1; Object.assign(c, { id: e.id, created: e.created, best: e.best }); if (e.parts?.length) c.parts = e.parts.map(p => ({ ...sliceTake(p, a, b), moves: p.moves.filter(m => m.t >= a && m.t < b).map(m => ({ ...m, t: m.t - a })) })); }
  $('memo').hidden = await saveChoreo(c); take = draft = null; show('dance');
};

// ---------- jugar
const topOf = (id, v) => { if (v !== undefined) { (bests[id] ||= {}).top = v; ls.set('bests', bests); } return bests[id]?.top || 0; };
/** Con alguien en nivel Peques, los juegos van más despacio para todos: hay más tiempo para ver y moverse. */
const SLOW = .62, rawLevels = () => levels.map((l, i) => l === 'auto' ? levelOf(byId(players[i] || players[0]), playing) : l); let next = null, clk = null;
const toolbox = { tour: () => tour(), option: optionOf, who: (c, m) => openWho(c, m), show: n => show(n), sure, $, el, stage, players: () => players.map(byId), chars: () => chars, levels: () => rawLevels().map(l => l === 'peque' ? 'facil' : l), clock: (buffer, o) => { next = new Player(buffer, o); next.setPace(rawLevels().slice(0, players.length).includes('peque') ? SLOW : 1); return next; }, rule: () => cl.cup ? 'duelo' : rule, lag: () => lag() * (clk?.pace || 1), match: (...a) => newMatch(...a), results: q => results(q), feed: (...a) => feed(...a), setScore: (...a) => setScore(...a), nameOf: p => nameOf(p), record: topOf };
const MODES = { equis: dodgeMode(toolbox), piedras: stonesMode(toolbox), canones: cannonMode(toolbox), laberinto: mazeMode(toolbox), rodillos: logMode(toolbox), sumo: sumoMode(toolbox), cuesta: hillMode(toolbox), seta: mushroomMode(toolbox), bollo: bunMode(toolbox), asalto: siegeMode(toolbox, () => cl.army()), semaforo: redlightMode(toolbox, true), galleta: cookieMode(toolbox), cuerda: tugMode(toolbox), canicas: marbleMode(toolbox), puente: bridgeMode(toolbox), comba: ropeMode(toolbox), puertas: doorMode(toolbox), jefe: bossMode(toolbox), race: raceMode(toolbox), party: partyMode(toolbox), tenis: tennisMode(toolbox), muros: wallMode(toolbox), boxeo: boxMode(toolbox), bolos: bowlMode(toolbox), portero: keeperMode(toolbox), beisbol: baseballMode(toolbox), basket: basketMode(toolbox), golf: golfMode(toolbox), aventura: adventureMode(toolbox), funcional: fitMode(toolbox), estirar: stretchMode(toolbox), reto: challengeMode(toolbox), fruta: fruitMode(toolbox), simon: simonMode(toolbox), bateria: drumMode(toolbox), esqui: rideMode(toolbox), vuela: flyMode(toolbox), ninjas: ninjaMode(toolbox), topos: moleMode(toolbox), cristales: wipeMode(toolbox), rapidos: raftMode(toolbox), fugas: leakMode(toolbox), lava: lavaMode(toolbox), relevos: relayMode(toolbox), voley: volleyMode(toolbox), espejo: mirrorMode(toolbox), estatuas: statueMode(toolbox), posturas: mimicMode(toolbox), cielo: skyMode(toolbox), globos: balloonMode(toolbox), pompas: bubbleMode(toolbox), luciernagas: fireflyMode(toolbox), monstruo: monsterMode(toolbox), orquesta: bandMode(toolbox), caras: faceMode(toolbox), nevada: snowMode(toolbox), pintacaras: paintMode(toolbox), bomba: bombMode(toolbox), sombras: shadowMode(toolbox), escondite: redlightMode(toolbox) };
/** Dos contra dos: con cuatro jugadores, en cualquier juego que puntúe a cada uno por separado. */
const canPair = c => players.length === 4 && !c.team && !c.sides && !['jefe', 'estirar', 'torneo', 'gran', 'castillo', 'asalto', 'sumo', 'cuerda'].includes(c.mode), pairsOn = () => rule === 'parejas' && !cl.cup && G.ps.length === 4 && G.hum.length === 4 && canPair(G.c || G.what), TEAM = ['Equipo rojo', 'Equipo azul'];
/** En La Gran Prueba solo juegan quienes siguen dentro; null los recupera a todos. */
let kept = null; function seat(ids) { if (ids) { kept ||= [players, levels]; const [p, l] = kept; players = ids.map(i => p[i]); levels = [...ids.map(i => l[i]), ...l].slice(0, 4); } else if (kept) { [players, levels] = kept; kept = null; } }
const cl = club({ ...toolbox, unlock: () => unlock(), dances: () => dances, modes: () => MODES, portrait: c => portrait(c), starRow: (...a) => starRow(...a), color: i => PCOL[i], newPrizes: () => { thumbs = false; }, seat, go: id => id === 'torneo' ? openWho(cl.what) : id === 'gran' ? openWho(cl.gran) : id === 'castillo' ? openWho(cl.castle) : MODES[id] ? openGame(id) : openWho(dances.find(d => d.id === id)), play: c => startPlay(c) });
const plan = planner({ ...toolbox, dances: () => dances, chips: (...a) => chips(...a), play: id => { const c = MODES[id]?.what || dances.find(d => d.id === id); capPlayers(c); startPlay(c); } });
$('eNext').onclick = () => { if (plan.run) plan.next(); else if (cl.cup) cl.resume(); else show('home'); };
$('goCup').onclick = () => { unlock(); openWho(cl.what); };
const catOf = c => c?.mode ? GAMES.find(g => g.id === c.mode)?.cat || 'castillo' : 'bailar', homeOf = c => { if (c?.mode === 'torneo') return 'home'; if (c?.mode === 'gran' || c?.mode === 'castillo') { catUI(c.mode === 'gran' ? 'pruebas' : c.mode); return 'cat'; } if (!c?.mode) return 'dance'; if (c.mode === 'reto') { MODES.reto.openList(); return 'retos'; } catUI(catOf(c)); return 'cat'; };
// ---------- portada y categorías
const starsFor = id => ls.get('stars', {})[id] || 0, tabs = (box, cur) => box.replaceChildren(...[['you', ['Para ti']], ...Object.entries(CATS)].map(([k, [t]]) => { const b = el('button', { type: 'button', textContent: t }); b.setAttribute('aria-pressed', k === cur); b.onclick = () => openCat(k); return b; }));
function openGame(id) { unlock(); if (id === 'reto') { MODES.reto.openList(); return show('retos'); } openWho(MODES[id].what); }
// favoritos, listas recomendadas y plan
const favs = () => ls.get('favs', []), STAR = 'M12 1.8l3.1 6.500 7.100.9-5.200 4.900 1.300 7.100L12 17.700l-6.300 3.500L7 14.100 1.800 9.200l7.100-.9z';
function favBtn(id, name, onChange) { const b = el('button', { type: 'button', className: 'fav' }), ui = () => { const on = favs().includes(id); b.setAttribute('aria-pressed', on); b.setAttribute('aria-label', `${on ? 'Quitar de' : 'Añadir a'} favoritos: ${name}`); b.title = on ? 'Quitar de favoritos' : 'Añadir a favoritos'; }; b.innerHTML = `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${STAR}"/></svg>`; b.onclick = () => { const f = favs(); ls.set('favs', f.includes(id) ? f.filter(q => q !== id) : [...f, id]); ui(); onChange?.(); }; ui(); return b; }
function gameCard(g, onFav) { const st = el('div', { className: 'stars' }), n = starsFor(g.key || g.id); starRow(st, n); st.setAttribute('role', 'img'); st.setAttribute('aria-label', `${n} de ${STARS} estrellas`); const b = el('button', { type: 'button', className: 'card' }, el('img', { src: g.img || IMG(g.id), alt: '', width: 640, height: 400, loading: 'lazy' }), el('b', { textContent: g.name }), el('span', { textContent: g.line }), el('div', { className: 'ft' }, el('i', { className: 'pace p' + g.pace, textContent: PACE[g.pace] }), g.id === 'reto' || g.plan ? '' : st)); b.dataset.id = g.id; b.onclick = g.go || (() => openGame(g.id)); return el('div', { className: 'cw' }, b, g.plan ? '' : favBtn(g.key || g.id, g.name, onFav)); }
const cardFor = key => { if (!key.startsWith('b.')) return GAMES.find(g => g.id === key); const d = dances.find(q => 'b.' + q.id === key); return d && { id: d.id, key, name: d.name, line: `Baile, ${String(d.level).toLowerCase()}`, pace: 2, img: IMG('baile'), go: () => { unlock(); openWho(d); } }; };
let yKind = null; function youUI() {
  tabs($('yTabs'), 'you'); const F = favs().filter(cardFor), l = lastGame(); yKind ??= F.length ? 'favs' : 'ninos'; $('goLast').hidden = !l; if (l) $('goLast').lastChild.textContent = `Repetir ${l.name}`; chips($('yKind'), [['favs', 'Favoritos'], ...Object.entries(RECO).map(([k, v]) => [k, v[0]])], yKind, k => { yKind = k; youUI(); });
  const L = yKind === 'favs' ? F : RECO[yKind][1]; $('yNone').hidden = L.length > 0; $('yList').replaceChildren(...L.map(cardFor).filter(Boolean).map(g => gameCard(g, () => { if (yKind === 'favs') youUI(); })));
}
const openYou = () => { unlock(); youUI(); show('you'); }, openPlan = from => { unlock(); $('plBack').onclick = () => from === 'forma' ? openCat('forma') : openYou(); show('plan'); plan.ui(); };
// el desplegable de créditos se cierra al pulsar fuera
addEventListener('pointerdown', e => { if ($('creds').open && !$('creds').contains(e.target)) $('creds').open = false; });
$('goFav').onclick = () => { yKind = null; openYou(); }; $('goPlan').onclick = () => openPlan('you');
const GP = { id: 'gran', plan: true, name: 'La Gran Prueba', line: 'Las siete seguidas', pace: 3, img: IMG('gran'), go: () => { unlock(); openWho(cl.gran); } }, GC = { id: 'castillo', plan: true, name: 'El Gran Castillo', line: 'Llega con tu tropa y asáltalo', pace: 3, img: IMG('castillo'), go: () => { unlock(); openWho(cl.castle); } };
function catUI(k) {
  $('catT').textContent = CATS[k][0]; tabs($('catTabs'), k); $('cat').dataset.k = k;
  $('catList').replaceChildren(...[...(k === 'pruebas' ? [GP] : k === 'castillo' ? [GC] : []), ...GAMES.filter(g => g.cat === k), ...(k === 'forma' ? [{ id: 'plan', plan: true, name: 'Plan semanal', line: 'Sesiones cortas para toda la semana', pace: 2, img: IMG('baile'), go: () => openPlan('forma') }] : []), ...(k === 'accion' ? [{ ...GC, go: () => openCat('castillo') }, { ...GP, go: () => openCat('pruebas') }] : []), ...(k === 'reflejos' ? [{ id: 'magia', plan: true, name: 'Espejo mágico', line: `${GAMES.filter(g => g.cat === 'espejo').length} juegos en los que te ves`, pace: 2, img: IMG('espejo'), go: () => openCat('espejo') }] : [])].map(g => gameCard(g)));
}
function openCat(k) { if (k === 'you') return openYou(); if (k === 'bailar') return show('dance'); catUI(k); show('cat'); $('catList').parentNode.scrollTop = 0; }
const lastGame = () => { const l = ls.get('last', null); return l && (MODES[l.id] || l.id) ? l : null; };
function homeUI() { cl.dailyUI(); }
$('goLast').onclick = async () => { unlock(); const l = lastGame(); if (MODES[l.id]) return openGame(l.id); const c = [...await allChoreos(), ...dances, ...retos()].find(q => q.id === l.id); c ? openWho(c) : show('dance'); };
$('goAny').onclick = () => { unlock(); const l = ls.get('last', null)?.id, all = [...GAMES.filter(g => g.id !== 'reto' && !MODES[g.id].what.cam).map(g => MODES[g.id].what), ...dances.slice(0, 4)].filter(c => c.id !== l && c.id !== whoFor?.id); openWho(all[Math.floor(Math.random() * all.length)]); };
$('rtBack').onclick = () => openCat('accion');
const bufferFor = c => c.audio.kind === 'track' ? renderTrack(TRACKS[c.audio.id] ? c.audio.id : 'disco', c.audioStart + c.duration + 1) : c.audio.kind === 'blob' ? decode(c.audio.blob) : null;
function openHow(c, go, back) { const S = how.stepsOf(c); let t0 = performance.now(); $('hwName').textContent = c.name; $('hwNo').checked = !!ls.get('how', {}).no; $('hwList').replaceChildren(...S.map((s, i) => { const b = el('button', { type: 'button', textContent: s.t }); b.onclick = () => { t0 = performance.now() - i * how.HOLD * 1000; }; return el('li', {}, b); }));
  let was = -1; demoTick = now => { const t = Math.max(0, now - t0) / 1000, i = Math.floor(t / how.HOLD) % S.length; if (i !== was) { was = i; [...$('hwList').children].forEach((l, j) => l.classList.toggle('now', j === i)); voice.say(S[i].t, { now: true }); } return how.gesture(S[i].k, t % how.HOLD); };
  $('hwGo').textContent = go ? '¡A jugar!' : '¡Entendido!'; const end = f => { how.markHow(c, $('hwNo').checked); voice.hush(); f(); }; $('hwGo').onclick = () => end(go || back); $('hwBack').onclick = () => end(back); show('how'); }
let demoTick = null; $('whoDemo').onclick = () => { const c = whoFor; openHow(c, null, () => openWho(c)); };
async function startPlay(c, prac = null, shown = false) {
  unlock(); $('listMsg').textContent = ''; if (c.mode === 'torneo') return cl.start(); if (c.mode === 'gran') return cl.startGran(); if (c.mode === 'castillo') return cl.startCastle(); if (!prac && !shown && how.hasHow(c) && !how.seenHow(c)) return openHow(c, () => startPlay(c, null, true), () => cl.cup ? cl.resume() : openWho(c));
  if (c.load && !c.P) { try { await c.load(); } catch { openWho(c, 'No se ha podido descargar este baile. Revisa la conexión y prueba otra vez.'); return; } }
  if (c.audio?.kind === 'yt' && !prac) { $('whoGo').disabled = $('eAgain').disabled = true; try { await ytPrepare(c.audio.id); } catch (e) { openWho(c); $('whoMsg').textContent = e.message; return; } finally { $('whoGo').disabled = $('eAgain').disabled = false; } }
  const wait = Promise.resolve(c.mode ? MODES[c.mode].warm() : bufferFor(c)).catch(() => null);
  if (!await prep(prac ? `Practicar «${c.name}»` : c.name, { to: 'play', id: c.id }, prac ? 1 : players.length)) return cl.cup ? cl.resume() : show(homeOf(c));
  ls.set('last', { id: c.id, name: String(c.name).slice(0, 24) }); begin(c, await wait, prac);
}
/** Marcadores y datos de cada jugador, comunes a todos los juegos. */
function newMatch(cast, extra) {
  const n = cast.length, hum = extra.hum || cast.map((_, i) => i), H = hum.length, anchors = live.length >= H ? assign(live, live.slice(0, H).map(f => f.hx)).map(f => f.hx) : hum.map((_, i) => (i + .5) / H * 1.78);
  G?.player.stop(); clk = next; next = null; if (stage.own) stage.world(null); $('game').dataset.kind = extra.kind; $('paused').hidden = true; $('feed').replaceChildren(); $('gWait').textContent = $('count').textContent = '';
  const id = (extra.c || extra.what)?.id || ''; playing = id; $('camMsg').textContent = '';
  G = { anchors, hum, cam: trk.camOn(), rep: new Report(H), w: new Watch(H, id === 'estirar'), ps: cast.map((ch, i) => { const h = hum.indexOf(i), set = levels[Math.max(0, h)], auto = set === 'auto' ? new Auto(ch, id) : null; const lv = auto ? auto.lv : set; return { ch, auto: h >= 0 ? auto : null, peque: lv === 'peque', lv: extra.kind !== 'dance' && lv === 'peque' ? 'facil' : lv, hist: [], raw: 0, score: 0, combo: 0, top: 0, tally: {}, tips: {}, last: null, lastAt: 0, walk: new Walk() }; }), slow: 1 / 60, ...extra, hum };
  show('game'); stage.setCast(cast); if (n > 1 && innerWidth > 760) stage.frame(-.03, .015, .76); // hueco para los marcadores
  $('gScore').hidden = $('gStars').hidden = n > 1 || !!extra.prac; $('multi').hidden = n < 2; $('multi').style.setProperty('--n', n); $('prac').hidden = !extra.prac;
  $('multi').replaceChildren(...G.ps.map((p, i) => { p.sc = el('strong', { textContent: '0' }); p.st = el('div', { className: 'stars' }); p.fd = el('div', { className: 'fd' }); const d = el('div', { className: 'pl' }, portrait(p.ch), el('div', {}, el('b', { textContent: nameOf(p) }), p.sc, p.st), p.fd); d.style.setProperty('--j', PCOL[i]); return d; }));
  G.ps.forEach(p => setScore(p, 0)); if (pairsOn()) [...$('multi').children].forEach((d, i) => { d.dataset.team = i < 2 ? 0 : 1; });
  onFrame = people => {
    const now = performance.now(), t = G.player.time() - lag() * (G.player.rate || 1) * (clk?.pace || 1), seen = assign(people, G.anchors), sw = G.swap?.(t), who = sw ? [seen[1], seen[0]] : seen; live = who; G.rep.frames++; G.w.see(people, now); seen.forEach((f, i) => { if (f) G.anchors[i] += (f.hx - G.anchors[i]) * .25; });
    who.forEach((f, i) => { // al cruzarse, cada persona sigue siendo la misma en el otro lado
      if (!f) return; const p = G.ps[hum[i]], k = Math.exp(-(now - p.lastAt) / 32); // suavizado leve, según el tiempo entre fotogramas
      if (p.last) for (let q = 0; q < f.p.length; q++) f.p[q] = p.last[q] * k + f.p[q] * (1 - k);
      p.last = f.p; p.lastAt = now; p.walk.see(f, t); p.hist.push({ t, p: f.p, v: f.v, x: p.walk.x, g: p.walk.g, hx: f.hx, hy: f.hy, mag: magOf(f) }); while (p.hist.length && p.hist[0].t < t - 2.5) p.hist.shift(); if (!G.held) G.rep.see(i, f, t); G.person?.(p, f, now / 1000);
    });
  };
  return G;
}
const nameOf = p => p.ch.name || 'J' + (G.ps.indexOf(p) + 1);
/** Los bailes grabados antes de existir el suavizado se suavizan al jugarlos; lo guardado no se toca. */
const softs = new WeakMap(), smoothed = q => { if (q.soft !== undefined || !q.P || !q.moves) return q; if (!softs.has(q)) softs.set(q, soften(q, 2)); return softs.get(q); };
function begin(c, buffer, prac = null) {
  playing = c.id; if (c.mode) return MODES[c.mode].play ? MODES[c.mode].play(c) : MODES[c.mode].start();
  const cast = (prac ? players.slice(0, 1) : players).map(byId), all = [c, ...(c.parts || [])].map(q => c.demo ? q : smoothed(q));
  const duet = !!c.cross && cast.length === 2, tracks = all.slice(0, cast.length).map(q => { const k = c.cross && !duet ? { ...q, X: q.X0, G: q.G.map(() => 1), moves: q.moves.map(({ t, gold }) => ({ t, gold })) } : q, pics = []; return { k, i: 0, max: maxRaw(k.moves), ps: [], pic(i) { return pics[i] ||= drawPicto(k, k.moves[i], { size: 260 }); } }; });
  if (tour()) stage.background(placeOf(c)); stage.theme(c.theme); newMatch(cast, { kind: 'dance', c, buffer, tracks, prac, sync: 0, tick: danceTick, again: () => begin(c, buffer, prac), player: prac ? { stop() {} } : play(c.audio, buffer, { start: c.audioStart, lead: 4, ticks: true }) });
  G.ps.forEach((p, i) => { p.tr = tracks[i % tracks.length]; p.tr.ps.push(p); p.col = PCOL[i]; });
  stage.party(!prac); if (duet) { stage.free = true; const at = c.moves.filter(m => m.cross).map(m => m.cross); G.swap = t => at.filter(x => t >= x).length % 2 === 1; G.touch = [0, c.moves.filter(m => m.touch).length]; }
  delete $('game').dataset.sport; $('strip').dataset.rows = tracks.length; $('gName').textContent = prac ? `Práctica: ${c.name}` : cast.length === 1 && char.name ? `${char.name}, baila «${c.name}»` : c.name;
  if (tracks.length > 1 && innerWidth > 760) stage.frame(-.1, -.03, .7); // sitio para dos filas de pasos
  if (prac) pracInit(Array.isArray(prac) ? prac : null);
}
const starRow = (box, n, delay) => box.replaceChildren(...Array.from({ length: STARS }, (_, i) => { const s = el('i', { className: i < n ? 'on' : '' }); if (delay) s.style.animationDelay = i * .15 + 's'; return s; }));
function setScore(p, s) { s = Math.min(10000, s); p.score = s; const one = G.ps.length === 1; (one ? $('gScore') : p.sc).textContent = Math.round(s); starRow(one ? $('gStars') : p.st, starsOf(s)); }
const feed = (p, ...k) => { (G.ps.length > 1 && p ? p.fd : $('feed')).replaceChildren(...k); const i = p ? G.hum.indexOf(G.ps.indexOf(p)) : -1; if (i < 0 || !k[0]?.className) return; const ok = G.rep.feed(i, k[0].className, k[0].textContent, k[1]?.textContent); if (ok !== null && p.auto && !G.prac && p.auto.hit(ok)) { const l = p.auto.lv; p.peque = l === 'peque'; p.lv = p.peque && G.kind !== 'dance' ? 'facil' : l; clk?.setPace(G.ps.some(q => q.peque) ? SLOW : 1); } }; // cada aviso cuenta para el informe y para la dificultad automática
/** Puntúa un paso para un jugador y enseña el resultado. Devuelve la fiesta que merece. */
function score(p, tr, m, from) {
  const N = tr.k.moves.length; if (G.cam && !G.prac && (p.free || 0) < N * .2 && !p.hist.some(h => Math.abs(h.t - m.t) < .7)) { p.free = (p.free || 0) + 1; p.pts = 0; feed(p, el('span', { className: 'ok', textContent: 'No te veo' }), el('em', { textContent: 'Este paso no cuenta' })); return 0; } // si la cámara no ve al jugador, el paso no resta
  const j = judge(tr.k, m.t, from, p.hist, LEVELS[p.lv]), r = rankOf(j.s), gold = m.gold && r.pts >= .8; p.tally[r.key] = (p.tally[r.key] || 0) + 1; p.pts = r.pts;
  if (r.pts >= .55) p.combo++; else if (r.pts === 0) p.combo = 0; p.top = Math.max(p.top, p.combo); const x = comboOf(p.combo);
  if (r.pts >= .55 && !G.prac) keep(G.clips ||= [], G.ps, G.ps.indexOf(p), m.t, j.s, r.name, gold); stage.show.hit(r.pts, gold);
  p.raw += r.pts * (m.gold ? 2 : 1) * x; if (!G.prac) setScore(p, p.raw / (tr.max * (1 - (p.free || 0) / N)) * 10000);
  if (r.pts < .55 && j.tip) { const q = p.tips[j.tip.group] ||= { n: 0, ...j.tip }; q.n++; (p.weak ||= []).push(tr.i - 1); }
  feed(p, el('span', { className: gold ? 'gold' : r.key, textContent: gold ? '¡DORADO!' : r.name }), j.tip && (r.pts < .8 || j.tip.group === 7) ? el('em', { textContent: j.tip.text }) : p.combo >= 4 ? el('em', { className: 'cb', textContent: `${p.combo} seguidos${G.prac ? '' : ` ×${String(x).replace('.', ',')}`}` }) : '');
  if (gold) sfx.gold(); else if (r.pts >= .55) sfx.hit(p.combo, 1 / G.ps.length); else if (r.pts === 0) sfx.miss();
  return gold ? 120 : r.pts === 1 ? 35 : 0;
}
function danceTick(t) {
  const c = G.c; if (G.player.error) { const m = G.player.error.message; G.player.stop(); openWho(c); $('whoMsg').textContent = m; return; }
  $('gWait').textContent = waitText(G.player); $('count').textContent = t < 0 && t > -3 && !G.prac ? Math.ceil(-t) : '';
  for (const tr of G.tracks) {
    const wait = Math.max(...tr.ps.map(p => LEVELS[p.lv].late)) + .15;
    { const m = tr.k.moves[tr.i], lead = 1.5; if (tr === G.tracks[0] && m && !G.prac && tr.told !== tr.i && t > m.t - lead) { tr.told = tr.i; const st = stepOf(tr.k, m.t, tr.i ? tr.k.moves[tr.i - 1].t : 0); const w = m.touch ? 'Choca' : m.cross ? 'Cruza' : st?.name; if (w && t < m.t) voice.say(w, { now: true }); } }
    while (tr.i < tr.k.moves.length && t > tr.k.moves[tr.i].t + wait && (!G.prac || tr.i <= G.prac.to)) {
      const m = tr.k.moves[tr.i], from = tr.i ? tr.k.moves[tr.i - 1].t : 0; tr.i++; const party = Math.max(...tr.ps.map(p => score(p, tr, m, from))); if (party) stage.burst(party);
      if (m.touch && G.touch && tr === G.tracks[1]) { if (touching(m.t)) { G.touch[0]++; for (const p of G.ps) { p.raw += .5; setScore(p, Math.min(10000, p.raw / p.tr.max * 10000)); } $('feed').replaceChildren(el('span', { className: 'gold small', textContent: '¡CHOQUE!' })); stage.burst(40); beep(0, 240, .3, .09); } else $('feed').replaceChildren(el('em', { textContent: 'Chocad las manos' })); }
      if (G.ps.length > 1 && tr === G.tracks[0] && G.ps.every(p => p.pts >= .55)) { G.sync++; if (rule === 'equipo') $('feed').replaceChildren(el('span', { className: 'perfect small', textContent: '¡TODOS A UNA!' })); }
      if (G.prac) { G.prac.res.push(tr.ps[0].pts); if (tr.i > G.prac.to) G.prac.end = t + .5; }
    }
  }
  if (G.ps.length > 1 && rule === 'equipo') $('gName').textContent = `${c.name}. Equipo: ${teamScore()}`;
  $('gFill').style.transform = `scaleX(${Math.max(0, Math.min(1, t / c.duration))})`; drawStrip(t);
  if (G.prac) { if (G.prac.end && t > G.prac.end) pracNext(); return; }
  if ((t > c.duration + .8 && G.tracks.every(tr => tr.i >= tr.k.moves.length)) || G.player.ended) finish();
}
// en equipo cuentan los puntos de todos y, una décima parte, los pasos que salen bien a la vez
/** ¿Se han juntado las manos de los dos cerca de ese momento? Distancia en metros, medida en la imagen. */
function touching(T) {
  const [a, b] = G.ps.map(p => p.hist.filter(h => Math.abs(h.t - T) < .5)), at = (h, j) => [h.hx + h.p[j * 3] * h.mag, h.hy - h.p[j * 3 + 1] * h.mag]; let best = 9;
  for (const h of a) { const o = b.reduce((x, q) => !x || Math.abs(q.t - h.t) < Math.abs(x.t - h.t) ? q : x, null); if (!o || Math.abs(o.t - h.t) > .15) continue; for (const j of [9, 10]) for (const k of [9, 10]) { const [x, y] = at(h, j), [u, v] = at(o, k); best = Math.min(best, Math.hypot(x - u, y - v) / ((h.mag + o.mag) / 2)); } }
  return best < .28;
}
const teamScore = () => Math.round(G.ps.reduce((s, p) => s + p.score, 0) / G.ps.length * (.9 + .1 * G.sync / Math.max(1, G.tracks[0].i)));

// ---------- práctica: tramos cortos y lentos que se repiten hasta que salen
function pracInit(only) {
  const n = G.c.moves.length, set = new Set(only ? only.map(i => Math.floor(i / 4)) : []), parts = []; for (let a = 0; a < n; a += 4) if (!only || set.has(a / 4)) parts.push([a, Math.min(n - 1, a + 3)]);
  G.prac = { parts, at: 0, rate: .5, res: [], tries: 0 }; pracUI(); pracPlay(2.5);
}
function pracUI() { chips($('pRate'), [[.5, 'Lento'], [.75, 'Medio'], [1, 'Normal']], G.prac.rate, v => { G.prac.rate = v; G.prac.tries = 0; pracPlay(1); }); }
function pracPlay(lead) {
  const q = G.prac, [a, b] = q.parts[q.at], tr = G.tracks[0], mv = tr.k.moves; q.to = b; q.end = 0; q.res = []; tr.i = a; G.ps[0].hist = []; G.player.stop();
  G.player = new Player(G.buffer, { start: G.c.audioStart, at: Math.max(0, mv[a].t - 1.7), lead, rate: q.rate });
  $('pInfo').textContent = `Tramo ${q.at + 1} de ${q.parts.length}. ${q.tries ? 'Otra vez: repite hasta que salgan todos.' : 'Copia estos pasos con calma.'}`; $('pPrev').disabled = !q.at;
}
function pracNext() {
  const q = G.prac, ok = q.res.length && q.res.every(x => x >= .55); if (!ok) { q.tries++; return pracPlay(.6); }
  sfx.gold(); stage.burst(60); q.tries = 0; feed(null, el('span', { className: 'perfect', textContent: '¡DOMINADO!' })); if (q.at + 1 < q.parts.length) { q.at++; return pracPlay(1.6); }
  G.player.stop(); sfx.prize(); openWho(G.c); $('whoMsg').textContent = '¡Tramos dominados! Prueba ahora el baile entero.';
}
const pracGo = d => { const q = G?.prac; if (!q) return; const n = q.at + d; if (n >= q.parts.length) { G.player.stop(); return show('dance'); } q.at = Math.max(0, n); q.tries = 0; pracPlay(1); };
$('pPrev').onclick = () => pracGo(-1); $('pNext').onclick = () => pracGo(1);

const strip = $('strip'), sg = strip.getContext('2d');
function drawStrip(t) {
  const d = Math.min(2, devicePixelRatio), W = strip.clientWidth, rows = G.tracks.length, H = strip.clientHeight / rows; if (strip.width !== Math.round(W * d) || strip.height !== Math.round(H * rows * d)) { strip.width = Math.round(W * d); strip.height = Math.round(H * rows * d); }
  const card = getComputedStyle(document.documentElement).getPropertyValue('--tema2');
  G.tracks.forEach((tr, row) => {
    sg.setTransform(d, 0, 0, d, 0, row * H * d); sg.clearRect(0, 0, W, H); const mv = tr.k.moves;
    // el siguiente paso avanza hasta la marca amarilla: al llegar, hay que hacerlo
    const s = H * .8, x0 = H * .52 + (rows > 1 ? 14 : 0), v = H * .95 / (G.player.rate || 1), y = H * .5; sg.fillStyle = '#2b0b1e99'; sg.beginPath(); sg.roundRect(0, H * .06, W + 60, H * .88, H * .2); sg.fill();
    if (rows > 1) tr.ps.forEach((p, i) => { sg.fillStyle = p.col; const h = H * .7 / tr.ps.length; sg.fillRect(5, H * .15 + i * h, 9, h - 2); }); // color de quien sigue esta fila
    sg.fillStyle = card; sg.strokeStyle = rows > 1 ? tr.ps[0].col : '#ffd23f'; sg.lineWidth = 5; sg.beginPath(); sg.roundRect(x0 - H * .43, H * .07, H * .86, H * .86, H * .17); sg.fill(); sg.stroke();
    const next = mv.findIndex(m => m.t > t - .05);
    for (let i = mv.length - 1; i >= 0; i--) {
      const dt = mv[i].t - t; if (dt < -.35 || (dt * v > W && i !== next) || (G.prac && i > G.prac.to)) continue; const out = Math.max(0, -dt / .35), k = s * (i === next ? 1 : .8) * (1 + out * .4);
      sg.globalAlpha = 1 - out; const at = i === next ? Math.min(x0 + dt * v, Math.max(x0, W - k / 2)) : x0 + dt * v; // el siguiente paso siempre se ve entero
      sg.drawImage(tr.pic(i), Math.max(x0, at) - k / 2, y - k / 2, k, k);
    }
    sg.globalAlpha = 1;
  });
}
function finish() {
  const { c, ps } = G, many = ps.length > 1, team = many && rule === 'equipo' && !cl.cup, top = [...ps].sort((a, b) => b.score - a.score)[0], s = team ? teamScore() : Math.round(top.score), key = team ? 'equipo' : top.auto ? 'auto' : top.lv, old = bestOf(c, key), rec = s > old;
  if (rec) setBest(c, key, s);
  const tip = Object.values(ps[0].tips).filter(q => q.n > 1).sort((a, b) => b.n - a.n)[0];
  results({ name: c.name, s, team, prizes: c.demo ? earn('b.' + c.id, starsOf(s)) : [], best: rec && s ? '¡Nuevo récord!' : `Récord${team ? ' en equipo' : ` en ${LVN[key]}`}: ${old}`,
    tip: many ? (G.touch ? `${G.touch[0]} de ${G.touch[1]} choques de manos. ` : '') + (team ? `${G.sync} pasos bien hechos a la vez. ` : '') + ps.map(p => `${nameOf(p)}: racha de ${p.top}`).join('. ') + '.' : `Racha más larga: ${top.top}.` + (tip ? ` Lo que más se te resiste: ${tip.group === 5 ? 'mantenerte dentro del plano' : tip.group === 6 ? 'llegar a tiempo' : `${tip.group === 4 ? 'la inclinación del cuerpo' : ['el brazo izquierdo', 'el brazo derecho', 'la pierna izquierda', 'la pierna derecha'][tip.group]}`} (${tip.n} pasos).` : ''),
    rows: many ? null : RANKS.map(r => [r.name.replace(/[¡!]/g, ''), top.tally[r.key] || 0]), prac: ps.length === 1 ? ps[0].weak || [] : [] });
}
/** Pantalla final, común a todos los juegos. */
function results({ name, s, team, stars, best, tip = '', rows, prac = [], prizes = [], unit = v => v, title }) {
  const { ps } = G, many = ps.length > 1, rank = [...ps].sort((a, b) => b.score - a.score), top = rank[0], n = starsOf(s); G.player.stop(); G.held = false; $('eNext').hidden = true; $('eAgain').classList.add('main'); const cupOn = !!cl.cup, W = G.c || G.what, plus = cl.after(G, { s, name }), pn = cupOn ? '' : plan.after(W.id), rv = rival && !team && W.id === rival.id ? s > rival.s ? `¡Reto superado! ${num(s)} frente a ${num(rival.s)}.` : `Te falta poco para superar el reto: ${num(s)} de ${num(rival.s)}.` : ''; stage.party(false); prizes = [...prizes, ...plus.prizes]; best = [rv, pn, plus.note, best].filter(Boolean).join(' '); const slow = G.slow > 1 / 20 && !cfg.lite;
  show('end'); const tie = many && Math.round(rank[1].score) === Math.round(top.score); stage.setCast(ps.map(p => p.ch)); party4 = ps.map((p, i) => ({ ch: p.ch, won: team || !many ? n > 1 : tie ? Math.round(p.score) === Math.round(top.score) : p === top, i })); if (many && innerWidth > 760) stage.frame(.24, .02, [1, 1, .72, .52][ps.length - 1]);
  const words = ['¡A por otra!', '¡Buen comienzo!', '¡Muy bien!', '¡Qué ritmo!', '¡Impresionante!', '¡Leyenda!'][n];
  const duo = pairsOn() && !team ? [0, 2].map(i => Math.round((ps[i].score + ps[i + 1].score) / 2)) : null, wt = duo && (duo[0] === duo[1] ? -1 : duo[0] > duo[1] ? 0 : 1); if (duo) { title = wt < 0 ? '¡Empate entre equipos!' : `¡Gana el ${TEAM[wt].toLowerCase()}!`; best = `${TEAM[0]} (${nameOf(ps[0])} y ${nameOf(ps[1])}): ${num(duo[0])}. ${TEAM[1]} (${nameOf(ps[2])} y ${nameOf(ps[3])}): ${num(duo[1])}. ${best}`; party4.forEach((q, i) => { q.won = wt < 0 || (i < 2 ? 0 : 1) === wt; }); }
  $('eTitle').textContent = title || (many && !team ? (top.score < 1 ? '¡A por otra!' : tie ? '¡Empate!' : `¡Gana ${nameOf(top)}!`) : words); $('eName').textContent = name;
  const solo = !many || team || stars; $('eStars').hidden = $('eScore').hidden = !solo || !!stars; $('eRows').hidden = !rows; $('eRank').hidden = !many || team && ps.every(p => Math.round(p.score) === Math.round(ps[0].score)); $('eBest').textContent = best; $('eTip').textContent = tip; $('eSlow').hidden = !slow;
  if (many) $('eRank').replaceChildren(...rank.map(p => { const st = el('div', { className: 'stars' }); starRow(st, starsOf(p.score), true); const l = el('li', {}, el('b', { className: 'pos', textContent: rank.findIndex(q => Math.round(q.score) === Math.round(p.score)) + 1 }), portrait(p.ch), el('div', {}, el('b', { textContent: nameOf(p) }), st), el('strong', { textContent: unit(Math.round(p.score), p) })); l.style.setProperty('--j', PCOL[ps.indexOf(p)]); return l; }));
  if (solo) { starRow($('eStars'), n, true); $('eScore').textContent = unit(s, top); }
  if (rows) { const M = Math.max(1, ...rows.map(q => q[1])); $('eRows').replaceChildren(...rows.map(([t, v]) => { const b = el('i'); b.style.width = v / M * 100 + '%'; return el('div', {}, el('span', { textContent: t }), b, el('b', { textContent: v })); })); }
  $('ePrize').replaceChildren(...prizes.map(p => el('p', {}, el('b', { textContent: `¡Premio nuevo! ${p.name}` }), ` ${KIND[p.kind]}. ${p.kind === 'bg' ? 'Está en Fondo.' : 'Está en Personaje.'}`)));
  if (prizes.length) thumbs = false; if (prizes.length) sfx.prize(); $('ePrac').hidden = !prac.length; $('ePrac').onclick = () => startPlay(G.c, [...new Set(prac)]); $('eMore').textContent = moreIn(); tools({ name, s, team, rank, unit, n }); stage.burst(prizes.length ? 140 : Math.max(many ? 60 : 0, n * 28));
}
let party4 = [], rival = null, last = null; const num = v => String(Math.round(v)).replace(/\B(?=(\d{3})+$)/g, '.'), touch = matchMedia('(pointer: coarse)').matches;
/** Informe, reto y foto: lo que se puede hacer con el resultado. */
function tools({ name, s, team, rank, unit }) {
  const W = G.c || G.what, ps = G.ps, g = G, wall = performance.now(), v = trk.cam; $('eMsg').textContent = ''; const lines = ps.filter(p => p.auto).map(p => `${ps.length > 1 ? nameOf(p) + ': ' : ''}${LVN[p.peque ? 'peque' : p.lv]}`); $('eAuto').hidden = !lines.length; $('eAuto').textContent = lines.length ? `Dificultad automática. Has acabado en: ${lines.join(', ')}.`.replace(ps.length > 1 ? 'Has acabado en' : '~', 'Nivel al acabar') : ''; const lv = ps.filter((_, i) => G.hum.includes(i)).map(p => p.auto ? `automática (${LVN[p.peque ? 'peque' : p.lv].toLowerCase()})` : LVN[p.peque ? 'peque' : p.lv].toLowerCase()); ps.forEach(p => p.auto?.end(p.score));
  last = { text: g.rep.text({ name: W.demo || W.mode && W.mode !== 'reto' ? name : W.mode ? 'Reto con vídeo' : 'Baile propio', score: s, secs: g.active || 0, levels: lv, lum: g.w.lum, warn: g.w.count, now: wall, cam: v.videoWidth ? `${v.videoWidth}×${v.videoHeight}` : 'sin datos', lag: lag(), cal: cfg.cal, slow: g.slow, gfx: { auto: 'automáticos', alto: 'realistas', lite: 'ligeros' }[cfg.gfx] || 'automáticos' }), id: W.id, name: W.name, s, W, rank: rank.slice(0, 4).map(p => ({ ch: p.ch, name: nameOf(p), score: String(unit(Math.round(p.score), p)), place: rank.findIndex(q => Math.round(q.score) === Math.round(p.score)) + 1 })) };
  $('eReplay').hidden = !(G.c && G.clips?.length); $('eDare').hidden = team || s < 1 || !(W.demo || W.mode && W.mode !== 'reto');
}
async function send(text, ok) { if (touch && navigator.share) { try { await navigator.share({ text }); return; } catch (e) { if (e.name === 'AbortError') return; } } try { await navigator.clipboard.writeText(text); } catch { const a = el('textarea', { value: text }); document.body.append(a); a.select(); document.execCommand('copy'); a.remove(); } $('eMsg').textContent = ok; }
$('eRep').onclick = () => send(last.text, 'Informe copiado. Pégalo en un mensaje y añade qué has notado. No lleva imágenes ni nombres.');
$('eDare').onclick = () => { const W = last.W, o = [W.opt, W.opt2].filter(Boolean).map((q, i) => optionOf(W, i + 1)), q = [last.id, Math.round(last.s), levels[0], ...o].map(encodeURIComponent).join('.'), base = location.protocol === 'https:' && !/claude/.test(location.hostname) ? location.origin + location.pathname : 'https://justcaimera.github.io/CAImera/'; send(`🎮 ¡Te reto en Just cAImera! He hecho ${num(last.s)} puntos en ${last.name}. ¿Me superas?\n${base}#reto=${q}`, 'Reto copiado. Pégalo en un mensaje para tu amigo.'); };
const dareWhat = id => id !== 'reto' && MODES[id]?.what || dances.find(d => d.id === id && d.demo);
/** Un reto recibido en el enlace: juego, puntuación, dificultad y opciones. Todo se comprueba antes de usarlo. */
function readDare() { const m = location.hash.match(/^#reto=([\w%.-]+)$/); if (!m) return null; history.replaceState(null, '', location.pathname + location.search); let q; try { q = m[1].split('.').map(decodeURIComponent); } catch { return null; } const W = dareWhat(q[0]), s = Math.min(10000, Math.round(+q[1])); if (!W || !(s > 0)) return null; return { id: q[0], s, lv: LVN[q[2]] ? q[2] : 'auto', W, op: [W.opt, W.opt2].filter(Boolean).map((o, i) => o.items.some(k => k[0] === q[3 + i]) ? [o.key, q[3 + i]] : null).filter(Boolean) }; }
function openDare(d) { $('drP').textContent = `Tienes que superar ${num(d.s)} puntos en «${d.W.name}», con dificultad ${LVN[d.lv].toLowerCase()}.`; $('dare').hidden = false; $('drGo').focus({ preventScroll: true }); $('drGo').onclick = () => { $('dare').hidden = true; rival = d; for (const [k, v] of d.op) ls.set('op.' + k, v); levels[0] = d.lv; ls.set('levels', levels); unlock(); openWho(d.W); $('whoMsg').textContent = `Reto: supera ${num(d.s)} puntos.`; }; $('drNo').onclick = () => { $('dare').hidden = true; }; }
addEventListener('hashchange', () => { const d = readDare(); if (d && screen !== 'game' && screen !== 'prep' && screen !== 'rec') openDare(d); });
let shotFile = null; $('ePhoto').onclick = async () => { const b = $('ePhoto'); b.disabled = true; try { const { podium } = await import('./photo.js'), blob = await podium(stage, { game: last.name, list: last.rank, logo: document.querySelector('#home h1 img').src }); shotFile = new File([blob], 'podio-just-caimera.png', { type: 'image/png' }); URL.revokeObjectURL($('shImg').src); $('shImg').src = URL.createObjectURL(blob); $('shGo').hidden = !navigator.canShare?.({ files: [shotFile] }); $('shDown').classList.toggle('main', $('shGo').hidden); $('shot').hidden = false; } catch (e) { console.info(e); $('eMsg').textContent = 'No se ha podido crear la foto. Prueba otra vez.'; } b.disabled = false; };
$('shGo').onclick = () => navigator.share({ files: [shotFile], title: 'Just cAImera' }).catch(() => {}); $('shDown').onclick = () => { el('a', { href: $('shImg').src, download: shotFile.name }).click(); }; $('shNo').onclick = () => { $('shot').hidden = true; };
/** Avisos de cámara durante la partida; si no se ve a nadie, el juego espera. */
function watchCam(now, menu) {
  const v = trk.cam, a = v.videoWidth ? v.videoWidth / v.videoHeight : 1.78, box = $('camMsg'); G.w.light(v, now); const gone = G.w.gone(now); if (menu || G.player.time() < 0 && !G.held) { G.w.at = now; return; }
  if (!G.held && gone > 2.5) { G.held = true; G.player.pause?.(); voice.say('Te he perdido de vista', { now: true }); } else if (G.held && gone < .3) { G.back ||= now; if (now - G.back > 700) { G.held = false; G.back = 0; G.player.resume?.(); } } else G.back = 0;
  const k = G.w.check(now, a), t = G.held ? 'No te veo. La partida espera a que vuelvas delante de la cámara' : warnText(k); if (box.textContent !== t) { box.textContent = t; box.classList.toggle('hold', !!G.held); if (t && !G.held) voice.say(t, { gap: 5 }); }
}
const moreIn = () => G.c ? 'Más bailes' : G.what?.mode === 'reto' ? 'Más retos' : `Más en ${CATS[catOf(G.what)][0]}`;
const pause = on => {
  if (!G || screen !== 'game') return; const was = !$('paused').hidden; $('paused').hidden = !on; if (!on) return G.held ? 0 : G.player.resume?.(); G.player.pause?.(); if (was) return;
  const w = G.c || G.what; $('pzImg').src = IMG(G.c ? 'baile' : w.mode === 'reto' ? 'reto' : w.id); $('pzName').textContent = w.name; $('gOut').lastChild.textContent = moreIn();
  $('pzPts').textContent = G.prac ? 'Práctica' : (G.ps?.length === 1 ? 'Marcador: ' : '') + (G.ps || []).map(p => `${G.ps.length > 1 && p.ch?.name ? p.ch.name + ': ' : ''}${p.sc?.textContent || 0}`).join('   '); $('gOn').focus({ preventScroll: true });
};
$('gPause').onclick = () => pause(true); $('gOn').onclick = () => pause(false);
$('gAgain').onclick = () => { audio().resume(); if (G.prac) { $('paused').hidden = true; G.prac.at = G.prac.tries = 0; pracPlay(2); } else G.again(); }; const leave = to => { G.player.stop(); audio().resume(); show(to); }; $('gOut').onclick = () => leave(homeOf(G.c || G.what)); $('gHome').onclick = () => leave('home');
$('eAgain').onclick = () => startPlay(G.c || G.what); $('eMore').onclick = () => show(homeOf(G.c || G.what));
addEventListener('keydown', e => { if (e.key !== 'Escape') return; if (!$('dare').hidden) return $('drNo').click(); if (!$('shot').hidden) return $('shNo').click(); if (screen === 'how') return $('hwBack').click(); if (screen === 'review') return !$('pose').hidden ? $('poNo').click() : rvPick ? $('fxBack').click() : 0; if (screen === 'plan') return $('plBack').click(); if (screen === 'you') return show('home'); if (screen === 'home') { $('creds').open = false; return; } if (screen === 'game') pause($('paused').hidden); else if (screen === 'prep') prepEnd?.(false); else if (screen === 'calib') calEnd(); else if (screen === 'probe') pr.close(); else if (screen === 'bgs') show(bgsFrom); else if (screen === 'retoEd') MODES.reto.close(); else if (screen === 'retos') openCat('accion'); else if (['char', 'dance', 'prizes', 'cfg', 'cat', 'about', 'cup'].includes(screen)) show('home'); else if (screen === 'who') $('whoBack').click(); else if (screen === 'end') $(cl.cup ? 'eNext' : 'eMore').click(); else if (screen === 'setup') show('dance'); });
document.addEventListener('visibilitychange', () => { if (document.hidden) pause(true); music(); });

// ---------- premios
$('goPrizes').onclick = () => { show('prizes'); prizesUI(); progTab('perfil'); };
function progTab(k) { chips($('pzTabs'), [['perfil', 'Jugadores'], ['premios', 'Premios']], k, progTab); $('pfPane').hidden = k !== 'perfil'; $('pzPane').hidden = k !== 'premios'; if (k === 'perfil') cl.profileUI(); }
function prizesUI() {
  const t = total(), next = PRIZES.find(p => p.need > t); $('pzTotal').textContent = `${t} ★`; $('pzNext').textContent = next ? `Te faltan ${next.need - t} para conseguir: ${next.name}.` : '¡Los tienes todos!';
  $('pzList').replaceChildren(...PRIZES.map(p => { const has = p.need <= t, look = p.kind === 'bg' ? null : { ...char, model: undefined, extra: 'nada', ...(p.kind === 'hair' ? {} : { hair: 'corto' }), [p.kind]: p.id }, pic = p.kind === 'bg' ? stage.thumb(p.id, 168, 168) : portrait(look); return el('li', { className: has ? 'has' : '' }, pic, el('b', { textContent: p.name }), el('span', { textContent: has ? `${KIND[p.kind]} conseguido` : `${p.need} ★` })); }));
}

// ---------- ajustes, mano, calibración y copia
$('goCfg').onclick = () => { $('cfgMsg').textContent = ''; show('cfg'); cfgUI(); };
function cfgUI() {
  chips($('cLite'), [['auto', 'Automáticos'], ['alto', 'Realistas'], ['lite', 'Modo ligero']], cfg.gfx, v => { cfg.gfx = v; cfg.lite = v === 'lite'; saveCfg(); stage.setQuality(v); });
  chips($('cVoice'), [[true, 'Con voz'], [false, 'Sin voz']], cfg.voice !== false, v => { cfg.voice = v; saveCfg(); voice.setVoice(v); if (v) voice.say('¡Así sonará!', { now: true }); }); $('cVoiceF').hidden = !voice.canTalk(); offUI(); fineUI();
  $('cLag').textContent = cfg.cal ? `Retraso medido: ${Math.round((.08 + cfg.lag) * 1000)} ms.` : 'Todavía sin calibrar.'; $('cLagX').hidden = !cfg.cal;
}
/** Manos y cara: descarga los detectores al activarlo. */
function fineUI(note = '') { for (const id of ['cFine', 'sFine']) fineBox(id, note); }
function fineBox(id, note) {
  $(id + 'T').textContent = note || (id === 'sFine' ? cfg.fine ? 'Activado. Acércate todo lo que puedas sin que se te corten los pies.' : 'El personaje repetirá también tus manos y tus gestos. Se guardan como números, nunca como imágenes. Descarga unos 12 MB.' : cfg.fine ? 'Activado. Mejor con un solo jugador, cerca de la cámara y con buena luz.' : 'Tu personaje abre y cierra las manos, sonríe y parpadea contigo. Solo con un jugador; gasta más y descarga unos 12 MB.');
  chips($(id), [[false, 'No'], [true, 'Sí']], !!cfg.fine, async v => { cfg.fine = v; saveCfg(); trk.setDetail(v); fineUI(v ? 'Descargando…' : ''); if (!v) return; try { await trk.loadDetail(p => { if (cfg.fine) $(id + 'T').textContent = `Descargando… ${Math.round(p * 100)} %`; }); if (cfg.fine) fineUI(); } catch (e) { cfg.fine = false; saveCfg(); trk.setDetail(false); fineUI(/navegador/.test(e.message) ? e.message : 'No se ha podido descargar. Revisa la conexión y prueba otra vez.'); } });
}
trk.setSmall(cfg.lite);
/** Con el menú ya abierto se va preparando el detector, para que la primera partida empiece antes. En móviles y con ahorro de datos se espera a que haga falta. */
function warmUp() { const n = navigator.connection; if (matchMedia('(pointer: coarse)').matches || n?.saveData || /2g|3g/.test(n?.effectiveType || '') || new URLSearchParams(location.search).has('cpu')) return; setTimeout(() => trk.loadModel().catch(() => {}), 5000); }
if (cfg.fine) { trk.setDetail(true); setTimeout(() => trk.loadDetail().catch(() => {}), 4000); }
function offUI() { $('cOff').hidden = !inst.canOffline(); $('cInst').hidden = !inst.canInstall(); $('cOffT').textContent = ls.get('offline', false) ? 'Ya está descargado para jugar sin conexión.' : 'Descarga unos 49 MB para jugar sin conexión. Las canciones de YouTube seguirán necesitando internet.'; $('cDown').textContent = ls.get('offline', false) ? 'Descargar de nuevo' : 'Descargar'; $('cHow').hidden = inst.canInstall() || inst.installed(); }
inst.watch(() => { if (screen === 'cfg') offUI(); }); $('cInst').onclick = () => inst.install();
$('cDown').onclick = async () => { const b = $('cDown'); b.disabled = true; try { await inst.fetchAll(p => { b.textContent = `${Math.round(p * 100)} %`; }); ls.set('offline', true); } catch { $('cfgMsg').textContent = 'No se ha podido descargar todo. Revisa la conexión y prueba otra vez.'; } b.disabled = false; offUI(); };
let toastT; const toast = (t, ms = 6000) => { $('toast').textContent = t; clearTimeout(toastT); if (t && ms) toastT = setTimeout(() => { $('toast').textContent = ''; }, ms); };
async function handOn(v) {
  if (!v) { hand.set(false); trk.stopCam(); live = []; pip.hidden = true; toast('Control con la mano apagado.', 3000); return handUI(); }
  unlock(); toast('Activando la cámara…', 0); try { await trk.startCam(cfg.lite); await trk.loadModel(p => toast(`Cargando el detector: ${Math.round(p * 100)} %`, 0)); await trk.setPeople(1); } catch (e) { trk.stopCam(); toast(e.name === 'NotAllowedError' ? 'No hay permiso para usar la cámara. Actívalo en el navegador.' : e.name === 'NotFoundError' ? 'No encuentro ninguna cámara conectada.' : 'No se ha podido activar. Revisa la cámara y la conexión.', 9000); return handUI(); }
  hand.set(true); toast('Levanta una mano, apunta a un botón y mantenla quieta un segundo.', 9000); show(screen); handUI();
}
const handUI = () => { eHandUI(); const b = $('goHand'); b.setAttribute('aria-pressed', hand.on); b.lastChild.firstChild.textContent = hand.on ? '' : 'Jugar '; b.lastChild.lastChild.textContent = hand.on ? 'Quitar la mano' : 'con la mano'; };
$('goHand').onclick = async () => { const b = $('goHand'); if (b.disabled) return; b.disabled = true; try { await handOn(!hand.on); } finally { b.disabled = false; } };
$('eHand').onclick = async () => { await handOn(!hand.on); }; const eHandUI = () => { $('eHand').textContent = hand.on ? 'Quitar la mano' : 'Elegir con la mano'; };
$('cSave').onclick = async () => { const b = $('cSave'); b.disabled = true; try { const a = el('a', { href: URL.createObjectURL(await exportFile()), download: 'just-caimera-copia.json' }); a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 60000); $('cfgMsg').textContent = 'Copia creada. Búscala en tus descargas.'; } catch { $('cfgMsg').textContent = 'No se ha podido crear la copia.'; } b.disabled = false; };
$('cLoad').onclick = () => $('cFile').click();
$('cFile').onchange = async () => { const f = $('cFile').files[0]; $('cFile').value = ''; if (!f) return; try { const r = await importFile(f); $('cfgMsg').textContent = `Recuperados ${r.choreos} bailes y ${r.chars} personajes. Recargando…`; setTimeout(() => location.reload(), 1600); } catch { $('cfgMsg').textContent = 'Ese archivo no es una copia de Just cAImera o está dañado. No se ha cambiado nada.'; } };
$('cLagX').onclick = () => { cfg.lag = 0; cfg.cal = false; saveCfg(); cfgUI(); };
const pr = probe(toolbox);
$('cTest').onclick = async () => { if (!await prep('Colócate para la prueba', { to: 'cfg' })) { show('cfg'); return cfgUI(); } const see = pr.open(false, () => { onFrame = null; show('cfg'); cfgUI(); }); onFrame = see; };
/** Guía de la primera partida: cinco movimientos y al menú. */
async function guide() { unlock(); ls.set('guided', true); $('hello').hidden = true; if (!await prep('Vamos a probar la cámara', { to: 'guia' })) return show('home'); onFrame = pr.open(true, () => { onFrame = null; show('home'); toast('¡Listo! Elige una actividad.'); }); }
$('heGo').onclick = $('cGuide').onclick = guide; $('heNo').onclick = () => { ls.set('guided', true); $('hello').hidden = true; };
// voz
const words = n => (n?.nodeType === 1 ? (n.firstElementChild || n) : n)?.textContent?.trim() || '', ORDER = /SALTA|AGÁCHATE|IZQUIERDA|DERECHA|GOLPEA|PEGA|BRAZOS|CORRE|QUIETO|BAILA/i, CHEER = /^(gold|perfect|super)/; let doneSaid = -9;
new MutationObserver(ms => {
  if (screen !== 'game' || !G) return; for (const m of ms) for (const n of m.addedNodes) { if (n.nodeName !== 'SPAN') continue; const t = n.textContent.trim(); if (!t || t.length > 40) continue; if (ORDER.test(t)) voice.say(t, { now: true }); else if (CHEER.test(n.className)) voice.say(t, { gap: n.className === 'gold' ? 2 : 8 }); }
}).observe($('game'), { childList: true, subtree: true });
new MutationObserver(() => { const t = $('gWait').textContent; if (screen === 'game' && t && ['funcional', 'estirar', 'party'].includes(G?.what?.id)) voice.say(t, { now: true }); }).observe($('gWait'), { childList: true, characterData: true, subtree: true });
let K = null;
$('cCal').onclick = async () => { if (!await prep('Colócate para calibrar', { to: 'cfg' })) { show('cfg'); return cfgUI(); } calib(); };
function calib() {
  show('calib'); $('calBox').hidden = true; K = { player: new Player(null, { lead: 3, ticks: true }), S: [], n: 0, legs: 0, lum: [], beat: 0, next: 0 };
  onFrame = fs => { const f = fs[0], t = K.player.time(); if (t < 0) return; K.n++; if (!f) return; if (legsVisible(f)) K.legs++; K.S.push({ t: t - lagS, y: cal.height(f.p) }); };
}
let rp = null, rpP = null;
/** Repetición de los mejores pasos del baile que acaba de terminar. */
$('eReplay').onclick = () => {
  const g = G, clips = g.clips, want = stage.want, back = () => { rp?.stop(); rp = null; rpP?.stop(); rpP = null; if (screen !== 'replay') return; show('end'); stage.setCast(g.ps.map(p => p.ch)); stage.want = want; stage.party(false); }; if (!clips?.length) return; unlock(); show('replay'); stage.setCast(g.ps.map(p => p.ch)); stage.party(true); $('rpNext').textContent = 'Siguiente';
  rp = replay({ stage, clips, idle: REST, end: () => back(), sound: c => { rpP?.stop(); rpP = null; const at = c.t - 1.35; if (g.c.audio.kind !== 'yt' && g.buffer && at >= 0) rpP = new Player(g.buffer, { start: g.c.audioStart, at }); }, info: (c, i, n, shot) => { $('rpT').textContent = g.ps.length > 1 ? `${nameOf(g.ps[c.who])}: ${c.name}` : c.name; $('rpS').textContent = `Paso ${i + 1} de ${n}. ${shot}`; } }); $('rpNext').onclick = () => rp?.next(); $('rpBack').onclick = back;
};
const small = el('canvas', { width: 32, height: 18 }), smg = small.getContext('2d', { willReadFrequently: true });
function calTick() {
  const t = K.player.time(); $('calMsg').textContent = t < 0 ? 'Sube y baja los brazos a la vez que tu personaje' : Math.floor(t / cal.BEAT) % 2 ? '¡Abajo!' : '¡Arriba!'; $('calNum').textContent = t < 0 ? Math.ceil(-t) : ''; $('calFill').style.transform = `scaleX(${Math.max(0, Math.min(1, t / cal.SECS))})`;
  while (K.beat <= cal.SECS / cal.BEAT && t > K.beat * cal.BEAT - .15) { beep(audio().currentTime + Math.max(0, K.beat * cal.BEAT - t), K.beat % 2 ? 880 : 520, .1); K.beat++; }
  if (t > K.next && trk.cam.videoWidth) { K.next = t + 1; smg.drawImage(trk.cam, 0, 0, 32, 18); const d = smg.getImageData(0, 0, 32, 18).data; let s = 0; for (let i = 0; i < d.length; i += 4) s += d[i] * .3 + d[i + 1] * .59 + d[i + 2] * .11; K.lum.push(s / (32 * 18)); }
  if (t > cal.SECS + .5) calDone();
}
function calDone() {
  const r = cal.measure(K.S), fps = K.n / (cal.SECS + .5), lum = K.lum.reduce((a, b) => a + b, 0) / (K.lum.length || 1), legs = K.legs / Math.max(1, K.S.length); K.player.stop(); K.off = true; onFrame = null;
  if (r !== null) { cfg.lag = Math.max(-.08, Math.min(.4, r)); cfg.cal = true; saveCfg(); }
  const row = (ok, t, d) => el('li', { className: ok ? 'ok' : 'ko' }, el('b', { textContent: t }), el('span', { textContent: d })); K.r = r;
  $('calList').replaceChildren(row(r !== null, 'Retraso', r === null ? 'No he podido medirlo. Repite siguiendo el ritmo con los dos brazos.' : `${Math.round((.08 + cfg.lag) * 1000)} ms. Ya está compensado.`), row(lum > 55, 'Luz', lum > 55 ? 'Suficiente.' : 'Hay poca. Enciende una luz delante de ti.'), row(legs > .7, 'Distancia', legs > .7 ? 'Se te ve entero.' : 'No se te ven los pies. Aléjate un poco.'), row(fps >= 12, 'Fluidez', fps >= 12 ? `${Math.round(fps)} imágenes por segundo.` : `Solo ${Math.round(fps)} imágenes por segundo. Prueba el modo ligero.`)); $('calBox').hidden = false;
}
const calEnd = () => { K?.player.stop(); K = null; show('cfg'); cfgUI(); };
$('calOk').onclick = $('calStop').onclick = calEnd; $('calAgain').onclick = calib;

// ---------- bucle principal
let prev = performance.now(), idle = 0, drawn = 0; const front = document.getElementById('cover');
function loop(now) {
  requestAnimationFrame(loop); if (front?.isConnected && !front.classList.contains('out')) { prev = now; return; } // detrás de la portada no se dibuja nada
  const real = (now - prev) / 1000, dt = Math.min(.1, real); prev = now; idle += dt;
  const pm = screen === 'game' && !$('paused').hidden, menu = hand.on && (pm || !['game', 'rec', 'prep', 'busy', 'calib', 'probe'].includes(screen));
  if (trk.camOn() && (onFrame || menu)) { const f = trk.detect(); if (f !== undefined) { if (cfg.fine && (screen === 'game' || screen === 'rec') || screen === 'probe') { if (f.length === 1) trk.lookCloser(f[0]); } lagS = .08 + trk.delay() / 1000; if (f.length || now - liveAt > 400) live = f; if (f.length) liveAt = now; if (menu) hand.see(f, trk.cam.videoWidth / trk.cam.videoHeight); else onFrame?.(f); } }
  if (screen === 'game' && G?.cam) watchCam(now, pm); const paused = pm || screen === 'game' && !!G?.held;
  hand.step(dt, menu); if (!pip.hidden) drawPip(); stage.cast[0].life.live = cfg.fine && (screen === 'game' && G?.ps?.length === 1 || screen === 'probe') ? trk.detail : null; for (let i = 1; i < 4; i++) stage.cast[i].life.live = null;
  const calm = MENU.includes(screen); if (calm && now - drawn < 30) return; const sdt = Math.min(.1, (now - drawn) / 1000); drawn = now; stage.rhythm(calm); // en los menús bastan 30 imágenes por segundo
  let c = demo, t = idle % demo.duration;
  if (screen === 'rec') recTick?.(); if (screen === 'retoEd') MODES.reto.tick();
  if (screen === 'review' && draft) { c = draft; t = rv.time(); if (t > draft.duration + .3 || rv.ended) { rvPlay(); t = 0; } let k = -1; draft.moves.forEach((m, i) => { if (m.t <= t + .1) k = i; }); [...$('rvMoves').children].forEach((l, i) => l.classList.toggle('now', i === k)); }
  if (screen === 'probe') pr.tick(dt); else if (screen === 'calib' && K) { if (!K.off) calTick(); const q = K?.off ? 0 : Math.max(0, K.player.time()); stage.pose(cal.guide(q), 0, 0); }
  else if (screen === 'game' && G) {
    if (!paused) for (const p of G.ps) { p.walk.step(dt); if (p.last) { if (!p.view) p.view = Float32Array.from(p.last); else { const k = 1 - Math.exp(-dt / .045); for (let q = 0; q < p.view.length; q++) p.view[q] += (p.last[q] - p.view[q]) * k; } } } // el dibujo va más fluido que la cámara
    if (!paused && G.player.time() > 0) G.active = (G.active || 0) + dt; stage.step = paused ? 0 : dt; if (!paused) { if (real < .5) G.slow += (real - G.slow) * .02; G.tick(G.player.time(), dt); }
    if (screen === 'game' && G.tracks) { t = G.player.time(); G.ps.forEach((p, i) => { const [x, y, g] = rootAt(p.tr.k, t); stage.cast[i].life.live ||= detailAt(p.tr.k, t); stage.poseOne(i, poseAt(p.tr.k, t), x, y, g); }); }
  } else if (screen === 'how' && demoTick) { const [p, x, y] = demoTick(now); stage.pose(p, x, y); }
  else if (screen === 'replay' && rp) { stage.step = dt; rp.tick(dt); }
  else if (screen === 'end' && party4.length) { party4.forEach(q => { const [p, y] = cheer(q.ch, q.won, idle, q.i); stage.poseOne(q.i, p, 0, y); }); }
  else if (screen === 'cup' && (stage.step = sdt, cl.tick(idle))) { /* podio */ } else { const [x, y, g] = rootAt(c, t); if (screen === 'review') stage.cast[0].life.live = detailAt(draft, t); stage.pose(screen === 'char' || screen === 'prizes' ? REST : poseAt(c, t), screen === 'char' ? 0 : x, screen === 'char' ? 0 : y, screen === 'char' || screen === 'prizes' ? 1 : g); }
  if (screen !== 'rec' && !(screen === 'game' && G?.flat)) { const own = screen === 'review' ? draft : screen === 'game' ? G?.c : null; stage.render(paused ? 0 : sdt, own && own.audio.kind !== 'yt' ? bass() : .5 + .5 * Math.cos(idle * 12.36)); }
}
// si la página se recargó al conceder la cámara, se vuelve donde estaba
const back = ls.get('resume', null); ls.set('resume', null); show('home'); eHandUI(); inst.start(new URL(import.meta.url).searchParams.get('v'));
if (back && Date.now() - back.at < 60000) { if (back.to === 'guia') guide(); else if (back.to === 'setup') { setupUI(); show('setup'); } else if (back.to === 'cfg') $('goCfg').click(); else if (back.to === 'dance') show('dance'); else if (back.id === 'torneo') openWho(cl.what); else if (back.id === 'gran') openWho(cl.gran); else if (back.id === 'castillo') openWho(cl.castle); else if (MODES[back.id]) startPlay(MODES[back.id].what); else renderList().then(() => { const c = [...choreos, ...retos()].find(q => q.id === back.id); if (c) startPlay(c); }); }
// portada: espera al personaje y a las letras, y deja ver el juego cuando ya se ha dibujado una vez
(async () => {
  const wait = (p, ms) => Promise.race([p, new Promise(ok => setTimeout(ok, ms))]); boot.step(.8, `Llamando a ${char.name || 'tu personaje'}`);
  await wait(Promise.all(stage.cast.map(a => a.ready)), 20000); boot.step(.93, 'Encendiendo los focos'); await wait(document.fonts?.ready, 4000);
  stage.render(0, 0); requestAnimationFrame(loop); await new Promise(ok => setTimeout(ok, 60)); const dared = readDare(); boot.done(!!back, () => { heard = true; unlock(); music(); setTimeout(() => { realsIn(); }, 1500); warmUp(); if (dared) openDare(dared); else if (!ls.get('guided', false) && !ls.get('last', null) && !Object.keys(bests).length) { $('hello').hidden = false; $('heGo').focus({ preventScroll: true }); } });
})();
export const _test = { get G() { return G; }, get K() { return K; }, get draft() { return draft; }, get screen() { return screen; }, see: f => { live = f; onFrame?.(f); }, begin, party: ids => MODES.party.start(ids), modes: MODES, rule: v => { rule = v; }, calib, finishTake, results, demo, dances, stage, solve, hand, show, startPlay, cfg, openCat, openWho, pr, guide, cl, setup, editChoreo, touching, plan, get last() { return last; }, get rival() { return rival; }, readDare, openDare, openYou, openPlan, openHow, get take() { return take; } };

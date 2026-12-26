import { solve, legsVisible, armsVisible, assign, REST } from './body.js';
import { FPS, buildTake, sliceTake, poseAt, rootAt, findMoves, scoreMove, rankOf, RANKS, demoChoreo } from './choreo.js';
import { drawPicto } from './picto.js';
import { TRACKS, Player, renderTrack, decode, toWav, unlock, audio, bass, beep } from './music.js';
import { ls, saveChoreo, deleteChoreo, allChoreos } from './store.js';
import { YTPlayer, parseLink, prepare as ytPrepare } from './youtube.js';
import * as trk from './tracker.js';
import { Stage, THEMES } from './stage.js';
import { SCENES } from './scenes.js';
import { OPTIONS, DEFAULT_CHAR, PRESETS, randomChar } from './avatar.js';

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
let screen = '', live = [], liveAt = 0, onFrame = null, lagS = .08; // retraso de cámara y análisis, en segundos
const demo = demoChoreo(); demo.best = ls.get('demoBest', 0);
stage.setCast([char]);

// ---------- pantallas
let G = null; // partida en curso
const LAYOUT = { home: [.24, .02, 1], char: [.24, .02, 1.1], dance: [.24, .02, 1], who: [.24, .02, 1], bgs: [.24, .02, 1], setup: [.24, .02, 1], end: [.24, .02, 1], review: [.14, -.17, .68], game: [-.05, -.05, .9], prep: [0, 0, 1], rec: [0, 0, 1], busy: [0, 0, 1] };
function show(n) {
  screen = n; document.querySelectorAll('.scr').forEach(s => s.classList.toggle('on', s.id === n)); layout();
  const where = { prep: 'prep', rec: 'rec', game: 'game' }[n]; pip.className = where || ''; pip.hidden = !where;
  if (n === 'prep') $('slotPrep').append(pip); else if (pip.parentNode !== document.body) document.body.append(pip);
  if (['home', 'dance', 'char', 'end', 'bgs', 'who'].includes(n)) { onFrame = null; trk.stopCam(); live = []; }
  if (!['game', 'end'].includes(n)) stage.setCast([char]);
  if (n === 'dance') { renderList(); }
  if (n === 'home' || n === 'char' || n === 'dance' || n === 'setup') stage.theme('coral');
}
function layout() { if (screen === 'game' && G?.ps.length > 1 && innerWidth > 760) return stage.frame(-.03, .015, .76); const [x, y, z] = LAYOUT[screen] || [0, 0, 1]; if (innerWidth <= 760) stage.frame(0, { home: .24, game: -.04, prep: 0, review: -.02 }[screen] ?? -.27, { home: .75, game: 1, review: .6 }[screen] ?? .62); else stage.frame(x, y, z); }
addEventListener('resize', layout);
document.addEventListener('click', e => { const g = e.target.closest?.('[data-go]'); if (g) show(g.dataset.go); });
$('goDance').onclick = () => { unlock(); show('dance'); };
$('goChar').onclick = () => { show('char'); charForm(); };
// ---------- fondos
stage.background(ls.get('bg', 'rayos'));
let bgsFrom = 'home', thumbs = false;
function openBgs(from) {
  bgsFrom = from; show('bgs'); if (thumbs) return; thumbs = true; const ids = Object.keys(SCENES);
  $('bgList').replaceChildren(...ids.map(id => { const b = el('button', { type: 'button' }, el('i'), el('b', { textContent: SCENES[id][0] })); b.dataset.id = id; b.setAttribute('aria-pressed', id === stage.bgId); b.onclick = () => { stage.background(id); ls.set('bg', id); for (const x of $('bgList').children) x.setAttribute('aria-pressed', x === b); }; return b; }));
  const next = i => { if (i >= ids.length) return; requestAnimationFrame(() => { const c = stage.thumb(ids[i]); $('bgList').children[i].firstChild.replaceWith(c); setTimeout(next, 30, i + 1); }); }; next(0);
}
$('goBg').onclick = () => openBgs('home'); $('goBg2').onclick = () => openBgs('dance'); $('bgOk').onclick = () => show(bgsFrom);
$('full').onclick = () => (document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen?.())?.catch?.(() => { $('full').hidden = true; });

// ---------- controles reutilizables
function chips(box, items, value, cb) { box.replaceChildren(...items.map(([v, t]) => { const b = el('button', { type: 'button', textContent: t }); b.setAttribute('aria-pressed', v === value); b.onclick = () => { for (const x of box.children) x.setAttribute('aria-pressed', x === b); cb(v); }; return b; })); }
function swatches(box, items, value, cb, label) { box.replaceChildren(...items.map(([v, c], i) => { const b = el('button', { type: 'button' }); b.style.background = c; b.setAttribute('aria-label', `${label} ${i + 1}`); b.setAttribute('aria-pressed', v === value); b.onclick = () => { for (const x of box.children) x.setAttribute('aria-pressed', x === b); cb(v); }; return b; })); }

// ---------- personaje
const pics = new Map();
const portrait = c => { const k = JSON.stringify({ ...c, name: '' }); if (!pics.has(k)) pics.set(k, stage.portrait(c, REST)); const s = pics.get(k), d = el('canvas', { width: s.width, height: s.height }); d.getContext('2d').drawImage(s, 0, 0); return d; };
const saveChars = () => ls.set('chars', chars);
/** Galería de personajes; cada uno es un botón con su retrato. */
function gallery(box, active, cb) { box.replaceChildren(...chars.map(c => { const b = el('button', { type: 'button' }, portrait(c), el('b', { textContent: c.name || 'Sin nombre' }), el('span', { textContent: c.kind || 'Propio' })); b.setAttribute('aria-pressed', c.id === active); b.onclick = () => cb(c); return b; })); }
let picT; function setChar(k, v) { char[k] = v; saveChars(); if (k !== 'name') stage.setCast([char]); clearTimeout(picT); picT = setTimeout(charGallery, 350); }
function useChar(c) { char = c; players[0] = c.id; ls.set('players', players); stage.setCast([char]); charForm(); }
function charGallery() { if (screen === 'char') gallery($('charPick'), char.id, useChar); $('delChar').hidden = !!char.preset || chars.length < 2; }
$('newChar').onclick = () => { const c = { ...randomChar('Personaje ' + (chars.filter(x => !x.preset).length + 1)), id: 'p' + Date.now(), kind: 'Propio' }; chars.unshift(c); saveChars(); useChar(c); $('charPick').scrollLeft = 0; };
$('delChar').onclick = () => { const b = $('delChar'); if (b.textContent !== '¿Seguro?') { b.textContent = '¿Seguro?'; setTimeout(() => { b.textContent = 'Borrar'; }, 2500); return; } b.textContent = 'Borrar'; chars = chars.filter(c => c !== char); saveChars(); players = players.map(id => byId(id).id); useChar(byId(players[0])); };
function charForm() {
  const F = $('charForm'), out = [], name = el('input', { id: 'cname', maxLength: 16, value: char.name, autocomplete: 'off', placeholder: 'Escribe tu nombre' });
  name.oninput = () => setChar('name', name.value); out.push(el('label', {}, 'Nombre', name));
  const sl = el('div', { className: 'grid2' });
  for (const [k, t] of [['height', 'Altura'], ['build', 'Complexión'], ['shoulders', 'Hombros'], ['hips', 'Caderas']]) { const r = el('input', { type: 'range', min: 0, max: 1, step: .05, value: char[k], id: 'c-' + k }); r.oninput = () => setChar(k, +r.value); sl.append(el('label', {}, t, r)); }
  const colors = (k, t, list) => { const b = el('div', { className: 'sw' }); swatches(b, list.map(c => [c, c]), char[k], v => setChar(k, v), t); out.push(el('fieldset', {}, el('legend', { textContent: t }), b)); };
  const opts = (k, t, o) => { const b = el('div', { className: 'chips' }); chips(b, Object.entries(o), char[k], v => setChar(k, v)); out.push(el('fieldset', {}, el('legend', { textContent: t }), b)); };
  const age = el('div', { className: 'chips' }); chips(age, [[true, 'Infantil'], [false, 'Adulto']], !!char.kid, v => setChar('kid', v)); out.push(el('fieldset', {}, el('legend', { textContent: 'Edad' }), age));
  out.push(sl); colors('skin', 'Piel', OPTIONS.skin); opts('hair', 'Peinado', OPTIONS.hair); colors('hairColor', 'Color de pelo', OPTIONS.hairColor);
  opts('top', 'Parte de arriba', OPTIONS.top); colors('topColor', 'Color de arriba', OPTIONS.cloth); opts('bottom', 'Parte de abajo', OPTIONS.bottom); colors('bottomColor', 'Color de abajo', OPTIONS.cloth);
  colors('shoes', 'Zapatillas', OPTIONS.cloth); opts('extra', 'Complemento', OPTIONS.extra); colors('glove', 'Guante y complemento', OPTIONS.cloth); F.replaceChildren(...out); charGallery();
}
$('random').onclick = () => { Object.assign(char, randomChar(char.name)); saveChars(); stage.setCast([char]); charForm(); stage.burst(30); };

// ---------- lista de coreografías
let choreos = [];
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
  await purged; choreos = [demo, ...await allChoreos()];
  $('list').replaceChildren(...choreos.map(c => {
    const pic = drawPicto(c, c.moves.find(m => m.gold) || c.moves[0] || { t: 1 }, { size: 184, card: THEMES[c.theme][0] });
    const go = el('button', { className: 'btn main', textContent: 'Jugar' }); go.onclick = () => openWho(c);
    const row = el('div', { className: 'row' }, go);
    if (!c.demo) { const d = el('button', { className: 'btn ghost', textContent: 'Borrar' }); d.onclick = async () => { if (!d.dataset.sure) { d.dataset.sure = 1; d.textContent = '¿Seguro?'; setTimeout(() => { delete d.dataset.sure; d.textContent = 'Borrar'; }, 2500); return; } await deleteChoreo(c.id); renderList(); }; row.append(d); }
    return el('li', {}, pic, el('div', {}, el('h3', { textContent: c.name }), el('span', { textContent: `${mmss(c.duration)}, ${c.moves.length} pasos${c.best ? `. Récord: ${c.best}` : ''}` }), row));
  }));
}

// ---------- quién baila
let whoFor = null, slot = 0;
function openWho(c) { $('whoMsg').textContent = ''; whoFor = c; slot = 0; show('who'); whoUI(); }
function whoUI() {
  chips($('whoN'), [1, 2, 3, 4].map(n => [n, n === 1 ? '1 jugador' : `${n}`]), players.length, n => { while (players.length < n) players.push((chars.find(c => !players.includes(c.id)) || chars[0]).id); players.length = n; slot = Math.min(slot, n - 1); whoUI(); });
  ls.set('players', players); char = byId(players[0]); stage.setCast(players.map(byId)); stage.frame(...(innerWidth <= 760 ? [0, -.27, .62] : [.24, .02, 1]));
  $('whoSlots').hidden = players.length < 2; $('whoHint').textContent = players.length < 2 ? 'Elige con quién bailas.' : `Poneos en este orden, de izquierda a derecha de la pantalla. Elige el personaje del jugador ${slot + 1}.`;
  $('whoSlots').replaceChildren(...players.map((id, i) => { const c = byId(id), b = el('button', { type: 'button' }, portrait(c), el('b', { textContent: 'J' + (i + 1) }), el('span', { textContent: c.name })); b.style.setProperty('--j', PCOL[i]); b.setAttribute('aria-pressed', i === slot); b.onclick = () => { slot = i; whoUI(); }; return b; }));
  gallery($('whoPick'), players[slot], c => { players[slot] = c.id; if (slot < players.length - 1) slot++; whoUI(); });
}
$('whoGo').onclick = () => startPlay(whoFor);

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
      try { await trk.startCam(); $('prepCam').hidden = true; if (!trk.ready() && !failed) msg('Preparando el detector…'); }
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
const setup = { music: 'disco', secs: 30, file: null };
function setupUI() {
  chips($('music'), [...Object.entries(TRACKS).map(([k, t]) => [k, t.name]), ['file', 'Mi canción'], ['yt', 'YouTube'], ['none', 'Sin música']], setup.music, v => { setup.music = v; if (v === 'file') $('song').click(); note(); });
  chips($('secs'), [[15, '15 s'], [30, '30 s'], [45, '45 s'], [60, '1 min'], [120, '2 min'], [240, '4 min']], setup.secs, v => { setup.secs = v; }); note();
}
const note = () => { $('ytField').hidden = setup.music !== 'yt'; $('songNote').textContent = setup.music !== 'file' ? '' : setup.file ? `Canción: ${setup.file.name}. Si es más corta, la grabación acaba con ella.` : 'Elige un archivo de audio de tu equipo.'; };
$('song').onchange = () => { setup.file = $('song').files[0] || setup.file; note(); };
$('goRec').onclick = () => { unlock(); $('setupMsg').textContent = ''; setupUI(); show('setup'); };
let samples = [], recPlayer = null, take = null;

$('recGo').onclick = async () => {
  unlock(); let buffer = null, secs = setup.secs, aud = { kind: 'none' };
  $('setupMsg').textContent = '';
  if (setup.music === 'file') {
    if (!setup.file) { $('song').click(); return; }
    try { buffer = await decode(setup.file); secs = Math.min(secs, buffer.duration); aud = { kind: 'blob', blob: setup.file.type.startsWith('audio/') ? setup.file : toWav(buffer, secs) }; } catch { $('setupMsg').textContent = 'No se puede leer esa canción. Prueba con un MP3 o un WAV.'; return; }
  } else if (setup.music === 'yt') {
    const v = parseLink($('ytLink').value); if (!v) { $('setupMsg').textContent = 'Pega un enlace de YouTube, como https://youtu.be/…'; $('ytLink').focus(); return; }
    $('recGo').disabled = true; $('recGo').textContent = 'Abriendo YouTube…'; try { await ytPrepare(v.id); } catch (e) { $('setupMsg').textContent = e.message; return; } finally { $('recGo').disabled = false; $('recGo').textContent = 'Ir a la cámara'; }
    aud = { kind: 'yt', ...v };
  } else if (setup.music !== 'none') { aud = { kind: 'track', id: setup.music }; buffer = await renderTrack(setup.music, secs); }
  if (!await prep('Colócate para grabar', { to: 'setup' })) return show('setup');
  show('rec'); samples = []; recPlayer = play(aud, buffer, { lead: 4, ticks: true });
  onFrame = fs => { const t = recPlayer.time() - lagS; if (t >= -.2 && t <= secs) samples.push({ t, f: fs[0] || null }); };
  const stop = async () => { if (screen !== 'rec') return; const t = Math.min(secs, recPlayer.time()); recPlayer.stop(); onFrame = null; if (t < 3) { setupUI(); show('setup'); $('setupMsg').textContent = 'La grabación debe durar al menos 3 segundos.'; return; } beep(0, 1200); finishTake(samples, t, aud, buffer); };
  $('recStop').onclick = stop; recTick = () => { const t = recPlayer.time(); if (recPlayer.error) { const m = recPlayer.error.message; recPlayer.stop(); onFrame = null; setupUI(); show('setup'); $('setupMsg').textContent = m; return; } $('recWait').textContent = waitText(recPlayer); $('recLive').textContent = t < 0 ? 'Prepárate' : 'Grabando'; $('recTime').textContent = t < -4.2 ? '' : t < 0 ? String(Math.ceil(-t)) : mmss(t); $('recFill').style.transform = `scaleX(${Math.max(0, Math.min(1, t / secs))})`; if (t >= secs || recPlayer.ended) stop(); };
};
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
  await new Promise(ok => { let cost = 0; const go = () => { const a = performance.now(), t = v.currentTime, f = trk.detect(v); if (f !== undefined) { S.push({ t, f: f[0] || null }); cost += (performance.now() - a - cost) * .2; v.playbackRate = Math.min(1, Math.max(.25, 45 / cost)); } // en equipos lentos, el vídeo va más despacio
    $('busyBar').value = v.currentTime / max; if (v.ended || halt || v.currentTime >= max) ok(); else requestAnimationFrame(go); }; go(); });
  const d = Math.min(max, v.currentTime); v.pause(); $('busyStop').hidden = true; URL.revokeObjectURL(v.src); if (d < 3) return fail('El vídeo debe durar al menos 3 segundos.'); finishTake(S, d, aud, buffer);
};

async function finishTake(S, dur, aud, buffer) {
  show('busy'); $('busyTitle').textContent = 'Creando la coreografía'; $('busyBar').removeAttribute('value'); trk.stopCam(); await new Promise(r => setTimeout(r, 60));
  const k = buildTake(S, dur);
  if (!k) { setupUI(); show('setup'); $('setupMsg').textContent = 'No he podido ver a nadie bailando. Prueba con más luz y todo el cuerpo a la vista.'; return; }
  take = { k, aud, buffer, dur, dens: 1, t0: 0, t1: dur, theme: Object.keys(THEMES)[Math.floor(Math.random() * 6)] }; openReview();
}

// ---------- repaso
let draft = null, rv = null;
function openReview() {
  show('review'); $('rvName').value = 'Mi coreografía'; stage.theme(take.theme);
  $('rvMsg').textContent = !take.k.legs ? 'No se veían las piernas: solo contarán los brazos y el torso.' : take.k.quality < .7 ? 'Se te perdió de vista en algunos momentos. Con más luz saldrá mejor.' : '';
  for (const i of ['t0', 't1']) { $(i).max = take.dur; $(i).value = take[i]; }
  swatches($('rvTheme'), Object.entries(THEMES).map(([k, c]) => [k, c[0]]), take.theme, v => { take.theme = draft.theme = v; stage.theme(v); }, 'Color');
  chips($('rvDens'), [[0, 'Pocos'], [1, 'Normal'], [2, 'Muchos']], take.dens, v => { take.dens = v; remake(); }); remake();
}
function remake() {
  const k = sliceTake(take.k, take.t0, take.t1); draft = { ...k, moves: findMoves(k, take.dens), duration: k.n / FPS, audioStart: take.t0, audio: take.aud, theme: take.theme };
  $('o0').textContent = take.t0.toFixed(1) + ' s'; $('o1').textContent = take.t1.toFixed(1) + ' s'; movesUI(); rvPlay();
}
function rvPlay(at = 0) { rv?.stop(); rv = play(take.aud, take.buffer, { start: take.t0, at }); }
function movesUI() {
  $('rvCount').textContent = `${draft.moves.length} pasos`;
  $('rvMoves').replaceChildren(...draft.moves.map(m => {
    const pic = drawPicto(draft, { ...m, gold: false }, { size: 200 }); pic.onclick = () => rvPlay(Math.max(0, m.t - 1));
    const g = el('button', { textContent: 'Oro' }); g.setAttribute('aria-pressed', !!m.gold); g.onclick = () => { m.gold = !m.gold; g.setAttribute('aria-pressed', m.gold); };
    const x = el('button', { textContent: 'Quitar' }); x.onclick = () => { draft.moves = draft.moves.filter(q => q !== m); movesUI(); };
    return el('li', {}, pic, el('div', {}, g, x));
  }));
}
for (const i of ['t0', 't1']) { $(i).oninput = () => { take[i] = +$(i).value; if (take.t1 - take.t0 < 3) { if (i === 't0') take.t0 = Math.max(0, take.t1 - 3); else take.t1 = Math.min(take.dur, take.t0 + 3); if (take.t1 - take.t0 < 3) { take.t0 = Math.max(0, take.t1 - 3); } } $('o0').textContent = take.t0.toFixed(1) + ' s'; $('o1').textContent = take.t1.toFixed(1) + ' s'; }; $(i).onchange = () => { $('t0').value = take.t0; $('t1').value = take.t1; remake(); }; }
$('rvAdd').onclick = () => { const t = Math.min(draft.duration - .1, Math.max(.3, rv.time())); if (draft.moves.some(m => Math.abs(m.t - t) < .35)) { $('rvMsg').textContent = 'Ya hay un paso en ese momento.'; return; } draft.moves.push({ t, gold: false }); draft.moves.sort((a, b) => a.t - b.t); movesUI(); };
$('rvDrop').onclick = () => { const b = $('rvDrop'); if (b.textContent !== '¿Seguro?') { b.textContent = '¿Seguro?'; setTimeout(() => { b.textContent = 'Descartar'; }, 2500); return; } b.textContent = 'Descartar'; rv.stop(); take = draft = null; show('dance'); };
$('rvSave').onclick = async () => {
  if (!draft.moves.length) { $('rvMsg').textContent = 'Añade al menos un paso antes de guardar.'; return; }
  const c = { ...draft, id: 'c' + Date.now(), created: Date.now(), name: $('rvName').value.trim() || 'Mi coreografía', best: 0 }; rv.stop(); $('memo').hidden = await saveChoreo(c); take = draft = null; show('dance');
};

// ---------- jugar
const bufferFor = c => c.audio.kind === 'track' ? renderTrack(c.audio.id, c.audioStart + c.duration + 1) : c.audio.kind === 'blob' ? decode(c.audio.blob) : null;
async function startPlay(c) {
  unlock(); if (c.audio.kind === 'yt') { $('whoGo').disabled = $('eAgain').disabled = true; try { await ytPrepare(c.audio.id); } catch (e) { openWho(c); $('whoMsg').textContent = e.message; return; } finally { $('whoGo').disabled = $('eAgain').disabled = false; } }
  const wait = Promise.resolve(bufferFor(c)).catch(() => null);
  if (!await prep(c.name, { to: 'play', id: c.id }, players.length)) return show('dance');
  begin(c, await wait);
}
function begin(c, buffer) {
  const cast = players.map(byId), n = cast.length, anchors = live.length >= n ? assign(live, live.slice(0, n).map(f => f.hx)).map(f => f.hx) : cast.map((_, i) => (i + .5) / n * 1.78);
  G?.player.stop(); show('game'); stage.theme(c.theme); stage.setCast(cast); $('paused').hidden = true; $('gName').textContent = n === 1 && char.name ? `${char.name}, baila «${c.name}»` : c.name; $('feed').replaceChildren();
  G = { c, buffer, player: play(c.audio, buffer, { start: c.audioStart, lead: 4, ticks: true }), i: 0, max: c.moves.reduce((s, m) => s + (m.gold ? 2 : 1), 0) || 1, anchors,
    ps: cast.map(ch => ({ ch, hist: [], score: 0, tally: {}, last: null, lastAt: 0 })), pics: c.moves.map(m => drawPicto(c, m, { size: 260 })) };
  if (n > 1 && innerWidth > 760) stage.frame(-.03, .015, .76); // hueco para los marcadores
  $('gScore').hidden = $('gStars').hidden = n > 1; $('multi').hidden = n < 2; $('multi').style.setProperty('--n', n);
  $('multi').replaceChildren(...G.ps.map((p, i) => { p.sc = el('strong', { textContent: '0' }); p.st = el('div', { className: 'stars' }); p.fd = el('div', { className: 'fd' }); const d = el('div', { className: 'pl' }, portrait(p.ch), el('div', {}, el('b', { textContent: p.ch.name || 'J' + (i + 1) }), p.sc, p.st), p.fd); d.style.setProperty('--j', PCOL[i]); return d; }));
  G.ps.forEach(p => setScore(p, 0));
  onFrame = people => {
    const now = performance.now(), t = G.player.time(), who = assign(people, G.anchors); live = who;
    who.forEach((f, i) => {
      if (!f) return; const p = G.ps[i], k = Math.exp(-(now - p.lastAt) / 32); G.anchors[i] += (f.hx - G.anchors[i]) * .25; // suavizado leve, según el tiempo entre fotogramas
      if (p.last) for (let q = 0; q < f.p.length; q++) f.p[q] = p.last[q] * k + f.p[q] * (1 - k);
      p.last = f.p; p.lastAt = now; p.hist.push({ t: t - lagS, p: f.p, v: f.v }); while (p.hist.length && p.hist[0].t < t - 2.5) p.hist.shift();
    });
  };
}
const STAR = [.2, .38, .56, .72, .86], starsOf = s => STAR.filter(x => s / 10000 >= x).length;
const starRow = (box, n, delay) => box.replaceChildren(...STAR.map((_, i) => { const s = el('i', { className: i < n ? 'on' : '' }); if (delay) s.style.animationDelay = i * .15 + 's'; return s; }));
function setScore(p, s) { p.score = s; const one = G.ps.length === 1; (one ? $('gScore') : p.sc).textContent = Math.round(s); starRow(one ? $('gStars') : p.st, starsOf(s)); }
function gameTick() {
  const t = G.player.time(), c = G.c; if (G.player.error) { const m = G.player.error.message; G.player.stop(); openWho(c); $('whoMsg').textContent = m; return; }
  $('gWait').textContent = waitText(G.player); $('count').textContent = t < 0 && t > -3 ? Math.ceil(-t) : '';
  while (G.i < c.moves.length && t > c.moves[G.i].t + .6) {
    const m = c.moves[G.i], from = G.i ? c.moves[G.i - 1].t : 0; G.i++; let party = 0;
    for (const p of G.ps) {
      const r = rankOf(scoreMove(c, m.t, from, p.hist)); p.tally[r.key] = (p.tally[r.key] || 0) + 1; setScore(p, p.score + r.pts * (m.gold ? 2 : 1) * 10000 / G.max);
      const gold = m.gold && r.pts >= .8; (G.ps.length > 1 ? p.fd : $('feed')).replaceChildren(el('span', { className: gold ? 'gold' : r.key, textContent: gold ? '¡DORADO!' : r.name })); if (r.pts === 1 || gold) party = Math.max(party, gold ? 120 : 35);
    }
    if (party) stage.burst(party);
  }
  $('gFill').style.transform = `scaleX(${Math.max(0, Math.min(1, t / c.duration))})`; drawStrip(t); if ((t > c.duration + .8 && G.i >= c.moves.length) || G.player.ended) finish();
}
const strip = $('strip'), sg = strip.getContext('2d');
function drawStrip(t) {
  const d = Math.min(2, devicePixelRatio), W = strip.clientWidth, H = strip.clientHeight; if (strip.width !== Math.round(W * d) || strip.height !== Math.round(H * d)) { strip.width = Math.round(W * d); strip.height = Math.round(H * d); }
  sg.setTransform(d, 0, 0, d, 0, 0); sg.clearRect(0, 0, W, H);
  // el siguiente paso avanza hasta la marca amarilla: al llegar, hay que hacerlo
  const s = H * .8, x0 = H * .52, v = H * .95, y = H * .5; sg.fillStyle = '#2b0b1e99'; sg.beginPath(); sg.roundRect(0, H * .06, W + 60, H * .88, H * .2); sg.fill();
  sg.fillStyle = getComputedStyle(document.documentElement).getPropertyValue('--tema2'); sg.strokeStyle = '#ffd23f'; sg.lineWidth = 5; sg.beginPath(); sg.roundRect(x0 - H * .43, H * .07, H * .86, H * .86, H * .17); sg.fill(); sg.stroke();
  const next = G.c.moves.findIndex(m => m.t > t - .05);
  for (let i = G.c.moves.length - 1; i >= 0; i--) {
    const dt = G.c.moves[i].t - t; if (dt < -.35 || (dt * v > W && i !== next)) continue; const out = Math.max(0, -dt / .35), k = s * (i === next ? 1 : .8) * (1 + out * .4);
    sg.globalAlpha = 1 - out; const at = i === next ? Math.min(x0 + dt * v, Math.max(x0, W - k / 2)) : x0 + dt * v; // el siguiente paso siempre se ve entero
    sg.drawImage(G.pics[i], Math.max(x0, at) - k / 2, y - k / 2, k, k);
  }
  sg.globalAlpha = 1;
}
function finish() {
  const { c, ps } = G, rank = [...ps].sort((a, b) => b.score - a.score), top = rank[0], tally = top.tally, s = Math.round(top.score), n = starsOf(s), rec = s > (c.best || 0), many = ps.length > 1; G.player.stop();
  if (rec) { c.best = s; if (c.demo) ls.set('demoBest', s); else saveChoreo(c); }
  show('end'); const tie = many && Math.round(rank[1].score) === s; stage.setCast(many ? [top.ch] : [char]);
  $('eTitle').textContent = many ? (s === 0 ? '¡A por otra!' : tie ? '¡Empate!' : `¡Gana ${top.ch.name || 'J' + (ps.indexOf(top) + 1)}!`) : ['¡A por otra!', '¡Buen comienzo!', '¡Bien bailado!', '¡Qué ritmo!', '¡Impresionante!', '¡Leyenda!'][n]; $('eName').textContent = c.name;
  $('eStars').hidden = $('eScore').hidden = $('eRows').hidden = many; $('eRank').hidden = !many; $('eBest').textContent = rec && s ? '¡Nuevo récord!' : `Récord: ${c.best || 0}`;
  if (many) $('eRank').replaceChildren(...rank.map(p => { const st = el('div', { className: 'stars' }); starRow(st, starsOf(p.score), true); const l = el('li', {}, el('b', { className: 'pos', textContent: rank.findIndex(q => Math.round(q.score) === Math.round(p.score)) + 1 }), portrait(p.ch), el('div', {}, el('b', { textContent: p.ch.name || 'J' + (ps.indexOf(p) + 1) }), st), el('strong', { textContent: Math.round(p.score) })); l.style.setProperty('--j', PCOL[ps.indexOf(p)]); return l; }));
  else {
    starRow($('eStars'), n, true); $('eScore').textContent = s; const M = Math.max(1, ...Object.values(tally));
    $('eRows').replaceChildren(...RANKS.map(r => { const b = el('i'); b.style.width = (tally[r.key] || 0) / M * 100 + '%'; return el('div', {}, el('span', { textContent: r.name.replace(/[¡!]/g, '') }), b, el('b', { textContent: tally[r.key] || 0 })); }));
  }
  stage.burst(Math.max(many ? 60 : 0, n * 28));
}
const pause = on => { if (!G || screen !== 'game') return; $('paused').hidden = !on; if (on) G.player.pause(); else G.player.resume(); };
$('gPause').onclick = () => pause(true); $('gOn').onclick = () => pause(false);
$('gAgain').onclick = () => { audio().resume(); begin(G.c, G.buffer); }; $('gOut').onclick = () => { G.player.stop(); audio().resume(); show('dance'); };
$('eAgain').onclick = () => startPlay(G.c);
addEventListener('keydown', e => { if (e.key !== 'Escape') return; if (screen === 'game') pause($('paused').hidden); else if (screen === 'prep') prepEnd?.(false); else if (screen === 'bgs') show(bgsFrom); else if (['char', 'dance'].includes(screen)) show('home'); else if (['setup', 'end', 'who'].includes(screen)) show('dance'); });
document.addEventListener('visibilitychange', () => { if (document.hidden) pause(true); });

// ---------- bucle principal
let prev = performance.now(), idle = 0;
function loop(now) {
  requestAnimationFrame(loop); const dt = Math.min(.1, (now - prev) / 1000); prev = now; idle += dt;
  if (trk.camOn() && onFrame) { const at = performance.now(), f = trk.detect(); if (f !== undefined) { lagS = .08 + (performance.now() - at) / 1000; if (f.length || now - liveAt > 400) live = f; if (f.length) liveAt = now; onFrame?.(f); } }
  if (!pip.hidden) drawPip();
  let c = demo, t = idle % demo.duration;
  if (screen === 'rec') recTick?.();
  if (screen === 'review' && draft) { c = draft; t = rv.time(); if (t > draft.duration + .3 || rv.ended) { rvPlay(); t = 0; } let k = -1; draft.moves.forEach((m, i) => { if (m.t <= t + .1) k = i; }); [...$('rvMoves').children].forEach((l, i) => l.classList.toggle('now', i === k)); }
  if (screen === 'game' && G) { c = G.c; t = G.player.time(); gameTick(); }
  const [x, y] = rootAt(c, t); stage.pose(screen === 'char' ? REST : poseAt(c, t), screen === 'char' ? 0 : x, screen === 'char' ? 0 : y);
  if (screen !== 'rec') stage.render(dt, ['game', 'review'].includes(screen) && c.audio.kind !== 'yt' ? bass() : .5 + .5 * Math.cos(idle * 12.36));
}
// si la página se recargó al conceder la cámara, se vuelve donde estaba
const back = ls.get('resume', null); ls.set('resume', null); show('home');
if (back && Date.now() - back.at < 60000) { if (back.to === 'setup') { setupUI(); show('setup'); } else renderList().then(() => { const c = choreos.find(q => q.id === back.id); if (c) startPlay(c); }); }
requestAnimationFrame(loop);
export const _test = { get G() { return G; }, get draft() { return draft; }, get screen() { return screen; }, begin, finishTake, demo, stage, solve };

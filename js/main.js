import { solve, legsVisible, armsVisible, REST } from './body.js';
import { FPS, buildTake, sliceTake, poseAt, rootAt, findMoves, scoreMove, rankOf, RANKS, demoChoreo } from './choreo.js';
import { drawPicto } from './picto.js';
import { TRACKS, Player, renderTrack, decode, toWav, unlock, audio, bass, beep } from './music.js';
import { ls, saveChoreo, deleteChoreo, allChoreos } from './store.js';
import * as trk from './tracker.js';
import { Stage, THEMES } from './stage.js';
import { SCENES } from './scenes.js';
import { OPTIONS, DEFAULT_CHAR, randomChar } from './avatar.js';

const $ = id => document.getElementById(id), el = (t, p = {}, ...k) => { const e = Object.assign(document.createElement(t), p); e.append(...k); return e; };
const mmss = s => Math.floor(s / 60) + ':' + String(Math.floor(s % 60)).padStart(2, '0');
const stage = new Stage($('stage')), pip = $('pip'), pg = pip.getContext('2d');
let char = { ...DEFAULT_CHAR, ...ls.get('char', {}) }, screen = '', live = null, liveAt = 0, onFrame = null, lagS = .08; // retraso de cámara y análisis, en segundos
const demo = demoChoreo(); demo.best = ls.get('demoBest', 0);
stage.avatar.build(char);

// ---------- pantallas
const LAYOUT = { home: [.24, .02, 1], char: [.24, .02, 1.1], dance: [.24, .02, 1], bgs: [.24, .02, 1], setup: [.24, .02, 1], end: [.24, .02, 1], review: [.14, -.17, .68], game: [-.05, -.05, .9], prep: [0, 0, 1], rec: [0, 0, 1], busy: [0, 0, 1] };
function show(n) {
  screen = n; document.querySelectorAll('.scr').forEach(s => s.classList.toggle('on', s.id === n)); layout();
  const where = { prep: 'prep', rec: 'rec', game: 'game' }[n]; pip.className = where || ''; pip.hidden = !where;
  if (n === 'prep') $('slotPrep').append(pip); else if (pip.parentNode !== document.body) document.body.append(pip);
  if (['home', 'dance', 'char', 'end', 'bgs'].includes(n)) { onFrame = null; trk.stopCam(); live = null; }
  if (n === 'dance') { renderList(); }
  if (n === 'home' || n === 'char' || n === 'dance' || n === 'setup') stage.theme('coral');
}
function layout() { const [x, y, z] = LAYOUT[screen] || [0, 0, 1]; if (innerWidth <= 760) stage.frame(0, { home: .24, game: -.04, prep: 0, review: -.02 }[screen] ?? -.27, { home: .75, game: 1, review: .6 }[screen] ?? .62); else stage.frame(x, y, z); }
addEventListener('resize', layout);
document.addEventListener('click', e => { const g = e.target.closest?.('[data-go]'); if (g) show(g.dataset.go); });
$('goDance').onclick = () => { unlock(); show('dance'); };
$('goChar').onclick = () => show('char');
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
function setChar(k, v) { char[k] = v; ls.set('char', char); if (k !== 'name') stage.avatar.build(char); }
function charForm() {
  const F = $('charForm'), out = [], name = el('input', { id: 'cname', maxLength: 16, value: char.name, autocomplete: 'off', placeholder: 'Escribe tu nombre' });
  name.oninput = () => setChar('name', name.value); out.push(el('label', {}, 'Nombre', name));
  const sl = el('div', { className: 'grid2' });
  for (const [k, t] of [['height', 'Altura'], ['build', 'Complexión'], ['shoulders', 'Hombros'], ['hips', 'Caderas']]) { const r = el('input', { type: 'range', min: 0, max: 1, step: .05, value: char[k], id: 'c-' + k }); r.oninput = () => setChar(k, +r.value); sl.append(el('label', {}, t, r)); }
  const colors = (k, t, list) => { const b = el('div', { className: 'sw' }); swatches(b, list.map(c => [c, c]), char[k], v => setChar(k, v), t); out.push(el('fieldset', {}, el('legend', { textContent: t }), b)); };
  const opts = (k, t, o) => { const b = el('div', { className: 'chips' }); chips(b, Object.entries(o), char[k], v => setChar(k, v)); out.push(el('fieldset', {}, el('legend', { textContent: t }), b)); };
  out.push(sl); colors('skin', 'Piel', OPTIONS.skin); opts('hair', 'Peinado', OPTIONS.hair); colors('hairColor', 'Color de pelo', OPTIONS.hairColor);
  opts('top', 'Parte de arriba', OPTIONS.top); colors('topColor', 'Color de arriba', OPTIONS.cloth); opts('bottom', 'Parte de abajo', OPTIONS.bottom); colors('bottomColor', 'Color de abajo', OPTIONS.cloth);
  colors('shoes', 'Zapatillas', OPTIONS.cloth); opts('extra', 'Complemento', OPTIONS.extra); colors('glove', 'Guante y complemento', OPTIONS.cloth); F.replaceChildren(...out);
}
charForm();
$('random').onclick = () => { char = randomChar(char.name); ls.set('char', char); stage.avatar.build(char); charForm(); stage.burst(30); };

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
    const go = el('button', { className: 'btn main', textContent: 'Jugar' }); go.onclick = () => startPlay(c);
    const row = el('div', { className: 'row' }, go);
    if (!c.demo) { const d = el('button', { className: 'btn ghost', textContent: 'Borrar' }); d.onclick = async () => { if (!d.dataset.sure) { d.dataset.sure = 1; d.textContent = '¿Seguro?'; setTimeout(() => { delete d.dataset.sure; d.textContent = 'Borrar'; }, 2500); return; } await deleteChoreo(c.id); renderList(); }; row.append(d); }
    return el('li', {}, pic, el('div', {}, el('h3', { textContent: c.name }), el('span', { textContent: `${mmss(c.duration)}, ${c.moves.length} pasos${c.best ? `. Récord: ${c.best}` : ''}` }), row));
  }));
}

// ---------- cámara y vista previa
const BONES = [[11, 12], [11, 23], [12, 24], [23, 24], [11, 13], [13, 15], [12, 14], [14, 16], [23, 25], [25, 27], [24, 26], [26, 28]];
function drawPip() {
  const v = trk.cam, w = v.videoWidth || 640, h = v.videoHeight || 360; if (pip.width !== w || pip.height !== h) { pip.width = w; pip.height = h; }
  pg.save(); pg.translate(w, 0); pg.scale(-1, 1); if (v.videoWidth) pg.drawImage(v, 0, 0, w, h); else { pg.fillStyle = '#2b0b1e'; pg.fillRect(0, 0, w, h); }
  if (live) { pg.lineCap = 'round'; for (const [lw, c] of [[h * .022, '#2b0b1e'], [h * .012, '#ffd23f']]) { pg.lineWidth = lw; pg.strokeStyle = c; for (const [a, b] of BONES) { const p = live.img[a], q = live.img[b]; if ((p.visibility ?? 1) < .4 || (q.visibility ?? 1) < .4) continue; pg.beginPath(); pg.moveTo(p.x * w, p.y * h); pg.lineTo(q.x * w, q.y * h); pg.stroke(); } } }
  pg.restore();
}

/** Espera a que haya cámara y alguien bien colocado; resuelve true, o false si se cancela. */
let prepEnd = null;
function prep(title, resume) {
  show('prep'); $('prepTitle').textContent = title; $('prepSkip').hidden = true; $('prepCam').hidden = trk.camOn(); $('prepBar').hidden = trk.ready();
  const msg = t => { if ($('prepMsg').textContent !== t) $('prepMsg').textContent = t; };
  let hold = 0, prev = performance.now(), failed = false; msg(trk.camOn() ? 'Preparando el detector…' : 'Necesito la cámara para seguir tus movimientos.');
  trk.loadModel(p => { $('prepBar').value = p; }).then(() => { $('prepBar').hidden = true; }).catch(() => { failed = true; msg('No se pudo cargar el detector de movimiento. Revisa la conexión y vuelve a intentarlo.'); });
  return new Promise(done => {
    prepEnd = ok => { prepEnd = null; onFrame = null; ls.set('resume', null); done(ok); };
    $('prepCam').onclick = async () => {
      unlock(); ls.set('resume', { ...resume, at: Date.now() }); // al dar permiso, la página puede recargarse
      try { await trk.startCam(); $('prepCam').hidden = true; if (!trk.ready() && !failed) msg('Preparando el detector…'); }
      catch (e) { msg(e.name === 'NotFoundError' ? 'No encuentro ninguna cámara conectada.' : e.name === 'NotReadableError' ? 'Otra aplicación está usando la cámara. Ciérrala y prueba de nuevo.' : 'No hay permiso para usar la cámara. Actívalo en el navegador; en la app móvil no está disponible, abre el juego en un navegador de ordenador.'); }
    };
    $('prepSkip').onclick = () => prepEnd?.(true); $('prepBack').onclick = () => prepEnd?.(false);
    onFrame = f => {
      const now = performance.now(), dt = now - prev; prev = now; const arms = f && armsVisible(f), legs = f && legsVisible(f);
      $('prepSkip').hidden = !arms;
      if (!f) { hold = 0; msg('Ponte delante de la cámara.'); } else if (!arms) { hold = 0; msg('Que se te vean los brazos enteros.'); }
      else if (!legs) { hold = 0; msg('Da unos pasos atrás para que se te vean los pies.'); }
      else { hold += Math.min(dt, 200); msg('¡Perfecto! Quédate ahí…'); if (hold > 1400) prepEnd?.(true); }
    };
  });
}

// ---------- grabar
const setup = { music: 'disco', secs: 30, file: null };
function setupUI() {
  chips($('music'), [...Object.entries(TRACKS).map(([k, t]) => [k, t.name]), ['file', 'Mi canción'], ['none', 'Sin música']], setup.music, v => { setup.music = v; if (v === 'file') $('song').click(); note(); });
  chips($('secs'), [[15, '15 s'], [30, '30 s'], [45, '45 s'], [60, '1 min'], [120, '2 min'], [240, '4 min']], setup.secs, v => { setup.secs = v; }); note();
}
const note = () => { $('songNote').textContent = setup.music !== 'file' ? '' : setup.file ? `Canción: ${setup.file.name}. Si es más corta, la grabación acaba con ella.` : 'Elige un archivo de audio de tu equipo.'; };
$('song').onchange = () => { setup.file = $('song').files[0] || setup.file; note(); };
$('goRec').onclick = () => { unlock(); $('setupMsg').textContent = ''; setupUI(); show('setup'); };
let samples = [], recPlayer = null, take = null;

$('recGo').onclick = async () => {
  unlock(); let buffer = null, secs = setup.secs, aud = { kind: 'none' };
  $('setupMsg').textContent = '';
  if (setup.music === 'file') {
    if (!setup.file) { $('song').click(); return; }
    try { buffer = await decode(setup.file); secs = Math.min(secs, buffer.duration); aud = { kind: 'blob', blob: setup.file.type.startsWith('audio/') ? setup.file : toWav(buffer, secs) }; } catch { $('setupMsg').textContent = 'No se puede leer esa canción. Prueba con un MP3 o un WAV.'; return; }
  } else if (setup.music !== 'none') { aud = { kind: 'track', id: setup.music }; buffer = await renderTrack(setup.music, secs); }
  if (!await prep('Colócate para grabar', { to: 'setup' })) return show('setup');
  show('rec'); samples = []; recPlayer = new Player(buffer, { lead: 4, ticks: true });
  onFrame = f => { const t = recPlayer.time() - lagS; if (t >= -.2 && t <= secs) samples.push({ t, f }); };
  const stop = async () => { if (screen !== 'rec') return; const t = Math.min(secs, recPlayer.time()); recPlayer.stop(); onFrame = null; if (t < 3) { setupUI(); show('setup'); $('setupMsg').textContent = 'La grabación debe durar al menos 3 segundos.'; return; } beep(0, 1200); finishTake(samples, t, aud, buffer); };
  $('recStop').onclick = stop; recTick = () => { const t = recPlayer.time(); $('recLive').textContent = t < 0 ? 'Prepárate' : 'Grabando'; $('recTime').textContent = t < 0 ? String(Math.ceil(-t)) : mmss(t); $('recFill').style.transform = `scaleX(${Math.max(0, Math.min(1, t / secs))})`; if (t >= secs) stop(); };
};
let recTick = null;

$('vidGo').onclick = () => $('vid').click();
$('vid').onchange = async () => {
  const file = $('vid').files[0]; $('vid').value = ''; if (!file) return;
  unlock(); show('busy'); $('busyTitle').textContent = 'Preparando el detector'; $('busyBar').value = 0;
  const v = document.createElement('video'); v.muted = true; v.playsInline = true; v.src = URL.createObjectURL(file);
  const fail = m => { URL.revokeObjectURL(v.src); setupUI(); show('setup'); $('setupMsg').textContent = m; };
  try { await new Promise((ok, no) => { v.onloadeddata = ok; v.onerror = no; }); } catch { return fail('No se puede leer ese vídeo. Prueba con un MP4.'); }
  try { await trk.loadModel(p => { $('busyBar').value = p; }); } catch { return fail('No se pudo cargar el detector de movimiento.'); }
  let buffer = null, aud = { kind: 'none' }; try { buffer = await decode(file); aud = { kind: 'blob', blob: toWav(buffer, 240) }; /* nunca el vídeo */ } catch { /* vídeo sin sonido */ }
  $('busyTitle').textContent = 'Aprendiendo los pasos del vídeo'; $('busyStop').hidden = false; const S = [], max = Math.min(240, v.duration);
  await v.play(); let halt = false; $('busyStop').onclick = () => { halt = true; };
  await new Promise(ok => { let cost = 0; const go = () => { const a = performance.now(), t = v.currentTime, f = trk.detect(v); if (f !== undefined) { S.push({ t, f }); cost += (performance.now() - a - cost) * .2; v.playbackRate = Math.min(1, Math.max(.25, 45 / cost)); } // en equipos lentos, el vídeo va más despacio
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
function rvPlay(at = 0) { rv?.stop(); rv = new Player(take.buffer, { start: take.t0 + at }); rv.t0 -= at; }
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
let G = null;
const bufferFor = c => c.audio.kind === 'track' ? renderTrack(c.audio.id, c.audioStart + c.duration + 1) : c.audio.kind === 'blob' ? decode(c.audio.blob) : null;
async function startPlay(c) {
  unlock(); const wait = Promise.resolve(bufferFor(c)).catch(() => null);
  if (!await prep(c.name, { to: 'play', id: c.id })) return show('dance');
  begin(c, await wait);
}
function begin(c, buffer) {
  G?.player.stop(); show('game'); stage.theme(c.theme); $('paused').hidden = true; $('gName').textContent = char.name ? `${char.name}, baila «${c.name}»` : c.name; $('feed').replaceChildren();
  G = { c, buffer, player: new Player(buffer, { start: c.audioStart, lead: 4, ticks: true }), hist: [], i: 0, score: 0, max: c.moves.reduce((s, m) => s + (m.gold ? 2 : 1), 0) || 1, tally: {}, last: null,
    pics: c.moves.map(m => drawPicto(c, m, { size: 260 })) };
  setScore(0);
  onFrame = f => {
    if (!f) return; const n = performance.now(), k = Math.exp(-(n - G.lastAt) / 32); // suavizado leve, según el tiempo entre fotogramas
    if (G.last) for (let i = 0; i < f.p.length; i++) f.p[i] = G.last[i] * k + f.p[i] * (1 - k);
    G.last = f.p; G.lastAt = n; G.hist.push({ t: G.player.time() - lagS, p: f.p, v: f.v }); while (G.hist.length && G.hist[0].t < G.player.time() - 2.5) G.hist.shift();
  };
}
const STAR = [.2, .38, .56, .72, .86], starsOf = s => STAR.filter(x => s / 10000 >= x).length;
const starRow = (box, n, delay) => box.replaceChildren(...STAR.map((_, i) => { const s = el('i', { className: i < n ? 'on' : '' }); if (delay) s.style.animationDelay = i * .15 + 's'; return s; }));
function setScore(s) { G.score = s; $('gScore').textContent = Math.round(s); starRow($('gStars'), starsOf(s)); }
function gameTick() {
  const t = G.player.time(), c = G.c; $('count').textContent = t < 0 && t > -3 ? Math.ceil(-t) : '';
  while (G.i < c.moves.length && t > c.moves[G.i].t + .6) {
    const m = c.moves[G.i], q = scoreMove(c, m.t, G.i ? c.moves[G.i - 1].t : 0, G.hist), r = rankOf(q); G.i++;
    G.tally[r.key] = (G.tally[r.key] || 0) + 1; setScore(G.score + r.pts * (m.gold ? 2 : 1) * 10000 / G.max);
    const gold = m.gold && r.pts >= .8; $('feed').replaceChildren(el('span', { className: gold ? 'gold' : r.key, textContent: gold ? '¡DORADO!' : r.name })); if (r.pts === 1 || gold) stage.burst(gold ? 120 : 35);
  }
  $('gFill').style.transform = `scaleX(${Math.max(0, Math.min(1, t / c.duration))})`; drawStrip(t); if (t > c.duration + .8 && G.i >= c.moves.length) finish();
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
  const { c, score, tally } = G, s = Math.round(score), n = starsOf(s), rec = s > (c.best || 0); G.player.stop();
  if (rec) { c.best = s; if (c.demo) ls.set('demoBest', s); else saveChoreo(c); }
  show('end'); $('eTitle').textContent = ['¡A por otra!', '¡Buen comienzo!', '¡Bien bailado!', '¡Qué ritmo!', '¡Impresionante!', '¡Leyenda!'][n]; $('eName').textContent = c.name; starRow($('eStars'), n, true); $('eScore').textContent = s;
  $('eBest').textContent = rec && s ? '¡Nuevo récord!' : `Tu récord: ${c.best || 0}`; const M = Math.max(1, ...Object.values(tally));
  $('eRows').replaceChildren(...RANKS.map(r => { const b = el('i'); b.style.width = (tally[r.key] || 0) / M * 100 + '%'; return el('div', {}, el('span', { textContent: r.name.replace(/[¡!]/g, '') }), b, el('b', { textContent: tally[r.key] || 0 })); })); stage.burst(n * 28);
}
const pause = on => { if (!G || screen !== 'game') return; $('paused').hidden = !on; if (on) audio().suspend(); else audio().resume(); };
$('gPause').onclick = () => pause(true); $('gOn').onclick = () => pause(false);
$('gAgain').onclick = () => { audio().resume(); begin(G.c, G.buffer); }; $('gOut').onclick = () => { G.player.stop(); audio().resume(); show('dance'); };
$('eAgain').onclick = () => startPlay(G.c);
addEventListener('keydown', e => { if (e.key !== 'Escape') return; if (screen === 'game') pause($('paused').hidden); else if (screen === 'prep') prepEnd?.(false); else if (screen === 'bgs') show(bgsFrom); else if (['char', 'dance'].includes(screen)) show('home'); else if (screen === 'setup' || screen === 'end') show('dance'); });
document.addEventListener('visibilitychange', () => { if (document.hidden) pause(true); });

// ---------- bucle principal
let prev = performance.now(), idle = 0;
function loop(now) {
  requestAnimationFrame(loop); const dt = Math.min(.1, (now - prev) / 1000); prev = now; idle += dt;
  if (trk.camOn() && onFrame) { const at = performance.now(), f = trk.detect(); if (f !== undefined) { lagS = .08 + (performance.now() - at) / 1000; if (f || now - liveAt > 400) live = f; if (f) liveAt = now; onFrame?.(f); } }
  if (!pip.hidden) drawPip();
  let c = demo, t = idle % demo.duration;
  if (screen === 'rec') recTick?.();
  if (screen === 'review' && draft) { c = draft; t = rv.time(); if (t > draft.duration + .3) { rvPlay(); t = 0; } let k = -1; draft.moves.forEach((m, i) => { if (m.t <= t + .1) k = i; }); [...$('rvMoves').children].forEach((l, i) => l.classList.toggle('now', i === k)); }
  if (screen === 'game' && G) { c = G.c; t = G.player.time(); gameTick(); }
  const [x, y] = rootAt(c, t); stage.avatar.pose(screen === 'char' ? REST : poseAt(c, t), screen === 'char' ? 0 : x, y);
  if (screen !== 'rec') stage.render(dt, ['game', 'review'].includes(screen) ? bass() : .5 + .5 * Math.cos(idle * 12.36));
}
// si la página se recargó al conceder la cámara, se vuelve donde estaba
const back = ls.get('resume', null); ls.set('resume', null); show('home');
if (back && Date.now() - back.at < 60000) { if (back.to === 'setup') { setupUI(); show('setup'); } else renderList().then(() => { const c = choreos.find(q => q.id === back.id); if (c) startPlay(c); }); }
requestAnimationFrame(loop);
export const _test = { get G() { return G; }, get draft() { return draft; }, get screen() { return screen; }, begin, finishTake, demo, stage, solve };

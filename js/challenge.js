// Retos con vídeo: se marcan movimientos sobre un vídeo de YouTube y luego se juega siguiéndolo.
import { placeOf } from './places.js';
import { ACTIONS } from './moves.js';
import { ls } from './store.js';
import { YTPlayer, prepare, parseLink } from './youtube.js';
import * as yts from './ytsearch.js';
import { poseFromAngles } from './body.js';
import { sfx, unlock } from './music.js';
import { open, clap } from './arena.js';

const PATH = { jump: 'M12 2 21 12h-5v9H8v-9H3z', duck: 'M12 22 3 12h5V3h8v9h5z', left: 'M2 12 12 3v5h9v8h-9v5z', right: 'M22 12 12 21v-5H3V8h9V3z', punch: 'M6 6a3 3 0 0 1 3-3h7a5 5 0 0 1 5 5v3a5 5 0 0 1-4 5v4H8v-4a5 5 0 0 1-4-5V9a3 3 0 0 1 2-3z', arms: 'M12 7a3 3 0 1 1 0 6 3 3 0 0 1 0-6zM3 2h3l3 11v9H7L5 13zm18 0h-3l-3 11v9h2l2-9z', run: 'M13 2a2.500 2.500 0 1 1 0 5 2.500 2.500 0 0 1 0-5zM7 9l6-1 3 4h4v2h-5l-2-2-1 4 3 3v5h-3v-4l-4-3-2 4H1v-3h3l3-7-2 1v3H3v-4z' };
const COL = { jump: '#e8232f', duck: '#2f6bff', left: '#19967a', right: '#19967a', punch: '#d9660a', arms: '#a03bc4', run: '#7a4a1c' }, KEYS = { ArrowUp: 'jump', ArrowDown: 'duck', ArrowLeft: 'left', ArrowRight: 'right', g: 'punch', b: 'arms', c: 'run' };
const POSE = { jump: { aR: [130, 160], aL: [130, 160], lR: [14, 8, 1.4, -.9], lL: [14, 8, .3, -1.2] }, duck: { aR: [30, 20, .8, 2], aL: [30, 20, .8, 2], lR: [14, 4, 2.2, -1.4], lL: [14, 4, 2.2, -1.4] }, left: { aR: [60, 40], aL: [40, 20], lean: -13 }, right: { aR: [40, 20], aL: [60, 40], lean: 13 }, punch: { aR: [70, 80, 2, 2.4], aL: [30, 130, .5, 1] }, arms: { aR: [150, 172], aL: [150, 172] }, run: { aR: [16, 12, .7, 2], aL: [16, 12, -.7, 1.2], lR: [5, 3, 1, -.4], lL: [5, 3, -.6, -1.4] } }, POSES = Object.fromEntries(Object.entries(POSE).map(([k, a]) => [k, poseFromAngles(a)]));
const svg = k => { const s = document.createElementNS('http://www.w3.org/2000/svg', 'svg'), p = document.createElementNS('http://www.w3.org/2000/svg', 'path'); s.setAttribute('viewBox', '0 0 24 24'); s.setAttribute('aria-hidden', 'true'); p.setAttribute('d', PATH[k]); s.append(p); return s; };
const mmss = s => Math.floor(s / 60) + ':' + String(Math.floor(s % 60)).padStart(2, '0');
/** Un reto guardado o recuperado de una copia, con todos sus datos comprobados; null si no vale. */
export function clean(r) { const a = r?.audio || {}; if (!/^[\w-]{11}$/.test(a.id || '')) return null; const acts = (Array.isArray(r.acts) ? r.acts : []).filter(q => ACTIONS[q?.k] && Number.isFinite(q.t) && q.t >= 0).map(q => ({ t: q.t, k: q.k })).sort((x, y) => x.t - y.t).slice(0, 600); return acts.length ? { id: String(r.id), mode: 'reto', cat: 'accion', name: String(r.name || 'Mi reto').slice(0, 40), by: String(r.by || '').slice(0, 60), how: 'Mira el vídeo y haz cada movimiento cuando llegue a la marca amarilla.', audio: { kind: 'yt', id: a.id, from: Number.isFinite(a.from) ? a.from : 0 }, acts } : null; }
export const list = () => (ls.get('retos', []) || []).map(clean).filter(Boolean);

export function challengeMode(x) {
  const { $, el } = x, what = { id: 'reto', mode: 'reto', name: 'Retos con vídeo', cat: 'accion' }; let ed = null;
  async function play(c) {
    if (x.tour()) x.stage.background(placeOf(c)); const N = c.acts.length, A = open(x, c, () => play(c), { world: null, view: null, clock: new YTPlayer(c.audio, { start: 0, lead: 3 }), name: c.name, wait: '', tick, stop: () => { bar.hidden = true; } }), { ps, say, card, G } = A, bar = $('acts'); let i = 0, over = 0; G.c0 = c; x.$('game').dataset.sport = 'reto';
    if (innerWidth > 760) x.stage.frame(.3, .02, [.8, .6, .46, .36][ps.length - 1]); else x.stage.frame(0, -.24, .5); bar.hidden = false; bar.replaceChildren(el('i', { className: 'mk' }), ...c.acts.map(a => { const b = el('b', {}, svg(a.k), ACTIONS[a.k].name); b.style.background = COL[a.k]; return b; })); const E = [...bar.children].slice(1), WIN = { facil: .8, normal: .6, dificil: .45 }; ps.forEach(p => { p.ok = p.run = p.top = 0; card(p, 0, ''); });
    function tick(t) {
      if (G.player.error) { const m = G.player.error.message; G.player.stop(); x.who(c, m); return; } const w = G.player.waiting; if (w || G.w) { x.$('gWait').textContent = w ? 'Esperando al vídeo…' : ''; G.w = w; } if (over && t > over) return finish(); A.bar(t / (c.acts.at(-1).t + 2)); const W = bar.clientWidth, v = W / 5.2, lag = x.lag() + .3;
      E.forEach((b, q) => { const d = c.acts[q].t - t, on = d > -.5 && d < 5.5; b.style.display = on ? '' : 'none'; if (on) b.style.transform = `translateX(${70 + d * v}px) translateX(-50%) scale(${Math.abs(d) < .2 ? 1.15 : 1})`; });
      const near = c.acts.find(a => Math.abs(a.t - t) < .45); ps.forEach((p, j) => x.stage.poseOne(j, near ? POSES[near.k] : A.live(p), p.walk.vx, near?.k === 'jump' ? .25 : 0, p.walk.vg));
      while (!over && i < N && t > c.acts[i].t + lag) { const a = c.acts[i++]; for (const p of ps) { const ok = ACTIONS[a.k].at(p.m, t) > a.t - WIN[p.lv]; if (ok) { p.ok++; p.run++; p.top = Math.max(p.top, p.run); say(p, p.run > 4 ? 'perfect' : 'super', p.run > 4 ? `¡${p.run} SEGUIDOS!` : '¡BIEN!'); } else { p.run = 0; say(p, 'miss', 'Fallo', ACTIONS[a.k].name); } card(p, p.ok, `de ${N}`); } ps.some(p => p.run) ? sfx.hit(Math.min(7, ps[0].run), .4) : 0; if (i >= N) over = t + 1.6; }
      if (!over && G.player.ended) over = t;
    }
    function finish() { bar.hidden = true; clap(1.5); ps.forEach(p => { p.score = p.ok / N * 10000; }); A.end({ name: c.name, noPrize: true, rec: p => p.ok, best: q => `${q} de ${N}`, unit: p => `${p.ok} de ${N}`, tip: `Racha más larga: ${ps[0].top}.` }); }
  }
  // ---------- lista y buscador
  function openList(msg = '') {
    const rs = list(); $('rtMsg').textContent = msg; $('rtFound').replaceChildren(); $('rtList').replaceChildren(...rs.map(r => { const go = el('button', { className: 'btn main', textContent: 'Jugar' }), ed2 = el('button', { className: 'btn ghost', textContent: 'Editar' }), d = el('button', { className: 'btn ghost', textContent: 'Borrar' }); go.onclick = () => x.who(r); ed2.onclick = () => edit(r); x.sure(d, () => { ls.set('retos', list().filter(q => q.id !== r.id)); openList(); });
      return el('li', {}, el('img', { src: `https://i.ytimg.com/vi/${r.audio.id}/mqdefault.jpg`, alt: '', loading: 'lazy' }), el('div', {}, el('h3', { textContent: r.name }), el('span', { textContent: `${r.acts.length} movimientos, ${mmss(r.acts.at(-1).t)}${r.by ? '. Vídeo de ' + r.by : ''}` }), el('div', { className: 'row' }, go, ed2, d))); }));
    $('rtNone').hidden = rs.length > 0;
  }
  async function find() {
    const q = $('rtLink').value.trim(), m = $('rtMsg'), v = parseLink(q); if (!q) { m.textContent = 'Escribe qué vídeo buscas o pega un enlace.'; return; } if (v) return edit({ audio: { kind: 'yt', ...v }, name: 'Mi reto', acts: [] }); if (!yts.hasKey()) { m.textContent = 'Para buscar falta la clave de YouTube, en Ajustes. También puedes pegar un enlace.'; return; } m.textContent = 'Buscando…';
    try { const vs = await yts.search(q); m.textContent = vs.length ? 'Elige un vídeo:' : 'No hay resultados.'; $('rtFound').replaceChildren(...vs.map(o => { const b = el('button', { type: 'button', className: 'vid' }, el('img', { src: o.img, alt: '', loading: 'lazy' }), el('span', { className: 'len', textContent: o.time, hidden: !o.time }), el('b', { textContent: o.title }), el('small', { textContent: o.by })); b.onclick = () => edit({ audio: { kind: 'yt', id: o.id, from: 0 }, name: o.title.slice(0, 40), by: o.by, acts: [] }); return b; })); } catch (e) { m.textContent = e.message; }
  }
  // ---------- editor: se pulsa cada movimiento mientras suena el vídeo
  async function edit(r) {
    unlock(); $('rtMsg').textContent = 'Abriendo YouTube…'; try { await prepare(r.audio.id); } catch (e) { $('rtMsg').textContent = e.message; return; }
    ed = { r, acts: r.acts.map(a => ({ ...a })) }; x.show('retoEd'); $('reName').value = r.name; $('reMsg').textContent = ''; again(); draw();
  }
  const again = () => { ed.p?.stop(); ed.p = new YTPlayer(ed.r.audio, { start: 0, lead: 0 }); };
  function mark(k) { if (!ed) return; const t = Math.max(0, ed.p.time()); if (ed.p.waiting || ed.acts.some(a => Math.abs(a.t - t) < .3)) return; ed.acts.push({ t: Math.round(t * 100) / 100, k }); ed.acts.sort((a, b) => a.t - b.t); draw(); }
  function draw() { $('reCount').textContent = ed.acts.length === 1 ? '1 movimiento' : `${ed.acts.length} movimientos`; $('reActs').replaceChildren(...ed.acts.map(a => { const b = el('button', { type: 'button', title: 'Quitar' }, svg(a.k), mmss(a.t)); b.style.background = COL[a.k]; b.setAttribute('aria-label', `Quitar ${ACTIONS[a.k].name}, minuto ${mmss(a.t)}`); b.onclick = () => { ed.acts = ed.acts.filter(q => q !== a); draw(); }; return b; })); }
  const close = () => { ed?.p.stop(); ed = null; x.show('retos'); openList(); };
  $('reBtns').append(...Object.entries(ACTIONS).map(([k, a]) => { const b = el('button', { type: 'button', className: 'act' }, svg(k), a.name); b.style.background = COL[k]; b.onclick = () => mark(k); return b; }));
  addEventListener('keydown', e => { const k = KEYS[e.key]; if (ed && k && !/INPUT/.test(e.target.tagName)) { e.preventDefault(); mark(k); } });
  $('reAuto').onclick = () => { if (!ed) return; const d = Math.min(180, (ed.p.duration || 90) - ed.r.audio.from - 3), ks = Object.keys(ACTIONS), out = []; let last = ''; for (let t = 4; t < d; t += 2.6) { let k; do k = ks[Math.floor(Math.random() * ks.length)]; while (k === last); last = k; out.push({ t, k }); } if (!out.length) { $('reMsg').textContent = 'El vídeo es demasiado corto.'; return; } ed.acts = out; draw(); $('reMsg').textContent = 'He puesto un movimiento cada 2,6 segundos. Quita los que no quieras.'; };
  x.sure($('reClear'), () => { ed.acts = []; draw(); }); $('reAgain').onclick = again; $('reBack').onclick = close;
  $('reSave').onclick = () => { if (!ed.acts.length) { $('reMsg').textContent = 'Marca al menos un movimiento.'; return; } const r = clean({ ...ed.r, id: ed.r.id || 'v' + Date.now(), name: $('reName').value.trim() || 'Mi reto', acts: ed.acts }), rs = list(), i = rs.findIndex(q => q.id === r.id); if (i < 0) rs.unshift(r); else rs[i] = r; ls.set('retos', rs); close(); };
  $('rtFind').onclick = find; $('rtLink').onkeydown = e => { if (e.key === 'Enter') { e.preventDefault(); find(); } };
  return { what, play, warm: async () => null, openList, close, editing: () => ed, tick() { if (ed) $('reTime').textContent = ed.p.error ? ed.p.error.message : ed.p.waiting ? 'Esperando al vídeo…' : mmss(Math.max(0, ed.p.time())); } };
}

// Buscador de canciones de YouTube para los juegos: se busca por nombre o se pega un enlace.
import { parseLink } from './youtube.js';
import * as yts from './ytsearch.js';
import { ls } from './store.js';

const mmss = s => Math.floor(s / 60) + ':' + String(Math.floor(s % 60)).padStart(2, '0');
/** Canción guardada con esa clave, o null. */
export const picked = key => { const s = ls.get(key, null); return /^[\w-]{11}$/.test(s?.id || '') ? s : null; };
/** on(): si se ha elegido YouTube. more(canción, avisar): botón extra junto a la elegida. */
export function songFinder(x, { key, on, id, note, more }) {
  const { el } = x, box = el('div', { className: 'drf', hidden: !on() }), input = el('input', { type: 'search', id, autocomplete: 'off', enterKeyHint: 'search', placeholder: 'Canción o artista, o pega un enlace' }), go = el('button', { type: 'button', className: 'btn small', textContent: 'Buscar' }), msg = el('p', { className: 'note' }), list = el('div', { className: 'vids' }), now = el('div', { className: 'row' }), lab = el('label', { textContent: 'Busca una canción en YouTube' }); lab.htmlFor = id; msg.setAttribute('role', 'status');
  const cur = () => { const s = picked(key); now.replaceChildren(); if (!s) return; const b = more?.(s, m => { cur(); msg.textContent = m; }); now.append(el('b', { textContent: `Elegida: ${s.title}${s.from ? `, desde ${mmss(s.from)}` : ''}` }), ...(b ? [b] : [])); }, set = s => { ls.set(key, s); list.replaceChildren(); msg.textContent = ''; input.value = ''; x.$('whoMsg').textContent = ''; cur(); };
  async function find() {
    const q = input.value.trim(), v = parseLink(q); if (!q) { msg.textContent = 'Escribe qué canción buscas o pega un enlace.'; return; } if (v) return set({ ...v, title: 'tu enlace' }); if (!yts.hasKey()) { msg.textContent = 'Para buscar falta la clave de YouTube, en Ajustes. También puedes pegar un enlace.'; return; } msg.textContent = 'Buscando…';
    try { const vs = await yts.search(q); msg.textContent = vs.length ? 'Elige un vídeo:' : 'No hay resultados. Prueba con otras palabras.'; list.replaceChildren(...vs.map(o => { const b = el('button', { type: 'button', className: 'vid' }, el('img', { src: o.img, alt: '', loading: 'lazy' }), el('span', { className: 'len', textContent: o.time, hidden: !o.time }), el('b', { textContent: o.title }), el('small', { textContent: o.by })); b.onclick = () => set({ id: o.id, from: 0, title: o.title.slice(0, 60) }); return b; })); } catch (e) { msg.textContent = e.message; }
  }
  go.onclick = find; input.onkeydown = e => { if (e.key === 'Enter') { e.preventDefault(); find(); } }; cur(); box.append(lab, el('div', { className: 'find' }, input, go), msg, now, list, el('p', { className: 'note', textContent: note })); box.sync = () => { box.hidden = !on(); }; return box;
}

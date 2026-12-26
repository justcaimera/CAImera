// Premios que se abren al reunir estrellas en los bailes incluidos y en el resto de juegos.
import { ls } from './store.js';
export const PRIZES = [
  { need: 3, kind: 'extra', id: 'corona', name: 'Corona' }, { need: 6, kind: 'extra', id: 'orejas', name: 'Orejas de gato' }, { need: 9, kind: 'bg', id: 'neon', name: 'Neón' },
  { need: 12, kind: 'hair', id: 'trenzas', name: 'Trenzas' }, { need: 16, kind: 'extra', id: 'alas', name: 'Alas' }, { need: 20, kind: 'top', id: 'lentejuelas', name: 'Lentejuelas' },
  { need: 25, kind: 'bg', id: 'dulces', name: 'Dulces' }, { need: 30, kind: 'extra', id: 'antifaz', name: 'Antifaz' }, { need: 35, kind: 'hair', id: 'fuego', name: 'Pelo de fuego' },
];
export const KIND = { extra: 'Complemento', bg: 'Fondo', hair: 'Peinado', top: 'Ropa' };
const STAR = [.2, .38, .56, .72, .86];
export const STARS = STAR.length, starsOf = s => STAR.filter(x => s / 10000 >= x).length;
export const total = () => Object.values(ls.get('stars', {})).reduce((a, b) => a + b, 0);
export const locked = (kind, id) => { const p = PRIZES.find(q => q.kind === kind && q.id === id); return p && total() < p.need ? p.need : 0; };
/** Apunta las estrellas de una actividad y devuelve los premios que se acaban de abrir. */
export function earn(id, n) { const s = ls.get('stars', {}), was = total(); if (n > (s[id] || 0)) { s[id] = n; ls.set('stars', s); } const now = total(); return PRIZES.filter(p => p.need > was && p.need <= now); }

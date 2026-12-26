// Buscador de vídeos de YouTube con su API oficial (100 búsquedas gratis al día por clave).
import { YOUTUBE_KEY } from './config.js';
import { ls } from './store.js';
const API = 'https://www.googleapis.com/youtube/v3/', seen = new Map();
export const ownKey = () => ls.get('ytkey', '') || '', setKey = k => ls.set('ytkey', k.trim()), hasKey = () => !!(ownKey() || YOUTUBE_KEY);
const plain = s => new DOMParser().parseFromString(s, 'text/html').documentElement.textContent;
const REASON = { quotaExceeded: 'Se han acabado las búsquedas gratis de hoy. Mañana habrá más; mientras, pega el enlace del vídeo.', rateLimitExceeded: 'Demasiadas búsquedas seguidas. Espera un momento.', API_KEY_INVALID: 'La clave de YouTube no es válida. Revísala en Ajustes.', API_KEY_HTTP_REFERRER_BLOCKED: 'Esa clave de YouTube no admite esta web. Añádela en Google Cloud, en las restricciones de la clave.', SERVICE_DISABLED: 'Falta activar «YouTube Data API v3» en Google Cloud para esa clave.', API_KEY_SERVICE_BLOCKED: 'Esa clave no admite «YouTube Data API v3». Cámbialo en Google Cloud, en las restricciones de la clave.' };
async function call(path, q) {
  let r, j; try { r = await fetch(API + path + '?' + new URLSearchParams({ ...q, key: ownKey() || YOUTUBE_KEY }), { referrerPolicy: 'strict-origin-when-cross-origin' }); j = await r.json(); } catch { throw new Error('No se puede conectar con YouTube desde aquí. Revisa la conexión y usa la web del juego, no el enlace de Claude.'); }
  if (r.ok) return j; const e = j.error || {}, why = [...(e.details || []), ...(e.errors || [])].map(d => REASON[d.reason]).find(Boolean); throw new Error(why || (r.status === 429 ? REASON.quotaExceeded : 'YouTube no ha podido hacer la búsqueda. Prueba otra vez o pega el enlace.'));
}
const clock = iso => { const m = /^P(?:\d+D)?T?(?:(\d+)H)?(?:(\d+)M)?(?:(\d+)S)?/.exec(iso || ''); if (!m) return ''; const [h, i, s] = [1, 2, 3].map(k => +m[k] || 0); return (h ? h + ':' + String(i).padStart(2, '0') : i) + ':' + String(s).padStart(2, '0'); };
/** Vídeos que se pueden reproducir fuera de YouTube: [{ id, title, by, img, time }]. */
export async function search(text) {
  const k = text.trim().toLowerCase(); if (seen.has(k)) return seen.get(k);
  const j = await call('search', { part: 'snippet', type: 'video', videoEmbeddable: 'true', videoSyndicated: 'true', safeSearch: 'strict', maxResults: 12, q: k });
  const out = (j.items || []).filter(i => /^[\w-]{11}$/.test(i.id?.videoId || '')).map(i => ({ id: i.id.videoId, title: plain(i.snippet.title), by: plain(i.snippet.channelTitle), img: `https://i.ytimg.com/vi/${i.id.videoId}/mqdefault.jpg`, time: '' }));
  if (out.length) try { const d = await call('videos', { part: 'contentDetails', id: out.map(v => v.id).join() }); for (const i of d.items || []) { const v = out.find(v => v.id === i.id); if (v) v.time = clock(i.contentDetails?.duration); } } catch { /* sin duración también sirve */ }
  seen.set(k, out); return out;
}

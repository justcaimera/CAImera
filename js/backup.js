// Copia de seguridad en un archivo: personajes, bailes, récords y ajustes. Nunca hay imágenes que guardar.
import { clean } from './challenge.js';
import { GEST } from './refine.js';
import { ls, saveChoreo, allChoreos } from './store.js';
const KEYS = ['chars', 'players', 'levels', 'bests', 'demoBest', 'stars', 'cfg', 'bg', 'rule', 'retos', 'profile', 'daily', 'cups', 'guided'];
const b64 = blob => new Promise((ok, no) => { const r = new FileReader(); r.onload = () => ok(r.result.slice(r.result.indexOf(',') + 1)); r.onerror = no; r.readAsDataURL(blob); });
const un64 = s => Uint8Array.from(atob(s), c => c.charCodeAt(0));
const f32 = async a => b64(new Blob([a])), take = async k => ({ n: k.n, ...(k.soft === undefined ? {} : { soft: k.soft }), legs: k.legs, moves: k.moves, P: await f32(k.P), X: await f32(k.X), Y: await f32(k.Y), ...(k.G ? { G: await f32(k.G) } : {}), ...(k.H ? { H: await f32(k.H) } : {}) });
/** Un solo baile para enviarlo: movimientos y, si la hay, la referencia a la canción. Las canciones propias no se incluyen. */
export async function exportDance(c) {
  const a = c.audio.kind === 'blob' ? { kind: 'none' } : c.audio;
  return new Blob([JSON.stringify({ app: 'Just cAImera', v: 1, kind: 'baile', data: {}, choreos: [{ id: c.id, name: c.name, created: c.created, duration: c.duration, audioStart: a.kind === 'none' ? 0 : c.audioStart, theme: c.theme, best: 0, audio: a, ...await take(c), parts: await Promise.all((c.parts || []).map(take)) }] })], { type: 'application/json' });
}
export async function exportFile() {
  const out = ['{"app":"Just cAImera","v":1,"data":' + JSON.stringify(Object.fromEntries(KEYS.map(k => [k, ls.get(k, null)]))) + ',"choreos":['], all = await allChoreos();
  for (let i = 0; i < all.length; i++) {
    const c = all[i], a = c.audio, audio = a.kind === 'blob' ? { kind: 'blob', type: a.blob.type, data: await b64(a.blob) } : a;
    out.push((i ? ',' : '') + JSON.stringify({ id: c.id, name: c.name, created: c.created, duration: c.duration, audioStart: c.audioStart, theme: c.theme, best: c.best, audio, ...await take(c), parts: await Promise.all((c.parts || []).map(take)) }));
  }
  out.push(']}'); return new Blob(out, { type: 'application/json' });
}
const num = (v, d = 0) => Number.isFinite(+v) ? +v : d;
function untake(k) {
  const g = s => { const u = un64(s); return new Float32Array(u.buffer, 0, u.length >> 2); }, r = { n: num(k.n), ...(k.soft === undefined ? {} : { soft: num(k.soft) }), legs: !!k.legs, P: g(k.P), X: g(k.X), Y: g(k.Y), moves: k.moves.map(m => ({ t: num(m.t), gold: !!m.gold })) };
  if (k.G) { r.G = g(k.G); if (r.G.length !== r.n || !r.G.every(v => v > .2 && v < 5)) throw new Error('dañado'); }
  if (k.H) { r.H = g(k.H); if (r.H.length !== r.n * GEST || !r.H.every(v => v >= -1 && v <= 1.5)) throw new Error('dañado'); } // manos y cara: solo números
  if (r.n < 2 || r.P.length !== r.n * 63 || r.X.length !== r.n || r.Y.length !== r.n || !r.P.every(Number.isFinite)) throw new Error('dañado'); return r;
}
/** Añade lo que trae el archivo a lo que ya hay. Devuelve { choreos, chars }; falla si el archivo no vale, sin cambiar nada. */
export async function importFile(file) {
  const j = JSON.parse(await file.text()); if (j.app !== 'Just cAImera' || !j.data || !Array.isArray(j.choreos)) throw new Error('formato');
  const list = j.choreos.map(c => {
    const a = c.audio || {}, audio = a.kind === 'blob' ? { kind: 'blob', blob: new Blob([un64(a.data)], { type: /^audio\/[\w.+-]+$/.test(a.type) ? a.type : 'audio/wav' }) } : a.kind === 'track' ? { kind: 'track', id: String(a.id) } : a.kind === 'yt' && /^[\w-]{11}$/.test(a.id) ? { kind: 'yt', id: a.id, from: num(a.from) } : { kind: 'none' };
    return { ...untake(c), id: String(c.id), name: String(c.name).slice(0, 32), created: num(c.created, Date.now()), duration: num(c.duration, 1), audioStart: num(c.audioStart), theme: String(c.theme), best: num(c.best), audio, parts: (c.parts || []).slice(0, 3).map(untake) };
  });
  if (j.kind === 'baile') { const ids = new Set((await allChoreos()).map(c => c.id)); for (const c of list) if (ids.has(c.id)) c.id = 'c' + Date.now(); } // no pisa el propio, que puede tener su canción
  for (const c of list) await saveChoreo(c);
  const d = j.data, mine = ls.get('chars', []), have = new Set(mine.filter(c => !c.preset).map(c => c.id)), extra = (Array.isArray(d.chars) ? d.chars : []).filter(c => c && c.id && !c.preset && !have.has(c.id));
  ls.set('chars', mine.length ? [...extra, ...mine] : d.chars || []);
  const top = (k, f) => { const a = ls.get(k, {}), b = d[k] || {}; for (const q in b) a[q] = f(a[q], b[q]); ls.set(k, a); };
  { const a = ls.get('bests', {}), b = d.bests || {}; for (const k in b) { a[k] ||= {}; for (const q in b[k]) { const v = num(b[k][q]), w = a[k][q]; a[k][q] = !w ? v : k === 'race' ? Math.min(w, v) : Math.max(w, v); } } ls.set('bests', a); } top('stars', (a = 0, b) => Math.max(a, num(b))); ls.set('demoBest', Math.max(ls.get('demoBest', 0), num(d.demoBest)));
  { const rs = ls.get('retos', []), ids = new Set(rs.map(r => r.id)), more = (Array.isArray(d.retos) ? d.retos : []).map(clean).filter(r => r && !ids.has(r.id)); if (more.length) ls.set('retos', [...rs, ...more]); }
  { const a = ls.get('profile', {}), b = d.profile || {}; for (const k in b) { const q = b[k]; if (!q || !Array.isArray(q.days) || typeof q.by !== 'object' || num(q.secs) <= num(a[k]?.secs)) continue; a[k] = { secs: num(q.secs), plays: num(q.plays), days: q.days.filter(v => /^\d{4}-\d\d-\d\d$/.test(v)).slice(-60), by: Object.fromEntries(Object.entries(q.by || {}).map(([g, v]) => [g, { n: num(v?.n), s: num(v?.s), name: String(v?.name).slice(0, 32) }])) }; } ls.set('profile', a); } top('cups', (a = 0, b) => Math.max(a, num(b)));
  { const a = ls.get('daily', {}), b = d.daily; if (b && /^\d{4}-\d\d-\d\d$/.test(b.last)) ls.set('daily', { ...(b.last > (a.last || '') ? { last: b.last, n: num(b.n) } : a), best: Math.max(num(a.best), num(b.best)) }); }
  for (const k of ['cfg', 'bg', 'levels', 'guided']) if (d[k] && ls.get(k, null) === null) ls.set(k, d[k]);
  return { names: list.map(c => c.name), choreos: list.length, chars: extra.length };
}

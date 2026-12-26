// Guardado en este navegador: personaje en localStorage, coreografías en IndexedDB.
export const ls = {
  get(k, d) { try { return JSON.parse(localStorage.getItem('muevete.' + k)) ?? d; } catch { return d; } },
  set(k, v) { try { localStorage.setItem('muevete.' + k, JSON.stringify(v)); } catch { /* sin almacenamiento */ } },
};
let dbp; const mem = new Map();
const open = () => dbp ||= new Promise((ok, no) => {
  const r = indexedDB.open('muevete', 1); r.onupgradeneeded = () => r.result.createObjectStore('choreos', { keyPath: 'id' });
  r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error);
});
const run = async (mode, fn) => { const d = await open(); return new Promise((ok, no) => { const tx = d.transaction('choreos', mode), r = fn(tx.objectStore('choreos')); tx.oncomplete = () => ok(r.result); tx.onerror = tx.onabort = () => no(tx.error); }); };
/** Devuelve false si solo pudo quedar en memoria. */
export async function saveChoreo(c) { mem.set(c.id, c); try { await run('readwrite', s => s.put(c)); return true; } catch { return false; } }
export async function deleteChoreo(id) { mem.delete(id); try { await run('readwrite', s => s.delete(id)); } catch { /* solo memoria */ } }
export async function allChoreos() { let a = []; try { a = await run('readonly', s => s.getAll()); } catch { /* solo memoria */ } for (const c of mem.values()) if (!a.some(x => x.id === c.id)) a.push(c); return a.sort((x, y) => y.created - x.created); }

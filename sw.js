// Permite instalar el juego y abrirlo sin conexión. La página se pide siempre primero a la red, para no quedarse en una versión vieja.
const C = 'caimera-1', here = new URL('./', self.location).href, FONTS = /^https:\/\/fonts\.(googleapis|gstatic)\.com\//;
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', e => e.waitUntil((async () => { for (const k of await caches.keys()) if (k.startsWith('caimera-') && k !== C) await caches.delete(k); await self.clients.claim(); })()));
const keep = async (key, r) => { if (r.ok && r.status === 200) { try { await (await caches.open(C)).put(key, r.clone()); } catch { /* sin espacio */ } } return r; };
self.addEventListener('fetch', e => {
  const q = e.request, u = q.url; if (q.method !== 'GET' || q.headers.has('range') || !(u.startsWith(here) || FONTS.test(u)) || /\.(mp4|webm)(\?|$)/.test(u)) return;
  if (q.mode === 'navigate') { e.respondWith((async () => { try { return await keep(here, await fetch(q)); } catch (err) { const c = await caches.match(here); if (c) return c; throw err; } })()); return; }
  e.respondWith((async () => {
    const hit = q.cache === 'reload' || q.cache === 'no-store' ? null : await caches.match(q); const net = () => fetch(q).then(r => keep(q, r));
    if (!hit) return net(); if (!/[?&]v=/.test(u) && !u.includes('/vendor/') && !u.includes('/models/') && !u.includes('/places/')) e.waitUntil(net().catch(() => {})); return hit; // lo que no lleva versión se renueva por detrás
  })());
});
// la página dice qué versión usa y se borran los archivos de las anteriores
self.addEventListener('message', e => { if (e.data?.version) e.waitUntil((async () => { const c = await caches.open(C); for (const r of await c.keys()) { const v = new URL(r.url).searchParams.get('v'); if (v && r.url.startsWith(here) && v !== e.data.version) await c.delete(r); } })()); });

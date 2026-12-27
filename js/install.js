// Instalar el juego y descargarlo entero para usarlo sin conexión.
import { WHERE } from './venues.js';
import { PEOPLE } from './rig.js';
let ask = null, onChange = () => {}; addEventListener('beforeinstallprompt', e => { e.preventDefault(); ask = e; onChange(); }); addEventListener('appinstalled', () => { ask = null; onChange(); });
const root = new URL('../', import.meta.url).href;
export const canOffline = () => 'serviceWorker' in navigator && (location.protocol === 'https:' || location.hostname === 'localhost') && !/claude/.test(location.hostname);
export const installed = () => matchMedia('(display-mode: standalone)').matches || navigator.standalone === true, canInstall = () => !!ask, watch = f => { onChange = f; };
export async function install() { if (!ask) return false; const a = ask; ask = null; a.prompt(); const r = await a.userChoice; onChange(); return r.outcome === 'accepted'; }
export async function start(version) { if (!canOffline()) return; try { await navigator.serviceWorker.register(root + 'sw.js'); const r = await navigator.serviceWorker.ready; r.active?.postMessage({ version }); } catch { /* el juego funciona igual */ } }
/** Descarga todo lo que falta. onP(0..1). */
export async function fetchAll(onP) {
  await navigator.serviceWorker.ready; if (!navigator.serviceWorker.controller) await new Promise(ok => { navigator.serviceWorker.addEventListener('controllerchange', ok, { once: true }); setTimeout(ok, 4000); });
  const map = JSON.parse(document.querySelector('script[type=importmap]').textContent).imports, css = document.querySelector('link[href*="css/style.css"]').getAttribute('href');
  const V = ['three.core.js', 'three.module.js', 'mediapipe/vision_bundle.mjs', 'mediapipe/vision_wasm_internal.js', 'mediapipe/vision_wasm_internal.wasm', 'mediapipe/pose_landmarker_full.task'].map(f => 'vendor/' + f);
  const I = ['logo.svg', 'icon.svg', 'icon.png', 'wall1.webp', 'wall2.webp', 'wall3.webp', ...'monstruo orquesta caras nevada pintacaras bomba sombras escondite cielo globos pompas luciernagas estatuas posturas aventura baile basket bateria beisbol bolos boxeo carrera esqui estirar fiesta fruta jefe funcional golf muros portero reto simon tenis vuela'.split(' ').map(k => `t-${k}.webp`)].map(f => 'img/' + f);
  const v = css.slice(css.indexOf('?')), list = ['./', css, ...['sesenta.bin', 'charleston.bin', 'india.bin', 'festival.bin', 'rusa.bin', 'pasos.json'].map(k => `moves/${k}${v}`), ...Object.values(map), ...V, ...I]; for (const k of 'noche avenida atardecer selva nieve salon plaza'.split(' ')) list.push(`img/l-${k}.webp`); const M = []; for (const id in PEOPLE) { const f = `models/${id}/`; M.push(f + 'body.bin', f + 'face.webp', ...(PEOPLE[id].files || ['body.webp', 'body_n.webp', 'head.webp', 'head_n.webp', 'opacity.webp']).map(q => f + q)); }
  const P = [...[...new Set([...'noche avenida atardecer selva nieve salon plaza'.split(' '), ...Object.values(WHERE).flatMap(w => typeof w === 'string' ? [w] : Object.values(w))])].flatMap(k => [`${k}-s.webp`, `${k}.webp`, `${k}.luz`]), ...[0, 1, 2, 3].map(i => `casa${i}.webp`), ...'abeto0 abeto0n abeto1 abeto1n arbol0 arbol1'.split(' ').map(k => `${k}.webp`), ...'asfalto tablas chapa arcilla arena cesped goma laminado nevado parque-suelo pasto roca sendero tierra volcan'.split(' ').flatMap(k => [`${k}-d.webp`, `${k}-n.webp`])].map(f => 'places/' + f);
  let n = 0; const all = [...list.map(u => [u, true]), ...M.map(u => [u, false]), ...P.map(u => [u, false])], work = async () => { for (;;) { const q = all.shift(); if (!q) return; const r = await fetch(new URL(q[0], root)); if (!r.ok && q[1]) throw new Error(q[0]); await r.arrayBuffer(); onP(++n / (list.length + M.length + P.length)); } }; await Promise.all([work(), work(), work(), work()]);
}

// Lugares reales de los juegos: la foto en 360° de cada uno y piezas para vestirlo (suelos que corren, árboles, rocas, nubes, globos).
// Fotos, texturas y modelos de los árboles: Poly Haven (CC0), preparados con tools/places.py.
import * as T from '../vendor/three.module.js';
import { GFX, hot, surface } from './gfx.js';
import { kit, photo, base, mat, canvas } from './places.js';

const FLAT = [-Math.PI / 2, 0, 0], url = f => new URL(`../places/${f}`, import.meta.url).href;
let sd = 11; const rnd = () => { sd = sd * 16807 % 2147483647; return sd / 2147483647; }, R = (a, b) => a + rnd() * (b - a);
/** Lugar donde ocurre cada juego. */
export const WHERE = { piedras: 'risco', canones: 'cabo', laberinto: 'claustro', rodillos: 'pergola', sumo: 'japon', cuesta: 'campo', seta: 'playa', bollo: 'merendero', asalto: 'campo', tenis: 'estadio', beisbol: 'grada', portero: 'futbol', boxeo: 'ring', bolos: 'bar', basket: 'cancha', golf: 'golf', voley: 'playa', muros: 'claustro', race: 'parque', jefe: 'coliseo', lava: 'cueva', vuela: 'cabo', rapidos: 'risco', fugas: 'calderas', fruta: 'merendero', ninjas: 'japon', topos: 'pergola', cristales: 'torres', bateria: 'teatro', party: 'circo', simon: 'concierto', relevos: 'pabellon', estatuas: 'gala', posturas: 'fauna', escondite: 'campo', semaforo: 'parque', cuerda: 'coliseo', canicas: 'merendero', puente: 'circo', comba: 'torres', puertas: 'gala', funcional: 'gimnasio', estirar: 'yoga', esqui: { nieve: 'pista', mar: 'playa' }, aventura: { granja: 'campo', juguetes: 'cuarto', nieve: 'pista', dulces: 'atardecer' } };
export const whereOf = (id, op) => typeof WHERE[id] === 'object' ? WHERE[id][op] || Object.values(WHERE[id])[0] : WHERE[id];
/** Mundo de un juego dentro de una foto. `ph` son las opciones de la foto; el resto, luz y aspecto. */
export function venue(id, ph = {}, o = {}) { const k = kit(), p = photo(k, id, { cap: 1.6, ...(ph.floor === false && { shade: 0 }), ...ph }); return Object.assign(base(id, k, p, { sun: ['#fff1dc', 2.3, [-3.5, 7, 5]], amb: ['#ffffff', '#8a8070', 1.6], ...o }), { put: k.put, many: k.many }); }
export { mat, canvas };
/** Mueve una textura de suelo: `v` en repeticiones. */
export const slide = (m, v) => { for (const k of ['map', 'normalMap']) if (m[k]) m[k].offset.y = v % 1; };
/** Suelo real de `w` × `len`, con una repetición cada `tile` unidades. Devuelve { m, q, move(d) }. */
export function ground(put, f, w, len, { x = 0, y = 0, z = 0, tile = 3, ...o } = {}) { const m = mat(f, [w / tile, len / tile], { roughness: .92, ...o }, true), q = put(new T.PlaneGeometry(w, len), m, x, y, z, { cast: false, rot: FLAT }); return { m, q, move: d => slide(m, d / tile) }; }

const SHAPE = { abeto0: .565, abeto1: .548, abeto0n: .565, abeto1n: .548, arbol0: .64, arbol1: 1.233 };
/** Árboles: fotos recortadas de modelos reales, siempre de cara. grow(grupo, tipo, alto, x, z). */
export function forest(put, tint = '#ffffff') {
  const M = {}, G = {}; return (to, f, h, x = 0, z = 0) => { if (!M[f]) { const m = M[f] = new T.MeshBasicMaterial({ alphaTest: .42, side: T.DoubleSide, color: tint, visible: false }); new T.TextureLoader().loadAsync(url(f + '.webp')).then(t => { t.colorSpace = T.SRGBColorSpace; t.anisotropy = 4; m.map = t; m.visible = true; m.needsUpdate = true; }).catch(() => {}); G[f] = new T.PlaneGeometry(SHAPE[f], 1).translate(0, .49, 0); } return put(G[f], M[f], x, 0, z, { sc: [h * (rnd() < .5 ? -1 : 1), h, 1], to, recv: false }); };
}
/** Roca: esfera cortada por planos al azar, con textura de piedra. */
export function rockGeo(seed = 1, cuts = 13) {
  const q = new T.SphereGeometry(1, 36, 26), a = q.attributes.position, v = new T.Vector3(); let s = seed * 7919 + 13; const r = () => { s = s * 16807 % 2147483647; return s / 2147483647; }, P = Array.from({ length: cuts }, () => [new T.Vector3(r() - .5, (r() - .5) * .9, r() - .5).normalize(), .58 + r() * .3]);
  for (let i = 0; i < a.count; i++) { v.fromBufferAttribute(a, i); for (const [n, d] of P) { const e = v.dot(n) - d; if (e > 0) v.addScaledVector(n, -e * .94); } v.multiplyScalar(1 + .035 * Math.sin(v.x * 9 + seed) * Math.sin(v.y * 11) * Math.sin(v.z * 8 + 2)); a.setXYZ(i, v.x, v.y, v.z); } q.computeVertexNormals(); return q;
}
export const stone = (o = {}) => mat('roca', [2, 1.4], { roughness: .95, ...o }, true);
/** Nube: mancha blanda que mira a la cámara. */
export function cloudMat(dark = false) {
  const t = canvas(256, 160, (g, w, h) => { for (let i = 0; i < 46; i++) { const a = R(-1, 1), x = w / 2 + a * 86, y = h * .62 - Math.sqrt(1 - a * a) * R(0, 52), r = R(16, 40) * (1 - Math.abs(a) * .35), q = g.createRadialGradient(x, y - r * .2, 0, x, y, r), c = dark ? '66,64,84' : i < 22 ? '205,214,232' : '255,253,248'; q.addColorStop(0, `rgba(${c},.55)`); q.addColorStop(1, `rgba(${c},0)`); g.fillStyle = q; g.fillRect(0, 0, w, h); } });
  return new T.MeshBasicMaterial({ map: t, transparent: true, depthWrite: false, fog: false });
}
/** Globo aerostático de gajos. */
export function balloon(put, to, a, b) {
  const t = canvas(512, 64, (g, w, h) => { for (let i = 0; i < 16; i++) { g.fillStyle = i % 2 ? a : b; g.fillRect(i * w / 16, 0, w / 16 + 1, h); g.fillStyle = 'rgba(0,0,0,.22)'; g.fillRect(i * w / 16, 0, 2, h); } }), pts = [[.02, 0], [.3, .28], [.72, .85], [.95, 1.45], [.96, 1.85], [.78, 2.3], [.42, 2.58], [0, 2.66]].map(q => new T.Vector2(...q)), wick = surface({ color: '#7a4f2c', roughness: .9, fx: { weave: 2 } }), rope = surface({ color: '#3a2a20' });
  put(new T.LatheGeometry(new T.SplineCurve(pts).getPoints(26), 32), surface({ map: t, side: T.DoubleSide, roughness: .55, bumpScale: 0, fx: { sss: .5 } }), 0, 0, 0, { to, cast: false }); put(new T.BoxGeometry(.32, .26, .32), wick, 0, -.55, 0, { to, cast: false }); for (const x of [-1, 1]) for (const z of [-1, 1]) put(new T.CylinderGeometry(.008, .008, .5, 4), rope, x * .13, -.2, z * .13, { to, cast: false });
}
/** Líneas o dibujos pintados sobre un suelo real. */
export const paint = (w, h, draw) => new T.MeshStandardMaterial({ map: canvas(w, h, draw), transparent: true, roughness: .9, polygonOffset: true, polygonOffsetFactor: -2 });
export const glow = (c, k = 2) => new T.MeshBasicMaterial({ color: hot(c, GFX.real ? k : 1) });

// Personajes de estilo Animación: proporciones humanas, cabeza modelada, ojos con párpados, manos con dedos y pelo con volumen.
import * as T from '../vendor/three.module.js';
import { GFX, fx } from './gfx.js';
import { hang } from './sway.js';
const V = (x, y, z) => new T.Vector3(x, y, z), sm = (a, b, x) => { x = Math.min(1, Math.max(0, (x - a) / (b - a))); return x * x * (3 - 2 * x); }, ga = (x, s) => Math.exp(-x * x / (2 * s * s)), mix = (a, b, u) => a + (b - a) * u;
const shade = (c, k, tint = 0) => { const q = new T.Color(c); q.multiplyScalar(k); q.r += tint; return '#' + q.getHexString(); };

/** Superficie de la cabeza en una dirección unitaria: cráneo, pómulos, mandíbula, cuencas y nariz. */
const skull = kid => (x, y, z) => {
  const f = Math.max(0, z), low = sm(.1, -1, y); let X = .113, Yy = y > 0 ? .128 : kid ? .118 : .13, Z = z > 0 ? .112 : .122;
  X *= 1 - low * (kid ? .17 : .23) + .05 * ga(y + .28, .22) * f; Z *= 1 - low * (z < 0 ? .34 : .06); let r = 1;
  for (const s of [-1, 1]) r -= .085 * ga(x - s * .4, .17) * ga(y - .08, .15) * f; r += .035 * ga(y - .3, .12) * f * ga(x, .5);
  r += (kid ? .1 : .14) * ga(x, .078) * ga(y + .13, .085) * f + (kid ? .02 : .055) * ga(x, .06) * ga(y - .06, .13) * f; r += .05 * ga(x, .2) * ga(y + .8, .16) * f; r += .03 * ga(x, .2) * ga(y + .44, .09) * f;
  return [x * X * r, y * Yy * r, z * Z * r];
};
const dirOf = (x, y) => { const z = Math.sqrt(Math.max(.02, 1 - x * x - y * y)), l = Math.hypot(x, y, z); return [x / l, y / l, z / l]; };
function mold(fn, w = 48, h = 36) { const g = new T.SphereGeometry(1, w, h), p = g.attributes.position; for (let i = 0; i < p.count; i++) p.setXYZ(i, ...fn(p.getX(i), p.getY(i), p.getZ(i))); weld(g, w, h); return g; }
/** Normales continuas en la costura y en los polos de una esfera deformada. */
function weld(g, w, h) { g.computeVertexNormals(); const n = g.attributes.normal; for (let j = 0; j <= h; j++) { const a = j * (w + 1), b = a + w, v = V(n.getX(a) + n.getX(b), n.getY(a) + n.getY(b), n.getZ(a) + n.getZ(b)).normalize(); n.setXYZ(a, v.x, v.y, v.z); n.setXYZ(b, v.x, v.y, v.z); } }
/** Lo mismo en una forma de revolución de m puntos y n gajos. */
function seam(g, m, n) { const q = g.attributes.normal; for (let j = 0; j < m; j++) { const b = n * m + j, v = V(q.getX(j) + q.getX(b), q.getY(j) + q.getY(b), q.getZ(j) + q.getZ(b)).normalize(); q.setXYZ(j, v.x, v.y, v.z); q.setXYZ(b, v.x, v.y, v.z); } }
/** Pieza pegada a la cara: at(s, t) da el punto de la cara, con s y t entre 0 y 1. */
function patch(face, at, lift, ns = 18, nt = 5) { const pos = [], ix = []; for (let j = 0; j <= nt; j++) for (let i = 0; i <= ns; i++) { const s = i / ns, t = j / nt, q = face(...dirOf(...at(s, t))), k = 1 + (typeof lift === 'function' ? lift(s, t) : lift); pos.push(q[0] * k, q[1] * k, q[2] * k); } for (let j = 0; j < nt; j++) for (let i = 0; i < ns; i++) { const a = j * (ns + 1) + i, b = a + ns + 1; ix.push(a, b, a + 1, b, b + 1, a + 1); } const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(new Float32Array(pos.length / 3 * 2), 2)); g.setIndex(ix); g.computeVertexNormals(); return g; }
/** Mechón: tubo que sigue unos puntos y se afina; flat lo aplasta. */
function lock(pts, r0, r1, bulge = .5, flat = 1, seg = 16) {
  const c = new T.CatmullRomCurve3(pts.map(p => V(...p))), R = 10, g = new T.TubeGeometry(c, seg, 1, R, false), p = g.attributes.position;
  for (let i = 0; i <= seg; i++) { const u = i / seg, o = c.getPointAt(u), r = (mix(r0, r1, u) + Math.sin(Math.PI * u) * bulge * r0) * Math.sqrt(Math.max(0, Math.min(1, u * 14 + .02, (1 - u) * 9))); for (let j = 0; j <= R; j++) { const k = i * (R + 1) + j, gr = 1 + .06 * Math.cos(j / R * Math.PI * 2 * 5); p.setXYZ(k, o.x + (p.getX(k) - o.x) * r * gr, o.y + (p.getY(k) - o.y) * r * gr, o.z + (p.getZ(k) - o.z) * r * gr * flat); } } g.computeVertexNormals(); return g;
}
const eyes = new Map();
function eyeTex(col) {
  if (eyes.has(col)) return eyes.get(col); const c = document.createElement('canvas'); c.width = 512; c.height = 256; const g = c.getContext('2d'), x = 128, y = 128; g.fillStyle = '#fbf7f4'; g.fillRect(0, 0, 512, 256);
  const disc = (r, f, a = x, b = y) => { g.fillStyle = f; g.beginPath(); g.arc(a, b, r, 0, 7); g.fill(); }; disc(45, shade(col, .3)); const q = g.createRadialGradient(x, y + 12, 6, x, y, 42); q.addColorStop(0, shade(col, 1.7)); q.addColorStop(.6, col); q.addColorStop(1, shade(col, .55)); disc(41, q); g.strokeStyle = '#ffffff30'; g.lineWidth = 1.5; for (let i = 0; i < 30; i++) { const a = i * .2094; g.beginPath(); g.moveTo(x + Math.cos(a) * 21, y + Math.sin(a) * 21); g.lineTo(x + Math.cos(a) * 37, y + Math.sin(a) * 37); g.stroke(); } disc(20, '#0d0709'); disc(10, '#ffffff', x + 15, y - 17); disc(4.5, '#ffffffc0', x - 14, y + 15);
  const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 4; eyes.set(col, t); return t;
}

export function animDims(c) { const kid = c.kid, h = (.93 + c.height * .16) * (kid ? .68 : 1), w = kid ? .74 : 1; return { torso: .47 * h, shoulder: (.142 + c.shoulders * .05 + c.build * .014) * w, hip: (.074 + c.hips * .028 + c.build * .008) * w, upArm: .275 * h, foreArm: .245 * h, hand: .06 * (kid ? .8 : 1), thigh: .435 * h, shin: .425 * h, foot: kid ? .11 : .145, ankle: kid ? .052 : .066, neck: kid ? .05 : .078, head: kid ? .125 : .118 }; }

export function buildAnim(A, c, { mesh, mat, extras }) {
  const kid = c.kid, d = A.d = animDims(c), F = (.8 + c.build * .5) * (kid ? .8 : 1), S = A.parts = {}, FG = A.fingers = {}, { skin, topColor: tc, bottomColor: bc } = c;
  const lathe = (p, n = 24) => new T.LatheGeometry(p.map(q => new T.Vector2(...q)), n);
  // perfil: pares [fracción del largo, radio]; los extremos se cierran en redondo
  const limb = (L, pr) => { const a = pr[0], b = pr.at(-1), p = [], cv = new T.SplineCurve(pr.map(([u, r]) => new T.Vector2(r, u * L))); for (let i = 0; i < 5; i++) { const q = -Math.PI / 2 + i / 5 * Math.PI / 2; p.push([Math.max(1e-4, a[1] * Math.cos(q)), a[0] * L + a[1] * Math.sin(q)]); } for (const q of cv.getPoints(14)) p.push([q.x, q.y]); for (let i = 1; i <= 5; i++) { const q = i / 5 * Math.PI / 2; p.push([Math.max(1e-4, b[1] * Math.cos(q)), b[0] * L + b[1] * Math.sin(q)]); } return lathe(p); };
  const tube = (L, pr, dome = true) => { const top = []; if (dome) for (let i = 0; i < 5; i++) { const q = -Math.PI / 2 + i / 5 * Math.PI / 2; top.push([Math.max(1e-4, pr[0][1] * Math.cos(q)), pr[0][0] * L + pr[0][1] * .8 * Math.sin(q)]); } const p = new T.SplineCurve(pr.map(([u, r]) => new T.Vector2(r, u * L))).getPoints(12).map(q => [q.x, q.y]), e = p.at(-1); p.push([e[0] + .003, e[1] + .006], [e[0] - .008, e[1] + .006], [e[0] - .014, e[1] - .02]); return lathe([...top, ...p]); }; // tela con dobladillo
  const seg = (n, a, b, geo, col, o) => { S[n] = { a, b, m: mesh(geo, col), ...o }; return S[n].m; }, long = c.top === 'sudadera', sleeve = c.top === 'camiseta' || c.top === 'lentejuelas', r = v => v * F;
  for (const s of ['L', 'R']) {
    const k = s === 'L' ? -1 : 1; mat.k = 'soft';
    seg('ua' + s, 'sh' + s, 'el' + s, limb(d.upArm, [[0, r(.049)], [.35, r(.046)], [.75, r(.038)], [1, r(.035)]]), long ? tc : skin); seg('fa' + s, 'el' + s, 'wr' + s, limb(d.foreArm, [[0, r(.036)], [.25, r(.041)], [.65, r(.031)], [1, r(.024)]]), skin);
    if (long) { seg('ul' + s, 'sh' + s, 'el' + s, limb(d.upArm, [[0, r(.058)], [.5, r(.054)], [1, r(.049)]]), tc); seg('fs' + s, 'el' + s, 'wr' + s, limb(d.foreArm, [[0, r(.049)], [.5, r(.052)], [.8, r(.044)]]), tc); seg('cu' + s, 'el' + s, 'wr' + s, tube(d.foreArm, [[.8, r(.042)], [.96, r(.036)]]), shade(tc, .82)); }
    if (sleeve) seg('us' + s, 'sh' + s, 'el' + s, tube(d.upArm, [[.02, r(.057)], [.25, r(.058)], [.52, r(.06)]]), tc);
    // mano: palma, cuatro dedos algo curvados y pulgar
    const H = new T.Group(), z = kid ? .8 : 1; H.scale.setScalar(z * (.94 + c.build * .12)); const palm = mesh(mold((x, y, q) => [x * (.031 + .006 * y), .036 + y * .043, q * .0155 + (q > 0 ? .002 : 0)], 16, 12), skin, H), fing = (x, L, rot, y = .072) => { const f = mesh(lock([[0, 0, 0], [rot * L * .18, L * .5, .002], [rot * L * .22, L, .013]], .0098, .0078, .02, 1, 8), skin, H); f.position.set(x, y, 0); (A.fingers[s] ||= []).push(f); }; palm.renderOrder = 0;
    fing(-.0225, .047, -.7, .064); fing(-.008, .056, -.2); fing(.0075, .058, .2); fing(.0225, .052, .7, .068); const th = mesh(lock([[0, 0, 0], [.014, .02, .004], [.017, .046, .01]], .0125, .0088, .05, 1, 8), skin, H); th.position.set(.024, .016, .002); A.fingers[s].push(th); A.root.add(H); S['ha' + s] = { a: 'wr' + s, b: 'ha' + s, m: H, o: 'hand' };
    const pant = c.bottom === 'pantalon', leg = pant ? bc : skin; seg('th' + s, 'hip' + s, 'kn' + s, limb(d.thigh, [[0, r(.086)], [.3, r(.08)], [.8, r(.056)], [1, r(.051)]]), leg); seg('sn' + s, 'kn' + s, 'an' + s, limb(d.shin, [[0, r(.05)], [.28, r(.054)], [.7, r(.036)], [1, r(.03)]]), skin);
    if (pant) seg('sp' + s, 'kn' + s, 'an' + s, tube(d.shin, [[0, r(.0515)], [.28, r(.058)], [.65, r(.05)], [.9, r(.051)]]), bc); if (c.bottom === 'corto') seg('ts' + s, 'hip' + s, 'kn' + s, tube(d.thigh, [[0, r(.089)], [.25, r(.089)], [.6, r(.081)]]), bc);
    // zapatilla con suela
    mat.k = 'rubber'; const Q = new T.Group(), fl = d.foot / .145; Q.scale.set(kid ? .85 : 1, fl, kid ? .85 : 1); mesh(mold((x, y, q) => { const u = (y + 1) / 2; return [x * (.043 + .008 * Math.sin(u * 3)), -.075 + u * .245, q > 0 ? q * mix(.062, .034, sm(.35, .75, u)) : q * .03]; }, 20, 18), c.shoes, Q); const sole = mesh(mold((x, y, q) => [x * .05, .048 + y * .128, -.034 + q * .017], 20, 14), shade(c.shoes, .62), Q); sole.position.z = -.002; const band = mesh(mold((x, y, q) => [x * .046, .045 + y * .03, .012 + q * .034], 14, 10), shade(c.shoes, .84), Q); band.position.z = .004; A.root.add(Q); S['ft' + s] = { a: 'an' + s, b: 'to' + s, m: Q, o: 'foot', k: 'kn' + s };
  }
  // torso en una sola forma: pecho, cintura y cadera
  mat.k = 'soft'; const L = d.torso, B = A.torso = new T.Group(); A.root.add(B); const wd = d.shoulder + .012, hp = d.hip + .081 * F, wst = Math.max(Math.min(wd, hp) * .84, (.082 + c.build * .06) * (kid ? .8 : 1)), body = (pr, zs, col, n = 30) => { const g = lathe(new T.SplineCurve(pr.map(([u, q]) => new T.Vector2(Math.max(1e-4, q), u * L))).getPoints(26).map(q => [Math.max(1e-4, q.x), q.y]), n), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const y = p.getY(i) / L, z = p.getZ(i); p.setZ(i, z * zs * (1 + (z > 0 ? .13 * ga(y - .68, .15) : .07 * ga(y - .75, .2)))); } g.computeVertexNormals(); seam(g, p.count / (n + 1), n); return mesh(g, col, B); };
  const nk = kid ? .8 : 1, depth = .66 + c.build * .14, loose = long ? 1.09 : 1.02, hem = c.top === 'tirantes' ? .1 : -.03, main = body([[hem - .01, hp * .93 * loose], [hem, hp * loose * 1.05], [.18, mix(hp, wst, .5) * loose * 1.03], [.4, wst * loose], [.66, wd * .9 * loose], [.84, wd * .97], [.95, wd * .95], [1.03, wd * .72], [1.09, wd * .42], [1.12, .045 * nk], [1.13, .03]], depth, tc);
  if (c.top === 'lentejuelas') { main.material = extras.sequins(tc); for (const s of ['L', 'R']) S['us' + s].m.material = main.material; }
  body([[-.2, hp * .3], [-.16, hp * .72], [-.05, hp * .95], [.08, hp * .98], [.2, hp * .88]], depth, bc);
  if (c.bottom === 'falda') { const g = lathe([[hp * .92, L * .16], [hp * 1.02, L * .05], [hp * 1.3, -L * .22], [hp * 1.62, -L * .5], [hp * 1.64, -L * .52], [hp * 1.58, -L * .51], [hp * .95, L * .02]], 48), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), z = p.getZ(i), q = 1 + .06 * Math.sin(Math.atan2(z, x) * 14) * sm(.05, -L * .5, p.getY(i)); p.setX(i, x * q); p.setZ(i, z * q * .88); } g.computeVertexNormals(); seam(g, p.count / 49, 48); hang(A, B, [0, L * .1, 0], [mesh(g, bc, B)], { len: .3, max: .26, k: 170, c: 13, back: false, hang: .7 }); }
  const ring = (y, R, q, col) => { const m = mesh(new T.TorusGeometry(R, q, 10, 28), col, B); m.position.set(0, L * y, 0); m.rotation.x = Math.PI / 2 - .12; m.scale.y = .9; return m; };
  if (long) { const h = mesh(mold((x, y, z) => [x * .1 * nk, y * .05 + z * -.012, z * .085 * nk]), shade(tc, .93), B); h.position.set(0, L * 1.07, -.052 * nk); ring(1.1, .062 * nk, .017 * nk, tc); for (const s of [-1, 1]) { const q = mesh(lock([[s * .03, L * 1.06, .07 * nk], [s * .034, L * .92, .1 * nk], [s * .032, L * .78, .112 * nk]], .0042, .0042, 0, 1, 8), '#ffffff', B); q.castShadow = false; } } else if (c.top !== 'tirantes') ring(1.105, .052 * nk, .0085, shade(tc, .82)); else { mat.k = 'soft'; const y = body([[.9, wd * .8], [.955, wd * .955], [1.03, wd * .73], [1.09, wd * .43], [1.12, .046 * nk], [1.135, .03]], depth * 1.02, skin); y.position.y = .002; for (const s of [-1, 1]) mesh(lock([[s * wd * .52, L * .9, wd * depth * .86], [s * wd * .56, L * 1.045, wd * depth * .5], [s * wd * .55, L * 1.055, -.01], [s * wd * .5, L * .92, -wd * depth * .84]], .012, .012, 0, .6), tc, B); }
  const N = mesh(limb(d.neck + .06, [[0, .046 * nk * (.9 + c.build * .25)], [.5, .04 * nk * (.9 + c.build * .25)], [1, .042 * nk]]), skin); N.position.y = 0; S.nk = { a: 'chest', b: 'neck', m: N };
  if (c.extra === 'alas') extras.wings(L);

  // ---------- cabeza
  mat.k = 'mane'; const H = A.head = new T.Group(); A.root.add(H); H.scale.setScalar(kid ? .98 : 1.02); const face = skull(kid), W = new T.Group(); H.add(W);
  const put = (geo, col, k = 'mane', line = true) => { mat.k = k; const m = mesh(geo, col, W, line); mat.k = 'mane'; return m; }; put(mold(face, 64, 48), skin);
  for (const s of [-1, 1]) { const e = put(mold((x, y, z) => { const q = 1 - .35 * ga(x * s - .9, .4) * ga(y, .4) * ga(z - .1, .4); return [x * .013 * q, y * .032 * (1 + y * .12), z * .019 + y * -.004]; }, 20, 16), skin); e.position.set(s * .112, -.004, -.004); e.rotation.y = s * .45; e.rotation.z = -s * .12; }
  const er = kid ? .0315 : .0285, ex = kid ? .042 : .0405, ey = .009, ez = face(...dirOf(ex / .113, .07))[2] - er * .62, E = A.eyes = []; const eyeM = new (GFX.real ? T.MeshStandardMaterial : T.MeshBasicMaterial)({ map: eyeTex(c.eyes || '#6b4423'), ...(GFX.real ? { roughness: .12 } : {}) });
  for (const s of [-1, 1]) {
    const O = new T.Group(); O.position.set(s * ex, ey, ez); O.scale.set(1, 1.1, 1); O.rotation.y = s * .1; W.add(O); const b = new T.Mesh(new T.SphereGeometry(er, 28, 20), eyeM); b.rotation.y = -s * .1; O.add(b);
    mat.k = 'mane'; const lid = new T.Group(); O.add(lid); mesh(new T.SphereGeometry(er * 1.09, 26, 12, 0, Math.PI * 2, 0, 1.25), shade(skin, .93), lid); const lash = mesh(new T.TorusGeometry(er * 1.09 * Math.sin(1.25), .0021, 6, 26, Math.PI), '#1d1214', lid, false); lash.rotation.x = Math.PI / 2; lash.position.y = er * 1.09 * Math.cos(1.25); E.push(lid);
    const br = put(patch(face, (u, v) => { const x = mix(.16, .62, u); return [s * x, .34 + .085 * Math.sin(u * 2.5) - u * .05 + (v - .5) * mix(.085, .03, u)]; }, (u, v) => .012 + .03 * Math.sin(Math.PI * v)), shade(c.hairColor, .75), 'mane', false); br.material.side = T.DoubleSide;
  }
  // sonrisa abierta con dientes
  const mw = kid ? .25 : .29, my = -.47, top = u => my + .07 * (2 * u - 1) ** 2, bot = u => my - .125 * (1 - Math.abs(2 * u - 1) ** 2.2) + .07 * (2 * u - 1) ** 2, X = u => mix(-mw, mw, u), dbl = m => { m.material.side = T.DoubleSide; m.castShadow = false; return m; };
  const MO = []; MO.push(dbl(put(patch(face, (u, v) => [X(u) * 1.09, mix(top(u) + .025, bot(u) - .03, v)], .006, 24, 6), shade(skin, .74, .06), 'mane', false))); MO.push(dbl(put(patch(face, (u, v) => [X(u), mix(top(u), bot(u), v)], .011, 24, 6), '#6d1622', 'gloss', false))); MO.push(dbl(put(patch(face, (u, v) => [X(u) * .9, mix(top(u), mix(top(u), bot(u), .45), v)], .016, 24, 3), '#ffffff', 'gloss', false))); MO.push(dbl(put(patch(face, (u, v) => [X(u) * .5, mix(bot(.25 + u * .5) + .012, bot(.25 + u * .5) + .012 + .04 * Math.sin(Math.PI * u), v)], .0145, 14, 3), '#e2606a', 'gloss', false)));
  { const g = A.mouth = new T.Group(), y = my * .122; g.position.y = y; W.add(g); for (const m of MO) { m.position.y -= y; g.add(m); } }

  // ---------- pelo: casquete con línea de nacimiento y mechones
  const hc = c.hairColor, hat = c.extra === 'gorra', shell = (thick, front, side, back, groove = .007, freq = 26, wave = 0) => put(mold((x, y, z) => {
    const p = face(x, y, z), az = Math.atan2(x, z), a = Math.abs(az) / Math.PI, line = a < .32 ? mix(front, side, sm(.12, .32, a)) : mix(side, back, sm(.36, .62, a)), on = sm(line - .035, line + .05, y + wave * Math.sin(az * 9)), k = on ? 1 + on * (thick * (.55 + .45 * sm(line, line + .5, y)) + groove * Math.sin(az * freq + y * 5) * (1 - y * y)) : .9; return p.map(q => q * k);
  }, 110, 56), hc), L1 = (p, a, b, bl = .4, fl = 1) => put(lock(p, a, b, bl, fl), hc), side = .02;
  if (c.hair === 'rapado') shell(.035, .5, .1, -.42, .003, 60);
  if (c.hair === 'corto') { shell(.15, .52, .06, -.5); if (!hat) for (let i = 0; i < 7; i++) { const x = -.066 + i * .021; L1([[x * .5 + .02, .142, .01], [x * .9, .15 - Math.abs(x) * .25, .07], [x * 1.25 - .012, .112 - Math.abs(x) * .2, .112]], .021, .005, .35, .8); } }
  if (c.hair === 'afro') { const q = put(mold((x, y, z) => { const k = 1 + .035 * Math.sin(x * 23 + y * 9) * Math.sin(y * 21 + z * 8) * Math.sin(z * 22 + x * 7), f = sm(.35, .75, z) * sm(.62, .2, y); return [x * .195 * k * (1 - f * .4), .05 + y * (hat ? .13 : .185) * k, (-.03 + z * .17 * k) * (1 - f * .55)]; }, 84, 60), hc); q.position.y = hat ? -.02 : .012; shell(.05, .5, .1, -.4); }
  if (c.hair === 'largo') { shell(.13, .52, .1, -.55); const HB = [put(mold((x, y, z) => { const u = (1 - y) / 2, a = Math.atan2(x, z); return [x * mix(.118, .135, sm(0, .6, u)) * (1 + .035 * Math.sin(a * 22)), .06 - u * .33 + .012 * Math.sin(a * 11) * u, -.058 + z * mix(.07, .05, u) * (1 + .04 * Math.sin(a * 22))]; }, 90, 30), hc)]; for (const s of [-1, 1]) { HB.push(L1([[s * .03, .14, .055], [s * .085, .11, .088], [s * .122, .02, .058], [s * .13, -.11, .03], [s * .116, -.23, .028]], .024, .01, .35, .8)); L1([[s * .02, .142, .06], [s * .06, .112, .106], [s * .1, .058, .092]], .02, .006, .3, .8); } hang(A, W, [0, .09, -.02], HB, { len: .32, max: .3 }); }
  if (c.hair === 'coleta') { shell(.105, .52, .1, -.5); const q = put(new T.TorusGeometry(.03, .012, 10, 20), c.glove, 'soft'); q.position.set(0, .088, -.142); q.rotation.x = .9; hang(A, W, [0, .09, -.145], [L1([[0, .08, -.13], [0, .118, -.185], [0, .05, -.232], [.008, -.07, -.225], [-.004, -.18, -.2]], .034, .008, .75, .8)], { len: .26, k: 115, c: 7 }); L1([[.01, .142, .05], [.055, .118, .104], [.098, .05, .086]], .02, .005, .3, .8); L1([[0, .142, .05], [-.05, .12, .106], [-.095, .066, .09]], .018, .005, .3, .8); }
  if (c.hair === 'monos') { shell(.105, .52, .1, -.45); for (const s of [-1, 1]) { const q = put(mold((x, y, z) => { const k = 1 + .05 * Math.sin(Math.atan2(y, x) * 7 + z * 9); return [x * .055 * k, y * .052 * k, z * .05 * k]; }, 44, 30), hc); q.position.set(s * .092, .142, -.03); const b = put(new T.TorusGeometry(.03, .009, 8, 18), c.glove, 'soft'); b.position.set(s * .073, .112, -.022); b.rotation.set(1.2, s * .6, 0); L1([[s * .012, .142, .05], [s * .056, .116, .104], [s * .1, .046, .084]], .018, .005, .3, .8); } }
  if (c.hair === 'cresta') { shell(.03, .5, .12, -.42, .003, 60); if (!hat) for (let i = 0; i < 9; i++) { const a = -.72 + i * .3, y = Math.cos(a), z = Math.sin(-a); L1([[0, y * .115, z * .11], [0, y * .17, z * .155], [0, y * .215 + .012, z * .185 - .014]], .026, .005, .3, 1); } }
  if (c.hair === 'trenzas') { shell(.105, .52, .1, -.5); for (const s of [-1, 1]) { const TB = []; for (let i = 0; i < 9; i++) { const q = put(mold((x, y, z) => [x * .02, y * .023, z * .02], 16, 12), hc); q.position.set(s * (.122 + (i % 2 ? .007 : -.005) + i * .001), -.045 - i * .027, -.022 + (i % 2 ? .006 : -.006)); q.rotation.z = (i % 2 ? 1 : -1) * .55; TB.push(q); } const b = put(new T.SphereGeometry(.016, 14, 10), c.glove, 'gloss'); b.position.set(s * .13, -.295, -.022); TB.push(b, L1([[s * .13, -.3, -.022], [s * .134, -.33, -.02], [s * .13, -.352, -.018]], .012, .004, .3)); hang(A, W, [s * .122, -.025, -.02], TB, { len: .3, max: .55, k: 105, c: 7 }); L1([[s * .01, .142, .05], [s * .058, .114, .104], [s * .103, .036, .08]], .018, .005, .3, .8); } }
  if (c.hair === 'fuego') { shell(.09, .5, .08, -.45); extras.fire(); }
  extras.head();
}

const m4 = new T.Matrix4(), y1 = V(0, 0, 0), x1 = V(0, 0, 0), z1 = V(0, 0, 0);
/** Orienta manos y pies, que no son redondos: el pulgar mira hacia delante y el empeine, hacia la rodilla. */
export function orient(s, o, away) {
  y1.set(...o[s.b]).sub(z1.set(...o[s.a])).normalize();
  if (s.o === 'hand') { x1.set(...o.shDir); z1.set(...o.up); x1.cross(z1); if (away) x1.negate(); x1.addScaledVector(z1, .4); x1.addScaledVector(y1, -x1.dot(y1)).normalize(); z1.crossVectors(x1, y1); }
  else { z1.set(...o[s.k]); z1.x -= o[s.a][0]; z1.y -= o[s.a][1]; z1.z -= o[s.a][2]; z1.addScaledVector(y1, -z1.dot(y1)).normalize(); x1.crossVectors(y1, z1); }
  s.m.quaternion.setFromRotationMatrix(m4.makeBasis(x1, y1, z1));
}
/** Párpados, mirada, boca y dedos según el estado del personaje (life.js). */
export function express(A, L) {
  const c = L?.curl, F = L?.face; A.eyes.forEach((l, i) => { l.rotation.x = -.42 + (L ? L.lids[i] : 0) * 1.05; const b = l.parent.children[0]; b.rotation.y = (i ? -.1 : .1) + (L ? L.gaze[0] * .32 : 0); b.rotation.x = L ? -L.gaze[1] * .3 : 0; });
  A.mouth.scale.set(F ? .84 + F.smile * .2 - F.jaw * .12 : 1, F ? .62 + F.smile * .34 + F.jaw * .75 : 1, 1);
  for (const s in A.fingers) A.fingers[s].forEach((f, i) => { const k = c ? c[s] : .3; f.rotation.x = i < 4 ? k * (1.75 + i * .06) : k * .5; if (i === 4) f.rotation.z = k * .9; else f.scale.y = 1 - k * .3; });
}

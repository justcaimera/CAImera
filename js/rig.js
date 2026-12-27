// Personas realistas: malla con esqueleto movida por las direcciones de los huesos grabados.
// Modelos: Microsoft Rocketbox (licencia MIT, ver models/LICENSE.txt), pasados a un formato compacto.
import * as T from '../vendor/three.module.js';
import { fx } from './gfx.js';
import { Pendulum } from './sway.js';
import { dye } from './outfit.js';

const P = (name, kind, kid = false) => ({ name, kind, kid });
export const PEOPLE = { laura: P('Laura', 'Adulta'), pablo: P('Pablo', 'Adulto'), emma: P('Emma', 'Niña', true), samu: P('Samu', 'Niño', true), mei: P('Mei', 'Adulta'), dani: P('Dani', 'Adulto'), clara: P('Clara', 'Adulta'), ivan: P('Iván', 'Adulto'), nico: P('Nico', 'Niño', true), ana: P('Ana', 'Adulta'), ramon: P('Ramón', 'Adulto') };
export const face = id => new URL(`../models/${id}/face.webp`, import.meta.url).href;
const url = (id, f) => new URL(`../models/${id}/${f}`, import.meta.url).href, cache = new Map();

/** Descarga una persona una sola vez. */
export function loadPerson(id) {
  if (!cache.has(id)) cache.set(id, (async () => {
    const tex = async (f, srgb) => { const t = await new T.TextureLoader().loadAsync(url(id, f)); if (srgb) t.colorSpace = T.SRGBColorSpace; t.anisotropy = 8; t.wrapS = t.wrapT = T.RepeatWrapping; return t; };
    const r = await fetch(url(id, 'body.bin')); if (!r.ok) throw new Error('modelo ' + r.status); const buf = await r.arrayBuffer(), n = new DataView(buf).getUint32(0, true), h = JSON.parse(new TextDecoder().decode(new Uint8Array(buf, 4, n))); let at = 4 + n;
    const take = (K, len) => { const a = new K(buf, at, len); at += a.byteLength; return a; }, g = new T.BufferGeometry(), c = h.c;
    g.setAttribute('position', new T.BufferAttribute(take(Float32Array, c * 3), 3)); g.setAttribute('uv', new T.BufferAttribute(take(Float32Array, c * 2), 2)); g.setAttribute('normal', new T.BufferAttribute(take(Int8Array, c * 4), 4, true)); g.setAttribute('skinIndex', new T.BufferAttribute(take(Uint8Array, c * 4), 4)); g.setAttribute('skinWeight', new T.BufferAttribute(take(Uint8Array, c * 4), 4, true)); g.setIndex(new T.BufferAttribute(take(Uint16Array, h.i), 1));
    h.groups.forEach(([s, k], i) => g.addGroup(s, k, i)); g.boundingSphere = new T.Sphere(new T.Vector3(0, 1, 0), 3);
    const mats = await Promise.all(h.groups.map(async ([, , k]) => {
      if (k === 'opacity') { const map = await tex('opacity.webp', true); return () => fx(new T.MeshStandardMaterial({ map, alphaTest: .42, alphaToCoverage: true, side: T.DoubleSide, roughness: .5 }), { rim: .15 }); }
      const [map, normalMap] = await Promise.all([tex(k + '.webp', true), tex(k + '_n.webp')]); const make = map => fx(new T.MeshStandardMaterial({ map, normalMap, normalScale: new T.Vector2(.9, .9), roughness: k === 'head' ? .56 : .8 }), k === 'head' ? { skin: .8, rim: .16 } : { rim: .2 }), m = make(map); if (k === 'body') m.userData.dress = (a, b) => { const t = map.clone(); t.source = new T.Source(dye(id, map.image, a, b)); t.needsUpdate = true; const o = make(t); o.userData.mine = t; return o; }; return m;
    }));
    const pos = h.pos.map(p => new T.Vector3(...p)), ix = Object.fromEntries(h.names.map((k, i) => [k, i])); return { id, g, mats, pos, ix, names: h.names, parent: h.parent };
  })().catch(e => { cache.delete(id); throw e; }));
  return cache.get(id);
}

const ZERO = new T.Vector3(), q1 = new T.Quaternion(), q2 = new T.Quaternion(), a1 = new T.Vector3(), a2 = new T.Vector3(), a3 = new T.Vector3(), m4 = new T.Matrix4(), clamp = (x, a, b) => Math.min(b, Math.max(a, x)), smooth = (a, b, x) => { x = clamp((x - a) / (b - a), 0, 1); return x * x * (3 - 2 * x); };
const V = a => new T.Vector3(...a), dir = (a, b) => V(b).sub(V(a)).normalize();
function basis(X, U) { const u = V(U).normalize(), z = V(X).cross(u).normalize(), x = u.clone().cross(z); return new T.Quaternion().setFromRotationMatrix(m4.makeBasis(x, u, z)); }
/** Giro mínimo que lleva el hueso, ya girado con su padre, hasta la dirección pedida. */
const swing = (base, d0, d) => new T.Quaternion().setFromUnitVectors(a1.copy(d0).applyQuaternion(base), d).multiply(base);
/** Gira el hueso sobre sí mismo para que el codo o la rodilla doblen hacia donde toca. */
function hinge(q, h0, axis, want, sin, max) {
  const w = smooth(.2, .65, sin); if (!w) return q; const h = a2.copy(h0).applyQuaternion(q); h.addScaledVector(axis, -h.dot(axis)).normalize(); const t = a3.copy(want).addScaledVector(axis, -want.dot(axis)).normalize();
  const ang = Math.atan2(axis.dot(q1ax.crossVectors(h, t)), h.dot(t)); return q1.setFromAxisAngle(axis, clamp(ang, -max, max) * w).multiply(q).clone();
}
const q1ax = new T.Vector3();

export class Rig {
  /** wear: { a, b } colores de la ropa de arriba y de abajo; sin ellos, la original. */
  constructor(data, wear = null) {
    this.data = data; const { pos, ix, names } = data, p = k => pos[ix[k]]; this.root = new T.Group();
    this.bones = pos.map((v, i) => { const b = new T.Bone(); b.position.copy(v); b.name = names[i]; this.root.add(b); return b; });
    this.own = data.mats.map(m => typeof m === 'function' ? this.hair(m(), pos[ix.Head]) : wear && (wear.a || wear.b) && m.userData.dress ? m.userData.dress(wear.a, wear.b) : m); this.mesh = new T.SkinnedMesh(data.g, this.own); this.mesh.castShadow = this.mesh.receiveShadow = true; this.mesh.frustumCulled = false; this.root.add(this.mesh); this.root.updateMatrixWorld(true); this.mesh.bind(new T.Skeleton(this.bones), new T.Matrix4());
    // el esqueleto se recorre de padres a hijos; el muslo cuelga de la pelvis y la clavícula, del pecho
    const par = data.parent.slice(); for (const s of 'LR') { par[ix[s + '_Thigh']] = ix.Pelvis; par[ix[s + '_Clavicle']] = ix.Spine2; } par[ix.Spine] = ix.Pelvis; const done = new Set([ix.Pelvis]), order = [];
    for (let n = 0; n < 90 && order.length < pos.length; n++) names.forEach((_, i) => { if (i !== ix.Pelvis && !done.has(i) && done.has(par[i])) { done.add(i); order.push([i, par[i]]); } }); names.forEach((_, i) => { if (!done.has(i)) order.push([i, ix.Pelvis]); }); this.order = order;
    const D = (a, b) => p(b).clone().sub(p(a)).normalize(), L = (a, b) => p(a).distanceTo(p(b)), S = this.side = {};
    for (const s of 'LR') { const up = D(s + '_UpperArm', s + '_Forearm'), fo = D(s + '_Forearm', s + '_Hand'), kn = p(s + '_Finger1').clone().sub(p(s + '_Finger4')).normalize(), ha = D(s + '_Hand', s + '_Finger2'), toe = D(s + '_Foot', s + '_Toe0'); toe.y = 0; toe.normalize();
      // los dedos se doblan hacia la palma, que en la postura de partida mira al cuerpo
      if (kn.clone().cross(ha).x * (s === 'L' ? 1 : -1) > 0) kn.negate(); S[s] = { up, fo, ha, kn, eh: up.clone().cross(fo).normalize(), th: D(s + '_Thigh', s + '_Calf'), sh: D(s + '_Calf', s + '_Foot'), toe }; }
    this.dims = { torso: p('L_UpperArm').y - p('Pelvis').y, shoulder: Math.abs(p('L_UpperArm').x), hip: Math.abs(p('L_Thigh').x), upArm: L('L_UpperArm', 'L_Forearm'), foreArm: L('L_Forearm', 'L_Hand'), hand: L('L_Hand', 'L_Finger2'), thigh: L('L_Thigh', 'L_Calf'), shin: L('L_Calf', 'L_Foot'), foot: .13, ankle: p('L_Foot').y, neck: p('Head').y - p('L_UpperArm').y, head: .09 };
    this.Q = pos.map(() => new T.Quaternion()); this.W = pos.map(v => v.clone()); this.sole = [['L_Foot', p('L_Foot').y], ['R_Foot', p('R_Foot').y], ['L_Toe0', p('L_Toe0').y], ['R_Toe0', p('R_Toe0').y]].map(([k, y]) => [ix[k], y]);
  }
  dispose() { this.root.removeFromParent(); this.mesh.skeleton.dispose(); this.own.forEach((m, i) => { if (m !== this.data.mats[i]) { m.userData.mine?.dispose(); m.dispose(); } }); }
  /** El pelo que cae por debajo de la cara se mueve con inercia. */
  hair(m, head) {
    const u = this.wave = { value: new T.Vector3() }, was = m.onBeforeCompile, key = m.customProgramCacheKey(), y = head.y.toFixed(4); this.pend = new Pendulum({ len: .2, max: .75, k: 130, c: 9 }); m.customProgramCacheKey = () => key + 'pelo' + y;
    m.onBeforeCompile = s => { was(s); s.uniforms.uWave = u; s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nuniform vec3 uWave;').replace('#include <begin_vertex>', `#include <begin_vertex>\n{ float k=clamp((${y}+.02-position.y)/.2,0.,1.); transformed+=uWave*k*(.4+.6*k); }`); }; return m;
  }
  sway(dt) { if (!this.pend) return; const b = this.bones[this.data.ix.Head]; b.updateWorldMatrix(true, false); const d = this.pend.step(b.matrixWorld, ZERO, dt); this.wave.value.set(d.x, d.y + 1, d.z).multiplyScalar(this.pend.len); }
  size(k) { this.k = k; this.root.scale.setScalar(k); return Object.fromEntries(Object.entries(this.dims).map(([n, v]) => [n, v * k])); }
  /** Desplazamiento de cada hueso de la cara: sonrisa, boca abierta, cejas y párpados. */
  expression(life) {
    if (!life) return SMILE; const F = life.face, { ix, pos } = this.data, out = {}, put = (n, x, y, z) => { const o = out[n] ||= [0, 0, 0]; o[0] += x; o[1] += y; o[2] += z; };
    for (const n in SMILE) put(n, ...SMILE[n].map(v => v * (.25 + F.smile * 1.15))); const j = F.jaw; put('MJaw', 0, -.014 * j, -.004 * j); for (const n of ['RMouthCorner', 'LMouthCorner']) put(n, 0, -.004 * j, 0);
    for (const n of ['RInnerEyebrow', 'LInnerEyebrow', 'ROuterEyebrow', 'LOuterEyebrow', 'MMiddleEyebrow']) put(n, 0, .005 * F.brow, 0);
    ['L', 'R'].forEach((s, i) => { const a = ix[s + 'EyeBlinkTop'], b = ix[s + 'EyeBlinkBottom'], k = life.lids?.[i] || 0; if (a === undefined || !k) return; const h = pos[b].y - pos[a].y; put(s + 'EyeBlinkTop', 0, h * .82 * k, .0015 * k); put(s + 'EyeBlinkBottom', 0, -h * .1 * k, 0); }); return out;
  }
  /** o: articulaciones ya resueltas (body.js). Devuelve la altura del punto de apoyo más bajo. */
  pose(o, away, life) {
    const { ix, pos } = this.data, set = new Map(), Qp = basis(o.hipDir, o.up), Qc = basis(o.shDir, o.up), Qh = basis(o.headX, o.headY);
    set.set(ix.Pelvis, Qp); set.set(ix.Spine, Qp.clone().slerp(Qc, .35)); set.set(ix.Spine1, Qp.clone().slerp(Qc, .7)); if (life) Qc.multiply(q2.setFromAxisAngle(a1.set(1, 0, 0), -.02 * life.breath - .01)); set.set(ix.Spine2, Qc); set.set(ix.Neck, Qc.clone().slerp(Qh, .45)); set.set(ix.Head, Qh);
    for (const s of 'LR') {
      const R = away ? s : s === 'L' ? 'R' : 'L', S = this.side[s], g = s === 'L' ? 1 : -1, up = dir(o['sh' + R], o['el' + R]), fo = dir(o['el' + R], o['wr' + R]), ha = dir(o['wr' + R], o['ha' + R]).lerp(fo, .45).normalize();
      // al subir el brazo, el hombro sube con él
      const rise = clamp((up.dot(V(o.up)) + .25) * .42, 0, .5), Ql = Qc.clone().multiply(q2.setFromAxisAngle(a1.set(0, 0, 1), rise * g)); set.set(ix[s + '_Clavicle'], Ql);
      const ex = up.clone().cross(fo), es = ex.length(); let Qu = swing(Ql, S.up, up); if (es > .05) Qu = hinge(Qu, S.eh, up, ex.normalize(), es, 1.35); const Qf = swing(Qu, S.fo, fo), Qa = swing(Qf, S.ha, ha); set.set(ix[s + '_UpperArm'], Qu); set.set(ix[s + '_Forearm'], Qf); set.set(ix[s + '_Hand'], Qa);
      const cu = life ? life.curl[R] : .35; for (const f of [1, 2, 3, 4]) { let q = Qa; ['', '1', '2'].forEach((j, i) => { q = q.clone().multiply(q2.setFromAxisAngle(S.kn, FIST[i] * cu + (i ? .06 : -.02) + f * .025 * (1 - cu))); set.set(ix[`${s}_Finger${f}${j}`], q); }); }
      const th = dir(o['hip' + R], o['kn' + R]), sh = dir(o['kn' + R], o['an' + R]), to = dir(o['an' + R], o['to' + R]), kx = th.clone().cross(sh), ks = kx.length(), side = V(o.hipDir); let Qt = swing(Qp, S.th, th);
      // la rodilla solo dobla hacia delante; de pie, la puntera decide hacia dónde mira la pierna
      const yaw = to.clone().addScaledVector(th, -to.dot(th)), want = ks > .2 && kx.dot(side) > 0 ? kx.normalize() : null; if (want) Qt = hinge(Qt, a1.set(1, 0, 0).clone(), th, want, ks, .9); else if (yaw.length() > .5) Qt = hinge(Qt, new T.Vector3(1, 0, 0), th, th.clone().cross(yaw).negate(), .42, .5);
      const Qs = swing(Qt, S.sh, sh); to.y *= .55; to.normalize(); set.set(ix[s + '_Thigh'], Qt); set.set(ix[s + '_Calf'], Qs); set.set(ix[s + '_Foot'], swing(Qs, S.toe, to));
    }
    for (const s of 'LR') { const E = ix[s + 'Eye'], g = life?.gaze; if (E !== undefined && g) set.set(E, Qh.clone().multiply(q2.setFromEuler(eu.set(-g[1] * .3, g[0] * .32 * (away ? -1 : 1), 0)))); }
    const face = this.expression(life);
    const W = this.W, Q = this.Q, B = this.bones, hip = pos[ix.Pelvis]; Q[ix.Pelvis].copy(Qp); W[ix.Pelvis].set(0, 0, 0); B[ix.Pelvis].quaternion.copy(Qp); B[ix.Pelvis].position.set(0, 0, 0);
    for (const [i, j] of this.order) { Q[i].copy(set.get(i) || Q[j]); W[i].copy(pos[i]).sub(pos[j]); const m = face[this.data.names[i]]; if (m) W[i].add(a1.set(...m)); W[i].applyQuaternion(Q[j]).add(W[j]); B[i].position.copy(W[i]); B[i].quaternion.copy(Q[i]); }
    let low = Infinity; for (const [i, y] of this.sole) low = Math.min(low, W[i].y - y); return low * this.k;
  }
}
const FIST = [1.25, 1.55, 1.1], eu = new T.Euler(); const SMILE = { LMouthCorner: [.004, .006, -.002], RMouthCorner: [-.004, .006, -.002], LCaninus: [.0015, .003, 0], RCaninus: [-.0015, .003, 0], LCheek: [.001, .0025, .001], RCheek: [-.001, .0025, .001] };

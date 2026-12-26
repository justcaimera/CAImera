// Inercia de coletas, melenas, trenzas y faldas: un péndulo amortiguado que cuelga de la cabeza o de la cintura.
import * as T from '../vendor/three.module.js';
const DOWN = new T.Vector3(0, -1, 0), p = new T.Vector3(), r = new T.Vector3(), a = new T.Vector3(), q = new T.Quaternion(), s1 = new T.Vector3();
export class Pendulum {
  constructor(o = {}) { Object.assign(this, { len: .2, k: 150, c: 11, max: .8, back: true, hang: .45 }, o); this.tip = new T.Vector3(); this.v = new T.Vector3(); this.dir = DOWN.clone(); this.on = false; }
  /** m: matriz de donde cuelga; pivot: punto en ese espacio. Deja en `dir` la dirección, en el mismo espacio. */
  step(m, pivot, dt) {
    p.copy(pivot).applyMatrix4(m); m.decompose(a, q, s1); const L = this.len * s1.x; r.copy(DOWN).applyQuaternion(q).multiplyScalar(1 - this.hang).addScaledVector(DOWN, this.hang).normalize().multiplyScalar(L).add(p);
    if (!this.on || dt > .3 || r.distanceTo(this.tip) > .5) { this.tip.copy(r); this.v.set(0, 0, 0); this.on = true; }
    for (let t = Math.min(dt, .1); t > 1e-5; t -= .01) { const h = Math.min(t, .01); this.v.addScaledVector(a.copy(r).sub(this.tip), this.k * h).multiplyScalar(Math.max(0, 1 - this.c * h)); this.tip.addScaledVector(this.v, h); }
    const d = this.dir.copy(this.tip).sub(p).normalize(); this.tip.copy(d).multiplyScalar(L).add(p); d.applyQuaternion(q.invert()); if (this.back && d.z > .06) { d.z = .06; d.normalize(); } // el pelo no atraviesa el cuello
    const g = Math.acos(Math.min(1, Math.max(-1, -d.y))); if (g > this.max) { const w = Math.hypot(d.x, d.z) || 1, k = Math.sin(this.max) / w; d.set(d.x * k, -Math.cos(this.max), d.z * k); } return d;
  }
}
/** Cuelga unas piezas ya colocadas de un punto, para que se balanceen juntas. */
export function hang(A, parent, pivot, parts, o) { const g = new T.Group(); g.position.set(...pivot); parent.add(g); for (const m of parts) { m.position.sub(g.position); g.add(m); } (A.sway ||= []).push({ g, w: new Pendulum(o) }); return g; }
export function swing(A, dt) { if (!A.sway?.length) return; A.root.updateWorldMatrix(true, false); for (const s of A.sway) { const P = s.g.parent; P.updateWorldMatrix(true, false); s.g.quaternion.setFromUnitVectors(DOWN, s.w.step(P.matrixWorld, s.g.position, dt)); } }

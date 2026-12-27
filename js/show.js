// Ambiente del baile: focos, público y cámara que responden al ritmo y a los aciertos.
import * as T from '../vendor/three.module.js';

const clamp = (x, a, b) => Math.min(b, Math.max(a, x)), N = 30, calmer = matchMedia('(prefers-reduced-motion: reduce)');
const beamTex = () => { const c = document.createElement('canvas'); c.width = 64; c.height = 256; const g = c.getContext('2d'), d = g.createImageData(64, 256); for (let y = 0; y < 256; y++) for (let x = 0; x < 64; x++) { const v = 1 - y / 255, i = (y * 64 + x) * 4; d.data[i] = d.data[i + 1] = d.data[i + 2] = 255; d.data[i + 3] = 255 * Math.pow(v, 1.5) * Math.min(1, y / 14); } g.putImageData(d, 0, 0); return new T.CanvasTexture(c); };
/** Cuánto se notan los focos en cada fondo: de día, menos. */
const DARK = { rayos: .75, teatro: 1, ciudad: .8, espacio: .9, neon: 1, bosque: .45, playa: .3, dulces: .35, noche: .35, avenida: 0, atardecer: .2, selva: .12, nieve: 0, salon: .25, plaza: 0 };

export class Show {
  constructor(scene) {
    this.g = new T.Group(); this.g.visible = false; scene.add(this.g); this.heat = 0; this.kick = 0; this.wave = 0; this.on = false;
    const map = beamTex(), cone = new T.CylinderGeometry(.07, .95, 7, 28, 1, true).translate(0, -3.5, 0);
    this.beams = [-3.3, -1.5, 1.5, 3.3].map((x, i) => { const m = new T.Mesh(cone, new T.MeshBasicMaterial({ map, transparent: true, opacity: 0, blending: T.AdditiveBlending, depthWrite: false, side: T.DoubleSide, fog: false })); m.position.set(x, 5.3, -1.75); m.userData.i = i; this.g.add(m); return m; });
    const mat = () => new T.MeshLambertMaterial(), mk = (geo, n) => { const m = new T.InstancedMesh(geo, mat(), n); m.frustumCulled = false; m.castShadow = false; this.g.add(m); return m; };
    this.body = mk(new T.LatheGeometry([[0, -.02], [.13, 0], [.15, .06], [.135, .2], [.15, .36], [.185, .46], [.165, .52], [.06, .56], [.05, .63], [0, .63]].map(q => new T.Vector2(...q)), 16).scale(1, 1, .68), N); this.head = mk(new T.SphereGeometry(.125, 16, 12), N); this.hair = mk(new T.SphereGeometry(.135, 14, 8, 0, 6.3, 0, 1.5), N); this.arm = mk(new T.CapsuleGeometry(.036, .44, 3, 8).translate(0, .24, 0), N * 2); this.leg = mk(new T.CapsuleGeometry(.066, .62, 3, 8).translate(0, -.36, 0), N * 2);
    const C = ['#e8232f', '#ffd23f', '#19c2b5', '#2f6bff', '#ff5fa2', '#7bdc4a', '#ff8a1f', '#8a4fd0'], S = ['#ffd9b8', '#f0bd92', '#c98a5e', '#8d5a3a', '#5f3a26'], H = ['#2b1a12', '#5a3420', '#1a1a22', '#c98f3a', '#8a2f1a'], L = ['#27406e', '#2b2b33', '#6b4a36', '#8fa3b8'], q = new T.Color(); let r = 5; const rnd = () => (r = r * 16807 % 2147483647) / 2147483647;
    this.p = Array.from({ length: N }, (_, i) => { const s = i % 2 ? 1 : -1, row = Math.floor(i / 2) % 3, col = Math.floor(i / 6); const p = { x: s * (2.45 + col * .56 + row * .25 + rnd() * .14), z: -1.35 - row * .5 + rnd() * .16, k: .84 + rnd() * .2, a: rnd() * 6.28, f: rnd(), s }; this.body.setColorAt(i, q.set(C[Math.floor(rnd() * 8)])); const sk = S[Math.floor(rnd() * 5)]; this.head.setColorAt(i, q.set(sk)); this.hair.setColorAt(i, q.set(H[Math.floor(rnd() * 5)])); for (const j of [0, 1]) this.arm.setColorAt(i * 2 + j, q.set(sk)); q.set(L[Math.floor(rnd() * 4)]); for (const j of [0, 1]) this.leg.setColorAt(i * 2 + j, q); return p; });
  }
  /** Empieza o termina el espectáculo. free: medio ancho del escenario que ocupan los jugadores. */
  start(on, free = 0) { this.on = on; this.g.visible = on; this.heat = .25; this.kick = this.wave = 0; this.free = free; }
  /** El público solo acompaña a los fondos dibujados. */
  crowd(on) { this.people = on; for (const m of [this.body, this.head, this.hair, this.arm, this.leg]) m.visible = on; }
  /** Un paso puntuado: de 0 (fallo) a 1 (perfecto). */
  hit(v, gold) { this.heat = clamp(this.heat + (v - .45) * .22 + (gold ? .35 : 0), .08, 1); if (v >= .8) this.kick = Math.max(this.kick, gold ? 1 : .5); if (gold) this.wave = 1.6; }
  tick(t, dt, k, bg, cols, lite) {
    if (!this.on) return; this.kick *= Math.exp(-dt * 3.2); this.wave = Math.max(0, this.wave - dt); const calm = calmer.matches, h = this.heat, dark = DARK[bg] ?? .6;
    for (const b of this.beams) { const i = b.userData.i, s = i < 2 ? 1 : -1; b.visible = !lite && dark > 0; if (!b.visible) continue; b.rotation.z = s * (.16 + .2 * Math.sin(t * (calm ? .3 : .75 + h * .5) + i * 1.7)); b.rotation.x = -.12 + .14 * Math.sin(t * .6 + i); b.material.color.set(cols[i % 2]).lerp(WHITE, .35 + this.kick * .4); b.material.opacity = dark * (.07 + h * .2 * (calm ? .6 : .45 + .55 * k) + this.kick * .16); }
    if (this.people) this.p.forEach((p, i) => {
      const up = this.wave > 0 ? clamp(Math.sin((1.6 - this.wave) * 4.2 - (Math.abs(p.x) - 2) * .8), 0, 1) : 0, hop = calm ? 0 : Math.max(0, Math.sin(t * 6.18 + p.a * .25)) * (.02 + h * .12) * (.4 + .6 * k) + up * .16, sw = Math.sin(t * 3.09 + p.a * .3) * (.05 + h * .05), x = p.x + p.s * this.free, y = hop; O.rotation.set(0, -p.s * .55, sw); O.scale.setScalar(p.k);
      const put = (m, j, X, Y, Z) => { O.position.set(x + X, y + Y * p.k, p.z + Z); O.updateMatrix(); m.setMatrixAt(j, O.matrix); }; put(this.body, i, 0, .8, 0); const hx = -Math.sin(sw) * .55 * p.k; put(this.head, i, hx, 1.5, 0); put(this.hair, i, hx, 1.52, -.015);
      for (const [j, s] of [[0, -1], [1, 1]]) { O.rotation.set(0, 0, s * .05 - sw * .3); O.scale.setScalar(p.k); O.position.set(x + s * .078 * p.k, y + .83 * p.k, p.z); O.updateMatrix(); this.leg.setMatrixAt(i * 2 + j, O.matrix); }
      const lift = clamp((h - .35 - p.f * .3) * 2.6, 0, 1), arms = Math.max(lift, up); for (const [j, s] of [[0, -1], [1, 1]]) { O.rotation.set(0, 0, -s * (2.75 - arms * (2.35 + .2 * Math.sin(t * 6.18 + p.a + j)))); O.scale.setScalar(p.k); O.position.set(x + s * .18 * p.k + hx * .8, y + 1.27 * p.k, p.z + .02); O.updateMatrix(); this.arm.setMatrixAt(i * 2 + j, O.matrix); }
    });
    for (const m of [this.body, this.head, this.hair, this.arm, this.leg]) m.instanceMatrix.needsUpdate = true;
  }
  /** Cuánto se acerca y se mece la cámara. */
  get cam() { if (!this.on || calmer.matches) return [1, 1]; return [1 - this.kick * .05 - this.heat * .025, 1 + this.heat * .8]; }
}
const O = new T.Object3D(), WHITE = new T.Color('#ffffff');

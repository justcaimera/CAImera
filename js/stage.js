// Escenario: luces y sombras, fondo elegido, personaje y confeti.
import { skylight } from './places.js';
import { Show } from './show.js';
import * as T from '../vendor/three.module.js';
import { Avatar, DEFAULT_CHAR } from './avatar.js';
import { SCENES, getScene, resetScenes, trimScenes, discard } from './scenes.js';
import { GFX, U, Pipeline, environment } from './gfx.js';

export const THEMES = {
  coral: ['#ff4f45', '#ff6d57', '#c92a35'], turquesa: ['#00a79d', '#17bdb0', '#00736f'], sol: ['#ffb400', '#ffc62e', '#e07a00'],
  rosa: ['#f2387c', '#ff5b95', '#b3185a'], cielo: ['#2563ff', '#447bff', '#1537b0'], lima: ['#7cc400', '#92d61c', '#4b8500'],
};
import { soft as ease } from './walk.js';
const MOZ = /firefox/i.test(navigator.userAgent);
export class Stage {
  constructor(canvas) {
    const r = this.r = new T.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
    r.setPixelRatio(Math.min(devicePixelRatio, 1.75));
    this.gfx = new Pipeline(r); GFX.real = this.gfx.ok; this.fps = { t: 0, n: 0, s: 0 }; this.cam0 = 0;
    this.scene = new T.Scene(); this.cam = new T.PerspectiveCamera(30, 1, .1, 160);
    this.shift = [0, 0, 1]; this.want = [0, 0, 1]; this.time = 0; this.pulse = 0; this.gap = 1.15; this.view = null;
    r.shadowMap.enabled = true; r.shadowMap.type = T.PCFSoftShadowMap;
    this.amb = new T.HemisphereLight('#ffffff', '#ffc9b8', 1.7); const s = this.sun = new T.DirectionalLight('#ffffff', 2.4); s.castShadow = true; s.shadow.mapSize.set(2048, 2048);
    Object.assign(s.shadow.camera, { left: -8, right: 8, top: 7, bottom: -5, near: .5, far: 26 }); s.shadow.bias = -.0006; s.shadow.normalBias = .02; s.shadow.radius = 3; this.scene.add(this.amb, s, s.target);
    this.u = { a: { value: new T.Color() }, b: { value: new T.Color() }, t: { value: 0 }, k: { value: 0 } };
    const col = 'uniform vec3 a,b; uniform float t,k; varying vec2 q;', vs = 'varying vec2 q; void main(){ q=uv-.5; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }';
    const back = new T.Mesh(new T.PlaneGeometry(60, 60), new T.ShaderMaterial({ uniforms: this.u, vertexShader: vs, depthWrite: false,
      fragmentShader: col + `void main(){ vec2 p=q*60.; float r=length(p), an=atan(p.y,p.x)/6.28318;
        float ray=smoothstep(.47,.53,abs(fract(an*14.+t*.12)-.5)*2.);
        vec3 c=mix(a,b,ray); c=mix(c,vec3(1.),exp(-r*.42)*(.16+k*.3)); gl_FragColor=vec4(c,1.);
        #include <colorspace_fragment>
        }` }));
    back.position.set(0, 1.1, -9);
    this.floorU = { ...this.u, a: { value: new T.Color() }, b: this.u.b };
    const floor = new T.Mesh(new T.CircleGeometry(2.1, 72), new T.ShaderMaterial({ uniforms: this.floorU, vertexShader: vs, transparent: true,
      fragmentShader: col + `void main(){ float r=length(q)*2.; float w=step(.5,fract(r*4.-t*.35)); vec3 c=mix(a,b,w*(.25+k*.75)); c=mix(c,vec3(1.),step(.965,r)); gl_FragColor=vec4(c,1.);
        #include <colorspace_fragment>
        }` })); floor.rotation.x = -Math.PI / 2; this.burstBits = [back, floor]; this.scene.add(back, floor);
    this.shadows = [0, 1, 2, 3].map(() => { const m = new T.Mesh(new T.PlaneGeometry(1.15, .85), new T.MeshBasicMaterial({ map: soft(), transparent: true, depthWrite: false })); m.rotation.x = -Math.PI / 2; m.position.y = .014; this.scene.add(m); return m; });
    this.cast = [0, 1, 2, 3].map(() => { const a = new Avatar(true); this.scene.add(a.root); return a; }); this.avatar = this.cast[0]; this.setCast([DEFAULT_CHAR]);
    const N = this.N = 140; this.conf = new T.InstancedMesh(new T.PlaneGeometry(.05, .08), new T.MeshBasicMaterial({ side: T.DoubleSide }), N); this.bits = [];
    const cs = ['#ffd23f', '#ffffff', '#19d3c5', '#ff5fa2', '#2f6bff']; for (let i = 0; i < N; i++) { this.conf.setColorAt(i, new T.Color(cs[i % 5])); this.bits.push({ y: -9 }); } this.conf.frustumCulled = false; this.scene.add(this.conf);
    this.show = new Show(this.scene); this.theme('coral'); this.background('rayos'); new ResizeObserver(() => this.size()).observe(canvas); this.size();
  }
  theme(n) { const [a, b, c] = THEMES[n] || THEMES.coral; this.u.a.value.set(a); this.u.b.value.set(b); this.floorU.a.value.set(c); this.cols = [a, c]; this.bg?.theme?.(a, c); document.documentElement.style.setProperty('--tema', a); document.documentElement.style.setProperty('--tema2', c); }
  /** De 1 a 4 personajes, de izquierda a derecha. */
  setCast(chars) { this.at = []; this.free = false; this.count = chars.length; this.cast.forEach((a, i) => { const on = i < chars.length; a.root.visible = this.shadows[i].visible = on; if (on) { const k = JSON.stringify(chars[i]); if (a.key !== k) { a.build(chars[i]); a.key = k; } } }); }
  slotX(i) { return (i - (this.count - 1) / 2) * this.gap; }
  pose(p, x, y, g = 1) { for (let i = 0; i < this.count; i++) this.poseOne(i, p, x, y, g); }
  /** Coloca a un personaje según se ha movido: x en metros, g lo grande que se ve (1.3 = un 30 % más cerca). Siempre queda dentro de la pantalla. */
  place(x, g, slot) {
    const D = this.D || 5.3, many = this.count > 1, up = Math.log(this.tight ? 1.12 : Math.max(1.1, Math.min(many ? 1.3 : 1.6, D / 3.9))), dn = Math.log(1 + (many ? 1.4 : 2) / D), L = Math.log(g), q = Math.exp(ease(L, L > 0 ? up : dn));
    const half = .268 * this.cam.aspect * D / q * (1 - 2 * Math.abs(this.want[0])), lim = this.free ? 3 : Math.max(.2, Math.min(many ? .9 : 1.8, half - Math.abs(slot) - .45)); return [slot + ease(x, lim), D * (1 - 1 / q)];
  }
  /** Personaje suelto en un mundo propio; away: de espaldas. */
  stand(i, p, x, y, z, away) {
    const q = this.at[i], k = 1 - Math.exp(-(this.step || 0) / .035); if (!q || Math.hypot(x - q[0], y - q[1], z - q[2]) > .7) this.at[i] = [x, y, z]; else { q[0] += (x - q[0]) * k; q[1] += (y - q[1]) * k; q[2] += (z - q[2]) * k; }
    [x, y, z] = this.at[i]; this.cast[i].pose(p, x, y, away, z, !this.adrift); // sin tirones, aunque la cámara vaya más despacio que la pantalla
  }
  /** El suelo se mueve bajo los pies (pistas, nieve, vuelo): no se agarran. */
  runner(i, p, x, y, z) { this.cast[i].pose(p, x, y, true, z, false); }
  /** Mundo propio de un juego (la pista de Carrera) en lugar del fondo elegido; null lo quita. */
  world(w, view = null) {
    this.adrift = !!w?.adrift; for (const a of this.cast) a.life.reset();
    if (this.own) { this.scene.remove(this.own.g); discard(this.own); this.own = null; } this.view = view;
    if (!w) return this.background(this.bgId); this.show.start(false); this.own = w; this.bg.g.visible = false; for (const m of this.burstBits) m.visible = false; this.scene.add(w.g); this.light(w);
  }
  /** Objetos sueltos de un minijuego. */
  extra(g) { if (this.add && this.add !== g) discard({ g: this.add }); this.add = g; if (g) this.scene.add(g); }
  light(b) { const [c, i, p] = b.sun, [a, d, k] = b.amb; this.sun.color.set(c); this.sun.intensity = i; this.sun.position.set(...p); this.amb.color.set(a); this.amb.groundColor.set(d); this.amb.intensity = k; this.scene.fog = b.fog ? new T.Fog(...b.fog) : null; this.look = { exposure: .86, ...b.look }; if (GFX.real) { this.sun.intensity = i * 1.25; this.amb.intensity = k * .2; if (b.place && !b.lit) { b.lit = true; skylight(this.r, b.place).then(e => { if (b.dead) return e.dispose(); b.env?.dispose(); b.env = e; if ((this.own || this.bg) === b) this.light(b); }).catch(() => {}); } b.env ||= environment(this.r, b); this.scene.environment = b.env; this.scene.environmentIntensity = b.envK ?? .4; } else this.scene.environment = null; }
  poseOne(i, p, x = 0, y = 0, g = 1) { const [X, z] = this.place(x, g, this.slotX(i)); this.cast[i].pose(p, X, y, false, z); }
  /** 'auto' baja la calidad si no llega a 50 imágenes por segundo; 'alto' la mantiene; 'lite' usa el dibujo sencillo, sin sombras ni procesado. */
  setQuality(q) {
    const lite = q === 'lite' || !this.gfx.ok, was = GFX.real; this.auto = q === 'auto'; this.lite = q === 'lite'; GFX.real = !lite; this.sun.castShadow = q !== 'lite'; this.sun.shadow.radius = lite ? 3 : 5; this.level(3); this.tried = 0;
    if (was !== GFX.real) { this.bg.g.visible = false; this.bg = null; resetScenes(); this.ps?.removeFromParent(); this.ps = null; for (const a of this.cast) if (a.key) { a.build(a.char); } this.background(this.bgId); } this.size();
  }
  level(n) { this.gfx.setLevel(n); this.r.setPixelRatio(this.lite ? 1 : Math.min(devicePixelRatio, [1, .85, 1, 1.5][n])); this.fps = { t: 0, n: 0, s: 0 }; }
  rhythm(calm) { if (this.calm !== calm) { this.calm = calm; this.fps = { t: 0, n: 0, s: 0 }; } }
  /** Mide el ritmo cada tres segundos. Baja hasta llegar a 50 imágenes por segundo; si ni el último nivel mejora, el freno no son los gráficos y los recupera. */
  pace() {
    const now = performance.now(), f = this.fps, d = now - (f.t || now); f.t = now; if (!this.auto || this.lite || d > 2500 || document.hidden) return; if (f.n++ < 6) return; f.s += d; if (f.s < 3000) return; const ms = f.s / (f.n - 6), L = this.gfx.level; f.n = 6; f.s = 0;
    if (ms <= (this.calm ? 40 : 20)) { this.tried = 0; return; } if (L > 1) { this.tried ||= ms; this.level(L - 1); this.size(); return; }
    if (this.tried) { this.auto = false; if (ms > this.tried * .88) { this.level(3); this.size(); } this.tried = 0; }
  }
  /** Retrato de un personaje, dibujado con el mismo renderizador. */
  portrait(ch, pose, size = 168) {
    if (!this.ps) { this.ps = new T.Scene(); this.ps.add(new T.HemisphereLight('#ffffff', '#ffd9cc', 1.9)); const l = new T.DirectionalLight('#ffffff', 2.2); l.position.set(-2, 3, 5); this.ps.add(l); this.pa = new Avatar(); this.ps.add(this.pa.root); this.pc = new T.PerspectiveCamera(20, 1, .1, 20); }
    this.pa.build(ch); this.pa.pose(pose, 0, 0); const o = this.pa.joints, top = o.head[1] - o.low; this.pc.aspect = this.w / this.h; this.pc.position.set(0, top * .92, 2.55); this.pc.lookAt(0, top * .93, 0); this.pc.updateProjectionMatrix();
    this.ps.environment = this.scene.environment; this.ps.environmentIntensity = .4; this.r.setRenderTarget(null); this.ps.background = new T.Color(ch.kid ? '#a9ecff' : '#ffe59a'); this.r.render(this.ps, this.pc);
    const s = this.r.domElement, q = Math.min(s.width, s.height), c = document.createElement('canvas'); c.width = c.height = size; c.getContext('2d').drawImage(s, (s.width - q) / 2, (s.height - q) / 2, q, q, 0, 0, size, size); this.render(0); return c;
  }
  background(id) {
    if (!SCENES[id]) id = 'rayos'; if (this.bg) this.bg.g.visible = false; const b = this.bg = getScene(id); if (this.bgId !== id) trimScenes(id, this.bgId); this.bgId = id; if (!b.g.parent) this.scene.add(b.g); b.g.visible = true;
    for (const m of this.burstBits) m.visible = !!b.rays; this.light(b); b.theme?.(...this.cols); this.show.crowd(!b.place);
  }
  /** Miniatura de un fondo; se dibuja y se restaura en el mismo fotograma. */
  /** Personaje de cuerpo entero con el fondo transparente: se dibuja sobre negro y sobre blanco, y la diferencia da la transparencia. */
  async figure(ch, pose) {
    if (!this.ps) this.portrait(ch, pose, 8); const a = this.pa; a.build(ch); await a.ready; a.pose(pose, 0, 0); this.pc.aspect = this.w / this.h; this.pc.position.set(0, 1.12, 7.4); this.pc.lookAt(0, 1.12, 0); this.pc.updateProjectionMatrix(); this.ps.environment = this.scene.environment; this.ps.environmentIntensity = .4;
    const s = this.r.domElement, shot = col => { this.ps.background.set(col); this.r.setRenderTarget(null); this.r.render(this.ps, this.pc); const h = s.height, w = Math.min(s.width, Math.round(h * .8)), c = document.createElement('canvas'); c.width = w; c.height = h; const q = c.getContext('2d', { willReadFrequently: true }); q.drawImage(s, (s.width - w) / 2, 0, w, h, 0, 0, w, h); return [c, q, q.getImageData(0, 0, w, h)]; };
    const [, , B] = shot('#000000'), [c, q, U] = shot('#ffffff'), b = B.data, u = U.data; for (let i = 0; i < b.length; i += 4) { const k = 255 - Math.max(u[i] - b[i], u[i + 1] - b[i + 1], u[i + 2] - b[i + 2]), o = k / 255 || 1; for (let j = 0; j < 3; j++) b[i + j] = Math.min(255, b[i + j] / o); b[i + 3] = Math.max(0, k); } q.putImageData(B, 0, 0); this.render(0); return c;
  }
  thumb(id, w = 320, h = 180) {
    const was = this.bgId, sh = this.shift, wt = this.want; this.background(id); this.shift = this.want = [0, 0, .8]; this.render(0); const c = document.createElement('canvas'); c.width = w; c.height = h;
    const s = this.r.domElement, k = Math.min(s.width / w, s.height / h); c.getContext('2d').drawImage(s, (s.width - w * k) / 2, (s.height - h * k) / 2, w * k, h * k, 0, 0, w, h); this.background(was); this.shift = sh; this.want = wt; this.render(0); return c;
  }
  size() { const c = this.r.domElement, w = c.clientWidth || 1, h = c.clientHeight || 1; this.w = w; this.h = h; this.r.setSize(w, h, false); this.cam.aspect = w / h; }
  /** x,y: fracción de pantalla que se desplaza el personaje; z: tamaño relativo. */
  /** Público, focos y cámara vivos, solo mientras se baila. */
  party(on) { this.show.start(on && !this.own, Math.max(0, (this.count - 1) / 2 * this.gap - .55)); }
  frame(x, y, z) { this.tight = false; this.want = [x, y, z]; }
  /** Encaja al personaje de cuerpo entero entre dos alturas de la pantalla, en píxeles. */
  fit(top, bottom, x = 0) { this.tight = true; const h = this.h, r = Math.max(.12, (bottom - top) / h); this.want = [x, (top + bottom) / 2 / h - .5, 1.32 * Math.max(1, .62 / this.cam.aspect) * r]; }
  burst(n = 60) { if (this.lite) n = Math.ceil(n / 4); let k = 0; for (const b of this.bits) { if (b.y > -1 || k++ >= n) continue; Object.assign(b, { x: (Math.random() - .5) * 2.4, y: .6 + Math.random(), z: (Math.random() - .3) * 1.2, vx: (Math.random() - .5) * 2.2, vy: 2 + Math.random() * 2.6, r: Math.random() * 6 }); } }
  render(dt, beat = 0) {
    if (MOZ) this.r.resetState(); // en Firefox la tarjeta se queda a veces con texturas de otra escena
    this.time += dt; this.pulse += (beat - this.pulse) * Math.min(1, dt * 14); this.u.t.value = this.time; this.u.k.value = this.pulse * this.pulse;
    const e = Math.min(1, dt * 5); this.shift = this.shift.map((v, i) => v + (this.want[i] - v) * e);
    const [sx, sy, z] = this.shift, narrow = Math.max(1, .62 / this.cam.aspect); // en pantallas estrechas, más lejos
    const [cz, cs] = this.show.cam; const need = this.count > 1 ? ((this.count - 1) * this.gap + 1.9) / (.536 * this.cam.aspect) : 0, D = Math.max(5.3 * narrow / z, need); this.D = D; if (this.view) { const { pos, look } = this.view; this.cam.position.set(pos[0], pos[1], pos[2] * Math.max(1, (this.view.still ? .9 : 1.15) / this.cam.aspect)); this.cam.lookAt(...look); } else { this.cam.position.set(Math.sin(this.time * .3) * .42 * cs * (this.own ? 1 : this.bg.sway || 1), 1.25 + Math.sin(this.time * .21) * .06, D * cz); this.cam.lookAt(0, .98, 0); }
    this.cam.fov = this.view ? 46 : 30; this.cam.setViewOffset(this.w, this.h, this.view ? 0 : -sx * this.w, this.view ? 0 : -sy * this.h, this.w, this.h); this.cam.updateProjectionMatrix();
    if (this.own) this.own.live?.(this.time, this.pulse); else this.bg.tick?.(this.time, this.pulse, this.show.on ? this.show : null); this.show.tick(this.time, dt, this.pulse, this.bgId, this.cols, this.lite); this.cast.forEach((a, i) => { if (!a.root.visible) return; const p = a.root.position, air = Math.max(0, p.y + (a.joints?.low || 0)); this.shadows[i].position.x = p.x; this.shadows[i].position.z = p.z; this.shadows[i].scale.setScalar((1 - Math.min(.6, air)) * (a.char.kid ? .75 : 1)); });
    this.bits.forEach((b, i) => { if (b.y > -1) { b.vy -= 5 * dt; b.vy = Math.max(-1.1, b.vy); b.x += b.vx * dt; b.vx *= .985; b.y += b.vy * dt; b.r += dt * 5; } M.compose(PV.set(b.x || 0, b.y, b.z || 0), Q.setFromEuler(E.set(b.r || 0, (b.r || 0) * .7, 0)), ONE); this.conf.setMatrixAt(i, M); }); this.conf.instanceMatrix.needsUpdate = true;
    if (GFX.real) { U.t.value = this.time; this.cam.layers.enable(1); this.gfx.render(this.scene, this.cam, this.sun, this.look); if (dt) this.pace(); } else this.r.render(this.scene, this.cam);
  }
}
function soft() { const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d'), q = g.createRadialGradient(64, 64, 0, 64, 64, 64); q.addColorStop(0, 'rgba(30,6,20,.55)'); q.addColorStop(1, 'rgba(30,6,20,0)'); g.fillStyle = q; g.fillRect(0, 0, 128, 128); return new T.CanvasTexture(c); }
const M = new T.Matrix4(), PV = new T.Vector3(), Q = new T.Quaternion(), E = new T.Euler(), ONE = new T.Vector3(1, 1, 1);

// Personaje 3D personalizable, movido por las direcciones de los huesos grabados.
import * as T from '../vendor/three.module.js';
import { solve } from './body.js';
import { locked } from './prizes.js';
import { GFX, fx } from './gfx.js';
import { PEOPLE, Rig, loadPerson } from './rig.js';
import { buildAnim, orient, express } from './anim.js';
import { Life } from './life.js';
import { hang, swing } from './sway.js';

export const OPTIONS = {
  skin: ['#ffe0c7', '#f3c19c', '#dea077', '#c17f55', '#99603c', '#704127', '#4b2a1a', '#7ad1ff'],
  hairColor: ['#1d1417', '#4a2a1a', '#8a4b22', '#d99a3d', '#f4dc8e', '#c7402b', '#ff5fa2', '#28c7bb'],
  hair: { corto: 'Corto', largo: 'Largo', afro: 'Afro', coleta: 'Coleta', monos: 'Moños', cresta: 'Cresta', rapado: 'Rapado', trenzas: 'Trenzas', fuego: 'Pelo de fuego' },
  top: { camiseta: 'Camiseta', sudadera: 'Sudadera', tirantes: 'Tirantes', lentejuelas: 'Lentejuelas' },
  bottom: { pantalon: 'Pantalón', corto: 'Corto', falda: 'Falda' },
  extra: { nada: 'Nada', gafas: 'Gafas', cascos: 'Cascos', gorra: 'Gorra', corona: 'Corona', orejas: 'Orejas de gato', alas: 'Alas', antifaz: 'Antifaz' },
  eyes: ['#6b4423', '#3a2416', '#a3702c', '#3f8a55', '#3576b8', '#7d8a96'],
  cloth: ['#ffffff', '#ffd23f', '#ff5a4f', '#ff5fa2', '#19c2b5', '#2f6bff', '#7a3cff', '#2b0b1e'],
};
export const DEFAULT_CHAR = { name: '', kid: false, skin: '#dea077', hair: 'afro', hairColor: '#1d1417', height: .5, build: .4, shoulders: .5, hips: .4, top: 'sudadera', topColor: '#ffd23f', bottom: 'pantalon', bottomColor: '#2f6bff', shoes: '#ffffff', glove: '#ff5fa2', extra: 'nada' };
const S = (id, name, kind, o) => P(id, name, kind, { style: 'anim', eyes: '#6b4423', ...o });
const P = (id, name, kind, o) => ({ ...DEFAULT_CHAR, id, name, kind, preset: true, ...o });
/** Personajes ya creados. */
export const PRESETS = [
  ...Object.entries(PEOPLE).map(([id, q]) => P('r-' + id, q.name, q.kind, { model: id, kid: q.kid, height: .5 })),
  S('a-vera', 'Vera', 'Adulta', { height: .55, build: .3, shoulders: .3, hips: .7, skin: '#f3c19c', hair: 'largo', hairColor: '#8a4b22', eyes: '#3f8a55', top: 'camiseta', topColor: '#19c2b5', bottom: 'pantalon', bottomColor: '#2b3a67', shoes: '#ffffff' }),
  S('a-bruno', 'Bruno', 'Adulto', { height: .8, build: .5, shoulders: .85, hips: .25, skin: '#dea077', hair: 'corto', hairColor: '#4a2a1a', top: 'sudadera', topColor: '#ff5a4f', bottom: 'pantalon', bottomColor: '#3b4a63', shoes: '#ffffff' }),
  S('a-zoe', 'Zoe', 'Niña', { kid: true, height: .6, build: .3, shoulders: .3, hips: .4, skin: '#99603c', hair: 'monos', hairColor: '#1d1417', eyes: '#3a2416', top: 'camiseta', topColor: '#ffd23f', bottom: 'falda', bottomColor: '#ff5fa2', shoes: '#ffffff', glove: '#ff5fa2' }),
  S('a-teo', 'Teo', 'Niño', { kid: true, height: .6, build: .35, shoulders: .45, hips: .3, skin: '#ffe0c7', hair: 'corto', hairColor: '#c7402b', eyes: '#3576b8', top: 'camiseta', topColor: '#2f6bff', bottom: 'corto', bottomColor: '#2b0b1e', shoes: '#ff5a4f' }),
  S('a-amaya', 'Amaya', 'Adulta', { height: .5, build: .65, shoulders: .4, hips: .9, skin: '#704127', hair: 'afro', hairColor: '#1d1417', eyes: '#3a2416', top: 'tirantes', topColor: '#ff5fa2', bottom: 'corto', bottomColor: '#2f6bff', shoes: '#ffd23f' }),
  S('a-omar', 'Omar', 'Adulto', { height: .65, build: .4, shoulders: .7, hips: .3, skin: '#4b2a1a', hair: 'rapado', hairColor: '#1d1417', eyes: '#3a2416', top: 'camiseta', topColor: '#ffffff', bottom: 'pantalon', bottomColor: '#7a3cff', shoes: '#19c2b5', glove: '#ffd23f', extra: 'gafas' }),
  P('leo', 'Leo', 'Niño', { kid: true, height: .5, build: .3, shoulders: .45, hips: .2, skin: '#f3c19c', hair: 'corto', hairColor: '#8a4b22', top: 'camiseta', topColor: '#19c2b5', bottom: 'corto', bottomColor: '#2f6bff', shoes: '#ff5a4f', glove: '#ffd23f', extra: 'gorra' }),
  P('luna', 'Luna', 'Niña', { kid: true, height: .4, build: .3, shoulders: .3, hips: .4, skin: '#99603c', hair: 'monos', hairColor: '#1d1417', top: 'camiseta', topColor: '#ffd23f', bottom: 'falda', bottomColor: '#ff5fa2', shoes: '#ffffff', glove: '#19c2b5' }),
  P('marco', 'Marco', 'Adulto', { height: .8, build: .55, shoulders: .95, hips: .25, skin: '#dea077', hair: 'corto', hairColor: '#1d1417', top: 'camiseta', topColor: '#ff5a4f', bottom: 'pantalon', bottomColor: '#2b0b1e', shoes: '#ffffff', glove: '#ffd23f' }),
  P('sofia', 'Sofía', 'Adulta', { height: .5, build: .3, shoulders: .25, hips: .85, skin: '#f3c19c', hair: 'largo', hairColor: '#c7402b', top: 'tirantes', topColor: '#7a3cff', bottom: 'pantalon', bottomColor: '#19c2b5', shoes: '#ffffff', glove: '#ffd23f' }),
  P('hugo', 'Hugo', 'Niño', { kid: true, height: .8, build: .5, shoulders: .5, hips: .3, skin: '#704127', hair: 'afro', hairColor: '#1d1417', top: 'sudadera', topColor: '#2f6bff', bottom: 'pantalon', bottomColor: '#ffd23f', shoes: '#ff5a4f', glove: '#ff5fa2', extra: 'gafas' }),
  P('ines', 'Inés', 'Adulta', { height: .7, build: .75, shoulders: .4, hips: .9, skin: '#704127', hair: 'coleta', hairColor: '#1d1417', top: 'sudadera', topColor: '#ff5fa2', bottom: 'corto', bottomColor: '#2b0b1e', shoes: '#ffd23f', glove: '#19c2b5', extra: 'cascos' }),
];
/** Aspecto de cada persona realista cuando se dibuja como muñeco (modo ligero). */
const L = (skin, hair, hairColor, top, topColor, bottom, bottomColor, shoes, more) => ({ skin, glove: skin, hair, hairColor, top, topColor, bottom, bottomColor, shoes, extra: 'nada', ...more });
const LOOKS = {
  emma: L('#f3c19c', 'coleta', '#d99a3d', 'camiseta', '#ff5fa2', 'pantalon', '#8fb4e0', '#c86bd0'), nico: L('#f3c19c', 'corto', '#4a2a1a', 'sudadera', '#2f6bff', 'pantalon', '#6f8fb0', '#8a8f98'), samu: L('#4b2a1a', 'rapado', '#1d1417', 'camiseta', '#e8743a', 'corto', '#6b6258', '#3a2f28'),
  laura: L('#f3c19c', 'coleta', '#f4dc8e', 'camiseta', '#f07a9c', 'pantalon', '#3a5f86', '#2b2226'), mei: L('#f3c19c', 'largo', '#1d1417', 'tirantes', '#8a3cb8', 'pantalon', '#2b2b2e', '#1d1d20'), clara: L('#f3c19c', 'largo', '#4a2a1a', 'camiseta', '#a3a3a3', 'pantalon', '#3a5f86', '#7a4a2a'), ana: L('#dea077', 'coleta', '#1d1417', 'tirantes', '#b8bcc4', 'pantalon', '#23262e', '#d8dade'),
  pablo: L('#f3c19c', 'corto', '#4a2a1a', 'camiseta', '#f2e6dc', 'corto', '#c8b07a', '#6b6f76'), ivan: L('#f3c19c', 'corto', '#4a2a1a', 'camiseta', '#8fc0f0', 'pantalon', '#2f3a50', '#1d1d20'), ramon: L('#f3c19c', 'rapado', '#8a7a6a', 'sudadera', '#74806f', 'pantalon', '#c8b88a', '#5a3522'), dani: L('#99603c', 'afro', '#1d1417', 'camiseta', '#f2f2f2', 'corto', '#1d1d20', '#1d1d20'),
};
const pick = a => a[Math.floor(Math.random() * a.length)];
const open = (kind, o) => Object.keys(o).filter(id => !locked(kind, id));
export const randomChar = (name, style) => ({ name, ...(style ? { style, eyes: pick(OPTIONS.eyes) } : {}), kid: Math.random() < .35, skin: pick(OPTIONS.skin), hair: pick(open('hair', OPTIONS.hair)), hairColor: pick(OPTIONS.hairColor), height: Math.random(), build: Math.random(), shoulders: Math.random(), hips: Math.random(), top: pick(open('top', OPTIONS.top)), topColor: pick(OPTIONS.cloth), bottom: pick(Object.keys(OPTIONS.bottom)), bottomColor: pick(OPTIONS.cloth), shoes: pick(OPTIONS.cloth), glove: pick(OPTIONS.cloth.slice(1, 7)), extra: pick(open('extra', OPTIONS.extra)) });

const ramp = new T.DataTexture(new Uint8Array([150, 150, 150, 255, 215, 215, 215, 255, 255, 255, 255, 255]), 3, 1); ramp.magFilter = ramp.minFilter = T.NearestFilter; ramp.needsUpdate = true;
let seq; const sequins = () => { if (seq) return seq; const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d'); g.fillStyle = '#999'; g.fillRect(0, 0, 128, 128); for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) { const l = 55 + ((x * 37 + y * 61 + x * y * 7) % 46); g.fillStyle = `hsl(0 0% ${l}%)`; g.beginPath(); g.arc(x * 8 + (y % 2) * 4 + 2, y * 8 + 4, 3.8, 0, 7); g.fill(); } seq = new T.CanvasTexture(c); seq.wrapS = seq.wrapT = T.RepeatWrapping; seq.repeat.set(3, 2); seq.colorSpace = T.SRGBColorSpace; return seq; };
let fires; const LOOK = { mane: [.62, 0, { strand: .3, rim: .08 }], soft: [.86, 0, { weave: .22, rim: .3 }], cloth: [.88, 0, { weave: 1, rim: .3 }], skin: [.52, 0, { skin: 1, rim: .2 }], hair: [.55, 0, { strand: 1, rim: .35 }], rubber: [.34, 0, { rim: .4 }], gloss: [.1, 0, { rim: .1 }], metal: [.16, 1, { rim: .3 }] };
const real = (color, k) => { const [roughness, metalness, o] = LOOK[k]; return fx(new T.MeshStandardMaterial({ color, roughness, metalness }), o); };
const outline = new T.MeshBasicMaterial({ color: '#2b0b1e', side: T.BackSide });
outline.onBeforeCompile = s => { s.vertexShader = s.vertexShader.replace('#include <begin_vertex>', 'vec3 transformed = position + normalize(normal) * 0.011;'); };

const Y = new T.Vector3(0, 1, 0), v1 = new T.Vector3(), v2 = new T.Vector3(), m4 = new T.Matrix4(), V = a => new T.Vector3(...a);

/** El muñeco que sustituye a una persona realista lleva sus mismos colores. */
const lookOf = c => c.model ? { ...c, ...LOOKS[c.model], ...(c.wearA ? { topColor: c.wearA } : {}), ...(c.wearB ? { bottomColor: c.wearB } : {}) } : c;
const SKIRT = { len: .3, max: .28, k: 170, c: 13, back: false, hang: .7 };
export class Avatar {
  /** live: se mueve en el escenario, con peso e inercia; si no, es un retrato quieto. */
  constructor(live = false) { this.root = new T.Group(); this.turn = 0; this.life = live ? new Life() : null; }
  /** Las personas realistas se descargan aparte: hasta que llegan, no se dibuja nada. En modo ligero se usa el muñeco. */
  build(c) {
    const me = ++this.turn; this.rig?.dispose(); this.rig = null; this.toy(lookOf(c)); this.char = c; this.waiting = false; if (!c.model || !GFX.real) return; this.root.clear(); this.waiting = true;
    this.ready = loadPerson(c.model).then(d => { if (me !== this.turn) return; this.waiting = false; this.rig = new Rig(d, { a: c.wearA, b: c.wearB }); this.d = this.rig.size((.93 + c.height * .14)); this.parts = {}; this.root.add(this.rig.root); if (this.args) this.pose(...this.args); }).catch(() => { if (me === this.turn) { this.waiting = false; this.toy(lookOf(c)); this.char = c; if (this.args) this.pose(...this.args); } });
  }

  toy(c) {
    this.root.traverse(o => { o.geometry?.dispose(); if (o.material && o.material !== outline && o.material !== fires) o.material.dispose(); });
    this.root.clear(); this.char = c; this.eyes = this.fingers = this.mouth = this.sway = null;
    const kid = c.kid, h = (.9 + c.height * .2) * (kid ? .66 : 1), fat = (.84 + c.build * .5) * (kid ? .84 : 1), wide = kid ? .76 : 1, mats = {};
    const mat = col => { const k = col === c.skin && mat.k !== 'metal' ? 'skin' : mat.k; return mats[k + col] ||= GFX.real ? real(col, k) : new T.MeshToonMaterial({ color: col, gradientMap: ramp }); }; mat.k = 'cloth';
    const d = this.d = { torso: .47 * h, shoulder: (.15 + c.shoulders * .06 + c.build * .015) * wide, hip: (.075 + c.hips * .035 + c.build * .01) * wide, upArm: .26 * h, foreArm: .24 * h, hand: .05, thigh: .42 * h, shin: .42 * h, foot: kid ? .1 : .13, ankle: kid ? .062 : .075, neck: kid ? .05 : .075, head: .13 };
    const mesh = (geo, col, parent = this.root, line = true) => { const m = new T.Mesh(geo, mat(col)); m.castShadow = true; m.receiveShadow = line; if (line && !GFX.real) m.add(new T.Mesh(geo, outline)); parent.add(m); return m; };
    if (c.style === 'anim') return buildAnim(this, c, { mesh: (g, col, par, l) => { const m = mesh(g, col, par, false); m.receiveShadow = l !== false; return m; }, mat, extras: { sequins: tc => this.shiny(tc), wings: L => this.wings(c, mesh, L), fire: () => this.fire(mesh), head: () => { mat.k = 'hair'; this.extras(c, mesh, mat, this.ball(mesh)); } } });
    const lathe = pts => new T.LatheGeometry(pts.map(p => new T.Vector2(...p)), 22);
    // cápsula cónica de longitud L (origen en el extremo A, +Y hacia B)
    const limb = (L, r0, r1) => {
      const p = []; for (let i = 0; i <= 6; i++) { const a = -Math.PI / 2 + i / 6 * Math.PI / 2; p.push([Math.max(.0001, r0 * Math.cos(a)), r0 * Math.sin(a)]); }
      for (let i = 0; i <= 6; i++) { const a = i / 6 * Math.PI / 2; p.push([Math.max(.0001, r1 * Math.cos(a)), L + r1 * Math.sin(a)]); }
      return lathe(p);
    };
    const S = this.parts = {}, seg = (n, a, b, L, r0, r1, col) => { S[n] = { a, b, m: mesh(limb(L, r0, r1), col) }; };
    const { skin, topColor: tc, bottomColor: bc } = c, F = fat;
    for (const s of ['L', 'R']) {
      const long = c.top === 'sudadera';
      seg('ua' + s, 'sh' + s, 'el' + s, d.upArm, .052 * F, .043 * F, long ? tc : skin);
      seg('fa' + s, 'el' + s, 'wr' + s, d.foreArm, .043 * F, .034 * F, skin);
      if (long) seg('fs' + s, 'el' + s, 'wr' + s, d.foreArm * .8, .05 * F, .05 * F, tc);
      if (c.top === 'camiseta' || c.top === 'lentejuelas') seg('us' + s, 'sh' + s, 'el' + s, d.upArm * .5, .062 * F, .062 * F, tc);
      mat.k = 'rubber'; seg('ha' + s, 'wr' + s, 'ha' + s, d.hand, .046, .052, skin); mat.k = 'cloth';
      const pant = c.bottom === 'pantalon';
      seg('th' + s, 'hip' + s, 'kn' + s, d.thigh, .082 * F, .058 * F, pant ? bc : skin);
      seg('sn' + s, 'kn' + s, 'an' + s, d.shin, .055 * F, .04 * F, skin);
      if (pant) seg('sp' + s, 'kn' + s, 'an' + s, d.shin * .82, .06 * F, .058 * F, bc);
      if (c.bottom === 'corto') seg('ts' + s, 'hip' + s, 'kn' + s, d.thigh * .55, .092 * F, .084 * F, bc);
      mat.k = 'rubber'; seg('ft' + s, 'an' + s, 'to' + s, d.foot, .058, .048, c.shoes); mat.k = 'cloth';
    }
    // torso
    const w = d.shoulder + .015, hp = d.hip + .075 * F, belly = Math.max((.105 * F + c.build * .05) * (kid ? .92 : 1), hp * .82), L = d.torso;
    this.torso = new T.Group(); this.root.add(this.torso);
    const body = mesh(lathe([[.0001, L * .1], [hp * .8, L * .1], [hp * .97, L * .16], [belly, L * .42], [w * .84, L * .72], [w * .9, L * .86], [w * .74, L * .98], [.055, L * 1.05], [.0001, L * 1.06]]), tc, this.torso); body.scale.z = .66 + c.build * .12;
    if (c.top === 'lentejuelas') { const q = this.shiny(tc); body.material = q; for (const s of ['L', 'R']) S['us' + s].m.material = q; }
    if (c.extra === 'alas') this.wings(c, mesh, L);
    const pel = mesh(lathe([[.0001, -.09], [hp * .55, -.085], [hp * .92, -.02], [hp, L * .08], [hp * .97, L * .2], [.0001, L * .2]]), bc, this.torso); pel.scale.z = .74 + c.build * .1;
    if (c.bottom === 'falda') { const k = mesh(lathe([[hp * .9, L * .02], [hp * 1.6, -.235], [hp * 1.72, -.225], [hp * 1.72, -.2], [hp * 1.12, L * .05], [hp * .98, L * .2]]), bc, this.torso); k.scale.z = .85; hang(this, this.torso, [0, L * .1, 0], [k], SKIRT); }
    if (c.top === 'sudadera') { const hood = mesh(new T.TorusGeometry(.075, .032, 10, 24), tc, this.torso); hood.position.set(0, L * 1.02, -.015); hood.rotation.x = Math.PI / 2 - .25; }
    seg('nk', 'chest', 'neck', d.neck + .03, .044 * F, .042 * F, skin);
    mat.k = 'hair'; this.buildHead(c, mesh, mat);
    this.shadow = null;
  }

  shiny(tc) { return GFX.real ? fx(new T.MeshStandardMaterial({ color: tc, map: sequins(), bumpMap: sequins(), bumpScale: 3, metalness: .85, roughness: .24 }), { rim: .5 }) : new T.MeshToonMaterial({ color: tc, gradientMap: ramp, map: sequins() }); }
  wings(c, mesh, L) { const kid = c.kid; for (const s of [-1, 1]) for (const [x, y, r, sx, sy] of [[.17, .92, -.7, .5, 1.5], [.21, .7, -1.15, .45, 1.25], [.17, .52, -1.6, .4, .95]]) { const f = mesh(new T.SphereGeometry(.14 * (kid ? .8 : 1), 18, 12), c.glove, this.torso); f.position.set(s * x * (kid ? .85 : 1), L * y, -.14); f.rotation.z = s * r; f.scale.set(sx, sy, .22); } }
  fire(mesh) { for (let i = 0; i < 13; i++) { const a = i / 12 * 6.283, q = i ? .075 : 0, k = mesh(new T.ConeGeometry(.042, i ? .15 : .21, 10), i % 2 ? '#ffd23f' : '#ff5a1f', this.head); if (GFX.real) { fires ||= fx(new T.MeshStandardMaterial({ color: '#401000', roughness: 1 }), { fire: 1 }); k.material = fires; k.castShadow = false; } k.position.set(Math.cos(a) * q, .17 - q * .35, Math.sin(a) * q - .02); k.rotation.set(Math.sin(a) * q * 5, 0, -Math.cos(a) * q * 5); } }
  ball(mesh) { return (r, col, x = 0, y = 0, z = 0, sx = 1, sy = 1, sz = 1, line = true) => { const m = mesh(new T.SphereGeometry(r, 24, 18), col, this.head, line); m.position.set(x, y, z); m.scale.set(sx, sy, sz); return m; }; }
  buildHead(c, mesh, mat) {
    const H = this.head = new T.Group(); this.root.add(H);
    const sph = this.ball(mesh);
    sph(.128, c.skin, 0, 0, 0, 1, 1.12, 1);
    for (const s of [-1, 1]) {
      sph(.028, c.skin, s * .127, -.01, 0); mat.k = 'gloss';
      sph(.0165, '#2b0b1e', s * .046, .008, .121, 1, 1.5, .5, false); sph(.0055, '#ffffff', s * .046 + .005, .018, .131, 1, 1, .5, false);
      mat.k = 'hair'; const b = sph(.02, c.hairColor, s * .048, .052, .113, 1.2, .3, .5, false); b.rotation.z = -s * .15;
    }
    sph(.013, c.skin, 0, -.02, .13, 1, .9, .8);
    const mouth = mesh(new T.TorusGeometry(.034, .0065, 8, 18, Math.PI), '#2b0b1e', H, false); mouth.position.set(0, -.042, .116); mouth.rotation.set(-.25, 0, Math.PI);
    const hc = c.hairColor, cap = (r, y, z, open) => { const m = mesh(new T.SphereGeometry(r, 26, 16, 0, Math.PI * 2, 0, open), hc, H); m.position.set(0, y, z); m.rotation.x = -.42; m.material.side = T.DoubleSide; return m; };
    const hat = c.extra === 'gorra';
    if (c.hair === 'rapado') cap(.1335, .012, -.002, 1.35);
    if (c.hair === 'corto') { cap(.142, .015, -.004, 1.55); if (!hat) for (let i = 0; i < 5; i++) sph(.042, hc, -.07 + i * .036, .118 + Math.sin(i / 4 * 3.14) * .018, .062); }
    if (c.hair === 'afro') { sph(.165, hc, 0, hat ? .02 : .075, -.045, 1.12, hat ? .85 : 1, .95); for (const s of [-1, 1]) sph(.08, hc, s * .125, .02, -.035); }
    if (c.hair === 'largo') { cap(.143, .014, -.004, 1.55); const b = [sph(.13, hc, 0, -.09, -.065, 1.08, 1.5, .55)]; for (const s of [-1, 1]) b.push(sph(.045, hc, s * .118, -.085, .012, .8, 2.6, 1)); hang(this, H, [0, .03, -.05], b, { max: .4, len: .3 }); }
    if (c.hair === 'coleta') { cap(.142, .014, -.004, 1.55); sph(.04, c.glove, 0, .1, -.13); hang(this, H, [0, .1, -.15], [sph(.06, hc, 0, .05, -.2, .9, 1.7, .9), sph(.045, hc, 0, -.07, -.215, .8, 1.6, .8)], { len: .22, k: 120, c: 8 }); }
    if (c.hair === 'monos') { cap(.142, .014, -.004, 1.55); for (const s of [-1, 1]) sph(.066, hc, s * .105, .145, -.03); }
    if (c.hair === 'cresta') { cap(.133, .012, -.002, 1.3); if (!hat) for (let i = 0; i < 6; i++) { const a = -.5 + i * .42; sph(.045, hc, 0, Math.cos(a) * .165, Math.sin(-a) * .15 + .01, .55, 1.25, 1.1); } }
    if (c.hair === 'trenzas') { cap(.142, .014, -.004, 1.55); for (const s of [-1, 1]) { const b = []; for (let i = 0; i < 5; i++) b.push(sph(.04 - i * .003, hc, s * (.128 + i * .006), -.06 - i * .052, -.02, 1, .95, 1)); b.push(sph(.022, c.glove, s * .152, -.31, -.02)); hang(this, H, [s * .125, -.03, -.02], b, { len: .26, max: .6, k: 110, c: 8 }); } }
    if (c.hair === 'fuego') { cap(.14, .014, -.004, 1.5); this.fire(mesh); }
    this.extras(c, mesh, mat, sph);
  }
  extras(c, mesh, mat, sph) {
    const H = this.head, hc = c.hairColor, hat = c.extra === 'gorra';
    const up = c.hair === 'afro' ? .075 : c.hair === 'fuego' ? .03 : 0;
    if (c.extra === 'corona') { mat.k = 'metal'; const b = mesh(new T.CylinderGeometry(.108, .1, .05, 26, 1, true), '#ffc21a', H); b.position.y = .145 + up; b.material.side = T.DoubleSide; for (let i = 0; i < 7; i++) { const a = i / 7 * 6.283 + .22, k = mesh(new T.ConeGeometry(.026, .075, 8), '#ffc21a', H); k.position.set(Math.cos(a) * .102, .2 + up, Math.sin(a) * .102); sph(.013, c.glove, Math.cos(a) * .104, .242 + up, Math.sin(a) * .104, 1, 1, 1, false); } }
    if (c.extra === 'orejas') for (const s of [-1, 1]) { const k = mesh(new T.ConeGeometry(.05, .11, 14), hc, H); k.position.set(s * .085, .165 + up, -.005); k.rotation.z = -s * .38; k.scale.z = .55; const q = mesh(new T.ConeGeometry(.028, .066, 12), '#ff9ec4', H, false); q.position.set(s * .085, .157 + up, .021); q.rotation.z = -s * .38; q.scale.z = .4; }
    mat.k = 'gloss'; if (c.extra === 'antifaz') { for (const s of [-1, 1]) { const g = sph(.05, c.glove, s * .05, .01, .1, 1.15, .78, .42, false); g.rotation.y = s * .3; const t = mesh(new T.ConeGeometry(.02, .06, 10), c.glove, H, false); t.position.set(s * .108, .045, .088); t.rotation.z = -s * .9; } sph(.02, c.glove, 0, .008, .125, 1.4, .8, .4, false); }
    if (c.extra === 'gafas') { for (const s of [-1, 1]) { const g = mesh(new T.TorusGeometry(.037, .008, 8, 24), c.glove, H, false); g.position.set(s * .05, .008, .13); g.rotation.y = s * .18; } const b = mesh(new T.CylinderGeometry(.006, .006, .03), c.glove, H, false); b.rotation.z = Math.PI / 2; b.position.set(0, .014, .137); }
    if (c.extra === 'cascos') { const b = mesh(new T.TorusGeometry(c.hair === 'afro' ? .2 : .158, .014, 10, 30, Math.PI), c.glove, H); b.position.y = .01; for (const s of [-1, 1]) sph(.05, c.glove, s * .15, -.005, 0, .6, 1, 1); }
    mat.k = 'cloth'; if (hat) { const k = mesh(new T.SphereGeometry(.153, 26, 14, 0, Math.PI * 2, 0, 1.45), c.glove, H); k.position.y = .03; k.rotation.x = -.12; k.material.side = T.DoubleSide; const b = mesh(new T.CylinderGeometry(.12, .12, .018, 24), c.glove, H); b.position.set(0, .075, .15); b.scale.z = 1.15; b.rotation.x = .1; }
  }

  /** away: de espaldas, conservando la derecha en su sitio (para correr hacia el fondo). */
  pose(p, x = 0, y = 0, away = false, z = 0, grip = true) {
    this.args = [p, x, y, away, z, grip]; const life = this.life, o = solve(life ? life.filter(p, x) : p, this.d); if (away) { const seen = new Set(); for (const k in o) { const v = o[k]; if (Array.isArray(v) && !seen.has(v)) { seen.add(v); v[2] *= -1; } } for (const k of ['shDir', 'hipDir', 'headX']) o[k] = o[k].map(q => -q); }
    if (life) { const s = life.apply(o, this.d, x, y, z, grip); x += s[0]; z += s[1]; }
    const g = this.root, dt = life?.dt || 0; this.joints = o; if (this.rig) { o.low = this.rig.pose(o, away, life); g.position.set(x, y - o.low, z); this.rig.sway(dt); return; }
    g.position.set(x, y - o.low, z);
    for (const k in this.parts) { const s = this.parts[k], a = v1.set(...o[s.a]), b = v2.set(...o[s.b]); s.m.position.copy(a); if (s.o) { orient(s, o, away); continue; } s.m.quaternion.setFromUnitVectors(Y, b.sub(a).normalize()); }
    if (this.eyes) express(this, life);
    const basis = (obj, X, U) => { const u = V(U).normalize(), z = V(X).cross(u).normalize(), xx = u.clone().cross(z); obj.quaternion.setFromRotationMatrix(m4.makeBasis(xx, u, z)); };
    basis(this.torso, o.shDir.map((q, i) => q + o.hipDir[i] * .6), o.up); this.torso.position.set(...o.pelvis);
    basis(this.head, o.headX, o.headY); this.head.position.set(...o.head); if (life) { this.torso.scale.set(1 + life.breath * .006, 1, 1 + life.breath * .016); swing(this, dt); }
  }
}

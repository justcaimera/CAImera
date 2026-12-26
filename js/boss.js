// Jefe final: todos juntos contra un monstruo gigante. Golpes, esquivas y un remate a la vez.
import * as T from '../vendor/three.module.js';
import { kit, tex, lam, flat, fill, grain, grad } from './scenes.js';
import { GFX, hot } from './gfx.js';
import { renderLoop, beep, sfx } from './music.js';
import { say as speak } from './voice.js';
import { open, clamp, pick, BOX, BALL, FLAT, thud, clap, heart } from './arena.js';

const UP = new T.Vector3(0, 1, 0), CONE = new T.ConeGeometry(1, 2, 14), LIMB = new T.CylinderGeometry(.19, .15, 1, 14);
class Beast {
  constructor(par) {
    const g = this.g = new T.Group(); par.add(g); this.skin = lam({ color: '#7a3fd0', roughness: .65, fx: { rock: .8 } }); const belly = lam({ color: '#e9b36a', roughness: .8, fx: { rock: .5 } }), horn = lam({ color: '#fff0d0', roughness: .4 }), dark = lam({ color: '#2b0b1e', roughness: .5 }), white = lam({ color: '#ffffff', roughness: .25 }), hoof = lam({ color: '#4a2470', roughness: .8 });
    const add = (geo, m, x, y, z, s, to) => { const q = new T.Mesh(geo, m); q.position.set(x, y, z); Array.isArray(s) ? q.scale.set(...s) : q.scale.setScalar(s); q.castShadow = q.receiveShadow = true; to.add(q); return q; };
    for (const s of [-1, 1]) add(BALL, hoof, s * .62, .24, .12, [.46, .3, .6], g); const b = this.b = new T.Group(); b.position.y = 1.35; g.add(b); add(BALL, this.skin, 0, 0, 0, [1.3, 1.22, 1.02], b); add(BALL, belly, 0, -.22, .34, [.92, .84, .76], b); for (let i = 0; i < 5; i++) add(CONE, horn, 0, .95 - i * .36, -.72 - .3 * Math.sin(i / 4 * Math.PI), [.13, .2, .13], b).rotation.x = -1.1 - i * .2;
    const h = this.h = new T.Group(); h.position.set(0, 1.18, .3); b.add(h); add(BALL, this.skin, 0, .2, 0, [.92, .74, .74], h); add(BALL, this.skin, 0, -.12, .2, [.78, .42, .66], h); this.mouth = add(BALL, dark, 0, -.14, .6, [.52, .17, .3], h); for (let i = 0; i < 6; i++) { const X = (i - 2.5) * .165; add(CONE, horn, X, -.05 + Math.abs(i - 2.5) * .012, .86 - Math.abs(X) * .3, [.05, .07, .04], h).rotation.x = Math.PI; }
    for (const s of [-1, 1]) { add(CONE, horn, s * .74, .9, -.05, [.21, .58, .21], h).rotation.z = -s * .5; add(BALL, this.skin, s * .92, .22, -.1, [.2, .3, .12], h); }
    this.eyeM = flat({ color: hot('#ffe14a', 1.8) }); this.eyes = [-1, 1].map(s => { const e = new T.Group(); e.position.set(s * .34, .32, .6); h.add(e); add(BALL, white, 0, 0, 0, [.22, .24, .14], e); add(BALL, this.eyeM, 0, -.02, .09, [.12, .14, .07], e); add(BALL, dark, 0, -.02, .14, [.05, .09, .04], e); const l = add(BALL, this.skin, 0, .19, .06, [.29, .15, .19], e); l.rotation.z = s * .42; return l; });
    this.arm = {}; for (const [k, s] of [['L', -1], ['R', 1]]) { add(BALL, this.skin, s * 1.16, .5, .1, .36, b); const r = add(LIMB, this.skin, 0, 0, 0, 1, b), f = new T.Group(); b.add(f); add(BALL, this.skin, 0, 0, 0, [.42, .4, .42], f); for (let i = -1; i <= 1; i++) add(CONE, horn, i * .2, -.05, .4, [.07, .13, .07], f).rotation.x = Math.PI / 2; this.arm[k] = { s, r, f, p: [s * 1.55, -.3, .5] }; this.reach(k, this.arm[k].p); }
  }
  reach(k, p, u = 1) { const a = this.arm[k]; a.p = a.p.map((v, i) => v + (p[i] - v) * u); const v = new T.Vector3(a.s * 1.16, .5, .1), w = new T.Vector3(...a.p), d = w.clone().sub(v); a.f.position.copy(w); a.r.position.copy(v).addScaledVector(d, .5); a.r.scale.y = d.length(); a.r.quaternion.setFromUnitVectors(UP, d.normalize()); }
}
function cave(n) {
  const { g, put } = kit(), W = 9 + n; put(new T.PlaneGeometry(70, 34), flat({ map: grad([0, '#1c0a2e'], [.55, '#5a1a3a'], [1, '#ff7a2f']) }), 0, 9, -17, { cast: false, recv: false });
  put(new T.PlaneGeometry(60, 40), lam({ map: tex(512, 512, (q, w, h) => { fill(q, w, h, '#4b3350'); grain(q, w, h, 12000, ['#2a1830', '#7c5a7a'], .3, 5); q.lineWidth = 5; for (let i = 0; i < 9; i++) { q.strokeStyle = i % 3 ? '#2a1830' : '#ff8a2f'; q.beginPath(); let X = i * 60, Y = 0; q.moveTo(X, Y); while (Y < h) { X += Math.sin(i * 7 + Y) * 34; Y += 42; q.lineTo(X, Y); } q.stroke(); } }, 7, 5), fx: { ground: .8 }, roughness: .9 }), 0, 0, -8, { cast: false, rot: FLAT });
  const lava = flat({ map: tex(256, 256, (q, w, h) => { fill(q, w, h, '#ff6a1a'); grain(q, w, h, 2600, ['#ffd24a', '#c92a0a'], .55, 14); }, 4, 1), color: hot('#ffffff', 1.5) }); for (const s of [-1, 1]) put(new T.PlaneGeometry(5, 30), lava, s * (W * .5 + 3.6), .015, -9, { cast: false, recv: false, rot: FLAT }); put(new T.PlaneGeometry(40, 2.6), lava, 0, .02, -9.4, { cast: false, recv: false, rot: FLAT });
  const rock = lam({ color: '#5c3d63', roughness: 1, fx: { rock: 1 } }); for (let i = 0; i < 22; i++) { const s = i % 2 ? 1 : -1, z = -13 + (i >> 1) * 1.25, k = 1 + (i * 7 % 5) * .34; put(BALL, rock, s * (W * .5 + 6.6 + (i * 3 % 4) * .6), k * .5, z, { sc: [k * 1.2, k * 1.7, k] }); } for (let i = -4; i <= 4; i++) put(CONE, rock, i * 3.1, 1.4 + (i * i % 3) * .5, -12.6, { sc: [1.7, 1.9 + (i * i % 3) * .5, 1.3] });
  for (const s of [-1, 1]) { put(new T.CylinderGeometry(.09, .13, 1.7, 10), lam({ color: '#3a2030' }), s * (W * .5 + .4), .85, -3.4); put(BALL, flat({ color: hot('#ffb03a', 3) }), s * (W * .5 + .4), 1.95, -3.4, { sc: [.2, .36, .2], cast: false, recv: false }); }
  return { g, put, lava, fog: ['#5a1a3a', 16, 44], sun: ['#ffd9b0', 3.1, [-4, 8, 6]], amb: ['#ffd6e8', '#7a3050', GFX.real ? 2.5 : 1.8], look: { fogC: '#ff7a3a', fogK: [.006, .3, 10], sunAt: [0, 6, -20], shafts: 0, exposure: .95 } };
}
export function bossMode(x) {
  const what = { id: 'jefe', mode: 'jefe', name: 'Jefe final', cat: 'accion', how: 'Todos en el mismo equipo. Esquivad los ataques, golpead cuando se quede sin defensa y rematadlo con los brazos arriba, todos a la vez.' }, HIT = { facil: 9, normal: 6.5, dificil: 5 }, TELE = { facil: 1.6, normal: 1.3, dificil: 1.05 }, LIFE = 6, MAX = 170, TONE = ['#7a3fd0', '#e07a1f', '#d42a3a'];
  const TELL = { L: ['A la derecha →', 'Da un paso a la derecha'], R: ['← A la izquierda', 'Da un paso a la izquierda'], C: ['¡Agachaos!', 'Agáchate'], J: ['¡Saltad!', 'Salta'] };
  async function start() {
    const music = await renderLoop('jefe'), n = x.players().length, w = cave(n), L = n === 1 ? 0 : 1.6, X = i => (i - (n - 1) / 2) * L, solo = n === 1, Z = -3.9;
    const A = open(x, what, start, { world: w, view: { pos: [solo ? .5 : 0, 2.5, [4.6, 4.9, 5.7, 6.8][n - 1]], look: [0, 1.55, -3] }, music, name: 'Jefe final', wait: solo ? 'Esquiva sus ataques y golpea cuando se quede sin defensa' : 'Vais todos juntos. Esquivad y golpead a la vez', hold: 1.4, tick, stop: () => x.$('bossBar')?.remove() }), { ps, say, card, G } = A;
    const B = new Beast(w.g); B.g.position.set(0, 0, Z); const ring = new T.Mesh(new T.TorusGeometry(1, .07, 8, 60), new T.MeshBasicMaterial({ color: '#ffd23f', transparent: true })); ring.rotation.x = Math.PI / 2; ring.visible = false; w.g.add(ring);
    const bar = x.el('div', { id: 'bossBar' }, x.el('i')); x.$('bossBar')?.remove(); x.$('game').append(bar);
    let ph = 'wait', stage = 0, hp = 100, life = LIFE, till = .6, kind = '', TT = 0, left = 0, shake = -9, held = 0, over = 0, win = false, now = 0, endT = 0, last = ''; ps.forEach(p => { p.hits = p.dodged = 0; p.hurt = -9; p.m.on.punch = q => punch(p, q); }); const all = s => A.big(s), slow = () => Math.max(...ps.map(p => TELE[p.lv])) * (1 - stage * .1);
    G.info = () => ({ ph, kind, T: TT, stage, hp, life });
    const openUp = (t, d = 4.4) => { ph = 'open'; till = t + d; all(solo ? '¡PEGA!' : '¡PEGAD!'); speak(solo ? '¡Ahora, pega!' : '¡Ahora, pegad!', { gap: 6 }); };
    function attack(t) { do kind = pick(['L', 'R', 'C', 'J']); while (kind === last); last = kind; ph = 'tele'; TT = t + slow(); beep(0, { L: 300, R: 340, C: 220, J: 440 }[kind], .14, .14); const s = TELL[kind][0].replace(solo ? 'Agachaos' : '~', 'Agáchate').replace(solo ? 'Saltad' : '~', 'Salta'); A.big(s); speak(s.replace(/[←→]/g, ''), { now: true }); }
    function punch(p, q) { if (over || q.t < 0 || ph !== 'open') return; p.hits++; hp -= HIT[p.lv] / n; shake = now; B.push = q.side; thud(.8); if (p.hits % 4 === 0) say(p, 'super', `¡${p.hits} GOLPES!`); if (hp <= 0) { hp = 0; ph = 'last'; held = 0; till = now + 8; all(solo ? '¡Brazos arriba!' : '¡Todos con los brazos arriba!'); speak(solo ? '¡Brazos arriba para rematar!' : '¡Todos con los brazos arriba, a la vez!', { now: true }); sfx.gold(); } }
    function resolve(t) {
      let bad = 0; for (const p of ps) { const m = p.m, k = { L: m.at.right, R: m.at.left, C: m.duckAt, J: m.jumpAt }[kind]; if (k > TT - .6 || kind !== 'J' && kind !== 'C' && m.duckAt > TT - .35) { p.dodged++; say(p, 'super', '¡ESQUIVADO!'); } else { bad++; p.hurt = t; life -= 1 / n; say(p, 'miss', '¡AY!', TELL[kind][1]); } }
      if (bad) thud(1.4); else sfx.hit(4, .7); left--; if (life <= .01) { over = t + 2.4; endT = t; all('¡Os ha vencido!'.replace(solo ? 'Os' : '~', 'Te')); sfx.miss(); return; } if (left > 0) { ph = 'wait'; till = t + .75; } else openUp(t);
    }
    function tick(t, dt) {
      now = t;
      if (over && t > over) return finish(); A.bar(over && win ? 1 : (stage + 1 - hp / 100) / 3); const lag = x.lag() + .14;
      if (!over && t > 0) {
        if (t > MAX) { over = t + 1.6; endT = t; all('¡Tiempo!'); } else if (ph === 'wait' && t > till) { if (left <= 0) left = 1 + stage; attack(t); } else if (ph === 'tele' && t > TT + lag) resolve(t); else if (ph === 'open' && t > till) { ph = 'wait'; till = t + .5; }
        else if (ph === 'last') { const up = ps.filter(p => p.m.at.arms > t - .3).length; held = up === n ? held + dt : Math.max(0, held - dt); A.hint(n > 1 ? `${up} de ${n} con los brazos arriba` : 'Mantenlos arriba'); if (held > .9) { A.hint(''); stage++; clap(2); x.stage.burst(120); sfx.prize(); shake = t; if (stage > 2) { win = true; stage = 2; over = t + 3; endT = t; all('¡DERROTADO!'); speak('¡Lo habéis conseguido!'.replace(solo ? 'habéis' : '~', 'has'), { now: true }); } else { hp = 100; ph = 'wait'; till = t + 2.6; left = 0; B.skin.color.set(TONE[stage]); all(stage === 1 ? '¡Se enfada!' : '¡Última fase!'); } } else if (t > till) { A.hint(''); hp = 25; ph = 'wait'; till = t + .6; all('¡Se recupera!'); } }
      }
      // monstruo: respira, avisa con el brazo, golpea, se marea o cae
      const u = TT - t, hit = ph === 'tele' ? clamp(1 - Math.abs(u) / .2, 0, 1) * (u < .2 ? 1 : 0) : 0, br = Math.sin(t * 2.4) * .04, sh = Math.max(0, 1 - (t - shake) * 5), dead = over && win ? clamp((t - endT) * .9, 0, 1) : 0, k = 1 - Math.exp(-dt * 11);
      B.g.position.set(Math.sin(t * .9) * .18 * (ph === 'open' ? .2 : 1), ph === 'tele' && kind === 'J' ? Math.max(0, Math.sin(clamp(1 - u / .7, 0, 1) * Math.PI)) * .8 : 0, Z); B.b.position.y = 1.35 + br - (ph === 'open' || ph === 'last' ? .12 : 0); B.b.rotation.set(-sh * .14 + (ph === 'open' ? .1 : 0) - dead * .3, sh * .2 * (B.push || 0), ph === 'last' ? Math.sin(t * 5) * .08 : 0); B.g.scale.setScalar(1 - dead * .98); B.g.rotation.y = dead * 9; B.h.rotation.set(ph === 'open' ? .22 : 0, 0, ph === 'open' || ph === 'last' ? Math.sin(t * 6) * .14 : 0); B.mouth.scale.y = .17 + .16 * (ph === 'tele' ? 1 : 0) + .02 * Math.sin(t * 5); B.eyeM.color.copy(hot(ph === 'tele' ? '#ff3020' : ph === 'open' || ph === 'last' ? '#9adfff' : '#ffe14a', 1.9)); B.eyes.forEach((l, i) => { l.position.y = ph === 'open' || ph === 'last' ? .09 : .17; });
      for (const q of ['L', 'R']) { const s = B.arm[q].s; let p = [s * 1.5, -.35 + br * 2, .55]; if (ph === 'tele') { if (kind === q) p = hit ? [s * .75, -.7, 3] : [s * 1.7, 1.5, -.2]; else if (kind === 'C') p = hit ? [s * .3, .45, 2.6] : [s * 2, .5, .1]; else if (kind === 'J') p = [s * 1.3, u < .1 ? -1.1 : 1.6, .7]; } else if (ph === 'open' || ph === 'last') p = [s * 1.35, -.95, .3]; B.reach(q, p, hit ? .6 : k); }
      const rg = kind === 'J' ? t - TT + .15 : 9; ring.visible = rg > 0 && rg < .7; if (ring.visible) { ring.scale.setScalar(1 + rg * 9); ring.position.set(0, .12, Z); ring.material.opacity = 1 - rg / .7; } bar.firstChild.style.transform = `scaleX(${clamp(hp / 100, 0, 1)})`;
      for (const p of ps) { const h = t - p.hurt; x.stage.stand(p.i, A.live(p), X(p.i) + clamp(p.m.off * .45, -.55, .55), h < .5 ? .12 * Math.sin(h / .5 * Math.PI) : 0, .2 + (h < .5 ? .5 * Math.sin(h / .5 * Math.PI) : 0) - clamp(p.walk.vfwd * .5, -.4, .3), !(over && win)); card(p, p.hits, heart(Math.max(0, Math.ceil(life - .01)), LIFE)); }
      x.$('gName').textContent = `Jefe final: fase ${stage + 1} de 3`;
    }
    function finish() {
      const s = win ? 6000 + 2500 * life / LIFE + 1500 * clamp(1 - (endT - 50) / 90, 0, 1) : (stage * 100 + 100 - hp) / 300 * 5500; ps.forEach(p => { p.score = Math.round(clamp(s, 0, 10000)); });
      A.end({ name: 'Jefe final', team: true, title: win ? '¡Jefe derrotado!' : '¡Casi lo tenéis!'.replace(solo ? 'tenéis' : '~', 'tienes'), rec: p => p.score, best: v => String(v).replace(/\B(?=(\d{3})+$)/g, '.'), tip: ps.map(p => `${n > 1 ? x.nameOf(p) + ': ' : ''}${p.hits} golpes y ${p.dodged} esquivas.`).join(' ') + (win ? ` Tiempo: ${Math.round(endT)} segundos.` : ` Llegasteis a la fase ${stage + 1} de 3.`.replace(solo ? 'Llegasteis' : '~', 'Llegaste')) });
    }
  }
  return { what, start, warm: () => renderLoop('jefe') };
}

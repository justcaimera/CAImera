// Más juegos del Espejo mágico: monstruo comilón, orquesta, caras divertidas, nieve y pintacaras.
// Como en magic.js, la imagen de la cámara solo se dibuja en la página: no se guarda ni se envía.
import { beep, sfx, audio, bpmOf } from './music.js';
import { say as speak } from './voice.js';
import { cam, detail, detailOn, setDetail, loadDetail, lookCloser } from './tracker.js';
import { clamp, rnd, pick, COLS, clap } from './arena.js';
import { mirror, mode, reach, circle, ring, label, starPath, night, TAU, INK, SP, EASY } from './magic.js';

const by = (lv, a) => a[{ facil: 0, normal: 1, dificil: 2 }[lv]], mix = a => a.map(v => [Math.random(), v]).sort((p, q) => p[0] - q[0]).map(v => v[1]);
const stroke = (g, w = .07) => { g.lineWidth = w; g.strokeStyle = INK; g.lineJoin = g.lineCap = 'round'; g.stroke(); }, oval = (g, x, y, a, b, c, r = 0) => { g.fillStyle = c; g.beginPath(); g.ellipse(x, y, a, b, r, 0, TAU); g.fill(); };
const put = (g, x, y, s, f, a = 0) => { g.save(); g.translate(x, y); g.rotate(a); g.scale(s, s); f(g); g.restore(); };

// ---------- Dale de comer al monstruo
const leaf = g => { oval(g, .22, -.88, .26, .12, '#3f9a41', -.5); stroke(g, .05); g.beginPath(); g.moveTo(0, -.7); g.lineTo(.04, -.98); stroke(g, .09); };
const FRUIT = {
  manzana: ['la manzana', 'rojo', g => { g.fillStyle = '#e8232f'; g.beginPath(); g.moveTo(0, -.62); g.bezierCurveTo(-.9, -1.02, -1.02, .3, -.38, .82); g.quadraticCurveTo(0, .7, .38, .82); g.bezierCurveTo(1.02, .3, .9, -1.02, 0, -.62); g.fill(); stroke(g); leaf(g); }],
  platano: ['el plátano', 'amarillo', g => { g.fillStyle = '#ffd91f'; g.beginPath(); g.moveTo(-.72, -.72); g.quadraticCurveTo(-.75, .72, .82, .48); g.quadraticCurveTo(.95, .2, .74, .08); g.quadraticCurveTo(-.2, .18, -.42, -.78); g.closePath(); g.fill(); stroke(g); oval(g, -.57, -.8, .13, .1, '#6b3418'); }],
  pera: ['la pera', 'verde', g => { g.fillStyle = '#4fbf3c'; g.beginPath(); g.moveTo(0, -.75); g.bezierCurveTo(-.5, -.75, -.3, -.2, -.62, .15); g.bezierCurveTo(-.98, .95, .98, .95, .62, .15); g.bezierCurveTo(.3, -.2, .5, -.75, 0, -.75); g.fill(); stroke(g); leaf(g); }],
  uvas: ['las uvas', 'morado', g => { leaf(g); for (const [x, y] of [[-.5, -.4], [0, -.45], [.5, -.4], [-.26, 0], [.26, 0], [0, .42]]) { circle(g, x, y, .31, '#8a35d6'); stroke(g, .05); oval(g, x - .1, y - .1, .07, .05, 'rgba(255,255,255,.7)'); } }],
  naranja: ['la naranja', 'naranja', g => { circle(g, 0, 0, .78, '#ff8614'); stroke(g); for (const [x, y] of [[-.3, .2], [.2, .35], [.3, -.1]]) oval(g, x, y, .04, .04, '#c85a00'); leaf(g); }],
  arandano: ['el arándano', 'azul', g => { circle(g, 0, 0, .74, '#2f5fe0'); stroke(g); g.fillStyle = '#173a9a'; starPath(g, 0, -.3, .3); g.fill(); oval(g, -.35, -.05, .12, .2, 'rgba(255,255,255,.4)', .4); }],
};
const cookie = path => g => { g.beginPath(); path(g); g.fillStyle = '#d9974f'; g.fill(); stroke(g); for (const [x, y] of [[-.25, .15], [.2, -.12], [.18, .32], [-.08, -.28]]) circle(g, x, y, .09, '#5a2d18'); };
const SHAPES = { circulo: ['una galleta redonda', cookie(g => g.arc(0, 0, .76, 0, TAU))], cuadrado: ['una galleta cuadrada', cookie(g => g.rect(-.68, -.68, 1.36, 1.36))], triangulo: ['una galleta de triángulo', cookie(g => { g.moveTo(0, -.85); g.lineTo(.88, .68); g.lineTo(-.88, .68); g.closePath(); })], estrella: ['una galleta de estrella', cookie(g => starPath(g, 0, 0, 1, 0, .5))] };
const NUM = ['', 'una', 'dos', 'tres', 'cuatro', 'cinco'];
/** Siguiente antojo: { say, sign, ok(comida), menu(n) }. */
export function craving(kind, lv) {
  const F = Object.keys(FRUIT), S = Object.keys(SHAPES), k = pick(F), s = pick(S), others = (a, no, n) => mix(a.filter(v => v !== no)).slice(0, n);
  if (kind === 'color') return { say: `¡Quiero algo de color ${FRUIT[k][1]}!`, sign: FRUIT[k][1], need: 1, want: k, menu: n => [k, ...others(F, k, n - 1)] };
  if (kind === 'forma') return { say: `¡Quiero ${SHAPES[s][0]}!`, sign: s, shape: true, need: 1, want: s, menu: n => [s, ...others(S, s, Math.min(3, n - 1))] };
  if (kind === 'cuenta') { const q = pick(lv === 'facil' ? [2, 3] : [2, 3, 4]), one = pick(['manzana', 'pera', 'naranja']); return { say: `¡Quiero ${NUM[q]} ${one}s!`, sign: `${q} ${one}s`, need: q, want: one, menu: n => [...Array(q > 2 ? 3 : 2).fill(one), ...others(F, one, Math.max(1, n - 3))] }; }
  return { say: `¡Quiero ${FRUIT[k][0]}!`, sign: FRUIT[k][0], need: 1, want: k, menu: n => [k, ...others(F, k, n - 1)] };
}
function monster(g, t, open, sad, col) {
  g.fillStyle = col; g.beginPath(); for (let i = 0; i <= 40; i++) { const a = i / 40 * TAU, r = 1 + .05 * Math.sin(a * 13 + t * 3); g.lineTo(Math.cos(a) * r, Math.sin(a) * r * 1.04); } g.closePath(); g.fill(); stroke(g, .06); for (const s of [-1, 1]) { g.fillStyle = '#ffd23f'; g.beginPath(); g.moveTo(s * .38, -.92); g.lineTo(s * .72, -1.42); g.lineTo(s * .78, -.68); g.closePath(); g.fill(); stroke(g, .05); }
  const bl = Math.sin(t * .9) > .985 ? .15 : 1; for (const s of [-1, 1]) { oval(g, s * .34, -.38, .27, .29 * bl, '#fff'); stroke(g, .045); if (bl === 1) { circle(g, s * .3, -.34, .13, INK); circle(g, s * .3 + .05, -.4, .045, '#fff'); } }
  g.save(); g.fillStyle = '#5a0f2a'; g.beginPath(); if (sad) g.ellipse(0, .5, .34, .12, 0, 0, TAU); else g.ellipse(0, .32 + open * .05, .52, .1 + open * .36, 0, 0, TAU); g.fill(); stroke(g, .06); g.clip(); if (!sad) { oval(g, 0, .42 + open * .32, .32, .2, '#ff6b8f'); g.fillStyle = '#fff'; for (const s of [-.28, .28]) { g.beginPath(); g.moveTo(s - .11, .2 - open * .34); g.lineTo(s + .11, .2 - open * .34); g.lineTo(s, .42 - open * .3); g.fill(); } } g.restore(); for (const s of [-1, 1]) oval(g, s * .7, .1, .13, .08, 'rgba(255,120,160,.6)');
}
export function monsterMode(x) {
  return mode(x, 'monstruo', 'Dale de comer al monstruo', 'El monstruo dice qué quiere comer: un color, una forma o varias frutas. Coge la comida con la mano y llévasela a la boca.', (what, again) => {
    const TINT = ['#8a5bff', '#19b8a6', '#ff7ab5', '#5fae2f'], kinds = lv => lv === 'facil' ? ['color', 'fruta', 'color', 'forma', 'cuenta'] : ['color', 'forma', 'cuenta', 'fruta'];
    const next = (p, t, S) => { const K = kinds(p.lv); p.turn = (p.turn ?? -1) + 1; p.w4 = craving(K[p.turn % K.length], p.lv); p.got = 0; p.it = []; p.serve = t + (p.turn ? .55 : .1); p.told = t; const n = S.n; if (n === 1) speak(p.w4.say, { now: true }); else if (t > (S.spokeAt || -9) + 2.2) { S.spokeAt = t; speak(`${x.nameOf(p)}: ${p.w4.say}`); } };
    /** El monstruo se pone delante de la barriga: así se llega con las dos manos. */
    const place = (p, S) => { const [a, b] = S.lane(p), w = p.w || S.H * .12, u = p.u || S.H * .25, s = Math.min(w * (S.n > 2 ? .85 : 1.15), (b - a) * .2); p.ms = s; const X = p.head?.x ?? (a + b) / 2; p.mx = clamp(X, a + s, b - s); p.my = clamp((p.head?.y ?? S.H * .35) + u * 1.45, S.H * .5, S.H * .74); };
    return mirror(x, what, again, {
      cmd: '¡El monstruo tiene hambre!', secs: 75, top: { facil: 180, normal: 300, dificil: 420 }, sum: p => `${p.fed || 0} ${p.fed === 1 ? 'antojo cumplido' : 'antojos cumplidos'}.`,
      begin(t, S) { S.ps.forEach(p => { p.fed = 0; p.next = t + 1.6; p.chew = p.yuck = -9; }); },
      hand(p, hs, t, S) {
        if (!p.w4 || p.ms === undefined) return; hs.forEach(h => {
          const held = p.it.find(q => q.h === h && !q.off); if (held) { held.x = h.at[0]; held.y = h.at[1]; held.seen = t; if (Math.hypot(held.x - p.mx, held.y - p.my - p.ms * .3) < Math.max(p.ms, p.w * .95) * (.75 + .3 * EASY[p.lv])) feed(p, held, t, S); return; }
          const q = p.it.filter(q => !q.h && !q.off && t > q.t0 + .5).map(q => [Math.hypot(q.x - h.at[0], q.y - h.at[1]), q]).sort((a, b) => a[0] - b[0])[0], on = q && q[0] < q[1].s + p.w * .28 * EASY[p.lv] ? q[1] : null; if (h.over !== on) { h.over = on; h.since = t; } if (on && t - h.since > .1) { q[1].h = h; q[1].seen = t; beep(0, 520, .1, .08); }
        });
      },
      step(p, t, dt, S) {
        place(p, S); if (!p.w4 ? t > p.next : p.done && t > p.done) { p.done = 0; next(p, t, S); } if (p.w4 && p.serve && t > p.serve) { p.serve = 0; serve(p, t, S); }
        for (const q of p.it) if (q.h && t - q.seen > .7) { q.h = null; } if (p.w4 && !p.done && t > p.told + 9) { p.told = t; if (S.n === 1) speak(p.w4.say); p.hint = t; } p.it = p.it.filter(q => !q.off);
        for (const q of p.it) if (!q.h) { const k = 1 - Math.exp(-dt / .2); q.x += (q.hx - q.x) * k; q.y += (q.hy - q.y) * k; }
      },
      end(t, S) { S.ps.forEach(p => { p.it = []; }); speak('¡Qué rico!'); },
      back(t, S) { night(S.g, S.W, S.H, '#ffe9b8', '#ffb3c8', .16); },
      front(t, S) {
        const { g, H } = S; for (const p of S.ps) {
          if (p.ms === undefined) continue; const chew = t - p.chew < .9, sad = t - p.yuck < .9, near = p.it.some(q => q.h && Math.hypot(q.x - p.mx, q.y - p.my) < p.ms * 3); const open = chew ? .5 + .5 * Math.sin(t * 22) : near ? 1 : .25 + .1 * Math.sin(t * 3); put(g, p.mx + (sad ? Math.sin(t * 40) * p.ms * .06 : 0), p.my + Math.sin(t * 2.4) * p.ms * .05, p.ms * (chew ? 1.06 : 1), q => monster(q, t, open, sad, TINT[p.i]));
          if (p.w4 && S.on) { const s = Math.min(H * .05, p.ms * .52), [a, b] = S.lane(p), hw = s * 2.1, fits = p.mx + p.ms * 1.2 + hw * 2 < b, y = fits ? p.my - p.ms * .1 : p.my + p.ms * 1.15 + s * 1.3, X = clamp(fits ? p.mx + p.ms * 1.25 + hw : p.mx, a + hw + 4, b - hw - 4); g.fillStyle = '#fff'; g.strokeStyle = INK; g.lineWidth = s * .13; g.beginPath(); g.roundRect(X - hw, y - s * 1.35, hw * 2, s * 2.5, s * .6); g.fill(); g.stroke(); const w4 = p.w4, draw = w4.shape ? SHAPES[w4.want][1] : FRUIT[w4.want][2], blob = !w4.shape && w4.sign === FRUIT[w4.want][1]; if (w4.need > 1) for (let i = 0; i < w4.need; i++) { g.globalAlpha = i < p.got ? 1 : .32; put(g, X + (i - (w4.need - 1) / 2) * s * 1.05, y - s * .35, s * .5, draw); g.globalAlpha = 1; } else if (blob) { circle(g, X, y - s * .4, s * .62, { rojo: '#e8232f', amarillo: '#ffd91f', verde: '#4fbf3c', morado: '#8a35d6', naranja: '#ff8614', azul: '#2f5fe0' }[w4.sign]); stroke(g, s * .1); } else put(g, X, y - s * .4, s * .66, draw); g.fillStyle = INK; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = `800 ${s * .56}px Figtree,system-ui,sans-serif`; g.fillText(w4.sign === 'circulo' ? 'círculo' : w4.sign === 'triangulo' ? 'triángulo' : w4.sign, X, y + s * .72); }
          for (const q of p.it) { const k = Math.min(1, (t - q.t0) * 4), help = t - (p.hint || -9) < 4 && q.k === p.w4.want ? 1 + .12 * Math.sin(t * 9) : 1; if (!q.h) circle(g, q.x, q.y, q.s * 1.3, 'rgba(255,255,255,.75)'); put(g, q.x, q.y, q.s * k * help * (q.h ? 1.15 : 1), q.shape ? SHAPES[q.k][1] : FRUIT[q.k][2], q.h ? Math.sin(t * 8) * .12 : 0); } for (const h of p.H) if (h.at) ring(g, ...h.at, p.w * .22, p.w * .06, COLS[p.i]);
        }
      },
    });
    function serve(p, t, S) { const M = mix(p.w4.menu(by(p.lv, [3, 4, 5]))), s = p.w * (S.n > 2 ? .36 : .46), [a, b] = S.lane(p), X = p.head?.x ?? (a + b) / 2, Y = (p.head?.y ?? S.H * .35) + p.u * .3; p.it = M.map((k, i) => { const an = -.05 + (i >> 1) * .55, r = p.u * 1.28, hx = clamp(X + (i % 2 ? 1 : -1) * Math.cos(an) * r, a + s * 1.2, b - s * 1.2), hy = clamp(Y - Math.sin(an) * r, S.H * .14, S.H * .7); return { k, shape: p.w4.shape, x: hx, y: hy + S.H * .05, hx, hy, s, t0: t + i * .07 }; }); }
    function feed(p, q, t, S) {
      if (p.done) return; if (q.k !== p.w4.want) { q.h = null; p.yuck = t; q.x = q.hx; q.y = q.hy; S.A.say(p, 'miss', '¡PUAJ!', 'Eso no era'); sfx.miss(); if (S.n === 1) speak('¡Puaj! ' + p.w4.say, { now: true }); p.told = t; return; }
      q.off = 1; p.got++; p.chew = t; S.pop(p.mx, p.my, ['#ffd23f', '#fff', '#ff7ab5'], 14, p.w * 1.3); beep(0, 190, .2, .1); beep(audio().currentTime + .12, 170, .2, .1); if (p.got < p.w4.need) { S.add(p, 5, `¡${NUM[p.got].toUpperCase()}!`); if (S.n === 1) speak(NUM[p.got], { now: true }); p.told = t; if (!p.it.some(o => !o.off && o.k === q.k)) serve(p, t, S); return; }
      p.fed++; S.add(p, 20, pick(['¡ÑAM!', '¡QUÉ RICO!', '¡MÁS!']), 'gold'); p.it.forEach(o => { o.off = 1; }); p.done = t + 1;
    }
  });
}

// ---------- Orquesta mágica
const PENTA = [0, 2, 4, 7, 9, 12, 14, 16, 19, 21], hz = m => 440 * 2 ** ((m - 69) / 12);
/** Notas en directo: todas de la misma escala que el acompañamiento, así que siempre suenan bien. */
export function playNote(k, step, at, v = 1) {
  const c = audio(), t = Math.max(c.currentTime, at), m = 60 + PENTA[clamp(step, 0, 9)], out = c.createGain(); out.gain.value = v; out.connect(c.destination);
  const o = (type, f, vol, d, a = .005, cut = 0) => { const s = c.createOscillator(), g = c.createGain(); s.type = type; s.frequency.value = f; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + a); g.gain.exponentialRampToValueAtTime(.0006, t + d); let e = g; if (cut) { e = c.createBiquadFilter(); e.type = 'lowpass'; e.frequency.value = cut; e.connect(g); } s.connect(e); g.connect(out); s.start(t); s.stop(t + d); return s; };
  if (k === 'tambor') { const s = o('sine', 170, .55, .28); s.frequency.exponentialRampToValueAtTime(62, t + .12); o('triangle', 240, .12, .06); } else if (k === 'arpa') { o('triangle', hz(m), .2, 1.1); o('sine', hz(m + 12), .07, .6); } else if (k === 'campana') { o('sine', hz(m + 12), .16, 1.5); o('sine', hz(m + 12) * 2.76, .05, .7); } else if (k === 'xilofono') { o('sine', hz(m + 12), .24, .32); o('sine', hz(m + 36), .06, .08); } else if (k === 'flauta') { const s = o('triangle', hz(m + 12), .16, .7, .05), l = c.createOscillator(), g = c.createGain(); l.frequency.value = 5.5; g.gain.value = 5; l.connect(g); g.connect(s.frequency); l.start(t); l.stop(t + .7); } else o('sawtooth', hz(m), .1, .5, .03, 1500);
}
const INSTR = [['tambor', '#ff5a4f'], ['arpa', '#ffb01f'], ['campana', '#ffe45c'], ['xilofono', '#3ccf6a'], ['flauta', '#38b6e8'], ['trompeta', '#c46bff']];
const TOOL = {
  tambor(g) { g.fillStyle = '#fff'; g.fillRect(-.5, -.2, 1, .6); oval(g, 0, .4, .5, .17, '#fff'); oval(g, 0, -.2, .5, .17, '#ffe9c9'); stroke(g, .07); g.beginPath(); g.moveTo(-.5, -.2); g.lineTo(-.5, .4); g.moveTo(.5, -.2); g.lineTo(.5, .4); g.moveTo(-.35, -.75); g.lineTo(-.05, -.25); g.moveTo(.35, -.75); g.lineTo(.05, -.25); stroke(g, .08); },
  arpa(g) { g.beginPath(); g.moveTo(-.4, .6); g.lineTo(-.4, -.6); g.quadraticCurveTo(0, -.2, .5, -.5); g.quadraticCurveTo(.45, .3, -.4, .6); g.fillStyle = '#fff'; g.fill(); stroke(g, .1); for (const v of [-.2, 0, .2]) { g.beginPath(); g.moveTo(v, -.36); g.lineTo(v, .42 - (v + .2) * .5); stroke(g, .04); } },
  campana(g) { g.fillStyle = '#fff'; g.beginPath(); g.moveTo(-.55, .4); g.quadraticCurveTo(-.36, .25, -.34, -.12); g.quadraticCurveTo(-.3, -.6, 0, -.6); g.quadraticCurveTo(.3, -.6, .34, -.12); g.quadraticCurveTo(.36, .25, .55, .4); g.closePath(); g.fill(); stroke(g, .08); circle(g, 0, .52, .13, INK); },
  xilofono(g) { [.62, .53, .44, .35].forEach((h, i) => { g.fillStyle = ['#ff5a4f', '#ffd23f', '#38b6e8', '#fff'][i]; g.beginPath(); g.roundRect(-.6 + i * .32, -h, .24, h * 2, .08); g.fill(); stroke(g, .05); }); },
  flauta(g) { g.save(); g.rotate(-.6); g.fillStyle = '#fff'; g.beginPath(); g.roundRect(-.8, -.13, 1.6, .26, .1); g.fill(); stroke(g, .07); for (const v of [-.3, 0, .3, .55]) circle(g, v, 0, .06, INK); g.restore(); },
  trompeta(g) { g.fillStyle = '#fff'; g.beginPath(); g.moveTo(-.75, -.08); g.lineTo(.15, -.1); g.quadraticCurveTo(.4, -.12, .65, -.45); g.lineTo(.65, .45); g.quadraticCurveTo(.4, .12, .15, .1); g.lineTo(-.75, .08); g.closePath(); g.fill(); stroke(g, .07); for (const v of [-.35, -.12, .1]) { g.beginPath(); g.moveTo(v, -.1); g.lineTo(v, -.36); stroke(g, .1); } },
};
const quaver = (g, c) => { oval(g, -.12, .35, .26, .19, c, -.35); g.strokeStyle = c; g.lineWidth = .11; g.lineCap = 'round'; g.beginPath(); g.moveTo(.1, .3); g.lineTo(.1, -.55); g.quadraticCurveTo(.2, -.25, .46, -.15); g.stroke(); };
export function bandMode(x) {
  return mode(x, 'orquesta', 'Orquesta mágica', 'A tu alrededor hay seis instrumentos. Mueve las manos por ellos y suena una melodía. Aquí no se falla: todo suena bien.', (what, again) => {
    const beat = 30 / bpmOf('orquesta'), fly = [];
    const pads = (p, S) => { const [a, b] = S.lane(p), w = p.w || S.H * .12, u = p.u || S.H * .25, s = Math.min(w * .85, (b - a) * .13), X = p.head?.x ?? (a + b) / 2, Y = (p.head?.y ?? S.H * .35) + u * .5, R = Math.min(u * 1.32, Math.max(s * 2, Math.min(X - a, b - X) - s * 1.05)); return p.pads = [205, 168, 128, 52, 12, -25].map((d, i) => { const q = d * Math.PI / 180, o = p.pads?.[i] || { hit: -9, n: 0 }, nx = X + Math.cos(q) * R, ny = clamp(Y - Math.sin(q) * u * 1.2, S.H * .1 + s, S.H * .8), k = o.x === undefined ? 1 : .15; o.x = o.x === undefined ? nx : o.x + (nx - o.x) * k; o.y = o.y === undefined ? ny : o.y + (ny - o.y) * k; o.s = s; o.id = INSTR[i][0]; o.c = INSTR[i][1]; return o; }); };
    return mirror(x, what, again, {
      cmd: '¡Toca con las manos!', secs: 64, top: { facil: 500, normal: 850, dificil: 1200 }, sum: p => `${p.notes || 0} notas con ${p.used?.size || 0} ${p.used?.size === 1 ? 'instrumento' : 'instrumentos'}.`,
      begin(t, S) { S.ps.forEach(p => { p.notes = 0; p.used = new Set(); p.walk2 = 4; }); },
      hand(p, hs, t, S) {
        for (const h of hs) { const q = p.pads?.find(q => reach(q.x, q.y, h.was, h.at) < q.s * (.9 + .25 * EASY[p.lv])); if (!q) { h.pad = null; continue; } const fresh = h.pad !== q; h.pad = q; const slot = Math.ceil(t / beat - .15); if (!fresh && (h.v < .55 || slot <= (h.slot ?? -1)) || slot <= (q.slot ?? -1)) continue; h.slot = q.slot = slot; const wait = Math.max(0, slot * beat - t) / (S.A.clock.pace || 1);
          p.walk2 = clamp(p.walk2 + pick([-2, -1, -1, 1, 1, 2]), 0, 9); playNote(q.id, p.walk2, audio().currentTime + wait, S.n > 2 ? .6 : .85); q.hit = t + wait; p.notes++; p.pts = p.notes * 5; const first = !p.used.has(q.id); p.used.add(q.id); S.A.card(p, p.pts, ''); if (p.notes % 25 === 0) S.A.say(p, 'gold', pick(['¡QUÉ MELODÍA!', '¡MAESTRO!', '¡BRAVO!'])); else if (first && p.used.size === 6) S.A.say(p, 'gold', '¡TODA LA ORQUESTA!'); fly.push({ x: q.x, y: q.y - q.s * .6, vx: rnd(-.3, .3), c: q.c, t, s: q.s * rnd(.4, .6), a: rnd(-.3, .3) }); S.pop(q.x, q.y, [q.c, '#fff'], 5, q.s); }
      },
      step(p, t, dt, S) { pads(p, S); },
      end(t, S) { [0, 2, 4, 7].forEach((k, i) => playNote('campana', k, audio().currentTime + i * .12)); S.ps.forEach(p => p.pads?.forEach(q => S.pop(q.x, q.y, [q.c, '#fff'], 14, q.s * 2))); },
      back(t, S) { night(S.g, S.W, S.H, '#3a1a78', '#b0286e', .3); },
      front(t, S, dt) {
        const { g } = S; for (const p of S.ps) { for (const q of p.pads || []) { const k = clamp(1 - (t - q.hit) * 3, 0, 1), s = q.s * (1 + .22 * k); g.globalAlpha = .82; circle(g, q.x, q.y, s, q.c); g.globalAlpha = 1; ring(g, q.x, q.y, s, s * .09, k > .1 ? '#fff' : INK); if (k > 0) ring(g, q.x, q.y, q.s * (1.2 + (1 - k) * .8), q.s * .07 * k, q.c); put(g, q.x, q.y, s * .72, TOOL[q.id], k * Math.sin(t * 40) * .15); } for (const h of p.H) if (h.at) { circle(g, ...h.at, p.w * .16, '#fff'); ring(g, ...h.at, p.w * .2, p.w * .07, COLS[p.i]); } }
        for (let i = fly.length - 1; i >= 0; i--) { const q = fly[i], a = (t - q.t) / 1.7; if (a > 1) { fly.splice(i, 1); continue; } q.y -= dt * S.H * .2; q.x += Math.sin(t * 4 + q.a * 9) * S.H * .05 * dt + q.vx * S.H * .1 * dt; g.globalAlpha = 1 - a; put(g, q.x + 2, q.y + 3, q.s, o => quaver(o, INK), q.a); put(g, q.x, q.y, q.s, o => quaver(o, q.c), q.a); g.globalAlpha = 1; }
      },
    });
  });
}

// ---------- Caras divertidas
const near = (a, b, r) => a && Math.hypot(a[0] - b[0], a[1] - b[1]) < r;
/** Caras que mide el detector (face) y gestos que se ven con el cuerpo (body), que sirven aunque la cara no se distinga. */
export const FACES = [
  { id: 'sonrisa', say: '¡Sonríe!', d: { m: .9 }, face: (f, b) => f.smile > Math.max(.45, b.smile + .22) && f.jaw < .75 }, { id: 'boca', say: '¡Abre mucho la boca!', d: { o: 1 }, face: f => f.jaw > .42 }, { id: 'ojos', say: '¡Cierra los ojos!', d: { m: .4, shut: 1 }, face: f => f.blinkL > .5 && f.blinkR > .5 }, { id: 'cejas', say: '¡Levanta las cejas!', d: { m: .2, brow: 1 }, face: (f, b) => f.brow > Math.max(.35, b.brow + .22) },
  { id: 'susto', say: '¡Cara de susto! Boca abierta y manos a la cara', d: { o: .8, brow: 1, cheeks: 1 }, body: p => p.H.every(h => near(h.at, [p.head.x, p.head.y + p.w * .25], p.w * 1.15)) }, { id: 'conejo', say: '¡Orejas de conejo con las manos!', d: { m: .7, bunny: 1 }, body: p => p.H.every(h => h.at && h.at[1] < p.head.y - p.w * .25 && Math.abs(h.at[0] - p.head.x) < p.w * 1.5) },
  { id: 'lado', say: '¡Inclina la cabeza!', d: { m: .6, tilt: 1 }, body: p => Math.abs(p.head.a) > .24 }, { id: 'pirata', say: '¡Tápate un ojo, como un pirata!', d: { m: .6, patch: 1 }, body: p => p.H.filter(h => near(h.at, p.mouth, p.w * .95) || near(h.at, [p.head.x, p.head.y], p.w * .85)).length === 1 },
];
function smiley(g, d, t) {
  g.save(); g.rotate(d.tilt ? Math.sin(t * 2.4) * .45 : 0); if (d.bunny) for (const s of [-1, 1]) { oval(g, s * .42, -1.25, .22, .55, '#fff', s * .12); stroke(g, .06); oval(g, s * .42, -1.22, .1, .38, '#ffb3cf', s * .12); } circle(g, 0, 0, 1, '#ffd23f'); stroke(g, .07); for (const s of [-1, 1]) { if (d.patch && s > 0) { g.fillStyle = INK; g.beginPath(); g.ellipse(.36, -.2, .3, .28, 0, 0, TAU); g.fill(); g.beginPath(); g.moveTo(-.85, -.55); g.lineTo(.85, -.32); stroke(g, .08); } else if (d.shut) { g.beginPath(); g.arc(s * .36, -.22, .17, .2, Math.PI - .2); stroke(g, .09); } else { oval(g, s * .36, -.2, .13, .19, INK); circle(g, s * .36 + .04, -.27, .05, '#fff'); } g.beginPath(); const y = d.brow ? -.72 - .06 * Math.sin(t * 6) : -.52; g.arc(s * .36, y + .2, .25, Math.PI * 1.2, Math.PI * 1.8); stroke(g, .07); oval(g, s * .64, .15, .14, .09, 'rgba(255,110,110,.5)'); }
  if (d.o) { oval(g, 0, .45, .27, .36 * d.o, '#5a0f2a'); stroke(g, .06); oval(g, 0, .6, .16, .12, '#ff6b8f'); } else { g.beginPath(); g.arc(0, .42 - .5 * d.m, .1 + .48, Math.PI * (.5 - .32 * (.5 + d.m / 2)), Math.PI * (.5 + .32 * (.5 + d.m / 2))); stroke(g, .1); } if (d.cheeks) for (const s of [-1, 1]) { oval(g, s * .88, .25, .26, .42, '#ffb98a', s * -.25); stroke(g, .06); } g.restore();
}
export function faceMode(x) {
  return mode(x, 'caras', 'Caras divertidas', 'La pantalla pide una cara y tú la pones: sonríe, abre la boca, cierra los ojos, haz el conejo… Acércate para que se te vea bien la cara. La primera vez descarga unos 12 MB.', (what, again) => {
    const was = detailOn(); let ok = false, alive = true, deck = [], cur = null, base = { smile: 0, brow: 0 }, seen = 0; setDetail(true); loadDetail().then(() => { ok = true; if (!alive && !was) setDetail(false); }).catch(e => console.info('Caras, sin detector:', e.message)); const good = () => ok && detail.face && performance.now() - detail.seen.F < 700;
    const next = (p, t) => { const usable = FACES.filter(q => q.body || good()); if (!deck.some(q => usable.includes(q))) deck = mix(usable); let i = deck.findIndex(q => usable.includes(q) && q !== cur?.q); if (i < 0) i = 0; const q = deck.splice(i, 1)[0] || usable[0]; cur = { q, t0: t, T: by(p.lv, [8.5, 6.5, 5]), hold: 0 }; speak(q.say, { now: true }); beep(0, 700, .1, .08); };
    return mirror(x, what, again, {
      cmd: '¡Pon la misma cara!', secs: 66, top: { facil: 190, normal: 260, dificil: 330 }, sum: p => `${p.n} ${p.n === 1 ? 'cara conseguida' : 'caras conseguidas'}.`, stop() { alive = false; if (!was) setDetail(false); },
      begin(t, S) { S.ps[0].next = t + 1.8; },
      hand(p, hs, t, S) {
        if (ok) lookCloser(p.f, cam, 'face'); const f = good() ? detail.face : null; if (f && seen < 25) { seen++; for (const k in base) base[k] += (Math.min(.5, f[k]) - base[k]) / seen; } if (!cur || cur.done || t < cur.t0 + .5) return; const dt = clamp(t - (p.ft ?? t), 0, .3), hit = cur.q.face ? f && cur.q.face(f, base) : cur.q.body(p); p.ft = t; cur.hold = hit ? cur.hold + dt : Math.max(0, cur.hold - dt * .7);
        if (cur.hold > by(p.lv, [.3, .45, .6])) { cur.done = t; const fast = t - cur.t0 < cur.T * .45; S.add(p, fast ? 25 : 20, pick(['¡GENIAL!', '¡QUÉ CARA!', '¡JA, JA!', '¡PERFECTA!']), 'gold'); sfx.gold(); S.pop(p.head.x, p.head.y, ['#ffd23f', '#ff5fa2', '#5fe3ff', '#fff'], 34, p.w * 2.4); p.next = t + 1.3; cur.win = true; }
      },
      step(p, t, dt, S) { if (cur && !cur.done && t > cur.t0 + cur.T) { cur.done = t; p.next = t + 1; S.A.say(p, 'ok', '¡OTRA!'); } if ((!cur || cur.done) && t > p.next && t < 63) next(p, t); },
      end() { cur = null; speak('¡Qué caras tan divertidas!'); },
      back(t, S) { night(S.g, S.W, S.H, '#ffd23f', '#ff5fa2', .12); },
      front(t, S) { const { g, W, H } = S, p = S.ps[0]; if (p.head && t - p.seenAt < 1) { g.setLineDash([p.w * .16, p.w * .12]); ring(g, p.head.x, p.head.y + p.w * .08, p.w * .95, p.w * .05, cur && cur.hold > 0 ? '#7dff6a' : 'rgba(255,255,255,.8)'); g.setLineDash([]); } if (!cur) return; const s = Math.min(H * .15, W * .13), X = W < H ? s * 1.7 : W * .17, Y = W < H ? H * .72 : H * .44, k = Math.min(1, (t - cur.t0) * 4); circle(g, X, Y, s * 1.5, 'rgba(43,11,30,.72)'); put(g, X, Y + (cur.q.d.bunny ? s * .25 : 0), s * (cur.q.d.bunny ? .72 : .92) * k * (cur.win ? 1.08 + .05 * Math.sin(t * 20) : 1), q => smiley(q, cur.q.d, t)); g.lineWidth = s * .12; g.strokeStyle = cur.win ? '#7dff6a' : cur.hold > 0 ? '#7dff6a' : '#ffd23f'; g.beginPath(); g.arc(X, Y, s * 1.5, -Math.PI / 2, -Math.PI / 2 + TAU * (cur.win ? 1 : clamp(1 - (t - cur.t0) / cur.T, 0, 1))); g.stroke(); },
    });
  }, { max: 1 });
}

// ---------- Lluvia de nieve
export function snowMode(x) {
  return mode(x, 'nevada', 'Lluvia de nieve', 'La nieve se posa en tu cabeza y en tus brazos. Abre los brazos para juntar mucha y luego sacúdete: con ella crece tu muñeco de nieve.', (what, again) => {
    const flakes = [], loose = [], LIMB = [[11, 13], [13, 15], [12, 14], [14, 16]], need = lv => by(lv, [34, 46, 60]); let wind = 0;
    const man = (p, S) => { const [a, b] = S.lane(p), s = Math.min(S.H * .075, (b - a) * .13); return [S.n > 1 ? b - s * 1.4 : S.W * .86, S.H * (S.W < S.H ? .82 : .9), s]; };
    const shake = (p, l, S, t) => { const m = p.snow.filter(q => q.l === l); if (!m.length) return 0; p.snow = p.snow.filter(q => q.l !== l); for (const q of m) { const [X, Y] = where(p, q); loose.push({ x: X, y: Y, p, t: t + rnd(0, .12), r: q.r, dx: rnd(-1, 1) * p.w, dy: rnd(-1.2, -.2) * p.w }); } return m.length; };
    const where = (p, q) => { if (q.l < 0) { const h = p.head; return [h.x + Math.cos(q.k) * h.w * .55, h.y - Math.sin(q.k) * h.w * .72]; } const [i, j] = LIMB[q.l], a = p.J[i], b = p.J[j]; return [a[0] + (b[0] - a[0]) * q.k, a[1] + (b[1] - a[1]) * q.k - p.w * .16 - q.h]; };
    return mirror(x, what, again, {
      limbs: true, cmd: 'Abre los brazos y recoge la nieve', secs: 66, top: { facil: 420, normal: 750, dificil: 1100 }, sum: p => `${p.men} ${p.men === 1 ? 'muñeco de nieve' : 'muñecos de nieve'}.`,
      begin(t, S) { S.ps.forEach(p => { p.snow = []; p.sp = {}; p.got = p.men = 0; p.tip = t; p.party = -9; }); },
      hand(p, hs, t, S) {
        if (!p.J || !p.snow) return; let n = 0; const dt = t - (p.snT ?? t); if (dt > .004 && dt < .4) { const sp = j => p.old?.[j] ? Math.hypot(p.J[j][0] - p.old[j][0], p.J[j][1] - p.old[j][1]) / dt / p.u : 0, L = [Math.max(sp(13), sp(15) * .6), sp(15), Math.max(sp(14), sp(16) * .6), sp(16)], lim = by(p.lv, [2.1, 2.5, 2.9]); L.forEach((v, l) => { p.sp[l] = (p.sp[l] || 0) * .5 + v * .5; if (p.sp[l] > lim && f(p, l)) n += shake(p, l, S, t); }); const hv = p.ho ? Math.hypot(p.head.x - p.ho[0], p.head.y - p.ho[1]) / dt / p.u : 0; p.hv = (p.hv || 0) * .5 + hv * .5; if (p.hv > lim * .42 && f(p, -1)) n += shake(p, -1, S, t); } p.snT = t; p.old = { ...p.J }; p.ho = [p.head.x, p.head.y];
        if (n) { p.tip = t; S.add(p, n * 2, n > 11 ? '¡SACUDIDA!' : '¡FUERA NIEVE!', n > 11 ? 'gold' : 'super'); beep(0, 900, .06, .1); }
      },
      step(p, t, dt, S) {
        if (p.i === 0) { wind = Math.sin(t * .5) * .05; const want = S.n * by(p.lv, [44, 40, 36]) * (S.n > 2 ? .7 : 1); while (flakes.length < want) flakes.push({ x: Math.random() * S.W, y: flakes.length && t > 2 ? -10 : Math.random() * -S.H, r: rnd(.05, .1), v: rnd(.16, .27), f: rnd(0, 6) }); for (const q of flakes) { q.y += q.v * S.H * dt; q.x += (wind + Math.sin(t * 1.3 + q.f) * .03) * S.H * dt; if (q.y > S.H + 10 || q.off) { q.off = 0; q.y = -10; q.x = near2(S); } } }
        if (p.J && p.snow && t - p.seenAt < .6) for (const q of flakes) { if (q.off) continue; const h = p.head; if (p.snow.length < 60) { const dx = q.x - h.x, dy = h.y - q.y; if (Math.abs(dx) < h.w * .6 && dy > h.w * .35 && dy < h.w * .85 && p.snow.filter(o => o.l < 0).length < 14) { q.off = 1; p.snow.push({ l: -1, k: Math.atan2(dy, dx), r: q.r }); continue; } LIMB.some(([i, j], l) => { const a = p.J[i], b = p.J[j], w = b[0] - a[0]; if (Math.abs(w) < p.w * .25) return false; const k = (q.x - a[0]) / w; if (k < 0 || k > 1.15) return false; const Y = a[1] + (b[1] - a[1]) * k - p.w * .16; if (Math.abs(q.y - Y) > p.w * .2 * EASY[p.lv]) return false; const same = p.snow.filter(o => o.l === l && Math.abs(o.k - k) < .12).length; if (same > 4) return false; q.off = 1; p.snow.push({ l, k: Math.min(1.1, k), h: same * p.w * .07, r: q.r }); return true; }); } }
        if (t > p.tip + 7 && p.snow) { p.tip = t; if (p.snow.length > 5) { S.A.say(p, 'ok', '¡SACÚDETE!'); if (S.n === 1) speak('¡Sacúdete!'); } else S.A.say(p, 'ok', '¡ABRE LOS BRAZOS!'); }
        const [mx, my, ms] = man(p, S); for (let i = loose.length - 1; i >= 0; i--) { const q = loose[i]; if (q.p !== p || t < q.t) continue; const k = (t - q.t) / .8; if (k < 1) { q.k = k; continue; } loose.splice(i, 1); p.got++; if (p.got >= need(p.lv)) { p.got = 0; p.men++; p.party = t; S.add(p, 50, '¡MUÑECO DE NIEVE!', 'gold'); S.pop(mx, my - ms * 3, ['#fff', '#bfe9ff', '#ffd23f'], 40, ms * 4); clap(.8); } }
      },
      end(t, S) { S.ps.forEach(p => { for (const l of [-1, 0, 1, 2, 3]) p.snow && p.J && shake(p, l, S, t); }); },
      back(t, S) { night(S.g, S.W, S.H, '#5a8fd6', '#e6f4ff', .28); },
      front(t, S) {
        const { g, W, H } = S; g.fillStyle = '#fff'; g.beginPath(); g.moveTo(0, H); for (let i = 0; i <= 20; i++) g.lineTo(i / 20 * W, H * (.955 + .014 * Math.sin(i * 1.3))); g.lineTo(W, H); g.fill(); const ball = (X, Y, r) => { circle(g, X, Y, r, '#fff'); g.lineWidth = Math.max(1, r * .16); g.strokeStyle = 'rgba(90,130,190,.55)'; g.stroke(); };
        for (const q of flakes) if (!q.off) ball(q.x, q.y, q.r * H * .11); for (const p of S.ps) {
          const [X, Y, s] = man(p, S), k = clamp((p.got || 0) / need(p.lv), 0, 1), full = t - p.party < 2.2, v = full ? 1 : k, B = [[0, -s, s * 1.25], [0, -s * 2.75, s * .95], [0, -s * 4.1, s * .68]], hop = full ? Math.abs(Math.sin(t * 9)) * s * .5 : 0; g.setLineDash([s * .25, s * .2]); B.forEach(([a, b, r]) => ring(g, X + a, Y + b, r, s * .07, 'rgba(255,255,255,.7)')); g.setLineDash([]); B.forEach(([a, b, r], i) => { const z = clamp(v * 3 - i, 0, 1); if (z > .02) ball(X + a, Y + b - hop + r * (1 - z) * .6, r * z); });
          if (v > .97 || full) { for (const q of [-1, 1]) circle(g, X + q * s * .24, Y - s * 4.25 - hop, s * .09, INK); g.fillStyle = '#ff8614'; g.beginPath(); g.moveTo(X, Y - s * 4.12 - hop); g.lineTo(X + s * .65, Y - s * 3.98 - hop); g.lineTo(X, Y - s * 3.9 - hop); g.fill(); g.fillStyle = COLS[p.i]; g.fillRect(X - s * .7, Y - s * 3.58 - hop, s * 1.4, s * .28); g.fillStyle = '#23182c'; g.fillRect(X - s * .75, Y - s * 4.85 - hop, s * 1.5, s * .18); g.fillRect(X - s * .45, Y - s * 5.6 - hop, s * .9, s * .8); } if (p.men) label(g, `× ${p.men}`, X, Y - s * .9, s * .8);
          if (p.J) for (const q of p.snow || []) { const [a, b] = where(p, { h: 0, ...q }); ball(a, b, q.r * p.w * 1.6); } for (const h of p.H) if (h.at) ring(g, ...h.at, p.w * .18, p.w * .06, COLS[p.i]);
        }
        for (const q of loose) { const p = q.p, [X, Y, s] = man(p, S), k = q.k || 0, a = clamp(k / .35, 0, 1), b = clamp((k - .35) / .65, 0, 1), sx = q.x + q.dx * a, sy = q.y + q.dy * a; ball(sx + (X - sx) * b * b, sy + (Y - s * 2 - sy) * b * b, q.r * p.w * 1.6); }
      },
    });
    function f(p, l) { return p.snow.filter(q => q.l === l).length > 2; }
    /** Los copos nacen, sobre todo, encima de quien juega. */
    function near2(S) { const p = pick(S.ps); return p.head && Math.random() < .72 ? p.head.x + rnd(-1.7, 1.7) * p.u : Math.random() * S.W; }
  });
}

// ---------- Pintacaras
const PAINTS = ['#ec2436', '#ffd91f', '#23a845', '#2464f0', '#ff82bd'];
export const KITS = {
  gato(g) { oval(g, 0, .16, .13, .09, '#ff5f8a'); g.strokeStyle = INK; g.lineCap = 'round'; g.lineWidth = .04; for (const s of [-1, 1]) for (let i = -1; i < 2; i++) { g.beginPath(); g.moveTo(s * .22, .26 + i * .07); g.lineTo(s * .62, .22 + i * .15); g.stroke(); } },
  mariposa(g) { for (const s of [-1, 1]) { oval(g, s * .3, -.12, .27, .2, '#b04bff', s * -.45); oval(g, s * .26, .16, .19, .14, '#38b6e8', s * .5); oval(g, s * .32, -.12, .11, .08, '#ffd23f', s * -.45); } },
  tigre(g) { g.fillStyle = '#ff8a1f'; g.globalAlpha *= .5; g.beginPath(); g.ellipse(0, .05, .56, .72, 0, 0, TAU); g.fill(); g.globalAlpha *= 2; g.fillStyle = INK; for (const s of [-1, 1]) for (const [y, l] of [[-.05, .28], [.13, .32], [.31, .24]]) { g.beginPath(); g.moveTo(s * .56, y - .05); g.lineTo(s * (.56 - l), y); g.lineTo(s * .56, y + .05); g.fill(); } g.beginPath(); g.moveTo(-.07, -.6); g.lineTo(.07, -.6); g.lineTo(0, -.32); g.fill(); oval(g, 0, .15, .12, .08, INK); },
  corazon(g) { for (const s of [-1, 1]) { g.save(); g.translate(s * .36, .16); g.scale(.17, .17); g.fillStyle = '#ff3f7a'; g.beginPath(); g.moveTo(0, .9); g.bezierCurveTo(-1.5, -.1, -.8, -1.2, 0, -.4); g.bezierCurveTo(.8, -1.2, 1.5, -.1, 0, .9); g.fill(); g.restore(); } },
};
export function paintMode(x) {
  return mode(x, 'pintacaras', 'Pintacaras', 'Elige un color o un disfraz con la mano y pásala por tu cara para pintarla, como en una feria. No hay puntos ni prisa. Para acabar, deja la mano en «Listo».', (what, again) => {
    const PX = 420, HALF = 1.25, KEYS = Object.keys(KITS), ITEMS = [[...PAINTS.map(c => ({ c }))], [{ kit: 1 }, { glit: 1 }, { wash: 1 }, { ok: 1 }]];
    /** Botones en dos arcos alrededor de los hombros: siempre quedan al alcance de la mano. */
    const menu = (p, S) => { const [a, b] = S.lane(p), w = p.w || S.H * .12, u = p.u || S.H * .25, X = p.head?.x ?? (a + b) / 2, Y = (p.head?.y ?? S.H * .35) + u * .42; if (p.mxk === undefined) { p.mxk = X; p.myk = Y; } p.mxk += (X - p.mxk) * .04; p.myk += (Y - p.myk) * .04; let i = 0; return p.menu = ITEMS.flatMap((L, side) => L.map((q, j) => { const an = (58 - j * 114 / (L.length - 1)) * Math.PI / 180, o = p.menu?.[i] || { ...q, k0: 0 }, s = Math.min(u * .2, (b - a) * .08); i++; o.x = clamp(p.mxk + (side ? 1 : -1) * (u * .34 + Math.cos(an) * u * 1.02), a + s, b - s); o.y = clamp(p.myk - Math.sin(an) * u * 1.02, S.H * .13, S.H * .82); o.s = s; return o; })); };
    const S0 = mirror(x, what, again, {
      cmd: '¡Píntate la cara!', secs: 240, free: true, score: () => 10000, sum: p => `${p.strokes ? 'Has pintado una cara única.' : 'La próxima vez, ¡con colores!'}`,
      begin(t, S) { S.ps.forEach(p => { p.cv = document.createElement('canvas'); p.cv.width = p.cv.height = PX; p.g = p.cv.getContext('2d'); p.g.scale(PX / (HALF * 2), PX / (HALF * 2)); p.g.translate(HALF, HALF); p.brush = { c: PAINTS[p.i % 4] }; p.strokes = 0; p.sc.textContent = ''; }); S.A.hint(''); },
      hand(p, hs, t, S) {
        if (!p.g || !p.menu) return; const dt = clamp(t - (p.pt ?? t), 0, .3); p.pt = t; for (const q of p.menu) { const on = hs.some(h => Math.hypot(h.at[0] - q.x, h.at[1] - q.y) < q.s * 1.25); q.k0 = on ? q.k0 + dt : 0; if (on && q.k0 > (q.ok ? 1.5 : .28) && !q.lock) { q.lock = 1; choose(p, q, t, S); } if (!on) q.lock = 0; }
        const loc = a => { const H = p.head, c = Math.cos(-H.a), s = Math.sin(-H.a), X = a[0] - H.x, Y = a[1] - H.y; return [(X * c - Y * s) / H.w, (X * s + Y * c) / H.w]; }; for (const h of hs) { const a = loc(h.at), b = h.pl && t - h.pt < .3 ? h.pl : a; h.pl = a; h.pt = t; if (Math.hypot(a[0] / .8, (a[1] - .05) / 1.05) > 1) continue; const g = p.g; p.strokes++; if (p.brush.glit) { for (let i = 0; i < 5; i++) { const r = Math.random(); g.fillStyle = pick(['#fff', '#ffe45c', '#ff9ccd', '#9ff0ff']); starPath(g, a[0] + rnd(-.16, .16), a[1] + rnd(-.16, .16), .03 + r * .04, r * 6); g.fill(); } } else { g.globalAlpha = .72; g.strokeStyle = p.brush.c; g.lineWidth = .17; g.lineCap = 'round'; g.beginPath(); g.moveTo(...b); g.lineTo(a[0] + .001, a[1]); g.stroke(); g.globalAlpha = 1; } }
      },
      step(p, t, dt, S) { menu(p, S); },
      end(t, S) { S.ps.forEach(p => p.head && S.pop(p.head.x, p.head.y, ['#ffd23f', '#ff5fa2', '#5fe3ff', '#fff'], 50, p.w * 3)); speak(S.n > 1 ? '¡Qué guapos estáis!' : '¡Qué bien te queda!'); },
      back() {},
      front(t, S) {
        const { g } = S; for (const p of S.ps) {
          if (p.cv && p.head && t - p.seenAt < 1) { const h = p.head; g.save(); g.translate(h.x, h.y); g.rotate(h.a); g.scale(h.w, h.w); g.globalAlpha = .86; g.drawImage(p.cv, -HALF, -HALF, HALF * 2, HALF * 2); g.restore(); } if (!S.on) continue;
          for (const q of p.menu || []) { const cur = p.brush === q || p.brush?.c && p.brush.c === q.c || p.brush?.glit && q.glit; circle(g, q.x, q.y, q.s, q.c || (q.ok ? '#23a845' : q.wash ? '#bfe9ff' : '#fff')); ring(g, q.x, q.y, q.s, q.s * (cur ? .22 : .1), cur ? '#ffd23f' : INK); if (cur) ring(g, q.x, q.y, q.s * 1.14, q.s * .07, INK); if (q.kit) put(g, q.x, q.y, q.s * 1.1, KITS[KEYS[(p.kit || 0) % KEYS.length]]); if (q.glit) for (const [a, b, r, c] of [[-.3, -.2, .3, '#ffd23f'], [.3, .1, .36, '#ff5fa2'], [-.15, .42, .22, '#38b6e8']]) { g.fillStyle = c; starPath(g, q.x + a * q.s, q.y + b * q.s, r * q.s); g.fill(); } if (q.wash) for (const [a, b, r] of [[-.25, .1, .34], [.28, -.1, .28], [.15, .4, .2]]) { circle(g, q.x + a * q.s, q.y + b * q.s, r * q.s, 'rgba(255,255,255,.9)'); ring(g, q.x + a * q.s, q.y + b * q.s, r * q.s, q.s * .05, '#38b6e8'); } if (q.wash || q.ok) label(g, q.ok ? 'Listo' : 'Lavar', q.x, q.y + (q.ok ? 0 : q.s * .75), q.s * .55); if (q.ok && q.k0 > 0) { g.lineWidth = q.s * .2; g.strokeStyle = '#fff'; g.beginPath(); g.arc(q.x, q.y, q.s * 1.2, -Math.PI / 2, -Math.PI / 2 + TAU * clamp(q.k0 / 1.5, 0, 1)); g.stroke(); } }
          for (const h of p.H) if (h.at) { circle(g, ...h.at, p.w * .1, p.brush?.c || '#fff'); ring(g, ...h.at, p.w * .12, p.w * .04, INK); }
        }
      },
    }); return S0;
    function choose(p, q, t, S) {
      beep(0, 640, .1, .08); if (q.ok) { p.ready = 1; if (S.ps.every(o => o.ready)) S.quit = '¡Listo!'; else S.A.say(p, 'super', '¡LISTO!', 'Falta que acaben los demás'); return; } if (q.wash) { p.g.clearRect(-HALF, -HALF, HALF * 2, HALF * 2); S.pop(p.head.x, p.head.y, ['#fff', '#bfe9ff'], 26, p.w * 2); return; }
      if (q.kit) { p.strokes++; p.g.clearRect(-HALF, -HALF, HALF * 2, HALF * 2); KITS[KEYS[(p.kit || 0) % KEYS.length]](p.g); p.kit = (p.kit || 0) + 1; S.pop(p.head.x, p.head.y, ['#ffd23f', '#fff'], 18, p.w * 1.6); sfx.pop(); return; } p.brush = q;
    }
  }, { max: 2 });
}

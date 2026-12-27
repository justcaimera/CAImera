// Elige los pasos de los bailes reales: momentos marcados, que no se acierten estando quieto. Escribe moves/pasos.json. Uso: node tools/pasos.mjs
import fs from 'node:fs';
const J = new URL('../js/', import.meta.url), C = await import(new URL('choreo.js', J)), B = await import(new URL('body.js', J));
const NJ = B.REST.length / 3, out = {};
for (const id of ['sesenta', 'charleston', 'india', 'festival', 'rusa']) {
  const b = fs.readFileSync(new URL(`../moves/${id}.bin`, import.meta.url)), n = b.readInt32LE(0), q = new Int16Array(b.buffer.slice(b.byteOffset + 4, b.byteOffset + b.length)); let at = 0;
  const take = (len, k) => { const o = new Float32Array(len); for (let i = 0; i < len; i++) o[i] = q[at++] / k; return o; };
  const k = { n, P: take(n * NJ * 3, 25000), X: take(n, 10000), Y: take(n, 10000), G: take(n, 10000), legs: true, duration: n / C.FPS };
  const still = []; for (let i = 0; i < n + 60; i++) still.push({ t: i / 30 - 1, p: Float32Array.from(B.REST), v: new Float32Array(NJ).fill(1), x: 0, g: 1 });
  const cand = []; for (let t = 1.8; t < k.duration - .5; t += .1) cand.push({ t: +t.toFixed(2), s: C.judge(k, t, t - 1.3, still, C.LEVELS.normal).s });
  // reparto óptimo: suma de lo marcado de cada paso, con al menos 1,2 s entre uno y otro
  const best = [], prev = []; for (let i = 0; i < cand.length; i++) { const v = Math.max(-.2, .8 - cand[i].s) + .02; let j = i - 12; const take2 = v + (j >= 0 ? best[j] : 0), skip = i ? best[i - 1] : 0; best[i] = Math.max(take2, skip); prev[i] = take2 > skip; }
  const T = []; for (let i = cand.length - 1; i >= 0;) if (prev[i]) { T.unshift(cand[i]); i -= 12; } else i--;
  out[id] = T.map((c, i) => [c.t, ...['facil', 'normal', 'dificil'].map(l => +C.judge(k, c.t, T[i - 1]?.t ?? 0, still, C.LEVELS[l]).s.toFixed(2))]); console.log(id, T.length, 'pasos en', k.duration.toFixed(0), 's | quieto: medio', (T.reduce((a, c) => a + c.s, 0) / T.length).toFixed(2), 'máx', Math.max(...T.map(c => c.s)).toFixed(2), '| hueco máx', Math.max(...T.map((c, i) => c.t - (T[i - 1]?.t ?? 0))).toFixed(1));
}
fs.writeFileSync(new URL('../moves/pasos.json', import.meta.url), JSON.stringify(out));

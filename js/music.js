// Reloj de audio y tres ritmos propios (sintetizados, sin derechos de autor).
let ctx, an, out, data;
export function audio() {
  if (!ctx) {
    ctx = new (window.AudioContext || window.webkitAudioContext)();
    out = ctx.createGain(); an = ctx.createAnalyser(); an.fftSize = 256; an.smoothingTimeConstant = .6; data = new Uint8Array(an.frequencyBinCount);
    out.connect(an); an.connect(ctx.destination);
  }
  return ctx;
}
export const unlock = () => audio().resume().catch(() => {});
export function bass() { if (!an) return 0; an.getByteFrequencyData(data); return (data[0] + data[1] + data[2]) / 765; }

export const TRACKS = {
  disco: { name: 'Disco', bpm: 118, root: 57, prog: [0, -4, 3, -2] },
  urbano: { name: 'Urbano', bpm: 96, root: 53, prog: [0, 0, -4, -2] },
  electro: { name: 'Electro', bpm: 128, root: 55, prog: [0, 3, -4, -2] },
  latino: { name: 'Latino', bpm: 104, root: 57, prog: [0, 5, -2, 0] },
  funk: { name: 'Funk', bpm: 112, root: 52, prog: [0, 0, 5, 3] },
  rock: { name: 'Rock', bpm: 136, root: 52, prog: [0, 3, 5, 0] },
};
const hz = m => 440 * 2 ** ((m - 69) / 12), cache = {};

export async function renderTrack(id, secs) {
  const key = id + secs; if (cache[key]) return cache[key];
  const T = TRACKS[id], sr = 32000, c = new OfflineAudioContext(2, Math.ceil(secs * sr), sr), S = 60 / T.bpm / 4;
  const master = c.createDynamicsCompressor(); master.connect(c.destination);
  const noise = c.createBuffer(1, sr / 2, sr), nd = noise.getChannelData(0); for (let i = 0; i < nd.length; i++) nd[i] = Math.random() * 2 - 1;
  const env = (t, v, d) => { const g = c.createGain(); g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(.001, t + d); g.connect(master); return g; };
  const osc = (t, type, f, v, d, cut) => { const o = c.createOscillator(); o.type = type; o.frequency.value = f; let e = env(t, v, d); if (cut) { const q = c.createBiquadFilter(); q.type = 'lowpass'; q.frequency.setValueAtTime(cut, t); q.frequency.exponentialRampToValueAtTime(200, t + d); q.connect(e); e = q; } o.connect(e); o.start(t); o.stop(t + d); return o; };
  const kick = t => { const o = osc(t, 'sine', 150, .95, .28); o.frequency.setValueAtTime(150, t); o.frequency.exponentialRampToValueAtTime(42, t + .12); };
  const ns = (t, f, v, d, type = 'highpass') => { const s = c.createBufferSource(); s.buffer = noise; const q = c.createBiquadFilter(); q.type = type; q.frequency.value = f; s.connect(q); q.connect(env(t, v, d)); s.start(t); s.stop(t + d); };
  const total = Math.floor(secs / S + 1e-6), mel = [0, 7, 12, 10, 7, 3, 7, 10, 12, 15, 12, 10, 7, 10, 7, 3];
  for (let i = 0; i < total; i++) {
    const t = i * S, s = i % 16, bar = Math.floor(i / 16), n = T.root + T.prog[bar % 4], on = bar >= 1;
    if (id === 'latino' || id === 'funk' || id === 'rock') {
      const [K, SN, BS, CH] = { latino: [[0, 4, 8, 12], [3, 6, 11, 14], [0, 3, 6, 8, 11, 14], [2, 5, 8, 11, 14]], funk: [[0, 3, 7, 10], [4, 12], [0, 2, 3, 6, 7, 10, 13, 14], [4, 7, 12, 15]], rock: [[0, 6, 8, 10], [4, 12], [0, 2, 4, 6, 8, 10, 12, 14], [0, 3, 6, 8, 11]] }[id];
      if (K.includes(s)) kick(t); if (SN.includes(s)) ns(t, id === 'rock' ? 1300 : 1900, id === 'latino' ? .34 : .5, .15, 'bandpass');
      ns(t, 8500, s % 2 ? .05 : .14, s % 4 === 2 ? .09 : .035); if (!on) continue;
      if (BS.includes(s)) osc(t, id === 'latino' ? 'triangle' : 'sawtooth', hz(n - 24 + (id === 'funk' && s % 8 > 4 ? 12 : 0)), id === 'latino' ? .5 : .3, S * 1.6, id === 'funk' ? 1100 : 700);
      if (CH.includes(s)) for (const k of id === 'rock' ? [0, 7, 12] : [0, id === 'funk' ? 4 : 3, 7, 10]) osc(t, id === 'latino' ? 'triangle' : 'sawtooth', hz(n + k - (id === 'rock' ? 12 : 0)), id === 'rock' ? .1 : .065, id === 'funk' ? .09 : .24, id === 'rock' ? 1800 : 2600);
      if (bar % 4 >= 2 && s % 2 === 0) osc(t, id === 'latino' ? 'sine' : 'square', hz(T.root + 12 + mel[(i / 2 * 3 + bar) % 16]), id === 'latino' ? .13 : .045, S * 1.8, id === 'latino' ? 0 : 2800);
      continue;
    }
    if (id === 'urbano') { if (s % 8 === 0) kick(t); if ([3, 6, 11, 14].includes(s)) ns(t, 1800, .4, .14, 'bandpass'); }
    else { if (s % 4 === 0) kick(t); if (s % 8 === 4) ns(t, 1500, .5, .16, 'bandpass'); }
    ns(t, 8000, s % 4 === 2 ? .2 : .07, s % 4 === 2 ? .1 : .035);
    if (!on) continue;
    const bs = id === 'urbano' ? [0, 3, 6, 8, 11, 14] : id === 'disco' ? [0, 2, 4, 6, 8, 10, 12, 14] : [2, 3, 6, 7, 10, 11, 14, 15];
    if (bs.includes(s)) osc(t, 'sawtooth', hz(n - 24 + (id === 'disco' && s % 4 === 2 ? 12 : 0)), .32, S * 1.7, 700);
    if ((id === 'disco' ? [2, 6, 10, 13] : [0, 6, 12]).includes(s)) for (const k of [0, T.prog[bar % 4] === 0 ? 3 : 4, 7]) osc(t, 'sawtooth', hz(n + k), .07, .22, 2400);
    if (bar % 8 >= 3 && (id !== 'urbano' || s % 2 === 0)) osc(t, 'square', hz(T.root + 12 + mel[(i * (bar % 2 ? 3 : 1)) % 16]), .05, S * 1.3, 3000);
  }
  return cache[key] = await c.startRendering();
}
/** Ocho compases que se pueden repetir sin corte: se preparan mucho antes que una canción entera. */
export const renderLoop = id => renderTrack(id, 8 * 4 * 60 / TRACKS[id].bpm);
/** Solo el sonido, en WAV: así de un vídeo nunca se guardan las imágenes. */
export function toWav(buf, secs = buf.duration) {
  const ch = Math.min(2, buf.numberOfChannels), n = Math.min(buf.length, Math.ceil(secs * buf.sampleRate)), v = new DataView(new ArrayBuffer(44 + n * ch * 2));
  const str = (o, s) => [...s].forEach((c, i) => v.setUint8(o + i, c.charCodeAt(0)));
  str(0, 'RIFF'); v.setUint32(4, 36 + n * ch * 2, true); str(8, 'WAVEfmt '); v.setUint32(16, 16, true); v.setUint16(20, 1, true); v.setUint16(22, ch, true);
  v.setUint32(24, buf.sampleRate, true); v.setUint32(28, buf.sampleRate * ch * 2, true); v.setUint16(32, ch * 2, true); v.setUint16(34, 16, true); str(36, 'data'); v.setUint32(40, n * ch * 2, true);
  for (let c = 0; c < ch; c++) { const d = buf.getChannelData(c); for (let i = 0; i < n; i++) v.setInt16(44 + (i * ch + c) * 2, Math.max(-1, Math.min(1, d[i])) * 32767, true); }
  return new Blob([v.buffer], { type: 'audio/wav' });
}
export async function decode(blob) { return audio().decodeAudioData(await blob.arrayBuffer()); }

/** Reproductor con cuenta atrás: time() es negativo hasta que empieza la música. */
export class Player {
  constructor(buffer, { start = 0, lead = 0, ticks = false, at = 0, rate = 1, loop = false } = {}) {
    const c = audio(), t0 = c.currentTime + lead + .06; this.rate = rate; this.t0 = t0 - at / rate; this.alive = true;
    if (buffer) { this.src = c.createBufferSource(); this.src.buffer = buffer; this.src.playbackRate.value = rate; this.src.loop = loop; this.src.connect(out); this.src.start(t0, start + at); }
    if (ticks) for (let i = 1; i <= 3; i++) if (i <= lead) beep(t0 - i, 660); if (ticks) beep(t0, 990);
  }
  time() { return (audio().currentTime - this.t0 - Math.min(.25, audio().outputLatency || 0)) * this.rate; }
  pause() { audio().suspend(); }
  resume() { audio().resume(); }
  stop() { this.alive = false; try { this.src?.stop(); } catch { /* ya parado */ } }
}
/** Efectos cortos: acierto (sube con la racha), dorado, fallo, premio y golpe. */
export const sfx = {
  hit(n = 0, v = 1) { const k = [0, 2, 4, 7, 9, 12, 14, 16][Math.min(7, n)]; beep(0, hz(76 + k), .07 * v, .12); if (n >= 4) beep(audio().currentTime + .07, hz(83 + k), .06 * v, .16); },
  gold() { [0, 4, 7, 12].forEach((k, i) => beep(audio().currentTime + i * .06, hz(76 + k), .1, .2)); },
  miss() { beep(0, 150, .1, .16); },
  prize() { [0, 4, 7, 12, 16, 19].forEach((k, i) => beep(audio().currentTime + i * .1, hz(69 + k), .13, .3)); },
  pop() { beep(0, 620 + Math.random() * 300, .12, .07); },
};
export function beep(t, f = 880, v = .16, d = .14) {
  const c = audio(), o = c.createOscillator(), g = c.createGain(); t = t || c.currentTime; o.frequency.value = f; o.type = 'triangle';
  g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(.001, t + d); o.connect(g); g.connect(c.destination); o.start(t); o.stop(t + d);
}

/** Música suave de los menús: marimba, bajo y un poco de ritmo, en un bucle de ocho compases. */
let tune; const menuTune = () => tune ||= (async () => {
  const S = 60 / 100 / 4, D = 8 * 16 * S, sr = 32000, c = new OfflineAudioContext(2, Math.ceil(D * sr), sr), CH = [[60, 64, 67, 71], [57, 60, 64, 67], [53, 57, 60, 64], [55, 59, 62, 65]], out = c.createGain(); out.connect(c.destination);
  const note = (t, m, v, d, type = 'sine') => { const o = c.createOscillator(), g = c.createGain(); o.type = type; o.frequency.value = hz(m); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + .008); g.gain.exponentialRampToValueAtTime(.0006, Math.min(D, t + d)); o.connect(g); g.connect(out); o.start(t); o.stop(Math.min(D, t + d)); };
  const nb = c.createBuffer(1, sr / 10, sr), nd = nb.getChannelData(0); for (let i = 0; i < nd.length; i++) nd[i] = (Math.random() * 2 - 1) * Math.exp(-i / 260); const shake = (t, v) => { const s = c.createBufferSource(), q = c.createBiquadFilter(), g = c.createGain(); q.type = 'highpass'; q.frequency.value = 6500; g.gain.value = v; s.buffer = nb; s.connect(q); q.connect(g); g.connect(out); s.start(t); };
  const A = [0, 2, 3, 1, 2, 0, 3, 2], B = [3, 1, 2, 0, 1, 3, 2, 1], R = [0, 3, 6, 8, 11, 13];
  for (let b = 0; b < 8; b++) { const ch = CH[b % 4]; R.forEach((s, i) => { const m = ch[(b > 3 ? B : A)[(i + b) % 8]] + 12, t = (b * 16 + s) * S; note(t, m, .2, .55); note(t, m + 12, .05, .2); }); for (const s of [0, 6, 10]) note((b * 16 + s) * S, ch[0] - 24, .34, .5, 'triangle'); for (const k of ch) note(b * 16 * S, k, .035, 2.3, 'triangle'); for (let s = 0; s < 16; s += 2) shake((b * 16 + s) * S, s % 8 === 4 ? .16 : .07); }
  return c.startRendering();
})();
let node = null, want = false;
/** Enciende o apaga la música de los menús con un fundido corto. */
export async function menuMusic(on) {
  want = on; const c = audio();
  if (!on) { if (node) { const { s, g } = node; node = null; g.gain.cancelScheduledValues(c.currentTime); g.gain.setTargetAtTime(0, c.currentTime, .12); s.stop(c.currentTime + .7); } return; }
  if (node) return; const b = await menuTune().catch(() => null); if (!want || node || !b) return; const s = c.createBufferSource(), g = c.createGain(); s.buffer = b; s.loop = true; g.gain.setValueAtTime(0, c.currentTime); g.gain.linearRampToValueAtTime(.42, c.currentTime + 1.2); s.connect(g); g.connect(c.destination); s.start(); node = { s, g };
}

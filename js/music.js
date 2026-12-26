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
};
const hz = m => 440 * 2 ** ((m - 69) / 12), cache = {};

export async function renderTrack(id, secs) {
  const key = id + Math.ceil(secs); if (cache[key]) return cache[key];
  const T = TRACKS[id], sr = 32000, c = new OfflineAudioContext(2, Math.ceil(secs * sr), sr), S = 60 / T.bpm / 4;
  const master = c.createDynamicsCompressor(); master.connect(c.destination);
  const noise = c.createBuffer(1, sr / 2, sr), nd = noise.getChannelData(0); for (let i = 0; i < nd.length; i++) nd[i] = Math.random() * 2 - 1;
  const env = (t, v, d) => { const g = c.createGain(); g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(.001, t + d); g.connect(master); return g; };
  const osc = (t, type, f, v, d, cut) => { const o = c.createOscillator(); o.type = type; o.frequency.value = f; let e = env(t, v, d); if (cut) { const q = c.createBiquadFilter(); q.type = 'lowpass'; q.frequency.setValueAtTime(cut, t); q.frequency.exponentialRampToValueAtTime(200, t + d); q.connect(e); e = q; } o.connect(e); o.start(t); o.stop(t + d); return o; };
  const kick = t => { const o = osc(t, 'sine', 150, .95, .28); o.frequency.setValueAtTime(150, t); o.frequency.exponentialRampToValueAtTime(42, t + .12); };
  const ns = (t, f, v, d, type = 'highpass') => { const s = c.createBufferSource(); s.buffer = noise; const q = c.createBiquadFilter(); q.type = type; q.frequency.value = f; s.connect(q); q.connect(env(t, v, d)); s.start(t); s.stop(t + d); };
  const total = Math.floor(secs / S), mel = [0, 7, 12, 10, 7, 3, 7, 10, 12, 15, 12, 10, 7, 10, 7, 3];
  for (let i = 0; i < total; i++) {
    const t = i * S, s = i % 16, bar = Math.floor(i / 16), n = T.root + T.prog[bar % 4], on = bar >= 1;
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
  constructor(buffer, { start = 0, lead = 0, ticks = false, at = 0 } = {}) {
    const c = audio(), t0 = c.currentTime + lead + .06; this.t0 = t0 - at; this.alive = true;
    if (buffer) { this.src = c.createBufferSource(); this.src.buffer = buffer; this.src.connect(out); this.src.start(t0, start + at); }
    if (ticks) for (let i = 1; i <= 3; i++) if (i <= lead) beep(t0 - i, 660); if (ticks) beep(t0, 990);
  }
  time() { return audio().currentTime - this.t0 - Math.min(.25, audio().outputLatency || 0); }
  pause() { audio().suspend(); }
  resume() { audio().resume(); }
  stop() { this.alive = false; try { this.src?.stop(); } catch { /* ya parado */ } }
}
export function beep(t, f = 880, v = .16, d = .14) {
  const c = audio(), o = c.createOscillator(), g = c.createGain(); t = t || c.currentTime; o.frequency.value = f; o.type = 'triangle';
  g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(.001, t + d); o.connect(g); g.connect(c.destination); o.start(t); o.stop(t + d);
}

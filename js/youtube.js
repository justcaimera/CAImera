// Reproductor oficial de YouTube, pequeño y visible. El reloj del juego sigue al vídeo, así que anuncios y cortes no descuadran el baile.
import { audio, beep } from './music.js';
const box = document.getElementById('ytBox'); let api, yt, onState = () => {}, onErr = () => {};

/** Saca el identificador y el minuto de inicio de un enlace de YouTube. */
export function parseLink(s) {
  s = s.trim(); if (/^[\w-]{11}$/.test(s)) return { id: s, from: 0 };
  let u; try { u = new URL(/^https?:/.test(s) ? s : 'https://' + s); } catch { return null; }
  const h = u.hostname.replace(/^(www|m|music)\./, ''); let id = null;
  if (h === 'youtu.be') id = u.pathname.slice(1, 12); else if (h === 'youtube.com' || h === 'youtube-nocookie.com') id = u.searchParams.get('v') || u.pathname.match(/^\/(?:shorts|embed|live)\/([\w-]{11})/)?.[1];
  if (!/^[\w-]{11}$/.test(id || '')) return null;
  const t = (u.searchParams.get('t') || u.searchParams.get('start') || '').match(/^(?:(\d+)h)?(?:(\d+)m)?(?:(\d+)s?)?$/); return { id, from: t ? (+t[1] || 0) * 3600 + (+t[2] || 0) * 60 + (+t[3] || 0) : 0 };
}
const MSG = { 2: 'Ese enlace no es válido.', 5: 'YouTube no puede reproducir ese vídeo aquí.', 100: 'Ese vídeo no existe o es privado.', 101: 'El autor de ese vídeo no permite reproducirlo fuera de YouTube. Prueba con otro.', 150: 'El autor de ese vídeo no permite reproducirlo fuera de YouTube. Prueba con otro.', 153: 'YouTube no permite reproducir ese vídeo en esta página.' };

function load() {
  return api ||= new Promise((ok, no) => {
    const fail = () => { api = null; no(new Error('No se puede conectar con YouTube desde aquí. Revisa la conexión y usa la web del juego, no el enlace de Claude.')); };
    const t = setTimeout(fail, 12000); window.onYouTubeIframeAPIReady = () => {
      yt = new YT.Player('yt', { width: '100%', height: '100%', host: 'https://www.youtube-nocookie.com', playerVars: { controls: 1, rel: 0, playsinline: 1, origin: location.origin },
        events: { onReady: () => { clearTimeout(t); ok(yt); }, onStateChange: e => onState(e.data), onError: e => onErr(new Error(MSG[e.data] || 'YouTube no puede reproducir ese vídeo.')) } });
    };
    const s = document.createElement('script'); s.src = 'https://www.youtube.com/iframe_api'; s.onerror = () => { clearTimeout(t); s.remove(); fail(); }; document.head.append(s);
  });
}
export const showBox = on => { box.hidden = !on; };
/** Prepara un vídeo sin reproducirlo; falla con un mensaje para el jugador. */
export async function prepare(id) {
  await load(); await new Promise((ok, no) => { const t = setTimeout(ok, 5000), end = f => v => { clearTimeout(t); onState = onErr = () => {}; f(v); }; onErr = end(no); onState = s => { if (s === 5) end(ok)(); }; yt.cueVideoById(id); });
}

/** Misma interfaz que Player: time() es negativo hasta que empieza a sonar. */
export class YTPlayer {
  constructor(a, { start = 0, lead = 0, at = 0 } = {}) {
    this.start = (a.from || 0) + start; this.at = at; this.phase = 'load'; this.lead = Math.min(3, lead); this.last = -1; this.t = lead ? -9 : at; this.born = performance.now(); showBox(true);
    onErr = e => { this.error = e; }; onState = s => { this.state = s; if (s === 0) this.ended = true; };
    // primero se reproduce un instante, para que los anuncios salgan antes de la cuenta atrás
    if (yt.getVideoData?.().video_id === a.id) { yt.seekTo(this.start + at, true); yt.playVideo(); } else yt.loadVideoById(a.id, this.start + at);
  }
  get duration() { return yt.getDuration?.() || 0; }
  get waiting() { return this.phase === 'load' || this.phase === 'go'; }
  get stuck() { return this.waiting && performance.now() - this.born > 5000; }
  time() {
    const now = performance.now(), cur = yt.getCurrentTime?.() || 0, moving = this.state === 1 && cur > this.start + this.at + .05;
    if (this.phase === 'load') { if (!moving) return this.t; if (!this.lead) this.phase = 'play'; else { yt.pauseVideo(); yt.seekTo(this.start, true); this.phase = 'count'; this.c0 = audio().currentTime; for (let i = 0; i < 3; i++) beep(this.c0 + i + .01, 660); } }
    if (this.phase === 'count') { this.t = audio().currentTime - this.c0 - this.lead; if (this.t < 0) return this.t; this.t = -.001; this.phase = 'go'; this.born = now; yt.playVideo(); return this.t; }
    if (this.phase === 'go') { if (!moving) return this.t; this.phase = 'play'; }
    // YouTube informa de la posición a saltos: se interpola entre ellos
    if (cur !== this.last) { this.last = cur; this.lastAt = now; }
    const est = cur - this.start + (this.state === 1 ? Math.min(.4, (now - this.lastAt) / 1000) : 0);
    this.t = Math.abs(est - this.t) > .6 ? est : Math.max(this.t, est); return this.t;
  }
  pause() { yt.pauseVideo(); }
  resume() { if (this.phase !== 'count') yt.playVideo(); }
  stop() { if (this.dead) return; this.dead = true; onState = onErr = () => {}; try { yt.pauseVideo(); } catch { /* aún sin cargar */ } showBox(false); }
}

/** Vídeo que el juego para y sigue cuando quiere. playing: suena de verdad (ya sin anuncio ni carga). */
export class YTMusic {
  constructor(a) { this.from = a.from || 0; this.id = a.id; this.pos = this.from; showBox(true); onErr = e => { this.error = e; }; onState = s => { this.state = s; if (s === 0) { this.pos = this.from; if (this.want) this.play(); } }; }
  play() { this.want = true; this.mark = this.pos; this.state = -1; this.born = performance.now(); if (yt.getVideoData?.().video_id === this.id && this.used) { yt.seekTo(this.pos, true); yt.playVideo(); } else { this.used = true; yt.loadVideoById(this.id, this.pos); } }
  get playing() { return this.want && this.state === 1 && (yt.getCurrentTime?.() || 0) > this.mark + .05; }
  get stuck() { return this.want && !this.playing && performance.now() - this.born > 5000; }
  pause() { if (!this.want) return; if (this.playing) this.pos = yt.getCurrentTime(); this.want = false; yt.pauseVideo(); }
  stop() { if (this.dead) return; this.dead = true; this.want = false; onState = onErr = () => {}; try { yt.pauseVideo(); } catch { /* aún sin cargar */ } showBox(false); }
}

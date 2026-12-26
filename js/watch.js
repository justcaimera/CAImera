// Vigila la cámara durante la partida: avisa si no se ve bien al jugador y, si desaparece, para el juego en vez de contarle fallos.
import { legsVisible } from './body.js';
const TXT = { nadie: 'No te veo. Ponte delante de la cámara', falta: 'No veo a todos los jugadores', pies: 'No te veo los pies: aléjate un poco', alto: 'Te sales por arriba: aléjate un poco', lado: 'Te sales de la imagen: ponte más al centro', lejos: 'Estás muy lejos: acércate un poco', luz: 'Falta luz: enciende una lámpara delante de ti' };
export class Watch {
  constructor(n, seated) { this.n = n; this.seated = seated; this.since = {}; this.quiet = {}; this.count = {}; this.lum = []; this.at = performance.now(); this.people = []; this.legs = null; this.first = 0; this.c = document.createElement('canvas'); this.c.width = 32; this.c.height = 18; this.q = this.c.getContext('2d', { willReadFrequently: true }); this.next = 0; }
  see(people, now) { this.people = people; if (people.length) { this.at = now; if (this.legs === null) { this.first ||= now; this.sum = (this.sum || 0) + (legsVisible(people[0]) ? 1 : -1); if (now - this.first > 2500) this.legs = this.sum > 0; } } }
  /** Segundos sin ver a nadie. */
  gone(now) { return (now - this.at) / 1000; }
  light(video, now) { if (now < this.next || !video.videoWidth) return; this.next = now + 2000; this.q.drawImage(video, 0, 0, 32, 18); const d = this.q.getImageData(0, 0, 32, 18).data; let s = 0; for (let i = 0; i < d.length; i += 4) s += d[i] * .3 + d[i + 1] * .59 + d[i + 2] * .11; this.lum.push(s / 576); if (this.lum.length > 200) this.lum.shift(); }
  /** Qué falla ahora mismo, o ''. aspect: ancho entre alto de la imagen. */
  check(now, aspect) {
    const P = this.people, bad = { nadie: this.gone(now) > .5, falta: P.length > 0 && P.length < this.n, pies: this.legs && !this.seated && P.some(f => !legsVisible(f)), alto: P.some(f => f.img && f.img[0].y < .03), lado: P.some(f => f.hx < aspect * .07 || f.hx > aspect * .93), lejos: P.some(f => f.scale < .075), luz: this.lum.length > 1 && this.lum.slice(-2).every(l => l < 34) }, wait = { nadie: 600, falta: 2200, pies: 2500, alto: 1500, lado: 900, lejos: 2500, luz: 0 };
    let out = ''; for (const k in TXT) { if (!bad[k]) { this.since[k] = 0; continue; } this.since[k] ||= now; if (now - this.since[k] < wait[k]) continue; const q = this.quiet[k]; if (!q || now - q > 14000) { this.quiet[k] = now; this.count[k] = (this.count[k] || 0) + 1; } if (k === 'nadie' || now - this.quiet[k] < 3800) { out ||= k; } } // cada aviso se enseña unos segundos y descansa
    return out;
  }
}
export const warnText = k => TXT[k] || '', WARN = { nadie: 'no se ve a nadie', falta: 'falta un jugador', pies: 'no se ven los pies', alto: 'demasiado cerca', lado: 'fuera de los lados', lejos: 'demasiado lejos', luz: 'poca luz' };

// Imagen del podio para compartir: solo salen los personajes, nunca la cámara.
import { cheer } from './cheer.js';
const INK = '#2b0b1e', W = 1080, H = 1350, load = src => new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = no; i.src = src; });
/** list: [{ ch, name, score, place }] ya ordenados. Devuelve un Blob PNG. */
export async function podium(stage, { game, list, note, logo }) {
  await document.fonts?.ready; const c = document.createElement('canvas'), q = c.getContext('2d'); c.width = W; c.height = H; const T = '"Bowlby One",Impact,sans-serif';
  q.fillStyle = '#e8232f'; q.fillRect(0, 0, W, H); q.fillStyle = '#ff7a5c'; for (let i = 0; i < 18; i++) { const a = i * Math.PI / 9; q.beginPath(); q.moveTo(W / 2, 760); q.arc(W / 2, 760, 1300, a, a + Math.PI / 18); q.fill(); } const g = q.createRadialGradient(W / 2, 700, 60, W / 2, 700, 620); g.addColorStop(0, 'rgba(255,240,190,.75)'); g.addColorStop(1, 'rgba(255,240,190,0)'); q.fillStyle = g; q.fillRect(0, 0, W, H);
  const COL = ['#ffd23f', '#19c2b5', '#ff8fc4', '#ffffff', '#2f6bff']; for (let i = 0; i < 90; i++) { q.save(); q.translate((i * 397) % W, (i * 263) % 860); q.rotate(i); q.fillStyle = COL[i % 5]; q.fillRect(-9, -5, 18, 10); q.restore(); }
  const fit = (t, x, y, size, max, col = '#fff', edge = 12) => { q.textAlign = 'center'; q.textBaseline = 'middle'; do q.font = `400 ${size}px ${T}`; while (q.measureText(t).width > max && (size -= 2) > 18); q.lineJoin = 'round'; q.lineWidth = edge; q.strokeStyle = INK; q.strokeText(t, x, y); q.fillStyle = col; q.fillText(t, x, y); };
  try { const l = await load(logo); q.drawImage(l, W / 2 - 235, 34, 470, 470 * 486 / 1318); } catch { fit('Just cAImera', W / 2, 110, 80, 800); } fit(game, W / 2, 262, 64, 960, '#ffd23f');
  const n = list.length, SP = n === 1 ? [[W / 2, 190, 330]] : n === 2 ? [[W * .32, 220, 330], [W * .69, 140, 330]] : n === 3 ? [[W / 2, 230, 300], [W * .2, 160, 300], [W * .8, 110, 300]] : [[W * .375, 230, 236], [W * .13, 160, 236], [W * .62, 120, 236], [W * .87, 70, 236]], base = 1170; q.fillStyle = INK; q.fillRect(0, base, W, H - base);
  for (let i = n - 1; i >= 0; i--) {
    const p = list[i], [x, h, w] = SP[i], won = p.place === 1, fh = n > 3 ? 560 : 640; q.fillStyle = INK; q.fillRect(x - w / 2 - 8, base - h - 8, w + 16, h + 8); q.fillStyle = ['#ffd23f', '#dfe6ee', '#e2a06a', '#ff8fc4'][p.place - 1]; q.fillRect(x - w / 2, base - h, w, h); if (n > 1) fit(String(p.place), x, base - h + Math.min(h * .5, 80), Math.min(110, h * .75), w, '#fff', 14);
    const [pose] = cheer(p.ch, won, won ? .16 : .4), f = await stage.figure(p.ch, pose), fw = fh * f.width / f.height; q.drawImage(f, x - fw / 2, base - h - fh * .965, fw, fh); fit(p.name, x, base + 38, 40, w + 20, '#fff', 0); fit(p.score, x, base + 84, 34, w + 20, '#ffd23f', 0);
  }
  if (note) fit(note, W / 2, 322, 36, 960); fit('justcaimera.github.io/CAImera', W / 2, H - 38, 28, 900, '#ffd9cc', 0); return new Promise(ok => c.toBlob(ok, 'image/png'));
}

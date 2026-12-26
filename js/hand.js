// Puntero con la mano: levántala, apunta a un botón y mantenla quieta para pulsarlo.
const DWELL = 1.1, cur = document.getElementById('hand');
let on = false, x = .5, y = .5, side = 0, target = null, held = 0, idle = 9, done = null;
export const hand = {
  get on() { return on; },
  set(v) { on = v; idle = 9; target = done = null; held = 0; cur.hidden = true; mark(null); },
  /** people: personas detectadas; se usa la primera que tenga una mano levantada. */
  see(people, aspect) {
    for (const f of people) {
      if (!f) continue; const im = f.img, T = f.scale, X = i => (1 - im[i].x) * aspect; let best = 0, up = .3;
      for (const [s, w, sh, hip] of [[-1, 15, 11, 23], [1, 16, 12, 24]]) { const h = (im[hip].y - im[w].y) / T + (s === side ? .15 : 0); if ((im[w].visibility ?? 1) > .5 && h > up) { up = h; best = s; } }
      if (!best) continue; const [w, sh] = best < 0 ? [15, 11] : [16, 12];
      const nx = .5 + ((X(w) - X(sh)) / T - best * .45) / 1.9, ny = (im[w].y - im[sh].y + .75 * T) / (1.15 * T), c = v => Math.max(.01, Math.min(.99, v));
      if (idle > .5 || best !== side) { x = c(nx); y = c(ny); } side = best; idle = 0; this.want = [c(nx), c(ny)]; return;
    }
  },
  step(dt, active) {
    if (!on) return; idle += dt; const show = active && idle < .5 && this.want; cur.hidden = !show; if (!show) { mark(null); held = 0; return; }
    const k = 1 - Math.exp(-dt / .09); x += (this.want[0] - x) * k; y += (this.want[1] - y) * k; const px = x * innerWidth, py = y * innerHeight; cur.style.transform = `translate(${px}px,${py}px)`;
    const at = document.elementFromPoint(px, py), b = at?.closest('button:not(:disabled),#rvMoves canvas') || near(px, py);
    if (b !== done) done = null; if (b !== target) { mark(b); held = 0; } else if (b && b !== done) held += dt;
    cur.style.setProperty('--p', b && b !== done ? Math.min(1, held / DWELL) : 0);
    if (b && b !== done && held >= DWELL) { done = b; held = 0; b.click(); }
    const box = at?.closest('.body,.strip'); if (box) { const r = box.getBoundingClientRect(); if (box.scrollHeight > r.height + 4 && !box.matches('.strip')) { const u = (py - r.top) / r.height; if (u > .86) box.scrollTop += dt * 420; else if (u < .14) box.scrollTop -= dt * 420; } else if (box.scrollWidth > r.width + 4) { const u = (px - r.left) / r.width; if (u > .86) box.scrollLeft += dt * 420; else if (u < .14) box.scrollLeft -= dt * 420; } }
  },
};
function mark(b) { target?.classList.remove('aim'); target = b; b?.classList.add('aim'); }
/** Imán: el botón visible más cercano, si está a menos de 26 píxeles. */
function near(px, py) {
  let best = null, d = 26; for (const b of document.querySelectorAll('.scr.on button:not(:disabled)')) { const r = b.getBoundingClientRect(); if (!r.width) continue; const q = Math.hypot(Math.max(r.left - px, 0, px - r.right), Math.max(r.top - py, 0, py - r.bottom)); if (q < d) { const e = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2); if (e && b.contains(e)) { d = q; best = b; } } } return best;
}

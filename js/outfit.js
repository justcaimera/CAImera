// Colores de ropa para las personas realistas: se tiñe la textura original por zonas y se conservan pliegues, rayas y piel.
const R = (...a) => a, S = (y0, y1, w = .31) => [[0, y0, w, y1], [1 - w, y0, 1, y1]];
/** Zonas de la textura (x0, y0, x1, y1 de 0 a 1) de la parte de arriba (a) y de abajo (b). */
const Z = {
  laura: { a: [R(.31, .03, .69, .97), ...S(.25, .56)], b: S(.56, 1) }, pablo: { a: [R(.315, .02, .685, .87), ...S(.42, .615, .325)], b: S(0, .25) }, emma: { a: [R(.325, .02, .675, .88), ...S(.28, .515, .34)], b: S(.54, 1, .32) },
  samu: { a: [R(.31, 0, .69, .9), ...S(.42, .625)], b: S(0, .235) }, mei: { a: [R(.3, 0, .7, 1)], b: S(.575, 1, .3) }, dani: { a: [R(.29, 0, .71, .93)], b: S(0, .2, .29) }, clara: { a: [R(.33, 0, .67, .78)], b: S(.555, 1, .33) },
  ivan: { a: [R(.3, 0, .7, .97), ...S(.44, .73)], b: S(0, .455, .3) }, nico: { a: [R(.315, 0, .685, .86), ...S(.44, .84)], b: S(0, .43, .32) }, ana: { a: [R(.33, 0, .67, .8)], b: S(.51, 1, .325) }, ramon: { a: [R(.285, .14, .715, .88), ...S(.44, .84)], b: S(0, .455) },
};
const hex = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));
/** ¿Es piel? Tono anaranjado claro o tostado, más rojo que azul. */
const skin = (id, r, g, b) => { const M = Math.max(r, g, b), m = Math.min(r, g, b), c = M - m; if (M !== r || c < 18) return false; const h = 60 * (g - b) / c, s = c / M; return id === 'samu' ? false : h > 8 && h < 42 && s > .2 && s < .68 && M > 95; };
/** Que haya piel dentro de la zona de ropa; en los demás no se busca, para no dejar manchas en telas claras. */
const BARE = new Set(['laura', 'mei', 'ana', 'clara']);
/** Devuelve un lienzo con la ropa teñida. top y low: color #rrggbb o nada para dejar el original. */
export function dye(id, img, top, low) {
  const w = img.naturalWidth || img.width, h = img.naturalHeight || img.height, c = document.createElement('canvas'); c.width = w; c.height = h; const q = c.getContext('2d', { willReadFrequently: true }); q.drawImage(img, 0, 0);
  for (const [list, col] of [[Z[id]?.a, top], [Z[id]?.b, low]]) {
    if (!list || !col) continue; const [R0, G0, B0] = hex(col), parts = list.map(([x0, y0, x1, y1]) => [Math.round(x0 * w), Math.round(y0 * h), Math.round((x1 - x0) * w), Math.round((y1 - y0) * h)]).map(b => [b, q.getImageData(...b)]);
    const lum = (d, i) => d[i] * .3 + d[i + 1] * .59 + d[i + 2] * .11, L = []; for (const [, { data: d }] of parts) for (let i = 0; i < d.length; i += 4 * 97) { const l = lum(d, i); if (l > 6 && !(BARE.has(id) && skin(id, d[i], d[i + 1], d[i + 2]))) L.push(l); } L.sort((a, b) => a - b); const mid = Math.max(16, L[Math.floor(L.length * .62)] || 90);
    for (const [b, im] of parts) { const d = im.data; for (let i = 0; i < d.length; i += 4) { if (BARE.has(id) && skin(id, d[i], d[i + 1], d[i + 2])) continue; const k = Math.min(1.7, lum(d, i) / mid), hi = Math.max(0, k - 1) * .5, u = Math.min(1, k); d[i] = (R0 + (255 - R0) * hi) * u; d[i + 1] = (G0 + (255 - G0) * hi) * u; d[i + 2] = (B0 + (255 - B0) * hi) * u; } q.putImageData(im, b[0], b[1]); }
  }
  return c;
}

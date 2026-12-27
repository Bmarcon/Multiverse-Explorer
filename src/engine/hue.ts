// Dressing people in different colours without touching their skin.
/**
 * Turns the colour of a picture’s pixels (four bytes each, `w` to a row) by `deg`. Greys, and anything from skin to straw, stay as drawn.
 * `least` is how many pixels have to touch before they count as clothes: a pair of lips doesn’t, and nor does the shine on a forehead.
 */
export function recolour(a: Uint8ClampedArray, w: number, deg: number, least = 0): void {
  const n = a.length / 4, hues = new Float32Array(n).fill(-1);
  for (let i = 0; i < a.length; i += 4) {
    if (!a[i + 3]) continue;
    const R = a[i]! / 255, G = a[i + 1]! / 255, B = a[i + 2]! / 255, mx = Math.max(R, G, B), mn = Math.min(R, G, B), ch = mx - mn;
    if (ch < 0.12) continue;
    let h = mx === R ? ((G - B) / ch) % 6 : mx === G ? (B - R) / ch + 2 : (R - G) / ch + 4;
    h = (h * 60 + 360) % 360;
    if (h > 8 && h < 48) continue;
    hues[i / 4] = h;
  }
  if (least) {
    const seen = new Uint8Array(n);
    for (let i = 0; i < n; i++) {
      if (hues[i]! < 0 || seen[i]) continue; const l = [i]; seen[i] = 1;
      for (let k = 0; k < l.length; k++) { const q = l[k]!, X = q % w; for (let dy = -w; dy <= w; dy += w) for (let dx = -1; dx <= 1; dx++) { const j = q + dy + dx; if (j >= 0 && j < n && X + dx >= 0 && X + dx < w && hues[j]! >= 0 && !seen[j]) { seen[j] = 1; l.push(j); } } }
      if (l.length < least) for (const q of l) hues[q] = -1;
    }
  }
  for (let k = 0; k < n; k++) {
    if (hues[k]! < 0) continue; const i = k * 4, mx = Math.max(a[i]!, a[i + 1]!, a[i + 2]!), s = (mx - Math.min(a[i]!, a[i + 1]!, a[i + 2]!)) / mx, h = (hues[k]! + deg + 360) % 360;
    const f = (m: number) => { const q = (m + h / 60) % 6; return mx - mx * s * Math.max(0, Math.min(q, 4 - q, 1)); };
    a[i] = f(5); a[i + 1] = f(3); a[i + 2] = f(1);
  }
}
type Paint = readonly [r: number, g: number, b: number];
/** Patches of pixels that pass, joined along their sides. */
function patches(n: number, w: number, on: (i: number) => boolean): number[][] {
  const seen = new Uint8Array(n), out: number[][] = [];
  for (let i = 0; i < n; i++) {
    if (seen[i] || !on(i)) continue; const l = [i]; seen[i] = 1;
    for (let k = 0; k < l.length; k++) { const q = l[k]!, X = q % w; for (const j of [q - w, q + w, X ? q - 1 : -1, X < w - 1 ? q + 1 : -1]) if (j >= 0 && j < n && !seen[j] && on(j)) { seen[j] = 1; l.push(j); } }
    out.push(l);
  }
  return out;
}
/**
 * Which parts of a picture of the hero are hair (1) and which are coat (2). Hair is brown and starts near the top, and boots are brown and don’t.
 * A coat is pale and hangs below the chin, and the whites of the eyes are pale and don’t. `face` is a portrait: bigger, with more shading to trip over.
 */
export function parts(a: Uint8ClampedArray, w: number, face: boolean): Uint8Array {
  const n = a.length / 4, h = n / w, out = new Uint8Array(n), row = (i: number) => Math.floor(i / w) / h;
  const top = (i: number) => Math.max(a[i * 4]!, a[i * 4 + 1]!, a[i * 4 + 2]!), sat = (i: number) => { const m = top(i); return m ? (m - Math.min(a[i * 4]!, a[i * 4 + 1]!, a[i * 4 + 2]!)) / m : 0; };
  const brown = (i: number) => { const [r, g, b] = [a[i * 4]!, a[i * 4 + 1]!, a[i * 4 + 2]!], m = top(i), s = sat(i); return !!a[i * 4 + 3] && r >= g && g >= b - 4 && m < 173 && s > 0.28 && (face ? m > 44 && (m < 104 || s > 0.63) : m > 23 && m * s >= 9); };
  const pale = (i: number) => !!a[i * 4 + 3] && top(i) >= (face ? 70 : 88) && sat(i) < 0.24;
  // Long hair comes down either side of a face, and a shadow under the chin is in the middle, and so are the eyes.
  const beside = (l: number[]) => l.length > 9 && l.reduce((t, i) => t + Math.abs((i % w) + 0.5 - w / 2), 0) / l.length > w * 0.2;
  for (const l of patches(n, w, brown)) if (row(l[0]!) < (face ? 0.52 : l.length > 5 ? 0.42 : 0.3) || (face && beside(l))) for (const i of l) if (face || row(i) < 0.6) out[i] = 1;
  // A glint in the hair is nearly the colour of skin. It has hair all round it, and skin doesn’t.
  if (!face) for (let i = w; i < n - w; i++) if (!out[i] && a[i * 4 + 3] && top(i) >= 100 && sat(i) > 0.45 && [-w - 1, -w, 1 - w, -1, 1, w - 1, w, w + 1].filter((d) => out[i + d] === 1).length > 5) out[i] = 1;
  for (const l of patches(n, w, pale)) if (face ? l.length > 14 && l.reduce((t, i) => t + row(i), 0) / l.length > 0.74 : row(l[l.length - 1]!) > 0.47 || l.length > 9) for (const i of l) out[i] = 2;
  return out;
}
/** Paints the hero’s hair and coat, keeping the light and shade they were drawn with. Leave a colour out to leave that part alone. */
export function dress(a: Uint8ClampedArray, w: number, face: boolean, hair?: Paint, coat?: Paint): void {
  if (!hair && !coat) return; const p = parts(a, w, face);
  for (let i = 0; i < p.length; i++) {
    const c = p[i] === 1 ? hair : p[i] === 2 ? coat : undefined; if (!c) continue;
    const k = i * 4, t = Math.max(a[k]!, a[k + 1]!, a[k + 2]!) / (c === hair ? 112 : 244);
    for (let j = 0; j < 3; j++) a[k + j] = Math.round(t <= 1 ? c[j]! * t : c[j]! + (255 - c[j]!) * Math.min(0.6, (t - 1) * 0.6));
  }
}

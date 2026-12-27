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

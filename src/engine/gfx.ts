// Atlas, pixel text and view sizing.
export type Rect = [page: number, x: number, y: number, w: number, h: number, ax: number, ay: number];
interface AtlasJson { pages: string[]; s: Record<string, Rect>; f: Record<string, number> }

const pages: HTMLImageElement[] = [];
let S: Record<string, Rect> = {}, F: Record<string, number> = {};
const images = new Map<string, HTMLImageElement>();

export function loadImage(url: string): Promise<HTMLImageElement> {
  return new Promise((ok, no) => {
    const i = new Image();
    i.onload = () => ok(i);
    i.onerror = () => no(new Error('Could not load ' + url));
    i.src = url;
  });
}
/** In a locked-down web frame the game may show its own pictures but not copy them, and recolouring needs a copy. */
function copyable(i: HTMLImageElement): boolean {
  const c = document.createElement('canvas'), x = c.getContext('2d')!;
  c.width = c.height = 1; x.drawImage(i, 0, 0);
  try { x.getImageData(0, 0, 1, 1); return true; } catch { return false; }
}
/** tools/page.mjs puts the same picture beside the original as a script, which every frame allows. */
async function embedded(p: string, url: string): Promise<string> {
  await new Promise<void>((ok, no) => { const s = document.createElement('script'); s.src = url; s.onload = () => ok(); s.onerror = () => no(new Error('Could not load ' + url)); document.head.append(s); });
  return (globalThis as { MVX_ART?: Record<string, string> }).MVX_ART![p]!;
}
export async function loadAtlas(json: AtlasJson, base: string, onStep: (done: number, of: number) => void): Promise<void> {
  S = json.s;
  F = json.f;
  let n = 0;
  await Promise.all(json.pages.map(async (p, i) => {
    if (pages[i]) return onStep(++n, json.pages.length);
    let m = await loadImage(base + p);
    if (!copyable(m)) m = await loadImage(await embedded(p, base + p.replace('.png', '.js')));
    pages[i] = m; onStep(++n, json.pages.length); }));
}
export async function image(url: string): Promise<HTMLImageElement> {
  const hit = images.get(url);
  if (hit) return hit;
  const i = await loadImage(url);
  images.set(url, i);
  return i;
}
export const imageNow = (url: string) => images.get(url);
export const page = (i: number) => pages[i]!;
export const has = (n: string) => n in S;
export const frames = (n: string) => F[n] ?? 0;
export const rect = (n: string) => S[n];
export function frame(n: string, t: number, fps: number, loop = true): string {
  const c = F[n] ?? 0;
  if (!c) return n;
  const i = Math.floor(t * fps);
  return `${n}#${loop ? i % c : Math.min(c - 1, i)}`;
}

const scratch = document.createElement('canvas');
scratch.width = scratch.height = 320;
const sctx = scratch.getContext('2d', { willReadFrequently: false })!;
export interface DrawOpt { flip?: boolean; scale?: number; sx?: number; sy?: number; alpha?: number; flash?: string; flashA?: number; rot?: number; hue?: number; clipB?: number }

const hueCache = new Map<string, HTMLCanvasElement>();
/** Recolours clothing only: skin, hair and grey stay as drawn. */
function hued(name: string, r: Rect, deg: number): HTMLCanvasElement {
  const k = name + '|' + deg;
  const hit = hueCache.get(k);
  if (hit) return hit;
  if (hueCache.size > 700) hueCache.clear();
  const c = document.createElement('canvas');
  c.width = r[3];
  c.height = r[4];
  const x = c.getContext('2d')!;
  x.drawImage(pages[r[0]]!, r[1], r[2], r[3], r[4], 0, 0, r[3], r[4]);
  const d = x.getImageData(0, 0, c.width, c.height), a = d.data;
  for (let i = 0; i < a.length; i += 4) {
    if (!a[i + 3]) continue;
    const R = a[i]! / 255, G = a[i + 1]! / 255, B = a[i + 2]! / 255, mx = Math.max(R, G, B), mn = Math.min(R, G, B), ch = mx - mn;
    if (ch < 0.12) continue;
    let h = mx === R ? ((G - B) / ch) % 6 : mx === G ? (B - R) / ch + 2 : (R - G) / ch + 4;
    h = (h * 60 + 360) % 360;
    if (h > 8 && h < 48) continue;
    h = (h + deg + 360) % 360;
    const s = ch / mx, f = (n: number) => { const q = (n + h / 60) % 6; return mx - mx * s * Math.max(0, Math.min(q, 4 - q, 1)); };
    a[i] = f(5) * 255; a[i + 1] = f(3) * 255; a[i + 2] = f(1) * 255;
  }
  x.putImageData(d, 0, 0);
  hueCache.set(k, c);
  return c;
}

export function draw(ctx: CanvasRenderingContext2D, name: string, x: number, y: number, o: DrawOpt = {}): boolean {
  const r = S[name];
  if (!r) return false;
  const [pg, sx, sy, w, h, ax, ay] = r;
  let src: CanvasImageSource = pages[pg]!, ox = sx, oy = sy;
  if (o.hue) { src = hued(name, r, o.hue); ox = oy = 0; }
  const kx = (o.scale ?? 1) * (o.sx ?? 1), ky = (o.scale ?? 1) * (o.sy ?? 1), plain = kx === 1 && ky === 1 && !o.rot;
  const H = o.clipB ? Math.max(1, h - o.clipB) : h;
  if (o.alpha !== undefined) ctx.globalAlpha = o.alpha;
  const X = Math.round(x), Y = Math.round(y);
  if (plain && !o.flip) ctx.drawImage(src, ox, oy, w, H, X - ax, Y - ay, w, H);
  else {
    ctx.save();
    ctx.translate(X, Y);
    if (o.rot) ctx.rotate(o.rot);
    ctx.scale(o.flip ? -kx : kx, ky);
    ctx.drawImage(src, ox, oy, w, H, -ax, -ay, w, H);
    ctx.restore();
  }
  if (o.flash && (o.flashA ?? 1) > 0 && w <= 320 && h <= 320) {
    sctx.globalCompositeOperation = 'copy';
    sctx.drawImage(src, ox, oy, w, H, 0, 0, w, H);
    sctx.globalCompositeOperation = 'source-in';
    sctx.fillStyle = o.flash;
    sctx.fillRect(0, 0, 320, 320);
    ctx.save();
    ctx.globalAlpha = (o.alpha ?? 1) * (o.flashA ?? 1);
    ctx.translate(X, Y);
    if (o.rot) ctx.rotate(o.rot);
    ctx.scale(o.flip ? -kx : kx, ky);
    ctx.drawImage(scratch, 0, 0, w, H, -ax, -ay, w, H);
    ctx.restore();
  }
  if (o.alpha !== undefined) ctx.globalAlpha = 1;
  return true;
}

/** Cuts one sprite out as a data URL so DOM menus can show it. */
const urls = new Map<string, string>();
export function spriteUrl(name: string, crop?: { x: number; y: number; w: number; h: number }): string {
  const k = name + (crop ? JSON.stringify(crop) : '');
  const hit = urls.get(k);
  if (hit) return hit;
  const r = S[name];
  if (!r) return '';
  const c = document.createElement('canvas');
  c.width = crop?.w ?? r[3];
  c.height = crop?.h ?? r[4];
  c.getContext('2d')!.drawImage(pages[r[0]]!, r[1], r[2], r[3], r[4], -(crop?.x ?? 0), -(crop?.y ?? 0), r[3], r[4]);
  const u = c.toDataURL();
  urls.set(k, u);
  return u;
}

// ---- text: rendered once, thresholded so it is truly pixel-sharp, then cached -------------------
const textCache = new Map<string, HTMLCanvasElement>();
export const FONT = { small: '8px "Silkscreen"', body: '12px "Pixelify Sans"' };
export function textImg(t: string, color: string, font: keyof typeof FONT = 'small', outline = '#1a1420'): HTMLCanvasElement {
  const k = font + color + outline + '|' + t;
  const hit = textCache.get(k);
  if (hit) return hit;
  if (textCache.size > 500) textCache.clear();
  const c = document.createElement('canvas'), x = c.getContext('2d', { willReadFrequently: true })!;
  x.font = FONT[font]; x.textRendering = 'optimizeSpeed';
  const w = Math.ceil(x.measureText(t).width) + 4, h = font === 'small' ? 13 : 18;
  c.width = w;
  c.height = h;
  x.font = FONT[font]; x.textRendering = 'optimizeSpeed';
  x.textBaseline = 'alphabetic';
  x.fillStyle = '#fff';
  x.fillText(t, 2, font === 'small' ? 9 : 13);
  const d = x.getImageData(0, 0, w, h), a = d.data, on = new Uint8Array(w * h);
  for (let i = 0; i < on.length; i++) on[i] = a[i * 4 + 3]! > 105 ? 1 : 0;
  x.clearRect(0, 0, w, h);
  if (outline) {
    x.fillStyle = outline;
    for (let q = 0; q < h; q++) for (let p = 0; p < w; p++) if (on[q * w + p]) x.fillRect(p - 1, q - 1, 3, 3);
  }
  x.fillStyle = color;
  for (let q = 0; q < h; q++) for (let p = 0; p < w; p++) if (on[q * w + p]) x.fillRect(p, q, 1, 1);
  textCache.set(k, c);
  return c;
}
export function text(ctx: CanvasRenderingContext2D, t: string, x: number, y: number, color = '#fff', o: { font?: keyof typeof FONT; align?: 'l' | 'c' | 'r'; outline?: string; alpha?: number; scale?: number } = {}): void {
  const i = textImg(t, color, o.font, o.outline ?? '#1a1420'), s = o.scale ?? 1, w = i.width * s;
  if (o.alpha !== undefined) ctx.globalAlpha = o.alpha;
  ctx.drawImage(i, Math.round(x - (o.align === 'c' ? w / 2 : o.align === 'r' ? w : 0)), Math.round(y - 9 * s), Math.round(w), Math.round(i.height * s));
  if (o.alpha !== undefined) ctx.globalAlpha = 1;
}

// ---- view ------------------------------------------------------------------------------------
export interface View { w: number; h: number; scale: number; css: number }
/** Bigger windows show more world, not bigger pixels. Always a whole number of device pixels per game pixel. */
/** Whole-number scale for this screen. A small room may be drawn bigger, as long as all of it still fits. */
export function viewFor(cssW: number, cssH: number, dpr: number, room?: { w: number; h: number }): View {
  const short = Math.min(cssW, cssH), target = Math.max(286, Math.min(430, 190 + short * 0.31));
  const scale = Math.max(1, Math.round((short * dpr) / target), room ? Math.floor(Math.min((cssW * dpr) / (room.w + 4), (cssH * dpr) / (room.h + 4))) : 1);
  return { w: Math.ceil((cssW * dpr) / scale), h: Math.ceil((cssH * dpr) / scale), scale, css: scale / dpr };
}

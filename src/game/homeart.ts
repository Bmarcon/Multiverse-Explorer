// Paints whatever home.ts has decided is in the garage. Small things are drawn small once, and kept.
import { TAU, clamp } from '../engine/math.ts';
import { draw, has, rect } from '../engine/gfx.ts';
import type { Prop } from '../world/map.ts';
import { ITEMS } from '../content/items.ts';
import { G } from './game.ts';
import * as S from './state.ts';
import { daylight, room } from './home.ts';
import { bulb } from './lines.ts';

const minis = new Map<string, HTMLCanvasElement>();
/** A sprite brought down to a few pixels, with an edge so that it still reads. */
function mini(name: string, size: number, edge = '#1a1420'): HTMLCanvasElement | null {
  const k = name + size + edge, hit = minis.get(k); if (hit) return hit;
  const r = rect(name); if (!r) return null;
  const big = document.createElement('canvas'), b = big.getContext('2d')!; big.width = r[3]; big.height = r[4]; draw(b, name, r[5], r[6]);
  const q = size / Math.max(r[3], r[4]), c = document.createElement('canvas'), x = c.getContext('2d')!; c.width = Math.ceil(r[3] * q) + 2; c.height = Math.ceil(r[4] * q) + 2;
  const put = (dx: number, dy: number) => x.drawImage(big, 1 + dx, 1 + dy, c.width - 2, c.height - 2);
  x.imageSmoothingQuality = 'high';
  if (edge) { for (const [dx, dy] of [[-1, 0], [1, 0], [0, -1], [0, 1]] as const) put(dx, dy); x.globalCompositeOperation = 'source-in'; x.fillStyle = edge; x.fillRect(0, 0, c.width, c.height); x.globalCompositeOperation = 'source-over'; }
  put(0, 0); if (minis.size > 160) minis.clear(); minis.set(k, c); return c;
}
/** Stood on a line, or hung about a point. */
const stand = (cx: CanvasRenderingContext2D, name: string, size: number, x: number, y: number) => { const c = mini(name, size); if (c) cx.drawImage(c, Math.round(x - c.width / 2), Math.round(y - c.height)); };

const DAY: Record<string, [number, number, number]> = { clear: [150, 204, 236], cloud: [168, 180, 192], rain: [122, 140, 158], storm: [84, 94, 116], fog: [192, 199, 199], snow: [202, 212, 222] };
const NIGHT: Record<string, [number, number, number]> = { clear: [18, 24, 54], cloud: [26, 28, 44], rain: [20, 26, 44], storm: [16, 18, 34], fog: [46, 50, 62], snow: [44, 50, 74] };
const PANE: [number, number][] = [[9, 7], [26, 7], [9, 24], [26, 24]];
function windowArt(cx: CanvasRenderingContext2D, X: number, Y: number): void {
  const k = 0.85, l = daylight(G.hour), a = DAY[room.sky]!, b = NIGHT[room.sky]!, x0 = X - 24 * k, y0 = Y - 47 * k, t = G.time, dusk = room.sky === 'clear' ? Math.max(0, 1 - Math.abs(G.hour - 19) / 1.7) : 0;
  draw(cx, 'pr_home_6', X, Y, { scale: k });
  cx.save(); cx.beginPath(); for (const [px, py] of PANE) cx.rect(Math.round(x0 + px * k), Math.round(y0 + py * k), Math.round(13 * k), Math.round(13 * k)); cx.clip();
  const mix = (i: number, w: number) => Math.round((b[i]! + (a[i]! - b[i]!) * l) * (1 - dusk * w) + [250, 150, 90][i]! * dusk * w), top = `rgb(${mix(0, 0.2)},${mix(1, 0.2)},${mix(2, 0.2)})`, low = `rgb(${mix(0, 0.7)},${mix(1, 0.7)},${mix(2, 0.7)})`;
  const L = Math.round(x0 + 9 * k), T = Math.round(y0 + 7 * k), W = 27, H = 27;
  cx.fillStyle = top; cx.fillRect(L - 2, T - 2, W + 4, H + 4); cx.fillStyle = low; cx.fillRect(L - 2, T + 13, W + 4, 16);
  // The roofs over the road, and whoever is up late in them.
  cx.fillStyle = l > 0.4 ? 'rgba(60,58,78,.8)' : 'rgba(8,9,20,.92)';
  for (const [rx, rw, rh] of [[-1, 9, 8], [8, 7, 6], [15, 10, 10], [25, 5, 7]] as const) { cx.fillRect(L + rx, T + H - rh, rw, rh + 2); cx.fillRect(L + rx + 1, T + H - rh - 1, rw - 2, 1); }
  if (l < 0.6) { cx.fillStyle = '#ffcf75'; cx.fillRect(L + 18, T + H - 6, 2, 2); if (G.hour > 17 && G.hour < 23) cx.fillRect(L + 3, T + H - 5, 2, 2); }
  if (room.sky === 'clear') { if (l < 0.3) { cx.fillStyle = '#e8ecff'; for (let i = 0; i < 7; i++) if (Math.sin(t * 1.7 + i * 2.1) > -0.7) cx.fillRect(L + ((i * 11 + 3) % W), T + ((i * 7 + 1) % 14), 1, 1); const f = ((t + 31) % 83) * 2; if (f < 1) for (let i = 0; i < 6; i++) { cx.globalAlpha = 1 - i / 6; cx.fillRect(L + 3 + Math.round(f * 20) - i, T + 2 + Math.round(f * 7 - i * 0.4), 1, 1); } cx.globalAlpha = 1; } else if (l > 0.6) { cx.fillStyle = 'rgba(255,255,255,.75)'; const q = (t * 0.7) % 44 - 9; cx.fillRect(L + q, T + 4, 8, 2); cx.fillRect(L + q + 2, T + 3, 4, 1); } }
  if (room.sky === 'cloud' || room.sky === 'fog') { cx.fillStyle = `rgba(255,255,255,${room.sky === 'fog' ? 0.22 : 0.16})`; for (let i = 0; i < 4; i++) cx.fillRect(L + ((t * (1.2 + i * 0.4) + i * 13) % 46) - 14, T + 2 + i * 6, 15, 3); }
  if (room.sky === 'rain' || room.sky === 'storm') { cx.fillStyle = 'rgba(214,230,246,.62)'; for (let i = 0; i < 12; i++) { const f = 30 + (i % 4) * 9; cx.fillRect(L + ((i * 7) % W), T + ((t * f + i * 11) % (H + 4)) - 2, 1, 3); } }
  if (room.sky === 'snow') { cx.fillStyle = '#fff'; for (let i = 0; i < 12; i++) cx.fillRect(L + ((i * 7 + Math.round(Math.sin(t + i) * 2)) % W), T + ((t * (5 + (i % 3) * 2) + i * 9) % H), 1, 1); cx.fillRect(L - 1, T + H - 2, W + 2, 2); }
  if (room.flash > 0) { cx.globalAlpha = room.flash; cx.fillStyle = '#f4f8ff'; cx.fillRect(L - 2, T - 2, W + 4, H + 4); cx.globalAlpha = 1; }
  cx.restore();
}
/** What the weather has left on the step. */
function doorstep(cx: CanvasRenderingContext2D, ox: number, oy: number): void {
  const x = 252 - ox, y = 384 - oy, l = daylight(G.hour), t = G.time;
  if (l > 0.1) for (let i = 0; i < 4; i++) { cx.fillStyle = room.sky === 'clear' ? `rgba(255,236,190,${0.07 * l})` : `rgba(206,220,236,${0.05 * l})`; cx.fillRect(x - 40 + i * 5, y - 10 - i * 9, 80 - i * 10, 10 + i * 9); }
  if (room.sky === 'rain' || room.sky === 'storm') {
    cx.fillStyle = 'rgba(120,150,182,.34)'; for (const [dx, dy, w] of [[-18, 4, 26], [16, 7, 34], [-2, 2, 14]] as const) { cx.beginPath(); cx.ellipse(x + dx, y - dy, w / 2, 3, 0, 0, TAU); cx.fill(); }
    cx.fillStyle = 'rgba(226,240,250,.8)'; for (let i = 0; i < 9; i++) { const q = (t * 1.9 + i * 0.37) % 1, sx = x - 38 + ((i * 29 + Math.floor(t * 1.9 + i * 0.37) * 17) % 76), sy = y - 2 - ((i * 5) % 10); if (q < 0.4) { cx.fillRect(sx - Math.round(q * 6), sy - Math.round(q * 5), 1, 1); cx.fillRect(sx + Math.round(q * 6), sy - Math.round(q * 5), 1, 1); } }
  }
  if (room.sky === 'snow') { cx.fillStyle = 'rgba(238,244,252,.92)'; for (const [dx, w, h] of [[-34, 20, 5], [-18, 30, 3], [14, 26, 4], [32, 16, 7]] as const) { cx.fillRect(x + dx - w / 2, y - h, w, h); cx.fillRect(x + dx - w / 2 + 2, y - h - 1, w - 4, 1); } cx.fillStyle = '#fff'; for (let i = 0; i < 6; i++) cx.fillRect(x - 38 + ((i * 17 + t * 4) % 76), y - 18 + ((t * 9 + i * 7) % 18), 1, 1); }
}
const SLOT: [number, number][] = [[31, 59], [44, 59], [57, 59], [70, 59], [31, 79], [44, 79], [57, 79], [70, 79], [47, 36], [69, 36], [62, 98]];
/** Everything flat against the walls. */
export function homeWalls(cx: CanvasRenderingContext2D, ox: number, oy: number): void {
  if (!room.on) return;
  windowArt(cx, 299 - ox, 66 - oy); doorstep(cx, ox, oy);
  room.shelf.forEach((a, i) => { const [x, y] = SLOT[i]!; cx.fillStyle = '#22151c'; cx.fillRect(x - 7 - ox, y - 14 - oy, 14, 14); stand(cx, `keep_${a}`, 13, x - ox, y - oy); });
  if (room.wall.length) { draw(cx, 'pr_home_11', 190 - ox, 45 - oy, { scale: 0.86 }); room.wall.slice(0, 4).forEach((a, i) => stand(cx, `keep_${a}`, 12, 174 + i * 11 - ox, 33 - oy)); }
  room.pins.forEach((a, i) => { stand(cx, `keep_${a}`, 14, 430 + i * 15 - ox, 56 - oy); cx.fillStyle = '#e4574f'; cx.fillRect(430 + i * 15 - ox, 42 - oy, 2, 2); });
  if (room.fridge >= 0) { cx.fillStyle = room.fridge ? 'rgba(0,0,0,0)' : '#fbf6e8'; cx.fillRect(464 - ox, 82 - oy, 17, 15); stand(cx, `keep_${room.fridge}`, 15, 472.5 - ox, 97 - oy); cx.fillStyle = '#e4574f'; cx.fillRect(471 - ox, 80 - oy, 3, 3); }
  if (room.radio) draw(cx, 'pr_home_4', 479 - ox, 42 - oy, { scale: 0.62 });
  for (const q of room.bench) stand(cx, `keep_${q.art}`, 14, q.x - ox, q.y - oy);
  if (room.board) {
    const k = 0.82, X = 33 - ox, Y = 197 - oy, l = Math.round(X - 29 * k + 6), t = Math.round(Y - 51 * k + 10);
    draw(cx, 'pr_home_0', X, Y, { scale: k }); cx.fillStyle = '#b67a48'; cx.fillRect(l, t, 36, 26); cx.fillStyle = '#a06739'; for (let i = 0; i < 26; i++) cx.fillRect(l + ((i * 13) % 36), t + ((i * 7) % 26), 1, 1);
    room.faces.slice(0, 8).forEach((f, i) => { const x = l + 1 + (i % 4) * 9, y = t + 1 + (i >> 2) * 13 + ((i * 3) % 4 === 1 ? 1 : 0), c = mini(has('po_' + f) ? 'po_' + f : 'po_scholar', 6, ''); cx.fillStyle = '#f7f1e3'; cx.fillRect(x, y, 8, 10); cx.fillStyle = '#4a4252'; cx.fillRect(x + 1, y + 1, 6, 6); if (c) cx.drawImage(c, 1, 1, 6, 6, x + 1, y + 1, 6, 6); cx.fillStyle = '#d2453d'; cx.fillRect(x + 3, y - 1, 2, 2); });
  }
}
/** What goes inside something that has an inside. */
export function homeThing(cx: CanvasRenderingContext2D, p: Prop, x: number, y: number): void {
  const t = G.time;
  if (p.tag === 'tank' && room.fish.length) {
    const X = Math.round(x) - 24, Y = Math.round(y) - 58, all = room.fish.filter((f) => f !== 'boot');
    cx.save(); cx.beginPath(); for (const [i, [a, b]] of ([[4, 13], [15, 18], [45, 11], [45, 29], [16, 37], [4, 30]] as const).entries()) { if (i) cx.lineTo(X + a, Y + b); else cx.moveTo(X + a, Y + b); } cx.clip();
    if (room.fish.includes('boot')) stand(cx, 'icons_119', 11, X + 35, Y + 32);
    const n = Math.max(1, Math.min(7, all.length + 1));
    for (let i = 0; i < n && all.length; i++) {
      const f = all[i % all.length]!, sp = 0.35 + (i % 3) * 0.13, u = Math.sin(t * sp + i * 2.2), c = mini(`icons_${ITEMS[f]!.icon}`, 9 + (i % 2), ''); if (!c) continue;
      const fx = X + 24 + u * 15, fy = Y + (room.feed > 0 ? 17 : 23) + Math.sin(t * 0.8 + i * 1.7) * 4 + (i % 3) * 1.5; cx.save(); cx.globalAlpha = f === 'ghostfish' ? 0.5 : 1; cx.translate(Math.round(fx), Math.round(fy)); cx.scale(Math.cos(t * sp + i * 2.2) > 0 ? 1 : -1, 1); cx.drawImage(c, -Math.round(c.width / 2), -Math.round(c.height / 2)); cx.restore();
    }
    cx.fillStyle = 'rgba(230,250,255,.8)'; for (let i = 0; i < 4; i++) cx.fillRect(X + 10 + i * 9, Y + 34 - ((t * 7 + i * 9) % 22), 1, 1);
    if (room.feed > 0) { cx.fillStyle = '#e8b36a'; for (let i = 0; i < 6; i++) cx.fillRect(X + 12 + i * 5, Y + 13 + clamp((3 - room.feed) * 5 - i, 0, 14), 1, 1); }
    cx.restore();
  }
  if (p.tag === 'mapoflights') {
    const W = 35, H = 30, X = Math.round(x) - 17, Y = Math.round(y) - 41, L = G.save.lit, at = L.map((_, i) => { const [a, b] = bulb(i); return [X + 2 + Math.round(a * (W - 5)), Y + 2 + Math.round(b * (H - 5))] as const; }), n = new Map(L.map((s, i) => [s, i]));
    cx.fillStyle = '#101d38'; cx.fillRect(X, Y, W, H); cx.strokeStyle = 'rgba(255,200,110,.38)'; cx.lineWidth = 1;
    for (const [a, b] of G.save.links ?? []) { const p1 = at[n.get(a) ?? -1], p2 = at[n.get(b) ?? -1]; if (p1 && p2) { cx.beginPath(); cx.moveTo(p1[0] + 0.5, p1[1] + 0.5); cx.lineTo(p2[0] + 0.5, p2[1] + 0.5); cx.stroke(); } }
    at.forEach(([a, b], i) => { const o = 0.75 + 0.25 * Math.sin(t * 1.6 + i * 2.4); cx.globalAlpha = 0.28 * o; cx.fillStyle = '#ffb347'; cx.fillRect(a - 1, b - 1, 3, 3); cx.globalAlpha = o; cx.fillStyle = '#ffe6a3'; cx.fillRect(a, b, 1, 1); }); cx.globalAlpha = 1;
  }
  if (p.tag === 'cabinet') { const X = Math.round(x) - 21, Y = Math.round(y) - 62, at: [number, number][] = [[20, 25], [33, 21], [7, 24], [20, 39], [33, 35], [7, 38], [20, 52], [33, 48], [7, 51]]; room.show.forEach((s, i) => stand(cx, s, 11, X + at[i]![0], Y + at[i]![1])); }
}
/** A wooden rack that turned up by the ring, with four cards in it. The last one’s today’s, and it’s a different colour every day. */
export function cardRack(cx: CanvasRenderingContext2D, x: number, y: number): void {
  const X = Math.round(x) - 13, Y = Math.round(y) - 43, r = (c: string, a: number, b: number, w: number, h: number) => { cx.fillStyle = c; cx.fillRect(X + a, Y + b, w, h); };
  cx.fillStyle = 'rgba(10,6,14,.34)'; cx.beginPath(); cx.ellipse(X + 13, Y + 43, 15, 4, 0, 0, TAU); cx.fill();
  r('#1c1218', 0, 0, 26, 44); r('#6b3f26', 1, 1, 24, 40); r('#8a5532', 2, 1, 22, 2); r('#4c2b1d', 2, 38, 22, 3); r('#1c1218', 5, 41, 16, 3); r('#33201a', 3, 5, 20, 32);
  const out = G.save.route?.at ?? -1, cards: [number, number, string][] = [[4, 7, '#4fa8a0'], [14, 7, '#c9583f'], [4, 22, '#6f7fc4'], [14, 22, `hsl(${(S.day(G.save) * 47) % 360} 62% 56%)`]];
  cards.forEach(([a, b, c], i) => { if (i !== out) { r('#1c1218', a - 1, b, 10, 13); r('#f3e6c8', a, b + 1, 8, 11); r(c, a, b + 1, 8, 4); r('#a8957a', a + 1, b + 7, 6, 1); r('#a8957a', a + 1, b + 9, 4, 1); } r('#a8683c', a - 1, b + 11, 10, 3); r('#6b3f26', a - 1, b + 13, 10, 1); });
}
/** The whole room, for an instant, when it lightens. */
export function homeFlash(cx: CanvasRenderingContext2D, w: number, h: number): void { if (room.on && room.flash > 0) { cx.fillStyle = `rgba(226,236,255,${room.flash * (G.set.calm ? 0.05 : 0.22)})`; cx.fillRect(0, 0, w, h); } }

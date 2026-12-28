// The little map under your health: the ground near you, who is on it, and which way you are meant to be going.
import { T_LIQUID, T_PATH, TILE, type GameMap } from '../world/map.ts';
import { G } from '../game/game.ts';
import { groundColours, markerOf } from '../game/render.ts';
import * as S from '../game/state.ts';

/** Ground, water and paths, for each kind of country: what the maps use if the real ones cannot be read. */
export const MAPCOL: Record<string, [string, string, string]> = { ice: ['#a8c8dc', '#24405c', '#dceaf4'], fire: ['#5a3630', '#b8431f', '#8a5a48'], water: ['#4f7276', '#17303c', '#7fa39c'], roots: ['#5c5a38', '#26301e', '#8a7a4c'], works: ['#5e5a56', '#22262c', '#8f8776'], crypt: ['#57525e', '#1c1724', '#8f8798'], loft: ['#8a7f9c', '#2c2a4c', '#c2b4c8'], frost: ['#e8f1f8', '#8fc3e0', '#b89a7c'], ash: ['#4c4148', '#d9622e', '#7d6a62'], verdant: ['#5d8b46', '#3d7f9e', '#b08d5e'], fungal: ['#5a4a72', '#8a4fb0', '#b99cc4'], glass: ['#d9b172', '#7fc7c0', '#f0dcb0'], drowned: ['#7d8f7a', '#33647f', '#b9ac88'], meadow: ['#a9a34e', '#4e8fb3', '#c9a56c'], crystal: ['#9a9fb8', '#5a5f9c', '#d6d8e6'], city: ['#6d7468', '#3f5563', '#a7a59a'], zero: ['#6f755f', '#454e58', '#948a78'], neon: ['#3a3550', '#1f5f7a', '#7a6a9a'], reef: ['#d8b48a', '#2f8fa8', '#f0dcc0'], autumn: ['#b8703a', '#4a7f98', '#d9b07a'], sky: ['#c7d8a8', '#8fb8e8', '#efe6d0'], bloom: ['#d58fb0', '#5fa8b8', '#f0d0c0'], bone: ['#d8cbb0', '#8a3f3a', '#efe6d4'], deep: ['#5a5470', '#1d1a2c', '#7a7494'] };
export const mapColours = (m: GameMap): [string, string, string] => groundColours(m) ?? MAPCOL[m.tiles] ?? MAPCOL.meadow!;

/** How many dots across the little map is, and how many of them one tile gets. */
const N = 58, K = 2, INK = '#140e18';
let laid: GameMap | null = null, ground: HTMLCanvasElement | null = null, since = 9;
/** The country itself never changes, so it is drawn once when you arrive. */
function lay(m: GameMap): HTMLCanvasElement {
  if (ground && laid === m) return ground;
  const c = document.createElement('canvas'), x = c.getContext('2d')!, col = mapColours(m);
  laid = m; ground = c; c.width = m.w * K; c.height = m.h * K;
  for (let j = 0; j < m.h; j++) for (let i = 0; i < m.w; i++) { const t = m.c(i, j); x.fillStyle = col[t === T_LIQUID ? 1 : t === T_PATH ? 2 : 0]; x.fillRect(i * K, j * K, K, K); }
  x.fillStyle = 'rgba(16,24,18,.34)'; for (const p of m.props) if (!p.gone && p.kind === 'tree') x.fillRect(Math.round((p.x / TILE) * K) - 1, Math.round((p.y / TILE) * K) - 2, 2, 2);
  for (const b of m.buildings) { const a = Math.round((b.x / TILE) * K), e = Math.round((b.y / TILE) * K); x.fillStyle = INK; x.fillRect(a - 4, e - 7, 8, 7); x.fillStyle = '#d9824a'; x.fillRect(a - 3, e - 6, 6, 3); x.fillStyle = '#f0d3a0'; x.fillRect(a - 3, e - 3, 6, 2); }
  return c;
}
/** Redrawn eight times a second, which is as often as a dot this size can be seen to move. */
export function drawMini(c: HTMLCanvasElement, dt: number, aim: { x?: number; y?: number } | null): void {
  since += dt; if (since < 0.12) return; since = 0;
  const m = G.map, p = G.player, x = c.getContext('2d')!, under = G.kind === 'under';
  if (c.width !== N) { c.width = N; c.height = N; }
  // The window stops at the edge of the world, the way the picture does.
  const at = (v: number, size: number) => Math.round(Math.max(0, Math.min(size * K - N, (v / TILE) * K - N / 2))), ox = at(p.x, m.w), oy = at(p.y, m.h);
  x.fillStyle = under ? '#0f0b14' : mapColours(m)[1]; x.fillRect(0, 0, N, N); x.drawImage(lay(m), -ox, -oy);
  // Where you have not been yet is dark. Below ground that is every room you have not stood in.
  const cell = under ? 6 : m.w / S.SEEN_W, known = under ? (i: number, j: number) => G.deep!.seen.has(i * 100 + j) : (i: number, j: number) => !!m.loop || S.isSeen(G.d!, i, j), w = cell * K;
  x.fillStyle = '#17111d';
  for (let j = Math.floor(oy / w); j * w < oy + N; j++) for (let i = Math.floor(ox / w); i * w < ox + N; i++) if (i >= 0 && j >= 0 && !known(i, j)) x.fillRect(Math.round(i * w - ox), Math.round(j * w - oy), Math.ceil(w), Math.ceil(w));
  const dot = (px: number, py: number, f: string, r = 1): void => { const a = Math.round((px / TILE) * K) - ox, b = Math.round((py / TILE) * K) - oy; if (a < -2 || b < -2 || a > N + 1 || b > N + 1) return; x.fillStyle = INK; x.fillRect(a - r - 1, b - r - 1, r * 2 + 2, r * 2 + 2); x.fillStyle = f; x.fillRect(a - r, b - r, r * 2, r * 2); };
  if (under) { for (const q of m.props) if (!q.gone && (q.tag === 'up' || q.tag === 'down') && known(Math.floor(q.x / TILE / 6), Math.floor(q.y / TILE / 6))) dot(q.x, q.y, '#4fe8d0'); }
  else for (const q of m.pois) if (G.d!.found.includes(q.tag)) dot(q.x, q.y, G.d!.opened[q.tag] ? '#8d7f8a' : '#f4e3c1');
  const near = (a: { x: number; y: number }) => Math.abs(a.x - G.cam.x) < G.view.w / 2 + 40 && Math.abs(a.y - G.cam.y) < G.view.h / 2 + 40;
  for (const a of G.actors) {
    if (a.dead || a.gone || a.hidden || a === p) continue;
    // Something lying in wait does not show up here until you could have seen it for yourself.
    if (a.team === 'foe') { if (a.aggro && near(a) && a.alpha > 0.5) dot(a.x, a.y, '#ff5a5a'); }
    else if (a.ally) dot(a.x, a.y, '#7de08a');
    else if (a.person && near(a)) dot(a.x, a.y, markerOf(a) ? '#ffd24a' : '#e8d9c0');
  }
  if (aim?.x !== undefined) {
    // The goal is always on the map somewhere, if only at its edge.
    const a = Math.max(3, Math.min(N - 4, Math.round((aim.x / TILE) * K) - ox)), b = Math.max(3, Math.min(N - 4, Math.round((aim.y! / TILE) * K) - oy));
    x.fillStyle = INK; for (let k = -3; k <= 3; k++) x.fillRect(a + k, b - (3 - Math.abs(k)), 1, (3 - Math.abs(k)) * 2 + 1);
    x.fillStyle = '#ffb45e'; for (let k = -2; k <= 2; k++) x.fillRect(a + k, b - (2 - Math.abs(k)), 1, (2 - Math.abs(k)) * 2 + 1);
  }
  const a = Math.round((p.x / TILE) * K) - ox, b = Math.round((p.y / TILE) * K) - oy;
  x.fillStyle = INK; x.fillRect(a - 2, b - 2, 5, 5); x.fillStyle = '#7df0dc'; x.fillRect(a - 1, b - 1, 3, 3); x.fillStyle = INK; x.fillRect(a + Math.round(p.fx) * 3, b + Math.round(p.fy) * 3, 1, 1); x.fillStyle = '#fff6e0'; x.fillRect(a + Math.round(p.fx) * 2, b + Math.round(p.fy) * 2, 1, 1);
}
/** There is nothing to find your way round in a room. */
export const hasMini = (): boolean => G.set.mini && !!G.map && (G.kind === 'world' && !!G.d || G.kind === 'under' && !!G.deep);

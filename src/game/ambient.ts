// Small signs of life that nobody has to look for: smoke from the chimneys of people who are in, and a light in the window after dark.
import { hash32 } from '../engine/rng.ts';
import { HOUSES } from '../world/houses.ts';
import type { Building } from '../world/map.ts';
import { G } from './game.ts';

/** Windows with somebody behind them, for the light to come through. */
export const panes: { x: number; y: number; r: number }[] = [];
/** Houses with nothing to burn, or nobody to burn it, whatever the register says. */
export const cold = new Set<number>();
let homes: { b: Building; smoke?: readonly [number, number]; win: readonly (readonly [number, number])[]; t: number; up: number; late: number }[] = [], mapFor: unknown = null;

function lived(): void {
  mapFor = G.map; homes = [];
  if (G.kind !== 'world' || !G.people.length) return;
  for (const b of G.map.buildings) {
    const h = HOUSES[b.sprite]; if (!h || !G.people.some((p) => p.home === b.i && !G.d!.people[p.id]?.dead && !G.d!.people[p.id]?.away && !G.d!.people[p.id]?.moved) && b.role !== 'clinic') continue;
    const r = hash32(G.seed, 0x1a3b + b.i * 31); homes.push({ b, smoke: h.smoke, win: h.win, t: (r % 100) / 60, up: 5 + (r % 7) / 4, late: 21.5 + ((r >> 4) % 10) / 3 });
  }
}
/** Everybody has their own idea of when to get up and when to go to bed. */
const awake = (q: { up: number; late: number }) => { const h = G.hour; return h >= 17.6 && h < q.late || h >= q.up && h < 7.4; };
function tick(dt: number): void {
  if (mapFor !== G.map) lived();
  panes.length = 0;
  if (G.kind !== 'world' || !homes.length) return;
  const hush = !!G.d?.flags.quiet;
  for (const q of homes) {
    const { b } = q; if (Math.abs(b.x - G.cam.x) > 560 || Math.abs(b.y - 120 - G.cam.y) > 620) continue;
    const boards = G.map.props[b.prop]?.over?.filter((o) => o.s === 'pr_echo_2').length ?? 0;
    const out = hush || cold.has(b.i) || G.seed === 3 && b.role === 'clinic' && !G.save.story.boiler;
    if (awake(q) && !out) q.win.forEach(([x, y], i) => { if (i >= boards) panes.push({ x: b.x + x, y: b.y + y, r: 46 }); });
    if (q.smoke && !out && (q.t -= dt) < 0) { q.t = 0.7 + Math.random() * 0.5; if (G.fx.length < 220) G.addFx({ sprite: 'fx_13', x: b.x + q.smoke[0], y: b.y + q.smoke[1], vx: 7, vy: -15, dur: 2.2, scale: 0.12, grow: 0.36 }); }
  }
}
export function initAmbient(): void {
  G.hooks.tick.push(tick);
  G.hooks.end.push(() => { homes = []; mapFor = null; cold.clear(); panes.length = 0; });
}

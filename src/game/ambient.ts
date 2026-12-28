// Small signs of life that nobody has to look for: smoke from the chimneys of people who are in, a light in the window after dark, weather worth going indoors for, and where everybody has been walking.
import { audio, type Life } from '../engine/audio.ts';
import { clamp, dist } from '../engine/math.ts';
import { hash32 } from '../engine/rng.ts';
import { SQUALL } from '../content/echoes.ts';
import type { Biome, Weather, WorldProfile } from '../world/profile.ts';
import { HOUSES } from '../world/houses.ts';
import { TILE, T_LIQUID, T_PATH, type Building, type GameMap, type Prop } from '../world/map.ts';
import type { Actor } from './actor.ts';
import { witness } from './folk.ts';
import { GOES, ajarAt, leftOf, sideOf } from './ground.ts';
import { G } from './game.ts';
import * as S from './state.ts';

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

// ---- weather worth going indoors for -----------------------------------------------------------------------------
/** How often a day has an hour like this in it, for each kind of sky. */
const ODDS: Partial<Record<Weather, number>> = { rain: 0.7, neonrain: 0.6, snow: 0.6, dust: 0.6, ashfall: 0.5, leaves: 0.35 };
/** How hard it is blowing, from nothing to one. The same day in the same world always has the same weather. */
export function squallAt(p: WorldProfile, clock: number): number {
  const odds = p.law === 'storm' ? 1 : ODDS[p.weather] ?? 0; if (!odds || p.authored || p.hush) return 0;
  // By their clocks, not by yours.
  const at = clock + ((p.night ?? 19) - 19) * 60, day = Math.floor(at / S.DAY), m = at - day * S.DAY, r = hash32(p.seed, 0x5a11 + day) >>> 0; if ((r % 100) / 100 >= odds) return 0;
  const from = 9 * 60 + ((r >>> 8) % 480), len = 55 + ((r >>> 18) % 45), t = m - from;
  return t < 0 || t > len ? 0 : Math.min(1, t / 8, (len - t) / 10);
}
export const gust = { v: 0, sky: 'clear' as Weather };
let heardAir = '', heardOn: unknown = null, rumble = 0;
/** What lives in each kind of country and makes a noise about it: by day, and after dark. */
const LIFE: Partial<Record<Biome, [Life | undefined, Life | undefined]>> = { meadow: ['birds', 'crickets'], verdant: ['birds', 'crickets'], bloom: ['birds', 'crickets'], autumn: ['birds', 'crickets'], sky: ['birds', undefined], reef: ['gulls', 'crickets'], drowned: ['frogs', 'frogs'], fungal: ['drips', 'drips'], crystal: ['chimes', 'chimes'], glass: ['chimes', 'crickets'], ash: ['embers', 'embers'], bone: ['embers', 'crickets'] };
/** The wind you can hear through a door that’s been left ajar. It dies away with the door, and with walking off. */
const draught = (): number => { let v = 0; for (const w of G.ajar) v = Math.max(v, w.k * Math.min(1, leftOf(w) / GOES) * Math.max(0, 1 - Math.max(0, dist(G.player.x, G.player.y, w.x, w.y) - w.r) / 200)); return v * 0.9; };
function blow(dt: number): void {
  const p = G.kind === 'world' || G.kind === 'interior' ? G.prof : null, was = gust.v; gust.v = p && !G.d?.flags.quiet ? squallAt(p, G.save.clock) : 0; gust.sky = p ? (p.law === 'storm' && p.weather === 'clear' ? 'rain' : p.weather) : 'clear';
  if (G.kind === 'garage') { heardAir = ''; return; }
  const wet = p && !G.d?.flags.quiet && (gust.sky === 'rain' && (p.weather === 'rain' || gust.v > 0) || p.weather === 'neonrain'), k = G.kind === 'interior' ? 0.55 : 1, rain = wet ? (0.22 + gust.v * 0.6) * k : 0, gale = Math.max(gust.v * (wet ? 0.5 : 1.1) * k, draught());
  const dark = p?.law === 'night' || G.hour < 5.5 || G.hour > 20.5, life = G.kind === 'under' ? 'drips' : G.kind !== 'world' || !p || p.hush || G.d?.flags.quiet || wet || gust.v > 0.3 || G.inCombat() ? undefined : LIFE[p.biome]?.[dark ? 1 : 0];
  // Somewhere new starts with no sound at all, so it has to be told again even when the weather is the same.
  const now = `${Math.round(rain * 12)},${Math.round(gale * 12)},${life}`; if (now !== heardAir || heardOn !== G.map) { heardAir = now; heardOn = G.map; audio.air({ rain, gale, life }); }
  if (wet && gust.v > 0.6 && (rumble -= dt) < 0) { rumble = 13 + Math.random() * 18; if (!G.busy) G.sfx('thunder', undefined, undefined, 0.35); }
  // One of them says what everybody is thinking.
  if (G.kind === 'world' && was <= 0 && gust.v > 0 && !G.busy && !G.inCombat()) { const l = SQUALL[gust.sky] ?? SQUALL.any!, a = G.actors.filter((q) => q.person && q.team === 'folk' && !q.hidden && !q.dead && !q.still && !q.person.quiet && dist(q.x, q.y, G.player.x, G.player.y) < 300)[0]; a?.say(l[hash32(G.seed, S.day(G.save)) % l.length]!, 2.4); }
}

// ---- where everybody has been ---------------------------------------------------------------------------------------
export interface Print { x: number; y: number; t: number; paw: boolean; a: number; on: 'snow' | 'sand' | 'ash' | 'mud'; /** In snow that’s only visiting. */ lent?: boolean }
/** Two hundred and forty, and then the oldest goes. */
export const prints: Print[] = [], /** And some that somebody put there on purpose. */ trail: Print[] = [], PRINTS = 240, PRINT_LIFE = 50;
const SOFT: Record<string, Print['on']> = { frost: 'snow', glass: 'sand', reef: 'sand', ash: 'ash' };
let next = 0; const last = new WeakMap<Actor, { x: number; y: number; n: number }>();
export function underfoot(m: GameMap, x: number, y: number): Print['on'] | null {
  const w = G.ajar.length ? ajarAt(x, y) : undefined; if (w) return m.wet(x, y) ? null : SOFT[sideOf(w, x, y).biome] ?? null;
  if (m.loop) return m.terrainAt(x, y) === T_PATH ? 'sand' : null;
  const on = SOFT[m.tiles2 && m.side(x, y) > 0 ? m.tiles2 : m.tiles]; if (!on) return null;
  const a = Math.floor(x / TILE), b = Math.floor(y / TILE); for (const [i, j] of [[0, 0], [1, 0], [0, 1], [1, 1]] as const) { const c = m.c(a + i, b + j); if (c === T_LIQUID || c === T_PATH && on !== 'snow') return null; }
  return on;
}
function tread(dt: number): void {
  const m = G.map; for (const q of prints) { q.t += dt * (1 + gust.v * 5); if (q.lent && !ajarAt(q.x, q.y)) q.t = PRINT_LIFE; }
  if (!SOFT[m.tiles] && !SOFT[m.tiles2 ?? ''] && !G.ajar.length && !m.loop) return;
  for (const a of G.actors) {
    if (m.loop && a !== G.player || !a.moving || a.hover || a.hidden || a.dead || a.def?.boss || Math.abs(a.x - G.cam.x) > 460 || Math.abs(a.y - G.cam.y) > 460) continue;
    const paw = !!a.pet || !a.human, w = last.get(a), d = w ? dist(a.x, a.y, w.x, w.y) : 99; if (w && d < (paw ? 9 : 11)) continue;
    const an = w && d < 60 ? Math.atan2(a.y - w.y, a.x - w.x) : Math.atan2(a.fy, a.fx), n = (w?.n ?? 0) + 1, s = n % 2 ? 2.6 : -2.6; last.set(a, { x: a.x, y: a.y, n }); if (d > 60 && w) continue;
    const on = underfoot(m, a.x, a.y); if (!on || !m.profile) continue;
    prints[next] = { x: a.x - Math.sin(an) * s, y: a.y + Math.cos(an) * s * 0.7, t: 0, paw, a: an, on, lent: G.ajar.length > 0 && !!ajarAt(a.x, a.y) }; next = (next + 1) % PRINTS;
  }
}

// ---- grass --------------------------------------------------------------------------------------------------------------------
let grass: Prop[] = [];
/** How far over each one is leaning, for as long as it takes to stand up again. */
export const lean = new Map<Prop, { k: number; v: number }>();
function brush(dt: number): void {
  const T = dt > 0.05 ? 0.05 : dt;
  for (const a of G.actors) {
    if (!a.moving || a.hidden || a.dead || Math.abs(a.x - G.cam.x) > 420 || Math.abs(a.y - G.cam.y) > 420) continue;
    for (const p of grass) { const dx = p.x - a.x, dy = p.y - a.y; if (dy < -9 || dy > 13 || dx > 17 || dx < -17) continue; let l = lean.get(p); if (!l) { if (lean.size >= 60) continue; lean.set(p, (l = { k: 0, v: 0 })); if (a === G.player && rustle <= 0) { rustle = 0.28; G.sfx('rustle', undefined, undefined, 0.5); } } l.v += (Math.abs(dx) < 3 ? Math.sign(a.fx || 1) : Math.sign(dx)) * 26 * T; }
  }
  rustle -= T;
  for (const [p, l] of lean) { l.v += (-l.k * 95 - l.v * 6.5) * T; l.k = clamp(l.k + l.v * T, -0.5, 0.5); if (Math.abs(l.k) < 0.012 && Math.abs(l.v) < 0.05) lean.delete(p); }
}
let rustle = 0;

// ---- one a night, if you are lucky ---------------------------------------------------------------------------------------------
/** Across the top of the screen, as parts of it. */
export const star = { t: -1, x: 0, y: 0, dir: 1 };
let wish = 60;
function fall(dt: number): void {
  if (star.t >= 0 && (star.t += dt) > 0.9) star.t = -1;
  const sky = G.kind === 'world' && G.night && !G.prof?.hush && !G.d?.flags.quiet && gust.v <= 0 && ['clear', 'motes', 'petals', 'leaves', 'embers'].includes(G.prof!.weather);
  if (!sky || G.busy || G.inCombat() || (wish -= dt) > 0) return;
  wish = 80 + Math.random() * 110; star.t = 0; star.x = 0.2 + Math.random() * 0.6; star.y = 0.08 + Math.random() * 0.14; star.dir = Math.random() < 0.5 ? -1 : 1; witness.f('star');
}
/** For tests, and for anybody who would rather not wait. */
export const now = { star: () => { wish = 0; } };

function outside(dt: number): void {
  if (!G.map) return;
  blow(dt);
  if (stood !== G.map) { stood = G.map; grass = G.kind === 'world' ? G.map.props.filter((p) => p.wild && !p.bh && /^pr_[a-z]+_[345]$/.test(p.sprite)) : []; lean.clear(); prints.length = next = 0; }
  if (G.kind !== 'world') return;
  tread(dt); brush(dt); fall(dt);
}
let stood: unknown = null;
export function initAmbient(): void {
  G.hooks.tick.push(tick, outside);
  G.hooks.end.push(() => { homes = []; grass = []; mapFor = stood = null; cold.clear(); lean.clear(); panes.length = prints.length = next = 0; gust.v = 0; star.t = -1; wish = 60; heardAir = ''; });
}

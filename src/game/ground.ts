// What goes, where. Every rule a world has gets asked about with a place attached, because inside a door that’s been left ajar it’s somebody else’s world.
// The ring wins inside, and the world you’re in wins everywhere else. With no door open every answer here is the one there always was.
import { clamp, dist } from '../engine/math.ts';
import type { Does, Side } from '../world/wedges.ts';
import type { Actor } from './actor.ts';
import { G, type Ajar } from './game.ts';

/** How long the ground takes to go at the end. */
export const GOES = 3;
type At = { x: number; y: number };
/** How far the edge is from the middle, that way. It’s nearly round. */
export const rim = (w: Ajar, an: number): number => w.r * (1 + Math.sin(an * 3 + w.s) * 0.035 + Math.sin(an * 5 - w.s * 2) * 0.02);
export const within = (w: Ajar, x: number, y: number, more = 0): boolean => { const d = dist(x, y, w.x, w.y); return d < w.r * 1.06 + more && d < rim(w, Math.atan2(y - w.y, x - w.x)) * w.k + more; };
export const leftOf = (w: Ajar): number => w.life - w.t;
/** How far along the ground has gone, counted from the far side. Everything short of it still holds. */
export const front = (w: Ajar): number => w.r * 1.1 - clamp((GOES - leftOf(w)) / (GOES - 0.35), 0, 1) * w.r * 2.2;
const along = (w: Ajar, x: number, y: number): number => (x - w.x) * Math.cos(w.an) + (y - w.y) * Math.sin(w.an);
/** Is this spot going by somebody else’s rules? The newest door has the last word. */
export function ajarAt(x: number, y: number): Ajar | undefined {
  for (let i = G.ajar.length - 1; i >= 0; i--) { const w = G.ajar[i]!; if (within(w, x, y) && (leftOf(w) >= GOES || along(w, x, y) <= front(w))) return w; }
  return undefined;
}
/** How far to the right of the seam a spot is, looking the way you fired. Only matters in a ring that came from a world stitched out of two. */
export const across = (w: Ajar, x: number, y: number): number => { const l = along(w, x, y); return (y - w.y) * Math.cos(w.an) - (x - w.x) * Math.sin(w.an) + Math.sin(l / 23 + w.s) * 7 + Math.sin(l / 9 - w.s * 2) * 2.5; };
export const sideOf = (w: Ajar, x: number, y: number): Side => (w.other && across(w, x, y) > 0 ? w.other : w);
/** What’s going on at this spot because of a door, and how hard. Nothing, nearly always. */
const NONE: Does[] = [];
export function leaks(x: number, y: number): { w: Ajar; does: Does[] } | undefined { if (!G.ajar.length) return undefined; const w = ajarAt(x, y); return w && { w, does: sideOf(w, x, y).does }; }
const at = (p: At): Does[] => leaks(p.x, p.y)?.does ?? NONE;

/** Does this law hold where these feet are? */
export function holds(law: string, p: At): boolean { const q = leaks(p.x, p.y); return q ? (q.does as string[]).includes(law) : G.law(law); }
/** Is a door doing this to whoever’s here? How hard, from just above nothing to one. Zero if it isn’t. */
export function pushed(d: Does, p: At): number { const q = leaks(p.x, p.y); return q?.does.includes(d) ? 0.001 + q.w.hard * 0.999 : 0; }
/** A guardian feels all of this less. You’re meant to be glad of a ring, not to watch it win for you. */
const big = (a: Actor): boolean => !!a.def?.boss;
const ease = (a: Actor, k: number): number => (big(a) ? 1 + (k - 1) * 0.35 : k);

/** There’s a song going on in here, and it’s holding you up. Only your own lot know the words. */
const sung = (a: Actor, l: Does[]): boolean => (a === G.player || a.ally || a.pet) && (l.includes('song') || l.includes('shanty'));
/** How much harder a blow is on somebody because of where they’re standing. */
export function taken(a: Actor): number {
  const me = a === G.player, q = leaks(a.x, a.y); if (!q) return G.law('brittle') ? (me ? 1.25 : 1.4) : 1; const kind = sung(a, q.does) ? 0.7 : 1; if (a.ally || a.pet) return kind;
  let k = kind; const h = q.w.hard;
  for (const d of q.does) {
    if (d === 'brittle') k *= me ? 1.2 + 0.15 * h : ease(a, 1.3 + 0.3 * h);
    if (d === 'giants') k *= ease(a, 0.8);
    if (d === 'tiny') k *= me ? 1.2 : ease(a, 1.35);
    if (d === 'finish' && a.hp < a.maxHp * 0.35) k *= me ? 1.3 : ease(a, 1.5 + 0.4 * h);
  }
  return k;
}
/** And how much harder they hit from it. */
export function given(a: Actor): number { let k = 1; if (G.ajar.length) for (const d of at(a)) k *= d === 'giants' ? ease(a, 1.3) : d === 'tiny' ? ease(a, 0.62) : 1; return k; }
/** How much further a knock sends them. */
export function flung(a: Actor): number { const q = leaks(a.x, a.y); if (!q) return G.law('lowgrav') ? 1.9 : 1; if (sung(a, q.does)) return 0.12; return q.does.includes('lowgrav') ? 2 + q.w.hard : q.does.includes('roots') ? 0.35 : 1; }
/** How quick they are on their feet. */
export function fleet(a: Actor): number {
  const me = a === G.player, q = leaks(a.x, a.y); if (!q) return G.law('swift') ? (me ? 1.15 : 1.2) : 1;
  let k = 1; for (const d of q.does) k *= d === 'swift' ? 1.2 + 0.15 * q.w.hard : d === 'roots' ? (a.hover ? 1 : 0.8) : d === 'giants' ? 0.88 : d === 'tiny' ? 1.1 : d === 'thick' ? 0.94 : 1;
  return big(a) ? 1 + (k - 1) * 0.5 : k;
}
/** The size they’re on the way to being. Your own lot get bigger, but nobody makes them small. */
export function sized(a: Actor): number { if (!G.ajar.length) return 1; const mate = a.ally || a.pet; for (const d of at(a)) { if (d === 'giants') return ease(a, 1.45); if (d === 'tiny' && !mate) return ease(a, 0.62); } return 1; }
/** A wind you can’t stand still in. It comes and goes. */
export function drift(a: Actor): { x: number; y: number } | null {
  if (!G.ajar.length || a.ally || a.pet) return null; const q = leaks(a.x, a.y); if (!q?.does.includes('wind') || q.w.k < 1) return null;
  const v = (30 + 26 * q.w.hard) * (1 + 0.55 * Math.sin(q.w.t * 1.9)) * (big(a) ? 0.25 : a.hover ? 1.4 : 1); return { x: Math.cos(q.w.an) * v, y: Math.sin(q.w.an) * v };
}
/** Too dark, or too thick, to see across. It works both ways: whoever’s in it can’t be seen from outside, and can’t see out. */
export const murk = (p: At): boolean => { if (!G.ajar.length) return false; const l = at(p); return l.includes('night') || l.includes('fog'); };
/** What time it is just here. Mostly it’s the time. */
export function hourAt(p: At): number { const l = at(p); return l.includes('night') ? 23 : l.includes('noon') ? 12 : G.hour; }
export const nightAt = (p: At): boolean => { const h = hourAt(p); return h < 6 || h >= 20; };
/** Is it raining on this spot, or as good as? */
export function rained(p: At): boolean {
  const q = leaks(p.x, p.y); if (q) return q.does.includes('wet') || q.does.includes('thick') || q.does.includes('storm');
  const w = G.prof?.weather; return w === 'rain' || w === 'neonrain' || w === 'bubbles' || G.law('storm');
}

// How fast time’s going for everybody who isn’t you. It’s only Still that has anything to say about it: over there, and in a ring that’s open on it, the rest of the world goes when you do.
// Everywhere else every answer in here is exactly one, and nothing’s any different.
import { clamp, damp } from '../engine/math.ts';
import type { Actor } from './actor.ts';
import { playerState } from './combat.ts';
import { G, type Shot, type Tele } from './game.ts';
import { leaks } from './ground.ts';
import { rule } from './rare/rules.ts';

/** A guardian’s too big to be held. It slows right down, and keeps on coming. */
export const DRAG = 0.3;
type At = { x: number; y: number };
/** Swinging and shooting are moving. So’s holding a forcefield up, which is how you let a shot come to you. */
const DOING = new Set(['light', 'heavy', 'special', 'shoot', 'charge', 'dodge']);
let go = 1, run = 0;
/** How much of a move you’re making, from nothing to one. Running covers more ground for the same. */
function moving(): number {
  const p = G.player; if (run > 0) return 1; if (G.busy && !G.liveScene || G.dead) return 0;
  if (DOING.has(p.act) || playerState.shield || playerState.charge > 0 || playerState.burst > 0 || G.buffs.dash > 0) return 1;
  const v = Math.hypot(p.vx, p.vy); return v < 7 ? 0 : clamp(v / 92, 0, 1);
}
/** It starts quicker than it stops, so nobody ever gets a free step in. */
export function flow(dt: number): void { run = Math.max(0, run - dt); const to = moving(); go = damp(go, to, to > go ? 20 : 11, dt); if (Math.abs(go - to) < 0.015) go = to; }
/** Lets the world go by itself for a moment, for somebody who’s just come in. */
export const letRun = (secs: number): void => { go = 1; run = secs; };
export const rate = (): number => go;

/** Some of them have stopped harder than others, and don’t go even when you do. They’re waiting for something in particular. */
export const stuck = new Set<Actor>();

/** Is this spot somewhere that waits for you? */
export function waits(at: At): boolean { if (G.ajar.length) { const q = leaks(at.x, at.y); if (q) return q.does.includes('still'); } return rule.still; }
const any = (): boolean => rule.still || G.ajar.length > 0;
/** For somebody. */
export function pace(a: Actor): number { if (stuck.size && stuck.has(a)) return 0; if (!any() || !waits(a)) return 1; return a.def?.boss ? Math.max(DRAG, go) : go; }
/** For something lying on the ground, or hanging over it. */
export const paceAt = (at: At): number => (any() && waits(at) ? go : 1);
/** For a shot, wherever it’s got to. */
export const paceShot = (s: Shot): number => (stuck.size && s.own && stuck.has(s.own) ? 0 : s.orbit !== undefined || !any() || !waits(s) ? 1 : s.own?.def?.boss ? Math.max(DRAG, go) : go);
/** For everything that belongs to nobody. */
export const world = (): number => (rule.still ? go : 1);
/** A mark on the ground keeps time with whoever put it there, or it’d fill up while they stood and watched. */
export const paceMark = (t: Tele): number => { const a = t.own ?? t.by; return a ? pace(a) : world(); };
/** For your own burns, and for getting your breath back. Standing still’s for thinking, and not for mending. */
export const breath = (): number => paceAt(G.player);
/** Whose turn it is. Anything they set going goes at their speed. */
export const doer: { a: Actor | undefined } = { a: undefined };

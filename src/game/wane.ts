// Backwards. Something that’s hurt mends when you hit it, and fades when you leave it alone. One blow, and then get away from it.
// It’s only creatures it happens to, and whoever comes at you with them. It’s never you, and it’s never your friends.
import { clamp, dist } from '../engine/math.ts';
import type { Actor } from './actor.ts';
import { kill, type Hit } from './combat.ts';
import { G } from './game.ts';
import { leaks } from './ground.ts';
import { rule } from './rare/rules.ts';

/** How long since the last blow, and how much room it needs, before it’s been left alone. */
export const ALONE = 1.1, ROOM = 92;
/** The most that a first blow can take off something that’s in one piece. After that it’s the waiting that does it. */
const FIRST = 0.42;
/** A guardian won’t go by itself. This is all that’s left of it when it’s ready for the last blow. */
export const LAST = 0.06;
const boss = (a: Actor): boolean => !!a.def?.boss;
/** One of them’s been at it for years. It takes its time going, and one good blow won’t hurry it. */
export const GROWN = 'grown';
/** Does this one go by it, where it’s standing? */
export function turned(a: Actor): boolean {
  if (a.team !== 'foe' || !a.def || a.guard || a.stop !== undefined) return false;
  if (G.ajar.length) { const q = leaks(a.x, a.y); if (q) return q.does.includes('back'); } return rule.back;
}
/** What this blow does to it: how much comes off, or with a minus sign, how much goes back on. */
export function weighed(a: Actor, n: number, h: Hit): number {
  if (!h.from) return 0;                                                    // burning and poison don’t know which way round they go, so they don’t go
  a.left = 0; if (a.hp >= a.maxHp - 0.5) return Math.min(n, Math.max(1, a.maxHp * (boss(a) || a.tag === GROWN ? 0.12 : FIRST)));
  if (boss(a) && a.hp <= a.maxHp * LAST * 1.3) return a.hp + 1;
  return -Math.min(a.maxHp - a.hp, Math.max(2, n * (boss(a) ? 0.8 : 0.6)));
}
/** How much goes in a second, once it’s on its own. */
export const speed = (a: Actor): number => (a.tag === GROWN ? 0.036 : boss(a) ? rule.back ? 0.03 : 0.017 : a.elite ? 0.11 : 0.17);
/** Every frame, for each of them. Says whether there’s any left. */
export function wane(a: Actor, dt: number): boolean {
  if (!turned(a)) { a.left = 0; return true; }
  if (a.hp >= a.maxHp - 0.5 || a.held || a.yielded) { a.left = 0; return true; }
  a.left += dt; if (a.left < ALONE) return true;
  // Anybody standing over it is company. You, or one of yours.
  let near = 1e9; for (const q of G.actors) if ((q === G.player || q.ally || q.pet) && !q.gone && !q.hidden && !(q.downT > 0)) near = Math.min(near, dist(q.x, q.y, a.x, a.y) - (boss(a) ? a.r : 0));
  const k = clamp((near - ROOM) / 40, 0, 1); if (!k) return true;
  const floor = boss(a) ? a.maxHp * LAST : 0; a.hp = Math.max(Math.min(a.hp, floor), a.hp - a.maxHp * speed(a) * k * dt);
  if (Math.random() < dt * 9) G.addFx({ x: a.x + (Math.random() - 0.5) * a.r * 2.2, y: a.y - 50 - a.hover - Math.random() * 16, vx: 0, vy: 34, dur: 0.7, size: 2, color: Math.random() < 0.5 ? '#c8a0ff' : '#efe2ff' });
  if (a.hp > 0.5 || boss(a)) return true;
  // Nobody gives themselves up to an empty road, so people just sit down and wait to be found.
  if (a.person) { a.hp = 1; return true; }
  a.hp = 0; G.float(a.x, a.y - 40 * a.scale, 'Faded', '#d7b8ff', true); G.sfx('quiet', a.x, a.y, 1.5); kill(a, G.player); return false;
}

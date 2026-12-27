// How well feet hold, and it’s the same answer for everybody. If yours are on ice you slide, and so does whatever’s after you.
import type { Actor } from './actor.ts';
import { G } from './game.ts';

export const FIRM = 99;
/** How hard the coldest door open here is pushing. */
const push = () => G.ajar.reduce((k, w) => (w.does.includes('ice') || w.other?.does.includes('ice') ? Math.max(k, w.hard) : k), 0);
/** How quickly somebody can change which way they’re going. The bigger the number, the better the grip. */
export function grip(a: Actor): number {
  if (a.hover) return FIRM;
  const m = G.map, here = m.icedAt(a.x, a.y), heavy = !!a.def?.boss, ice = here || (m.slick || m.slick2) && m.frozen(a.x, a.y);
  if (!ice) return FIRM;
  // Where it was water it’s sheer. Ground that’s only got a skin of frost on it holds a bit better, and a guardian’s own weight does the rest.
  if (m.wet(a.x, a.y)) return heavy ? 6 : here ? 2.6 - 0.7 * push() : 2.6;
  return here ? (heavy ? 9 : 4.6 - 1.2 * push()) : FIRM;
}

// What a world is good for when its door’s left ajar. Worked out from what the world is like and nothing else, so a number that’s any use to you is the same use to everybody.
import type { Biome, WorldProfile } from './profile.ts';

export type WedgeKind = 'ice';
export interface Wedge {
  kind: WedgeKind;
  /** The country whose ground shows through, and the weather that comes with it. */
  biome: Biome;
  /** How far it is from the middle to the edge, and how many seconds it holds. */
  r: number; life: number;
  /** From nothing to one: how hard the other side pushes. */
  hard: number;
  /** Two words for a list, and the one sentence the dial says before you fire. */
  name: string; line: string; icon: number;
}
const ICY = (b: Biome | undefined): b is 'frost' | 'glass' => b === 'frost' || b === 'glass';
/** Null when there’s nothing about a place that would come through. */
export function wedgeOf(p: WorldProfile): Wedge | null {
  const biome = ICY(p.biome) ? p.biome : ICY(p.second) ? p.second : null; if (!biome) return null;
  const d = Math.max(1, Math.min(10, p.danger)), hard = (d - 1) / 9, bitter = d >= 7;
  return { kind: 'ice', biome, r: 108 + Math.round(hard * 26), life: 38 + Math.round(hard * 14), hard, icon: biome === 'glass' ? 5 : 58,
    name: biome === 'glass' ? 'Glass underfoot' : bitter ? 'Bitter ice' : 'Ice underfoot',
    line: `${biome === 'glass' ? 'Water sets like glass' : 'Water freezes hard enough to walk on'}, and everybody slides.${bitter ? ' It’s cold enough in there to slow anybody down, you included.' : ''}` };
}

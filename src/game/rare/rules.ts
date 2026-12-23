// What a world that breaks the rules may change. It holds nothing else, so that anything may read it.
import type { Actor } from '../actor.ts';
export interface Light { x: number; y: number; r: number }
export interface Beam { x: number; y: number; ang: number; len: number; w: number; on: boolean; hot: number }
const ORDINARY = {
  /** The usual visitors, raids and callers keep away. */
  strange: false,
  /** How far the wild things notice you, as a share of the usual. */
  sight: 1,
  /** Circles that creatures will not step into. */
  lights: [] as Light[],
  /** How wide your own light looks. */
  lamp: 84,
  /** Nobody has a light on indoors. */
  shut: false,
  /** Underground: how far in the tide is, the lamps that look for you, how cold you are, and which way the wind is going. */
  tide: 0, beams: [] as Beam[], cold: 0, wind: { x: 0, y: 0 },
  dark: null as { a: number; c: string } | null,
  /** Told about every sound, and how loud it was from where you are. */
  noise: null as ((name: string, v: number) => void) | null,
  /** Something far too large, above everything. */
  big: null as { x: number; y: number; h: number; a: number; flip: boolean; s: number } | null,
};
export const rule = { ...ORDINARY };
export const plainRules = (): void => { Object.assign(rule, ORDINARY, { lights: [], beams: [], wind: { x: 0, y: 0 } }); };
export const strangeSong = { f: (): string | undefined => undefined };
/** Whether somebody has nodded off. under.ts knows. */
export const nap = { f: (_a: Actor): boolean => false };

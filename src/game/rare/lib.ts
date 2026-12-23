import type { Rare } from '../../world/profile.ts';
import { G } from '../game.ts';
import type { Actor } from '../actor.ts';

export interface RareDef {
  id: Rare; name: string; sub: string;
  /** The journal, the first time. */
  log: string;
  /** The page in Discoveries: what it is, and what came of it. */
  page: string; after: string;
  song: string; sound: Parameters<typeof G.sfx>[0]; pitch?: number;
  /** What Ladle has heard. {s} is the number. */
  hearsay: string;
  /** Said by whoever came with you. */
  aside: Record<string, string>;
  lay: () => void;
  tick: (dt: number) => void;
  /** Runs instead of `tick` when you are in somebody’s house. */
  indoors?: () => void;
  /** Finished with, so that the world goes by the usual rules. */
  over: () => boolean;
  end?: () => void;
}
/** Each of these worlds has somebody in it who is only one person. They are wherever you met them first. */
export const theirs = (id: string): boolean => { const st = G.save.story, k = 'rare:' + id; if (st[k] === undefined) st[k] = G.seed; return st[k] === G.seed; };
export const flag = (k: string): number => Number(G.d?.flags[k] ?? 0);
export const setFlag = (k: string, v = 1): void => { if (G.d) G.d.flags[k] = v; };
/** Everybody who lives here and is not somebody from a story. */
export const locals = (): Actor[] => G.actors.filter((a) => a.person && a.team === 'folk' && !a.ally && !a.dead && a.tag !== 'myst' && a.tag !== 'echo' && !a.person.story);
export const keepIn = (a: Actor): void => { a.mode = 'inside'; a.hidden = true; a.still = true; a.tag = 'in'; };
export const letOut = (a: Actor, x: number, y: number): void => { const q = G.map.nearestFree(x, y, 8); a.x = a.homeX = q.x; a.y = a.homeY = q.y; a.mode = 'idle'; a.modeT = 8; a.hidden = false; a.still = true; a.tag = undefined; };

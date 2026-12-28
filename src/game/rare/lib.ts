import type { Rare } from '../../world/profile.ts';
import { G } from '../game.ts';
import type { Actor } from '../actor.ts';
import * as S from '../state.ts';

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
/** What’s left behind in a world like this once you’ve been all the way through it. */
export const DONE: Record<Rare, readonly string[]> = { midnight: ['dawn'], mirror: ['mirror'], sleeping: ['woke', 'sat'], still: ['won'], backwards: ['won'], flooded: ['won'], endless: ['won'] };
export const seenThrough = (s: S.Save, id: Rare): boolean => Object.values(s.worlds).some((w) => w.visits > 0 && DONE[id].some((k) => !!w.flags[k]));
/** You’ve been through it once, so what goes on here will come along if you leave the door ajar. */
export function earn(name: string): void {
  if (flag('won')) return; const s = G.save; setFlag('won', S.day(s) + 1); s.helped++; G.fame(10); /* On a route it took two charges to get in, so it gives you both of them back. */ G.worked(15);
  if (theirs(G.prof!.rare!)) { G.gain('credits', 120 + G.danger * 15); G.award('rift', 4); } else { G.gain('credits', 120 + G.danger * 20); G.award('rift', 3); }
  if (s.up.wedge) { G.toast(`Leave ${G.seed} ajar and this comes with it`, 249); S.log(s, `I could prop ${G.seed} open now, and what goes on in ${name} would come out with the rest of it.`); }
}
/** Everybody who lives here and is not somebody from a story. */
export const locals = (): Actor[] => G.actors.filter((a) => a.person && a.team === 'folk' && !a.ally && !a.dead && a.tag !== 'myst' && a.tag !== 'echo' && !a.person.story);
export const keepIn = (a: Actor): void => { a.mode = 'inside'; a.hidden = true; a.still = true; a.tag = 'in'; };
export const letOut = (a: Actor, x: number, y: number): void => { const q = G.map.nearestFree(x, y, 8); a.x = a.homeX = q.x; a.y = a.homeY = q.y; a.mode = 'idle'; a.modeT = 8; a.hidden = false; a.still = true; a.tag = undefined; };

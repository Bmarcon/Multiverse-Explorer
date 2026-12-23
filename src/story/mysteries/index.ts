// Six things that do not add up. This decides when you walk into one. Each of them lives in a file of its own.
import { Rng, hash32 } from '../../engine/rng.ts';
import { G } from '../../game/game.ts';
import { guarded } from '../../game/folk.ts';
import * as S from '../../game/state.ts';
import { word, type Topic } from '../../game/talk.ts';
import type { GameMap } from '../../world/map.ts';
import type { Person } from '../../world/people.ts';
import { isListed, seek, type WorldProfile } from '../../world/profile.ts';
import { message } from '../lib.ts';
import { corin } from './corin.ts';
import { village } from './village.ts';
import { light } from './light.ts';
import { other } from './other.ts';
import { wrong } from './ines.ts';
import { post } from './post.ts';
import { NUDGE, begin, mark, own, rec, type Mystery, type Rec } from './lib.ts';

export const MYSTERIES: Mystery[] = [corin, village, light, other, wrong, post];
export const MYSTERY = Object.fromEntries(MYSTERIES.map((m) => [m.id, m])) as Record<string, Mystery>;

// ---- when one turns up ------------------------------------------------------------------------------------------------
/** The order they come in is settled with the save. */
export const order = (s: S.Save): Mystery[] => new Rng(hash32(s.zero, 0x51de)).shuffle([...MYSTERIES]);
export const ready = (s: S.Save): boolean => Number(s.story.visits ?? 0) > 0 && s.act >= 2;
const left = (s: S.Save) => order(s).filter((m) => !s.myst?.[m.id]);
/** Laid somewhere you have been, and walked straight past. */
export const missed = (s: S.Save): [Mystery, Rec] | undefined => { const q = Object.entries(s.myst ?? {}).find(([id, r]) => !r.at && MYSTERY[id]); return q && [MYSTERY[q[0]]!, q[1]]; };
const suits = (s: S.Save, p: WorldProfile) => !isListed(p.seed) && p.seed !== s.zero && !p.rare && !p.secret && !s.lit.includes(p.seed);
export const SURE = 5;
/** One new world in a few, never two together, and certain by the fifth. */
function offer(s: S.Save, p: WorldProfile): void {
  if (!ready(s) || !suits(s, p) || !left(s).length) return;
  const gap = Number(s.story.mystgap ?? 1) + 1; s.story.mystgap = gap;
  if (gap < 2 || missed(s) && gap < SURE) return;
  if (gap < SURE && !new Rng(hash32(p.seed, hash32(s.zero, 0x40c))).chance(0.22 * (gap - 1))) return;
  const next = left(s).find((m) => m.call || m.fits(p)); if (!next) return;
  s.story.mystgap = 0;
  if (next.call) { begin(s, next.id); message(next.call); } else begin(s, next.id, p.seed);
}
/** Nothing has turned up for a long while, or it was missed. Ladle hears things. */
export function rumour(s: S.Save): { t: string; seed?: number; m: Mystery } | undefined {
  if (!ready(s)) return undefined;
  const q = missed(s); if (q) return { t: q[0].rumour.replace('{s}', String(q[1].seed ?? '')), seed: q[1].seed, m: q[0] };
  if (Number(s.story.mystgap ?? 0) < SURE) return undefined;
  const m = left(s).find((x) => !x.call); if (!m) return undefined;
  const seed = seek(new Rng(hash32(s.zero, hash32(0x7e11, MYSTERIES.indexOf(m)))), (p) => m.fits(p) && !s.worlds[p.seed] && p.seed !== s.zero, 1000, 9999);
  return { t: m.rumour.replace('{s}', String(seed)), seed, m };
}
export function follow(s: S.Save, r: { seed?: number; m: Mystery }): void { if (!s.myst?.[r.m.id]) { begin(s, r.m.id, r.seed); s.story.mystgap = 0; } if (r.seed !== undefined) mark(r.seed, 'Something Ladle heard about.'); }

// ---- the page in the journal -----------------------------------------------------------------------------------------------
export interface Page { id: string; title: string; lines: string[]; nudge?: string; end?: string }
export function pages(s: S.Save): Page[] {
  return Object.entries(s.myst ?? {}).flatMap(([id, r]): Page[] => {
    const m = MYSTERY[id]; if (!m || !r.found.length) return [];
    const lines = r.found.flatMap((k) => { const q = m.notes[k]; return q ? [typeof q === 'string' ? q : q(r, s)] : []; });
    return [{ id, title: m.title, lines, ...(r.done ? { end: m.ends[r.done] } : S.day(s) - r.day >= NUDGE ? { nudge: m.nudge(r, s) } : {}) }];
  }).sort((a, b) => (a.end ? 1 : 0) - (b.end ? 1 : 0) || s.myst![b.id]!.day - s.myst![a.id]!.day);
}

// ---- where they meet the rest of the game --------------------------------------------------------------------------------------
export const neighbours = (): Person[] => MYSTERIES.flatMap((m) => { const r = rec(m.id); return r && m.people ? m.people(r).map(own) : []; });
export const furnishHome = (map: GameMap): void => { for (const m of MYSTERIES) { const r = rec(m.id); if (r) m.home?.(map, r); } };
function arrive(): void {
  if (G.kind !== 'world' || !G.prof) return;
  const quiet = !!G.d!.flags.quiet, had = MYSTERIES.filter((m) => rec(m.id)), n = G.map.props.length + G.actors.length;
  if (!quiet) for (const m of had) m.lay?.(G.map, rec(m.id)!, G.seed);
  // One thing at a time: nothing new begins where something is already going on.
  if (G.resumed || G.d!.visits !== 1 || G.map.props.length + G.actors.length !== n) return;
  offer(G.save, G.prof); if (!quiet) for (const m of MYSTERIES) { const r = rec(m.id); if (r && !had.includes(m)) m.lay?.(G.map, r, G.seed); }
}
export function initMysteries(): void {
  G.hooks.enter.push(arrive);
  G.hooks.tick.push((dt) => { if (G.busy || G.dead) return; for (const m of MYSTERIES) { const r = m.tick && rec(m.id); if (r) m.tick!(dt, r); } });
  const topics = word.topics;
  word.topics = (a, say): Topic[] => [...(a.person && !a.person.story && !a.ally && a.tag !== 'crew' && G.kind === 'world' ? MYSTERIES.flatMap((m) => { const r = rec(m.id); return r && m.ask ? m.ask(a, r, say) : []; }) : []), ...topics(a, say)];
  const keep = guarded.f; guarded.f = (p) => p.from?.seed === -2 || keep(p);
}

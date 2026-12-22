// Who travels with you, and what you remember about them when they do not.
import type { Person } from '../world/people.ts';
import type { Actor } from './actor.ts';
import { G } from './game.ts';
import * as S from './state.ts';

export const crewKey = (c: { seed: number; id: string }) => `${c.seed}:${c.id}`;
/** The crew record behind somebody you can see. Goes by where they come from, never by their name. */
export const crewOf = (a: Actor): S.Companion | undefined => (a.from ? S.crewAt(G.save, a.from) : undefined);
/** Friends with a story of their own always have a place. Six more can come. */
export const CREW_MAX = 6;
export const crewFull = (s: S.Save): boolean => s.crew.filter((c) => !c.story).length >= CREW_MAX;

const KEEP = ['trips', 'lastTrip', 'favour', 'gift', 'told', 'named'] as const;
/** Somebody is leaving the garage. What you did together stays with them, and so does anything you promised. */
export function shelve(s: S.Save, c: S.Companion): void {
  const m = S.mem(S.delta(s, c.seed), c.id), co: NonNullable<S.PersonMem['co']> = {};
  for (const k of KEEP) if (c[k] !== undefined) co[k] = c[k] as never;
  if (c.favour && !c.gift && s.marks[c.favour]?.includes(c.name)) { co.mark = s.marks[c.favour]!; delete s.marks[c.favour]; }
  if (Object.keys(co).length) m.co = co;
  s.crew = s.crew.filter((q) => q !== c);
  if (s.active === crewKey(c)) s.active = null;
}
/** Taking somebody along, or back again. Asking twice changes nothing. */
export function enlist(s: S.Save, from: S.Origin, p: Person): S.Companion {
  let c = S.crewAt(s, from); const m = S.mem(S.delta(s, from.seed), from.id);
  if (!c) {
    s.crew.push((c = { seed: from.seed, id: from.id, name: p.name, sprite: p.sprite, portrait: p.portrait, danger: p.danger, species: p.species, traits: p.traits, job: p.job, mood: 60, story: p.story, pitch: p.pitch, hue: p.hue }));
    if (m.co) { const { mark, ...co } = m.co; Object.assign(c, co); if (mark && c.favour && !c.gift) s.marks[c.favour] = mark; delete m.co; }
  }
  m.away = true; s.active = crewKey(c);
  return c;
}
export function sendHome(s: S.Save, c: S.Companion): void { shelve(s, c); S.mem(S.delta(s, c.seed), c.id).away = false; }

/** Why somebody cannot move away just yet. Questions about the fund can only be asked where it was stolen. */
export const tied = (s: S.Save, c: S.Origin): S.Quest | undefined => s.quests.find((q) => q.kind === 'thief' && q.state === 'active' && q.seed === c.seed && (q.who === c.id || !!q.suspects?.includes(c.id)));
/** Moving to the Citadel changes where they are, and nothing else. Anything between you goes with them. */
export function settle(s: S.Save, c: S.Companion): boolean {
  if (tied(s, c)) return false;
  shelve(s, c);
  const m = S.mem(S.delta(s, c.seed), c.id); m.away = false;
  m.moved = JSON.stringify({ id: `m${c.seed}_${c.id}`, name: c.name, species: c.species, sprite: c.sprite, portrait: c.portrait, job: c.job, traits: c.traits, danger: c.danger, home: 0, x: 960, y: 800, ties: [], likes: ['tea'], pitch: c.pitch, tip: { kind: 'lore', text: '', need: 0, price: 0 }, trades: true, canJoin: false, hue: c.hue });
  for (const q of s.quests) if (q.seed === c.seed && q.kind !== 'bounty' && (q.who === c.id && (q.state === 'active' || q.state === 'ready') || q.kind === 'deliver' && q.to === c.id && q.state === 'active')) q.goal = `${q.goal} · ${c.name} is at the Citadel`;
  return true;
}

// Following one job at a time, and knowing which way it is. If you follow nothing, you follow the story.
import { ITEMS } from '../content/items.ts';
import type { Prop } from '../world/map.ts';
import type { Actor } from './actor.ts';
import { crewKey } from './crew.ts';
import { edges, point, unpoint } from './edges.ts';
import { favourOf } from './favours.ts';
import { G } from './game.ts';
import { called } from './home.ts';
import { tracked } from './quests.ts';
import * as S from './state.ts';

const HOME = -1, CITADEL = -2;
/** Nobody knows yet. That’s the job. */
export const NOWHERE = -9;
export interface Task { id: string; title: string; goal: string; note: string; ready: boolean; seed: number; icon: number; q?: S.Quest; c?: S.Companion; at?: () => Spot | undefined }
type Spot = { x: number; y: number };
export interface Aim { text: string; seed?: number; at?: () => Spot | undefined; icon: number; person?: boolean }

/** Where somebody is to be found today, whoever they have moved in with. */
export function whereabouts(s: S.Save, o: S.Origin): number {
  const m = s.worlds[o.seed]?.people[o.id]; if (m?.moved) return CITADEL;
  if (m?.away) return s.active === crewKey(o) && G.kind !== 'garage' ? G.seed : HOME;
  return o.seed;
}
const placeName = (seed: number) => (seed === HOME ? 'the garage' : seed === CITADEL ? 'the Citadel' : called(seed));
const KIND: Record<S.Quest['kind'], number> = { fetch: 1, hunt: 52, bounty: 52, deliver: 38, courier: 38, find: 60, clear: 46, thief: 48 };
/** The world a job sends you to next. */
function next(s: S.Save, q: S.Quest): number {
  if (q.kind === 'bounty') return q.state === 'ready' ? CITADEL : q.toSeed!;
  if (q.state === 'ready') return whereabouts(s, { seed: q.seed, id: q.who });
  return q.kind === 'courier' ? q.toSeed! : q.kind === 'deliver' ? whereabouts(s, { seed: q.seed, id: q.to! }) : q.seed;
}
/** Other things you might be in the middle of. */
export const more: (() => Task[])[] = [];
/** Everything you have said yes to and not yet done, with the ones waiting to be handed in at the top. */
export function tasks(s = G.save): Task[] {
  const l: Task[] = tracked().map((q) => { const seed = next(s, q), ready = q.state === 'ready'; return { id: q.id, title: q.title, goal: ready ? (q.kind === 'bounty' ? 'Collect at the bounty board' : `Report to ${q.whoName}`) : `${q.goal}${q.need > 1 ? ` · ${q.have}/${q.need}` : ''}`, note: seed >= 0 ? `${called(seed)} · ${seed}` : seed === HOME ? 'At the garage' : 'The Citadel', ready, seed, icon: ready ? 54 : q.kind === 'fetch' && q.item ? ITEMS[q.item]!.icon : KIND[q.kind], q }; });
  for (const c of s.crew) if (c.favour && !c.gift) { const f = favourOf(c); l.push({ id: `f:${crewKey(c)}`, title: f.title, goal: `Go with ${c.name} to ${f.spot}`, note: `${called(c.favour)} · ${c.favour}`, ready: false, seed: c.favour, icon: 44, c }); }
  for (const f of more) l.push(...f());
  return l.sort((a, b) => Number(b.ready) - Number(a.ready));
}
export const following = (s = G.save): Task | undefined => (s.track ? tasks(s).find((t) => t.id === s.track) : undefined);
export function follow(id: string | null): void { const s = G.save; if (id && s.track !== id && tasks(s).some((t) => t.id === id)) s.track = id; else delete s.track; stale = 0; }

// ---- where to put your feet -----------------------------------------------------------------------------------------
const outdoors = () => G.kind === 'world', exit = () => G.map.byTag.get('exit'), ring = () => G.map.byTag.get('ring');
const near = <T extends Spot>(l: T[]): T | undefined => { const p = G.player; let b: T | undefined, d = Infinity; for (const q of l) { const k = (q.x - p.x) ** 2 + (q.y - p.y) ** 2; if (k < d) { d = k; b = q; } } return b; };
/** Them if you can see them, their front door if they have gone in. */
export function whereIs(o: S.Origin): (() => Spot | undefined) | undefined {
  const is = (a: Actor) => !!a.person && !a.dead && !a.gone && (a.from ? a.from.seed === o.seed && a.from.id === o.id : a.person.id === o.id && G.seed === o.seed), a = G.actors.find(is);
  if (!a) return G.map.kind === 'interior' ? exit : undefined;
  return () => { if (!a.hidden) return a; const b = outdoors() && a.person ? G.map.buildings[a.person.home] : undefined; return b ? { x: b.doorX, y: b.doorY } : a; };
}
function local(t: Task): { at?: () => Spot | undefined; person?: boolean } {
  const q = t.q; if (t.at) return G.kind === 'interior' ? { at: exit } : { at: t.at }; if (!q) return {};                                         // two of you and a landmark: the story already points at that
  if (q.kind === 'bounty' && q.state === 'ready') return { at: () => G.map.byTag.get('bounty') ?? (G.map.hall ? exit() : undefined) };
  if (q.state === 'ready') return { at: whereIs({ seed: q.seed, id: q.who }), person: true };
  if (q.kind === 'deliver') return { at: whereIs({ seed: q.seed, id: q.to! }), person: true };
  if (q.kind === 'courier') { const p = G.people.find((x) => { const m = S.mem(G.d!, x.id); return !m.dead && !m.away && !m.moved; }); return { at: p && whereIs({ seed: G.seed, id: p.id }), person: true }; }
  if (G.kind === 'interior') return { at: exit };
  if (!outdoors()) return {};
  const today = S.day(G.save), poi = G.map.pois.find((p) => p.tag === q.poi), out = (k: number) => { const c = G.d!.cleared[k]; return c === undefined || c !== -1 && c <= today; };
  switch (q.kind) {
    case 'fetch': { const p = near(G.map.props.filter((x: Prop) => x.kind === 'node' && x.res === q.item && !x.gone)); return p ? { at: () => p } : {}; }
    case 'hunt': case 'bounty': { const a = near(G.actors.filter((x) => x.def?.id === q.enemy && !x.dead && !x.gone)); if (a) return { at: () => a }; const g = near(G.map.groups.filter((x) => x.enemy === q.enemy && out(x.i))); return g ? { at: () => g } : {}; }
    case 'clear': { const a = poi && near(G.actors.filter((x) => x.team === 'foe' && !x.dead && !x.gone && Math.hypot(x.x - poi.x, x.y - poi.y) < 320)); return { at: () => a ?? poi }; }
    case 'find': return { at: () => { const p = G.map.byTag.get('find:' + q.who); return p && !p.gone ? p : poi; } };
    case 'thief': { const who = q.clues === 9 ? q.who : near(G.actors.filter((a) => !!a.person && (a.from?.seed ?? G.seed) === q.seed && !!q.suspects?.includes(a.from?.id ?? a.person.id)))?.person?.id ?? q.who; return { at: whereIs({ seed: q.seed, id: who }), person: true }; }
    default: return {};
  }
}
// ---- somewhere you picked off the map -------------------------------------------------------------------------------
export interface Way { key: string; to: string; at: () => Spot | undefined; near: number; person?: boolean }
let way: (Way & { place: string }) | null = null;
const inRoom = () => G.kind === 'interior' || !!G.map.hall, placeNow = () => `${G.seed}:${G.map.hall ?? ''}`;
export function headFor(w: Way | null): void { way = w && { ...w, place: G.kind === 'interior' ? `${G.seed}:` : placeNow() }; }
/** Which way it is from here. From indoors, that starts with the door. Leaving the world altogether is changing your mind. */
export function bound(): (Aim & { key: string }) | null {
  if (!way) return null; const there = way.place === placeNow() && G.kind !== 'interior' && G.kind !== 'under';
  if (!there && way.place !== `${G.seed}:`) { way = null; return null; }
  const w = way, at = there ? w.at : G.kind === 'under' ? () => G.map.byTag.get('up') : exit; return at() ? { key: w.key, text: `To ${w.to}`, seed: G.seed, icon: 43, person: w.person, at } : null;
}
function arrive(): void {
  if (!way || G.busy || inRoom() || G.kind === 'under' || way.place !== placeNow()) return; const q = way.at();
  if (!q) { way = null; return; } if (Math.hypot(q.x - G.player.x, q.y - G.player.y) < way.near) { way = null; G.sfx('ui'); }
}
let kept: Aim | null = null, key = '', stale = 0;
/** What the top of the screen should say while you follow something of your own choosing. */
export function aim(): Aim | null {
  const t = following(); if (!t) { kept = null; return null; }
  const k = `${t.id}|${t.goal}|${t.seed}|${G.kind}|${G.seed}`;
  // Looking round for the nearest one costs something, so it is done twice a second.
  if (kept && k === key && G.time < stale && G.time > stale - 1) return kept;
  key = k; stale = G.time + 0.5;
  if (t.seed === NOWHERE) return (kept = { text: t.goal, icon: t.icon });
  const here = t.seed === G.seed && G.kind !== 'garage' || t.seed === HOME && G.kind === 'garage', c = t.c;
  if (here) {
    const l = G.kind === 'under' ? { at: () => G.map.byTag.get('up') } : local(t);
    return (kept = { text: c && G.save.active !== crewKey(c) ? `${c.name} is at the garage. Go together.` : t.goal, seed: t.seed, icon: t.icon, ...l });
  }
  const to = placeName(t.seed), said = t.goal.includes(to) ? t.goal : `${t.goal} · ${to}`;
  return (kept = { text: t.seed >= 0 ? `${t.ready ? t.goal : t.title} · dial ${t.seed}` : said, seed: t.seed >= 0 ? t.seed : undefined, icon: t.icon, at: G.kind === 'garage' || G.kind === 'citadel' ? ring : G.kind === 'interior' ? exit : undefined });
}

// ---- the mark at the edge of the screen ---------------------------------------------------------------------------
/** Set by story.ts: whatever is being followed now, the story included. */
export const guide: { f: () => { x?: number; y?: number; icon?: number; person?: boolean; mine?: boolean } | null } = { f: () => null };
export function initTrack(): void {
  G.hooks.tick.push(() => {
    if (G.save.track && !following()) delete G.save.track; arrive();
    const o = G.busy || G.inCombat() || G.dead ? null : guide.f();
    if (!o || o.x === undefined || !o.mine && !G.set.hints) { unpoint('track'); return; }
    point('track', o.x, o.y!, o.icon ?? 53, 0.5, { far: true, quiet: !o.mine || !!o.person });
  });
  G.hooks.end.push(() => { kept = null; way = null; key = ''; stale = 0; });
}
export const marked = () => edges.find((e) => e.id === 'track');

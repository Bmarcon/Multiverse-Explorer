// What a named case is made of: a record in the save, something true to go on, and somebody at the end of it.
import { Rng, hash32 } from '../../engine/rng.ts';
import type { Actor } from '../../game/actor.ts';
import { G } from '../../game/game.ts';
import * as S from '../../game/state.ts';
import type { Topic } from '../../game/talk.ts';
import type { Person } from '../../world/people.ts';
import { isAuthored, odd, profile, seek, type Biome, type WorldProfile } from '../../world/profile.ts';
import { stand } from '../mysteries/lib.ts';
import type { Spot } from '../lib.ts';

export type Rec = S.MystRec;
export type Say = (t: string, emote?: number) => Promise<void>;
export interface Hunt {
  id: string; title: string;
  /** Who it is about, the way it is written on the poster. */
  who: string; art: number;
  poster: string; by: string; pay: number;
  fits: (s: S.Save) => boolean;
  /** Settles every number in it, once, the moment you say yes. */
  plan: (r: Rec, s: S.Save) => void;
  goal: (r: Rec) => string;
  /** The number to go to next, if anybody knows it. -2 is the Citadel. */
  at: (r: Rec) => number | undefined;
  spot?: (r: Rec) => Spot;
  notes: Record<string, string | ((r: Rec) => string)>;
  /** In any world, on the way in. */
  lay?: (r: Rec, here: number) => void;
  tick?: (r: Rec, dt: number) => void;
  /** The fight has got to where it stops. */
  held?: (r: Rec, a: Actor) => Promise<void>;
  /** The town it began in, and what was seen there. One of them may not be telling the truth. */
  town?: (r: Rec) => number;
  said?: (r: Rec) => Said[];
  about?: string; none?: string[];
  /** Anything else to ask anybody. */
  ask?: (r: Rec, a: Actor, say: Say) => Topic[];
  /** Who is at the Citadel because of it. */
  people?: (r: Rec) => Person[];
  /** What Ott says when you come back, for each way it can go. Somebody else does the talking if it is missing. */
  report?: Record<string, string[]>;
  /** What part of the money each ending is worth. All of it, unless it says so. */
  share?: Record<string, number>;
  ends: Record<string, string>;
  /** Afterwards: on the noticeboard, and what people say in the town where it began. */
  after: Record<string, { card: string; say: string[] }>;
}
/** Something one person saw. A lie stands until you have seen what gives it away, and then you can go back and say so. */
export interface Said { k: string; t: string[]; lie?: { by: string; ask: string; t: string[]; k: string } }
export const HUNT: Record<string, Hunt> = {};
export const rec = (id: string, s = G.save): Rec | undefined => s.hunts?.[id];
/** Somebody is still looking for them. */
export const live = (id: string): Rec | undefined => { const r = rec(id); return r && !r.done ? r : undefined; };
export const knows = (r: Rec | undefined, k: string): boolean => !!r?.found.includes(k);
/** Goes on the page. True the first time. */
export function find(r: Rec, k: string): boolean { r.day = S.day(G.save); if (knows(r, k) || r.found.length >= S.FOUND_MAX) return false; r.found.push(k); G.toast('Added to your cases', 60); G.sfx('quest'); return true; }
/** However it went, it went. The money is a separate conversation. */
export function close(r: Rec, how: string): void { r.done = how; r.day = S.day(G.save); r.at = 90; G.save.helped++; G.fame(6); G.sfx('level'); G.persist(); }

// ---- numbers ----------------------------------------------------------------------------------------------------------------
export const n = (r: Rec, k: string): number => Number(r.d[k] ?? 0);
/** As far as you could reasonably be asked to go. */
export const reach = (s: S.Save): number => Math.max(4, Math.min(8, S.renown(s) + 2));
export const plain = (p: WorldProfile): boolean => !isAuthored(p.seed) && !odd(p.seed) && !p.hush && p.seed !== G.save.zero && p.state !== 'cartel';
/** Nowhere anybody else has plans for, and nowhere you have been. */
const mine = (s: S.Save, p: WorldProfile) => plain(p) && !s.worlds[p.seed] && !Object.values(s.myst ?? {}).some((q) => q.seed === p.seed) && !Object.values(s.hunts ?? {}).some((q) => !q.done && Object.values(q.d).includes(p.seed));
/** A number for this save and nobody else's. It is written down as soon as it is found. */
export function number(id: string, k: number, want: (p: WorldProfile) => boolean, not: number[] = [], s = G.save): number {
  let salt = 0x7a11 + k * 31; for (const c of id) salt = hash32(salt, c.charCodeAt(0)); const top = reach(s);
  return seek(new Rng(hash32(hash32(s.zero, s.born | 0), salt)), (p) => mine(s, p) && p.danger <= top && want(p) && !not.includes(p.seed), 1000, 9999);
}
export const town = (p: WorldProfile): boolean => p.people >= 4;
export const empty = (p: WorldProfile): boolean => p.people === 0;
/** Kept on the dial without a fuss, when there are a handful at once. */
export function jot(l: number[], why: string): void { const s = G.save; for (const q of l) { s.marks[q] ??= `${profile(q, s.zero).name} · ${why}`; if (!s.dialled.includes(q)) s.dialled.push(q); } G.toast(l.length > 1 ? `${l.length} numbers on your dial` : `World ${l[0]} saved to your dial`, 62); }
/** A list with one right answer in it, in an order that gives nothing away. `t` is the right one. */
export function list(r: Rec, id: string, l: number[], s = G.save): void { r.d.t = l[0]!; new Rng(hash32(s.zero, id.length * 71 + l[0]!)).shuffle([...l]).forEach((q, i) => { r.d['n' + i] = q; }); }
export const numbers = (r: Rec): number[] => [0, 1, 2, 3, 4, 5, 6].flatMap((i) => (r.d['n' + i] === undefined ? [] : [n(r, 'n' + i)]));
export const tried = (r: Rec, q: number): boolean => !!r.d['x' + q];
/** The line in the journal that keeps the list, with the ones you have been to crossed off. */
export const page = (r: Rec): string => { const l = numbers(r), no = l.filter((q) => tried(r, q)); return `The numbers: ${l.filter((q) => !tried(r, q)).join(', ')}.${no.length ? ` Not ${no.join(', ')}. I’ve looked.` : ''}`; };
/** You are somewhere on the list and it is not the one. */
export function wrong(r: Rec, here: number, t: string): void { if (r.done || here === r.d.t || tried(r, here) || !numbers(r).includes(here)) return; r.d['x' + here] = 1; G.toast(t, 60); }

// ---- the people who saw it ------------------------------------------------------------------------------------------------------
/** Grown-ups who live here and are here to be asked, always in the same order. */
export const folk = (): Person[] => G.people.filter((p) => { const m = G.d?.people[p.id]; return p.job !== 'child' && !p.story && !p.from && !m?.dead && !m?.away && !m?.moved; }).sort((a, b) => (a.id < b.id ? -1 : 1));
/** Which of `k` things this one saw. Everything is seen by somebody, however few of them are left. */
export function saw(a: Actor, k: number): number[] { const l = folk(), i = l.findIndex((p) => p.id === a.person?.id); return i < 0 || a.from?.seed !== G.seed ? [] : Array.from({ length: k }, (_, q) => q).filter((q) => q % l.length === i); }
export const here = (seed: number): boolean => G.seed === seed && (G.kind === 'world' || G.kind === 'interior');

// ---- the same few facts, said the way different people would say them -----------------------------------------------------------
/** Two sorts of country that could be taken for one another are never on the same list. */
const KIN: Biome[][] = [['drowned', 'reef'], ['city', 'neon'], ['ash', 'bone'], ['glass', 'crystal'], ['meadow', 'verdant'], ['bloom', 'fungal']];
export const akin = (a: Biome, b: Biome): boolean => a === b || KIN.some((k) => k.includes(a) && k.includes(b));
/** `Somewhere in …` */
export const LAND: Record<Biome, string> = { frost: 'the snow', ash: 'the ash', verdant: 'the deep woods', fungal: 'the mushrooms', glass: 'the glass desert', drowned: 'the floods', meadow: 'plain green fields', crystal: 'the crystals', city: 'an empty city', neon: 'the bright lights', reef: 'the sea, the bottom of it', autumn: 'the red leaves', sky: 'the clouds', bloom: 'the giant flowers', bone: 'the bones' };
/** One right answer, and four that each get something wrong: the one thing (the country, unless it says otherwise), the lie of the land, or both. */
export function five(r: Rec, id: string, want: (p: WorldProfile) => boolean, o: { of?: (p: WorldProfile) => string; kin?: (a: string, b: string) => boolean; first?: (p: WorldProfile) => boolean } = {}): void {
  const s = G.save, of = o.of ?? ((p) => p.biome), kin = o.kin ?? ((a, b) => akin(a as Biome, b as Biome)), ok = (p: WorldProfile) => !p.second && want(p), t = number(id, 0, (p) => ok(p) && (o.first?.(p) ?? true)), T = profile(t, s.zero), not = [t], add = (k: number, f: (p: WorldProfile) => boolean) => { const q = number(id, k, (p) => ok(p) && f(p), not); not.push(q); return profile(q, s.zero); };
  add(1, (p) => of(p) === of(T) && p.landform !== T.landform); const X = add(2, (p) => !kin(of(p), of(T)) && p.landform === T.landform); r.d.x = of(X);
  add(3, (p) => of(p) === of(X) && p.landform !== T.landform); add(4, (p) => !kin(of(p), of(T)) && !kin(of(p), of(X)) && p.landform === T.landform); list(r, id, not);
}
export const five_ = (r: Rec): number[] => [0, 1, 2, 3, 4].map((i) => n(r, 'n' + i));
export const target = (r: Rec): WorldProfile => profile(n(r, 't'), G.save.zero);
/** Where the one who lied said to look. */
export const false_ = (r: Rec): string => LAND[r.d.x as Biome] ?? 'the hills';
/** Whoever it was, on the ground where they stopped, and ready to talk. */
export function turn(a: Actor, p: Person): Actor { const at = { x: a.x, y: a.y }; a.gone = true; return stand(p, at); }
const WIND = ['east', 'south-east', 'south', 'south-west', 'west', 'north-west', 'north', 'north-east'];
export const wind8 = (a: { x: number; y: number }, b: { x: number; y: number }): string => WIND[(Math.round(Math.atan2(b.y - a.y, b.x - a.x) / (Math.PI / 4)) + 8) % 8]!;
export const paces = (a: { x: number; y: number }, b: { x: number; y: number }): number => Math.max(10, Math.round(Math.hypot(a.x - b.x, a.y - b.y) / 160) * 10);

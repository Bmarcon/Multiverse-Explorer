// What becomes of a place once somebody has answered it. One story to a world, and no two worlds in a save get the same one.
import { Rng, hash32 } from '../../engine/rng.ts';
import type { Actor } from '../../game/actor.ts';
import { ITEMS } from '../../content/items.ts';
import { amount, plural } from '../../content/amounts.ts';
import { did } from '../../game/deeds.ts';
import { doorOf, put, seat, spot } from '../../game/echoes.ts';
import { makeFolk } from '../../game/folk.ts';
import { G } from '../../game/game.ts';
import { roster } from '../../game/places.ts';
import * as S from '../../game/state.ts';
import type { Topic } from '../../game/talk.ts';
import type { Prop } from '../../world/map.ts';
import type { Person } from '../../world/people.ts';
import { clear, known, own } from '../mysteries/lib.ts';

export type P2 = { x: number; y: number };
export type Say = (t: string, emote?: number) => Promise<void>;
export type Rec = S.LifeRec;
export type Facts = Rec['d'];
export interface Life {
  id: string; title: string; kind: 'memory' | 'return' | 'rebuild' | 'contact' | 'enemy';
  /** Who it happens to, from the people who are there. Nothing if it could not happen here. */
  cast: (l: Person[], seed: number, r: Rng) => Facts | null;
  /** What `a` says on the machine. The first line is also what is pinned to the board. */
  call: (x: Cx) => string[];
  /** The first thing they tell you to your face. `heard` is whether you had the call. */
  start: (x: Cx, a: Actor, say: Say) => Promise<void>;
  goal: (x: Cx) => string;
  /** Where to go next, if it is not here. */
  seed?: (x: Cx) => number | undefined;
  aim?: (x: Cx) => P2 | undefined;
  /** Can be asked about in any town that is lit. */
  anywhere?: boolean;
  /** Puts it on the map, in this world or in another one it has reached. */
  lay?: (x: Cx) => void;
  tick?: (x: Cx, dt: number) => void;
  topics?: (x: Cx, a: Actor, say: Say) => Topic[];
  /** Runs when somebody it put here is held at the last moment of a fight. */
  held?: (x: Cx, a: Actor) => Promise<void>;
  ends: Record<string, (x: Cx) => string>;
  /** What anybody who lives here says about it afterwards. */
  now: (x: Cx, a: Actor) => string[];
}

/** One story in one world, and the tools for telling it. `home` is where it belongs; you may be somewhere else. */
export class Cx {
  seed: number; r: Rec;
  constructor(seed: number, r: Rec) { this.seed = seed; this.r = r; }
  get s(): S.Save { return G.save; }
  get here(): boolean { return G.seed === this.seed; }
  get town(): string { return G.profile(this.seed).name; }
  get to(): number { return Number(this.r.d.to ?? -9); }
  get away(): boolean { return G.seed === this.to; }
  get there(): string { return G.profile(this.to).name; }
  /** Whoever plays a part. `b2` and the like live in the other world. */
  p(k: string): Person | undefined { return roster(k.endsWith('2') ? this.to : this.seed).find((q) => q.id === this.r.d[k]); }
  n(k: string): string { return this.p(k)?.name ?? 'Somebody'; }
  is(a: Actor, k: string): boolean { const o = a.from; return !!o && o.id === this.r.d[k] && o.seed === (k.endsWith('2') ? this.to : this.seed); }
  who(k: string): Actor | undefined { return G.actors.find((a) => a.person && !a.gone && !a.dead && this.is(a, k)); }
  f(k: string): number { return Number(this.r.d[k] ?? 0); }
  set(k: string, v: number | string = 1): void { this.r.d[k] = v; this.r.day = S.day(G.save); }
  go(at: number): void { this.r.at = Math.max(this.r.at, at); this.r.day = S.day(G.save); }
  /** Days since it was over. */
  get since(): number { return S.day(G.save) - this.r.day; }
  door(k: string): P2 { return doorOf(this.p(k)); }
  /** The same place for the length of a visit, however often things are laid out again. */
  at(k: string, find: () => P2): P2 { let q = spots.get(this.seed + k); if (!q) spots.set(this.seed + k, (q = find())); return q; }
  /** The same place for good. */
  site(k: string, find: () => P2): P2 { if (this.r.d[k + 'x'] === undefined) { const q = find(); this.r.d[k + 'x'] = Math.round(q.x); this.r.d[k + 'y'] = Math.round(q.y); } return { x: this.f(k + 'x'), y: this.f(k + 'y') }; }
  by(k: string, dx: number, dy: number, gap = 34): P2 { const q = this.door(k); return this.at(`${k}:${dx}:${dy}`, () => spot(q.x + dx, q.y + dy, gap, 180) ?? clear(q.x + dx, q.y + dy, 24)); }
  lay(sprite: string, at: P2, o: Partial<Prop> = {}, does?: string | (() => Promise<void> | void)): Prop { const q = put(sprite, at, o, does); if (q.bw && q.bh) G.map.block(q); laid.push({ q, of: this.seed }); return q; }
  stand(p: Person, at: P2, face: P2 = G.player): Actor { const a = makeFolk(own(p), at.x, at.y); a.still = true; a.mode = 'idle'; a.tag = 'life'; a.homeX = at.x; a.homeY = at.y; a.face(face.x, face.y); G.actors.push(a); folk.push({ a, of: this.seed }); return a; }
  /** Somebody who lives here, sitting or standing where the story has them. */
  seat(k: string, at: P2, fx = 0, fy = 1): Actor | undefined { const id = this.p(k)?.id; return id ? seat(id, at.x, at.y, fx, fy) : undefined; }
  /** Clears away everything this story put down, and nothing any other did, and puts down what belongs here now. */
  redo(): void { sweep(this.seed); LAY.f(this); G.map.rebuildSolid(); }
  end(how: string): void {
    const s = G.save, L = LIFE[this.r.id]!; if (this.r.end) return;
    this.r.end = how; this.r.at = 99; this.r.day = S.day(s);
    for (const k of ['a', 'b', 'c']) if (this.r.d[k] !== undefined) S.addRel(S.mem(S.delta(s, this.seed), String(this.r.d[k])), 12);
    did(s, this.seed, 'story', 'life:' + this.r.id); s.helped++; G.fame(8); S.log(s, L.ends[how]!(this)); G.sfx('level'); G.ui.banner(L.title, this.town);
    if (this.here || this.away) this.redo(); G.persist();
  }
}
export const LIFE: Record<string, Life> = {};
export const LAY = { f: (_x: Cx): void => {} };
/** Each thing with the town whose story it belongs to. Two stories can be laid out in one world. */
let laid: { q: Prop; of: number }[] = [], folk: { a: Actor; of: number }[] = [];
const spots = new Map<string, P2>();
/** One town’s story, or without a number all of them, places and all. */
export function sweep(of?: number): void {
  const mine = (x: { of: number }) => of === undefined || x.of === of;
  for (const { q } of laid.filter(mine)) if (!q.gone) { q.gone = true; if (q.tag && G.map.byTag.get(q.tag) === q) G.map.byTag.delete(q.tag); }
  for (const { a } of folk.filter(mine)) a.gone = true;
  laid = laid.filter((x) => !mine(x)); folk = folk.filter((x) => !mine(x)); if (of === undefined) spots.clear();
}

// ---- casting -------------------------------------------------------------------------------------------------------
/** Somebody who lives here now, is alive, and has not already got a part. */
export const free = (seed: number, p: Person): boolean => { const m = G.save.worlds[seed]?.people[p.id]; return !m?.dead && !m?.away && !m?.moved && !m?.grudge; };
export const grown = (p: Person): boolean => p.job !== 'child';
/** The first few of a shuffled list, by part. */
export function parts(l: Person[], r: Rng, keys: string[], ok: (p: Person) => boolean = grown): Facts | null { const q = r.shuffle(l.filter(ok)); return q.length < keys.length ? null : Object.fromEntries(keys.map((k, i) => [k, q[i]!.id])); }
/** Another town with its lights on, and somebody in it who could be the other half of this. */
export function abroad(seed: number, r: Rng): Facts | null {
  const s = G.save, busy = new Set(Object.values(s.lives ?? {}).flatMap((q) => (q.end ? [] : [Number(q.d.to ?? -9)])));
  for (const n of r.shuffle(s.lit.filter((q) => q !== seed && !busy.has(q) && !!s.worlds[q]))) { const p = r.shuffle(roster(n).filter((q) => grown(q) && free(n, q)))[0]; if (p) return { to: n, b2: p.id }; }
  return null;
}
/** Handing over what a job needs, out of your bag. */
export function bring(t: string, need: [id: string, n: number][], run: () => Promise<void>): Topic {
  const s = G.save, short = need.filter(([id, n]) => S.count(s, id) < n), list = (l: [string, number][], f: (id: string, n: number) => string) => l.map(([id, n]) => f(id, n)).join(', ');
  return { t: `${t} · ${list(need, (id, n) => amount(ITEMS[id]!.name, n))}`, tag: 'gift', off: short.length ? `In your bag: ${list(short, (id, n) => `${S.count(s, id)}/${n} ${(n === 1 ? ITEMS[id]!.name : plural(ITEMS[id]!.name)).toLowerCase()}`)}` : undefined, run: async () => { for (const [id, n] of need) S.take(s, id, n); G.sfx('craft'); await run(); } };
}
export { known, own, Rng, hash32 };

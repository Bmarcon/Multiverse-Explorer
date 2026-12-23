// What every mystery is made of: one record in the save, things laid over worlds as you arrive, and a page in the journal.
import { Rng, hash32 } from '../../engine/rng.ts';
import type { Actor } from '../../game/actor.ts';
import { put, spot } from '../../game/echoes.ts';
import { makeFolk } from '../../game/folk.ts';
import { G } from '../../game/game.ts';
import { CITADEL } from '../../game/places.ts';
import * as S from '../../game/state.ts';
import type { Topic } from '../../game/talk.ts';
import { FlowField, type GameMap, type Prop } from '../../world/map.ts';
import type { Person } from '../../world/people.ts';
import { isAuthored, seek, type WorldProfile } from '../../world/profile.ts';

export type Rec = S.MystRec;
type Line = string | ((r: Rec, s: S.Save) => string);
export interface Mystery {
  id: string; title: string;
  /** Rings the machine at home. Everything else is found by walking into it. */
  call?: string;
  fits: (p: WorldProfile) => boolean;
  /** Puts what belongs here on the map, as you arrive. Stage 0 is the hook, in the world whose number is kept in the record. */
  lay?: (m: GameMap, r: Rec, here: number) => void;
  tick?: (dt: number, r: Rec) => void;
  /** Who lives at the Citadel because of it. */
  people?: (r: Rec) => Person[];
  home?: (m: GameMap, r: Rec) => void;
  /** Something the people who live here would know about it. */
  ask?: (a: Actor, r: Rec, say: (t: string, emote?: number) => Promise<void>) => Topic[];
  /** The journal. Only ever what has been seen, in the order it was seen. */
  notes: Record<string, Line>;
  /** One thing worth another look, once you have been stuck for a few days. Never the answer. */
  nudge: (r: Rec, s: S.Save) => string | undefined;
  ends: Record<string, string>;
  /** What Ladle has heard, when nothing has turned up. {s} is a number. */
  rumour: string;
}

// ---- the record ------------------------------------------------------------------------------------------------
export const NUDGE = 3;
export const rec = (id: string): Rec | undefined => G.save.myst?.[id];
export const begun = (id: string, s = G.save): boolean => (s.myst?.[id]?.at ?? 0) > 0;
export const done = (id: string, s = G.save): string | undefined => s.myst?.[id]?.done;
export function begin(s: S.Save, id: string, seed?: number): Rec { const r: Rec = { at: 0, day: S.day(s), found: [], d: {}, ...(seed === undefined ? {} : { seed }) }; (s.myst ??= {})[id] = r; return r; }
/** Writes down something you have seen. True the first time. */
export function find(r: Rec, key: string, at = 0): boolean {
  r.day = S.day(G.save); r.at = Math.max(r.at, at);
  if (r.found.includes(key) || r.found.length >= S.FOUND_MAX) return false;
  if (!r.found.length) { G.save.story.mystgap = 0; G.ui.banner('Something doesn’t add up', 'Mysteries · see your journal'); }
  else G.toast('Added to Mysteries', 60);
  r.found.push(key); G.sfx('quest'); return true;
}
export const knows = (r: Rec | undefined, key: string): boolean => !!r?.found.includes(key);
export function finish(r: Rec, how: string): void { r.done = how; r.day = S.day(G.save); r.at = 99; G.sfx('level'); }
/** A number somebody wrote out in full goes on the dial. One you had to work out does not. */
export function mark(seed: number, why: string): void {
  const s = G.save; s.marks[seed] = `${G.profile(seed).name} · ${why}`; if (!s.dialled.includes(seed)) s.dialled.push(seed);
  G.toast(`Added seed ${seed}`, 62);
}

// ---- numbers --------------------------------------------------------------------------------------------------------
const kept = new Map<string, number>();
/** The same number every time for this save. `not` keeps two stops of a trail apart. */
export function trail(id: string, k: number, want: (p: WorldProfile) => boolean, not: number[] = [], lo = 1000, hi = 9999): number {
  const s = G.save, key = `${s.zero}:${s.born}:${id}:${k}`; let n = kept.get(key);
  if (n === undefined) { let salt = 0x3e57 + k; for (const c of id) salt = hash32(salt, c.charCodeAt(0)); n = seek(new Rng(hash32(hash32(s.zero, s.born | 0), salt)), (p) => want(p) && p.seed !== s.zero && !not.includes(p.seed), lo, hi); kept.set(key, n); }
  return n;
}
/** Somewhere with people in it that will not kill you on the doorstep. */
export const town = (p: WorldProfile, max = 5, min = 4): boolean => p.people >= min && p.danger <= max && p.state !== 'cartel' && !isAuthored(p.seed);

// ---- putting things down ---------------------------------------------------------------------------------------------
type P2 = { x: number; y: number };
let walk: { m: GameMap; f: FlowField } | null = null;
/** Can you get to within a step or two of here on foot from where you land? */
export function canReach(x: number, y: number, near = 20): boolean {
  if (walk?.m !== G.map) { walk = { m: G.map, f: new FlowField(G.map) }; walk.f.compute(G.map.spawn.x, G.map.spawn.y, 4000); }
  for (const [dx, dy] of [[0, 0], [0, near], [near, 0], [-near, 0], [0, -near]] as const) if (walk.f.reach(x + dx, y + dy) !== 65535) return true;
  return false;
}
/** Open ground near a point, or failing that anywhere a foot will go. A trail is never lost for want of room, or put across the water. */
export function clear(x: number, y: number, gap = 40, far = 420): P2 {
  const m = G.map; let q = spot(x, y, gap, far) ?? spot(x, y, 18, 700);
  for (let i = 1; i < 7 && (!q || !canReach(q.x, q.y)); i++) { const k = i / 7; q = spot(x + (m.spawn.x - x) * k, y + (m.spawn.y - y) * k, Math.max(18, gap - i * 5), 200 + i * 40); }
  return q && canReach(q.x, q.y) ? q : m.nearestFree(m.spawn.x + 40, m.spawn.y - 30, 10);
}
/** On the way in: between where you land and the middle of things. */
export const onWay = (k = 0.4, gap = 44): P2 => { const m = G.map; return clear(m.spawn.x + (m.centre.x - m.spawn.x) * k, m.spawn.y + (m.centre.y - m.spawn.y) * k, gap); };
export function lay(sprite: string, at: P2, o: Partial<Prop> = {}, does?: string | (() => Promise<void> | void)): Prop { const q = put(sprite, at, o, does); if (q.bw && q.bh) G.map.block(q); return q; }
/** Somebody from a mystery is one person wherever they are met, and is remembered at the Citadel. */
export const own = (p: Person): Person => ({ ...p, from: { seed: CITADEL, id: p.id } });
export function stand(p: Person, at: P2, face: P2 = G.player): Actor { const a = makeFolk(own(p), at.x, at.y); a.still = true; a.mode = 'idle'; a.tag = 'myst'; a.homeX = at.x; a.homeY = at.y; a.face(face.x, face.y); G.actors.push(a); return a; }

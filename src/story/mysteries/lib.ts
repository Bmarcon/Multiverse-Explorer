// What every mystery is made of: one record in the save, things laid over worlds as you arrive, and a page in the journal.
import { Rng, hash32 } from '../../engine/rng.ts';
import type { Actor } from '../../game/actor.ts';
import { put, spot } from '../../game/echoes.ts';
import { makeFolk } from '../../game/folk.ts';
import { G } from '../../game/game.ts';
import { CITADEL } from '../../game/places.ts';
import { TRAIT_LABEL } from '../../content/voices.ts';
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
  G.toast(`World ${seed} saved to your dial`, 62);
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
/** Enough open ground to stand something large on. Whatever grew there is cleared, and whatever hunted there moves along. */
export function site(w: number, h: number, k = 0.5): P2 {
  const m = G.map, wx = m.spawn.x + (m.centre.x - m.spawn.x) * k, wy = m.spawn.y + (m.centre.y - m.spawn.y) * k; let best: P2 | null = null, far = 1e9;
  const fits = (x: number, y: number, W: number, H: number): boolean => {
    if (x - W / 2 < 80 || x + W / 2 > m.pw - 80 || y - H * 0.6 < 160 || y + H * 0.4 > m.ph - 80) return false;
    for (const b of m.buildings) if (Math.abs(b.x - x) < W / 2 + b.w / 2 + 14 && b.y - 200 < y + H * 0.4 && b.y + 50 > y - H * 0.6) return false;
    for (const q of m.props) if (!q.gone && !q.wild && q.label && Math.abs(q.x - x) < W / 2 + q.bw / 2 + 12 && q.y > y - H * 0.6 - 20 && q.y < y + H * 0.4 + (q.sprite.startsWith('lm_') ? 150 : 40)) return false;
    for (let X = x - W / 2; X <= x + W / 2; X += 16) for (let Y = y - H * 0.6; Y <= y + H * 0.4; Y += 16) if (m.solidAt(X, Y) === 2) return false;
    return canReach(x, y + H * 0.4 + 6, 40) && (Math.abs(x - m.spawn.x) > W / 2 + 60 || m.spawn.y < y - H * 0.6 - 50 || m.spawn.y > y + H * 0.4 + 60);
  };
  for (const s of [1, 0.8, 0.62]) { for (let y = 160; y < m.ph - 80; y += 40) for (let x = 80; x < m.pw - 80; x += 40) { const d = Math.hypot(x - wx, y - wy); if (d < far && fits(x, y, w * s, h * s)) { far = d; best = { x, y }; } } if (best) break; }
  const at = best ?? clear(wx, wy, 60);
  for (const q of m.props) if (!q.gone && q.kind !== 'building' && !q.label && Math.abs(q.x - at.x) < w / 2 + 20 && q.y > at.y - h * 0.6 - 10 && q.y < at.y + h * 0.4 + (q.sprite.startsWith('tr_') ? 110 : 20)) q.gone = true;
  m.groups = m.groups.filter((g) => Math.hypot(g.x - at.x, g.y - at.y) > w / 2 + g.r + 60); m.rebuildSolid(); walk = null; return at;
}
/** Where the ground will take it, close to where it was meant to go. */
export const by2 = (at: P2, dx: number, dy: number): P2 => ({ x: at.x + dx, y: at.y + dy });
/** On the way in: between where you land and the middle of things. */
export const onWay = (k = 0.4, gap = 44): P2 => { const m = G.map; return clear(m.spawn.x + (m.centre.x - m.spawn.x) * k, m.spawn.y + (m.centre.y - m.spawn.y) * k, gap); };
export function lay(sprite: string, at: P2, o: Partial<Prop> = {}, does?: string | (() => Promise<void> | void)): Prop { const q = put(sprite, at, o, does); if (q.bw && q.bh) { G.map.block(q); walk = null; } return q; }
/** Somewhere to stand that you could walk up to, as near as can be to where they were meant to be. */
export function foot(x: number, y: number): P2 {
  canReach(x, y); const f = walk!.f;
  for (let r = 0; r <= 260; r += 10) for (let i = 0, n = r ? 6 + Math.floor(r / 10) : 1; i < n; i++) { const a = (i / n) * Math.PI * 2 + 0.6, X = x + Math.cos(a) * r, Y = y + Math.sin(a) * r * 0.8; if (!G.map.blocked(X, Y, 8) && f.reach(X, Y) !== 65535 && !G.actors.some((q) => !q.gone && q.person && Math.hypot(q.x - X, q.y - Y) < 18)) return { x: X, y: Y }; }
  return G.map.nearestFree(x, y, 8);
}
/** They go in the notebook and on the board, with where they are to be found. */
export function known(p: Person, seed = CITADEL): void { const m = S.mem(S.delta(G.save, CITADEL), p.id); m.met = true; m.card = JSON.stringify({ n: p.name, p: p.portrait, d: p.danger, j: p.title ?? 'Traveller', t: p.traits.map((t) => TRAIT_LABEL[t]), ...(p.hue ? { h: p.hue } : {}), ...(seed >= 0 ? { w: seed } : {}) }); }
/** Somebody from a mystery is one person wherever they are met, and is remembered at the Citadel. */
export const own = (p: Person): Person => ({ ...p, from: { seed: CITADEL, id: p.id } });
export function stand(p: Person, at: P2, face: P2 = G.player): Actor { const a = makeFolk(own(p), at.x, at.y); a.still = true; a.mode = 'idle'; a.tag = 'myst'; a.homeX = at.x; a.homeY = at.y; a.face(face.x, face.y); G.actors.push(a); return a; }

// What the numbers people tell each other are made of. Each is a world of its own, laid over the one that number always had.
import { G } from '../../game/game.ts';
import type { Actor } from '../../game/actor.ts';
import { stranger } from '../../game/echoes.ts';
import { townsfolk } from '../../game/folk.ts';
import * as S from '../../game/state.ts';
import type { Task } from '../../game/track.ts';
import { TILE, T_GROUND, T_PATH, type Building, type GameMap, type Prop } from '../../world/map.ts';
import type { Person } from '../../world/people.ts';
import { seedOf, type Secret, type WorldProfile } from '../../world/profile.ts';

export type P2 = { x: number; y: number };
export interface Place {
  id: Secret;
  /** Finishes the ground, before anybody is standing on it, and says who lives there. The same for everybody. */
  build: (m: GameMap, p: WorldProfile) => Person[];
  /** What depends on you, put down as you arrive. */
  lay: () => void;
  tick?: (dt: number) => void;
  room?: (b: Building, m: GameMap) => void;
  /** What there is to be getting on with, while you are here. */
  task?: () => Omit<Task, 'id' | 'note' | 'ready' | 'seed'> | undefined;
  /** The journal, the first time, and whoever came with you. */
  log: string; aside: Record<string, string>;
  /** What the ones with names of their own say as you go by. */
  bark?: (id: string) => string[] | undefined;
  end?: () => void;
}
export const flag = (k: string): number => Number(G.d?.flags[k] ?? 0);
export const setFlag = (k: string, v: number | string = 1): void => { if (G.d) G.d.flags[k] = v; };
/** The same, from anywhere. */
export const past = (s: S.Save, id: Secret, k: string): number => Number(s.worlds[seedOf(id)]?.flags[k] ?? 0);
/** Seen through to the end, which is what the museum wants to know. */
export function finished(): void { if (flag('sdone')) return; setFlag('sdone'); setFlag('sday', S.day(G.save)); G.save.helped++; G.fame(6); G.sfx('level'); G.persist(); }

// ---- ground ------------------------------------------------------------------------------------------------------
/** Nothing here bites, and nothing here runs away. */
export function still(m: GameMap): void { m.groups.length = 0; m.passive.length = 0; }
/** Clears an oval of whatever grew there. Props keep their places in the list, because saves point at them. */
export function mow(m: GameMap, x: number, y: number, rx: number, ry: number): void { for (const q of m.props) { const tall = q.sprite.startsWith('tr_') ? 60 : 0; if (q.kind !== 'building' && ((q.x - x) / rx) ** 2 + ((q.y - tall - y) / ry) ** 2 < 1) q.gone = true; } }
export function flat(m: GameMap, x: number, y: number, rx: number, ry: number, v = T_GROUND): void { for (let j = Math.floor((y - ry) / TILE); j <= (y + ry) / TILE; j++) for (let i = Math.floor((x - rx) / TILE); i <= (x + rx) / TILE; i++) m.setC(i, j, v); }
/** A straight road, which is more than the generator will ever do for you. */
export const road = (m: GameMap, x0: number, y0: number, x1: number, y1: number, wide = 1): void => flat(m, (x0 + x1) / 2, (y0 + y1) / 2, Math.abs(x1 - x0) / 2 + wide * TILE * 0.5, Math.abs(y1 - y0) / 2 + wide * TILE * 0.5, T_PATH);
export function house(m: GameMap, sprite: string, x: number, y: number, role: string, interior: string, o: { w?: number; hue?: number } = {}): Building {
  const i = m.buildings.length, w = o.w ?? 176, p = m.add({ sprite, x, y, bw: w, bh: 74, kind: 'building', building: i, tag: 'house' + i, light: { r: 110, c: '#ffbd66', dy: -34 }, ...(o.hue ? { hue: o.hue } : {}) });
  const b: Building = { i, sprite, x, y, w, doorX: x, doorY: y + 14, role, interior, prop: p.id }; m.buildings.push(b); return b;
}
export const deco = (m: GameMap, sprite: string, x: number, y: number, o: Partial<Prop> = {}): Prop => m.add({ sprite, x, y, bw: 0, bh: 0, kind: 'deco', ...o });

// ---- company -----------------------------------------------------------------------------------------------------
/** A dog who lives here. They are nobody's pet, and nobody can hurt them. */
export function hound(sprite: string, at: P2, o: Partial<Actor> = {}): Actor { return stranger(sprite, at, { human: false, r: 8, ...o }); }
export const pick1 = <T,>(l: readonly T[], k: number): T => l[((k % l.length) + l.length) % l.length]!;
/** Ordinary people, for a place that isn't. They've got their own lives, and nothing they'd ask a stranger to do that isn't here. */
export function crowd(p: WorldProfile, m: GameMap): Person[] {
  return townsfolk({ ...p, authored: undefined }, m).map((q) => ({ ...q, canJoin: false, dispute: undefined, quest: q.quest && ['fetch', 'deliver'].includes(q.quest.kind) ? q.quest : undefined }));
}

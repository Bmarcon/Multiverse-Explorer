// Small tools that scenes are written with.
import { audio } from '../engine/audio.ts';
import { input, type Btn } from '../engine/input.ts';
import { keyName } from '../engine/keys.ts';
import { padName } from '../engine/pads.ts';
import type { GameMap, Prop } from '../world/map.ts';
import type { Person } from '../world/people.ts';
import { Actor } from '../game/actor.ts';
import { fill, walkTo } from '../game/folk.ts';
import { G, type Choice } from '../game/game.ts';
import * as S from '../game/state.ts';
import { EV, type EvidenceKey } from '../content/evidence.ts';
import { NAMES, PITCH } from '../content/voices.ts';
import type { Species } from '../world/profile.ts';
export { wait } from '../game/places.ts';
export { walkTo };

export const st = (): S.Save['story'] => G.save.story;
export const num = (k: string): number => Number(st()[k] ?? 0);
export const W = (seed: number) => S.delta(G.save, seed);
export const M = (seed: number, id: string) => S.mem(W(seed), id);
export const rel = (seed: number, id: string, n: number) => S.addRel(M(seed, id), n);

type Mood = 'sad' | 'angry' | 'smile' | 'shock';
export const hero = (t: string, mood?: Mood) => G.ui.say({ name: G.save.name, portrait: G.save.look + (mood ? '_' + mood : ''), pitch: 1.05 }, fill(t));
export const tell = (t: string) => G.ui.say(null, fill(t));
export type Say = (t: string, emote?: number) => Promise<void>;
export const as = (name: string, portrait: string, pitch = 1, actor?: Actor): Say => (t, emote) => G.ui.say({ name, portrait, pitch, actor }, fill(t), { emote });
export const by = (a: Actor): Say => as(a.person?.name ?? '???', a.person?.portrait ?? a.sprite, a.person?.pitch ?? 1, a);

export interface Opt extends Choice { run?: () => Promise<unknown> | void }
/** Offers a choice, runs it, returns its index. */
export async function pick(opts: (Opt | false | undefined | null | '')[], prompt?: string): Promise<number> {
  const l = opts.filter((o): o is Opt => !!o), i = await G.ui.choose(l, prompt);
  await l[i]?.run?.();
  return opts.indexOf(l[i]);
}
/** Runs a scene with the world listening but the player's hands still. */
export async function scene<T>(f: () => Promise<T>): Promise<T> {
  G.busy++;
  try { return await f(); } finally { G.ui.endTalk(); G.busy--; G.cam.focus = null; }
}
export function extra(sprite: string, x: number, y: number, face?: { x: number; y: number }): Actor {
  const a = new Actor('folk', sprite, x, y);
  a.mode = 'script'; a.maxHp = a.hp = 100;
  if (face) a.face(face.x, face.y);
  G.actors.push(a);
  return a;
}
export const stroll = (x: number, y: number, speed = 90): Promise<void> => walkTo(G.player, x, y, speed);
export const look = (at: { x: number; y: number } | null) => { G.cam.focus = at; };
export const music = (n: string) => audio.play(n);
export const pay = (n: number) => { G.save.credits -= n; G.sfx('coin'); };
export const cash = (n: number) => (G.save.credits < n ? 'Short of credits' : undefined);

export function digit(i: number): void {
  if (G.save.digits[i] !== null) return;
  S.learnDigit(G.save, i);
  G.sfx('level');
  G.ui.banner(`${['First', 'Second', 'Third', 'Fourth', 'Fifth'][i]} digit · ${G.save.digits[i]}`, `${S.knownDigits(G.save)} of 5 found`);
  S.log(G.save, `His address, digit ${['one', 'two', 'three', 'four', 'five'][i]} of five — ${G.save.digits[i]}.`);
}
export { EV };
export const evidence = (k: EvidenceKey) => { if (!G.save.evidence.includes(EV[k])) { G.save.evidence.push(EV[k]); G.toast('Evidence filed', 31); } };
export const has = (k: EvidenceKey) => G.save.evidence.includes(EV[k]);
export const log = (t: string) => S.log(G.save, t);

// ---- the answering machine --------------------------------------------------------------------
export function message(id: string): void { const s = st(), l = String(s.inbox ?? '').split(',').filter(Boolean); if (l.includes(id) || String(s.heard ?? '').split(',').includes(id)) return; l.push(id); s.inbox = l.join(','); s.message = 1; }

/** Calls that are put together from their number, for whoever knows how. */
export const calls: ((id: string) => { from: string; p: string; pitch: number; t: string[] } | undefined)[] = [];
/** Told which call has just been listened to. */
export const onCall: ((id: string) => void)[] = [];
/** Adds a call to the saved ones without it ever ringing: it was heard as it happened. */
export function heardLive(id: string): void { const s = st(), l = String(s.heard ?? '').split(',').filter(Boolean); if (!l.includes(id)) s.heard = [...l, id].join(','); }
/** Somebody who has not died, whether or not you have met them. Reads the save without adding to it. */
export const lives = (seed: number, id: string): boolean => !G.save.worlds[seed]?.people[id]?.dead;

// ---- hints, in the language of whatever is in the player's hands ----------------------------------
const GLASS: Partial<Record<Btn, string>> = { light: 'the red button', heavy: 'Heavy', dodge: 'Roll', shield: 'Field', interact: 'the amber button', item: 'Item', swap: 'the swap button', recall: 'the portal button', rift: 'Rift', menu: 'the menu button', special: 'Special' }, STICK: Partial<Record<Btn, string>> = { recall: 'the left stick', menu: 'the right stick' };
export const key = (b: Btn): string => (input.source === 'keyboard' ? keyName(b) + (b === 'light' ? ' or left click' : b === 'heavy' ? ' or right click' : '') : input.source === 'pad' ? STICK[b] ?? padName(b, input.make) : GLASS[b] ?? '');
export function hint(id: string, t: string, icon = 48): void { if (!G.set.hints || st()['h_' + id]) return; st()['h_' + id] = 1; G.toast(t, icon); }

// ---- casting ------------------------------------------------------------------------------------------
const SPECIES: Record<string, Species> = { oom: 'myconid', myco2: 'myconid', myco3: 'myconid', thessaly: 'mothkin', moth2: 'mothkin', saurian1: 'saurian', saurian2: 'saurian', robot: 'automaton', auto1: 'automaton', auto2: 'automaton', goblin: 'verdan', goblin2: 'verdan', corvid1: 'corvid', corvid2: 'corvid', oculi1: 'oculi', oculi2: 'oculi', tide1: 'tidefolk', tide2: 'tidefolk', lithic1: 'lithic', lithic2: 'lithic', imp: 'blip', imp2: 'blip' };
export function cast(id: string, name: string, sprite: string, job: string, traits: Person['traits'], danger: number, at: { x: number; y: number }, home: number, o: Partial<Person> = {}): Person {
  const sp = SPECIES[sprite] ?? 'human';
  return { id, name, species: sp, sprite, portrait: sprite, job, traits, danger, home, x: at.x, y: at.y, ties: [], likes: ['tea'], pitch: PITCH[sp] ?? 1, tip: { kind: 'lore', text: '', need: 0, price: 0 }, trades: false, canJoin: false, ...o };
}
void NAMES;
export const near = (m: GameMap, x: number, y: number) => m.nearestFree(x, y, 9);
export const door = (m: GameMap, i: number, dx = 0, dy = 34) => { const b = m.buildings[i]; return b ? near(m, b.doorX + dx, b.doorY + dy) : near(m, m.centre.x + dx, m.centre.y + dy); };

// ---- finding things for the compass -----------------------------------------------------------------
export type Spot = { x: number; y: number } | undefined;
export function whereIs(id: string): Spot {
  const a = G.person(id);
  if (a && !a.hidden) return a;
  if (G.map.kind === 'interior') return exit();
  const p = G.people.find((q) => q.id === id), b = p && G.map.buildings[p.home];
  return b ? { x: b.doorX, y: b.doorY } : undefined;
}
export const exit = (): Spot => G.map.byTag.get('exit');
export const prop = (tag: string): Spot => { const q = G.map.byTag.get(tag); return q && !q.gone ? q : G.map.kind === 'interior' ? exit() : undefined; };
export const room = (role: string): Spot => { if (G.kind === 'interior') return G.inside?.building.role === role ? undefined : exit(); const b = G.map.buildings.find((q) => q.role === role); return b && { x: b.doorX, y: b.doorY }; };
export const place = (m: GameMap, sprite: string, x: number, y: number, o: Partial<Prop>): Prop => m.add({ sprite, x, y, bw: 0, bh: 0, kind: 'use', ...o });
export const doneQuest = (id: string) => G.save.quests.some((q) => q.id === id && q.state === 'done');

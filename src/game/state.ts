// Saved state and the rules that change it. No drawing, no DOM: everything here runs in tests.
import { EV } from '../content/evidence.ts';
import { ITEMS, type Cost, type Recipe } from '../content/items.ts';
import { ENEMIES } from '../content/enemies.ts';
import { UPGRADE, WEAPONS, mkCost, MAX_MK } from '../content/weapons.ts';
import { FIND, FIT_COST, MAX_SLOTS, slotsAt } from '../content/finds.ts';
import { COAT, HAIR, chosen } from '../content/wardrobe.ts';
import { DISH, MEAL_HOURS, type Meal } from '../content/kitchen.ts';
import { isTool } from '../content/tools.ts';
import { mendSurveys, type Surveys } from './surveybook.ts';
import type { Tier } from '../content/voices.ts';
import type { QuestKind } from '../world/people.ts';
import type { Keys } from '../engine/keys.ts';
import { Rng, hash32 } from '../engine/rng.ts';
import { RARES, rareOf, type Rare } from '../world/profile.ts';
import { IDEA_LIST, type Idea } from '../world/ideas.ts';
import { DEED_MAX, isDeed, type Deed } from './deeds.ts';

export interface Slot { id: string; n: number }
export interface WeaponInst { id: string; mk: number; /** Finds bolted to it, in the order they went on. */ mods?: string[] }
export interface PersonMem {
  rel: number; fear: number; met?: boolean; talkDay?: number; giftDay?: number; saw?: number; silenced?: boolean; grudge?: boolean; locked?: boolean;
  dead?: boolean; away?: boolean; tip?: boolean; sided?: 'with' | 'against' | 'both'; quest?: 'active' | 'ready' | 'done' | 'failed'; asked?: boolean; stole?: boolean; truth?: boolean; moved?: string; card?: string; anchor?: boolean;
  co?: Pick<Companion, 'trips' | 'lastTrip' | 'favour' | 'gift' | 'told' | 'named'> & { mark?: string };   // travelling together, kept while they are elsewhere
}
/** An idea that’s got somewhere. `from` is the town it came from, when it came down the wire by itself. */
export interface Heard { k: Idea; d: number; from?: number }
/** Something somebody’s cousin saw. `got` is which digits you’ve been told, and `told` is who’s told you and on what day. */
export interface Rumour { n: number; k: Rare; d: number; got: number[]; told: [seed: number, day: number][] }
export interface WorldDelta {
  seed: number; visits: number; firstDay: number; lastDay: number;
  gone: Record<number, number>;            // prop id -> day it returns, -1 for never
  opened: Record<string, number>;
  cleared: Record<number, number>;         // enemy group -> day it returns, -1 for never
  people: Record<string, PersonMem>;
  disputes: Record<string, 'a' | 'b' | 'third'>;
  clues: Record<string, 1>;
  flags: Record<string, number | string | boolean>;
  seen: string;                            // explored cells, one hex digit per four
  found: string[];
  deeds?: Deed[];                          // what you did here, and when. Missing only in saves from before anybody was counting
  noted?: string[];                        // changes already in the journal
  told?: string;                           // the last change somebody sent word of
  ideas?: Heard[];                         // what somebody’s told them about, and when it got there. Never more than two
  left?: [x: number, y: number];           // where you were standing when you went. Used once, by the next door you open here
  name?: string; note?: string; fav?: 1;   // yours: what you call it, what you wrote about it, whether you starred it
}
export const SHOW_MAX = 9, LOTS_MAX = 24, HUNTS_MAX = 16, MUSEUM_MAX = 60, NOTED_MAX = 40, NAME_MAX = 24, NOTE_MAX = 240;
export interface Quest {
  id: string; seed: number; who: string; whoName: string; kind: QuestKind | 'bounty'; title: string; text: string; goal: string;
  item?: string; enemy?: string; need: number; have: number; poi?: string; to?: string; toName?: string; toSeed?: number; suspects?: string[]; culprit?: string; clues?: number;
  /** Whose way of asking it is, what turns out to be the matter with it, and whether that’s happened yet. */
  voice?: string; twist?: string; turned?: number;
  state: 'active' | 'ready' | 'done' | 'failed'; reward: { credits: number; items: Slot[]; rel: number; fame: number };
}
export interface Companion { seed: number; id: string; name: string; sprite: string; portrait: string; danger: number; species: string; traits: string[]; job: string; mood: number; trips?: number; lastTrip?: number; favour?: number; gift?: string; told?: 'a' | 'b'; named?: boolean; story?: string; pitch: number; hue?: number }
export interface Settings { music: number; sfx: number; shake: number; textSpeed: number; difficulty: 'story' | 'normal' | 'hard'; buttons: number; left: boolean; haptics: boolean; hints: boolean; calm: boolean; mini: boolean; /** Breaks into a run by itself on a long walk. */ run: boolean; /** Draws fewer frames, to save the battery. */ lean: boolean; /** Any keys that have been moved. */ keys: Keys; /** How big the writing is, where 1 is the size the screen asks for. */ text: number }
export interface Save {
  v: 1; slot: number; name: string; look: 'hero' | 'herof'; /** Colours from src/content/wardrobe.ts. Missing means as drawn. */ hair?: string; coat?: string; born: number; playtime: number; clock: number;
  hp: number; energy: number; credits: number; fame: number;
  bag: (Slot | null)[]; locker: Slot[]; weapons: WeaponInst[]; hands: (string | null)[]; hand: number; quick: string | null;
  up: Record<string, true>;
  where: { kind: 'garage' | 'citadel' | 'world'; seed: number };
  worlds: Record<number, WorldDelta>;
  dialled: number[]; marks: Record<number, string>;
  quests: Quest[];
  crew: Companion[]; active: string | null; dog: boolean;
  act: number; story: Record<string, number | string | boolean>; zero: number; digits: (number | null)[]; evidence: string[];
  heat: number; kills: number; helped: number; journal: { day: number; text: string }[];
  bounty?: { day: number; list: Quest[] };
  keys: Slot[]; relics: string[]; worn: string[];
  codex: { kills: Record<string, number>; bosses: Record<string, number>; fish: Record<string, number>; laws: string[]; biomes: string[]; peoples: string[]; sights: string[]; paid: string[]; rare: string[]; origins: string[]; read: string[]; secret?: string[] };
  deep: number; lit: number[];
  /** What stands in the display cabinet, as kind.id. */
  show?: string[];
  /** What your companions have already said, and the day they said it. */
  said?: Record<string, number>;
  /** The job you are following in place of the story. */
  track?: string;
  /** Mysteries: how far each has gone and what has been seen of it. Missing means nothing has begun. */
  myst?: Record<string, MystRec>;
  /** Rare numbers this save already knew before there were rare worlds. They stay as they were. */
  plain?: number[];
  /** What restored worlds have been up to, one story each, by number. */
  lives?: Record<string, LifeRec>;
  /** Towns joined by a line: the two numbers, lower first, and the day. */
  links?: Link[];
  /** Named targets: how each case is going, and how it went. */
  hunts?: Record<string, MystRec>;
  /** Who went home with each lot from the sales: `me`, or one of the others. */
  lots?: Record<string, { w: string; p: number; d: number }>;
  /** Cards Pell has written, in the order he wrote them. */
  museum?: string[];
  /** What the survey desk has asked for, and what came of it. */
  survey?: Surveys;
  /** The last thing you ate that did anything, and the minute it wears off. */
  meal?: { id: Meal; until: number };
  /** The beds in the yard: what is in each, and the day it went in. */
  beds?: ({ id: string; day: number } | null)[];
  /** Numbers somebody sent you a card from, so that each is only opened once. */
  cards?: string[];
  /** Worlds kept to hand for the Door Wedge, newest last. */
  ready?: number[];
  /** The route you’re on. Only there while you’re walking it. */
  route?: Walk;
  /** The rack of cards: how many you’ve walked, which cards have been dealt, and how few hops today’s has taken you. */
  routes?: { done: number; dealt: number[]; day?: string; best?: number };
  /** Whatever’s folded up in the gun. */
  pocket?: Kept[];
  rumour?: Rumour;
  /** Stacks this version has no name for. Kept, never shown. */
  unknown?: Slot[];
}
/** Something folded up small enough to carry. `from` is the number it came out of, or less than nothing if nobody knows. `out` is while it’s been let out and hasn’t come back. */
export interface Kept { id: string; from: number; lvl: number; hp: number; day: number; /** How many it’s seen off for you. */ won?: number; /** Folded up on the way somewhere, so it’s part of what you stand to lose. */ way?: 1; out?: 1 }
export const POCKETS = 2;
/** `on` is every world in the order you came to it, the first one included, and `from` is where you first came to each of them from. `had` and `cr` are what was in your bag and your pocket when you set off. */
export interface Walk { a: number; b: number; par: number; /** Whose place on the rack the card came from. */ at: number; day?: string; on: number[]; from: Record<number, number>; ch: number; got: Record<number, number>; had: Record<string, number>; cr: number; found: Record<string, number>; pack: number[]; stair?: number }
const ON_MAX = 400;
/** A route that doesn’t add up is let go of, and nothing you’ve found on it is lost. */
function mendWalk(x: unknown, s: Save): Walk | undefined {
  if (!isObj(x) || s.where.kind !== 'world') return undefined; const five = (n: unknown): n is number => Number.isInteger(n) && (n as number) >= 10000 && (n as number) <= 99999, tally = (q: unknown) => Object.fromEntries(Object.entries(isObj(q) ? q : {}).filter(([, v]) => typeof v === 'number' && Number.isFinite(v))) as Record<string, number>;
  const on = (Array.isArray(x.on) ? x.on : []).filter(five).slice(-ON_MAX); if (!five(x.a) || !five(x.b) || on[on.length - 1] !== s.where.seed) return undefined;
  return { a: x.a, b: x.b, par: num(x.par, 5, 1, 20), at: num(x.at, 3, 0, 3), ...(typeof x.day === 'string' ? { day: x.day.slice(0, 10) } : {}), on, from: tally(x.from), ch: num(x.ch, 0, 0, 99), got: tally(x.got), had: tally(x.had), cr: num(x.cr, s.credits, 0), found: tally(x.found), pack: (Array.isArray(x.pack) ? x.pack : []).filter((n): n is number => Number.isInteger(n)).slice(0, READY_MAX), ...(Number.isInteger(x.stair) ? { stair: x.stair as number } : {}) };
}
/** `at`: 0 is waiting to be heard about, 99 is over. `d` holds who and what it is about. */
export interface LifeRec { id: string; at: number; day: number; end?: string; d: Record<string, number | string> }
export type Link = [a: number, b: number, day: number];
export const LIVES_MAX = 60, LINKS_MAX = 80;
/** `at` counts stages; 0 is a hook that is out there and has not been found. `day` is when it last moved. */
/** `d` is what the case cannot do without. `been` is only where you have already looked, newest last, and is the part that may be cut short. */
export interface MystRec { at: number; day: number; seed?: number; found: string[]; done?: string; been?: number[]; d: Record<string, number | string> }
export const MYST_MAX = 12, FOUND_MAX = 40, FACT_MAX = 24, BEEN_MAX = 24;
const CODEX = (): Save['codex'] => ({ kills: {}, bosses: {}, fish: {}, laws: [], biomes: [], peoples: [], sights: [], paid: [], rare: [], origins: [], read: [], secret: [] });
/** Worn by you, or lent by the friend who is walking beside you. */
export const wears = (s: Save, id: string) => s.worn.includes(id) || (!!s.active && s.crew.some((c) => c.gift === id && `${c.seed}:${c.id}` === s.active));
/** Adds to a codex list once. True when it is new. */
export function note(s: Save, list: 'laws' | 'biomes' | 'peoples' | 'sights' | 'rare' | 'origins' | 'read' | 'secret', id: string): boolean { const l = (s.codex[list] ??= []); if (l.includes(id)) return false; l.push(id); return true; }
export const BAG = 10, CASE = 32, BEDS_MAX = 6, CARDS_MAX = 60, READY_MAX = 3;
export const DAY = 1440, SAID_MAX = 300;

const slots = (n: number): (Slot | null)[] => Array.from({ length: n }, () => null);

export function newSave(slot: number, name: string, look: Save['look'], born: number): Save {
  // His home seed is different in every save, five digits, never starting with zero.
  const r = new Rng(hash32(born, 0x5ee0));
  const digits = [r.int(1, 9), r.int(0, 9), r.int(0, 9), r.int(0, 9), r.int(0, 9)];
  const zero = Number(digits.join(''));
  return {
    v: 1, slot, name, look, born, playtime: 0, clock: 19 * 60, hp: 100, energy: 100, credits: 0, fame: 0,
    bag: slots(BAG), locker: [], weapons: [], hands: [null, null, null], hand: 0, quick: null, up: {},
    where: { kind: 'garage', seed: -1 }, worlds: {}, dialled: [], marks: {}, quests: [], crew: [], active: null, dog: false,
    act: 0, story: { v15: 1, v16: 1, kinds: RARES.length }, zero, digits: [null, null, null, null, null], evidence: [], heat: 0, kills: 0, helped: 0, journal: [], keys: [], relics: [], worn: [], codex: CODEX(), deep: 0, lit: [], plain: [],
  };
}
/** Only what isn’t the usual is written down. */
export function tint(s: Save, hair: unknown, coat: unknown): void { const a = chosen(HAIR, hair), b = chosen(COAT, coat); if (a) s.hair = a; else delete s.hair; if (b) s.coat = b; else delete s.coat; }
export const zeroDigit = (s: Save, i: number) => Number(String(s.zero)[i]);
export function learnDigit(s: Save, i: number): void { s.digits[i] = zeroDigit(s, i); }
export const knownDigits = (s: Save) => s.digits.filter((d) => d !== null).length;

// ---- inventory -----------------------------------------------------------
/** Letters, keys and the collar live in a coat pocket, not in the ten slots. */
export const count = (s: Save, id: string) => (ITEMS[id]?.kind === 'key' ? s.keys : s.bag).reduce((n, x) => n + (x?.id === id ? x.n : 0), 0);
export const countAll = (s: Save, id: string) => count(s, id) + s.locker.reduce((n, x) => n + (x.id === id ? x.n : 0), 0);
/** Returns how many did not fit. */
export function give(s: Save, id: string, n: number): number {
  if (ITEMS[id]!.kind === 'key') { const k = s.keys.find((x) => x.id === id); if (k) k.n += n; else s.keys.push({ id, n }); return 0; }
  const max = ITEMS[id]!.stack, was = n;
  for (const x of s.bag) if (x && x.id === id && x.n < max) { const k = Math.min(max - x.n, n); x.n += k; n -= k; if (!n) break; }
  for (let i = 0; i < s.bag.length && n > 0; i++) if (!s.bag[i]) { const k = Math.min(max, n); s.bag[i] = { id, n: k }; n -= k; }
  if (ITEMS[id]!.kind === 'use' && !s.quick && n < was) s.quick = id;
  return n;
}
export const lockerSize = (s: Save) => (s.up.locker ? 48 : 24);
export function stash(s: Save, id: string, n: number): number {
  const max = ITEMS[id]!.stack * 4;
  for (const x of s.locker) if (x.id === id && x.n < max) { const k = Math.min(max - x.n, n); x.n += k; n -= k; if (!n) return 0; }
  while (n > 0 && s.locker.length < lockerSize(s)) { const k = Math.min(max, n); s.locker.push({ id, n: k }); n -= k; }
  return n;
}
function pull(list: (Slot | null)[], id: string, n: number): number {
  for (let i = list.length - 1; i >= 0 && n > 0; i--) { const x = list[i]; if (x && x.id === id) { const k = Math.min(x.n, n); x.n -= k; n -= k; if (!x.n) list[i] = null; } }
  return n;
}
export function take(s: Save, id: string, n: number, locker = false): boolean {
  if ((locker ? countAll(s, id) : count(s, id)) < n) return false;
  if (ITEMS[id]!.kind === 'key') { const l: (Slot | null)[] = s.keys; pull(l, id, n); s.keys = l.filter((x): x is Slot => !!x); return true; }
  n = pull(s.bag, id, n);
  if (n && locker) { const l: (Slot | null)[] = s.locker; pull(l, id, n); s.locker = l.filter((x): x is Slot => !!x); }
  fixQuick(s);
  return true;
}
/** The quick slot follows the bag. Call it after anything leaves. */
export function fixQuick(s: Save): void { if (isTool(s.quick) && s.up[s.quick]) return; if (!s.quick || !count(s, s.quick)) s.quick = s.bag.find((x) => x && ITEMS[x.id]!.kind === 'use')?.id ?? null; }
export const canPay = (s: Save, c: Cost, locker = true) => Object.entries(c).every(([id, n]) => (locker ? countAll(s, id) : count(s, id)) >= n);
export function pay(s: Save, c: Cost, locker = true): boolean {
  if (!canPay(s, c, locker)) return false;
  for (const [id, n] of Object.entries(c)) take(s, id, n, locker);
  return true;
}

/** Makes a recipe so many times, or does nothing at all. Says where the results went. */
export function craft(s: Save, r: Recipe, times: number): { bag: number; shelves: number } | { err: string } {
  const t = { ...s, bag: s.bag.map((x) => x && { ...x }), locker: s.locker.map((x) => ({ ...x })), keys: s.keys.map((x) => ({ ...x })) };
  let bag = 0, shelves = 0;
  for (let i = 0; i < times; i++) {
    if (!pay(t, r.cost)) return { err: 'Parts missing' };
    const over = give(t, r.out, r.n); if (stash(t, r.out, over)) return { err: 'Make room first' };
    bag += r.n - over; shelves += over;
  }
  s.bag = t.bag; s.locker = t.locker; s.keys = t.keys; s.quick = t.quick;
  return { bag, shelves };
}

// ---- weapons and upgrades --------------------------------------------------
export const benchTier = (s: Save) => (s.up.bench3 ? 3 : s.up.bench2 ? 2 : s.up.bench1 ? 1 : 0);
export function addWeapon(s: Save, id: string, mk = 1): boolean {
  if (s.weapons.some((w) => w.id === id) || s.weapons.length >= CASE) return false;
  s.weapons.push({ id, mk });
  const i = s.hands.indexOf(null);
  if (i >= 0) s.hands[i] = id;
  return true;
}
export const weaponOf = (s: Save): WeaponInst | null => s.weapons.find((w) => w.id === s.hands[s.hand]) ?? null;
export function craftWeapon(s: Save, id: string): string | null {
  const w = WEAPONS[id]!;
  if (s.weapons.some((x) => x.id === id)) return 'Already in the case';
  if (w.legend) return 'Nobody can make another';
  if (benchTier(s) < w.bench) return 'Upgrade your bench first';
  if (!canPay(s, w.cost)) return 'Parts missing';
  pay(s, w.cost);
  addWeapon(s, id);
  return null;
}
export function upgradeWeapon(s: Save, id: string): string | null {
  const w = s.weapons.find((x) => x.id === id);
  if (!w) return 'Weapon missing';
  if (w.mk >= MAX_MK) return 'Maximum mark reached';
  if (w.mk >= 2 + benchTier(s)) return 'Upgrade your bench first';
  const c = mkCost(id, w.mk);
  if (!canPay(s, c)) return 'Parts missing';
  pay(s, c);
  w.mk++;
  return null;
}
export function buyUpgrade(s: Save, id: string): string | null {
  const u = UPGRADE[id]!;
  if (s.up[id]) return 'Already installed';
  if (u.needs && !s.up[u.needs]) return `Install ${UPGRADE[u.needs]!.name} first`;
  if (u.story && !s.story[u.story]) return 'Design not yet learned';
  if (benchTier(s) < u.bench) return 'Upgrade your bench first';
  if (s.credits < u.credits) return 'Short of Rift Credits';
  if (!canPay(s, u.cost)) return 'Parts missing';
  pay(s, u.cost);
  s.credits -= u.credits;
  s.up[id] = true;
  return null;
}
/** How many you can have folded up at once. */
export const pockets = (s: Save): number => (s.up.pocket2 ? POCKETS : s.up.pocket ? 1 : 0);
export const scanLevel = (s: Save) => (s.up.scan5 ? 5 : s.up.scan4 ? 4 : s.up.scan3 ? 3 : s.up.scan2 ? 2 : s.up.scan1 ? 1 : 0);
export const maxHp = (s: Save) => 100 + (s.up.suit1 ? 25 : 0) + (s.up.suit2 ? 35 : 0) + (s.up.suit3 ? 45 : 0) + (renown(s) - 1) * 5 + (wears(s, 'globe') ? 30 : 0);
export const maxEnergy = (s: Save) => 100 + (s.up.cap1 ? 30 : 0) + (s.up.cap2 ? 40 : 0) + (wears(s, 'fuse') ? 25 : 0);
/** What the Exchange has been told it needs, so far. Kept with the story because it is one. */
export const exStage = (s: Save): number => Number(s.story.ex ?? 0);
export const armour = (s: Save) => 1 - (s.up.suit2 ? 0.1 : 0) - (s.up.suit3 ? 0.12 : 0);

/** Damage over time grows gently with danger. */
export const dmgSelf = (danger: number) => 0.8 + danger * 0.08;

// ---- finds, fitted -----------------------------------------------------------
export const slotsOf = (s: Save, w: WeaponInst): number => Math.min(MAX_SLOTS, slotsAt(w.mk, !!s.story.exlong));
/** What is fitted to whatever is in your hand. */
export const fitted = (s: Save, id: string): boolean => !!weaponOf(s)?.mods?.includes(id);
export function fit(s: Save, weapon: string, id: string): string | null {
  const w = s.weapons.find((x) => x.id === weapon); if (!w || !FIND[id]) return 'Nothing to fit';
  if (w.mods?.includes(id)) return 'Already on there';
  if ((w.mods?.length ?? 0) >= slotsOf(s, w)) return 'No room on it';
  if (count(s, id) < 1) return 'You haven’t got one spare';
  if (!pay(s, FIT_COST)) return 'Parts missing';
  take(s, id, 1); (w.mods ??= []).push(id); return null;
}
export function unfit(s: Save, weapon: string, id: string): string | null {
  const w = s.weapons.find((x) => x.id === weapon), i = w?.mods?.indexOf(id) ?? -1; if (!w || i < 0) return 'Not on there';
  w.mods!.splice(i, 1); if (!w.mods!.length) delete w.mods; give(s, id, 1); return null;
}
/** One meal at a time. The last one you had is the one that counts. */
export const ate = (s: Save, id: Meal): boolean => s.meal?.id === id && s.meal.until > s.clock;
export function eat(s: Save, id: Meal): void { s.meal = { id, until: s.clock + MEAL_HOURS * 60 }; retune(s); }

// ---- renown ----------------------------------------------------------------
export const FAME_AT = [0, 25, 70, 140, 240, 370, 530, 720, 940, 1200];
export function renown(s: Save): number { let l = 1; for (let i = 1; i < 10; i++) if (s.fame >= FAME_AT[i]!) l = i + 1; return l; }
export const RENOWN_NAME = ['Unknown', 'A Whisper', 'Recognised', 'Familiar', 'Talk of the Town', 'Respected', 'Notorious', 'A Household Name', 'A Warning', 'A Legend'];

// ---- worlds and people --------------------------------------------------------
export const day = (s: Save) => Math.floor(s.clock / DAY);
/** Numbered worlds you have set foot in. The Citadel and places you have only heard of are kept in the same list. */
export const visited = (s: Save): number => Object.values(s.worlds).filter((w) => w.seed >= 0 && w.visits > 0).length;
export function delta(s: Save, seed: number): WorldDelta {
  return (s.worlds[seed] ??= { seed, visits: 0, firstDay: day(s), lastDay: day(s), gone: {}, opened: {}, cleared: {}, people: {}, disputes: {}, clues: {}, flags: {}, seen: '', found: [], deeds: [] });
}
export const mem = (d: WorldDelta, id: string): PersonMem => (d.people[id] ??= { rel: 0, fear: 0 });
export function tier(m: PersonMem): Tier {
  if (m.grudge && m.rel < 20) return 'hostile';
  return m.rel <= -50 ? 'hostile' : m.rel <= -15 ? 'cold' : m.rel < 15 ? 'wary' : m.rel < 40 ? 'friendly' : m.rel < 70 ? 'trusted' : 'bound';
}
export const TIER_LABEL: Record<Tier, string> = { hostile: 'Hostile', cold: 'Cold', wary: 'Wary', friendly: 'Friendly', trusted: 'Trusted', bound: 'Bound' };
/** What the relics you wear do to every deal and every kindness. */
export const tune = { rel: 1, price: 1 };
export function retune(s: Save): void { const c = wears(s, 'coin'); tune.rel = (c ? 1.25 : 1) * (ate(s, 'dine_pancake') ? 1.25 : 1); tune.price = c ? 0.88 : 1; }
export function addRel(m: PersonMem, n: number): void {
  if (n > 0) n = Math.round(n * tune.rel);
  // A grudge halves kindness until it is repaired.
  m.rel = Math.max(-100, Math.min(100, m.rel + (n > 0 && m.grudge ? Math.ceil(n / 2) : n)));
  if (m.grudge && m.rel >= 25) m.grudge = false;
}
/** Fear works only if your name has reached them. */
export const canFrighten = (s: Save, danger: number) => renown(s) + (wears(s, 'mask') ? 1 : 0) >= danger;
export const priceFactor = (m: PersonMem) => ({ hostile: 2, cold: 1.5, wary: 1.2, friendly: 1, trusted: 0.88, bound: 0.75 })[tier(m)] * tune.price;
/** People who like you, or owe you, anywhere. The best ending counts these. */
export function friends(s: Save, min = 40): number { let n = 0; for (const w of Object.values(s.worlds)) for (const m of Object.values(w.people)) if (!m.dead && m.rel >= min) n++; return n; }
export function friendWorlds(s: Save, min = 40): number { return Object.values(s.worlds).filter((w) => Object.values(w.people).some((m) => !m.dead && m.rel >= min)).length; }

export interface Origin { seed: number; id: string }
/** Settled friends and visitors go by another id at the Citadel. This is who they are at home, where they are remembered. */
export function origin(s: Save, seed: number, id: string): Origin {
  const q = seed === -2 ? /^(?:m(-?\d+)_(.+)|guest(\d+))$/.exec(id) : null; if (!q) return { seed, id };
  if (q[1] !== undefined) return { seed: Number(q[1]), id: q[2]! };
  try { const g = JSON.parse(String(s.story['guest:' + q[3]])) as { id?: unknown }; if (typeof g.id === 'string') return { seed: Number(q[3]), id: g.id }; } catch { /* nobody we know */ }
  return { seed, id };
}
export const crewAt = (s: Save, o: Origin): Companion | undefined => s.crew.find((c) => c.seed === o.seed && c.id === o.id);
/** Settled friends and visitors are remembered at the Citadel under a second id. This is the world they come from. */
const homeOf = (seed: number, id: string): number => { const q = seed === -2 ? /^(?:m(-?\d+)_|guest(\d+)$)/.exec(id) : null; return q ? Number(q[1] ?? q[2]) : seed; };
/** Different worlds where somebody living has promised to hold a line. The best ending counts these, not people. */
export function pledgedWorlds(s: Save): number {
  const out = new Set<number>(), here = s.worlds[-2]?.people ?? {};
  for (const w of Object.values(s.worlds)) for (const [id, m] of Object.entries(w.people)) if (m.anchor && !m.dead && !here[`m${w.seed}_${id}`]?.dead) out.add(homeOf(w.seed, id));
  return out.size;
}
/** Bag, then shelves. What fits in neither is owed, so that a gift is never lost to a full bag. Returns what is still owed. */
export function deliver(s: Save, id: string, n: number): number {
  const k = 'owed:' + id, left = stash(s, id, give(s, id, n + Number(s.story[k] ?? 0)));
  if (left) s.story[k] = left; else delete s.story[k];
  return left;
}
export const owed = (s: Save, id: string) => Number(s.story['owed:' + id] ?? 0);

export function log(s: Save, text: string): void { s.journal.push({ day: day(s), text }); if (s.journal.length > 160) s.journal.shift(); }

// ---- exploration -------------------------------------------------------------
export const SEEN_W = 32;
export function markSeen(d: WorldDelta, cx: number, cy: number, rad = 3): boolean {
  if (d.seen.length !== (SEEN_W * SEEN_W) / 4) d.seen = '0'.repeat((SEEN_W * SEEN_W) / 4);
  let changed = false;
  const a = d.seen.split('');
  for (let y = cy - rad; y <= cy + rad; y++) for (let x = cx - rad; x <= cx + rad; x++) {
    if (x < 0 || y < 0 || x >= SEEN_W || y >= SEEN_W || (x - cx) ** 2 + (y - cy) ** 2 > rad * rad + 1) continue;
    const i = y * SEEN_W + x, k = i >> 2, v = parseInt(a[k]!, 16), b = 1 << (i & 3);
    if (!(v & b)) { a[k] = (v | b).toString(16); changed = true; }
  }
  if (changed) d.seen = a.join('');
  return changed;
}
export function isSeen(d: WorldDelta, x: number, y: number): boolean {
  if (!d.seen) return false;
  const i = y * SEEN_W + x;
  return !!(parseInt(d.seen[i >> 2] ?? '0', 16) & (1 << (i & 3)));
}

// ---- persistence ----------------------------------------------------------------
export const DEFAULTS: Settings = { music: 0.6, sfx: 0.8, shake: 1, textSpeed: 1, difficulty: 'normal', buttons: 1, left: false, haptics: true, hints: true, calm: false, mini: true, run: true, lean: false, keys: {}, text: 1 };
export function encode(s: Save): string { return JSON.stringify(s); }
type Raw = Record<string, unknown>;
const isObj = (x: unknown): x is Raw => !!x && typeof x === 'object' && !Array.isArray(x);
const num = (x: unknown, def: number, lo = -Infinity, hi = Infinity) => (typeof x === 'number' && Number.isFinite(x) ? Math.max(lo, Math.min(hi, x)) : def);
const texts = (x: unknown): string[] => (Array.isArray(x) ? x.filter((q): q is string => typeof q === 'string') : []);
const parses = (t: unknown) => { try { return typeof t === 'string' && isObj(JSON.parse(t)); } catch { return false; } };
/** Item stacks this version can hold. Good stacks of things it has never heard of go to `odd`, so that nothing is thrown away. */
const stacks = (x: unknown, odd: Slot[]): (Slot | null)[] => (Array.isArray(x) ? x : []).map((q) => { if (!isObj(q) || typeof q.id !== 'string' || !(num(q.n, 0) >= 1)) return null; const y = { id: q.id, n: Math.floor(q.n as number) }; if (ITEMS[y.id]) return y; odd.push(y); return null; });
const solid = (l: (Slot | null)[]) => l.filter((x): x is Slot => !!x);
function mendWorld(x: Raw, seed: number): WorldDelta {
  const w = x as unknown as WorldDelta, days = (r: unknown) => Object.fromEntries(Object.entries(isObj(r) ? r : {}).filter(([, v]) => typeof v === 'number')) as Record<string, number>;
  w.seed = seed; w.visits = num(x.visits, 0, 0); w.firstDay = num(x.firstDay, 0); w.lastDay = num(x.lastDay, w.firstDay);
  w.gone = days(x.gone); w.opened = days(x.opened); w.cleared = days(x.cleared);
  for (const k of ['disputes', 'clues', 'flags'] as const) if (!isObj(x[k])) w[k] = {} as never;
  w.people = Object.fromEntries(Object.entries(isObj(x.people) ? x.people : {}).filter(([, m]) => isObj(m)).map(([id, m]) => { const p = m as unknown as PersonMem; p.rel = num(p.rel, 0, -100, 100); p.fear = num(p.fear, 0, 0); if (p.card !== undefined && !parses(p.card)) delete p.card; if (p.moved !== undefined && !parses(p.moved)) delete p.moved; if (p.co !== undefined && !isObj(p.co)) delete p.co; return [id, p]; }));
  w.seen = typeof x.seen === 'string' && /^[0-9a-f]*$/.test(x.seen) ? x.seen : ''; w.found = texts(x.found);
  if (x.deeds !== undefined) w.deeds = (Array.isArray(x.deeds) ? x.deeds : []).filter(isDeed).slice(-DEED_MAX);
  const some = (k: 'name' | 'note' | 'told', max: number) => { const t = typeof x[k] === 'string' ? (x[k] as string).trim().slice(0, max) : ''; if (t) w[k] = t; else delete w[k]; };
  if (x.ideas !== undefined) { w.ideas = (Array.isArray(x.ideas) ? x.ideas : []).filter((q): q is Heard => isObj(q) && IDEA_LIST.includes(q.k as Idea) && typeof q.d === 'number' && Number.isFinite(q.d) && (q.from === undefined || Number.isInteger(q.from))).filter((q, i, l) => l.findIndex((o) => o.k === q.k) === i).slice(-2); if (!w.ideas.length) delete w.ideas; }
  some('name', NAME_MAX); some('note', NOTE_MAX); some('told', 60); if (x.fav) w.fav = 1; else delete w.fav;
  if (x.noted !== undefined) w.noted = texts(x.noted).slice(-NOTED_MAX);
  if (x.left !== undefined && !(Array.isArray(x.left) && x.left.length === 2 && x.left.every((n) => typeof n === 'number' && Number.isFinite(n)))) delete w.left;
  return w;
}
function mendMyst(x: Raw): MystRec {
  const r: MystRec = { at: Math.floor(num(x.at, 0, 0, 99)), day: num(x.day, 0, 0), found: [...new Set(texts(x.found).filter((t) => t.length <= 24))].slice(0, FOUND_MAX), d: facts(x.d) };
  if (Number.isInteger(x.seed)) r.seed = x.seed as number; if (typeof x.done === 'string' && x.done) r.done = x.done.slice(0, 24);
  return r;
}
/** A name off the board. 1.4.0 kept every world the Lamp-Eater had been shown in among the facts, and a long enough list pushed out the reward. Those are put where they belong before anything is counted. The numbers of a list keep their crosses. */
function mendHunt(x: Raw): MystRec {
  const d: Raw = {}, own = new Set([0, 1, 2, 3, 4, 5, 6].map((i) => (isObj(x.d) ? x.d['n' + i] : undefined))), old: number[] = [];
  for (const [k, v] of Object.entries(isObj(x.d) ? x.d : {})) { const q = /^x(\d{1,9})$/.exec(k); if (q && !own.has(Number(q[1]))) old.push(Number(q[1])); else d[k] = v; }
  const r = mendMyst({ ...x, d }), been = [...new Set([...old, ...(Array.isArray(x.been) ? x.been : []).filter((n): n is number => Number.isInteger(n))])].slice(-BEEN_MAX);
  if (been.length) r.been = been; return r;
}
const facts = (x: unknown): Record<string, number | string> => Object.fromEntries(Object.entries(isObj(x) ? x : {}).filter(([k, v]) => k.length <= 24 && (typeof v === 'number' && Number.isFinite(v) || typeof v === 'string' && v.length <= 80)).slice(0, FACT_MAX)) as Record<string, number | string>;
function mendLife(x: Raw): LifeRec { const r: LifeRec = { id: x.id as string, at: Math.floor(num(x.at, 0, 0, 99)), day: num(x.day, 0, 0), d: facts(x.d) }; if (typeof x.end === 'string' && x.end) { r.end = x.end.slice(0, 24); r.at = 99; } else if (r.at === 99) r.end = 'over'; return r; }
/** The parts without which there is no game to go back to. Anything else can be mended. */
const sound = (o: Raw): boolean => Array.isArray(o.bag) && isObj(o.worlds) && isObj(o.story) && typeof o.act === 'number' && typeof o.clock === 'number' && isObj(o.where) && ['garage', 'citadel', 'world'].includes(o.where.kind as string) && Number.isInteger(o.where.seed)
  && Number.isInteger(o.zero) && /^[1-9]\d{4}$/.test(String(o.zero)) && Array.isArray(o.digits) && o.digits.length === 5 && o.digits.every((d) => d === null || (Number.isInteger(d) && d >= 0 && d <= 9));
/** `failed` is a file that looks whole and that this machine still could not get through. The fault is taken to be ours, not the file's. */
export type Reading = { state: 'ok'; save: Save } | { state: 'corrupt' } | { state: 'newer' } | { state: 'failed' };
/** Reads a save file, and says why when it cannot. */
export function readSave(t: string, slot?: number): Reading {
  let o: unknown; try { o = JSON.parse(t); } catch { return { state: 'corrupt' }; }
  if (!isObj(o)) return { state: 'corrupt' };
  if (typeof o.v === 'number' && o.v > 1) return { state: 'newer' };
  if (o.v !== 1 || !sound(o)) return { state: 'corrupt' };
  try { return { state: 'ok', save: mendSave(o as unknown as Save, slot) }; } catch { return { state: 'failed' }; }
}
export function decode(t: string | null, slot?: number): Save | null { if (!t) return null; const q = readSave(t, slot); return q.state === 'ok' ? q.save : null; }
function mendSave(s: Save, slot?: number): Save {
  s.slot = slot ?? num(s.slot, 0, 0, 2); s.name = typeof s.name === 'string' && s.name.trim() ? s.name : 'Ryan'; s.look = s.look === 'herof' ? 'herof' : 'hero'; tint(s, s.hair, s.coat); s.born = num(s.born, 0);
  for (const [k, def] of [['playtime', 0], ['clock', 19 * 60], ['credits', 0], ['fame', 0], ['kills', 0], ['helped', 0], ['heat', 0], ['act', 0], ['deep', 0]] as const) s[k] = num(s[k], def, 0);
  s.up = isObj(s.up) ? s.up : {}; s.marks = isObj(s.marks) ? s.marks : {}; s.dialled = (Array.isArray(s.dialled) ? s.dialled : []).filter((n) => Number.isInteger(n));
  for (const k of Object.keys(s.story)) if (s.story[k] === null || typeof s.story[k] === 'object' || (k.startsWith('guest:') && !parses(s.story[k]))) delete s.story[k];
  const odd: Slot[] = [], was = Array.isArray(s.unknown) ? s.unknown : [];
  s.bag = stacks(s.bag, odd); while (s.bag.length < BAG) s.bag.push(null);
  s.locker = solid(stacks(s.locker, odd)); s.keys = solid(stacks(s.keys, odd));
  // Letters, keys and the collar once lay among the other things.
  s.bag.forEach((x, i) => { if (x && ITEMS[x.id]!.kind === 'key') { s.keys.push(x); s.bag[i] = null; } });
  const held = (x: Slot) => ITEMS[x.id]!.kind === 'key'; s.keys.push(...s.locker.filter(held)); s.locker = s.locker.filter((x) => !held(x));
  s.weapons = (Array.isArray(s.weapons) ? s.weapons : []).filter((w, i, l) => isObj(w) && WEAPONS[w.id] && l.findIndex((q) => q?.id === w.id) === i); for (const w of s.weapons) {
    w.mk = num(w.mk, 1, 1, MAX_MK);
    // Anything that no longer fits goes back in your pocket, which is where it came from.
    if (w.mods !== undefined) { const l = [...new Set(texts(w.mods))].filter((id) => FIND[id]), room = slotsAt(w.mk, !!s.story.exlong); for (const id of l.splice(room)) give(s, id, 1); if (l.length) w.mods = l; else delete w.mods; }
  }
  s.hands = [0, 1, 2].map((i) => { const id = Array.isArray(s.hands) ? s.hands[i] : null; return id && s.weapons.some((w) => w.id === id) ? id : null; }); s.hand = num(s.hand, 0, 0, 2);
  s.worlds = Object.fromEntries(Object.entries(s.worlds).filter(([k, w]) => Number.isInteger(Number(k)) && isObj(w)).map(([k, w]) => [k, mendWorld(w as unknown as Raw, Number(k))]));
  s.quests = (Array.isArray(s.quests) ? s.quests : []).filter((q) => isObj(q) && typeof q.id === 'string' && Number.isInteger(q.seed) && isObj(q.reward)); for (const q of s.quests) { q.need = num(q.need, 1, 0); q.have = num(q.have, 0, 0); q.reward.credits = num(q.reward.credits, 0, 0); q.reward.rel = num(q.reward.rel, 0); q.reward.fame = num(q.reward.fame, 0); q.reward.items = solid(stacks(q.reward.items, [])); }
  s.crew = (Array.isArray(s.crew) ? s.crew : []).filter((c) => isObj(c) && Number.isInteger(c.seed) && typeof c.id === 'string' && typeof c.name === 'string' && typeof c.sprite === 'string'); for (const c of s.crew) { c.traits = texts(c.traits); c.mood = num(c.mood, 50); c.danger = num(c.danger, 1); c.pitch = num(c.pitch, 1); }
  if (!s.crew.some((c) => `${c.seed}:${c.id}` === s.active)) s.active = null;
  s.dog = !!s.dog; s.evidence = texts(s.evidence); s.journal = (Array.isArray(s.journal) ? s.journal : []).filter((j) => isObj(j) && typeof j.text === 'string'); if (s.bounty && !Array.isArray(s.bounty.list)) delete s.bounty;
  s.relics = texts(s.relics); s.worn = texts(s.worn).filter((id) => s.relics.includes(id)); s.lit = (Array.isArray(s.lit) ? s.lit : []).filter((n) => Number.isInteger(n));
  if (s.show !== undefined) s.show = [...new Set(texts(s.show))].slice(0, SHOW_MAX);
  if (s.track !== undefined && (typeof s.track !== 'string' || !s.track || s.track.length > 80)) delete s.track;
  if (s.myst !== undefined) { s.myst = Object.fromEntries((isObj(s.myst) ? Object.entries(s.myst) : []).filter(([k, r]) => k.length <= 20 && isObj(r) && typeof (r as unknown as MystRec).at === 'number').slice(0, MYST_MAX).map(([k, r]) => [k, mendMyst(r as unknown as Raw)])); if (!Object.keys(s.myst).length) delete s.myst; }
  // Never cut short: each of these is a promise about one number. The list is only made longer by coming from an older version, so it does not grow.
  if (s.plain !== undefined) s.plain = [...new Set((Array.isArray(s.plain) ? s.plain : []).filter((n) => Number.isInteger(n)))];
  if (s.lives !== undefined) { s.lives = Object.fromEntries((isObj(s.lives) ? Object.entries(s.lives) : []).filter(([k, r]) => s.lit.includes(Number(k)) && isObj(r) && typeof r.id === 'string' && r.id.length <= 20).slice(0, LIVES_MAX).map(([k, r]) => [k, mendLife(r as unknown as Raw)])); if (!Object.keys(s.lives).length) delete s.lives; }
  if (s.links !== undefined) { const had = new Set<string>(); s.links = (Array.isArray(s.links) ? s.links : []).filter((l) => Array.isArray(l) && l.length === 3 && l.every((n) => typeof n === 'number' && Number.isFinite(n)) && l[0] < l[1] && s.lit.includes(l[0]) && s.lit.includes(l[1]) && !had.has(`${l[0]}:${l[1]}`) && !!had.add(`${l[0]}:${l[1]}`)).slice(0, LINKS_MAX); if (!s.links.length) delete s.links; }
  if (s.hunts !== undefined) { s.hunts = Object.fromEntries((isObj(s.hunts) ? Object.entries(s.hunts) : []).filter(([k, r]) => k.length <= 20 && isObj(r) && typeof (r as unknown as MystRec).at === 'number').slice(0, HUNTS_MAX).map(([k, r]) => [k, mendHunt(r as unknown as Raw)])); if (!Object.keys(s.hunts).length) delete s.hunts; }
  if (s.lots !== undefined) { s.lots = Object.fromEntries((isObj(s.lots) ? Object.entries(s.lots) : []).filter(([k, q]) => k.length <= 20 && isObj(q) && typeof q.w === 'string').slice(0, LOTS_MAX).map(([k, q]) => [k, { w: String(q.w).slice(0, 12), p: num(q.p, 0, 0), d: num(q.d, 0, 0) }])); if (!Object.keys(s.lots).length) delete s.lots; }
  if (s.survey !== undefined) { const q = mendSurveys(s.survey); if (q) s.survey = q; else delete s.survey; }
  if (s.meal !== undefined && !(isObj(s.meal) && DISH[s.meal.id as string] && Number.isFinite(s.meal.until))) delete s.meal;
  if (s.beds !== undefined) { s.beds = (Array.isArray(s.beds) ? s.beds : []).slice(0, BEDS_MAX).map((b) => (isObj(b) && typeof b.id === 'string' && ITEMS[b.id] ? { id: b.id, day: num(b.day, 0) } : null)); if (!s.beds.length) delete s.beds; }
  if (s.cards !== undefined) { s.cards = [...new Set(texts(s.cards).filter((c) => c.length <= 24))].slice(-CARDS_MAX); if (!s.cards.length) delete s.cards; }
  if (s.ready !== undefined) { s.ready = [...new Set((Array.isArray(s.ready) ? s.ready : []).filter((n) => Number.isInteger(n) && !!s.worlds[n]?.visits))].slice(-READY_MAX); if (!s.ready.length) delete s.ready; }
  if (s.route !== undefined) { const r = mendWalk(s.route, s); if (r) s.route = r; else delete s.route; }
  // Whatever was out when you stopped is back where you keep it.
  if (s.rumour !== undefined && !(isObj(s.rumour) && Number.isInteger(s.rumour.n) && RARES.includes(s.rumour.k) && rareOf(s.rumour.n) === s.rumour.k && typeof s.rumour.d === 'number' && [s.rumour.got, s.rumour.told].every(Array.isArray))) delete s.rumour;
  if (s.rumour) { const q = s.rumour; q.got = [...new Set(q.got.filter((i) => Number.isInteger(i) && i >= 0 && i < String(q.n).length))]; q.told = q.told.filter((l) => Array.isArray(l) && l.length === 2 && l.every((v) => typeof v === 'number' && Number.isFinite(v))).slice(-20); }
  if (s.pocket !== undefined) { s.pocket = (Array.isArray(s.pocket) ? s.pocket : []).filter((q) => isObj(q) && typeof q.id === 'string' && !!ENEMIES[q.id] && !ENEMIES[q.id]!.boss && !ENEMIES[q.id]!.human).sort((a, b) => Number(!!a.out) - Number(!!b.out)).slice(0, POCKETS).map((q) => ({ id: q.id, from: num(q.from, -1), lvl: num(q.lvl, 1, 1, 10), hp: num(q.hp, 1, 0.05, 1), day: num(q.day, 1, 0), ...(num(q.won, 0, 0) ? { won: num(q.won, 0, 0) } : {}), ...(q.way && s.route ? { way: 1 as const } : {}) })); if (!s.pocket.length) delete s.pocket; }
  if (s.routes !== undefined) { const q: unknown = s.routes; if (isObj(q)) s.routes = { done: num(q.done, 0, 0), dealt: [0, 1, 2].map((i) => Math.floor(num(Array.isArray(q.dealt) ? q.dealt[i] : 0, 0, 0))), ...(typeof q.day === 'string' ? { day: q.day.slice(0, 10), best: num(q.best, 99, 1) } : {}) }; else delete s.routes; }
  // Places you had already been keep the landmarks you found there. Everywhere else gets whichever version it was always going to have.
  if (!s.story.v15) { for (const w of Object.values(s.worlds)) if (w.visits > 0) w.flags.old = 1; s.story.v15 = 1; }
  // Names were matched to faces after that. People you’d met by then keep the name you know them by.
  if (!s.story.v16) { for (const w of Object.values(s.worlds)) if (w.visits > 0 || Object.keys(w.people).length) w.flags.named = 1; s.story.v16 = 1; }
  if (s.museum !== undefined) { s.museum = [...new Set(texts(s.museum))].slice(0, MUSEUM_MAX); if (!s.museum.length) delete s.museum; }
  if (s.said !== undefined) { s.said = Object.fromEntries((isObj(s.said) ? Object.entries(s.said) : []).filter(([k, d]) => k.length <= 40 && typeof d === 'number' && Number.isFinite(d) && d !== 0).sort(([, a], [, b]) => Math.abs(b) - Math.abs(a)).slice(0, SAID_MAX)); if (!Object.keys(s.said).length) delete s.said; }
  const c = isObj(s.codex) ? s.codex : {} as Save['codex']; s.codex = CODEX(); for (const k of ['kills', 'bosses', 'fish'] as const) if (isObj(c[k])) s.codex[k] = c[k]; for (const k of ['laws', 'biomes', 'peoples', 'sights', 'paid', 'rare', 'origins', 'read'] as const) s.codex[k] = texts(c[k]);
  // Missing means a save from before there were any, and the numbers it already knew have yet to be put aside.
  if (Array.isArray(c.secret)) s.codex.secret = texts(c.secret); else delete s.codex.secret;
  // Before key items had their own ring the sample could be thrown away. Ixi needs it now, so she is taken to have had it.
  if (s.story.ixi && !s.story.vial && s.evidence.includes(EV.bite) && !count(s, 'vial')) s.story.vial = 1;
  // What a finished step has already told you. Juno reads the whole address aloud.
  for (const [i, k] of ['', 'digit2', 'digit3', 'digit4', 'route'].entries()) if (s.story.route || (k && s.story[k])) learnDigit(s, i);
  // Something a newer version made, back in a version that knows it.
  for (const x of was) if (isObj(x) && typeof x.id === 'string' && num(x.n, 0) >= 1) { if (ITEMS[x.id]) deliver(s, x.id, x.n); else odd.push({ id: x.id, n: x.n }); }
  if (odd.length) s.unknown = odd; else delete s.unknown;
  // A kit was standing in a square when the game was closed. It comes home, once, and the door it held shut opens.
  for (const w of Object.values(s.worlds)) if (w.flags.siege) { delete w.flags.siege; delete w.flags.norecall; deliver(s, 'anchor', 1); }
  if (typeof s.quick !== 'string' || !ITEMS[s.quick] && !isTool(s.quick)) s.quick = null;
  fixQuick(s);
  s.hp = num(s.hp, maxHp(s), 1); s.energy = num(s.energy, maxEnergy(s), 0);
  return s;
}

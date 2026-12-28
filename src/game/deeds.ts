// What you did in each world, and what comes of it. Nothing here draws, moves or rolls dice: the same save on the same day always gives the same answer.
import * as S from './state.ts';

export type DeedKind = 'task' | 'raid' | 'raidlost' | 'cart' | 'rob' | 'mend' | 'scrap' | 'dispute' | 'theft' | 'fright' | 'attack' | 'kill' | 'spare' | 'amend' | 'guardian' | 'lit' | 'camp' | 'respect' | 'story' | 'loose' | 'calm' | 'took';
/** `d` is the day, `n` how many times. An entry that stands for several days also has the last of them in `to`, and in `c` what it counts for if that is more than it looks. */
export interface Deed { k: DeedKind; d: number; n?: number; x?: string; to?: number; c?: number }
export const DEED_MAX = 24;
const KINDS: Record<DeedKind, number> = { task: 1, raid: 3, raidlost: 0, cart: 2, rob: -2, mend: 1, scrap: -0.5, dispute: 1, theft: -1.5, fright: -1, attack: -3, kill: -6, spare: 1, amend: 2.5, guardian: 2, lit: 4, camp: 0, respect: 0, story: 0, loose: 0, calm: 1, took: 0 };
/** What’s been let go here, how that’s gone, and whether it’s been fetched away again. Never forgotten, or it’d walk off by itself. */
const BEAST: readonly DeedKind[] = ['loose', 'calm', 'took'];
export const isDeed = (x: unknown): x is Deed => { const q = x as Deed; return !!q && typeof q === 'object' && typeof q.k === 'string' && Object.prototype.hasOwnProperty.call(KINDS, q.k) && typeof q.d === 'number' && Number.isFinite(q.d) && (q.x === undefined || typeof q.x === 'string') && [q.n, q.to, q.c].every((v) => v === undefined || typeof v === 'number' && Number.isFinite(v)) && (q.to === undefined || q.to >= q.d && (q.n ?? 1) > 1) && (q.c === undefined || q.c >= 0); };
/** Story milestones that a place has reason to be glad of. */
const GLAD: Record<string, number> = { boiler: 4, quiet: 4, vancedead: 4, third: 4, thessaly: 2, oom: -1, route: 2, wyrm: 2 };

/** The time in days, to a quarter of an hour or so. */
export const now = (s: S.Save): number => Math.round((s.clock / S.DAY) * 100) / 100;

/** Whoever is stood next to you hears about it, too. */
export const told = { f: (_seed: number, _k: DeedKind, _x?: string): void => {} };
/** Writes one thing down. The same thing again on the same day is the same entry. */
export function did(s: S.Save, seed: number, k: DeedKind, x?: string, at = now(s)): void {
  if (seed < 0) return;
  const l = (S.delta(s, seed).deeds ??= []);
  if (k === 'story' && l.some((q) => q.k === k && q.x === x)) return;
  if (k === 'loose') for (let i = l.length; i--;) if (BEAST.includes(l[i]!.k)) l.splice(i, 1);
  const e = l.find((q) => q.k === k && q.x === x && q.to === undefined && Math.floor(q.d) === Math.floor(at));
  if (e) e.n = (e.n ?? 1) + 1; else l.push(x === undefined ? { k, d: at } : { k, d: at, x });
  trim(l);
  if (now(s) - at < 0.02) told.f(seed, k, x);
}
/** Something was done here that people would want to tell somebody about. */
export const guilty = (d?: S.WorldDelta): boolean => !!d?.deeds?.some((q) => q.k === 'theft' || q.k === 'attack' || q.k === 'kill' || q.k === 'rob' || q.k === 'fright');
/** What a kindness counts for: the first three on any one day, and every day it was done. */
const credit = (q: Deed): number => q.c ?? Math.min(q.n ?? 1, 3);
const NEUTRAL: DeedKind[] = ['camp', 'respect', 'raidlost'], NAMELESS: DeedKind[] = ['theft', 'fright', 'attack', 'amend', 'spare', 'scrap', 'mend', 'cart', 'rob', 'raid', 'guardian'];
/** Two entries told as one: the first day, the last, how many, and what they were worth. Whoever it was latest is the name that is kept. */
function join(a: Deed, b: Deed): Deed {
  const n = (a.n ?? 1) + (b.n ?? 1), c = credit(a) + credit(b), d = Math.min(a.d, b.d), to = Math.max(a.to ?? a.d, b.to ?? b.d), x = b.x ?? a.x;
  return { k: a.k, d, n, ...(x === undefined ? {} : { x }), ...(to > d ? { to } : {}), ...(c === Math.min(n, 3) ? {} : { c }) };
}
/** A long history is told in fewer entries, the oldest first. What changes nothing goes together before anything that people would remember, and nothing is thrown away while two of anything are left. */
function trim(l: Deed[]): void {
  const pair = (ok: (a: Deed, b: Deed) => boolean): boolean => { for (let i = 0; i < l.length; i++) for (let j = i + 1; j < l.length; j++) if (l[i]!.k === l[j]!.k && l[i]!.k !== 'story' && !BEAST.includes(l[i]!.k) && ok(l[i]!, l[j]!)) { l[i] = join(l[i]!, l[j]!); l.splice(j, 1); return true; } return false; };
  while (l.length > DEED_MAX) {
    // Three different kindnesses make a hero, and errands for different people are different. Three are always left.
    const sorts = new Set(l.filter((q) => worth(q) > 0 && q.k !== 'amend').map(sort)).size;
    if (pair((a) => NEUTRAL.includes(a.k)) || pair((a, b) => a.x === b.x) || pair((a) => NAMELESS.includes(a.k)) || sorts > 3 && pair((a) => a.k === 'task') || pair((a) => a.k === 'kill')) continue;
    l.splice(Math.max(0, l.findIndex((q) => q.k !== 'story' && !BEAST.includes(q.k))), 1);
  }
}
/** The other way about: an entry that covers more than one day, as its first days and its last. */
const spread = (l: readonly Deed[]): Deed[] => l.flatMap((q) => { if (q.to === undefined) return [q]; const { to, ...a } = q; return [{ ...a, n: (q.n ?? 1) - 1, c: credit(q) - 1 }, { ...a, d: to, n: 1, c: 1 }]; });

// ---- what people make of you ---------------------------------------------------------------------------------
export type Standing = 'feared' | 'wary' | 'stranger' | 'known' | 'welcome' | 'hero';
const worth = (q: Deed): number => (q.k === 'story' ? GLAD[q.x ?? ''] ?? 0 : q.k === 'dispute' ? (q.x?.endsWith(':third') ? 2 : 1) : KINDS[q.k]);
/** Kinds of kindness that are told apart. */
const sort = (q: Deed): string => (q.k === 'task' || q.k === 'story' ? q.k + q.x : q.k);
/** Standing once all of these have happened. Every sort of kindness counts, but only so far, so that it takes more than one errand run six times. */
export function standing(l: readonly Deed[]): Standing {
  let good = 0, bad = 0, tasks = 0, dead = 0; const kinds = new Set<string>(), days = new Set<number>();
  for (const q of spread(l)) {
    const w = worth(q), n = q.n ?? 1;
    if (w > 0) { if (q.k === 'task') { const a = Math.min(n, 6 - tasks); tasks += a; good += a; } else good += w * credit(q); if (q.k !== 'amend') kinds.add(sort(q)); }
    if (w < 0) { bad -= w * n; days.add(Math.floor(q.d)); if (q.k === 'kill') dead += n; }
  }
  const net = good - bad;
  if (net <= -6 && (days.size >= 2 || dead >= 3)) return 'feared';
  if (net <= -2) return 'wary';
  if (net >= 6 && kinds.size >= 3 && bad <= good / 4) return 'hero';
  if (net >= 3) return 'welcome';
  return net >= 1 ? 'known' : 'stranger';
}
export type Level = 0 | 1 | 2 | 3;
export interface Mood { standing: Standing; fear: Level; hero: Level }
/** Days since a thing happened, as the three steps it shows in: at once, after two days, after five. */
export const step = (days: number): Level => (days < 0 ? 0 : days >= 4.99 ? 3 : days >= 1.99 ? 2 : 1);
/** Fear and fondness both take days to build and days to fade, so this walks through the record in order. */
export function mood(l: readonly Deed[], t: number): Mood {
  const e = spread(l).filter((q) => q.d <= t).sort((a, b) => a.d - b.d);
  let fear = -1, hero = -1, st: Standing = 'stranger';
  for (let i = 0; i < e.length; i++) {
    st = standing(e.slice(0, i + 1));
    const dt = Math.max(0, (e[i + 1]?.d ?? t) - e[i]!.d);
    fear = st === 'feared' ? Math.min(5, Math.max(0, fear) + dt) : st === 'wary' && fear < 1.9 ? Math.min(1.9, Math.max(0, fear) + dt) : fear - dt * 0.8 < 0 ? -1 : fear - dt * 0.8;
    hero = st === 'hero' ? Math.min(5, Math.max(0, hero) + dt) : st === 'feared' || st === 'wary' ? -1 : hero - dt * 0.5 < 0 ? -1 : hero - dt * 0.5;
  }
  return { standing: st, fear: step(fear), hero: step(hero) };
}

// ---- what there is to see --------------------------------------------------------------------------------------
export type ChangeKind = 'fear' | 'hero' | 'meal' | 'feud' | 'grave' | 'watch' | 'raidlost' | 'cart' | 'rob' | 'mend' | 'scrap' | 'thanks' | 'den' | 'camp' | 'tended' | 'lit' | 'story' | 'beast';
export interface Change { k: ChangeKind; lvl: Level; x?: string; days: number }
interface Who { id: string; dispute?: { id: string; side: 'a' | 'b'; other: string } }
/** What’s living here because of you, and how long it’s been. With somebody about to mind, it gets to be a nuisance after five days, till you see to it. */
export function beast(d: S.WorldDelta | undefined, t: number, minded: boolean): { id: string; lvl: Level; days: number; calm: boolean } | undefined {
  const l = d?.deeds; if (!l) return undefined; const q = l.find((o) => o.k === 'loose' && o.d <= t); if (!q?.x || l.some((o) => o.k === 'took' && o.d <= t)) return undefined;
  const calm = l.some((o) => o.k === 'calm' && o.d <= t), n = step(t - q.d); return { id: q.x, lvl: n === 3 && (calm || !minded) ? 2 : n, days: t - q.d, calm };
}
/** Everything ordinary that has changed in one world, by the deeds done there and who is left to have noticed. The hand-made worlds add their own on top. */
export function changes(d: S.WorldDelta, t: number, people: readonly Who[]): Change[] {
  const l = spread(d.deeds ?? []), out: Change[] = [], here = (id: string) => { const m = d.people[id]; return people.some((p) => p.id === id) && !m?.dead && !m?.away && !m?.moved; };
  if (!l.length) return out;
  const m = mood(l, t), town = people.length > 0, anyone = people.some((p) => here(p.id));
  const add = (k: ChangeKind, days: number, x?: string, lvl = step(days)) => { if (lvl) out.push({ k, lvl, days, ...(x === undefined ? {} : { x }) }); };
  if (anyone && m.fear) add('fear', 0, undefined, m.fear);
  if (anyone && m.hero) add('hero', 0, undefined, m.hero);
  for (const [id, v] of Object.entries(d.disputes)) {
    const a = people.find((p) => p.dispute?.id === id && p.dispute.side === 'a'), b = people.find((p) => p.dispute?.id === id && p.dispute.side === 'b'), e = l.find((q) => q.k === 'dispute' && q.x === `${id}:${v}`);
    if (a && b && e && here(a.id) && here(b.id)) add(v === 'third' ? 'meal' : 'feud', t - e.d, `${id}:${v}`);
  }
  const last = (k: DeedKind) => l.filter((q) => q.k === k && q.d <= t).sort((a, b) => b.d - a.d), once = (q: Deed, i: number, a: Deed[]) => a.findIndex((o) => o.x === q.x) === i;
  for (const q of last('kill').filter((q) => q.x && people.some((p) => p.id === q.x)).filter(once).slice(0, 2)) add('grave', t - q.d, q.x);
  const won = last('raid')[0], lost = last('raidlost')[0];
  if (town && anyone && (won || lost)) { const w = !!won && (!lost || won.d >= lost.d); add(w ? 'watch' : 'raidlost', t - (w ? won! : lost!).d); }
  const cart = last('cart')[0], rob = last('rob')[0];
  if (town && anyone && (cart || rob)) { const w = !!cart && (!rob || cart.d >= rob.d); add(w ? 'cart' : 'rob', t - (w ? cart! : rob!).d); }
  const fix = last('mend')[0], scrap = last('scrap')[0];
  if (fix) add('mend', t - fix.d); else if (scrap) add('scrap', t - scrap.d);
  let n = 0;
  for (const q of last('task').filter(once)) if (q.x && here(q.x) && n < 2 && step(t - q.d) >= 2) { add('thanks', t - q.d, q.x); n++; }
  const g = last('guardian')[0]; if (g) add('den', t - g.d);
  const c = [...last('camp'), ...(anyone ? [] : last('guardian')), ...(anyone ? [] : last('mend'))].sort((a, b) => a.d - b.d)[0]; if (c && !anyone) add('camp', t - c.d);
  const r = last('respect')[0]; if (r) add('tended', t - r.d, r.x);
  const pet = beast(d, t, anyone); if (pet?.lvl) add('beast', pet.days, pet.id, pet.lvl);
  return out;
}

// ---- what an old save already knows ----------------------------------------------------------------------------------
/** Rebuilds the record of a world visited before anybody was keeping one. Dated to the last time you were there. */
export function backfill(s: S.Save, d: S.WorldDelta): void {
  if (d.deeds || d.seed < 0) return;
  d.deeds = [];
  const at = Math.min(now(s), d.lastDay + 0.5), put = (k: DeedKind, x?: string) => did(s, d.seed, k, x, at);
  for (const [id, m] of Object.entries(d.people)) {
    if (m.dead && !(d.seed === 47 && id === 'vance')) put('kill', id);
    else if (m.grudge && m.sided !== 'against') put(m.locked ? 'attack' : 'theft', id);
    if (m.stole) put('fright', id);
    if (m.quest === 'done' || s.quests.some((q) => q.state === 'done' && q.seed === d.seed && q.who === id && q.kind !== 'bounty')) put('task', id);
  }
  for (const [id, v] of Object.entries(d.disputes)) put('dispute', `${id}:${v}`);
  if (d.flags.lit || s.lit.includes(d.seed)) put('lit');
  milestones(s, at, d.seed);
}
const HOLLOW = 3, CINDER = 47, CHOIR = 112, HALDEN = 808, ARCHIVE = 2600;
/** The story keeps its own flags. This reads them, so that no scene can forget to mention what it did. */
const MARKS: [seed: number, x: string, when: (t: S.Save['story']) => unknown][] = [
  [HOLLOW, 'boiler', (t) => t.boiler], [HOLLOW, 'quiet', (t) => t.quietDone], [HOLLOW, 'rime', (t) => t.rime],
  [CINDER, 'vancedead', (t) => t.vanceDead], [CINDER, 'paid', (t) => t.vance === 'paid' && !t.vanceDead], [CINDER, 'fear', (t) => t.vance === 'fear' && t.digit2 && !t.vanceDead], [CINDER, 'bluff', (t) => t.vance === 'bluff' && !t.vanceDead], [CINDER, 'page', (t) => t.sablePage],
  [CHOIR, 'third', (t) => t.choir === 'third'], [CHOIR, 'thessaly', (t) => t.choir === 'thessaly'], [CHOIR, 'oom', (t) => t.choir === 'oom'], [CHOIR, 'mother', (t) => t.mother === 0],
  [HALDEN, 'tape', (t) => t.tape], [HALDEN, 'crumb', (t) => t.walkies], [HALDEN, 'fed', (t) => t.tape && !t.walkies],
  [ARCHIVE, 'route', (t) => t.route], [ARCHIVE, 'wyrm', (t) => t.wyrm],
];
export function milestones(s: S.Save, at = now(s), only?: number): void {
  for (const [seed, x, when] of MARKS) if ((only === undefined || only === seed) && when(s.story)) { const w = s.worlds[seed]; if (w && (w.deeds || only !== undefined)) did(s, seed, 'story', x, at); }
}
/** How long ago something happened in a story world, in days. Below nothing if it never did. */
export function since(s: S.Save, seed: number, x: string, t = now(s)): number { const e = s.worlds[seed]?.deeds?.find((q) => q.k === 'story' && q.x === x); return e && e.d <= t ? t - e.d : -1; }

// What you did in each world, and what comes of it. Nothing here draws, moves or rolls dice: the same save on the same day always gives the same answer.
import * as S from './state.ts';

export type DeedKind = 'task' | 'raid' | 'raidlost' | 'cart' | 'rob' | 'mend' | 'scrap' | 'dispute' | 'theft' | 'fright' | 'attack' | 'kill' | 'spare' | 'amend' | 'guardian' | 'lit' | 'camp' | 'respect' | 'story';
export interface Deed { k: DeedKind; d: number; n?: number; x?: string }
export const DEED_MAX = 24;
const KINDS: Record<DeedKind, number> = { task: 1, raid: 3, raidlost: 0, cart: 2, rob: -2, mend: 1, scrap: -0.5, dispute: 1, theft: -1.5, fright: -1, attack: -3, kill: -6, spare: 1, amend: 2.5, guardian: 2, lit: 4, camp: 0, respect: 0, story: 0 };
export const isDeed = (x: unknown): x is Deed => { const q = x as Deed; return !!q && typeof q === 'object' && typeof q.k === 'string' && Object.prototype.hasOwnProperty.call(KINDS, q.k) && typeof q.d === 'number' && Number.isFinite(q.d) && (q.x === undefined || typeof q.x === 'string') && (q.n === undefined || typeof q.n === 'number' && Number.isFinite(q.n)); };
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
  const e = l.find((q) => q.k === k && q.x === x && Math.floor(q.d) === Math.floor(at));
  if (e) e.n = (e.n ?? 1) + 1; else l.push(x === undefined ? { k, d: at } : { k, d: at, x });
  trim(l);
  if (now(s) - at < 0.02) told.f(seed, k, x);
}
/** A long history is told in fewer entries. Nothing that shows is thrown away while something that repeats is left. */
function trim(l: Deed[]): void {
  while (l.length > DEED_MAX) {
    let i = -1, j = -1;
    for (let a = 0; a < l.length && i < 0; a++) if (l[a]!.k !== 'story') { const b = l.findIndex((q, k) => k > a && q.k === l[a]!.k && q.x === l[a]!.x); if (b > 0) { i = a; j = b; } }
    for (let a = 0; a < l.length && i < 0; a++) if (['task', 'theft', 'fright', 'amend', 'attack', 'camp', 'scrap', 'mend', 'cart', 'rob', 'raid'].includes(l[a]!.k)) { const b = l.findIndex((q, k) => k > a && q.k === l[a]!.k); if (b > 0) { i = a; j = b; } }
    if (i >= 0) { l[i]!.n = (l[i]!.n ?? 1) + (l[j]!.n ?? 1); l.splice(j, 1); } else l.splice(Math.max(0, l.findIndex((q) => q.k !== 'story')), 1);
  }
}

// ---- what people make of you ---------------------------------------------------------------------------------
export type Standing = 'feared' | 'wary' | 'stranger' | 'known' | 'welcome' | 'hero';
const worth = (q: Deed): number => (q.k === 'story' ? GLAD[q.x ?? ''] ?? 0 : q.k === 'dispute' ? (q.x?.endsWith(':third') ? 2 : 1) : KINDS[q.k]);
/** Standing once all of these have happened. Every sort of kindness counts, but only so far, so that it takes more than one errand run six times. */
export function standing(l: readonly Deed[]): Standing {
  let good = 0, bad = 0, tasks = 0, dead = 0; const kinds = new Set<string>(), days = new Set<number>();
  for (const q of l) {
    const w = worth(q), n = q.n ?? 1;
    if (w > 0) { if (q.k === 'task') { const a = Math.min(n, 6 - tasks); tasks += a; good += a; } else good += w * Math.min(n, 3); if (q.k !== 'amend') kinds.add(q.k === 'task' || q.k === 'story' ? q.k + q.x : q.k); }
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
  const e = l.filter((q) => q.d <= t).sort((a, b) => a.d - b.d);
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
export type ChangeKind = 'fear' | 'hero' | 'meal' | 'feud' | 'grave' | 'watch' | 'raidlost' | 'cart' | 'rob' | 'mend' | 'scrap' | 'thanks' | 'den' | 'camp' | 'tended' | 'lit' | 'story';
export interface Change { k: ChangeKind; lvl: Level; x?: string; days: number }
interface Who { id: string; dispute?: { id: string; side: 'a' | 'b'; other: string } }
/** Everything ordinary that has changed in one world, by the deeds done there and who is left to have noticed. The hand-made worlds add their own on top. */
export function changes(d: S.WorldDelta, t: number, people: readonly Who[]): Change[] {
  const l = d.deeds ?? [], out: Change[] = [], here = (id: string) => { const m = d.people[id]; return people.some((p) => p.id === id) && !m?.dead && !m?.away && !m?.moved; };
  if (!l.length) return out;
  const m = mood(l, t), town = people.length > 0, anyone = people.some((p) => here(p.id));
  const add = (k: ChangeKind, days: number, x?: string, lvl = step(days)) => { if (lvl) out.push({ k, lvl, days, ...(x === undefined ? {} : { x }) }); };
  if (anyone && m.fear) add('fear', 0, undefined, m.fear);
  if (anyone && m.hero) add('hero', 0, undefined, m.hero);
  for (const [id, v] of Object.entries(d.disputes)) {
    const a = people.find((p) => p.dispute?.id === id && p.dispute.side === 'a'), b = people.find((p) => p.dispute?.id === id && p.dispute.side === 'b'), e = l.find((q) => q.k === 'dispute' && q.x === `${id}:${v}`);
    if (a && b && e && here(a.id) && here(b.id)) add(v === 'third' ? 'meal' : 'feud', t - e.d, `${id}:${v}`);
  }
  const last = (k: DeedKind) => l.filter((q) => q.k === k && q.d <= t).sort((a, b) => b.d - a.d);
  for (const q of last('kill').filter((q) => q.x && people.some((p) => p.id === q.x)).slice(0, 2)) add('grave', t - q.d, q.x);
  const won = last('raid')[0], lost = last('raidlost')[0];
  if (town && anyone && (won || lost)) { const w = !!won && (!lost || won.d >= lost.d); add(w ? 'watch' : 'raidlost', t - (w ? won! : lost!).d); }
  const cart = last('cart')[0], rob = last('rob')[0];
  if (town && anyone && (cart || rob)) { const w = !!cart && (!rob || cart.d >= rob.d); add(w ? 'cart' : 'rob', t - (w ? cart! : rob!).d); }
  const fix = last('mend')[0], scrap = last('scrap')[0];
  if (fix) add('mend', t - fix.d); else if (scrap) add('scrap', t - scrap.d);
  let n = 0;
  for (const q of last('task')) if (q.x && here(q.x) && n < 2 && step(t - q.d) >= 2) { add('thanks', t - q.d, q.x); n++; }
  const g = last('guardian')[0]; if (g) add('den', t - g.d);
  const c = [...last('camp'), ...(anyone ? [] : last('guardian')), ...(anyone ? [] : last('mend'))].sort((a, b) => a.d - b.d)[0]; if (c && !anyone) add('camp', t - c.d);
  const r = last('respect')[0]; if (r) add('tended', t - r.d, r.x);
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

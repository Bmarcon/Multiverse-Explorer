// The survey desk’s ledger: what has been asked for, whether a number fits it, and where to look next. No drawing here, so all of it can be tested.
import { Rng, hash32 } from '../engine/rng.ts';
import { FINDS } from '../content/finds.ts';
import { SAY_ECHO, SAY_GROUND, SAY_LAND, SAY_LAW, SAY_POI, SAY_SEAL, SAY_SKY, SAY_STATE, SCRIPT, WHO } from '../content/surveys.ts';
import { isTool, type Tool } from '../content/tools.ts';
import { AUTHORED_SEEDS, isListed, odd, profile, type Biome, type WorldProfile } from '../world/profile.ts';
import { OPENS, SEAL, sealsOf, type SealKind } from '../world/sealed.ts';

/** One thing a place has to be, written as `kind:what`. */
export type Clause = string;
export interface Survey { id: string; of: Clause[]; goal: 'stand' | 'open'; /** Which of the first seven it is, or whose letter it was. */ step?: number; who?: number; /** A number that fits. Never shown; it’s how the desk knows there is one. */ w: number; /** Where you did it. Set once it only needs reporting. */ seed?: number; /** They’ve been told where to start. */ told?: 1 }
export interface Surveys { done: number; /** How many have ever been made up, so that no two are the same. */ n: number; open: Survey[]; at?: string; /** Every finished one, as number and week, newest last. */ log: number[] }
export const OPEN_MAX = 3, LOG_MAX = 40;

// ---- does it fit ---------------------------------------------------------------------------------------------
export function fits(p: WorldProfile, c: Clause): boolean {
  const [k, v = ''] = c.split(':');
  switch (k) {
    case 'law': return p.law === v;
    case 'state': return p.state === v;
    case 'echo': return p.echo === v;
    case 'poi': return p.pois.includes(v as never);
    case 'biome': return p.biome === v || p.second === v;
    case 'land': return p.landform === v;
    case 'sky': return p.weather === v;
    case 'seam': return !!p.second;
    case 'danger': return p.danger >= Number(v);
    case 'seal': return sealsOf(p).includes(v as SealKind);
    default: return false;
  }
}
/** Only ordinary numbers count. Somewhere with a story of its own has enough to be getting on with. */
export const ordinary = (n: number): boolean => n >= 100 && !isListed(n) && !odd(n);
export const answers = (n: number, of: Clause[]): boolean => ordinary(n) && of.every((c) => fits(profile(n), c));
export const sealIn = (q: Survey): SealKind | undefined => q.of.find((c) => c.startsWith('seal:'))?.slice(5) as SealKind | undefined;

// ---- how it’s put ------------------------------------------------------------------------------------------------
export function sayClause(c: Clause): string {
  const [k, v = ''] = c.split(':');
  return (k === 'law' ? SAY_LAW[v as never] : k === 'state' ? SAY_STATE[v as never] : k === 'echo' ? SAY_ECHO[v as never] : k === 'poi' ? SAY_POI[v as never] : k === 'biome' ? `${SAY_GROUND[v]} country` : k === 'land' ? SAY_LAND[v as never] : k === 'sky' ? SAY_SKY[v as never] : k === 'seam' ? 'two countries stitched together' : k === 'danger' ? `danger ${v} or worse` : k === 'seal' ? SAY_SEAL[v as never] : '') || c;
}
export function sentence(of: Clause[]): string {
  const get = (k: string) => of.filter((c) => c.split(':')[0] === k).map(sayClause), state = get('state')[0], ground = of.find((c) => c.startsWith('biome:'))?.slice(6), head = state ? `${state}${ground ? ` in ${SAY_GROUND[ground]} country` : ''}` : ground ? `somewhere in ${SAY_GROUND[ground]} country` : 'somewhere';
  const how = [...get('land'), ...get('law'), ...get('sky'), ...get('echo'), ...(of.includes('seam') ? ['where two countries have been stitched together'] : []), ...of.filter((c) => c.startsWith('danger:')).map((c) => `that’s dangerous, ${['', '', '', '', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten'][Number(c.slice(7))]} or worse`)], what = [...get('poi'), ...get('seal')];
  const t = [head, ...how].join(', ').replace(/^somewhere, /, 'somewhere '), w = what.length ? ` ${how.some((x) => x.startsWith('with ')) || !how.length ? (how.length ? 'and' : 'with') : 'with'} ${what.join(' and ')}` : '';
  return (t + (what.length && how.length ? ',' : '') + w).replace(/^./, (x) => x.toUpperCase());
}

// ---- making them up -------------------------------------------------------------------------------------------------
const AUTH = new Set(AUTHORED_SEEDS);
const search = (r: Rng, want: (p: WorldProfile) => boolean, skip: (n: number) => boolean, tries = 16000): number | null => { for (let i = 0; i < tries; i++) { const s = r.int(10000, 99999); if (AUTH.has(s) || !want(profile(s)) || odd(s) || skip(s)) continue; return s; } return null; };
const NEED: Record<string, Clause[]> = {
  'lowgrav wreck': ['law:lowgrav', 'poi:wreck'], 'feud buried': ['state:feud', 'echo:buried', 'poi:grave'], gap: ['echo:loved', 'seal:gap'], ice: ['biome:frost', 'seal:ice'], crystal: ['danger:6', 'seal:crystal'], wall: ['biome:city', 'seal:wall'], veil: ['seal:veil'],
};
export function scripted(step: number, born: number, been: (n: number) => boolean = () => false): Survey {
  const of = NEED[SCRIPT[step]!.q]!, r = new Rng(hash32(born, 0x5c21 + step)), w = search(r, (p) => of.every((c) => fits(p, c)), been, 60000) ?? search(r, (p) => of.every((c) => fits(p, c)), () => false, 60000)!;
  return { id: 's' + step, of, goal: SCRIPT[step]!.goal, step, w };
}
/** How many of a fixed handful of numbers fit. Too many and there’s nothing to look for; too few and there’s nothing but looking. */
const SAMPLE = Array.from({ length: 900 }, (_, i) => 10000 + ((i * 7919 + 1543) % 89999)).filter(ordinary);
export const rarity = (of: Clause[]): number => SAMPLE.reduce((n, s) => n + (of.every((c) => fits(profile(s), c)) ? 1 : 0), 0) / SAMPLE.length;
export interface Want { tools: Tool[]; finds: Biome[]; been: (n: number) => boolean; taken: Survey[] }
export function made(born: number, n: number, want: Want): Survey {
  const r = new Rng(hash32(born, 0x9e0 + n * 13)); let last: Survey | null = null;
  for (let k = 0; k < 60; k++) {
    const for_ = want.finds.length && r.chance(0.65) ? r.pick(want.finds) : undefined, w = search(r, (p) => (!for_ || p.biome === for_) && sealsOf(p).some((q) => want.tools.includes(OPENS[q])), want.been); if (w === null) continue;
    const p = profile(w), seal = r.pick(sealsOf(p).filter((q) => want.tools.includes(OPENS[q]))), open = r.chance(0.8), pool: Clause[] = [];
    if (p.law) pool.push('law:' + p.law, 'law:' + p.law); if (p.echo !== 'ordinary') pool.push('echo:' + p.echo, 'echo:' + p.echo); if (p.state !== 'village') pool.push('state:' + p.state, 'state:' + p.state); if (p.second) pool.push('seam', 'seam');
    pool.push('land:' + p.landform); if (SAY_SKY[p.weather]) pool.push('sky:' + p.weather); if (p.danger >= 6) pool.push('danger:' + Math.min(8, p.danger));
    const things = p.pois.filter((q) => SAY_POI[q] && q !== 'relay' && q !== 'garage'); for (const q of things) pool.push('poi:' + q);
    const of: Clause[] = for_ ? ['biome:' + for_] : []; if (open) of.push('seal:' + seal); else { if (!things.length) continue; of.push('poi:' + r.pick(things)); }
    for (const c of r.shuffle([...new Set(pool)])) { if (of.length >= 3 || of.includes(c)) continue; of.push(c); if (rarity(of) < 1 / 60) break; }
    const q: Survey = { id: 'm' + n, of, goal: open ? 'open' : 'stand', who: r.int(0, WHO.length - 1), w }, q2 = rarity(of);
    if (want.taken.some((x) => x.of.filter((c) => of.includes(c)).length > 1)) continue; last = q;
    if (q2 <= 1 / 30) return q;
  }
  return last ?? { id: 'm' + n, of: ['poi:ruins', 'law:lowgrav'], goal: 'stand', who: 0, w: 0 };
}
/** What each find still has to be brought from, for whoever is choosing where to send you. */
export const allFinds = FINDS.map((f) => f.biome);

// ---- half a number -----------------------------------------------------------------------------------------------------
export interface Sweep { lo: number; hi: number; fit: number }
/** Listens down every five-digit number that starts the way this one does. Wants enough of it to go on. */
export function sweep(of: Clause[], typed: string, wide: boolean): Sweep | null {
  const left = 5 - typed.length; if (!typed || typed[0] === '0' || left < 1 || left > (wide ? 3 : 2)) return null;
  const k = 10 ** left, lo = Number(typed) * k; let fit = 0; for (let n = lo; n < lo + k; n++) if (answers(n, of)) fit++;
  return { lo, hi: lo + k - 1, fit };
}
/** Where they’d start. True, and not the whole of it. */
export const startAt = (q: Survey): string => String(q.w).slice(0, 2);
/** Somewhere near here that fits, for a telescope that’s been told what to look for. */
export function nearest(of: Clause[], from: number, far = 400): number | null { for (let d = 1; d <= far; d++) for (const n of [from + d, from - d]) if (answers(n, of)) return n; return null; }

// ---- reading it back ------------------------------------------------------------------------------------------------------
const KINDS = new Set(['law', 'state', 'echo', 'poi', 'biome', 'land', 'sky', 'seam', 'danger', 'seal']);
export function mendSurveys(x: unknown): Surveys | undefined {
  if (!x || typeof x !== 'object') return undefined; const q = x as Partial<Surveys>, int = (n: unknown, d = 0) => (typeof n === 'number' && Number.isInteger(n) && n >= 0 ? n : d);
  const open = (Array.isArray(q.open) ? q.open : []).filter((s): s is Survey => !!s && typeof s === 'object' && typeof s.id === 'string' && s.id.length <= 12 && Array.isArray(s.of) && s.of.length > 0 && s.of.length <= 6 && s.of.every((c) => typeof c === 'string' && c.length <= 30 && KINDS.has(c.split(':')[0]!)) && Number.isInteger(s.w)).slice(0, OPEN_MAX);
  for (const s of open) { s.goal = s.goal === 'open' ? 'open' : 'stand'; if (s.step !== undefined && !SCRIPT[s.step]) delete s.step; if (s.who !== undefined) s.who = int(s.who) % WHO.length; if (s.seed !== undefined && !Number.isInteger(s.seed)) delete s.seed; if (s.goal === 'open' && !SEAL[sealIn(s) as SealKind]) s.goal = 'stand'; }
  const out: Surveys = { done: int(q.done), n: int(q.n), open, log: (Array.isArray(q.log) ? q.log : []).filter((n) => Number.isInteger(n)).slice(-LOG_MAX) };
  if (typeof q.at === 'string' && open.some((s) => s.id === q.at)) out.at = q.at; return out;
}
export const owned = (up: Record<string, true>): Tool[] => Object.keys(up).filter((k): k is Tool => isTool(k));

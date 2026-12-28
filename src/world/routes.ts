// Which numbers are a step apart. Two worlds are when one digit is all there is between them and they’ve something in common: a country, or a law.
// Nothing in here draws or remembers anything about you. Given the same two numbers it always finds the same way through.
import { Rng, hash32 } from '../engine/rng.ts';
import { BIOMES, LAWS, isListed, odd, profile, type Biome, type Law } from './profile.ts';

/** Routes keep to five digits. Changing one never takes you out of them, because the first is never a nought. */
export const LO = 10000, HI = 99999;
const LAW = Object.keys(LAWS) as Law[], TEN = [1, 10, 100, 1000, 10000] as const;

// ---- what two places have in common ----------------------------------------------------------------------------------
/** A country, the country it’s stitched to and a law, squeezed into one small number. Working out all of a world only to read three things off it is far too slow to do ten thousand times on a phone. */
const kept = new Int16Array(HI + 1);
/** Rolls the same dice as profile.ts, and stops as soon as it has these three. A test holds the two together. */
function lay(n: number): number {
  const had = kept[n]!; if (had) return had;
  const r = new Rng(hash32(n, 0xa11ce)), g = r.fork('geo'); r.fork('soc'); r.fork('misc'); const x = r.fork('extra'), a = Math.floor(g.next() * BIOMES.length); x.next();
  let b = -1, l = -1; if (x.chance(0.24)) { b = Math.floor(x.next() * (BIOMES.length - 1)); if (b >= a) b++; } if (x.chance(0.42)) l = Math.floor(x.next() * LAW.length);
  return (kept[n] = 0x4000 | a | (b + 1) << 4 | (l + 1) << 9);
}
export interface Lay { biome: Biome; second?: Biome; law?: Law }
export const layOf = (n: number): Lay => { const v = lay(n), b = v >> 4 & 31, l = v >> 9 & 31; return { biome: BIOMES[v & 15]!, ...(b ? { second: BIOMES[b - 1] } : {}), ...(l ? { law: LAW[l - 1] } : {}) }; };
export interface Shared { country?: Biome; law?: Law }
const meets = (p: number, q: number): boolean => { const a = p & 15, b = (p >> 4 & 31) - 1, c = q & 15, d = (q >> 4 & 31) - 1, l = p >> 9 & 31; return a === c || a === d || b === c || b >= 0 && b === d || l > 0 && l === (q >> 9 & 31); };
/** What the two of them share, or nothing at all. */
export function shared(a: number, b: number): Shared | null {
  const p = layOf(a), q = layOf(b), country = [p.biome, p.second].find((k) => k && (k === q.biome || k === q.second)), law = p.law && p.law === q.law ? p.law : undefined;
  return country || law ? { ...(country ? { country } : {}), ...(law ? { law } : {}) } : null;
}
/** Somewhere a route may go. Not a place with a story of its own, and not `not`, whatever that is. */
export const walkable = (n: number, not = -1): boolean => Number.isInteger(n) && n >= LO && n <= HI && n !== not && !isListed(n);
/** Which digit is different, counting from the left, if exactly one is. */
export function changed(a: number, b: number): number { const p = String(a), q = String(b); let at = -1; if (p.length !== q.length) return -1; for (let i = 0; i < p.length; i++) if (p[i] !== q[i]) { if (at >= 0) return -1; at = i; } return at; }
/** Every number that’s one digit away and has something in common. Lowest first. */
export function steps(n: number, not = -1): number[] {
  const out: number[] = [], me = lay(n);
  for (let i = 0; i < 5; i++) { const t = TEN[i]!, d = Math.floor(n / t) % 10; for (let k = i === 4 ? 1 : 0; k < 10; k++) if (k !== d) { const m = n + (k - d) * t; if (walkable(m, not) && meets(me, lay(m))) out.push(m); } }
  return out.sort((a, b) => a - b);
}

// ---- finding the way ---------------------------------------------------------------------------------------------------
/** The shortest way from one to the other, both ends included, or nothing if it’s further than `max`. Looks from both ends at once, which is a great deal less looking. */
export function solve(a: number, b: number, not = -1, max = 12): number[] | null {
  if (!walkable(a, not) || !walkable(b, not)) return null; if (a === b) return [a];
  const from = new Map<number, number>([[a, -1]]), to = new Map<number, number>([[b, -1]]); let A = [a], B = [b];
  const way = (m: number): number[] => { const l = [m]; for (let k = from.get(m)!; k >= 0; k = from.get(k)!) l.unshift(k); for (let k = to.get(m)!; k >= 0; k = to.get(k)!) l.push(k); return l; };
  for (let far = 1; far <= max && A.length && B.length; far++) {
    const fwd = A.length <= B.length, mine = fwd ? from : to, theirs = fwd ? to : from, next: number[] = []; let met = -1;
    for (const n of fwd ? A : B) for (const m of steps(n, not)) if (!mine.has(m)) { mine.set(m, n); next.push(m); if (theirs.has(m) && (met < 0 || m < met)) met = m; }
    if (met >= 0) return way(met); if (fwd) A = next; else B = next;
  }
  return null;
}
/** Everywhere that’s exactly so many steps off, and no fewer. */
export function ring(a: number, far: number, not = -1): number[] {
  const seen = new Set([a]); let l = [a]; for (let i = 0; i < far; i++) { const w: number[] = []; for (const n of l) for (const m of steps(n, not)) if (!seen.has(m)) { seen.add(m); w.push(m); } l = w; } return l;
}

// ---- making them up ------------------------------------------------------------------------------------------------------
export type Length = 'short' | 'plain' | 'long';
export interface Route { a: number; b: number; /** The fewest hops it can be done in. */ par: number; kind: Length; /** The quick way goes past somewhere that won’t settle. */ odd?: boolean }
export const PAR: Record<Length, number> = { short: 4, plain: 5, long: 6 };
/** How bad the first world and the last may be. What’s in between is up to whoever’s walking. */
const FIRST: Record<Length, number> = { short: 3, plain: 5, long: 7 }, LAST: Record<Length, [number, number]> = { short: [1, 6], plain: [2, 9], long: [5, 10] };
/** Deals one. It’s always been walked already, in here, so there’s always a way through. */
export function deal(r: Rng, kind: Length, not = -1): Route {
  for (let t = 0; t < 400; t++) {
    const a = r.int(LO, HI); if (!walkable(a, not) || odd(a)) continue; const p = profile(a); if (p.danger > FIRST[kind] || p.people < 2 || steps(a, not).length < 3) continue;
    const l = ring(a, PAR[kind], not); if (l.length < 12) continue;
    // Somewhere to arrive at: people in it, a needle that settles, and every digit you can manage different from the one you started with.
    for (let i = 0; i < 40; i++) { const b = r.pick(l); if (odd(b)) continue; const q = profile(b); if (q.people < 3 || q.danger < LAST[kind][0] || q.danger > LAST[kind][1]) continue; const n = [...String(a)].filter((d, k) => d !== String(b)[k]).length; if (n >= Math.min(4, PAR[kind] - 1)) return { a, b, par: PAR[kind], kind }; }
  }
  return { a: 41207, b: 68355, par: 9, kind };
}
/** One that ends at a number you’ve already got in mind, and starts five hops short of it. Nothing, if there’s nowhere good to set off from. */
export function towards(r: Rng, b: number, not = -1): Route | null {
  if (!walkable(b, not)) return null; const l = ring(b, PAR.plain, not); if (!l.length) return null;
  for (let i = 0; i < 400; i++) { const a = r.pick(l); if (odd(a) || steps(a, not).length < 3) continue; const p = profile(a); if (p.danger <= FIRST.plain && p.people >= 2) return { a, b, par: PAR.plain, kind: 'plain' }; }
  return null;
}
const dealt = new Map<string, Route>();
/** The one everybody gets today. Only ever different for somebody it would have taken somewhere they mustn’t be sent. */
export function daily(day: string, not = -1): Route {
  const key = `${day}:${not}`, had = dealt.get(key); if (had) return had; let k = 0x811c9dc5; for (const c of day) k = Math.imul(k ^ c.charCodeAt(0), 0x01000193);
  let q: Route | undefined; for (let i = 0; i < 6 && !q; i++) { const d = deal(new Rng(hash32(k, 0x10a9 + i)), hash32(k, 0x3c) % 3 ? 'plain' : 'long'), w = not < 0 ? null : solve(d.a, d.b, not); if (not < 0) q = d; else if (w) q = { ...d, par: w.length - 1 }; }
  q ??= deal(new Rng(hash32(k, 0x7e)), 'plain', not); dealt.set(key, q); return q;
}
/** Whether the quick way there goes past a number that won’t settle, a digit off. */
export function skirts(q: Route, not = -1): boolean { return !!solve(q.a, q.b, not)?.some((n) => steps(n, not).some(odd)); }
/** A way through from here to there that starts by going somewhere further on, for a stairway to come up in. */
export function ahead(n: number, to: number, not = -1): number | null { const w = solve(n, to, not); return !w || w.length < 4 ? null : w[2]!; }

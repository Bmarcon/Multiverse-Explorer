// Wires between the towns you woke. Goods, visitors, news, and somebody to stand next to you when there is trouble.
import { Rng, hash32 } from '../engine/rng.ts';
import { AID, ASK, BUILT, CRATE, FAR, FIRST, GONE, HEARD, MAP, NEWS, OVER } from '../content/lines.ts';
import { ITEMS } from '../content/items.ts';
import type { Person } from '../world/people.ts';
import type { Actor } from './actor.ts';
import { spot, put, words, doorOf } from './echoes.ts';
import { makeFolk } from './folk.ts';
import { G } from './game.ts';
import { enterGarage, roster } from './places.ts';
import * as S from './state.ts';
import { goods, word, type StockLine } from './talk.ts';

export const GOODS: Record<string, [string, string]> = { frost: ['frost', 'herb'], ash: ['ember', 'alloy'], verdant: ['resin', 'herb'], fungal: ['gel', 'herb'], glass: ['lens', 'copper'], drowned: ['battery', 'chitin'], meadow: ['resin', 'cloth'], crystal: ['rift', 'lens'], city: ['circuit', 'copper'], neon: ['circuit', 'battery'], reef: ['lens', 'gel'], autumn: ['ember', 'resin'], sky: ['cloth', 'copper'], bloom: ['resin', 'herb'], bone: ['bone', 'ichor'] };
export const ROOM = 3, ROOM_MAST = 5, EVERY = 3;
const links = (s = G.save): S.Link[] => s.links ?? [];
/** The other end of every line out of a town. */
export const linked = (n: number, s = G.save): number[] => links(s).flatMap(([a, b]) => (a === n ? [b] : b === n ? [a] : []));
export const joined = (a: number, b: number, s = G.save): boolean => links(s).some((l) => l[0] === Math.min(a, b) && l[1] === Math.max(a, b));
/** How many lines a town can hold. A mast that somebody has been heard on holds more. One that was never finished does not. Lines that are already up stay up either way. */
export const room = (n: number, s = G.save): number => (s.lives?.[n]?.id === 'mast' && s.lives[n]!.end === 'heard' ? ROOM_MAST : ROOM);
export const canLink = (a: number, b: number, s = G.save): boolean => a !== b && s.lit.includes(a) && s.lit.includes(b) && !joined(a, b, s) && linked(a, s).length < room(a, s) && linked(b, s).length < room(b, s) && links(s).length < S.LINKS_MAX;
/** Joins two towns. A story can do it whether or not there is a socket free. */
export function link(a: number, b: number, s = G.save): boolean {
  if (a === b || joined(a, b, s) || !s.lit.includes(a) || !s.lit.includes(b) || links(s).length >= S.LINKS_MAX) return false;
  (s.links ??= []).push([Math.min(a, b), Math.max(a, b), S.day(s)]); S.log(s, `${G.profile(a).name} and ${G.profile(b).name} are on the same line.`); G.toast(`${G.profile(a).name} · ${G.profile(b).name} · connected`, 62); return true;
}
export function unlink(a: number, b: number, s = G.save): void { s.links = links(s).filter((l) => !(l[0] === Math.min(a, b) && l[1] === Math.max(a, b))); if (!s.links.length) delete s.links; }
/** How much of the map is one piece: the most towns that can all hear each other. */
export function together(s = G.save): number { let best = 0; const seen = new Set<number>(); for (const n of s.lit) { if (seen.has(n)) continue; const q = [n]; seen.add(n); let k = 0; while (q.length) { const a = q.pop()!; k++; for (const b of linked(a, s)) if (!seen.has(b)) { seen.add(b); q.push(b); } } best = Math.max(best, k); } return best; }

/** A town with something that size asleep outside it is left alone. */
export const watched = (seed: number): boolean => { const r = G.save.lives?.[seed]; return r?.id === 'nest' && r.end === 'left'; };

/** Lives here, and is not somebody over for the day. */
export const local = (a: Actor): boolean => !!a.from && a.from.seed === G.seed;
/** The number a person goes by at home, for picking one of a few things to say and always the same one. A visitor’s own id has the town’s number in front of it, and some people have no number at all. */
export const number = (a: Actor): number => Number(/\d+$/.exec(a.from?.id ?? a.person?.id ?? '')?.[0] ?? 0);

// ---- people ------------------------------------------------------------------------------------------------------------
const here = (s: S.Save, seed: number, p: Person): boolean => { const m = s.worlds[seed]?.people[p.id]; return p.job !== 'child' && !m?.dead && !m?.away && !m?.moved && !m?.grudge; };
/** Whoever would pick up, which is whoever knows you best. */
export const voice = (seed: number, s = G.save): Person | undefined => roster(seed).filter((p) => here(s, seed, p)).sort((a, b) => (s.worlds[seed]?.people[b.id]?.rel ?? 0) - (s.worlds[seed]?.people[a.id]?.rel ?? 0))[0];
const wanted = (s: S.Save, seed: number, id: string): boolean => Object.entries(s.lives ?? {}).some(([k, r]) => !r.end && (Number(k) === seed && [r.d.a, r.d.b, r.d.c, r.d.d].includes(id) || r.d.to === seed && r.d.b2 === id)) || s.quests.some((q) => (q.state === 'active' || q.state === 'ready') && q.seed === seed && (q.who === id || q.to === id || !!q.suspects?.includes(id)));
/** On about half of all days, somebody from a joined town goes to see one of the others. The same save on the same day always agrees who. */
export function traveller(seed: number, s = G.save, day = S.day(s)): { p: Person; to: number } | undefined {
  const l = linked(seed, s); if (!l.length) return undefined; const r = new Rng(hash32(hash32(seed, day), 0x71a3)); if (!r.chance(0.55)) return undefined;
  const p = r.shuffle(roster(seed)).find((q) => here(s, seed, q) && !wanted(s, seed, q.id)); return p && { p, to: r.pick(l) };
}
const over = (seed: number, p: Person, at: { x: number; y: number }): Person => ({ ...p, id: `v${seed}_${p.id}`, from: { seed, id: p.id }, x: at.x, y: at.y, home: -1, ties: [], trades: false, canJoin: false, dispute: undefined, quest: undefined, indoors: false, still: false, title: `Visiting from ${G.profile(seed).name}` });
const fillIn = (t: string, a: number, b: number): string => words(t, { p: G.profile(a).name, q: G.profile(b).name, a: voice(a)?.name ?? 'somebody', b: voice(b)?.name ?? 'somebody' });
let guests: Actor[] = [];

/** Whoever is over for the day, whoever has gone, and what came with them. */
function arrive(): void {
  guests = []; if (G.kind !== 'world' || !G.save.lit.includes(G.seed)) return; const s = G.save, l = linked(G.seed), today = S.day(s), c = G.map.centre; if (!l.length) return;
  const gone = traveller(G.seed); if (gone) { const a = G.person(gone.p.id); if (a && a.team === 'folk' && !a.ally) { a.gone = true; const d = doorOf(gone.p), q = spot(d.x + 30, d.y - 6, 20, 90); if (q) put('pr_echo_4', q, { bw: 18, bh: 8, label: `${gone.p.name}’s door` }, fillIn(GONE[(G.seed + today) % GONE.length]!, G.seed, gone.to)); } }
  for (const n of l) { const t = traveller(n); if (!t || t.to !== G.seed || guests.length >= 2) continue; const q = G.map.nearestFree(c.x - 60 + guests.length * 110, c.y + 90, 9), a = makeFolk(over(n, t.p, q), q.x, q.y); a.tag = 'over'; G.actors.push(a); guests.push(a); }
  // One crate at a time by the board, from whoever's turn it is.
  const n = l[Math.floor(today / EVERY) % l.length]!, k = `crate:${n}`; if ((G.d!.opened[k] ?? 0) > today) return;
  const q = spot(c.x + 140, c.y - 10, 40); if (!q) return; const id = GOODS[G.profile(n).biome]![today % 2]!, p = put('pr_common_2', q, { bw: 28, bh: 12, label: `Crate from ${G.profile(n).name}` }, async () => {
    if ((G.d!.opened[k] ?? 0) > S.day(s)) return; await G.ui.say(null, fillIn(CRATE[(n + today) % CRATE.length]!, G.seed, n)); await G.ui.say(null, 'Most of it’s been handed out. There’s a parcel with your name on.'); G.d!.opened[k] = today + EVERY; p.sprite = 'pr_common_3'; p.label = undefined; G.sfx('open'); G.award(id, id === 'rift' || id === 'alloy' ? 1 : 2);
  }); G.map.block(p);
}
/** They were coming anyway. Up to two of them, from the other end of a line, ready for a fight. */
export function rally(from: number[], at: { x: number; y: number }, max = 2): Actor[] {
  const s = G.save, out: Actor[] = []; for (const n of from) { if (out.length >= max) break; const p = roster(n).filter((q) => here(s, n, q) && !G.actors.some((a) => a.from?.seed === n && a.from.id === q.id)).sort((a, b) => b.danger - a.danger)[0]; if (!p) continue;
    const q = G.map.nearestFree(at.x + (out.length ? 80 : -80), at.y + 50, 9), a = makeFolk({ ...over(n, p, q), danger: Math.max(5, p.danger) }, q.x, q.y); a.maxHp = a.hp = 90 + G.danger * 10; a.tag = 'over'; G.actors.push(a); G.addFx({ sprite: 'fx_12', x: q.x, y: q.y - 16, dur: 0.5, scale: 1 }); a.say(AID[(n + out.length) % AID.length]!, 3, 44); out.push(a); guests.push(a); }
  if (out.length) G.toast(`${out.map((a) => a.person!.name).join(' and ')} came down the line`, 54); return out;
}

// ---- what they say --------------------------------------------------------------------------------------------------------
/** What this town has heard from another. Things that happened there come before things that might have. */
export function heardFrom(a: number, b: number, k: number): string {
  const s = G.save, r = s.lives?.[b], far = r?.end ? FAR[`${r.id}:${r.end}`] : undefined, t = traveller(b), L = [...(t?.to === a ? [`${t.p.name}’s over from there today. Have you met ${t.p.name}? Go and say hello.`] : []), ...(far ? [far] : []), HEARD[(hash32(a, b) + k) % HEARD.length]!];
  return fillIn(L[k % L.length]!, a, b);
}
export function firstCall(a: number, b: number): { who: Person; seed: number; t: string }[] { const A = voice(a), B = voice(b); if (!A || !B) return []; return FIRST[(hash32(Math.min(a, b), Math.max(a, b)) >>> 3) % FIRST.length]!.map((t, i) => ({ who: i % 2 ? B : A, seed: i % 2 ? b : a, t: fillIn(t, a, b) })); }
/** `n|from|to|which`, the same shape as the other calls that are put together from their number. */
export function lineCall(id: string): { from: string; p: string; pitch: number; t: string[] } | undefined {
  if (id.startsWith('n0|')) { const n = Number(id.slice(3)), v = G.save.lit.includes(n) ? voice(n) : undefined; return v && { from: `${v.name}, ${G.profile(n).name}`, p: v.portrait, pitch: v.pitch, t: ASK.map((t) => fillIn(t, n, n)) }; }
  const [k, a, b, i] = id.split('|'), n = Number(a), m = Number(b), N = NEWS[Number(i)]; if (k !== 'n' || !N || !G.save.lit.includes(n) || !G.save.lit.includes(m)) return undefined; const v = voice(n); if (!v) return undefined;
  return { from: `${v.name}, ${G.profile(n).name}`, p: v.portrait, pitch: v.pitch, t: N.t.map((t) => fillIn(t, n, m)) };
}
/** Every few days somebody on the line rings home about nothing in particular. */
export function chat(s = G.save): string | undefined {
  const l = links(s), today = S.day(s), last = Number(s.story.lineDay ?? -9); if (!l.length || today - last < 4) return undefined;
  const r = new Rng(hash32(s.zero, hash32(today, 0x1b7))), n = Number(s.story.lineN ?? 0), q = r.pick(l), [a, b] = r.chance(0.5) ? [q[0], q[1]] : [q[1], q[0]]; s.story.lineDay = today; s.story.lineN = n + 1; return `n|${a}|${b}|${n % NEWS.length}`;
}

// ---- the map on the wall ------------------------------------------------------------------------------------------------
/** Where the bulb for the nth town goes, from 0 to 1 each way. They only ever get added to, so nobody's bulb moves. */
export function bulb(i: number): [number, number] { const h = (n: number, b: number) => { let f = 1, r = 0; for (n = n + 1; n > 0; n = Math.floor(n / b)) { f /= b; r += f * (n % b); } return r; }; return [h(i, 2), h(i, 3)]; }
export const mapLine = (): string => { const n = together(); return [...MAP].reverse().find(([k]) => n >= k)![1]; };
/** Asked for by a town, built the next time your hands are free, and there from then on. `story.lines`: 1 they have rung, 2 you have heard, 3 it is up. */
export async function wire(): Promise<void> {
  const s = G.save; if (building || s.story.lines !== 2 || G.kind !== 'garage' || G.busy || G.dead || s.story.greyFight) return; building = true; G.busy++;
  try { await G.ui.fade(true); s.story.lines = 3; s.clock += 60; const { x, y } = G.player; enterGarage(x, y); await G.ui.fade(false); G.sfx('craft'); for (const t of BUILT) await G.ui.say(null, t); G.persist(); } finally { G.ui.endTalk(); G.busy--; building = false; }
}
let building = false;
/** Two people who have never met, saying hello. */
export async function introduce(a: number, b: number): Promise<void> { G.sfx('dial'); for (const l of firstCall(a, b)) await G.ui.say({ name: `${l.who.name}, ${G.profile(l.seed).name}`, portrait: l.who.portrait, pitch: l.who.pitch }, l.t); G.ui.endTalk(); }

let asked = 0;
export function initLines(): void {
  G.hooks.enter.push(arrive); G.hooks.end.push(() => { guests = []; building = false; });
  const was = word.topics;
  word.topics = (a, say) => {
    const out = was(a, say); if (G.kind !== 'world' || !a.person || a.ally || a.tag === 'crew' || a.person.story || !G.save.lit.includes(G.seed)) return out;
    if (a.tag === 'over') return [{ t: 'How are you finding it?', tag: 'talk', run: async () => { await say(fillIn(OVER[(asked++ + S.day(G.save)) % OVER.length]!, G.seed, a.from!.seed)); } }, ...out];
    const l = linked(G.seed); if (!l.length || a.from?.seed !== G.seed) return out; const n = l[(S.day(G.save) + number(a)) % l.length]!;
    return [...out, { t: `What’s the news from ${G.profile(n).name}?`, tag: 'talk', run: async () => { await say(heardFrom(G.seed, n, asked++)); } }];
  };
  goods.f = (): StockLine[] => (G.kind === 'world' ? linked(G.seed).flatMap((n) => { const id = GOODS[G.profile(n).biome]![0]; return [{ id, n: 2, price: Math.round(ITEMS[id]!.price * 0.9) }]; }) : []).filter((x, i, l) => l.findIndex((y) => y.id === x.id) === i);
}

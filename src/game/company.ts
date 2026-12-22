// The four of them notice things. Some of it is said in passing, and some of it waits until you have a minute. At home they get on with each other whether or not you are listening.
import { dist } from '../engine/math.ts';
import { hash32 } from '../engine/rng.ts';
import { FOUR, MUG, PAIRS, REACTIONS, type Beat, type Facts, type Four, type Happening, type Pal, type Reaction } from '../content/company.ts';
import type { Actor } from './actor.ts';
import { crewOf } from './crew.ts';
import { mood, now, told, type DeedKind } from './deeds.ts';
import { clearBubbles, dog, hearing, witness } from './folk.ts';
import { G } from './game.ts';
import { album, room } from './home.ts';
import * as S from './state.ts';
import { word, type Topic } from './talk.ts';

const BY = new Map(REACTIONS.map((r) => [r.id, r])), OF = Object.fromEntries(FOUR.map((k) => [k, REACTIONS.filter((r) => r.who === k).sort((a, b) => b.pri - a.pri)])) as Record<Four, Reaction[]>;
const four = (c?: S.Companion): c is S.Companion & { story: Four } => !!c?.story && (FOUR as readonly string[]).includes(c.story);

// ---- what has been said ---------------------------------------------------------------------------------------------
// Days are kept one too many, so that the first day is not nothing. Below nothing means it has happened and they have not had a chance to bring it up.
const day1 = (s: S.Save) => now(s) + 1;
const at = (s: S.Save, id: string) => s.said?.[id] ?? 0;
export function mark(s: S.Save, id: string, owed = false): void { const l = (s.said ??= {}); l[id] = owed ? -day1(s) : day1(s); }
/** Nothing is said twice by accident. */
const fresh = (s: S.Save, r: Reaction): boolean => { const d = at(s, r.id); return d <= 0 || r.every !== undefined && day1(s) - d >= r.every; };

// ---- what there is to go on ------------------------------------------------------------------------------------------
export function facts(c: S.Companion, x = ''): Facts {
  const s = G.save, home = G.kind === 'garage', out = G.kind === 'world' || G.kind === 'interior', d = out ? s.worlds[G.seed] : undefined, L = home ? [] : G.people.filter((p) => !p.id.startsWith('guest'));
  return {
    s, q: s.story, c, x, home, seed: home ? -1 : G.seed, prof: out ? G.prof : null, room: G.kind === 'interior' ? G.inside?.building.role ?? 'house' : G.deep ? 'deep' : '',
    people: L.length, dead: L.filter((p) => d?.people[p.id]?.dead).length, feared: !!d && mood(d.deeds ?? [], now(s)).standing === 'feared',
    hour: G.hour, dog: !!s.dog && !!dog(), wet: home && room.on && (room.sky === 'rain' || room.sky === 'storm'), radio: home && room.on && room.radio && !s.story.radioOff,
    photos: home && room.on ? album(s).filter((p) => p.seed !== -1).length : 0, lines: S.pledgedWorlds(s),
    alive: (seed, id) => !s.worlds[seed]?.people[id]?.dead,
  };
}
/** Everybody who could speak up here: whoever is walking with you, or all of them at home. */
export function here(): { a: Actor; c: S.Companion & { story: Four } }[] {
  if (G.kind === 'garage') return G.actors.flatMap((a) => { const c = a.tag === 'crew' && !a.gone ? crewOf(a) : undefined; return four(c) ? [{ a, c }] : []; });
  if (G.kind !== 'world' && G.kind !== 'interior') return [];
  for (const a of G.actors) if (a.ally && !a.gone && a.tag !== 'guest' && a.downT <= 0) { const c = crewOf(a); if (four(c)) return [{ a, c }]; }
  return [];
}
const can = (r: Reaction, f: Facts): boolean => fresh(f.s, r) && (!r.on || !!r.word && at(f.s, r.id) < 0) && r.when(f);
/** The thing they most want to talk to you about. */
export function wants(c: S.Companion): Reaction | undefined { if (!four(c)) return undefined; const f = facts(c); return OF[c.story].find((r) => r.word && can(r, f)); }

// ---- the state of the moment --------------------------------------------------------------------------------------------
let place = '', stay = 0, said = 0, calm = 0, gap = 0, hold = 0, slow = 0, asking: { id: string; key: string } | null = null, shown = new Set<string>();
let soon: { r: Reaction; c: string; x: string; t: number } | null = null, queue: { key: string; l: string[]; emote?: number; t: number } | null = null;
let talk: { pair: string; n: number; b: Beat; i: number; t: number } | null = null, after: Beat['join'][] = [];
const GAP = 75, REST = 100, FEW = 3;
const key = (c: S.Companion) => `${c.seed}:${c.id}`;
function clear(): void { hearing.on = false; stay = said = calm = slow = 0; asking = null; soon = null; queue = null; talk = null; after = []; shown = new Set(); }
/** Which of them has a mark over their head. */
export const asks = (a: Actor): boolean => !!asking && !!a.from && asking.key === `${a.from.seed}:${a.from.id}`;

/** Something happened in front of them. True if one of the four will have something to say about it. */
export function happen(on: Happening, x = ''): boolean {
  const q = here()[0]; if (!q || G.kind === 'garage') return false;
  const f = facts(q.c, x), l = OF[q.c.story].filter((r) => r.on === on && fresh(f.s, r) && r.when(f)), w = l.find((r) => r.word), r = l.find((z) => !z.word);
  if (w && at(f.s, w.id) >= 0) mark(f.s, w.id, true);
  if (!w && r && (!soon || soon.r.pri <= r.pri)) soon = { r, c: key(q.c), x, t: 18 };
  return !!w || !!r;
}
/** Out loud, a sentence at a time, without stopping you. */
const secs = (t: string) => (t ? 1.5 + t.length * 0.052 : 1.7);
function remark(a: Actor, c: S.Companion, r: Reaction, x = ''): void {
  const f = facts(c, x), l = typeof r.lines === 'function' ? r.lines(f) : r.lines;
  mark(f.s, r.id); if (r.rel && a.mem) S.addRel(a.mem, r.rel);
  a.say(l[0]!, secs(l[0]!), r.emote); queue = l.length > 1 ? { key: key(c), l: l.slice(1), t: secs(l[0]!) + 0.3 } : null; gap = GAP; said++;
}
async function sit(a: Actor, say: (t: string, emote?: number) => Promise<void>): Promise<boolean> {
  const c = crewOf(a), r = c && wants(c); if (!c || !r) return false;
  const f = facts(c), tell = async (l: string[]) => { for (const [i, t] of l.entries()) await (t.startsWith('(') ? G.ui.say(null, t.slice(1, -1)) : say(t, i ? undefined : r.emote)); };
  await tell(typeof r.lines === 'function' ? r.lines(f) : r.lines);
  const A = typeof r.ask === 'function' ? r.ask(f) : r.ask; let rel = r.rel ?? 0;
  if (A) { const k = Math.max(0, await G.ui.choose(A.map((q) => ({ t: q.t, tag: 'talk' })))); await tell(A[k]!.say); rel += A[k]!.rel ?? 2; }
  // Only now, so that closing the game half way through means they will start again.
  mark(f.s, r.id); if (rel && a.mem) S.addRel(a.mem, rel);
  asking = null; hold = REST; gap = Math.max(gap, GAP); return true;
}

// ---- each other ------------------------------------------------------------------------------------------------------------
const beats = (s: S.Save, p: string) => { let n = 0; while (PAIRS[p]![n] && at(s, `${p}.${n}`) > 0) n++; return n; };
const pal = (id: Pal): Actor | undefined => (id === 'crumb' ? (G.save.dog && G.save.story.walkies ? dog() : undefined) : here().find((q) => q.c.story === id)?.a);
/** Whose turn it is today. The two who have said least to each other go first. */
export function turn(s: S.Save): { pair: string; n: number; b: Beat } | null {
  const today = Math.floor(day1(s)); let last = 0;
  for (const p of Object.keys(PAIRS)) for (let n = 0; n < PAIRS[p]!.length; n++) last = Math.max(last, Math.floor(at(s, `${p}.${n}`)));
  if (last >= today) return null;
  const l = Object.keys(PAIRS).flatMap((pair, i) => { const n = beats(s, pair), b = PAIRS[pair]![n], [x, y] = pair.split('+') as [Pal, Pal]; return b && (!b.when || b.when(s)) && pal(x) && pal(y) ? [{ pair, n, b, k: n * 1000 + (hash32(today, i) % 1000) }] : []; });
  return l.sort((a, b) => a.k - b.k)[0] ?? null;
}
function chat(dt: number): void {
  const q = talk; if (!q || G.busy) return;
  if ((q.t -= dt) > 0) return;
  const b = q.b.say[q.i]; if (!b) { if (q.b.join) after.push(q.b.join); talk = null; gap = GAP; return; }
  const [who, t, emote] = b, a = pal(who), o = pal(q.pair.split('+').find((k) => k !== who) as Pal); if (!a || !o) { talk = null; return; }
  if (!q.i) { clearBubbles(); mark(G.save, `${q.pair}.${q.n}`); said++; }
  a.face(o.x, o.y); if (o.tag !== 'crumb' || o.still) o.face(a.x, a.y);
  if (who === 'crumb') G.sfx('bark', a.x, a.y, 0.5);
  a.say(t, secs(t), emote); q.t = secs(t) + 0.25; q.i++;
}
/** Something you can bring up about what you overheard. */
function overheard(a: Actor, say: (t: string, emote?: number) => Promise<void>): Topic[] {
  const c = crewOf(a); return after.flatMap((j) => (j && j.who === c?.story ? [{ t: j.t, tag: 'talk' as const, run: async () => { after = after.filter((q) => q !== j); for (const t of j.say) await say(t); } }] : []));
}
/** Where the blue mug has got to. */
export function mug(s: S.Save): { corner: Four; note: string } | null {
  let best = 0, m: { corner: Four; note: string } | null = null;
  for (const [id, corner, note] of MUG) { const d = at(s, id); if (d > 0 && d >= best && s.crew.some((c) => c.story === corner)) { best = d; m = { corner, note }; } }
  return m;
}
export const heard = (s: S.Save, id: string): boolean => at(s, id) > 0;

function tick(dt: number): void {
  if (!G.player || !G.map) return;
  const p = G.kind === 'garage' ? 'home' : G.kind === 'world' || G.kind === 'interior' ? `w${G.seed}` : G.kind;
  if (p !== place) { place = p; clear(); gap = Math.min(gap, 12); }
  stay += dt; gap -= dt; hold -= dt; slow -= dt;
  const busy = !!G.busy || G.dead || G.ringOpen; calm = busy || G.inCombat() ? 0 : calm + dt;
  if (soon && !busy && !G.inCombat() && (soon.t -= dt) <= 0) soon = null;
  if (calm <= 0) { if (G.inCombat()) { asking = null; queue = null; } return; }
  if (queue && (queue.t -= dt) <= 0) { const q = queue, a = here().find((z) => key(z.c) === q.key)?.a, t = q.l.shift()!; if (a) a.say(t, secs(t)); q.t = secs(t) + 0.3; if (!q.l.length || !a) queue = null; }
  if (talk) { chat(dt); return; }
  hearing.on = false;
  if (slow > 0) return;
  slow = 0.4;
  const L = here();
  // One of them at a time, and never straight after the last.
  if (!asking || !L.some((q) => key(q.c) === asking!.key && wants(q.c)?.id === asking!.id)) {
    asking = null;
    if (hold <= 0 && stay > 2 && calm > 1.5) { const w = L.flatMap((q) => { const r = wants(q.c); return r ? [{ q, r }] : []; }).sort((a, b) => b.r.pri - a.r.pri)[0]; if (w) { asking = { id: w.r.id, key: key(w.q.c) }; if (!shown.has(w.r.id)) { shown.add(w.r.id); G.toast(`${w.q.c.name} wants a word`, 49); } } }
  }
  if (queue) return;
  if (soon) { const q = L.find((z) => key(z.c) === soon!.c), r = soon.r; if (q && calm > 0.8 && !q.a.bubble && dist(q.a.x, q.a.y, G.player.x, G.player.y) < 260) { const x = soon.x; soon = null; if (fresh(G.save, r)) remark(q.a, q.c, r, x); } return; }
  if (G.kind === 'garage') {
    if (said || stay < 4 || !G.save.story.gun) return;
    const t = turn(G.save); if (t) { talk = { ...t, i: 0, t: 0 }; hearing.on = true; return; }
  }
  if (gap > 0 || calm < 4 || stay < (G.kind === 'garage' ? 7 : 9) || said >= (G.kind === 'garage' ? 1 : FEW)) return;
  const l = L.flatMap(({ a, c }) => { if (a.bubble || asks(a) || dist(a.x, a.y, G.player.x, G.player.y) > 170 && G.kind !== 'garage') return []; const f = facts(c), r = OF[c.story].find((z) => !z.word && !z.on && can(z, f)); return r ? [{ a, c, r }] : []; }).sort((x, y) => y.r.pri - x.r.pri)[0];
  if (l) remark(l.a, l.c, l.r);
}
const HEAR: Partial<Record<DeedKind, Happening>> = { spare: 'spare', kill: 'kill', lit: 'lit', raid: 'raid', guardian: 'guardian', rob: 'rob', dispute: 'dispute' };
export function initCompany(): void {
  witness.f = happen;
  told.f = (seed, k, x) => { const h = HEAR[k]; if (h && G.player && G.kind !== 'garage' && seed === G.seed) happen(h, x ?? ''); };
  word.f = sit; word.topics = overheard;
  G.hooks.tick.push(tick);
  G.hooks.end.push(() => { clear(); place = ''; gap = hold = 0; });
}
/** For tests and for looking at. */
export const company = { reactions: REACTIONS, by: BY, pairs: PAIRS, state: () => ({ asking, talk: talk && { pair: talk.pair, n: talk.n, i: talk.i }, soon: soon?.r.id, gap, hold, said }), ready: () => { gap = hold = 0; said = 0; stay = Math.max(stay, 20); calm = Math.max(calm, 10); slow = 0; } };

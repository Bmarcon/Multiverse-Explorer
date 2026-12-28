// The Long Way Home. Two numbers, and a way between them that changes a digit at a time. While you’re on it the gun won’t take you home for nothing.
// All of it lives in one record on the save, `s.route`, which is there while you’re walking and gone when you’re not. Nothing in the rest of the game changes while it’s missing.
import { Rng, hash32 } from '../engine/rng.ts';
import { dist } from '../engine/math.ts';
import { ITEMS } from '../content/items.ts';
import { CHALK, LETTER, LENGTH, NOTES, OPINION, STRANGE, TODAY } from '../content/routes.ts';
import { POI_NAME } from '../content/voices.ts';
import { FlowField, type GameMap, type Prop } from '../world/map.ts';
import { odd } from '../world/profile.ts';
import { ahead, changed, daily, deal, shared, solve, skirts, steps, walkable, type Length, type Route, type Shared, LO, towards } from '../world/routes.ts';
import { altName } from '../world/variants.ts';
import { crewOf } from './crew.ts';
import { today } from './daily.ts';
import { told, type DeedKind } from './deeds.ts';
import { activeCompanion } from './folk.ts';
import { deepKey } from './foes.ts';
import { G } from './game.ts';
import { loot, propHooks, spill } from './interact.ts';
import { GARAGE, detour, fallen, startRecall, travel } from './places.ts';
import { later } from './combat.ts';
import { handle } from './pocket.ts';
import * as S from './state.ts';
import { leaveAjar, pack, ready } from './wedge.ts';

/** The most a world has to give, and what it takes to get the first and then the second. */
export const EACH = 2, NEEDS = [6, 15] as const, START = 1;
/** It takes twice as much to hold a door on a number the needle won’t settle on. */
export const STRANGE_COST = 2;
const HELP: Partial<Record<DeedKind, number>> = { task: 5, raid: 6, cart: 4, mend: 3, dispute: 5, spare: 2, amend: 3, lit: 9, camp: 2, respect: 2 };

export const walking = (s = G.save): S.Walk | undefined => s?.route;
/** Everything on it so far, in the order you came to it. */
const last = (r: S.Walk): number => r.on[r.on.length - 1]!;
export const hops = (r: S.Walk): number => r.on.length - 1;

// ---- the rack ------------------------------------------------------------------------------------------------------------
/** Not until you’ve been about a bit, and have something on the gun that can tell one place from another. */
export const open = (s = G.save): boolean => !!s.story.gun && s.act >= 2 && S.scanLevel(s) >= 1 && S.visited(s) >= 5;
/** Why now isn’t the time, if it isn’t. */
export function notNow(s = G.save): string | undefined {
  const q = s.story;
  if (q.call && !q.quietDone) return 'Hollowmere’s waiting for you. The cards will keep.';
  if (q.greyFight || s.act === 3 && q.blood && !q.benchTalk) return 'There’s somebody in your garage. The cards will keep.';
  return undefined;
}
export interface Card extends Route { /** Which place on the rack it came from. The last is today’s. */ at: number; day?: string; best?: number; /** Where somebody’s cousin went. */ cousin?: true }
const KINDS: Length[] = ['short', 'plain', 'long'];
/** What’s on the rack. A card stays until it’s been walked, or you ask for another. */
export function cards(s = G.save): Card[] {
  const n = s.routes?.dealt ?? [], day = today();
  const l: Card[] = KINDS.map((k, i) => ({ ...rackCard(s.born | 0, i, n[i] ?? 0, k, s.zero), at: i }));
  l.push({ ...daily(day, s.zero), at: 3, day, ...(s.routes?.day === day && s.routes.best ? { best: s.routes.best } : {}) });
  const q = s.rumour; if (q && q.n >= LO && q.got.length >= 5) { const key = `cousin:${q.n}:${s.zero}`; let c = kept.get(key); if (!c) { const d = towards(new Rng(hash32(q.n, 0xc051)), q.n, s.zero); if (d) kept.set(key, (c = d)); } if (c) l.push({ ...c, at: 3, cousin: true }); }
  return l;
}
const kept = new Map<string, Route>();
/** The middling card goes past somewhere strange if there’s one like that to be had. The other two are left to luck. */
function rackCard(born: number, i: number, n: number, k: Length, zero: number): Route {
  const key = `${born}:${i}:${n}:${zero}`; let q = kept.get(key); if (q) return q; const h = hash32(hash32(born, 0x10ca + i), n);
  for (let t = 0; t < (k === 'plain' ? 8 : 1); t++) { const d = deal(new Rng(t ? hash32(h, t) : h), k, zero), odd = skirts(d, zero); q ??= d; if (odd) { q = { ...d, odd }; break; } }
  kept.set(key, q!); return q!;
}
export function another(i: number, s = G.save): void { const q = (s.routes ??= { done: 0, dealt: [0, 0, 0] }); if (i < 3) q.dealt[i] = (q.dealt[i] ?? 0) + 1; }

/** Sets off. The ring takes you to the first of the two, and nothing before that has changed. */
export async function setOff(c: Card): Promise<void> {
  const s = G.save, no = notNow(s); if (s.route || no || G.kind !== 'garage') { if (no) G.toast(no, 38); return; }
  const had: Record<string, number> = {}; for (const x of s.bag) if (x) had[x.id] = (had[x.id] ?? 0) + x.n;
  s.route = { a: c.a, b: c.b, par: c.par, at: c.at, on: [c.a], from: {}, ch: START, got: {}, had, cr: s.credits, found: {}, pack: [...ready(s)], ...(c.day ? { day: c.day } : {}) };
  S.log(s, `Set off from ${c.a} to ${c.b}, a digit at a time.`);
  await travel(c.a);
}

// ---- the next step ----------------------------------------------------------------------------------------------------------
export interface Way { n: number; /** What the two have in common. Nothing, if it’s only the way you came. */ why: Shared | null; back: boolean; been: boolean; strange: boolean; cost: number; end: boolean }
/** Everywhere the needle will catch from here, the way you came included. Anywhere you’ve already been on this route costs nothing: the door’s still warm. */
export function ways(s = G.save): Way[] {
  const r = s.route; if (!r) return []; const here = last(r), back = r.from[here], l = steps(here, s.zero); if (back !== undefined && !l.includes(back)) l.push(back);
  return l.map((n) => { const been = r.on.includes(n), strange = !!G.profile(n).rare; return { n, why: shared(here, n), back: n === back, been, strange, cost: been ? 0 : strange ? STRANGE_COST : 1, end: n === r.b }; });
}
export const short = (w: Way, s = G.save): string | undefined => (w.cost > (s.route?.ch ?? 0) ? (w.cost > 1 ? 'Needs two charges' : 'Needs a charge') : undefined);
/** What’s after that one. A good scanner can see round one corner. */
export const beyond = (n: number, s = G.save): number[] => { const here = s.route ? last(s.route) : -1; return steps(n, s.zero).filter((m) => m !== here); };
/** Which door was dialled and what it costs, from when it’s fired until you’ve gone through. Anything else that takes you somewhere is free. */
let paid: { n: number; cost: number } | null = null;
export function step(n: number): void {
  const w = ways().find((q) => q.n === n), no = w ? short(w) : 'The needle won’t catch on that from here'; if (!w || no) { G.sfx('uiBad'); G.toast(no!, 62); return; }
  paid = { n, cost: w.cost }; startRecall(n);
}

// ---- charges ------------------------------------------------------------------------------------------------------------------
/** How far you’ve got towards the next one here, from nothing to one, or nothing left to earn. */
export function filling(s = G.save): number | null {
  const r = s.route; if (!r) return null; const p = r.got[last(r)] ?? 0; for (let i = 0; i < EACH; i++) if (p < NEEDS[i]!) return (p - (NEEDS[i - 1] ?? 0)) / (NEEDS[i]! - (NEEDS[i - 1] ?? 0)); return null;
}
/** You’ve done something here. Each world has two charges in it and no more, however long you stay. */
export function earn(n: number): void {
  const s = G.save, r = s.route; if (!r || G.kind === 'garage' || G.kind === 'citadel' || G.seed !== last(r)) return;
  const was = r.got[G.seed] ?? 0, now = Math.min(NEEDS[EACH - 1]!, was + n); r.got[G.seed] = now;
  for (let i = 0; i < EACH; i++) if (was < NEEDS[i]! && now >= NEEDS[i]!) { r.ch++; const p = G.player; G.sfx('upgrade'); G.float(p.x, p.y - 52, 'Charged', '#8ff5e4', true); G.sparks(p.x, p.y - 20, 16, '#4fe8d0', 90, -40); G.toast(i + 1 < EACH ? `The gun’s got a charge in it · ${r.ch}` : `Another charge · ${r.ch}. That’s all there is here`, 62); }
}

// ---- what you stand to lose ---------------------------------------------------------------------------------------------------
export interface Haul { items: { id: string; n: number; lose: number }[]; credits: number; fee: number }
/** What you’ve picked up since you set off and still have, and which half of it stays behind. Never anything you started with, and never anything on your key ring. */
export function haul(s = G.save): Haul {
  const r = s.route; if (!r) return { items: [], credits: 0, fee: 0 };
  const l = Object.entries(r.found).map(([id, n]) => ({ id, n: Math.min(n, Math.max(0, S.count(s, id) - (r.had[id] ?? 0))), lose: 0 })).filter((q) => q.n > 0 && ITEMS[q.id] && ITEMS[q.id]!.kind !== 'key' && q.id !== 'anchor').sort((a, b) => ITEMS[a.id]!.price - ITEMS[b.id]!.price || (a.id < b.id ? -1 : 1));
  // Odd ones take turns, starting with the one you’d miss least.
  let odd1 = true; for (const q of l) { q.lose = Math.floor(q.n / 2); if (q.n % 2) { if (odd1) q.lose++; odd1 = !odd1; } }
  const credits = Math.max(0, s.credits - r.cr); return { items: l, credits, fee: Math.floor(credits / 2) };
}
/** Anything you’ve folded up on the way gets out if you don’t walk the rest of it. */
export const strayed = (s = G.save): S.Kept[] => (s.route ? (s.pocket ?? []).filter((q) => q.way) : []);
function shed(s: S.Save): S.Slot[] { const h = haul(s), l = h.items.filter((q) => q.lose > 0).map((q) => ({ id: q.id, n: q.lose })); for (const q of l) S.take(s, q.id, q.n); s.credits -= h.fee; if (s.pocket) { s.pocket = s.pocket.filter((q) => !q.way); if (!s.pocket.length) delete s.pocket; } return l; }
const amount = (l: S.Slot[], fee: number): string => { const n = l.reduce((k, q) => k + q.n, 0); return [n ? `${n} thing${n > 1 ? 's' : ''}` : '', fee ? `${fee} credits` : ''].filter(Boolean).join(' and '); };

/** Home, now, from wherever you are. It costs half of what you’ve found, and it always works. */
export async function callIn(): Promise<void> {
  const s = G.save, r = s.route; if (!r || G.busy || G.dead) return;
  const fee = haul(s).fee, l = shed(s); delete s.route; paid = null; if (G.d) delete G.d.left;
  S.log(s, `Called it in after ${hops(r)} hop${hops(r) === 1 ? '' : 's'}, ${r.on.length > 1 ? `at ${last(r)}` : 'before I’d started'}.`);
  await travel(GARAGE); if (G.d) G.persist();
  G.toast(l.length || fee ? `Called it in · left ${amount(l, fee)} behind` : 'Called it in · nothing to leave behind', 62);
}
/** You’ve fallen on the way. It costs what calling it in would have. Half of that’s lying where you were, if you want to go back for it. */
function fell(): { lost: S.Slot[]; fee: number; say: string } | null {
  const s = G.save, r = s.route; if (!r) return null; const fee = haul(s).fee, l = shed(s); delete s.route; paid = null;
  S.log(s, `Didn’t get to ${r.b}. Got as far as ${last(r)}.`);
  return { lost: l.map((q) => ({ id: q.id, n: Math.floor(q.n / 2) })).filter((q) => q.n > 0), fee, say: `The safety fires. You come round on the garage floor, five hours later. ${l.length || fee ? 'Half of what you’d found is still out there.' : 'You hadn’t found much, so you haven’t lost much.'} That’s the end of the route.` };
}

// ---- getting there -----------------------------------------------------------------------------------------------------------------
/** What a world adds to what’s waiting at the end. The worse it is, the more they want to know about it. */
export const worth = (danger: number): number => 14 + danger * 9;
export interface Prize { credits: number; items: S.Slot[] }
export function prize(r: S.Walk): Prize {
  const seen = [...new Set(r.on)], d = seen.map((n) => G.profile(n).danger), hard = d.filter((x) => x >= 7).length, sum = d.reduce((a, b) => a + b, 0);
  return { credits: 60 + r.par * 12 + d.slice(1).reduce((a, x) => a + worth(x), 0), items: [{ id: 'rift', n: 2 + Math.floor(sum / 9) }, { id: 'alloy', n: 1 + Math.floor(sum / 12) }, ...(hard ? [{ id: 'null', n: Math.min(2, hard) }] : [])] };
}
/** Today’s pays the first time. After that it’s only for the count. */
export interface Walked { a: number; b: number; on: number[]; par: number; prize: Prize; day?: string; best?: number; plan?: boolean; done: number }
/** What there is to show for the last one, until it’s been looked at. */
let shown: Walked | null = null;
/** You’re there. It’s all yours from this moment, whatever happens to the phone. */
function finish(s: S.Save, r: S.Walk): void {
  const q = (s.routes ??= { done: 0, dealt: [0, 0, 0] }), again = !!r.day && q.day === r.day, p = again ? { credits: 0, items: [] } : prize(r), n = hops(r); delete s.route; paid = null; q.done++;
  s.credits += p.credits; for (const x of p.items) S.deliver(s, x.id, x.n);
  if (r.day) { if (q.day !== r.day) { q.day = r.day; q.best = n; } else q.best = Math.min(q.best ?? n, n); } else another(r.at, s);
  const plan = q.done >= 3 && !s.story.plan_wedge2 && !!s.up.wedge; if (plan) s.story.plan_wedge2 = 1;
  shown = { a: r.a, b: r.b, on: r.on, par: r.par, prize: p, done: q.done, ...(r.day ? { day: r.day, best: q.best } : {}), ...(plan ? { plan } : {}) };
  S.log(s, `Walked from ${r.a} to ${r.b} in ${n}. It can be done in ${r.par}.`);
}
/** Put up once the lights have come back on. */
async function show(): Promise<void> {
  const w = shown; if (!w) return; shown = null; G.busy++;
  try { G.sfx('level'); G.fame(8 + w.par * 2); await G.ui.open('walked', w); if (w.plan) { await G.ui.say(null, 'There’s something tucked behind the last card. It’s a drawing of two doors, both a bit open, with a line where they overlap and the word “Careful”.'); G.toast('Drawings · Second Hinge. Build it at the bench.', 31); } } finally { G.ui.endTalk(); G.busy--; }
  G.persist();
}
/** Somewhere new. The hop’s counted here and nowhere else, so that it’s true however you came. */
function arrive(): void {
  const s = G.save, r = s.route; if (!r || G.kind !== 'world') return; const n = G.seed, was = last(r);
  if (n !== was) {
    if (!walkable(n, s.zero)) { delete s.route; paid = null; G.toast('You’ve come off the route. You keep what you’ve found', 62); return; }
    const been = r.on.includes(n); if (paid?.n === n) r.ch = Math.max(0, r.ch - paid.cost); paid = null; r.on.push(n); if (!been) r.from[n] = was;
    if (n === r.b) { finish(s, r); const up = (): void => { if (G.busy) later(0.6, up); else void show(); }; later(1.1, up); return; }
    if (!been && !G.resumed) { chalk = 3.4; opine = hops(r) > 1 && (hops(r) + n) % 2 === 0 ? 5 : 0; }
  } else if (!G.resumed && r.on.length === 1) chalk = 3.4;
  if (!G.map.loop) lay();
}

// ---- what other people left ------------------------------------------------------------------------------------------------------------
/** Whoever walks one of these before you may have had to call it in. What they couldn’t carry is somewhere about, and it’s better the worse the place is. */
export function satchelAt(m: GameMap, seed: number): { x: number; y: number; by: string } | null {
  const r = new Rng(hash32(seed, 0x5a7c)), l = r.shuffle(m.pois.filter((q) => dist(q.x, q.y, m.spawn.x, m.spawn.y) > 260)); if (!l.length) return null;
  const f = new FlowField(m); f.compute(m.spawn.x, m.spawn.y, 60000);
  for (const q of l) { const a = r.range(0, 6.283), t = m.nearestFree(q.x + Math.cos(a) * 74, q.y + 40 + Math.sin(a) * 40, 9); if (f.reach(t.x, t.y) !== 65535 && dist(t.x, t.y, q.x, q.y) < 190) { const by = (altName(q.alt) ?? POI_NAME[q.kind] ?? 'landmark').replace(/^the /i, '').toLowerCase(); return { x: t.x, y: t.y, by: `the ${by}` }; } }
  return null;
}
let chalk = 0, opine = 0, by = '', look = 0;
function lay(): void {
  const m = G.map; by = ''; if (Number(G.d!.opened.walker ?? 0) > S.day(G.save) || m.byTag.get('walker')) return; const q = satchelAt(m, G.seed); if (!q) return; by = q.by;
  m.add({ sprite: 'pr_common_5', x: q.x, y: q.y, bw: 0, bh: 0, kind: 'use', tag: 'walker', label: 'Somebody’s satchel', light: { r: 58, c: '#8ff5e4', dy: -8, flicker: true } });
}
/** Things you only find by walking. */
export function left(danger: number, seed: number): S.Slot[] { const r = new Rng(hash32(seed, 0x6e0d)), out = loot('walker', danger >= 7 ? 3 : danger >= 4 ? 2 : 1); if (danger >= 8 || danger >= 5 && r.chance(0.55)) out.push({ id: 'geode', n: 1 }); return out; }
async function rummage(p: Prop): Promise<void> {
  G.map.removeProp(p); G.sfx('open'); G.d!.opened.walker = S.day(G.save) + 30;
  await G.ui.say(null, `A satchel with one strap. There’s a note in it. ${NOTES[hash32(G.seed, 0x207e) % NOTES.length]}`); spill(left(G.danger, G.seed), p.x, p.y + 8); earn(4);
}

// ---- other ways of getting about ------------------------------------------------------------------------------------------------------------
/** Trains, arches and the rest don’t know about routes. They’ll only go where the next step could have, and then it’s a free ride. */
function refuse(to: number): string | undefined {
  const s = G.save, r = s.route; if (!r) return undefined; if (to < 0) return 'Not while you’re on a route';
  const here = last(r); return to === here || to === stair || r.from[here] === to || walkable(to, s.zero) && changed(here, to) >= 0 ? undefined : 'It doesn’t go your way';
}
let stair = -1;
/** Whoever dug the old places dug more than one, and some of them join up. Past whatever’s guarding the bottom, there may be stairs that come up further on. */
function dig(): void {
  const s = G.save, r = s.route; if (!r || G.kind !== 'under' || !G.deep || G.deep.poi.startsWith('seal') || r.stair || !G.d?.opened[deepKey('boss')] || G.map.byTag.get('further') || !G.map.byTag.get('down')) return;
  const to = ahead(last(r), r.b, s.zero); if (to === null || odd(to)) { r.stair = -1; return; } const c = G.map.centre, at = G.map.nearestFree(c.x, c.y + 92, 10);
  G.map.add({ sprite: 'pr_extra_14', x: at.x, y: at.y, bw: 0, bh: 0, kind: 'use', tag: 'further', label: 'Stairs that aren’t the ones you came down', light: { r: 110, c: '#8ff5e4', dy: -30 } }); G.sfx('door'); G.toast('There’s another way up', 62);
}
async function climb(): Promise<void> {
  const s = G.save, r = s.route, to = r ? ahead(last(r), r.b, s.zero) : null; if (!r || to === null) return; const p = G.profile(to);
  const c = await G.ui.choose([{ t: `Climb · ${to}`, tag: 'ask' }, { t: 'Not yet', tag: 'bye' }], `Warm air comes down it, and it smells of somewhere else. Somebody’s scratched a number on the bottom step, and under it, “${p.danger >= 7 ? 'Mind out' : p.danger >= 4 ? 'Not bad' : 'Nice up here'}”.`); if (c !== 0) return;
  r.stair = to; stair = to; later(0.1, () => { void travel(to).finally(() => { stair = -1; }); });
}

// ---- the gun ----------------------------------------------------------------------------------------------------------------------------------
/** What the home button does while you’re on one. It works anywhere, because calling it in has to. */
export async function gun(): Promise<void> {
  if (G.busy || G.dead || G.recallT >= 0 || !G.save.route) return;
  const stuck = G.d?.flags.norecall ? 'Nothing opens from here' : G.kind === 'interior' ? 'Step outside to go on' : G.kind === 'under' ? 'Back up the stairs to go on' : undefined;
  const to = (await G.ui.open('route', { stuck })) as number | 'call' | { ajar: number } | { pocket: number } | null; if (to === null || to === undefined) return;
  if (to === 'call') await callIn(); else if (typeof to === 'object') { if ('pocket' in to) await handle(to.pocket); else leaveAjar(to.ajar); } else step(to);
}

// ---- whoever’s with you -------------------------------------------------------------------------------------------------------------------------
function speak(): void {
  const a = activeCompanion(), c = a && crewOf(a), r = G.save.route; if (!a || !c || !r || a.downT > 0 || a.bubble || G.inCombat()) return;
  const h = haul(), n = h.items.reduce((k, q) => k + q.n, 0), tired = G.player.hp < G.player.maxHp * 0.45 || n >= 24 && r.ch === 0, strange = !tired && ways().some((w) => w.strange && !w.been);
  const l = strange && hops(r) % 2 ? STRANGE : OPINION[c.traits[0] as keyof typeof OPINION]?.[tired ? 1 : 0] ?? OPINION.warm[0], t = l[hash32(G.seed, r.on.length) % l.length]!; a.say(t, 2 + t.length * 0.05, tired ? 49 : undefined);
}
function tick(dt: number): void {
  const s = G.save, r = s?.route; if (!r) { if (stair >= 0 && !G.busy) stair = -1; return; }
  // Something in a story has picked you up and put you down at home. That’s not your doing, so it doesn’t cost you anything.
  if (!G.busy && !G.dead && (G.kind === 'garage' || G.kind === 'citadel')) { delete s.route; paid = null; G.toast('That’s the end of the route. You keep what you’ve found', 62); return; }
  if (G.busy || G.dead) return;
  if (chalk > 0 && (chalk -= dt) <= 0 && by) G.toast(CHALK[hash32(G.seed, 0xc4a) % CHALK.length]!.replace('{p}', by).replace(/“the /, '“The '), 38);
  if (opine > 0 && (opine -= dt) <= 0) speak();
  if ((look -= dt) <= 0) { look = 0.5; dig(); }
}

// ---- in one line -----------------------------------------------------------------------------------------------------------------------------------
/** What the top of the screen says. */
export function goal(): { text: string; mine: true } | null {
  const r = G.save?.route; if (!r) return null; const f = filling();
  return { mine: true, text: `To ${r.b} · ${r.ch ? `${r.ch} charge${r.ch > 1 ? 's' : ''}` : f === null ? 'no charges. Go back and round' : `earn a charge · ${Math.round(f * 100)}%`}` };
}
/** The first time you see the rack, there’s a letter with it. */
export async function rack(): Promise<void> {
  const s = G.save; if (!s.story.routes) { for (const t of LETTER) await G.ui.say(null, t); G.ui.endTalk(); s.story.routes = 1; }
  const c = (await G.ui.open('rack')) as Card | null; if (c) later(0.05, () => { void setOff(c); });
}
export { LENGTH, TODAY, solve, steps };
export function initRoutes(): void {
  G.hooks.enter.push(arrive); G.hooks.road.push(arrive); G.hooks.tick.push(tick); G.hooks.work.push(earn);
  G.hooks.kill.push((a) => { if (G.save.route && a.def && a.team === 'foe') earn((a.def.boss ? 8 : a.elite ? 3 : 1) + (G.danger >= 7 ? 1 : 0)); });
  G.hooks.pickup.push((id, n) => { const r = G.save.route; if (r) r.found[id] = (r.found[id] ?? 0) + n; });
  const was = told.f; told.f = (seed, k, x) => { was(seed, k, x); if (G.save.route && seed === G.seed && HELP[k]) earn(HELP[k]!); };
  fallen.f = fell; detour.f = refuse; pack.ok = (n) => { const r = G.save.route; return !r || r.pack.includes(n) || r.on.includes(n); };
  propHooks.push(async (p) => { if (p.tag === 'rack') { await rack(); return true; } if (p.tag === 'walker') { await rummage(p); return true; } if (p.tag === 'further') { await climb(); return true; } return false; });
  G.hooks.end.push(() => { paid = null; shown = null; chalk = opine = 0; by = ''; stair = -1; });
}

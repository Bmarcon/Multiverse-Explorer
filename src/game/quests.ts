// Side work: taking it on, noticing progress, and settling up.
import { dist } from '../engine/math.ts';
import { Rng, hash32 } from '../engine/rng.ts';
import { ENEMIES, APEX } from '../content/enemies.ts';
import { ITEMS } from '../content/items.ts';
import { DISPUTES, LOCAL_JOBS, POI_NAME, QUEST_TEXT, THANKS } from '../content/voices.ts';
import { letterFor, type Person } from '../world/people.ts';
import { BIOME_INFO, findSeed, profile, type WorldProfile } from '../world/profile.ts';
import type { Prop } from '../world/map.ts';
import { generate } from '../world/gen.ts';
import type { Actor } from './actor.ts';
import { did } from './deeds.ts';
import { G } from './game.ts';
import * as S from './state.ts';
import { JOB_ASK, JOB_COOK, JOB_DONE, TWIST, type Twist } from '../content/jobs.ts';
import { amount, howMany, isMass, plural, spoken } from '../content/amounts.ts';
import { DISHES, GROWN } from '../content/kitchen.ts';
import type { Trait } from '../content/voices.ts';
import { altName } from '../world/variants.ts';
import { later } from './combat.ts';
import { makeFoe } from './foes.ts';

const wait = (t: number): Promise<void> => new Promise((ok) => G.waits.push({ t, ok }));

const pick = <T,>(a: readonly T[]): T => a[Math.floor(Math.random() * a.length)]!;
export const questId = (seed: number, who: string) => `${seed}:${who}`;
/** Goes by where somebody is from, so a task can be settled wherever they are now. */
export const questOf = (o: S.Origin) => G.save.quests.find((q) => q.id === questId(o.seed, o.id));
/** Set by places.ts: who comes from a world. */
let rosterOf: (seed: number) => Person[] = () => [];
export const setRoster = (f: (seed: number) => Person[]) => { rosterOf = f; };
const memAt = (seed: number, id: string) => G.save.worlds[seed]?.people[id];
/** Somebody who can still be spoken to where they live. */
const at = (seed: number, id: string): boolean => { const m = memAt(seed, id); return !m?.dead && !m?.away && !m?.moved; };
const here = (id: string): boolean => at(G.seed, id);
const alive = (seed: number): boolean => !G.save.worlds[seed] || rosterOf(seed).some((p) => !memAt(seed, p.id)?.dead);
/** A parcel for somebody who has died or moved on is not worth offering. */
export const canOffer = (p: Person): boolean => !!p.quest && (G.kind === 'world' || G.kind === 'interior') && !questOf({ seed: G.seed, id: p.id }) && (!p.quest.to || here(p.quest.to)) && (p.quest.kind !== 'courier' || alive(p.quest.seed!));
/** Ids repeat from world to world: a companion called p0 is not the p0 who lives here, unless this is where they are from. */
export const local = (a: Actor): boolean => !a.from || a.from.seed === G.seed;
/** Letters go to whoever answers the door first. If everyone has left, to anyone who used to live there. */
export const receives = (o: S.Origin, seed: number): boolean => { if (o.seed !== seed) return false; const l = G.seed === seed ? G.people : rosterOf(seed), first = l.find((p) => at(seed, p.id)); return first ? first.id === o.id : true; };

// ---- things you carry for other people ---------------------------------------------------------------
const TOKEN = { deliver: 'parcel', courier: 'letter' } as const;
/** One parcel or letter for every one that is still to be handed over: never fewer, and never somebody else's. */
export function recount(s: S.Save): void { for (const [kind, id] of Object.entries(TOKEN)) { const want = s.quests.filter((q) => q.kind === kind && q.state === 'active').length, have = S.countAll(s, id) + S.owed(s, id); if (have > want) S.take(s, id, Math.min(S.count(s, id), have - want)); else if (have < want) S.deliver(s, id, want - have); } }
/** Nobody is left to thank you, or to hand it to. */
export function closeFor(o: S.Origin): void {
  for (const q of G.save.quests) if (q.kind !== 'bounty' && (q.state === 'active' || q.state === 'ready')) {
    const own = q.seed === o.seed && q.who === o.id, lost = q.state === 'active' && (q.kind === 'deliver' && q.seed === o.seed && q.to === o.id || q.kind === 'courier' && q.toSeed === o.seed && !alive(o.seed));
    if (own || lost) { q.state = 'failed'; const m = memAt(q.seed, q.who); if (m) m.quest = 'failed'; G.toast(`Task closed · ${q.title}`, 45); }
  }
  recount(G.save);
}
/** The land itself, even while you are standing in somebody's kitchen. */
const outdoors = () => G.outside?.map ?? G.map;
const nameOf = (id: string) => G.people.find((p) => p.id === id)?.name ?? 'somebody';

export function offer(p: Person): { q: S.Quest; ask: string } | null {
  const s = p.quest;
  if (!s) return null;
  const r = new Rng(hash32(G.seed, hash32(p.x | 0, 77))), T = QUEST_TEXT[s.kind], poi = outdoors().pois.find((o) => o.tag === s.poi), d = G.danger;
  // In the made-up worlds, it’s asked for in their own voice, and some of it turns out not to be that simple. On dice of its own.
  const own2 = !G.prof!.authored && !LOCAL_JOBS[questId(G.seed, p.id)], R = new Rng(hash32(G.seed, hash32(p.x | 0, 0x70b5))), voice = R.pick(p.traits), want = own2 && s.kind === 'fetch' ? R.weighted<string>([['', 6], ['crop', 2.5], ['dish', 1.5]]) : '';
  const swap = want === 'crop' ? { id: R.pick(GROWN.filter((g) => g.days)).id, n: R.int(2, 4) } : want === 'dish' ? { id: R.pick(DISHES.filter((q) => q.of.length)).id, n: 1 } : null, thing = swap?.id ?? s.item, many = swap?.n ?? s.n;
  const others = G.people.filter((q) => q.id !== p.id && q.job !== 'child' && here(q.id)), kinds: Record<string, Twist | ''> = { fetch: others.length && want !== 'dish' ? 'half' : '', hunt: 'last', deliver: 'refuse', find: 'read', courier: 'reply', clear: 'toll', thief: '' }, twist = own2 && R.chance(0.45) ? kinds[s.kind] || undefined : undefined;
  const name = thing ? ITEMS[thing]!.name : s.item ? ITEMS[s.item]!.name : s.enemy ? ENEMIES[s.enemy]!.name : '', num = many ?? 1, item = (num === 1 ? name : plural(name)).toLowerCase();
  const where = poi ? altName(poi.alt) ?? POI_NAME[poi.kind]! : '';
  const f = (t: string) => { const u = t.replaceAll('{many}', spoken(name, num)).replaceAll('{n}', howMany(name, num)).replaceAll('{item}', item).replaceAll('{one}', name.toLowerCase()).replaceAll('{them}', isMass(name) || num === 1 ? 'it' : 'them').replaceAll('{who}', s.to ? nameOf(s.to) : '').replaceAll('{where}', where).replaceAll('{seed}', String(s.seed ?? '')); return u.replace(/(^|[.?!…] )([a-z])/g, (_, a: string, b: string) => a + b.toUpperCase()); };
  const goal = { fetch: `Bring ${num === 1 ? spoken(name, 1) : amount(name, num)} to ${p.name}`, hunt: `Hunt ${num} ${num === 1 ? name : plural(name)}`, deliver: `Deliver the parcel to ${s.to ? nameOf(s.to) : ''}`, find: `Search by the ${where}`, clear: `Clear the ${where}`, courier: `Deliver the letter on ${s.seed}`, thief: `Question ${(s.suspects ?? []).map(nameOf).join(', ')} about the fund` }[s.kind];
  const worth = { fetch: 1, hunt: 1.2, deliver: 0.6, find: 1, clear: 1.8, courier: 1.8, thief: 1.2 }[s.kind];
  const items = [{ id: r.pick(['medgel', 'stim', 'battery', 'lens', 'alloy', 'circuit', 'cell', 'rift']), n: r.int(1, 2) }];
  // The draw is made either way, so that a job with words of its own pays what it always paid.
  const drawn = r.pick(T.ask), own = LOCAL_JOBS[questId(G.seed, p.id)], ask = f(own?.ask ?? (own2 ? (swap ? R.pick(JOB_COOK[want as 'dish' | 'crop']) : JOB_ASK[s.kind][voice]) : drawn));
  return {
    ask,
    q: { ...(own2 ? { voice } : {}), ...(twist ? { twist } : {}), id: questId(G.seed, p.id), seed: G.seed, who: p.id, whoName: p.name, kind: s.kind, title: own?.title ?? T.title, text: ask, goal, item: thing, enemy: s.enemy, need: many ?? 1, have: 0, poi: s.poi, to: s.to, toName: s.to ? nameOf(s.to) : undefined, toSeed: s.seed, suspects: s.suspects, culprit: s.culprit, clues: 0, state: 'active', reward: { credits: Math.round((16 + d * 9) * worth), items, rel: 22, fame: Math.round((3 + d) * worth) } },
  };
}
export function accept(q: S.Quest): void {
  G.save.quests.push(q);
  if (q.kind === 'deliver') G.award('parcel', 1);
  if (q.kind === 'courier') G.award('letter', 1);
  S.mem(G.d!, q.who).quest = 'active';
  G.sfx('quest');
  G.toast(`Accepted · ${q.title}`, 53);
  refreshFetch();
  if (q.kind === 'find') placeQuestProps();
  if (q.kind === 'clear') checkClears();                                     // somebody may have dealt with it already
}
/** The packs that hold one particular camp, elites included. */
const holding = (q: S.Quest) => { const m = outdoors(), poi = m.pois.find((p) => p.tag === q.poi); return poi ? m.groups.filter((g) => g.tag === 'camp' && dist(g.x, g.y, poi.x, poi.y) < 320) : []; };
/** A camp is clear once every pack that held it is beaten for good. An empty camp may only be too far away to see. */
export function checkClears(): void { if (G.kind !== 'world' && G.kind !== 'interior') return; for (const q of G.save.quests) if (q.kind === 'clear' && q.state === 'active' && q.seed === G.seed) { const L = holding(q); if (L.length && L.every((g) => G.d!.cleared[g.i] === -1)) setReady(q); } }
export function setReady(q: S.Quest): void {
  if (q.state !== 'active') return;
  q.state = 'ready';
  if (q.kind !== 'bounty') S.mem(S.delta(G.save, q.seed), q.who).quest = 'ready';
  G.sfx('quest');
  G.toast(q.kind === 'bounty' ? `Bounty ready · ${q.title}` : `Report to ${q.whoName}`, 53);
}
/** Fetch tasks look at the bag, so progress can go down as well as up. */
export function refreshFetch(): void { for (const q of G.save.quests) if (q.kind === 'fetch' && (q.state === 'active' || q.state === 'ready')) { q.have = Math.min(q.need, S.count(G.save, q.item!)); if (q.have >= q.need && q.state === 'active') setReady(q); else if (q.have < q.need && q.state === 'ready') q.state = 'active'; } }
export function complete(q: S.Quest, a?: Actor): void {
  q.state = 'done';
  if (q.kind === 'fetch') S.take(G.save, q.item!, q.need);
  if (q.kind === 'find') S.take(G.save, 'keepsake', 1);
  recount(G.save);
  G.gain('credits', q.reward.credits);
  for (const i of q.reward.items) G.award(i.id, i.n);
  G.fame(q.reward.fame);
  G.save.helped++;
  G.sfx('level');
  if (a?.mem) { S.addRel(a.mem, q.reward.rel); a.mem.quest = 'done'; a.emote(44, 1.6); for (const t of a.person!.ties) if (t.kind === 'family' || t.kind === 'friend') S.addRel(S.mem(S.delta(G.save, q.seed), t.to), 6); }
  if (q.kind !== 'bounty') did(G.save, q.seed, 'task', q.who);
  if (q.kind !== 'bounty') S.log(G.save, `Helped ${q.whoName} in ${G.profile(q.seed).name} with “${q.title}”.`);
}
export const doneLine = (q: S.Quest) => (q.kind === 'bounty' ? pick(THANKS) : q.voice && JOB_DONE[q.voice as Trait] ? JOB_DONE[q.voice as Trait][q.id.length % 2]! : (LOCAL_JOBS[questId(q.seed, q.who)]?.title === q.title ? LOCAL_JOBS[questId(q.seed, q.who)]! : QUEST_TEXT[q.kind]).done);

/** What the rest of them were running away from. */
function biggest(q: S.Quest, a: Actor): void {
  q.turned = 1; q.need++; q.goal = 'And the one they were running from'; G.toast(TWIST.last[q.id.length % 2]!, 52); const x = a.x, y = a.y, seed = G.seed;
  later(1.4, () => { if (G.seed !== seed || G.kind !== 'world') { return; } const f = G.map.nearestFree(x + 90, y - 40, 9), b = makeFoe(q.enemy!, f.x, f.y, { tag: 'last', elite: true }); b.scale *= 1.35; b.maxHp = b.hp = Math.round(b.hp * 1.8); b.aggro = true; b.cd = 1.4; G.sfx('alert', f.x, f.y); G.shake(5); G.addFx({ sprite: 'fx_13', x: f.x, y: f.y - 6, dur: 0.6, scale: 1.4, grow: 0.5 }); });
}
/** Halfway through handing it over. True if there’s more to it, and it isn’t finished yet. */
export async function more(q: S.Quest, a: Actor, say: (t: string, e?: number) => Promise<void>): Promise<boolean> {
  if (!q.twist || q.turned && q.twist !== 'read' && q.twist !== 'reply') return false; const k = q.id.length % 2, r = q.reward;
  if (q.twist === 'half') {
    if (G.seed !== q.seed) return false;
    const to = G.people.find((p) => p.id !== q.who && p.job !== 'child' && here(p.id)); if (!to) return false; q.turned = 1; S.take(G.save, q.item!, q.need); await say(TWIST.half.ask[k]!.replace('{who}', to.name)); r.credits = Math.round(r.credits * 1.5); r.rel += 6;
    Object.assign(q, { kind: 'deliver', state: 'active', to: to.id, toName: to.name, title: TWIST.half.title, goal: TWIST.half.goal.replace('{who}', to.name), have: 0, need: 1 }); S.mem(G.d!, q.who).quest = 'active'; G.award('parcel', 1); G.toast(`Second half · ${to.name}`, 38); return true;
  }
  if (q.twist === 'toll') {
    q.turned = 1; const c = await G.ui.choose([{ t: TWIST.toll.a, tag: 'heart' }, { t: TWIST.toll.b, tag: 'coin' }, { t: TWIST.toll.c, tag: 'fear' }], TWIST.toll.ask), n = 40 + G.danger * 12; await say([TWIST.toll.ra, TWIST.toll.rb, TWIST.toll.rc][Math.max(0, c)]!);
    if (c <= 0) { r.rel += 14; r.fame += 4; for (const p of G.people) S.addRel(S.mem(G.d!, p.id), 5); } else { G.gain('credits', c === 1 ? Math.round(n / 3) : n); r.rel -= c === 1 ? 4 : 16; }
  }
  if (q.twist === 'read') await say(q.turned === 2 ? TWIST.read.yes : TWIST.read.no);
  if (q.twist === 'reply') { await G.ui.say(null, TWIST.reply[k]!); r.rel += 6; } void a;
  return false;
}
/** They won’t have it. What you say next is up to you. */
export async function refused(q: S.Quest, m: S.PersonMem, say: (t: string, e?: number) => Promise<void>): Promise<void> {
  if (q.twist !== 'refuse' || q.turned) return; q.turned = 1; const T = TWIST.refuse; await say(T.say[q.id.length % 2]!, 46); const c = await G.ui.choose([{ t: T.c, tag: 'heart' }, { t: T.b, tag: 'talk' }, { t: T.a, tag: 'coin' }]);
  if (c === 2) { await say(T.ra); G.award('sv_' + (G.prof?.biome ?? 'meadow'), 1); q.reward.rel -= 8; } else if (c === 1) await say(T.rb); else { await say(T.rc, 44); S.addRel(m, 8); q.reward.rel += 10; q.reward.fame += 3; }
}
export function onKill(a: Actor): void {
  const id = a.def?.id;
  for (const q of G.save.quests) {
    if (q.state !== 'active') continue;
    if ((q.kind === 'hunt' || q.kind === 'bounty') && q.enemy === id && (q.kind === 'bounty' ? q.toSeed === undefined || q.toSeed === G.seed : q.seed === G.seed)) { q.have++; if (q.have >= q.need && q.twist === 'last' && !q.turned) biggest(q, a); else if (q.have >= q.need) setReady(q); else G.toast(`${ENEMIES[id!]!.name} · ${q.have}/${q.need}`, 53); }
  }
  checkClears();
}

/** Things that exist only because somebody asked for them, or argued about them. */
export function placeQuestProps(): void {
  if (G.kind !== 'world' || !G.d) return;
  const add = (tag: string, x: number, y: number, label: string, data: Record<string, unknown>, sprite = 'pr_common_13') => { if (G.map.byTag.get(tag) || G.d!.opened[tag]) return; const f = G.map.nearestFree(x, y, 9); G.map.add({ sprite, x: f.x, y: f.y, bw: 0, bh: 0, kind: 'clue', tag, label, data, light: { r: 34, c: '#ffe9b8', dy: -8 } }); };
  for (const q of G.save.quests) if (q.kind === 'find' && q.seed === G.seed && q.state === 'active') { const p = G.map.pois.find((o) => o.tag === q.poi); if (p) add('find:' + q.who, p.x + 70, p.y + 64, 'Worn keepsake', { find: q.id }, 'pr_common_14'); }
  for (const p of G.people) if (p.dispute?.side === 'a') {
    const d = DISPUTES.find((x) => x.id === p.dispute!.id)!;
    if (G.d.disputes[d.id]) continue;
    const r = new Rng(hash32(G.seed, hash32(d.id.length, d.id.charCodeAt(0)))), a = r.range(0.5, 2.7), k = r.range(330, 430);
    add('clue:' + d.id, G.map.centre.x + Math.cos(a) * k, G.map.centre.y + Math.sin(a) * k * 0.85, d.clueLabel, { clue: d.id });
  }
}
/** Some keepsakes have something to say for themselves. Comes after whatever was said about finding it, never on top. */
export async function peek(p: Prop): Promise<void> {
  const q = G.save.quests.find((x) => x.id === p.data?.find); if (!q || q.twist !== 'read' || q.turned) return;
  q.turned = 1; G.ui.endTalk(); await wait(0.5); const c = await G.ui.choose([{ t: TWIST.read.a, tag: 'heart' }, { t: TWIST.read.b, tag: 'ask' }], TWIST.read.ask); if (c !== 1) { q.reward.rel += 10; return; }
  q.turned = 2; const n = findSeed(new Rng(hash32(q.seed, 0x4ead)), { poi: 'fireside' }); await G.ui.say(null, TWIST.read.line[q.id.length % 2]!.replace('{seed}', String(n))); G.ui.endTalk(); G.save.marks[n] = 'Written inside a keepsake'; if (!G.save.dialled.includes(n)) G.save.dialled.push(n); G.toast(`World ${n} saved to your dial`, 62);
}
export function useClue(p: Prop): string | null {
  const d = p.data ?? {};
  if (d.find) { const q = G.save.quests.find((x) => x.id === d.find); G.award('keepsake', 1); if (q) setReady(q); }
  if (d.clue) { G.d!.clues[d.clue as string] = 1; S.log(G.save, `A clue to “${DISPUTES.find((x) => x.id === d.clue)!.title}”.`); }
  G.d!.opened[p.tag!] = 1;
  G.map.removeProp(p);
  G.sfx('pickup');
  return d.clue ? DISPUTES.find((x) => x.id === d.clue)!.clue : d.find ? 'Half hidden under a loose stone. One side is smooth as glass.' : null;
}

// ---- bounties --------------------------------------------------------------------------
/** How much of a quarry is left to find: living there now, there at all, and the first day there will be enough. */
const herds = new Map<string, ReturnType<typeof generate>['groups']>();
export function quarry(b: S.Quest): { now: number; ever: number; day: number } {
  const s = G.save, seed = b.toSeed!, k = `${seed}`; let l = herds.get(k);
  if (!l) { l = generate(profile(seed)).groups; if (herds.size > 24) herds.clear(); herds.set(k, l); }
  const c = s.worlds[seed]?.cleared ?? {}, today = S.day(s), g = l.filter((x) => x.enemy === b.enemy && c[x.i] !== -1), back = (x: { i: number }) => Math.max(today, c[x.i] ?? 0);
  const sum = (d: number) => g.reduce((n, x) => n + (back(x) <= d ? x.n : 0), 0), ever = sum(Infinity), need = b.need - b.have;
  // A small herd takes more than one visit. Those come back two days after you meet them.
  return { now: sum(today), ever, day: g.map(back).sort((x, y) => x - y).find((d) => sum(d) >= Math.min(need, ever)) ?? today };
}
/** Whether a bounty can be done at all in this save. */
export const huntable = (b: S.Quest): boolean => b.toSeed !== undefined && b.toSeed !== G.save.zero && !profile(b.toSeed).authored && quarry(b).ever > 0;
function contract(r: Rng, i: number, today: number, lv: number): S.Quest {
  const big = i === 2, lo = Math.max(1, lv - 1), hi = Math.min(10, lv + (big ? 3 : 2)), biome = r.pick(Object.keys(BIOME_INFO) as (keyof typeof BIOME_INFO)[]);
  const seed = findSeed(r, { biome, minDanger: lo, maxDanger: hi, ...(big ? { poi: 'den' } : {}) }), w: WorldProfile = profile(seed), wild = BIOME_INFO[biome].wild, one = r.pick(wild), packs = generate(w).groups, lives = (x: string) => packs.some((g) => g.enemy === x), enemy = big ? packs.find((g) => g.tag === 'apex')?.enemy ?? APEX[biome]! : lives(one) ? one : wild.find(lives) ?? one, n = big ? 1 : r.int(4, 6);
  return { id: `b${today}:${i}`, seed, who: '', whoName: 'Bounty board', kind: 'bounty', title: `${w.name} · ${ENEMIES[enemy]!.name}${big ? '' : ' hunt'}`, text: big ? 'It’s only the one. Take somebody with you.' : 'Clear a path for the next traveller.', goal: `World ${seed} · Defeat ${n === 1 ? `the ${ENEMIES[enemy]!.name.replace(/^The /, '')}` : `${n} ${plural(ENEMIES[enemy]!.name)}`}`, enemy, need: n, have: 0, toSeed: seed, state: 'active', reward: { credits: Math.round((30 + w.danger * 14) * (big ? 2.2 : 1)), items: big ? [{ id: r.pick(['alloy', 'rift', 'circuit']), n: 3 }] : [{ id: r.pick(['medgel', 'cell', 'battery', 'lens']), n: 2 }], rel: 0, fame: Math.round((5 + w.danger * 1.5) * (big ? 2 : 1)) } };
}
/** Another job for the same place on the board. The same one every time it is asked for. */
function instead(i: number, today: number, not: S.Quest): S.Quest | undefined {
  for (let k = 1; k <= 12; k++) { const b = contract(new Rng(hash32(G.save.born | 0, (today + 991) * 31 + i * 7 + k * 7919)), i, today, S.renown(G.save)); if (b.toSeed !== not.toSeed && huntable(b)) return b; }
  return undefined;
}
/** Three fresh jobs a day, each pointing at a real seed where that creature really lives, and still does in this save. */
export function bounties(): S.Quest[] {
  const s = G.save, today = S.day(s);
  if (s.bounty?.day !== today) { const r = new Rng(hash32(s.born | 0, today + 991)), lv = S.renown(s); s.bounty = { day: today, list: [0, 1, 2].map((i) => contract(r, i, today, lv)) }; }
  const l = s.bounty!.list;
  l.forEach((b, i) => { if (!s.quests.some((q) => q.id === b.id) && !huntable(b)) l[i] = instead(Number(b.id.split(':')[1]) || 0, today, b) ?? b; });
  return l;
}
export function takeBounty(b: S.Quest): boolean {
  if (G.save.quests.some((q) => q.id === b.id) || !huntable(b)) return false;
  G.save.quests.push({ ...b, reward: { ...b.reward } }); G.save.marks[b.toSeed!] ??= `Bounty · ${b.title}`; G.sfx('quest');
  return true;
}
/** An accepted job whose quarry is gone for good can be handed back. Nobody minds, and there is another in its place. */
export function swapBounty(q: S.Quest): S.Quest | undefined {
  const s = G.save, b = q.kind === 'bounty' && q.state === 'active' && !huntable(q) ? instead(Number(q.id.split(':')[1]) || 0, S.day(s), q) : undefined;
  if (q.kind !== 'bounty' || q.state !== 'active' || huntable(q)) return undefined;
  if (s.marks[q.toSeed!] === `Bounty · ${q.title}`) delete s.marks[q.toSeed!];
  s.quests = s.quests.filter((x) => x !== q);
  if (!b) return undefined;
  b.id = q.id; if (b.enemy === q.enemy) b.have = Math.min(q.have, b.need - 1);
  const i = s.bounty?.list.findIndex((x) => x.id === q.id) ?? -1; if (i >= 0) s.bounty!.list[i] = { ...b, have: 0 };
  s.quests.push(b); s.marks[b.toSeed!] ??= `Bounty · ${b.title}`; G.sfx('quest');
  return b;
}
// ---- old saves ---------------------------------------------------------------------------------
/** Finishes sentences that were cut short indoors, and finds letters that were taken with somebody else's. */
export function mendQuests(s: S.Save): void {
  recount(s);
  // Up to 1.4.0 a letter could be addressed to Seed Zero, where there is nobody to take it. The same letter goes to a real door instead.
  for (const q of s.quests) if (q.kind === 'courier' && q.state === 'active' && q.toSeed === s.zero) {
    const to = letterFor(s.zero, s.zero), again = (t: string) => String(t ?? '').split(String(s.zero)).join(String(to)); q.toSeed = to; q.goal = again(q.goal); q.text = again(q.text);
  }
  for (const q of s.quests) if (q.poi && (q.state === 'active' || q.state === 'ready') && /\bthe $/.test(q.goal)) {
    const poi = generate(profile(q.seed, s.zero)).pois.find((p) => p.tag === q.poi), where = poi && POI_NAME[poi.kind]; if (!where) continue;
    q.goal += where; q.text = q.text.replace(/\bthe (?=[ .?!,])/, `the ${where}`);
  }
}
export const tracked = () => G.save.quests.filter((q) => q.state === 'active' || q.state === 'ready');

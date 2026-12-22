// Side work: taking it on, noticing progress, and settling up.
import { dist } from '../engine/math.ts';
import { Rng, hash32 } from '../engine/rng.ts';
import { ENEMIES, APEX } from '../content/enemies.ts';
import { ITEMS } from '../content/items.ts';
import { DISPUTES, LOCAL_JOBS, POI_NAME, QUEST_TEXT, THANKS } from '../content/voices.ts';
import type { Person } from '../world/people.ts';
import { BIOME_INFO, findSeed, profile, type WorldProfile } from '../world/profile.ts';
import type { Prop } from '../world/map.ts';
import { generate } from '../world/gen.ts';
import type { Actor } from './actor.ts';
import { G } from './game.ts';
import * as S from './state.ts';

const pick = <T,>(a: readonly T[]): T => a[Math.floor(Math.random() * a.length)]!;
export const questId = (seed: number, who: string) => `${seed}:${who}`;
export const questOf = (p: Person) => G.save.quests.find((q) => q.id === questId(G.seed, p.id));
/** Somebody who can still be spoken to where they live. */
const here = (id: string): boolean => { const m = G.d?.people[id]; return !m?.dead && !m?.away && !m?.moved; };
/** A parcel for somebody who has died or moved on is not worth offering. */
export const canOffer = (p: Person): boolean => !!p.quest && !questOf(p) && (!p.quest.to || here(p.quest.to));
/** Ids repeat from world to world: a companion called p0 is not the p0 who lives here, unless this is where they are from. */
export const local = (a: Actor): boolean => !(a.ally || a.tag === 'crew') || G.save.crew.some((c) => c.seed === G.seed && c.id === a.person?.id && c.name === a.person?.name);
/** Letters go to whoever answers the door first. */
export const receiver = (): string | undefined => G.people.find((p) => here(p.id))?.id;
/** Nobody is left to thank you, or to hand it to. */
export function closeFor(id: string): void { for (const q of G.save.quests) if (q.seed === G.seed && q.kind !== 'bounty' && (q.state === 'active' || q.state === 'ready') && (q.who === id || q.kind === 'deliver' && q.to === id && q.state === 'active')) { q.state = 'failed'; if (q.kind === 'deliver') S.take(G.save, 'parcel', 1); if (q.kind === 'courier') S.take(G.save, 'letter', 1); G.toast(`Task closed · ${q.title}`, 45); } }
const nameOf = (id: string) => G.people.find((p) => p.id === id)?.name ?? 'somebody';

export function offer(p: Person): { q: S.Quest; ask: string } | null {
  const s = p.quest;
  if (!s) return null;
  const r = new Rng(hash32(G.seed, hash32(p.x | 0, 77))), T = QUEST_TEXT[s.kind], poi = G.map.pois.find((o) => o.tag === s.poi), d = G.danger;
  const item = s.item ? ITEMS[s.item]!.name.toLowerCase() : s.enemy ? ENEMIES[s.enemy]!.name : '';
  const where = poi ? POI_NAME[poi.kind]! : '';
  const f = (t: string) => t.replace('{n}', String(s.n ?? '')).replace('{item}', item).replace('{who}', s.to ? nameOf(s.to) : '').replace('{where}', where).replace('{seed}', String(s.seed ?? ''));
  const goal = { fetch: `Bring ${item} × ${s.n} to ${p.name}`, hunt: `Hunt ${item} × ${s.n}`, deliver: `Deliver the parcel to ${s.to ? nameOf(s.to) : ''}`, find: `Search by the ${where}`, clear: `Clear the ${where}`, courier: `Deliver the letter on ${s.seed}`, thief: `Question ${(s.suspects ?? []).map(nameOf).join(', ')} about the fund` }[s.kind];
  const worth = { fetch: 1, hunt: 1.2, deliver: 0.6, find: 1, clear: 1.8, courier: 1.8, thief: 1.2 }[s.kind];
  const items = [{ id: r.pick(['medgel', 'stim', 'battery', 'lens', 'alloy', 'circuit', 'cell', 'rift']), n: r.int(1, 2) }];
  // The draw is made either way, so that a job with words of its own pays what it always paid.
  const drawn = r.pick(T.ask), own = LOCAL_JOBS[questId(G.seed, p.id)], ask = f(own?.ask ?? drawn);
  return {
    ask,
    q: { id: questId(G.seed, p.id), seed: G.seed, who: p.id, whoName: p.name, kind: s.kind, title: own?.title ?? T.title, text: ask, goal, item: s.item, enemy: s.enemy, need: s.n ?? 1, have: 0, poi: s.poi, to: s.to, toName: s.to ? nameOf(s.to) : undefined, toSeed: s.seed, suspects: s.suspects, culprit: s.culprit, clues: 0, state: 'active', reward: { credits: Math.round((16 + d * 9) * worth), items, rel: 22, fame: Math.round((3 + d) * worth) } },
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
  // Somebody may have dealt with the camp before being asked to.
  if (q.kind === 'clear') { const poi = G.map.pois.find((p) => p.tag === q.poi), L = poi ? G.map.groups.filter((g) => g.tag === 'camp' && dist(g.x, g.y, poi.x, poi.y) < 320) : []; if (L.length && L.every((g) => G.d!.cleared[g.i] === -1)) setReady(q); }
}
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
  G.gain('credits', q.reward.credits);
  for (const i of q.reward.items) G.award(i.id, i.n);
  G.fame(q.reward.fame);
  G.save.helped++;
  G.sfx('level');
  if (a?.mem) { S.addRel(a.mem, q.reward.rel); a.mem.quest = 'done'; a.emote(44, 1.6); for (const t of a.person!.ties) if (t.kind === 'family' || t.kind === 'friend') S.addRel(S.mem(G.d!, t.to), 6); }
  if (q.kind !== 'bounty') S.log(G.save, `Helped ${q.whoName} in ${profile(q.seed, G.save.zero).name} with “${q.title}”.`);
}
export const doneLine = (q: S.Quest) => (q.kind === 'bounty' ? pick(THANKS) : (LOCAL_JOBS[questId(q.seed, q.who)]?.title === q.title ? LOCAL_JOBS[questId(q.seed, q.who)]! : QUEST_TEXT[q.kind]).done);

export function onKill(a: Actor): void {
  const id = a.def?.id;
  for (const q of G.save.quests) {
    if (q.state !== 'active') continue;
    if ((q.kind === 'hunt' || q.kind === 'bounty') && q.enemy === id && (q.kind === 'bounty' ? q.toSeed === undefined || q.toSeed === G.seed : q.seed === G.seed)) { q.have++; if (q.have >= q.need) setReady(q); else G.toast(`${ENEMIES[id!]!.name} · ${q.have}/${q.need}`, 53); }
    if (q.kind === 'clear' && q.seed === G.seed && a.tag === 'camp') { const poi = G.map.pois.find((p) => p.tag === q.poi); if (poi && !G.actors.some((o) => o !== a && o.tag === 'camp' && !o.dead && !o.gone && dist(o.homeX, o.homeY, poi.x, poi.y) < 320)) setReady(q); }
  }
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
/** Three fresh jobs a day, each pointing at a real seed where that creature really lives. */
export function bounties(): S.Quest[] {
  const s = G.save, today = S.day(s);
  if (s.bounty?.day === today) return s.bounty.list;
  const r = new Rng(hash32(s.born | 0, today + 991)), out: S.Quest[] = [], lv = S.renown(s);
  for (let i = 0; i < 3; i++) {
    const big = i === 2, lo = Math.max(1, lv - 1), hi = Math.min(10, lv + (big ? 3 : 2)), biome = r.pick(Object.keys(BIOME_INFO) as (keyof typeof BIOME_INFO)[]);
    const seed = findSeed(r, { biome, minDanger: lo, maxDanger: hi, ...(big ? { poi: 'den' } : {}) }), w: WorldProfile = profile(seed), wild = BIOME_INFO[biome].wild, one = r.pick(wild), herds = generate(w).groups, lives = (x: string) => herds.some((g) => g.enemy === x), enemy = big ? herds.find((g) => g.tag === 'apex')?.enemy ?? APEX[biome]! : lives(one) ? one : wild.find(lives) ?? one, n = big ? 1 : r.int(4, 6);
    out.push({ id: `b${today}:${i}`, seed, who: '', whoName: 'Bounty board', kind: 'bounty', title: `${w.name} · ${ENEMIES[enemy]!.name}${big ? '' : ' hunt'}`, text: big ? 'One quarry. Take company.' : 'Clear a path for the next traveller.', goal: `Seed ${seed} · Defeat ${ENEMIES[enemy]!.name} × ${n}`, enemy, need: n, have: 0, toSeed: seed, state: 'active', reward: { credits: Math.round((30 + w.danger * 14) * (big ? 2.2 : 1)), items: big ? [{ id: r.pick(['alloy', 'rift', 'circuit']), n: 3 }] : [{ id: r.pick(['medgel', 'cell', 'battery', 'lens']), n: 2 }], rel: 0, fame: Math.round((5 + w.danger * 1.5) * (big ? 2 : 1)) } });
  }
  s.bounty = { day: today, list: out };
  return out;
}
export const tracked = () => G.save.quests.filter((q) => q.state === 'active' || q.state === 'ready');

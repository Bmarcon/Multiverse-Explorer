// Lost property, sold by the lot. What each of them will go to is settled before anybody sits down, so trying again tomorrow is no use and neither is trying again tonight.
import { BIDDERS, HAMMER, LOTS, RESALE, RIVALS, SALE, type Lot, type Rival } from '../../content/square.ts';
import { Rng, hash32 } from '../../engine/rng.ts';
import type { Actor } from '../../game/actor.ts';
import { G } from '../../game/game.ts';
import { wait } from '../../game/places.ts';
import * as S from '../../game/state.ts';
import { STORY, type Topic } from '../../game/talk.ts';
import { by, cash, hero, log, pay, pick, scene, st, tell, type Say } from '../lib.ts';

export const EVERY = 4, PER = 2;
const LIST = Object.keys(RIVALS) as Rival[], five = (n: number) => Math.max(5, Math.round(n / 5) * 5);
/** The order they come up in, for this save. */
export const order = (s = G.save): Lot[] => new Rng(hash32(hash32(s.zero, s.born | 0), 0xa0c7)).shuffle([...LOTS]);
export const left = (s = G.save): Lot[] => order(s).filter((l) => !s.lots?.[l.id]);
const sold = (s: S.Save) => Object.values(s.lots ?? {}).filter((q) => q.d === S.day(s)).length;
/** The lots still to come today. Not turning up costs nothing: they wait for the next one. */
export const today = (s = G.save): Lot[] => (s.story.wait && (S.day(s) + (s.born >>> 3)) % EVERY === 0 ? left(s).slice(0, Math.max(0, PER - sold(s))) : []);
export const limit = (s: S.Save, l: Lot, r: Rival): number => five(l.base * 1.8 * (l.love[r] ?? 1) * new Rng(hash32(hash32(s.zero, s.born | 0), hash32(LOTS.indexOf(l), LIST.indexOf(r) + 0x51))).range(0.85, 1.15));
/** What somebody would say next, or nothing if it is more than they came with. */
export function answer(s: S.Save, l: Lot, r: Rival, at: number): number | undefined { const n = r === 'bodkin' ? at + 5 : r === 'tuppence' ? at + 10 : five(Math.ceil((at + 5) / 25) * 25), top = limit(s, l, r); return n <= top ? n : at + 5 <= top ? five(Math.floor(top / 5) * 5) : undefined; }
export const opening = (l: Lot): number => five(l.base * 0.7);
/** Everybody has stopped but the ones who are left, and they settle it between them. */
export function settle(s: S.Save, l: Lot, room: Rival[], at: number, holder?: Rival): { r: Rival; p: number } | undefined {
  const q = room.map((r) => ({ r, top: limit(s, l, r) })).filter((x) => x.top >= at).sort((a, b) => b.top - a.top || LIST.indexOf(a.r) - LIST.indexOf(b.r)); if (!q.length) return holder && { r: holder, p: at };
  if (q.length === 1) return { r: q[0]!.r, p: at }; return { r: q[0]!.r, p: Math.max(at, Math.min(q[0]!.top, q[1]!.top + 5)) };
}
const done = (s: S.Save, l: Lot, w: string, p: number) => { (s.lots ??= {})[l.id] = { w, p, d: S.day(s) }; };
/** It is yours, and what came with it is as well. */
function mine(l: Lot): void { G.toast(`${l.name} · on the shelves at home`, 60); if (l.id === 'crate') { G.award('alloy', 3); G.award('circuit', 4); G.award('rift', 2); } }
const num = (t: string, n: number) => t.replace('{n}', String(n));

async function sell(s: S.Save, l: Lot, toll: Say, who: Partial<Record<Rival, Actor>>): Promise<void> {
  const say = (r: Rival, t: string) => (who[r] ? by(who[r]!)(t) : tell(t)); let room = LIST.filter((r) => who[r]), at = opening(l), holder: Rival | undefined, mineNow = false, winked = false, turn = 0;
  const looked = new Set<Rival>(), warned = new Set<Rival>(), look = (r?: Rival) => { const a = r && who[r]; if (a) { G.cam.focus = a; a.hop = 0.6; } };
  await toll(`${l.name}. ${l.say}`); await toll(num(SALE.start, at));
  for (;;) {
    const small = mineNow || holder ? at + 10 : at, big = five(at * 1.6), next = holder ?? room.find((r) => !looked.has(r)); let act = '';
    await pick([
      { t: `Bid ${small}`, tag: 'coin', off: cash(small), run: () => { act = 'bid'; } },
      { t: `Jump to ${big}`, tag: 'coin', off: cash(big), run: () => { act = 'jump'; } },
      next && !looked.has(next) && { t: `Watch ${next === 'vesper' ? 'the Dowager' : next === 'bodkin' ? 'Mr Bodkin' : 'Tuppence'}`, tag: 'ask', run: async () => { act = 'look'; looked.add(next); look(next); await tell(RIVALS[next].look); } },
      room.includes('tuppence') && !winked && looked.has('tuppence') && { t: 'Wink at Tuppence', tag: 'heart', run: async () => { act = 'wink'; winked = true; look('tuppence'); await say('tuppence', 'I can do that! Look! No, that’s both. Hang on.'); room = room.filter((r) => r !== 'tuppence' || holder === r); } },
      { t: holder ? 'Let it go' : 'Not for me', tag: 'bye', run: () => { act = 'go'; } },
    ]);
    if (act === 'look' || act === 'wink') continue;
    if (act !== 'bid' && act !== 'jump') {
      const w = settle(s, l, room, at, holder); if (!w) { await toll(HAMMER.none); return; }
      if (w.r !== holder || w.p !== at) { look(w.r); await say(w.r, num(RIVALS[w.r].bid[0]!, w.p)); } await toll(HAMMER.going); done(s, l, w.r, w.p); G.persist(); G.sfx('break'); await say(w.r, RIVALS[w.r].won[LOTS.indexOf(l) % RIVALS[w.r].won.length]!); return;
    }
    at = act === 'jump' ? big : small; holder = undefined; mineNow = true; G.sfx('coin');
    // A big jump is a rude thing to do in front of a dowager, and she has nothing to prove.
    if (act === 'jump' && room.includes('vesper')) { room = room.filter((r) => r !== 'vesper'); look('vesper'); await say('vesper', RIVALS.vesper.out[1]!); }
    for (let i = 0; i < 3 && room.length && !holder; i++) {
      const r = room[(turn + i) % room.length]!, n = answer(s, l, r, at); if (n === undefined) continue;
      look(r); at = n; holder = r; mineNow = false; const top = limit(s, l, r);
      if (!warned.has(r) && top - n < top * 0.12) { warned.add(r); await tell(RIVALS[r].near); } await say(r, num(turn % 3 === 2 ? RIVALS[r].jump : RIVALS[r].bid[turn % 3 % RIVALS[r].bid.length]!, n)); turn++;
    }
    if (holder) continue;
    const last = room[turn % Math.max(1, room.length)]; if (last) { look(last); await say(last, RIVALS[last].out[0]!); }
    await toll(HAMMER.going); await wait(0.3); pay(at); done(s, l, 'me', at); G.persist(); G.sfx('level'); await toll(HAMMER.yours); mine(l); log(`I bought ${l.name.replace(/^(A|The|An)\b/, (m) => m.toLowerCase())} at the Long Wait, for ${at}.`); if (last) await say(last, RIVALS[last].lost); return;
  }
}
/** The whole evening. Get up in the middle of a lot, or close the game, and that lot has not been sold yet. */
export async function auction(toll: Actor): Promise<void> {
  const s = G.save, lots = today(s), say = by(toll), who = Object.fromEntries(LIST.flatMap((r) => { const a = G.person(r); return a ? [[r, a]] : []; })) as Partial<Record<Rival, Actor>>; if (!lots.length) return;
  await scene(async () => {
    if (!st().saleSeen) { st().saleSeen = 1; for (const t of SALE.first) await say(t); } await say(HAMMER.open);
    for (const [i, l] of lots.entries()) { if (i) await say(SALE.next); await sell(s, l, say, who); G.cam.focus = null; }
    await say(HAMMER.after);
  });
}
const lower = (t: string) => t[0]!.toLowerCase() + t.slice(1);
for (const r of LIST) STORY[r] = {
  safe: true,
  greet: () => { const l = BIDDERS[r].greet; return l[S.day(G.save) % l.length]; },
  topics: (a): Topic[] => {
    const s = G.save, say = by(a), n = Number(st()['talk:' + r] ?? 0), T = BIDDERS[r];
    return [...order(s).filter((l) => s.lots?.[l.id]?.w === r).slice(0, 3).map((l): Topic => { const p = five(s.lots![l.id]!.p * (r === 'bodkin' ? 1.25 : 1)); return { t: `Buy ${lower(l.name)} · ${p} credits`, tag: 'coin', off: cash(p), run: async () => {
      await say(RESALE[r]); pay(p); done(s, l, 'me', p); mine(l); log(`${RIVALS[r].name} let me have ${lower(l.name)} after all.`); G.persist();
    } }; }), { t: T.ask, tag: 'talk', run: async () => { st()['talk:' + r] = n + 1; await say(T.talk[n % T.talk.length]!); if (r === 'bodkin' && n % 3 === 1) await hero('What was it worth?'); } }];
  },
};

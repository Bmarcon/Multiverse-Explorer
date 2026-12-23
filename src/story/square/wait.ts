// The Long Wait: somewhere to sit down. The stories change, and some of them are about you.
import { JAMMED, SALE, SAT, STUB, STUBS, TALES, TICKET, TOLL, WAIT_FIRST, type Tale } from '../../content/square.ts';
import { ORIGINS } from '../../content/legends.ts';
import { Rng, hash32 } from '../../engine/rng.ts';
import type { Actor } from '../../game/actor.ts';
import { G } from '../../game/game.ts';
import * as S from '../../game/state.ts';
import { STORY, type Topic } from '../../game/talk.ts';
import { findSeed } from '../../world/profile.ts';
import { by, log, pick, scene, st, tell, wait, type Say } from '../lib.ts';
import { mark } from '../mysteries/lib.ts';
import { auction, today } from './auction.ts';

/** What has to have happened before a story can be told. */
const TRUE: Record<string, (s: S.Save) => boolean> = {
  lit3: (s) => s.lit.length >= 3, dead: (s) => !!s.story.tape && !s.dog, dog: (s) => s.dog, corin: (s) => !!s.myst?.corin?.done, village: (s) => !!s.myst?.village?.done, light: (s) => s.myst?.light?.done === 'home', links2: (s) => (s.links?.length ?? 0) >= 2,
  hall: (s) => Object.values(s.lives ?? {}).some((r) => r.id === 'hall' && !!r.end && r.end !== 'cut'), greyHome: (s) => !!s.story.greyHome && !s.story.greyDead, greyDead: (s) => !!s.story.greyDead, legend: (s) => s.weapons.some((w) => ORIGINS.some((o) => o.id === w.id)),
};
const told = () => String(st().told ?? '').split(',').filter(Boolean);
export const able = (s = G.save): Tale[] => TALES.filter((t) => !t.if || TRUE[t.if]?.(s));
/** One you have not had, about you if there is one. When they have all been round, they go round again. */
export function nextTale(s = G.save): Tale { const had = told(), l = able(s), n = l.filter((t) => !had.includes(t.id)), mine = n.find((t) => t.if && had.length % 2 === 1); if (!n.length) { st().told = ''; return nextTale(s); } return mine ?? n.find((t) => !t.if) ?? n[0]!; }
export async function tale(say: Say): Promise<void> { const t = nextTale(); for (const q of t.t) await say(q); st().told = [...told(), t.id].join(','); }

/** Take the weight off. An hour goes by, and somebody always starts. */
export async function sit(): Promise<void> {
  const s = G.save, l = G.actors.filter((a) => a.person && a.team === 'folk' && !a.ally && !a.hidden && a.tag !== 'crew' && !(a.person.job === 'child'));
  const n = Number(st().sat ?? 0); st().sat = n + 1; await tell(SAT[n % SAT.length]!);
  for (;;) {
    let up = false; await pick([
      { t: 'Listen for a while', tag: 'talk', run: async () => { const a = l[(n + told().length) % Math.max(1, l.length)]; G.ui.endTalk(); await G.ui.fade(true); s.clock += 60; G.player.hp = G.player.maxHp; await wait(0.3); await G.ui.fade(false); if (a) { G.cam.focus = a; a.face(G.player.x, G.player.y); await tale(by(a)); G.cam.focus = null; } } },
      { t: 'Get up', tag: 'bye', run: () => { up = true; } },
    ]); if (up) return;
  }
}
/** One ticket a day. The number's always somewhere, and now and then it's somewhere else. */
export async function ticket(): Promise<void> {
  const s = G.save, d = S.day(s), n = Number(st().tickets ?? 0); if (st().ticketDay === d) { await tell('It clicks, and thinks better of it. One each a day, says the sign.'); return; }
  st().ticketDay = d; st().tickets = n + 1; for (const t of TICKET.slice(0, n ? 1 : 2)) await tell(t);
  if (n % 3 === 2) { await tell(JAMMED[Math.floor(n / 3) % JAMMED.length]!); return; }
  const r = new Rng(hash32(hash32(s.zero, s.born | 0), 0x71c + n)), seed = findSeed(r, { maxDanger: Math.min(8, S.renown(s) + 2) }, 1000, 9999), p = G.profile(seed);
  await tell(STUB[n % STUB.length]!.replace('{s}', String(seed)).replace('{t}', STUBS[p.biome] ?? 'Mind how you go.')); mark(seed, 'It was on a ticket from the Long Wait.');
}

let about: string[] = [];
export const whoElse = (l: string[]): void => { about = l; };
STORY.toll = {
  safe: true,
  before: async (a) => { const s = st(), say = by(a); if (s.toll) return undefined; s.toll = 1; a.mem!.met = true; for (const t of TOLL.first) await say(t); return 'menu'; },
  greet: () => (today().length ? 'You’re in time. Don’t scratch your nose, you’ll end up with a wardrobe.' : TOLL.greet[S.day(G.save) % TOLL.greet.length]),
  topics: (a): Topic[] => {
    const say = by(a), l = today(), n = Number(st().tollTalk ?? 0), out: Topic[] = [];
    if (l.length) out.push({ t: 'Start the sale', tag: 'quest', run: async () => { G.ui.endTalk(); await auction(a); return 'end'; } });
    out.push({ t: 'Heard a good one lately?', tag: 'talk', run: () => tale(say) });
    out.push({ t: 'What do you do here all day?', tag: 'talk', run: async () => { st().tollTalk = n + 1; await say(TOLL.talk[n % TOLL.talk.length]!); } });
    out.push({ t: 'Who’s been in?', tag: 'ask', run: async () => { await say(about.length ? TOLL.who.replace('{l}', about.length > 1 ? `${about.slice(0, 2).join(' and ')}` : about[0]!).replace('They’ll', about.length > 1 ? 'They’ll both' : 'They’ll') : TOLL.nobody); } });
    if (!st().tollBoard) out.push({ t: 'Who changes the number on the wall?', tag: 'ask', run: async () => { st().tollBoard = 1; await say(TOLL.board); } });
    if (st().saleSeen && !l.length) out.push({ t: 'When’s the next sale?', tag: 'coin', run: async () => { await say(SALE.soon[0]!); } });
    return out;
  },
};
export async function firstWait(): Promise<void> { if (st().waitSeen) return; st().waitSeen = 1; await scene(async () => { for (const t of WAIT_FIRST) await tell(t); }); log('There’s a room at the Citadel called the Long Wait. It’s got chairs, and soup, and nobody in it wanted anything from me.'); }
/** Somebody in there who would rather tell you a story than be asked anything. */
export const patron = (a: Actor, say: Say): Topic[] => (G.map.hall === 'wait' && a.person && !a.ally && !a.person.story && a.tag !== 'crew' ? [{ t: 'Go on, tell me one', tag: 'talk', run: () => tale(say) }] : []);

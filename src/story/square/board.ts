// The other board. Ott's has prices on it. This one has everything else.
import { CARDS, NEWS_HALLS, SALE, SEEN } from '../../content/square.ts';
import { Rng, hash32 } from '../../engine/rng.ts';
import { G } from '../../game/game.ts';
import * as S from '../../game/state.ts';
import { BIOME_INFO, LAWS, findSeed } from '../../world/profile.ts';
import { going } from '../lives/index.ts';
import { LIFE } from '../lives/lib.ts';
import { follow, rumour } from '../mysteries/index.ts';
import { mark } from '../mysteries/lib.ts';
import { today } from './auction.ts';

/** `run` is what the button does. A card you have dealt with says so, and stays up until tomorrow. */
export interface Card { id: string; t: string; note?: string; act?: string; run?: () => void; big?: boolean; art?: string }
/** Things with somebody waiting on the end of them. Bounties and missing people add theirs here. */
export const pinned: ((s: S.Save) => Card[])[] = [];

const taken = (id: string) => String(G.save.story.cards ?? '').split(',').includes(id);
const take = (id: string) => { const l = String(G.save.story.cards ?? '').split(',').filter(Boolean); if (!l.includes(id)) l.push(id); G.save.story.cards = l.slice(-12).join(','); };
/** Somewhere worth going, settled by the day. It is never anywhere you have been when it goes up. */
export function sighting(s: S.Save): { seed: number; t: string } {
  const d = Math.floor(S.day(s) / 2), r = new Rng(hash32(hash32(s.zero, s.born | 0), hash32(d, 0x5ee4))), top = Math.min(9, S.renown(s) + 2), kind = (['law', 'rich', 'vault', 'full'] as const)[d % 4]!;
  const put = String(s.story.sight ?? '').split(':').map(Number); let seed = put[0] === d ? put[1]! : 0;
  if (!seed) { for (let i = 0; i < 6; i++) { seed = findSeed(r, kind === 'law' ? { law: r.pick(Object.keys(LAWS)) as keyof typeof LAWS, maxDanger: top } : kind === 'rich' ? { minRich: 1.4, maxDanger: top } : kind === 'vault' ? { poi: 'vault', maxDanger: top } : { state: 'thriving', maxDanger: top }); if (!s.worlds[seed]?.visits) break; } s.story.sight = `${d}:${seed}`; }
  const p = G.profile(seed), t = SEEN[kind][d % SEEN[kind].length]!.replaceAll('{s}', String(seed)).replaceAll('{b}', BIOME_INFO[p.biome].label).replaceAll('{l}', p.law ? LAWS[p.law].label.toLowerCase() : '').replaceAll('{p}', p.name);
  return { seed, t };
}
export function cards(s = G.save): Card[] {
  const d = S.day(s), out: Card[] = pinned.flatMap((f) => f(s)), l = today(s), n = new Rng(hash32(s.born | 0, 0xb0a2)).shuffle(CARDS.map((_, i) => i));
  if (l.length) out.push({ id: 'sale', t: SALE.board.replace('{l}', l.map((q) => q.name).join('. ')), big: true });
  // A town that has been trying to get hold of you, for somebody who never plays their messages.
  for (const x of going(s)) if (!x.r.at && !x.f('heard')) { const a = x.p('a'), L = LIFE[x.r.id]!; if (a) out.push({ id: `l${x.seed}`, t: `MESSAGE for ${s.name}, taken down by No. 9. “${L.call(x)[0]}”`, note: `${a.name}, ${x.town} · ${x.seed}`, act: 'Take it down', run: () => { x.set('heard'); mark(x.seed, 'They’ve been trying to get hold of you.'); } }); }
  const q = rumour(s); if (q && q.seed !== undefined) out.push({ id: `r${q.seed}`, t: `OVERHEARD. “${q.t}”`, act: 'Take it down', run: () => { follow(s, q); S.log(s, `Pinned to the noticeboard. “${q.t}”`); } });
  const e = sighting(s), id = `s${e.seed}`; out.push({ id, t: e.t, ...(s.worlds[e.seed]?.visits ? { note: 'You’ve been. It was all true.' } : { act: 'Copy the number', run: () => { mark(e.seed, 'It was on the noticeboard.'); } }) });
  if (s.story.wait && !s.story.waitSeen) out.push({ id: 'wait', t: NEWS_HALLS[0]! }); if (s.story.hall && !s.story.pell) out.push({ id: 'hall', t: NEWS_HALLS[1]! });
  for (let i = 0; i < 2; i++) { const k = n[(d * 2 + i) % n.length]!; out.push({ id: `c${k}`, t: CARDS[k]! }); }
  return out.map((c) => (c.run ? (taken(c.id) ? { ...c, act: undefined, run: undefined, note: c.note ?? 'You’ve got it.' } : { ...c, run: () => { take(c.id); c.run!(); G.sfx('ui'); G.persist(); } }) : c));
}

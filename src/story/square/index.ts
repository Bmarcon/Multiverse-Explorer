// The Citadel, growing: two rooms off the square, people passing through with something to sell, and a board that isn't about money.
import { BIDDERS, PASSING, TRAVELLERS, type Rival, type Traveller } from '../../content/square.ts';
import { ITEMS } from '../../content/items.ts';
import { Rng, hash32 } from '../../engine/rng.ts';
import { chatter } from '../../game/echoes.ts';
import { G } from '../../game/game.ts';
import { propHooks } from '../../game/interact.ts';
import { linked } from '../../game/lines.ts';
import { CITADEL, SQUARE, enterHall, outToday, sent, story, visitor, type Hall } from '../../game/places.ts';
import * as S from '../../game/state.ts';
import { STORY, needed, word, type StockLine, type Topic } from '../../game/talk.ts';
import { TILE, type GameMap } from '../../world/map.ts';
import type { Person } from '../../world/people.ts';
import { BIOMES, BIOME_INFO, findSeed } from '../../world/profile.ts';
import { M, by, cash, cast, log, pay, st, tell } from '../lib.ts';
import { mark } from '../mysteries/lib.ts';
import { today } from './auction.ts';
import { cases, dressed, fresh, out as put } from './museum.ts';
import { firstWait, patron, sit, ticket, whoElse } from './wait.ts';

const T = TILE;
// ---- the rooms --------------------------------------------------------------------------------------------------------------
const DOOR: Record<'wait' | 'museum', [number, number]> = { wait: [13, 10.6], museum: [47, 10.6] };
const at = (k: 'wait' | 'museum') => ({ x: DOOR[k][0] * T, y: DOOR[k][1] * T + 22 });
export const HALLS: Record<'wait' | 'museum', Hall> = {
  wait: { id: 'wait', bg: 'in_wait', name: 'The Long Wait', w: 300, h: 224, dark: 0.26, back: at('wait'), exit: { x: 153, y: 202 },
    solid: [[0, 0, 300, 98], [0, 0, 18, 224], [284, 0, 300, 224], [0, 206, 126, 224], [180, 206, 300, 224], [18, 90, 60, 168], [64, 112, 130, 148], [18, 172, 98, 206], [204, 142, 284, 172], [206, 172, 284, 206], [250, 90, 290, 110]],
    lights: [[76, 40, 120, '#ffb45e'], [212, 90, 100, '#ff9a4a'], [268, 60, 60, '#ff7a5a'], [150, 160, 120, '#ffc98a']] },
  museum: { id: 'museum', bg: 'in_museum', name: 'The Museum', w: 400, h: 288, dark: 0.22, back: at('museum'), exit: { x: 206, y: 270 },
    solid: [[0, 0, 400, 152], [0, 152, 90, 176], [310, 152, 400, 176], [0, 176, 58, 208], [342, 176, 400, 208], [0, 208, 32, 288], [368, 208, 400, 288], [0, 264, 168, 288], [244, 264, 400, 288]],
    lights: [[206, 110, 130, '#ffe2a8'], [100, 200, 90, '#bfe8ff'], [310, 200, 90, '#bfe8ff'], [206, 230, 130, '#ffe2a8']] },
};
/** Where the cases stand, in the order they are written. */
const CASE: [number, number][] = [[104, 196], [308, 196], [70, 240], [342, 240], [262, 178]];

/** The waiting room opens once you know your way about. The museum opens when there is something to put in it. Neither ever shuts. */
function open(s = G.save): void {
  const q = s.story; if (!q.wait && s.act >= 2 && Number(q.visits ?? 0) >= 3) q.wait = 1; if (!q.hall && q.wait && s.act >= 3 && Number(q.visits ?? 0) >= 4 && fresh(s).length) q.hall = 1;
}
story.grow = (_m, disc, path) => {
  const s = G.save; open(s); const w = !!s.story.wait, h = !!s.story.hall;
  if (w) { disc(13, 9.6, 5.4); path([20, 15], [14, 11]); } if (h) { disc(47, 9.6, 5.4); path([40, 15], [46, 11]); }
  return (at) => {
    if (w) {
      at('lm_tavern', 13, 9.6, 104, 40, { kind: 'landmark', light: { r: 120, c: '#ffb45e', dy: -40 } }); at('', 13, 10.6, 0, 0, { kind: 'use', tag: 'hall:wait', label: 'The Long Wait' });
      at('pr_crystal_12', 17, 12.4, 10, 8, { kind: 'light', light: { r: 90, c: '#ffd98a', dy: -44 } }); at('pr_crystal_14', 9.6, 12, 34, 12, { kind: 'deco' });
      at('pr_myst_20', 26.4, 31.4, 34, 10, { kind: 'use', tag: 'cards', label: 'Noticeboard', light: { r: 50, c: '#ffc36b', dy: -30 } });
    }
    if (h) {
      at('lm_museum', 47, 9.6, 116, 40, { kind: 'landmark', light: { r: 120, c: '#cfe4ff', dy: -40 } }); at('', 47, 10.6, 0, 0, { kind: 'use', tag: 'hall:museum', label: 'The Museum' });
      at('pr_crystal_12', 43, 12.4, 10, 8, { kind: 'light', light: { r: 90, c: '#dfe9ff', dy: -44 } }); at('pr_crystal_14', 50.6, 12, 34, 12, { kind: 'deco' });
    }
  };
};

// ---- who is in them -----------------------------------------------------------------------------------------------------------
const still = { still: true, home: -1 } as const, SEAT: [number, number][] = [[142, 140], [108, 168], [194, 144], [198, 190], [270, 134]];
const bidder = (r: Rival, x: number, y: number): Person => { const b = BIDDERS[r]; return cast(r, { vesper: 'The Dowager Vesper', bodkin: 'Mr Bodkin', tuppence: 'Tuppence' }[r], b.sprite, b.job, b.traits as Person['traits'], b.danger, { x, y }, -1, { ...still, story: r, title: b.title, likes: b.likes, pitch: b.pitch }); };
/** People with nowhere to be. The ones who aren't out in the square today, so nobody is ever in two places. */
const idle = (): Person[] => [...sent().slice(SQUARE).map((n) => visitor(n, 0, 0)), ...outToday().rest].map((p) => ({ ...p, still: true }));
function dressWait(m: GameMap): Person[] {
  const s = G.save, sale = today(s).length > 0, here: Rival[] = sale ? ['vesper', 'bodkin', 'tuppence'] : st().saleSeen ? [(['vesper', 'bodkin', 'tuppence'] as const)[S.day(s) % 3]!] : [], rest = idle();
  const use = (tag: string, x: number, y: number, label: string, sprite = '', o = {}) => m.add({ sprite, x, y, bw: 0, bh: 0, kind: 'use', tag, label, ...o });
  use('wait:sit', 98, 154, 'Sit down'); use('wait:ticket', 266, 114, 'Ticket machine'); if (sale) { m.block(use('wait:sale', 178, 116, 'Today’s lots', 'pr_life_10', { bw: 22, bh: 10 })); }
  const seats = [...SEAT], out: Person[] = [cast('toll', 'Mrs Toll', 'toll', 'elder', ['warm', 'curious'], 2, { x: 212, y: 112 }, -1, { ...still, story: 'toll', title: 'The Long Wait', likes: ['tea', 'book'], pitch: 1.02 })];
  for (const r of here) { const [x, y] = seats.shift()!; out.push(bidder(r, x, y)); }
  for (const p of rest.slice(0, sale ? 1 : 3)) { const [x, y] = seats.shift()!; p.x = x; p.y = y; out.push(p); }
  whoElse(rest.slice(sale ? 1 : 3).map((p) => p.name)); return out;
}
/** Each case holds up the last thing put in it. The empty ones are empty on purpose. */
function plinths(m: GameMap): void {
  const got = G.save.museum ?? [];
  for (const c of cases()) { const q = m.byTag.get('case:' + c.id), last = c.pieces.filter((p) => got.includes(p.id)).sort((a, b) => got.indexOf(b.id) - got.indexOf(a.id))[0]; if (q) q.over = last ? [{ s: last.art, dx: 0, dy: last.art.startsWith('icons_') || last.art.startsWith('weapons_') || last.art.startsWith('keep_') ? -44 : -33, k: last.art.startsWith('cr_') ? 0.24 : last.art.startsWith('pr_') ? 0.5 : 0.8 }] : undefined; }
}
function dressMuseum(m: GameMap): Person[] {
  cases().forEach((c, i) => { const [x, y] = CASE[i]!; m.block(m.add({ sprite: 'pr_life_1', x, y, bw: 26, bh: 12, kind: 'use', tag: 'case:' + c.id, label: c.name, light: { r: 46, c: '#fff2cf', dy: -34 } })); });
  if (put(G.save).length * 2 >= cases().flatMap((c) => c.pieces).length) m.block(m.add({ sprite: 'pr_life_12', x: 150, y: 214, bw: 40, bh: 8, kind: 'deco' }));
  plinths(m); dressed.f = () => { if (G.map === m) plinths(m); };
  const seen = idle().slice(3, 5); [[150, 236], [270, 226]].forEach(([x, y], i) => { const p = seen[i]; if (p) { p.x = x!; p.y = y!; } });
  return [cast('pell', 'Pell', 'pell', 'scholar', ['curious', 'warm'], 2, { x: 206, y: 172 }, -1, { ...still, story: 'pell', title: 'Curator', likes: ['book', 'tea', 'record'], pitch: 1.0 }), ...seen];
}

// ---- passing through ---------------------------------------------------------------------------------------------------------
/** What has to be true before each of them has a reason to come. */
const DUE: Record<string, (s: S.Save) => boolean> = {
  osgood: (s) => s.lit.length >= 3, marguerite: (s) => Object.values(s.worlds).filter((w) => w.seed >= 0 && w.visits > 0).length >= 8, pike: (s) => Object.entries(s.codex.fish).some(([k, n]) => k !== 'boot' && n > 0), nan: () => true, halloway: (s) => (s.links?.length ?? 0) >= 1, brass: (s) => s.act >= 4,
};
/** They stay two days, there are never more than two of them, and the same faces come round again. */
export function passing(s = G.save): Traveller[] {
  if (!s.story.wait) return []; const l = TRAVELLERS.filter((t) => DUE[t.id]!(s)), turn = Math.floor(S.day(s) / 2), n = Math.min(2, Math.ceil(l.length / 2)), first = (turn * n + (s.born >>> 5)) % l.length;
  return Array.from({ length: n }, (_, i) => l[(first + i) % l.length]!);
}
const line = (id: string, n: number, k = 1): StockLine => ({ id, n, price: Math.max(1, Math.round(ITEMS[id]!.price * k)) }), FISH = ['fish', 'oddfish', 'goldfish', 'ghostfish'];
const WARES: Record<string, (r: Rng) => StockLine[]> = {
  osgood: (r) => [line('battery', r.int(4, 7), 0.9), line('ember', r.int(3, 5), 0.9), line('cell', 4, 0.9), line('resin', 8, 0.9), line('tea', 2)],
  marguerite: (r) => [line('book', 2), line('ink', r.int(1, 3)), line('smoke', 3), line('lens', 3)],
  pike: (r) => [line('lure', 5, 0.85), line('fish', 4), line('chitin', r.int(3, 6), 0.9), line('gel', r.int(2, 4), 0.9)],
  nan: (r) => [...r.sample(['tea', 'record', 'toy', 'book', 'whisky', 'scarf', 'watch'], 5).map((i) => line(i, r.int(1, 2), 0.8)), line('cloth', 12, 0.7), line('scrap', 20, 0.7)],
  halloway: (r) => { const l = [...new Set((G.save.links ?? []).flat())]; return [...new Set(r.shuffle(l).map((n) => BIOME_INFO[G.profile(n).biome].res[0]!))].slice(0, 4).map((id) => line(id, r.int(3, 5), 0.85)).concat(line('stew', 3), line('bread', 5)); },
  brass: (r) => [line('circuit', r.int(3, 6), 0.9), line('copper', 14, 0.8), line('screws', 40, 0.8), line('alloy', r.int(1, 3)), line('stim', 2)],
};
/** Somewhere you have never been the like of. */
function mapFor(s: S.Save, n: number): { seed: number; t: string } { const been = new Set(s.codex.biomes), l = BIOMES.filter((b) => !been.has(b)), r = new Rng(hash32(s.born | 0, 0x3a9 + n)), b = l.length ? r.pick(l) : r.pick(BIOMES), seed = findSeed(r, { biome: b, maxDanger: Math.min(9, S.renown(s) + 2), poi: 'well' }); return { seed, t: BIOME_INFO[G.profile(seed).biome].label }; }
for (const t of TRAVELLERS) STORY[t.id] = {
  safe: true,
  greet: () => t.greet[S.day(G.save) % t.greet.length],
  topics: (a): Topic[] => {
    const s = G.save, say = by(a), k = 'talk:' + t.id, n = Number(st()[k] ?? 0), out: Topic[] = [{ t: 'Let’s see what you’ve got', tag: 'coin', run: async () => { const r = new Rng(hash32(Math.floor(S.day(s) / 2), t.id.length * 91 + t.id.charCodeAt(1))); await G.ui.open('shop', { stock: WARES[t.id]!(r), factor: S.priceFactor(M(CITADEL, t.id)), who: t.name, buys: true, portrait: t.sprite, seed: CITADEL, id: t.id }); } }];
    if (t.id === 'marguerite') { const c = Number(st().maps ?? 0), price = 40 + c * 6; out.push({ t: `Buy a map · ${price} credits`, tag: 'coin', off: cash(price), run: async () => { const q = mapFor(s, c); pay(price); st().maps = c + 1; await say(`${q.seed}. ${G.profile(q.seed).name}. ${q.t}. There’s a well, about there. I’ve put the bench in.`); mark(q.seed, 'Marguerite drew me a map of it. She put the bench in.'); log(`Marguerite Bly sold me a map of ${q.seed}, ${G.profile(q.seed).name}.`); } }); }
    if (t.id === 'pike') { const l = FISH.filter((id) => S.count(s, id) > 0), sum = l.reduce((m, id) => m + Math.round(ITEMS[id]!.price * 0.9) * S.count(s, id), 0); out.push({ t: l.length ? `Sell him your fish · ${sum} credits` : 'Do you buy fish?', tag: 'coin', run: async () => { if (!l.length) { await say('All day long. Bring me one that’s got something to say.'); return; } for (const id of l) S.take(s, id, S.count(s, id)); G.gain('credits', sum); await say(['Look at the FACE on that. I’m not selling this one.', 'There you are. Don’t tell the others what I paid for you. Not you. Him.'][n % 2]!); } }); }
    out.push({ t: t.ask, tag: 'talk', run: async () => { st()[k] = n + 1; await say(t.talk[n % t.talk.length]!); } });
    return out;
  },
};
const PITCH: [number, number][] = [[21.6, 31.6], [38.2, 31.6]];
function pitches(m: GameMap): Person[] {
  return passing().map((t, i) => { const [x, y] = PITCH[i]!, q = m.nearestFree(x * T, y * T, 12); m.block(m.add({ sprite: 'pr_life_23', x: q.x + (i ? 34 : -34), y: q.y + 4, bw: 30, bh: 12, kind: 'stall', light: { r: 70, c: '#ffc36b', dy: -20 } }));
    return cast(t.id, t.name, t.sprite, t.job, t.traits as Person['traits'], 2, q, -1, { ...still, story: t.id, title: t.title, likes: t.likes, pitch: t.pitch }); });
}

export function initSquare(): void {
  const people = story.people; story.people = (seed, m) => (seed === CITADEL ? [...people(seed, m), ...pitches(m)] : people(seed, m));
  story.needed = (seed, id) => needed.f({ seed, id });
  const entered = story.entered; story.entered = async () => {
    await entered(); if (G.kind !== 'citadel' || G.map.hall) return; const q = st();
    if (q.wait && !q.waitTold) { q.waitTold = 1; G.toast('Somebody’s put the lights on, north-west', 53); } else if (q.hall && !q.hallTold) { q.hallTold = 1; G.toast('There’s a new door, north-east', 53); }
    else if (passing().length && !q.passed) { q.passed = 1; G.toast(PASSING, 36); }
  };
  const was = word.topics; word.topics = (a, say) => [...patron(a, say), ...was(a, say)];
  propHooks.push(async (p) => {
    if (G.kind !== 'citadel' || !p.tag) return false; const [k, id] = p.tag.split(':');
    if (k === 'hall') { const h = HALLS[id as 'wait']; G.ui.endTalk(); enterHall(h, id === 'wait' ? dressWait : dressMuseum); G.ui.banner(h.name, id === 'wait' ? 'Sit anywhere' : 'Please lean a little'); if (id === 'wait') { const l = G.actors.filter((a) => a.person && !a.person.story && !a.ally && a.team === 'folk'); if (l[0] && l[1]) chatter(l[0], ['…and that was only the Monday.', 'No! What did you say?', 'You’d have to know my brother.'], l[1], 6); await firstWait(); } return true; }
    if (k === 'cards') { await G.ui.open('cards'); return true; }
    if (k === 'case') { await G.ui.open('museum', { id }); return true; }
    if (k !== 'wait') return false;
    if (id === 'sit') await sit(); else if (id === 'ticket') await ticket(); else { const l = today(); await tell(l.length ? `Two luggage labels, tied to nothing yet. ${l.map((q) => `“${q.name}.”`).join(' ')}` : 'That’s all there is tonight.'); }
    return true;
  });
  G.hooks.end.push(() => { dressed.f = () => {}; whoElse([]); });
}

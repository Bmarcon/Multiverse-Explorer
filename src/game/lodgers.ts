// The ones you’ve let go for good, and what a place is like with one living in it. Each changes one thing. After a few days it gets to be a nuisance as well, and that’s your fault, so it’s your job.
import { dist } from '../engine/math.ts';
import { Rng, hash32 } from '../engine/rng.ts';
import { ENEMIES } from '../content/enemies.ts';
import { ITEMS } from '../content/items.ts';
import { ALONE, FAULT, LODGERS, type Lodger } from '../content/strays.ts';
import type { Building, SpawnGroup } from '../world/map.ts';
import type { Person } from '../world/people.ts';
import type { Actor } from './actor.ts';
import { beast, did, now, type Change } from './deeds.ts';
import { chatter, doorOf, meet, notice, put, roam, spot, stranger, words } from './echoes.ts';
import { makeFoe, shoo } from './foes.ts';
import { G } from './game.ts';
import { called } from './home.ts';
import { caravanStock } from './interact.ts';
import { roster } from './places.ts';
import { checkClears } from './quests.ts';
import * as S from './state.ts';
import { regard, type StockLine } from './talk.ts';
import { more, type Task } from './track.ts';

type At = { x: number; y: number };
const say = (t: string) => G.ui.say(null, t);
const nameOf = (id: string): string => ENEMIES[id]?.name ?? 'thing';
/** Whoever’s still there. */
const home = (s: S.Save, seed: number): Person[] => { const d = s.worlds[seed]; return roster(seed).filter((p) => { const m = d?.people[p.id]; return !m?.dead && !m?.away && !m?.moved; }); };
/** Whoever it’s picked on. The same person all the way through, unless something happens to them. */
export function victim(seed: number, s = G.save): Person | undefined { const l = home(s, seed), k = l.filter((p) => p.job !== 'child' && !p.quiet), w = k.length ? k : l; return w[hash32(seed, 0xbea57) % Math.max(1, w.length)]; }
export const living = (seed = G.seed, s = G.save) => beast(s.worlds[seed], now(s), home(s, seed).length > 0);

// ---- this visit ----------------------------------------------------------------------------------------------------
interface Den { id: string; L: Lodger; lvl: number; calm: boolean; a?: Actor; at: At; who?: Person; seed: number; came: boolean; howl: number }
let den: Den | null = null;
/** You’ve only just got here. Nobody’s been let go yet, as far as anybody can see. */
export const vacate = (): void => { den = null; };
const on = (id: string, lvl = 2): Den | null => (den && den.id === id && den.lvl >= lvl && G.seed === den.seed ? den : null);
/** In the middle of town, or by where you come in if there isn’t one. */
const middle = (): At => (G.people.length ? G.map.centre : G.map.spawn);
/** Little heaps of something, that are there again tomorrow. */
function crop(l: { id: string; n: number }[], key: string, sprite: (id: string) => string, label: (id: string) => string, at: (i: number) => At, light?: string): void {
  const d = G.d!, today = S.day(G.save); l.forEach((k, i) => {
    const tag = `${key}${i}`; if ((d.opened[tag] ?? 0) > today) return; const c = at(i), q = spot(c.x, c.y, 34, 200); if (!q) return;
    const p = put(sprite(k.id), q, { label: label(k.id), ...(light ? { light: { r: 34, c: light, dy: -6 } } : {}) }, () => { G.map.removeProp(p); d.opened[tag] = S.day(G.save) + 1; G.worked(1); G.sfx(k.id === 'herb' ? 'pickup' : 'break', q.x, q.y); G.sparks(q.x, q.y - 10, 10, light ?? '#8df59a', 80); for (let j = 0; j < k.n; j++) G.drop(k.id, 1, q.x, q.y); });
  });
}
const DOES: Record<string, (D: Den, r: Rng) => void> = {
  beeknight: (D, r) => {
    // The raiders have gone, and they haven’t left the light on.
    for (const g of G.map.groups) if (g.tag === 'camp' && ENEMIES[g.enemy]?.human) G.d!.cleared[g.i] = -1; checkClears();
    const c = G.map.pois.find((p) => p.kind === 'camp'); if (c) { const q = spot(c.x + 40, c.y + 70, 40); if (q) put('pr_echo_4', q, { bw: 20, bh: 8, label: 'A note' }, 'It’s been written in a hurry. “GONE. NOT COMING BACK. IT BOWED FIRST.”'); }
    if (!G.people.length) return; const t = middle(), q = spot(t.x - 130, t.y + 110, 70, 380); if (!q) return; put('lm_stall_food', q, { bw: 104, bh: 30, kind: 'stall', light: { r: 90, c: '#ffc24a', dy: -50 } });
    const a = stranger('farmerm', { x: q.x + 4, y: q.y + 18 }, { hue: 45 }), stock: StockLine[] = [{ id: 'sv_bloom', n: 3, price: 25 }, { id: 'bread', n: 4, price: ITEMS.bread!.price }, { id: 'resin', n: 6, price: ITEMS.resin!.price }]; if (r.chance(0.5)) stock.push({ id: 'medgel', n: 1, price: ITEMS.medgel!.price });
    chatter(a, ['Honey! Fresh honey! Mind the lance!', 'It lets us have what it doesn’t want.'], undefined, 15); meet(a, 'The honey stall', async () => { await G.ui.open('shop', { stock, factor: regard.price(), who: 'The honey stall', buys: false, portrait: 'farmerm', seed: G.seed, id: 'honey' }); });
  },
  golem: (D, r) => {
    crop(Array.from({ length: 6 }, () => ({ id: 'herb', n: 2 })), 'moss', () => 'pr_verdant_8', () => 'Pick healing herb', (i) => ({ x: D.at.x + Math.cos(i * 1.05) * (90 + i * 16), y: D.at.y + Math.sin(i * 1.05) * (70 + i * 14) }));
    const a = G.map.spawn, b = middle(); for (let i = 0; i < 16; i++) { const t = (i + 0.5) / 16, x = a.x + (b.x - a.x) * t + (r.range(-1, 1)) * 34, y = a.y + (b.y - a.y) * t + r.range(-1, 1) * 26; if (dist(x, y, a.x, a.y) > 46 && !G.map.blocked(x, y, 6)) put(`pr_verdant_${r.pick([4, 4, 5, 3])}`, { x, y }, { scale: 0.7 + r.range(0, 0.35) }); }
  },
  wolf: () => {},
  slagbeetle: (D, r) => {
    const m = middle(), s = G.map.spawn, day = new Rng(hash32(G.seed, 0xd16 + S.day(G.save))), l = day.sample([['alloy', 1], ['ember', 1], ['scrap', 3], ['copper', 3], ['screws', 6], ['rift', 1]] as [string, number][], 4).map(([id, n]) => ({ id, n }));
    crop(l, 'dug', () => 'pr_ash_9', (id) => `Dug up · ${ITEMS[id]!.name.toLowerCase()}`, (i) => (i < 2 ? { x: D.at.x + (i ? 80 : -80), y: D.at.y + 30 } : { x: m.x + (i > 2 ? 150 : -160), y: m.y + 60 + i * 20 }), '#ff9a4a');
    for (let i = 0; i < 4; i++) { const t = 0.22 + i * 0.2, q = spot(s.x + (m.x - s.x) * t + r.range(-20, 20), s.y + (m.y - s.y) * t + 10, 40, 90); if (q) put('pr_extra_12', q, { bw: 30, bh: 10, label: 'A hole' }, r.pick(['It goes down a long way. It’s warm, and somebody’s grumbling.', 'There was a road here. There’s a road round it now.', 'Somebody’s put a plank over it. Something’s taken the plank.'])); }
  },
  angler: (D) => {
    // Little lamps all the way along, as if it’s been leaving them out for somebody.
    let n = 0; const m = G.map; for (let i = 0; i < 60 && n < 12; i++) { const a = i * 2.4, r = 40 + i * 9, x = D.at.x + Math.cos(a) * r, y = D.at.y + Math.sin(a) * r; if (m.wet(x, y) && [[24, 0], [-24, 0], [0, 24], [0, -24]].some(([u, v]) => !m.wet(x + u!, y + v!))) { put('', { x, y }, { light: { r: 96, c: '#8fe6ff', dy: -4, flicker: true } }); n++; } }
  },
  adbot: () => {
    if (!G.people.length) return; const day = new Rng(hash32(G.seed, 0xad5 + S.day(G.save))), t = middle(), q = spot(t.x + 130, t.y + 110, 70, 380); if (!q) return; const [art, face, who] = day.pick([['lm_stall_curio', 'corvid2', 'A trader with a leaflet'], ['lm_stall_parts', 'goblin', 'A trader with two leaflets'], ['lm_stall_lab', 'robot', 'A trader who’s been selected'], ['lm_stall_food', 'farmerm', 'A trader who only came to look']] as const);
    put(art, q, { bw: 104, bh: 30, kind: 'stall', light: { r: 90, c: '#ff8ae0', dy: -50 } }); const a = stranger(face, { x: q.x + 4, y: q.y + 18 }), swap = day.pick(['rift', 'alloy', 'ink', 'null', 'lens', 'stim']);
    chatter(a, ['It said there’d be a crowd.', 'Is this the new market?', 'I’ve come a very long way for this.'], undefined, 15); meet(a, who, async () => { await G.ui.open('shop', { stock: [{ id: swap, n: swap === 'null' ? 1 : 3, price: Math.round(ITEMS[swap]!.price * 0.8) }, ...caravanStock().filter((x) => x.id !== swap).slice(0, 6)], factor: regard.price(), who, buys: true, portrait: face, seed: G.seed, id: 'advert' }); });
  },
  kitsune: () => {
    const d = G.d!, today = S.day(G.save); if ((d.opened.present ?? 0) > today) return; const s = G.map.spawn, q = spot(s.x + 54, s.y - 34, 34); if (!q) return; const day = new Rng(hash32(G.seed, 0xf0c5 + today)), id = day.pick(['tea', 'record', 'toy', 'book', 'watch', 'scarf', 'whisky', 'bread', 'lens', 'battery', 'medgel', 'stim', 'cell', 'sv_' + G.prof!.biome]), who = day.pick(G.people)?.name;
    const p = put('pr_common_14', q, { bw: 18, bh: 8, label: 'A present', light: { r: 40, c: '#8fd0ff', dy: -8, flicker: true } }, async () => { G.map.removeProp(p); d.opened.present = S.day(G.save) + 1; G.sfx('open'); await say(`${ITEMS[id]!.name}, wrapped in a napkin. ${who ? `There’s a label. It says “${who}”, and it’s been crossed out with a claw.` : 'It’s been carried here by somebody without any hands.'}`); const left = G.gain(id, 1); if (left) G.drop(id, left, q.x, q.y); });
  },
  slime: () => {},
};
const SPOT: Record<string, 'door' | 'town' | 'water'> = { golem: 'door', wolf: 'door', slagbeetle: 'door', slime: 'door', beeknight: 'town', adbot: 'town', kitsune: 'town', angler: 'water' };
const SHOUTS = ['BUY ONE.', 'YOU’VE BEEN SELECTED.', 'EVERYTHING MUST GO. WHERE? ASK INSIDE.', 'ONLY WHILE IT LASTS.'];
/** Puts it wherever it’s got to by now, with whatever it’s done to the place. Runs once, as you arrive. */
export function settle(c: Change, name: string, r: Rng): void {
  const id = c.x ?? '', L = LODGERS[id], m = G.map, e = ENEMIES[id]; if (!L || !e || G.d!.flags.quiet) return;
  const calm = G.d!.deeds!.some((q) => q.k === 'calm'), who = victim(G.seed), bad = c.lvl === 3 && !!who, t = middle(), an = r.range(0, 6.283), R = G.people.length ? 300 : 190, wet = id === 'angler' ? shoreAt(t) : undefined, where = SPOT[id]!;
  const door = bad ? doorOf(who) : t, at = wet ? { x: wet.wx, y: wet.wy } : bad && where === 'door' ? m.nearestFree(door.x + (id === 'golem' ? 6 : 52), door.y + (id === 'golem' ? 26 : 12), 9) : bad ? spot(t.x + 60, t.y + 80, 48) ?? t : spot(t.x + Math.cos(an) * R, t.y + Math.sin(an) * R * 0.8, 44, 300) ?? m.nearestFree(t.x + 90, t.y + 60, 12);
  den = { id, L, lvl: c.lvl, calm, at, who, seed: G.seed, came: false, howl: 14 }; const D = den, P = { p: name, a: who?.name ?? 'somebody' }, near = wet ?? at;
  // The fox isn’t a fox when it’s being a nuisance.
  const mask = bad && id === 'kitsune' && who, a = stranger(mask ? mask.sprite : e.sprite, id === 'slagbeetle' ? { x: at.x, y: at.y + 8 } : at, mask ? { hue: mask.hue ?? 0, tag: 'lodger' } : { human: false, r: e.r, hover: e.hover ?? 0, tag: 'lodger' }); D.a = a;
  if (id === 'slagbeetle') put('pr_extra_12', { x: at.x + 26, y: at.y + 2 }, {}); if (id === 'wolf' && !bad) put('pr_common_10', { x: at.x + 24, y: at.y + 8 }, {}); if (mask) put('', { x: at.x, y: at.y }, { light: { r: 44, c: '#8fd0ff', dy: -16, flicker: true } });
  if (!bad && (id === 'beeknight' || id === 'wolf' || id === 'kitsune' || id === 'adbot')) roam(a, at, id === 'beeknight' ? 150 : 70, id === 'adbot' ? 36 : 54); if (id === 'adbot') chatter(a, SHOUTS, undefined, 9);
  meet(a, mask ? mask.name : `The ${nameOf(id)}`, () => visit(a));
  if (c.lvl >= 2) { DOES[id]!(D, r); if (Number(G.save.story['let:' + id] ?? 0) < c.lvl) G.save.story['let:' + id] = c.lvl; if (!G.save.story.plan_pocket2 && G.save.up.pocket) { G.save.story.plan_pocket2 = 1; G.waits.push({ t: 6, ok: () => G.toast('An idea · Other Pocket. Build it at the bench', 31) }); } }
  notice(`beast:${id}:${c.lvl}`, near, words(L.note[c.lvl - 1]!, P));
  if (c.lvl < 2) return; const folk = G.actors.filter((q) => q.person && q.team === 'folk' && !q.ally && !q.hidden && !q.person.quiet && !q.person.story), it = bad ? folk.find((q) => q.person!.id === who!.id) : undefined;
  if (it) chatter(it, [r.pick(L.moan)], undefined, 13); for (const q of r.sample(folk.filter((x) => x !== it), Math.min(2, folk.length))) chatter(q, [words(r.pick(L.folk), P)], undefined, 16);
}
function shoreAt(t: At): { wx: number; wy: number; x: number; y: number } | undefined { return water.f(t.x, t.y); }
/** pocket.ts knows how to find some. */
export const water = { f: (_x: number, _y: number): { wx: number; wy: number; x: number; y: number } | undefined => undefined };

// ---- going to see it ------------------------------------------------------------------------------------------------------
const mats = (): S.Slot[] => { const l = new Map<string, number>(); for (const q of G.save.bag) if (q && ITEMS[q.id]?.kind === 'mat' && !['rift', 'null', 'geode', 'ink'].includes(q.id)) l.set(q.id, (l.get(q.id) ?? 0) + q.n); return [...l].map(([id, n]) => ({ id, n: Math.min(n, 5) })).sort((a, b) => ITEMS[b.id]!.price * b.n - ITEMS[a.id]!.price * a.n).slice(0, 5); };
/** What’s in the slime: what, how many, and the day it went in. */
const inside = (): { id: string; n: number; day: number } | null => { const [id, n, day] = String(G.d?.flags.split ?? '').split(':'); return id && ITEMS[id] ? { id, n: Number(n) || 1, day: Number(day) || 0 } : null; };
async function visit(a: Actor): Promise<void> {
  const D = den, s = G.save, d = G.d; if (!D || !d || a.gone) return; const { L, id } = D, bad = D.lvl === 3 && !D.calm && !!D.who, P = { p: G.prof!.name, a: D.who?.name ?? 'somebody' }, job = L.job, room = S.pockets(s), full = (s.pocket ?? []).filter((o) => !o.out).length >= room, have = S.count(s, job.item), q = id === 'slime' && D.lvl >= 2 ? inside() : null, done = !!q && S.day(s) > q.day;
  const c = await G.ui.choose([
    ...(bad ? [{ t: `Give it ${job.n > 1 ? `${job.n} × ` : ''}${ITEMS[job.item]!.name.toLowerCase()}`, tag: 'heart', off: have < job.n ? `You’ve got ${have}` : undefined }] : []),
    ...(id === 'slime' && D.lvl >= 2 ? [q ? { t: done ? `Take back ${q.n * 2} × ${ITEMS[q.id]!.name.toLowerCase()}` : 'Take back what you left', tag: 'coin', off: done ? undefined : 'It’s still going round. Tomorrow' } : { t: 'Leave something with it', tag: 'coin', off: mats().length ? undefined : 'You’ve got nothing it wants' }] : []),
    { t: 'Fold it up and take it with you', tag: 'ask', off: !room ? 'Needs a Side Pocket' : full ? 'There’s no room in the gun' : undefined }, { t: 'Leave it be', tag: 'bye' },
  ], `${words(L.look[D.calm && D.lvl >= 2 ? 3 : D.lvl - 1]!, P)}${G.people.length ? '' : ' ' + ALONE}`);
  const l = [...(bad ? ['fix'] : []), ...(id === 'slime' && D.lvl >= 2 ? [q ? 'take' : 'leave'] : []), 'fold', 'bye'], k = l[c];
  if (k === 'fix') { S.take(s, job.item, job.n); calmed(); a.emote(44, 1.6); G.sfx('level'); await say(words(job.done, P)); G.toast(`Sorted out · ${job.title}`, 53); }
  if (k === 'take' && q) { delete d.flags.split; G.sfx('splash', a.x, a.y); const left = G.gain(q.id, q.n * 2); if (left) G.drop(q.id, left, a.x, a.y + 14); }
  if (k === 'leave') { const m = mats(), i = await G.ui.choose([...m.map((x) => ({ t: `${x.n} × ${ITEMS[x.id]!.name}`, tag: 'coin' as const })), { t: 'Nothing', tag: 'bye' as const }], 'It holds out a bit of itself, politely.'), x = m[i]; if (x) { S.take(s, x.id, x.n); d.flags.split = `${x.id}:${x.n}:${S.day(s)}`; G.sfx('splash', a.x, a.y); await say('In it goes. You can see it, turning over, slowly, and thinking about being two.'); } }
  if (k === 'fold') { did(s, G.seed, 'took', id); (s.pocket ??= []).push({ id, from: -1, lvl: G.danger, hp: 1, day: S.day(s), ...(s.route ? { way: 1 as const } : {}) }); quit(G.seed); den = null; a.gone = true; G.sfx('fold', a.x, a.y); G.addFx({ sprite: 'fx_12', x: a.x, y: a.y - 16, dur: 0.45, scale: 1.2, grow: -1 }); S.log(s, `Took the ${nameOf(id)} away from ${called(G.seed)}. They’ll have to manage.`); G.toast(`${nameOf(id)} folded up`, 62); }
  G.persist(false);
}
/** You’ve sorted it out, and they’ll think the better of you for it. A bit. */
function calmed(): void {
  const s = G.save, D = den!, m = D.who && S.mem(G.d!, D.who.id); did(s, G.seed, 'calm', D.id); D.calm = true; D.lvl = 2; quit(G.seed); if (m) S.addRel(m, 12); for (const p of G.people) if (p.id !== D.who?.id) S.addRel(S.mem(G.d!, p.id), 3); G.fame(4); s.helped++;
  S.log(s, `Sorted out the ${nameOf(D.id)} in ${called(G.seed)}. It was my fault, so I didn’t ask for money.`);
}

// ---- the notice about it --------------------------------------------------------------------------------------------------------
const jobs = (s = G.save): number[] => String(s.story.beasts ?? '').split(',').filter(Boolean).map(Number);
const quit = (seed: number): void => { const l = jobs().filter((n) => n !== seed); if (l.length) G.save.story.beasts = l.join(','); else delete G.save.story.beasts; };
export interface Notice { head: string; title: string; text: string; goal: string; taken: boolean; take: () => void }
/** What’s on the board, if it’s about something of yours. */
export function complaint(): Notice | undefined {
  const b = living(), L = b && LODGERS[b.id], w = victim(G.seed); if (!b || !L || b.lvl < 3 || !w || G.kind !== 'world') return undefined; const P = { p: G.prof!.name, a: w.name };
  return { head: FAULT[hash32(G.seed, 0xfa17) % FAULT.length]!, title: L.job.title, text: `${words(L.job.text, P)} There’s no money in it.`, goal: L.job.goal, taken: jobs().includes(G.seed), take: () => { if (!jobs().includes(G.seed)) { G.save.story.beasts = [...jobs(), G.seed].slice(-12).join(','); G.sfx('quest'); G.toast(`Accepted · ${L.job.title}`, 53); } } };
}
function tasks(): Task[] {
  const s = G.save; return jobs(s).flatMap((seed) => { const b = living(seed, s), L = b && LODGERS[b.id]; if (!b || !L || b.lvl < 3) return []; const have = Math.min(L.job.n, S.count(s, L.job.item));
    return [{ id: `beast:${seed}`, title: L.job.title, goal: `${L.job.goal} · ${have}/${L.job.n}`, note: `${called(seed)} · ${seed}`, ready: have >= L.job.n, seed, icon: 46, ...(seed === G.seed && den?.a ? { at: () => den?.a ?? undefined } : {}) } as Task]; });
}

// ---- what else in the game goes by it ------------------------------------------------------------------------------------------------
/** Packs that have thought better of it. Never one you’ve been asked to hunt. */
export function keptOff(g: SpawnGroup): boolean { const D = on('wolf'); return !!D && !g.tag && !g.elite && !ENEMIES[g.enemy]?.boss && dist(g.x, g.y, middle().x, middle().y) < 680 && !G.save.quests.some((q) => q.state === 'active' && q.enemy === g.enemy); }
/** Nobody opens up after dark with that about. */
export function bolted(b: Building): string | undefined { return on('wolf') && (G.hour >= 20 || G.hour < 6) && G.people.some((p) => p.home === b.i) ? 'Bolted. There’s a wolf about' : undefined; }
/** Days till something you’ve picked grows back. */
export const regrow = (id: string): number => (on('golem') && ['herb', 'resin', 'cloth'].includes(id) ? 1 : 3);
export const guarded = (): boolean => !!on('beeknight');
/** Whether there’s a lamp under the water, and it’s dark enough to see it. */
export const lamplit = (): boolean => !!on('angler') && (G.hour >= 20 || G.hour < 6);

function tick(dt: number): void {
  const D = den; if (!D) return; if (G.kind !== 'world' || G.seed !== D.seed) { if (G.kind !== 'interior' && G.kind !== 'under') den = null; return; } if (G.busy || G.dead) return; const p = G.player, dark = G.hour >= 20 || G.hour < 6;
  if (D.id === 'wolf' && dark && (D.howl -= dt) <= 0) { D.howl = 40 + Math.random() * 40; G.sfx('growl', D.at.x, D.at.y, 1.7); }
  // The light’s for the fish. It isn’t only the fish that come.
  if (D.id === 'angler' && D.lvl >= 2 && dark && !D.came && dist(p.x, p.y, D.at.x, D.at.y) < 420) { D.came = true; for (let i = 0; i < 2; i++) { const q = G.map.nearestFree(D.at.x + (i ? 130 : -130), D.at.y + 60, 9); makeFoe(i ? 'eel' : 'jelly', q.x, q.y, { tag: 'lamp' }); } }
}
export function initLodgers(): void { shoo.f = keptOff; G.hooks.tick.push(tick); more.push(tasks); G.hooks.end.push(() => { den = null; }); }

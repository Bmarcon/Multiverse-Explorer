// What They Know. You put an idea on the wire, and a few days later there’s a town that doesn’t go to bed. Its number’s changed as well: a door left ajar on a town lets through what the town knows.
// Everything here is either in the town, where you can use it, or in the ring, where you can use it. If all it did was change what people say, it isn’t here.
import { dist } from '../engine/math.ts';
import { Rng, hash32 } from '../engine/rng.ts';
import { FEAST, RUMOUR, SHORE, SNOW, STALL, SUNG, TOLD, TURNED } from '../content/ideas.ts';
import { ITEMS } from '../content/items.ts';
import { IDEAS, IDEA_LIST, THIRDS, THIRD_LIST, bornWith, mixed, sea, sociable, type Idea, type Third } from '../world/ideas.ts';
import { T_FLAT, T_LIQUID, TILE, type GameMap } from '../world/map.ts';
import { findRare, rareOf, type Rare, type WorldProfile } from '../world/profile.ts';
import { HI, LO, walkable } from '../world/routes.ts';
import { now, step, type Level } from './deeds.ts';
import { chatter, notice, put, spot, words } from './echoes.ts';
import { trouble } from './events.ts';
import { late, manners } from './folk.ts';
import { G } from './game.ts';
import { called } from './home.ts';
import { open as racked } from './route.ts';
import { caravanStock } from './interact.ts';
import { askMatch, kickOff, playing, tickMatch } from './kickabout.ts';
import { GOODS, linked, voice } from './lines.ts';
import { enterWorld, overlay } from './places.ts';
import { RARE_LIST } from './rare/index.ts';
import * as S from './state.ts';
import { regard, word } from './talk.ts';
import { more } from './track.ts';
import { knows } from './wedge.ts';

const say = (t: string) => G.ui.say(null, t), today = (s = G.save) => S.day(s);
const any = <T,>(a: readonly T[]): T => a[Math.floor(Math.random() * a.length)]!;
/** Nobody’s asked about any of this until there’s a switchboard to ask on. */
export const open = (s = G.save): boolean => S.exStage(s) >= 2;

// ---- who knows what ---------------------------------------------------------------------------------------------------------
export interface Known { k: Idea; lv: Level; d: number; own?: boolean; from?: number }
/** What a town knows, longest first: what it’s always known, and what it’s been told. */
export function known(n: number, s = G.save): Known[] {
  const w = s.worlds[n], p = G.profile(n), b = open(s) && w?.visits ? bornWith(p) : undefined, out: Known[] = b ? [{ k: b, lv: 3, d: 0, own: true }] : [];
  for (const h of w?.ideas ?? []) if (h.k !== b) out.push({ k: h.k, lv: step(now(s) - h.d), d: h.d, ...(h.from !== undefined ? { from: h.from } : {}) });
  return out.slice(0, 2);
}
/** What’s taken: the ones its number carries, and the ones it does something about. */
export const taken = (n: number, s = G.save): Idea[] => known(n, s).filter((q) => q.lv >= 2).map((q) => q.k);
export const third = (n: number, s = G.save): Third | undefined => mixed(taken(n, s));
/** Which ones you could tell somebody about. You’ve been where they do it, or you’ve been told. */
export function learnt(s = G.save): Idea[] { for (const w of Object.values(s.worlds)) if (w.visits && w.seed >= 0) { const b = bornWith(G.profile(w.seed)); if (b && s.story['idea:' + b] === undefined) s.story['idea:' + b] = w.seed; } return IDEA_LIST.filter((k) => s.story['idea:' + k] !== undefined); }
/** Why they can’t be told, if they can’t. */
export function cant(n: number, k: Idea, s = G.save): string | undefined {
  const p = G.profile(n), l = known(n, s), last = l.filter((q) => !q.own).sort((a, b) => b.d - a.d)[0];
  if (!sociable(p)) return 'They’ve got enough going on there'; if (s.worlds[n]?.flags.quiet) return 'Nobody’s picking up';
  if (l.some((q) => q.k === k)) return 'They know that one'; if (k === 'sorry' && !sea(p)) return 'There’s no sea there to say sorry to'; if (k === 'winter' && p.biome === 'frost') return 'They’ve got more winter than they can use';
  if (last && last.lv < 2) return 'They’re still getting used to the last one'; return undefined;
}
/** Which one they’d have to let go of. A town only has room in its head for two. */
export const forgets = (n: number, s = G.save): Idea | undefined => { const l = known(n, s); return l.length < 2 ? undefined : l.filter((q) => !q.own).sort((a, b) => a.d - b.d)[0]?.k; };
export function tell(n: number, k: Idea, from?: number, s = G.save): void {
  const d = S.delta(s, n), out = forgets(n, s), b = bornWith(G.profile(n)); d.ideas = [...(d.ideas ?? []).filter((q) => q.k !== out && q.k !== k && q.k !== b), { k, d: now(s), ...(from !== undefined ? { from } : {}) }].slice(-2);
}
/** One line for the dial and for the Exchange. */
export function knowing(n: number, s = G.save): string {
  const l = known(n, s), t = third(n, s); if (!l.length) return ''; const wait = (q: Known) => (q.lv >= 2 ? '' : `, ${q.d + 2 - now(s) > 1 ? 'in a couple of days' : 'tomorrow'}`);
  const f = feastIn(n, s); return (t ? THIRDS[t].word : l.map((q) => IDEAS[q.k].word + wait(q)).join(' and ')) + (f === undefined || t === 'party' ? '' : f === 0 ? '. It’s their birthday today' : `. Birthday in ${f} day${f > 1 ? 's' : ''}`);
}

// ---- on their own, down the wire --------------------------------------------------------------------------------------------
const news = (s = G.save): [number, Idea, number][] => { try { const l: unknown = JSON.parse(String(s.story.ideaNews ?? '[]')); return Array.isArray(l) ? l.filter((q): q is [number, Idea, number] => Array.isArray(q) && Number.isInteger(q[0]) && IDEA_LIST.includes(q[1] as Idea) && Number.isInteger(q[2])) : []; } catch { return []; } };
const put2 = (s: S.Save): [number, number][] => { try { const l: unknown = JSON.parse(String(s.story.put ?? '[]')); return Array.isArray(l) ? l.map((q) => String(q).split('|').map(Number)).filter((q): q is [number, number] => q.length === 2 && q.every(Number.isInteger)) : []; } catch { return []; } };
/** Everybody a town talks to. */
export const talksTo = (n: number, s = G.save): number[] => [...new Set([...linked(n, s), ...put2(s).flatMap(([a, b]) => (a === n ? [b] : b === n ? [a] : []))])];
/** A day goes by. Now and then somebody who’s known something for long enough mentions it to somebody who’s got room for it. They never push anything out. */
export function wander(s = G.save): void {
  const t = today(s), was = Number(s.story.ideaDay ?? t); s.story.ideaDay = t; if (!open(s)) return;
  for (let d = Math.max(was + 1, t - 4); d <= t; d++) {
    const r = new Rng(hash32(hash32(s.zero, d), 0x1dea)); if (!r.chance(0.34)) continue; const L: [number, Idea, number][] = [], far: [number, Idea, number][] = [];
    for (const w of Object.values(s.worlds)) for (const h of w.ideas ?? []) {
      if (now(s) - h.d < 5) continue;
      for (const n of talksTo(w.seed, s)) if (s.worlds[n]?.visits && known(n, s).length < 2 && !cant(n, h.k, s)) L.push([n, h.k, w.seed]);
      for (const q of Object.values(s.worlds)) if (q.visits && q.seed >= 0 && q.seed !== w.seed && !known(q.seed, s).length && !cant(q.seed, h.k, s)) far.push([q.seed, h.k, w.seed]);
    }
    // Somebody’s always got a cousin. One time in four it turns up where there isn’t a wire at all.
    const from = far.length && (!L.length || r.chance(0.25)) ? far : L; if (!from.length) continue; const [n, k, a] = r.pick(from); tell(n, k, a, s); s.story.ideaNews = JSON.stringify([...news(s), [n, k, a]].slice(-4));
  }
}

// ---- something somebody’s cousin saw -------------------------------------------------------------------------------------------
export const said = (q: S.Rumour): string => [...String(q.n)].map((c, i) => (q.got.includes(i) ? c : '_')).join(' ');
export const whole = (q: S.Rumour): boolean => q.got.length >= String(q.n).length;
/** Starts one about a kind you haven’t seen, if there is one. It’s always somewhere real. */
export function start(s = G.save): S.Rumour | undefined {
  if (s.rumour || today(s) < Number(s.story.rumourNext ?? 0)) return undefined; const r = new Rng(hash32(hash32(s.zero, today(s)), 0x60551)), kinds = RARE_LIST.map((q) => q.id), fresh = kinds.filter((k) => !s.codex.rare.includes(k)), k = r.pick(fresh.length ? fresh : kinds);
  const n = findRare(r, k, (p) => p.danger <= 7 && p.seed !== s.zero && !s.plain?.includes(p.seed) && !s.worlds[p.seed]?.visits && (!racked(s) || walkable(p.seed, s.zero)), ...(racked(s) ? [LO, HI] as const : [1000, 9999] as const)); if (rareOf(n) !== k || s.plain?.includes(n) || s.worlds[n]?.visits || n === s.zero) return undefined;
  return (s.rumour = { n, k, d: today(s), got: [], told: [] });
}
/** One more town’s heard about it, and they’ve got a bit of the number. Gives back what they say. */
export function hear(from: number, s = G.save): string | undefined {
  const q = s.rumour; if (!q || whole(q) || q.told.some(([n, d]) => n === from && today(s) - d < 2)) return undefined;
  const left = [...String(q.n)].map((_, i) => i).filter((i) => !q.got.includes(i)), i = left[hash32(q.n, q.got.length) % left.length]!, t = RUMOUR[q.k].more[q.got.length % 5]!; q.got.push(i); q.got.sort(); q.told.push([from, today(s)]);
  const nth = ['starts with', 'has', 'has', 'ends in'], len = String(q.n).length, c = String(q.n)[i]!, bit = i === 0 ? `It ${nth[0]} a ${c}.` : i === len - 1 ? `It ${nth[3]} a ${c}.` : `The ${['', 'second', 'third', 'fourth'][i]} one’s a ${c}.`;
  if (whole(q)) { s.marks[q.n] = 'Where somebody’s cousin went'; if (!s.dialled.includes(q.n)) s.dialled.push(q.n); S.log(s, `I’ve got the whole number now. It’s ${q.n}, and it’s somewhere ${RUMOUR[q.k].place}.${racked(s) ? ' There’s a card for it on the rack, if I’d sooner walk.' : ''}`); }
  return `${t} ${bit}`;
}
function followed(): void {
  const s = G.save, q = s.rumour; if (!q || G.kind !== 'world' || G.seed !== q.n) return; delete s.rumour; s.story.rumourNext = today() + 5; G.fame(5); G.toast('So this is where somebody’s cousin went', 53);
}

// ---- off the party line ----------------------------------------------------------------------------------------------------------
/** Whatever they’re all talking about. Says whether there was anything. */
export async function overheard(): Promise<boolean> {
  const s = G.save, l = news(s), [n, k, a] = l[0] ?? [];
  if (n !== undefined && k && a !== undefined) { s.story.ideaNews = JSON.stringify(l.slice(1)); await say(words(TOLD[k].far, { p: called(n), q: called(a) })); G.toast(`${called(n)} · ${IDEAS[k].word}. Nobody told them but you`, IDEAS[k].icon); return true; }
  if (s.rumour && !whole(s.rumour)) { const t = hear(-1); if (t) { await say(`“—${t.charAt(0).toLowerCase()}${t.slice(1)}”`); G.toast(whole(s.rumour) ? `You’ve got it. World ${s.rumour.n}` : `The number so far · ${said(s.rumour)}`, 43); return true; } }
  const q = start(); if (q) { await say(RUMOUR[q.k].start); await say('Everybody goes quiet, and then they all want to know the number. Nobody’s got all of it.'); G.toast('A rumour. Ask about it in your towns on the wire', 49); S.log(s, `Somebody’s cousin went somewhere ${RUMOUR[q.k].place}. If I ask about, I might get the number.`); return true; }
  const lost = IDEA_LIST.filter((i) => !learnt(s).includes(i)); if (lost.length && today() % 2 === 0) {
    const r = new Rng(hash32(hash32(s.zero, today()), 0x40e)), i = r.pick(lost); for (let t = 0; t < 1500; t++) { const m = r.int(1000, 9999), p = G.profile(m); if (bornWith(p) !== i || s.worlds[m]?.visits || p.danger > 6 || m === s.zero) continue; await say(`“—no, ${m}, love. I’m not making it up. ${IDEAS[i].town}”`); s.marks[m] = `They know about ${IDEAS[i].word} · off the party line`; if (!s.dialled.includes(m)) s.dialled.push(m); G.toast(`World ${m} saved to your dial`, 43); return true; }
  }
  return false;
}

// ---- in the town ------------------------------------------------------------------------------------------------------------------
let here: Known[] = [], both: Third | undefined, singer = 0, day = -1, humming = false;
const lvl = (k: Idea): Level => here.find((q) => q.k === k)?.lv ?? 0;
/** Somebody told them, so it’s theirs to do something about. What they’ve always done, they do without being asked. */
const does = (k: Idea, at: Level = 2): boolean => lvl(k) >= at;
export const feastIn = (n: number, s = G.save): number | undefined => { const q = known(n, s).find((h) => h.k === 'cake' && h.lv >= 2); if (!q) return undefined; const base = q.own ? n % 5 : Math.floor(q.d) + 2; return (((base - today(s)) % 5) + 5) % 5; };
const dark = (): boolean => G.hour >= 20 || G.hour < 6;
/** Whether there’s cake: on the day, or on any night if it never ends. */
export const party = (): boolean => G.kind === 'world' && (both === 'party' ? dark() || feastIn(G.seed) === 0 : does('cake') && feastIn(G.seed) === 0);

/** The sea’s gone out, or it’s snowing. It’s laid over the country before anybody’s put on it. */
function relay(m: GameMap, p: WorldProfile, d: S.WorldDelta): void {
  const low = d.ideas?.find((q) => q.k === 'sorry'), lv = low ? step(now(G.save) - low.d) : 0; if (open() && lv >= 2 && sea(p)) m.recede(lv >= 3 ? 2 : 1);
  if (Number(d.flags.snow ?? 0) > G.save.clock) { m.tiles = 'frost'; m.tiles2 = undefined; m.slick = m.slick2 = true; G.prof = { ...p, weather: 'snow' }; }
}
export const snowing = (): boolean => G.kind === 'world' && Number(G.d?.flags.snow ?? 0) > 0 && G.map.tiles === 'frost' && G.prof?.biome !== 'frost';
export const snowPrice = (days: number): number => (both === 'snowball' ? 0 : (30 + G.danger * 8) * days);
async function buySnow(days: number): Promise<void> {
  const s = G.save, d = G.d!, c = snowPrice(days); s.credits -= c; G.busy++; try { await say(SNOW.come); await G.ui.fade(true); d.flags.snow = s.clock + days * S.DAY; const { x, y } = G.player; G.sfx('freeze'); enterWorld(G.seed, { x, y }, true); G.shake(4); await G.ui.fade(false); G.toast('Snow. The water’s frozen over', 58); G.persist(); } finally { G.ui.endTalk(); G.busy--; }
}

function wakeUp(c: P2): void {
  late.f = () => G.kind === 'world' && does('wake'); if (!does('wake', 3)) return;
  const q = spot(c.x - 110, c.y + 60, 64, 380); if (!q) return; const lit = dark();
  put(lit ? 'lm_stall_food' : 'pr_echo_7', q, { bw: lit ? 96 : 50, bh: lit ? 26 : 16, kind: 'use', label: lit ? STALL.name : 'A shut stall', ...(lit ? { light: { r: 120, c: '#ffc36b', dy: -46 } } : {}) }, async () => {
    if (!lit) { await say(STALL.shut); return; } const r = new Rng(hash32(G.seed, today() + 0x57a)), l = [...caravanStock().slice(0, 5), { id: 'rift', n: 3, price: 30 }, { id: 'stew', n: 2, price: ITEMS.stew!.price }, { id: r.pick(['medgel', 'bang', 'smoke']), n: 2, price: 22 }];
    await G.ui.open('shop', { stock: l.filter((x, i) => l.findIndex((y) => y.id === x.id) === i), factor: 0.9 * regard.price(), who: STALL.name, buys: true, portrait: 'corvid2', seed: G.seed, id: 'night' });
  });
}
type P2 = { x: number; y: number };
function winter(c: P2): void {
  const q = spot(c.x + 130, c.y + 70, 50, 360); if (!q) return;
  put('pr_idea_3', q, { bw: 40, bh: 14, label: SNOW.sign }, async () => {
    if (snowing()) { await say(SNOW.on); return; } const s = G.save, one = snowPrice(1), long = does('winter', 3), off = (n: number) => (s.credits < n ? SNOW.poor : G.inCombat() ? 'Not with that going on' : undefined), tag = (n: number) => (n ? `${n} credits` : 'free');
    const i = await G.ui.choose([{ t: `A day of it · ${tag(one)}`, tag: 'gift', off: off(one) }, ...(long ? [{ t: `Three days · ${tag(snowPrice(2))}`, tag: 'gift', off: off(snowPrice(2)) }] : []), { t: 'Leave the weather alone', tag: 'bye' }], both === 'snowball' ? SNOW.free : SNOW.ask);
    if (i === 0) await buySnow(1); else if (long && i === 1) await buySnow(3);
  });
}
/** Somewhere on the bottom that you can walk to. The first one’s for the trunk, and it’s got bottom all round it. */
function wetSpots(n: number): P2[] {
  const m = G.map, low = (x: number, y: number) => [[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1]].every(([i, j]) => { const t = m.c(x + i!, y + j!); return t === T_FLAT || t === T_LIQUID; }), r = new Rng(hash32(G.seed, 0x5e4)), l: P2[] = []; if (!m.flats) return l; const f = G.flow; f.compute(m.spawn.x, m.spawn.y, 60000);
  for (let t = 0; t < 900 && l.length < n; t++) { const x = r.int(2, m.w - 3), y = r.int(2, m.h - 3); if (m.c(x, y) !== T_FLAT || !l.length && t < 600 && !low(x, y)) continue; const X = x * TILE, Y = y * TILE; if (!m.blocked(X, Y, 10) && f.reach(X, Y) !== 65535 && dist(X, Y, m.spawn.x, m.spawn.y) > 110 && !l.some((q) => dist(q.x, q.y, X, Y) < 120)) l.push({ x: X, y: Y }); }
  return l;
}
/** Things the water’s left. A few every third day, and a trunk once it’s gone right out. */
function shore(): void {
  const d = G.d!, t = today(), deep = does('sorry', 3), l = wetSpots(deep ? 6 : 4), goods = GOODS[G.prof!.biome]!; if (!l.length) return; notice('idea:shore', l[0]!);
  l.forEach((q, i) => {
    const tag = `shore:${i}`, trunk = i === 0 && deep, daily = i === 1 && both === 'shanty', back = daily ? 1 : trunk ? 6 : 3, gone = (d.opened[tag] ?? 0) > t; if (gone && !trunk) return;
    const p = put(daily ? 'pr_idea_6' : trunk ? gone ? 'pr_idea_5' : 'pr_idea_4' : ['keep_30', 'keep_59', 'pr_common_2', 'keep_55', 'keep_30'][(G.seed + i) % 5]!, q, { bw: trunk || daily ? 26 : 0, bh: trunk || daily ? 10 : 0, ...(trunk || daily ? {} : { scale: 0.8 }), label: trunk ? 'Trunk' : daily ? 'A crate with a bow on' : 'Something the tide left' }, async () => {
      if ((d.opened[tag] ?? 0) > t) { await say(SHORE.done); return; } if (trunk) await say(SHORE.crate); if (daily) await say(SHORE.daily); d.opened[tag] = t + back; const r = new Rng(hash32(hash32(G.seed, t), i)); G.sfx('open');
      if (trunk || daily) { p.sprite = trunk ? 'pr_idea_5' : 'pr_common_3'; G.award('rift', 1); G.award(goods[1], 2); G.gain('credits', 30 + G.danger * 10); if (trunk) G.award(r.pick(['lens', 'alloy', 'watch', 'record']), 1); } else { G.map.removeProp(p); G.award(r.chance(0.5) ? goods[0] : r.pick(['chitin', 'copper', 'lens', 'cloth']), r.int(1, 2)); }
    });
  });
}
function feast(c: P2): void {
  const d = G.d!, n = feastIn(G.seed)!, on = party(), t = today(), wild = both === 'party';
  const q = spot(c.x + 10, c.y + 100, 66, 360); if (!q) return;
  if (!on) { if (!wild) put('pr_echo_4', q, { bw: 20, bh: 8, label: 'Chalkboard' }, FEAST.board(n)); return; }
  for (const s of [-1, 1]) put('pr_idea_7', { x: q.x + s * 62, y: q.y - 6 }, { bw: 8, bh: 6, flip: s > 0 });
  put('pr_idea_2', q, { bw: 60, bh: 16, label: 'The cake', light: { r: 110, c: '#ffc36b', dy: -26, flicker: true } }, async () => {
    if (d.flags.cake === t) { await say(FEAST.had); return; } await say(wild ? FEAST.party : FEAST.table); d.flags.cake = t; const s = G.save; G.player.hp = G.player.maxHp; s.energy = S.maxEnergy(s); G.sfx('heal'); G.sparks(q.x, q.y - 30, 26, '#ffb4d8', 90, -60);
    for (const p of G.people) S.addRel(S.mem(d, p.id), 4); for (const a of G.actors) if (a.person && a.team === 'folk' && dist(a.x, a.y, q.x, q.y) < 300) { a.hop = 1; a.emote(44, 1.6); }
    if (does('cake', 3) && !wild || n === 0) { G.award('rift', 1); G.award(new Rng(hash32(G.seed, t)).pick(['scarf', 'toy', 'record', 'tea', 'whisky', 'watch']), 1); G.toast('And a parcel with your name on it', 143); }
  });
  // Everybody’s round the ends of it, so there’s room in front for you.
  for (const [a, i] of G.actors.filter((a) => a.person && a.team === 'folk' && !a.ally && !a.still && !a.hidden && !a.person.story && a.mode === 'idle').slice(0, 6).map((a, i) => [a, i] as const)) { const w = i % 2 ? 1 : -1, s = G.map.nearestFree(q.x + w * (78 + Math.random() * 60), q.y + 8 + (i >> 1) * 26, 8); a.x = a.homeX = s.x; a.y = a.homeY = s.y; a.face(q.x, q.y); a.modeT = 6; }
}
function arrive(): void {
  here = []; both = undefined; singer = 0; humming = false; late.f = () => false; followed(); const s = G.save; day = today(); if (G.kind !== 'world' || !G.d || G.d.flags.quiet || !open()) return;
  const b = bornWith(G.prof!); if (b && s.story['idea:' + b] === undefined) { s.story['idea:' + b] = G.seed; G.toast(`An idea worth passing on · ${IDEAS[b].word}`, IDEAS[b].icon); S.log(s, `${IDEAS[b].town} I could tell somebody about that, down the wire.`); }
  // What they’ve always done never moves the furniture, except where that’s how it’s already been.
  here = known(G.seed); if (!here.length) return; both = third(G.seed); const c = G.map.centre, told = here.filter((q) => !q.own);
  for (const q of told) {
    const who = G.actors.filter((a) => a.person && a.team === 'folk' && !a.ally && !a.hidden && !a.person.story && a.person.job !== 'child'), a = who[(G.seed + IDEA_LIST.indexOf(q.k)) % Math.max(1, who.length)];
    if (a && !a.person!.quiet) { const o = voice(G.seed); chatter(a, both && q === told[told.length - 1] ? [TURNED[both].new] : q.lv < 2 ? [words(TOLD[q.k].new, { a: o?.name ?? 'Somebody' })] : TOLD[q.k].used.map((t) => words(t, { a: o?.name ?? 'Somebody' })), undefined, 12); }
    if (q.lv >= 2) notice(`idea:${q.k}`, G.player, words(TOLD[q.k].note, { p: called(G.seed) }));
  }
  if (both && !s.story['mix:' + both]) { s.story['mix:' + both] = G.seed; G.fame(6); G.sfx('level'); G.ui.banner(THIRDS[both].short, 'Two ideas that turned out to be one'); S.log(s, words(TURNED[both].note, { p: called(G.seed) })); }
  wakeUp(c); if (does('winter')) winter(c); if (does('sorry') && !here.find((q) => q.k === 'sorry')!.own) shore(); if (does('cake')) feast(c);
  if (does('level', 3)) askMatch({ x: c.x - 40, y: c.y + 130 }); G.map.rebuildSolid(); const p = G.player; if (G.map.blocked(p.x, p.y, 6)) { const q = G.map.nearestFree(p.x, p.y, 8); p.x = q.x; p.y = q.y; }
}
/** They sing when there’s trouble, and it holds you up as well. */
function sing(dt: number): void {
  const p = G.player, c = G.map.centre, on = does('song') && G.inCombat() && !G.dead && dist(p.x, p.y, c.x, c.y) < 520; if (!on) { humming = false; singer = Math.min(singer, 0.6); return; }
  if (!humming) { humming = true; G.toast('They’re singing. You feel sturdier', 51); } p.hp = Math.min(p.maxHp, p.hp + p.maxHp * (does('song', 3) ? 0.02 : 0.011) * dt);
  if ((singer -= dt) > 0) return; singer = 2.6; const l = G.actors.filter((a) => a.person && a.team === 'folk' && !a.ally && !a.dead && dist(a.x, a.y, p.x, p.y) < 460), a = any(l); G.sfx('level', c.x, c.y, 0.8); G.addFx({ sprite: 'icons_51', x: p.x, y: p.y - 40, vy: -24, dur: 0.9, scale: 0.6 }); if (a) { a.hidden || a.say(any(SUNG), 2.4, 51); }
}
export function initIdeas(): void {
  knows.f = taken;
  const lay = overlay.f; overlay.f = (m, p, d) => { lay(m, p, d); relay(m, p, d); };
  G.hooks.enter.push(arrive); G.hooks.road.push(followed); G.hooks.end.push(() => { here = []; both = undefined; late.f = () => false; day = -1; });
  G.hooks.tick.push((dt) => {
    if (today() !== day) { day = today(); wander(); } if (G.kind !== 'world') return; tickMatch(dt); if (here.length) sing(dt);
    // It’s paid for till this time tomorrow, but it won’t go out from under you.
    const f = G.d?.flags; if (f?.snow && Number(f.snow) <= G.save.clock) { if (snowing()) f.snow = G.save.clock + 30; else delete f.snow; }
  });
  trouble.play = () => (does('level') ? (G.people.length >= 2 && !playing() ? 4 : 0) : undefined); trouble.match = () => does('level') && kickOff(); trouble.doors = () => does('song');
  const price = regard.price; regard.price = () => price() * (party() ? 0.75 : 1);
  const seen = manners.notice; manners.notice = (a) => { if (G.kind !== 'world' || !here.length || !a.person || a.person.story || a.from?.seed !== G.seed || Math.random() > 0.25) return seen(a); const q = any(here); return q.lv < 2 ? seen(a) : both ? any(TURNED[both].used) : words(any(TOLD[q.k].used), { a: voice(G.seed)?.name ?? 'Somebody' }); };
  const was = word.topics;
  word.topics = (a, tellIt) => {
    const out = was(a, tellIt), s = G.save, q = s.rumour; if (!q || whole(q) || G.kind !== 'world' || !a.person || a.ally || a.tag === 'crew' || a.person.story || a.from?.seed !== G.seed || !(wiredUp(G.seed) || linked(G.seed).length) || q.told.some(([n, d]) => n === G.seed && today() - d < 2)) return out;
    return [{ t: 'Somebody’s cousin went somewhere odd', tag: 'ask', run: async () => { const t = hear(G.seed); if (t) { await tellIt(t); G.toast(whole(q) ? `You’ve got it. World ${q.n}` : `The number so far · ${said(q)}`, 43); } } }, ...out];
  };
  more.push(() => { const s = G.save, q = s.rumour; if (!q) return []; const full = whole(q); return [{ id: 'rumour', title: 'Somebody’s cousin', goal: full ? `Go and see for yourself · ${q.n}${racked(s) ? ', or walk it from the card rack' : ''}` : `Ask in your towns on the wire · ${said(q)}`, note: `Somewhere ${RUMOUR[q.k].place}`, ready: full, seed: full ? q.n : wiredList(s).find((n) => !q.told.some(([m, d]) => m === n && today(s) - d < 2)) ?? -1, icon: 49 }]; });
}
const wiredList = (s = G.save): number[] => { try { const l: unknown = JSON.parse(String(s.story.wired ?? '[]')); return Array.isArray(l) ? l.filter((n): n is number => Number.isInteger(n)) : []; } catch { return []; } };
const wiredUp = (n: number): boolean => wiredList().includes(n);
export { THIRD_LIST, type Rare };

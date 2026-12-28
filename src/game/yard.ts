// Out of the garage’s side door: the thing your grandad was building, a few beds, a stove, and a letterbox.
import { OPERATOR, STAGES, TARP, WIRED, type Stage } from '../content/yard.ts';
import { CROP, DISHES, SOWN, cook, type Dish } from '../content/kitchen.ts';
import { findOf } from '../content/finds.ts';
import { ITEMS } from '../content/items.ts';
import { DESK } from '../content/surveys.ts';
import { SEAL } from '../world/sealed.ts';
import { GameMap, T_GROUND, T_PATH, type Prop } from '../world/map.ts';
import { as } from '../story/lib.ts';
import { audio } from '../engine/audio.ts';
import { G } from './game.ts';
import { called } from './home.ts';
import { propHooks } from './interact.ts';
import { GOODS, introduce } from './lines.ts';
import { enterGarage, enterYard, travel } from './places.ts';
import * as S from './state.ts';
import { deskTopics } from './surveys.ts';
import { truth } from './sealed.ts';
import { cant, forgets, overheard, tell } from './ideas.ts';
import { TOLD } from '../content/ideas.ts';
import { IDEAS, type Idea } from '../world/ideas.ts';
import { voice } from './lines.ts';

const say = (t: string) => G.ui.say(null, t), today = () => S.day(G.save);
/** The door opens once there’s somewhere to go home from. */
export const yardOpen = (s = G.save): boolean => !!s.story.gun && s.act >= 1;

// ---- the Exchange --------------------------------------------------------------------------------------------------------
export const stage = (s = G.save): Stage | undefined => STAGES[S.exStage(s)];
export const lacking = (q: Stage, s = G.save) => q.finds.filter((b) => !s.story['ex_' + b]);
/** Hands over one thing that can’t be bought. */
export function give(b: Stage['finds'][number], s = G.save): boolean { const q = stage(s); if (!q?.finds.includes(b) || s.story['ex_' + b] || !S.take(s, 'fd_' + b, 1, true)) return false; s.story['ex_' + b] = 1; S.log(s, `The ${findOf(b).name} is part of the Exchange now.`); return true; }
export const ready = (q: Stage, s = G.save): boolean => !lacking(q, s).length && S.canPay(s, q.cost) && s.credits >= q.credits;
export async function build(): Promise<void> {
  const s = G.save, q = stage(); if (!q || !ready(q) || !S.pay(s, q.cost)) return; s.credits -= q.credits; const n = S.exStage(s) + 1; s.story.ex = n; if (n === 6) s.story.exlong = 1;
  G.busy++; try { await G.ui.fade(true); s.clock += 120; enter(); G.player.x = 330; G.player.y = 236; G.snapCam(); await G.ui.fade(false); G.sfx('level'); G.shake(3); G.sparks(330, 150, 40, '#ffe9a8', 130, -60); G.ui.banner(q.name, `The Exchange · ${n} of 6`); G.fame(8 + n * 2); for (const t of q.done) await say(t); S.log(s, `Built ${q.name.replace(/^A /, 'a ').replace(/^The /, 'the ')}. ${q.gives}`); G.persist(); } finally { G.ui.endTalk(); G.busy--; }
}

// ---- towns on the wire ----------------------------------------------------------------------------------------------------
const list = (k: string): number[] => { try { const l: unknown = JSON.parse(String(G.save.story[k] ?? '[]')); return Array.isArray(l) ? l.filter((n): n is number => Number.isInteger(n) && (n as number) >= 0) : []; } catch { return []; } };
export const wired = (): number[] => list('wired');
export const roomFor = (s = G.save): number => [0, 2, 5, 7, 9, 10, 12][S.exStage(s)]!;
export const HOOKUP: Record<string, number> = { copper: 8, circuit: 1, screws: 6 };
/** Anywhere somebody would be pleased if you rang. */
export function couldWire(s = G.save): number[] { const on = wired(); return Object.values(s.worlds).filter((w) => w.seed >= 0 && w.visits && w.seed !== s.zero && !on.includes(w.seed) && G.profile(w.seed).people > 1 && Object.values(w.people).some((m) => !m.dead && m.rel >= 25)).map((w) => w.seed); }
export async function hookUp(n: number): Promise<void> { const s = G.save, on = wired(); if (on.includes(n) || on.length >= roomFor() || !S.pay(s, HOOKUP)) return; s.story.wired = JSON.stringify([...on, n]); s.story['wire:' + n] = today(); G.sfx('craft'); G.fame(3); S.log(s, `${called(n)} is on the Exchange.`); await G.ui.say({ name: called(n), portrait: 'voice', pitch: 1.1 }, WIRED[n % WIRED.length]!.replace(/[“”]/g, '')); G.ui.endTalk(); }
/** What’s been sent down the wire and not yet picked up: a little a day from each, for as long as three days. */
export function post(s = G.save): { seed: number; id: string; n: number }[] { return wired().flatMap((seed) => { const days = Math.min(3, today() - Number(s.story['wire:' + seed] ?? today())), id = GOODS[G.profile(seed).biome]![seed % 2]!; return days > 0 ? [{ seed, id, n: id === 'rift' || id === 'alloy' ? days : days * 2 }] : []; }); }
export function collect(): number { const s = G.save, l = post(s); for (const q of l) { G.award(q.id, q.n); s.story['wire:' + q.seed] = today(); } return l.length; }
/** Whether these two have spoken before. */
export const met = (a: number, b: number): boolean => { const l = pairs(); return l.includes(`${a}|${b}`) || l.includes(`${b}|${a}`); };
const pairs = () => { try { return JSON.parse(String(G.save.story.put ?? '[]')) as string[]; } catch { return []; } };
/** Two towns that have never spoken. Each pair only gets to say hello for the first time once. */
export function canPut(): [number, number][] { const on = wired(), had = pairs(), out: [number, number][] = []; for (let i = 0; i < on.length; i++) for (let j = i + 1; j < on.length; j++) if (!had.includes(`${on[i]}|${on[j]}`)) out.push([on[i]!, on[j]!]); return out; }
async function put(a: number, b: number): Promise<void> { const s = G.save, l = pairs(); l.push(`${a}|${b}`); s.story.put = JSON.stringify(l.slice(-80)); await introduce(a, b); for (const n of [a, b]) for (const m of Object.values(S.delta(s, n).people)) if (!m.dead) S.addRel(m, 4); G.fame(4); G.award('rift', 1); G.gain('credits', 60 + l.length * 5); }

/** Who’s talking, who’s listening, and what about. The second one’s changed by it in a couple of days, and so’s their number. */
export interface Through { a: number; b: number; k?: Idea }
export async function through(q: Through): Promise<void> {
  const s = G.save, { a, b, k } = q; if (!met(a, b)) await put(a, b); if (!k || cant(b, k)) return; const lost = forgets(b), A = voice(a), B = voice(b), t = TOLD[k].tell; G.sfx('dial');
  for (const [v, n, l] of [[A, a, t[0]], [B, b, t[1]]] as const) await G.ui.say({ name: v ? `${v.name}, ${G.profile(n).name}` : called(n), portrait: v?.portrait ?? 'voice', pitch: v?.pitch ?? 1.1 }, l); G.ui.endTalk();
  tell(b, k); G.sfx('level'); G.toast(`${called(b)} · ${IDEAS[k].word}, in a couple of days`, IDEAS[k].icon); S.log(s, `I put ${called(a)} through to ${called(b)}, and they talked about ${IDEAS[k].word}.${lost ? ` They’ll have forgotten about ${IDEAS[lost].word} by the weekend.` : ''}`); G.persist();
}

/** Picking up the receiver. */
async function phone(): Promise<void> {
  const s = G.save, x = S.exStage(s), voice = as(DESK.name, 'avi2', 1.35);
  for (;;) {
    const line = x >= 3 && Number(s.story.party ?? -1) < today(), c = await G.ui.choose([{ t: 'Survey desk, please', tag: 'quest' }, { t: 'Put two towns through', tag: 'talk', off: x < 2 ? 'Needs the switchboard' : wired().length > 1 ? undefined : 'You need two towns on the wire' }, { t: 'Listen to the party line', tag: 'ask', off: x < 3 ? 'Needs the batteries' : line ? undefined : 'They’ve said it all for today' }, ...(x >= 5 ? [{ t: 'Talk to the operator', tag: 'heart' }] : []), { t: 'Hang up', tag: 'bye' }], 'Somewhere a long way off, it’s ringing.');
    if (c === 0) { const t = deskTopics(voice); if (!t.length) { await voice('Nothing’s changed since you last rang. I’ve got a biscuit, if you’re interested.'); continue; } const k = await G.ui.choose([...t.map((q) => ({ t: q.t, tag: q.tag, off: q.off })), { t: 'Bye, then', tag: 'bye' }]); if (k >= 0 && k < t.length) await t[k]!.run(); continue; }
    if (c === 1) { const q = (await G.ui.open('plugs')) as Through | null; if (q) await through(q); continue; }
    if (c === 2) { s.story.party = today(); await say('Six people are talking at once. You hold your breath, and it sorts itself out.'); if (await overheard()) continue; const t = truth(); if (t) { await say(`“—no, ${t.seed}, love. There’s ${SEAL[t.kind].scan} there. ${t.line}”`); s.marks[t.seed] = `${SEAL[t.kind].name} · off the party line`; if (!s.dialled.includes(t.seed)) s.dialled.push(t.seed); G.toast(`World ${t.seed} saved to your dial`, 62); } else await say('It’s all about somebody’s hip.'); continue; }
    if (c === 3 && x >= 5) { await say(OPERATOR[today() % OPERATOR.length]!); if (s.heat) { s.heat = 0; await say('She crosses something out. “There,” she says. “They’ve gone home.”'); } continue; }
    return;
  }
}

// ---- the beds -------------------------------------------------------------------------------------------------------------
export const beds = (s = G.save) => (s.beds ??= [null, null, null]);
const cropOf = (id: string) => SOWN.find((c) => c.id === id);
/** Days left before it’s worth picking. */
export const left = (b: { id: string; day: number }, s = G.save): number => Math.max(0, b.day + Math.max(1, (cropOf(b.id)?.days ?? 1) - (s.story.glass && (cropOf(b.id)?.days ?? 1) > 1 ? 1 : 0)) - S.day(s));
async function bed(i: number): Promise<void> {
  const s = G.save, l = beds(), b = l[i];
  if (b && left(b)) { await say(`${ITEMS[b.id]!.name}. ${left(b) === 1 ? 'It’ll be ready tomorrow. It’s trying.' : `Another ${left(b)} days. Don’t stand over it.`}`); return; }
  if (b) { const n = 3 + (s.story.glass ? 1 : 0) + (Math.random() < 0.35 ? 1 : 0); l[i] = null; G.sfx('open'); G.award(b.id, n); if (b.id === 'herb' || Math.random() < 0.5) { l[i] = { id: b.id, day: today() }; G.toast('It’s seeded itself again', 224); } enter(G.player.x, G.player.y); return; }
  const have = SOWN.filter((c) => S.countAll(s, c.id)), c = await G.ui.choose([...have.map((q) => ({ t: `Plant ${q.name.toLowerCase()} · ${q.days === 1 ? 'a day' : `${q.days} days`}`, tag: 'gift' })), { t: 'Leave it bare', tag: 'bye' }], have.length ? 'Bare earth. It looks up at you.' : 'Bare earth. You’ll want something to put in it. Things grow wild, out there, if you look down.');
  if (c < 0 || c >= have.length) return; S.take(s, have[c]!.id, 1, true); l[i] = { id: have[c]!.id, day: today() }; G.sfx('open'); enter(G.player.x, G.player.y);
}
export const GLASS: Record<string, number> = { lens: 8, alloy: 3, screws: 18 };
async function glass(): Promise<void> {
  const s = G.save; if (s.story.glass) { await say('It’s warm, and it smells of tomatoes. There aren’t any tomatoes.'); return; }
  const ok = S.canPay(s, GLASS) && s.credits >= 180, c = await G.ui.choose([{ t: 'Glaze it · 8 lenses, 3 alloy, 18 screws, 180 credits', tag: 'ask', off: ok ? undefined : 'Parts or credits missing' }, { t: 'Leave it airy', tag: 'bye' }], 'A greenhouse, without the glass. So, a shed you can see through. With it done there’d be room for three more beds, and things would come on quicker.');
  if (c !== 0 || !S.pay(s, GLASS)) return; s.credits -= 180; s.story.glass = 1; s.beds = [...beds(), null, null, null].slice(0, S.BEDS_MAX); G.busy++; try { await G.ui.fade(true); s.clock += 60; enter(G.player.x, G.player.y); await G.ui.fade(false); G.sfx('craft'); await say('It’s a greenhouse. The first thing in it’s a cat. It isn’t your cat.'); } finally { G.busy--; }
}

// ---- the stove -------------------------------------------------------------------------------------------------------------
export const knows = (d: Dish, s = G.save): boolean => !!s.story['dish_' + d.id];
/** Into the pot. What comes out is told by the list, and the first time you find one it goes in the book. */
export function stir(of: string[]): Dish | null {
  const s = G.save, cost: Record<string, number> = {}; for (const id of of) cost[id] = (cost[id] ?? 0) + 1; if (of.length < 2 || !S.canPay(s, cost)) return null; S.pay(s, cost); const d = cook(of);
  G.award(d.id, d.of.length ? 2 : 1); s.clock += 20; if (d.of.length && !knows(d)) { s.story['dish_' + d.id] = 1; G.fame(3); } return d;
}
export const cooked = (s = G.save) => DISHES.filter((d) => d.of.length && knows(d, s)).length;

// ---- laying it all out ------------------------------------------------------------------------------------------------------
export function yardMap(): GameMap {
  const s = G.save, W = 22, H = 17, m = new GameMap('citadel', W, H, 'meadow'), T = 32; m.terr.fill(T_GROUND); m.dark = -1;
  for (let y = 4; y < H; y++) for (const x of [10, 11]) m.setC(x, y, T_PATH); for (let x = 5; x < 18; x++) m.setC(x, 9, T_PATH), m.setC(x, 10, T_PATH);
  m.spawn = { x: 336, y: 474 }; m.centre = { x: 336, y: 300 }; const use = (sprite: string, x: number, y: number, bw: number, bh: number, tag: string, label: string, o: Partial<Prop> = {}) => m.add({ sprite, x, y, bw, bh, kind: 'use', tag, label, ...o });
  const n = S.exStage(s); use(n ? `lm_v_ex${n}` : 'pr_meadow_13', 336, 200, n ? 92 : 40, 30, 'exchange', n ? 'The Exchange' : 'Something under a tarpaulin', { scale: n ? 1.35 : 1.5, ...(n ? { light: { r: 90 + n * 26, c: '#ffe0a0', dy: -60 } } : {}) });
  use('', 336, 522, 0, 0, 'exit', 'Go in');
  use('lm_v_stove', 168, 210, 66, 24, 'stove', 'The stove', { light: { r: 90, c: '#ff9a4a', dy: -20, flicker: true } });
  use('lm_v_mailbox', 436, 420, 26, 12, 'mail', 'Letterbox');
  use('lm_v_greenhouse', 560, 210, 92, 40, 'glass', s.story.glass ? 'Greenhouse' : 'Half a greenhouse', s.story.glass ? { light: { r: 110, c: '#d8ffb0', dy: -30 } } : {});
  beds(s).forEach((b, i) => { const x = 470 + (i % 3) * 76, y = 300 + Math.floor(i / 3) * 66; use('lm_v_planterbox', x, y, 54, 18, `bed${i}`, b ? (left(b) ? `${ITEMS[b.id]!.name}, growing` : `Pick the ${ITEMS[b.id]!.name.toLowerCase()}`) : 'Bare bed', { scale: 0.6 }); if (b) m.add({ sprite: left(b) ? 'icons_224' : `icons_${CROP[b.id]?.icon ?? 7}`, x, y: y + 2, bw: 0, bh: 0, kind: 'deco', scale: 0.75, light: left(b) ? undefined : { r: 34, c: '#fff0b0', dy: -20 } }); });
  // Hedges all the way round, and next door’s fence.
  for (let x = 0; x < W; x++) for (const y of [2, H]) { if (y === H && (x === 10 || x === 11)) continue; m.add({ sprite: `pr_meadow_${y === 2 ? [2, 0, 2, 1][x % 4] : 11}`, x: x * T + 16, y: y * T - (y === H ? 6 : 0) + ((x * 7) % 5), bw: 32, bh: 14, kind: 'deco' }); }
  for (let y = 3; y < H; y++) for (const x of [0, W - 1]) m.add({ sprite: `pr_meadow_${[2, 2, 0, 1][(y + x) % 4]}`, x: x * T + (x ? 20 : 12), y: y * T + 20, bw: 34, bh: 24, kind: 'deco' });
  for (const [k, x, y] of [[5, 90, 330], [4, 120, 420], [5, 210, 380], [4, 250, 130], [14, 236, 330], [12, 260, 452], [5, 610, 470], [6, 110, 480], [4, 420, 130]] as const) m.add({ sprite: `pr_meadow_${k}`, x, y, bw: k === 14 ? 50 : 0, bh: k === 14 ? 14 : 0, kind: 'deco', ...(k === 12 ? { light: { r: 120, c: '#ffc36b', dy: -46 } } : {}) });
  m.rebuildSolid(); for (let y = 0; y < m.h * 2; y++) for (let x = 0; x < m.w * 2; x++) if (y < 4 || y > m.h * 2 - 2 || x < 2 || x > m.w * 2 - 3) m.solid[y * m.w * 2 + x] = 1;
  return m;
}
/** The yard, as it is now. */
export function enter(x?: number, y?: number): void { enterYard(yardMap()); if (x !== undefined) { G.player.x = x; G.player.y = y!; G.snapCam(); } audio.play('garage'); }

async function use(tag: string): Promise<boolean> {
  const s = G.save;
  if (tag === 'exchange') {
    if (!s.story.exSeen) { s.story.exSeen = 1; await say(TARP); await say(STAGES[0]!.ask); }
    const n = S.exStage(s), q = stage(), got = post(s).length, c = await G.ui.choose([...(n ? [{ t: 'Pick up the receiver', tag: 'talk' }] : []), ...(n && got ? [{ t: `Unload the parcels · ${got}`, tag: 'coin' }] : []), { t: q ? `What it needs next · ${q.name}` : 'Look it over', tag: 'ask' }, { t: 'Leave it', tag: 'bye' }], n ? `${n} of 6. It ticks as it cools.` : 'Some of it’s scaffolding, and some of it’s hope.');
    const k = c - (n ? 1 : 0); if (n && c === 0) { await phone(); return true; } if (n && got && k === 0) { collect(); G.sfx('open'); return true; } if (c >= 0 && k === (n && got ? 1 : 0)) { if ((await G.ui.open('exchange')) === 'build') await build(); } return true;
  }
  if (tag === 'stove') { await G.ui.open('cook'); return true; }
  if (tag === 'mail') { const got = post(s).length; if (got && await G.ui.choose([{ t: `Parcels · ${got}`, tag: 'coin' }, { t: 'Postcards', tag: 'ask' }]) === 0) { collect(); return true; } const to = await G.ui.open('letterbox') as number | null; if (typeof to === 'number') { G.busy--; try { enterGarage(); await travel(to); } finally { G.busy++; } } return true; }
  if (tag === 'glass') { await glass(); return true; }
  if (tag.startsWith('bed')) { await bed(Number(tag.slice(3))); return true; }
  return false;
}
let slow = 0;
export function initYard(): void {
  propHooks.unshift(async (p) => {
    if (G.kind === 'garage' && p.tag === 'door' && yardOpen()) { if (await G.ui.choose([{ t: 'Out to the yard', tag: 'bye' }, { t: 'Stand on the step a minute', tag: 'heart' }], G.save.story.yardSeen ? undefined : 'The door sticks, and then doesn’t. There’s a yard out there. You’d stopped thinking of it as yours.') !== 0) return false; G.save.story.yardSeen = 1; G.busy++; try { await G.ui.fade(true); enter(); await G.ui.fade(false); } finally { G.busy--; } return true; }
    return G.map.hall === 'yard' && !!p.tag && p.tag !== 'exit' ? use(p.tag) : false;
  });
  // Nobody has to say when a meal has worn off, but it’s only fair.
  G.hooks.tick.push((dt) => { if ((slow -= dt) > 0) return; slow = 1; const s = G.save, m = s.meal; if (m && m.until <= s.clock) { delete s.meal; S.retune(s); G.toast('Your meal’s worn off', ITEMS[m.id]!.icon); } });
}

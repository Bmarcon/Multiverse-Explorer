// The Long Way Home: two numbers, a way between them a digit at a time, and what it costs to stop.
import test from 'node:test';
import assert from 'node:assert/strict';
import { G, P, S, clicks, disk, finish, heard, reload, start, tick, toasts } from './help/play.ts';
import { hurt, kill, updatePlayer } from '../src/game/combat.ts';
import { makeFoe } from '../src/game/foes.ts';
import { initSights } from '../src/game/sights.ts';
import { openGun, useProp } from '../src/game/interact.ts';
import { another, callIn, cards, earn, filling, goal, gun, haul, hops, left, notNow, open, satchelAt, setOff, step, ways, worth, EACH, NEEDS, type Card } from '../src/game/route.ts';
import { keep, leaveAjar, offer } from '../src/game/wedge.ts';
import { crewOf } from '../src/game/crew.ts';
import { today } from '../src/game/daily.ts';
import { ITEMS } from '../src/content/items.ts';
import { CHALK, LETTER, NOTES, OPINION, STRANGE } from '../src/content/routes.ts';
import { TRAITS } from '../src/content/voices.ts';
import { UPGRADE } from '../src/content/weapons.ts';
import { ahead, changed, daily, layOf, PAR, shared, solve, steps, walkable } from '../src/world/routes.ts';
import { buildWorld } from '../src/game/places.ts';
import { profile } from '../src/world/profile.ts';

/** The one written down in the plan for it, which works in every version there’s been. */
const KNOWN = [41207, 41507, 41508, 46508, 46558, 49558, 48558, 68558, 68555, 68355];
initSights();
const last = <T>(l: T[]): T => l[l.length - 1]!;
const CARD: Card = { a: KNOWN[0]!, b: KNOWN[9]!, par: 9, kind: 'long', at: 2 };
const seasoned = (seed: number = P.GARAGE): S.Save => { const s = start(seed); s.act = 2; Object.assign(s.up, { scan1: true, scan2: true }); for (let n = 700; n < 705; n++) S.delta(s, n).visits = 1; if (seed === P.GARAGE) P.enterGarage(); return s; };
/** Lets things that were put off for a moment happen. */
const run = (n: number) => { for (let i = 0; i < n; i++) updatePlayer(1 / 60, () => false); };
const quiet = () => { G.map.groups.length = 0; for (const a of [...G.actors]) if (a !== G.player && !a.ally) a.gone = true; G.actors = G.actors.filter((a) => !a.gone); };
/** Stood at the start of the known one, with nobody about. */
async function off(c: Card = CARD): Promise<S.Save> { const s = seasoned(); await finish(setOff(c)); assert.equal(G.seed, c.a); quiet(); return s; }
/** Takes one step the way the doorway does. */
const go = async (n: number): Promise<void> => { step(n); assert.equal(G.recallTo, n, last(toasts)); await finish(P.travel(n)); quiet(); };
const fill = (): void => { earn(99); };

test('a step changes one digit, and only where the two have a country or a law between them', () => {
  for (const a of [41207, 10000, 99999, 55555, 70310, 68355]) for (const b of steps(a)) { const d = [...String(a)].filter((c, i) => c !== String(b)[i]); assert.equal(d.length, 1); assert.equal(String(b).length, 5); assert.ok(shared(a, b)); assert.ok(steps(b).includes(a), 'you can always go back the way you came'); assert.ok(walkable(b)); }
  for (let i = 1; i < KNOWN.length; i++) assert.ok(steps(KNOWN[i - 1]!).includes(KNOWN[i]!), `${KNOWN[i - 1]} to ${KNOWN[i]}`);
  assert.deepEqual(solve(CARD.a, CARD.b), KNOWN); assert.equal(changed(41207, 41507), 2); assert.equal(changed(41207, 41508), -1);
  // The quick way of looking at a number says what the long way says.
  for (let n = 10007; n < 99999; n += 331) { const p = profile(n), q = layOf(n); assert.equal(q.biome, p.biome, String(n)); assert.equal(q.second, p.second); assert.equal(q.law, p.law); }
});
test('every card can be walked, in as many hops as it says and no fewer', () => {
  const s = seasoned(); for (const born of [1, 77, 2024, 99887766]) { s.born = born; for (const c of cards(s)) { const w = solve(c.a, c.b, s.zero)!; assert.ok(w, `${c.a} to ${c.b}`); assert.equal(w.length - 1, c.par); assert.ok(c.day || c.par === PAR[c.kind]); assert.ok(!profile(c.a).rare && !profile(c.b).rare); for (let i = 1; i < w.length; i++) assert.ok(steps(w[i - 1]!, s.zero).includes(w[i]!)); } }
  const was = cards(s).map((c) => c.a); another(1, s); const now = cards(s).map((c) => c.a); assert.notEqual(now[1], was[1]); assert.deepEqual([now[0], now[2], now[3]], [was[0], was[2], was[3]]);
});
test('today’s is the same for everybody, and never goes near anybody’s last number', () => {
  for (let d = 0; d < 6; d++) { const day = `2027-03-0${d + 1}`, a = daily(day, S.newSave(0, 'A', 'hero', 1).zero), b = daily(day, S.newSave(0, 'B', 'hero', 424242).zero); assert.deepEqual(a, b); }
  const day = '2027-05-05', a = daily(day, -1), mid = solve(a.a, a.b)![2]!, b = daily(day, mid); assert.ok(!solve(b.a, b.b, mid)!.includes(mid)); assert.equal(solve(b.a, b.b, mid)!.length - 1, b.par);
});
test('nobody’s shown the rack until they’ve been about, and it waits for a story', async () => {
  const s = start(P.GARAGE); assert.ok(!open(s)); assert.ok(!G.map.byTag.get('rack')); s.act = 2; for (let n = 700; n < 705; n++) S.delta(s, n).visits = 1; assert.ok(!open(s), 'not without a scanner'); s.up.scan1 = true; P.enterGarage(); assert.ok(G.map.byTag.get('rack'));
  clicks.length = 0; await finish(useProp(G.map.byTag.get('rack')!)); assert.equal(heard.length, LETTER.length); heard.length = 0; await finish(useProp(G.map.byTag.get('rack')!)); assert.equal(heard.length, 0, 'the letter’s read once'); assert.equal(s.route, undefined, 'looking at it changes nothing');
  s.story.call = 1; assert.ok(notNow(s)); await finish(setOff(CARD)); assert.equal(s.route, undefined); assert.equal(G.kind, 'garage'); s.story.quietDone = 1; assert.equal(notNow(s), undefined);
});
test('setting off takes you to the first number with one charge, and from there it’s a digit at a time', async () => {
  const s = await off(); assert.equal(s.route!.ch, 1); assert.deepEqual(ways().map((w) => w.n).sort(), steps(CARD.a, s.zero)); assert.match(goal()!.text, /68355/);
  // The gun shows the route, not the dial, and won’t go home.
  let asked = ''; G.ui.open = async (p) => { asked = p; return null; }; await openGun(); assert.equal(asked, 'route'); G.ui.open = async () => null;
  step(68355); assert.equal(G.recallT, -1); step(KNOWN[1]!); assert.equal(G.recallTo, KNOWN[1]); P.closeDoor(); assert.equal(s.route!.ch, 1, 'nothing’s spent until you’ve gone through');
  await go(KNOWN[1]!); assert.equal(s.route!.ch, 0); assert.equal(hops(s.route!), 1); toasts.length = 0; step(KNOWN[2]!); assert.equal(G.recallT, -1); assert.match(last(toasts), /charge/);
  // The way back’s always open, and doesn’t cost anything.
  const back = ways().find((w) => w.back)!; assert.equal(back.n, CARD.a); assert.equal(back.cost, 0); await go(CARD.a); assert.equal(s.route!.ch, 0); await go(KNOWN[1]!); assert.equal(s.route!.ch, 0, 'and nor does coming back again');
});
test('charges come from doing things, twice in each world and no more', async () => {
  const s = await off(); assert.equal(filling(), 0); const nodes = G.map.props.filter((p) => p.kind === 'node' && !p.gone); for (let i = 0; i < NEEDS[0]; i++) { const p = nodes[i]!; G.player.x = p.x; G.player.y = p.y + 14; await finish(useProp(p)); } assert.equal(s.route!.ch, 2, 'gathering');
  const f = () => { const a = makeFoe('wolf', G.player.x + 300, G.player.y); G.actors.push(a); return a; }; for (let i = 0; i < 9 && s.route!.ch < 3; i++) kill(f(), G.player); assert.equal(s.route!.ch, 3, 'fighting'); assert.equal(filling(), null);
  for (let i = 0; i < 60; i++) kill(f(), G.player); fill(); assert.equal(s.route!.ch, 1 + EACH, 'however long you stay'); await go(KNOWN[1]!); await go(CARD.a); fill(); assert.equal(s.route!.ch, EACH, 'and however often you come back');
});
test('there are always enough charges to get there, whatever the number’s like', () => {
  const s = seasoned(); for (const born of [5, 6, 7, 8]) { s.born = born; for (const c of cards(s)) { let ch = 1; for (const n of solve(c.a, c.b, s.zero)!.slice(1)) { ch += EACH; ch -= profile(n).rare ? 2 : 1; assert.ok(ch >= 0); } } }
});
test('calling it in costs half of what you found on the way, and nothing you set off with', async () => {
  const s = seasoned(); S.give(s, 'rift', 9); S.give(s, 'cloth', 4); s.credits = 300; s.story.locketX = 1; await finish(setOff(CARD));
  const got: [string, number][] = [['cloth', 7], ['herb', 6], ['geode', 1], ['frost', 1], ['collar', 1]]; for (const [k, n] of got) G.gain(k, n); G.gain('credits', 41);
  S.take(s, 'rift', 5);                                                     // spent on a door. It was yours, so it’s not found and not at risk
  const h = haul(), lose = Object.fromEntries(h.items.map((x) => [x.id, x.lose])); assert.deepEqual(lose, { cloth: 4, herb: 3, frost: 0, geode: 1 }); assert.equal(h.fee, 20); assert.equal(S.count(s, 'collar'), 1);
  await finish(callIn()); assert.equal(G.kind, 'garage'); assert.equal(s.route, undefined); assert.equal(S.count(s, 'cloth'), 4 + 3); assert.equal(S.count(s, 'herb'), 3); assert.equal(S.count(s, 'rift'), 4); assert.equal(s.credits, 321); assert.equal(S.count(s, 'collar'), 1, 'what’s on your key ring stays on it');
  await finish(callIn()); assert.equal(s.credits, 321, 'and only once');
});
test('it works from anywhere: indoors, underground, and where nothing else opens', async () => {
  const s = await off(); G.d!.flags.norecall = 1; assert.ok(!P.canRecall()); await finish(callIn()); assert.equal(G.kind, 'garage'); delete s.worlds[CARD.a]!.flags.norecall;
  await finish(setOff(CARD)); const i = 0; if (i >= 0) { P.enterRoom(G.map.buildings[i]!); assert.equal(G.kind, 'interior'); let sent: unknown; G.ui.open = async (_p, a) => { sent = a; return 'call'; }; await finish(gun()); G.ui.open = async () => null; assert.match(String((sent as { stuck: string }).stuck), /outside/); assert.equal(G.kind, 'garage'); assert.equal(s.route, undefined); }
});
test('falling costs what calling it in would have, once, and half of that’s where you fell', async () => {
  const s = seasoned(); S.give(s, 'cloth', 12); s.credits = 500; await finish(setOff(CARD)); quiet(); G.gain('herb', 12); G.gain('credits', 80); G.dead = false; await finish(P.die());
  assert.equal(G.kind, 'garage'); assert.equal(s.route, undefined); assert.equal(S.count(s, 'cloth'), 12, 'what was yours is safe'); assert.equal(S.count(s, 'herb'), 6); assert.equal(s.credits, 540, 'half of what you’d earned, and no fee on the rest');
  const sat = JSON.stringify(s.worlds[CARD.a]); assert.match(sat, /herb/); assert.match(sat, /n\\":3/); assert.ok(heard.some((t) => /end of the route/.test(t)));
});
test('getting there pays, keeps everything and gives the button back', async () => {
  const s = seasoned(); s.credits = 100; const before = cards(s)[0]!.a; await finish(setOff({ ...CARD, at: 0 })); quiet(); G.gain('herb', 10); let worst = 0;
  for (const n of KNOWN.slice(1)) { fill(); worst += worth(profile(n).danger); await go(n); } assert.equal(s.route, undefined); assert.equal(S.count(s, 'herb'), 10); assert.equal(s.credits, 100 + 60 + 9 * 12 + worst); assert.ok(S.countAll(s, 'rift') >= 2);
  assert.equal(s.routes!.done, 1); assert.notEqual(cards(s)[0]!.a, before, 'a new card in its place'); assert.ok(P.canRecall()); step(KNOWN[8]!); assert.equal(G.recallT, -1, 'and there’s no route to be on'); assert.equal(goal(), null); assert.equal(ways().length, 0);
});
test('today’s keeps your best and pays the once', async () => {
  const s = seasoned(), day = today(), c: Card = { ...CARD, at: 3, day }; await finish(setOff(c)); quiet(); await go(KNOWN[1]!); await go(KNOWN[0]!); for (const n of KNOWN.slice(1)) { fill(); await go(n); } assert.equal(s.routes!.best, 11); const rich = s.credits;
  P.enterGarage(); await finish(setOff(c)); quiet(); for (const n of KNOWN.slice(1)) { fill(); await go(n); } assert.equal(s.routes!.best, 9); assert.equal(s.credits, rich); assert.deepEqual(s.routes!.dealt, [0, 0, 0]);
});
test('you can shut the game in the middle and carry on, and a route that doesn’t add up is let go of kindly', async () => {
  const s = await off(); fill(); await go(KNOWN[1]!); G.gain('herb', 5); fill(); const was = JSON.stringify(s.route); let t = await reload(); assert.equal(JSON.stringify(t.route), was); assert.equal(G.seed, KNOWN[1]); await go(KNOWN[2]!); assert.equal(hops(t.route!), 2);
  for (const bad of [{ on: 'x' }, { a: 3 }, { b: null }, { on: [12345] }]) { const q = JSON.parse(S.encode(G.save).replace(/^[^{]*/, '')) as { route?: object }; void q; const copy = S.decode(S.encode(G.save))!; Object.assign(copy.route!, bad); const again = S.decode(S.encode(copy))!; assert.equal(again.route, undefined, JSON.stringify(bad)); assert.equal(S.count(again, 'herb'), 5); }
  const odd = S.decode(S.encode(G.save))!; (odd.route as unknown as Record<string, unknown>).ch = 'lots'; (odd.route as unknown as Record<string, unknown>).found = 7; const m = S.decode(S.encode(odd))!; assert.equal(m.route!.ch, 0); assert.deepEqual(m.route!.found, {}); void disk;
  t = G.save; P.enterGarage(); G.busy = 0; tick(0.1); assert.equal(t.route, undefined, 'something else took you home, so it costs nothing'); assert.equal(S.count(t, 'herb'), 5);
});
test('trains and arches only go your way if it’s a digit off, and then it’s a free ride', async () => {
  const s = await off(); await finish(P.travel(123)); assert.equal(G.seed, CARD.a); await finish(P.travel(P.CITADEL)); assert.equal(G.kind, 'world'); assert.ok(s.route);
  const n = 41217; assert.ok(!P.detour.f(n)); await finish(P.travel(n)); assert.equal(G.seed, n); assert.equal(s.route!.ch, 1); assert.equal(last(s.route!.on), n); const w = ways().find((q) => q.back)!; assert.equal(w.n, CARD.a, 'and you can still get back, whatever they have in common');
  await finish(callIn()); assert.equal(P.detour.f(123), undefined); await finish(P.travel(123)); assert.equal(G.seed, 123);
});
test('stairs that come up further on', () => { for (const n of KNOWN.slice(0, 7)) { const to = ahead(n, CARD.b)!; assert.ok(to && walkable(to)); assert.ok(solve(to, CARD.b)!.length < solve(n, CARD.b)!.length - 1); } assert.equal(ahead(KNOWN[8]!, CARD.b), null); });
test('past whatever’s at the bottom there’s another way up, once, and it doesn’t cost a charge', async () => {
  const s = seasoned(); let a = 0, b = 0; for (let n = 30000; !b && n < 60000; n++) { const p = profile(n, s.zero); if (p.rare || !p.pois.includes('ruins') || !walkable(n)) continue; for (const c of KNOWN) { const w = solve(n, c, s.zero, 9); const h = w ? ahead(n, c, s.zero) : null; if (w && w.length > 5 && h !== null && !profile(h).rare) { a = n; b = c; break; } } }
  await finish(setOff({ a, b, par: 5, kind: 'plain', at: 1 })); quiet(); const q = G.map.pois.find((k) => k.kind === 'ruins')!, i = G.map.pois.indexOf(q); P.enterUnder(q.tag!, i, 1); tick(0.6); assert.ok(!G.map.byTag.get('further'), 'not until it’s beaten'); G.d!.opened[`u${G.deep!.poi}:1:boss`] = 99; P.leaveRoom(); P.enterUnder(q.tag!, i, 1); G.actors = [G.player]; tick(0.6); assert.ok(G.map.byTag.get('down'), 'the bottom');
  const up = G.map.byTag.get('further'); assert.ok(up); const to = ahead(a, b, s.zero)!; clicks.push('Climb'); await finish(useProp(up!)); run(30); for (let k = 0; k < 200 && G.seed !== to; k++) { await new Promise((r) => { setImmediate(r); }); await finish(Promise.resolve()); } assert.equal(G.seed, to); assert.equal(s.route!.ch, 1, 'for nothing'); assert.equal(s.route!.stair, to);
});
test('you’ve only got the doors you packed, and wherever you’ve passed', async () => {
  const s = seasoned(); s.up.wedge = true; S.give(s, 'rift', 30); for (const n of [700, 701, 702]) keep(n, true); await finish(setOff(CARD)); quiet(); const can = (n: number) => !offer(n).off; const some = [700, 701, 702].filter((n) => offer(n).w); assert.ok(some.length); assert.ok(some.every(can)); assert.match(offer(703).off!, /pack/);
  fill(); await go(KNOWN[1]!); assert.ok(can(CARD.a), 'you’ve just come from there'); assert.ok(leaveAjar(CARD.a)); assert.deepEqual(s.ready, [700, 701, 702], 'and it doesn’t push one out of your pack'); await finish(callIn()); P.enterWorld(5005); assert.ok(can(703) || !offer(703).w);
});
test('a second hinge holds two', () => {
  const s = start(5005); s.act = 3; s.up.wedge = true; S.give(s, 'rift', 30); S.give(s, 'rift', 20); quiet(); const l = [700, 701, 702].filter((n) => { S.delta(s, n).visits = 1; return offer(n).w; }); assert.ok(l.length > 2); const run = (t: number) => { for (let i = 0; i < t * 60; i++) tick(1 / 60); };
  leaveAjar(l[0]!); run(1); leaveAjar(l[1]!); run(4); assert.equal(G.ajar.length, 1); s.up.wedge2 = true; leaveAjar(l[2]!); run(4); assert.equal(G.ajar.length, 2); leaveAjar(l[0]!); run(4); assert.deepEqual(G.ajar.map((w) => w.seed), [l[2], l[0]]); assert.equal(UPGRADE.wedge2!.needs, 'wedge');
});
test('somebody’s left something in every one of them, where you can walk to it', () => {
  let n = 0; for (const seed of [...KNOWN, 23456, 34567, 45678, 56789]) { const m = buildWorld(seed).map, q = satchelAt(m, seed); if (!q) continue; n++; assert.ok(!m.blocked(q.x, q.y, 5)); assert.match(q.by, /^the [a-z]/); } assert.ok(n >= 12, String(n));
  assert.ok(!left(1, 5).some((x) => x.id === 'geode')); assert.ok(left(9, 5).some((x) => x.id === 'geode')); assert.ok(left(9, 5).every((x) => x.id === 'credits' || ITEMS[x.id]));
});
test('the satchel’s there on a route and only on a route', async () => {
  const s = await off(); const p = G.map.byTag.get('walker')!; assert.ok(p); const n = s.route!.got[CARD.a] ?? 0; await finish(useProp(p)); assert.ok((s.route!.got[CARD.a] ?? 0) > n); assert.ok(NOTES.some((t) => last(heard).includes(t))); P.enterWorld(CARD.a); assert.ok(!G.map.byTag.get('walker'), 'once'); await finish(callIn()); P.enterWorld(KNOWN[1]!); assert.ok(!G.map.byTag.get('walker'));
});
test('everybody’s got something to say about going on, and nobody goes on too long', () => {
  for (const t of TRAITS) for (const l of OPINION[t]) { assert.ok(l.length >= 2, t); for (const x of l) assert.ok(x.length <= 96, x); } for (const l of [STRANGE, CHALK, NOTES, LETTER]) for (const x of l) assert.ok(!/['"]/.test(x), x); void crewOf; void hurt;
});

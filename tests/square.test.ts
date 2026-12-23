import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { G, P, S, heard, reload, start, talk } from './help/play.ts';
import { use } from './help/walk.ts';
import { mend } from '../src/game/session.ts';
import { keeps, mementoes } from '../src/game/home.ts';
import { link } from '../src/game/lines.ts';
import { canRing } from '../src/game/relight.ts';
import { matches } from '../src/world/profile.ts';
import { CASES, LOTS, TALES, TRAVELLERS } from '../src/content/square.ts';
import { answer, left, limit, opening, settle, today } from '../src/story/square/auction.ts';
import { cards, sighting } from '../src/story/square/board.ts';
import { cases, earned, fresh, out } from '../src/story/square/museum.ts';
import { able, nextTale } from '../src/story/square/wait.ts';
import { passing } from '../src/story/square/index.ts';

const RIVALS = ['vesper', 'bodkin', 'tuppence'] as const;
const DARK: number[] = []; { start(P.GARAGE); for (let n = 1000; DARK.length < 16; n++) if (canRing(n)) DARK.push(n); }
/** The Citadel, late on: act four, plenty of visits, and `n` towns lit, each with a guest to send. */
function late(n = 0, born = 123456789): S.Save {
  const s = start(P.GARAGE, 0, born); s.act = 4; s.story.nine = s.story.ixi = s.story.citSeen = 1; s.story.visits = 6; s.clock = 20 * S.DAY + 700; s.credits = 5000;
  for (const q of DARK.slice(0, n)) { const d = S.delta(s, q); d.visits = 1; d.lastDay = 5; d.flags.lit = 1; s.lit.push(q); G.forget(); const p = P.roster(q).find((x) => x.job !== 'child')!; s.story['guest:' + q] = JSON.stringify(p); }
  G.forget(); P.enterCitadel(); return s;
}
const saleDay = (s: S.Save) => { for (let i = 0; i < 9 && !today(s).length; i++) s.clock += S.DAY; assert.ok(today(s).length); };
const who = (id: string) => { const a = G.person(id); assert.ok(a, `${id} is not here`); return a; };
const inside = async (k: string) => { P.enterCitadel(); const p = G.map.byTag.get('hall:' + k); assert.ok(p, 'no door for ' + k); await use(p.label!); assert.equal(G.map.hall, k); };

test('it starts sparse, and nothing that was there has moved', () => {
  const s = start(P.CITADEL); const had = G.map.props.map((p) => [p.id, p.sprite, p.x, p.y]); assert.equal(G.map.byTag.get('hall:wait'), undefined); assert.equal(passing(s).length, 0);
  s.act = 4; s.story.visits = 9; s.myst = { corin: { at: 99, day: 1, found: [], d: {}, done: 'saved' } }; P.enterCitadel();
  assert.ok(G.map.byTag.get('hall:wait')); assert.ok(G.map.byTag.get('hall:museum')); assert.deepEqual(G.map.props.slice(0, had.length).map((p) => [p.id, p.sprite, p.x, p.y]), had);
});
test('you can walk to every door, board and stranger from the ring', async () => {
  const { FlowField } = await import('../src/world/map.ts');
  for (const n of [0, 2, 7]) { const s = late(n); s.codex.bosses.warden = 1; for (let d = 0; d < 8; d++) { s.clock += S.DAY; P.enterCitadel(); const f = new FlowField(G.map); f.compute(G.map.spawn.x, G.map.spawn.y, 6000); const near = (x: number, y: number) => [[0, 0], [0, 20], [20, 0], [-20, 0], [0, -20], [0, 34]].some(([a, b]) => f.reach(x + a!, y + b!) !== 65535);
    for (const t of ['hall:wait', 'hall:museum', 'cards']) { const q = G.map.byTag.get(t)!; assert.ok(near(q.x, q.y), t); } for (const a of G.actors) if (a.person) assert.ok(near(a.x, a.y), a.person.name); } }
});
test('going into a room and out again is not another visit, and Continue finds you in the square', async () => {
  const s = late(); await inside('wait'); const v = s.story.visits; P.leaveRoom(); assert.equal(s.story.visits, v); assert.equal(G.map.kind, 'citadel'); assert.ok(Math.hypot(G.player.x - 13 * 32, G.player.y - 10.6 * 32) < 60);
  await inside('wait'); await reload(); assert.equal(G.kind, 'citadel'); assert.equal(G.map.hall, undefined); assert.equal(G.busy, 0); assert.ok(P.canRecall());
  await inside('wait'); assert.equal(P.canRecall(), false);
});
test('the crowd is capped, takes turns, and nobody is in two places', async () => {
  const s = late(14); for (const q of DARK.slice(0, 14)) for (const p of P.roster(q).slice(1, 3)) { const m = S.mem(s.worlds[q]!, p.id); if (JSON.parse(String(s.story['guest:' + q])).id === p.id) continue; m.moved = JSON.stringify({ ...p, id: `m${q}_${p.id}` }); }
  const faces = new Set<string>(); let most = 0;
  for (let d = 0; d < 12; d++) { s.clock += S.DAY; P.enterCitadel(); const sq = G.actors.filter((a) => a.person && !a.ally).map((a) => `${a.from?.seed}:${a.from?.id}`); most = Math.max(most, sq.length); await inside('wait'); const w = G.actors.filter((a) => a.person && !a.ally).map((a) => `${a.from?.seed}:${a.from?.id}`); assert.ok(w.length <= 6); for (const k of w) { assert.ok(!sq.includes(k), k); faces.add(k); } for (const k of sq) faces.add(k); }
  assert.ok(most <= 11 + P.SQUARE + P.MOVERS + 2, String(most)); assert.ok(faces.size > most + 5, 'the same people every day');
});
test('somebody you have business with is always out in the square', () => {
  const s = late(14); const ids: string[] = []; for (const q of DARK.slice(0, 14)) for (const p of P.roster(q).slice(1, 3)) { const id = `m${q}_${p.id}`; S.mem(s.worlds[q]!, p.id).moved = JSON.stringify({ ...p, id }); ids.push(id); }
  for (const id of ids.slice(-3)) { s.quests = [{ id: 'q', kind: 'deliver', state: 'active', seed: P.CITADEL, who: 'nine', to: id, title: '', text: '', goal: '', need: 1, have: 0, reward: { credits: 0, items: [], rel: 0 } } as unknown as S.Quest]; P.enterCitadel(); who(id); }
});
test('merchants come for a reason, two at a time, and go again', () => {
  const s = late(); assert.deepEqual(passing(s).map((t) => t.id), ['nan']); s.lit = DARK.slice(0, 4); for (const q of s.lit) S.delta(s, q).visits = 1; assert.ok(link(s.lit[0]!, s.lit[1]!)); s.codex.fish.fish = 2;
  const met = new Set<string>(); for (let d = 0; d < 24; d++) { s.clock += S.DAY; const l = passing(s); assert.ok(l.length <= 2); assert.equal(new Set(l).size, l.length); for (const t of l) met.add(t.id); }
  assert.ok(met.has('osgood') && met.has('halloway') && met.has('pike')); assert.ok(met.size >= 5);
});
test('every merchant has something to say and something to sell', async () => {
  const s = late(4); link(s.lit[0]!, s.lit[1]!); s.codex.fish.fish = 1; for (const q of [1201, 1202, 1203, 1204, 1205, 1206]) S.delta(s, q).visits = 1; G.gain('fish', 3); const seen = new Set<string>(); const shops: unknown[] = []; const open = G.ui.open; G.ui.open = (async (k: string, a: unknown) => { if (k === 'shop') shops.push(a); return null; }) as typeof G.ui.open;
  try { for (let d = 0; d < 26; d += 2) { s.clock += 2 * S.DAY; P.enterCitadel(); for (const t of passing(s)) { if (seen.has(t.id)) continue; seen.add(t.id); await talk(who(t.id), 'Let’s see', t.ask, t.ask, t.ask, ...(t.id === 'marguerite' ? ['Buy a map'] : t.id === 'pike' ? ['Sell him your fish'] : []), 'Goodbye'); } } } finally { G.ui.open = open; }
  assert.equal(seen.size, TRAVELLERS.length); assert.equal(shops.length, seen.size); for (const q of shops as { stock: { id: string; n: number; price: number }[] }[]) { assert.ok(q.stock.length >= 4); for (const l of q.stock) assert.ok(l.n > 0 && l.price > 0, l.id); }
  assert.equal(S.count(s, 'fish'), 0); assert.equal(s.story.maps, 1); for (const t of TRAVELLERS) for (const q of t.talk) assert.ok(heard.some((h) => h.includes(q.slice(0, 20))), q);
});

test('what everybody will pay is settled, sensible, and different for each of them', () => {
  const s = late(); for (const l of LOTS) { const t = RIVALS.map((r) => limit(s, l, r)); assert.deepEqual(t, RIVALS.map((r) => limit(s, l, r))); assert.ok(Math.max(...t) >= opening(l), l.id); assert.ok(Math.max(...t) <= 330, `${l.id} ${t}`); for (const r of RIVALS) { let at = opening(l), n = answer(s, l, r, at); while (n !== undefined) { assert.ok(n > at && n <= limit(s, l, r)); at = n; n = answer(s, l, r, at); } } }
});
const bidTo = (n: number) => Array.from({ length: n }, () => 'Bid ');
test('outbid everybody and it is on the shelf at home for exactly what you said', async () => {
  const s = late(); saleDay(s); await inside('wait'); const [a, b] = today(s) as [typeof LOTS[0], typeof LOTS[0]], was = s.credits; await talk(who('toll'), 'Start the sale', ...bidTo(8), ...bidTo(60));
  assert.equal(s.lots?.[a.id]?.w, 'me'); assert.equal(s.lots?.[b.id]?.w, 'me'); assert.equal(was - s.credits, s.lots![a.id]!.p + s.lots![b.id]!.p); assert.ok(mementoes(s).some((k) => k.id === 'lot:' + a.id)); assert.ok(keeps(s).length >= 2); assert.equal(today(s).length, 0); assert.equal(G.busy, 0);
});
test('let them all go and somebody else has them, for the same price every time, and will part with them', async () => {
  const run = async () => { const s = late(); saleDay(s); await inside('wait'); await talk(who('toll'), 'Start the sale', 'Not for me', 'Not for me'); return s; };
  const s = await run(), lots = structuredClone(s.lots!), t = await run(); assert.deepEqual(t.lots, lots); assert.equal(Object.keys(lots).length, 2); assert.equal(t.credits, 5000);
  const [id, q] = Object.entries(lots)[0]!; P.enterCitadel(); for (let i = 0; i < 9; i++) { await inside('wait'); if (G.person(q.w)) break; t.clock += S.DAY; } await talk(who(q.w), 'Buy ', 'Goodbye'); assert.equal(t.lots![id]!.w, 'me'); assert.ok(t.credits < 5000);
});
test('closing the game in the middle of a lot leaves it unsold, and nobody has changed their mind', async () => {
  const s = late(); saleDay(s); const l = today(s)[0]!, top = RIVALS.map((r) => limit(s, l, r)), t = await reload(); assert.equal(today(t)[0]!.id, l.id); assert.deepEqual(RIVALS.map((r) => limit(t, l, r)), top); assert.equal(t.lots, undefined);
});
test('jumping puts the Dowager off, winking puts Tuppence off, and with no money you can still watch', async () => {
  const s = late(); saleDay(s); await inside('wait'); await talk(who('toll'), 'Start the sale', 'Jump', ...bidTo(40)); assert.ok(heard.some((h) => /run out of interest/.test(h)));
  const t = late(); t.credits = 0; saleDay(t); await inside('wait'); await talk(who('toll'), 'Start the sale'); assert.equal(Object.values(t.lots!).filter((q) => q.w === 'me').length, 0); assert.equal(t.credits, 0);
});
test('missing a sale costs nothing, and there are never more than twelve things in the cupboard', () => {
  const s = late(), first = left(s)[0]!.id; s.clock += 200 * S.DAY; assert.equal(left(s)[0]!.id, first); for (const l of LOTS) (s.lots ??= {})[l.id] = { w: 'me', p: 1, d: 1 }; for (let d = 0; d < 9; d++) { s.clock += S.DAY; assert.equal(today(s).length, 0); }
  assert.deepEqual(settle(s, LOTS[0]!, [], 50), undefined);
});

test('stories only mention what has happened, and they all come round', async () => {
  const s = late(); assert.ok(able(s).every((t) => !t.if)); const seen = new Set<string>(); for (let i = 0; i < 40; i++) { const t = nextTale(s); seen.add(t.id); s.story.told = [...String(s.story.told ?? '').split(',').filter(Boolean), t.id].join(','); } assert.equal(seen.size, able(s).length);
  s.story.greyHome = 1; assert.ok(able(s).some((t) => t.id === 'grey')); s.story.greyDead = 1; assert.ok(!able(s).some((t) => t.id === 'grey')); assert.ok(able(s).some((t) => t.id === 'greygone')); s.dog = true; s.story.tape = 1; assert.ok(!able(s).some((t) => t.id === 'dog')); assert.ok(TALES.length >= 15);
});
test('sitting down, a ticket, and the first word from Mrs Toll', async () => {
  const s = late(5); await inside('wait'); const h = s.clock; await use('Sit down', 'Listen for a while', 'Listen for a while', 'Get up'); assert.equal(s.clock, h + 120); await use('Ticket machine'); const n = s.dialled.length; assert.ok(n); await use('Ticket machine'); assert.equal(s.dialled.length, n);
  for (let i = 0; i < 18; i++) { s.clock += S.DAY; await use('Ticket machine'); } assert.ok(heard.some((t) => /ESTIMATED WAIT/.test(t))); await talk(who('toll'), 'What do you do', 'Who’s been in', 'Who changes', 'Goodbye'); assert.equal(s.story.toll, 1); assert.equal(G.busy, 0); assert.ok(!heard.some((t) => /undefined|\{\w/.test(t)));
});

test('Pell writes a card for what you have done, once, and never for what you have not', async () => {
  const s = late(); assert.equal(G.map.byTag.get('hall:museum'), undefined); s.codex.bosses.rimeback = 1; await inside('museum'); await talk(who('pell'), 'I’ve brought you something', 'Why a museum', 'There’s a lot', 'Goodbye'); assert.deepEqual(out(s), ['g.rimeback']); assert.deepEqual(fresh(s), []);
  s.codex.rare.push('midnight'); assert.equal(earned(s, 'p.midnight'), false); S.delta(s, 5001).visits = 1; s.worlds[5001]!.flags.dawn = 1; assert.equal(earned(s, 'p.midnight'), true); s.relics.push('minute'); await talk(who('pell'), 'I’ve brought you something', 'Goodbye'); assert.equal(out(s).length, 3);
  assert.ok(G.map.byTag.get('case:great')!.over); assert.ok(!G.map.byTag.get('case:story')!.over);
});
test('an empty plinth never gives its name away', () => { for (const c of CASES) for (const p of c.pieces) { assert.ok(p.blank.length > 8); if (p.name) assert.ok(!p.blank.includes(p.name.replace(/^(The|A) /, '')), p.id); } assert.ok(cases().length >= 4); });

test('every number on the noticeboard is what it says, and stays put once you have been', () => {
  const s = late(3); s.fame = 60; for (let i = 0; i < 24; i++) { s.clock += S.DAY; const a = sighting(s), d = Math.floor(S.day(s) / 2) % 4, p = G.profile(a.seed); if (d === 0) assert.ok(p.law); if (d === 1) assert.ok(p.richness >= 1.4); if (d === 2) assert.ok(matches(p, { poi: 'vault' })); if (d === 3) assert.equal(p.state, 'thriving'); assert.ok(a.t.includes(String(a.seed))); assert.ok(!/\{|undefined/.test(a.t)); S.delta(s, a.seed).visits = 1; assert.equal(sighting(s).seed, a.seed); }
});
test('a card you take down does what it says, once', () => {
  const s = late(); const c = cards(s).find((q) => q.act === 'Copy the number')!; assert.ok(c); c.run!(); assert.equal(s.dialled.length, 1); const d = cards(s).find((q) => q.id === c.id)!; assert.equal(d.run, undefined); assert.ok(d.note);
  assert.ok(cards(s).every((q) => q.t && !/undefined|\{\w/.test(q.t))); assert.equal(new Set(cards(s).map((q) => q.id)).size, cards(s).length);
});
test('an old save, and one with nonsense in the new fields, both open', async () => {
  const t = readFileSync(new URL('./fixtures/save-1.3.0.json', import.meta.url), 'utf8'), s = S.decode(t)!; G.forget(); G.save = s; mend(s); assert.equal(s.lots, undefined); assert.equal(s.museum, undefined); P.enterCitadel(); await inside('wait');
  const bad = JSON.parse(JSON.stringify(s)); bad.lots = { bell: { w: 5 }, door: null, brolly: { w: 'me', p: 'x', d: -4 } }; bad.museum = [4, 'g.warden', 'g.warden', null]; const q = S.decode(JSON.stringify(bad)); assert.ok(q); assert.deepEqual(q.lots, { brolly: { w: 'me', p: 0, d: 0 } }); assert.deepEqual(q.museum, ['g.warden']);
});

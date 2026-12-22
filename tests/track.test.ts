// Keeping track: which job you are following, which way it is, and what you have called the places it takes you.
import test from 'node:test';
import assert from 'node:assert/strict';
import { G, P, S, finish, reload, start, storyTick, tick } from './help/play.ts';
import { annotate, atlas, entry, favour, rename, search } from '../src/game/atlas.ts';
import { edges, point } from '../src/game/edges.ts';
import { enlist, settle } from '../src/game/crew.ts';
import { makeFoe } from '../src/game/foes.ts';
import { accept, bounties, complete, offer, questId, setReady, takeBounty } from '../src/game/quests.ts';
import { objective, plot } from '../src/game/story.ts';
import { follow, following, marked, tasks, whereabouts } from '../src/game/track.ts';
import { BIOME_INFO, LAWS, profile } from '../src/world/profile.ts';

const open = (seed: number): S.Save => { for (const f of G.hooks.end) f(); G.set.hints = true; const s = start(seed); s.act = 1; Object.assign(s.story, { gun: 1, wire: 1, dead: 1, intro: 1 }); return s; };
/** A world where somebody has this kind of work going, and the work itself. */
const work = (kind: S.Quest['kind'], from = 1): { seed: number; q: S.Quest; s: S.Save } => { for (let seed = from; seed < 900; seed++) { const p = profile(seed); if (p.authored || p.people < 2 || p.hush) continue; const s = open(seed), a = G.people.find((x) => x.quest?.kind === kind); if (!a) continue; const o = offer(a); if (!o) continue; accept(o.q); return { seed, q: s.quests[0]!, s }; } throw new Error(kind); };
const who = (id: string) => G.actors.find((a) => a.person?.id === id && (a.from?.seed ?? G.seed) === G.seed)!;
const at = () => { G.time += 2; const o = objective()!; return o; };
const near = (o: { x?: number; y?: number }, q: { x: number; y: number }, d = 1) => o.x !== undefined && Math.hypot(o.x - q.x, o.y! - q.y) <= d;

test('the story is what you follow until you say otherwise, and again afterwards', async () => {
  const { q, s } = work('hunt'); const main = plot()!.text; assert.equal(at().text, main); assert.equal(at().mine, undefined); follow(q.id); assert.equal(s.track, q.id); assert.equal(following()!.id, q.id); assert.match(at().text, /^Hunt .* · 0\/\d/); assert.equal(at().mine, true); assert.equal(plot()!.text, main, 'the journal still knows the story');
  await reload(); assert.equal(G.save.track, q.id, 'over a reload'); follow(q.id); assert.equal(G.save.track, undefined, 'pressing it again lets go'); follow(q.id); const k = G.save.quests[0]!; complete(k); tick(); assert.equal(G.save.track, undefined, 'finished'); assert.equal(at().text, plot()!.text);
  follow('nobody:p9'); assert.equal(G.save.track, undefined); follow(null); assert.equal(G.save.track, undefined);
  for (const bad of [5, {}, '', 'x'.repeat(200), null]) { const t = JSON.parse(S.encode(G.save)) as Record<string, unknown>; void t; const z = structuredClone(G.save) as unknown as Record<string, unknown>; z.track = bad; const m = S.decode(S.encode(z as unknown as S.Save))!; assert.equal(m.track, undefined, JSON.stringify(bad)); }
});
test('every kind of job points somewhere worth walking to', () => {
  { const { q } = work('hunt'); follow(q.id); G.actors = G.actors.filter((a) => a.def?.id !== q.enemy); const o = at(), g = G.map.groups.filter((x) => x.enemy === q.enemy); assert.ok(g.some((x) => near(o, x)), 'the nearest pack'); const f = makeFoe(q.enemy!, G.player.x + 70, G.player.y); G.actors.push(f); assert.ok(near(at(), f), 'one you can see comes first'); f.x += 40; assert.ok(near(at(), f)); for (const x of g) G.d!.cleared[x.i] = -1; f.gone = true; assert.equal(at().x, undefined, 'none left'); }
  { const { q } = work('fetch'); follow(q.id); const o = at(), n = G.map.props.filter((p) => p.kind === 'node' && p.res === q.item && !p.gone); if (n.length) assert.ok(n.some((p) => near(o, p))); else assert.equal(o.x, undefined); G.award(q.item!, q.need); q.have = q.need; setReady(q); const r = at(); assert.equal(r.text, `Report to ${q.whoName}`); assert.ok(near(r, who(q.who))); assert.equal(r.person, true); }
  { const { q } = work('deliver'); follow(q.id); assert.ok(near(at(), who(q.to!))); const a = who(q.to!); a.hidden = true; a.mode = 'inside'; const b = G.map.buildings[a.person!.home]!; assert.ok(near(at(), { x: b.doorX, y: b.doorY }), 'their front door, if they have gone in'); }
  { const { q } = work('find'); follow(q.id); const p = G.map.byTag.get('find:' + q.who); assert.ok(p); assert.ok(near(at(), p!)); }
  { const { q } = work('clear'); follow(q.id); const poi = G.map.pois.find((x) => x.tag === q.poi)!; assert.ok(Math.hypot(at().x! - poi.x, at().y! - poi.y) < 330); }
  { const { q } = work('thief'); follow(q.id); const o = at(); assert.ok(q.suspects!.some((id) => near(o, who(id)))); q.clues = 9; assert.ok(near(at(), who(q.who)), 'once you know, tell them'); }
});
test('and when it is somewhere else, it says so', async () => {
  const { q, s, seed } = work('courier'); follow(q.id); assert.match(at().text, new RegExp(` · dial ${q.toSeed}$`)); assert.equal(at().seed, q.toSeed, 'the dial can offer it'); assert.equal(at().x, undefined);
  P.enterRoom(G.map.buildings[0]!); assert.ok(near(at(), G.map.byTag.get('exit')!), 'the way out first'); P.enterGarage(); assert.ok(near(at(), G.map.byTag.get('ring')!)); P.enterWorld(q.toSeed!); const o = at(); if (G.people.length) { assert.ok(G.people.some((p) => near(o, who(p.id) ?? { x: -9, y: -9 }))); assert.equal(o.text, q.goal); }
  setReady(q); assert.match(at().text, new RegExp(`^Report to .* · dial ${seed}$`)); P.enterWorld(seed); const p = G.people.find((x) => x.id === q.who)!, c = enlist(s, { seed, id: p.id }, p); assert.equal(whereabouts(s, { seed, id: p.id }), seed, 'beside you'); s.active = null; assert.equal(whereabouts(s, { seed, id: p.id }), -1, 'in the garage'); assert.equal(settle(s, c), true); assert.equal(whereabouts(s, { seed, id: p.id }), -2); P.enterGarage(); assert.match(at().text, /the Citadel$/); assert.ok(near(at(), G.map.byTag.get('ring')!)); P.enterCitadel(); assert.ok(near(at(), G.actors.find((a) => a.from?.seed === seed && a.from.id === p.id)!));
});
test('bounties and favours can be followed too', () => {
  const s = open(P.GARAGE); P.enterGarage(); const b = bounties()[0]!; assert.equal(takeBounty(b), true); follow(b.id); assert.match(at().text, new RegExp(`dial ${b.toSeed}$`)); P.enterWorld(b.toSeed!); assert.ok(at().x !== undefined); const q = s.quests.find((x) => x.id === b.id)!; setReady(q); assert.match(at().text, /Collect at the bounty board · the Citadel/); P.enterCitadel(); assert.ok(near(at(), G.map.byTag.get('bounty')!)); assert.equal(tasks()[0]!.id, b.id, 'ready ones first');
  s.crew.push({ seed: 42, id: 'p0', name: 'Ada', sprite: 'guard', portrait: 'guard', danger: 3, species: 'human', traits: ['warm', 'loyal'], job: 'guard', mood: 50, pitch: 1, favour: 77 }); const f = tasks().find((t) => t.id === 'f:42:p0')!; assert.match(f.goal, /^Go with Ada to /); follow(f.id); assert.match(at().text, /dial 77$/); P.enterWorld(77); assert.match(at().text, /^Ada is at the garage/); s.active = '42:p0'; assert.match(at().text, /Go together|Go with Ada/); s.crew.length = 0; tick(); assert.equal(s.track, undefined, 'they went home');
});
test('the mark is there when you are walking and gone when you are fighting', () => {
  const { q } = work('deliver'); tick(); const story = plot(); if (story?.x === undefined) assert.equal(marked(), undefined); follow(q.id); G.time += 2; tick(); assert.ok(marked()); assert.equal(marked()!.far, true, 'with a distance on it'); G.set.hints = false; tick(); assert.ok(marked(), 'you asked for this one'); follow(null); tick(); assert.equal(marked(), undefined, 'and not for that one'); G.set.hints = true; follow(q.id); G.time += 2;
  for (let i = 0; i < 9; i++) point('x' + i, i, i, 5, 9); tick(); for (let i = 0; i < 3; i++) point('y' + i, i, i, 5, 9); assert.ok(marked(), 'crowded out'); assert.ok(edges.length <= 6); G.combatT = 3; const f = makeFoe('raider', G.player.x + 40, G.player.y); f.aggro = true; G.actors.push(f); tick(); if (G.inCombat()) assert.equal(marked(), undefined); f.gone = true; G.actors = G.actors.filter((a) => a !== f); G.combatT = 0; tick(); assert.ok(marked()); G.busy = 1; tick(); assert.equal(marked(), undefined); G.busy = 0; void storyTick; void finish; void questId;
});
test('your name for a place is yours alone', async () => {
  let s = open(42); const real = profile(42).name; rename(s, 42, '   Pie    place  '); assert.equal(entry(s, 42).name, 'Pie place'); assert.equal(entry(s, 42).real, real); assert.equal(G.profile(42).name, real, 'nobody else uses it'); assert.equal(G.prof!.name, real);
  annotate(s, 42, 'Ask\nabout the bell'); assert.equal(favour(s, 42), true); s = await reload(); const e = entry(s, 42); assert.deepEqual([e.name, e.note, e.fav, e.own], ['Pie place', 'Ask about the bell', true, true]); rename(s, 42, 'x'.repeat(90)); assert.equal(entry(s, 42).name.length, S.NAME_MAX); annotate(s, 42, 'y'.repeat(900)); assert.equal(entry(s, 42).note.length, S.NOTE_MAX);
  rename(s, 42, real); assert.equal(entry(s, 42).own, false); assert.equal(s.worlds[42]!.name, undefined); rename(s, 42, 'Again'); rename(s, 42, ''); assert.equal(entry(s, 42).name, real); assert.equal(favour(s, 42), false); annotate(s, 42, ''); assert.equal(s.worlds[42]!.note, undefined); assert.ok(s.worlds[42]!.visits > 0);
});
test('a note on somewhere you have never been is only a note', async () => {
  let s = open(42); annotate(s, 5151, 'Try this one'); s = await reload(); const e = atlas(s).find((q) => q.seed === 5151)!; assert.equal(e.note, 'Try this one'); assert.equal(e.been, false); P.enterWorld(5151); assert.equal(s.worlds[5151]!.visits, 1, 'still the first time'); annotate(s, 6161, 'x'); annotate(s, 6161, ''); assert.equal(s.worlds[6161], undefined, 'nothing left behind'); favour(s, 6161); favour(s, 6161); assert.equal(s.worlds[6161], undefined);
});
test('you can find a world by anything you know about it', () => {
  const s = open(42); const l = [42, 43, 45, 98124, 27, 38]; for (const n of l) { P.enterWorld(n); s.clock += 300; } rename(s, 45, 'Café Dust'); annotate(s, 38, 'Good soup'); favour(s, 27); s.marks[4417] = 'Hollin Reach · Somebody mentioned a bell'; const all = atlas(s), ids = (q: string) => search(all, q).map((e) => e.seed);
  assert.equal(all[0]!.seed, 27, 'favourites first'); assert.deepEqual(all.filter((e) => e.been).slice(1, 3).map((e) => e.seed), [38, 98124], 'then the latest'); assert.deepEqual(ids(''), all.map((e) => e.seed)); assert.ok(ids('981').includes(98124)); assert.deepEqual(ids('98124'), [98124]); assert.deepEqual(ids('cafe'), [45]); assert.deepEqual(ids(profile(45).name.toLowerCase()), [45], 'by the name on the signpost'); assert.deepEqual(ids('soup'), [38]); assert.deepEqual(ids('mentioned'), [4417]); assert.deepEqual(ids('favourite'), [27]); assert.deepEqual(ids('zzzz'), []);
  const p = profile(98124); assert.ok(ids(BIOME_INFO[p.biome].label).includes(98124)); assert.ok(ids(LAWS[p.law!].label).includes(98124)); assert.deepEqual(ids(`${LAWS[p.law!].label} ${BIOME_INFO[p.biome].label} 98`), [98124], 'all of the words'); assert.equal(entry(s, 4417).terrain, '', 'you have not been, and the scanner cannot say'); s.up.scan1 = true; if (S.scanLevel(s) >= 1) assert.ok(entry(s, 4417).terrain);
  for (let i = 0; i < 1500; i++) s.dialled.push(200 + i); const t = performance.now(); assert.ok(search(atlas(s), 'frozen').length >= 1); assert.ok(performance.now() - t < 1500, 'and quickly');
});

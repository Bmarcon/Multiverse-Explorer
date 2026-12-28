// Endless Road: coming round again without seeing the join, what’s different and when, who’s on it, and how you get off.
import test from 'node:test';
import assert from 'node:assert/strict';
import { G, P, S, clicks, heard, reload, start, talk, toasts } from './help/play.ts';
import { frame, settle, use } from './help/walk.ts';
import { Rng } from '../src/engine/rng.ts';
import { makeFoe } from '../src/game/foes.ts';
import { makeCompanion, updateFolk } from '../src/game/folk.ts';
import { endless, roadway } from '../src/game/rare/endless.ts';
import { offer } from '../src/game/wedge.ts';
import { earned } from '../src/story/square/museum.ts';
import { FlowField, TILE } from '../src/world/map.ts';
import { findRare, profile, rareOf } from '../src/world/profile.ts';
import { along, copies, FOOT, MIDDLE, ROUND, SPARE, street, TOP } from '../src/world/road.ts';
import { wedgeOf } from '../src/world/wedges.ts';

const of = (n = 0) => findRare(new Rng(311 + n), 'endless', (p) => p.danger <= 5);
/** Walks along the road, the way anybody would, and stops if it’s told to. */
const march = (far: number, dir = 1, each?: () => boolean | void): void => { for (let d = 0; d < far; d += 4) { G.player.x += 4 * dir; G.cam.x = G.player.x; updateFolk(1 / 30); frame(1 / 30); if (each?.()) return; } };
/** Walks until something’s changed, and goes and has a look at it. */
const LABEL: Record<string, string> = { door: 'A blue door', chair: 'A chair', prints: 'Footprints', lamp: 'A street lamp', scarf: 'A scarf', letter: 'A pillar box', flowers: 'Flowers', crow: 'A scarecrow' };
async function spot(dir = 1): Promise<string> { march(ROUND * 3, dir, () => roadway().shown); const q = roadway(); assert.ok(q.shown, 'nothing changed'); const id = q.now!, was = G.d!.flags.n ?? 0; await use(LABEL[id]!); assert.equal(G.d!.flags.n, Number(was) + 1); return id; }
const who = (id: string) => G.actors.find((a) => a.person?.id === id && !a.gone);
const meet = (id: string): void => { march(ROUND * 3, 1, () => !!who(id)); assert.ok(who(id), `${id} never came`); };

test('it’s rare, somebody lives at the end of it, and it hasn’t moved anybody else', () => {
  const n: Record<string, number> = {}; for (let i = 1000; i < 61000; i++) { const r = rareOf(i); if (r) n[r] = (n[r] ?? 0) + 1; } assert.ok(n.endless! > 28 && n.endless! < 85, `${n.endless}`); assert.ok(n.endless! < n.sleeping! * 0.75);
  for (let i = 0; i < 8; i++) { const p = profile(of(i)); assert.ok(p.people >= 4 && !p.law); }
});
test('it’s the same street all the way along, and you can’t see where it’s joined', () => {
  const m = street(profile(of())); assert.equal(ROUND % 512, 0); assert.equal(m.loop, ROUND); assert.equal(m.pw, ROUND + SPARE * 2);
  for (let y = 0; y <= m.h; y++) for (let x = 0; x + ROUND / TILE <= m.w; x++) assert.equal(m.c(x, y), m.c(x + ROUND / TILE, y));
  for (const p of m.props) if (p.sprite && p.x < ROUND - 100 && p.x > 0) assert.ok(m.props.some((q) => q.sprite === p.sprite && q.y === p.y && Math.abs(q.x - p.x - ROUND) < 1), `${p.sprite} at ${p.x}`);
  for (const id of [0, 1]) { start(of(id)); const g = G.map; for (let x = SPARE; x < SPARE + ROUND; x += 16) { assert.ok(!g.blocked(x, MIDDLE, 9), `something in the road at ${x}`); assert.ok(g.blocked(x, TOP - 10, 6) && g.blocked(x, FOOT + 14, 6), 'a way off the side'); for (const y of [480, 520, 600, 640]) if (x - ROUND > 40) assert.equal(g.solidAt(x - ROUND, y), g.solidAt(x, y)); else if (x + ROUND < g.pw - 40) assert.equal(g.solidAt(x + ROUND, y), g.solidAt(x, y)); }
    const f = new FlowField(g); f.compute(g.spawn.x, g.spawn.y, 60000); for (const p of g.props) if (p.label && p.x > SPARE && p.x < SPARE + ROUND) assert.ok([[0, 14], [0, 30], [26, 14], [-26, 14]].some(([x, y]) => f.reach(p.x + x!, p.y + y!) !== 65535), `nobody could get to ${p.label}`); }
});
test('walk off one end and you’re at the other, either way, and so is whoever’s with you', () => {
  start(of()); G.actors.push(makeCompanion({ seed: 1, id: 'x', name: 'Ada', sprite: 'man', portrait: '', danger: 3, species: 'human', traits: [], job: 'guard', mood: 70, pitch: 1, hue: 0 } as never, G.player.x - 20, G.player.y)); const p = G.player, c = G.actors[G.actors.length - 1]!; G.drop('scrap', 1, p.x + 60, p.y);
  for (const dir of [1, -1]) {
    let went = 0, was = p.x, cam = 0; march(ROUND * 1.4, dir, () => { const j = p.x - was; if (Math.abs(j) > 200) { went++; assert.equal(Math.abs(Math.round(j - 4 * dir)), ROUND); assert.ok(Math.abs(G.cam.x - p.x) < 60, 'the picture jumped'); } was = p.x; cam = Math.max(cam, Math.abs(c.x - p.x)); assert.ok(p.x >= SPARE && p.x < SPARE + ROUND); for (const a of G.actors) assert.ok(Math.abs(a.x - p.x) <= ROUND / 2 + 5); });
    assert.ok(went >= 1); assert.ok(cam < 420, `left behind: ${cam}`);
  }
  assert.ok(Math.abs(c.y - p.y) < 200); assert.equal(G.map.loop, ROUND);
});
test('nothing changes till you’ve been all the way round, and never while you’re looking', () => {
  for (const id of [0, 4]) {
    start(of(id)); let was = false, turns = 0, walked = 0; const v = G.view.w / 2;
    march(ROUND * 5, 1, () => { walked += 4; const q = roadway(); if (q.shown !== was) { was = q.shown; turns++; if (turns === 1) assert.ok(walked > ROUND * 0.95, `${walked}`); assert.ok(Math.abs(q.at(q.now!).x - G.cam.x) > v, 'you’d have seen it go'); } });
    assert.ok(turns >= 3, `it doesn’t come round again: ${turns}`); assert.ok(roadway().misses >= 1); assert.equal(G.d!.flags.n, undefined);
  }
});
test('if you walk straight past it, somebody says something', () => {
  start(of()); G.actors.push(makeCompanion({ seed: 1, id: 'x', name: 'Ada', sprite: 'man', portrait: '', danger: 3, species: 'human', traits: [], job: 'guard', mood: 70, pitch: 1, hue: 0 } as never, G.player.x - 20, G.player.y)); const c = G.actors[G.actors.length - 1]!; const said = new Set<string>(); march(ROUND * 5, 1, () => { if (c.bubble) said.add(c.bubble.text); }); assert.ok(said.has('Haven’t we been past that café?')); assert.ok(said.has('Was that open before?'), [...said].join('|'));
});
test('looking at the wrong thing costs you nothing, and gets you nothing', async () => {
  start(of()); march(ROUND * 3, 1, () => roadway().shown); assert.equal(roadway().now, 'door'); for (const l of ['A street lamp', 'A pillar box', 'A bench', 'The chairs', 'A signpost', 'A phone box', 'A cottage', 'A board', 'A table', 'A scarecrow']) { heard.length = 0; await use(l); assert.ok(heard.length, l); } assert.equal(G.d!.flags.n, undefined); assert.ok(roadway().shown);
});
for (const [k, how, line] of [[1, 'Go and sit down', 'Once more'], [2, 'You wait here', 'when you see them coming'], [3, 'third chair', 'saw there was somebody']] as const) test(`the two of them, and way ${k} of getting them to stop`, async () => {
  const n = of(k), s = start(n); s.up.wedge = true; assert.notEqual(offer(n)!.w!.does.join(), 'loop'); assert.deepEqual([await spot(), await spot(), await spot()], ['door', 'chair', 'prints']); const m = roadway(); assert.equal(m.now, 'lamp'); assert.ok(!G.map.props.some((q) => q.label === 'Footprints' && !q.gone), 'she’ll be standing there');
  meet('er_arthur'); assert.ok(!who('er_queenie')); march(200); assert.equal(roadway().shown, false, 'he comes first'); await talk(who('er_arthur')!); assert.ok(G.d!.flags.arthur); assert.ok(heard.some((t) => t.includes('Ten to four.'))); march(ROUND * 0.5, -1); assert.ok(!who('er_arthur'), 'he’s only popped round the corner');
  assert.deepEqual([await spot(-1), await spot(), await spot()], ['lamp', 'scarf', 'letter']); meet('er_queenie'); await talk(who('er_queenie')!, 'think about it'); assert.ok(G.d!.flags.queenie && !G.d!.flags.met); assert.equal(Math.floor(G.hour), 15); heard.length = 0;
  await talk(who('er_queenie')!, how); await settle(); assert.equal(G.d!.flags.met, k); assert.ok(G.d!.flags.won); assert.equal(G.busy, 0); assert.equal(Math.floor(G.hour), 16); assert.ok(heard.some((t) => t.includes(line)), line); assert.ok(who('er_arthur') && who('er_queenie')); assert.ok(earned(s, 'p.endless')); assert.equal(offer(n)!.w!.does.join(), 'loop');
  heard.length = 0; await use('A signpost'); assert.ok(heard[0]!.includes(profile(n, s.zero).name)); await talk(who('er_arthur')!); assert.ok(!endless.over());
  // And then the road’s got an end.
  march(ROUND * 1.2, 1, () => G.busy > 0); await settle(); assert.ok(!G.map.loop, 'still on the road'); assert.equal(G.busy, 0); assert.ok(endless.over()); assert.equal(G.prof!.name, profile(n, s.zero).name); assert.ok(G.people.length >= 4); assert.equal(G.d!.visits, 1); assert.ok(who('er_arthur') && who('er_queenie')); await talk(who('er_queenie')!);
  await reload(); assert.ok(!G.map.loop); P.enterGarage(); P.enterWorld(n); assert.ok(!G.map.loop && who('er_arthur'));
});
test('anywhere else there’s nobody on it but you', async () => {
  for (const how of ['You go', 'room on the road']) {
    const n = of(6), s = start(n); assert.ok(P); s.story['rare:endless'] = of(1); P.enterGarage(); delete s.worlds[n]; P.enterWorld(n); assert.equal(roadway().list.length, 5); assert.equal(new Set(roadway().list).size, 5); for (let i = 0; i < 5; i++) await spot(i % 2 ? 1 : -1);
    meet('er_you'); assert.ok(!who('er_arthur')); await talk(who('er_you')!, 'Not yet'); assert.ok(!G.d!.flags.met); await talk(who('er_you')!, how); await settle(); assert.ok(G.d!.flags.won && G.d!.flags.met); assert.ok(!who('er_you')); assert.equal(G.busy, 0);
    march(ROUND * 1.2, -1, () => G.busy > 0); await settle(); assert.ok(!G.map.loop); assert.ok(!who('er_arthur')); assert.ok(G.people.length >= 4);
  }
});
test('you can put it down anywhere and pick it up again, and it leaves the town at the end of it alone', async () => {
  const n = of(2), s = start(n); await spot(); await spot(); march(300); await reload(); assert.equal(G.map.loop, ROUND); assert.ok(!G.map.blocked(G.player.x, G.player.y, 8)); assert.equal(G.d!.flags.n, 2); assert.equal(roadway().now, 'prints'); assert.ok(G.map.props.some((p) => p.sprite === 'pr_road_4' && !p.gone), 'the door’s shut again'); assert.ok(!G.map.props.some((p) => p.sprite === 'pr_road_3' && !p.gone));
  assert.ok(!/[1-9a-f]/.test(G.d!.seen)); assert.deepEqual(Object.keys(G.d!.gone), []); assert.deepEqual(G.d!.found, []); assert.equal(G.people.length, 0); assert.ok(P.roster(n).length >= 4, 'there’s still a town');
  // Things that used to be missing from the town are nothing to do with the road.
  G.d!.gone[3] = -1; G.d!.gone[40] = -1; await reload(); assert.ok(!G.map.props[3]!.gone && !G.map.props[40]!.gone); void s;
});
test('“Call it in” always works, and you’re back on the road if you come back', async () => {
  start(of()); await spot(); P.enterGarage(); assert.equal(G.kind, 'garage'); P.enterWorld(of()); assert.equal(G.map.loop, ROUND); assert.equal(G.d!.flags.n, 1); assert.ok(!G.d!.flags.norecall);
});
test('nothing that sets out a town sets one out on the road', () => {
  for (const i of [0, 1, 2, 3]) { start(of(i)); assert.equal(G.people.length, 0); assert.ok(!G.actors.some((a) => a.team === 'foe' || a.team === 'folk')); assert.ok(!G.map.props.some((p) => p.tag?.startsWith('way'))); assert.equal(G.map.groups.length, 0); march(400); assert.ok(!G.actors.some((a) => a.team === 'foe')); }
});
test('it’s always ten to four, whatever the clock in your pocket says', () => { const s = start(of()); for (const c of [0, 400, 900, 1300]) { s.clock = 5 * S.DAY + c; assert.equal(Math.floor(G.hour * 6) * 10, 950); } });
test('a door left ajar on the road comes round with everything else', () => {
  const n = of(3), s = start(n); let o = 1200; for (; ; o++) { const p = G.profile(o); if (!p.rare && !p.secret && !p.authored && wedgeOf(p).does.join() === 'gentle') break; } s.up.wedge = true; S.delta(s, o).visits = 1; S.give(s, 'rift', 9); const p = G.player; Object.assign(p, { x: SPARE + ROUND - 60, y: MIDDLE }); frame();
  return import('../src/game/wedge.ts').then(({ leaveAjar }) => { assert.ok(leaveAjar(o)); for (let i = 0; i < 40; i++) frame(); const w = G.ajar[0]!, d = w.x - p.x, c = w.cells[0]!, cd = c.x - p.x; assert.ok(w.k >= 1); let hop = false; march(200, 1, () => { if (p.x < SPARE + 200) hop = true; return hop; }); assert.ok(hop); assert.ok(Math.abs(w.x - p.x) < 460 && Math.abs(w.x - p.x - d) < 200); assert.equal(Math.round((c.x - p.x) - (w.x - p.x)), Math.round(cd - d)); for (const q of w.cells) assert.equal(q.i % (G.map.w * 2), Math.floor(q.x / 16)); });
});
void along; void copies; void toasts; void clicks; void makeFoe;

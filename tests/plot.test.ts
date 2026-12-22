// The main story in the wrong order: early visits, lost witnesses, broken promises and a boss who dies once.
import test from 'node:test';
import assert from 'node:assert/strict';
import { G, P, S, STORY, clicks, finish, heard, menu, reload, stand, start, storyTick, talk, tick } from './help/play.ts';
import { hurt, kill } from '../src/game/combat.ts';
import { assault, checkYield, provoke } from '../src/game/folk.ts';
import { makeFoe } from '../src/game/foes.ts';
import { objective } from '../src/game/story.ts';
import { propHooks, useProp } from '../src/game/interact.ts';
import type { Prop } from '../src/world/map.ts';

const goal = () => objective()?.text ?? '', use = (tag: string) => { const p = G.map.byTag.get(tag) ?? G.map.props.find((q) => q.tag === tag && !q.gone); if (!p) throw new Error('no ' + tag); return finish(useProp(p as Prop)); };
void propHooks;
test('B1 · Juno cannot be lost before her tapes have been played', async () => {
  for (const wyrm of [undefined, 1]) {
    const s = start(2600); s.act = 4; s.story.quietDone = 1; if (wyrm) s.story.wyrm = wyrm;
    const juno = G.person('juno')!, index = G.person('index')!; juno.x = index.x + 40; juno.y = index.y;
    assault(index); provoke(juno); assert.equal(juno.team, 'folk', 'drawn in when Index is attacked');
    assault(juno); assert.equal(juno.team, 'folk'); checkYield(juno); assert.ok(!juno.mem!.dead);
    clicks.length = 0; await talk(juno); assert.ok(!menu.some((t) => /Threaten|fate/.test(t)), menu.join());
  }
  const s = start(2600); s.act = 4; Object.assign(s.story, { quietDone: 1, route: 1, juno: 1 }); const juno = G.person('juno')!; provoke(juno); assert.equal(juno.team, 'foe', 'after that it is up to you');
});
test('B1 · a save that already lost her finishes at her desk, once', async () => {
  const s = start(2600); s.act = 4; s.story.quietDone = 1; S.mem(S.delta(s, 2600), 'juno').dead = true; P.enterWorld(2600);
  assert.ok(!G.person('juno')); assert.match(goal(), /Recover the lens/); s.story.wyrm = 1; assert.match(goal(), /Fit the lens/);
  P.enterRoom(G.map.buildings[0]!); await use('junoNotes'); assert.equal(s.story.route, 1); assert.equal(S.count(s, 'null'), 1); assert.equal(s.digits[4], S.zeroDigit(s, 4));
  await use('junoNotes'); assert.equal(S.count(s, 'null'), 1, 'one shard'); P.leaveRoom(); P.enterWorld(2600); assert.ok(!G.person('juno'), 'she stays dead');
});
test('B2 · the Archive waits for the clinic, whatever you bring', async () => {
  for (const [act, flags] of [[1, {}], [2, { boiler: 1 }], [2, { boiler: 1, nine: 1, digit2: 1, digit3: 1, digit4: 1 }], [3, { blood: 1, call: 1 }]] as const) {
    const s = start(2600); s.act = act; Object.assign(s.story, flags, { wyrm: 1 }); await talk(G.person('juno')!); await talk(G.person('juno')!);
    assert.deepEqual([s.act, s.story.route, s.story.design, s.digits[4], s.story.wyrm], [act, undefined, undefined, null, 1]); assert.ok(P.story.block(s.zero));
  }
  const s = start(2600); s.act = 4; Object.assign(s.story, { quietDone: 1, wyrm: 1 }); s.fame = 9999; await talk(G.person('juno')!); assert.equal(s.story.route, 1);
});
test('B2 · a save that skipped ahead keeps its place and learns what it was told', async () => {
  const s = start(2600); s.act = 4; Object.assign(s.story, { route: 1, design: 1 }); s.up.null = true; S.learnDigit(s, 0); s.digits[4] = S.zeroDigit(s, 4);
  const t = await reload(); assert.deepEqual(t.digits, String(t.zero).split('').map(Number)); assert.deepEqual([t.act, t.up.null, P.story.block(t.zero)], [4, true, undefined]);
});
test('B3 · the blood match needs Nine, the sample and all three stops, in any order', async () => {
  const three = ['digit2', 'digit3', 'digit4'], orders = three.flatMap((a) => three.filter((b) => b !== a).map((b) => [a, b, three.find((c) => c !== a && c !== b)!]));
  assert.equal(orders.length, 6);
  for (const order of orders) for (const skip of ['nine', 'vial', 'digit4']) {
    const s = start(P.CITADEL); const ixi = () => G.person('ixi')!;
    if (skip !== 'nine') s.story.nine = 1; if (skip !== 'vial') S.give(s, 'vial', 1);
    for (const k of order) { if (k !== skip) s.story[k] = 1; await finish(STORY.ixi!.before!(ixi())); await finish(STORY.ixi!.before!(ixi())); assert.equal(s.act, 2, `${order} without ${skip}`); }
    if (skip === 'vial') S.give(s, 'vial', 1); else s.story[skip] = 1;
    await finish(STORY.ixi!.before!(ixi())); assert.deepEqual([s.act, s.story.blood], [3, 1], `${order} then ${skip}`);
    await finish(STORY.ixi!.before!(ixi())); assert.equal(s.act, 3);
  }
});
test('B4 · the promise in the corner and the choice at the end count the living', async () => {
  const s = start(42); s.act = 4; Object.assign(s.story, { quietDone: 1, route: 1, six: 1 }); s.up.null = true;
  const hold = (seed: number, id: string, on = true) => { const m = S.mem(S.delta(s, seed), id); m.anchor = on; m.card = JSON.stringify({ n: id }); return m; };
  for (const n of [3, 47, 112, 2600, 1060]) hold(s ? n : 0, 'a' + n); hold(3, 'b3'); assert.match(goal(), /5\/6/);
  const last = hold(808, 'z'); assert.match(goal(), /Six worlds/); last.dead = true; assert.match(goal(), /5\/6/); hold(3, 'a3').dead = true; assert.match(goal(), /5\/6/, 'b3 still holds Hollowmere'); hold(9001, 'q'); assert.match(goal(), /Six worlds/);
  S.mem(S.delta(s, 77), 'friend').rel = 90; assert.equal(S.pledgedWorlds(s), 6, 'liking you is not a promise');
  for (const [lose, want] of [[false, true], [true, false]] as const) {
    if (lose) S.mem(S.delta(s, 9001), 'q').dead = true;
    s.act = 5; delete s.story.ending; G.busy = 0; P.enterWorld(s.zero); G.actors = [G.player]; const f = makeFoe('quiet', G.player.x + 60, G.player.y, { tag: 'final' }); G.actors.push(f); f.hp = f.maxHp * 0.05;
    const seen: string[][] = [], was = G.ui.choose; G.ui.choose = async (o) => { seen.push(o.map((x) => x.t)); return o.length - 1; }; storyTick(0.016); for (let i = 0; i < 300 && !seen.length; i++) { await new Promise((r) => setImmediate(r)); for (const w of G.waits.splice(0)) w.ok(); } G.ui.choose = was;
    assert.equal(seen[0]!.some((t) => t.startsWith('All six')), want, JSON.stringify(seen[0]));
    for (let i = 0; i < 300; i++) { await new Promise((r) => setImmediate(r)); for (const w of G.waits.splice(0)) w.ok(); }
  }
});
const MOTHER = /Choirmother’s dead/, deaths = (s: S.Save) => s.journal.filter((j) => MOTHER.test(j.text)).length;
test('B5 · the thing in the Moss Choir den is not the Choirmother', () => {
  const s = start(112), den = G.map.groups.find((g) => g.tag === 'apex')!; assert.notEqual(den.enemy, 'choirmother');
  const f = makeFoe('choirmother', G.player.x + 90, G.player.y, { group: den.i, tag: 'apex' }); G.actors.push(f); const rel = S.mem(G.d!, 'oom').rel; kill(f, G.player);
  assert.equal(deaths(s), 0); assert.equal(s.story.mother, undefined); assert.equal(S.mem(G.d!, 'oom').rel, rel); assert.equal(G.d!.cleared[den.i], -1);
});
test('B5 · she wakes once, can be left and come back to, and dies once', async () => {
  for (const [pick, wakes] of [['Leave it', false], ['Smash it', true], ['Turn it round', false]] as const) {
    let s = start(112); Object.assign(s.story, { oom: 1, thessaly: 1 }); S.give(s, 'rift', 1); S.give(s, 'copper', 3);
    P.enterRoom(G.map.buildings.find((b) => b.role === 'temple')!); clicks.push(pick); await use('device'); P.leaveRoom();
    const up = () => G.actors.filter((a) => a.def?.id === 'choirmother' && !a.dead); storyTick(1); assert.equal(up().length, wakes ? 1 : 0, pick); if (!wakes) continue;
    P.enterWorld(42); P.enterWorld(112); storyTick(6); assert.equal(up().length, 1, 'still there'); s = await reload(); storyTick(1); storyTick(6); assert.equal(up().length, 1, 'after loading');
    kill(up()[0]!, G.player); G.actors = G.actors.filter((a) => !a.dead); storyTick(9); assert.equal(up().length, 0); assert.equal(deaths(s), 1); s = await reload(); storyTick(9); assert.equal(up().length, 0); assert.equal(deaths(s), 1);
  }
});
test('B5 · a save where she was killed in her den does not wake her again', async () => {
  const s = start(112); Object.assign(s.story, { oom: 1, thessaly: 1, mother: 0 }); P.enterRoom(G.map.buildings.find((b) => b.role === 'temple')!); clicks.push('Smash it'); await use('device'); P.leaveRoom(); storyTick(9);
  assert.ok(!G.actors.some((a) => a.def?.id === 'choirmother')); assert.ok(heard.some((t) => t.includes('wait for the ground to answer')));
});
void hurt; void tick; void stand;
test('the argument over the fuel waits until you have finished talking, and for you to come back', () => {
  const s = start(3); Object.assign(s.story, { pip: 1, pipHow: 'bread', ilse: 1, boiler: 1 }); P.enterWorld(3);
  storyTick(0.5); G.busy++; storyTick(2); storyTick(2); assert.ok(!s.story.argued, 'you were in the middle of a sentence'); G.busy--;
  storyTick(0.5); assert.ok(!s.story.argued, 'and then it takes a breath'); P.enterWorld(7); storyTick(2); assert.ok(!s.story.argued, 'nobody argues while you are out');
  P.enterWorld(3); storyTick(0.5); assert.ok(!s.story.argued); storyTick(0.5); assert.equal(s.story.argued, 1);
});

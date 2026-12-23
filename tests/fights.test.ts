// Fights end once, doors only open where they may, and a relic keeps its word.
import test from 'node:test';
import assert from 'node:assert/strict';
import { G, P, S, reload, start, storyTick } from './help/play.ts';
import { hurt, kill, tryUse, itemReady, setPlayerDeath, statuses, blast } from '../src/game/combat.ts';
import { enlist, sendHome } from '../src/game/crew.ts';
import { activeCompanion, updateFolk, makeDog } from '../src/game/folk.ts';
import { makeFoe } from '../src/game/foes.ts';
import { profile } from '../src/world/profile.ts';

const recover = (a: { downT: number }) => { let t = 0; while (a.downT > 0 && t < 40) { G.combatT = 5; updateFolk(0.1); t += 0.1; } return t; };
test('G1 · a companion goes down, and gets up again', () => {
  const s = start(3), p = G.people.find((q) => q.id === 'runa')!; enlist(s, { seed: 3, id: 'runa' }, p); P.enterWorld(42); const a = activeCompanion()!; a.x = G.player.x; a.y = G.player.y;
  hurt(a, 9999); assert.ok(a.downT > 0); assert.equal(a.dead, false); assert.equal(S.mem(S.delta(s, 3), 'runa').dead, undefined); hurt(a, 9999); const slow = recover(a); assert.ok(slow > 13 && slow < 15, String(slow)); assert.ok(a.hp > 1);
  s.relics.push('knot'); s.worn = ['knot']; hurt(a, 9999); const fast = recover(a); assert.ok(fast > 6 && fast < 8, String(fast)); hurt(a, 9999); G.combatT = 0; a.downT = 8; updateFolk(0.1); assert.equal(a.downT, 0, 'up once the fight is over');
  const d = makeDog('crumb', G.player.x, G.player.y); G.actors.push(d); hurt(d, 9999); assert.ok(d.downT > 0); void sendHome;
});
test('G1 · a neighbour still gives up instead', () => { start(42); const a = G.actors.find((q) => q.person?.id === 'p0')!; a.team = 'foe'; hurt(a, 9999); assert.deepEqual([a.hp, a.dead], [1, false]); });
test('G2 · the fights that end in words stop once, and pay for nothing', () => {
  for (const [tag, stop, def] of [['final', 0.07, 'quiet'], ['greyboss', 0.4, 'grey'], ['greylast', 0.22, 'grey']] as const) {
    const s = start(42), f = makeFoe(def, G.player.x + 40, G.player.y, { tag, danger: 6 }); f.stop = stop; let deaths = 0; const seen = () => { deaths++; }; G.hooks.kill.push(seen); const fame = s.fame, bag = G.pickups.length;
    for (let i = 0; i < 6; i++) hurt(f, 99999, { from: G.player }); blast(f.x, f.y, 90, 9999); kill(f, G.player); f.st.burn = 9; for (let i = 0; i < 50; i++) statuses(f, 0.1); G.hooks.kill.splice(G.hooks.kill.indexOf(seen), 1);
    assert.deepEqual([deaths, s.kills, s.fame, G.pickups.length, f.dead, f.gone], [0, 0, fame, bag, false, false], tag); assert.ok(f.hp > 0 && f.hp < f.maxHp * stop, tag);
  }
});
test('G2 · anything else dies once, however many blows land together', () => { const s = start(42), f = makeFoe('raider', G.player.x + 40, G.player.y); kill(f, G.player); kill(f, G.player); hurt(f, 999, { from: G.player }); assert.equal(s.kills, 1); });
test('G3 · a door that is opening closes when it may no longer be there', () => {
  const ways: [string, () => void][] = [['a scene', () => { G.busy = 1; }], ['a locked place', () => { G.d!.flags.norecall = 1; }], ['a fall', () => { G.dead = true; }], ['another room', () => { P.enterRoom(G.map.buildings[0]!); }]];
  for (const [why, f] of ways) { start(42); P.startRecall(); assert.equal(G.recallT, 0); P.updateRecall(1); f(); const busy = G.busy; P.updateRecall(9); assert.equal(G.recallT, -1, why); assert.equal(G.busy, busy, why); assert.equal(G.ringOpen, false, why); G.busy = 0; G.dead = false; P.updateRecall(9); assert.equal(G.ringOpen, false, why + ', later'); }
  start(42); P.startRecall(); P.updateRecall(1); G.player.hp = 100; hurt(G.player, 5); assert.equal(G.recallT, -1); G.save.up.recall2 = true; P.startRecall(); G.player.hurtT = 0; hurt(G.player, 5); assert.equal(G.recallT, 0); P.updateRecall(9); assert.equal(G.ringOpen, false, 'open, and waiting for you'); G.player.x = G.door!.x; G.player.y = G.door!.y; P.updateRecall(0.1); assert.equal(G.ringOpen, true); assert.equal(G.busy, 1); G.busy = 0; G.ringOpen = false; G.waits = [];
});
test('G4 · one thing at a time in a fight, from the bag or not', () => {
  const s = start(42); S.give(s, 'medgel', 5); G.cds.item = 0; G.player.hp = 1; G.combatT = 5; assert.equal(tryUse('medgel'), true); assert.equal(itemReady(), false); G.player.hp = 1; assert.equal(tryUse('medgel'), false); assert.equal(S.count(s, 'medgel'), 4);
  G.combatT = 0; assert.equal(tryUse('medgel'), true, 'no hurry outside a fight'); G.cds.item = 0; G.combatT = 5; G.player.hp = G.player.maxHp; assert.equal(tryUse('medgel'), false); assert.deepEqual([S.count(s, 'medgel'), G.cds.item], [3, 0], 'a failed use costs nothing');
});
test('H1 · the two old numbers have neighbours, and the maps they always had', () => {
  for (const [n, k] of [[1337, 3], [12345, 9]] as const) { const p = profile(n), s = start(n); assert.equal(p.hush, false); assert.equal(G.people.length, k); assert.equal(G.actors.filter((a) => a.person).length, k); assert.ok(G.map.groups.every((g) => !/shade|hush/.test(g.enemy))); void s; }
  for (let n = 0; n < 4000; n++) { const p = profile(n * 251), few = p.state === 'lonely'; if (few) assert.equal(p.people, 0, String(p.seed)); else assert.ok(p.people > 0 && !p.hush, String(p.seed)); }
});
test('H2 · Second Heart is once an arrival, and closing the game is not leaving', async () => {
  let s = start(42), died = 0; setPlayerDeath(() => { died++; }); s.relics.push('second'); s.worn = ['second']; const fall = () => { G.player.hurtT = 0; G.player.hp = 1; hurt(G.player, 999); };
  fall(); assert.equal(died, 0); fall(); assert.equal(died, 1); s = await reload(); fall(); assert.equal(died, 2, 'still spent'); P.enterRoom(G.map.buildings[0]!); P.leaveRoom(); fall(); assert.equal(died, 3); P.enterWorld(7); fall(); assert.equal(died, 3, 'a new arrival'); P.enterWorld(42); fall(); assert.equal(died, 3, 'coming back is an arrival too'); assert.equal(s.worlds[42]!.visits, 2);
});
void storyTick;

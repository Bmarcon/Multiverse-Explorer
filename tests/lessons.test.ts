// The buttons are explained the first time each is wanted, one at a time, and never again.
import test from 'node:test';
import assert from 'node:assert/strict';
import { G, P, S, reload, start } from './help/play.ts';
import { playerState, resetCombat } from '../src/game/combat.ts';
import { makeFoe } from '../src/game/foes.ts';
import { LESSONS, lesson, resetLessons, teach } from '../src/game/lessons.ts';
import type { Actor } from '../src/game/actor.ts';

const D = 1 / 30, run = (secs: number, each?: () => void): void => { for (let t = 0; t < secs; t += D) { each?.(); teach(D); } };
function field(kills = 0): Actor { const s = start(42); s.story = {}; s.kills = kills; S.addWeapon(s, 'wrench'); s.hands = ['wrench', null, null]; s.hand = 0; s.quick = null; s.energy = 100; G.set.hints = true; G.busy = 0; G.actors = [G.player]; G.combatT = 0; G.cds.special = G.cds.item = 0; resetCombat(); resetLessons(); G.player.act = 'idle'; G.player.moving = false; G.player.hp = G.player.maxHp; const f = makeFoe('wolf', G.player.x + 60, G.player.y); f.aggro = true; f.cd = 99; return f; }
const does = (act: Actor['act']): void => { G.player.start(act, 0.3); teach(D); G.player.act = 'idle'; };

test('nothing is said until there is something to use it on', () => {
  const f = field(); f.aggro = false; run(6); assert.equal(lesson(), null);
  f.aggro = true; G.combatT = 5; run(0.2); assert.equal(lesson()!.id, 'light'); assert.equal(lesson()!.btn, 'light');
});
test('it goes when it is done, and does not come back', () => {
  field(); G.combatT = 5; run(3); assert.equal(lesson()!.id, 'light'); does('light'); assert.equal(lesson()!.ok, true); run(1.2); assert.equal(lesson(), null); run(10); assert.equal(lesson(), null, 'nothing is coming at you yet');
  reload(); assert.ok(G.save.story.h_l_light, 'and it is remembered');
});
test('the first blow that is coming at you comes slowly', () => {
  const f = field(); G.combatT = 5; run(3); does('light'); run(4); G.slow = 0; f.start('wind', 0.6); teach(D); assert.equal(lesson()!.id, 'dodge'); assert.ok(G.slow > 1); does('dodge'); assert.equal(lesson()!.ok, true);
  run(5); G.slow = 0; f.act = 'idle'; f.start('wind', 0.6); run(1); assert.notEqual(lesson()?.id, 'dodge'); assert.equal(G.slow, 0, 'only the once');
});
test('one at a time, in an order that makes sense', () => {
  const f = field(4), seen: string[] = []; G.combatT = 5;
  for (let i = 0; i < 9000 && seen.length < 5; i++) { if (i % 90 === 0) { f.act = 'idle'; f.start('wind', 0.6); } teach(D); const l = lesson(); if (l && !l.ok && seen[seen.length - 1] !== l.id) { assert.ok(!seen.includes(l.id), l.id + ' twice'); seen.push(l.id); if (l.id === 'shield') { playerState.shield = true; teach(D); playerState.shield = false; } else if (l.id === 'special') { G.cds.special = 1; teach(D); G.cds.special = 0; } else does(l.id as Actor['act']); } }
  assert.deepEqual(seen, ['light', 'dodge', 'heavy', 'shield', 'special']);
});
test('it says what to drink when you are hurt, whatever else is going on', () => {
  field(); const s = G.save; S.give(s, 'medgel', 2); s.quick = 'medgel'; G.combatT = 5; G.player.hp = 20; run(3); assert.equal(lesson()!.id, 'item'); assert.match(lesson()!.text, /medgel/);
});
test('anything you find out for yourself is never explained', () => {
  field(); does('light'); G.combatT = 5; run(12); assert.notEqual(lesson()?.id, 'light');
});
test('it gives up in the end, and hints can be turned off', () => {
  field(); G.combatT = 5; run(26); assert.equal(lesson(), null); run(12); assert.equal(lesson(), null);
  field(); G.set.hints = false; G.combatT = 5; run(12); assert.equal(lesson(), null); G.set.hints = true;
});
test('nobody who has played for a while is told how to hit things', () => {
  field(40); G.combatT = 5; G.player.moving = true; run(3); assert.ok(!['light', 'dodge', 'item', 'swap', 'run', 'map', 'menu'].includes(lesson()?.id ?? '')); G.player.moving = false;
});
test('they are all short enough to read in a fight', () => { field(); G.save.quick = 'medgel'; G.save.hands = ['wrench', 'baton', null]; for (const l of LESSONS) { const t = l.text(); assert.ok(t.length < 90 && !t.endsWith('.'), t); } void P; });

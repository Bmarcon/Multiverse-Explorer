// What the buttons do in a fight: a press made a moment early still counts, a roll goes the way it was pushed, and nobody starts a conversation in the middle of one.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { G, P, S, start } from './help/play.ts';
import { input, type Btn } from '../src/engine/input.ts';
import { playerState, resetCombat, updatePlayer } from '../src/game/combat.ts';
import { enlist } from '../src/game/crew.ts';
import { activeCompanion } from '../src/game/folk.ts';
import { makeFoe } from '../src/game/foes.ts';
import { findTarget } from '../src/game/interact.ts';

const D = 1 / 60, step = (n = 1): void => { for (let i = 0; i < n; i++) { input.poll(); updatePlayer(D, () => false); } };
const push = (x: number, y: number): void => { input.move.x = x; input.move.y = y; };
/** The stick is read by poll(), which nobody is holding here, so it is set again after each one. */
const stepWith = (n: number, x: number, y: number): void => { for (let i = 0; i < n; i++) { input.poll(); push(x, y); updatePlayer(D, () => false); } push(0, 0); };
function ready(weapon = 'hammer'): void { const s = start(42); G.actors = [G.player]; resetCombat(); S.addWeapon(s, weapon); s.hands = [weapon, null, null] as typeof s.hands; s.hand = 0; s.energy = 100; G.player.act = 'idle'; G.busy = 0; step(2); }
const swing = (b: Btn, n = 3): void => { input.tap(b); step(n); };

test('a swing pressed in the middle of the last one follows it', () => {
  ready(); swing('light'); assert.equal(G.player.act, 'light'); while (G.player.actDur - G.player.actT > 0.1) step(); const from = G.player.actT; input.tap('light'); step(2); assert.ok(G.player.actT > from, 'not cut short');
  let again = 0; for (let i = 0; i < 12; i++) { step(); if (G.player.act === 'light' && G.player.actT < 0.05) again++; } assert.ok(again > 0, 'the second one came');
});
test('an old press is forgotten', async () => {
  ready(); swing('light'); input.tap('light'); step(); await new Promise((ok) => setTimeout(ok, 280)); while (G.player.act === 'light') step(); step(4); assert.equal(G.player.act, 'idle');
});
test('medicine asked for in the middle of a swing is still taken', () => {
  ready(); S.give(G.save, 'medgel', 2); G.save.quick = 'medgel'; G.player.hp = 5; swing('light'); while (G.player.actDur - G.player.actT > 0.08) step(); input.tap('item'); step(10); assert.equal(S.count(G.save, 'medgel'), 1); assert.ok(G.player.hp > 40);
});
test('rolling out of a swing goes the way the stick is pushed', () => {
  for (const b of ['light', 'heavy'] as const) {
    ready(); const p = G.player, f = makeFoe('raider', p.x + 40, p.y); f.cd = 99; p.fx = 1; p.fy = 0; if (b === 'light') swing('light', 6); else { input.tap('heavy'); step(3); while (!p.hitDone) step(); step(2); }
    assert.equal(p.act, b); p.fx = 1; p.fy = 0; const e = G.save.energy = 100; input.tap('dodge'); stepWith(1, -1, 0); assert.equal(p.act, 'dodge', b); assert.ok(p.fx < -0.9, `${b}: ${p.fx}`); assert.ok(G.save.energy < e);
  }
  // The middle of a big one is the price of a big one.
  ready(); input.tap('heavy'); step(4); assert.equal(G.player.act, 'heavy'); assert.equal(G.player.hitDone, false); input.tap('dodge'); step(); assert.equal(G.player.act, 'heavy'); assert.equal(playerState.shield, false);
});
test('nobody you brought with you offers a chat until the fight is over', () => {
  const s = start(3), who = G.people.find((q) => q.id === 'runa')!; enlist(s, { seed: 3, id: 'runa' }, who); P.enterWorld(42); const a = activeCompanion()!; G.map.props = []; G.actors = [G.player, a]; a.x = G.player.x + 14; a.y = G.player.y; G.busy = 0; G.player.moving = false;
  G.combatT = 0; findTarget(); assert.equal(G.target?.actor, a); G.combatT = 5; findTarget(); assert.notEqual(G.target?.actor, a);
});
test('on a long walk you end up running, and nowhere else', () => {
  const run = (why: string, want: boolean, f = (): void => {}, n = 70, x = 1): void => { ready('wrench'); G.set.run = true; G.map.props = []; G.map.rebuildSolid(); G.combatT = 0; f(); stepWith(n, x, 0); assert.equal(playerState.sprint, want, why); };
  run('out in the open', true); run('a few steps', false, () => {}, 30); run('a gentle push', false, () => {}, 70, 0.6); run('with something after you', false, () => { G.combatT = 9; }); run('switched off', false, () => { G.set.run = false; });
  run('indoors', false, () => { P.enterGarage(); G.busy = 0; }); run('among people asleep', false, () => { G.prof = { ...G.prof!, rare: 'sleeping' }; });
  // The button still does it, there and then, and it still stops when you do.
  ready('wrench'); G.set.run = false; input.hold('dodge', true); stepWith(40, 1, 0); assert.ok(playerState.sprint); input.hold('dodge', false); stepWith(2, 1, 0); assert.ok(!playerState.sprint);
  run('again', true); stepWith(1, 0, 0); assert.ok(!playerState.sprint); stepWith(20, 1, 0); assert.ok(!playerState.sprint, 'it starts from a walk every time'); G.set.run = true;
});
test('nobody’s arm turns into a plank', () => {
  const { s, f } = JSON.parse(readFileSync('web/assets/atlas.json', 'utf8')) as { s: Record<string, number[]>; f: Record<string, number> };
  for (const h of ['hero', 'herof']) for (const d of ['s', 'e', 'n']) {
    assert.equal(f[`atk_${h}_${d}`], 5, 'back, going, there, past it, up again');
    for (let i = 0; i < 5; i++) { const [, , , w, tall, ax] = s[`atk_${h}_${d}#${i}`]!; assert.ok(w! <= 36 && tall! <= 52, `${h} ${d} ${i}: ${w} by ${tall}`); assert.ok(ax! > 4 && ax! < w! - 4, `${h} ${d} ${i}: stands at ${ax} of ${w}`); }
  }
});
test('a burst stops if you change to something that has no shots', () => {
  ready('nailer'); S.addWeapon(G.save, 'wrench'); G.save.hands = ['nailer', 'wrench', null] as typeof G.save.hands; input.tap('heavy'); step(3); for (let i = 0; i < 40 && !playerState.burst; i++) step(); assert.ok(playerState.burst > 0, 'it fires in a burst');
  G.save.hand = 1; assert.doesNotThrow(() => step(10)); assert.equal(playerState.burst, 0);
});

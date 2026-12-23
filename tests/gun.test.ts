// The doorway, the step, the catch and the fold. Nothing here may put you in a wall, or lose anybody.
import test from 'node:test';
import assert from 'node:assert/strict';
import { G, P, S, reload, start } from './help/play.ts';
import { input } from '../src/engine/input.ts';
import { blast, hurt, playerState, shoot, updatePlayer, updateShots } from '../src/game/combat.ts';
import { groupCleared, makeFoe, updateFoes } from '../src/game/foes.ts';
import { DOOR, FOLD, fold, landing, step, stepLength, unfold } from '../src/game/gun.ts';
import { recordClear } from '../src/game/foes.ts';

const all = (s: S.Save, ...ids: string[]) => { for (const id of ids) s.up[id] = true; s.energy = 100; };
const alone = () => { G.map.groups.length = 0; for (const a of G.actors) if (a !== G.player) a.gone = true; G.actors = G.actors.filter((a) => !a.gone); };
const settle = () => { G.busy = 0; G.ringOpen = false; G.waits = []; };

test('the doorway opens in front of you, and nothing happens until you walk in', () => {
  for (const seed of [42, 3, 47, 1017, 1060, 112, 5000, 777]) {
    start(seed); const p = G.player;
    for (let i = 0; i < 8; i++) {
      p.fx = Math.cos(i * 0.8); p.fy = Math.sin(i * 0.8); P.startRecall(1000 + i); const q = G.door!; assert.ok(q, `${seed} ${i}`);
      const d = Math.hypot(q.x - p.x, q.y - p.y); assert.ok(d >= 20 && d < 120, `${seed}: ${d}`); assert.ok(!G.map.blocked(q.x, q.y, 7), 'somewhere you can stand');
      P.updateRecall(9); P.updateRecall(0.1); P.updateRecall(0.1); assert.equal(G.busy, 0, 'standing still goes nowhere'); assert.ok(G.door!.open); P.closeDoor(); assert.equal(G.door, null);
    }
  }
});
test('walk in and you go, walk off and it closes', () => {
  start(42); P.startRecall(1017); P.updateRecall(9); const q = G.door!, p = G.player; q.clear = true; p.x = q.x; p.y = q.y; P.updateRecall(0.1); assert.equal(G.busy, 1); assert.equal(G.door, null); settle();
  start(42); P.startRecall(1017); P.updateRecall(9); G.player.x += DOOR.far + 40; P.updateRecall(0.1); assert.equal(G.door, null); assert.equal(G.busy, 0);
  start(42); P.startRecall(1017); P.updateRecall(9); P.updateRecall(DOOR.life + 1); assert.equal(G.door, null); assert.equal(G.busy, 0);
  start(42); P.startRecall(1017); G.player.x += 220; P.updateRecall(0.1); assert.equal(G.recallT, -1, 'nobody is holding it'); assert.equal(G.door, null);
});
test('a door that opened round your feet waits for you to mean it', () => {
  start(42); P.startRecall(1017); G.player.x = G.door!.x; G.player.y = G.door!.y; P.updateRecall(9); P.updateRecall(0.1); P.updateRecall(0.1); assert.equal(G.busy, 0);
  G.player.x += 40; P.updateRecall(0.1); G.player.x -= 40; P.updateRecall(0.1); assert.equal(G.busy, 1); settle();
});
test('an open door waits through a conversation, and not through anything worse', () => {
  start(42); P.startRecall(1017); P.updateRecall(9); G.busy = 1; P.updateRecall(30); assert.ok(G.door); G.busy = 0; G.d!.flags.norecall = 1; P.updateRecall(0.1); assert.equal(G.door, null);
  start(42); P.startRecall(1017); P.updateRecall(9); if (G.map.buildings[0]) { P.enterRoom(G.map.buildings[0]); assert.equal(G.door, null); P.leaveRoom(); assert.equal(G.door, null); }
});

test('a step never ends in a wall, in water you could not have reached, or off the map', () => {
  let went = 0;
  for (const seed of [3, 42, 47, 112, 808, 1017, 1060, 1008, 1111, 2600, 5000, 7777, 31415]) {
    const s = start(seed); all(s, 'blink', 'blink2'); G.map.groups.length = 0; const p = G.player, home = { x: p.x, y: p.y };
    for (let i = 0; i < 160; i++) {
      s.energy = 100; const a = i * 2.39996, x0 = p.x, y0 = p.y; if (!step(Math.cos(a), Math.sin(a))) continue; went++;
      assert.ok(!G.map.blocked(p.x, p.y, 7), `${seed} step ${i} is in something`); assert.ok(p.x > 0 && p.y > 0 && p.x < G.map.pw && p.y < G.map.ph);
      assert.ok(Math.hypot(p.x - x0, p.y - y0) <= stepLength() + 1); G.flow.compute(x0, y0, 200); assert.notEqual(G.flow.reach(p.x, p.y), 65535, `${seed} step ${i} got somewhere you cannot walk back from`);
    }
    void home;
    for (const b of G.map.buildings.slice(0, 2)) { P.enterRoom(b); for (let i = 0; i < 40; i++) { s.energy = 100; step(Math.cos(i * 2.4), Math.sin(i * 2.4)); assert.ok(!G.map.blocked(G.player.x, G.player.y, 7), `room in ${seed}`); assert.ok(G.player.x > 0 && G.player.x < G.map.pw && G.player.y > 0 && G.player.y < G.map.ph); } P.leaveRoom(); }
  }
  assert.ok(went > 900, String(went));
});
test('it costs energy, needs building, and goes through whoever is in the way', () => {
  const s = start(42); alone(); const p = G.player; s.energy = 100; input.tap('rift'); input.poll(); const x = p.x; updatePlayer(0.016, () => false); assert.equal(p.x, x, 'not built yet');
  all(s, 'blink'); const d = [0, 1, 2, 3, 4, 5].map((k) => [Math.cos(k), Math.sin(k)] as const).find(([a, b]) => { const l = landing(a, b); return l && Math.hypot(l.x - p.x, l.y - p.y) > 90; })!; p.fx = d[0]; p.fy = d[1]; const y = p.y, f = makeFoe('golem', p.x + d[0] * 40, p.y + d[1] * 40);
  input.poll(); input.tap('rift'); input.poll(); updatePlayer(0.016, () => false); assert.ok(Math.hypot(p.x - x, p.y - y) > 80, 'at once, when there is nothing to hold it for'); assert.ok(s.energy < 80 && s.energy > 70, String(s.energy)); hurt(p, 50); assert.equal(p.hp, p.maxHp, 'nothing can touch you on the way'); void f;
  s.energy = 3; const at = [p.x, p.y]; assert.equal(step(d[0], d[1]), false); assert.deepEqual([p.x, p.y], at); assert.equal(s.energy, 3);
});
test('tap to step and hold to fold, and a hit lets go of it', () => {
  const s = start(42); alone(); all(s, 'blink', 'trap'); const p = G.player, x = p.x, y = p.y, way = [0, 1, 2, 3, 4, 5].find((k) => landing(Math.cos(k), Math.sin(k)))!; p.fx = Math.cos(way); p.fy = Math.sin(way); const press = (on: boolean) => { input.hold('rift', on); input.poll(); updatePlayer(0.05, () => false); };
  input.poll(); input.poll(); press(true); assert.deepEqual([p.x, p.y], [x, y]); press(false); assert.ok(p.x !== x || p.y !== y, 'let go early'); s.energy = 100;
  for (let i = 0; i < 9; i++) press(true); assert.equal(G.shots.length, 1); assert.ok(G.cds.rift > 5); press(false); assert.equal(G.shots.length, 1);
  G.cds.rift = 0; s.energy = 100; G.shots = []; G.buffs.dash = 0; press(true); assert.ok(playerState.rift > 0); p.hurtT = 0; hurt(p, 1); assert.equal(playerState.rift, 0); press(true); press(false); assert.equal(G.shots.length, 0);
  p.hp = p.maxHp; s.up.recall2 = true; p.hurtT = 0; G.buffs.dash = 0; press(true); hurt(p, 1); assert.ok(playerState.rift > 0, 'Steady Recall steadies this as well'); press(false); input.poll();
});

const shotAt = (o = {}) => shoot({ x: G.player.x + 40, y: G.player.y - 6, ang: Math.PI, speed: 180, life: 2, dmg: 20, team: 'foe', sprite: 9, ...o });
test('stepping through a shot sends it back, and only if you built the lens and left it late', () => {
  const s = start(42), p = G.player; const clear = () => { alone(); G.shots = []; G.buffs.dash = 0; s.energy = 100; const q = G.map.nearestFree(G.map.centre.x, G.map.centre.y, 9); p.x = q.x; p.y = q.y; for (const k of [...G.map.props]) if (Math.hypot(k.x - p.x, k.y - p.y) < 260) G.map.removeProp(k); G.map.rebuildSolid?.(); };
  clear(); all(s, 'blink'); let q = shotAt(); step(1, 0); assert.equal(q.team, 'foe', 'no lens');
  all(s, 'catch'); clear(); q = shotAt(); const f = makeFoe('gunner', p.x + 190, p.y), hp = f.hp; if (!step(1, 0)) assert.fail('nowhere to step'); assert.equal(q.team, 'player'); assert.ok(q.vx > 0); assert.ok(q.dmg > 40);
  for (let i = 0; i < 60 && f.hp === hp; i++) updateShots(0.03); assert.ok(f.hp < hp || f.dead, 'at the one who fired it');
  clear(); q = shotAt({ x: p.x + 150 }); step(1, 0); assert.equal(q.team, 'foe', 'too early'); clear(); q = shotAt({ x: p.x - 60 }); step(1, 0); assert.equal(q.team, 'foe', 'behind you');
  clear(); q = shotAt({ proof: true, r: 13 }); playerState.shield = true; playerState.shieldT = 0; q.x = p.x; q.y = p.y - 6; const was = p.hp; p.hurtT = 0; updateShots(0.001); assert.ok(p.hp < was, 'a block cannot stop this one'); playerState.shield = false;
  clear(); q = shotAt({ proof: true, r: 13 }); step(1, 0); assert.equal(q.team, 'player', 'and a step can');
});

const go = (secs: number) => { for (let i = 0; i < secs * 20; i++) updateFoes(0.05); };
test('folded: gone for a while, still here, and cannot be touched', () => {
  const s = start(42); alone(); all(s, 'trap'); const p = G.player, f = makeFoe('raider', p.x + 60, p.y, { group: 3 }); f.aggro = true; fold(f); const hp = f.hp;
  assert.ok(f.away > 0 && f.hidden); assert.ok(!groupCleared(3), 'still counted'); hurt(f, 9999, { from: p }); blast(f.x, f.y, 200, 999, { from: p }); assert.equal(f.hp, hp); assert.ok(!f.dead); assert.equal(G.actors.filter((a) => a === f).length, 1);
  fold(f); assert.ok(f.away <= FOLD); G.combatT = 0; go(1); assert.ok(G.combatT > 0, 'the fight is not over'); go(FOLD); assert.equal(f.away <= 0, true); assert.ok(!f.hidden); assert.equal(f.act, 'stun'); assert.ok(f.expose > 0); assert.ok(!G.map.blocked(f.x, f.y, 6)); hurt(f, 9999, { from: p }); assert.ok(f.dead); recordClear(f);
});
test('big ones, people and unfinished stories only stagger', () => {
  const s = start(42); alone(); all(s, 'trap');
  const b = makeFoe('rimeback', G.player.x + 80, G.player.y); b.start('wind', 1); b.strike = () => assert.fail('it was called off'); fold(b); assert.equal(b.away, 0); assert.equal(b.act, 'stun'); go(0.4);
  const h = makeFoe('hunter', G.player.x + 80, G.player.y); h.stop = 0.4; fold(h); assert.equal(h.away, 0); h.held = true; const act = h.act; fold(h); assert.equal(h.away, 0); assert.equal(h.act, act);
});
test('going indoors, leaving or quitting with somebody folded loses nobody', async () => {
  const s = start(42); all(s, 'trap'); const f = makeFoe('raider', G.player.x + 60, G.player.y); fold(f); const b = G.map.buildings[0]!; P.enterRoom(b); go(1); P.leaveRoom(); assert.equal(G.actors.filter((a) => a === f).length, 1); go(FOLD + 1); assert.ok(!f.hidden);
  fold(f); f.away = 3; const kills = s.kills; P.enterWorld(1017); assert.ok(!G.actors.includes(f)); assert.equal(s.kills, kills); const t = await reload(); assert.equal(t.kills, kills); assert.ok(!G.actors.some((a) => a.away > 0)); unfold(f);
});

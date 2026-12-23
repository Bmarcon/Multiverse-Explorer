// Every attack says so first, in a shape and not only in a colour.
import test from 'node:test';
import assert from 'node:assert/strict';
import { G, P, start } from './help/play.ts';
import { ENEMIES, material } from '../src/content/enemies.ts';
import { clearTimers, hurt, updatePlayer, updateShots } from '../src/game/combat.ts';
import { DECK, M, attack, makeFoe, updateFoes } from '../src/game/foes.ts';
import type { Actor } from '../src/game/actor.ts';

const DT = 1 / 60;
/** Runs one attack against somebody who stands there. Gives back how long the warning was before anything could hurt. */
function warned(id: string, go: (a: Actor, d: number) => void, away: number): number | null {
  clearTimers(); G.actors = [G.player]; G.shots = []; G.zones = []; G.waves = []; G.teles = []; const p = G.player; p.hp = p.maxHp = 1e6; p.hurtT = 0; p.st = {}; const a = makeFoe(id, p.x + away, p.y); a.aggro = true; a.fx = -1; a.cd = 99; a.queue = [];
  go(a, away - a.r); let marks = 0;
  for (let t = 0; t < 4; t += DT) {
    const shown = a.act === 'wind' || G.teles.some((q) => q.foe), hp = p.hp, had = G.shots.length + G.zones.length + G.waves.length;
    a.cd = Math.max(a.cd, a.queue.length ? 0 : 99); updateFoes(DT); updateShots(DT); updatePlayer(DT, () => false);
    if (p.hp < hp - 0.5 || G.shots.length + G.zones.length + G.waves.length > had) return marks;
    marks += shown ? DT : 0;
  }
  return null;
}
test('every ordinary enemy winds up before it can hurt', () => {
  start(1017); G.map.groups.length = 0;
  for (const d of Object.values(ENEMIES).filter((e) => !e.boss)) for (const far of d.ai === 'melee' || d.ai === 'flyer' ? [d.range - 4] : [d.range * 0.6, 40]) { const w = warned(d.id, (a, q) => attack(a, G.player, q), far); assert.ok(w === null || w >= 0.25, `${d.id} at ${far}: ${w}`); }
});
test('so does every move a guardian has', () => {
  start(1017); G.map.groups.length = 0; const used = new Set<string>(); let landed = 0;
  for (const [id, k] of Object.entries(DECK)) for (const m of new Set([...k.near, ...k.far, ...k.rage])) for (const rage of [false, true]) { used.add(m); const w = warned(id, (a, q) => { a.enraged = rage; M[m]!(a, G.player, q); }, 90); if (w !== null) landed++; assert.ok(w === null || w >= 0.25, `${id} ${m} ${rage}: ${w}`); }
  assert.ok(landed > 120, String(landed)); for (const m of Object.keys(M)) assert.ok(used.has(m), `${m} is in nobody’s deck`);
});
test('and everybody on the board by name', async () => {
  const { WANTED } = await import('../src/story/hunts/foes.ts'), { OWN } = await import('../src/game/foes.ts'); start(1017); G.map.groups.length = 0; const used = new Set<string>();
  for (const e of Object.values(WANTED)) { ENEMIES[e.id] = e; try { for (const m of new Set([...e.deck!.near, ...e.deck!.far, ...e.deck!.rage])) for (const rage of [false, true]) { used.add(m); const w = warned(e.id, (a, q) => { a.enraged = rage; (M[m] ?? OWN[m]!)(a, G.player, q); }, 90); assert.ok(w === null || w >= 0.25, `${e.id} ${m} ${w}`); } } finally { delete ENEMIES[e.id]; } }
  for (const m of Object.keys(OWN)) assert.ok(used.has(m), m);
});
test('a line is drawn to whoever is being aimed at', () => { start(1017); const a = makeFoe('gunner', G.player.x + 90, G.player.y); attack(a, G.player, 90); assert.equal(a.aims, G.player); assert.equal(a.act, 'wind'); });
test('everything is made of something, and gives way when it is hit', () => {
  const n = { flesh: 0, armour: 0, machine: 0, quiet: 0 }; for (const e of Object.values(ENEMIES)) n[material(e)]++; assert.ok(Object.values(n).every((k) => k >= 5), JSON.stringify(n));
  start(42); const a = makeFoe('golem', G.player.x + 30, G.player.y); hurt(a, 5, { from: G.player, kx: 100, ky: 0 }); assert.ok(a.hitT > 0); assert.equal(a.hx, 1); void P;
});

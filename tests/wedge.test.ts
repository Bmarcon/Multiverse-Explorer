// The Door Wedge: a circle of the ground goes by another world’s rules for a while, and then it doesn’t. Nobody’s ever left standing in the water, and nothing stays changed.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { G, P, S, clicks, finish, heard, reload, start, talk, tick, toasts } from './help/play.ts';
import { input } from '../src/engine/input.ts';
import { hurt, shoot, updatePlayer, updateShots } from '../src/game/combat.ts';
import { makeFoe, updateFoes } from '../src/game/foes.ts';
import { makeCompanion, makeDog, updateFolk } from '../src/game/folk.ts';
import { FIRM, grip } from '../src/game/footing.ts';
import { useProp } from '../src/game/interact.ts';
import { landing } from '../src/game/gun.ts';
import { book, deskTopics } from '../src/game/surveys.ts';
import { LAST, SCRIPT } from '../src/content/surveys.ts';
import { UPGRADE } from '../src/content/weapons.ts';
import { GOES, OPENS, WARNS, ajarAt, ashore, costOf, glowOf, keep, leaveAjar, leftOf, linked, offer, ready, within } from '../src/game/wedge.ts';
import { sealsOf } from '../src/world/sealed.ts';
import { wedgeOf } from '../src/world/wedges.ts';
import type { Actor } from '../src/game/actor.ts';

const plain = (n: number) => { const p = G.profile(n); return !p.rare && !p.secret && !p.authored ? p : null; };
const some = (from: number, f: (p: NonNullable<ReturnType<typeof plain>>) => boolean): number => { for (let n = from; ; n++) { const p = plain(n); if (p && f(p)) return n; } };
start(42);
const only = (p: ReturnType<typeof G.profile>) => !p.second && !p.law, frozen = (p: ReturnType<typeof G.profile>) => [p.biome, p.second].some((b) => b === 'frost' || b === 'glass');
const COLD = some(1000, (p) => p.biome === 'frost' && only(p) && p.danger <= 2), BITTER = some(1000, (p) => p.biome === 'frost' && only(p) && p.danger >= 9), GLASS = some(1000, (p) => p.biome === 'glass' && only(p) && p.danger >= 4 && p.danger <= 6), DRY = some(1000, (p) => p.biome === 'meadow' && only(p) && p.weather === 'clear');
const LAKE = some(2000, (p) => p.biome === 'meadow' && !p.second && p.weather === 'clear' && !p.law);
const alone = () => { G.map.groups.length = 0; G.actors = [G.player]; };
/** Somewhere to stand with water in front of you, and which way it is. */
function shore(): { x: number; y: number; fx: number; fy: number } {
  const m = G.map; for (let y = 200; y < m.ph - 200; y += 16) for (let x = 200; x < m.pw - 200; x += 16) { if (m.blocked(x, y, 8)) continue; for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4, fx = Math.cos(a), fy = Math.sin(a); if ([24, 40, 60, 84, 110].every((d) => m.solidAt(x + fx * d, y + fy * d) === 2) && linked(x, y)) return { x, y, fx, fy }; } }
  throw new Error('no lake');
}
/** Out by the water, with everything you’d need. */
function out(n = COLD, seed = LAKE): S.Save { const s = start(seed); s.up.wedge = true; for (const k of [COLD, BITTER, GLASS, DRY]) S.delta(s, k).visits = 1; S.give(s, 'rift', 10); alone(); Object.assign(G.player, shore()); G.player.kx = G.player.ky = 0; if (n) { assert.ok(leaveAjar(n), toasts.join()); G.player.kx = G.player.ky = 0; } return s; }
const pass = (secs: number, f?: () => void) => { for (let t = 0; t < secs - 1e-6; t += 0.05) { tick(0.05); f?.(); } };
const w = () => G.ajar[0]!;
/** The middle of the water in the ring. */
const middle = () => { const l = w().cells.filter((c) => G.map.wet(c.x, c.y) && !G.map.blocked(c.x, c.y, 8)); return l.reduce((a, b) => (a.d < b.d ? a : b)); };

test('it’s a number you’ve been to, out in a world, and a few crystals, and it says so first', () => {
  const s = out(0); s.up.wedge = true; assert.equal(offer(COLD).off, undefined); assert.match(offer(COLD).w!.line, /everybody slides\.$/);
  assert.equal(offer(99999).off, 'Go there first'); assert.equal(offer(DRY).off, undefined); assert.equal(offer(s.zero).w, null);
  s.bag = s.bag.map(() => null); const c = costOf(wedgeOf(G.profile(BITTER))!); assert.match(offer(BITTER).off!, new RegExp(`Needs ${c} rift crystal`)); assert.equal(leaveAjar(BITTER), false); assert.equal(G.ajar.length, 0);
  S.give(s, 'rift', c); assert.ok(leaveAjar(BITTER)); assert.equal(S.count(s, 'rift'), 0, 'and it’s paid for once'); assert.ok(c <= 3 && costOf(wedgeOf(G.profile(COLD))!) < c, 'a quiet world costs less');
  start(P.CITADEL); S.delta(G.save, COLD).visits = 1; S.give(G.save, 'rift', 5); assert.ok(offer(COLD).off); assert.equal(leaveAjar(COLD), false);
});
test('what a number’s good for is the same for everybody, in one sentence, and worse places push harder', () => {
  let n = 0; for (let k = 1000; k < 4000; k++) { const p = G.profile(k), q = wedgeOf(p); assert.deepEqual(q, wedgeOf(p)); n++; if (!p.law && frozen(p)) assert.ok(q.does.includes('ice') || q.other?.does.includes('ice')); assert.ok(q.does.length === 1 || q.does.length === 2 && !q.other, 'the strongest one or two'); assert.match(q.line, /^[A-Z].*\.$/); assert.ok(q.line.length < 170, q.line); assert.ok(q.name.length < 28 && !/undefined|\d/.test(q.line + q.name)); assert.ok(q.life >= 30 && q.life <= 60, String(q.life)); assert.ok(q.r * 2 / 32 >= 6 && q.r * 2 / 32 <= 9); }
  assert.ok(n > 100); const a = wedgeOf(G.profile(COLD))!, b = wedgeOf(G.profile(BITTER))!; assert.ok(b.r > a.r && b.life > a.life && b.hard > a.hard && b.line !== a.line);
});
test('water in the ring’s a floor, nothing outside it has changed, and afterwards it’s all as it was', () => {
  for (const seed of [LAKE, some(4000, (p) => !!p.second && p.biome !== 'frost' && p.second !== 'glass'), some(6000, (p) => p.landform === 'archipelago' && p.biome === 'drowned')]) {
    out(0, seed); const m = G.map, was = m.solid.slice(); assert.ok(leaveAjar(COLD)); assert.deepEqual(m.solid, was, 'it takes a moment'); pass(OPENS + 0.05);
    let n = 0; for (let i = 0; i < was.length; i++) if (m.solid[i] !== was[i]) { n++; assert.equal(was[i], 2); assert.equal(m.solid[i], 0); const x = (i % (m.w * 2)) * 16 + 8, y = Math.floor(i / (m.w * 2)) * 16 + 8; assert.ok(within(w(), x, y, 3), `${x},${y} is outside`); } assert.ok(n > 20, `${n} squares`);
    // Something that lays the whole map again while it’s open has to come to the same answer.
    const now = m.solid.slice(); m.rebuildSolid(); assert.deepEqual(m.solid, now); pass(70); assert.equal(G.ajar.length, 0); assert.deepEqual(m.solid, was); assert.equal(m.iced.size, 0);
  }
});
test('thirty islands nobody could walk to, and you can', () => {
  let n = 0, seen = 0; for (let k = 2000; n < 30; k++) {
    const p = plain(k); if (!p || !sealsOf(p).includes('gap') || frozen(p)) continue; start(k); alone(); const m = G.map, s = G.save; for (const site of m.sites.filter((q) => q.kind === 'gap')) {
      const c = m.byTag.get(site.tag + 'c'); if (!c || linked(c.x, c.y + 10)) continue; seen++; S.delta(s, COLD).visits = 1; S.give(s, 'rift', 3); let ok = false;
      // From the post, facing across, the way anybody would.
      const q = m.nearestFree(site.x, site.y + 12, 7); Object.assign(G.player, q); G.player.face(c.x, c.y); assert.ok(leaveAjar(COLD)); pass(OPENS + 0.1); const f = m.nearestFree(c.x, c.y + 14, 7); ok = linked(f.x, f.y); assert.ok(ok, `${k}: no way across`); P.enterWorld(k); n++; break;
    }
  }
  assert.equal(seen, n);
});
test('if your feet are in it, its rules apply to you, and that’s everybody', () => {
  out(); pass(OPENS + 0.1); const c = middle(), p = G.player, wolf = makeFoe('wolf', c.x, c.y), big = makeFoe('rimeback', c.x, c.y), wisp = makeFoe('wisp', c.x, c.y); p.x = c.x; p.y = c.y;
  assert.ok(grip(p) < 4); assert.equal(grip(wolf), grip(p), 'the same for both'); assert.ok(grip(big) > grip(p) * 2, 'a guardian feels it less'); if (wisp.hover) assert.equal(grip(wisp), FIRM);
  // On the shore, in the ring but not on water, it holds a bit better. Half a step outside, it’s only ground.
  const land = w().cells.find((q) => !G.map.wet(q.x, q.y))!; if (land) { p.x = land.x; p.y = land.y; assert.ok(grip(p) > grip(wolf) && grip(p) < 10); } p.x = w().x; p.y = w().y - w().r * 1.2; assert.equal(grip(p), FIRM); assert.equal(ajarAt(p.x, p.y), undefined);
});
/** How far somebody goes after they’ve stopped trying to. */
function skid(ice: boolean, who: 'me' | 'wolf'): number {
  out(ice ? COLD : 0); if (ice) pass(OPENS + 0.1); const at = ice ? middle() : { x: G.player.x, y: G.player.y }, a: Actor = who === 'me' ? G.player : makeFoe('wolf', at.x, at.y); a.x = at.x; a.y = at.y; a.vx = 0; a.vy = 0; if (who === 'wolf') { a.start('stun', 9); G.player.x = at.x + 200; G.player.y = at.y; }
  a.vx = 100 * -G.player.fx; a.vy = 100 * -G.player.fy; if (ice) { a.vx = 60; a.vy = 0; } const x = a.x, y = a.y, v = Math.hypot(a.vx, a.vy); input.poll(); for (let i = 0; i < 40; i++) { if (who === 'me') updatePlayer(0.025, () => false); else updateFoes(0.025); } return Math.hypot(a.x - x, a.y - y) / v;
}
test('you slide, and so do they', () => { for (const who of ['me', 'wolf'] as const) { const a = skid(false, who), b = skid(true, who); assert.ok(b > a * 2.5, `${who}: ${a.toFixed(3)} on grass, ${b.toFixed(3)} on ice`); } });
test('a blow that sends somebody back sends them a good deal further on ice', () => {
  const far = (ice: boolean) => { out(ice ? COLD : 0); if (ice) pass(OPENS + 0.1); const c = ice ? middle() : { x: G.player.x - G.player.fx * 40, y: G.player.y - G.player.fy * 40 }, a = makeFoe('wolf', c.x, c.y); a.maxHp = a.hp = 1e5; a.start('stun', 9); const x = a.x, y = a.y; hurt(a, 1, { kx: 120, ky: 0 }); for (let i = 0; i < 40; i++) updateFoes(0.025); return Math.hypot(a.x - x, a.y - y); };
  assert.ok(far(true) > far(false) * 1.8, `${far(true)} ${far(false)}`);
});
test('when somebody slides while they’re winding up, the mark on the ground slides with them', () => {
  out(); pass(OPENS + 0.1); const c = middle(), a = makeFoe('wolf', c.x, c.y); a.aggro = true; a.cd = 0; G.player.x = c.x + 22; G.player.y = c.y; for (let i = 0; i < 40 && a.act !== 'wind'; i++) updateFoes(0.025); assert.equal(a.act, 'wind'); const t = G.teles.find((q) => q.by === a)!; assert.ok(t); a.vx = 60; const x = a.x; updateFoes(0.05); assert.ok(Math.abs(a.x - x) > 1); assert.equal(t.x, a.x); assert.equal(t.y, a.y);
});
test('you can tell it’s going: the edge is steady, and then it isn’t, and then the floor goes from the far side', () => {
  out(); pass(OPENS + 0.1); for (let i = 0; i < 20; i++) { pass(0.05); assert.equal(glowOf(w()), 1); } while (leftOf(w()) > WARNS - 1.5) pass(0.05); const g: number[] = []; pass(2, () => g.push(glowOf(w()))); assert.ok(Math.max(...g) - Math.min(...g) > 0.2, 'it flickers'); assert.equal(G.map.iced.size, new Set(w().cells.map((c) => c.i)).size, 'and still holds');
  G.player.x = G.map.spawn.x; G.player.y = G.map.spawn.y; while (leftOf(w()) > GOES / 2) pass(0.05); const l = w().cells; assert.ok(l.length > 10); const mean = l.reduce((n, c) => n + c.at, 0) / l.length; assert.ok(mean < -20, `what’s left is near where you fired from: ${mean}`);
});
test('caught on it when it goes: a splash and a fright, and no harm done', () => {
  out(); pass(OPENS + 0.1); const c = middle(), p = G.player, hp = p.hp; p.x = c.x; p.y = c.y; let wetT = 0; while (G.ajar.length) pass(0.05, () => { if (G.map.blocked(p.x, p.y, 5.6)) wetT++; }); assert.equal(wetT, 0, 'never stuck in it, even for a moment'); assert.equal(p.hp, hp); assert.ok(p.st.chill); assert.ok(!G.map.blocked(p.x, p.y, 5.6)); assert.ok(Math.hypot(p.x - c.x, p.y - c.y) > 8);
});
test('the ice under your own last few steps holds until you’re off it', () => {
  out(); pass(OPENS + 0.1); const c = middle(), p = G.player; p.x = c.x; p.y = c.y; let held = 0; while (leftOf(w()) > 0.1) { pass(0.05); if (leftOf(w()) < 1 && G.map.icedAt(p.x, p.y)) held++; } assert.ok(held > 3);
});
test('whoever was after you takes it harder, a guardian hardly notices, and it never wins the fight', () => {
  out(); pass(OPENS + 0.1); const c = middle(), wolf = makeFoe('wolf', c.x, c.y), big = makeFoe('rimeback', c.x, c.y), weak = makeFoe('wolf', c.x, c.y); weak.hp = weak.maxHp * 0.2; const W = wolf.hp; G.player.x = G.map.spawn.x; G.player.y = G.map.spawn.y; big.hp = big.maxHp * 0.5; const B = big.hp;
  while (G.ajar.length) pass(0.05); assert.ok(wolf.hp < W * 0.8 && wolf.hp > 0); assert.ok(weak.dead, 'one of them doesn’t make it'); assert.ok(big.hp > B - big.maxHp * 0.06 && !big.dead); assert.equal(W - wolf.hp, Math.round(wolf.maxHp * 0.4), 'the same every time: water isn’t lucky'); for (const a of [wolf, big]) assert.ok(!G.map.blocked(a.x, a.y, 7)); for (const k of G.pickups) assert.notEqual(G.map.solidAt(k.x, k.y), 2, 'and what it was carrying is on the bank');
});
test('it can’t finish a guardian for you, however near the end it is', () => { for (const hp of [40, 24, 9, 3, 1]) { out(); pass(OPENS + 0.1); const c = middle(), big = makeFoe('rimeback', c.x, c.y), wolf = makeFoe('wolf', c.x, c.y); big.hp = hp; big.expose = wolf.expose = 99; G.prof = { ...G.prof!, law: 'brittle' }; G.player.x = G.map.spawn.x; G.player.y = G.map.spawn.y; while (G.ajar.length) pass(0.05); assert.ok(!big.dead && big.hp > 0, `${hp}`); assert.equal(wolf.maxHp - wolf.hp, Math.round(wolf.maxHp * 0.4), 'whatever sort of place it is'); assert.ok(!G.map.blocked(big.x, big.y, 7)); } });
test('nobody who came with you is hurt by it, or left behind', () => {
  const s = out(); pass(OPENS + 0.1); const c = middle(), friend = makeCompanion({ seed: 1, id: 'p0', name: 'Test', sprite: 'scholar', portrait: 'scholar', danger: 3, species: 'human', traits: [], job: 'x', mood: 50, pitch: 1 } as never, c.x, c.y), crumb = makeDog('crumb', c.x, c.y); G.actors.push(friend, crumb); s.dog = true; const p = G.player; const a = friend.hp, b = crumb.hp;
  // On the bank yourself, with both of them out in the middle.
  while (G.ajar.length) pass(0.05); for (const q of [friend, crumb]) { assert.ok(!G.map.blocked(q.x, q.y, 6)); assert.ok(Math.hypot(q.x - p.x, q.y - p.y) < 90, 'beside you'); assert.ok(!q.downT); } assert.equal(friend.hp, a); assert.equal(crumb.hp, b);
});
test('a bad world’s cold gets into anybody but your friends', () => {
  out(BITTER); pass(OPENS + 0.1); const c = middle(), p = G.player, wolf = makeFoe('wolf', c.x, c.y), crumb = makeDog('crumb', c.x, c.y); G.actors.push(crumb); p.x = c.x; p.y = c.y; pass(5); assert.ok(wolf.st.chill && p.st.chill); assert.ok(!crumb.st.chill);
  out(COLD); pass(OPENS + 0.1); const d = middle(); G.player.x = d.x; G.player.y = d.y; pass(8); assert.ok(!G.player.st.chill, 'and a quiet one’s only slippery');
});
test('people in town step back, say something, and think no worse of you', () => {
  const n = some(3000, (p) => p.state === 'village' && p.biome === 'meadow' && !p.second), s = start(n); s.clock = 20 * S.DAY + 12 * 60; S.delta(s, COLD).visits = 1; S.give(s, 'rift', 5); G.map.groups.length = 0; const l = G.actors.filter((a) => a.person && !a.hidden && !a.still && a.mode !== 'inside').slice(0, 5); assert.ok(l.length > 2); const p = G.player;
  l.forEach((a, i) => { const q = G.map.nearestFree(p.x + p.fx * 80 + (i - 2) * 26, p.y + p.fy * 80 + (i % 2) * 20, 8); a.x = q.x; a.y = q.y; }); const rel = l.map((a) => a.mem!.rel), hp = l.map((a) => a.hp); assert.ok(leaveAjar(COLD)); let said = 0; for (let i = 0; i < 160; i++) { pass(0.05); updateFolk(0.05); said = Math.max(said, l.filter((a) => a.bubble).length); }
  assert.ok(said > 0); const inside = l.filter((a) => within(w(), a.x, a.y)).length; assert.ok(inside <= 1, `${inside} still in it`); assert.deepEqual(l.map((a) => a.mem!.rel), rel); assert.deepEqual(l.map((a) => a.hp), hp); assert.ok(l.every((a) => a.team === 'folk'));
});
test('open a second and you can step from one to the other before the first lets go', () => {
  out(); pass(OPENS + 0.1); const p = G.player, a = w(), c = middle(); p.x = c.x; p.y = c.y; assert.ok(leaveAjar(COLD)); assert.equal(G.ajar.length, 2); pass(OPENS + 0.1); assert.ok(G.map.icedAt(p.x, p.y)); assert.ok(leftOf(a) < GOES + 0.1); pass(GOES + 0.2); assert.equal(G.ajar.length, 1); const b = w(); for (const q of b.cells) assert.ok(G.map.iced.has(q.i), 'the new one keeps what they shared'); pass(80); assert.equal(G.map.iced.size, 0);
});
test('the Pocket Door goes across the edge, and so does a shot', () => {
  const s = out(0); s.up.blink = true; const p = G.player; assert.equal(landing(p.fx, p.fy), null, 'open water'); assert.ok(leaveAjar(COLD)); p.kx = p.ky = 0; pass(OPENS + 0.1); const q = landing(p.fx, p.fy); assert.ok(q && G.map.icedAt(q.x, q.y));
  shoot({ x: p.x, y: p.y, ang: Math.atan2(p.fy, p.fx), speed: 300, life: 1, dmg: 1, team: 'player', sprite: 14 }); for (let i = 0; i < 10; i++) updateShots(0.05); assert.equal(G.shots.length, 1);
});
test('save it, leave, go indoors or fall, and it’s shut when you’re back', async () => {
  // Saved in the middle of it. Nothing about it is written down, and Continue starts you on the landing.
  out(); pass(OPENS + 0.1); let c = middle(); Object.assign(G.player, { x: c.x, y: c.y }); const raw = S.encode(G.save); assert.ok(!/"(ajar|iced|cells|wedged)"/.test(raw)); await reload(); assert.equal(G.ajar.length, 0); assert.equal(G.map.iced.size, 0); assert.ok(!G.map.blocked(G.player.x, G.player.y, 5.6));
  // Gone somewhere else from the middle of the lake: the door back’s on dry land.
  out(); pass(OPENS + 0.1); c = middle(); Object.assign(G.player, { x: c.x, y: c.y }); await finish(P.travel(P.GARAGE)); assert.equal(G.ajar.length, 0); await finish(P.travel(LAKE)); assert.ok(!G.map.blocked(G.player.x, G.player.y, 5.6)); assert.ok(linked(G.player.x, G.player.y));
  // Indoors, and out again.
  out(); pass(OPENS + 0.1); const m = G.map, wolf = makeFoe('wolf', middle().x, middle().y); const b = m.buildings[0]; if (b) { P.enterRoom(b); assert.equal(G.ajar.length, 0); assert.equal(m.iced.size, 0); P.leaveRoom(); assert.equal(G.map, m); assert.ok(!m.blocked(wolf.x, wolf.y, 7)); }
  // Fell, out in the middle of it: your satchel’s where you can walk to it.
  const s = out(); S.give(s, 'scrap', 20); pass(OPENS + 0.1); c = middle(); Object.assign(G.player, { x: c.x, y: c.y }); await finish(P.die()); const q = JSON.parse(String(s.worlds[LAKE]!.flags.satchel)) as { x: number; y: number }; P.enterWorld(LAKE); assert.notEqual(G.map.solidAt(q.x, q.y), 2); const f = G.map.nearestFree(q.x, q.y + 6, 6); assert.ok(linked(f.x, f.y)); assert.equal(G.ajar.length, 0);
});
test('cut off on an island, and going home and back doesn’t put you on it again', async () => {
  const k = some(2000, (p) => sealsOf(p).includes('gap') && !frozen(p)), s = start(k); alone(); S.delta(s, COLD).visits = 1; S.give(s, 'rift', 5); const at = G.map.sites.find((q) => q.kind === 'gap')!, c = G.map.byTag.get(at.tag + 'c')!; Object.assign(G.player, G.map.nearestFree(at.x, at.y + 12, 7)); G.player.face(c.x, c.y); assert.ok(leaveAjar(COLD)); pass(OPENS + 0.1); const isle = G.map.nearestFree(c.x, c.y + 14, 7);
  Object.assign(G.player, isle); pass(70); assert.equal(linked(G.player.x, G.player.y), false); const dry = ashore(isle.x, isle.y); assert.ok(linked(dry.x, dry.y)); await finish(P.travel(P.GARAGE)); await finish(P.travel(k)); assert.ok(linked(G.player.x, G.player.y));
  // With the line in your bag it’s somewhere you can leave whenever you like, so that’s where you’ll be.
  s.up.line = true; Object.assign(G.player, isle); G.wedged = true; await finish(P.travel(P.GARAGE)); await finish(P.travel(k)); assert.ok(Math.hypot(G.player.x - isle.x, G.player.y - isle.y) < 20);
});
test('on the islet with nothing to swing with, the post says so, and with the line it takes you back', async () => {
  const k = some(2000, (p) => sealsOf(p).includes('gap') && !frozen(p)), s = start(k); alone(); const at = G.map.sites.find((q) => q.kind === 'gap')!, b = G.map.byTag.get(at.tag + 'b')!, isle = G.map.nearestFree(at.far!.x, at.far!.y + 12, 7); Object.assign(G.player, isle); heard.length = 0; await finish(useProp(b)); assert.ok(heard.length); assert.equal(G.player.x, isle.x);
  s.up.line = true; await finish(useProp(b)); assert.ok(linked(G.player.x, G.player.y + 4) || Math.hypot(G.player.x - at.x, G.player.y - at.y) < 30);
});
test('it waits while you’re talking, and a story that needs the room gets it', () => {
  out(); pass(OPENS + 0.1); const t = w().t; G.busy = 1; pass(5); assert.equal(w().t, t); G.busy = 0; G.d!.flags.norecall = 1; pass(0.05); assert.equal(G.ajar.length, 0); assert.equal(G.map.iced.size, 0);
});
test('three to hand, and a save never brings back one that’s no use', async () => {
  const s = out(0), l = [COLD, GLASS, BITTER]; for (const n of l) keep(n, true); assert.deepEqual(ready(), l); const four = some(5000, (p) => p.biome === 'frost'); S.delta(s, four).visits = 1; keep(four, true); assert.deepEqual(ready(), [GLASS, BITTER, four]); keep(GLASS, false); assert.deepEqual(ready(), [BITTER, four]);
  const q = JSON.parse(S.encode(s)) as { ready: unknown }; q.ready = [BITTER, 'x', null, 77777, BITTER, 1.5]; assert.deepEqual(S.decode(JSON.stringify(q))!.ready, [BITTER]); q.ready = 'no'; assert.equal(S.decode(JSON.stringify(q))!.ready, undefined);
  for (const v of ['1.1.0', '1.3.0', '1.4.0']) { const o = S.decode(readFileSync(new URL(`./fixtures/save-${v}.json`, import.meta.url), 'utf8'))!; assert.ok(o); assert.equal(o.ready, undefined); G.save = o; assert.deepEqual(ready(o), []); }
  out(); assert.deepEqual(ready(), [COLD], 'the first few you use are kept for you');
});
test('Linnet has one more drawing, once the drawer’s empty, and only the one', async () => {
  const s = start(P.CITADEL), has = () => deskTopics(async () => {}).some((t) => t.t === LAST.t); for (let i = 0; i < SCRIPT.length; i++) { book().done = i; assert.ok(!has(), `after ${i}`); } assert.ok(UPGRADE.wedge!.story === LAST.plan && !s.story[LAST.plan]);
  book().done = SCRIPT.length + 9; assert.ok(has(), 'and somebody long past the seventh gets it too'); const a = G.actors.find((q) => q.person?.id === 'linnet')!; assert.ok(a); await talk(a, LAST.t); assert.equal(s.story[LAST.plan], 1); assert.ok(!has()); clicks.length = 0;
  for (const [id, n] of Object.entries(UPGRADE.wedge!.cost)) S.give(s, id, n); s.credits = 9999; s.up.bench1 = s.up.bench2 = true; assert.equal(S.buyUpgrade(s, 'wedge'), null); assert.ok(s.up.wedge);
});
test('only the patch is worked out, and quickly', () => {
  out(0); const t0 = performance.now(); G.map.rebuildSolid(); const all = performance.now() - t0; let worst = 0; assert.ok(leaveAjar(BITTER)); while (G.ajar.length) { const t = performance.now(); tick(0.05); worst = Math.max(worst, performance.now() - t); } assert.ok(worst < Math.max(12, all * 2), `${worst.toFixed(1)} ms at worst, against ${all.toFixed(1)} for the whole map`);
});

// The Endless Road in a ring: out of one side and in at the other, for you, for whoever’s with you, for whatever’s after you, and for anything anybody throws. And how you get out.
import test from 'node:test';
import assert from 'node:assert/strict';
import { G, P, S, start } from './help/play.ts';
import { frame, frames } from './help/walk.ts';
import { Rng } from '../src/engine/rng.ts';
import type { Actor } from '../src/game/actor.ts';
import { across, coming, LETS, letGo } from '../src/game/again.ts';
import { makeFoe } from '../src/game/foes.ts';
import { makeCompanion } from '../src/game/folk.ts';
import { GOES, leftOf, rim, within } from '../src/game/ground.ts';
import { costOf, leaveAjar, OPENS, shutAll } from '../src/game/wedge.ts';
import { findRare } from '../src/world/profile.ts';
import { strange, wedgeOf } from '../src/world/wedges.ts';

const of = (n = 0) => findRare(new Rng(311 + n), 'endless', (p) => p.danger <= 5), dist = (a: { x: number; y: number }, b: { x: number; y: number }) => Math.hypot(a.x - b.x, a.y - b.y);
/** A field with nothing in it, and the door open on the road. */
function ring(form = 'plain', nth = 0): S.Save {
  start(42); let n = 2000 + nth * 900; for (; ; n++) { const p = G.profile(n); if (!p.rare && !p.secret && !p.authored && p.biome === 'meadow' && !p.second && p.weather === 'clear' && !p.law && p.landform === form) break; }
  const w = of(), s = start(n), m = G.map, p = G.player; m.groups.length = 0; G.actors = G.actors.filter((a) => a.team !== 'foe' && a.team !== 'wild'); s.up.wedge = true; S.delta(s, w).visits = 1; s.worlds[w]!.flags.won = 1; S.give(s, 'rift', 12);
  let at = m.nearestFree(m.centre.x + 260, m.centre.y + 200, 9); for (let i = 0; form === 'plain' && i < 1500; i++) { const x = m.pw * ((i * 0.618) % 0.7 + 0.15), y = m.ph * ((i * 0.383) % 0.7 + 0.15); if ([-20, 60, 128, 200, 260].every((d) => !m.blocked(x + d, y, 60))) { at = { x, y }; break; } }
  if (form === 'plain') for (const q of m.props) if (!q.gone && dist(q, { x: at.x + 128, y: at.y }) < 300) m.removeProp(q);
  Object.assign(p, at); p.fx = 1; p.fy = 0; p.maxHp = p.hp = 9999; assert.ok(leaveAjar(w)); frames(OPENS + 0.2); return s;
}
/** Walks this way, at the usual speed. */
const go = (a: Actor, x: number, y: number, far: number, each?: () => boolean | void): void => { const d = Math.hypot(x, y); for (let i = 0; i < far; i += 4) { a.x += (x / d) * 4; a.y += (y / d) * 4; frame(); if (each?.()) return; } };

test('it does nothing till you’ve been all the way along the road, and then it says what it does', () => {
  const p = G.save ? G.profile(of()) : (start(42), G.profile(of())), w = strange(p, 'loop'); assert.deepEqual(w.does, ['loop']); assert.match(w.line, /Stand still at the edge/); assert.equal(costOf(w), costOf({ ...w, does: ['ice'] }) + 1); assert.ok(!wedgeOf(p).does.includes('loop'));
});
test('you walk out of one side and you come in at the other, and the picture comes with you', () => {
  for (const [x, y] of [[1, 0], [-1, 0], [0, 1], [0.6, -0.8]] as const) {
    ring(); const w = G.ajar[0]!, p = G.player; Object.assign(p, { x: w.x, y: w.y }); frame(); let hop = false, was = { x: p.x, y: p.y }; const cam = { x: G.cam.x, y: G.cam.y };
    go(p, x, y, w.r * 1.3, () => { if (dist(p, was) > 60) { hop = true; const a = Math.atan2(was.y - w.y, was.x - w.x), b = Math.atan2(p.y - w.y, p.x - w.x); assert.ok(Math.cos(a - b) < -0.7, 'straight across'); assert.ok(Math.abs((G.cam.x - cam.x) - (p.x - was.x)) < 12); } else { cam.x = G.cam.x; cam.y = G.cam.y; } was = { x: p.x, y: p.y }; assert.ok(within(w, p.x, p.y, 2), 'you got out'); return hop; }); assert.ok(hop);
  }
});
test('stand still at the edge and it lets go of you, and it’s got you again if you go back in', () => {
  ring(); const w = G.ajar[0]!, p = G.player; Object.assign(p, { x: w.x, y: w.y }); frames(LETS + 0.5); assert.equal(letGo(), 0, 'not in the middle'); const an = 0, r = rim(w, an); Object.assign(p, { x: w.x + r - 14, y: w.y }); frame(); assert.ok(coming()); frames(LETS + 0.3); assert.equal(letGo(), 1); assert.equal(coming(), null);
  go(p, 1, 0, 60); assert.ok(!within(w, p.x, p.y)); assert.ok(p.x > w.x + r); frames(0.5); assert.ok(!within(w, p.x, p.y)); go(p, -1, 0, 130); assert.ok(within(w, p.x, p.y)); let hop = false, was = p.x; go(p, 1, 0, 200, () => { if (Math.abs(p.x - was) > 60) hop = true; was = p.x; return hop; }); assert.ok(hop, 'it’s forgotten you');
});
test('it hasn’t got hold of you till you’ve gone in', () => {
  ring(); const w = G.ajar[0]!, p = G.player; Object.assign(p, { x: w.x - rim(w, Math.PI) - 40, y: w.y }); frame(); go(p, 1, 0, 60); assert.ok(within(w, p.x, p.y)); frames(LETS + 0.5); assert.equal(letGo(), 0); assert.equal(coming(), null); go(p, -1, 0, 60); assert.ok(p.x < w.x - rim(w, Math.PI), 'it was at your feet and it wouldn’t let you back');
});
test('when it closes it lets everybody go, and so does going home', () => {
  ring(); const w = G.ajar[0]!, p = G.player; Object.assign(p, { x: w.x, y: w.y }); while (leftOf(w) > GOES - 0.1) frame(); go(p, 1, 0, w.r * 1.5); assert.ok(!within(w, p.x, p.y)); frames(5); assert.equal(G.ajar.length, 0); assert.equal(coming(), null);
  ring(); shutAll(); frame(); assert.equal(letGo(), 0); go(G.player, 1, 0, 200); P.enterGarage(); assert.equal(coming(), null);
});
test('whoever’s with you comes round as well', () => {
  ring(); const w = G.ajar[0]!, p = G.player; Object.assign(p, { x: w.x, y: w.y }); frame(); Object.assign(p, { x: w.x + w.r * 0.7, y: w.y }); for (const [i, dx] of [-20, -34].entries()) G.actors.push(makeCompanion({ seed: 1, id: 'x' + i, name: 'Ada', sprite: 'man', portrait: '', danger: 3, species: 'human', traits: [], job: 'guard', mood: 70, pitch: 1, hue: 0 } as never, p.x + dx, p.y)); const l = G.actors.slice(-2); frame();
  let hop = false, was = p.x; go(p, 1, 0, w.r, () => { if (Math.abs(p.x - was) > 60) hop = true; was = p.x; return hop; }); assert.ok(hop); for (const c of l) assert.ok(dist(c, p) < 60 && !G.map.blocked(c.x, c.y, 5), `${dist(c, p)}`);
});
test('whatever’s chasing you is on the wrong side of it, and it can’t get out till it’s worked it out', () => {
  ring(); const w = G.ajar[0]!, p = G.player, f = makeFoe('wolf', w.x + w.r * 0.7 - 40, w.y, { danger: 3 }); Object.assign(p, { x: w.x, y: w.y - 30 }); frame(); Object.assign(p, { x: w.x + w.r * 0.7, y: w.y }); f.aggro = true; f.cd = 9; frame(); let hop = false, was = p.x; go(p, 1, 0, w.r, () => { f.cd = 9; if (Math.abs(p.x - was) > 60) hop = true; was = p.x; return hop; });
  assert.ok(hop); assert.ok(dist(f, p) > w.r, `${dist(f, p)} is still on your heels`);
  // On its own it goes round twice, and then it’s had enough.
  p.x = w.x; p.y = w.y - w.r - 260; let hops = 0; f.aggro = false; let x0 = w.x; f.x = w.x; f.y = w.y; frame(); for (let i = 0; i < 900 && within(w, f.x, f.y); i++) { f.act = 'stun'; f.actT = 0; f.actDur = 9; f.vx = f.vy = 0; f.x += 4; frame(); if (Math.abs(f.x - x0) > 60) hops++; x0 = f.x; } assert.equal(hops, 2); assert.ok(!within(w, f.x, f.y));
});
test('shots go round, three times at the most, and it isn’t only you they can hit', () => {
  ring(); const w = G.ajar[0]!, p = G.player; Object.assign(p, { x: w.x, y: w.y - w.r * 0.55 }); const shot = (team: 'player' | 'foe', y: number, own?: Actor) => { G.shots.push({ x: w.x, y, vx: 300, vy: 0, life: 0.5, dmg: 10, team, sprite: 0, r: 5, pierce: 0, hit: new Set(), t: 0, z: 0, ...(own ? { own } : {}) } as never); return G.shots[G.shots.length - 1]!; };
  const s = shot('player', w.y + 40); let hops = 0, was = s.x; for (let i = 0; i < 400 && G.shots.includes(s); i++) { frame(); if (s.x < was - 60) hops++; was = s.x; } assert.equal(hops, 3); assert.ok(!G.shots.includes(s), 'it went on for ever');
  const f = makeFoe('gunner', w.x - 60, w.y + 40, { danger: 3 }); f.cd = 99; G.actors.push(f); const hp = f.hp, b = shot('foe', w.y + 40, f); for (let i = 0; i < 200 && G.shots.includes(b); i++) { f.cd = 99; f.act = 'idle'; f.x = w.x - 60; f.y = w.y + 46; f.vx = f.vy = 0; frame(); } assert.ok(f.hp < hp, 'it shot itself'); assert.equal(f.bubble?.text, 'Ow! That was MINE!');
});
test('if it’s water or wall over there, it’s the nearest open ground, or you walk out like anybody', () => {
  let near = 0, none = 0; for (let k = 0; k < 3; k++) { ring('lakes', k); const w = G.ajar[0]!; for (let i = 0; i < 48; i++) { const an = (i / 48) * Math.PI * 2, r = rim(w, an) + 3, q = across(w, { x: w.x + Math.cos(an) * r, y: w.y + Math.sin(an) * r }); if (!q) { none++; continue; } near++; assert.ok(!G.map.blocked(q.x, q.y, 7)); assert.ok(within(w, q.x, q.y)); } } assert.ok(near > 80, `${near} and ${none}`);
  ring(); const w = G.ajar[0]!, p = G.player, m = G.map; for (let i = 0; i < m.solid.length; i++) { const x = (i % (m.w * 2)) * 16 + 8, y = Math.floor(i / (m.w * 2)) * 16 + 8; if (x < w.x - 20 && dist({ x, y }, w) < w.r + 60) m.solid[i] = 1; } Object.assign(p, { x: w.x + 20, y: w.y }); frame(); go(p, 1, 0, w.r + 40); assert.ok(p.x > w.x + rim(w, 0), 'it kept you in with nowhere to put you');
});

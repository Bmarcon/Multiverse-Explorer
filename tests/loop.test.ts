// All of it together: strange worlds on a route, what comes out of a strange door, what a rumour’s for, and what somebody new to the game gets to see of it.
import test from 'node:test';
import assert from 'node:assert/strict';
import { G, P, S, finish, reload, start, toasts } from './help/play.ts';
import { frame, frames } from './help/walk.ts';
import { makeFoe } from '../src/game/foes.ts';
import { fold } from '../src/game/gun.ts';
import * as I from '../src/game/ideas.ts';
import { rim, within } from '../src/game/ground.ts';
import { keep, wander } from '../src/game/pocket.ts';
import * as lib from '../src/game/rare/lib.ts';
import { callIn, cards, open, setOff, step } from '../src/game/route.ts';
import { OPENS, leaveAjar, offer } from '../src/game/wedge.ts';
import { profile, rareOf, type Rare } from '../src/world/profile.ts';
import { solve, steps, walkable } from '../src/world/routes.ts';
import { BEYOND, wedgeOf } from '../src/world/wedges.ts';

const NEW: Rare[] = ['still', 'backwards', 'flooded', 'endless'], last = <T>(l: T[]): T => l[l.length - 1]!, dist = (a: { x: number; y: number }, b: { x: number; y: number }) => Math.hypot(a.x - b.x, a.y - b.y);
start(42);
/** One of these that a route goes past, the world before it, and one a bit further on. */
function passing(k: Rare): { from: number; n: number; on: number } {
  for (let n = 20000; n < 99999; n++) { if (rareOf(n) !== k || !walkable(n)) continue; const l = steps(n).filter((m) => !profile(m).rare && profile(m).danger < 8); if (l.length > 1) return { from: l[0]!, n, on: l[1]! }; } throw new Error(`no route goes past ${k}`);
}
const calm = () => { G.map.groups.length = 0; for (const a of [...G.actors]) if (a.team === 'foe' || a.team === 'wild') a.gone = true; };
/** On the way somewhere, in the world before the strange one, with this many charges. */
async function onway(k: Rare, ch = 2): Promise<{ s: S.Save; q: ReturnType<typeof passing> }> {
  const q = passing(k), s = start(P.GARAGE); s.act = 2; Object.assign(s.up, { scan1: true, scan2: true, wedge: true, trap: true, pocket: true }); for (let n = 700; n < 706; n++) S.delta(s, n).visits = 1; S.give(s, 'rift', 9); P.enterGarage(); await finish(setOff({ a: q.from, b: q.on, par: 2, kind: 'short', at: 0 })); assert.equal(G.seed, q.from); s.route!.ch = ch; G.busy = 0; calm(); return { s, q };
}
const go = async (n: number): Promise<void> => { step(n); assert.equal(G.recallTo, n, last(toasts)); await finish(P.travel(n)); G.busy = 0; calm(); };

for (const k of NEW) {
  test(`${k} on a route: it’s two to get in, you get them back for getting through it, and its door’s yours there and then`, async () => {
    const { s, q } = await onway(k); await go(q.n); assert.equal(s.route!.ch, 0); assert.equal(G.prof!.rare ?? rareOf(G.seed), k); assert.equal(offer(q.n).w!.does.join() === BEYOND[k], false, 'not yet');
    lib.earn('there'); assert.equal(Number(s.route!.ch), 2, 'it wasn’t worth going'); assert.deepEqual(offer(q.n).w!.does, [BEYOND[k]]); await reload(); assert.equal(G.save.route!.ch, 2); await go(q.on); assert.equal(G.save.route, undefined, 'that’s the end of it');
    calm(); assert.ok(leaveAjar(q.n), last(toasts)); assert.deepEqual(G.ajar[0]!.does, [BEYOND[k]]);
  });
  test(`${k} on a route: calling it in always works, and what you know you keep`, async () => {
    const { s, q } = await onway(k); await go(q.n); G.award('cloth', 6); await finish(callIn()); assert.equal(G.kind, 'garage'); assert.equal(G.busy, 0); assert.equal(s.route, undefined); assert.equal(S.count(s, 'cloth'), 3); assert.equal(s.worlds[q.n]!.visits, 1);
    const t = await onway(k); await go(q.n); lib.earn('there'); await finish(callIn()); assert.equal(G.kind, 'garage'); assert.ok(t.s.worlds[q.n]!.flags.won); assert.deepEqual(offer(q.n).w!.does, [BEYOND[k]]);
  });
}
test('something out of Still only moves when you do, till it’s out of the ring', () => {
  const k = passing('still'); start(42); let n = 2000; for (; ; n++) { const p = G.profile(n); if (!p.rare && !p.secret && !p.authored && p.biome === 'meadow' && !p.second && p.weather === 'clear' && !p.law && p.landform === 'plain') break; } const s = start(n), p = G.player; s.up.wedge = true; S.delta(s, k.n).visits = 1; s.worlds[k.n]!.flags.won = 1; S.give(s, 'rift', 9); calm(); G.actors = [p]; Object.assign(p, G.map.nearestFree(G.map.centre.x + 260, G.map.centre.y + 200, 9)); p.maxHp = p.hp = 9999; assert.ok(leaveAjar(k.n)); frames(OPENS + 0.2);
  const w = G.ajar[0]!, a = wander(w)!; assert.ok(a, 'nothing came'); G.actors = [p, a]; a.aggro = true; const c = G.map.nearestFree(w.x, w.y, 8); Object.assign(a, { x: c.x, y: c.y }); p.x = c.x + 60; p.y = c.y; frame(); const at = { x: a.x, y: a.y }; frames(1.2); assert.ok(dist(a, at) < 5, `it moved ${dist(a, at)} by itself`);
  const out = G.map.nearestFree(w.x, w.y + rim(w, Math.PI / 2) + 60, 8); Object.assign(a, out); a.act = 'idle'; a.aggro = true; const from = { x: a.x, y: a.y }; Object.assign(p, G.map.nearestFree(out.x + 130, out.y + 40, 8)); assert.ok(!within(w, a.x, a.y)); frames(1.2); assert.ok(dist(a, from) > 5 || a.act !== 'idle', 'it’s still waiting');
});
test('what you fold up on the way is one of the things you stand to lose, and it’s yours once you’re there', async () => {
  for (const how of ['called in', 'got there'] as const) {
    const { s, q } = await onway('still', 9), a = makeFoe('wolf', G.player.x + 40, G.player.y, { tag: 'stray', danger: 5 }); a.stray = 700; fold(a); assert.ok(keep(a)); assert.equal(s.pocket!.length, 1); if (how === 'called in') { await finish(callIn()); assert.ok(!s.pocket?.length); continue; }
    await go(q.n); assert.equal(s.pocket!.length, 1); await go(q.on); assert.equal(s.route, undefined); assert.equal(s.pocket!.length, 1); P.enterGarage(); assert.equal(s.pocket!.length, 1); frame();
  }
});
test('a rumour can be about any of them, and you can always walk there', async () => {
  const seen = new Set<string>(); let walks = 0; const { s } = await onway('still'); delete s.route; for (let n = 706; !open(s); n++) S.delta(s, n).visits = 1; for (let i = 0; i < 60 && seen.size < 7; i++) { delete s.rumour; s.story.rumourNext = 0; s.clock += S.DAY; s.zero = 5000 + i; const q = I.start(s); if (!q) continue; seen.add(q.k); assert.equal(rareOf(q.n), q.k); q.got = [0, 1, 2, 3, 4]; const c = cards(s).find((x) => x.cousin); if (c) { walks++; assert.ok(solve(c.a, c.b, s.zero)); } } for (const k of NEW) assert.ok(seen.has(k), `nobody’s cousin’s been to ${k}`); assert.ok(walks > 5);
});
test('the middling card nearly always goes past somewhere odd, and it’s the only one that leans', async () => {
  const { s } = await onway('still'); delete s.route; for (let n = 706; !open(s); n++) S.delta(s, n).visits = 1; const n = [0, 0, 0], was = s.born; for (let i = 0; i < 24; i++) { s.born = 900 + i * 31; for (const c of cards(s).slice(0, 3)) { const near = solve(c.a, c.b, s.zero)!.some((m) => steps(m, s.zero).some((x) => rareOf(x))); if (near) n[c.at]!++; if (c.odd) assert.ok(near); } } s.born = was; assert.ok(n[1]! > 16, `${n}`); assert.ok(n[0]! < 15 && n[2]! < 15, `${n}`);
});
test('somebody new to it doesn’t meet any of this till they’ve found their feet', () => {
  const s = start(P.GARAGE); P.enterGarage(); assert.ok(!open(s)); assert.ok(!s.up.wedge); assert.equal(s.rumour, undefined); assert.ok(!G.map.byTag.get('rack')?.label || !open(s)); s.story.gun = 1; P.enterWorld(4242); calm(); for (let i = 0; i < 30; i++) frame(); assert.equal(s.route, undefined); assert.equal(s.pocket, undefined); assert.equal(I.start({ ...s, story: { ...s.story, rumourNext: 9e9 } } as S.Save), undefined); assert.ok(!leaveAjar(4242)); assert.equal(G.ajar.length, 0); void wedgeOf;
});

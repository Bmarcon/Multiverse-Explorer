// Where a door brings you back to, what you look like, and two people wanting to speak at once.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { COAT, HAIR, chosen, paints } from '../src/content/wardrobe.ts';
import { dress, parts } from '../src/engine/hue.ts';
import { useProp } from '../src/game/interact.ts';
import { Turns } from '../src/ui/turns.ts';
import { G, P, S, clicks, finish, heard, reload, stand, start } from './help/play.ts';

const near = (a: { x: number; y: number }, b: { x: number; y: number }, d = 1) => Math.hypot(a.x - b.x, a.y - b.y) <= d;
/** Somewhere with room to stand, a good way from the landing. */
const spot = () => { const m = G.map; for (let r = 260; r < 700; r += 40) for (let a = 0; a < 6.2; a += 0.5) { const q = { x: Math.round(m.spawn.x + Math.cos(a) * r), y: Math.round(m.spawn.y + Math.sin(a) * r) }; if (q.x > 60 && q.y > 60 && q.x < m.pw - 60 && q.y < m.ph - 60 && !m.blocked(q.x, q.y, 14) && !m.wet(q.x, q.y)) return q; } throw new Error('nowhere to stand'); };

// ---- back where you were ---------------------------------------------------------------------------------------------
test('a door back to a world opens where you were standing when you left it', async () => {
  for (const n of [42, 7, 1001, 1060]) {
    start(n); const q = spot(); stand(q); await finish(P.travel(P.GARAGE)); assert.equal(G.kind, 'garage'); await finish(P.travel(n));
    assert.equal(G.seed, n); assert.ok(near(G.player, q, 64), `${n}: ${G.player.x},${G.player.y} is not ${q.x},${q.y}`); assert.ok(!G.map.blocked(G.player.x, G.player.y, 5.6), String(n));
  }
});
test('by way of somewhere else, and with the game closed in between, it still does', async () => {
  start(42); const a = spot(); stand(a); await finish(P.travel(7)); const b = spot(); stand(b); await finish(P.travel(P.GARAGE)); await reload();
  await finish(P.travel(42)); assert.ok(near(G.player, a, 64)); await finish(P.travel(7)); assert.ok(near(G.player, b, 64));
});
test('the first time anywhere, you’re at the landing', async () => { start(42); await finish(P.travel(7)); assert.ok(near(G.player, G.map.spawn, 40)); });
test('leave from inside a house and you’re back at its door', async () => {
  start(42); const b = G.map.buildings[0]!; P.enterRoom(b); assert.equal(G.kind, 'interior'); const back = { ...G.inside!.back }; await finish(P.travel(P.GARAGE)); await finish(P.travel(42)); assert.equal(G.kind, 'world'); assert.ok(near(G.player, back, 64));
});
test('lose a fight and you start from the landing next time', async () => {
  start(42); stand(spot()); await finish(P.travel(P.GARAGE)); await finish(P.travel(42)); stand(spot()); await finish(P.die()); assert.notEqual(G.seed, 42); await finish(P.travel(42)); assert.ok(near(G.player, G.map.spawn, 40), 'came back to where they fell');
});
test('the Citadel remembers too, and counts the visit', async () => {
  const s = start(P.CITADEL), q = G.map.nearestFree(G.map.spawn.x + 120, G.map.spawn.y - 60, 8); stand(q); const n = Number(s.story.visits); await finish(P.travel(P.GARAGE)); await finish(P.travel(P.CITADEL)); assert.ok(near(G.player, q, 64)); assert.equal(Number(s.story.visits), n + 1);
});
test('the garage has a ring of its own', async () => { start(P.GARAGE); const q = { x: G.player.x, y: G.player.y }; stand({ x: q.x + 60, y: q.y }); await finish(P.travel(42)); assert.equal(G.save.worlds[P.GARAGE]?.left, undefined); await finish(P.travel(P.GARAGE)); start(P.GARAGE); });
test('if something’s standing there now, you’re put beside it, and a spot that isn’t one is forgotten', async () => {
  const s = start(42); stand(spot()); await finish(P.travel(P.GARAGE));
  for (const l of [[-900, -900], [1e9, 5], [0, 0]] as [number, number][]) { S.delta(s, 42).left = l; await finish(P.travel(42)); const p = G.player; assert.ok(p.x > 0 && p.y > 0 && p.x < G.map.pw && p.y < G.map.ph && !G.map.blocked(p.x, p.y, 5.6), `${l} left you at ${p.x},${p.y}`); await finish(P.travel(P.GARAGE)); }
  for (const l of ['x', [1], [1, null], { x: 1 }, [1, 2, 3]]) { const raw = JSON.parse(S.encode(s)); raw.worlds[42].left = l; assert.equal(S.decode(JSON.stringify(raw))!.worlds[42]!.left, undefined, JSON.stringify(l)); }
});

// ---- hair and coat ---------------------------------------------------------------------------------------------------
test('hair and coat are written down, and only if they aren’t the usual', async () => {
  let s = start(42); S.tint(s, 'pink', 'navy'); s = await reload(); assert.deepEqual([s.hair, s.coat], ['pink', 'navy']); S.tint(s, 'brown', 'white'); assert.ok(!('hair' in s) && !('coat' in s));
  const raw = JSON.parse(S.encode(s)); Object.assign(raw, { hair: 'plaid', coat: { a: 1 } }); const t = S.decode(JSON.stringify(raw))!; assert.ok(!('hair' in t) && !('coat' in t));
  const old = S.decode(readFileSync(new URL('./fixtures/save-1.4.0.json', import.meta.url), 'utf8'))!; assert.deepEqual(paints(old), { hair: undefined, coat: undefined });
});
test('every colour has a name of its own and something to paint with', () => { for (const l of [HAIR, COAT]) { assert.equal(new Set(l.map((q) => q.id)).size, l.length); assert.equal(l[0]!.to, undefined); for (const q of l.slice(1)) { assert.ok(q.to!.every((n) => n >= 0 && n <= 255)); assert.equal(chosen(l, q.id), q.id); } } });
test('paint goes on the hair and the coat, and not on the skin, the scarf or the boots', () => {
  const W = 20, H = 40, a = new Uint8ClampedArray(W * H * 4), put = (y0: number, y1: number, c: number[]) => { for (let y = y0; y < y1; y++) for (let x = 4; x < 16; x++) a.set([...c, 255], (y * W + x) * 4); }, at = (y: number) => [...a.slice((y * W + 10) * 4, (y * W + 10) * 4 + 3)];
  const SKIN = [240, 184, 140], SCARF = [28, 120, 112], BOOT = [96, 52, 30]; put(2, 10, [104, 58, 32]); put(10, 15, SKIN); put(15, 17, SCARF); put(17, 32, [240, 232, 222]); put(32, 38, BOOT);
  const p = parts(a, W, false); assert.equal(p[5 * W + 10], 1); assert.equal(p[20 * W + 10], 2); dress(a, W, false, [220, 106, 156], [68, 96, 156]);
  assert.ok(at(5)[2]! > at(5)[1]!, 'pink hair'); assert.ok(at(20)[2]! > at(20)[0]! + 40, 'navy coat'); assert.deepEqual(at(12), SKIN); assert.deepEqual(at(16), SCARF); assert.deepEqual(at(35), BOOT);
  const b = a.slice(); dress(b, W, false); assert.deepEqual([...b], [...a]);
});

// ---- one at a time ---------------------------------------------------------------------------------------------------
const later = () => new Promise((r) => setTimeout(r, 5));
test('two scenes that want the box take turns, and neither is left waiting', async () => {
  const T = new Turns(), up: string[] = []; let press: () => void = () => {}; const say = (t: string) => T.take((ok) => { up.push(t); press = ok; }), ends: string[] = [];
  const one = async () => { await say('a1'); await say('a2'); ends.push('a'); T.drop(); }, two = async () => { await say('b1'); await say('b2'); ends.push('b'); T.drop(); };
  void one(); void two(); for (let i = 0; i < 6; i++) { await later(); const p = press; press = () => {}; p(); } await later(); assert.deepEqual(up, ['a1', 'a2', 'b1', 'b2']); assert.deepEqual(ends, ['a', 'b']);
});
test('if the box is shut on somebody, the next one still gets it', async () => { const T = new Turns(); let got = false; void T.take(() => {}); void T.take(() => { got = true; }); assert.ok(!got); T.drop(); await later(); assert.ok(got); });
test('a keepsake with a message in it says so after you’ve picked it up, and then lets you go', async () => {
  for (const pick of ['Shut it', 'Read it']) {
    const s = start(42), q = { id: '42:p0', seed: 42, who: 'p0', whoName: 'A', kind: 'find', twist: 'read', title: 'T', text: '', goal: '', need: 1, have: 0, state: 'active', reward: { credits: 0, items: [], rel: 0, fame: 0 } } as unknown as S.Quest; s.quests = [q];
    const p = G.map.add({ sprite: 'pr_common_14', x: G.player.x, y: G.player.y + 14, bw: 0, bh: 0, kind: 'clue', tag: 'find:p0', label: 'Worn keepsake', data: { find: q.id } });
    // Somebody reading takes their time, and nothing else may be said while they do.
    const { say, choose } = G.ui; let open = 0; const alone = <T>(f: () => Promise<T>) => async () => { assert.equal(open++, 0, 'said on top of something'); for (let i = 0; i < 12; i++) await new Promise((r) => setImmediate(r)); open--; return f(); };
    G.ui.say = (...a) => alone(() => say(...a))(); G.ui.choose = (...a) => alone(() => choose(...a))();
    try { clicks.splice(0, 9, pick); await finish(useProp(p)); } finally { Object.assign(G.ui, { say, choose }); }
    assert.equal(G.busy, 0, pick); assert.equal(q.turned, pick === 'Read it' ? 2 : 1); assert.equal(heard.length, pick === 'Read it' ? 2 : 1); assert.equal(q.state, 'ready');
  }
});

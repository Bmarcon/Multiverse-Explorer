// A long record is told in fewer words, and it has to go on meaning the same thing.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { P, S, start } from './help/play.ts';
import { Rng } from '../src/engine/rng.ts';
import { DEED_MAX, changes, did, isDeed, mood, standing, type Deed, type DeedKind } from '../src/game/deeds.ts';

type Act = [k: DeedKind, day: number, x?: string];
/** The record as the game keeps it, and the whole of it as it was. */
function lived(l: Act[], seed = 1000): { kept: Deed[]; all: Deed[]; d: S.WorldDelta } {
  const s = start(P.GARAGE), all: Deed[] = []; delete s.worlds[seed];
  for (const [k, d, x] of l) { s.clock = d * S.DAY; did(s, seed, k, x, d); const e = all.find((q) => q.k === k && q.x === x && Math.floor(q.d) === Math.floor(d)); if (e) e.n = (e.n ?? 1) + 1; else all.push({ k, d, ...(x ? { x } : {}) }); }
  const d = S.decode(S.encode(s))!.worlds[seed]!; assert.deepEqual(d.deeds, s.worlds[seed]!.deeds, 'a reload changed the record'); assert.ok(d.deeds!.length <= DEED_MAX); return { kept: d.deeds!, all, d };
}
const each = (from: number, to: number, f: (d: number) => Act): Act[] => Array.from({ length: to - from + 1 }, (_, i) => f(from + i));

test('two attacks on two days are still two days after three weeks of camping', () => {
  const l: Act[] = [['attack', 1, 'p0'], ['attack', 2, 'p0'], ...each(3, 25, (d) => ['camp', d])];
  for (let n = 2; n <= l.length; n++) { const { kept, all } = lived(l.slice(0, n)); assert.equal(standing(all), 'feared'); assert.equal(standing(kept), 'feared', `not on day ${n}`); assert.deepEqual(mood(kept, n), mood(all, n), `day ${n}`); }
  const { kept, d } = lived(l), folk = [{ id: 'p0' }, { id: 'p1' }]; assert.equal(kept.filter((q) => q.k === 'attack').reduce((n, q) => n + (q.n ?? 1), 0), 2); assert.equal(changes(d, 25, folk).find((c) => c.k === 'fear')!.lvl, 3); assert.equal(changes(d, 25, []).find((c) => c.k === 'camp')!.days, 22, 'the camp is as old as the first night in it');
});
test('attack after attack on the same person, for a month', () => { const { kept, all } = lived(each(1, 30, (d) => ['attack', d, 'p0'])); assert.equal(standing(kept), 'feared'); assert.deepEqual(mood(kept, 30), mood(all, 30)); assert.deepEqual(mood(kept, 33), mood(all, 33)); });
test('one bad day stays one bad day, however long the rest is', () => { const { kept } = lived([['attack', 1.1, 'p0'], ['attack', 1.2, 'p1'], ['attack', 1.3, 'p2'], ...each(3, 40, (d) => ['camp', d])]); assert.equal(standing(kept), 'wary'); });
test('everybody you hurt is counted', () => { const l: Act[] = [...Array.from({ length: 14 }, (_, i): Act => ['attack', 1 + i, 'p' + i]), ...Array.from({ length: 14 }, (_, i): Act => ['theft', 20 + i, 'p' + i])], { kept, all } = lived(l); assert.equal(kept.reduce((n, q) => n + (q.n ?? 1), 0), 28); assert.equal(standing(kept), standing(all)); assert.deepEqual(mood(kept, 34), mood(all, 34)); });
test('three dead are three dead, and the last graves are still theirs', () => { const { kept, d } = lived([['kill', 1, 'p0'], ['kill', 1.2, 'p1'], ['kill', 1.4, 'p2'], ...each(2, 40, (d) => ['camp', d])]); assert.equal(standing(kept), 'feared'); assert.deepEqual(changes(d, 41, [{ id: 'p0' }, { id: 'p1' }, { id: 'p2' }, { id: 'p3' }]).filter((c) => c.k === 'grave').map((c) => c.x), ['p2', 'p1']); });
test('kindness goes on counting for what it did', () => {
  const l: Act[] = [['raid', 1], ['raid', 4], ['raid', 9], ['raid', 14], ['cart', 2], ['mend', 3], ['task', 5, 'p1'], ['task', 6, 'p2'], ['attack', 7, 'p3'], ...each(15, 45, (d): Act => [d % 2 ? 'camp' : 'respect', d, d % 2 ? undefined : 'g' + d])], { kept, all, d } = lived(l);
  assert.equal(standing(all), 'hero'); assert.equal(standing(kept), 'hero'); assert.deepEqual(mood(kept, 46), mood(all, 46)); assert.equal(changes(d, 46, [{ id: 'p1' }]).find((c) => c.k === 'watch')!.days, 32, 'the last raid is the one the watch dates from');
});
test('making up for it is not forgotten either', () => { const l: Act[] = [['attack', 1, 'p0'], ['attack', 2, 'p0'], ['amend', 3, 'p0'], ['amend', 4, 'p0'], ...each(5, 40, (d) => ['camp', d])], { kept, all } = lived(l); assert.equal(standing(kept), standing(all)); assert.deepEqual(mood(kept, 41), mood(all, 41)); });
test('any life at all: the short record says what the long one does', () => {
  const kinds: DeedKind[] = ['task', 'task', 'raid', 'raidlost', 'cart', 'rob', 'mend', 'scrap', 'theft', 'fright', 'attack', 'kill', 'spare', 'amend', 'guardian', 'camp', 'camp', 'respect']; let off = 0, n = 0;
  for (let k = 0; k < 400; k++) { const r = new Rng(k), L = r.int(26, 70), some = r.shuffle([...kinds]).slice(0, r.int(2, 9)); let t = 1; const l: Act[] = Array.from({ length: L }, () => { t += r.pick([0, 0.1, 0.4, 1, 2]); const q = r.pick(some); return [q, Math.round(t * 100) / 100, ['raid', 'raidlost', 'cart', 'rob', 'mend', 'scrap', 'camp', 'guardian'].includes(q) ? undefined : 'p' + r.int(0, 5)]; });
    const { kept, all } = lived(l); assert.equal(standing(kept), standing(all), `life ${k}`); const a = mood(kept, t + 0.5), b = mood(all, t + 0.5); n++; if (a.fear !== b.fear || a.hero !== b.hero) off++; assert.ok(Math.abs(a.fear - b.fear) <= 1 && Math.abs(a.hero - b.hero) <= 1, `life ${k}: ${JSON.stringify([a, b])}`); }
  assert.ok(off <= n * 0.02, `${off} of ${n} feel a step different`);
});
test('the new parts of a record are checked like the rest', () => { assert.ok(isDeed({ k: 'attack', d: 1, to: 4, n: 2, c: 2 })); for (const q of [{ k: 'attack', d: 1, to: 'x' }, { k: 'attack', d: 1, to: NaN }, { k: 'raid', d: 1, c: 'x' }, { k: 'raid', d: 1, c: -1 }]) assert.ok(!isDeed(q)); });

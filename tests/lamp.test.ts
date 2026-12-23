// The Lamp-Eater can be led the long way round. However many places it has been shown, where it settled and what you were paid for it are never forgotten.
import test from 'node:test';
import assert from 'node:assert/strict';
import { G, P, S, reload, start, stand, talk, tick } from './help/play.ts';
import { settle } from './help/walk.ts';
import { owing, take } from '../src/story/hunts/index.ts';
import { HUNT } from '../src/story/hunts/lib.ts';
import { bright } from '../src/story/hunts/two.ts';
import { profile } from '../src/world/profile.ts';

const N = (r: S.MystRec, k: string) => Number(r.d[k] ?? 0), ott = () => G.actors.find((a) => a.person?.id === 'ott' && !a.gone)!;
const lamp = () => G.save.hunts!.lamp!;
function following(): S.MystRec { const s = start(P.GARAGE); s.act = 3; s.story.nine = s.story.wait = s.story.gun = 1; s.fame = 900; s.up.scan1 = 1 as never; s.clock = 30 * S.DAY + 700; const r = take(HUNT.lamp!, s)!; r.d.lead = 1; return r; }
/** Worlds it would not like, each one new. The way in is what counts, so that is all that is done there. */
function detour(k: number, from = 1000): void { for (let i = 0, n = from; i < k; n++) if (!bright(profile(n)) && !profile(n).rare && !profile(n).secret && n !== N(lamp(), 'a')) { G.seed = n; G.kind = 'world'; G.prof = profile(n); P.enterWorld(n); i++; } }
async function home(): Promise<number> { const h = N(lamp(), 'hint'); assert.ok(h, 'nobody said where'); P.enterWorld(h); for (const w of G.map.groups) w.r = 0; stand({ x: G.map.spawn.x + 200, y: G.map.spawn.y }); G.combatT = 0; for (let i = 0; i < 5; i++) tick(0.1); await settle(); assert.equal(lamp().done, 'led'); return h; }
const things = () => [G.save.credits, S.countAll(G.save, 'rift') + S.owed(G.save, 'rift'), lamp().done, lamp().d.home, lamp().d.paid, G.save.helped];

for (const [k, when] of [[20, 'after'], [20, 'before'], [50, 'after'], [50, 'before']] as const) test(`${k} detours, and the game closed ${when} the money is collected`, async () => {
  following(); detour(k); assert.equal(N(lamp(), 'tries'), k); const h = await home(); assert.equal(lamp().d.home, h);
  if (when === 'before') { for (let i = 0; i < 2; i++) { const was = things(); await reload(); assert.deepEqual(things(), was); assert.equal(owing().length, 1, 'the reward was forgotten'); } }
  P.enterCitadel(); const c = G.save.credits; await talk(ott(), 'About the Lamp-Eater'); assert.equal(G.save.credits, c + 360); assert.equal(owing().length, 0);
  const was = things(); for (let i = 0; i < 2; i++) { await reload(); assert.deepEqual(things(), was); assert.equal(lamp().d.a, N(lamp(), 'a')); assert.equal(owing().length, 0, 'Ott would pay twice'); assert.ok((lamp().been?.length ?? 0) <= S.BEEN_MAX); assert.ok(Object.keys(lamp().d).length < 10); }
});
test('a detour is only counted once, and still is after a reload', async () => { following(); detour(3); assert.equal(N(lamp(), 'tries'), 3); await reload(); detour(3); assert.equal(N(lamp(), 'tries'), 3); });
/** What 1.4.0 wrote: every world it had been shown, in among everything else. */
const old = (k: number, more: Record<string, number>): S.Save => { const s = start(P.GARAGE), d: Record<string, number> = { a: 4321, lead: 1 }; for (let i = 0; i < k; i++) d['x' + (1000 + i)] = 1; Object.assign(d, { tries: k, hint: 5555 }, more); s.hunts = { lamp: { at: 90, day: 9, found: ['drank', 'hintc'], done: 'led', d } }; return S.decode(S.encode(s))!; };
test('a 1.4 file that still says it was paid goes on saying so', () => { const s = old(40, { home: 5555, paid: 1 }); G.save = s; assert.deepEqual(s.hunts!.lamp!.d, { a: 4321, lead: 1, tries: 40, hint: 5555, home: 5555, paid: 1 }); assert.equal(s.hunts!.lamp!.been!.length, S.BEEN_MAX); assert.equal(s.hunts!.lamp!.been![S.BEEN_MAX - 1], 1039); assert.equal(owing(s).length, 0); assert.deepEqual(S.decode(S.encode(s)), s); });
test('a 1.4 file that has already lost it is not guessed about', () => { const s = old(20, {}); assert.equal(s.hunts!.lamp!.d.paid, undefined); assert.equal(s.hunts!.lamp!.d.home, undefined); assert.equal(s.hunts!.lamp!.done, 'led'); assert.equal(owing(s).length, 1); assert.deepEqual(S.decode(S.encode(s)), s); });
test('numbers crossed off a list stay with the list', () => { const s = start(P.GARAGE); s.hunts = { quill: { at: 1, day: 1, found: [], d: { t: 1003, n0: 1001, n1: 1003, x: 'frost', x1001: 1 } } }; const r = S.decode(S.encode(s))!.hunts!.quill!; assert.deepEqual(r.d, s.hunts.quill!.d); assert.equal(r.been, undefined); });

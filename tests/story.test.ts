// The parts of the story that are bookkeeping: promises, proof, gifts and who is in the last pictures.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import * as S from '../src/game/state.ts';
import { EV, EV_TEXT, evidenceText, type EvidenceKey } from '../src/content/evidence.ts';
import { FAVOURS, NAMED_FAVOURS } from '../src/content/favours.ts';
import { DISPUTES, GREY_RUMOURS, LOCAL_JOBS, LONELY_LOGS, MONOLITH, QUEST_TEXT } from '../src/content/voices.ts';
import { CARRIAGES, FIRESIDE, FORTUNES, PLINTHS, STATUES, TRAVELLERS } from '../src/content/sights.ts';
import { ECHOES, LIT_LINES, LIT_MILE } from '../src/content/events.ts';
import { G } from '../src/game/game.ts';
import { favourOf } from '../src/game/favours.ts';
import { canRing, quietSeed } from '../src/game/relight.ts';
import { epilogueCards } from '../src/story/after.ts';
import { profile } from '../src/world/profile.ts';

const fresh = () => S.newSave(0, 'Test', 'hero', 123);
const hold = (s: S.Save, seed: number, id: string) => { S.mem(S.delta(s, seed), id).anchor = true; };

test('evidence written by older saves is kept, counted once and shown in the new words', () => {
  const old = ['He was bitten by a dog, and wept while Dr. Maren stitched him.', 'A crate of 411 dog collars on Cinder Key. All the same name.', 'The machine he left with the Moss Choir feeds on voices. It started when he came.', 'Halden went quiet nine days after he came. Its dog lived, and waited, and is fine.', 'The blood in the vial is mine.', 'Every silent world lies on his route. The ones he never reached still sing.'];
  assert.deepEqual(Object.values(EV), old);
  for (const k of Object.keys(EV) as EvidenceKey[]) { assert.equal(evidenceText(EV[k]), EV_TEXT[k]); assert.notEqual(EV_TEXT[k], EV[k]); }
  assert.equal(evidenceText('Something nobody wrote.'), 'Something nobody wrote.');
});
test('an old save always still has a way to hand Ixi the sample', () => {
  const old = (f: (s: S.Save) => void) => { const s = fresh(); s.story.ixi = 1; s.evidence.push(EV.bite); f(s); return S.decode(S.encode(s))!; };
  assert.equal(old(() => {}).story.vial, 1);
  const kept = old((s) => S.give(s, 'vial', 1)); assert.equal(kept.story.vial, undefined); assert.equal(S.count(kept, 'vial'), 1);
  const shelf = old((s) => { s.locker.push({ id: 'vial', n: 1 }, { id: 'screws', n: 3 }); }); assert.equal(S.count(shelf, 'vial'), 1); assert.deepEqual(shelf.locker, [{ id: 'screws', n: 3 }]);
  const early = fresh(); early.story.ixi = 1; assert.equal(S.decode(S.encode(early))!.story.vial, undefined, 'met before Hollowmere');
});
test('promises are counted by world, and a death takes one away', () => {
  const s = fresh();
  for (const [n, id] of [[3, 'ilse'], [3, 'pip'], [47, 'mirela'], [112, 'oom'], [2600, 'juno'], [-1, 'dot']] as const) hold(s, n, id);
  assert.equal(S.pledgedWorlds(s), 5);
  hold(s, 1060, 'p0'); assert.equal(S.pledgedWorlds(s), 6);
  S.mem(S.delta(s, 47), 'mirela').dead = true; assert.equal(S.pledgedWorlds(s), 5);
  // Somebody who moved to the Citadel still answers for where they came from.
  hold(s, -2, 'm1060_p0'); assert.equal(S.pledgedWorlds(s), 5);
  S.mem(S.delta(s, 3), 'ilse').dead = true; assert.equal(S.pledgedWorlds(s), 5, 'Pip still holds the line at Hollowmere');
});
test('a gift that does not fit is owed, and is handed over exactly once', () => {
  const s = fresh();
  S.give(s, 'null', 100); while (S.stash(s, 'null', 10) === 0);
  assert.equal(S.deliver(s, 'anchor', 1), 1); assert.equal(S.owed(s, 'anchor'), 1); assert.equal(S.countAll(s, 'anchor'), 0);
  assert.equal(S.deliver(s, 'anchor', 0), 1);
  s.bag[0] = null;
  assert.equal(S.deliver(s, 'anchor', 0), 0); assert.equal(S.countAll(s, 'anchor'), 1);
  assert.equal(S.deliver(s, 'anchor', 0), 0); assert.equal(S.countAll(s, 'anchor'), 1); assert.equal(S.owed(s, 'anchor'), 0);
});
test('four friends have their own favour, and one already promised keeps its words', () => {
  const c = (story: string, traits: string[], more: Partial<S.Companion> = {}) => ({ seed: 3, id: story, story, traits, ...more }) as S.Companion;
  for (const [id, t] of [['runa', 'proud'], ['sable', 'bitter'], ['thessaly', 'curious'], ['juno', 'paranoid']] as const) {
    const f = NAMED_FAVOURS[id]!, base = FAVOURS[t]; assert.deepEqual([f.want, f.spot, f.gift], [base.want, base.spot, base.gift]);
    assert.equal(favourOf(c(id, [t])), f); assert.equal(favourOf(c(id, [t], { favour: 88 })), base); assert.equal(favourOf(c(id, [t], { gift: f.gift })), base); assert.equal(favourOf(c(id, [t], { favour: 88, named: true })), f);
  }
});
test('the next silent world is always one that can be answered', () => {
  for (let born = 1; born <= 12; born++) {
    const s = S.newSave(0, 'Test', 'hero', born * 7919); S.retune(s); G.save = s; s.story.ending = 'walk';
    const seen = new Set<number>();
    for (let i = 0; i < 6; i++) { const n = quietSeed(); assert.ok(canRing(n), String(n)); assert.equal(quietSeed(), n); assert.ok(!seen.has(n)); assert.ok(profile(n, s.zero).people === 0); seen.add(n); s.lit.push(n); }
    s.story.ringing = 808; assert.notEqual(quietSeed(), 808, 'Halden is never the one that rings');
  }
});
test('the last pictures never show somebody who is not there', () => {
  for (const end of ['answered', 'walk', 'stay']) for (const ally of [0, 1]) for (const crumb of [false, true]) for (const juno of [false, true]) {
    const s = fresh(); G.save = s; s.dog = crumb; Object.assign(s.story, { route: 1, choir: 'third', pipHow: 'none', greyAlly: ally, greyHome: ally && end === 'answered' ? 1 : 0, ending: end });
    if (juno) S.mem(S.delta(s, 2600), 'juno').dead = true;
    const L = epilogueCards(s, end), names = L.map((c) => c.name), all = L.map((c) => c.t).join('\n');
    assert.equal(names.includes('The man on the sofa'), !!(ally && end === 'answered')); assert.equal(names.includes('Crumb'), crumb); assert.ok(!names.includes('Juno Azar') || !juno);
    if (end === 'walk' || !ally) assert.ok(!names.includes('Grey'), end); assert.ok(!/undefined|[{}*]| \/ /.test(all), all);
  }
});
test('tables keep the sizes that decide who says what', () => {
  assert.deepEqual([DISPUTES, GREY_RUMOURS, LONELY_LOGS, MONOLITH, CARRIAGES, FIRESIDE, FORTUNES, PLINTHS, STATUES.other, TRAVELLERS, ECHOES, LIT_LINES].map((x) => x.length), [16, 12, 16, 15, 8, 13, 12, 10, 5, 6, 5, 8]);
  assert.deepEqual(Object.keys(LIT_MILE).map(Number), [1, 3, 6, 10, 15, 25]);
  for (const t of Object.values(QUEST_TEXT)) assert.equal(t.ask.length, 2);
  for (const [k, j] of Object.entries(LOCAL_JOBS)) { assert.match(k, /^\d+:[a-z]+$/); for (const t of [j.title, j.ask, j.done]) assert.ok(t && !/[{}]/.test(t.replace('{item}', '')), k); }
});
test('nothing on screen is left over from the page it was written on', () => {
  const glyphs = /[^\n\x20-\x7e’‘“”…—–·×é•]/u, bad: string[] = [];
  const walk = (d: string): string[] => readdirSync(d, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? walk(join(d, e.name)) : e.name.endsWith('.ts') ? [join(d, e.name)] : []));
  for (const f of ['content', 'story', 'game', 'world', 'ui'].flatMap((d) => walk(join(import.meta.dirname, '../src', d)))) readFileSync(f, 'utf8').split('\n').forEach((l, i) => {
    if (/^\s*(\/\/|\/?\*)/.test(l)) return;
    if (l.includes("h('details', { class: 'keys' }")) return;                          // the table of controls really does say "Tab / M"
    for (const [, t] of l.matchAll(/'((?:[^'\\]|\\.)*)'/g)) if (glyphs.test(t!) || / \/ [A-Z“]|\*\*|__/.test(t!)) bad.push(`${f}:${i + 1} ${t!.slice(0, 80)}`);
  });
  assert.deepEqual(bad, []);
});

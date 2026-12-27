// A letter is never sent to the one house in the multiverse with nobody in it.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { G, P, Q, S, reload, start, talk } from './help/play.ts';
import { mend } from '../src/game/session.ts';
import { roster } from '../src/game/places.ts';
import { letterFor, makePeople, steady } from '../src/world/people.ts';
import { generate } from '../src/world/gen.ts';
import { odd, profile } from '../src/world/profile.ts';

const BORN = 1798000464443, FROM = 1002, ZERO = 20897;
const letters = (s: S.Save) => S.countAll(s, 'letter') + S.owed(s, 'letter');
/** What a save from 1.4.0 has if they said yes. */
function carrying(end?: string): S.Save {
  const s = start(FROM, 0, BORN); assert.equal(s.zero, ZERO); if (end) { s.act = 6; Object.assign(s.story, { ending: end, zeroStage: 'over' }); const d = S.delta(s, ZERO); d.visits = 1; }
  const p = G.people.find((q) => q.id === 'p1')!, { q } = Q.offer({ ...p, quest: { kind: 'courier', seed: ZERO } })!; Q.accept(q); assert.equal(q.toSeed, ZERO); assert.match(q.goal, /20897/); assert.match(q.text, /20897/); assert.equal(letters(s), 1); return s;
}
for (const end of [undefined, 'answered', 'walk', 'stay']) test(`with ${end ? `the ending “${end}”` : 'the story still going'}`, async () => {
  const s = start(FROM, 0, BORN); if (end) { s.act = 6; Object.assign(s.story, { ending: end, zeroStage: 'over' }); } P.enterWorld(FROM); const p = G.people.find((q) => q.id === 'p1')!; assert.equal(p.quest!.kind, 'courier'); assert.notEqual(p.quest!.seed, ZERO); const to = p.quest!.seed!; assert.ok(roster(to).length); assert.ok(!odd(to)); assert.equal(profile(to).state, profile(ZERO).state);
  carrying(end); for (let i = 0; i < 3; i++) await reload(); const q = G.save.quests.find((x) => x.kind === 'courier')!; assert.equal(q.toSeed, to, 'a saved letter and a new one disagree'); assert.equal(q.state, 'active'); assert.equal(q.goal, `Deliver the letter on ${to}`); assert.ok(q.text.includes(`orld ${to}`) && !q.text.includes(String(ZERO)), q.text); assert.equal(letters(G.save), 1);
  P.enterWorld(to); const a = G.actors.find((x) => x.person && !x.person.from && Q.receives({ seed: to, id: x.person.id }, to))!; assert.ok(a, 'nobody there to take it'); a.hidden = false; await talk(a, 'A letter came through', 'Goodbye'); assert.equal(letters(G.save), 0); assert.equal(G.save.quests.find((x) => x.kind === 'courier')!.state, 'ready');
});
test('a letter that was lost, or that there are two of, comes back as one', () => { for (const n of [0, 3]) { const s = carrying(); S.take(s, 'letter', 9); if (n) S.give(s, 'letter', n); mend(s); assert.equal(letters(s), 1); assert.notEqual(s.quests[0]!.toSeed, ZERO); } });
test('letters that were never going there are left alone', () => { const s = start(FROM, 0, 77); P.enterWorld(FROM); const p = G.people.find((q) => q.id === 'p1')!; assert.equal(p.quest!.seed, ZERO, 'in anybody else’s game that is an ordinary town'); Q.accept(Q.offer(p)!.q); const was = JSON.stringify(s.quests); mend(s); assert.equal(JSON.stringify(s.quests), was); });
test('nothing about the world itself has moved', () => { const p = profile(FROM), raw = makePeople(p, generate(p)); assert.equal(raw.find((q) => q.id === 'p1')!.quest!.seed, ZERO); assert.deepEqual(steady(makePeople(p, generate(p))), steady(makePeople(p, generate(p)), 55555)); assert.equal(letterFor(ZERO, 55555), ZERO); });

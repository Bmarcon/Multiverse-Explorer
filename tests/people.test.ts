// One person is one person, wherever they are standing.
import test from 'node:test';
import assert from 'node:assert/strict';
import { G, P, S, finish, heard, menu, reload, start, talk, toasts } from './help/play.ts';
import type { Actor } from '../src/game/actor.ts';
import { crewOf, enlist, sendHome, settle, tied } from '../src/game/crew.ts';
import { activeCompanion, checkYield, assault, makeFolk } from '../src/game/folk.ts';
import { favourOf, favourSpot } from '../src/game/favours.ts';
import { accept, offer } from '../src/game/quests.ts';
import { join } from '../src/game/talk.ts';
import { kill } from '../src/game/combat.ts';

const at = (id: string): Actor => G.actors.find((a) => a.person?.id === id && !a.ally) ?? makeFolk(G.people.find((p) => p.id === id)!, 200, 200);
const trust = (id: string, n = 90) => { const a = at(id); a.mem!.rel = n; a.mem!.met = true; return a; };
const bring = async (seed: number, id: string) => { P.enterWorld(seed); trust(id); await talk(at(id), 'Come with me'); };
const crew = (s: S.Save) => s.crew.map((c) => `${c.seed}:${c.id}`);
const inGarage = (name: string) => G.actors.filter((a) => a.person?.name === name).length;

test('E1 · somebody who is with you is never asked to join again', async () => {
  let s = start(42); const name = G.people[0]!.name; await bring(42, 'p0'); assert.deepEqual(crew(s), ['42:p0']);
  P.enterWorld(7); const c = activeCompanion()!; assert.equal(c.person!.name, name); await talk(c); assert.ok(!menu.includes('Come with me'), menu.join('|'));
  join(c); join(c); assert.deepEqual(crew(s), ['42:p0']); s = await reload(); P.enterGarage(); assert.equal(inGarage(name), 1);
});
test('E1 · two different people may share a name and an id', async () => {
  const s = start(42); await bring(42, 'p0'); P.enterWorld(7); const b = trust('p0'); b.person!.name = s.crew[0]!.name; b.person!.canJoin = true; await talk(b, 'Come with me'); assert.deepEqual(crew(s), ['42:p0', '7:p0']);
  P.enterGarage(); for (const a of G.actors.filter((x) => x.tag === 'crew')) assert.equal(`${crewOf(a)!.seed}:${crewOf(a)!.id}`, `${a.from!.seed}:${a.from!.id}`);
});
/** What the old game wrote when a companion was asked twice. */
const twice = async () => { const s = start(42); await bring(42, 'p0'); P.enterWorld(7); const c = s.crew[0]!; s.crew.push({ ...c, seed: 7, trips: 3 }); s.active = '7:p0'; const m = S.mem(S.delta(s, 7), 'p0'); m.rel = 12; m.met = true; m.away = true; m.card = JSON.stringify({ n: c.name, p: c.portrait, d: 3, j: '', t: [] }); return { s, name: c.name }; };
test('E1 · a save that already has the double gets one of them back', async () => {
  const { name } = await twice(); G.save.story['fire:7:p0'] = '[1]'; let s = await reload();
  assert.deepEqual(crew(s), ['42:p0']); assert.equal(s.active, '42:p0'); assert.equal(s.crew[0]!.trips! >= 3, true); assert.equal(s.story['fire:42:p0'], '[1]'); assert.equal(s.worlds[7]!.people.p0!.away, false); assert.equal(s.worlds[7]!.people.p0!.card, undefined);
  P.enterWorld(7); assert.ok(G.actors.some((a) => a.person?.id === 'p0' && !a.ally && a.person.name !== name), 'whoever lives there is home'); P.enterGarage(); assert.equal(inGarage(name), 1); s = await reload(); assert.deepEqual(crew(s), ['42:p0']);
});
test('E1 · the double keeps the favour that was finished', async () => { await twice(); const [a, b] = G.save.crew as [S.Companion, S.Companion]; a.favour = 900; G.save.marks[900] = `x ${a.name}`; b.favour = 901; b.gift = 'knot'; const s = await reload(); assert.deepEqual([s.crew.length, s.crew[0]!.gift, s.crew[0]!.favour, s.marks[900]], [1, 'knot', 901, undefined]); });
test('E1 · the first one was sent home, or settled, before anybody noticed', async () => {
  await twice(); sendHome(G.save, G.save.crew[0]!); let s = await reload(); assert.deepEqual(crew(s), ['42:p0']); assert.equal(s.worlds[42]!.people.p0!.away, true);
  const { name } = await twice(); const j = G.save.crew[1]!; settle(G.save, j); s = await reload(); assert.equal(s.worlds[7]!.people.p0!.moved, undefined); assert.deepEqual(crew(s), ['42:p0']); P.enterCitadel(); assert.equal(inGarage(name), 0); P.enterGarage(); assert.equal(inGarage(name), 1);
});
test('E1 · people the repair cannot place are left alone', async () => { const s0 = start(42); await bring(42, 'p0'); s0.crew.push({ ...s0.crew[0]!, seed: 7, name: 'Nobody Known' }); const s = await reload(); assert.equal(s.crew.length, 2); });

test('E2 · moving to the Citadel is a change of address', async () => {
  let s = start(42); await bring(42, 'p0'); const m = S.mem(S.delta(s, 42), 'p0'); m.anchor = true; settle(s, s.crew[0]!); s = await reload(); P.enterCitadel();
  let a = G.actors.find((x) => x.from?.seed === 42)!; assert.equal(a.mem, s.worlds[42]!.people.p0); assert.equal(S.pledgedWorlds(s), 1); assert.equal(s.worlds[-2]!.people.m42_p0, undefined);
  assault(a); kill(a, G.player); assert.equal(s.worlds[42]!.people.p0!.dead, true); assert.equal(S.pledgedWorlds(s), 0); s = await reload(); P.enterCitadel(); assert.equal(G.actors.some((x) => x.from?.seed === 42), false); P.enterWorld(42); assert.equal(G.actors.some((x) => x.person?.id === 'p0'), false); void a;
});
test('E2 · old Citadel copies fold into the person they always were', async () => {
  let s = start(42); await bring(42, 'p0'); settle(s, s.crew[0]!); S.mem(S.delta(s, 42), 'p0').anchor = true; Object.assign(S.mem(S.delta(s, -2), 'm42_p0'), { dead: true, rel: -60, grudge: true });
  s.story['guest:7'] = JSON.stringify({ id: 'p1', name: 'Q' }); Object.assign(S.mem(S.delta(s, -2), 'guest7'), { anchor: true, rel: 60 });
  s = await reload(); assert.equal(s.worlds[42]!.people.p0!.dead, true); assert.equal(s.worlds[7]!.people.p1!.anchor, true); assert.deepEqual(Object.keys(s.worlds[-2]!.people), []); assert.equal(S.pledgedWorlds(s), 1);
});
test('E2 · a visitor does not appear beside themselves', async () => {
  const s = start(42); s.lit.push(42); s.story['guest:42'] = JSON.stringify(G.people[0]); P.enterCitadel(); assert.equal(G.actors.filter((a) => a.from?.seed === 42).length, 1); await bring(42, 'p0'); P.enterCitadel(); assert.equal(G.actors.filter((a) => a.from?.seed === 42).length, 1);
});
test('E3 · mercy is given once', async () => {
  let s = start(42); const a = at('p0'); a.mem!.rel = 0; assault(a); a.hp = 1; checkYield(a); assert.equal(a.yielded, true); a.mem!.talkDay = S.day(s); const r = a.mem!.rel;
  await talk(a, 'Decide their fate', 'Spare them'); assert.equal(a.mem!.rel, r + 6); assert.deepEqual([a.yielded, a.team, a.aggro, a.def, a.strike, a.queue.length], [false, 'folk', false, undefined, undefined, 0]); assert.ok(a.hp > a.maxHp * 0.4);
  await talk(a); assert.ok(!menu.some((t) => /Decide their fate/.test(t)), menu.join('|')); s = await reload(); assert.equal(s.worlds[42]!.people.p0!.dead, undefined);
  const b = at('p0'); assault(b); b.hp = 1; checkYield(b); assert.equal(b.yielded, true, 'a new fight can end the same way');
});
test('E3 · the other answer still works', async () => { start(42); const a = at('p0'); assault(a); a.hp = 1; checkYield(a); await talk(a, 'Decide their fate', 'Kill them'); assert.equal(a.mem!.dead, true); assert.equal(a.dead, true); });
test('E4 · ten people can stand in the garage without standing on each other', () => {
  const s = start(P.GARAGE); for (let i = 0; i < 10; i++) s.crew.push({ seed: 42 + i, id: 'p0', name: 'C' + i, sprite: 'guard', portrait: 'guard', danger: 3, species: 'human', traits: ['warm', 'loyal'], job: 'guard', mood: 50, pitch: 1, story: i > 5 ? ['runa', 'sable', 'thessaly', 'juno'][i - 6] : undefined });
  Object.assign(s.story, { dotHere: 1, greyHome: 1 }); P.enterGarage(); const l = G.actors.filter((a) => a.person); assert.ok(l.length >= 11);
  for (const a of l) { if (a.tag === 'crew') assert.ok(!G.map.blocked(a.x, a.y, 8), `${a.person!.name} in a wall`); for (const b of l) if (a !== b) assert.ok(Math.hypot(a.x - b.x, a.y - b.y) >= 38, `${a.person!.name} and ${b.person!.name}`); }
});
test('E4 · six regulars at most, and the named friends always fit', async () => {
  const s = start(42); for (let i = 0; i < 6; i++) s.crew.push({ seed: 900 + i, id: 'p0', name: 'C' + i, sprite: 'guard', portrait: 'guard', danger: 3, species: 'human', traits: ['warm', 'loyal'], job: 'guard', mood: 50, pitch: 1 }); s.story.crewfix = 1;
  await bring(42, 'p0'); assert.equal(s.crew.length, 6); assert.ok(toasts.some((t) => /Six in the garage/.test(t))); P.enterWorld(3); join(at('runa')); assert.equal(s.crew.length, 7);
});
test('E5 · going home forgets nothing and pays nothing twice', async () => {
  let s = start(42); await bring(42, 'p0'); const c = s.crew[0]!; Object.assign(c, { trips: 4, lastTrip: 9, favour: 77 }); s.marks[77] = `Title · Go with ${c.name} to somewhere`; s.marks[78] = 'mine';
  sendHome(s, c); assert.deepEqual([s.marks[77], s.marks[78], s.active, S.wears(s, 'knot')], [undefined, 'mine', null, false]); s = await reload(); await bring(42, 'p0'); const d = s.crew[0]!; assert.deepEqual([d.trips! >= 4, d.favour, d.gift], [true, 77, undefined]); assert.match(s.marks[77]!, /Title/);
  d.gift = 'knot'; d.told = 'a'; delete s.marks[77]; assert.equal(S.wears(s, 'knot'), true); sendHome(s, d); assert.equal(S.wears(s, 'knot'), false); await bring(42, 'p0'); assert.equal(s.crew[0]!.gift, 'knot'); assert.equal(s.marks[77], undefined); assert.equal(s.crew.length, 1);
});
test('E5 · the arrow is only for the friend who is with you', async () => {
  const s = start(42); await bring(42, 'p0'); s.crew[0]!.favour = G.seed; G.map.pois.push({ ...G.map.pois[0]!, kind: favourOf(s.crew[0]!).want.poi! }); assert.ok(favourSpot()); s.active = null; assert.equal(favourSpot(), undefined);
});
test('F5 · a task follows the person who gave it, and the one it was for', async () => {
  let s = start(42), found = 0;
  for (let seed = 1; seed < 400 && found < 2; seed++) {
    if (G.profile(seed).authored) continue; P.enterWorld(seed); const giver = G.people.find((p) => p.quest?.kind === 'deliver'); if (!giver) continue; found++;
    for (const who of ['giver', 'receiver'] as const) {
      s = start(seed); const o = offer(G.people.find((p) => p.id === giver.id)!)!; accept(o.q); const to = o.q.to!, mover = who === 'giver' ? giver.id : to, p = G.people.find((x) => x.id === mover)!;
      const c = enlist(s, { seed, id: mover }, p); assert.equal(settle(s, c), true); s = await reload(); const q = s.quests[0]!; assert.match(q.goal, /at the Citadel/);
      if (who === 'giver') { P.enterWorld(seed); await talk(at(to), 'A parcel from'); assert.equal(q.state, 'ready'); P.enterCitadel(); await talk(G.actors.find((a) => a.from?.seed === seed)!, 'is done'); }
      else { P.enterCitadel(); await talk(G.actors.find((a) => a.from?.seed === seed)!, 'A parcel from'); assert.equal(q.state, 'ready'); P.enterWorld(seed); await talk(at(giver.id), 'is done'); }
      assert.equal(q.state, 'done'); assert.equal(S.countAll(s, 'parcel'), 0);
    }
  }
  assert.equal(found, 2);
});
test('F5 · nobody moves away in the middle of an accusation', () => { const s = start(42); const p = G.people[0]!, c = enlist(s, { seed: 42, id: p.id }, p); s.quests.push({ id: '42:p1', seed: 42, who: 'p1', whoName: '', kind: 'thief', title: '', text: '', goal: '', need: 1, have: 0, suspects: ['p0', 'p2', 'p3'], culprit: 'p2', state: 'active', reward: { credits: 0, items: [], rel: 0, fame: 0 } }); assert.ok(tied(s, c)); assert.equal(settle(s, c), false); assert.equal(s.crew.length, 1); s.quests[0]!.state = 'done'; assert.equal(settle(s, c), true); });
void finish; void heard;

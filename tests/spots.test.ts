// The map lists what you know about, and only that. Pick something and you’re pointed at it, from wherever you are, until you get there.
import test from 'node:test';
import assert from 'node:assert/strict';
import { G, P, S, finish, stand, start, tick } from './help/play.ts';
import { away, choose, spots } from '../src/game/spots.ts';
import { objective } from '../src/game/story.ts';
import { bound } from '../src/game/track.ts';
import { useProp } from '../src/game/interact.ts';

const key = (k: string) => spots().find((s) => s.key === k), here = () => Math.hypot(objective()!.x! - G.player.x, objective()!.y! - G.player.y);
test('a map shows the landmarks you’ve found and the people you’ve met, nearest first', () => {
  start(1004); const d = G.d!, m = G.map; assert.deepEqual(spots().map((s) => s.key), ['town', ...d.found.filter((t) => m.pois.some((q) => q.tag === t))]);
  d.found.push(...m.pois.map((q) => q.tag).filter((t) => !d.found.includes(t))); for (const p of G.people.slice(0, 3)) S.mem(d, p.id).met = true;
  const l = spots(), far = l.filter((s) => s.kind !== 'town' && !s.done).map((s) => Math.hypot(s.x - G.player.x, s.y - G.player.y)); assert.equal(l.filter((s) => s.kind === 'mark').length, m.pois.length); assert.equal(l.filter((s) => s.kind === 'who').length, 3);
  assert.deepEqual(far, [...far].sort((a, b) => a - b)); assert.equal(new Set(l.map((s) => s.key)).size, l.length);
  for (const s of l) { assert.match(s.name, /^[A-Z“]/); assert.ok(!/undefined|NaN/.test(s.name + s.to + s.note), s.note); assert.ok(!/^the (a|the) /.test(s.to), s.to); }
});
test('it says how far and which way, the way you’d say it', () => { const o = { x: 0, y: 0 }; assert.equal(away(o, { x: 0, y: -400 }), '20 paces north'); assert.equal(away(o, { x: 300, y: 300 }), '21 paces south-east'); assert.equal(away(o, { x: -1500, y: 10 }), '75 paces west'); assert.equal(away(o, { x: 30, y: 30 }), 'Right here'); });
test('you’re pointed at the one you picked until you get there, and choosing it twice is changing your mind', () => {
  start(1004); const d = G.d!, q = G.map.pois[2]!; if (!d.found.includes(q.tag)) d.found.push(q.tag); const before = objective()?.text;
  assert.equal(choose(key(q.tag)!), true); assert.equal(bound()!.key, q.tag); assert.match(objective()!.text, /^To /); assert.equal(objective()!.x, q.x);
  tick(); assert.ok(bound(), 'gave up on the spot'); assert.equal(choose(key(q.tag)!), false); assert.equal(bound(), null); assert.equal(objective()?.text, before);
  choose(key(q.tag)!); stand({ x: q.x + 40, y: q.y + 30 }); tick(); assert.equal(bound(), null, 'still pointing at your feet');
});
test('from indoors it starts with the door, and leaving the world lets it go', async () => {
  start(1004); const d = G.d!, q = G.map.pois[1]!; if (!d.found.includes(q.tag)) d.found.push(q.tag); const b = G.map.buildings.find((x) => x.interior)!;
  P.enterRoom(b); choose(key(q.tag)!); assert.equal(G.kind, 'interior'); const door = G.map.byTag.get('exit')!; assert.deepEqual([objective()!.x, objective()!.y], [door.x, door.y]);
  P.leaveRoom(); assert.equal(objective()!.x, q.x); P.enterWorld(1006); assert.equal(bound(), null); await finish(Promise.resolve());
});
test('the Citadel’s map knows everybody who keeps a stall, and can take you to them from any of its rooms', async () => {
  const s = start(P.CITADEL); s.story.wait = 1; s.story.hall = 1; P.enterCitadel(); const l = spots();
  for (const n of ['Skiv', 'Ladle', 'Magda Kroll', 'Madam Kesh', 'Ixi', 'Registrar Nine', 'Linnet Rule', 'Ott Kroll']) assert.ok(l.some((q) => q.name === n && q.kind === 'who'), n);
  for (const n of ['The ring', 'Bounty board', 'The Long Wait', 'The Museum']) assert.ok(l.some((q) => q.name === n && q.kind === 'thing'), n); assert.ok(!l.some((q) => q.name === 'Wendel'), 'you haven’t met');
  choose(l.find((q) => q.name === 'Skiv')!); const skiv = G.actors.find((a) => a.person?.id === 'skiv')!; assert.equal(objective()!.x, skiv.x); await finish(useProp(G.map.byTag.get('hall:wait')!));
  assert.equal(G.map.hall, 'wait'); assert.equal(objective()!.x, G.map.byTag.get('exit')!.x); P.enterCitadel({ x: 416, y: 380 }); assert.ok(here() > 60); assert.equal(objective()!.text, 'To Skiv'); P.enterGarage(); assert.equal(bound(), null);
});
test('the garage says what everything in it is for', () => { start(P.GARAGE); const l = spots(); for (const n of ['Workbench', 'Portal ring', 'Shelves', 'Weapon case']) assert.ok(l.some((q) => q.name === n && q.note.length > 8), n); });

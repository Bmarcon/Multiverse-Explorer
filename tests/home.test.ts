// The garage fills up with what you did, and with nothing else.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { G, P, S, start, stand, talk, clicks, finish, heard, reload } from './help/play.ts';
import { album, called, display, dressHome, keeps, mementoes, room, showable, shown, skyOf, souvenirs, traces } from '../src/game/home.ts';
import { did } from '../src/game/deeds.ts';
import { findTarget, useProp } from '../src/game/interact.ts';
import { UPGRADES } from '../src/content/weapons.ts';

const OLD = readFileSync(new URL('./fixtures/save-1.1.0.json', import.meta.url), 'utf8');
const LABELS = ['Workbench', 'Portal ring', 'Shelves', 'Weapon case', 'Sofa', 'Answering machine', 'Side door'];
const mate = (id: string, trait: string, story?: string, o: object = {}): S.Companion => ({ seed: 1200, id, name: id, sprite: 'farmerm', portrait: 'farmerm', danger: 2, species: 'human', traits: [trait as never], job: 'farmer', mood: 60, pitch: 1, story, ...o });
/** Somebody who has done all of it. */
function full(): S.Save {
  const s = start(P.GARAGE);
  Object.assign(s.story, { intro: 1, wire: 1, pip: 1, pipHow: 'bread', boiler: 1, rime: 1, tam: 1, quietDone: 1, digit2: 1, vance: 'bluff', sablePage: 1, choir: 'third', digit3: 1, blood: 1, tape: 1, route: 1, dotHere: 1, greyHome: 1, ending: 'walk', benchTalk: 1, zeroStage: 'over' });
  s.act = 6; s.dog = true; Object.assign(s.up, { jukebox: true, tank: true, cabinet: true, rod: true }); s.relics = ['tooth', 'globe', 'frog', 'eye', 'bell', 'crown'];
  s.crew = [mate('runa', 'warm', 'runa'), mate('sable', 'greedy', 'sable'), mate('thessaly', 'devout', 'thessaly'), mate('juno', 'curious', 'juno'), mate('a', 'joker'), mate('b', 'proud'), mate('c', 'loyal'), mate('d', 'timid')];
  for (const c of s.crew) { c.gift = 'tooth'; c.named = !!c.story as never; c.told = 'a'; }
  s.codex.fish = { fish: 3, boot: 1, eel: 1 };
  for (const [i, id] of ['ilse', 'pip', 'bram', 'osk', 'tam'].entries()) { const m = S.mem(S.delta(s, 3), id); m.met = true; m.rel = 40 - i; m.card = JSON.stringify({ n: id, p: 'farmerm', d: 1, j: 'Villager', t: [] }); }
  P.enterGarage(); return s;
}

test('a new game opens on the garage it always opened on', () => {
  const s = start(P.GARAGE); s.story = {}; s.act = 0; P.enterGarage();
  assert.equal(room.on, false);
  assert.deepEqual(G.map.props.filter((p) => p.label).map((p) => p.label), ['Workbench', 'Unpowered ring', 'Shelves', 'Weapon case', 'Sofa', 'Biscuit’s bed', 'Answering machine', 'Side door'].map((l) => G.map.props.find((p) => p.label?.replace('\'', '’') === l)?.label ?? l));
  assert.equal(keeps(s).length, 0); assert.equal(album(s).length, 0);
  const a = [...G.map.solid]; dressHome(G.map); assert.deepEqual([...G.map.solid], a);
});

test('with everything in it, everything can still be walked to and used', () => {
  const s = full(), m = G.map, seen = new Set<number>(), q: [number, number][] = [[Math.floor(m.spawn.x / 4), Math.floor(m.spawn.y / 4)]], got = new Set<string>();
  G.actors = [G.player];
  // Every spot you can stand on, a quarter of a tile at a time, facing each way.
  while (q.length) {
    const [x, y] = q.pop()!, k = y * 200 + x; if (seen.has(k) || m.blocked(x * 4, y * 4, 6)) continue; seen.add(k);
    stand({ x: x * 4, y: y * 4 });
    for (const [fx, fy] of [[0, -1], [1, 0], [-1, 0], [0, 1]] as const) { G.player.fx = fx; G.player.fy = fy; findTarget(); if (G.target) got.add(G.target.label); q.push([x + fx, y + fy]); }
  }
  const all = m.props.filter((p) => p.label).map((p) => p.label!);
  for (const l of [...LABELS, 'Window', 'Photographs', 'Kettle', 'Fridge', 'Runa’s pegs', 'Sable’s sea chest', 'Thessaly’s stand', 'Juno’s recorder', 'Biscuit’s things', 'Folded blanket', 'Jukebox', 'Aquarium', 'Display cabinet']) assert(all.includes(l), `${l} is missing`);
  for (const l of all) assert(got.has(l), `${l} cannot be reached`);
  // Nobody who lives here is standing in the furniture, and there is a way to each of them.
  P.enterGarage(); for (const a of G.actors) if (a !== G.player && !a.gone) { let near = false; for (let y = -5; y <= 5; y++) for (let x = -5; x <= 5; x++) near ||= seen.has((Math.round(a.y / 4) + y) * 200 + Math.round(a.x / 4) + x); assert(near, `${a.person?.name ?? a.sprite} is walled in`); }
  assert(s.crew.length === 8 && room.shelf.length === 11 || room.shelf.length > 3); assert(room.board && room.radio && room.fridge === 0);
});

test('each story leaves the thing that story would leave', () => {
  const s = start(P.GARAGE), has = (st: object, o: Partial<S.Save> = {}) => { s.story = { gun: 1, dead: 1, ...st }; s.dog = false; s.act = 2; s.crew = []; Object.assign(s, o); return Object.fromEntries(mementoes(s).map((m) => [m.id, m])); };
  assert.deepEqual(has({}), {});
  assert.equal(has({ pip: 1, pipHow: 'bread' }).pip, undefined, 'the boiler is not in yet');
  assert.equal(has({ pip: 1, pipHow: 'fear', boiler: 1 }).pip!.name, 'Red mitten');
  assert.equal(has({ pip: 1, pipHow: 'fear', pipSorry: 1, boiler: 1 }).pip!.name, 'Pip’s drawing');
  assert.match(has({ quietDone: 1, doorLost: 1 }).clinic!.note, /next time/);
  for (const [how, art] of [['paid', 3], ['bluff', 4], ['fear', 2], ['dead', 2]] as const) assert.equal(has({ digit2: 1, vance: how }).vance!.art, art);
  for (const [how, art] of [['third', 6], ['thessaly', 8], ['oom', 7]] as const) assert.equal(has({ choir: how }).choir!.art, art);
  assert.match(has({ choir: 'thessaly', mother: 1 }).choir!.note, /cracked on the night/); assert.doesNotMatch(has({ choir: 'thessaly', mother: 0 }).choir!.note, /cracked/);
  assert.equal(has({ tape: 1 }).halden!.name, 'Copy of the tape'); assert.equal(has({ tape: 1 }, { dog: true }).halden!.name, 'Dented saucepan');
  assert.equal(has({ route: 1 }).juno!.name, 'Blunt pencil and a card'); S.mem(S.delta(s, 2600), 'juno').dead = true; assert.match(has({ route: 1 }).juno!.note, /because she checked/);
  assert.equal(has({ greyDead: 1 }).button!.name, 'Coat button'); assert.equal(has({ ending: 'stay' }).nail!.name, 'Bent nail'); assert(has({ ending: 'walk' }).tin); assert.equal(has({ ending: 'answered' }).tin, undefined);
  for (const l of [{ choir: 'oom' }, { tape: 1 }]) for (const m of Object.values(has(l))) assert(m.note.length > 10 && m.note.length < 170);
});

test('a world that will not forget you sends something home', () => {
  const s = start(P.GARAGE); S.delta(s, 1000); assert.equal(souvenirs(s).length, 0);
  for (const k of ['raid', 'cart', 'mend'] as const) did(s, 1060, k); did(s, 1060, 'task', 'p0'); did(s, 1060, 'task', 'p1');
  did(s, 1000, 'theft', 'p1'); did(s, 1000, 'attack', 'p0'); s.clock += 2880; did(s, 1000, 'attack', 'p2'); did(s, 1000, 'theft', 'p2');
  S.delta(s, 1111).disputes.x = 'third'; S.delta(s, 1200).disputes.x = 'a'; did(s, 1300, 'kill', 'p1');
  const by = Object.fromEntries(souvenirs(s).map((m) => [m.id, m.name]));
  assert.equal(by['w:1111'], 'Napkin and spoon'); assert.equal(by['w:1200'], 'Half a plate'); assert.equal(by['w:1300'], 'Dried flowers'); assert.equal(by['w:1000'], 'Bent nail'); assert(by['w:1060'] && !['Bent nail', 'Dried flowers'].includes(by['w:1060']!));
  assert.deepEqual(souvenirs(s), souvenirs(s)); for (const m of souvenirs(s)) assert(!/\{/.test(m.note)); S.delta(s, 1111).name = 'Soup Night'; assert.equal(called(1111), 'Soup Night');
});

test('everybody is on the board once, and stays there', () => {
  const s = full(), card = (n: string) => JSON.stringify({ n, p: 'farmerm', d: 1, j: 'Baker', t: [] });
  const a = S.mem(S.delta(s, 1200), 'p1'); a.met = true; a.rel = 60; a.card = card('Wren');
  assert.equal(album(s).filter((p) => p.name === 'Wren').length, 1);
  // Moving house does not make two of them, and dying does not take them down.
  a.moved = 1 as never; const b = S.mem(S.delta(s, -2), 'm1200_p1'); b.met = true; b.card = card('Wren'); b.rel = 60;
  assert.equal(album(s).filter((p) => p.name === 'Wren').length, 1);
  b.dead = true; const w = album(s).filter((p) => p.name === 'Wren'); assert.equal(w.length, 1); assert(w[0]!.dead);
  a.dead = true; did(s, 1200, 'kill', 'p1'); assert(album(s).find((p) => p.name === 'Wren')!.dead);
  for (const p of album(s)) assert(p.line && !/[{}]/.test(p.line) && p.job && p.where, p.name);
});

test('nine things fit in the cabinet, and they are still there tomorrow', async () => {
  let s = full(); const all = showable(s); assert(all.length > 9);
  for (const k of all.slice(0, 9)) assert(display(s, k)); assert.equal(display(s, all[9]!), false); assert.equal(s.show!.length, S.SHOW_MAX);
  assert(display(s, all[0]!)); assert(display(s, all[9]!)); s = await reload(); assert.deepEqual(s.show, [...all.slice(1, 9), all[9]]);
  assert.equal(display(s, 'r.nothing'), false); assert.equal(shown(s, 'zz.tooth'), undefined);
  const t = JSON.parse(S.encode(s)) as S.Save; t.show = ['r.tooth', 'r.tooth', 5, null, ...Array(20).fill('x').map((x, i) => x + i)] as never; const u = S.decode(JSON.stringify(t))!; assert.equal(u.show!.length, 9); assert.equal(u.show![0], 'r.tooth');
});

test('the weather lasts all day, and it rains on the days it has to', () => {
  const s = start(P.GARAGE), kinds = new Set<string>(); assert.equal(skyOf(s, 0), 'rain');
  for (let d = 1; d < 200; d++) { assert.equal(skyOf(s, d), skyOf(s, d)); kinds.add(skyOf(s, d)); } assert.equal(kinds.size, 6);
  s.story.homeRain = 7; assert.equal(skyOf(s, 7), 'rain'); s.clock = 3 * 1440 + 60; const a = skyOf(s); s.clock += 1300; assert.equal(skyOf(s), a);
});

test('the four corners say what was chosen in them', async () => {
  const s = full(), see = async (l: string) => { const p = G.map.props.find((q) => q.label === l)!; heard.length = 0; await finish(useProp(p)); return heard.join(' '); }, all = new Set<string>();
  for (const told of ['a', 'b'] as const) for (let d = 0; d < 6; d++) { s.crew.forEach((c) => (c.told = told)); s.clock = (20 + d) * 1440; P.enterGarage(); for (const l of ['Runa’s pegs', 'Sable’s sea chest', 'Thessaly’s stand', 'Juno’s recorder']) { const t = await see(l); assert(t); all.add(t); } }
  assert(all.size >= 20, `${all.size} different things to see`);
  // Somebody who ran a different errand before this update keeps the mark that errand left.
  const r = s.crew.find((c) => c.story === 'runa')!; r.named = undefined; s.clock = 21 * 1440; P.enterGarage(); const mug = G.map.props.find((p) => p.label === 'Runa’s pegs')!; assert.equal(mug.over![0]!.s, `keep_${traces({ ...s, crew: [mate('x', 'warm', undefined, { gift: 'x', told: 'a' })] })[0]!.art}`);
  // They stay put whether or not their owner is out with you.
  s.active = 'x'; P.enterGarage(); assert(G.map.props.some((p) => p.label === 'Runa’s pegs')); s.crew = s.crew.filter((c) => c.story !== 'runa'); P.enterGarage(); assert(!G.map.props.some((p) => p.label === 'Runa’s pegs'));
});

test('the radio, the kettle and the window', async () => {
  const s = full(), use = async (l: string, ...p: string[]) => { clicks.splice(0, 9, ...p); heard.length = 0; await finish(useProp(G.map.props.find((q) => q.label === l)!)); return heard.join(' '); };
  assert.match(await use('Window'), /eleven bricks/); assert.doesNotMatch(await use('Window'), /eleven bricks/); assert.match(await use('Kettle'), /soup/); assert(await use('Kettle'));
  await use('Fridge', 'Turn the radio off'); assert.equal(s.story.radioOff, 1); assert.match(await use('Fridge', 'Listen'), /off/); await use('Fridge', 'Turn the radio on'); assert.equal(s.story.radioOff, undefined); assert.match(await use('Fridge', 'Listen'), /Halden/); assert.match(await use('Fridge', 'Pip’s drawing'), /sandwich/);
});

test('the three upgrades are on the bench and cost something', () => { for (const id of ['tank', 'cabinet', 'jukebox']) { const u = UPGRADES.find((q) => q.id === id)!; assert(u.credits > 0 && Object.keys(u.cost).length >= 3 && u.group === 'garage'); } assert.equal(UPGRADES.find((q) => q.id === 'tank')!.needs, 'rod'); });

test('a save from before this update comes home to a full garage', () => {
  const s = S.decode(OLD)!; assert(s); G.save = s; P.enterGarage(); assert(room.on && room.board && room.radio); assert(keeps(s).length >= 8); assert(G.map.props.some((p) => p.label === 'Juno’s recorder')); assert.equal(s.show, undefined);
  assert(talk);
});

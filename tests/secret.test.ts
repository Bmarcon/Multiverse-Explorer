import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { G, P, S, clicks, finish, heard, menu, reload, start, talk, tick } from './help/play.ts';
import { frames, settle, use } from './help/walk.ts';
import { endSession, mend } from '../src/game/session.ts';
import { FlowField } from '../src/world/map.ts';
import { profile, SECRET_SEEDS, secretOf, seedOf, type Secret } from '../src/world/profile.ts';
import { Rng } from '../src/engine/rng.ts';
import { findSeed, seek, odd } from '../src/world/profile.ts';
import { been, whisper, written, PLACES } from '../src/story/secret/index.ts';
import { MOMENTS } from '../src/story/secret/moments.ts';
import { choose } from '../src/story/secret/feast.ts';
import { earned } from '../src/story/square/museum.ts';
import { calls } from '../src/story/lib.ts';
import { cards } from '../src/story/square/board.ts';
import { WALLS } from '../src/content/secret.ts';
import type { Actor } from '../src/game/actor.ts';

const ONE = seedOf('one'), DOGS = seedOf('dogs'), STREET = seedOf('street'), GOD = seedOf('god'), AFTER = seedOf('after'), FEAST = seedOf('feast');
const call = (id: string) => { for (const c of calls) { const r = c(id); if (r) return r; } return undefined; };
const who = (id: string): Actor => { const a = G.person(id); assert.ok(a, `${id} is not here`); return a; };
const f = (k: string) => Number(G.d!.flags[k] ?? 0);
const said = (t: string) => heard.some((l) => l.includes(t));
/** Talking to somebody who has other people to move about while they do it. */
const show = async (a: Actor, ...p: string[]) => { clicks.splice(0, 9, ...p); const { talkTo } = await import('../src/game/talk.ts'); let over = false; const t = talkTo(a).finally(() => { over = true; }); for (let i = 0; i < 9 && !over; i++) await settle(); assert.ok(over); await t; };
const inside = async (i: number, go: () => Promise<void>) => { const b = G.map.buildings[i]!; assert.equal(P.story.shut(b), undefined); P.enterRoom(b); await go(); P.leaveRoom(); };
const lit = (s: S.Save, l: number[]) => { for (const n of l) { S.delta(s, n).visits = 1; S.delta(s, n).flags.lit = 1; s.lit.push(n); } };

test('the six are the same for everybody, and the world underneath is untouched', () => {
  assert.equal(SECRET_SEEDS.length, 6); assert.equal(new Set(SECRET_SEEDS.map(secretOf)).size, 6);
  for (const n of SECRET_SEEDS) {
    const snap = () => JSON.stringify([G.map.props.slice(0, 400).map((p) => [p.sprite, Math.round(p.x), Math.round(p.y), !!p.gone]), G.map.buildings.length, G.people.map((p) => [p.id, p.name, p.sprite, p.x, p.y]), G.map.spawn]);
    start(n, 0, 1); const a = snap(); start(n, 1, 987654); assert.equal(snap(), a, `${n}`); assert.equal(G.prof!.secret, secretOf(n)); assert.equal(profile(n).secret, undefined);
  }
});
test('you can walk to everything there is to use', () => {
  for (const n of SECRET_SEEDS) {
    start(n); const F = new FlowField(G.map); F.compute(G.player.x, G.player.y, 9000);
    const near = (x: number, y: number, r = 2) => { for (let j = -r; j <= r; j++) for (let i = -r; i <= r; i++) if (F.reach(x + i * 16, y + j * 16) !== 65535) return true; return false; };
    for (const b of G.map.buildings) assert.ok(near(b.doorX, b.doorY + 8), `${n} door ${b.role}`); for (const p of G.map.props) if (p.tag?.startsWith('echo') && p.label && !p.gone) assert.ok(near(p.x, p.y, 2 + Math.ceil(p.bw / 32)), `${n} ${p.label}`);
    for (const a of G.actors) if (a.person || a.tag === 'echo') assert.ok(near(a.x, a.y), `${n} ${a.person?.name ?? a.sprite}`);
  }
});
test('a save that knew the number first keeps the place it had', () => {
  const s = start(P.GARAGE); S.delta(s, GOD).visits = 2; delete s.codex.secret; const before = JSON.stringify(profile(GOD)); const t = S.decode(S.encode(s))!; endSession(); G.save = t; G.forget(); mend(t);
  assert.ok(t.plain!.includes(GOD)); assert.equal(G.profile(GOD).secret, undefined); assert.equal(JSON.stringify(G.profile(GOD)), before); assert.equal(G.profile(DOGS).secret, 'dogs');
  P.enterWorld(GOD); assert.equal(G.actors.find((a) => a.person?.id === 'stoop'), undefined); const again = S.decode(S.encode(t))!; mend(again); assert.deepEqual(again.plain, t.plain);
});
test('a save from before the update loads, and only knows what it knew', () => {
  const s = S.decode(readFileSync(new URL('./fixtures/save-1.3.0.json', import.meta.url), 'utf8'))!; start(P.GARAGE); G.save = s; G.forget(); mend(s); assert.deepEqual(s.codex.secret, []);
  for (const n of SECRET_SEEDS) assert.equal(!!G.profile(n).secret, !s.plain?.includes(n)); P.enterGarage(); P.enterWorld(DOGS); assert.equal(G.prof!.secret, 'dogs');
});
test('nobody is ever sent to one by accident', () => {
  for (let i = 0; i < 60; i++) { assert.ok(!odd(findSeed(new Rng(i), { biome: 'meadow' }, 300, 420))); assert.ok(!odd(seek(new Rng(i), () => true, 360, 370))); }
});

// ---- one ---------------------------------------------------------------------------------------------------------------
const stones = () => G.map.props.filter((p) => p.label === 'Stacked stones');
const strike = async (i: number) => { const q = stones()[i]!; const { useProp } = await import('../src/game/interact.ts'); await useProp(q); };
test('one: the song, played back, and the end of it', async () => {
  start(ONE); assert.equal(G.people.length, 0); assert.equal(G.map.groups.length, 0); assert.equal(stones().length, 4);
  let order: number[] = []; near(stones()[1]!); frames(14, () => { stones().forEach((q, i) => { if (q.light && order[order.length - 1] !== i) order.push(i); }); }); order = order.slice(0, 4); assert.equal(order.length, 4, 'it hums where you can see it');
  await strike(order[1]!); assert.equal(f('song'), 0, 'the wrong one does no harm');
  for (const i of order) await strike(i); await settle(); assert.equal(f('song'), 1); assert.ok(said('It’s a gap')); assert.ok(!earned(G.save, 's.one'));
  await strike(3); await settle(); assert.equal(f('song'), 2); assert.equal(f('note'), 4); assert.ok(earned(G.save, 's.one'));
  await use('The hill', 'Tell it there are other places'); assert.equal(f('told'), 1); await use('The hill', 'Sit with it'); assert.ok(f('sat'));
  P.enterGarage(); P.enterWorld(ONE); assert.ok(G.map.props.some((p) => p.label === 'A small flat place')); assert.equal(G.map.props.filter((p) => p.sprite === 'lm_hillup').length, 1); assert.ok(!G.map.blocked(G.player.x, G.player.y));
});
test('one: leaving in the middle puts it back to sleep, and nothing is lost', async () => {
  start(ONE); for (const i of [2, 0, 3, 1]) await strike(i); await settle(); assert.equal(f('song'), 1); await reload(); assert.equal(f('song'), 0); assert.equal(G.busy, 0);
  for (const i of [2, 0, 3, 1]) await strike(i); await settle(); await strike(0); await settle(); assert.equal(f('song'), 2);
});

// ---- dogs --------------------------------------------------------------------------------------------------------------
const pals = () => G.actors.filter((a) => a.tag === 'echo' && a.sprite !== 'sheep');
const near = (a: { x: number; y: number }) => { G.player.x = a.x; G.player.y = a.y; };
const walkies = async () => { const { extraTargets } = await import('../src/game/interact.ts'); void extraTargets; for (let i = 0; i < 9; i++) { const t = PLACES.dogs.task!()?.at?.(); if (!t || f('walk') > 8) break; near(t); tick(0.05); await settle(); } };
const flo = async (...p: string[]) => { const { findTarget, act } = await import('../src/game/interact.ts') as unknown as { findTarget: () => void; act: () => boolean }; void act; const a = G.actors.find((q) => q.sprite === 'collie' && !q.hue)!; near({ x: a.x, y: a.y + 12 }); findTarget(); clicks.splice(0, 9, ...p); const r = G.target?.run?.(); await finish(Promise.resolve(r)); };
test('dogs: they take you out, and they bring you home', async () => {
  const s = start(DOGS); assert.equal(pals().length, 12); near(pals()[5]!); tick(0.05); await settle(); assert.equal(f('met'), 1);
  await flo('Take the lead'); assert.equal(f('walk'), 1); await walkies(); assert.equal(f('walk'), 9); assert.ok(said('Three sheep') && said('One gate'));
  await inside(0, async () => { await use('Thirteen hooks'); assert.ok(said('BISCUIT')); await use('A bed, made up'); await use('Bean', 'I might know'); }); assert.ok(earned(s, 's.dogs'));
  s.act = 3; s.story.nine = s.story.citSeen = 1; P.enterCitadel(); await talk(who('ott'), 'Do you want a dog?'); assert.equal(s.story.bean, 'ott'); assert.equal(G.actors.filter((a) => a.sprite === 'pug').length, 1);
  P.enterGarage(); P.enterCitadel(); tick(); tick(); assert.equal(G.actors.filter((a) => a.sprite === 'pug').length, 1); await use('Bean'); await talk(who('ott'), 'How’s Bean?'); await talk(who('ladle')); assert.ok(!menu.includes('Do you want a dog?'));
  P.enterWorld(DOGS); assert.equal(pals().length, 11); await reload(); assert.equal(pals().length, 11);
});
test('dogs: he can stay, and with nobody buried at home the last hook has no name on it', async () => {
  const s = start(DOGS); s.story.dead = 0; near(pals()[5]!); tick(0.05); await settle(); await flo('In a minute'); assert.equal(f('walk'), 0); await flo('Take the lead'); await reload(); await walkies(); assert.equal(f('walk'), 9);
  await inside(0, async () => { await use('Thirteen hooks'); assert.ok(said('blank') && !said('BISCUIT')); await use('Bean', 'You wait there'); }); assert.ok(earned(G.save, 's.dogs')); assert.equal(pals().length, 12);
  void s; G.save.act = 3; P.enterCitadel(); await talk(who('ott')); assert.ok(!menu.includes('Do you want a dog?'));
});

// ---- street --------------------------------------------------------------------------------------------------------------
const people5 = ['maureen', 'derek', 'lorraine', 'priya', 'geoff'];
test('street: everything goes back, and nothing happens, all evening', async () => {
  const s = start(STREET); const b7 = G.map.buildings[4]!; assert.ok(P.story.shut(b7)); for (const id of people5) { await talk(who(id)); assert.equal(f('met_' + id), 1); }
  await use('A gnome'); await inside(4, async () => { for (const l of ['A big saucepan', 'A ladder', 'The good hammer', 'A library book']) await use(l); await use('Something under a sheet'); assert.equal(f('note'), 0); await use('A photograph, on the door'); await use('A fish tank'); await use('A fish tank'); });
  await talk(who('maureen'), 'Give back the big saucepan'); await talk(who('derek'), 'Give back the ladder'); assert.ok(said('Can it wait, Derek?')); await talk(who('geoff'), 'Give back the good hammer'); await talk(who('priya'), 'Give back the library book');
  assert.ok(G.map.props.some((p) => p.label === 'Barbecue')); await talk(who('derek'), 'Something smells good'); assert.equal(f('bbq'), 1); assert.ok(!earned(s, 's.street'));
  await inside(4, () => use('Something under a sheet', 'Take somebody with you')); assert.ok(earned(s, 's.street'));
  P.enterGarage(); tick(); assert.ok(!String(s.story.inbox ?? '').includes('sec:street')); s.clock += 3 * S.DAY; tick(); assert.ok(String(s.story.inbox).includes('sec:street')); assert.ok(call('sec:street')!.t[1]!.includes('ladder')); await reload(); assert.ok(String(G.save.story.inbox).includes('sec:street'));
});
test('street: the other way about, with a day in the middle, in any order', async () => {
  for (const [note, word] of [['Leave it under the sheet', 'sheet back'], ['Fed the fish', 'fed the fish']] as const) {
    const s = start(STREET); await use('A gnome'); await reload(); await inside(4, async () => { await use('A ladder'); await use('Something under a sheet'); }); await talk(who('derek'), 'Go along', 'Give back the ladder'); assert.ok(said('Can it wait, Derek?')); await inside(4, () => use('Something under a sheet', note)); assert.ok(!earned(G.save, 's.street'));
    await inside(4, async () => { for (const l of ['A big saucepan', 'The good hammer', 'A library book']) await use(l); assert.ok(!G.map.props.some((p) => p.label === 'A ladder' && !p.gone)); }); for (const [id, l] of [['priya', 'the library book'], ['maureen', 'the big saucepan'], ['geoff', 'the good hammer']] as const) await talk(who(id), 'Give back ' + l);
    await talk(who('derek'), 'Something smells good'); assert.ok(earned(G.save, 's.street')); assert.ok(call('sec:street')!.t.join(' ').includes(word)); void s;
  }
});

// ---- god ------------------------------------------------------------------------------------------------------------------
test('god: the words, the spanner, and both ways to say goodbye', async () => {
  for (const [fix, bye, want] of [['Do it yourself', 'Back in a minute', 1], ['Come here. Hold this', 'I’m not coming back', 2], ['Do it yourself', 'I’m not coming back', 2]] as const) {
    const s = start(GOD); assert.ok(G.people.length >= 6); assert.ok(G.people.every((p) => !p.canJoin && !p.quest || ['fetch', 'deliver'].includes(p.quest!.kind)));
    near(who('stoop')); tick(); await settle(); assert.equal(f('hail'), 1); await use('The pump'); assert.equal(f('asked'), 1); await talk(who('stoop'), 'Has anybody got a ten-mil?'); assert.equal(f('spanner'), 1); await reload();
    await use('The pump', fix); assert.ok(f('pump')); await use('The statue'); await use('The large book'); await use('Offerings'); await talk(who('stoop'), 'I’ll be off'); assert.equal(f('bye'), 0); await talk(who('stoop'), 'I’ll be off', bye); assert.equal(f('bye'), want); if (want === 2) assert.equal(f('pump'), 2); assert.ok(earned(G.save, 's.god'));
    P.enterGarage(); P.enterWorld(GOD); await talk(who('stoop')); await talk(who('tock'), 'What do you want to be?'); const a = G.actors.find((q) => q.person && !q.person.story)!; await talk(a, 'Why’s everybody ducking?'); void s;
  }
});

// ---- after ------------------------------------------------------------------------------------------------------------------
test('after: with nothing of your own yet, it is still worth the walk', async () => {
  const s = start(AFTER); await use('The porch light'); assert.equal(f('bulb'), 0); await inside(0, async () => { await use('Marks in the dust'); await use('Visitors’ book'); await use('Answering machine'); assert.ok(said('a very tidy garage')); await use('A box, taped shut'); }); assert.equal(f('gotbulb'), 1);
  await use('The porch light'); assert.equal(f('bulb'), 1); assert.ok(said('You didn’t think there was anybody')); await inside(0, () => use('Visitors’ book', 'Changed the bulb')); assert.ok(earned(s, 's.after')); await reload(); assert.ok(G.map.props.some((p) => p.sprite === 'pr_myst_4' && p.light)); await use('The porch light');
});
test('after: your own things, very old, and one light for each town', async () => {
  const s = start(P.GARAGE); Object.assign(s.story, { boiler: 1, pip: 1, pipHow: 'bread', rime: 1, tam: 1, quietDone: 1, choir: 'third', dead: 1 }); lit(s, [1001, 1002, 1003, 1005]); S.delta(s, 1001).name = 'Stove End';
  const d = S.delta(s, 1002), p = P.roster(1002).find((q) => q.job !== 'child') ?? { id: 'x', name: 'Abel', portrait: 'oldman', job: 'farmer' }; const m = S.mem(d, p.id); m.met = true; m.rel = 60; m.card = JSON.stringify({ n: 'Abel', p: 'oldman', j: 'farmer' });
  P.enterWorld(AFTER); await inside(0, async () => { const l = G.map.props.filter((q) => q.sprite.startsWith('keep_')); assert.equal(l.length, 6); for (const q of l) await use(q.label!); assert.ok(said('which one’s the dog')); await use('Answering machine'); assert.ok(said('It’s only me')); await use('A box, taped shut'); });
  await use('The porch light'); assert.equal(G.map.props.filter((p2) => p2.sprite === 'pr_myst_4').length, 4); assert.ok(said('Stove End')); await inside(0, () => use('Visitors’ book', 'Write your name')); await inside(0, () => use('Visitors’ book')); assert.ok(earned(s, 's.after'));
  s.worlds[1002]!.people[p.id]!.dead = true; P.enterGarage(); start(AFTER); await inside(0, () => use('Answering machine')); assert.ok(!said('It’s only me'));
});

// ---- feast ------------------------------------------------------------------------------------------------------------------
test('feast: it is for something you really have not done, and it waits', async () => {
  const s = start(P.GARAGE); lit(s, [1001, 1002]); P.enterWorld(FEAST); const hol = String(G.d!.flags.hol), n = f('holN'); assert.ok(['light', 'friend'].includes(hol)); near(who('blythe')); tick(); await settle(); assert.equal(f('hail'), 1);
  await show(who('blythe'), 'What’s this about a play?', 'Play yourself', 'Say what you’d really say'); assert.equal(f('part'), 1); assert.ok(earned(s, 's.feast')); await use('A cake', 'Have a piece'); await use('The calendar'); await reload(); assert.equal(G.d!.flags.hol, hol); assert.equal(f('holN'), n);
  if (hol === 'light') lit(G.save, [1003]); else { const m = S.mem(S.delta(G.save, 1001), 'z'); m.rel = 50; m.met = true; }
  P.enterGarage(); P.enterWorld(FEAST); await show(who('blythe')); assert.equal(f('done'), 1); assert.ok(f('fix')); assert.notEqual(G.d!.flags.hol, hol); assert.equal(f('seen'), 0); await show(who('blythe'), 'What’s this about a play?', 'Play the dog'); await show(who('blythe'), 'Do the play again', 'Sit and watch');
});
test('feast: nobody is told about a thing they have not found yet', () => {
  const s = start(P.GARAGE); for (let k = 0; k < 20; k++) assert.equal(choose(s, k).hol, 'worlds'); assert.equal(choose(s, 0).n % 5, 0); assert.ok(choose(s, 0).n > Object.keys(s.worlds).length);
  lit(s, [1001]); for (let k = 0; k < 20; k++) assert.notEqual(choose(s, k).hol, 'line'); assert.deepEqual(choose(s, 3), choose(s, 3));
});

// ---- hints and moments ----------------------------------------------------------------------------------------------------
test('hints stop once you have been, and never name a place this save does not have', async () => {
  const s = start(P.GARAGE); s.act = 2; for (let n = 1000; n < 1014; n++) S.delta(s, n).visits = 1; const w = whisper()!; assert.equal(w.id, 'dogs'); P.enterCitadel(); await talk(who('ladle'), 'What’s the gossip?'); assert.equal(whisper()?.id === 'dogs', false);
  const seeds: Partial<Record<Secret, number>> = {}; for (let n = 1000; n < 4000; n++) { const t = written(n), q = WALLS.find((x) => x.t === t); if (q?.of) seeds[q.of] ??= n; } assert.equal(Object.keys(seeds).length, 6);
  for (const id of Object.keys(seeds) as Secret[]) { const n = seeds[id]!; s.plain = [seedOf(id)]; assert.equal(written(n), WALLS[0]!.t); s.plain = []; s.codex.secret = [id]; assert.equal(written(n), WALLS[0]!.t); assert.ok(been(id)); s.codex.secret = []; }
  for (const t of [...WALLS.map((q) => q.t)]) for (const n of SECRET_SEEDS) assert.ok(!t.includes(String(n)));
  s.story.wait = 1; assert.ok(Array.from({ length: 12 }, (_, d) => { s.clock = d * S.DAY; return cards(s).some((c) => c.id.endsWith('sec')); }).some(Boolean));
});
test('a moment in each of the numbers everybody tries, and nothing else is different there', async () => {
  for (const n of Object.keys(MOMENTS).map(Number)) {
    const s = start(n); s.credits = 50; const m = MOMENTS[n]!, k = G.people.length; assert.ok(G.map.props.some((p) => p.label === m.label), `${n}`); await use(m.label); await use(m.label);
    start(n); G.save.credits = 50; assert.equal(G.people.length, k); let first = ''; const { useProp } = await import('../src/game/interact.ts'); const q = G.map.props.find((p) => p.label === m.label)!; clicks.length = 0; await finish(Promise.resolve(useProp(q))); first = menu[0] ?? ''; menu.length = 0;
    if (first) { clicks.splice(0, 9, first); await finish(Promise.resolve(useProp(q))); } tick(0.5); G.save.clock += S.DAY; P.enterGarage(); P.enterWorld(n); const r = G.map.props.find((p) => p.label === m.label || p.label === 'Where the bone was')!; clicks.length = 0; await finish(Promise.resolve(useProp(r))); assert.equal(G.busy, 0);
  }
});

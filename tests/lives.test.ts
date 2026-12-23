import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { G, P, S, clicks, finish, heard, menu, reload, stand, start, talk } from './help/play.ts';
import { frame, settle, use } from './help/walk.ts';
import { canRing } from '../src/game/relight.ts';
import { did } from '../src/game/deeds.ts';
import { mend } from '../src/game/session.ts';
import { tasks } from '../src/game/track.ts';
import { roster } from '../src/game/places.ts';
import { bulb, canLink, chat, joined, lineCall, link, linked, room, rally, traveller, together, unlink } from '../src/game/lines.ts';
import { GAP, LIVES, OPEN, going, offer, tidy } from '../src/story/lives/index.ts';
import { Cx, LIFE, Rng } from '../src/story/lives/lib.ts';
import { calls } from '../src/story/lib.ts';
import { hurt } from '../src/game/combat.ts';
import { provoke } from '../src/game/folk.ts';
import type { Actor } from '../src/game/actor.ts';

export const DARK: number[] = [];
{ start(P.GARAGE); for (let n = 1000; DARK.length < 24; n++) if (canRing(n) && G.profile(n).danger <= 7) DARK.push(n); }
/** A save in which the ending is behind you and some towns are lit. */
export function lit(n: number, at = 0): S.Save {
  const s = start(P.GARAGE); Object.assign(s.story, { ending: 'answered', relight: 1 }); s.act = 6; s.clock = 20 * S.DAY + 700; G.forget();
  for (const q of DARK.slice(0, n)) { const d = S.delta(s, q); d.visits = 1; d.firstDay = d.lastDay = 5; d.flags.lit = 1; const m = P.buildWorld(q).map; d.flags.anchorX = Math.round(m.centre.x); d.flags.anchorY = Math.round(m.centre.y + 40); s.lit.push(q); did(s, q, 'lit', undefined, 5); }
  G.forget(); if (n) P.enterWorld(DARK[at]!); return s;
}
/** Starts one particular story in the first town that can have it. */
function begin(id: string, at = 1): Cx {
  const s = lit(6); if (id === 'swing') { const n = DARK.find((q) => { s.lit.push(q); G.forget(); const ok = roster(q).some((p) => p.job === 'child'); s.lit.pop(); G.forget(); return ok; })!; if (!s.lit.includes(n)) { const d = S.delta(s, n); d.visits = 1; d.flags.lit = 1; d.flags.anchorX = 700; d.flags.anchorY = 700; s.lit.push(n); did(s, n, 'lit', undefined, 5); G.forget(); } }
  for (const n of s.lit) for (let k = 0; k < 9; k++) { const d = LIFE[id]!.cast(roster(n), n, new Rng(n + k)); if (!d) continue; s.lives = { [n]: { id, at, day: S.day(s), d } }; P.enterWorld(n); return new Cx(n, s.lives[n]!); }
  throw new Error('nowhere for ' + id);
}
const day = (n = 1) => { G.save.clock += n * S.DAY; };
const daylight = () => { while (G.night) G.save.clock += 60; };
const a = (x: Cx, k: string): Actor => { const q = x.who(k); assert.ok(q, `${k} is not here`); return q; };
const one = (id: string): Actor => { const q = G.person(id); assert.ok(q, `${id} is not here`); return q; };
const over = (x: Cx, how: string) => { assert.equal(x.r.end, how); assert.ok(G.save.worlds[x.seed]!.deeds!.some((d) => d.x === 'life:' + x.r.id)); assert.equal(G.busy, 0); P.enterWorld(x.seed); for (const q of G.people) for (const t of LIFE[x.r.id]!.now(x, G.person(q.id) ?? G.actors.find((o) => o.person)!)) assert.ok(t && !/undefined|Somebody\b.*undefined/.test(t), t); assert.ok(!/undefined/.test(LIFE[x.r.id]!.ends[how]!(x))); };

test('towns ring one at a time, never more than two waiting, and none tells a story another has told', () => {
  const s = lit(8); P.enterGarage(); const seen: string[] = [];
  for (let i = 0; i < 80; i++) { const n = offer(s); if (n !== undefined) { assert.ok(going(s).length <= OPEN); assert.ok(!seen.includes(s.lives![n]!.id)); seen.push(s.lives![n]!.id); assert.equal(offer(s), undefined, 'two on one day'); } if (i % 5 === 4 && going(s)[0]) { const r = going(s)[0]!.r; r.end = Object.keys(LIFE[r.id]!.ends)[0]!; r.at = 99; } day(GAP); }
  assert.equal(seen.length, 8); assert.equal(new Set(seen).size, 8);
});
test('nothing is offered before the ending, or in a town that was lit this morning', () => {
  const s = lit(1); delete s.story.ending; P.enterGarage(); assert.equal(offer(s), undefined);
  s.story.ending = 'walk'; s.worlds[s.lit[0]!]!.deeds = []; did(s, s.lit[0]!, 'lit'); assert.equal(offer(s), undefined); day(3); assert.equal(offer(s), s.lit[0]);
});
test('leaving one alone for a hundred days changes nothing about it', () => {
  const s = lit(2); P.enterGarage(); const n = offer(s)!, was = JSON.stringify(s.lives![n]); day(100); tidy(s); assert.equal(JSON.stringify(s.lives![n]), was); assert.ok(calls.some((f) => f(`l|${n}`)));
});
test('every story can be cast somewhere, and every call reads properly', () => {
  for (const L of LIVES) { const x = begin(L.id, 0); for (const t of L.call(x)) assert.ok(!/undefined|Somebody’s not/.test(t), t); assert.ok(L.goal(x)); assert.deepEqual(P.enterWorld(x.seed), undefined); }
});
test('a story is begun by talking to whoever rang, heard or not', async () => {
  for (const L of LIVES) for (const known of [0, 1]) { const x = begin(L.id, 0); if (known) x.r.d.heard = 1; daylight(); if (L.id === 'step') { /* the caller is out and about */ } await talk(a(x, 'a'), known ? 'You rang' : 'Is something the matter?', 'Goodbye'); assert.equal(x.r.at, 1, L.id); assert.ok(tasks().some((t) => t.id === `l:${x.seed}` && t.goal), L.id); assert.equal(heard.some((t) => /undefined/.test(t)), false); }
});
test('somebody who is needed cannot be hurt or asked along, and one who goes missing ends it cleanly', () => {
  const x = begin('half'); const q = a(x, 'a'); provoke(q); assert.equal(q.team, 'folk');
  S.mem(G.d!, String(x.r.d.b)).dead = true; tidy(); assert.equal(x.r.end, 'cut'); P.enterWorld(x.seed);
  const y = begin('half', 0); S.mem(G.d!, String(y.r.d.b)).away = true; tidy(); assert.equal(G.save.lives, undefined);
});

test('half a conversation: three lines, the wrong way round and then the right way', async () => {
  for (const how of ['own', 'said'] as const) {
    const x = begin('half'); daylight(); await talk(a(x, 'c'), 'sentence stuck', 'Goodbye'); await talk(a(x, 'b'), 'sentence stuck', 'Goodbye');
    await talk(a(x, 'a'), 'I think I know', 'about the ladder', 'only came over'); assert.equal(x.r.end, undefined);
    await go(talk(a(x, 'a'), 'I think I know', 'only came over', 'about the ladder', how === 'own' ? 'Leave them' : 'Say why')); over(x, how);
  }
});
/** Walks have to be walked while a scene waits on them. */
async function go<T>(f: Promise<T>): Promise<T> { let done = false; const g = f.finally(() => { done = true; }); g.catch(() => {}); for (let i = 0; i < 40 && !done; i++) await settle(); return g; }
test('who was up last: four clocks, and either verdict', async () => {
  for (const how of ['told', 'draw'] as const) {
    const x = begin('clocks'); for (const k of ['d', 'b', 'a', 'c']) await use(`${x.n(k)}’s clock`); await talk(a(x, 'a'), 'Goodbye'); assert.ok(!menu.some((t) => /looked at the clocks/.test(t)));
    await talk(a(x, 'd'), 'You were up last', 'Goodbye'); await talk(a(x, 'a'), 'I’ve looked', how === 'told' ? 'It was ' : 'a draw', 'Goodbye'); over(x, how);
  }
});
test('somebody counting: only one person in one other town knows, and the two get a line of their own', async () => {
  const x = begin('counting'), other = x.to; P.enterWorld(G.save.lit.find((n) => n !== x.seed && n !== other)!); const s = G.actors.find((q) => q.person && q.person.job !== 'child' && q.team === 'folk')!; await talk(s, 'Did you count', 'Goodbye'); assert.ok(!x.f('met'));
  P.enterWorld(other); await talk(a(x, 'b2'), 'Did you count', 'Goodbye'); assert.ok(x.f('met')); P.enterWorld(x.seed);
  const n = x.f('n'), f = (k: number) => k.toLocaleString('en-GB'); await talk(a(x, 'a'), 'I found your evens', f(n - 1), 'Goodbye'); assert.equal(x.r.end, undefined); await talk(a(x, 'a'), 'I found your evens', f(n + 1)); over(x, 'met'); assert.ok(joined(x.seed, other));
});
test('somebody else’s curtains: three ways it can go, and one of them has to be found', async () => {
  for (const [how, t] of [['both', 'back room'], ['orrin', 'Orrin’s house'], ['theirs', 'yours now']] as const) {
    const x = begin('taken'); await talk(a(x, 'a'), 'Goodbye'); assert.ok(menu.includes('About the house')); await talk(one('lf_orrin'), 'Is this your house?', 'Goodbye');
    if (how === 'both') { await use('The back window'); await talk(a(x, 'a'), 'Ask about the back room', 'About the house', 'Show Orrin'); } else await talk(a(x, 'a'), 'About the house', t);
    over(x, how); one('lf_orrin'); await talk(one('lf_orrin'), 'Goodbye');
  }
});
test('gone an hour: with the doorpost and without it', async () => {
  for (const how of ['post', 'told'] as const) { const x = begin('hour'); await talk(one('lf_tam'), 'How long', 'Goodbye'); if (how === 'post') await use('Marks on the doorpost'); await go(talk(a(x, 'a'), 'About Tam', how === 'post' ? 'Show her' : 'I’ll tell her')); over(x, how); one('lf_tam'); }
});
test('the far side of the fence: in, or left where they are', async () => {
  for (const how of ['in', 'lamp'] as const) { const x = begin('edge'); await talk(one('lf_wick'), 'Why don’t you', 'Goodbye'); await go(talk(one('lf_wick'), how === 'in' ? 'Walk in with me' : 'You don’t have to', 'Let’s find out', 'Let’s go and see', 'Hello')); over(x, how); one('lf_wick'); }
  const x = begin('edge'); await talk(one('lf_wick'), 'Why don’t you', 'You don’t have to'); await go(talk(one('lf_wick'), 'Walk in with me', 'Let’s find out', 'Let’s go and see', 'Hello')); assert.equal(x.r.end, 'lamp', 'coming in later is not a second ending');
});
test('what it’s for: goes up over days, and is still there', async () => {
  for (const [t, u] of [['Somewhere to eat', 'kitchen'], ['Somewhere to learn', 'school'], ['Somewhere to dance', 'dance']] as const) {
    const x = begin('hall'); await talk(a(x, 'a'), 'I’ve got an opinion', 'A statue', 'I’ve got an opinion', t, 'Goodbye'); assert.equal(x.r.d.use, u);
    for (const what of ['For the frame', 'For the walls', 'For the roof']) { await talk(a(x, 'a'), 'Goodbye'); assert.ok(menu.some((q) => q.startsWith(what))); for (const [id, n] of [['scrap', 10], ['screws', 8], ['cloth', 4], ['copper', 5], ['alloy', 1]] as const) S.give(G.save, id, n); await talk(a(x, 'a'), what, 'Goodbye'); assert.ok(!menu.some((q) => q.startsWith('For the')), 'one stage a day'); day(); G.save.bag = G.save.bag.map(() => null); P.enterWorld(x.seed); }
    assert.ok(G.map.props.some((p) => p.sprite === 'lm_hall2' && !p.gone)); await finish(talk(a(x, 'a'), 'Is it ready?', 'You name it')); over(x, u);
    const at = G.map.props.find((p) => p.sprite === 'lm_hall2' && !p.gone)!; P.enterWorld(x.seed); const b = G.map.props.find((p) => p.sprite === 'lm_hall2' && !p.gone)!; assert.deepEqual([b.x, b.y], [at.x, at.y]); await use(String(x.r.d.name));
  }
});
test('the petition: both places, and somebody on it who said no', async () => {
  for (const how of ['wall', 'road'] as const) { const x = begin('swing'); await talk(a(x, 'b'), 'About this swing', 'Goodbye'); await talk(a(x, 'a'), 'I know where', how === 'wall' ? 'Outside' : 'Out by the road', 'Goodbye'); for (const [id, n] of [['cloth', 3], ['screws', 10], ['scrap', 4]] as const) S.give(G.save, id, n); await talk(a(x, 'a'), 'For the swing', 'Goodbye'); await use('The swing'); assert.equal(x.r.end, undefined); day(); P.enterWorld(x.seed); await use('The swing'); over(x, how); }
});
test('a very tall wire: only one click has anybody on it, and the town can hold more lines after', async () => {
  const x = begin('mast'); for (const [id, n] of [['copper', 10], ['circuit', 2], ['battery', 1]] as const) S.give(G.save, id, n); await talk(a(x, 'a'), 'For the wire', 'Goodbye'); day(); P.enterWorld(x.seed);
  const right = ['first', 'second', 'third'][(4 - (x.seed % 3)) % 3]!, wrong = ['first', 'second', 'third'].find((k) => k !== right)!; const was = room(x.seed); await use('The tall wire', wrong, right, 'Say hello'); over(x, 'heard'); assert.ok(room(x.seed) > was); await use('The tall wire');
});
test('a letter goes out and an answer comes back, opened or not', async () => {
  for (const open of [false, true]) { const x = begin('letter', 0); await talk(a(x, 'a'), 'Is something the matter?', ...(open ? ['Read the letter'] : []), 'Goodbye'); P.enterWorld(x.to); await talk(a(x, 'b2'), 'There’s a letter', 'Goodbye'); assert.equal(heard.some((t) => /had this open/.test(t)), open); P.enterWorld(x.seed); await talk(a(x, 'a'), 'You’ve got an answer'); over(x, 'sent'); assert.ok(joined(x.seed, x.to)); }
});
test('your move: two ways to keep playing', async () => {
  for (const [how, t] of [['won', 'second board'], ['on', 'Change the rules']] as const) { const x = begin('game'); P.enterWorld(x.to); await talk(a(x, 'b2'), 'it’s your move', 'Goodbye'); P.enterWorld(x.seed); if (how === 'won') await use('A board, mid-game'); await talk(a(x, 'a'), 'They’ve seen how to win', t); over(x, how); P.enterWorld(x.to); }
});
test('it’s got the bucket: stops short, and what you do next is up to you', async () => {
  for (const how of ['left', 'dead'] as const) {
    const x = begin('nest'), n = G.map.props.find((p) => p.label === 'A nest')!; stand({ x: n.x, y: n.y + 60 }); frame(); const f = G.actors.find((q) => q.tag === 'lifefoe'); assert.ok(f?.stop);
    for (let i = 0; i < 400 && !f.held && !x.f('left') && !x.f('dead'); i++) hurt(f, 40, { from: G.player } as never); assert.ok(!f.dead, 'it died before anybody could say anything'); clicks.splice(0, 9, how === 'left' ? 'Lower the wrench' : 'Finish it'); frame(); await go(settle()); assert.ok(x.f(how));
    await talk(a(x, 'a'), 'About the thing'); over(x, how);
  }
});
test('the good pans: the one at the back gives in, and the rest run for it', async () => {
  for (const how of ['stay', 'go'] as const) {
    const x = begin('raiders'); await talk(a(x, 'a'), 'I’m ready'); for (let i = 0; i < 40; i++) frame(0.05);
    const f = G.actors.find((q) => q.tag === 'lifefoe' && q.stop); assert.ok(f, 'nobody came'); for (let i = 0; i < 400 && !f.held; i++) hurt(f, 30, { from: G.player }); clicks.splice(0, 9, how === 'stay' ? 'a door you could knock' : 'Go. Don’t'); frame(); await go(settle()); over(x, how); assert.equal(!!G.person('lf_fitch'), how === 'stay'); assert.equal(G.hostiles().filter((q) => q.tag === 'lifefoe').length, 0);
  }
});
test('no answer at one house: it cannot be hit, only sat with, in any order', async () => {
  for (const first of ['a', 'c']) {
    const x = begin('step'), door = 'A door nobody’s opened'; await use(door, 'Swing at it'); assert.ok(!x.f('sat')); await use(door, 'Knock', 'I’ll leave you'); assert.ok(!x.f('sat')); await use(door, 'Knock', 'Sit down'); assert.ok(x.f('sat'));
    for (const k of [first, first === 'a' ? 'c' : 'a']) { await use(door); assert.equal(x.r.end, undefined); await talk(a(x, k), 'Come and sit', 'Goodbye'); } await go(use(door)); over(x, 'out'); assert.ok(a(x, 'b'));
  }
});

test('lines: a town holds three, once each way, and can be taken down again', () => {
  const s = lit(6), [p, q, r, t, u] = s.lit as [number, number, number, number, number]; assert.ok(link(q, p)); assert.ok(!link(p, q)); assert.ok(!canLink(p, p)); link(p, r); link(p, t); assert.ok(!canLink(p, u)); assert.deepEqual(linked(p).sort(), [q, r, t].sort()); assert.equal(together(), 4); unlink(p, q); assert.ok(canLink(p, u)); assert.equal(together(), 3); assert.ok(!link(p, 4));
});
test('a traveller is in one place at a time, and the same one however often you look', () => {
  const s = lit(6); link(s.lit[0]!, s.lit[1]!); link(s.lit[0]!, s.lit[2]!); let seen = 0;
  for (let i = 0; i < 12; i++) { day(); const t = traveller(s.lit[0]!); assert.deepEqual(traveller(s.lit[0]!), t); if (!t) continue; seen++; P.enterWorld(s.lit[0]!); assert.equal(G.person(t.p.id), undefined); P.enterWorld(t.to); const v = G.person(`v${s.lit[0]}_${t.p.id}`); assert.ok(v || G.actors.filter((q) => q.tag === 'over').length === 2); if (v) { S.addRel(v.mem!, 5); assert.equal(v.mem, S.mem(S.delta(s, s.lit[0]!), t.p.id), 'a second memory of the same person'); } }
  assert.ok(seen > 2);
});
test('crates come, one at a time, and a full bag loses nothing', async () => {
  const s = lit(3); link(s.lit[0]!, s.lit[1]!); P.enterWorld(s.lit[0]!); const l = `Crate from ${G.profile(s.lit[1]!).name}`, all = () => s.bag.reduce((n, q) => n + (q?.n ?? 0), 0); const was = all(); await use(l); assert.ok(all() > was); P.enterWorld(s.lit[0]!); assert.ok(!G.map.props.some((p) => p.label === l)); day(3); P.enterWorld(s.lit[0]!); assert.ok(G.map.props.some((p) => p.label === l));
});
test('people come down the line to help, and ring about nothing in particular', () => {
  const s = lit(4); for (const n of s.lit.slice(1)) link(s.lit[0]!, n); P.enterWorld(s.lit[0]!); assert.equal(rally(linked(s.lit[0]!), G.map.centre).length, 2);
  const id = chat(s)!; assert.ok(id); assert.ok(lineCall(id)!.t.every((t) => !/[{}]|undefined/.test(t))); assert.equal(chat(s), undefined); assert.equal(lineCall('n|1|2|3'), undefined);
});
test('stories, lines and calls survive being written down, and rubbish does not', async () => {
  const x = begin('hall'); x.set('use', 'school'); link(G.save.lit[0]!, G.save.lit[1]!); const was = JSON.stringify([G.save.lives, G.save.links]); await reload(); assert.equal(JSON.stringify([G.save.lives, G.save.links]), was);
  const s = JSON.parse(S.encode(G.save)); s.lives = { 5: { id: 'hall', at: 1, day: 0, d: {} }, [s.lit[0]]: { id: 3 }, [s.lit[1]]: { id: 'zzz', at: 1e9, day: 'x', d: { a: {}, b: 'p1' } } }; s.links = [[1, 2, 3], [s.lit[1], s.lit[0], 1], 'x', [s.lit[0], s.lit[1], 1], [s.lit[0], s.lit[1], 9]]; const m = S.decode(JSON.stringify(s))!; assert.deepEqual(Object.keys(m.lives!), [String(s.lit[1])]); assert.deepEqual(m.lives![s.lit[1]]!.d, { b: 'p1' }); assert.equal(m.links!.length, 1); G.save = m; P.enterWorld(s.lit[1]); assert.deepEqual(going(), []);
});
test('a save from 1.3 opens, plays, and its towns begin to ring', () => {
  const s = S.decode(readFileSync(new URL('./fixtures/save-1.3.0.json', import.meta.url), 'utf8'))!; start(P.GARAGE); G.save = s; G.forget(); mend(s); assert.equal(s.lives, undefined); assert.equal(s.links, undefined);
  for (const n of s.lit) P.enterWorld(n); P.enterCitadel(); P.enterGarage(); let n = 0; for (let i = 0; i < 80; i++) { s.clock += S.DAY; if (offer(s) !== undefined) n++; for (const x of going(s)) if (i % 3 === 0) { x.r.end = Object.keys(LIFE[x.r.id]!.ends)[0]!; x.r.at = 99; } } assert.ok(n >= 12, `only ${n}`); const t = S.encode(s); assert.ok(S.decode(t)!.lives); assert.ok(t.length < 260_000);
});
test('the map is asked for, built once, and nobody’s bulb moves', async () => {
  const s = lit(2); s.story.gun = 1; P.enterGarage(); assert.ok(!G.map.byTag.get('mapoflights')); const pass = async () => { for (let i = 0; i < 60; i++) frame(0.05); await settle(); };
  await pass(); assert.equal(s.story.lines, 1); assert.ok(lineCall('n0|' + s.lit[1])!.t.every((t) => !/[{}]|undefined/.test(t)));
  await use(G.map.byTag.get('machine')!.label!); assert.equal(s.story.lines, 2); await pass(); assert.equal(s.story.lines, 3); assert.ok(G.map.byTag.get('mapoflights')); const n = heard.length; P.enterGarage(); await pass(); assert.ok(!heard.slice(n).some((t) => /cupboard door/.test(t)));
  const at = Array.from({ length: 150 }, (_, i) => bulb(i).join()); assert.equal(new Set(at).size, 150); assert.ok(bulb(149).every((k) => k >= 0 && k <= 1));
});

const pass = async () => { for (let i = 0; i < 60; i++) frame(0.05); await settle(); };
test('coming back after a year off, the machine has one new voice a day on it', async () => {
  const s = S.decode(readFileSync(new URL('./fixtures/save-1.3.0.json', import.meta.url), 'utf8'))!; start(P.GARAGE); G.save = s; G.forget(); mend(s); const mine = () => String(s.story.inbox ?? '').split(',').filter((q) => /^(n0|l)\|/.test(q)).length;
  P.enterGarage(); await pass(); assert.equal(s.story.lines, 1); assert.equal(mine(), 1); assert.equal(Object.keys(s.lives ?? {}).length, 0);
  s.clock += S.DAY; await pass(); assert.equal(Object.keys(s.lives ?? {}).length, 1); assert.equal(mine(), 2);
});
test('no two people of the same name come to visit on the same day', () => {
  const s = S.decode(readFileSync(new URL('./fixtures/save-1.3.0.json', import.meta.url), 'utf8'))!; start(P.GARAGE); G.save = s; G.forget(); mend(s); const seen = new Set<number>();
  for (let i = 0; i < 60; i++) { s.clock += S.DAY; const l = P.sent(s), n = l.map((k) => (JSON.parse(String(s.story['guest:' + k])) as { name: string }).name); assert.equal(new Set(n).size, n.length); for (const c of s.crew) assert.ok(!n.slice(1).includes(c.name)); for (const k of l) seen.add(k); }
  assert.ok(seen.size >= s.lit.length - 2);
});

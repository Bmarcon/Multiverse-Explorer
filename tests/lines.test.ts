// Two lit towns on one line, in a real 1.3 save: who is over for the day, whose stories are laid out side by side, and how many lines a mast is worth.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { G, P, S, heard, reload, start, talk } from './help/play.ts';
import { mend } from '../src/game/session.ts';
import { ROOM, ROOM_MAST, canLink, link, linked, room } from '../src/game/lines.ts';
import { word } from '../src/game/talk.ts';
import { roster } from '../src/game/places.ts';
import { Cx, LIFE } from '../src/story/lives/lib.ts';
import type { Actor } from '../src/game/actor.ts';

const A = 20006, B = 20015, text = readFileSync(new URL('./fixtures/save-1.3.0.json', import.meta.url), 'utf8');
function old(): S.Save { start(P.GARAGE); G.forget(); const s = G.save = S.decode(text)!; mend(s); s.clock = 40 * S.DAY + 700; s.lives = {}; assert.ok(link(A, B)); return s; }
const ids = (n: number) => roster(n).filter((p) => p.job !== 'child' && !p.story).map((p) => p.id);
const life = (n: number, id: string, d: S.LifeRec['d'], end?: string): Cx => { G.save.lives![n] = { id, at: end ? 99 : 1, day: 39, d, ...(end ? { end } : {}) }; return new Cx(n, G.save.lives![n]!); };
const visitor = (): Actor => { const v = G.actors.find((a) => a.person?.id === `v${B}_p5` && !a.gone); assert.ok(v, 'nobody came over: ' + G.actors.map((a) => a.person?.id).join()); return v; };
const asked = async (a: Actor, t: string) => { heard.length = 0; await talk(a, t, 'Goodbye'); assert.ok(heard.length); for (const q of heard) assert.ok(typeof q === 'string' && !/undefined/.test(q), String(q)); return [...heard]; };
const menu = (a: Actor) => word.topics(a, async () => {}).map((q) => q.t);

test('a visitor is not asked about a sentence that is stuck in this town, and everybody who lives here can be', async () => {
  old(); const [a, b, c] = ids(A); life(A, 'half', { a: a!, b: b!, c: c! }); P.enterWorld(A); const v = visitor(); assert.ok(!menu(v).some((t) => /sentence/.test(t)));
  await talk(v, 'How are you finding it?', 'Goodbye'); for (const id of ids(A)) { const q = G.person(id); if (q && !q.gone && [b, c].indexOf(id) < 0 && id !== a) await asked(q, 'Is there a sentence stuck'); }
});
test('nor whether they counted, which is for whoever was here in the dark', async () => {
  const s = old(), C = s.lit.find((n) => n !== A && n !== B)!; life(C, 'counting', { a: ids(C)[0]!, to: A, b2: ids(A)[0]!, n: 30001 }); P.enterWorld(A); assert.ok(!menu(visitor()).some((t) => /count/.test(t)));
  const said = new Set<string>(); for (const id of ids(A).slice(1)) { const q = G.person(id); if (q && !q.gone) { const pick = async () => (await asked(q, 'Did you count')).filter((t) => /hummed|dogs|stairs/.test(t)), l = await pick(); assert.equal(l.length, 1); assert.deepEqual(await pick(), l, 'a different answer to the same question'); said.add(l.join()); } } assert.ok(said.size > 1);
});
test('one story being laid out again leaves the other where it was', () => {
  old(); const [a, b, c] = ids(A), half = life(A, 'half', { a: a!, b: b!, c: c! }); life(B, 'game', { a: ids(B)[0]!, to: A, b2: ids(A)[3] ?? a! }, Object.keys(LIFE.game!.ends)[0]); P.enterWorld(A);
  const boards = () => G.map.props.filter((p) => p.label === 'A board, mid-game' && !p.gone), board = boards()[0]; assert.ok(board, 'no board: ' + G.map.props.map((p) => p.label).filter(Boolean).join()); const ladders = () => G.map.props.filter((p) => p.label === 'A ladder' && !p.gone).length, solid = [...G.map.solid], actors = G.actors.filter((q) => !q.gone);
  assert.equal(ladders(), 1); for (let i = 0; i < 3; i++) half.redo(); assert.deepEqual(boards(), [board]); assert.equal(ladders(), 1); assert.deepEqual([...G.map.solid], solid, 'the ground is not as it was'); assert.deepEqual(G.actors.filter((q) => !q.gone), actors); if (board.tag) assert.equal(G.map.byTag.get(board.tag), board);
  P.enterGarage(); P.enterWorld(A); assert.equal(boards().length, 1); assert.equal(ladders(), 1);
});
test('what one story let loose is not taken away by another', () => {
  old(); const [a, b, c] = ids(A); life(B, 'half', { a: ids(B)[0]!, b: ids(B)[1]!, c: ids(B)[2]! }); const half = new Cx(B, G.save.lives![B]!), step = life(A, 'step', { a: a!, b: b!, c: c! }); P.enterWorld(A); const dark = () => G.actors.filter((q) => q.tag === 'lifedark' && !q.gone).length, n = dark(); assert.ok(n); half.redo(); assert.equal(dark(), n); step.redo(); assert.equal(dark(), n);
});
test('only a mast that was heard holds five lines, and a line that is up stays up', async () => {
  const s = old(); s.lives![A] = { id: 'mast', at: 99, day: 39, d: { a: 'p1' }, end: 'cut' }; assert.equal(room(A), ROOM); s.lives![A]!.end = 'heard'; assert.equal(room(A), ROOM_MAST);
  const more = s.lit.filter((n) => n !== A && n !== B).slice(0, 4); for (const n of more) assert.ok(link(A, n)); assert.equal(linked(A).length, 5); s.lives![A]!.end = 'cut'; P.enterGarage(); const t = await reload(); assert.equal(room(A, t), ROOM); assert.equal(linked(A, t).length, 5); assert.ok(!canLink(A, t.lit.find((n) => n !== A && !linked(A, t).includes(n)) ?? -1, t));
});

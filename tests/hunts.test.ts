import { test } from 'node:test';
import assert from 'node:assert/strict';
import { G, P, S, clicks, finish, heard, menu, reload, start, stand, talk, tick, toasts, talkTo } from './help/play.ts';
import { frame, frames, settle, use } from './help/walk.ts';
import { HUNTS, NEW, casebook, offered, owing, take } from '../src/story/hunts/index.ts';
import { HUNT, folk, live, numbers, rec, target } from '../src/story/hunts/lib.ts';
import { WANTED, begin, end, fighting, lampsNow, shine } from '../src/story/hunts/foes.ts';
import { bright } from '../src/story/hunts/two.ts';
import { profile } from '../src/world/profile.ts';
import { cards } from '../src/story/square/board.ts';
import { CASES } from '../src/content/square.ts';
import { earned } from '../src/story/square/museum.ts';
import { mend } from '../src/game/session.ts';
import { hurt } from '../src/game/combat.ts';
import type { Actor } from '../src/game/actor.ts';

/** Known at the Citadel, and with enough of a name to be offered anything. */
function known(born = 123456789): S.Save { const s = start(P.GARAGE, 0, born); s.act = 3; s.story.nine = s.story.wait = s.story.gun = 1; s.fame = 900; s.up.scan1 = 1 as never; s.clock = 30 * S.DAY + 700; return s; }
const go = (id: string, born?: number): S.MystRec => { const s = known(born); const r = take(HUNT[id]!, s); assert.ok(r); return r; };
const who = (id: string): Actor => { const a = G.actors.find((q) => q.person?.id === id && !q.gone && !q.hidden); assert.ok(a, `${id} is not here`); return a; };
const N = (r: S.MystRec, k: string) => Number(r.d[k]);
/** Everybody in town is asked about it, until there is nothing left to be told. */
async function canvass(id: string): Promise<void> { for (const p of folk()) { const a = G.person(p.id)!; a.hidden = false; await talk(a, `Ask about ${HUNT[id]!.about}`, 'Goodbye'); } }
/** Hits whoever it is until they stop, however they like to be hit. */
async function beat(...picks: string[]): Promise<void> {
  const a = fighting(); assert.ok(a, 'nobody to fight'); G.player.hp = G.player.maxHp = 1e6; clicks.splice(0, 20, ...picks);
  for (let i = 0; i < 400 && !a.held; i++) { a.guard = false; hurt(a, a.maxHp * 0.12, { from: G.player }); } assert.ok(a.held, 'would not stop'); tick(); await settle(); assert.equal(fighting(), undefined); assert.equal(G.busy, 0);
}
const ott = async () => { P.enterCitadel(); const n = owing().length; assert.ok(n); const h = owing()[0]![0], c = G.save.credits; await talk(who('ott'), `About ${h.who}`); assert.ok(G.save.credits > c); assert.equal(owing().length, n - 1); };

test('a name goes up when you are known, one at a time, and stays until it is settled', () => {
  const s = start(P.CITADEL); assert.equal(offered(s), undefined); known(); const h = offered()!; assert.equal(h.id, 'quill'); G.save.clock += 40 * S.DAY; assert.equal(offered()!.id, 'quill');
  const r = take(h)!; assert.equal(offered(), undefined); r.done = 'jail'; r.day = S.day(G.save); assert.equal(offered(), undefined); G.save.clock += 2 * S.DAY; const next = offered(); assert.ok(next && next.id !== 'quill'); assert.equal(offered(), next);
});
test('every name goes up in the end, in some order or other', () => {
  for (const b of [5, 77, 123456789]) { known(b); const seen: string[] = []; for (let i = 0; i < 12; i++) { const h = offered(); if (!h) { G.save.clock += S.DAY; continue; } const r = take(h)!; seen.push(h.id); r.done = Object.keys(h.ends)[0]!; G.save.clock += 3 * S.DAY; } assert.equal(new Set(seen).size, HUNTS.length - 1, seen.join()); }
});
test('the numbers are the same for the same save, are somewhere you can go, and only one of them fits', () => {
  for (const h of HUNTS) for (const b of [1, 99, 4242]) {
    const r = go(h.id, b), again = go(h.id, b); assert.deepEqual(r.d, again.d, h.id); for (const [k, v] of Object.entries(r.d)) if (typeof v === 'number' && 'abtwn'.includes(k[0]!) ) { const p = profile(v, G.save.zero); assert.ok(p.danger <= 8 && !p.authored && !p.rare && v >= 1000 && v < 100000, `${h.id} ${k} ${v}`); }
    const l = numbers(r); if (!l.length) continue; assert.equal(new Set(l).size, 5); const T = target(r), of = (p: typeof T) => (h.id === 'gale' ? p.weather : p.biome), fits = l.filter((q) => { const p = profile(q, G.save.zero); return of(p) === of(T) && p.landform === T.landform; }); assert.deepEqual(fits, [T.seed], h.id);
  }
});
test('a number with a hole in it has one digit that fits', () => {
  for (const b of [1, 7, 4242]) { const r = go('sabine', b); for (const [k, i, f] of [['b', 1, 'biome'], ['t', 2, 'law']] as const) { const q = String(N(r, k)), T = profile(N(r, k), G.save.zero); const same = Array.from({ length: 10 }, (_, d) => profile(Number(q.slice(0, i) + d + q.slice(i + 1)), G.save.zero)).filter((p) => p[f] === T[f]); assert.equal(same.length, 1, k); } }
});
test('Vacant Possession: a table, a liar, and the right number', async () => {
  const r = go('quill'), s = G.save; P.enterWorld(N(r, 'a')); await use('A folding table'); assert.ok(r.found.includes('book')); await canvass('quill'); for (const k of ['land', 'lie', 'sold']) assert.ok(r.found.includes(k), k);
  assert.ok(!heard.some((t) => t.includes('five credits'))); await use('His other shoes');
  const liar = folk()[1 % folk().length]!; await talk(G.person(liar.id)!, 'His shoes haven’t', 'Goodbye'); assert.ok(r.found.includes('paid'));
  const wrong = numbers(r).find((q) => q !== N(r, 't'))!; P.enterWorld(wrong); assert.equal(r.d['x' + wrong], 1); assert.match(casebook()[0]!.lines[0]!, new RegExp(`Not ${wrong}`));
  P.enterWorld(N(r, 't')); await talk(who('quill'), 'Show him the receipt'); assert.ok(fighting()); await beat('I’ll go and look'); assert.ok(!r.done); assert.ok(r.found.includes('him'));
  P.enterWorld(N(r, 'w')); await use('A great many deeds'); P.enterWorld(N(r, 't')); await talk(who('quill'), 'Give them their money back'); assert.equal(r.done, 'paid'); await ott(); assert.equal(s.hunts!.quill!.d.paid, 1); assert.ok(earned(s, 'w.quill'));
  for (let d = 0; d < 2; d++) { P.enterCitadel(); await talk(who('quill'), 'How are the eleven?', 'Goodbye'); } P.enterWorld(N(r, 'a')); await talk(G.person(folk()[0]!.id)!, 'Any more of Ambrose Quill?', 'Goodbye');
});
test('Vacant Possession: straight to the cells, without asking anybody', async () => {
  const r = go('quill'); P.enterWorld(N(r, 't')); await talk(who('quill'), 'Eleven people'); await beat('You’re coming with me'); assert.equal(r.done, 'jail'); await ott();
});
test('walking out of a fight leaves him where he was', async () => {
  const r = go('quill'); P.enterWorld(N(r, 't')); await talk(who('quill'), 'Eleven people'); assert.ok(fighting()); const seed = G.seed; P.enterGarage(); tick(); assert.equal(fighting(), undefined); P.enterWorld(seed); assert.equal(fighting(), undefined); who('quill');
  await talk(who('quill'), 'Eleven people'); await reload(); assert.equal(fighting(), undefined); who('quill'); assert.equal(G.save.hunts!.quill!.done, undefined);
});
for (const [c, how] of [['Pull them out', 'eased'], ['Finish it', 'dead']] as const) test('Old Marrow: ' + how, async () => {
  const r = go('marrow'); P.enterWorld(N(r, 'a')); await canvass('marrow'); for (const l of ['A cart, on its side', 'A dent in a boulder', 'Half a spear']) { await use(l); assert.ok(HUNT.marrow!.goal(r).includes(String(r.d.w))); }
  // The words say one of eight ways. The bones he's dropped say the rest.
  const q = G.map.props.find((p) => p.label === 'Half a spear')!, bones = G.map.props.filter((p) => p.sprite === 'pr_deep_8' && p.floor).slice(-1)[0]!; const D = { east: 0, 'south-east': 1, south: 2, 'south-west': 3, west: 4, 'north-west': 5, north: 6, 'north-east': 7 }[String(r.d.w)]! * Math.PI / 4, off = Math.abs(Math.atan2(Math.sin(Math.atan2(bones.y - q.y, bones.x - q.x) - D), Math.cos(Math.atan2(bones.y - q.y, bones.x - q.x) - D))); assert.ok(off < 0.55, `${r.d.w} is ${off} out`); stand(bones); tick();
  assert.ok(fighting(), 'the directions do not lead to him'); await beat(c); assert.equal(r.done, how); await ott();
});
test('Old Marrow cannot be hurt until he has hit something', () => {
  const r = go('marrow'); P.enterWorld(N(r, 'a')); const a = begin('marrow', G.map.spawn.x + 120, G.map.spawn.y); const hp = a.hp; tick(0.1); hurt(a, 50, { from: G.player }); assert.equal(a.hp, hp); a.start('stun', 2); tick(0.1); hurt(a, 50, { from: G.player }); assert.ok(a.hp < hp); end();
});
test('Subject Eleven: free, and then back to whoever sent you', async () => {
  const r = go('eleven'); P.enterWorld(N(r, 'a')); await talk(who('marn')); assert.ok(r.found.includes('list')); await use('Drawings on the wall'); await use('The bins'); await use('A game, half played');
  P.enterWorld(N(r, 't')); await talk(who('eleven'), 'It’s your turn', 'any more tests', 'They play draughts'); assert.equal(r.d.free, 1); assert.ok(!r.done); P.enterWorld(N(r, 'a')); await talk(who('marn'), 'Give her the leaving card', 'It likes Thursdays'); assert.equal(r.done, 'free'); await ott(); P.enterCitadel(); await talk(who('eleven'), 'Play it at draughts', 'Goodbye');
});
test('Subject Eleven: a fight, without having been to the laboratory', async () => {
  const r = go('eleven'); P.enterWorld(N(r, 't')); await talk(who('eleven'), 'supposed to come'); await beat('I’ve got to take you back'); assert.equal(r.done, 'back'); await ott(); P.enterWorld(N(r, 'a')); await talk(who('marn'));
  const q = go('eleven'); P.enterWorld(N(q, 't')); await talk(who('eleven'), 'supposed to come'); await beat('any more tests', 'Whatever they like'); assert.equal(q.d.free, 1); P.enterWorld(N(q, 'a')); await talk(who('marn'), 'It signed', 'Leave it alone'); assert.equal(q.done, 'free');
});
test('Subject Eleven only falls for a thing once', () => {
  const r = go('eleven'); P.enterWorld(N(r, 't')); const a = begin('eleven', G.player.x + 60, G.player.y); G.player.act = 'light'; tick(); hurt(a, 9, { from: G.player }); tick(); assert.ok(a.guard); const hp = a.hp; hurt(a, 9, { from: G.player }); assert.equal(a.hp, hp); G.player.act = 'heavy'; tick(); assert.ok(!a.guard); hurt(a, 9, { from: G.player }); assert.ok(a.hp < hp); end();
});
for (const [picks, how] of [[['I never found you', 'ring me'], 'deal'], [['I never found you', 'What’s it worth'], 'deal'], [['about the form'], 'taken']] as const) test('Breaking and Entering: ' + picks.join(), async () => {
  const r = go('sabine'); P.enterWorld(N(r, 't')); assert.ok(!G.actors.some((a) => a.person?.id === 'sabine')); P.enterWorld(N(r, 'a')); await use('A hole that hasn’t quite shut'); assert.equal(HUNT.sabine!.at(r), undefined); P.enterWorld(N(r, 'b')); await use('A hole that hasn’t quite shut');
  P.enterWorld(N(r, 't')); await talk(who('sabine'), 'little shirt'); await beat(...picks); assert.equal(r.done, how); await ott(); if (how === 'taken' || r.d.friend) { P.enterCitadel(); await talk(who('sabine'), 'Who did you', 'Goodbye'); }
});
for (const how of ['led', 'dead'] as const) test('Lights Out: ' + how, async () => {
  const r = go('lamp'); P.enterWorld(N(r, 'a')); await canvass('lamp'); await use('A dead lamp'); await use('Another dead lamp'); const liar = folk()[1 % folk().length]!; await talk(G.person(liar.id)!, 'There’s a thumbprint', 'Goodbye'); assert.ok(r.found.includes('snuffed'));
  assert.equal(G.map.props.filter((p) => p.label === 'Light the lamp').length, 4); for (let i = 0; i < 4; i++) await use('Light the lamp'); for (let i = 0; i < 30 && !fighting(); i++) tick(0.1); assert.equal(lampsNow().length, 4);
  if (how === 'dead') { await beat('Finish it'); assert.equal(r.done, 'dead'); await ott(); return; } await beat('Pick up a lamp'); assert.equal(r.d.lead, 1);
  await reload(); const q = G.save.hunts!.lamp!; for (let i = 0, k = 1000; i < 2; k++) if (!bright(profile(k)) && !G.save.worlds[k] && !profile(k).rare) { P.enterWorld(k); i++; } assert.ok(N(q, 'hint')); assert.ok(bright(profile(N(q, 'hint'))));
  P.enterWorld(N(q, 'hint')); for (const w of G.map.groups) w.r = 0; stand({ x: G.map.spawn.x + 200, y: G.map.spawn.y }); G.combatT = 0; for (let i = 0; i < 5; i++) tick(0.1); await settle(); assert.equal(q.done, 'led'); await ott();
});
test('the Lamp-Eater can be hurt while it feeds, and what it feeds on goes out', () => {
  const r = go('lamp'); P.enterWorld(N(r, 'a')); const l = G.map.props.filter((p) => p.label === 'Light the lamp'); l.forEach((q) => shine(q, true)); for (let i = 0; i < 30 && !fighting(); i++) tick(0.1); const a = fighting()!; assert.ok(a); const hp = a.hp; tick(0.1); hurt(a, 40, { from: G.player }); assert.equal(a.hp, hp);
  let fed = false; for (let i = 0; i < 400; i++) { a.act = 'idle'; tick(0.05); if (!a.guard) { fed = true; break; } } assert.ok(fed); hurt(a, 5, { from: G.player }); assert.ok(a.hp < hp); for (let i = 0; i < 300; i++) tick(0.05); assert.ok(l.some((q) => !q.n)); end();
});
for (const [c, how] of [['Come back and tell him', 'ott'], ['I didn’t find you', 'left'], ['I’ve still got to', 'in']] as const) test('The Marshal: ' + how, async () => {
  const r = go('teague'); P.enterCitadel(); await talk(who('ott'), 'facing the wall', 'Goodbye'); assert.ok(r.found.includes('cold')); await talk(who('nine'), 'Did you ever register', 'Goodbye'); await talk(who('magda'), 'Did you know Marshal', 'Goodbye'); assert.ok(r.found.includes('photo')); await talk(who('ott'), 'That’s snow', 'Goodbye'); assert.ok(r.found.includes('told'));
  assert.equal(target(r).biome, 'frost'); P.enterWorld(N(r, 't')); await talk(who('teague'), 'I’ve got a poster'); await beat(c); assert.equal(r.done, how); await ott(); if (how === 'ott') { P.enterCitadel(); await talk(who('teague'), 'best week', 'Goodbye'); } if (how === 'left') { P.enterWorld(N(r, 't')); await talk(who('teague'), 'best week', 'Goodbye'); }
});
test('The Marshal: the photograph turns up even if Magda is gone', async () => {
  const r = go('teague'); S.mem(S.delta(G.save, P.CITADEL), 'magda').dead = true; P.enterCitadel(); await talk(who('ott'), 'facing the wall', 'Goodbye'); await talk(who('nine'), 'Did you ever register', 'Goodbye'); assert.ok(r.found.includes('photo'));
});
for (const [c, how] of [['All of it goes back', 'back'], ['Is there one', 'one']] as const) test('Fair Weather: ' + how, async () => {
  const r = go('gale'); P.enterWorld(N(r, 'a')); assert.equal(G.prof!.weather, 'clear'); await use('What he left behind'); await canvass('gale'); P.enterWorld(N(r, 't')); await talk(who('gale'), 'wants its'); const law = G.prof!.law; G.prof = { ...G.prof!, law: 'swift' }; await beat(c); assert.equal(G.prof!.law, law); assert.ok(!r.done);
  P.enterWorld(N(r, 'a')); assert.equal(G.prof!.weather, 'clear'); await use('A good place to take a cork out'); assert.equal(r.done, how); assert.notEqual(G.prof!.weather, 'clear'); await ott(); P.enterWorld(N(r, 'a')); assert.notEqual(G.prof!.weather, 'clear');
});
for (const [first, c, how] of [['dorrit', 'It’s one digit', 'met'], ['hob', 'It’s one digit', 'met'], ['hob', 'take', 'rings'], ['dorrit', 'take', 'rings']] as const) test(`Two of a Kind: ${first} first, ${how}`, async () => {
  const s = known(); P.enterCitadel(); const card = cards().find((q) => q.id === 'vane')!; assert.ok(card.run); card.run(); const r = s.hunts!.vane!, L = [['dorrit', N(r, 'a')], ['hob', N(r, 'b')]] as [string, number][]; if (first === 'hob') L.reverse(); const cr = s.credits;
  for (const [id, seed] of L) { P.enterWorld(seed); await talk(who(id)); if (id === L[1]![0]) { await talk(who(id)); } await use('A ticket stub'); } await talk(who(L[1]![0]), c); assert.equal(r.done, how); assert.ok(s.credits > cr); assert.equal(owing().length, 0);
  P.enterWorld(N(r, 'a')); if (how === 'met') { await talk(who('dorrit')); await talk(who('hob')); } P.enterWorld(N(r, 'b')); assert.ok(!G.actors.some((a) => a.person?.id === 'hob'));
});
test('if nobody is left to ask, somebody wrote it down', async () => {
  const r = go('quill'), d = S.delta(G.save, N(r, 'a')); for (const p of P.roster(N(r, 'a'))) S.mem(d, p.id).dead = true; P.enterWorld(N(r, 'a')); await use('Statements, in an envelope'); for (const k of ['land', 'sold', 'paid']) assert.ok(r.found.includes(k)); await use('A folding table');
});
test('it is all there after Continue, and a save from before it opens', async () => {
  const r = go('quill'); P.enterWorld(N(r, 'a')); await use('A folding table'); const d = JSON.stringify(G.save.hunts); await reload(); assert.equal(JSON.stringify(G.save.hunts), d); assert.ok(live('quill'));
  const raw = JSON.parse(S.encode(G.save)) as Record<string, unknown>; (raw as { hunts: unknown }).hunts = { quill: 5, x: { at: 'no' }, marrow: { at: 1, day: 3, found: ['turn', 7], d: { a: 5 } } }; const m = S.decode(JSON.stringify(raw))!; mend(m); assert.deepEqual(Object.keys(m.hunts!), ['marrow']); assert.equal(rec('quill', m), undefined);
});
test('everything has words: notes, cards, cases, plinths and an ending for each way out', () => {
  const c = CASES.find((q) => q.id === 'wanted')!; for (const h of HUNTS) { assert.ok(c.pieces.some((p) => p.id === 'w.' + h.id), h.id); for (const e of Object.keys(h.ends)) { assert.ok(h.after[e], `${h.id} ${e}`); if (h.report) assert.ok(h.report[e]?.length); } if (h.report) assert.ok(NEW[h.id]); }
  for (const id of Object.keys(WANTED)) assert.ok(WANTED[id]!.boss);
});
void frame; void frames; void finish; void menu; void toasts; void talkTo;

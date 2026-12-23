// Every mystery from its hook to its end, with the game closed and opened half way.
import test from 'node:test';
import assert from 'node:assert/strict';
import { G, P, S, clicks, finish, heard, menu, reload, stand, start, talk, tick, toasts } from './help/play.ts';
import { findTarget, useProp } from '../src/game/interact.ts';
import { MYSTERIES, SURE, follow, missed, order, pages, rumour } from '../src/story/mysteries/index.ts';
import { begin } from '../src/story/mysteries/lib.ts';
import { amble } from '../src/story/mysteries/village.ts';
import { flags, shipSeed, signal } from '../src/story/mysteries/light.ts';
import { stop } from '../src/story/mysteries/other.ts';
import { HOUSE } from '../src/story/mysteries/ines.ts';
import { herSeed } from '../src/story/mysteries/post.ts';
import { trailOf as corinTrail } from '../src/story/mysteries/corin.ts';
import { isListed, rareOf, seek } from '../src/world/profile.ts';
import { FlowField } from '../src/world/map.ts';
import { Rng } from '../src/engine/rng.ts';

const ordinary = (k: number) => seek(new Rng(k), (p) => p.people >= 4 && p.danger <= 5 && p.state !== 'cartel');
/** Walks up to something and uses it, the way the action button does. */
async function use(label: string, ...picks: string[]): Promise<void> {
  const q = G.map.props.find((p) => p.label === label && !p.gone); assert.ok(q, `no “${label}” here, only ${G.map.props.filter((p) => p.label && p.tag?.startsWith('echo')).map((p) => p.label).join(', ')}`);
  stand({ x: q.x, y: q.y + 14 }); findTarget(); const { useProp } = await import('../src/game/interact.ts');
  clicks.splice(0, 20, ...picks); await finish(useProp(q));
}
async function settle(): Promise<void> { for (let i = 0; i < 60; i++) { await new Promise((r) => setImmediate(r)); for (const w of G.waits.splice(0)) w.ok(); for (const a of G.actors) if (a.script) { const s = a.script; a.script = undefined; a.x = s.x; a.y = s.y; s.done(); } if (!G.busy && i > 6) break; } assert.equal(G.busy, 0); }
const run = async (secs: number, dt = 0.1) => { for (let t = 0; t < secs; t += dt) { tick(dt); G.time += dt; } await settle(); };

test('nothing turns up before the Citadel, then one at a time, and always by the fifth', () => {
  for (const born of [11, 222, 3333, 44444]) {
    const s = start(P.GARAGE, 0, born), seen: string[] = []; s.story.visits = 0; const L = Array.from({ length: 60 }, (_, i) => ordinary(born * 100 + i));
    for (const n of L.slice(0, 8)) P.enterWorld(n);
    assert.equal(s.myst, undefined, 'before the Citadel');
    s.story.visits = 1; let since = 0, told = false;
    for (const n of L.slice(8)) {
      if (Object.keys(s.worlds).includes(String(n))) continue;
      const was: number = Object.keys(s.myst ?? {}).length; P.enterWorld(n); since++;
      const now: number = Object.keys(s.myst ?? {}).length; assert.ok(now - was <= 1);
      if (now > was) { assert.ok(since <= SURE + 1 || told, `${since} worlds without one`); told = false; assert.ok(!missed(s) || missed(s)![1].seed === n || !missed(s)![1].seed); since = 0; for (const r of Object.values(s.myst!)) if (!r.at) { r.at = 1; r.found.push('x'); } }
      // The ones that need a certain sort of country can only wait for it. Ladle knows where there is some.
      else if (since > SURE) { const f = rumour(s); assert.ok(f?.seed, `${since} worlds, and nobody has heard anything`); assert.ok(!missed(s) && order(s).every((m) => s.myst?.[m.id] || !m.call && !m.fits(G.profile(n)))); told = true; }
      if (now === MYSTERIES.length) break;
    }
    seen.push(...Object.keys(s.myst ?? {})); assert.ok(seen.length >= MYSTERIES.length - 1); assert.equal(new Set(seen).size, seen.length);
  }
});
test('a hook is never laid somewhere hand-made, and waits where it was laid', () => {
  const s = start(P.GARAGE, 0, 77); s.story.visits = 1; s.story.mystgap = 9;
  for (const n of [42, 7, 100, 314]) { P.enterWorld(n); assert.equal(s.myst, undefined, String(n)); assert.ok(isListed(n)); }
  s.story.mystgap = 9; const id = MYSTERIES.find((m) => !m.call)!.id; const n = ordinary(5); begin(s, id, n); P.enterWorld(ordinary(6)); P.enterWorld(n);
  assert.equal(s.myst![id]!.at, 0); assert.equal(rumour(s)!.seed, n);
});
test('when nothing suits, Ladle has heard of a number', () => {
  const s = start(P.GARAGE, 0, 78); s.story.visits = 1; assert.equal(rumour(s), undefined); s.story.mystgap = SURE; const r = rumour(s)!; assert.ok(r.seed && r.t.includes(String(r.seed))); assert.equal(rareOf(r.seed), undefined);
  assert.equal(rumour(s)!.seed, r.seed, 'the same number every time you ask'); follow(s, r); assert.equal(s.myst![r.m.id]!.seed, r.seed); assert.ok(s.marks[r.seed]);
});
test('the journal shows only what has been seen, and nudges after a few quiet days', () => {
  const s = start(P.GARAGE, 0, 79); begin(s, 'corin', ordinary(9)); assert.deepEqual(pages(s), []);
  s.myst!.corin!.at = 1; s.myst!.corin!.found.push('body'); assert.equal(pages(s)[0]!.lines.length, 1); assert.equal(pages(s)[0]!.nudge, undefined);
  s.clock += 4 * S.DAY; assert.ok(pages(s)[0]!.nudge);
});
test('a damaged record is mended and an unknown one is kept', () => {
  const s = start(P.GARAGE); s.myst = { corin: { at: 2, day: 1, found: ['body', 'body', 'x'.repeat(80)], d: { a: 1, b: 'x'.repeat(200) } }, later: { at: 1, day: 0, found: [], d: {} } } as never; (s.myst as Record<string, unknown>).bad = 7;
  const t = S.decode(S.encode(s))!; assert.deepEqual(t.myst!.corin!.found, ['body']); assert.deepEqual(t.myst!.corin!.d, { a: 1 }); assert.ok(t.myst!.later); assert.equal(t.myst!.bad, undefined);
  delete t.myst; assert.equal(S.decode(S.encode(t))!.myst, undefined);
});

for (const [name, wrong, half] of [['straight through', [], false], ['wrong at first, and closed half way', ['It’s me', 'It’s the watch', 'It’s the time'], true]] as const) test(`The Man Who Keeps Dying, ${name}`, async () => {
  let s = start(P.GARAGE, 0, 4242); s.story.visits = 1; begin(s, 'corin', ordinary(21)); const r = () => s.myst!.corin!, q = corinTrail(r());
  assert.equal(new Set(Object.values(q)).size, 4);
  P.enterWorld(q.d); assert.ok(!G.person('corin'), 'nobody there before you have a reason to look');
  P.enterWorld(q.a); await use('Somebody lying down'); assert.equal(r().at, 1); assert.ok(s.dialled.includes(q.b));
  const local = G.actors.find((a) => a.person && !a.person.story && !a.hidden); if (local) { await talk(local, 'Did anybody see'); assert.ok(r().found.includes('doors')); }
  if (half) s = await reload();
  P.enterWorld(q.b); await use('Two cups'); const c = G.person('corin')!; assert.ok(c); assert.equal(c.mem, s.worlds[-2]!.people.corin);
  stand({ x: c.x + 40, y: c.y + 30 }); tick(0.1); await settle(); assert.equal(r().at, 2); await use('Marked crate'); assert.ok(s.dialled.includes(q.c));
  if (half) s = await reload(); if (half) { assert.ok(!G.person('corin')); await use('Marked crate'); }
  P.enterWorld(q.c); await use('The man in the brown coat'); await use('Notebook'); assert.equal(r().at, 3); assert.ok(s.dialled.includes(q.d));
  s.clock += 2 * S.DAY; P.enterWorld(q.a); await use('A small grave');
  P.enterWorld(q.d); if (half) { s = await reload(); }
  for (const w of wrong) { await talk(G.person('corin')!, w); assert.ok(!r().done && !r().d.right); }
  heard.length = 0; await talk(G.person('corin')!, 'It only comes', 'Let me get ready'); assert.ok(heard.some((t) => t.includes('geese'))); assert.ok(r().d.right);
  if (half) s = await reload();
  await talk(G.person('corin')!, 'Budge up'); const a = G.person('corin')!; stand({ x: a.x + 20, y: a.y + 10 }); await run(5); assert.ok(G.meter);
  stand({ x: a.x + 600, y: a.y }); for (const f of G.hostiles()) f.gone = true; await run(9); assert.ok(Number(r().d.fell) >= 1, 'it comes for him when he is alone'); assert.ok(!r().done);
  stand({ x: a.x + 20, y: a.y + 10 }); clicks.push('Home, mostly'); await run(46); await settle(); assert.equal(r().done, 'saved'); assert.ok(s.relics.includes('minute')); assert.equal(G.meter, null);
  P.enterCitadel(); assert.equal(G.actors.filter((z) => z.person?.id === 'corin').length, 1); await talk(G.person('corin')!, 'What was it?'); assert.ok(menu.length); s = await reload(); assert.ok(G.person('corin'));
  assert.equal(pages(s)[0]!.end !== undefined, true); void toasts;
});
test('the Borrowed Minute: paid back, or not', async () => {
  const { hurt, updatePlayer, MINUTE } = await import('../src/game/combat.ts'); const { makeFoe } = await import('../src/game/foes.ts');
  const go = (secs: number) => { for (let i = 0; i < secs * 20; i++) updatePlayer(0.05, () => false); }, die = () => { G.player.hurtT = 0; hurt(G.player, 9999); };
  const fresh = () => { const s = start(P.GARAGE, 0, 90); s.relics.push('minute', 'second'); s.worn = ['minute']; P.enterWorld(ordinary(31)); G.dead = false; return s; };
  let s = fresh(); const f = makeFoe('hunter', G.player.x + 30, G.player.y); die(); assert.equal(G.player.hp, 1); assert.equal(G.minute, MINUTE); die(); assert.ok(G.minute > 0, 'nothing else can finish it'); go(2); hurt(f, 9999, { from: G.player }); assert.equal(G.minute, 0); assert.ok(G.player.hp > 20); go(6); assert.ok(!G.dead);
  s = fresh(); s.worn = ['minute', 'second']; die(); assert.equal(G.minute, 0, 'the Second Heart goes first'); assert.ok(G.player.hp > 20); die(); assert.ok(G.minute > 0);
  const b = makeFoe('rimeback', G.player.x + 60, G.player.y); hurt(b, b.maxHp * 0.12, { from: G.player }); assert.equal(G.minute, 0, 'a guardian counts for less');
  fresh(); die(); const held = makeFoe('hunter', G.player.x + 30, G.player.y); held.stop = 0.4; hurt(held, 9999, { from: G.player }); assert.ok(held.held); assert.equal(G.minute, 0, 'a fight that ends in words is still won');
  fresh(); die(); s = await reload(); assert.equal(G.minute, 0); assert.ok(s.hp >= 1);
});

// ---- the other five --------------------------------------------------------------------------------------------------
const hookFor = (id: string, k = 1): number => { const m = MYSTERIES.find((x) => x.id === id)!; return seek(new Rng(k), (p) => m.fits(p) && p.seed > 999); };
const who = (id: string): NonNullable<ReturnType<typeof G.person>> => { const a = G.person(id); assert.ok(a, `${id} is not here`); return a; };
const labelled = (t: string) => G.map.props.some((p) => p.label === t && !p.gone);
/** Everything a mystery puts down can be walked to, and stands where you can see it. */
function fair(where: string): void {
  const f = new FlowField(G.map); f.compute(G.map.spawn.x, G.map.spawn.y, 5000);
  for (const a of G.actors) if (a.tag === 'myst') { assert.equal(G.map.solidAt(a.x, a.y), 0, `${where}: ${a.person!.id} is in a wall`); assert.ok([[0, 0], [16, 0], [-16, 0], [0, 16]].some(([x, y]) => f.reach(a.x + x!, a.y + y!) !== 65535), `${where}: ${a.person!.id} cannot be reached`); }
  for (const p of G.map.props) if (p.tag?.startsWith('echo') && !p.gone && p.label && /Lighthouse|ship|Ship|Post box|Gate|Signpost|radio|note|camp|stone|quay|notices/.test(p.label)) { let ok = false; for (let r = 0; r <= 48 && !ok; r += 12) for (let i = 0; i < 12 && !ok; i++) ok = f.reach(p.x + Math.cos(i / 6 * Math.PI) * (p.bw / 2 + r), p.y + Math.sin(i / 6 * Math.PI) * (p.bh / 2 + r)) !== 65535; assert.ok(ok, `${where}: “${p.label}” cannot be reached`); }
}
test('every stop of every trail can be walked to, in many saves', () => {
  for (const born of [5, 66, 777, 8888, 99999]) {
    const s = start(P.GARAGE, 0, born); s.story.visits = 1;
    begin(s, 'village', hookFor('village', born)); const v = s.myst!.village!; v.at = 3; const V = [0, 1, 2, 3].map((k) => amble(v, k)); assert.equal(new Set(V).size, 4); assert.equal(new Set(V.map((n) => G.profile(n).biome)).size, 4);
    for (const n of V) { P.enterWorld(n); fair(`village ${n}`); assert.ok(labelled('Gate')); assert.equal(G.actors.filter((a) => a.tag === 'myst').length, 5); assert.equal(G.actors.filter((a) => a.tag === 'myst' && !a.pale).length, 1); }
    begin(s, 'light', hookFor('light', born)); const l = s.myst!.light!; l.at = 1; for (const n of [l.seed!, shipSeed(l)]) { P.enterWorld(n); fair(`light ${n}`); }
    begin(s, 'other', hookFor('other', born)); const o = s.myst!.other!; o.at = 3; const O = [0, 1, 2, 3].map((k) => stop(o, k)); assert.equal(new Set(O).size, 4); for (const n of O) { P.enterWorld(n); fair(`other ${n}`); }
    begin(s, 'post', hookFor('post', born)); const p = s.myst!.post!; p.at = 1; for (const n of [p.seed!, herSeed(p)]) { P.enterWorld(n); fair(`post ${n}`); }
    begin(s, 'ines'); s.myst!.ines!.at = 3; P.enterWorld(HOUSE); fair('ines'); assert.ok(labelled('Broken radio'));
  }
});
for (const [how, pick, half] of [['together', 'Let’s go and get', false], ['apart', 'Would you want them', true]] as const) test(`The Impossible Village, ${how}`, async () => {
  let s = start(P.GARAGE, 0, half ? 51 : 52); begin(s, 'village', hookFor('village', 3)); const r = () => s.myst!.village!, V = (k: number) => amble(r(), k);
  P.enterWorld(V(1)); assert.ok(!labelled('Gate'), 'nothing before there is a reason to look');
  P.enterWorld(V(0)); const g = G.map.props.find((p) => p.label === 'Gate')!; stand({ x: g.x, y: g.y - 40 }); tick(0.1); assert.ok(r().found.includes('one'));
  heard.length = 0; await talk(who('finch-')); const a = [...heard]; await talk(who('finch-')); assert.deepEqual(heard.slice(a.length, a.length * 2), a, 'word for word');
  await talk(who('odile'), 'Quite far'); assert.equal(r().at, 1); assert.ok(s.dialled.includes(V(1)));
  if (half) s = await reload();
  P.enterWorld(V(1)); heard.length = 0; await talk(who('finch-')); assert.deepEqual(heard.slice(0, a.length), a, 'and the same in the next one'); await talk(who('oake'), 'What’s wrong'); assert.equal(r().at, 2);
  P.enterWorld(V(2)); await talk(who('finch'), 'page forty-one'); assert.equal(r().at, 3);
  if (half) s = await reload();
  P.enterWorld(V(3)); await talk(who('wren'), 'Mr. Finch'); assert.ok(!r().d.q0, 'a wrong answer does no harm'); await talk(who('wren'), 'Odile', 'Mr. Oake', 'Mr. Finch', 'She got out'); assert.ok(!r().done); if (half) s = await reload();
  await talk(who('wren'), 'the only one who’s the same', pick); assert.equal(r().done, how); assert.ok(s.relics.includes('fourway'));
  P.enterWorld(V(0)); assert.equal(!!G.person('odile'), how === 'apart'); if (how === 'apart') await talk(who('odile'));
  P.enterWorld(V(3)); if (how === 'together') { for (const w of ['odile', 'oake', 'finch', 'wren']) { assert.equal(who(w).pale, false); await talk(who(w)); } assert.ok(who('tansy-').pale); } s = await reload(); assert.ok(who('wren')); assert.ok(pages(s)[0]!.end);
});
test('the lamp and the flags say the same number, and neither needs sound or colour', () => {
  for (const n of [1000, 4070, 9999, 2358]) {
    const { on, len } = signal(n), digits: string[] = []; let last = -9, k = 0, prevLong = false;
    for (const f of on) { if (f.t - last > 1.2 && last > 0) { digits.push(prevLong ? '0' : String(k)); k = 0; } prevLong = f.long; if (!f.long) k++; last = f.t + f.d; } digits.push(prevLong ? '0' : String(k)); assert.equal(digits.join(''), String(n)); assert.ok(len - last > 4);
    for (let i = 1; i < on.length; i++) assert.ok(on[i]!.t - on[i - 1]!.t > 1 / 3, 'never a flicker');
    assert.equal(flags(n).split('. ').length, 4);
  }
  assert.equal(flags(4070), 'Four. An empty peg. Seven. An empty peg.');
});
for (const [how, pick, half] of [['home', 'Shine it', false], ['away', 'Come with me', true]] as const) test(`The Lighthouse, ${how}`, async () => {
  let s = start(P.GARAGE, 0, half ? 61 : 62); begin(s, 'light', hookFor('light', 4)); const r = () => s.myst!.light!; const L = r().seed!, B = shipSeed(r());
  P.enterWorld(L); const q = G.map.props.find((p) => p.label === 'Lighthouse')!; stand({ x: q.x, y: q.y + 60 }); tick(0.1); assert.equal(r().at, 1); await use('Lighthouse'); assert.ok(r().found.includes('flags')); assert.ok(!s.dialled.includes(B), 'you worked it out, so you dial it');
  await use('Stone quay'); await use('Harbour notices'); await talk(who('nela'), 'How long', 'flash like that');
  if (half) s = await reload();
  P.enterWorld(B); await use('A ship'); await use('Ship’s log'); await talk(who('tolland'), 'What if nobody'); assert.equal(r().at, 2); if (half) s = await reload(); await talk(who('tolland'));
  P.enterWorld(L); await talk(who('nela'), 'Give me a day'); assert.ok(!r().done); await talk(who('nela'), pick); assert.equal(r().done, how);
  if (how === 'away') { assert.ok(!G.person('nela') || G.person('nela')!.gone); s = await reload(); assert.ok(!G.person('nela')); P.enterWorld(B); await talk(who('tolland')); }
  assert.ok(s.relics.includes('spyglass')); P.enterWorld(how === 'home' ? L : B); for (const w of ['nela', 'tolland']) await talk(who(w)); P.enterWorld(how === 'home' ? B : L); assert.ok(!G.person('tolland')); s = await reload(); assert.equal(s.myst!.light!.done, how);
});
for (const [how, pick, half] of [['together', 'Throw it', true], ['alone', 'Leave them', false]] as const) test(`The Other You, ${how}`, async () => {
  let s = start(P.GARAGE, 0, half ? 71 : 72); if (half) { s.dog = true; } begin(s, 'other', hookFor('other', 6)); const r = () => s.myst!.other!;
  for (const k of [0, 1, 2]) { P.enterWorld(stop(r(), k)); await use('A camp'); await use('A note'); assert.equal(r().at, k + 1); assert.ok(s.dialled.includes(stop(r(), k + 1))); if (k === 1) { await use('A ball'); if (half) s = await reload(); } if (k === 2) await use('A dog’s lead'); }
  P.enterWorld(stop(r(), 3)); const a = who('otheryou'); assert.equal(a.person!.name, s.name); for (const w of ['looking for her', 'looking for him', 'I don’t know']) { await talk(who('otheryou'), w); assert.ok(!r().done); } if (half) s = await reload();
  await talk(who('otheryou'), 'finishing her walk', 'Does it help', pick); assert.equal(r().done, how); assert.ok(s.weapons.some((w) => w.id === 'yesterday')); await talk(who('otheryou'), 'What was she like');
  s.clock += 5 * S.DAY; s = await reload(); assert.ok(!G.person('otheryou')); assert.ok(labelled('A post, with a lead on it'));
  s.story.greyHome = 1; P.enterGarage(); const grey = G.person('greyman'); if (grey) { await talk(grey, 'nobody in'); assert.ok(s.story.greyout); }
});
test('The Wrong Number, three calls and one that is answered', async () => {
  let s = start(P.GARAGE, 0, 81); begin(s, 'ines'); P.enterGarage(); s.story.message = 1; const r = () => s.myst!.ines!;
  P.enterWorld(HOUSE); assert.ok(!labelled('Broken radio')); P.enterGarage();
  for (let i = 0; i < 3; i++) { assert.ok(String(s.story.inbox).includes('ines' + (i + 1)), `call ${i + 1}`); await useMachine(); assert.equal(r().at, i + 1); P.enterGarage(); assert.ok(!String(s.story.inbox).includes('ines' + (i + 2)), 'not on the same day'); if (i === 1) s = await reload(); s.clock += 2 * S.DAY; P.enterGarage(); }
  assert.ok(!s.marks[HOUSE], 'you worked it out, so you dial it'); P.enterWorld(HOUSE); await use('Empty house'); s.bag = s.bag.map(() => null); s.locker = []; await use('Broken radio', 'Leave it'); assert.equal(r().at, 3);
  S.give(s, 'battery', 1); S.give(s, 'copper', 2); await use('Broken radio', 'Mend it', 'Ring any time'); assert.equal(r().at, 4); assert.ok(labelled('Radio')); s = await reload(); assert.ok(labelled('Radio'));
  P.enterGarage(); tick(2); tick(3); s = await reload(); clicks.push('Hello, Ines', 'I am now'); await finish(useProp(G.map.byTag.get('machine')!)); assert.equal(r().done, 'up'); assert.equal(s.story.setradio, 1); assert.ok(heard.some((t) => t.includes('Ring any time')));
  P.enterGarage(); await finish(useProp(G.map.byTag.get('setradio')!)); await finish(useProp(G.map.byTag.get('machine')!)); P.enterWorld(HOUSE); await use('Empty house');
});
async function useMachine(): Promise<void> { clicks.length = 0; await finish(useProp(G.map.byTag.get('machine')!)); }
for (const [how, pick, half] of [['met', 'cup of tea', false], ['letters', 'Take the nails', true]] as const) test(`Return to Sender, ${how}`, async () => {
  let s = start(P.GARAGE, 0, half ? 91 : 92); begin(s, 'post', hookFor('post', 8)); const r = () => s.myst!.post!, A = r().seed!, B = herSeed(r());
  P.enterWorld(A); await use('Post box, nailed shut'); await use('A stone by the wall'); await talk(who('aurel'), 'What did she'); assert.equal(r().at, 1); assert.ok(s.dialled.includes(B)); if (half) s = await reload();
  P.enterWorld(B); await use('A stone by the wall'); await use('Post box, nailed shut'); await talk(who('bettany')); assert.equal(r().at, 2);
  await talk(who('bettany'), 'ghost'); assert.ok(!r().done);
  const name = { aurel: 'a Bettany who', bettany: 'an Aurel who' };
  if (half) { await talk(who('bettany'), name.bettany); s = await reload(); P.enterWorld(A); await talk(who('aurel'), name.aurel, 'There’s no hurry'); assert.ok(!r().done); s = await reload(); await talk(who('aurel'), pick); }
  else { P.enterWorld(A); await talk(who('aurel'), 'trick'); await talk(who('aurel'), name.aurel); P.enterWorld(B); await talk(who('bettany'), name.bettany, pick); }
  assert.equal(r().done, how); P.enterWorld(A); assert.equal(!!G.person('aurel'), how === 'letters'); assert.ok(labelled('Post box')); if (how === 'letters') await talk(who('aurel'), 'having her back');
  P.enterCitadel(); assert.equal(!!G.person('aurel') && !!G.person('bettany'), how === 'met'); if (how === 'met') { await talk(who('aurel'), 'having her back'); await talk(who('bettany'), 'having him back'); } s = await reload(); P.enterGarage(); assert.ok(s.worlds[-2]!.people.aurel!.card);
});

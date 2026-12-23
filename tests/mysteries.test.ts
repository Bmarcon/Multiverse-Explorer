// Every mystery from its hook to its end, with the game closed and opened half way.
import test from 'node:test';
import assert from 'node:assert/strict';
import { G, P, S, clicks, finish, heard, menu, reload, stand, start, talk, tick, toasts } from './help/play.ts';
import { findTarget } from '../src/game/interact.ts';
import { MYSTERIES, SURE, follow, missed, order, pages, rumour } from '../src/story/mysteries/index.ts';
import { begin } from '../src/story/mysteries/lib.ts';
import { trailOf as corinTrail } from '../src/story/mysteries/corin.ts';
import { isListed, rareOf, seek } from '../src/world/profile.ts';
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
    s.story.visits = 1; let since = 0;
    for (const n of L.slice(8)) {
      if (Object.keys(s.worlds).includes(String(n))) continue;
      const was: number = Object.keys(s.myst ?? {}).length; P.enterWorld(n); since++;
      const now: number = Object.keys(s.myst ?? {}).length; assert.ok(now - was <= 1);
      if (now > was) { assert.ok(since <= SURE + 1, `${since} worlds without one`); assert.ok(!missed(s) || missed(s)![1].seed === n || !missed(s)![1].seed); since = 0; for (const r of Object.values(s.myst!)) if (!r.at) { r.at = 1; r.found.push('x'); } }
      if (now === MYSTERIES.length) break;
    }
    seen.push(...Object.keys(s.myst ?? {})); assert.deepEqual(seen, order(s).map((m) => m.id), 'in the order this save drew');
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

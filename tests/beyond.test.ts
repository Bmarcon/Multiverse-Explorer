// Trying to break it: leaving in the middle, dying in the middle, nobody left to ask, and every way the story can have ended.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { G, P, S, clicks, finish, fullBag, fullShelves, heard, reload, stand, start, talk, tick } from './help/play.ts';
import { useProp } from '../src/game/interact.ts';
import { mend } from '../src/game/session.ts';
import { talkTo } from '../src/game/talk.ts';
import { album } from '../src/game/home.ts';
import { MYSTERIES } from '../src/story/mysteries/index.ts';
import { begin } from '../src/story/mysteries/lib.ts';
import { trailOf } from '../src/story/mysteries/corin.ts';
import { amble } from '../src/story/mysteries/village.ts';
import { shipSeed } from '../src/story/mysteries/light.ts';
import { stop } from '../src/story/mysteries/other.ts';
import { herSeed } from '../src/story/mysteries/post.ts';
import { forgeSeed } from '../src/story/sword.ts';
import { findRare, seek } from '../src/world/profile.ts';
import { Rng } from '../src/engine/rng.ts';

const hookFor = (id: string, k = 3): number => { const m = MYSTERIES.find((x) => x.id === id)!; return seek(new Rng(k), (p) => m.fits(p) && p.seed > 999 && !p.rare); };
const who = (id: string) => { const a = G.person(id); assert.ok(a, `${id} is not here`); return a; };
/** Shuts the game at the nth thing anybody says. True if it got that far. */
async function shut(n: number, f: () => Promise<unknown>): Promise<boolean> {
  const say = G.ui.say; let k = 0, cut = false, done = false;
  G.ui.say = (a, t, o) => { if (++k === n) cut = true; return cut ? new Promise(() => {}) : say(a, t, o); };
  void f().then(() => { done = true; }, () => { done = true; });
  for (let i = 0; i < 600 && !done && !cut; i++) { await new Promise((r) => setImmediate(r)); for (const w of G.waits.splice(0)) w.ok(); }
  G.ui.say = say; assert.ok(done || cut, 'the scene hung by itself'); return cut;
}
type Last = { name: string; set: (s: S.Save) => void; go: () => Promise<unknown>; picks: string[]; over: (s: S.Save) => boolean; gives: (s: S.Save) => number };
const relic = (id: string) => (s: S.Save) => s.relics.filter((x) => x === id).length, arm = (id: string) => (s: S.Save) => s.weapons.filter((x) => x.id === id).length;
const at = (s: S.Save, id: string, n: number, found: string[], d: Record<string, number> = {}) => { const r = begin(s, id, id === 'ines' ? undefined : hookFor(id)); r.at = n; r.found = found; Object.assign(r.d, d); return r; };
const LAST: Last[] = [
  ...['go and get', 'want them to know'].map((c): Last => ({ name: `The Impossible Village, ${c}`, set: (s) => { const r = at(s, 'village', 3, ['one', 'odile', 'oake', 'finch', 'wren'], { q0: 1, q1: 1, q2: 1 }); P.enterWorld(amble(r, 3)); }, go: () => talkTo(who('wren')), picks: ['same everywhere', c], over: (s) => !!s.myst!.village!.done, gives: relic('fourway') })),
  ...['Shine it'].map((c): Last => ({ name: `The Lighthouse, ${c}`, set: (s) => { const r = at(s, 'light', 2, ['lamp', 'nela', 'gauge', 'captain', 'log']); P.enterWorld(r.seed!); }, go: () => talkTo(who('nela')), picks: [c], over: (s) => !!s.myst!.light!.done, gives: relic('spyglass') })),
  { name: 'The Other You', set: (s) => { const r = at(s, 'other', 4, ['one', 'two', 'three', 'met']); P.enterWorld(stop(r, 3)); }, go: () => talkTo(who('otheryou')), picks: ['finishing her walk', 'Does it help', 'Throw it'], over: (s) => !!s.myst!.other!.done, gives: arm('yesterday') },
  { name: 'Return to Sender', set: (s) => { const r = at(s, 'post', 2, ['box', 'aurel', 'bettany'], { aurel: 3, bettany: 3 }); P.enterWorld(r.seed!); }, go: () => talkTo(who('aurel')), picks: ['cup of tea'], over: (s) => !!s.myst!.post!.done, gives: () => 1 },
  { name: 'The Wrong Number', set: (s) => { at(s, 'ines', 4, ['one', 'two', 'three', 'house', 'sign'], { line: 2 }); P.enterGarage(); }, go: () => useProp(G.map.byTag.get('machine')!), picks: ['Hello, Ines', 'I am now'], over: (s) => !!s.myst!.ines!.done, gives: (s) => Number(s.story.setradio ?? 0) },
  { name: 'The Unfinished Sword', set: (s) => { S.addWeapon(s, 'unfinished', 1); s.story.sword = 4; P.enterCitadel(); }, go: async () => { await talkTo(who('magda')); for (let i = 0; i < 3; i++) tick(0.1); while (G.busy) await new Promise((r) => setImmediate(r)); }, picks: ['It’s come home'], over: (s) => s.story.sword === 5, gives: arm('unfinished') },
];
for (const q of LAST) test(`shut in the middle, and opened again · ${q.name}`, async () => {
  let n = 1, torn = 0;
  for (; n < 60; n++) {
    let s = start(P.GARAGE, 0, 4400); q.set(s); clicks.splice(0, 20, ...q.picks); const cut = await shut(n, q.go); s = await reload(); assert.equal(G.busy, 0);
    if (!q.over(s)) { torn++; clicks.splice(0, 20, ...q.picks); await finish(q.go()); }
    assert.ok(q.over(G.save), `stuck after being shut at line ${n}`); assert.equal(q.gives(G.save), 1, `line ${n}`); if (!cut) break;
  }
  assert.ok(n > 5 && n < 60 && torn > 0);
});

test('called home, or killed, in the middle of things: nothing is left running', async () => {
  const s = start(P.GARAGE, 0, 5100), r = at(s, 'corin', 3, ['body', 'alive', 'crate', 'again', 'book'], { right: 1 }), D = trailOf(r).d;
  P.enterWorld(D); await talk(who('corin'), 'Budge up'); tick(1); assert.ok(G.meter); P.enterGarage(); tick(0.1); assert.equal(G.meter, null); assert.ok(!r.done);
  P.enterWorld(D); assert.equal(G.meter, null); await talk(who('corin'), 'Budge up'); stand(who('corin')); tick(1); assert.ok(G.meter); G.dead = true; tick(1); G.dead = false; P.enterGarage(); tick(1); assert.equal(G.meter, null);
  for (const kind of ['midnight', 'mirror', 'sleeping'] as const) { P.enterWorld(findRare(new Rng(5), kind, (p) => p.danger < 6)); for (let i = 0; i < 20; i++) tick(0.1); P.enterGarage(); tick(0.1); assert.equal(G.meter, null, kind); assert.equal(G.boss, null); await reload(); }
});
test('nobody left to ask, and nowhere to put anything', async () => {
  const s = start(P.GARAGE, 0, 5200); for (const id of ['ladle', 'magda', 'ott']) S.mem(S.delta(s, P.CITADEL), id).dead = true; fullBag(s); fullShelves(s);
  P.enterCitadel(); const kesh = who('kesh'); s.story.mystgap = 9; s.story.visits = 3; await talk(kesh, 'Heard anything odd'); assert.equal(Object.keys(s.myst ?? {}).length, 1, 'Kesh passes it on instead');
  const r = at(s, 'light', 2, ['lamp', 'nela', 'captain']); P.enterWorld(r.seed!); await talk(who('nela'), 'Shine it'); assert.equal(r.done, 'home'); assert.ok(s.relics.includes('spyglass'));
  S.addWeapon(s, 'unfinished', 1); s.story.sword = 1; P.enterWorld(forgeSeed(0)); for (const a of G.actors) if (a.person && !a.ally) a.dead = a.gone = true; G.actors = G.actors.filter((a) => !a.gone);
  clicks.splice(0, 9, 'Manage on your own'); await finish(useProp(G.map.props.find((p) => p.label === 'Cold forge')!)); tick(0.1); for (let i = 0; i < 80; i++) { await new Promise((k) => setImmediate(k)); for (const w of G.waits.splice(0)) w.ok(); } assert.equal(s.story.sword, 2, 'it can be done alone');
});
test('whoever you met is in the notebook once, under where they really are', async () => {
  const s = start(P.GARAGE, 0, 5300), v = at(s, 'village', 3, ['one', 'odile', 'oake', 'finch', 'wren'], { q0: 1, q1: 1, q2: 1 }); P.enterWorld(amble(v, 3)); await talk(who('wren'), 'same everywhere', 'want them to know');
  const l = at(s, 'light', 2, ['lamp', 'nela', 'captain']); P.enterWorld(l.seed!); await talk(who('nela'), 'Come with me'); P.enterWorld(shipSeed(l)); await talk(who('nela')); await talk(who('nela'));
  const p = at(s, 'post', 2, ['aurel', 'bettany'], { aurel: 3, bettany: 3 }); P.enterWorld(p.seed!); await talk(who('aurel'), 'Take the nails');
  const all = album(s), where = (n: string) => { const m = all.filter((q) => q.name === n); assert.equal(m.length, 1, n); return m[0]!.where; };
  assert.ok(where('Wren').endsWith(String(amble(v, 3)))); assert.ok(where('Odile').endsWith(String(amble(v, 0)))); assert.ok(where('Nela Tolland').endsWith(String(shipSeed(l)))); assert.ok(where('Bettany Pym').endsWith(String(herSeed(p))));
});
for (const end of ['answered', 'walk', 'stay']) test(`after the story, ${end}`, async () => {
  let s = start(P.GARAGE, 0, 5400); s.act = 6; s.story.ending = end; s.story.visits = 5; if (end === 'answered') s.story.greyHome = 1; s.story.mystgap = 9;
  P.enterWorld(hookFor('post', 77)); assert.equal(Object.keys(s.myst ?? {}).length, 1, 'they still turn up'); heard.length = 0;
  for (const m of MYSTERIES) { const r = at(s, m.id, 99, Object.keys(m.notes).slice(0, 3)); r.done = Object.keys(m.ends)[0]; }
  P.enterCitadel(); for (const id of ['corin', 'aurel', 'bettany']) { assert.equal(G.actors.filter((a) => a.person?.id === id).length, 1, id); await talk(who(id)); await talk(who(id)); } P.enterGarage(); s = await reload(); tick(1);
  P.enterWorld(findRare(new Rng(9), 'mirror', (p) => p.danger < 6)); tick(0.1); await reload(); assert.ok(!heard.some((t) => /undefined|NaN|\{s\}/.test(t)));
});
test('a save from before any of this: everything starts empty, and nowhere it knows has changed', () => {
  const s = S.decode(readFileSync(join(import.meta.dirname, 'fixtures/save-1.1.0.json'), 'utf8'))!; assert.ok(s); mend(s); assert.equal(s.myst, undefined); G.save = s; P.enterGarage(); tick(0.1);
  for (const n of Object.keys(s.worlds).map(Number).filter((x) => x >= 0)) { assert.equal(G.profile(n).rare, undefined, String(n)); P.enterWorld(n); tick(0.1); }
  assert.deepEqual(S.decode(S.encode(s))!.relics, s.relics);
});

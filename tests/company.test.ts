// What the four of them say, when they say it, and all the times they must not.
import test from 'node:test';
import assert from 'node:assert/strict';
import { G, P, S, clicks, finish, heard, menu, reload, start as open, talk, tick, toasts } from './help/play.ts';
import { FOUR, MUG, PAIRS, REACTIONS, type Four, type Happening } from '../src/content/company.ts';
import { asks, company, facts, happen, here, mark, mug, turn, wants } from '../src/game/company.ts';
import { enlist, sendHome, shelve } from '../src/game/crew.ts';
import { did, now } from '../src/game/deeds.ts';
import { dog } from '../src/game/folk.ts';
import { makeFoe } from '../src/game/foes.ts';
import { findSeed, profile, type WorldProfile } from '../src/world/profile.ts';
import { Rng } from '../src/engine/rng.ts';
import type { Person } from '../src/world/people.ts';

const BORN: Record<Four, number> = { runa: 3, sable: 47, thessaly: 112, juno: 2600 };
const folk = new Map<string, Person>();
const person = (who: Four): Person => { let p = folk.get(who); if (!p) { p = P.buildWorld(BORN[who]).people.find((q) => q.id === who); if (!p) { const s = G.save; s.story.route = 1; p = P.buildWorld(BORN[who]).people.find((q) => q.id === who); } assert.ok(p, who); folk.set(who, p!); } return p!; };
const join = (s: S.Save, who: Four) => enlist(s, { seed: BORN[who], id: who }, person(who));
const start = (seed: number): S.Save => { for (const f of G.hooks.end) f(); return open(seed); };
/** Through the door from somewhere else. */
const home = () => { P.enterWorld(seeds.town); tick(0.01); P.enterGarage(); };
const D = 1 / 20;
const run = (secs: number, each?: () => void) => { for (let t = 0; t < secs; t += D) { G.time += D; for (const a of G.actors) if (a.bubble && (a.bubble.t -= D) <= 0) a.bubble = undefined; tick(D); each?.(); } };
/** Everything anybody says out loud over so long. */
function listen(secs: number): string[] { const out: string[] = [], seen = new Set<object>(); run(secs, () => { for (const a of G.actors) if (a.bubble && !seen.has(a.bubble)) { seen.add(a.bubble); if (a.bubble.text) out.push(`${a.from ? a.person?.story ?? a.from.id : a.person?.story ?? a.tag ?? 'crumb'}: ${a.bubble.text}`); } }); return out; }
const some = (q: (p: WorldProfile) => boolean): number => { for (let i = 1; i < 60000; i++) { const p = profile(i, 0); if (!p.authored && q(p)) return i; } throw new Error('no such world'); };
const seeds = { empty: some((p) => p.people === 0), town: some((p) => p.people >= 5 && !p.hush && !['neon', 'drowned', 'reef', 'sky', 'crystal', 'frost', 'city', 'glass'].includes(p.biome) && p.state !== 'cartel' && p.state !== 'thriving') };
void findSeed; void Rng;

// ---- the shape of it -------------------------------------------------------------------------------------------------------
test('everybody has at least a dozen things to say, and no two are the same', () => {
  const ids = new Set(REACTIONS.map((r) => r.id)); assert.equal(ids.size, REACTIONS.length);
  for (const who of FOUR) { const l = REACTIONS.filter((r) => r.who === who); assert.ok(l.length >= 24, `${who} ${l.length}`); assert.ok(l.filter((r) => r.word).length >= 4, who); for (const r of l) assert.ok(r.id.length <= 40 && r.id.startsWith(who + '.')); }
  const all = REACTIONS.flatMap((r) => (typeof r.lines === 'function' ? [] : r.lines)); assert.equal(new Set(all).size, all.length, 'a line used twice');
  for (const r of REACTIONS) if (r.word) assert.ok(r.ask, r.id + ' waits for you and then wants nothing'); else { assert.equal(r.ask, undefined); if (typeof r.lines !== 'function') assert.ok(r.lines.length <= 2, r.id); }
});
test('every pair has an arc, and every mug is on the way to somewhere', () => {
  for (const p of ['runa+sable', 'runa+thessaly', 'sable+juno', 'thessaly+juno', ...FOUR.map((w) => w + '+crumb')]) assert.ok(PAIRS[p]!.length >= 3 && PAIRS[p]!.length <= 4, p);
  for (const [p, l] of Object.entries(PAIRS)) for (const b of l) { const [x, y] = p.split('+'); for (const [who, t, e] of b.say) { assert.ok(who === x || who === y, p); assert.ok(t || e, `${p} says nothing`); assert.ok(t.length <= 92, `${p} is too long for a bubble: ${t}`); } if (b.join) assert.ok(b.join.who === x || b.join.who === y); }
  for (const r of REACTIONS) if (!r.word && typeof r.lines !== 'function') for (const t of r.lines) assert.ok(t.length <= 112, `${r.id} is too long for a bubble: ${t}`);
  for (const [id] of MUG) { const [p, n] = id.split('.'); assert.ok(PAIRS[p!]![Number(n)]); }
});

// ---- what each one takes for granted, written down a second time by hand ----------------------------------------------
type World = { s: S.Save; at: number; home: boolean; done: Set<string> };
const q = (w: World) => w.s.story, alive = (w: World, seed: number, id: string) => !w.s.worlds[seed]?.people[id]?.dead;
const COMMON: Record<string, (w: World, who: Four) => boolean> = {
  sofa: (w) => w.home && q(w).ending === 'answered' && !!q(w).greyHome, ending: (w, who) => w.home && !!q(w).ending && String(q(w).endCrew).split(',').includes(who), feared: (w) => w.done.has('feared:' + w.at),
  empty: (w) => !w.home && profile(w.at, w.s.zero).people === 0, again: (w) => w.done.has('kill'),
  ...Object.fromEntries((['kill', 'theft', 'spare', 'scrap', 'lit', 'raid', 'guardian', 'double', 'ghost', 'dispute', 'camp', 'star'] as const).map((k) => [k, (w: World) => w.done.has(k)])),
};
const ONLY: Record<string, (w: World) => boolean> = {
  'runa.siege': (w) => w.at === 3 && !!q(w).quietDone, 'runa.smoke': (w) => w.at === 3 && !q(w).call, 'runa.den': (w) => w.at === 3 && !!q(w).rime, 'runa.watch': (w) => w.at === 808 && w.s.dog, 'runa.reading': (w) => w.s.dog && !w.home, 'runa.print': (w) => w.home && !!w.s.crew.find((c) => c.story === 'runa')?.gift,
  'sable.vance': (w) => w.at === 47 && !q(w).vanceDead && !!q(w).digit2, 'sable.mooring': (w) => w.at === 47 && !!q(w).vanceDead, 'sable.forecast': (w) => w.home && !!q(w).tape && !q(w).radioOff, 'sable.crew': (w) => w.s.dog, 'sable.rob': (w) => w.done.has('rob'), 'sable.card': (w) => w.home && !!w.s.crew.find((c) => c.story === 'sable')?.gift, 'sable.heat': (w) => w.s.heat >= 6,
  'thessaly.third': (w) => w.at === 112 && q(w).choir === 'third', 'thessaly.loud': (w) => w.at === 112 && q(w).choir === 'thessaly' && !q(w).mother, 'thessaly.ivorine': (w) => w.at === 112 && !!q(w).thessaly, 'thessaly.taps': (w) => w.at === 808 && !!q(w).tape, 'thessaly.fifth': (w) => w.s.dog, 'thessaly.juke': (w) => w.home && !!w.s.up.jukebox, 'thessaly.light': (w) => w.home && !!w.s.crew.find((c) => c.story === 'thessaly')?.gift,
  'juno.garage': (w) => w.at === w.s.zero && !q(w).ending && !q(w).greyDead, 'juno.sweeping': (w) => w.at === w.s.zero && !!q(w).ending, 'juno.six': (w) => w.home && S.pledgedWorlds(w.s) >= 6, 'juno.ink': (w) => w.home && S.pledgedWorlds(w.s) >= 3, 'juno.index': (w) => w.at === 2600 && alive(w, 2600, 'index'), 'juno.nodog': (w) => w.at === 808 && w.s.dog, 'juno.page': (w) => w.s.dog && !w.home, 'juno.minute': (w) => w.home && !!w.s.crew.find((c) => c.story === 'juno')?.gift, 'juno.dates': (w) => w.home,
};
const true_ = (id: string, w: World): boolean => { const [who, k] = id.split('.') as [Four, string]; if (!w.s.crew.some((c) => c.story === who)) return false; return (COMMON[k!]?.(w, who) ?? true) && (ONLY[id]?.(w) ?? true); };

const STORY: Record<string, (s: S.Save) => void> = {
  siege: (s) => { s.story.boiler = 1; s.story.rime = 1; s.story.call = 1; s.story.quietDone = 1; }, lostdoor: (s) => { s.story.doorLost = 1; }, vancepaid: (s) => { s.story.digit2 = 1; s.story.vance = 'paid'; }, page: (s) => { s.story.sablePage = 1; s.story.digit2 = 1; }, vancedead: (s) => { s.story.vanceDead = 1; s.story.digit2 = 1; S.mem(S.delta(s, 47), 'vance').dead = true; },
  third: (s) => { s.story.choir = 'third'; s.story.thessaly = 1; }, loud: (s) => { s.story.choir = 'thessaly'; s.story.mother = 0; s.story.thessaly = 1; }, halden: (s) => { s.story.halden = 1; s.story.tape = 1; s.story.crumb = 1; s.dog = true; s.story.walkies = 1; }, tape: (s) => { s.story.tape = 1; }, greyhome: (s) => { s.story.ending = 'answered'; s.story.greyHome = 1; s.story.endCrew = s.crew.map((c) => c.story).join(','); s.act = 6; }, walk: (s) => { s.story.ending = 'walk'; s.story.endCrew = s.crew.map((c) => c.story).join(','); s.act = 6; }, stay: (s) => { s.story.ending = 'stay'; s.story.greyDead = 1; s.story.endCrew = s.crew.map((c) => c.story).join(','); s.act = 6; },
  greydead: (s) => { s.story.greyDead = 1; }, jukebox: (s) => { s.up.jukebox = true; }, heat: (s) => { s.heat = 8; }, traces: (s) => { s.story.traces = 2; }, gifts: (s) => { for (const c of s.crew) { c.gift = 'gavel'; c.named = true; c.told = 'b'; } }, ivydead: (s) => { S.mem(S.delta(s, 112), 'ivy').dead = true; }, indexdead: (s) => { S.mem(S.delta(s, 2600), 'index').dead = true; },
  pledges: (s) => { let n = 0; for (let i = 5000; n < 6; i++) { const p = P.buildWorld(i).people[0]; if (!p) continue; const m = S.mem(S.delta(s, i), p.id); m.anchor = true; n++; } },
};
const HAPPEN: Happening[] = ['theft', 'spare', 'kill', 'scrap', 'lit', 'raid', 'guardian', 'rob', 'camp', 'double', 'ghost', 'dispute', 'star'];
const PLACES = [3, 47, 112, 808, 2600, seeds.empty, seeds.town];

test('in any order at all, nobody mentions anything that is not so', () => {
  const said = new Set<string>(); let n = 0;
  for (let go = 0; go < 60; go++) {
    const r = new Rng(9000 + go), s = start(P.GARAGE), w: World = { s, at: -1, home: true, done: new Set() }, who = r.pick([...FOUR]);
    for (const k of FOUR) if (k === who || r.chance(0.55)) join(s, k);
    const either = [['third', 'loud'], ['greyhome', 'walk', 'stay']].flatMap((l) => { const one = r.pick(l); return l.filter((x) => x !== one); }), steps = Object.keys(STORY).filter((k) => r.chance(0.35) && !either.includes(k)), picks = r.shuffle(steps);
    for (let day = 0; day < 9; day++) {
      const step = picks[day]; if (step) STORY[step]!(s);
      s.clock += S.DAY * (r.chance(0.7) ? 1 : 0.4);
      const c = r.pick(s.crew), home = r.chance(0.35); s.active = `${c.seed}:${c.id}`;
      w.home = home; w.at = home ? -1 : r.chance(0.12) ? s.zero : r.pick(PLACES);
      if (home) P.enterGarage(); else P.enterWorld(w.at); run(0.1);
      if (!home && r.chance(0.5)) { const k = r.pick(HAPPEN); w.done.add(k); happen(k, 'well:third'); }
      if (!home && w.at === seeds.town && r.chance(0.3)) { s.worlds[w.at]!.deeds = [0, 1, 2].map((i) => ({ k: 'kill' as const, d: now(s) - 2 + i, x: 'p' + i })); w.done.add('feared:' + w.at); }
      const f = here(); if (r.chance(0.1)) assert.ok(home || f.length === 1);
      for (const q0 of f) for (const e of REACTIONS.filter((x) => x.who === q0.c.story && !x.on && x.when(facts(q0.c)))) assert.ok(true_(e.id, w), `${e.id} is not true · go ${go} day ${day} at ${w.at} after ${picks.slice(0, day + 1)}`);
      // And then what actually gets said, for as long as anybody would stay.
      const before = new Set(Object.keys(s.said ?? {}).filter((k) => s.said![k]! > 0)); run(150);
      for (const [k, v] of Object.entries(s.said ?? {})) { if (v <= 0 || before.has(k)) continue; n++; if (k.includes('+')) { const [x, y] = k.split('.')[0]!.split('+'); for (const z of [x, y]) assert.ok(z === 'crumb' ? s.dog : s.crew.some((c) => c.story === z), `${k} without ${z}`); assert.ok(home, k + ' away from home'); } else assert.ok(true_(k, w), `${k} was said and is not true · go ${go} day ${day} at ${w.at}`); said.add(k); }
      for (const e of f) { const x = wants(e.c); if (x) assert.ok(true_(x.id, w), `${x.id} wants a word about nothing · at ${w.at}`); }
    }
  }
  assert.ok(n > 60 && said.size > 30, `only ${said.size} different things in ${n}`);
});
test('nobody speaks who is not there: never met, sent home, moved out, or flat on their back', async () => {
  const s = start(P.GARAGE); STORY.siege!(s); STORY.vancedead!(s); STORY.greyhome!(s); assert.equal(here().length, 0); assert.deepEqual(listen(60), []);
  const c = join(s, 'runa'); join(s, 'sable'); s.active = '3:runa'; P.enterWorld(3); assert.equal(wants(here()[0]!.c)?.id, 'runa.siege');
  here()[0]!.a.downT = 5; assert.equal(here().length, 0); assert.equal(happen('kill'), false); assert.equal(s.said?.['runa.kill'], undefined);
  sendHome(s, c); P.enterWorld(3); assert.equal(here().length, 0); run(40); assert.equal(s.said, undefined);
  const b = s.crew.find((x) => x.story === 'sable')!; s.active = '47:sable'; P.enterWorld(47); assert.equal(wants(here()[0]!.c)?.id, 'sable.mooring'); shelve(s, b); P.enterWorld(47); assert.equal(here().length, 0);
  await finish(Promise.resolve());
});
test('a companion who joined after it was over does not talk as if they had been there', () => {
  const s = start(P.GARAGE); join(s, 'runa'); STORY.stay!(s); join(s, 'sable'); P.enterGarage(); const by = Object.fromEntries(here().map((x) => [x.c.story, wants(x.c)?.id])); assert.equal(by.runa, 'runa.ending'); assert.equal(by.sable, undefined);
  delete s.story.endCrew; assert.equal(wants(s.crew[0]!), undefined, 'a save that ended before anybody was keeping count');
});

test('every small remark has somewhere it belongs, and is not made anywhere else', () => {
  const busy = (q: (p: WorldProfile) => boolean) => some((p) => p.people >= 5 && !p.hush && q(p)), pledge = (n: number) => (s: S.Save) => { STORY.pledges!(s); let k = 0; for (const d of Object.values(s.worlds)) for (const m of Object.values(d.people)) if (m.anchor && k++ >= n) m.anchor = false; };
  const SPOT: Record<string, [seed: number, set?: (s: S.Save) => void]> = {
    'runa.den': [3, STORY.siege], 'runa.smoke': [3], 'runa.snow': [some((p) => p.biome === 'frost')], 'runa.crowd': [busy((p) => p.biome === 'neon')], 'runa.reading': [seeds.town, STORY.halden], 'runa.watch': [808, STORY.halden],
    'sable.water': [some((p) => p.biome === 'drowned')], 'sable.sky': [some((p) => p.biome === 'sky')], 'sable.cartel': [some((p) => p.state === 'cartel')], 'sable.market': [busy((p) => p.state === 'thriving')], 'sable.heat': [seeds.town, STORY.heat], 'sable.crew': [seeds.town, STORY.halden],
    'thessaly.ivorine': [112, STORY.third], 'thessaly.storm': [some((p) => p.law === 'storm')], 'thessaly.forks': [some((p) => p.biome === 'crystal')], 'thessaly.hush': [some((p) => !!p.hush)], 'thessaly.taps': [808, STORY.halden], 'thessaly.fifth': [seeds.town, STORY.halden], 'thessaly.juke': [-1, STORY.jukebox],
    'juno.ink': [-1, pledge(3)], 'juno.eyeheight': [some((p) => p.biome === 'city')], 'juno.sand': [some((p) => p.biome === 'glass')], 'juno.index': [2600], 'juno.nodog': [808, STORY.halden], 'juno.page': [seeds.town, STORY.halden],
  };
  const quiet: Record<string, number> = {}; for (const [id, [seed, set]] of Object.entries(SPOT)) {
    const who = id.split('.')[0] as Four, s = start(P.GARAGE); join(s, who); if (who === 'juno') s.story.route = 1; set?.(s); if (seed < 0) home(); else P.enterWorld(seed); const r = REACTIONS.find((x) => x.id === id)!;
    assert.ok(r.when(facts(here()[0]!.c)), `${id} has nothing to go on at ${seed}`); for (const x of REACTIONS) if (x.who === who && x.id !== id) mark(s, x.id); run(110); assert.ok(s.said![id]! > 0, `${id} was never said at ${seed}`);
    const o = start(P.GARAGE); join(o, who); P.enterWorld(seeds.town); if (r.when(facts(here()[0]!.c))) quiet[id] = 1; home(); if (r.when(facts(here()[0]!.c))) quiet[id] = 1;
  }
  assert.deepEqual(quiet, {}, 'said with nothing to go on');
  const s = start(P.GARAGE); join(s, 'juno'); const dates = REACTIONS.find((x) => x.id === 'juno.dates')!, f = facts(here()[0]?.c ?? s.crew[0]!); assert.ok(!dates.when({ ...f, home: true, photos: 2 })); assert.ok(dates.when({ ...f, home: true, photos: 3 }));
});

// ---- the ones the story turns on -------------------------------------------------------------------------------------------
const asked = async (who: Four, ...picks: string[]): Promise<string[]> => { const e = here().find((x) => x.c.story === who)!; heard.length = 0; await talk(e.a, ...picks); return [...heard]; };
test('Runa, home after the siege', async () => {
  for (const [lost, line] of [[0, 'Your heels are still in it'], [1, 'lost it']] as const) for (const k of [0, 1]) {
    const s = start(3); join(s, 'runa'); STORY.siege!(s); if (lost) s.story.doorLost = lost; P.enterWorld(3); run(4); const e = here()[0]!; assert.ok(asks(e.a)); assert.ok(toasts.some((t) => t.includes('wants a word')));
    const r = company.by.get('runa.siege')!, A = (r.ask as (f: ReturnType<typeof facts>) => { t: string; say: string[] }[])(facts(e.c)); const h = await asked('runa', A[k]!.t); assert.ok(h.some((t) => t.includes(line)), h.join('|')); assert.ok(h.some((t) => t.includes(A[k]!.say[0]!)), h.join('|'));
    assert.ok(!asks(e.a)); assert.ok(s.said!['runa.siege']! > 0); const again = await asked('runa'); assert.ok(!again.some((t) => t.includes(line)), 'told you twice');
  }
});
test('Sable at Cinder Key, with him and without him', async () => {
  const s = start(47); join(s, 'sable'); P.enterWorld(47); assert.equal(wants(here()[0]!.c), undefined, 'before anybody has dealt with him');
  STORY.vancepaid!(s); let h = await asked('sable', 'Does it matter'); assert.ok(h.some((t) => t.includes('page with my name on it')));
  const p = start(47); join(p, 'sable'); STORY.page!(p); P.enterWorld(47); h = await asked('sable', 'miss the boat'); assert.ok(h.some((t) => t.includes('where I used to be')));
  STORY.vancedead!(p); P.enterWorld(47); h = await asked('sable', 'What did you do with it'); assert.ok(h.some((t) => t.includes('mooring')));
});
test('Thessaly at Moss Choir, whichever way it went', async () => {
  const s = start(112); join(s, 'thessaly'); STORY.third!(s); P.enterWorld(112); assert.equal(wants(here()[0]!.c)?.id, 'thessaly.third'); await asked('thessaly', 'without you');
  const p = start(112); join(p, 'thessaly'); STORY.loud!(p); P.enterWorld(112); assert.equal(wants(here()[0]!.c)?.id, 'thessaly.loud'); const h = await asked('thessaly', 'Are you sorry'); assert.ok(h.some((t) => t.includes('she can’t')));
});
test('Juno in his garage, before and after', async () => {
  const s = start(P.GARAGE); join(s, 'juno'); s.story.zeroIn = 1; P.enterWorld(s.zero); const b = G.map.buildings.find((x) => x.role === 'garage')!; assert.equal(wants(here()[0]!.c), undefined, 'not from the road'); P.enterRoom(b);
  assert.equal(G.kind, 'interior'); assert.equal(wants(here()[0]!.c)?.id, 'juno.garage'); s.story.zeroStage = 'grey'; assert.equal(wants(here()[0]!.c), undefined, 'in the middle of it'); delete s.story.zeroStage; s.story.greyDead = 1; assert.equal(wants(here()[0]!.c), undefined, 'nobody to talk to');
  s.story.ending = 'stay'; s.story.zeroStage = 'over'; assert.equal(wants(here()[0]!.c)?.id, 'juno.sweeping'); const h = await asked('juno', 'go home'); assert.ok(h.some((t) => t.includes('wants sweeping')));
});
test('Sable and the forecast', async () => {
  const s = start(P.GARAGE); join(s, 'sable'); P.enterGarage(); assert.equal(wants(s.crew[0]!), undefined, 'no radio'); s.story.tape = 1; P.enterGarage(); assert.equal(wants(s.crew[0]!)?.id, 'sable.forecast'); s.story.radioOff = 1; assert.equal(wants(s.crew[0]!), undefined, 'it is switched off'); delete s.story.radioOff;
  const h = await asked('sable', 'It is free'); assert.ok(h.some((t) => t.startsWith('She stands by the fridge')), 'what you see is not in quotes'); assert.ok(!h.some((t) => t.startsWith('(')));
});

// ---- choices as you make them ---------------------------------------------------------------------------------------------------
test('what you do in front of them, they saw', () => {
  for (const who of FOUR) for (const k of HAPPEN) {
    const s = start(seeds.town); join(s, who); P.enterWorld(seeds.town); run(3); s.said = {}; const real = REACTIONS.filter((r) => r.who === who && r.on === k && !r.word), w = REACTIONS.find((r) => r.who === who && r.on === k && r.word);
    if (['kill', 'spare', 'lit', 'raid', 'guardian', 'rob', 'dispute'].includes(k)) did(s, seeds.town, k as 'kill', k === 'dispute' ? 'well:a' : 'x'); else happen(k, 'x');
    if (w) { assert.ok(s.said[w.id]! < 0, `${w.id} has not come up yet`); assert.equal(wants(s.crew[0]!)?.id, w.id); continue; }
    const l = listen(12); if (!real.length) { assert.ok(!Object.keys(s.said).some((id) => REACTIONS.find((r) => r.id === id)?.on), `${who} ${k}`); continue; }
    assert.equal(s.said[real[0]!.id]! > 0, true, `${who} said nothing about ${k}: ${l}`); did(s, seeds.town, 'spare', 'zz'); happen(k, 'x'); const d = JSON.stringify(s.said[real[0]!.id]); listen(12); assert.equal(JSON.stringify(s.said[real[0]!.id]), d, 'twice');
  }
});
test('an old deed is not news, and a deed done alone is nobody’s business', () => {
  const s = start(seeds.town); did(s, seeds.town, 'kill', 'a'); assert.equal(s.said, undefined, 'you were alone'); join(s, 'juno'); s.clock += S.DAY * 5; P.enterWorld(seeds.town); did(s, seeds.town, 'spare', 'b', now(s) - 3); did(s, 3, 'spare', 'c'); run(20); assert.equal(s.said?.['juno.spare'], undefined); assert.equal(s.said?.['juno.kill'], undefined);
});
test('a killing is talked about once, face to face, wherever you are when they catch you', async () => {
  const s = start(seeds.town); join(s, 'sable'); P.enterWorld(seeds.town); did(s, seeds.town, 'kill', 'a'); assert.ok(s.said!['sable.kill']! < 0); await reload(); const z = G.save; assert.ok(z.said!['sable.kill']! < 0, 'forgotten by closing the game');
  P.enterGarage(); run(4); const e = here()[0]!; assert.equal(wants(e.c)?.id, 'sable.kill'); assert.ok(asks(e.a)); const h = await asked('sable', 'won’t get cheaper'); assert.ok(h.some((t) => t.includes('saw the price')));
  z.clock += S.DAY * 6; P.enterWorld(seeds.town); run(1); did(z, seeds.town, 'kill', 'b'); assert.ok(z.said!['sable.kill']! > 0, 'not the same talk again'); assert.ok(listen(12).some((t) => t.includes('Told you'))); did(z, seeds.town, 'kill', 'c'); assert.ok(!listen(12).some((t) => t.includes('Told you')), 'every single time');
});

// ---- knowing when to be quiet --------------------------------------------------------------------------------------------------------
test('never in a fight, never over a conversation, never two on top of each other', () => {
  const s = start(3); join(s, 'runa'); s.dog = true; s.story.walkies = 1; P.enterWorld(3); const f = makeFoe('raider', G.player.x + 80, G.player.y); G.actors.push(f); f.aggro = true; run(60, () => { G.combatT = 5; }); assert.equal(s.said, undefined, 'in the middle of a fight'); assert.ok(!asks(here()[0]!.a));
  f.gone = true; G.combatT = 0; G.busy = 1; run(60); assert.equal(s.said, undefined, 'in the middle of a scene'); G.busy = 0; run(2); assert.equal(s.said, undefined, 'not a moment’s peace');
  const at: number[] = []; let t = 0; const seen = new Set<object>(); run(400, () => { t += D; const b = here()[0]!.a.bubble; if (b && !seen.has(b)) { seen.add(b); at.push(t); } }); assert.ok(at.length >= 2 && at.length <= 6, `${at}`); const first = at.filter((x, i) => !i || x - at[i - 1]! > 12); for (let i = 1; i < first.length; i++) assert.ok(first[i]! - first[i - 1]! > 60, `${at}`);
});
test('one of them at a time wants a word, and the next one waits', async () => {
  const s = start(P.GARAGE); join(s, 'runa'); join(s, 'sable'); join(s, 'juno'); STORY.greyhome!(s); P.enterGarage(); run(3); assert.equal(here().filter((x) => asks(x.a)).length, 1); const a = here().find((x) => asks(x.a))!; await asked(a.c.story as Four); run(20); assert.equal(here().filter((x) => asks(x.a)).length, 0, 'straight away'); run(100); assert.equal(here().filter((x) => asks(x.a)).length, 1);
  assert.ok(toasts.filter((t) => t.includes('wants a word')).length <= 2);
});
test('closing the game in the middle means they have not said it', async () => {
  const s = start(P.GARAGE); join(s, 'thessaly'); STORY.walk!(s); P.enterGarage(); const e = here()[0]!, talkTo = (await import('../src/game/talk.ts')).talkTo, choose = G.ui.choose; G.ui.choose = () => Promise.reject(new Error('closed')); await assert.rejects(finish(talkTo(e.a))); G.ui.choose = choose; G.busy = 0; assert.equal(s.said, undefined); assert.equal(wants(s.crew[0]!)?.id, 'thessaly.ending');
});

// ---- each other ----------------------------------------------------------------------------------------------------------------------------
test('they talk to each other, in order, once a visit and once a day, for as long as it lasts', () => {
  const s = start(P.GARAGE); for (const w of FOUR) join(s, w); s.dog = true; s.story.walkies = 1; s.act = 3; s.story.traces = 3; for (const c of s.crew) { c.gift = 'gavel'; c.named = true; } const all: string[] = [];
  for (let day = 0; day < 45; day++) {
    s.clock += S.DAY; home(); const b = new Set(Object.keys(s.said ?? {}).filter((k) => k.includes('+'))); run(70); let fresh = Object.keys(s.said ?? {}).filter((k) => k.includes('+') && !b.has(k)); assert.ok(fresh.length <= 1, `${fresh}`); all.push(...fresh);
    if (day % 5 === 0) { home(); run(70); fresh = Object.keys(s.said ?? {}).filter((k) => k.includes('+') && !b.has(k)); assert.ok(fresh.length <= 1, 'twice in a day'); }
  }
  for (const [p, l] of Object.entries(PAIRS)) assert.deepEqual(all.filter((x) => x.startsWith(p + '.')), l.map((_, i) => `${p}.${i}`), p); assert.equal(turn(s), null, 'and then they have said it');
});
test('it takes two, and they both have to be home', () => {
  const s = start(P.GARAGE); join(s, 'runa'); P.enterGarage(); run(30); assert.ok(!Object.keys(s.said ?? {}).some((k) => k.includes('+'))); s.dog = true; P.enterGarage(); s.clock += S.DAY; assert.equal(turn(s), null, 'she has not come home yet');
  const p = start(P.GARAGE); join(p, 'runa'); join(p, 'juno'); P.enterGarage(); assert.equal(turn(p)?.pair, 'runa+juno'); mark(p, 'runa+juno.0'); p.clock += S.DAY * 2; assert.equal(turn(p), null, 'nobody has found a camp'); p.story.traces = 2; assert.equal(turn(p)?.n, 1);
});
test('walking out is fine, and so is walking in', async () => {
  const s = start(P.GARAGE); join(s, 'sable'); join(s, 'runa'); home(); run(5); assert.equal(company.state().talk?.pair, 'runa+sable'); P.enterWorld(seeds.town); tick(D); assert.equal(company.state().talk, null); s.clock += S.DAY; P.enterGarage(); assert.equal(turn(s)?.n, 1, 'half a story counts');
  const p = start(P.GARAGE); join(p, 'sable'); join(p, 'runa'); home(); run(30); assert.equal(company.state().talk, null); const h = await asked('sable', 'About your mug'); assert.ok(h.some((t) => t.includes('isn’t about the mug'))); assert.ok(!menu.includes('About your mug'), 'once is enough'); await asked('runa'); assert.ok(!menu.includes('About your mug'));
});
test('the mug is wherever it was last left', () => {
  const s = start(P.GARAGE); for (const w of FOUR) join(s, w); s.dog = true; const cups = () => { P.enterGarage(); return G.map.props.filter((p) => p.over?.some((o) => o.s === 'keep_14')).map((p) => p.tag); };
  assert.deepEqual(cups(), []); const go = (id: string) => { s.clock += S.DAY; mark(s, id); }; go('runa+sable.0'); assert.deepEqual(cups(), ['corner:sable']); go('runa+sable.1'); assert.deepEqual(cups(), ['corner:runa']); go('sable+juno.3'); assert.deepEqual(cups(), ['corner:juno']); go('runa+sable.3'); assert.deepEqual(cups(), ['corner:runa']); assert.match(mug(s)!.note, /tea/);
  s.crew = s.crew.filter((c) => c.story !== 'runa'); assert.equal(mug(s)!.corner, 'juno', 'it does not follow her out of the door');
  assert.ok(!G.map.props.some((p) => p.over?.some((o) => o.s === 'keep_58'))); s.crew = []; join(s, 'runa'); mark(s, 'runa+crumb.2'); P.enterGarage(); assert.ok(G.map.props.some((p) => p.over?.some((o) => o.s === 'keep_58')));
});

// ---- keeping it -----------------------------------------------------------------------------------------------------------------------------------
test('what was said is kept, within reason, and rubbish is not', async () => {
  const s = start(P.GARAGE); assert.equal(S.encode(s).includes('said'), false, 'an empty record is no record'); s.said = Object.fromEntries(Array.from({ length: 500 }, (_, i) => ['x' + i, i + 1])); Object.assign(s.said, { bad: NaN, worse: 'no', ['k'.repeat(60)]: 4, nil: 0 }); const z = S.decode(JSON.stringify(s))!; assert.equal(Object.keys(z.said!).length, S.SAID_MAX); assert.equal(z.said!.x499, 500); assert.equal(z.said!.bad, undefined);
  s.said = 7 as never; assert.equal(S.decode(JSON.stringify(s))!.said, undefined);
  assert.ok(REACTIONS.length + Object.values(PAIRS).flat().length < S.SAID_MAX, 'there is room for everything'); void dog; void clicks;
});
test('nobody talks across them, and nobody at home talks about spades', async () => {
  const { updateFolk } = await import('../src/game/folk.ts'); const s = start(P.GARAGE); join(s, 'runa'); join(s, 'sable'); s.crew.push({ ...s.crew[0]!, seed: 1000, id: 'q1', name: 'Bo', story: undefined }, { ...s.crew[0]!, seed: 1001, id: 'q2', name: 'Wren', story: undefined }); home(); let during = 0, after = 0;
  run(90, () => { updateFolk(D); const l = G.actors.filter((a) => a.bubble?.text), four = l.filter((a) => a.person?.story); if (company.state().talk?.i) { if (l.length > four.length) during++; assert.ok(l.length <= 1, l.map((a) => a.bubble!.text).join(' / ')); } else if (l.length > four.length) after++; }); assert.equal(during, 0); assert.ok(after > 0, 'the other two still talk to each other'); assert.equal(turn(s), null);
});

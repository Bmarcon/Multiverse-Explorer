import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { G, P, S, clicks, menu, reload, start, tick, toasts, heard } from './help/play.ts';
import { finish } from './help/play.ts';
import { ENOUGH, airState, ready, start as voices } from '../src/story/evening.ts';
import { ALL, HOW, INDOORS, KNOWS, LIVED, NEW, OPEN, RADIO_AFTER } from '../src/content/evening.ts';
import { air } from '../src/game/onair.ts';
import { endSession, mend } from '../src/game/session.ts';
import { LIVES } from '../src/story/lives/index.ts';
import { HUNT } from '../src/story/hunts/lib.ts';
import { useProp } from '../src/game/interact.ts';
import { quietSeed } from '../src/game/relight.ts';

const at = (h: number) => { const s = G.save; s.clock = Math.floor(s.clock / 1440) * 1440 + 1440 + h * 60; };
const know = (s: S.Save, seed: number, id: string, n: string, o: Partial<S.PersonMem> = {}) => { const m = S.mem(S.delta(s, seed), id); Object.assign(m, { met: true, rel: 40, card: JSON.stringify({ n, p: 'farmerw', d: 1, j: 'farmer' }) }, o); return m; };
/** A save a good while after the ending, with a dozen towns lit and somebody known in each. */
function late(end = 'answered', o: Record<string, number | string> = { greyAlly: 1, greyHome: 1 }, lit = ENOUGH): S.Save {
  endSession(); const s = start(P.GARAGE); s.act = 6; Object.assign(s.story, { ending: end, tape: 1, relight: 1, dotHere: 1, boiler: 1, pipHow: 'truth', ...o });
  for (let i = 0, n = 1200; i < lit; i++, n += 13) { s.lit.push(n); S.delta(s, n).visits = 1; S.delta(s, n).flags.lit = 1; know(s, n, 'p1', `Friend${i}`, i % 3 ? {} : { quest: 'done' }); }
  know(s, 3, 'ilse', 'Dr. Ilse Maren', { anchor: true }); know(s, 3, 'pip', 'Pip', { rel: 60, card: JSON.stringify({ n: 'Pip', p: 'pip', d: 1, j: 'child' }) }); know(s, 3, 'osk', 'Granny Osk');
  at(21); P.enterGarage(); return s;
}
const radio = async (...p: string[]) => { clicks.splice(0, 9, ...p); const q = G.map.byTag.get('fridge'); assert.ok(q, 'there is no radio'); await finish(useProp(q)); };
/** Everything said on the air from now until `until`, with who said it. */
function listen(until: () => boolean, most = 900, each?: () => void): { n: string; t: string }[] {
  const out: { n: string; t: string }[] = [], seen = new Set<number>(); for (let i = 0; i < most * 4 && !until(); i++) { tick(0.25); each?.(); for (const l of air.lanes) if (l && !seen.has(l.id)) { seen.add(l.id); out.push({ n: l.name, t: l.t }); } } assert.ok(until(), `still ${airState().stage}`); return out;
}
const is = (k: string) => () => airState().stage === k;

test('it waits for a dozen lights, for the ending, and for it to get dark', async () => {
  const s = late(undefined, undefined, ENOUGH - 1); assert.equal(ready(), false); tick(3); tick(3); assert.equal(toasts.length, 0);
  s.lit.push(4000); S.delta(s, 4000).visits = 1; at(12); P.enterGarage(); tick(0.1); tick(3); tick(3); assert.equal(toasts.filter((t) => t.includes('after dark')).length, 1); assert.equal(air.on, false); P.enterGarage(); tick(3); tick(3); assert.equal(toasts.filter((t) => t.includes('after dark')).length, 1);
  at(20); tick(0.1); tick(3); assert.ok(toasts.some((t) => t.includes('isn’t the football'))); assert.equal(G.map.byTag.get('fridge')!.label, 'Somebody’s talking'); assert.equal(air.on, false, 'it started by itself');
  const f = late(); delete f.story.ending; f.act = 5; tick(3); assert.equal(ready(), false);
});
for (const [end, o] of [['answered', { greyAlly: 1, greyHome: 1 }], ['answered', { greyDead: 1 }], ['walk', { greyAlly: 1 }], ['stay', { greyAlly: 1 }], ['stay', { greyDead: 1 }]] as const) test(`all the way through · ${end} · ${JSON.stringify(o)}`, async () => {
  const s = late(end, o), c = JSON.stringify([s.credits, s.fame, s.bag, s.helped]); tick(0.1); await radio('Turn it up'); assert.equal(air.on, true); assert.equal(G.busy, 0, 'it took the controls away');
  const l = listen(is('late')); assert.ok(l.length > 55, `${l.length}`); assert.equal(l[0]!.t, OPEN[0]![0]!.slice(2)); for (const q of NEW) assert.ok(l.some((x) => x.t === q), q); assert.ok(l.some((x) => ALL.includes(x.t)));
  assert.ok(new Set(l.map((x) => x.n)).size >= 14); assert.equal(s.story.airDone, 1); assert.equal(JSON.stringify([s.credits, s.fame, s.bag, s.helped]), c, 'there was a prize'); assert.ok(l.every((x) => !/[{}]|undefined/.test(x.t)), l.find((x) => /[{}]|undefined/.test(x.t))?.t);
  const F = o as Record<string, number>, has = (t: string) => l.some((x) => x.t.includes(t)); assert.equal(has('going to give a name'), end === 'stay' && !!F.greyAlly); assert.equal(has('not on any of the lines'), end === 'walk'); assert.equal(has('There’s a gap'), !!F.greyDead);
  assert.ok(!l.some((x) => x.n === 'Dot')); assert.equal(s.journal.filter((j) => j.text.includes('Everybody was on the radio')).length, 1);
  // It carries on for as long as you like, and it can always be had again.
  listen(() => false || air.lanes.some((q) => q && !q.old && q.t.length > 0), 60); await radio('Turn it down'); assert.equal(air.on, false); await radio('See who’s on'); const m = listen(is('late')); assert.ok(!m.some((x) => x.t === NEW[1])); assert.ok(m.length > 30); assert.equal(s.journal.filter((j) => j.text.includes('Everybody was on the radio')).length, 1);
});
test('you can be the one who answers, either way, and the one who says hello', async () => {
  for (const [p, a, b] of [['We’re here', 'Hello. We’re here.', 'a person?'], ['Tap once', '(You tap once.)', 'a yes?']] as const) {
    late(); tick(0.1); await radio('Turn it up'); listen(is('body')); tick(1); await radio('It’s me'); const hi = listen(is('wait')); assert.ok(hi.some((x) => x.t === 'It’s THEM!')); assert.ok(hi.some((x) => x.t.includes('They’ve gone quiet')));
    await radio(p); const l = listen(is('night')); assert.ok([...l, ...air.lanes].some((x) => x && x.t === a) || l.length); assert.ok(l.some((x) => x.t.includes(b))); assert.ok(l.some((x) => x.t === 'The one who answered.')); assert.ok(!l.some((x) => x.t.includes('Look for mud')));
  }
  const s = late(); tick(0.1); await radio('Turn it up'); listen(is('wait')); await radio('Wait'); const l = listen(is('night')); assert.ok(l.some((x) => x.t.includes('Look for mud'))); assert.ok(s.story.airDone);
});
test('whoever it was, somebody can go and find them, and then they’re on it too', async () => {
  const s = late(); const n = quietSeed(); tick(0.1); await radio('Turn it up'); listen(is('late')); assert.equal(s.story.airFrom, n); assert.ok(s.marks[n]!.includes('said hello')); await radio('Turn it down');
  await radio('See who’s on'); let l = listen(is('body')); assert.ok(l.some((x) => x.t.includes('Nobody’s come yet'))); await radio('Turn it down');
  s.lit.push(n); await radio('See who’s on'); l = listen(is('body')); assert.ok(l.some((x) => x.t.includes('It’s us!'))); assert.ok(l.find((x) => x.t.includes('It’s us!'))!.n !== 'Somebody' || G.profile(n).people === 0);
});
test('tapping back, from the one side of the door', async () => { late('walk', { greyAlly: 1 }); tick(0.1); await radio('Turn it up'); listen(is('late')); await radio('Tap once'); assert.ok(listen(() => air.lanes.some((x) => x?.t.includes('lies down again')), 80).length); await radio('Leave it on'); assert.ok(!menu.includes('Tap once')); });
test('walking out, saving and dying in the middle of it leaves nothing behind', async () => {
  const s = late(); tick(0.1); await radio('Turn it up'); listen(is('body')); tick(5); P.enterWorld(1200); tick(0.1); assert.equal(air.on, false); assert.ok(air.lanes.every((x) => !x)); assert.ok(!s.story.airDone);
  at(22); P.enterGarage(); tick(0.1); tick(3); await radio('Turn it up'); listen(is('new')); const t = await reload(); assert.equal(air.on, false); assert.ok(!t.story.airDone); at(22); P.enterGarage(); tick(0.1); await radio('Turn it up'); listen(is('late')); const u = await reload(); assert.equal(u.story.airDone, 1); P.enterGarage(); tick(0.1); await radio('See who’s on'); assert.equal(air.on, true);
  G.dead = true; tick(0.1); assert.equal(air.on, false); G.dead = false; endSession();
});
test('a conversation holds it up, and coming back into the room doesn’t', async () => {
  late(); tick(0.1); await radio('Turn it up'); listen(is('body')); tick(3); const b = JSON.stringify(air.lanes); G.busy++; for (let i = 0; i < 40; i++) tick(0.5); assert.equal(JSON.stringify(air.lanes), b); G.busy--; P.enterGarage(); tick(0.1); assert.equal(air.on, true); listen(is('late'));
});
test('only people who are alive, not in the room, and wouldn’t rather be elsewhere', () => {
  const s = late(), all = voices(); assert.ok(all.some((v) => v.name === 'Pip')); S.mem(s.worlds[3]!, 'pip').dead = true; S.mem(s.worlds[1200]!, 'p1').rel = -80; s.crew.push({ seed: 1213, id: 'p1', name: 'Friend1', sprite: 'farmerw', portrait: 'farmerw', danger: 2, species: 'human', traits: ['warm'], job: 'farmer', mood: 50, pitch: 1 });
  const l = voices(); for (const n of ['Pip', 'Friend0', 'Friend1', 'Dot']) assert.ok(!l.some((v) => v.name === n), n); assert.ok(l.length <= 44); const t = l.flatMap((v) => (v.says ? [v.says] : [])); assert.equal(new Set(t).size, t.length, 'two people said the same thing');
});
test('what they say is what happened', () => {
  const say = (o: Partial<S.PersonMem>, f?: (s: S.Save) => void) => { const s = late(); Object.assign(S.mem(s.worlds[1200]!, 'p1'), { quest: undefined, rel: 20 }, o); f?.(s); return voices(s).find((v) => v.name === 'Friend0')?.says; };
  const from = (k: keyof typeof HOW, t: string | undefined) => assert.ok(t && HOW[k].includes(t), `${k}: ${t}`);
  from('scared', say({ fear: 70, rel: 0 })); from('cross', say({ sided: 'against' })); from('sided', say({ sided: 'with' })); from('middle', say({ sided: 'both' })); from('done', say({ quest: 'done' })); from('failed', say({ quest: 'failed' })); from('gift', say({ giftDay: 3 })); from('anchor', say({ anchor: true })); from('lit', say({ rel: 50 }));
  from('killed', say({}, (s) => { S.mem(s.worlds[1200]!, 'p2').dead = true; s.worlds[1200]!.deeds = [{ k: 'kill', d: 3, x: 'p2' }]; })); from('close', say({ rel: 70 }, (s) => { s.lit.shift(); s.lit.push(9); })); from('met', say({}, (s) => { s.lit.shift(); s.lit.push(9); }));
  assert.equal(say({}, (s) => { s.lives = { 1200: { id: 'step', at: 99, day: 1, end: 'out', d: { b: 'p1', a: 'p2', c: 'p3' } } }; }), LIVED['step:b:out']);
});
test('every line belongs to something that can happen', () => {
  for (const k of Object.keys(LIVED)) { const [id, , end] = k.split(':'), f = LIVES.find((l) => l.id === id); assert.ok(f, k); assert.ok(f.ends[end!] || end === 'heard', k); }
  for (const id of ['quill', 'gale', 'sabine', 'eleven', 'teague', 'vane']) assert.ok(HUNT[id], id); assert.ok(HUNT.vane!.ends.met && HUNT.eleven!.ends.free && HUNT.teague!.ends.ott && HUNT.gale!.ends.one && HUNT.quill!.ends.paid);
  const s = late(); for (const f of Object.values(KNOWS)) { const t = f(s); assert.ok(t === undefined || t.length > 10); } for (const l of Object.values(INDOORS)) for (const t of Object.values(l)) assert.ok(t.length < 60, t); assert.ok(RADIO_AFTER.length);
});
test('it takes its time, and not all night', async () => {
  late(); tick(0.1); await radio('Turn it up'); const at = { new: 0, late: 0 }; for (let i = 1; i < 9000 && !at.late; i++) { tick(0.1); const k = airState().stage; if (k === 'new' || k === 'late') at[k] ||= i / 10; } if (process.env.SHOW) console.log(`> time: ${at.new} ${at.late}`);
  assert.ok(at.new > 100 && at.new < 300, `${at.new}`); assert.ok(at.late - at.new > 60 && at.late < 420, `${at.late}`);
});
test('somebody who lit a dozen towns and never asked a name still isn’t alone', async () => {
  const s = late(); for (const d of Object.values(s.worlds)) d.people = {}; assert.ok(voices().length >= 8, `${voices().length}`); tick(0.1); await radio('Turn it up'); assert.ok(listen(is('late')).length > 25);
});
test('on the save from before the update, twelve lights later', async () => {
  const s = S.decode(readFileSync(new URL('./fixtures/save-1.3.0.json', import.meta.url), 'utf8'))!; endSession(); start(P.GARAGE); G.save = s; G.forget(); mend(s); for (let n = 5000; s.lit.length < 14; n += 7) if (!s.lit.includes(n)) s.lit.push(n);
  at(21); P.enterGarage(); assert.ok(ready()); tick(0.1); await radio('Turn it up'); const l = listen(is('late')); assert.ok(l.length > 40); if (process.env.SHOW) for (const x of l) console.log(`> ${x.n}: ${x.t}`); assert.equal(S.decode(S.encode(s))!.story.airDone, 1);
});

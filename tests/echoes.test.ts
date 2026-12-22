// What you do in a place, and what the place is like when you come back.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { G, P, S, STORY, clicks, finish, heard, reload, stand, start, storyTick, talk, tick } from './help/play.ts';
import { changes, did, milestones, mood, now, since, standing, type Deed } from '../src/game/deeds.ts';
import { call, mind, newsOf, worldChanges } from '../src/game/echoes.ts';
import { assault } from '../src/game/folk.ts';
import { startEvent } from '../src/game/events.ts';
import { complete } from '../src/game/quests.ts';
import { useProp as touch } from '../src/game/interact.ts';
import type { Prop } from '../src/world/map.ts';

const days = (n: number) => { G.save.clock += n * S.DAY; };
/** Goes home, lets time pass and comes back at the same hour. */
const back = (seed: number, n: number) => { P.enterGarage(); days(n); P.enterWorld(seed); G.save.clock += ((36 - G.hour + 12) % 24 - 12) / 24 * S.DAY; P.enterGarage(); P.enterWorld(seed); for (let i = 0; i < 3; i++) tick(0.4); };
const noon = () => { G.save.clock += ((36 - G.hour) % 24) / 24 * S.DAY; assert.ok(Math.abs(G.hour - 12) < 0.1); };
const kinds = (seed = G.seed) => worldChanges(G.save, seed).map((c) => `${c.k}${c.lvl}`);
const labels = () => G.map.props.filter((p) => !p.gone && p.label).map((p) => p.label!);
const find = (l: string): Prop => { const p = G.map.props.find((q) => q.label === l && !q.gone); assert.ok(p, `no "${l}" among ${labels().join(', ')}`); return p; };
const boards = () => G.map.props.reduce((n, p) => n + (p.over?.filter((o) => o.s === 'pr_echo_2').length ?? 0), 0);
const scene = () => ({ props: G.map.props.map((p) => [p.sprite, p.x, p.y, p.label, p.over?.length]), folk: G.actors.map((a) => [a.sprite, Math.round(a.x), Math.round(a.y), a.hidden]) });

test('standing is slow to spoil and slow to earn, and can be won back', () => {
  const d = (k: Deed['k'], day: number, x?: string, n?: number): Deed => ({ k, d: day, ...(x ? { x } : {}), ...(n ? { n } : {}) });
  assert.equal(standing([]), 'stranger');
  assert.equal(standing([d('theft', 1, 'p1'), d('fright', 1, 'p2'), d('attack', 1, 'p3')]), 'wary', 'one bad afternoon');
  assert.equal(standing([d('attack', 1, 'p1'), d('kill', 1, 'p1')]), 'wary', 'one death on one day is not a reign of terror');
  assert.equal(standing([d('attack', 1, 'p1'), d('kill', 1, 'p1'), d('theft', 3, 'p2')]), 'feared');
  assert.equal(standing([d('task', 1, 'p1')]), 'known'); assert.equal(standing([d('task', 1, 'p1', 9)]), 'welcome', 'one errand nine times over');
  assert.equal(standing([d('task', 1, 'p1'), d('task', 2, 'p2'), d('raid', 2), d('dispute', 3, 'well:third')]), 'hero');
  const bad = [d('attack', 1, 'p1'), d('theft', 1, 'p2'), d('fright', 2, 'p3'), d('attack', 2, 'p4')];
  assert.deepEqual([mood(bad, 2.1).fear, mood(bad, 4.2).fear, mood(bad, 8).fear], [1, 2, 3]);
  const sorry = [...bad, d('amend', 8, 'p1'), d('amend', 8, 'p4'), d('amend', 8, 'p2'), d('task', 8, 'p3')];
  assert.ok(mood(sorry, 8.2).fear >= 2, 'boards do not come down the same day'); assert.equal(mood(sorry, 16).fear, 0, 'they do come down');
});

test('a world nobody has touched is the one it always was', () => {
  for (const seed of [1000, 7, 42, 3, 47, 112]) {
    start(seed); noon(); G.save.act = Math.max(1, G.save.act); const fresh = G.map.props.length, d = S.delta(G.save, seed); assert.equal(d.deeds!.length, 0);
    P.enterGarage(); days(9); P.enterWorld(seed); assert.equal(G.map.props.length, fresh, `seed ${seed}`); assert.equal(kinds().length, 0); assert.ok(!labels().some((l) => /Basket|Chalk/.test(l)));
  }
});

test('the same save on the same day always shows the same thing', () => {
  start(1060); noon(); const s = G.save; for (const [i, k] of (['raid', 'mend', 'cart', 'guardian'] as const).entries()) did(s, 1060, k, undefined, now(s) + i * 0.01);
  for (const p of G.people.slice(0, 3)) did(s, 1060, 'task', p.id); days(7);
  P.enterWorld(1060); const a = scene(); P.enterGarage(); P.enterWorld(1060); const b = scene(); assert.deepEqual(b.props, a.props);
});

test('the town that thinks the world of you', async () => {
  start(1060); noon(); const s = G.save; did(s, 1060, 'raid'); did(s, 1060, 'cart'); for (const p of G.people.slice(0, 2)) did(s, 1060, 'task', p.id);
  back(1060, 0.2); assert.ok(kinds().includes('hero1')); assert.ok(!labels().includes('Basket'));
  back(1060, 2.2); assert.ok(kinds().includes('hero2')); const b = find('Basket'); stand(b); const had = S.count(s, 'herb'); await finish(useProp(b)); assert.equal(S.count(s, 'herb'), had + 2);
  await finish(useProp(b)); assert.equal(S.count(s, 'herb'), had + 2, 'one basket, one helping'); await reload(); assert.ok(labels().includes('Empty basket'));
  back(1060, 4); assert.ok(kinds().includes('hero3')); find('Painted sign'); find('Painted hoop'); find('Basket'); assert.equal(mind().hero, 3);
  for (const p of ['Basket', 'Painted sign']) { stand(find(p)); for (let i = 0; i < 4; i++) tick(0.1); } const n = G.save.journal.filter((l) => /sign with my name/.test(l.text)).length; assert.equal(n, 1); back(1060, 1); stand(find('Painted sign')); for (let i = 0; i < 4; i++) tick(0.1); assert.equal(G.save.journal.filter((l) => /sign with my name/.test(l.text)).length, 1, 'noted once');
});

test('the town that is afraid of you, and what it takes to mend that', async () => {
  start(1000); noon(); const s = G.save, grown = G.people.filter((p) => p.job !== 'child');
  for (const p of grown.slice(0, 2)) { const m = S.mem(G.d!, p.id); m.rel = -30; m.grudge = true; did(s, 1000, 'attack', p.id); did(s, 1000, 'theft', p.id); }
  back(1000, 1); did(s, 1000, 'fright', grown[2]!.id); assert.equal(mood(G.d!.deeds!, now(s)).standing, 'feared');
  back(1000, 2.2); assert.ok(kinds().includes('fear2')); assert.ok(boards() > 0); find('Shutters'); const some = G.actors.filter((a) => a.person && a.hidden).length; assert.ok(some > 0);
  back(1000, 4); assert.ok(kinds().includes('fear3')); assert.ok(G.actors.filter((a) => a.person && a.hidden).length >= some); assert.ok(G.actors.some((a) => a.sprite === 'guard' || a.still && a.person), 'somebody is on watch');
  const all = boards();
  await reload(); assert.equal(boards(), all, 'and it is still so after closing the game');
  // Amends, one at a time.
  for (const p of grown.slice(0, 3)) { did(s === G.save ? s : G.save, 1000, 'amend', p.id); did(G.save, 1000, 'task', p.id); }
  back(1000, 1); assert.ok(boards() > 0, 'not overnight'); back(1000, 3); assert.ok(boards() < all); back(1000, 6); assert.equal(boards(), 0); assert.ok(!kinds().some((k) => k.startsWith('fear')));
});
const useProp = async (p: Prop) => { stand({ x: p.x, y: p.y + 14 }); await touch(p); };

test('two who settled it eat together, and two who did not do not', () => {
  for (const [v, want] of [['third', 'meal'], ['a', 'feud'], ['b', 'feud']] as const) {
    let seed = 0; for (const k of [1000, 1111, 1148, 1185, 1222, 1259, 1296, 1333]) { start(k); if (G.people.some((p) => p.dispute)) { seed = k; break; } }
    assert.ok(seed); noon(); const A = G.people.find((p) => p.dispute?.side === 'a')!, B = G.people.find((p) => p.dispute?.side === 'b' && p.dispute.id === A.dispute!.id)!, id = A.dispute!.id;
    G.d!.disputes[id] = v; did(G.save, seed, 'dispute', `${id}:${v}`);
    back(seed, 0.1); assert.ok(kinds().includes(want + '1')); back(seed, 2.5); assert.ok(kinds().includes(want + '2'));
    const a = G.person(A.id)!, b = G.person(B.id)!, apart = Math.hypot(a.x - b.x, a.y - b.y);
    if (v === 'third') { find('Table'); assert.ok(apart < 90, `${apart}`); assert.ok(a.still && b.still); } else { find('Fence'); assert.ok(apart > 60, `${apart}`); }
    back(seed, 4); if (v === 'third') find('A place laid'); else find('A sheet on a line');
    // Lose one of them and the table goes.
    S.mem(G.d!, A.id).dead = true; back(seed, 1); assert.ok(!kinds().some((k) => k.startsWith(want)));
  }
});

test('every small kindness and every small wrong leaves something behind', () => {
  const cases: [Deed['k'], string, string][] = [['raid', 'Barricade', 'Chalked rota'], ['raidlost', 'Empty crate', 'Empty crate'], ['cart', 'Crates', ''], ['rob', 'Broken cart', 'Notice'], ['scrap', 'What’s left of a machine', 'Under a blanket']];
  for (const [k, now1, later] of cases) { start(1060); noon(); did(G.save, 1060, k); back(1060, 0.2); find(now1); back(1060, 2.2); if (later) find(later); else assert.ok(G.map.props.some((p) => p.sprite === 'lm_stall_food' && p.kind === 'stall')); }
  start(1060); noon(); const p = G.people[0]!; S.mem(G.d!, p.id).dead = true; did(G.save, 1060, 'kill', p.id); back(1060, 0.2); find('Candles'); back(1060, 2.5); find('Read the stone');
  start(1060); noon(); did(G.save, 1060, 'mend'); back(1060, 0.3); assert.ok(G.actors.some((a) => a.sprite === 'robot' && a.tag === 'echo'));
});

test('places with nobody in them change too', () => {
  let seed = 0; for (let k = 1; k < 400 && !seed; k++) { const q = G.profile(k); if (!q.authored && q.state === 'lonely') seed = k; }
  start(seed); noon(); assert.equal(G.people.length, 0); did(G.save, seed, 'camp'); did(G.save, seed, 'guardian');
  back(seed, 0.2); find('Your old campfire'); back(seed, 5.5); assert.ok(find('Your old campfire').light!.r > 100, 'somebody has lit it');
});

test('Hollowmere, from the first smoke to a snowball fight', async () => {
  for (const how of ['bread', 'paid', 'truth', 'fear', 'none']) for (const ember of ['theft', 'gift', 'paid', 'crab', 'fear', undefined]) {
    const s = start(3); noon(); Object.assign(s.story, { pip: 1, ilse: 1, pipHow: how, argued: 1, fuel: ['store', 'own', 'ice'][how.length % 3] }); if (ember) s.story.bramEmber = ember;
    s.story.boiler = 1; milestones(s); assert.ok(since(s, 3, 'boiler') >= 0); assert.ok(!G.person('tam'));
    back(3, 0.2); find('Clinic window'); assert.ok(!G.person('tam'));
    back(3, 2.2); find('Most of a snowman'); assert.ok(G.person('tam'), 'Tam is out of bed'); if (ember === 'theft') find('Flour tin'); if (ember === 'gift') find('Mitten');
    back(3, 3); find('Snowman'); const tam = G.person('tam')!, pip = G.person('pip')!; assert.ok(tam && pip && !tam.hidden); assert.ok(Math.hypot(tam.x - pip.x, tam.y - pip.y) < 120);
    if (how === 'truth') find('Dog made of snow'); if (how === 'none') find('Green hoop');
    heard.length = 0; await talk(tam); assert.ok(heard.some((t) => t.includes('knocks twice')));
    heard.length = 0; await talk(pip, ...(how === 'fear' ? ['Stand quite still'] : [])); assert.equal(s.story.pipSnow, 1, how); assert.ok(heard.length);
    const w = heard.slice(); heard.length = 0; await talk(pip); assert.ok(!w.some((t) => heard.includes(t) && t.length > 40), 'he only says it once');
    if (how === 'fear') { back(3, 0.5); assert.ok(S.mem(G.d!, 'pip').fear <= 30); }
  }
});

test('nobody is out playing while Hollowmere is quiet, and afterwards it is a different place', async () => {
  const s = start(3); noon(); Object.assign(s.story, { pip: 1, pipHow: 'bread', ilse: 1, boiler: 1, argued: 1, fuel: 'ice' }); milestones(s); back(3, 6); find('Snowman');
  P.enterGarage(); s.story.call = 1; s.story.quietSeen = 1; S.delta(s, 3).flags.quiet = 1; P.enterWorld(3); tick(); find('Snowman'); assert.ok(!G.person('tam')); assert.ok(!G.actors.some((a) => a.person?.id === 'pip' && !a.hidden)); assert.equal(newsOf(s, 3).length, 0);
  delete S.delta(s, 3).flags.quiet; s.story.quietDone = 1; s.story.doorLost = 1; milestones(s); back(3, 0.2); find('Every pan in Hollowmere'); find('New clinic door'); assert.ok(G.person('tam'));
  back(3, 5.5); find('Bench under the window'); assert.ok(!labels().includes('Second boiler')); s.story.ending = 'walk'; back(3, 1); find('Second boiler');
});

test('Cinder Key goes on without Vance, a little more each time', () => {
  const s = start(47); noon(); Object.assign(s.story, { cinder: 1, sable: 1, vanceDead: 1, vance: 'dead', digit2: 1 }); S.mem(G.d!, 'vance').dead = true; milestones(s);
  back(47, 0.2); assert.match(kinds().join(), /story1/); find('Warehouse sign'); find('Dug earth'); assert.ok(!kinds().some((k) => k.startsWith('grave')), 'he gets no candles');
  back(47, 2.1); find('Beans'); find('Mooring post'); assert.ok(G.actors.filter((a) => a.sprite === 'gunner' && a.team === 'folk').length >= 2);
  back(47, 3.1); find('Harbour tariff'); assert.ok(G.map.props.some((p) => p.sprite === 'lm_stall_curio')); assert.equal(worldChanges(s, 47).filter((c) => c.x === 'common').length, 0);
  back(47, 5); assert.equal(worldChanges(s, 47).filter((c) => c.x === 'common').length, 1); P.enterRoom(G.map.buildings[0]!); find('Long table'); P.leaveRoom();
  for (const how of ['paid', 'fear', 'bluff']) for (const page of [0, 1]) {
    const q = start(47); noon(); Object.assign(q.story, { cinder: 1, sable: 1, digit2: 1, vance: how, ...(page ? { sablePage: 1 } : {}) }); milestones(q); back(47, 2.5);
    find({ paid: 'Fees', fear: 'Sandbags', bluff: 'Reserved bench' }[how]!); find(page ? 'Poster' : 'Tag on a mooring post'); assert.ok(!labels().includes('Harbour tariff')); P.enterRoom(G.map.buildings[0]!); assert.equal(G.actors.some((a) => a.sprite === 'gunner'), !!page); P.leaveRoom();
  }
});

test('Moss Choir, Halden and the archive each show how they were left', () => {
  for (const [st, want] of [[{ choir: 'oom' }, 'Tuning stand'], [{ choir: 'thessaly', mother: 1 }, 'Shifts'], [{ choir: 'thessaly', mother: 0 }, 'Podium'], [{ choir: 'third' }, 'Reserved cushion']] as const) { const s = start(112); noon(); Object.assign(s.story, { choirIn: 1, oom: 1, thessaly: 1, ...st }); milestones(s); back(112, 2.5); find(want); }
  for (const walk of [0, 1]) { const s = start(808); noon(); Object.assign(s.story, { halden: 1, tape: 1, digit4: 1, ...(walk ? { walkies: 1 } : {}) }); s.dog = !!walk; milestones(s); back(808, 5.5); find(walk ? 'Bowl and lead' : 'Saucepan'); find('Something growing'); { const l = G.map.props.filter((q) => q.sprite === 'tr_city_1' || q.sprite === 'pr_city_12'); assert.ok(l.length > 40 && l.every((q) => q.light), 'every lamp in Halden'); } assert.ok(!G.people.length); }
  const s = start(2600); noon(); Object.assign(s.story, { quietDone: 1, route: 1, wyrm: 1, juno: 1 }); milestones(s); back(2600, 5.5); find('Rifle on a hook'); find('Glass scales'); find('Visitors’ book');
  S.mem(G.d!, 'juno').dead = true; back(2600, 1); find('Flowers'); assert.ok(!labels().includes('Rifle on a hook'));
});

test('news reaches you at home, once, and only about things that happened', async () => {
  const s = start(3); noon(); Object.assign(s.story, { pip: 1, pipHow: 'bread', ilse: 1, boiler: 1, argued: 1, fuel: 'ice' }); milestones(s); P.enterGarage(); tick(2); assert.ok(!s.story.message);
  days(3); for (let i = 0; i < 20; i++) tick(2); assert.equal(s.story.message, 1); assert.match(String(s.story.inbox), /^w\|3\|ilse\|story\|2\|boiler$/);
  heard.length = 0; await finish(useProp(G.map.byTag.get('machine')!)); assert.ok(heard.some((t) => t.includes('won’t stay in bed'))); assert.equal(s.story.message, 0);
  for (let i = 0; i < 40; i++) tick(2); assert.ok(!s.story.message, 'not twice in a day'); days(1); for (let i = 0; i < 40; i++) tick(2); assert.ok(!s.story.message, 'nor twice about one thing');
  days(3); for (let i = 0; i < 40; i++) tick(2); assert.equal(s.story.message, 1); assert.match(String(s.story.inbox), /pip/); assert.equal(call('w|3|nobody|hero|2|'), undefined); assert.equal(call('nonsense'), undefined);
  // An ordinary place needs somebody who likes you enough to ring.
  start(1060); noon(); for (const k of ['raid', 'cart'] as const) did(G.save, 1060, k); P.enterGarage(); days(3); for (let i = 0; i < 40; i++) tick(2); assert.ok(!G.save.story.message);
  start(1060); noon(); for (const k of ['raid', 'cart'] as const) did(G.save, 1060, k); Object.assign(S.mem(G.d!, G.people.find((p) => !p.quiet)!.id), { met: true, rel: 50 }); P.enterGarage(); days(3); for (let i = 0; i < 40; i++) tick(2); assert.equal(G.save.story.message, 1); heard.length = 0; await finish(useProp(G.map.byTag.get('machine')!)); assert.ok(heard.some((t) => t.includes('1060')));
});

test('a save from before anybody was counting knows what it did', async () => {
  const s = (G.save = S.decode(readFileSync(new URL('./fixtures/save-1.1.0.json', import.meta.url), 'utf8'))!); assert.ok(s); const { mend } = await import('../src/game/session.ts'); mend(s);
  const x = (n: number) => s.worlds[n]!.deeds!.map((q) => `${q.k}:${q.x ?? ''}`);
  assert.ok(x(3).includes('story:boiler') && x(3).includes('story:quiet')); assert.ok(x(47).includes('story:vancedead')); assert.ok(!x(47).includes('kill:vance')); assert.ok(x(1000).includes('dispute:clockhand:third')); assert.ok(x(1185).includes('kill:p0')); assert.ok(x(1222).filter((q) => q.startsWith('task')).length === 3); assert.ok(x(1060).includes('lit:'));
  for (const w of [3, 47, 112, 808, 2600, 1000, 1060, 1111, 1148, 1185, 1222, 1259]) { P.enterWorld(w); for (let i = 0; i < 4; i++) { tick(0.5); storyTick(0.1); } assert.ok(s.worlds[w]!.deeds!.length <= 24); }
  const n = JSON.stringify(s.worlds[1000]!.deeds); mend(s); assert.equal(JSON.stringify(s.worlds[1000]!.deeds), n, 'mending twice adds nothing'); const t = S.decode(S.encode(s))!; assert.equal(JSON.stringify(t.worlds[3]!.deeds), JSON.stringify(s.worlds[3]!.deeds));
});

test('spoiled records are thrown away rather than believed', () => {
  const s = start(1000); const d = S.delta(s, 1000) as unknown as Record<string, unknown>; d.deeds = [{ k: 'raid', d: 1 }, { k: 'nonsense', d: 1 }, null, 7, { k: 'task', d: 'x' }, { k: 'task', d: 2, x: 9 }]; d.noted = ['a', 4, null]; d.name = 17; d.note = 'x'.repeat(900);
  const t = S.decode(S.encode(s))!.worlds[1000]!; assert.deepEqual(t.deeds, [{ k: 'raid', d: 1 }]); assert.deepEqual(t.noted, ['a']); assert.equal(t.name, undefined); assert.equal(t.note!.length, S.NOTE_MAX);
});

test('the deeds are written where they are done', async () => {
  const s = start(1060); noon(); const k = () => G.d!.deeds!.map((q) => q.k);
  const a = G.actors.find((q) => q.person && !q.hidden && q.person.job !== 'child')!; assault(a); assert.ok(k().includes('attack')); a.onDeath!(); assert.ok(k().includes('kill'));
  const g = G.people.find((p) => p.quest)!; const q = { id: `1060:${g.id}`, seed: 1060, who: g.id, kind: 'fetch', item: 'herb', need: 1, state: 'ready', have: 1, text: '', reward: { credits: 1, items: [], fame: 1 } }; s.quests.push(q as never); complete(q as never); assert.ok(k().includes('task'));
  void clicks; void STORY; void startEvent; void changes;
});

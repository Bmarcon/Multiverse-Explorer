// What gives you a reason to dial: things that are shut, things that open them, people who want to know, and somewhere to put it all.
import test from 'node:test';
import assert from 'node:assert/strict';
import { G, P, S, clicks, finish, heard, menu, reload, start, stand, talk, tick, toasts } from './help/play.ts';
import { ENEMIES } from '../src/content/enemies.ts';
import { DISHES, GROWN, PANTRY, cook } from '../src/content/kitchen.ts';
import { FINDS } from '../src/content/finds.ts';
import { FORCES, MATCH, forceOf, strongVs, weakVs, type Force } from '../src/content/forces.ts';
import { ITEMS } from '../src/content/items.ts';
import { amount, plural, spoken } from '../src/content/amounts.ts';
import { JOB_ASK, JOB_DONE } from '../src/content/jobs.ts';
import { TOOL_LIST } from '../src/content/tools.ts';
import { TRAITS } from '../src/content/voices.ts';
import { VARIANTS, VERSIONS } from '../src/content/variants.ts';
import { UPGRADES, WEAPONS } from '../src/content/weapons.ts';
import { STAGES } from '../src/content/yard.ts';
import { hurt } from '../src/game/combat.ts';
import { dailyOf } from '../src/game/daily.ts';
import { makeFoe } from '../src/game/foes.ts';
import { useProp } from '../src/game/interact.ts';
import { combo } from '../src/game/match.ts';
import { accept, complete, more, offer, refused, setReady } from '../src/game/quests.ts';
import { shut } from '../src/game/sealed.ts';
import { answers, fits, made, ordinary, scripted, sentence, sweep } from '../src/game/surveybook.ts';
import { DOES } from '../src/game/variants.ts';
import * as yard from '../src/game/yard.ts';
import { generate } from '../src/world/gen.ts';
import { FlowField, T_LIQUID, TILE } from '../src/world/map.ts';
import { chamber, insideOf } from '../src/world/chamber.ts';
import { LORES, isTrue } from '../src/world/numbers.ts';
import { profile } from '../src/world/profile.ts';
import { OPENS, laySeals, sealsOf, type SealKind } from '../src/world/sealed.ts';
import { THEMES, themeOf } from '../src/world/themes.ts';
import { versionOf } from '../src/world/variants.ts';

const KINDS = Object.keys(OPENS) as SealKind[];
const tools = (s: S.Save, l: readonly string[] = TOOL_LIST) => { for (const t of l) { s.up[t] = true; s.story['plan_' + t] = 1; } };
/** Whatever is between you and the box, once you are through the door: somebody to fight, or somebody to say hello to. */
const unbox = async (tag: string): Promise<void> => {
  if (G.kind !== 'under') { await finish(useProp(G.map.byTag.get(tag + 'c')!)); return; }
  for (const g of G.map.groups) if (g.tag === 'keeper') { assert.ok(!G.save.weapons.length || g.n > 0); G.spawned.add(g.i); } for (const a of G.actors) if (a.tag === 'keeper') a.dead = a.gone = true;
  const l = G.map.byTag.get('lodger'); if (l) await finish(useProp(l)); await finish(useProp(G.map.byTag.get('findbox')!));
};
const where = (test: (n: number) => boolean, from = 1000): number => { for (let n = from; n < from + 20000; n++) if (ordinary(n) && test(n)) return n; throw new Error('nowhere'); };

// ---- doors ------------------------------------------------------------------------------------------------
test('something shut can always be walked up to, and never gets in the way of anything else', () => {
  let laid = 0, asked = 0; const kinds = new Set<string>();
  for (let i = 0; i < 140; i++) {
    const n = 1000 + i * 613, p = profile(n), want = sealsOf(p); if (!want.length) continue; const m = generate(p), a = new FlowField(m); a.compute(m.spawn.x, m.spawn.y, 65000);
    const can = (f: FlowField, x: number, y: number) => { for (let dy = -3; dy <= 3; dy++) for (let dx = -3; dx <= 3; dx++) { const W = m.w * 2, i = Math.floor((y + dy * TILE) / (TILE / 2)) * W + Math.floor((x + dx * TILE) / (TILE / 2)), v = (f as unknown as { d: Uint16Array }).d[i]; if (v !== undefined && v < 65535) return true; } return false; };
    const pois = m.pois.map((q) => can(a, q.x, q.y)), homes = m.buildings.map((q) => can(a, q.x, q.y)), sites = laySeals(m, p); asked += want.length; laid += sites.length;
    const b = new FlowField(m); b.compute(m.spawn.x, m.spawn.y, 65000);
    m.pois.forEach((q, k) => { if (pois[k]) assert.ok(can(b, q.x, q.y), `${n}: ${q.kind} cut off`); }); m.buildings.forEach((q, k) => { if (homes[k]) assert.ok(can(b, q.x, q.y), `${n}: a ${q.role} cut off`); });
    for (const s of sites) { kinds.add(s.kind); assert.ok(can(b, s.x, s.y), `${n}: cannot get to the ${s.kind}`); if (s.kind === 'gap') { let wet = 0; for (let k = 1; k < 10; k++) if (m.c(Math.floor((s.x + (s.far!.x - s.x) * k / 10) / TILE), Math.floor((s.y + (s.far!.y - s.y) * k / 10) / TILE)) === T_LIQUID) wet++; assert.ok(wet >= 3, `${n}: that gap is not much of a gap`); } }
  }
  assert.deepEqual([...kinds].sort(), [...KINDS].sort()); assert.ok(laid / asked > 0.95, `${laid} of ${asked} laid`);
});
test('what is behind a door does not depend on when you open it, and every one has a way in and a box', () => {
  for (const kind of KINDS) if (kind !== 'gap') for (let k = 0; k < 12; k++) { const p = profile(2000 + k * 77), a = chamber(p, 0, kind), b = chamber(p, 0, kind); assert.equal(a.inside, b.inside); assert.deepEqual([...a.map.terr], [...b.map.terr]); assert.equal(insideOf(p, 0, kind).inside, a.inside); assert.ok(a.map.props.some((q) => q.tag === 'findbox' || /findbox/.test(q.tag ?? '')), a.inside); }
});
test('a door you cannot open goes on the map and stays there until you do', async () => {
  for (const kind of KINDS) {
    const n = where((q) => sealsOf(profile(q))[0] === kind), s = start(n), site = G.map.sites.find((q) => q.kind === kind)!; assert.ok(site, kind); stand({ x: site.x, y: site.y + 20 });
    await finish(useProp(G.map.byTag.get(site.tag)!)); assert.equal(G.d!.flags['pin:' + site.tag], 1); assert.deepEqual(shut(s).filter((q) => q.kind === kind), [{ seed: n, kind, ready: false }]); assert.ok(!G.d!.opened[site.tag]);
    tools(s); assert.ok(shut(s)[0]!.ready); await finish(useProp(G.map.byTag.get(site.tag)!)); const id = 'fd_' + G.prof!.biome;
    await unbox(site.tag);
    assert.equal(S.countAll(s, id), 1, `${kind} held nothing (${G.kind})`); assert.equal(shut(s).filter((q) => q.kind === kind).length, 0, kind);
  }
});
test('nothing shut is laid where there is a story already', () => { for (const n of [3, 47, 112, 808, 2600, 1337]) assert.deepEqual(sealsOf(profile(n)), []); });

// ---- the desk ------------------------------------------------------------------------------------------------
test('nothing is ever asked for that is not out there', () => {
  for (const born of [1, 99, 123456789]) { for (let k = 0; k < 7; k++) { const q = scripted(k, born); assert.ok(answers(q.w, q.of), `${born}:${k} ${sentence(q.of)}`); assert.ok(sentence(q.of).length > 8); } const taken = []; for (let k = 0; k < 14; k++) { const q = made(born, k, { tools: ['line', 'coil'], finds: FINDS.map((f) => f.biome), been: () => false, taken }); assert.ok(answers(q.w, q.of), sentence(q.of)); taken.push(q); while (taken.length > 2) taken.shift(); } }
});
test('listening to a range of numbers counts them right', () => { const q = scripted(1, 5), t = String(q.w).slice(0, 3), r = sweep(q.of, t, false); assert.ok(r && r.fit >= 1 && q.w >= r.lo && q.w <= r.hi); let n = 0; for (let i = r.lo; i <= r.hi; i++) if (answers(i, q.of)) n++; assert.equal(n, r.fit); assert.equal(sweep(q.of, '1', false), null); });
test('somebody asks, you go, you bring it back, and they ask for something harder', async () => {
  const s = start(P.CITADEL); s.act = 1; const l = G.actors.find((a) => a.person?.story === 'linnet')!; assert.ok(l, 'nobody at the desk');
  await talk(l, 'What is it you do?'); const b = s.survey!; assert.equal(b.open.length, 1); const seen = new Set<string>();
  for (let k = 0; k < 7; k++) {
    const q = b.open[0]!; assert.equal(q.step, k); P.enterWorld(q.w); for (let i = 0; i < 400; i++) { tick(0.05); if (q.seed !== undefined) break; const site = G.map.sites.find((x) => x.kind === (q.of.find((c) => c.startsWith('seal:')) ?? '').slice(5)); const at = site ?? G.map.pois.find((x) => q.of.includes('poi:' + x.kind)) ?? G.map.centre; stand({ x: at.x, y: at.y + 20 }); if (q.goal === 'open' && site) { S.deliver(s, 'fd_' + G.prof!.biome, 0); await finish(useProp(G.map.byTag.get(site.tag)!)); await unbox(site.tag); } }
    assert.equal(q.seed, q.w, `${k}: ${sentence(q.of)} (${q.goal})`); P.enterCitadel(); await talk(G.actors.find((a) => a.person?.story === 'linnet')!, 'I found it'); assert.equal(b.done, k + 1);
    for (const t of TOOL_LIST) if (s.story['plan_' + t] && !seen.has(t)) { seen.add(t); s.up[t] = true; } if (k < 6) await talk(G.actors.find((a) => a.person?.story === 'linnet')!, 'What’s come in?');
  }
  assert.deepEqual([...seen].sort(), [...TOOL_LIST].sort(), 'every drawing comes from the desk'); const t = await reload(); assert.equal(t.survey!.done, 7);
});

// ---- the yard ------------------------------------------------------------------------------------------------
test('the Exchange wants something from every kind of country, once each', () => { const l = STAGES.flatMap((q) => q.finds); assert.equal(new Set(l).size, l.length); assert.equal(l.length, FINDS.length); for (const q of STAGES) for (const id of Object.keys(q.cost)) assert.ok(ITEMS[id], id); });
test('it is built a piece at a time, survives a save, and changes things', async () => {
  let s = start(P.GARAGE); assert.ok(yard.yardOpen()); yard.enter(); assert.equal(G.map.hall, 'yard');
  for (let n = 0; n < STAGES.length; n++) { const q = yard.stage()!; assert.equal(yard.ready(q), false); for (const b of q.finds) { assert.equal(yard.give(b), false); S.deliver(s, 'fd_' + b, 1); assert.equal(yard.give(b), true); assert.equal(yard.give(b), false); } s.bag = s.bag.map(() => null); s.locker = []; for (const [id, k] of Object.entries(q.cost)) S.deliver(s, id, k); s.credits = q.credits; assert.ok(yard.ready(q), q.name); await finish(yard.build()); assert.equal(S.exStage(s), n + 1); assert.equal(s.credits, 0); if (n === 2) { s = await reload(); yard.enter(); assert.equal(S.exStage(s), 3); } }
  assert.equal(yard.stage(), undefined); assert.equal(S.slotsOf(s, { id: 'saber', mk: 1 }), 2);
});
test('a town goes on the wire for a price, and only sends what has built up', async () => { const s = start(P.GARAGE); s.story.ex = 1; P.enterWorld(1200); const who = G.people[0]!; S.mem(G.d!, who.id).rel = 60; S.mem(G.d!, who.id).met = true; assert.ok(yard.couldWire().includes(1200)); await finish(yard.hookUp(1200)); assert.deepEqual(yard.wired(), []); for (const [k, n] of Object.entries(yard.HOOKUP)) S.deliver(s, k, n); await finish(yard.hookUp(1200)); assert.deepEqual(yard.wired(), [1200]); s.clock += S.DAY * 9; const l = yard.post(); assert.ok(l.length); for (const q of l) assert.ok(ITEMS[q.id] && q.n > 0 && q.n < 12); yard.collect(); assert.equal(yard.post().length, 0); });
test('everything in the book can be cooked out of the pantry, and herbs are in some of it', () => { const real = DISHES.filter((d) => d.of.length); assert.ok(real.length >= 10); for (const d of real) { assert.ok(d.of.every((i) => PANTRY.includes(i)), d.name); assert.equal(cook([...d.of].reverse()).id, d.id); } assert.ok(real.filter((d) => d.of.includes('herb')).length >= 2); assert.equal(new Set(real.map((d) => [...d.of].sort().join())).size, real.length); assert.equal(cook(['gel', 'gel', 'gel']).of.length, 0); const s = start(P.GARAGE); for (const id of real[0]!.of) S.deliver(s, id, 1); const d = yard.stir(real[0]!.of)!; assert.equal(d.id, real[0]!.id); assert.equal(S.countAll(s, d.id), 2); assert.ok(yard.knows(d)); for (const id of new Set(real[0]!.of)) assert.equal(S.countAll(s, id), 0); });

// ---- fights ------------------------------------------------------------------------------------------------
test('every weapon is one sort of blow, and no sort is the best at everything', () => { for (const id of Object.keys(WEAPONS)) assert.ok(FORCES[forceOf(id)], id); for (const f of Object.keys(FORCES) as Force[]) { if (f === 'null') continue; /* there is one of those, and it takes a shard nobody can count on */ const l = Object.values(MATCH[f]); assert.ok(Math.min(...l) < 1 || Math.max(...l) <= 1.2, f); assert.ok(l.reduce((a, b) => a + b, 0) / l.length < 1.15, `${f} is good at everything`); if (strongVs(f).length === 4) assert.fail(f); void weakVs; } });
test('a heavy blow breaks what is chilled, and what suits it hurts it more', () => {
  const s = start(1200); G.map.groups.length = 0; const foe = (id: string) => { const f = makeFoe(id, G.player.x + 30, G.player.y, {}); f.maxHp = f.hp = 9999; return f; }, id = Object.keys(ENEMIES).find((k) => !ENEMIES[k]!.boss)!, lost = (f: ReturnType<typeof foe>, h: Parameters<typeof hurt>[2]) => { const was = f.hp; hurt(f, 40, h); return was - f.hp; };
  let plain = 0, cold = 0; for (let i = 0; i < 30; i++) { plain += lost(foe(id), { from: G.player, heavy: true }); const c = foe(id); c.st.chill = 5; cold += lost(c, { from: G.player, heavy: true }); assert.ok(!c.st.chill); } assert.ok(cold > plain * 1.3, `${cold} against ${plain}`); assert.equal(s.story.cb_shatter, 1); combo('arc', 0, 0);
});
test('a find goes on a weapon, comes off again, and is only ever in one place', async () => {
  let s = start(P.GARAGE); const id = Object.keys(WEAPONS)[0]!; s.weapons.push({ id, mk: 1 }); const w = s.weapons.find((q) => q.id === id)!; S.deliver(s, 'fd_frost', 1); assert.ok(S.fit(s, id, 'fd_frost'), 'it costs something'); S.deliver(s, 'alloy', 2); S.deliver(s, 'rift', 1); S.deliver(s, 'screws', 8); assert.equal(S.fit(s, id, 'fd_frost'), null); assert.deepEqual(w.mods, ['fd_frost']); assert.equal(S.countAll(s, 'fd_frost'), 0);
  S.deliver(s, 'fd_ash', 1); assert.ok(S.fit(s, id, 'fd_ash'), 'there is only one place at Mark 1'); s = await reload(); assert.deepEqual(s.weapons.find((q) => q.id === id)!.mods, ['fd_frost']); assert.equal(S.unfit(s, id, 'fd_frost'), null); assert.equal(S.countAll(s, 'fd_frost'), 1);
});

// ---- variety ------------------------------------------------------------------------------------------------
test('every landmark that has versions has at least two more, and each of them does something', () => { for (const [k, l] of Object.entries(VERSIONS)) assert.ok(l!.length >= 2, k); for (const v of VARIANTS) assert.ok(DOES[v.id], v.id); assert.equal(Object.keys(DOES).length, VARIANTS.length); });
test('twelve worlds are nowhere near enough to have seen it all', () => {
  const all = new Set<string>(), had: number[] = [], of = 27 + VARIANTS.length;
  for (let q = 0; q < 60; q++) { const seen = new Set<string>(); for (let i = 1; i <= 12; i++) { const p = profile(1000 + ((q * 7919 + i * 104729) % 90000)); p.pois.forEach((k, j) => { const v = versionOf(p, j, k); seen.add(k + ':' + (v ?? '')); if (v) all.add(v); }); } had.push(seen.size / of); }
  had.sort((a, b) => a - b); assert.ok(had[30]! < 0.72, `${had[30]} of it in a dozen`);
  for (let n = 100; n < 9000 && all.size < VARIANTS.length; n++) { const p = profile(n); p.pois.forEach((k, j) => { const v = versionOf(p, j, k); if (v) all.add(v); }); } assert.deepEqual(VARIANTS.filter((v) => !all.has(v.id)).map((v) => v.id), []);
});
test('what is under the ground depends on what is over it', () => { const seen = new Set<string>(); for (let n = 1000; n < 1600; n++) seen.add(themeOf(profile(n)).id); assert.ok(seen.size >= 7, [...seen].join()); assert.equal(new Set(Object.values(THEMES).map((t) => t.rule)).size, Object.keys(THEMES).length); });
test('what is true of a number is true every time', () => { for (const l of LORES) { const n = [...Array(90000).keys()].filter((q) => q > 999 && isTrue(l, q)).length; assert.ok(n > 5, `${l}: ${n}`); assert.ok(n < 30000, `${l}: ${n}`); } });
test('today’s number is the same whoever asks, and is not yesterday’s', () => { assert.equal(dailyOf('2026-05-01'), dailyOf('2026-05-01')); const l = Array.from({ length: 20 }, (_, i) => dailyOf(`2026-05-${10 + i}`)); assert.equal(new Set(l).size, 20); for (const n of l) assert.ok(ordinary(n) && sealsOf(profile(n)).length); });

// ---- work ------------------------------------------------------------------------------------------------
test('ten sorts of people ask for seven sorts of thing in seventy ways', () => { const l = Object.values(JOB_ASK).flatMap((q) => Object.values(q)); assert.equal(l.length, 70); assert.equal(new Set(l).size, 70); for (const t of TRAITS) assert.equal(JOB_DONE[t].length, 2); for (const [k, need] of [['fetch', '{item}|{many}'], ['hunt', '{item}|{many}|{one}'], ['deliver', '{who}'], ['find', '{where}'], ['clear', '{where}'], ['courier', '{seed}']] as const) for (const t of TRAITS) assert.ok(need.split('|').some((q) => JOB_ASK[k][t].includes(q)), `${k}/${t}`); });
test('nobody asks for “3 glass lens” or “cloth × 4”: amounts are said the way people say them', () => {
  assert.deepEqual([amount('Glass Lens', 2), amount('Glass Lens', 1), amount('Cloth', 3), amount('Copper Wire', 1), amount('Temper Chilli', 2)], ['2 glass lenses', '1 glass lens', '3 lots of cloth', '1 lot of copper wire', '2 temper chillies']);
  assert.deepEqual([spoken('Ember Crystal', 1), spoken('Ember Crystal', 3), spoken('Slime Gel', 4), spoken('Flour', 1), spoken('Dumplings', 1)], ['an ember crystal', 'three ember crystals', 'four lots of slime gel', 'some flour', 'some dumplings']);
  assert.deepEqual(['Snow Wolf', 'Drift Jelly', 'Blue-Flame Fox', 'Cartel Gunman', 'Ice Wisp'].map(plural), ['Snow Wolves', 'Drift Jellies', 'Blue-Flame Foxes', 'Cartel Gunmen', 'Ice Wisps']);
  for (let n = 1000; n < 1060; n++) { start(n); for (const p of G.people) if (p.quest) { const a = offer(p); if (!a || a.q.kind !== 'fetch' && a.q.kind !== 'hunt') continue; assert.ok(!/×|\d/.test(a.ask), a.ask); if (a.q.need > 1) assert.match(a.q.goal, new RegExp(`^(Bring|Hunt) ${a.q.need} `)); } }
});
test('a job says the same thing twice, can be finished, and some of them are not that simple', async () => {
  const twists = new Set<string>(), kinds = new Set<string>(), asks = new Set<string>(); let jobs = 0;
  for (let n = 1000; n < 1090; n++) { start(n); for (const p of G.people) if (p.quest) { const a = offer(p), b = offer(p); assert.deepEqual(a, b); if (!a) continue; jobs++; asks.add(a.ask); kinds.add(a.q.kind); assert.ok(!/[{}]|undefined/.test(a.ask + a.q.goal), a.ask); if (a.q.twist) twists.add(a.q.twist); if (a.q.item) assert.ok(ITEMS[a.q.item]); } }
  assert.ok(jobs > 80 && asks.size > jobs * 0.6, `${asks.size} ways in ${jobs}`); assert.ok(kinds.size >= 6); assert.deepEqual([...twists].sort(), ['half', 'last', 'read', 'refuse', 'reply', 'toll']);
});
test('each twist can be seen through to the end', async () => {
  const say = async (t: string) => { heard.push(t); }, left = new Set(['half', 'last', 'read', 'refuse', 'reply', 'toll']);
  for (let n = 1000; n < 2600 && left.size; n++) { let s = start(n); for (const p of G.people) { if (!p.quest) continue; const o = offer(p); if (!o?.q.twist || !left.has(o.q.twist)) continue; const q = o.q, was = q.reward.rel; accept(q); const a = G.actors.find((x) => x.person?.id === q.who)!, tw = q.twist!;
    if (tw === 'half') { setReady(q); S.deliver(s, q.item!, q.need); assert.equal(await finish(more(q, a, say)), true); assert.equal(q.kind, 'deliver'); assert.equal(q.state, 'active'); assert.equal(S.countAll(s, 'parcel'), 1); await talk(G.actors.find((x) => x.person?.id === q.to)!, 'A parcel from'); assert.equal(q.state, 'ready'); }
    if (tw === 'last') { const { onKill } = await import('../src/game/quests.ts'); for (let i = 0; i < 40 && q.state === 'active'; i++) onKill({ def: ENEMIES[q.enemy!]!, x: 300, y: 300 } as never); assert.equal(q.turned, 1); }
    if (tw === 'refuse') { clicks.splice(0, 9, 'twice'); await finish(refused(q, S.mem(G.d!, q.to!), say)); assert.ok(q.reward.rel > was); assert.equal(q.turned, 1); }
    if (tw === 'toll') { clicks.splice(0, 9, 'Hand the box'); assert.equal(await finish(more(q, a, say)), false); assert.ok(q.reward.rel > was); }
    if (tw === 'read' || tw === 'reply') assert.equal(await finish(more(q, a, say)), false);
    if (q.state === 'active') setReady(q); complete(q, a); assert.equal(q.state, 'done'); left.delete(tw); s = await reload(); assert.ok(s.quests.some((x) => x.id === q.id)); break; } }
  assert.deepEqual([...left], []);
});

// ---- being left alone ------------------------------------------------------------------------------------------------
test('nine worlds, no fighting and no talking, and nobody is after you', () => { const s = start(1100); for (let n = 1101; n < 1110; n++) { G.hooks.end?.length; P.enterWorld(n); s.clock += 300; } assert.equal(s.heat ?? 0, 0); });
test('a save from before any of this opens, and has a yard', async () => { const s = start(1200); for (const k of ['survey', 'beds', 'cards', 'meal'] as const) delete (s as unknown as Record<string, unknown>)[k]; delete s.story.ex; const t = await reload(); assert.equal(S.exStage(t), 0); assert.ok(yard.beds(t).length === 3); yard.enter(); assert.equal(G.map.hall, 'yard'); });
test('nonsense in the new parts of a save is thrown out', () => { const s = start(1200), bad = JSON.parse(S.encode(s)); Object.assign(bad, { survey: { done: 'x', open: [{ id: 4 }, null], log: 'no' }, beds: [7, { id: 'nope', day: 'x' }], cards: [1, 'x'.repeat(90), '1200'], meal: { id: 'gun' } }); bad.weapons = [{ id: Object.keys(WEAPONS)[0], mk: 1, mods: ['nope', 'fd_frost', 'fd_frost', 'fd_ash', 'fd_reef'] }]; const t = S.decode(JSON.stringify(bad))!; assert.ok(t); assert.equal(t.survey?.open.length ?? 0, 0); assert.ok((t.cards ?? []).every((c) => typeof c === 'string' && c.length <= 24)); assert.ok(!t.meal); assert.ok(yard.beds(t).every((b) => !b || ITEMS[b.id])); assert.ok((t.weapons[0]!.mods ?? []).every((m) => m.startsWith('fd_'))); });
void toasts; void menu; void UPGRADES; void GROWN; void fits;

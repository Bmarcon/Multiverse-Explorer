// Everything at once, in no sensible order, by somebody who keeps closing the game half way through. Nothing may break, grow without end, or say half a sentence.
import test from 'node:test';
import assert from 'node:assert/strict';
import { G, P, S, clicks, fullBag, fullShelves, heard, reload, start as open, talkTo, tick, toasts } from './help/play.ts';
import { FOUR } from '../src/content/company.ts';
import { LODGERS } from '../src/content/strays.ts';
import { ask } from '../src/game/aid.ts';
import { annotate, atlas, favour, rename } from '../src/game/atlas.ts';
import { happen } from '../src/game/company.ts';
import { CREW_MAX, crewFull, enlist, sendHome, shelve } from '../src/game/crew.ts';
import { DEED_MAX, did, milestones, now, type DeedKind } from '../src/game/deeds.ts';
import { call, newsOf, worldChanges } from '../src/game/echoes.ts';
import { album, called, display, keeps, showable, shown } from '../src/game/home.ts';
import { useProp } from '../src/game/interact.ts';
import { accept, offer } from '../src/game/quests.ts';
import { objective, plot } from '../src/game/story.ts';
import { aim, follow, tasks } from '../src/game/track.ts';
import { Rng } from '../src/engine/rng.ts';
import { frame } from './help/walk.ts';
import { makeFoe } from '../src/game/foes.ts';
import { fold } from '../src/game/gun.ts';
import * as ideas from '../src/game/ideas.ts';
import { holding, keep, letGo, letOut } from '../src/game/pocket.ts';
import { callIn, cards, setOff, ways } from '../src/game/route.ts';
import { leaveAjar } from '../src/game/wedge.ts';
import { IDEA_LIST } from '../src/world/ideas.ts';
import { findRare, type Rare } from '../src/world/profile.ts';

const TOWNS = [3, 47, 112, 808, 2600, 7, 42, 1000, 1060, 1111, 1003, 1008], BORN = { runa: 3, sable: 47, thessaly: 112, juno: 2600 };
/** The story, a step at a time and in the order it can happen, stopping wherever this player stopped. */
const STEPS: ((s: S.Save, r: Rng) => void)[] = [
  (s, r) => { s.story.pip = 1; s.story.pipHow = r.pick(['bread', 'truth', 'none']); s.story.ilse = 1; }, (s, r) => { s.story.boiler = 1; s.story.argued = 1; s.story.fuel = r.pick(['store', 'own', 'ice']); s.story.bramEmber = r.pick(['paid', 'theft', 'crab']); s.story.wire = 1; }, (s) => { s.story.citadel = s.story.nine = s.story.ixi = 1; },
  (s, r) => { s.story.cinder = s.story.sable = s.story.digit2 = 1; const h = r.pick(['dead', 'fear', 'bluff', 'paid']); s.story.vance = h; if (h === 'dead') { s.story.vanceDead = 1; S.mem(S.delta(s, 47), 'vance').dead = true; } }, (s, r) => { s.story.choirIn = s.story.oom = s.story.thessaly = s.story.digit3 = 1; s.story.choir = r.pick(['third', 'oom', 'thessaly']); },
  (s, r) => { s.story.halden = s.story.tape = s.story.digit4 = 1; if (r.chance(0.7)) { s.story.walkies = s.story.crumb = 1; s.dog = true; } s.act = 3; }, (s) => { s.story.call = s.story.quietSeen = 1; }, (s) => { s.story.quietDone = 1; s.act = 4; }, (s) => { s.story.route = s.story.wyrm = s.story.juno = 1; },
  (s, r) => { s.act = 6; const e = r.pick(['answered', 'walk', 'stay']); s.story.ending = e; s.story.endCrew = s.crew.map((c) => c.story).join(','); if (e === 'answered') s.story.greyHome = 1; if (e === 'stay') s.story.greyDead = 1; },
];
const DEEDS: DeedKind[] = ['task', 'raid', 'raidlost', 'cart', 'rob', 'mend', 'scrap', 'theft', 'fright', 'attack', 'spare', 'amend', 'guardian', 'camp'];
const whole = (t: unknown, what: string) => { assert.equal(typeof t, 'string', what); assert.ok(!/undefined|\bNaN\b|\[object|\bnull\b|[{}]| {2}|\bInfinity\b/.test(t as string), `${what}: ${t}`); };
/** All that must be so, whatever has gone on. */
function sane(at: string): void {
  const s = G.save;
  for (const [n, w] of Object.entries(s.worlds)) { assert.ok((w.deeds?.length ?? 0) <= DEED_MAX, `${at}: deeds of ${n}`); assert.ok((w.noted?.length ?? 0) <= S.NOTED_MAX, `${at}: notes of ${n}`); assert.ok((w.name?.length ?? 0) <= S.NAME_MAX && (w.note?.length ?? 0) <= S.NOTE_MAX, `${at}: words for ${n}`); }
  assert.ok(Object.keys(s.said ?? {}).length <= 300 && (s.show?.length ?? 0) <= 9 && s.journal.length <= 160, `${at}: a list has got out`);
  assert.ok(s.crew.filter((c) => !c.story).length <= CREW_MAX, `${at}: too many in the garage`);
  const bodies = G.actors.filter((a) => a.from && !a.dead && !a.gone).map((a) => `${a.from!.seed}:${a.from!.id}`); assert.equal(new Set(bodies).size, bodies.length, `${at}: somebody is here twice: ${bodies.filter((b, i) => bodies.indexOf(b) !== i)}`);
  for (const a of G.actors) if (a.from && a.team === 'folk' && !a.gone && s.worlds[a.from.seed]?.people[a.from.id]?.dead) assert.ok(a.dead || a.hidden, `${at}: ${a.from.seed}:${a.from.id} is dead and standing there`);
  for (const a of G.actors) { assert.ok(Number.isFinite(a.x + a.y), `${at}: ${a.sprite} is nowhere`); if (a.bubble?.text) whole(a.bubble.text, at); }
  for (const p of G.map.props) if (p.label) whole(p.label, at);
  for (const t of [...heard.splice(0), ...toasts.splice(0), ...s.journal.slice(-6).map((j) => j.text)]) whole(t, at);
  for (const o of [objective(), plot(), aim()]) if (o) whole(o.text, at);
  for (const t of tasks(s)) { whole(t.title, at); whole(t.goal, at); }
  for (const e of atlas(s)) whole(`${e.name}|${e.real}|${e.terrain}|${e.law}`, at);
  if (G.kind === 'garage') { for (const f of album(s)) whole(`${f.name}|${f.job}|${f.line}|${f.where}`, at); for (const k of keeps(s)) whole(`${k.name}|${k.note}`, at); for (const k of s.show ?? []) if (k) assert.ok(shown(s, k), `${at}: ${k} is on show and is nothing`); }
  for (const n of Object.keys(s.worlds).map(Number)) { worldChanges(s, n); newsOf(s, n); whole(called(n), at); }
  for (const id of String(s.story.inbox ?? '').split(',').filter(Boolean)) { const c = call(id); if (c) for (const t of [c.from, ...c.t]) whole(t, at); }
  // What goes to disk comes back the same, and coming back twice changes nothing.
  const one = S.encode(S.decode(S.encode(s))!); assert.equal(S.encode(S.decode(one)!), one, `${at}: the save changes every time it is read`);
}
/** Lets a scene run for a bit, or to the end, answering at random. */
async function scene(f: Promise<unknown>, r: Rng, steps: number, at: string): Promise<boolean> {
  let done = false, bad: unknown; f.then(() => { done = true; }, (e) => { done = true; bad = e; });
  for (let i = 0; i < steps && !done; i++) { await new Promise((k) => setImmediate(k)); for (const w of G.waits.splice(0)) w.ok(); }
  if (bad) throw new Error(`${at}: ${(bad as Error).stack}`); void r; return done;
}
const ODD = (['still', 'backwards', 'flooded', 'endless', 'midnight', 'mirror', 'sleeping'] as Rare[]).flatMap((k, i) => [findRare(new Rng(70 + i), k), findRare(new Rng(90 + i), k, undefined, 10000, 99999)]);
/** The door wedge and everything that came with it, on top of all the rest. */
const LATER = [['ajar', 7], ['odd', 3], ['route', 3], ['hop', 5], ['callin', 0.8], ['catch', 3], ['let', 3], ['idea', 3], ['wander', 7], ['won', 1.5]] as const;
async function soak(go: number, days: number, later = false): Promise<number> {
  const r = new Rng(4000 + go), real = Math.random, was = G.ui.choose; Math.random = () => r.next(); let n = 0, step = 0;
  G.ui.choose = async (o) => { const l = o.map((x, i) => (x.off ? -1 : i)).filter((i) => i >= 0); return l.length ? (r.chance(0.35) ? l[l.length - 1]! : r.pick(l)) : -1; };
  try {
    for (const f of G.hooks.end) f(); let s = open(P.GARAGE); clicks.length = 0; const did_: string[] = [];
    const go_ = (x: string) => { did_.push(x); if (did_.length > 14) did_.shift(); };
    const kitted = () => { s = G.save; s.act = Math.max(2, s.act) as typeof s.act; Object.assign(s.story, { gun: 1, wire: 1, ex: 3, wired: JSON.stringify(TOWNS.slice(0, 6)) }); Object.assign(s.up, { scan1: true, scan2: true, wedge: true, wedge2: r.chance(0.5), trap: true, pocket: true, pocket2: r.chance(0.5) }); if (S.count(s, 'rift') < 8) S.give(s, 'rift', 8); for (const n of TOWNS) S.delta(s, n).visits ||= 1; };
    const roam = (secs: number) => { const a = r.range(0, 6.28); for (let t = 0; t < secs && !G.dead; t += 1 / 30) { const p = G.player, x = p.x + Math.cos(a) * 4, y = p.y + Math.sin(a) * 4; if (!G.map.blocked(x, y, 8)) { p.x = x; p.y = y; } frame(1 / 30); } };
    for (let i = 0; i < days; i++) {
      if (later) kitted(); s = G.save; const at = () => `run ${go}, step ${i}, after ${did_.join(' > ')}`, live = G.actors.filter((a) => a.person && !a.dead && !a.gone && !a.hidden);
      const k = r.weighted([['go', 6], ['story', 2.5], ['time', 2], ['deed', 3], ['talk', 6], ['prop', 5], ['crew', 2.5], ['kill', 0.7], ['stuff', 0.8], ['names', 1.2], ['follow', 1.5], ['ask', 1.5], ['happen', 1.5], ['show', 0.7], ['load', 1.6], ['die', 0.5], ['room', 1.5], ...(later ? LATER : [])] as const);
      if (k === 'go') { const to = r.chance(0.3) ? -1 : r.chance(0.15) && s.story.citadel ? -2 : r.pick(TOWNS); go_(`go ${to}`); G.busy = 0; to === -1 ? P.enterGarage() : to === -2 ? P.enterCitadel() : P.enterWorld(to); }
      else if (k === 'story') { if (step < STEPS.length) { go_(`story ${step}`); STEPS[step++]!(s, r); milestones(s); } }
      else if (k === 'time') { go_('time'); s.clock += Math.round(S.DAY * r.pick([0.1, 0.4, 1, 1, 3, 9, 400])); }
      else if (k === 'deed') { const d = r.pick(DEEDS), w = G.kind === 'world' ? G.seed : r.pick(TOWNS); go_(`${d} in ${w}`); did(s, w, d, r.chance(0.7) ? `p${r.int(0, 6)}` : undefined, now(s) - r.pick([0, 0, 1, 3, 6])); }
      else if (k === 'talk' && live.length) { const a = r.pick(live); go_(`talk ${a.from?.seed}:${a.person!.id}`); const over = await scene(talkTo(a), r, r.chance(0.6) ? 300 : r.int(1, 12), at()); if (!over) { go_('walk out'); if (r.chance(0.5)) { await reload(); } else { G.waits.length = 0; G.busy = 0; r.chance(0.5) ? P.enterGarage() : P.enterWorld(r.pick(TOWNS)); } } }
      else if (k === 'prop') { const l = G.map.props.filter((p) => p.label && !p.gone); if (l.length) { const p = r.pick(l); go_(`use ${p.label}`); const over = await scene(useProp(p), r, r.chance(0.7) ? 300 : r.int(1, 6), at()); if (!over) { go_('walk off'); G.waits.length = 0; await reload(); } } }
      else if (k === 'crew') { const c = r.pick([...s.crew, undefined]); if (c && r.chance(0.35)) { go_(`send ${c.id} home`); r.chance(0.6) ? sendHome(s, c) : shelve(s, c); } else if (c) { go_(`walk with ${c.id}`); s.active = `${c.seed}:${c.id}`; } else { const who = r.pick([...FOUR]), seed = r.chance(0.5) ? BORN[who] : r.pick(TOWNS), l = P.roster(seed), p = r.chance(0.5) ? l.find((q) => q.id === who) : l.find((q) => !q.story); if (p && !S.mem(S.delta(s, seed), p.id).dead && (p.story || !crewFull(s))) { go_(`meet ${seed}:${p.id}`); enlist(s, { seed, id: p.id }, p); } } G.busy = 0; if (G.kind === 'garage') P.enterGarage(); else if (G.kind === 'world') P.enterWorld(G.seed); else P.enterCitadel(); }
      else if (k === 'kill') { const seed = r.pick(TOWNS), p = r.pick(P.roster(seed)); if (p && !p.story) { go_(`${seed}:${p.id} dies`); S.mem(S.delta(s, seed), p.id).dead = true; did(s, seed, 'kill', p.id); const c = s.crew.find((q) => q.seed === seed && q.id === p.id); if (c) s.crew.splice(s.crew.indexOf(c), 1); G.busy = 0; P.enterWorld(r.pick(TOWNS)); } }
      else if (k === 'stuff') { go_('no room'); fullBag(s); if (r.chance(0.5)) fullShelves(s); }
      else if (k === 'names') { const w = r.pick([...TOWNS, 99999, 123]); go_(`name ${w}`); r.chance(0.5) ? rename(s, w, r.pick(['', 'Home', '   ', 'x'.repeat(90), '{p} is <b>here</b>'.replace(/[{}]/g, '')])) : annotate(s, w, r.pick(['', 'back later', 'y'.repeat(900)])); if (r.chance(0.5)) favour(s, w); }
      else if (k === 'follow') { const a = r.pick(live.filter((q) => q.person!.quest && (G.kind === 'world'))); const o = a && offer(a.person!); if (o) { go_('take a job'); accept(o.q); } const t = r.pick(tasks(s)); if (t) { go_(`follow ${t.id}`); follow(t.id); } }
      else if (k === 'ask') { go_('ask'); for (let j = 0; j < 3; j++) { ask(); tick(0.05); } }
      else if (k === 'happen') { const x = r.pick(['theft', 'spare', 'kill', 'scrap', 'lit', 'raid', 'guardian', 'rob', 'camp', 'double', 'ghost', 'star'] as const); go_(`see ${x}`); happen(x); }
      else if (k === 'show') { const id = r.pick(showable(s)); if (id) { go_(`show ${id}`); display(s, id); } }
      else if (k === 'load') { go_('load'); await reload(); }
      else if (k === 'die') { if (G.kind === 'world') { go_('die'); G.busy = 0; await scene(P.die(), r, 60, at()); G.dead = false; G.waits.length = 0; } }
      else if (k === 'room') { if (G.kind === 'world' && G.map.buildings.length) { go_('indoors'); G.busy = 0; P.enterRoom(r.pick(G.map.buildings)); } else if (G.kind === 'interior') { go_('outdoors'); P.leaveRoom(); } }
      else if (k === 'ajar') { if (G.kind === 'world') { const n = r.pick([...TOWNS, ...ODD]); S.delta(s, n).visits ||= 1; go_(`ajar ${n}`); G.busy = 0; leaveAjar(n); roam(1.5); } }
      else if (k === 'odd') { const n = r.pick(ODD); go_(`odd ${n}`); G.busy = 0; P.enterWorld(n); roam(1); }
      else if (k === 'route') { if (!s.route) { go_('set off'); G.busy = 0; P.enterGarage(); await scene(setOff(r.pick(cards(s))), r, 80, at()); } }
      else if (k === 'hop') { const w = s.route && r.pick(ways(s)); if (w) { go_(`hop ${w.n}`); s.route!.ch = Math.max(2, s.route!.ch); G.busy = 0; await scene(P.travel(w.n), r, r.chance(0.8) ? 200 : 3, at()); G.waits.length = 0; roam(1); } }
      else if (k === 'callin') { if (s.route) { go_('call it in'); G.busy = 0; await scene(callIn(), r, 200, at()); assert.equal(G.kind, 'garage', at()); assert.equal(s.route, undefined, at()); } }
      else if (k === 'catch') { if (G.kind === 'world') { const id = r.pick(Object.keys(LODGERS)); go_(`catch ${id}`); const a = makeFoe(id, G.player.x + 30, G.player.y, { tag: 'stray', danger: 4 }); a.stray = r.pick(TOWNS); if (!G.actors.includes(a)) G.actors.push(a); fold(a); if (a.away > 0) keep(a); } }
      else if (k === 'let') { const n = holding(s).length; if (n && G.kind === 'world') { const j = r.int(0, n - 1); if (r.chance(0.5)) { go_('let out'); letOut(j); roam(1.5); } else { go_('let go'); G.busy = 0; await scene(letGo(j), r, 200, at()); G.waits.length = 0; } } }
      else if (k === 'idea') { const n = r.pick(TOWNS), q = r.pick(IDEA_LIST); go_(`tell ${n} ${q}`); if (!ideas.cant(n, q, s)) ideas.tell(n, q, undefined, s); ideas.start(s); if (s.rumour) ideas.hear(r.pick(TOWNS), s); }
      else if (k === 'wander') { go_('wander'); if (G.kind === 'world') roam(r.range(0.5, 4)); }
      else if (k === 'won') { if (G.kind === 'world' && G.prof?.rare) { go_('got through it'); G.d!.flags.won = 1; } }
      if (G.busy && !G.talking) G.busy = 0;
      try { for (let t = 0; t < 20; t++) { G.time += 0.1; tick(0.1); } } catch (e) { throw new Error(`${at()}: ${(e as Error).stack}`); }
      for (let j = 0; j < 3; j++) await new Promise((q) => setImmediate(q)); sane(at()); n++;
    }
  } finally { Math.random = real; G.ui.choose = was; }
  return n;
}
const RUNS = Number(process.env.SOAK ?? 6);
test('nor with doors left ajar, half way through a route, with something in your pocket', async () => { let n = 0; for (let i = 0; i < RUNS; i++) n += await soak(500 + i + Number(process.env.FROM ?? 0), 60, true); assert.equal(n, RUNS * 60); });
test('nothing breaks, whatever order it is done in', async () => { let n = 0; for (let i = 0; i < RUNS; i++) n += await soak(i + Number(process.env.FROM ?? 0), 60); assert.equal(n, RUNS * 60); });

// What comes through a door left ajar, and what you do with it: keep it, let it loose on somebody, or let it go somewhere and live with what happens.
import test from 'node:test';
import assert from 'node:assert/strict';
import { G, P, S, clicks, finish, heard, menu, reload, start, tick, toasts } from './help/play.ts';
import { input } from '../src/engine/input.ts';
import { ENEMIES } from '../src/content/enemies.ts';
import { ITEMS } from '../src/content/items.ts';
import { LODGERS } from '../src/content/strays.ts';
import { UPGRADES } from '../src/content/weapons.ts';
import { blast, hurt, updatePlayer, updateShots } from '../src/game/combat.ts';
import { DEED_MAX, beast, did } from '../src/game/deeds.ts';
import { call, newsOf, worldChanges } from '../src/game/echoes.ts';
import { makeFoe, updateFoes, updateGroups } from '../src/game/foes.ts';
import { fold } from '../src/game/gun.ts';
import { findTarget } from '../src/game/interact.ts';
import { bolted, complaint, guarded, keptOff, lamplit, living, regrow, victim } from '../src/game/lodgers.ts';
import { CROWD, SPELL, company, handle, health, holding, keep, letGo, letOut, locals, odds, shore, unsettled, wander } from '../src/game/pocket.ts';
import { tasks } from '../src/game/track.ts';
import { OPENS, leaveAjar } from '../src/game/wedge.ts';
import { BIOMES, BIOME_INFO } from '../src/world/profile.ts';
import type { Actor } from '../src/game/actor.ts';

const EIGHT = Object.keys(LODGERS);
start(42);
const some = (from: number, f: (p: ReturnType<typeof G.profile>) => boolean): number => { for (let n = from; ; n++) { const p = G.profile(n); if (!p.rare && !p.secret && !p.authored && n !== G.save.zero && f(p)) return n; } };
const WILD = some(1000, (p) => p.biome === 'verdant' && !p.second && !p.law && p.danger >= 7), QUIET = 2468;
/** A town with somebody in it, and water, that none of the eight already live in. */
const TOWN = some(3000, (p) => p.state === 'village' && !p.second && !p.law && p.biome === 'autumn' && p.danger >= 3), EMPTY = some(3000, (p) => p.state === 'lonely' && !p.second && !p.law && p.biome !== 'ash');
const days = (n: number) => { G.save.clock += n * S.DAY; };
const hour = (h: number) => { G.save.clock += ((h - G.hour + 24) % 24) / 24 * S.DAY; };
function ready(seed = TOWN): S.Save { const s = start(seed); s.up.wedge = s.up.trap = s.up.pocket = true; S.delta(s, WILD).visits = 1; S.delta(s, QUIET).visits = 1; S.give(s, 'rift', 20); G.map.groups.length = 0; G.actors = [G.player]; return s; }
const run = (secs: number, f?: () => void) => { input.poll(); for (let t = 0; t < secs; t += 1 / 60) { updatePlayer(1 / 60, () => false); updateFoes(1 / 60); updateShots(1 / 60); tick(1 / 60); f?.(); } };
/** One of them, folded, right in front of you. */
function caught(id: string): Actor { const a = makeFoe(id, G.player.x + 40, G.player.y, { tag: 'stray', danger: 5 }); a.stray = WILD; fold(a); assert.ok(a.away > 0, `${id} wouldn’t fold`); return a; }
const have = (id: string): S.Kept => { const q = keep(caught(id)); assert.ok(q, `couldn’t keep the ${id}`); return q; };
/** Puts one here, that many days ago, and comes in fresh. */
function lodge(id: string, ago: number, seed = TOWN): S.Save { const s = start(seed); s.up.trap = s.up.pocket = true; did(s, seed, 'loose', id); P.enterGarage(); days(ago); P.enterWorld(seed); hour(12); P.enterGarage(); P.enterWorld(seed); tick(0.1); return s; }
const lodger = () => G.actors.find((a) => a.tag === 'lodger');
/** Walks up to it and uses the prompt, the way you would. */
const see = async (...picks: string[]) => {
  const a = lodger()!; assert.ok(a); clicks.splice(0, 9, ...picks); G.player.x = a.x; G.player.y = a.y + 6; G.combatT = 0; findTarget(); assert.ok(G.target?.label, 'nothing to use'); const n = G.busy;
  G.target!.run!(); for (let i = 0; i < 60 && (clicks.length || G.busy > n || i < 6); i++) { await new Promise((r) => setImmediate(r)); for (const w of G.waits.splice(0)) w.ok(); } assert.equal(clicks.length, 0, `never asked about ${clicks.join()}: ${menu.join(' / ')}`);
};

test('worse places send more through, and nowhere quiet sends anything', () => {
  assert.equal(odds(G.profile(QUIET)), 0); assert.equal(company(QUIET), ''); let last = 0; for (let d = 1; d <= 10; d++) { const k = odds({ ...G.profile(WILD), danger: d }); assert.ok(k >= last && k <= 0.72 && k > 0.2); last = k; } assert.ok(last > 0.6);
  for (const b of BIOMES) for (const [id] of locals(b)) assert.ok(BIOME_INFO[b].wild.includes(id)); assert.match(company(WILD), /^[A-Z].*: .* or .*\.$/); assert.ok(company(WILD).length < 130);
});
test('something comes out while it’s open, it’s from there, and it looks round first', () => {
  const keepR = Math.random; let out = 0, tries = 0, plan = false;
  try {
    for (let k = 0; k < 24; k++) { ready(); assert.ok(leaveAjar(WILD)); tries++; let when = 0, t = 0; while (G.ajar.length && t < 60) { tick(0.05); t += 0.05; const a = G.actors.find((q) => q.stray !== undefined); if (a && !when) { when = t; out++; assert.ok(t > OPENS); assert.equal(a.stray, WILD); assert.ok(BIOME_INFO.verdant.wild.includes(a.def!.id)); assert.equal(a.level, G.profile(WILD).danger); assert.equal(a.act, 'stun'); } } assert.ok(G.actors.filter((q) => q.stray !== undefined).length <= 1, 'one door, one of them'); plan ||= !!G.save.story.plan_pocket; }
  } finally { Math.random = keepR; }
  assert.ok(out > 5 && out < 24, `${out} of ${tries}`); assert.ok(plan);
  ready(); leaveAjar(WILD); tick(3); for (let i = 0; i < 9; i++) wander(G.ajar[0]!); assert.ok(CROWD === 2);
});
test('only what’s come through can be kept, only folded, and there’s one pocket', () => {
  const s = ready(); const a = makeFoe('wolf', G.player.x + 40, G.player.y); fold(a); assert.ok(a.away > 0); assert.equal(keep(a), undefined, 'this one lives here');
  const b = makeFoe('wolf', G.player.x + 40, G.player.y); b.stray = WILD; assert.equal(keep(b), undefined, 'not till it’s folded'); delete s.up.pocket; fold(b); assert.equal(keep(b), undefined); s.up.pocket = true; assert.ok(keep(b)); assert.ok(b.gone); assert.equal(holding().length, 1);
  // A second one means the first has to get out.
  have('beeknight'); assert.deepEqual(holding().map((q) => q.id), ['beeknight']); const w = G.actors.find((q) => q.kept?.id === 'wolf' && !q.gone)!; assert.ok(w && w.wild > 0); assert.equal(s.pocket!.length, 2); assert.ok(toasts.some((t) => /Snow Wolf had to come out/.test(t)));
  s.up.pocket2 = true; fold(w); assert.ok(keep(w)); assert.deepEqual(holding().map((q) => q.id).sort(), ['beeknight', 'wolf']); assert.equal(s.pocket!.length, 2);
  for (const id of ['rexbot', 'raider']) { const e = Object.values(ENEMIES).find((q) => (id === 'raider' ? q.human : q.boss && !q.human))!; const c = makeFoe(e.id, G.player.x + 40, G.player.y); c.stray = WILD; fold(c); assert.equal(keep(c), undefined, e.id); }
});
test('it’s in the save, in one piece, and if it was out when you stopped it’s back in', async () => {
  let s = ready(); const q = have('wolf'); q.won = 3; q.hp = 0.4; const was = { ...q }; s = await reload(); assert.deepEqual(s.pocket, [was]); G.map.groups.length = 0; assert.ok(letOut(0)); assert.equal(holding().length, 0); s = await reload(); assert.equal(holding().length, 1); assert.equal(s.pocket![0]!.id, 'wolf'); assert.ok(!G.actors.some((a) => a.kept));
  s.pocket = [{ id: 'nobody' }, 7, { id: 'raider', from: 'x' }, { id: 'wolf', hp: 88, lvl: -4, day: 'x' }, { id: 'golem' }, { id: 'slime' }] as never; const t = S.decode(S.encode(s))!; assert.ok(t.pocket!.length <= S.POCKETS); for (const k of t.pocket!) { assert.ok(ENEMIES[k.id]); assert.ok(k.hp > 0 && k.hp <= 1 && k.lvl >= 1); } s.pocket = 'x' as never; assert.equal(S.decode(S.encode(s))!.pocket, undefined); assert.equal('pocket' in S.newSave(0, 'a', 'hero', 1), false);
  ready(); const r = have('golem'); r.hp = 0.1; const a = health(r); days(1); assert.ok(health(r) > a + 0.3); days(5); assert.equal(health(r), 1);
});
test('let out, it goes for whatever’s nearest, it wins some, and it never bites itself', () => {
  for (const id of EIGHT) {
    const s = ready(); s.pocket = [{ id, from: WILD, lvl: 6, hp: 1, day: S.day(s) }]; const p = G.player; p.fx = 1; p.fy = 0; const a = letOut(0)!; assert.ok(a, id); assert.ok(a.x !== p.x); assert.ok(a.wild > 0); const foes = [0, 1, 2].map((i) => { const f = makeFoe('raider', a.x + 70, a.y - 40 + i * 40, { danger: 5 }); f.aggro = true; return f; }), full = foes.reduce((n, f) => n + f.maxHp, 0), own = a.hp;
    p.x = a.x - 420; p.y = a.y; p.maxHp = p.hp = 9999; run(14, () => { if (!a.dead) p.x = a.x - 420; else p.hp = 9999; }); const left = foes.reduce((n, f) => n + (f.dead || f.gone ? 0 : f.hp), 0); assert.ok(left < full * 0.9, `${id} barely touched them: ${Math.round(left)} of ${full}`); assert.equal(p.hp, 9999, `${id} went past them for you`);
    for (const f of foes) f.gone = true; if (!a.dead) { a.hp = own; blast(a.x, a.y, 60, 20, { team: 'foe', from: a }); assert.equal(a.hp, own, `${id} hit itself`); }
  }
});
test('stand too close and it’s you', () => {
  const s = ready(); s.pocket = [{ id: 'wolf', from: WILD, lvl: 6, hp: 1, day: S.day(s) }]; const p = G.player, a = letOut(0)!; p.maxHp = p.hp = 9999; p.x = a.x + 40; p.y = a.y; run(8); assert.ok(p.hp < 9999);
  // Three hundred away with nothing else about, it can’t be bothered.
  const b = ((s.pocket = [{ id: 'wolf', from: WILD, lvl: 6, hp: 1, day: S.day(s) }]), a.gone = true, letOut(0)!); p.hp = 9999; run(4, () => { p.x = b.x + 300; p.y = b.y; }); assert.equal(p.hp, 9999);
});
test('it has enough after a while, it can be fetched back, and it can be lost', () => {
  const s = ready(); s.pocket = [{ id: 'golem', from: WILD, lvl: 5, hp: 1, day: S.day(s) }]; const a = letOut(0)!, p = G.player; p.maxHp = p.hp = 9999; run(SPELL + 1.2, () => { p.x = a.x + 200; p.y = a.y; }); assert.equal(a.wild, 0); assert.ok(toasts.some((t) => /had enough/.test(t))); fold(a); assert.ok(keep(a)); assert.equal(holding().length, 1); assert.ok(holding()[0]!.hp <= 1);
  const b = letOut(0)!; b.hp = 1; hurt(b, 50, { from: p }); assert.ok(b.dead); assert.equal(s.pocket, undefined); assert.ok(toasts.some((t) => /lost the Moss Golem/.test(t)));
  s.pocket = [{ id: 'golem', from: WILD, lvl: 5, hp: 1, day: S.day(s) }]; letOut(0); P.enterWorld(EMPTY); assert.equal(s.pocket, undefined); assert.ok(toasts.some((t) => /left the Moss Golem behind/.test(t)));
  s.pocket = [{ id: 'golem', from: WILD, lvl: 5, hp: 1, day: S.day(s) }]; letOut(0); P.enterGarage(); tick(0.1); assert.equal(s.pocket, undefined);
  s.pocket = [{ id: 'golem', from: WILD, lvl: 5, hp: 1, day: S.day(s) }]; assert.equal(letOut(0), undefined, 'not indoors'); assert.equal(holding().length, 1);
});
test('letting one go is asked about, takes one of eight, and never where it’d hurt', async () => {
  const s = ready(); s.pocket = [{ id: 'wolf', from: WILD, lvl: 5, hp: 1, day: S.day(s), won: 2 }]; clicks.push('for good'); await finish(handle(0)); assert.equal(s.pocket, undefined); assert.equal(heard[heard.length - 1], LODGERS.wolf!.off); assert.equal(living()!.id, 'wolf'); assert.equal(living()!.lvl, 1); assert.match(s.journal[0]!.text + s.journal[s.journal.length - 1]!.text, /Snow Wolf go/);
  s.pocket = [{ id: 'golem', from: WILD, lvl: 5, hp: 1, day: S.day(s) }]; assert.match(unsettled('golem')!, /wolf wouldn’t have it/i); assert.equal(await letGo(0), false); assert.equal(holding().length, 1);
  assert.ok(unsettled('thornback')); assert.ok(unsettled(Object.keys(ENEMIES).find((k) => !LODGERS[k] && !ENEMIES[k]!.boss)!));
  for (const n of [1, 3, 42, 66, s.zero, some(1000, () => true)]) { P.enterWorld(n); if (G.prof!.authored || n === s.zero || G.prof!.rare) assert.ok(unsettled('golem'), `${n} would take one`); }
  let odd = 1000; while (!G.profile(odd).rare) odd++; P.enterWorld(odd); assert.ok(unsettled('golem')); P.enterGarage(); assert.ok(unsettled('golem')); P.enterWorld(some(1000, (p) => p.biome === 'frost' && !p.second)); assert.ok(unsettled('wolf'), 'it’s full of them');
});
test('each of the eight settles in, does its one thing, gets to be a nuisance, and can be put right', async () => {
  for (const id of EIGHT) {
    const L = LODGERS[id]!; let seed = TOWN; if (BIOME_INFO[G.profile(TOWN).biome].wild.includes(id)) seed = some(3000, (p) => p.state === 'village' && !p.second && !p.law && !BIOME_INFO[p.biome].wild.includes(id)); if (id === 'angler') { for (;; seed++) { const p = G.profile(seed); if (p.state !== 'village' || p.rare || p.secret || p.authored || p.second || p.biome === 'drowned') continue; start(seed); if (shore(G.map.centre.x, G.map.centre.y)) break; } }
    lodge(id, 0, seed); assert.ok(lodger(), `${id} isn’t there`); assert.equal(living()!.lvl, 1); assert.equal(complaint(), undefined); await see('Leave it'); assert.ok(!guarded() && !lamplit() && regrow('herb') === 3);
    const s = lodge(id, 2, seed); assert.equal(living()!.lvl, 2); assert.equal(s.story['let:' + id], 2); assert.equal(complaint(), undefined); assert.ok(s.story.plan_pocket2);
    const t = lodge(id, 6, seed), who = victim(seed)!; assert.ok(who); assert.equal(living()!.lvl, 3); const c = complaint()!; assert.ok(c && c.text.includes(who.name) && !/[{}]/.test(c.text + c.goal)); assert.equal(c.taken, false); c.take(); assert.ok(complaint()!.taken); const job = tasks(t).find((q) => q.id === `beast:${seed}`)!; assert.ok(job && !job.ready); assert.equal(job.title, L.job.title);
    const cash = t.credits, rel = S.mem(G.d!, who.id).rel; S.give(t, L.job.item, L.job.n); assert.ok(tasks(t).find((q) => q.id === `beast:${seed}`)!.ready); await see('Give it'); assert.ok(heard.some((h) => h.length > 60 && !/[{}]/.test(h))); assert.equal(S.count(t, L.job.item), 0); assert.equal(living()!.lvl, 2); assert.ok(living()!.calm); assert.equal(complaint(), undefined); assert.ok(!tasks(t).some((q) => q.id === `beast:${seed}`)); assert.equal(t.credits, cash, 'nobody pays you for your own mess'); assert.ok(S.mem(G.d!, who.id).rel > rel);
    P.enterGarage(); days(9); P.enterWorld(seed); assert.equal(living()!.lvl, 2, 'and it stays put right'); assert.ok(lodger()); for (const p of G.people) assert.ok(!S.mem(G.d!, p.id).dead, 'nobody’s hurt');
    // And you can have it back.
    await see('Fold it up'); assert.equal(living(), undefined); assert.equal(holding()[0]!.id, id); P.enterGarage(); P.enterWorld(seed); assert.equal(lodger(), undefined); assert.equal(unsettled(id), undefined, unsettled(id));
  }
});
test('what each one’s for', () => {
  const noted = some(3000, (p) => p.state === 'village' && !p.second && !p.law && p.biome === 'crystal'), props = (l: RegExp) => G.map.props.filter((p) => !p.gone && l.test(p.label ?? '')).length;
  lodge('beeknight', 3, noted); assert.ok(guarded()); for (const g of G.map.groups) if (g.tag === 'camp' && ENEMIES[g.enemy]!.human) assert.equal(G.d!.cleared[g.i], -1); assert.ok(G.actors.some((a) => a.sprite === 'farmerm' && a.tag === 'echo'));
  lodge('golem', 3, noted); assert.equal(regrow('herb'), 1); assert.equal(regrow('scrap'), 3); assert.ok(props(/healing herb/) >= 4);
  lodge('slagbeetle', 3, noted); assert.ok(props(/Dug up/) >= 3); assert.ok(props(/A hole/) >= 2);
  lodge('kitsune', 3, noted); assert.equal(props(/A present/), 1); lodge('adbot', 3, noted); assert.ok(G.map.props.some((p) => /^lm_stall/.test(p.sprite)));
  lodge('wolf', 3, noted); hour(23); const b = G.map.buildings[G.people.find((p) => G.map.buildings[p.home])!.home]!; assert.match(bolted(b)!, /wolf/); hour(12); assert.equal(bolted(b), undefined);
  const near = G.map.groups.filter((g) => !g.tag && !g.elite && Math.hypot(g.x - G.map.centre.x, g.y - G.map.centre.y) < 680); for (const g of near) assert.ok(keptOff(g)); const g = near.find((q) => !ENEMIES[q.enemy]!.boss); if (g) { G.save.quests.push({ state: 'active', enemy: g.enemy } as never); assert.ok(!keptOff(g), 'somebody wants that one'); G.save.quests.pop(); G.player.x = g.x; G.player.y = g.y; G.spawned.clear(); updateGroups(); assert.ok(!G.spawned.has(g.i)); }
  start(noted); assert.ok(!G.map.groups.some(keptOff)); assert.equal(regrow('herb'), 3); assert.equal(guarded(), false);
});
test('the slime gives you twice what you left it, the day after', async () => {
  const s = lodge('slime', 3); S.give(s, 'copper', 9); await see('Leave something', 'Copper'); assert.equal(S.count(s, 'copper'), 4); clicks.length = 0; await see('Leave it be'); assert.ok(menu.some((m) => /Take back/.test(m))); days(1); await see('Take back 10'); assert.equal(S.count(s, 'copper'), 14); assert.equal(G.d!.flags.split, undefined);
});
test('nobody to mind, nobody minds', () => { for (const id of EIGHT) if (!BIOME_INFO[G.profile(EMPTY).biome].wild.includes(id) && id !== 'angler') { lodge(id, 9, EMPTY); assert.equal(living()!.lvl, 2, id); assert.equal(complaint(), undefined); assert.ok(lodger()); } });
test('what you’ve let go is never forgotten, however much happens there', () => {
  const s = start(TOWN); did(s, TOWN, 'loose', 'golem'); for (let i = 0; i < 80; i++) { days(1); did(s, TOWN, i % 2 ? 'theft' : 'task', 'p' + i); } const l = G.save.worlds[TOWN]!.deeds!; assert.ok(l.length <= DEED_MAX); assert.equal(beast(s.worlds[TOWN], S.day(s) + 1, true)!.id, 'golem'); did(s, TOWN, 'took', 'golem'); assert.equal(living(TOWN), undefined); did(s, TOWN, 'loose', 'slime'); assert.equal(living(TOWN)!.id, 'slime'); assert.equal(l.filter((q) => q.k === 'loose' || q.k === 'took').length, 1);
});
test('people ring about it, and it isn’t the one who’s being bothered', () => { const s = start(TOWN); s.up.trap = true; did(s, TOWN, 'loose', 'beeknight'); P.enterGarage(); assert.equal(newsOf(s, TOWN).length, 0); days(2.1); const c = worldChanges(s, TOWN).find((q) => q.k === 'beast')!; assert.deepEqual([c.x, c.lvl], ['beeknight', 2]); const f = P.roster(TOWN).find((p) => p.id !== victim(TOWN)!.id)!; S.mem(s.worlds[TOWN]!, f.id).rel = 60; const r = call(`w|${TOWN}|${f.id}|beast|2|beeknight`)!; assert.equal(r.t[0], LODGERS.beeknight!.call[0]); assert.ok(call(`w|${TOWN}|${f.id}|beast|3|beeknight`)!.t[0]!.includes(victim(TOWN)!.name)); assert.ok(newsOf(s, TOWN).some((q) => q.c.k === 'beast')); });
test('one you picked up on the way is part of what you might lose', () => {
  const s = ready(); s.pocket = [{ id: 'golem', from: 5, lvl: 2, hp: 1, day: 0 }]; s.up.pocket2 = true; s.route = { a: TOWN, b: TOWN + 1, on: [TOWN], ch: 1 } as never; const q = have('wolf'); assert.equal(q.way, 1); assert.equal(s.pocket![0]!.way, undefined); delete s.route; tick(0.1); assert.equal(q.way, undefined, 'and once you’re there it’s yours');
});
test('it all says what it should, and there’s something for each', () => {
  assert.equal(EIGHT.length, 8); for (const [id, L] of Object.entries(LODGERS)) {
    assert.ok(ENEMIES[id] && !ENEMIES[id]!.boss && !ENEMIES[id]!.human && BIOMES.some((b) => BIOME_INFO[b].wild.includes(id)), `${id} doesn’t live anywhere`); assert.ok(ITEMS[L.job.item], L.job.item); assert.equal(L.look.length, 4); assert.equal(L.note.length, 3); assert.equal(L.call.length, 2); assert.equal(L.rumour.length, 2); assert.ok(L.folk.length >= 3 && L.moan.length >= 2);
    for (const t of JSON.stringify(L).match(/\{\w+\}/g) ?? []) assert.ok(['{p}', '{a}', '{A}'].includes(t), t);
  }
  const u = UPGRADES.filter((x) => /^pocket/.test(x.id)); assert.deepEqual(u.map((x) => [x.needs, x.story]), [['trap', 'plan_pocket'], ['pocket', 'plan_pocket2']]); assert.ok(SPELL > 20);
});

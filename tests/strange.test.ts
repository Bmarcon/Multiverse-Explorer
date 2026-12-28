// Still and Backwards: two rules that turn a fight inside out, the people who live with them, and a door that only brings the rule along once you’ve been through it yourself.
import test from 'node:test';
import assert from 'node:assert/strict';
import { G, P, S, finish, heard, reload, start, talk, tick, toasts } from './help/play.ts';
import { settle, use } from './help/walk.ts';
import { input } from '../src/engine/input.ts';
import { Rng } from '../src/engine/rng.ts';
import { hurt, kill, later, playerState, shoot, updatePlayer, updateShots } from '../src/game/combat.ts';
import { makeFoe, updateFoes } from '../src/game/foes.ts';
import { makeCompanion, updateFolk } from '../src/game/folk.ts';
import { DRAG, flow, pace, rate, stuck, waits, world } from '../src/game/pace.ts';
import { ALONE, GROWN, LAST, ROOM, turned } from '../src/game/wane.ts';
import { rule } from '../src/game/rare/rules.ts';
import { DROP, moments, partsFound } from '../src/game/rare/still.ts';
import { SMALL, grown } from '../src/game/rare/backwards.ts';
import { seenThrough } from '../src/game/rare/lib.ts';
import { costOf, keep, leaveAjar, offer, shutAll, OPENS } from '../src/game/wedge.ts';
import { leaks } from '../src/game/ground.ts';
import { mend } from '../src/game/session.ts';
import { earned } from '../src/story/square/museum.ts';
import { RARES, findRare, profile, rareOf, type Rare } from '../src/world/profile.ts';
import { BEYOND, SAYS, strange, wedgeOf } from '../src/world/wedges.ts';
import type { Actor } from '../src/game/actor.ts';

const D = 1 / 30, of = (k: Rare, n = 0) => findRare(new Rng(177 + n), k, (p) => p.danger <= 5);
const dist = (a: { x: number; y: number }, b: { x: number; y: number }) => Math.hypot(a.x - b.x, a.y - b.y);
/** A frame in the order the game does it. */
function step(): void { flow(D); if (!G.busy && !G.dead) updatePlayer(D, () => false); updateFoes(D); updateFolk(D); updateShots(D); for (const w of [...G.waits]) { w.t -= D; if (w.t <= 0) { G.waits.splice(G.waits.indexOf(w), 1); w.ok(); } } tick(D); G.time += D * world(); G.actors = G.actors.filter((a) => !a.gone); }
const run = (secs: number, each?: () => void) => { for (let t = 0; t < secs - 1e-6; t += D) { each?.(); step(); } };
/** Holds a direction. You go nowhere against a wall, so it’s the trying that’s counted from how fast you’re really going. */
const walk = (secs: number, x = 1, y = 0, each?: () => void) => { input.move.x = x; input.move.y = y; run(secs, each); input.move.x = input.move.y = 0; };
const alone = () => { G.map.groups.length = 0; stuck.clear(); for (const a of G.actors) if (a !== G.player) a.gone = true; G.actors = [G.player]; G.shots.length = G.teles.length = G.zones.length = 0; };
/** Somewhere with room to walk about in. */
function open(): void { const m = G.map; for (const q of [...m.props]) m.removeProp(q); m.rebuildSolid(); let best = { x: m.spawn.x, y: m.spawn.y }, most = -1; for (let i = 0; i < 300; i++) { const x = m.pw * (0.15 + 0.7 * ((i * 0.618) % 1)), y = m.ph * (0.15 + 0.7 * (i / 300)); let ok = 0; for (let j = 0; j < 40; j++) { const a = j * 2.4, r = Math.sqrt(j / 40) * 260; if (!m.blocked(x + Math.cos(a) * r, y + Math.sin(a) * r, 12)) ok++; } if (ok > most) { most = ok; best = { x, y }; } } Object.assign(G.player, best); G.player.vx = G.player.vy = 0; }
const foe = (id = 'wolf', dx = 120, dy = 0, o = {}): Actor => { const f = makeFoe(id, G.player.x + dx, G.player.y + dy, { danger: 3, tag: 't', ...o }); f.aggro = true; return f; };
/** Stood in one of these with nobody in it, once the world’s had its moment to arrive. */
function put(k: Rare): S.Save { const s = start(of(k)); alone(); open(); run(2.6); G.player.hp = G.player.maxHp = 400; G.player.hurtT = 0; return s; }

test('neither of them touches a number that was already something, and they’re about half as common as the others', () => {
  const n: Record<string, number> = {}; for (let i = 1000; i < 61000; i++) { const r = rareOf(i); if (r) n[r] = (n[r] ?? 0) + 1; }
  for (const k of ['still', 'backwards'] as const) { assert.ok(n[k]! > 60000 / 2100 && n[k]! < 60000 / 800, `${k} ${n[k]}`); assert.ok(n[k]! < n.sleeping!); for (let i = 0; i < 5; i++) { const p = profile(of(k, i)); assert.ok(p.people >= 4 && p.state !== 'lonely' && !p.authored); } }
  // Some that were there before there was anything else. They’re written down because they mustn’t ever move.
  const old: [number, Rare | undefined][] = []; for (let i = 1000, k = 0; k < 40; i++) { const r = rareOf(i); if (r && !['still', 'backwards', 'flooded', 'endless'].includes(r)) { old.push([i, r]); k++; } } assert.equal(new Set(old.map((q) => q[1])).size, 3);
});

// ---- still ---------------------------------------------------------------------------------------------------------------------------
test('Still: nothing goes unless you do, and that’s everything', () => {
  put('still'); assert.ok(rule.still && waits(G.player)); assert.equal(rate(), 0); const p = G.player, f = foe('wolf', 200), at = { x: f.x, y: f.y }, g = G.time;
  shoot({ x: p.x + 90, y: p.y - 60, ang: Math.PI, speed: 60, life: 5, dmg: 5, team: 'foe', sprite: 7, from: f }); const s = G.shots[0]!, sx = s.x; G.teles.push({ shape: 'circle', x: p.x + 300, y: p.y, r: 20, ang: 0, w: 0, t: 0, dur: 1, foe: true, own: f }); let rang = 0; later(0.4, () => { rang++; });
  p.st.burn = 2; f.st.poison = 3; const hp = p.hp, fhp = f.hp;
  run(4); assert.ok(dist(f, at) < 0.5, 'it hasn’t moved'); assert.equal(s.x, sx); assert.equal(G.teles[0]!.t, 0, 'and its warning isn’t filling up behind your back'); assert.equal(rang, 0); assert.equal(p.hp, hp, 'you’re not burning while you think'); assert.equal(f.hp, fhp); assert.equal(G.time, g);
  walk(1.3, -1); assert.ok(dist(f, at) > 8, 'it goes when you do'); assert.ok(s.x < sx - 10 || !G.shots.includes(s)); assert.ok(!G.teles.length || G.teles[0]!.t > 0.2); assert.equal(rang, 1); assert.ok(p.hp < hp && f.hp < fhp, 'and now you’re both on fire'); assert.ok(G.time > g);
  const then = { x: f.x, y: f.y }; run(0.5); const slid = dist(f, then); run(3); assert.ok(dist(f, then) - slid < 0.5 && slid < 16, `it stops soon after: ${slid}`);
});
test('Still: attacking is moving, holding the field up is moving, and a guardian only slows down', () => {
  put('still'); const p = G.player, f = foe('wolf', 230), x0 = { x: f.x, y: f.y };
  p.start('light', 0.4); run(0.4); assert.ok(dist(f, x0) > 5, 'a swing takes time'); run(1.5); const x1 = { x: f.x, y: f.y };
  G.save.up.shield = true; playerState.shield = true; input.hold('shield', true); input.poll(); run(0.5); input.hold('shield', false); input.poll(); playerState.shield = false; assert.ok(dist(f, x1) > 5, 'that’s how you let one come to you');
  alone(); p.hp = 100; p.st = {}; const was = p.hp; run(6); assert.equal(p.hp, was, 'and you don’t mend by standing about');
  const b = foe('rimeback', 260), y0 = { x: b.x, y: b.y }; assert.equal(pace(b), DRAG); run(3); const slow = dist(b, y0); assert.ok(slow > 6, `it’s still coming: ${slow}`); Object.assign(b, y0); b.act = 'idle'; walk(3, 0, 0.01, () => { playerState.shield = true; }); playerState.shield = false; assert.ok(dist(b, y0) > slow * 1.6, 'faster, when you give it the chance');
});
test('Still: talking to somebody doesn’t need the world’s help', async () => {
  const n = of('still'), s = start(n); run(3); assert.ok(moments().clock.x > 0); const w = G.person('st_winnie')!; assert.ok(w); await talk(w, 'What did you do'); assert.ok(heard.some((t) => t.includes('opened up the clock'))); assert.equal(G.busy, 0); assert.ok(s.journal.some((j) => JSON.stringify(j).includes('Winnie')));
  await talk(G.person('st_nettie')!); assert.ok(heard.some((t) => t.includes('Mum, I'))); assert.ok(stuck.has(G.person('st_nettie')!), 'she’s waiting for four o’clock');
});
/** Gets all three, the way anybody would. */
async function gather(): Promise<void> {
  const p = G.player; G.map.groups.length = 0; p.maxHp = p.hp = 9999; run(2);
  // The table. They’ve all fired, and it’s all still in the air.
  const m = moments(); assert.equal(m.guns.length, 4); const guns = [...m.guns], hung = G.shots.filter((q) => q.own && guns.includes(q.own)); assert.equal(hung.length, 12); const x = hung.map((q) => q.x); walk(0.3); assert.deepEqual(hung.map((q) => q.x), x, 'nothing starts without you');
  Object.assign(p, G.map.nearestFree(m.table!.x + 60, m.table!.y + 60, 9)); run(0.2); assert.ok(guns.every((g) => !stuck.has(g) && g.aggro)); await use('A card table'); assert.equal(partsFound(), 1); for (const g of guns) g.gone = true; G.shots.length = 0; run(0.2);
  // The piano, and whoever’s under it.
  p.hp = 9999; const f = moments().fall!; Object.assign(p, G.map.nearestFree(f.x + 200, f.y, 9)); run(0.4); const t0 = f.t; run(2); assert.ok(f.t - t0 < 0.02, 'it’ll wait'); Object.assign(p, { x: f.kid!.x + 12, y: f.kid!.y }); run(0.1); assert.ok(f.out, 'a nudge will do it'); await settle(); Object.assign(p, G.map.nearestFree(f.x - 120, f.y + 40, 9)); run(DROP + 1, () => { playerState.shield = true; }); playerState.shield = false; assert.equal(moments().fall, null); assert.equal(p.hp, 9999, 'and it missed you');
  await use('Most of a piano'); assert.equal(partsFound(), 2);
  // The three of them, all in the air at once.
  const l = moments().leap!; assert.ok(l.all.every((w) => w.hover > 10 && stuck.has(w))); Object.assign(p, G.map.nearestFree(l.at.x + 150, l.at.y, 9)); run(0.1); assert.ok(l.on); await settle(); for (const w of l.all) kill(w, p); run(0.2); await use('A clock key'); assert.equal(partsFound(), 3);
}
test('Still: three bits of a clock, and it goes right, and she’d only forgotten her scarf', async () => {
  const n = of('still'), s = start(n); await talk(G.person('st_winnie')!); await gather(); assert.ok(!seenThrough(s, 'still')); assert.equal(offer(n).more, true);
  await reload(); assert.equal(partsFound(), 3, 'they’re still in your pocket'); assert.equal(moments().leap, null); assert.equal(moments().guns.length, 0); heard.length = 0; G.map.groups.length = 0;
  await talk(G.person('st_winnie')!, 'Not just yet'); assert.ok(!G.d!.flags.won); await talk(G.person('st_winnie')!, 'Put the clock right'); assert.ok(heard.some((t) => t.includes('forgot my scarf'))); assert.equal(G.busy, 0);
  assert.ok(G.d!.flags.won && G.d!.flags.ran); run(0.2); assert.ok(!rule.still, 'everything goes, now'); assert.equal(offer(n).more, false); assert.ok(seenThrough(G.save, 'still')); assert.ok(earned(G.save, 'p.still')); await settle(); assert.equal(G.person('st_nettie'), undefined);
  G.save.clock += S.DAY * 2; P.enterWorld(n); assert.equal(G.person('st_nettie'), undefined); await talk(G.person('st_winnie')!, 'all right'); assert.ok(heard.some((t) => t.includes('two cups')));
});
test('Still: or it’s left where it is, and you go for a walk, and you can change your mind', async () => {
  const n = of('still', 2), s = start(n); await talk(G.person('st_winnie')!); for (const i of [0, 1, 2]) G.d!.flags['part:' + i] = 1; await talk(G.person('st_winnie')!, 'Leave it'); assert.ok(G.d!.flags.won && G.d!.flags.tea && !G.d!.flags.ran); run(0.2); assert.ok(rule.still, 'it’s still four minutes to four'); const got = s.credits;
  await talk(G.person('st_winnie')!, 'Walk round'); assert.equal(s.credits, got, 'you’re only thanked once'); await reload(); assert.ok(G.person('st_nettie')); await talk(G.person('st_winnie')!, 'Put the clock right'); assert.ok(G.d!.flags.ran);
  // There’s only one Winnie. Anywhere else it’s a note, and you.
  const m = of('still', 5); assert.notEqual(m, n); P.enterWorld(m); assert.equal(G.person('st_winnie'), undefined); await use('A clock, open'); assert.ok(heard.some((t) => t.includes('where they landed'))); for (const i of [0, 1, 2]) G.d!.flags['part:' + i] = 1; await use('A clock, open', 'Put the clock right'); assert.ok(G.d!.flags.won);
});
test('Still: late for the piano costs an ice cream, and nothing else', async () => {
  start(of('still', 1)); G.map.groups.length = 0; const f = moments().fall!, k = f.kid!, p = G.player; p.maxHp = p.hp = 9999; Object.assign(p, G.map.nearestFree(f.x + 180, f.y + 20, 9)); run(DROP + 0.4, () => { playerState.shield = true; }); playerState.shield = false; assert.equal(moments().fall, null); assert.ok(!k.dead && !k.gone); assert.ok(dist(k, f) > 40); await talk(k); assert.ok(heard.some((t) => t === 'It was raspberry.')); await use('Most of a piano'); assert.equal(partsFound(), 1);
});

// ---- backwards ----------------------------------------------------------------------------------------------------------------------------
test('Backwards: a blow, and then get away from it', () => {
  put('backwards'); const p = G.player, f = foe('boar', 30), kills = G.save.kills; assert.ok(rule.back && turned(f)); f.cd = 99; const all = f.hp, hold = () => { f.vx = f.vy = 0; f.cd = 99; f.act = 'idle'; };
  hurt(f, 9999, { from: p }); assert.ok(f.hp > all * 0.5 && f.hp < all, 'the first one lands, and doesn’t finish it'); const a = f.hp; hurt(f, 20, { from: p }); assert.ok(f.hp > a, 'the second one mends it');
  hurt(f, 9999, { from: p }); assert.ok(f.hp <= all); f.hp = all * 0.6; const b = f.hp; f.st.burn = 3; run(1, hold); assert.equal(f.hp, b, 'burning does nothing, and nor does standing over it');
  const at = { x: f.x, y: f.y }; Object.assign(p, { x: f.x - ROOM - 90, y: f.y }); run(ALONE + 1.2, () => { Object.assign(f, at); hold(); }); assert.ok(f.hp < b * 0.95, `it fades: ${f.hp} of ${b}`); const c = f.hp; hurt(f, 5, { from: p }); assert.ok(f.hp > c); assert.equal(f.left, 0, 'and that’s you starting again');
  run(9, () => { Object.assign(f, at); hold(); }); assert.ok(f.dead || f.gone, 'it goes by itself'); assert.equal(G.save.kills, kills + 1, 'and it’s yours');
});
test('Backwards: a guardian won’t go by itself, people sit down, and it’s never you or yours', () => {
  put('backwards'); const p = G.player, b = foe('rimeback', 60), at = { x: b.x, y: b.y }; b.hp = b.maxHp * 0.2; Object.assign(p, { x: b.x - 330, y: b.y }); run(12, () => { Object.assign(b, at); b.vx = b.vy = 0; b.cd = 99; b.act = 'idle'; p.hp = p.maxHp; }); assert.ok(!b.dead && b.hp <= b.maxHp * LAST + 1, `${b.hp / b.maxHp}`); hurt(b, 1, { from: p }); assert.ok(b.dead, 'the last blow’s got to be yours');
  alone(); p.hp = 200; hurt(p, 20); assert.ok(p.hp < 200, 'you’re the right way round'); p.hurtT = 0;
  const ally = makeCompanion({ seed: 1, id: 'p0', name: 'Bo', sprite: 'scholar', portrait: 'scholar', danger: 3, species: 'human', traits: [], job: 'guard', mood: 50, pitch: 1 }, p.x + 20, p.y); G.actors.push(ally); const h = ally.hp; hurt(ally, 10); assert.ok(ally.hp < h); assert.ok(!turned(ally));
  const f = foe('boar', 60); f.hp = f.maxHp * 0.5; const k = f.hp; f.cd = 99; let hits = 0; run(2.5, () => { if (f.hp > k + 0.5) hits++; f.cd = 99; f.act = 'idle'; }); assert.equal(hits, 0, 'your friends have worked it out, and leave it be');
});
test('Backwards: he’s nearly got it, and then he sits down, and it’s the size of a dog', async () => {
  for (const [how, k] of [['Midge', 'home'], ['You got it', 'free']] as const) {
    const n = of('backwards', k === 'home' ? 0 : 3), s = start(n); G.map.groups.length = 0; assert.ok(leaksNone()); const e = () => G.person('bk_emrys')!, sis = () => G.person('bk_elspeth')!; assert.ok(e() && sis());
    await talk(e()); assert.ok(heard.some((t) => t === 'Nine years.')); await talk(e(), 'What if you stopped'); assert.ok(!G.d!.flags.sat); await use('Something enormous'); assert.equal(grown(), null, 'you can’t get a word in');
    await talk(sis(), 'hitting'); assert.ok(G.d!.flags.lead); assert.ok(toasts.includes('A dog’s lead')); await talk(e(), 'Show him the lead'); assert.ok(G.d!.flags.sat); const f = grown()!; assert.ok(f && f.tag === GROWN); const big = f.scale;
    // Hitting it’s what he did.
    f.hp = f.maxHp * 0.6; run(0.1, () => { f.act = 'idle'; f.cd = 9; }); const was = f.hp; hurt(f, 50, { from: G.player }); assert.ok(f.hp > was); G.player.maxHp = G.player.hp = 99999;
    if (k === 'home') { await reload(); assert.ok(grown(), 'it’s up and about when you come back'); G.map.groups.length = 0; G.player.maxHp = G.player.hp = 99999; }
    const q = grown()!, away = G.map.nearestFree(q.x + 260, q.y, 9), at = { x: q.x, y: q.y }; q.hp = q.maxHp * 0.3; for (let i = 0; i < 700 && grown(); i++) { Object.assign(G.player, away); Object.assign(q, at); q.act = 'idle'; q.cd = 9; step(); } assert.equal(grown(), null); assert.ok(q.hp <= q.maxHp * SMALL + 1); assert.ok(q.scale < big * 0.5, 'it’s shrunk');
    const { clicks } = await import('./help/play.ts'); clicks.push(how); await settle(); assert.ok(G.d!.flags[k], JSON.stringify(G.d!.flags)); assert.ok(G.d!.flags.won); assert.equal(G.busy, 0); assert.ok(seenThrough(s === G.save ? s : G.save, 'backwards')); run(0.3); assert.ok(rule.back, 'it’s still the wrong way round here');
    G.save.clock += S.DAY; P.enterWorld(n); assert.ok(e()); assert.equal(G.actors.some((a) => a.sprite === 'collie'), k === 'home'); await talk(k === 'home' ? e() : sis(), k === 'home' ? 'Midge' : 'bowl'); assert.equal(G.busy, 0);
  }
});
const leaksNone = () => leaks(G.player.x, G.player.y) === undefined;
test('Backwards: they say goodbye when you get there', async () => {
  start(of('backwards')); run(0.1); const a = G.actors.find((q) => q.person && !q.person.story && q.team === 'folk' && !q.hidden && !q.ally)!; assert.ok(a); await talk(a); assert.match(heard[0]!, /[Gg]oodbye|Off you go|Thank you for what|Cheerio|glad you came/);
});

// ---- the doors ---------------------------------------------------------------------------------------------------------------------------------
const FIELD = (() => { start(42); for (let n = 2000; ; n++) { const p = G.profile(n); if (!p.rare && !p.secret && !p.authored && p.biome === 'meadow' && !p.second && p.weather === 'clear' && !p.law && p.landform === 'plain') return n; } })();
function ajar(k: Rare, won = true): S.Save { const n = of(k), s = start(FIELD); alone(); open(); s.up.wedge = true; S.delta(s, n).visits = 1; if (won) s.worlds[n]!.flags.won = 1; S.give(s, 'rift', 12); G.player.fx = 0; G.player.fy = -1; assert.ok(leaveAjar(n)); run(OPENS + 0.1); G.player.maxHp = G.player.hp = 9999; return s; }
test('the door only brings the ordinary thing till you’ve been all the way through', () => {
  for (const k of ['still', 'backwards'] as const) {
    const n = of(k), s = start(FIELD); s.up.wedge = true; S.give(s, 'rift', 9); assert.equal(offer(n).off, 'Go there first'); S.delta(s, n).visits = 1; const plain = offer(n); assert.deepEqual(plain.w, wedgeOf(G.profile(n))); assert.ok(plain.more); s.worlds[n]!.flags.won = 1; const q = offer(n); assert.ok(!q.more); assert.deepEqual(q.w!.does, [BEYOND[k]]); assert.equal(q.w!.name, SAYS[BEYOND[k]!].name); assert.equal(costOf(q.w!), costOf(strange(G.profile(n), BEYOND[k]!)));
    const other = of(k, 7); S.delta(s, other).visits = 1; if (other !== n) assert.ok(offer(other).more, 'each number’s earned by itself'); keep(n, true); assert.deepEqual(S.decode(S.encode(s))!.ready, [n]);
  }
});
test('a ring that’s open on Still holds everybody in it, and lets go of whoever leaves', () => {
  ajar('still'); const w = G.ajar[0]!, p = G.player; Object.assign(p, G.map.nearestFree(w.x, w.y + 30, 9)); run(1.2); const f = makeFoe('wolf', w.x, w.y - 40, { danger: 3 }), o = makeFoe('wolf', w.x + w.r + 150, w.y, { danger: 3 }); f.aggro = o.aggro = true; const a = { x: f.x, y: f.y }, b = { x: o.x, y: o.y }, g = G.time; run(0.8);
  assert.ok(dist(f, a) < 1, 'the one inside waits'); assert.ok(dist(o, b) > 10, 'the one outside doesn’t'); assert.ok(G.time > g, 'and the rest of the world’s none the wiser'); run(6); shutAll(); run(0.5); assert.equal(pace(f), 1);
});
test('a ring that’s open on Backwards turns whoever’s in it round, guardians slowest of all', () => {
  ajar('backwards'); const w = G.ajar[0]!, p = G.player, f = makeFoe('boar', w.x, w.y, { danger: 3 }), b = makeFoe('rimeback', w.x + 30, w.y, { danger: 3 }); f.hp = f.maxHp * 0.6; b.hp = b.maxHp * 0.5; Object.assign(p, G.map.nearestFree(w.x, w.y + w.r + 120, 9)); const h = [f.hp / f.maxHp, b.hp / b.maxHp], hold = [f, b].map((q) => ({ x: q.x, y: q.y }));
  run(2.4, () => [f, b].forEach((q, i) => { Object.assign(q, hold[i]); q.act = 'idle'; q.cd = 9; })); const lost = [h[0]! - f.hp / f.maxHp, h[1]! - b.hp / b.maxHp]; assert.ok(lost[0]! > 0.12 && lost[1]! > 0.008 && lost[1]! < 0.05, String(lost)); Object.assign(f, { x: w.x + w.r + 160, y: w.y }); assert.ok(!turned(f), 'out of the ring it’s the right way round');
});
test('somebody’s old game keeps what it knew, once for each lot that turned up', () => {
  const a = of('still'), b = of('backwards'), c = of('midnight'), s = start(42); S.delta(s, a).visits = 3; s.dialled.push(b); s.plain = []; s.story.kinds = 3; G.forget(); mend(s); G.forget(); assert.deepEqual([...s.plain].sort(), [a, b].sort()); assert.equal(s.story.kinds, RARES.length); assert.equal(G.profile(a).rare, undefined); assert.equal(G.profile(c).rare, 'midnight'); assert.equal(offer(a).more, false);
  const d = of('still', 8); S.delta(s, d).visits = 1; mend(s); assert.ok(!s.plain!.includes(d), 'asked once'); assert.equal(start(42, 0, 5).story.kinds, RARES.length);
});

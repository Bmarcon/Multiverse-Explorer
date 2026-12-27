// The numbers where the needle will not settle. None of them may trap anybody, and none may turn up where somebody has already been.
import test from 'node:test';
import assert from 'node:assert/strict';
import { G, P, S, STORY, heard, reload, stand, start, talk, toasts } from './help/play.ts';
import { frame, frames, settle, use } from './help/walk.ts';
import { input } from '../src/engine/input.ts';
import { Rng } from '../src/engine/rng.ts';
import { hurt, playerState } from '../src/game/combat.ts';
import { makeFoe } from '../src/game/foes.ts';
import { mend } from '../src/game/session.ts';
import { RARE_LIST, hearsay } from '../src/game/rare/index.ts';
import { COUNT, lampAt, lampsLit, ninth } from '../src/game/rare/midnight.ts';
import { reflection } from '../src/game/rare/mirror.ts';
import { hunted, noisy } from '../src/game/rare/sleeping.ts';
import { shore } from '../src/game/rare/flooded.ts';
import { rule } from '../src/game/rare/rules.ts';
import { canReach } from '../src/story/mysteries/lib.ts';
import { WEAPONS } from '../src/content/weapons.ts';
import { FlowField } from '../src/world/map.ts';
import { AUTHORED_SEEDS, findRare, findSeed, isListed, profile, rareOf, type Rare } from '../src/world/profile.ts';

const of = (k: Rare, n = 0, people = 4) => findRare(new Rng(77 + n), k, (p) => p.danger <= 5 && p.people >= people);
const dist = (a: { x: number; y: number }, b: { x: number; y: number }) => Math.hypot(a.x - b.x, a.y - b.y);

test('about one number in a hundred, and never one with a line of its own', () => {
  let n = 0; for (let i = 1000; i < 61000; i++) if (rareOf(i)) { n++; assert.ok(!isListed(i)); } assert.ok(n > 60000 / 140 && n < 60000 / 82, String(n));
  for (const s of AUTHORED_SEEDS) assert.equal(rareOf(s), undefined);
  for (let i = 0; i < 400; i++) assert.equal(rareOf(findSeed(new Rng(i), i % 2 ? { state: 'thriving' } : { maxDanger: 4 })), undefined);
});
test('nowhere you have been, been sent or been told about changes under you', () => {
  const s = start(42), a = of('midnight'), b = of('sleeping'), c = of('mirror'), d = of('midnight', 5); S.delta(s, a).visits = 2; s.marks[b] = 'Go and look'; s.dialled.push(c); delete s.plain; G.forget(); mend(s); G.forget();
  assert.deepEqual([...s.plain!].sort(), [a, b, c].sort()); for (const n of [a, b, c]) assert.equal(G.profile(n).rare, undefined); assert.equal(G.profile(d).rare, 'midnight');
  S.delta(s, d).visits = 1; mend(s); assert.ok(!s.plain!.includes(d), 'recorded once, and never again'); const t = S.decode(S.encode(s))!; assert.deepEqual(t.plain, s.plain);
  const fresh = start(42, 0, 99); assert.deepEqual(fresh.plain, []); const { rare, ...under } = G.profile(d); assert.equal(rare, 'midnight'); assert.deepEqual(under, profile(d, fresh.zero), 'the world underneath is the same one');
});
test('each has an arrival, a page and a way to be told about it', () => {
  for (const r of RARE_LIST) for (const k of [0, 1, 2]) {
    const s = start(42, 0, 500 + k), n = of(r.id, k); toasts.length = 0; P.enterWorld(n); assert.ok(s.codex.rare.includes(r.id)); assert.ok(s.journal.some((j) => JSON.stringify(j).includes(r.log))); assert.ok(rule.strange); frame();
    P.startRecall(-1); assert.ok(G.door, 'the way home always works'); P.closeDoor();
  }
  const s = start(42), told: string[] = []; assert.equal(hearsay(s), undefined); for (let i = 0; i < 70; i++) S.delta(s, 5000 + i).visits = 1;
  for (let i = 0; i < RARE_LIST.length; i++) { const h = hearsay(s)!; assert.equal(rareOf(h.seed), h.kind); assert.ok(h.t.includes(String(h.seed))); assert.deepEqual(hearsay(s), h, 'the same number if you ask again'); told.push(h.kind); s.story['heard:' + h.kind] = 1; } assert.equal(new Set(told).size, RARE_LIST.length); assert.equal(hearsay(s), undefined);
});
test('what the story needs can always be walked to', () => {
  for (const r of RARE_LIST) for (let k = 0; k < 14; k++) {
    start(42, 0, 40 + k); const n = of(r.id, 20 + k, 0); P.enterWorld(n); shore().sea?.to(0); const L = G.map.props.filter((p) => p.tag?.startsWith('echo:') && p.label && p.sprite !== 'pr_myst_26');
    for (const q of L) assert.ok(canReach(q.x, q.y, 26), `${r.id} ${n}: ${q.label}`); for (const a of G.actors) if (a.tag === 'myst') assert.ok(canReach(a.x, a.y, 26), `${r.id} ${n}: ${a.person?.name}`);
  }
});

// ---- midnight ------------------------------------------------------------------------------------------------------------
const alone = () => { G.map.groups.length = 0; G.actors = G.actors.filter((a) => a.team !== 'foe'); };
async function light(i: number): Promise<void> { const q = lampAt(i)!; assert.equal(q.label, 'Unlit lamp', `lamp ${i}`); await use('Unlit lamp'); void q; }
async function lightAll(): Promise<void> { while (lampsLit() < 8) { alone(); await use('Unlit lamp'); const n = lampsLit(); frames(COUNT + 0.3, () => { alone(); G.player.hurtT = 0; }); assert.equal(lampsLit(), n + 1); } }
test('Midnight: light the street, find the one that is not on the round, and it stays lit', async () => {
  const n = of('midnight'), s = start(n), posy = () => G.person('posy')!; assert.equal(G.hour, 0); assert.equal(lampsLit(), 1); const hidden = () => G.actors.filter((a) => a.person && a.team === 'folk' && a.hidden).length, was = hidden();
  await talk(posy(), 'sun'); assert.ok(heard.some((t) => t.includes('It’s been twelve')));
  await use('Unlit lamp'); frames(1); G.player.x += 200; frames(0.2); assert.equal(lampsLit(), 1, 'you have to stay with it');
  await use('Unlit lamp'); frames(1); hurt(G.player, 1); frames(0.1); frames(3, alone); assert.equal(lampsLit(), 1, 'and not be hit');
  await use('Unlit lamp'); frames(COUNT + 0.3, alone); assert.equal(lampsLit(), 2); assert.ok(hidden() < was || was === 0, 'somebody comes out');
  await reload(); assert.equal(lampsLit(), 2, 'still lit'); await lightAll(); assert.ok(!G.d!.flags.dawn);
  heard.length = 0; await talk(posy()); assert.ok(heard.some((t) => t.includes('looks at her boots'))); assert.ok(!s.relics.includes('lantern'));
  await use('Another lamp'); await talk(posy(), 'ninth', 'home, though'); assert.ok(G.save.relics.includes('lantern')); assert.ok(G.d!.flags.dawn); assert.equal(G.busy, 0);
  G.save.clock += 24 * 60 * 3; P.enterWorld(n, undefined); assert.equal(ninth()!.sprite, 'pr_myst_4'); assert.ok(G.person('posybro')); await talk(posy(), 'gate'); await talk(G.person('posybro')!, 'sun');
  const m = of('midnight', 3); P.enterWorld(m); assert.equal(G.person('posy'), undefined, 'there is only one of her'); await lightAll(); assert.ok(G.d!.flags.dawn);
});
const open = () => { G.map.groups.length = 0; for (const q of [...G.map.props]) if (dist(q, G.player) < 300 && q.sprite !== 'pr_myst_11') G.map.removeProp(q); G.map.rebuildSolid(); for (const a of G.actors) if (a.team === 'foe' && a.tag !== 'reflection') a.gone = true; };
test('Midnight: nothing crosses a light until you put yours down', () => {
  start(of('midnight')); alone(); const p = G.player, at = G.map.nearestFree(G.map.centre.x + 60, G.map.centre.y, 9); stand(at); open(); frames(1.5, () => { for (const a of [...G.actors]) if (a.tag === 'dark') a.gone = true; });
  const f = makeFoe('shadeling', p.x + 150, p.y); f.aggro = true; f.cd = 0; p.hp = p.maxHp; let near = 999; frames(7, () => { near = Math.min(near, dist(f, p)); }); assert.equal(p.hp, p.maxHp, 'it cannot reach you'); assert.ok(near > 55, String(near)); assert.ok(dist(f, p) < 260, 'but it has not gone away');
  near = 999; playerState.stow = false; frames(7, () => { if (p.act === 'idle') p.start('light', 0.4); near = Math.min(near, dist(f, p)); }); assert.ok(near < 52, String(near));
});

// ---- mirror ------------------------------------------------------------------------------------------------------------------
const press = (b: 'light' | 'heavy' | 'swap', on: boolean) => input.hold(b, on);
async function mirrorOf(n: number): Promise<ReturnType<typeof reflection>> { const s = start(n); S.addWeapon(s, 'wrench', 1); s.hand = 0; const q = G.map.props.find((x) => x.label === 'Standing mirror')!; stand({ x: q.x + 60, y: q.y + 40 }); open(); G.look = null; frame(); const m = reflection(); assert.ok(m, 'nobody came out'); G.look = null; return m; }
test('Mirror: it never does anything first, and only what you did, where you did it', async () => {
  const m = (await mirrorOf(of('mirror')))!, p = G.player; p.hp = p.maxHp; frames(6); assert.equal(p.hp, p.maxHp, 'it only stands there');
  const hp = m.a.hp; hurt(m.a, 50, { from: p }); assert.equal(m.a.hp, hp, 'and nothing gets through');
  press('light', true); input.poll(); frame(); press('light', false); input.poll(); frames(1.6); assert.ok(p.hp < p.maxHp, 'stay put and you are hit by your own swing');
  p.hp = p.maxHp; frames(1.2); press('light', true); input.poll(); frame(); press('light', false); input.poll(); frames(0.3); const at = { x: p.x, y: p.y }; const q = G.map.nearestFree(p.x + 90, p.y, 8); stand(q); let opened = false; frames(1.2, () => { if (!m.a.guard) opened = true; }); assert.ok(opened, 'move, and it is wide open'); assert.equal(p.hp, p.maxHp); void at;
});
test('Mirror: beat it that way, and it stops at its knees', async () => {
  const m = (await mirrorOf(of('mirror', 1)))!, s = G.save, kills = s.kills; m.fought = true; for (let i = 0; i < 40 && reflection(); i++) { m.a.guard = false; hurt(m.a, 60, { from: G.player }); frame(); } await settle();
  assert.equal(G.d!.flags.mirror, 2); assert.ok(s.weapons.some((w) => w.id === 'argument')); assert.equal(s.kills, kills); assert.ok(s.codex.origins.includes('argument')); await reload(); frames(2); assert.equal(reflection(), null, 'and does not come out again'); await use('Standing mirror');
});
test('Mirror: put yours away and it puts its own away', async () => {
  const n = of('mirror', 2); await mirrorOf(n); const s = G.save; press('swap', true); for (let i = 0; i < 25; i++) { input.poll(); frame(); } press('swap', false); input.poll(); assert.ok(playerState.stow); frames(4); await settle();
  assert.equal(G.d!.flags.mirror, 1); assert.ok(s.weapons.some((w) => w.id === 'argument')); P.enterWorld(3); P.enterWorld(n); assert.ok(G.actors.some((a) => a.sprite === s.look && a !== G.player && a.team === 'folk'), 'it has stayed'); P.enterWorld(of('mirror', 9)); assert.equal(s.weapons.filter((w) => w.id === 'argument').length, 1);
});

// ---- sleeping -----------------------------------------------------------------------------------------------------------------
const bang = (k: string, n = 1) => { for (let i = 0; i < n; i++) rule.noise!(k, 1); };
test('Sleeping: walking is silent, a racket is not, and you can lose it', async () => {
  start(of('sleeping')); alone(); const p = G.player; frames(1); bang('step', 40); assert.equal(noisy(), 0); playerState.sprint = true; bang('step', 5); playerState.sprint = false; assert.ok(noisy() > 10); frames(4); assert.equal(noisy(), 0);
  bang('boom', 4); assert.ok(hunted()); const from = { x: p.x, y: p.y }; p.hp = p.maxHp; const q = G.map.nearestFree(p.x + 260, p.y, 8); stand(q); frames(17); assert.equal(p.hp, p.maxHp, 'it goes where the noise was'); assert.equal(hunted(), null); void from;
  bang('boom', 4); frames(9); assert.ok(p.hp < p.maxHp, 'stay where you were and it finds you'); assert.ok(p.hp > 0);
  bang('boom', 5); const b = G.map.buildings[0]!; P.enterRoom(b); frames(1); assert.equal(hunted(), null, 'it will not come in after you'); assert.ok(G.actors.every((a) => !a.person || a.team !== 'folk' || a.hidden || a.ally)); P.leaveRoom(); frames(1); assert.equal(hunted(), null);
});
const know = async () => { await talk(G.person('hobb')!, 'Why'); await use('Something asleep'); await reload(); };
test('Sleeping: ring the bell', async () => {
  const n = of('sleeping', 1); start(n); alone(); await use('Town bell, tied up'); await know(); await talk(G.person('hobb')!, 'Ring the bell'); assert.ok(G.d!.flags.woke); assert.ok(G.save.relics.includes('coward')); assert.equal(G.busy, 0); assert.equal(rule.big, null);
  assert.ok(G.actors.some((a) => a.person && !a.hidden && a.team === 'folk' && a.tag !== 'myst')); frames(1); assert.equal(rule.strange, false); P.enterWorld(n); assert.ok(!G.map.props.some((q) => q.label === 'Somebody asleep')); await talk(G.person('hobb')!, 'back', 'shield');
});
test('Sleeping: or sit up instead, and it goes when it is ready', async () => {
  const n = of('sleeping', 2); start(n); alone(); await know(); await talk(G.person('hobb')!, 'minute'); assert.ok(!G.d!.flags.sat); await talk(G.person('hobb')!, 'sit up'); assert.ok(G.save.relics.includes('coward')); P.enterWorld(n); assert.ok(G.map.props.some((q) => q.label === 'Somebody asleep')); await talk(G.person('hobb')!);
  G.save.clock += 24 * 60 * 5; P.enterWorld(n); assert.ok(G.d!.flags.woke); assert.ok(!G.map.props.some((q) => q.label === 'Something asleep')); const m = of('sleeping', 6); P.enterWorld(m); alone(); assert.equal(G.person('hobb'), undefined); await use('Something asleep'); await use('Town bell, tied up', 'Untie'); assert.ok(G.d!.flags.woke);
});

// ---- what they leave you with ---------------------------------------------------------------------------------------------------------
test('nobody can build another, and the bench can still improve yours', () => {
  const s = start(P.GARAGE); s.up.bench1 = s.up.bench2 = s.up.bench3 = true; for (const id of Object.keys(WEAPONS[`argument`]!.cost)) S.give(s, id, 20); assert.ok(S.craftWeapon(s, 'argument')); assert.ok(!s.weapons.some((w) => w.id === 'argument')); assert.ok(S.CASE >= Object.keys(WEAPONS).length, 'there is a place for everything');
});
test('the Coward’s Shield is poor when you are well and good when you are not', () => {
  const s = start(42); G.map.groups.length = 0; const cost = (hp: number) => { G.player.hp = G.player.maxHp * hp; s.energy = 100; playerState.shield = true; playerState.shieldT = 3; G.player.hurtT = 0; G.actors.length = 1; hurt(G.player, 10); playerState.shield = false; return 100 - s.energy; }; const plain = cost(1); s.worn = ['coward']; assert.ok(cost(1) > plain); assert.ok(cost(0.1) < plain * 0.5);
});
test('the Argument goes one way and then the other', () => {
  const s = start(42); G.map.groups.length = 0; S.addWeapon(s, 'argument', 3); s.hand = s.hands.indexOf('argument'); const seen = new Set<string>(); let most = 0; for (let i = 0; i < 9; i++) { s.energy = 100; G.shots = []; playerState.fireT = 0; G.player.act = 'idle'; input.hold('light', true); input.poll(); frame(0.001); for (const q of G.shots) seen.add(q.tint!); most = Math.max(most, G.shots.length); } input.hold('light', false); input.poll(); assert.equal(seen.size, 2); assert.equal(most, 2);
});
void STORY; void FlowField; void light;

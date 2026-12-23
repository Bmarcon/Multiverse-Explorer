// Five things with a history: how you come by them, what they do, and where they are kept.
import test from 'node:test';
import assert from 'node:assert/strict';
import { G, P, S, heard, reload, start, talk } from './help/play.ts';
import { frame, frames, settle, use } from './help/walk.ts';
import { input } from '../src/engine/input.ts';
import { ORIGINS } from '../src/content/legends.ts';
import { RELIC } from '../src/content/relics.ts';
import { WEAPONS, WEAPON_LIST } from '../src/content/weapons.ts';
import { makeFoe } from '../src/game/foes.ts';
import { display, showable, shown } from '../src/game/home.ts';
import { grantLegend } from '../src/game/legends.ts';
import { giveRelic } from '../src/game/relics.ts';
import { forgeSeed } from '../src/story/sword.ts';

test('there are five, each with a page, and each can stand in the cabinet', async () => {
  const s = start(P.GARAGE); assert.equal(ORIGINS.length, 5); assert.equal(WEAPON_LIST.filter((w) => w.legend).length + Object.values(RELIC).filter((r) => 'legend' in r && r.legend).length, 5);
  for (const o of ORIGINS) { if (WEAPONS[o.id]) await grantLegend(o.id); else await giveRelic(o.id); assert.ok(s.codex.origins.includes(o.id), o.id); assert.ok(showable(s).some((k) => shown(s, k)?.name === (WEAPONS[o.id] ?? RELIC[o.id])!.name)); }
  s.show = []; assert.ok(display(s, 'w.yesterday')); await reload(); assert.ok(G.save.show!.includes('w.yesterday')); assert.ok(shown(G.save, 'w.yesterday')); assert.equal(shown(G.save, 'w.wrench'), undefined);
});
const arm = async (id: string) => { const s = start(42); G.map.groups.length = 0; G.map.props.length = 0; G.map.rebuildSolid(); G.actors = [G.player]; await grantLegend(id); s.hand = s.hands.indexOf(id); s.energy = 100; return s; };
const swing = (b: 'heavy' | 'light' | 'special') => { input.hold(b, true); input.poll(); frame(); frame(); input.hold(b, false); input.poll(); };
const dummy = (x = 34) => { const f = makeFoe('slime', G.player.x + x, G.player.y); f.maxHp = f.hp = 5000; f.mode = 'script'; f.aggro = false; return f; };
test('Yesterday’s Hammer: what lands, lands again a second later, and what misses does not', async () => {
  await arm('yesterday'); G.player.face(G.player.x + 10, G.player.y); const f = dummy(), at = f.x; swing('heavy'); frames(0.6); const one = f.hp; assert.ok(one < 5000); frames(0.3); assert.equal(f.hp, one); f.x = at; f.kx = 0; frames(0.7, () => { f.x = at; f.kx = 0; }); assert.ok(f.hp < one, 'a second later'); const two = f.hp; frames(1.6); assert.equal(f.hp, two, 'and only once');
  f.x = at + 300; swing('heavy'); frames(2.4); assert.equal(f.hp, two, 'nothing to repeat');
  f.x = at; for (let i = 0; i < 3; i++) { swing('light'); frames(0.6, () => { f.x = at; f.kx = 0; }); } const three = f.hp; G.save.energy = 100; swing('special'); frames(1.4, () => { f.x = at; f.kx = 0; }); assert.ok(three - f.hp > 40, 'all of them again');
});
test('the Unfinished Sword: there and back, with a different pair of hands each time', async () => {
  const s = start(P.CITADEL), magda = () => G.person('magda')!; await talk(magda(), 'under the counter', 'How much'); assert.equal(s.story.sword, 1); assert.ok(s.weapons.some((w) => w.id === 'unfinished')); const dmg = [WEAPONS.unfinished!.dmg], icons = [WEAPONS.unfinished!.icon];
  for (let k = 0; k < 3; k++) {
    const n = forgeSeed(k); assert.ok(G.save.marks[n], 'it tells you where'); P.enterWorld(n); assert.equal(G.prof!.biome, ['frost', 'reef', 'bone'][k]); await use('Cold forge'); assert.equal(G.save.story.sword, k + 1, 'not by yourself');
    if (k === 1) await reload(); const a = G.actors.find((q) => q.person && q.team === 'folk' && !q.hidden && !q.person.story)!; assert.ok(a, 'somebody lives here'); if (!G.d!.flags.forgeAsk) await use('Cold forge'); heard.length = 0; await talk(a, 'hold one end', ...(k % 2 ? ['I’ll hold it'] : ['You hold it'])); frame(); await settle(); await settle(); assert.equal(G.save.story.sword, k + 2, heard.join(' / ')); assert.equal(G.busy, 0);
    dmg.push(WEAPONS.unfinished!.dmg); icons.push(WEAPONS.unfinished!.icon); await use('Cold forge'); assert.equal(G.save.story.sword, k + 2);
  }
  P.enterCitadel(); await talk(G.person('magda')!, 'come home'); frame(); await settle(); await settle(); assert.equal(G.save.story.sword, 5); assert.ok(heard.some((t) => t.includes('Neither of them counts'))); dmg.push(WEAPONS.unfinished!.dmg); icons.push(WEAPONS.unfinished!.icon);
  assert.deepEqual([...dmg].sort((a, b) => a - b), dmg); assert.equal(new Set(icons).size, 5); await talk(G.person('magda')!, 'rough corner'); await reload(); frame(); assert.equal(WEAPONS.unfinished!.icon, icons[4]); start(42); frame(); assert.equal(WEAPONS.unfinished!.icon, icons[0], 'another save has its own');
});
test('the Unfinished Sword: nobody left to ask is not the end of it', async () => {
  const s = start(P.CITADEL); await talk(G.person('magda')!, 'under the counter', 'finish it'); const n = forgeSeed(0); S.delta(s, n); P.enterWorld(n); for (const a of G.actors) if (a.person && a.team === 'folk') { S.mem(G.d!, a.person.id).dead = true; } P.enterWorld(n); assert.ok(!G.actors.some((a) => a.person && a.team === 'folk' && !a.dead)); await use('Cold forge', 'Manage'); frame(); await settle(); await settle(); assert.equal(s.story.sword, 2);
  s.story.sword = 4; S.delta(s, P.CITADEL).people.magda!.dead = true; P.enterCitadel(); assert.equal(G.person('magda'), undefined); await talk(G.person('ott')!, 'sister'); frame(); await settle(); await settle(); assert.equal(s.story.sword, 5);
});
test('the Unfinished Sword: every fold swings, and does more', async () => {
  // The same luck for every fold, so that a lucky blow with the last one is not what is being measured.
  const luck = Math.random; Math.random = () => 0.5; try {
  let last = 0; for (let n = 1; n <= 5; n++) { const s = await arm('unfinished');  s.story.sword = n; const { refold } = await import('../src/story/sword.ts'); refold(); G.player.face(G.player.x + 10, G.player.y); const f = dummy(30), at = f.x, hold = () => { f.x = at; f.kx = 0; f.y = G.player.y; }; swing('heavy'); frames(1.6, hold); const h = 5000 - f.hp; s.energy = 100; G.cds.special = 0; swing('special'); frames(2.4, hold); const all = 5000 - f.hp; assert.ok(h > 0 && all > h, `fold ${n}`); assert.ok(all > last, `fold ${n}: ${all} after ${last}`); last = all; }
  } finally { Math.random = luck; }
});

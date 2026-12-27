// What the action button does, depending on what is in front of you.
import { dist } from '../engine/math.ts';
import { Rng, hash32 } from '../engine/rng.ts';
import { ITEMS } from '../content/items.ts';
import { LONELY_LOGS, MONOLITH, POI_NAME } from '../content/voices.ts';
import { isHoard } from '../world/dungeon.ts';
import type { Poi, Prop } from '../world/map.ts';
import { altName } from '../world/variants.ts';
import type { Actor } from './actor.ts';
import { witness, witnesses, activeCompanion } from './folk.ts';
import { did } from './deeds.ts';
import { deepKey } from './foes.ts';
import { G } from './game.ts';
import { canRecall, enterRoom, leaveRoom, startRecall, story, travel, vaultFace, GARAGE, CITADEL } from './places.ts';
import { gun } from './route.ts';
import { peek, useClue } from './quests.ts';
import { leaveAjar } from './wedge.ts';
import { bolted, regrow } from './lodgers.ts';
import { handle } from './pocket.ts';
import * as S from './state.ts';
import { compass, talkTo } from './talk.ts';
import { pet } from './pets.ts';

/** Story props answer first. Return true when handled. */
export const propHooks: ((p: Prop) => Promise<boolean>)[] = [];
const say = (t: string) => G.ui.say(null, t);
const me = (t: string, emote?: number) => G.ui.say({ name: G.save.name, portrait: G.save.look, pitch: 1.05 }, t, { emote });

type See = (x: number, y: number, reach: number, set: () => void, bias?: number) => void;
/** Things that are not props but can still be used, such as the edge of a lake. */
export const extraTargets: ((see: See) => void)[] = [];
export function findTarget(): void {
  G.target = null;
  if (G.busy || G.dead) return;
  const p = G.player;
  let best = 1e9;
  const see = (x: number, y: number, reach: number, set: () => void, bias = 0) => {
    const d = dist(p.x, p.y, x, y);
    if (d > reach) return;
    const front = ((x - p.x) * p.fx + (y - p.y) * p.fy) / (d || 1), sc = d - front * 14 + bias;
    if (sc < best) { best = sc; set(); }
  };
  for (const a of G.actors) {
    if (a === p || a.gone || a.dead || a.hidden || a.team === 'foe' || a.passive || a.mode === 'flee') continue;
    if (a.pet) { if (!G.inCombat()) see(a.x, a.y, 30, () => (G.target = { actor: a, label: a.tag === 'critter' ? `Pat ${pet()?.name}` : a.sprite === 'biscuit' ? 'Pat Biscuit' : 'Pat Crumb' }), 16); continue; }
    if (a.ally && (p.moving || G.inCombat())) continue;                    // there will be time to talk afterwards
    if (a.person) see(a.x, a.y, 50, () => (G.target = { actor: a, label: a.person!.name }), G.inCombat() ? 60 : a.ally ? 18 : -8);
  }
  for (const q of G.map.props) if (q.label && !q.gone) see(q.x, q.y, 44 + q.bw / 2, () => (G.target = { prop: q, label: q.label! }));
  for (const k of G.pickups) if (k.left && k.t > 0.3) see(k.x, k.y, 44, () => (G.target = { label: `Pick up ${ITEMS[k.id]!.name}`, run: () => { k.n = G.gain(k.id, k.n); if (!k.n) G.sfx('pickup'); } }), 22);
  for (const f of extraTargets) f(see);
  // Nobody goes in for a sit-down while they are holding the door.
  if (G.kind === 'world' && !G.d?.flags.siege && !(G.seed === 3 && G.save.story.siege)) for (const b of G.map.buildings) see(b.doorX, b.doorY, 30, () => (G.target = { building: b, label: G.hour >= 22 || G.hour < 6 ? 'Knock and enter' : 'Enter' }));
}
export function interact(): boolean {
  const t = G.target;
  if (!t) return false;
  if (t.actor) { if (t.actor.pet) void pat(t.actor); else void talkTo(t.actor); return true; }
  if (t.run) { t.run(); return true; }
  if (t.building) { const no = story.shut(t.building) ?? bolted(t.building); if (no) { G.sfx('uiBad'); G.toast(no, 37); } else enterRoom(t.building); return true; }
  void useProp(t.prop!);
  return true;
}
async function pat(a: Actor): Promise<void> {
  a.emote(44, 1.6); G.sfx(a.tag === 'critter' ? 'heal' : 'bark'); a.face(G.player.x, G.player.y);
  G.addFx({ sprite: 'icons_44', x: a.x, y: a.y - 26, vy: -14, dur: 1, scale: 0.6 });
  if (!G.inCombat()) { G.player.hp = Math.min(G.player.maxHp, G.player.hp + 4); if (Math.random() < 0.2 && a.tag !== 'critter') G.toast('Good girl', 63); }
}

export const RARE: Record<string, string[]> = { frost: ['frost', 'herb'], ash: ['ember', 'alloy'], verdant: ['resin', 'venom'], fungal: ['gel', 'ichor'], glass: ['lens', 'venom'], drowned: ['battery', 'chitin'], meadow: ['resin', 'cloth'], crystal: ['rift', 'lens'], city: ['circuit', 'copper'], neon: ['circuit', 'battery'], reef: ['lens', 'gel'], autumn: ['ember', 'resin'], sky: ['rift', 'cloth'], bloom: ['resin', 'herb'], bone: ['bone', 'ichor'] };
export function loot(tag: string, tier: number): S.Slot[] {
  const r = new Rng(hash32(G.seed, hash32(tag.length * 31, tag.charCodeAt(tag.length - 1) + tag.charCodeAt(3) * 7))), b = G.prof?.biome ?? 'meadow', d = G.danger, out: S.Slot[] = [];
  const add = (id: string, n: number) => { const x = out.find((o) => o.id === id); if (x) x.n += n; else out.push({ id, n }); };
  add('credits', Math.round((8 + d * 5) * (tier + 0.6) * r.range(0.7, 1.3)));
  if (tier === 0) { add(r.pick(['cloth', 'screws', 'herb', 'copper', 'scrap']), r.int(1, 3)); if (r.chance(0.35)) add(r.pick(['tea', 'book', 'record', 'toy', 'bread', 'watch', 'scarf', 'whisky']), 1); return out; }
  add('screws', r.int(3, 8));
  add(r.pick(RARE[b]!), r.int(1, 2 + tier));
  add(r.pick(['circuit', 'battery', 'copper', 'lens', 'cloth']), r.int(1, 2 + tier));
  if (r.chance(0.5)) add(r.pick(['medgel', 'stim', 'smoke', 'bang', 'antitoxin', 'cell']), r.int(1, 2));
  if (tier > 1) { add(r.pick(['alloy', 'rift', 'alloy']), r.int(1, 2)); if (r.chance(0.5)) add(r.pick(['tea', 'record', 'toy', 'book', 'whisky', 'scarf', 'watch']), 1); }
  if (tier > 2) { add('rift', r.int(2, 3)); add('alloy', r.int(1, 3)); if (d >= 6) add('null', 1); }
  return out;
}
export const spill = (l: S.Slot[], x: number, y: number) => l.forEach((q) => G.drop(q.id, q.n, x, y + 4));

export async function useProp(p: Prop): Promise<void> {
  if (G.busy || p.gone) return;
  G.busy++;
  try {
    for (const h of propHooks) if (await h(p)) return;
    const d = G.d!, s = G.save, tag = p.tag ?? '', today = S.day(s);
    if (p.kind === 'node') return harvest(p);
    if (p.kind === 'clue') { const t = useClue(p); if (t) await say(t); await peek(p); return; }
    if (tag === 'exit') { G.busy--; leaveRoom(); G.busy++; return; }
    if (tag === 'home') { const i = await G.ui.choose([{ t: 'Return to the garage', tag: 'bye' }, { t: 'Dial another world', tag: 'ask' }, { t: 'Stay here', tag: 'bye' }]); if (i === 0) void travel(GARAGE); if (i === 1) void dial(); return; }
    if (tag === 'board' || tag === 'bounty') { await G.ui.open('board', { bounty: tag === 'bounty' }); return; }
    if (tag === 'satchel') { try { const q = JSON.parse(d.flags.satchel as string) as { items: S.Slot[] }; const left: S.Slot[] = []; for (const i of q.items) { const n = G.gain(i.id, i.n); if (n) left.push({ id: i.id, n }); } if (left.length) d.flags.satchel = JSON.stringify({ x: p.x, y: p.y, items: left }); else { delete d.flags.satchel; G.map.removeProp(p); } } catch { delete d.flags.satchel; G.map.removeProp(p); } return; }
    if (tag.startsWith('search:')) return void (await search(p));
    if (p.kind === 'chest') { d.opened[tag] = 1; p.sprite = p.sprite === 'pr_common_2' || isHoard(p.sprite) ? 'pr_common_3' : 'pr_common_1'; p.label = undefined; G.sfx('open'); spill(loot(tag, p.n ?? 1), p.x, p.y + 8); G.worked(3); return; }
    const poi = G.map.pois.find((q) => q.tag === tag);
    if (/^poi\d+p\d$/.test(tag)) return void (await pylon(p));
    if (poi) await landmark(p, poi.kind, today);
  } finally { G.ui.endTalk(); G.busy--; }
}
function harvest(p: Prop): void {
  const n = p.n ?? 1, id = p.res!;
  G.map.removeProp(p); G.worked(1);
  if (G.kind === 'under') G.d!.opened[deepKey(p.tag!)] = S.day(G.save) + 3; else G.d!.gone[p.id] = S.day(G.save) + regrow(id);
  G.sfx(id === 'herb' ? 'pickup' : 'break', p.x, p.y);
  G.sparks(p.x, p.y - 10, 10, id === 'herb' ? '#8df59a' : p.light?.c ?? '#d8c8a8', 80);
  for (let i = 0; i < n; i++) G.drop(id, id === 'screws' && i === 0 ? n : 1, p.x, p.y);
  if (Math.random() < 0.12 * (G.prof?.richness ?? 1)) G.drop(id === 'herb' ? 'venom' : 'rift', 1, p.x, p.y);
}
/** Going through someone's cupboards is fine if nobody lives there. */
async function search(p: Prop): Promise<void> {
  const d = G.d!, tag = p.tag!, owner = G.people.find((q) => q.home === G.inside?.building.i && !d.people[q.id]?.dead && !d.people[q.id]?.away);
  if (d.opened[tag] && d.opened[tag]! > S.day(G.save)) { await say('Just the outline of what used to be here.'); return; }
  if (owner) {
    const seen = witnesses(p.x, p.y);
    const c = await G.ui.choose([{ t: `Steal from ${owner.name}`, tag: 'fear' }, { t: 'Close it up', tag: 'bye' }]);
    if (c !== 0) return;
    if (seen.length) did(G.save, G.seed, 'theft', owner.id);
    witness.f('theft', owner.id);
    if (seen.length) for (const w of seen) { S.addRel(w.mem!, -14); w.mem!.saw = (w.mem!.saw ?? 0) + 1; w.mem!.silenced = false; w.face(G.player.x, G.player.y); w.say(w.person!.id === owner.id ? 'That’s mine!' : 'I saw you take it.', 2.4, 46); }
    else if (Math.random() < 0.35) { S.addRel(S.mem(d, owner.id), -6); G.toast(`${owner.name} may notice`, 60); }
  } else if (G.prof?.state === 'lonely') { const r = new Rng(hash32(G.seed, tag.charCodeAt(7) * 13 + tag.length)); await say(LONELY_LOGS[(G.inside!.building.i * 3 + r.int(0, 1)) % LONELY_LOGS.length]!); d.flags.logs = ((d.flags.logs as number) ?? 0) + 1; if (d.flags.logs === 3) { G.fame(2); S.log(G.save, `I’ve walked through three little pieces of someone’s day in ${G.prof.name}. They all end halfway through.`); G.toast('Three traces found', 60); } }
  d.opened[tag] = S.day(G.save) + 6;
  G.sfx('open');
  for (const q of loot(tag, 0)) { const left = G.gain(q.id, q.n); if (left) G.drop(q.id, left, G.player.x, G.player.y); }
}
async function pylon(p: Prop): Promise<void> {
  const d = G.d!, base = p.tag!.replace(/p\d$/, '');
  if (d.opened[p.tag!]) { await say('Already lit. It hums against your palm.'); return; }
  d.opened[p.tag!] = 1; p.sprite = 'lm_pylon1'; p.light = { r: 80, c: '#4fe8d0', dy: -50 };
  G.sfx('upgrade'); G.sparks(p.x, p.y - 50, 16, '#4fe8d0', 80, -30);
  const n = [0, 1, 2].filter((i) => d.opened[`${base}p${i}`]).length;
  G.toast(n === 3 ? 'The vault’s unlocked' : `Pylons lit · ${n}/3`, 56);
  vaultFace(G.map, d); if (n === 3) { G.shake(5); G.sfx('door'); } G.worked(1);
}
const FROM = () => ({ x: G.map.centre.x, y: G.map.centre.y });
async function landmark(p: Prop, kind: string, today: number): Promise<void> {
  const d = G.d!, tag = p.tag!, s = G.save, first = !d.opened[tag], alt = G.map.pois.find((q) => q.tag === tag);
  if (alt?.alt && await version.f(p, alt, first)) return;
  switch (kind) {
    case 'crash': if (!first) { await say('A tidy row of screws exactly where you left it.'); return; } d.opened[tag] = 1; await say(['A single seat. Harness unbuckled from inside. A little warmth in the cushion.', 'Last log entry. “They look just like us. Taking the helmet off to say hello.”'][G.seed % 2]!); spill([{ id: 'circuit', n: 1 + (G.danger > 4 ? 1 : 0) }, { id: 'battery', n: 2 }, { id: 'copper', n: 3 }, { id: 'scrap', n: 3 }], p.x, p.y); G.fame(2); return;
    case 'shrine': {
      if (d.opened[tag] && d.opened[tag]! > today) { await say('The stone’s cooling. Give it time.'); return; }
      const i = await G.ui.choose([{ t: 'Rest a palm on the stone', tag: 'heart' }, { t: 'Offer 1 rift crystal', tag: 'gift', off: S.count(s, 'rift') ? undefined : 'No rift crystal' }, { t: 'Walk away', tag: 'bye' }], 'Worn smooth at the height of a resting hand. Warm under the dust.');
      if (i === 2 || i < 0) return;
      d.opened[tag] = today + 1; G.sfx('heal'); G.player.hp = G.player.maxHp; s.energy = S.maxEnergy(s); G.addFx({ sprite: 'fx_15', x: G.player.x, y: G.player.y - 18, dur: 0.7, scale: 1.3, grow: 0.5 });
      if (i === 1) { S.take(s, 'rift', 1); G.buffs.stim = 90; G.buffs.stew = 30; for (const q of G.people) S.addRel(S.mem(d, q.id), 3); G.toast('Better, faster, and everybody here likes you more', 53); } else G.toast('Health and energy restored', 44);
      return;
    }
    case 'vault': {
      if (!first) { await say('Bare shelves, all the way back. You were very thorough.'); return; }
      const n = [0, 1, 2].filter((i) => d.opened[`${tag}p${i}`]).length;
      if (n < 3) { await say(`Lights above the wheel · ${n}/3. Wake the nearby pylons.`); return; }
      d.opened[tag] = 1; G.sfx('door'); G.shake(6); await say('One finger’s enough to turn the wheel now.'); G.sfx('open'); vaultFace(G.map, d); spill(loot(tag, 3), p.x, p.y); G.worked(6); G.fame(8); S.log(s, `Opened the vault in ${G.prof!.name}.`); return;
    }
    case 'monolith': await say(`“${MONOLITH[G.seed % MONOLITH.length]}”`); if (first) { d.opened[tag] = 1; G.fame(3); G.player.st.hush = 3; spill([{ id: 'ink', n: 1 + (G.danger > 5 ? 1 : 0) }, ...(G.danger >= 7 ? [{ id: 'null', n: 1 }] : [])], p.x, p.y); G.sfx('quiet'); S.log(s, `Stone at ${G.prof!.name}. “${MONOLITH[G.seed % MONOLITH.length]}”`); } return;
    case 'mast': if (!first) { await say('A slow count underneath the static.'); return; } d.opened[tag] = 1; G.sfx('dial'); await say('One turn of the dish and the landmarks light up like pins on a circuit board.'); for (const q of G.map.pois) if (!d.found.includes(q.tag)) d.found.push(q.tag); G.toast('All landmarks mapped', 43); G.fame(1); return;
    case 'relay': if (!first) { await say('Current running. The casing ticks as it cools.'); return; } if (G.hostiles().some((a) => a.tag === 'relay')) { await say('Clear the relay guard first.'); return; } d.opened[tag] = 1; await say('A long shudder up the tower. Current runs back down the line.'); spill([{ id: 'circuit', n: 3 }, { id: 'battery', n: 3 }, { id: 'copper', n: 4 }], p.x, p.y); G.fame(4); return;
    case 'coldcamp': {
      await say(first ? ['A cup, a bedroll and a biscuit set out on a stone. Grey thread snagged on the roll.', 'A scrap of grey wool. A flat stone turned to face away from town. The heel marks are deep.', 'Two sets of prints. A man’s boots go right up to the ashes. A dog’s stop where the firelight would have reached.'][G.seed % 3]! : 'Cold to the touch.');
      if (first) { d.opened[tag] = 1; s.story.traces = ((s.story.traces as number) ?? 0) + 1; S.log(s, `Grey’s old camp. ${G.prof!.name}, ${G.seed}.`); G.toast('Traces of Grey', 60); G.gain('stew', 1); if (!witness.f('camp')) activeCompanion()?.say('He slept facing the way out.', 2.6); }
      return;
    }
    case 'grave': await say(G.prof!.echo === 'buried' ? `${s.name.toUpperCase()}. “Could get anything running. Even that car.”` : ['Two stones side by side. The same thumb has rubbed both names away.', 'A row of markers. A new one lies on the ground, waiting for a name.'][G.seed % 2]!); did(s, G.seed, 'respect', tag); if (first) { d.opened[tag] = 1; if (G.prof!.echo === 'buried') { await me('I know that lettering. Did I do this myself?'); G.fame(2); } } return;
    case 'caravan': await G.ui.open('shop', { stock: caravanStock(), factor: 1.1, who: 'Caravan', buys: true, portrait: 'corvid2', seed: G.seed, id: 'caravan' }); return;
    case 'well': {
      const i = await G.ui.choose([{ t: 'Drop 5 credits', tag: 'coin', off: s.credits < 5 ? 'Short of credits' : undefined }, { t: 'Call down', tag: 'talk' }, { t: 'Step away', tag: 'bye' }]);
      if (i === 0) { s.credits -= 5; G.sfx('coin'); const r = Math.random(); if (r < 0.25) { G.award(['tea', 'toy', 'watch', 'lens'][Math.floor(Math.random() * 4)]!, 1); await say('A little parcel rattles up the stones.'); } else if (r < 0.5) { G.player.hp = G.player.maxHp; await say('You make a wish. For once your knees stop hurting.'); } else await say('You wait. You never hear the splash.'); }
      if (i === 1) await say(G.prof?.hush ? 'The last sound disappears under the lip.' : 'Your own voice comes skipping up the stones, a little out of breath.');
      return;
    }
    default: await say(`Look ${compass(p.x - FROM().x, p.y - FROM().y)} of town for the ${POI_NAME[kind] ?? 'landmark'}.`);
  }
}
export function caravanStock() {
  const r = new Rng(hash32(G.seed, 0xca + S.day(G.save))), ids = r.sample(['circuit', 'battery', 'lens', 'alloy', 'rift', 'copper', 'screws', 'medgel', 'cell', 'bang', 'smoke', 'antitoxin', 'record', 'watch', 'tea', 'whisky', 'book'], 8);
  return ids.map((id) => ({ id, n: r.int(1, ITEMS[id]!.price > 20 ? 3 : 8), price: ITEMS[id]!.price }));
}
export async function dial(): Promise<void> {
  if (G.busy > 1) return; if (G.save.route) return gun();
  const to = await choose(false);
  if (typeof to === 'number') await travel(to);
}
/** The portal gun, away from the garage: home, or straight on to another world. */
export async function openGun(): Promise<void> {
  if (G.save.route) return gun();
  if (!canRecall()) return;
  const to = await choose(true);
  if (to !== null && typeof to === 'object') { if ('pocket' in to) await handle(to.pocket); else leaveAjar(to.ajar); } else if (to !== null) startRecall(to);
}
/** Seed Zero, before anyone has been through and lived to say so. */
export const lastDoor = (n: number): boolean => n === G.save.zero && !!G.save.up.null && !G.save.story.ending && !G.save.worlds[n]?.visits;
export const zeroNote = (): string => `You can’t come home until the door’s sealed. Lines held in ${Math.min(6, S.pledgedWorlds(G.save))}/6 worlds.`;
async function choose(away: boolean): Promise<number | { ajar: number } | { pocket: number } | null> {
  const to = (await G.ui.open('dial', { away })) as number | 'citadel' | 'home' | { ajar: number } | { pocket: number } | null;
  if (to === null || to === undefined) return null;
  if (typeof to === 'object') return to;                                    // nobody’s going anywhere, so nobody can object
  if (to === 'home') return GARAGE;
  if (to === 'citadel') return CITADEL;
  const no = story.block(to);
  if (no) { G.sfx('uiBad'); await G.ui.say(null, no); G.ui.endTalk(); return null; }
  // The first crossing cannot be walked back until it is over, so it is the one door that asks twice.
  if (lastDoor(to)) { const c = await G.ui.choose([{ t: 'Enter Seed Zero', tag: 'fear' }, { t: 'Keep preparing', tag: 'bye' }], zeroNote()); G.ui.endTalk(); if (c !== 0) return null; }
  return to;
}
/** The other kinds of each landmark. variants.ts knows what they do, and says whether that was all of it. */
export const version = { f: async (_p: Prop, _q: Poi, _first: boolean): Promise<boolean> => false };
/** Walking near a landmark is enough to put it on the map. */
export function discover(): void {
  if (G.kind !== 'world' || !G.d) return;
  for (const q of G.map.pois) if (!G.d.found.includes(q.tag) && dist(q.x, q.y, G.player.x, G.player.y) < 170) { G.d.found.push(q.tag); G.toast(`Found · ${altName(q.alt) ?? POI_NAME[q.kind]}`, 43); G.sfx('quest'); }
}
export function updatePickups(dt: number): void {
  const p = G.player;
  for (const k of G.pickups) {
    k.t += dt; k.z += k.vz * dt; k.vz -= 380 * dt;
    if (k.z < 0) { k.z = 0; k.vz = Math.abs(k.vz) > 40 ? -k.vz * 0.4 : 0; k.vx *= 0.5; k.vy *= 0.5; }
    if (k.z > 0 || Math.abs(k.vx) > 4) { const nx = k.x + k.vx * dt, ny = k.y + k.vy * dt; if (!G.map.solidAt(nx, ny)) { k.x = nx; k.y = ny; } k.vx *= 1 - dt * 3; k.vy *= 1 - dt * 3; }
    const d = dist(k.x, k.y, p.x, p.y);
    const pull = G.wears('magnet') ? 170 : 64;
    if (k.left && d > pull + 12) k.left = false;
    if (!k.left && k.t > 0.45 && d < pull && (k.id === 'credits' || room(k.id))) { const v = 190 + Math.max(0, 64 - d) * 4; k.x += ((p.x - k.x) / (d + 0.1)) * v * dt; k.y += ((p.y - k.y) / (d + 0.1)) * v * dt; if (d < 13) { const left = G.gain(k.id, k.n); if (left > 0) { k.n = left; k.t = -1; } else { k.n = 0; if (k.id !== 'credits') G.sfx('pickup'); } } }
  }
  G.pickups = G.pickups.filter((k) => k.n > 0 && k.t < 240);
}
const room = (id: string) => G.save.bag.some((b) => !b || (b.id === id && b.n < ITEMS[id]!.stack));

// Things that happen while you are out walking. Small finds are fixed for the day. Big events come on their own time.
import { TAU, dist } from '../engine/math.ts';
import { Rng, hash32 } from '../engine/rng.ts';
import { BOTTLE, CART, DUG, ECHOES, RAID_WIN, ROBOT } from '../content/events.ts';
import { PASSIVE } from '../content/enemies.ts';
import { SOUVENIRS } from '../content/items.ts';
import { BIOMES, BIOME_INFO, findSeed } from '../world/profile.ts';
import type { Prop } from '../world/map.ts';
import { Actor } from './actor.ts';
import { blast, later } from './combat.ts';
import { activeCompanion, dog, walkTo, witness } from './folk.ts';
import { makeFoe, strikeAt } from './foes.ts';
import { did } from './deeds.ts';
import { G } from './game.ts';
import { leaks } from './ground.ts';
import { linked, rally, watched } from './lines.ts';
import { rule } from './rare/rules.ts';
import { caravanStock, extraTargets, loot, propHooks, spill } from './interact.ts';
import { guarded } from './lodgers.ts';
import * as S from './state.ts';

const say = (t: string) => G.ui.say(null, t);
const today = () => S.day(G.save);
const any = <T,>(a: readonly T[]): T => a[Math.floor(Math.random() * a.length)]!;
/** Somewhere walkable, just out of sight unless told otherwise. */
const nearby = (r: number, a = Math.random() * TAU) => G.map.nearestFree(G.player.x + Math.cos(a) * r, G.player.y + Math.sin(a) * r * 0.75, 10);
const puff = (x: number, y: number, sprite = 'fx_13') => G.addFx({ sprite, x, y: y - 12, dur: 0.6, scale: 1.1, grow: 0.5 });
const mark = (seed: number, why: string) => { G.save.marks[seed] = `${G.profile(seed).name} · ${why}`; if (!G.save.dialled.includes(seed)) G.save.dialled.push(seed); G.toast(`World ${seed} saved to your dial`, 62); };

// ---- small finds, a few in every world, new ones every few days ----------------------------------------------------
type Way = 'cart' | 'robot' | 'bottle' | 'dig' | 'picnic' | 'meteor';
const LOOK: Record<Way, Partial<Prop> & { sprite: string }> = {
  cart: { sprite: 'pr_extra_4', bw: 50, bh: 18, label: 'Upturned cart' }, robot: { sprite: 'pr_extra_11', bw: 22, bh: 12, label: 'Stalled machine' }, bottle: { sprite: 'pr_extra_10', bw: 0, bh: 0, label: 'Bottled letter' },
  dig: { sprite: 'pr_extra_12', bw: 0, bh: 0, label: 'Freshly dug soil' }, picnic: { sprite: 'pr_extra_3', bw: 0, bh: 0, floor: true, label: 'Abandoned picnic' }, meteor: { sprite: 'pr_extra_0', bw: 26, bh: 14, label: 'Fallen star', light: { r: 80, c: '#4fe8d0', dy: -12 } },
};
function placeFinds(): void {
  const d = G.d!, p = G.prof!, m = G.map, span = Math.floor(today() / 3), r = new Rng(hash32(G.seed, 0xf1d + span)), n = r.int(2, 4) + (p.size > 120 ? 2 : 0);
  if (p.authored || m.loop) return;
  for (let i = 0; i < n; i++) {
    const kind = r.weighted<Way>([['cart', p.state === 'lonely' ? 0 : 2], ['robot', 2], ['bottle', 2], ['dig', 3], ['picnic', 1.5], ['meteor', 2]]), tag = `way${span}:${i}:${kind}`;
    let at: { x: number; y: number } | null = null;
    for (let k = 0; k < 30 && !at; k++) { const x = r.range(0.12, 0.88) * m.pw, y = r.range(0.12, 0.88) * m.ph; if (!m.blocked(x, y, 22, false) && dist(x, y, m.spawn.x, m.spawn.y) > 260 && dist(x, y, m.centre.x, m.centre.y) > 330 && !m.props.some((q) => !q.gone && dist(q.x, q.y, x, y) < 60)) at = { x, y }; }
    if (!at || d.opened[tag]) continue;
    m.add({ bw: 0, bh: 0, kind: 'use', tag, ...LOOK[kind], ...at });
  }
}
async function find(p: Prop, kind: Way): Promise<void> {
  const d = G.d!, tag = p.tag!, s = G.save, done = () => { d.opened[tag] = 1; p.label = undefined; }, r = new Rng(hash32(G.seed, hash32(tag.length, tag.charCodeAt(tag.indexOf(':') + 1))));
  switch (kind) {
    case 'bottle': { await say(r.pick(BOTTLE)); done(); G.map.removeProp(p); const q = findSeed(r, r.pick([{ poi: 'wreck' as const }, { biome: 'reef' as const }, { biome: 'drowned' as const, minRich: 1.1 }, { state: 'hermit' as const }])); await say(`On the back, in the same hand, the number ${q}.`); mark(q, 'Written on a letter from the water.'); return; }
    case 'dig': { const pup = dog(); if (pup) { pup.say('', 1.6, 47); G.sfx('bark'); } await say(r.pick(DUG)); done(); G.sfx('break'); spill(loot(tag, r.chance(0.3) || pup ? 2 : 1), p.x, p.y + 6); if (r.chance(0.3)) { const f = nearby(80), e = makeFoe(BIOME_INFO[G.prof!.biome].wild[0]!, f.x, f.y); e.aggro = true; } return; }
    case 'meteor': done(); G.map.removeProp(p); G.sfx('break'); G.sparks(p.x, p.y - 10, 22, '#4fe8d0', 120); for (let i = 0; i < 2 + r.int(0, 1); i++) G.drop('rift', 1, p.x, p.y); G.drop('alloy', 1, p.x, p.y); return;
    case 'picnic': {
      const a = activeCompanion(), c = await G.ui.choose([{ t: a ? `Share lunch with ${a.person!.name}` : 'Sit a minute', tag: 'heart' }, { t: 'Move on', tag: 'bye' }], 'A loaf under a bowl. Two cups poured. Steam still rising from the one nearest you.');
      if (c !== 0) return;
      done(); G.player.hp = G.player.maxHp; s.energy = S.maxEnergy(s); s.clock += 30; G.sfx('heal');
      if (a?.mem) { S.addRel(a.mem, 6); a.say('Think they’re coming back for the bowl?', 2.6, 44); await say('You finish the loaf arguing over which cloud looks most like a boot.'); } else await say('You leave the other cup full. A little way off you hear china settle on china.');
      return;
    }
    case 'robot': {
      const c = await G.ui.choose([{ t: 'Repair · 1 circuit, 1 battery', tag: 'heart', off: S.canPay(s, { circuit: 1, battery: 1 }) ? undefined : 'Missing parts' }, { t: 'Salvage the machine', tag: 'fear' }, { t: 'Leave it alone', tag: 'bye' }], r.pick(ROBOT));
      if (c === 0) { S.pay(s, { circuit: 1, battery: 1 }); done(); G.sfx('upgrade'); p.light = { r: 70, c: '#4fe8d0', dy: -20 }; did(s, G.seed, 'mend'); await say('“THANK YOU.” A dial turns itself down. “Thank you. Delivery delayed. Recipient very patient. Please accept.”'); spill([...loot(tag, 2), { id: 'sv_' + G.prof!.biome, n: 1 }], p.x, p.y + 10); G.fame(4); s.helped++; for (const q of G.people) S.addRel(S.mem(d, q.id), 3); }
      if (c === 1) { done(); did(s, G.seed, 'scrap'); G.map.removeProp(p); G.sfx('break'); spill([{ id: 'circuit', n: 1 }, { id: 'copper', n: 3 }, { id: 'screws', n: 6 }], p.x, p.y); const a = activeCompanion(), own = witness.f('scrap'); if (a?.mem) { S.addRel(a.mem, -4); if (!own) a.say('That light was still blinking.', 2.6, 45); } }
      return;
    }
    case 'cart': {
      await say(`${r.pick(CART)} Two boots under the axle kick in time with the words.`);
      const c = await G.ui.choose([{ t: 'Lift the cart', tag: 'heart' }, { t: 'Steal the spilled goods', tag: 'fear' }, { t: 'Keep walking', tag: 'bye' }]);
      if (c < 0 || c === 2) return;
      done();
      if (c === 0) { for (let i = 0; i < 2 + (G.danger > 5 ? 1 : 0); i++) { const f = nearby(170), e = makeFoe('raider', f.x, f.y, { tag: 'cart' }); e.aggro = true; e.cd = 1; } did(s, G.seed, 'cart'); G.toast('The raiders are coming back', 52); G.fame(3); s.helped++; later(0.2, () => { G.award('sv_' + G.prof!.biome, 1); G.gain('credits', 25 + Math.round(G.danger * 9)); }); await say('“Here, take this for your trouble. Behind you! I said BEHIND!”'); }
      else { did(s, G.seed, 'rob'); spill([...loot(tag, 2)], p.x, p.y + 12); s.heat++; G.toast('Someone will hear about this', 60); }
    }
  }
}

// ---- big events -------------------------------------------------------------------------------------------------------
let next = 60, storm = 6, raid: { foes: Actor[]; t: number } | null = null, rift: { foes: Actor[]; x: number; y: number; t: number } | null = null, self: Actor | null = null, peddler: { a: Actor; t: number } | null = null, lead: Actor | null = null;
/** A town with ideas of its own about raids. ideas.ts knows them. `play` says how likely they are to turn up for a match, if that’s what they do here, and `match` starts one. With `doors`, there’s nothing for them to take. */
export const trouble = { play: (): number | undefined => undefined, match: (): boolean => false, doors: (): boolean => false };
const EVENT: Record<string, { w: () => number; go: () => void }> = {
  meteors: { w: () => 3, go: () => {
    G.ui.banner('Falling stars', 'Move clear of the impacts'); G.sfx('alert');
    for (let i = 0; i < 9; i++) later(1 + i * 0.75, () => {
      if (G.kind !== 'world') return;
      const q = nearby(i % 3 ? 40 + Math.random() * 130 : 10); G.teles.push({ shape: 'circle', x: q.x, y: q.y, r: 40, ang: 0, w: 0, t: 0, dur: 1.1, foe: true });
      later(1.1, () => { if (G.kind !== 'world') return; blast(q.x, q.y, 40, 12 + G.danger * 3, { team: 'foe', status: ['burn', 0.5] }); G.addFx({ sprite: 'fx_3', x: q.x, y: q.y - 10, dur: 0.5, scale: 1.3, grow: 0.8 }); G.shake(6); G.sfx('boom', q.x, q.y); if (i % 3 === 0) { const t = `star${today()}:${i}`; if (!G.map.byTag.get(t)) G.map.add({ ...LOOK.meteor, x: q.x, y: q.y, bw: 0, bh: 0, kind: 'use', tag: `way9:${i}:meteor`, label: 'Fallen star' }); } });
    });
  } },
  raid: { w: () => trouble.play() ?? (G.people.filter((p) => !S.mem(G.d!, p.id).dead).length >= 3 && G.prof!.state !== 'cartel' && G.danger >= 2 && !watched(G.seed) && !guarded() ? 3 : 0), go: () => {
    if (trouble.match()) return; const c = G.map.centre, n = 3 + Math.floor(G.danger / 3), L: Actor[] = [];
    for (let i = 0; i < n; i++) { const a = (i / n) * TAU, q = G.map.nearestFree(c.x + Math.cos(a) * 170, c.y + 40 + Math.sin(a) * 120, 9), f = makeFoe(i === 0 ? 'gunner' : 'raider', q.x, q.y, { tag: 'raid', elite: i === 0 && G.danger > 4 }); L.push(f); puff(q.x, q.y); }
    raid = { foes: L, t: 100 }; G.sfx('alert'); G.ui.banner('Smoke over town', 'Raiders closing in');
    for (const a of G.actors) if (a.person && a.team === 'folk' && !a.still) { a.mode = 'flee'; a.modeT = 5; }
    const kin = linked(G.seed); if (kin.length) later(3.5, () => { if (raid && G.kind === 'world') rally(kin, c); });
  } },
  rift: { w: () => 3, go: () => {
    const q = nearby(190), other = any(BIOMES.filter((b) => b !== G.prof!.biome)), L: Actor[] = [];
    rift = { foes: L, x: q.x, y: q.y, t: 0 }; G.sfx('portalOpen'); G.ui.banner('A tear in the air', `Something’s crossing from ${BIOME_INFO[other].label.toLowerCase()}`);
    for (let i = 0; i < 3 + Math.floor(G.danger / 4); i++) later(0.8 + i * 0.6, () => { if (!rift || G.kind !== 'world') return; const f = G.map.nearestFree(q.x + (Math.random() - 0.5) * 70, q.y + (Math.random() - 0.5) * 50, 9), e = makeFoe(any(BIOME_INFO[other].wild), f.x, f.y, { tag: 'rift', elite: i === 0 }); e.stray = -1; e.aggro = true; e.cd = 0.6; L.push(e); puff(f.x, f.y, 'fx_12'); G.sfx('portal', f.x, f.y); });
    G.save.story.riftFrom = other;
  } },
  herd: { w: () => (G.prof!.hush ? 0 : 3), go: () => {
    const a = Math.random() < 0.5 ? 0 : Math.PI, kind = any(PASSIVE[G.prof!.biome]!), n = 9;
    for (let i = 0; i < n; i++) { const x = G.player.x - Math.cos(a) * (420 + Math.random() * 130), y = G.player.y - 90 + Math.random() * 180, b = new Actor('wild', kind, x, y); b.passive = true; b.human = false; b.r = 6; b.hover = 0.01; b.maxHp = b.hp = 8; b.onDeath = () => G.drop('bone', 1, b.x, b.y); G.actors.push(b); void walkTo(b, x + Math.cos(a) * 1050, y + (Math.random() - 0.5) * 80, 120 + Math.random() * 30).then(() => (b.gone = true)); }
    G.toast('A whole herd on the run', 63);
  } },
  golden: { w: () => 2, go: () => {
    const q = nearby(200), b = new Actor('wild', any(PASSIVE[G.prof!.biome]!), q.x, q.y); b.passive = true; b.human = false; b.r = 9; b.maxHp = b.hp = 30 + G.danger * 6; b.tag = 'golden'; b.scale = 1.15; G.actors.push(b);
    b.onDeath = () => { G.drop('credits', 30 + G.danger * 14, b.x, b.y); G.drop(any(SOUVENIRS), 1, b.x, b.y); G.drop('rift', 1, b.x, b.y); G.sfx('level'); G.fame(2); };
    G.toast('A flash of gold on the move', 53); G.sfx('coin');
  } },
  echo: { w: () => 2, go: () => {
    const q = nearby(110), a = new Actor('folk', G.save.look, q.x, q.y); a.mode = 'script'; a.hue = any([60, 130, 200, 280]); a.tag = 'echo'; a.face(G.player.x, G.player.y); G.actors.push(a); self = a; G.sfx('portalOpen'); puff(q.x, q.y, 'fx_12'); a.say('Oh good, it’s me!', 3, 47); G.toast('Your double just arrived', 62);
  } },
  peddler: { w: () => 2, go: () => {
    const q = nearby(140), a = new Actor('folk', 'corvid1', q.x, q.y); a.mode = 'script'; a.tag = 'peddler'; a.face(G.player.x, G.player.y); G.actors.push(a); peddler = { a, t: 90 }; puff(q.x, q.y, 'fx_12'); G.sfx('portal'); a.say('Last chance! Mine too!', 3, 36); G.toast('Travelling pedlar · here briefly', 36);
  } },
  dog: { w: () => (G.night || G.prof!.hush ? 3 : 0.7), go: () => {
    const spot = G.map.pois.filter((q) => !G.d!.found.includes(q.tag)).sort((a, b) => dist(a.x, a.y, G.player.x, G.player.y) - dist(b.x, b.y, G.player.x, G.player.y))[0];
    if (!spot) return;
    const an = Math.atan2(spot.y - G.player.y, spot.x - G.player.x), q = nearby(120, an), a = new Actor('wild', 'biscuit', q.x, q.y); a.human = false; a.passive = true; a.alpha = 0.55; a.r = 6; a.hover = 0.01; a.tag = 'ghostdog'; a.mode = 'script'; G.actors.push(a); lead = a; a.goal = { x: spot.x, y: spot.y + 40 }; a.face(G.player.x, G.player.y);
    G.sfx('bark', undefined, undefined, 0.8); G.toast('A dog looks back at you. You can see the ground through her.', 63); witness.f('ghost');
  } },
  gloom: { w: () => (G.night ? 0 : G.prof!.law === 'noon' ? 0 : 2), go: () => {
    G.gloom = 46; G.sfx('quiet'); G.ui.banner('Eclipse', 'Keep close to a light');
    for (let i = 0; i < 4 + Math.floor(G.danger / 3); i++) later(3 + i * 5, () => { if (G.kind !== 'world' || G.gloom <= 0) return; const q = nearby(210), f = makeFoe(i % 3 === 2 ? 'shade' : 'shadeling', q.x, q.y, { tag: 'gloom' }); f.aggro = true; puff(q.x, q.y, 'fx_6'); });
    later(46, () => { if (G.kind === 'world') { G.toast('Daylight returns', 53); G.drop('ink', 1, G.player.x, G.player.y - 30); G.fame(2); } });
  } },
};
/** Something the pedlar has heard about a place you know. */
export const gossip = { f: (): string | undefined => undefined };
async function meetSelf(a: Actor): Promise<void> {
  if (G.busy) return; G.busy++; G.talking = null;
  try {
    const who = { name: `${G.save.name}, elsewhere`, portrait: G.save.look, pitch: 1, actor: a }, e = ECHOES[(G.seed + today()) % ECHOES.length]!, s = G.save;
    a.face(G.player.x, G.player.y); await G.ui.say(who, e.t);
    const c = await G.ui.choose([{ t: e.a, tag: 'heart' }, { t: e.b, tag: 'talk' }]); await G.ui.say(who, c === 0 ? e.ra : e.rb);
    const k = await G.ui.choose([{ t: 'Ask for a good number', tag: 'ask' }, { t: 'See what’s in their pocket', tag: 'gift' }, { t: '“Show me how you fight.”', tag: 'fight' }, { t: 'Part ways', tag: 'bye' }]);
    if (k === 0) { const q = findSeed(new Rng(hash32(G.seed, 0xec0 + today())), any([{ law: 'garden' as const }, { poi: 'ruins' as const, minRich: 1.2 }, { state: 'thriving' as const }, { poi: 'market' as const }, { law: 'bounty' as const }])); await G.ui.say(who, `Try ${q}. I meant to stay ten minutes. Lost an afternoon.`); mark(q, 'Recommended by someone with my handwriting.'); }
    if (k === 1) { G.award(any(['tea', 'record', 'watch', 'lens', 'rift', 'scarf', 'sv_' + any(BIOMES)]), 1); await G.ui.say(who, 'I wondered what I’d put that in there for. Here.'); }
    if (k === 2) { await G.ui.say(who, 'First one on the ground buys supper!'); a.gone = true; const f = makeFoe('hunter', a.x, a.y, { tag: 'duel', elite: true, name: `${G.save.name}, elsewhere` }); f.sprite = G.save.look; f.hue = a.hue; f.aggro = true; f.cd = 1; self = null; return; }
    self = null; witness.f('double'); a.say('Go easy on us, will you?', 3, 44); later(2.4, () => { puff(a.x, a.y, 'fx_12'); G.sfx('portal', a.x, a.y); a.gone = true; });
  } finally { G.ui.endTalk(); G.busy--; }
}
function tickEvents(dt: number): void {
  if (G.kind !== 'world' || !G.prof || rule.strange) return;
  if (G.gloom > 0) G.gloom -= dt;
  if (G.prof.law === 'storm') { storm -= dt; if (storm <= 0) { storm = 3.5 + Math.random() * 4; const foe = G.hostiles().find((a) => dist(a.x, a.y, G.player.x, G.player.y) < 300), at = foe && Math.random() < 0.4 ? foe : nearby(Math.random() * 120); if (!leaks(at.x, at.y)) strikeAt(at.x, at.y, 38, 1.1, 10 + G.danger * 2.4); if (foe && at === foe && !leaks(at.x, at.y)) later(1.1, () => blast(at.x, at.y, 38, 26 + G.danger * 5, { team: 'player', status: ['shock', 0.6] })); } }
  if (lead) {
    const a = lead, g = a.goal!, d = dist(a.x, a.y, G.player.x, G.player.y); a.alpha = 0.45 + Math.sin(G.time * 3) * 0.12;
    if (a.gone || dist(a.x, a.y, g.x, g.y) < 60) { lead = null; if (!a.gone) { a.emote(44, 1.4); later(1.2, () => { puff(a.x, a.y, 'fx_15'); a.gone = true; G.drop('herb', 2, a.x, a.y); G.sfx('bark', a.x, a.y, 0.7); }); } } else if (d < 170 && !a.script) void walkTo(a, a.x + ((g.x - a.x) / dist(a.x, a.y, g.x, g.y)) * 70, a.y + ((g.y - a.y) / dist(a.x, a.y, g.x, g.y)) * 70, 118); else if (d > 520) { a.gone = true; lead = null; } else if (!a.script) { a.moving = false; a.face(G.player.x, G.player.y); }
  }
  if (peddler) { peddler.t -= dt; if (peddler.t <= 0) { const a = peddler.a; peddler = null; a.say('Time’s up! Mind the edge!', 1.6); later(1.4, () => { puff(a.x, a.y, 'fx_12'); G.sfx('portal', a.x, a.y); a.gone = true; }); } }
  if (raid) {
    raid.t -= dt; const left = raid.foes.filter((f) => !f.dead && !f.gone).length;
    if (!left) { raid = null; did(G.save, G.seed, 'raid'); G.fame(6); G.save.helped++; G.sfx('quest'); G.ui.banner('Town defended', 'Word travels fast'); for (const q of G.people) S.addRel(S.mem(G.d!, q.id), 9); const a = G.actors.find((q) => q.person && q.team === 'folk' && !q.hidden); a?.say(any(RAID_WIN), 4, 44); G.gain('credits', 20 + G.danger * 8); }
    else if (raid.t <= 0) { for (const f of raid.foes) if (!f.dead && !f.aggro) f.gone = true; raid = null; if (trouble.doors()) { G.toast('They couldn’t get a door open. They’ve gone home', 51); return; } did(G.save, G.seed, 'raidlost'); for (const q of G.people) S.addRel(S.mem(G.d!, q.id), -3); G.toast('The raiders got away with the goods', 45); }
  }
  if (rift && !rift.foes.length && (rift.t += dt) > 20) rift = null;          // you left before anything came through
  if (self && dist(self.x, self.y, G.player.x, G.player.y) > 900) { self.gone = true; self = null; }
  if (rift && rift.foes.length && rift.foes.every((f) => f.dead || f.gone)) { const o = G.save.story.riftFrom as string, r = rift; rift = null; G.sfx('door'); G.toast('The tear seals behind them', 62); G.drop('sv_' + o, 1, r.x, r.y); G.drop('rift', 1 + Math.floor(G.danger / 4), r.x, r.y); G.fame(3); }
  if (G.busy || G.dead || G.inCombat() || G.prof.authored || G.d!.flags.siege) return;
  next -= dt;
  if (next > 0) return;
  next = 75 + Math.random() * 75;
  if (raid || rift || self || peddler || lead) return;
  const L = Object.values(EVENT).map((e) => ({ e, w: e.w() })).filter((q) => q.w > 0);
  let t = Math.random() * L.reduce((n, q) => n + q.w, 0);
  for (const q of L) if ((t -= q.w) <= 0) { q.e.go(); break; }
}
/** For tests, and for the fortune machine, which likes to be right. */
export const startEvent = (id: string): void => EVENT[id]!.go();

export function initEvents(): void {
  const calm = () => { next = 40 + Math.random() * 40; storm = 6; raid = null; rift = null; self = null; peddler = null; lead = null; };
  G.hooks.end.push(calm);
  G.hooks.enter.push(() => { calm(); G.gloom = 0; placeFinds(); });
  G.hooks.tick.push(tickEvents);
  G.hooks.kill.push((a) => { if (a.tag === 'duel') { G.toast('“All right! I’m buying!”', 44); G.fame(6); G.drop('rift', 2, a.x, a.y); G.drop('stew', 2, a.x, a.y); G.drop('credits', 40 + G.danger * 10, a.x, a.y); } });
  propHooks.push(async (p) => { const m = /^way\d+:\d+:(\w+)$/.exec(p.tag ?? ''); if (!m || G.kind !== 'world') return false; await find(p, m[1] as Way); return true; });
  extraTargets.push((see) => {
    if (G.kind !== 'world') return;
    if (self && !self.gone) { const a = self; see(a.x, a.y, 54, () => (G.target = { label: 'Talk to your double', run: () => void meetSelf(a), actor: undefined }), -10); }
    if (peddler) { const a = peddler.a; see(a.x, a.y, 54, () => (G.target = { label: 'Pedlar', run: () => void (async () => { G.busy++; try { const r = new Rng(hash32(G.seed, today() + 0x9ed)); await G.ui.open('shop', { stock: [...caravanStock(), ...r.sample(SOUVENIRS, 2).map((id) => ({ id, n: 2, price: 34 })), { id: 'rift', n: 2, price: 34 }], factor: 0.9, who: 'Pedlar', buys: true, portrait: 'corvid1', seed: G.seed, id: 'pedlar', line: gossip.f() ?? 'Every few seconds he checks the shrinking gap behind his shoulder.' }); } finally { G.busy--; } })() }), -10); }
  });
}

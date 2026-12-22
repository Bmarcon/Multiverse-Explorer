// The strange places: what happens when you touch them. Also everything under the ruins.
import { dist, TAU } from '../engine/math.ts';
import { Rng, hash32 } from '../engine/rng.ts';
import { ITEMS, SOUVENIRS } from '../content/items.ts';
import { ENEMIES } from '../content/enemies.ts';
import { BRAZIER_SIDE, CARRIAGES, FIRESIDE, FORTUNES, LOGS_WRECK, PLINTHS, STATUES, TRAVELLERS } from '../content/sights.ts';
import { POI_NAME } from '../content/voices.ts';
import { BIOME_INFO, LAWS, findSeed, type TipQuery } from '../world/profile.ts';
import { TILE, type Prop } from '../world/map.ts';
import type { Actor } from './actor.ts';
import { blast, later } from './combat.ts';
import { activeCompanion } from './folk.ts';
import { deepKey, makeFoe } from './foes.ts';
import { G } from './game.ts';
import { caravanStock, extraTargets, loot, propHooks, spill } from './interact.ts';
import { enterUnder, leaveRoom, travel, wait } from './places.ts';
import { giveRelic, pickRelic } from './relics.ts';
import * as S from './state.ts';

const say = (t: string) => G.ui.say(null, t.replaceAll('{n}', G.save.name));
const me = (t: string) => G.ui.say({ name: G.save.name, portrait: G.save.look, pitch: 1.05 }, t);
const today = () => S.day(G.save);
const spent = (tag: string) => !!G.d!.opened[tag] && G.d!.opened[tag]! > today();
const credits = (n: number) => (G.save.credits < n ? 'Not enough credits' : undefined);
const pay = (n: number) => { G.save.credits -= n; G.sfx('coin'); };
const blackout = async (f: () => void | Promise<void>) => { await G.ui.fade(true, '#0b0710'); await f(); await G.ui.fade(false); };
const healUp = () => { const p = G.player; p.hp = p.maxHp; p.st = {}; G.save.energy = S.maxEnergy(G.save); G.sfx('heal'); G.addFx({ sprite: 'fx_15', x: p.x, y: p.y - 18, dur: 0.7, scale: 1.3, grow: 0.5 }); };
/** Writes a number on the dial with a reason to care about it. */
function mark(seed: number, why: string): void { const p = G.profile(seed); G.save.marks[seed] = `${p.name}. ${why}`; if (!G.save.dialled.includes(seed)) G.save.dialled.push(seed); G.toast(`Seed ${seed} marked on your dial`, 62); G.sfx('dial'); }
const about = (seed: number): string => { const p = G.profile(seed); return `${BIOME_INFO[p.biome].label}${p.second ? ` stitched to ${BIOME_INFO[p.second].label.toLowerCase()}` : ''}${p.law ? `, ${LAWS[p.law].label.toLowerCase()}` : ''}, ${p.people ? `about ${p.people} people` : 'nobody answering'}`; };

// ---- one function per place ------------------------------------------------------------------------------
type Sight = (p: Prop, first: boolean, i: number) => Promise<void>;
const SIGHT: Record<string, Sight> = {
  async ruins(_p, first, i) {
    const d = G.d!, tag = `poi${i}`; let deep = 0;
    while (d.opened[`u${tag}:${deep + 1}:boss`]) deep++;
    if (first) await say('Steps, going down into cold air. Somebody has worn a groove in the middle of each one. The groove is the width of a dog.');
    const floors = [...new Set([deep + 1, Math.max(1, deep), 1])], c = await G.ui.choose([...floors.map((f) => ({ t: f === deep + 1 ? `Go down to floor ${f}` : `Go back to floor ${f}`, tag: f === deep + 1 ? 'fear' : 'talk' })), { t: 'Not today', tag: 'bye' }], G.save.deep ? `Deepest you have ever been: floor ${G.save.deep}.` : 'You can see your breath from here.');
    if (c < 0 || c >= floors.length) return;
    G.sfx('door');
    await blackout(() => enterUnder(tag, i, floors[c]!));
    G.ui.banner(floors[c] === 1 ? 'The Underway' : `The Underway, floor ${floors[c]}`, 'Every stair is the same stair');
  },
  async arena(p) {
    if (bout) { await say('The bell has already gone.'); return; }
    if (spent(p.tag!)) { await say('The sand is being raked. Come back tomorrow.'); return; }
    const d = G.danger, L = [{ n: 'Three rounds', stake: 15 + d * 5, w: 3, e: false }, { n: 'Five rounds, no manners', stake: 40 + d * 12, w: 5, e: true }];
    const c = await G.ui.choose([...L.map((q) => ({ t: `${q.n} (stake ${q.stake}, win ${q.stake * 3})`, tag: 'fear', off: credits(q.stake) })), { t: 'Just looking', tag: 'bye' }], 'A chalk ring, a brass bell, and a slate of odds. Nobody is taking bets, but the slate updates itself.');
    if (c < 0 || c > 1) return;
    pay(L[c]!.stake); startBout(p, L[c]!.w, L[c]!.stake, L[c]!.e);
  },
  async balloon(p, first) {
    const d = G.d!, spots = G.map.pois.filter((q) => d.found.includes(q.tag) && q.tag !== p.tag).slice(0, 5);
    const c = await G.ui.choose([{ t: 'Go straight up and look around', tag: 'ask', off: first ? undefined : 'You have the view by heart' }, ...(G.map.buildings.length ? [{ t: 'Fly to town', tag: 'talk' }] : []), ...spots.map((q) => ({ t: `Fly to the ${POI_NAME[q.kind]}`, tag: 'talk' })), { t: 'Stay on the ground', tag: 'bye' }], 'Patched silk, a warm burner, and a note: "Borrow it. Bring it back. Or do not. It finds its own way home."');
    if (c === 0) {
      d.opened[p.tag!] = 1;
      await blackout(async () => { d.seen = 'f'.repeat((S.SEEN_W * S.SEEN_W) / 4); for (const q of G.map.pois) if (!d.found.includes(q.tag)) d.found.push(q.tag); });
      await say(`${G.prof!.name} from above is ${['smaller than it felt', 'shaped a little like a sleeping dog', 'much prettier than it has any right to be', 'one lamp, a great deal of dark, and then more lamps'][G.seed % 4]}. You draw all of it.`);
      G.toast('The whole map is yours', 43); return;
    }
    const town = G.map.buildings.length ? 1 : 0, at = c === town && town ? G.map.centre : spots[c - 1 - town];
    if (!at) return;
    await blackout(() => { const q = G.map.nearestFree(at.x, at.y + 80, 9); G.player.x = q.x; G.player.y = q.y; for (const a of G.actors) if (a.ally || a.pet) { const k = G.map.nearestFree(q.x + 26, q.y + 10, 7); a.x = k.x; a.y = k.y; } G.snapCam(); G.save.clock += 25; });
  },
  async statue(p, first) {
    const e = G.prof!.echo, you = e === 'loved' || e === 'wanted' || e === 'buried';
    await say(e === 'loved' ? STATUES.you : e === 'wanted' ? STATUES.wanted : e === 'buried' ? STATUES.buried : STATUES.other[G.seed % STATUES.other.length]!);
    if (first) { G.d!.opened[p.tag!] = 1; G.fame(you ? 4 : 1); }
    if (spent(p.tag! + 'f')) return;
    const c = await G.ui.choose([{ t: 'Leave a healing herb at its feet', tag: 'gift', off: S.count(G.save, 'herb') ? undefined : 'You have none' }, { t: you ? 'Stand next to it and do the pose' : 'Nod respectfully', tag: 'talk' }, { t: 'Go', tag: 'bye' }]);
    if (c === 0) { S.take(G.save, 'herb', 1); G.d!.opened[p.tag! + 'f'] = today() + 1; for (const q of G.people) S.addRel(S.mem(G.d!, q.id), 4); await say('Somebody was watching from a window. By tonight the whole town will know that you brought flowers.'); G.toast('People think better of you', 44); }
    if (c === 1) { G.d!.opened[p.tag! + 'f'] = today() + 1; if (you) { await me('Chin up. Other arm. ... No. He is better at it.'); G.player.hp = G.player.maxHp; } else await say('It seems to nod back. It is probably the light.'); }
  },
  async skull(p, first) {
    if (!first) { await say('It is still asleep. Best leave it.'); return; }
    const c = await G.ui.choose([{ t: 'Climb in through the eye', tag: 'fear' }, { t: 'Put your ear against it', tag: 'ask' }, { t: 'Leave it alone', tag: 'bye' }], 'Something enormous died here with its mouth open, a very long time ago. There is a lamp on inside.');
    if (c === 0) {
      G.d!.opened[p.tag!] = 1;
      await say('Shelves of teeth. A bed. A kettle, warm. And then the floor stands up.');
      for (let i = 0; i < 3 + (G.danger > 5 ? 1 : 0); i++) { const a = (i / 4) * TAU, f = G.map.nearestFree(p.x + Math.cos(a) * 110, p.y + 60 + Math.sin(a) * 60, 9), q = makeFoe(i === 0 ? 'ribspider' : 'skelhound', f.x, f.y, { tag: 'skull', elite: i === 0 }); q.aggro = true; q.cd = 1 + i * 0.3; G.addFx({ sprite: 'fx_13', x: f.x, y: f.y - 6, dur: 0.5, scale: 1, grow: 0.5 }); }
      later(0.4, () => spill([...loot(p.tag!, 2), { id: 'sv_bone', n: 1 }], p.x, p.y + 10)); G.fame(3);
    }
    if (c === 1) {
      G.d!.opened[p.tag!] = 1;
      const s = findSeed(new Rng(hash32(G.seed, 0x5c11)), [{ poi: 'ruins', maxDanger: 9 }, { law: 'giants' }, { biome: 'bone', minRich: 1.2 }, { law: 'bounty' }][G.seed % 4]! as TipQuery);
      await say(`It is talking in its sleep. Mostly it says "sorry". Once, quite clearly, it says "${s}".`); mark(s, 'A very large skull said this number in its sleep.');
    }
  },
  async wreck(p, first) {
    if (!first) { await say('The hold creaks. Nothing left but the smell of oranges.'); return; }
    G.d!.opened[p.tag!] = 1;
    await say(`The log is still legible. ${LOGS_WRECK[G.seed % LOGS_WRECK.length]}`);
    const c = await G.ui.choose([{ t: 'Force the captain\'s cabin', tag: 'fear' }, { t: 'Take only what is floating', tag: 'talk' }]);
    if (c === 0) { spill([...loot(p.tag!, 2), { id: 'sv_drowned', n: 1 }], p.x, p.y + 12); for (let i = 0; i < 2; i++) { const f = G.map.nearestFree(p.x - 70 + i * 140, p.y + 80, 9), q = makeFoe(i ? 'urchin' : 'angler', f.x, f.y); q.aggro = true; q.cd = 1.2; } G.sfx('break'); } else spill(loot(p.tag!, 1), p.x, p.y + 12);
    G.fame(2);
  },
  async train(p, first) {
    const v = CARRIAGES[G.seed % CARRIAGES.length]!;
    if (first) {
      await say(`The lights are on and there are no rails. ${v.t}`);
      const c = await G.ui.choose([{ t: v.a, tag: 'heart' }, { t: v.b, tag: 'talk' }]);
      G.d!.opened[p.tag!] = 1;
      await say(c === 0 ? v.ra : v.rb); const g = c === 0 ? v.ga : v.gb; if (g) G.award(g[0], g[1]); G.fame(2);
    }
    const next = findSeed(new Rng(hash32(G.seed, 0x7a11)), { poi: 'train' }), q = G.profile(next);
    const c = await G.ui.choose([{ t: `Stay on until the next stop (${q.name})`, tag: 'ask' }, { t: 'Get off here', tag: 'bye' }], 'A bell rings somewhere up ahead. The floor hums as if it means to leave.');
    if (c === 0) { mark(next, 'The next stop on a train with no rails.'); later(0.1, () => void travel(next)); }
  },
  async circus(p) {
    const s = G.save, c = await G.ui.choose([{ t: 'Three cups, one pea (10 credits)', tag: 'coin', off: credits(10) ?? (spent(p.tag! + 'g') ? 'The man has gone for his lunch' : undefined) }, { t: 'Watch the show', tag: 'talk', off: spent(p.tag!) ? 'Next show tomorrow' : undefined }, { t: 'Leave', tag: 'bye' }], 'Sawdust, string lights, and a very small orchestra tuning up for ever.');
    if (c === 0) {
      let pot = 10; pay(10);
      for (;;) {
        const at = Math.floor(Math.random() * 3), tell = Math.random() < 0.62 ? at : Math.floor(Math.random() * 3);
        const k = await G.ui.choose([{ t: 'The left cup', tag: 'ask' }, { t: 'The middle cup', tag: 'ask' }, { t: 'The right cup', tag: 'ask' }], `The cups dance. You are fairly sure it ended up ${['on the left', 'in the middle', 'on the right'][tell]}.`);
        if (k !== at) { G.sfx('uiBad'); await say(`It was ${['on the left', 'in the middle', 'on the right'][at]}. "So close," he lies.`); break; }
        pot *= 2; G.sfx('coin');
        const m = await G.ui.choose([{ t: `Take the ${pot} credits`, tag: 'coin' }, { t: `Let it ride for ${pot * 2}`, tag: 'fear', off: pot >= 320 ? 'He is sweating' : undefined }], 'There it is, small and green and very slightly smug.');
        if (m !== 1) { G.gain('credits', pot); if (pot >= 160) { G.fame(4); await say('"You," he says, with real admiration, "are banned."'); G.d!.opened[p.tag! + 'g'] = today() + 3; } break; }
      }
    }
    if (c === 1) { G.d!.opened[p.tag!] = today() + 1; s.clock += 60; healUp(); await say(['A trapeze artist lets go and simply does not come down. The crowd applauds for a full minute. She waves from up there.', 'A lion walks a human through a hoop. They bow to each other. It is oddly moving.', 'A clown takes off his face, and under it is a slightly different clown. This goes on for some time.', 'The strong man lifts the ringmaster, the piano, the front row, and finally, with great care, the mood.'][(G.seed + today()) % 4]!); const a = activeCompanion(); if (a?.mem) { S.addRel(a.mem, 5); a.say('Again. Can we see it again.', 2.4, 44); } }
  },
  async observatory(p) {
    if (spent(p.tag!)) { await say('The lens has misted over. It clears by morning.'); return; }
    const r = new Rng(hash32(G.seed, today() * 31 + 7)), near = Array.from({ length: 3 }, () => Math.max(1, G.seed + r.int(-60, 60) || 5)).filter((s, i, l) => s !== G.seed && s !== G.save.zero && l.indexOf(s) === i);
    const c = await G.ui.choose([...near.map((s) => ({ t: `${s}: ${about(s)}`, tag: 'ask' })), { t: 'Step away', tag: 'bye' }], 'You look through it expecting stars. It is numbers. Some of the numbers have weather.');
    if (c < 0 || c >= near.length) return;
    G.d!.opened[p.tag!] = today() + 1; mark(near[c]!, `Seen through a telescope. ${about(near[c]!)}.`);
  },
  async clock(p) {
    const H = [6.2, 12, 18.4, 0], c = await G.ui.choose([{ t: 'Wind it on to dawn', tag: 'ask' }, { t: 'Noon', tag: 'ask' }, { t: 'Dusk', tag: 'ask' }, { t: 'Midnight', tag: 'fear' }, { t: 'Leave it be', tag: 'bye' }], G.law('night') || G.law('noon') ? 'The hands are painted on. Somebody has written NICE TRY under them.' : 'The hands turn easily. So, you notice, does the sky.');
    if (c < 0 || c > 3) return;
    if (G.law('night') || G.law('noon')) { await say('They do not move. Nothing here does.'); return; }
    const dh = ((H[c]! - G.hour + 24) % 24) || 24;
    await blackout(() => { G.save.clock += dh * 60; }); G.sfx('quest'); G.toast(['Morning', 'Midday', 'Evening', 'The middle of the night'][c]!, 53);
    if (!G.d!.opened[p.tag!]) { G.d!.opened[p.tag!] = 1; G.award('watch', 1); await say('Something small falls out of the works. It is also eleven minutes late.'); }
  },
  async treehouse(p, first) {
    const c = await G.ui.choose([{ t: 'Ask to rest until morning', tag: 'heart' }, { t: 'Ask what is for sale', tag: 'coin' }, { t: 'Ask after the neighbours', tag: 'ask', off: spent(p.tag! + 'a') ? 'Asked today' : undefined }, { t: 'Leave', tag: 'bye' }], first ? 'You knock. Something knocks back, lower down. The door opens about a hand\'s width and a very small voice says: "Wipe them."' : 'The door is open a crack. There is a smell of toast.');
    G.d!.opened[p.tag!] ??= 1;
    if (c === 0) { await blackout(() => { const dh = ((7 - G.hour + 24) % 24) || 24; if (!G.law('night') && !G.law('noon')) G.save.clock += dh * 60; healUp(); }); await say(first ? 'You wake under forty small blankets. Somebody has mended your sleeve.' : 'You sleep like a stone in a good river.'); if (first) G.award('bread', 2); }
    if (c === 1) await G.ui.open('shop', { stock: [{ id: 'bread', n: 6, price: 8 }, { id: 'tea', n: 3, price: 12 }, { id: 'medgel', n: 3, price: 24 }, { id: 'herb', n: 10, price: 5 }, { id: 'sv_' + G.prof!.biome, n: 4, price: 24 }, ...(G.save.story.pets ? [] : [{ id: 'egg', n: 1, price: 180 }])], factor: 1, who: 'The small door', buys: true, seed: G.seed, id: 'tree' });
    if (c === 2) { G.d!.opened[p.tag! + 'a'] = today() + 1; const q = G.people.filter((x) => !S.mem(G.d!, x.id).dead); if (!q.length) await say('"What neighbours," says the voice, and after a while, "Oh. You are asking kindly. There used to be a great many."'); else { const w = q[(G.seed + today()) % q.length]!; await say(`"${w.name}? ${{ warm: 'Leaves milk out. We do not like milk. We like being thought of', bitter: 'Kicked the tree once. Came back and said sorry to it. We are watching that one', greedy: 'Counts everything. Bring something shiny', timid: 'Braver than all that. Hums when it is dark, and goes anyway', curious: 'Asks too many questions. Bring a book', proud: 'Do not pay them for a kindness. Ask for one instead', joker: 'Laughs so nobody will ask. Ask', paranoid: 'Checks the lock nine times. Say your name before you knock', devout: 'Prays for the tree. The tree has asked us to say thank you', loyal: 'Never misses a birthday. Never mentions their own. It is in spring' }[w.traits[0]] ?? 'Good feet. Clean'}," says the voice."`); S.addRel(S.mem(G.d!, w.id), 6); G.toast(`You understand ${w.name} a little better`, 44); } }
  },
  async dish(p) {
    if (spent(p.tag!)) { await say('Just the rain on it now.'); return; }
    const hits = (await G.ui.open('timing', { title: 'Tune the dish', hint: 'Stop the needle inside the bright band. Three tries.', rounds: 3, zone: 0.2, speed: 1.1, icon: 62 })) as number;
    G.d!.opened[p.tag!] = today() + 2;
    if (!hits) { await say('Whale song, a cricket score, and somebody crying who is not sure if they are on the air.'); return; }
    const r = new Rng(hash32(G.seed, today() + 0xd15)), Q: [TipQuery, string][] = hits >= 3 ? [[{ poi: 'ruins', minRich: 1.3 }, 'An old broadcast, looping: "the stairs are open, bring a coat".'], [{ law: 'bounty' }, 'A miner, laughing and unable to stop.'], [{ poi: 'vault', minRich: 1.4 }, 'Somebody reading out a combination.']] : [[{ state: 'thriving' }, 'Dance music, and somebody saying "it is open to everyone, come down".'], [{ poi: 'market' }, 'A list of prices, some of them a bit hopeful.'], [{ res: 'rift' }, 'A hum on the same note as the gun.']];
    const [q, t] = r.pick(Q), s = findSeed(r, q); await say(`It comes in clear. ${t}`); mark(s, t);
  },
  async arch(p, first) {
    const to = findSeed(new Rng(hash32(G.seed, 0xa7c4)), { poi: 'arch' }), n = ((G.save.story.walk as number) ?? 0);
    if (first) { G.d!.opened[p.tag!] = 1; await say('It hums before you touch it. Through it the light is falling from a different side.'); }
    const c = await G.ui.choose([{ t: `Step through (seed ${to})`, tag: 'ask' }, { t: 'Stay on this side', tag: 'bye' }], n ? `You have walked ${n} arch${n > 1 ? 'es' : ''} without going home. The seams of your coat are starting to glow.` : 'They say the arches make one long road, and that nobody has walked all of it.');
    if (c !== 0) return;
    G.save.story.walk = n + 1; mark(to, 'On the far side of a crystal arch.');
    if ((n + 1) % 5 === 0) { const r = pickRelic(n, 0xa7); if (r) await giveRelic(r); else G.award('null', 1); } else if ((n + 1) % 2 === 0) G.award('rift', 1);
    later(0.1, () => void travel(to));
  },
  async fireside(p) {
    if (spent(p.tag!)) { await say('Embers. You have said what there was to say tonight.'); return; }
    const c = await G.ui.choose([{ t: 'Sit down', tag: 'heart' }, { t: 'Warm your hands and go', tag: 'bye' }], 'A circle of logs and a fire that nobody is minding. There is always one.');
    if (c !== 0) return;
    await fireside(); G.d!.opened[p.tag!] = today() + 1;
  },
  async market(p) {
    const r = new Rng(hash32(G.seed, 0x3a7 + today())), rare = r.sample(SOUVENIRS.filter((x) => x !== 'sv_' + G.prof!.biome), 3), id = pickRelic(G.seed, 0x3a), cost = 380 + G.danger * 30;
    const c = await G.ui.choose([{ t: 'Browse', tag: 'coin' }, ...(id && !G.d!.opened[p.tag! + 'r'] ? [{ t: `Ask about the box under the table (${cost} credits)`, tag: 'ask', off: credits(cost) }] : []), { t: 'Move along', tag: 'bye' }], 'Everything here came from somewhere else and is a little bit sorry about it.');
    if (c === 0) await G.ui.open('shop', { stock: [...caravanStock(), ...rare.map((x) => ({ id: x, n: r.int(2, 4), price: ITEMS[x]!.price })), ...(r.chance(0.35) && !G.save.story.pets ? [{ id: 'egg', n: 1, price: 220 }] : []), { id: 'rift', n: 3, price: 30 }], factor: 1, who: 'Travelling market', buys: true, portrait: 'corvid1', seed: G.seed, id: 'market' });
    if (c === 1 && id && !G.d!.opened[p.tag! + 'r']) { pay(cost); G.d!.opened[p.tag! + 'r'] = 1; await say('"No refunds," says the seller, looking relieved. "No, really. None."'); await giveRelic(id); }
  },
  async hand(p) {
    if (spent(p.tag!)) { await say('The fingers have closed. They will open again tomorrow.'); return; }
    const s = G.save, gifts = s.bag.filter((x) => x && ITEMS[x.id]!.kind === 'gift').length;
    const c = await G.ui.choose([{ t: 'Give it something you like', tag: 'gift', off: gifts ? undefined : 'You are carrying nothing like that' }, { t: 'Give it some blood', tag: 'fear' }, { t: 'Give it a null shard', tag: 'fear', off: S.count(s, 'null') ? (G.d!.opened[p.tag! + 'r'] ? 'It has had one' : undefined) : 'You have none' }, { t: 'Shake it and go', tag: 'bye' }], 'An open palm the size of a cart. It has been waiting a long time for somebody to put something in it.');
    if (c === 3 || c < 0) { if (c === 3) await say('It is a good, firm handshake. You feel oddly encouraged.'); return; }
    G.d!.opened[p.tag!] = today() + 1; G.sfx('level');
    if (c === 0) { const x = s.bag.filter((q): q is S.Slot => !!q && ITEMS[q.id]!.kind === 'gift').sort((a, b) => ITEMS[a.id]!.price - ITEMS[b.id]!.price)[0]!; S.take(s, x.id, 1); s.story.blessed = `${G.seed}:${today()}`; healUp(); await say(`The ${ITEMS[x.id]!.name.toLowerCase()} sinks into the stone like a coin into water. For the rest of the day, small good things keep happening near you.`); G.toast('Blessed: everything drops more today', 53); }
    if (c === 1) { G.player.hp = Math.max(1, Math.round(G.player.hp * 0.6)); G.buffs.stim = 240; await say('It takes a little. It gives back a great deal of hurry.'); G.toast('Quickened for four minutes', 56); }
    if (c === 2) { S.take(s, 'null', 1); G.d!.opened[p.tag! + 'r'] = 1; const id = pickRelic(G.seed, 0x4a); await say('The fingers close over nothing, and open over something.'); if (id) await giveRelic(id); else spill([{ id: 'rift', n: 5 }, { id: 'alloy', n: 5 }], p.x, p.y + 10); }
  },
};

/** A quiet conversation with whoever is travelling with you. */
export async function fireside(): Promise<void> {
  const a = activeCompanion(), s = G.save;
  await blackout(() => { healUp(); if (!G.law('night') && !G.law('noon') && !G.night) s.clock += (((20 - G.hour + 24) % 24) || 0.5) * 60; });
  if (!a?.person || !a.mem) { await say(TRAVELLERS[(G.seed + today()) % TRAVELLERS.length]!); return; }
  const c = s.crew.find((q) => q.id === a.person!.id), told = JSON.parse((s.story['fire:' + (c ? `${c.seed}:${c.id}` : a.person.id)] as string) ?? '[]') as number[];
  const L = FIRESIDE.map((t, i) => ({ t, i })).filter(({ t, i }) => !told.includes(i) && (!t.trait || a.person!.traits.includes(t.trait as never)));
  const q = L.find(({ t }) => t.trait) ?? L[0], who = { name: a.person.name, portrait: a.person.portrait, pitch: a.person.pitch, actor: a };
  if (!q) { await G.ui.say(who, 'Do you know, I think I have told you everything. Shall we just sit?'); S.addRel(a.mem, 3); return; }
  await G.ui.say(who, q.t.t);
  const k = await G.ui.choose([{ t: q.t.a, tag: 'heart' }, { t: q.t.b, tag: 'talk' }]);
  await G.ui.say(who, k === 0 ? q.t.ra : q.t.rb, { emote: 44 });
  S.addRel(a.mem, k === 0 ? q.t.ka : q.t.kb); told.push(q.i); s.story['fire:' + (c ? `${c.seed}:${c.id}` : a.person.id)] = JSON.stringify(told);
  G.toast(`${a.person.name} trusts you more`, 44);
}

// ---- the ring ------------------------------------------------------------------------------------------------
let bout: { x: number; y: number; tag: string; wave: number; of: number; stake: number; hard: boolean; foes: Actor[]; t: number } | null = null;
function startBout(p: Prop, of: number, stake: number, hard: boolean): void { bout = { x: p.x, y: p.y + 70, tag: p.tag!, wave: 0, of, stake, hard, foes: [], t: 1.2 }; G.sfx('quest'); G.ui.banner('Round one', `${of} to win. Stay inside the chalk.`); }
function tickBout(dt: number): void {
  const b = bout; if (!b) return;
  if (G.kind !== 'world' || G.dead) { bout = null; return; }
  if (dist(G.player.x, G.player.y, b.x, b.y) > 420) { for (const f of b.foes) f.gone = true; bout = null; G.d!.opened[b.tag] = today() + 1; G.toast('You left the ring. The slate wipes itself', 47); return; }
  if (b.foes.some((f) => !f.dead && !f.gone)) return;
  b.t -= dt; if (b.t > 0) return;
  if (b.wave >= b.of) {
    bout = null; G.d!.opened[b.tag] = today() + 1;
    G.drop('credits', b.stake * 3, b.x, b.y); spill(loot(b.tag, b.hard ? 3 : 2), b.x, b.y); G.fame(b.hard ? 14 : 6); G.sfx('level'); G.ui.banner('The bell', b.hard ? 'They will be talking about this' : 'Paid in full');
    if (b.hard && !G.save.codex.sights.includes('champion')) { S.note(G.save, 'sights', 'champion'); const id = pickRelic(0xa4e); if (id) void giveRelic(id).then(() => G.ui.endTalk()); }
    return;
  }
  b.wave++; b.t = 1.4;
  const w = BIOME_INFO[G.prof!.biome].wild, n = 2 + Math.floor(b.wave / 2) + (G.danger > 5 ? 1 : 0), pool = b.hard ? [...w, 'raider', 'gunner', 'gearling'] : w;
  b.foes = Array.from({ length: n }, (_, i) => { const a = (i / n) * TAU + b.wave, q = G.map.nearestFree(b.x + Math.cos(a) * 130, b.y + Math.sin(a) * 90, 9), f = makeFoe(pool[(i + b.wave) % pool.length]!, q.x, q.y, { tag: 'arena', elite: b.hard && i === 0 && b.wave > 2 }); f.aggro = true; f.cd = 0.8 + i * 0.3; G.addFx({ sprite: 'fx_13', x: q.x, y: q.y - 6, dur: 0.4, scale: 0.9, grow: 0.5 }); return f; });
  if (b.wave > 1) G.toast(`Round ${b.wave} of ${b.of}`, 52);
}

// ---- below ---------------------------------------------------------------------------------------------------
function dressUnder(): void {
  const q = G.deep!, m = G.map, d = G.d!;
  for (const p of m.props) if (p.tag && (p.kind === 'chest' || p.kind === 'node' || /^(lever|brazier|sealed|lore)/.test(p.tag))) {
    const k = deepKey(p.tag);
    if (p.kind === 'node') { if (d.opened[k]! > today()) m.removeProp(p); continue; }
    if (p.kind === 'chest') { m.byTag.delete(p.tag); p.tag = k; m.byTag.set(k, p); if (d.opened[k]) { p.sprite = 'pr_common_3'; p.label = undefined; } continue; }
    if (/^lever/.test(p.tag) && d.opened[k]) { p.label = undefined; p.light = { r: 110, c: '#66ffe3', dy: -20 }; }
    if (p.tag === 'sealed') { if (d.opened[k]) p.sprite = 'pr_common_3'; else { p.label = 'Sealed chest'; p.kind = 'use'; } }
    if (/^brazier/.test(p.tag) && d.opened[deepKey('sealed')]) { p.label = undefined; p.light = { r: 130, c: '#ff9a4a', dy: -34, flicker: true }; }
  }
  if (gateOpen()) openGate(true);
  if (d.opened[deepKey('boss')]) reward();
  void q;
}
const gateOpen = () => Array.from({ length: G.deep!.levers }, (_, i) => i).every((i) => G.d!.opened[deepKey('lever' + i)]);
function openGate(quiet = false): void { for (const p of G.map.props) if (!p.gone && /^gate/.test(p.tag ?? '')) { G.map.removeProp(p); if (!quiet) G.sparks(p.x, p.y - 20, 14, '#8a8098', 90); } if (!quiet) { G.shake(8); G.sfx('door'); G.toast('Something heavy rolls aside', 56); } }
function reward(): void {
  const m = G.map, { x, y } = m.centre, d = G.d!, k = deepKey('reliquary'), q = G.deep!;
  if (!m.byTag.get(k)) m.add({ sprite: d.opened[k] ? 'pr_common_3' : 'pr_deep_14', x, y: y - 40, bw: 44, bh: 18, kind: 'use', tag: k, label: d.opened[k] ? undefined : 'Reliquary', light: { r: 130, c: '#ffd36b', dy: -20 } });
  if (!m.byTag.get('down')) { m.add({ sprite: 'pr_extra_15', x: x + 90, y: y + 34, bw: 0, bh: 0, floor: true, kind: 'use', tag: 'down', label: `Down to floor ${q.depth + 1}`, light: { r: 60, c: '#4fe8d0', dy: -20 } }); m.add({ sprite: 'pr_extra_14', x: x - 90, y: y + 34, bw: 44, bh: 16, kind: 'use', tag: 'up', label: 'Climb out', light: { r: 120, c: '#fff0cc', dy: -30 } }); }
  for (const p of m.props) if (p.bw && !p.gone && (p.tag === 'up' || p.tag === k)) m.block(p);
  const f = m.nearestFree(G.player.x, G.player.y, 8); G.player.x = f.x; G.player.y = f.y;
}
async function useUnder(p: Prop): Promise<boolean> {
  const q = G.deep!, d = G.d!, tag = p.tag ?? '', k = deepKey(tag);
  if (tag === 'up') { await blackout(() => { G.busy--; leaveRoom(); G.busy++; }); return true; }
  if (tag === 'down') { const n = q.depth + 1; await blackout(() => enterUnder(q.poi, q.pi, n)); G.ui.banner(`The Underway, floor ${n}`, n === 10 ? 'There is no ninth floor' : ['Colder', 'Older', 'Quieter', 'Further than the maps go'][n % 4]); return true; }
  if (/^lever/.test(tag)) {
    if (!p.label) return true;
    d.opened[k] = 1; p.label = undefined; p.light = { r: 110, c: '#66ffe3', dy: -20 }; G.sfx('upgrade'); G.sparks(p.x, p.y - 14, 16, '#4fe8d0', 80, -20);
    const n = Array.from({ length: q.levers }, (_, i) => i).filter((i) => d.opened[deepKey('lever' + i)]).length;
    if (n >= q.levers) openGate(); else G.toast(`Stone ${n} of ${q.levers}`, 56);
    return true;
  }
  if (tag === 'gate1') { await say(`The door has ${q.levers} dark socket${q.levers > 1 ? 's' : ''} in it. ${q.levers > 1 ? 'The other rooms must feed them.' : 'Another room must feed it.'}`); return true; }
  if (tag === 'sealed') { if (!d.opened[k]) await say(`No lock. Three flames are carved on the lid, numbered. "First ${BRAZIER_SIDE[q.order[0]!]}, then ${BRAZIER_SIDE[q.order[1]!]}, then ${BRAZIER_SIDE[q.order[2]!]}."`); return true; }
  if (/^brazier/.test(tag)) {
    if (!p.label) return true;
    const n = p.data!.brazier as number, all = [0, 1, 2].map((i) => G.map.byTag.get('brazier' + i)!);
    p.light = { r: 130, c: '#ff9a4a', dy: -34, flicker: true }; p.label = undefined; G.sfx('burn', p.x, p.y); q.lit.push(n);
    if (q.order[q.lit.length - 1] !== n) { q.lit = []; later(0.5, () => { for (const b of all) { b.light = undefined; b.label = 'Light the brazier'; } G.sfx('quiet'); G.toast('Something did not like that', 47); for (let i = 0; i < 2; i++) { const f = G.map.nearestFree(p.x + (i ? 70 : -70), p.y + 60, 9), e = makeFoe('shadeling', f.x, f.y); e.aggro = true; G.addFx({ sprite: 'fx_6', x: f.x, y: f.y - 14, dur: 0.6, scale: 1, grow: 0.5 }); } }); return true; }
    if (q.lit.length === 3) { const c = G.map.byTag.get('sealed')!; d.opened[deepKey('sealed')] = 1; c.sprite = 'pr_common_3'; c.label = undefined; G.sfx('open'); spill([...loot('poi9' + q.depth, 3), { id: 'cell', n: 1 }], c.x, c.y + 8); G.fame(3); }
    return true;
  }
  if (/^lore/.test(tag)) { const i = (G.seed + q.depth * 3 + q.pi) % PLINTHS.length; await say(`"${PLINTHS[i]}"`); if (S.note(G.save, 'sights', 'plinth' + i)) { G.fame(2); S.log(G.save, `Carved under ${G.prof!.name}: "${PLINTHS[i]!.toLowerCase()}"`); const n = G.save.codex.sights.filter((x) => x.startsWith('plinth')).length; G.toast(`${n} of ${PLINTHS.length} plinths read`, 127); if (n === PLINTHS.length) { const r = pickRelic(0x911); if (r) await giveRelic(r); } } return true; }
  if (tag === 'rest') { healUp(); const a = activeCompanion(); if (a && !d.opened[k]) { d.opened[k] = 1; await fireside(); } else await say('Somebody has been keeping this fire for a very long time. You sit until your hands stop shaking.'); return true; }
  if (tag === deepKey('reliquary')) {
    if (!p.label) return true;
    d.opened[tag] = 1; p.sprite = 'pr_common_3'; p.label = undefined; G.sfx('open');
    const id = pickRelic(G.seed, q.pi, q.depth);
    if (id) await giveRelic(id); else spill([{ id: 'null', n: 1 }, { id: 'rift', n: 4 }], p.x, p.y + 10);
    spill(loot('poi8' + q.depth, 3), p.x, p.y + 10);
    return true;
  }
  return false;
}
/** Floor vents: a warning, then a flame, on a steady beat. */
function vents(dt: number): void {
  for (const v of G.map.vents) {
    const a = v.t; v.t += dt; if (v.t > 3.4) v.t -= 3.4;
    if (dist(v.x, v.y, G.player.x, G.player.y) > 420) continue;
    if (a <= 1.6 && v.t > 1.6) G.teles.push({ shape: 'circle', x: v.x, y: v.y, r: 34, ang: 0, w: 0, t: 0, dur: 0.8, foe: true });
    if (a <= 2.4 && v.t > 2.4) { blast(v.x, v.y, 34, 8 + G.danger * 2.2, { team: 'foe', status: ['burn', 0.6] }); G.addFx({ sprite: 'fx_2', x: v.x, y: v.y - 16, dur: 0.4, scale: 1.2, grow: 0.5 }); G.sfx('burn', v.x, v.y); }
  }
}

// ---- fishing ---------------------------------------------------------------------------------------------------
async function fish(): Promise<void> {
  if (G.busy) return;
  G.busy++;
  try {
    const p = G.player, frog = G.wears('frog'), x = p.x + p.fx * 44, y = p.y + p.fy * 34;
    G.sfx('throw'); G.addFx({ sprite: 'fx_14', x, y, dur: 0.5, scale: 0.4, grow: 0.4 });
    await wait(frog ? 0.5 : 0.8 + Math.random() * 1.2);
    G.sfx('alert'); p.emote(47, 0.9); G.addFx({ sprite: 'fx_14', x, y, dur: 0.5, scale: 0.6, grow: 0.6 });
    const hits = (await G.ui.open('timing', { title: 'It bites', hint: 'Pull when the needle crosses the bright band.', rounds: 3, zone: frog ? 0.3 : 0.2, speed: 1.2 + Math.random() * 0.5, icon: 115 })) as number;
    if (!hits) { await say('Something down there is laughing at you.'); return; }
    const r = Math.random() * (frog ? 0.75 : 1), night = G.night, id = hits >= 3 && r < 0.07 ? 'goldfish' : hits >= 3 && (night || G.prof?.hush) && r < 0.24 ? 'ghostfish' : hits >= 2 && r < 0.4 ? (Math.random() < 0.5 ? 'oddfish' : 'eel') : r > 0.93 && !frog ? 'boot' : 'fish';
    G.award(id, id === 'fish' ? hits : 1); const f = G.save.codex.fish; f[id] = (f[id] ?? 0) + 1;
    if (f[id] === 1) { await say(ITEMS[id]!.desc); G.fame(1); if (Object.keys(f).length === 6) { const q = pickRelic(0xf15); if (q) await giveRelic(q); } }
    G.save.clock += 12;
  } finally { G.ui.endTalk(); G.busy--; }
}

// ---- joining it all up --------------------------------------------------------------------------------------------
export function initSights(): void {
  propHooks.push(async (p) => {
    const tag = p.tag ?? '';
    if (G.kind === 'under') return useUnder(p);
    if (G.kind !== 'world') return false;
    const m = /^poi(\d+)([fs]?)$/.exec(tag);
    if (!m) return false;
    const i = Number(m[1]), poi = G.map.pois[i];
    if (!poi) return false;
    if (m[2] === 'f') {
      const c = await G.ui.choose([{ t: 'Put in 10 credits', tag: 'coin', off: spent(tag) ? 'It has said enough today' : credits(10) }, { t: 'Leave it', tag: 'bye' }], 'A brass figure under glass. Its eyes are closed. A sign says MADAME SOMEHOW KNOWS.');
      if (c !== 0) return true;
      pay(10); G.d!.opened[tag] = today() + 1; G.sfx('dial'); const r = new Rng(hash32(G.seed, today() + 0xf07)); await say(`The eyes open. "${r.pick(FORTUNES)}"`);
      if (r.chance(0.6)) { const s = findSeed(r, r.pick<TipQuery>([{ law: 'garden' }, { poi: 'ruins' }, { poi: 'circus' }, { state: 'thriving', echo: 'loved' }, { law: 'gentle' }])); await say(`A card drops into the tray. On the back, in pencil: ${s}.`); mark(s, 'Written on the back of a fortune.'); }
      return true;
    }
    if (m[2] === 's') {
      const c = await G.ui.choose([{ t: 'Swing (5 credits)', tag: 'fear', off: spent(tag) ? 'The bell has been taken in for repairs' : credits(5) }, { t: 'Leave it', tag: 'bye' }], 'A hammer, a pad, and a bell a long way up.');
      if (c !== 0) return true;
      pay(5); const n = (await G.ui.open('timing', { title: 'Ring the bell', hint: 'Swing when the needle is in the band.', rounds: 1, zone: 0.12, speed: 1.9, icon: 56 })) as number;
      G.sfx(n ? 'boom' : 'hit'); G.shake(n ? 6 : 2); if (n) { G.d!.opened[tag] = today() + 1; G.award(['toy', 'record', 'sv_' + G.prof!.biome][today() % 3]!, 1); G.fame(2); await say('It rings, and goes on ringing. Somewhere a baby wakes up and is delighted.'); } else await say('It gets as far as WEAKLING. The hammer gives you a look.');
      return true;
    }
    const f = SIGHT[poi.kind];
    if (!f) return false;
    if (S.note(G.save, 'sights', poi.kind)) G.fame(1);
    await f(p, !G.d!.opened[tag], i);
    return true;
  });
  G.hooks.under.push(dressUnder);
  G.hooks.kill.push((a) => {
    if (a.tag === 'deepboss' && G.kind === 'under') {
      const q = G.deep!, d = G.d!, first = !d.opened[deepKey('boss')];
      d.opened[deepKey('boss')] = today() + 1;
      if (first) { G.fame(6 + q.depth * 4); if (q.depth > G.save.deep) { G.save.deep = q.depth; G.toast(`Deepest yet: floor ${q.depth}`, 126); } S.log(G.save, `Beat ${ENEMIES[q.boss]!.name} on floor ${q.depth} under ${G.prof!.name}.`); }
      later(1, () => { if (G.kind === 'under') { reward(); G.sfx('quest'); } });
    }
    if (G.kind === 'world' && G.save.story.blessed === `${G.seed}:${today()}` && a.def && Math.random() < 0.5) for (const [id, , lo] of a.def.drops.slice(0, 1)) G.drop(id, lo, a.x, a.y);
  });
  G.hooks.tick.push((dt) => { if (G.busy) return; tickBout(dt); if (G.kind === 'under') { vents(dt); const x = Math.floor(G.player.x / TILE / 6), y = Math.floor(G.player.y / TILE / 6); for (let i = -1; i < 2; i++) for (let j = -1; j < 2; j++) G.deep!.seen.add((x + i) * 100 + y + j); } });
  G.hooks.enter.push(() => {
    const d = G.d!, p = G.prof!; bout = null;
    S.note(G.save, 'biomes', p.biome); if (p.second) S.note(G.save, 'biomes', p.second); if (p.law) S.note(G.save, 'laws', p.law); for (const [s] of p.species) if (p.people) S.note(G.save, 'peoples', s);
    if (G.wears('pin')) for (const q of G.map.pois.filter((x) => !d.found.includes(x.tag)).slice(0, 3)) d.found.push(q.tag);
    if (d.visits === 1 && (p.law || p.second) && !p.authored) later(2.2, () => { if (G.kind === 'world' && !G.busy) G.ui.toast(p.law ? LAWS[p.law].arrive : 'Two worlds meet here, and the join is showing. It crackles when you step across.', 60); });
  });
  extraTargets.push((see) => {
    if (G.kind !== 'world' || !G.save.up.rod || G.inCombat() || G.player.moving) return;
    const p = G.player, x = p.x + p.fx * 34, y = p.y + p.fy * 28;
    if (G.map.wet(x, y) && !G.map.slickAt(x, y) && G.prof!.biome !== 'ash' && G.prof!.biome !== 'bone') see(p.x + p.fx * 20, p.y + p.fy * 20, 60, () => (G.target = { label: 'Fish here', run: () => void fish() }), 40);
  });
}

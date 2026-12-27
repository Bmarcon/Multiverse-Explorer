// The strange places: what happens when you touch them. Also everything under the ruins.
import { dist, TAU } from '../engine/math.ts';
import { Rng, hash32 } from '../engine/rng.ts';
import { ITEMS, SOUVENIRS } from '../content/items.ts';
import { ENEMIES } from '../content/enemies.ts';
import { BRAZIER_SIDE, CARRIAGES, FIRESIDE, FORTUNES, LOGS_WRECK, PLINTHS, STATUES, TRAVELLERS } from '../content/sights.ts';
import { POI_NAME } from '../content/voices.ts';
import { BIOME_INFO, LAWS, findSeed, type TipQuery } from '../world/profile.ts';
import { TILE, type Prop } from '../world/map.ts';
import { themeOf } from '../world/themes.ts';
import { dimLamps, leverUnder, underBanner } from './under.ts';
import type { Actor } from './actor.ts';
import { blast, later } from './combat.ts';
import { crewOf } from './crew.ts';
import { activeCompanion } from './folk.ts';
import { deepKey, makeFoe } from './foes.ts';
import { did } from './deeds.ts';
import { G } from './game.ts';
import { nightAt } from './ground.ts';
import { caravanStock, extraTargets, loot, propHooks, spill, version } from './interact.ts';
import { detour, enterUnder, leaveRoom, travel, wait } from './places.ts';
import { giveRelic, pickRelic } from './relics.ts';
import { lamplit } from './lodgers.ts';
import * as S from './state.ts';
import { sentence } from './surveybook.ts';
import { spy } from './surveys.ts';

const say = (t: string) => G.ui.say(null, t.replaceAll('{n}', G.save.name));
const today = () => S.day(G.save);
const spent = (tag: string) => !!G.d!.opened[tag] && G.d!.opened[tag]! > today();
const credits = (n: number) => (G.save.credits < n ? 'Short of credits' : undefined);
const pay = (n: number) => { G.save.credits -= n; G.sfx('coin'); };
const blackout = async (f: () => void | Promise<void>) => { await G.ui.fade(true, '#0b0710'); await f(); await G.ui.fade(false); };
const healUp = () => { const p = G.player; p.hp = p.maxHp; p.st = {}; G.save.energy = S.maxEnergy(G.save); G.sfx('heal'); G.addFx({ sprite: 'fx_15', x: p.x, y: p.y - 18, dur: 0.7, scale: 1.3, grow: 0.5 }); };
/** Writes a number on the dial with a reason to care about it. */
function mark(seed: number, why: string): void { const p = G.profile(seed); G.save.marks[seed] = `${p.name} · ${why}`; if (!G.save.dialled.includes(seed)) G.save.dialled.push(seed); G.toast(`World ${seed} saved to your dial`, 62); G.sfx('dial'); }
const about = (seed: number): string => { const p = G.profile(seed); return `${BIOME_INFO[p.biome].label}${p.second ? ` stitched to ${BIOME_INFO[p.second].label.toLowerCase()}` : ''}${p.law ? `, ${LAWS[p.law].label.toLowerCase()}` : ''}, ${p.people ? `about ${p.people} people` : 'nobody answering'}`; };

// ---- one function per place ------------------------------------------------------------------------------
type Sight = (p: Prop, first: boolean, i: number) => Promise<void>;
const SIGHT: Record<string, Sight> = {
  async ruins(_p, first, i) {
    const d = G.d!, tag = `poi${i}`; let deep = 0;
    while (d.opened[`u${tag}:${deep + 1}:boss`]) deep++;
    if (first) await say('Cold air comes up the steps. The middle of each tread has been worn into a shallow bowl.');
    const floors = [...new Set([deep + 1, Math.max(1, deep), 1])], c = await G.ui.choose([...floors.map((f) => ({ t: f === deep + 1 ? `Descend to floor ${f}` : `Return to floor ${f}`, tag: f === deep + 1 ? 'fear' : 'talk' })), { t: 'Stay up here', tag: 'bye' }], G.save.deep ? `Deepest floor reached · ${G.save.deep}` : 'Your breath clouds the stairwell.');
    if (c < 0 || c >= floors.length) return;
    G.sfx('door');
    await blackout(() => enterUnder(tag, i, floors[c]!));
    underBanner(floors[c]!);
  },
  async arena(p) {
    if (bout) { await say('Bout in progress'); return; }
    if (spent(p.tag!)) { await say('Fresh sand tomorrow'); return; }
    const d = G.danger, L = [{ n: 'Three rounds', stake: 15 + d * 5, w: 3, e: false }, { n: 'Five rounds · hard', stake: 40 + d * 12, w: 5, e: true }];
    const c = await G.ui.choose([...L.map((q) => ({ t: `${q.n} · stake ${q.stake}, payout ${q.stake * 3}`, tag: 'fear', off: credits(q.stake) })), { t: 'Sit this one out', tag: 'bye' }], 'A bell, a ring of chalk, a slate of odds. As you lean in, the chalk adds your name.');
    if (c < 0 || c > 1) return;
    pay(L[c]!.stake); startBout(p, L[c]!.w, L[c]!.stake, L[c]!.e);
  },
  async balloon(p, first) {
    const d = G.d!, spots = G.map.pois.filter((q) => d.found.includes(q.tag) && q.tag !== p.tag).slice(0, 5);
    const c = await G.ui.choose([{ t: 'Rise and map the area', tag: 'ask', off: first ? undefined : 'Already mapped' }, ...(G.map.buildings.length ? [{ t: 'Fly to town', tag: 'talk' }] : []), ...spots.map((q) => ({ t: `Fly to the ${POI_NAME[q.kind]}`, tag: 'talk' })), { t: 'Keep both feet down', tag: 'bye' }], 'A note stitched to the basket. “Take her up. She knows the way home better than you do.”');
    if (c === 0) {
      d.opened[p.tag!] = 1;
      await blackout(async () => { d.seen = 'f'.repeat((S.SEEN_W * S.SEEN_W) / 4); for (const q of G.map.pois) if (!d.found.includes(q.tag)) d.found.push(q.tag); });
      await say(`From above, ${G.prof!.name} looks ${['small enough to carry', 'like a dog asleep on its side', 'freshly washed', 'like a few lamps afloat in the dark'][G.seed % 4]}. You sketch every turn.`);
      G.toast('Full map revealed', 43); return;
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
    const c = await G.ui.choose([{ t: 'Leave 1 healing herb', tag: 'gift', off: S.count(G.save, 'herb') ? undefined : 'No herbs' }, { t: you ? 'Copy the pose' : 'Pay your respects', tag: 'talk' }, { t: 'Move on', tag: 'bye' }]);
    if (c === 0) { S.take(G.save, 'herb', 1); G.d!.opened[p.tag! + 'f'] = today() + 1; for (const q of G.people) S.addRel(S.mem(G.d!, q.id), 4); await say('A small green offering in a crack in the stone. It shows from quite a way off.'); G.toast('People here will think a bit better of you', 44); }
    if (c === 1) { G.d!.opened[p.tag! + 'f'] = today() + 1; if (you) { await say('Chin up. Wrong elbow. Whoever held that pose earned the pedestal.'); G.player.hp = G.player.maxHp; } else await say('For a moment the tilt of the light makes it look mutual.'); }
  },
  async skull(p, first) {
    if (!first) { await say('Whatever’s in there has gone back to sleep.'); return; }
    const c = await G.ui.choose([{ t: 'Climb through the socket', tag: 'fear' }, { t: 'Listen at the bone', tag: 'ask' }, { t: 'Leave it sleeping', tag: 'bye' }], 'A skull large enough to live in. A lamp shines behind one empty eye.');
    if (c === 0) {
      G.d!.opened[p.tag!] = 1;
      await say('A bed tucked between two teeth. A kettle on a stone. The rug moves, and you see the legs.');
      for (let i = 0; i < 3 + (G.danger > 5 ? 1 : 0); i++) { const a = (i / 4) * TAU, f = G.map.nearestFree(p.x + Math.cos(a) * 110, p.y + 60 + Math.sin(a) * 60, 9), q = makeFoe(i === 0 ? 'ribspider' : 'skelhound', f.x, f.y, { tag: 'skull', elite: i === 0 }); q.aggro = true; q.cd = 1 + i * 0.3; G.addFx({ sprite: 'fx_13', x: f.x, y: f.y - 6, dur: 0.5, scale: 1, grow: 0.5 }); }
      later(0.4, () => spill([...loot(p.tag!, 2), { id: 'sv_bone', n: 1 }], p.x, p.y + 10)); G.fame(3);
    }
    if (c === 1) {
      G.d!.opened[p.tag!] = 1;
      const s = findSeed(new Rng(hash32(G.seed, 0x5c11)), [{ poi: 'ruins', maxDanger: 9 }, { law: 'giants' }, { biome: 'bone', minRich: 1.2 }, { law: 'bounty' }][G.seed % 4]! as TipQuery);
      await say(`The jaw shifts. A number works its way up through the bone. ${s}.`); mark(s, 'A sleeping giant spoke this number.');
    }
  },
  async wreck(p, first) {
    if (!first) { await say('The hold smells of oranges and wet rope.'); return; }
    G.d!.opened[p.tag!] = 1;
    await say(`A legible entry. ${LOGS_WRECK[G.seed % LOGS_WRECK.length]}`);
    const c = await G.ui.choose([{ t: 'Force the cabin and risk a fight', tag: 'fear' }, { t: 'Gather what’s afloat', tag: 'talk' }]);
    if (c === 0) { spill([...loot(p.tag!, 2), { id: 'sv_drowned', n: 1 }], p.x, p.y + 12); for (let i = 0; i < 2; i++) { const f = G.map.nearestFree(p.x - 70 + i * 140, p.y + 80, 9), q = makeFoe(i ? 'urchin' : 'angler', f.x, f.y); q.aggro = true; q.cd = 1.2; } G.sfx('break'); } else spill(loot(p.tag!, 1), p.x, p.y + 12);
    G.fame(2);
  },
  async train(p, first) {
    const v = CARRIAGES[G.seed % CARRIAGES.length]!;
    if (first) {
      await say(`Lights in the windows. No rails under the wheels. ${v.t}`);
      const c = await G.ui.choose([{ t: v.a, tag: 'heart' }, { t: v.b, tag: 'talk' }]);
      G.d!.opened[p.tag!] = 1;
      await say(c === 0 ? v.ra : v.rb); const g = c === 0 ? v.ga : v.gb; if (g) G.award(g[0], g[1]); G.fame(2);
    }
    const next = findSeed(new Rng(hash32(G.seed, 0x7a11)), { poi: 'train' }), q = G.profile(next);
    const c = await G.ui.choose([{ t: `Ride to ${q.name}`, tag: 'ask', off: detour.f(next) }, { t: 'Get off now', tag: 'bye' }], 'A bell rings up front. You feel the floor begin to pull away.');
    if (c === 0) { mark(next, 'Next stop on a railway without tracks.'); later(0.1, () => void travel(next)); }
  },
  async circus(p) {
    const s = G.save, c = await G.ui.choose([{ t: 'Find the pea · 10 credits', tag: 'coin', off: credits(10) ?? (spent(p.tag! + 'g') ? 'Dealer at lunch' : undefined) }, { t: 'Watch the show', tag: 'talk', off: spent(p.tag!) ? 'Next show tomorrow' : undefined }, { t: 'Leave the tent', tag: 'bye' }], 'Sawdust underfoot. A tiny orchestra trying to agree on one note.');
    if (c === 0) {
      let pot = 10; pay(10);
      for (;;) {
        const at = Math.floor(Math.random() * 3), tell = Math.random() < 0.62 ? at : Math.floor(Math.random() * 3);
        const k = await G.ui.choose([{ t: 'Left cup', tag: 'ask' }, { t: 'Middle cup', tag: 'ask' }, { t: 'Right cup', tag: 'ask' }], `A flash of green. You think it went ${['on the left', 'in the middle', 'on the right'][tell]}.`);
        if (k !== at) { G.sfx('uiBad'); await say(`The pea was ${['on the left', 'in the middle', 'on the right'][at]}. “Nearly,” says the dealer, already sweeping up.`); break; }
        pot *= 2; G.sfx('coin');
        const m = await G.ui.choose([{ t: `Bank ${pot} credits`, tag: 'coin' }, { t: `Risk it for ${pot * 2}`, tag: 'fear', off: pot >= 320 ? 'House limit reached' : undefined }], 'A green pea sits in a neat ring of sweat.');
        if (m !== 1) { G.gain('credits', pot); if (pot >= 160) { G.fame(4); await say('“You,” he says with real respect, “can go and watch the show.”'); G.d!.opened[p.tag! + 'g'] = today() + 3; } break; }
      }
    }
    if (c === 1) { G.d!.opened[p.tag!] = today() + 1; s.clock += 60; healUp(); await say(['The trapeze artist lets go. She stays up. From somewhere in the rafters comes a very small “Help.”', 'A lion coaxes a man through a hoop. They split the reward.', 'A clown takes off a mask. The clown underneath takes off a smaller mask. You lose count at eight.', 'The strongman lifts the first row. A child up there drops a bun. He catches that too.'][(G.seed + today()) % 4]!); const a = activeCompanion(); if (a?.mem) { S.addRel(a.mem, 5); a.say('Please tell me there’s an encore.', 2.4, 44); } }
  },
  async observatory(p) {
    if (spent(p.tag!)) { await say('Fog on the lens. Try again tomorrow.'); return; }
    const r = new Rng(hash32(G.seed, today() * 31 + 7)), spied = spy(), near = Array.from({ length: 3 }, () => Math.max(1, G.seed + r.int(-60, 60) || 5)).filter((s, i, l) => s !== G.seed && s !== G.save.zero && l.indexOf(s) === i);
    const c = await G.ui.choose([...near.map((s) => ({ t: `${s} · ${about(s)}`, tag: 'ask' })), ...(spied ? [{ t: `Look for “${sentence(spied.q.of).toLowerCase().slice(0, 48)}…”`, tag: 'quest' }] : []), { t: 'Leave the eyepiece', tag: 'bye' }], 'Through the glass, numbers hung like stars. One has a cloud moving across it.');
    if (spied && c === near.length) { G.d!.opened[p.tag!] = today() + 1; await say('You think about it as hard as you can and turn the wheel. The glass goes past it, stops, and comes back.'); mark(spied.n, 'Fits what the survey desk asked for'); return; }
    if (c < 0 || c >= near.length) return;
    G.d!.opened[p.tag!] = today() + 1; mark(near[c]!, `Telescope reading · ${about(near[c]!)}`);
  },
  async clock(p) {
    const H = [6.2, 12, 18.4, 0], c = await G.ui.choose([{ t: 'Wind to dawn', tag: 'ask' }, { t: 'Noon', tag: 'ask' }, { t: 'Dusk', tag: 'ask' }, { t: 'Midnight', tag: 'fear' }, { t: 'Leave the hands', tag: 'bye' }], G.law('night') || G.law('noon') ? 'Painted hands. Someone’s scratched NICE TRY under the six.' : 'The hands move easily. So, you notice, does the sky.');
    if (c < 0 || c > 3) return;
    if (G.law('night') || G.law('noon')) { await say('The sky holds fast. The handles won’t turn.'); return; }
    const dh = ((H[c]! - G.hour + 24) % 24) || 24;
    await blackout(() => { G.save.clock += dh * 60; }); G.sfx('quest'); G.toast(['Dawn', 'Noon', 'Dusk', 'Midnight'][c]!, 53);
    if (!G.d!.opened[p.tag!]) { G.d!.opened[p.tag!] = 1; G.award('watch', 1); await say('A small parcel drops through the works, exactly eleven minutes late.'); }
  },
  async treehouse(p, first) {
    const c = await G.ui.choose([{ t: 'Ask for a bed until morning', tag: 'heart' }, { t: 'Ask to trade', tag: 'coin' }, { t: 'Ask about the neighbours', tag: 'ask', off: spent(p.tag! + 'a') ? 'Already asked today' : undefined }, { t: 'Step away', tag: 'bye' }], first ? 'You knock. Something knocks back at knee height. “Wipe your feet, both of them.”' : 'A crack of warm light. Somebody’s burning toast.');
    G.d!.opened[p.tag!] ??= 1;
    if (c === 0) { await blackout(() => { const dh = ((7 - G.hour + 24) % 24) || 24; if (!G.law('night') && !G.law('noon')) G.save.clock += dh * 60; healUp(); }); await say(first ? 'You wake under a patchwork of very small blankets. A loose button has been sewn back on.' : 'You sleep right through the breakfast bell.'); if (first) G.award('bread', 2); }
    if (c === 1) await G.ui.open('shop', { stock: [{ id: 'bread', n: 6, price: 8 }, { id: 'tea', n: 3, price: 12 }, { id: 'medgel', n: 3, price: 24 }, { id: 'herb', n: 10, price: 5 }, { id: 'sv_' + G.prof!.biome, n: 4, price: 24 }, ...(G.save.story.pets ? [] : [{ id: 'egg', n: 1, price: 180 }])], factor: 1, who: 'Behind the round door', buys: true, seed: G.seed, id: 'tree' });
    if (c === 2) { G.d!.opened[p.tag! + 'a'] = today() + 1; const q = G.people.filter((x) => !S.mem(G.d!, x.id).dead); if (!q.length) await say('“Neighbours?” The voice waits a long time. “We’ve still got all their cups.”'); else { const w = q[(G.seed + today()) % q.length]!; await say(`“${w.name}? ${{ warm: 'Leaves milk out. We don’t drink milk. We’d miss it.', bitter: 'Kicked the tree once. Came back to apologise when nobody was looking.', greedy: 'Counts the spoons. Bring a bright one.', timid: 'Hums in the dark and goes in anyway.', curious: 'Asks how the roots work. Likes a book.', proud: 'Ask for help. Don’t offer payment.', joker: 'Laughs when the question gets too close.', paranoid: 'Say your name before you knock. Saves a lot of bolts.', devout: 'Prays for rain on our side of the hill.', loyal: 'Remembers birthdays. Won’t tell us when theirs is.' }[w.traits[0]] ?? 'Wipes both feet.'}” says the voice.`); S.addRel(S.mem(G.d!, w.id), 6); G.toast(`You know ${w.name} a little better`, 44); } }
  },
  async dish(p) {
    if (spent(p.tag!)) { await say('Just the patter of grit against the dish.'); return; }
    const hits = (await G.ui.open('tune', { title: 'Tune the receiver', hint: 'Make your wave lie on top of the grey one.', icon: 251 })) as number;
    G.d!.opened[p.tag!] = today() + 2;
    if (!hits) { await say('Whale song. A score at half-time. Someone whispering, “Am I on?”'); return; }
    const r = new Rng(hash32(G.seed, today() + 0xd15)), Q: [TipQuery, string][] = hits >= 3 ? [[{ poi: 'ruins', minRich: 1.3 }, '“Stairs open again. Bring a coat and a big bag.”'], [{ law: 'bounty' }, 'A miner laughing between shovelfuls. “Two for every one!”'], [{ poi: 'vault', minRich: 1.4 }, 'A vault keeper rehearsing a combination under their breath.']] : [[{ state: 'thriving' }, 'Dance music. “Plenty of room, bring your friends.”'], [{ poi: 'market' }, 'A market caller trying to get a bid on a hat.'], [{ res: 'rift' }, 'A crystal singing in tune with the gun.']];
    const [q, t] = r.pick(Q), s = findSeed(r, q); await say(`A voice breaks through. ${t}`); mark(s, t);
  },
  async arch(p, first) {
    const to = findSeed(new Rng(hash32(G.seed, 0xa7c4)), { poi: 'arch' }), n = ((G.save.story.walk as number) ?? 0);
    if (first) { G.d!.opened[p.tag!] = 1; await say('Beyond the crystal the shadows fall the other way.'); }
    const c = await G.ui.choose([{ t: `Cross to world ${to}`, tag: 'ask', off: detour.f(to) }, { t: 'Stay here', tag: 'bye' }], n ? `Crossings since home · ${n}. Your seams are beginning to glow.` : 'The arches make one long road. Nobody’s found the end.');
    if (c !== 0) return;
    G.save.story.walk = n + 1; mark(to, 'Far side of a crystal arch.');
    if ((n + 1) % 5 === 0) { const r = pickRelic(n, 0xa7); if (r) await giveRelic(r); else G.award('null', 1); } else if ((n + 1) % 2 === 0) G.award('rift', 1);
    later(0.1, () => void travel(to));
  },
  async fireside(p) {
    if (spent(p.tag!)) { await say('Just embers. Enough talk for tonight.'); return; }
    const c = await G.ui.choose([{ t: 'Take a seat', tag: 'heart' }, { t: 'Warm your hands and go', tag: 'bye' }], 'A circle of logs. The fire’s been built up for whoever comes next.');
    if (c !== 0) return;
    await fireside(); G.d!.opened[p.tag!] = today() + 1; did(G.save, G.seed, 'camp');
  },
  async market(p) {
    const r = new Rng(hash32(G.seed, 0x3a7 + today())), rare = r.sample(SOUVENIRS.filter((x) => x !== 'sv_' + G.prof!.biome), 3), id = pickRelic(G.seed, 0x3a), cost = 380 + G.danger * 30;
    const c = await G.ui.choose([{ t: 'Browse the stall', tag: 'coin' }, ...(id && !G.d!.opened[p.tag! + 'r'] ? [{ t: `Buy the hidden box · ${cost} credits`, tag: 'ask', off: credits(cost) }] : []), { t: 'Keep moving', tag: 'bye' }], 'A row of objects from a dozen worlds. Under the table, a box with its price facing the seller.');
    if (c === 0) await G.ui.open('shop', { stock: [...caravanStock(), ...rare.map((x) => ({ id: x, n: r.int(2, 4), price: ITEMS[x]!.price })), ...(r.chance(0.35) && !G.save.story.pets ? [{ id: 'egg', n: 1, price: 220 }] : []), { id: 'rift', n: 3, price: 30 }], factor: 1, who: 'Travelling market', buys: true, portrait: 'corvid1', seed: G.seed, id: 'market' });
    if (c === 1 && id && !G.d!.opened[p.tag! + 'r']) { pay(cost); G.d!.opened[p.tag! + 'r'] = 1; await say('“All sales final.” The seller lets out a breath. “Especially that one.”'); await giveRelic(id); }
  },
  async hand(p) {
    if (spent(p.tag!)) { await say('A closed fist. Try again tomorrow.'); return; }
    const s = G.save, gifts = s.bag.filter((x) => x && ITEMS[x.id]!.kind === 'gift').length;
    const c = await G.ui.choose([{ t: 'Offer your cheapest gift', tag: 'gift', off: gifts ? undefined : 'No gifts in your bag' }, { t: 'Give about 40% of your current health', tag: 'fear' }, { t: 'Offer 1 null shard', tag: 'fear', off: S.count(s, 'null') ? (G.d!.opened[p.tag! + 'r'] ? 'Shard already offered' : undefined) : 'No null shard' }, { t: 'Shake hands and go', tag: 'bye' }], 'A palm the size of a cart. A hollow in the middle where a good many things have rested.');
    if (c === 3 || c < 0) { if (c === 3) await say('A firm handshake. Extremely good control for the size of those fingers.'); return; }
    G.d!.opened[p.tag!] = today() + 1; G.sfx('level');
    if (c === 0) { const x = s.bag.filter((q): q is S.Slot => !!q && ITEMS[q.id]!.kind === 'gift').sort((a, b) => ITEMS[a.id]!.price - ITEMS[b.id]!.price)[0]!; S.take(s, x.id, 1); s.story.blessed = `${G.seed}:${today()}`; healUp(); await say(`The stone closes round the ${ITEMS[x.id]!.name.toLowerCase()}. You stand a little straighter. Something gleams in the dust.`); G.toast('Chance of extra drops here today', 53); }
    if (c === 1) { G.player.hp = Math.max(1, Math.round(G.player.hp * 0.6)); G.buffs.stim = 240; await say('A red line crosses the palm. Your pulse races to get ahead of it.'); G.toast('You’re faster for four minutes', 56); }
    if (c === 2) { S.take(s, 'null', 1); G.d!.opened[p.tag! + 'r'] = 1; const id = pickRelic(G.seed, 0x4a); await say('The fingers close over the little hole in the world. When they open there’s something in its place.'); if (id) await giveRelic(id); else spill([{ id: 'rift', n: 5 }, { id: 'alloy', n: 5 }], p.x, p.y + 10); }
  },
};

/** A quiet conversation with whoever is travelling with you. */
export async function fireside(): Promise<void> {
  const a = activeCompanion(), s = G.save;
  await blackout(() => { healUp(); if (!G.law('night') && !G.law('noon') && !G.night) s.clock += (((20 - G.hour + 24) % 24) || 0.5) * 60; });
  if (!a?.person || !a.mem) { await say(TRAVELLERS[(G.seed + today()) % TRAVELLERS.length]!); return; }
  const c = crewOf(a), told = JSON.parse((s.story['fire:' + (c ? `${c.seed}:${c.id}` : a.person.id)] as string) ?? '[]') as number[];
  const L = FIRESIDE.map((t, i) => ({ t, i })).filter(({ t, i }) => !told.includes(i) && (!t.trait || a.person!.traits.includes(t.trait as never)));
  const q = L.find(({ t }) => t.trait) ?? L[0], who = { name: a.person.name, portrait: a.person.portrait, pitch: a.person.pitch, actor: a };
  if (!q) { await G.ui.say(who, 'I think you know all my stories. Sit anyway?'); S.addRel(a.mem, 3); return; }
  await G.ui.say(who, q.t.t);
  const k = await G.ui.choose([{ t: q.t.a, tag: 'heart' }, { t: q.t.b, tag: 'talk' }]);
  await G.ui.say(who, k === 0 ? q.t.ra : q.t.rb, { emote: 44 });
  S.addRel(a.mem, k === 0 ? q.t.ka : q.t.kb); told.push(q.i); s.story['fire:' + (c ? `${c.seed}:${c.id}` : a.person.id)] = JSON.stringify(told);
  G.toast(`${a.person.name} trusts you more`, 44);
}

// ---- the ring ------------------------------------------------------------------------------------------------
let bout: { duel?: boolean; x: number; y: number; tag: string; wave: number; of: number; stake: number; hard: boolean; foes: Actor[]; t: number } | null = null;
G.hooks.end.push(() => { bout = null; });
/** Whose music you can hear from here, if it isn’t the world’s own. */
export function bandstand(): string | null {
  if (G.kind === 'garage' || G.kind === 'citadel') return null; if (G.boss && !G.boss.def?.hush) return 'boss'; if (G.kind !== 'world') return null; if (bout) return 'arena';
  if (G.inCombat() || G.d?.flags.quiet) return null; const p = G.player; return G.map.pois.some((q) => q.kind === 'circus' && dist(p.x, p.y, q.x, q.y) < 230) ? 'circus' : null;
}
export function startBout(p: Prop, of: number, stake: number, hard: boolean, duel = false): void { bout = { duel, x: p.x, y: p.y + 70, tag: p.tag!, wave: 0, of, stake, hard, foes: [], t: 1.2 }; G.sfx('quest'); G.ui.banner(duel ? 'En garde' : 'First bell', duel ? 'Just the two of you. Stay inside the chalk.' : `Win ${of} rounds. Stay inside the chalk.`); }
function tickBout(dt: number): void {
  const b = bout; if (!b) return;
  if (G.kind !== 'world' || G.dead) { bout = null; return; }
  if (dist(G.player.x, G.player.y, b.x, b.y) > 420) { for (const f of b.foes) f.gone = true; bout = null; G.d!.opened[b.tag] = today() + 1; G.toast('You left the ring, so you’ve lost your stake', 47); return; }
  if (b.foes.some((f) => !f.dead && !f.gone)) return;
  b.t -= dt; if (b.t > 0) return;
  if (b.wave >= b.of) {
    bout = null; G.d!.opened[b.tag] = today() + 1;
    G.drop('credits', b.stake * 3, b.x, b.y); spill(loot(b.tag, b.hard ? 3 : 2), b.x, b.y); G.fame(b.hard ? 14 : 6); G.sfx('level'); G.ui.banner('Final bell', b.hard ? 'They’ll remember that bout' : 'Winnings paid');
    if (b.hard && !G.save.codex.sights.includes('champion')) { S.note(G.save, 'sights', 'champion'); const id = pickRelic(0xa4e); if (id) { G.busy++; void giveRelic(id).finally(() => { G.ui.endTalk(); G.busy--; }); } }
    return;
  }
  b.wave++; b.t = 1.4;
  const w = BIOME_INFO[G.prof!.biome].wild, n = 2 + Math.floor(b.wave / 2) + (G.danger > 5 ? 1 : 0), pool = b.hard ? [...w, 'raider', 'gunner', 'gearling'] : w;
  b.foes = Array.from({ length: n }, (_, i) => { const a = (i / n) * TAU + b.wave, q = G.map.nearestFree(b.x + Math.cos(a) * 130, b.y + Math.sin(a) * 90, 9), f = makeFoe(pool[(i + b.wave) % pool.length]!, q.x, q.y, { tag: 'arena', elite: b.hard && i === 0 && b.wave > 2 }); f.aggro = true; f.cd = 0.8 + i * 0.3; G.addFx({ sprite: 'fx_13', x: q.x, y: q.y - 6, dur: 0.4, scale: 0.9, grow: 0.5 }); return f; });
  if (b.duel) { for (const f of b.foes) f.gone = true; const q = G.map.nearestFree(b.x + 110, b.y, 9), f = makeFoe('raider', q.x, q.y, { tag: 'arena', elite: true }); f.maxHp = f.hp = Math.round(f.maxHp * 2.2); f.aggro = true; f.cd = 1.2; b.foes = [f]; }
  if (b.wave > 1) G.toast(`Round ${b.wave}/${b.of}`, 52);
}

// ---- below ---------------------------------------------------------------------------------------------------
function dressUnder(): void {
  const q = G.deep!, m = G.map, d = G.d!;
  for (const p of m.props) if (p.tag && (p.kind === 'chest' || p.kind === 'node' || /^(lever|brazier|sealed|lore)/.test(p.tag))) {
    const k = deepKey(p.tag);
    if (p.kind === 'node') { if (d.opened[k]! > today()) m.removeProp(p); continue; }
    if (p.kind === 'chest') { m.byTag.delete(p.tag); p.tag = k; m.byTag.set(k, p); if (d.opened[k]) { p.sprite = 'pr_common_3'; p.label = undefined; } continue; }
    if (/^lever/.test(p.tag) && d.opened[k]) { p.label = undefined; p.light = { r: 110, c: '#66ffe3', dy: -20 }; }
    if (p.tag === 'sealed') { if (d.opened[k]) p.sprite = 'pr_common_3'; else { p.label = 'Chest with three flames'; p.kind = 'use'; } }
    if (/^brazier/.test(p.tag) && d.opened[deepKey('sealed')]) { p.label = undefined; p.light = { r: 130, c: '#ff9a4a', dy: -34, flicker: true }; }
  }
  if (gateOpen()) openGate(true);
  if (d.opened[deepKey('boss')]) reward();
  void q;
}
const gateOpen = () => Array.from({ length: G.deep!.levers }, (_, i) => i).every((i) => G.d!.opened[deepKey('lever' + i)]);
function openGate(quiet = false): void { for (const p of G.map.props) if (!p.gone && /^gate/.test(p.tag ?? '')) { G.map.removeProp(p); if (!quiet) G.sparks(p.x, p.y - 20, 14, '#8a8098', 90); } if (!quiet) { G.shake(8); G.sfx('door'); G.toast('Stone slides against stone', 56); } }
function reward(): void {
  const m = G.map, { x, y } = m.centre, d = G.d!, k = deepKey('reliquary'), q = G.deep!;
  if (!m.byTag.get(k)) m.add({ sprite: d.opened[k] ? 'pr_common_3' : `pr_${themeOf(G.prof!).id}_14`, x, y: y - 40, bw: 44, bh: 18, kind: 'use', tag: k, label: d.opened[k] ? undefined : 'Reliquary', light: { r: 130, c: '#ffd36b', dy: -20 } });
  if (!m.byTag.get('down')) { m.add({ sprite: 'pr_extra_15', x: x + 90, y: y + 34, bw: 0, bh: 0, floor: true, kind: 'use', tag: 'down', label: `Descend to floor ${q.depth + 1}`, light: { r: 60, c: '#4fe8d0', dy: -20 } }); m.add({ sprite: 'pr_extra_14', x: x - 90, y: y + 34, bw: 44, bh: 16, kind: 'use', tag: 'up', label: 'Return to the surface', light: { r: 120, c: '#fff0cc', dy: -30 } }); }
  for (const p of m.props) if (p.bw && !p.gone && (p.tag === 'up' || p.tag === k)) m.block(p);
  const f = m.nearestFree(G.player.x, G.player.y, 8); G.player.x = f.x; G.player.y = f.y;
}
async function useUnder(p: Prop): Promise<boolean> {
  const q = G.deep!, d = G.d!, tag = p.tag ?? '', k = deepKey(tag);
  if (tag === 'up') { await blackout(() => { G.busy--; leaveRoom(); G.busy++; }); return true; }
  if (tag === 'down') { const n = q.depth + 1; await blackout(() => enterUnder(q.poi, q.pi, n)); G.ui.banner(`${themeOf(G.prof!).name} · floor ${n}`, n === 10 ? 'The stone marked nine is blank' : ['Frost on the walls', 'Older brickwork', 'Your steps grow faint', 'Beyond the last survey'][n % 4]); return true; }
  if (/^lever/.test(tag)) {
    if (!p.label) return true;
    if (leverUnder()) { await say('It’s under three feet of water, and so is your arm. Wait for the tide to go out.'); return true; }
    dimLamps(); d.opened[k] = 1; p.label = undefined; p.light = { r: 110, c: '#66ffe3', dy: -20 }; G.sfx('upgrade'); G.sparks(p.x, p.y - 14, 16, '#4fe8d0', 80, -20);
    const n = Array.from({ length: q.levers }, (_, i) => i).filter((i) => d.opened[deepKey('lever' + i)]).length;
    if (n >= q.levers) openGate(); else G.toast(`Stones pressed · ${n}/${q.levers}`, 56);
    return true;
  }
  if (tag === 'gate1') { await say(`Sockets in the door · ${q.levers}. Look for matching stones in the other rooms.`); return true; }
  if (tag === 'sealed') { if (!d.opened[k]) await say(`Three flames on the lid. Light ${BRAZIER_SIDE[q.order[0]!]} first, then ${BRAZIER_SIDE[q.order[1]!]}, then ${BRAZIER_SIDE[q.order[2]!]}.`); return true; }
  if (/^brazier/.test(tag)) {
    if (!p.label) return true;
    const n = p.data!.brazier as number, all = [0, 1, 2].map((i) => G.map.byTag.get('brazier' + i)!);
    p.light = { r: 130, c: '#ff9a4a', dy: -34, flicker: true }; p.label = undefined; G.sfx('burn', p.x, p.y); q.lit.push(n);
    if (q.order[q.lit.length - 1] !== n) { q.lit = []; later(0.5, () => { for (const b of all) { b.light = undefined; b.label = 'Light brazier'; } G.sfx('quiet'); G.toast('Wrong order. Something heard that.', 47); for (let i = 0; i < 2; i++) { const f = G.map.nearestFree(p.x + (i ? 70 : -70), p.y + 60, 9), e = makeFoe('shadeling', f.x, f.y); e.aggro = true; G.addFx({ sprite: 'fx_6', x: f.x, y: f.y - 14, dur: 0.6, scale: 1, grow: 0.5 }); } }); return true; }
    if (q.lit.length === 3) { const c = G.map.byTag.get('sealed')!; d.opened[deepKey('sealed')] = 1; c.sprite = 'pr_common_3'; c.label = undefined; G.sfx('open'); G.worked(4); spill([...loot('poi9' + q.depth, 3), { id: 'cell', n: 1 }], c.x, c.y + 8); G.fame(3); }
    return true;
  }
  if (/^lore/.test(tag)) { const i = (G.seed + q.depth * 3 + q.pi) % PLINTHS.length; await say(PLINTHS[i]!); if (S.note(G.save, 'sights', 'plinth' + i)) { G.fame(2); S.log(G.save, `Under ${G.prof!.name}. “${PLINTHS[i]!}”`); const n = G.save.codex.sights.filter((x) => x.startsWith('plinth')).length; G.toast(`Plinths read · ${n}/${PLINTHS.length}`, 127); if (n === PLINTHS.length) { const r = pickRelic(0x911); if (r) await giveRelic(r); } } return true; }
  if (tag === 'rest') { healUp(); const a = activeCompanion(); if (a && !d.opened[k]) { d.opened[k] = 1; await fireside(); } else await say('Someone’s kept a coal alive under the ash. You sit until your fingers uncurl.'); return true; }
  if (tag === deepKey('reliquary')) {
    if (!p.label) return true;
    d.opened[tag] = 1; p.sprite = 'pr_common_3'; p.label = undefined; G.sfx('open'); G.worked(6);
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
    const hits = (await G.ui.open('reel', { title: 'A bite!', hint: 'Hold to wind in, let go to give it line. Stay on the fish.', pull: 0.8 + Math.random() * 0.5 + (nightAt(G.player) ? 0.15 : 0), size: frog ? 0.42 : 0.3, icon: 115 })) as number;
    if (!hits) { await say('You reel in a very clean hook.'); return; }
    const r = Math.random() * (frog ? 0.75 : 1) * (lamplit() ? 0.62 : 1), night = nightAt(G.player), id = hits >= 3 && r < 0.07 ? 'goldfish' : hits >= 3 && (night || G.prof?.hush) && r < 0.24 ? 'ghostfish' : hits >= 2 && r < 0.4 ? (Math.random() < 0.5 ? 'oddfish' : 'eel') : r > 0.93 && !frog ? 'boot' : 'fish';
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
      const c = await G.ui.choose([{ t: 'Feed in 10 credits', tag: 'coin', off: spent(tag) ? 'No more readings today' : credits(10) }, { t: 'Step back', tag: 'bye' }], 'MADAME SOMEHOW. The brass eyelids are closed. One finger taps the coin slot.');
      if (c !== 0) return true;
      pay(10); G.d!.opened[tag] = today() + 1; G.sfx('dial'); const r = new Rng(hash32(G.seed, today() + 0xf07)); await say(`Her eyes click open. “${r.pick(FORTUNES)}”`);
      if (r.chance(0.6)) { const s = findSeed(r, r.pick<TipQuery>([{ law: 'garden' }, { poi: 'ruins' }, { poi: 'circus' }, { state: 'thriving', echo: 'loved' }, { law: 'gentle' }])); await say(`A pencilled number on the back of the card. ${s}.`); mark(s, 'Madame Somehow’s handwriting.'); }
      return true;
    }
    if (m[2] === 's') {
      const c = await G.ui.choose([{ t: 'Take a swing · 5 credits', tag: 'fear', off: spent(tag) ? 'Bell under repair' : credits(5) }, { t: 'Put it down', tag: 'bye' }], 'A mallet with a polished grip. A brass bell several ambitions overhead.');
      if (c !== 0) return true;
      pay(5); const n = (await G.ui.open('timing', { title: 'Ring the bell', hint: 'Swing as the needle enters the band.', rounds: 1, zone: 0.12, speed: 1.9, icon: 56 })) as number;
      G.sfx(n ? 'boom' : 'hit'); G.shake(n ? 6 : 2); if (n) { G.d!.opened[tag] = today() + 1; G.award(['toy', 'record', 'sv_' + G.prof!.biome][today() % 3]!, 1); G.fame(2); await say('The bell rings. Somewhere in the tent a baby laughs itself breathless.'); } else await say('The marker crawls up to PROMISING and falls back to TRY AGAIN.');
      return true;
    }
    const f = SIGHT[poi.kind];
    if (!f) return false;
    if (poi.alt && await version.f(p, poi, !G.d!.opened[tag])) return true;
    if (S.note(G.save, 'sights', poi.kind)) G.fame(1);
    await f(p, !G.d!.opened[tag], i);
    return true;
  });
  G.hooks.under.push(dressUnder);
  G.hooks.kill.push((a) => {
    if (a.tag === 'deepboss' && G.kind === 'under') {
      const q = G.deep!, d = G.d!, first = !d.opened[deepKey('boss')];
      d.opened[deepKey('boss')] = today() + 1;
      if (first) { G.fame(6 + q.depth * 4); if (q.depth > G.save.deep) { G.save.deep = q.depth; G.toast(`New depth · floor ${q.depth}`, 126); } S.log(G.save, `Beat ${ENEMIES[q.boss]!.name} beneath ${G.prof!.name}, floor ${q.depth}.`); }
      later(1, () => { if (G.kind === 'under') { reward(); G.sfx('quest'); } });
    }
    if (G.kind === 'world' && G.save.story.blessed === `${G.seed}:${today()}` && a.def && Math.random() < 0.5) for (const [id, , lo] of a.def.drops.slice(0, 1)) G.drop(id, lo, a.x, a.y);
  });
  G.hooks.tick.push((dt) => { if (G.busy) return; tickBout(dt); if (G.kind === 'under') { vents(dt); const x = Math.floor(G.player.x / TILE / 6), y = Math.floor(G.player.y / TILE / 6); for (let i = -1; i < 2; i++) for (let j = -1; j < 2; j++) G.deep!.seen.add((x + i) * 100 + y + j); } });
  G.hooks.enter.push(() => {
    const d = G.d!, p = G.prof!; bout = null;
    S.note(G.save, 'biomes', p.biome); if (p.second) S.note(G.save, 'biomes', p.second); if (p.law) S.note(G.save, 'laws', p.law); for (const [s] of p.species) if (p.people) S.note(G.save, 'peoples', s);
    if (G.wears('pin') && !G.resumed) for (const q of G.map.pois.filter((x) => !d.found.includes(x.tag)).slice(0, 3)) d.found.push(q.tag);
    if (d.visits === 1 && !G.resumed && (p.law || p.second) && !p.authored) later(2.2, () => { if (G.kind === 'world' && !G.busy) G.ui.toast(p.law ? LAWS[p.law].arrive : 'Two worlds are stitched together here. The ground changes halfway through a step.', 60); });
  });
  extraTargets.push((see) => {
    if (G.kind !== 'world' || !G.save.up.rod || G.inCombat() || G.player.moving) return;
    const p = G.player, x = p.x + p.fx * 34, y = p.y + p.fy * 28;
    if (G.map.wet(x, y) && !G.map.slickAt(x, y) && G.prof!.biome !== 'ash' && G.prof!.biome !== 'bone') see(p.x + p.fx * 20, p.y + p.fy * 20, 60, () => (G.target = { label: 'Cast a line', run: () => void fish() }), 40);
  });
}

// The Citadel: one permanent place between the numbers, where everybody is from somewhere else.
import { Rng, hash32 } from '../engine/rng.ts';
import { ITEMS } from '../content/items.ts';
import { G } from '../game/game.ts';
import { propHooks } from '../game/interact.ts';
import { CITADEL, wait } from '../game/places.ts';
import { STORY, type StockLine, type Topic } from '../game/talk.ts';
import * as S from '../game/state.ts';
import { BIOMES, BIOME_INFO, findSeed } from '../world/profile.ts';
import type { Person } from '../world/people.ts';
import { follow, rumour } from './mysteries/index.ts';
import { mark } from './mysteries/lib.ts';
import { swordMagda, swordOtt } from './sword.ts';
import { hearsay } from '../game/rare/index.ts';
import { M, by, cash, cast, evidence, hero, log, message, num, pay, pick, rel, scene, st, tell, whereIs, type Spot } from './lib.ts';

const T = 32;
export function peopleCitadel(): Person[] {
  const still = { still: true, home: -1 } as const;
  return [
    cast('nine', 'Registrar Nine', 'robot', 'elder', ['proud', 'curious'], 3, { x: 22.4 * T, y: 17.2 * T }, -1, { ...still, story: 'nine', title: 'Registrar', likes: ['book', 'watch'], pitch: 0.8, ties: [{ to: 'ladle', kind: 'friend' }] }),
    cast('ixi', 'Ixi', 'oculi1', 'scholar', ['curious', 'paranoid'], 4, { x: 30 * T, y: 9 * T }, -1, { ...still, story: 'ixi', title: 'Lens-reader', likes: ['tea', 'book', 'lens'], pitch: 1.3, ties: [{ to: 'kesh', kind: 'rival' }] }),
    cast('skiv', 'Skiv', 'goblin', 'trader', ['greedy', 'joker'], 3, { x: 10 * T, y: 22.8 * T }, -1, { ...still, story: 'skiv', title: 'Parts', likes: ['whisky', 'record', 'toy'], pitch: 1.4, ties: [{ to: 'magda', kind: 'owes' }] }),
    cast('ladle', 'Ladle', 'auto2', 'farmer', ['warm', 'proud'], 2, { x: 12 * T, y: 30 * T }, -1, { ...still, story: 'ladle', title: 'Cook', likes: ['record', 'bread', 'tea'], pitch: 0.9, ties: [{ to: 'nine', kind: 'friend' }] }),
    cast('magda', 'Magda Kroll', 'magda', 'smith', ['bitter', 'loyal'], 6, { x: 49 * T, y: 22.8 * T }, -1, { ...still, story: 'magda', title: 'Arms and repairs', likes: ['whisky', 'stew', 'watch'], pitch: 0.92, ties: [{ to: 'ott', kind: 'family' }] }),
    cast('kesh', 'Madam Kesh', 'corvid1', 'trader', ['greedy', 'curious'], 4, { x: 47 * T, y: 30 * T }, -1, { ...still, story: 'kesh', title: 'Curios and numbers', likes: ['watch', 'toy', 'letter'], pitch: 0.95, ties: [{ to: 'ixi', kind: 'rival' }] }),
    cast('ott', 'Ott Kroll', 'ott', 'guard', ['bitter', 'proud'], 7, { x: 39.6 * T, y: 16.6 * T }, -1, { ...still, story: 'ott', title: 'Bounties', likes: ['whisky', 'scarf'], pitch: 0.7, ties: [{ to: 'magda', kind: 'family' }] }),
    cast('linnet', 'Linnet Rule', 'avi2', 'scholar', ['curious', 'timid'], 2, { x: 37.4 * T, y: 30.2 * T }, -1, { ...still, story: 'linnet', title: 'Survey desk', likes: ['tea', 'book', 'letter'], pitch: 1.35, ties: [{ to: 'ixi', kind: 'friend' }] }),
    cast('wendel', 'Wendel', 'sailor', 'drifter', ['joker', 'warm'], 2, { x: 26 * T, y: 28 * T }, -1, { likes: ['whisky', 'bread'], ties: [{ to: 'prill', kind: 'friend' }], greet: ['Which ship did I come on?', 'Does your door go to sea?'] }),
    cast('prill', 'Prill', 'imp', 'child', ['curious', 'joker'], 1, { x: 34 * T, y: 28 * T }, -1, { likes: ['toy', 'bread', 'record'], pitch: 1.8, ties: [{ to: 'wendel', kind: 'friend' }], greet: ['I’ve seen eleven worlds!', 'I’m looking at your hair!'] }),
    cast('teodor', 'Teodor', 'scholar', 'scholar', ['curious', 'timid'], 2, { x: 33 * T, y: 18.6 * T }, -1, { likes: ['book', 'tea'], ties: [{ to: 'yun', kind: 'friend' }], greet: ['I’m making a bread book.'] }),
    cast('yun', 'Yun', 'moth2', 'healer', ['warm', 'timid'], 2, { x: 25 * T, y: 20 * T }, -1, { likes: ['scarf', 'tea'], pitch: 1.25, ties: [{ to: 'teodor', kind: 'friend' }], greet: ['The lamps here stay cool.'] }),
  ];
}

// ---- stock --------------------------------------------------------------------------------------
const line = (id: string, n: number, k = 1): StockLine => ({ id, n, price: Math.round(ITEMS[id]!.price * k) });
const STOCK: Record<string, (r: Rng) => StockLine[]> = {
  skiv: (r) => [line('screws', 30), line('scrap', 14), line('copper', 12), line('circuit', r.int(2, 5)), line('battery', r.int(3, 6)), line('lens', r.int(2, 5)), line('cloth', 10), line('resin', 8), line(r.pick(['ember', 'frost', 'gel', 'chitin']), 4), ...(G.save.act >= 2 ? [line('alloy', r.int(1, 4), 1.15), line('rift', r.int(1, 3), 1.2)] : []), ...(G.save.act >= 4 ? [line('null', 1, 1.6)] : [])],
  ladle: (r) => [line('flour', 10), line('salt', 6), line(r.pick(['root', 'berry', 'chilli', 'bulb']), 5), line('stew', 6), line('bread', 8), line('tea', 3), line('herb', 8), line(r.pick(['medgel', 'antitoxin']), 3)],
  magda: (r) => [line('medgel', 4), line('cell', 3), line('smoke', 4), line('bang', 4), line('stim', 3), line('chitin', r.int(3, 6)), line('alloy', r.int(1, 3), 1.1), ...(G.save.weapons.some((w) => w.id === 'nailer') ? [] : [{ id: 'nailer', n: 1, price: 90, weapon: true }]), ...(G.save.act >= 3 && !G.save.weapons.some((w) => w.id === 'hammer') ? [{ id: 'hammer', n: 1, price: 420, weapon: true }] : [])],
  kesh: (r) => [...r.sample(['tea', 'record', 'toy', 'book', 'whisky', 'scarf', 'watch', 'bread'], 5).map((i) => line(i, r.int(1, 2))), line('venom', r.int(1, 3)), line('ichor', r.int(1, 3)), line('ink', r.int(1, 2), 1.2), line('lure', 3)],
};
const shop = (who: string, t = 'Let’s see your stock'): Topic => ({ t, tag: 'coin', run: async () => { const p = G.people.find((q) => q.id === who)!, r = new Rng(hash32(S.day(G.save), who.length * 77 + who.charCodeAt(1))); await G.ui.open('shop', { stock: STOCK[who]!(r), factor: S.priceFactor(M(CITADEL, who)), who: p.name, buys: true, portrait: p.portrait, seed: CITADEL, id: who }); } });

// ---- arriving -----------------------------------------------------------------------------------
export async function enterCitadelScene(): Promise<void> {
  const s = st();
  if (!s.citSeen) {
    s.citSeen = 1;
    await scene(async () => {
      await G.ui.picture('c_citadel', ['In between two clicks of your dial, there’s room for a whole city.', 'It smells of hot copper and fried onions. A hundred people are waiting in line for their names to be called.', 'The robot clerk at the front of the line looks up and points straight at you.']);
      const n = G.person('nine');
      if (n) { n.face(G.player.x, G.player.y); G.cam.focus = n; await wait(0.7); await by(n)('Excuse me! My records say you arrived, but you never left. And yet here you are arriving again.', 47); }
    });
  }
}

// ---- Registrar Nine: the names he used --------------------------------------------------------------
STORY.nine = {
  safe: true,
  before: async (a) => {
    const s = st(), say = by(a);
    if (s.nine) return;
    s.nine = 1; a.mem!.met = true;
    await say('Welcome back. Your last visit was 104 days ago, and you stayed for nine minutes.');
    await hero('I’ve never been here in my life.', 'shock');
    await say('Your handprint is on 411 of my entry forms, including a rather heated argument over a parking fee.');
    await say('Place your palm on the plate, please. Ah. It matches. You have already signed.', 60);
    await hero('If somebody’s been using my hand, I want to see those records.');
    await say('Those records are private. I would need your written permission to show you your own— oh, how interesting.', 50);
    await say('He signs a different name each time, always with your right hand. Every name belonged to a famous dog. He kept returning to three world numbers.');
    await tell('A warm strip of paper curls around your finger. It lists three worlds: 47, 112 and 808.');
    s.names = 1;
    G.save.marks[47] = 'Cinder Key · he sold a gate here'; G.save.marks[112] = 'Moss Choir · they built him a statue'; G.save.marks[808] = 'Halden · he came twice, nine days apart';
    for (const n of [47, 112, 808]) if (!G.save.dialled.includes(n)) G.save.dialled.push(n);
    log('The Citadel reads my palm as the grey man’s. Nine found three worlds he kept visiting: 47, 112 and 808. I can go in any order.');
    G.sfx('quest'); G.toast('Three addresses added to the dial', 62);
    await say(S.count(G.save, 'vial') ? 'Also, take that vial to Ixi at the north end. She reads lenses. You may have noticed your pocket is glowing.' : 'Also, Ixi has already signed for your blood sample. She drew a small skull beside her name. I believe that means it’s urgent.');
    return 'menu';
  },
  greet: () => { const v = Math.max(1, num('visits')); return G.save.act >= 6 ? 'Welcome back. I have made you a file of your very own. Opening it was a pleasure.' : `Welcome. I have counted ${v} visit${v === 1 ? '' : 's'} since we began disagreeing about who you are.`; },
  topics: (a) => {
    const s = st(), say = by(a), out: Topic[] = [];
    const seen = (k: string, t: string) => (s[k] ? 'You’ve been there.' : t);
    out.push({ t: 'Read the three entries again', tag: 'ask', run: async () => { await say(`Cinder Key, world 47. ${seen('digit2', 'He sold a gate there.')} Moss Choir, world 112. ${seen('digit3', 'They call him a saint.')} Halden, world 808. ${seen('digit4', 'He sat by the fountain for hours.')}`); } });
    out.push({ t: 'Who built this place?', tag: 'talk', run: async () => { await say(['The customs office did. They built a counter in the gap between the numbers, where one world ends and the next hasn’t started.', 'Travellers queued up. Ladle began bringing them lunches. By the time the customs office closed, children born here were starting school.', 'Everything else exists in a second copy somewhere. If you ever find another Citadel, would you ask whether I’m happy there?'][num('nineTalk') % 3]!); s.nineTalk = num('nineTalk') + 1; } });
    if (G.save.act >= 4) out.push({ t: 'What happens when a world stops calling?', tag: 'ask', run: async () => { await say('Its bell stops ringing. I used to read the list of silent worlds every Sunday. It grew so long that I finished on Wednesday.', 45); await say('Last week I reached the end by Tuesday. I checked for missing pages. There are none. Some of them are ringing again.'); } });
    return out;
  },
};

// ---- Ixi: the blood -----------------------------------------------------------------------------------
const READINGS = ['digit2', 'digit3', 'digit4'];
/** Everything has to be in: the sample, Nine's record of whose hand signed, and all three places. */
const canReveal = () => { const s = st(); return G.save.act === 2 && !!s.nine && !!s.ixi && !!s.vial && !s.blood && READINGS.every((k) => s[k]); };
STORY.ixi = {
  safe: true,
  before: async (a) => {
    const s = st(), say = by(a), first = !s.ixi, vial = !s.vial && S.count(G.save, 'vial') > 0;
    if (first) { s.ixi = 1; a.mem!.met = true; }
    if (first || vial) await say(vial ? 'Don’t lean on the rail, please, it moves. And what is that glowing in your pocket?' : 'Don’t lean on the rail, please. It moves.');
    if (vial) {
      await tell('All four of Ixi’s eyes swivel to the vial. One takes the long way round.');
      await say('Spokes! A lovely, filthy sample. Every door he’s ever walked through has left a little something in his blood.');
      S.take(G.save, 'vial', 1); s.vial = 1;
      await say('I can filter all that out if you give me three fixed points to compare. Visit the three worlds he kept returning to. Your gun records them.');
      log('Ixi has the blood sample. Follow his trail to worlds 47, 112 and 808, then bring the portal gun back to her.');
    }
    if (canReveal()) { await reveal(a); return 'end'; }
    return first || vial ? 'menu' : undefined;
  },
  greet: () => (G.save.act >= 3 ? 'Just one of you today, please.' : st().vial ? 'Still sorting one world out from another.' : 'Mind the rail. It’s quicker than it looks.'),
  topics: (a) => {
    const say = by(a), s = st();
    return [
      { t: 'What should I fit to the gun next?', tag: 'ask', run: async () => { const L = S.scanLevel(G.save); await say(['A Spectrometer: two lenses, three lengths of copper and forty credits. It shows the weather before you pack.', 'A Census Coil. It tells you whether there’s anybody there to meet.', 'A Threat Lattice. It draws you a little picture of what might eat you.', 'An Assay Prism. It shows you where to find parts and vaults.', 'An Echo Reader. It tells you what became of you in that world. In a worrying number of them I’m a dentist.', 'That’s everything I can teach your gun. It still can’t tell you whether you’ll like a place.'][L]!); } },
      { t: 'Can I just spin the dial?', tag: 'ask', run: async () => { await say('Any number from zero to 999,999,999. Each one is a world. Pick one! I’ve managed about forty.'); await say('Write down the good ones. Everybody thinks they’ll remember, and nobody does.'); } },
      ...(s.vial && !s.blood && G.save.act < 3 ? [{ t: 'How’s the sample?', tag: 'quest', run: async () => { if (canReveal()) { await reveal(a); return 'end' as const; } const n = READINGS.filter((k) => s[k]).length; await say(n === 3 ? 'All three readings match the sample. Before I ask for a drop of your blood, get Nine to check whose hand signed on those trips.' : n ? `I have ${n} of the three readings. Bring me the rest.` : 'I need readings from his three stops. Ask Nine about the names he used.'); } }] : []),
    ];
  },
};
async function reveal(a: import('../game/actor.ts').Actor): Promise<void> {
  const say = by(a), s = st();
  await scene(async () => {
    await say('Stand there. A little to the left. Good. Now nobody in the queue can see your face.');
    await say('I ran the sample nine times. The tenth time I tested myself, to see if my instrument was stuck. It wasn’t.', 45);
    await say('Give me your thumb, please. One fresh drop. Now look through here.');
    await G.ui.picture('c_blood', ['Two red wheels sit on the glass. One’s his. The other’s the drop from your thumb.', 'Each has the same little gap, like a missing tooth, in exactly the same place.']);
    await say('Both samples are your blood. One of you is about twenty years older, and has been through a dreadful lot of doors.');
    evidence('blood');
    await hero('No. Run it again.', 'shock');
    await hero('He ducked under my crooked shelf without even looking.', 'sad');
    await hero('She was wagging before he’d finished tapping his leg.', 'sad');
    await say('You can sit here as long as you need. I’ll stand so nobody can see you.', 45);
    G.save.act = 3; s.blood = 1;
    log('The man in grey is me, only older. That’s why Biscuit ran to him. She knew before I did.');
    message('self');
    G.sfx('quiet');
    await say('Wait. Your garage ring has just opened. Someone’s opening it from the other side.', 47);
    await hero('He’s in my garage.', 'angry');
  });
  G.toast('Return home', 62);
}

// ---- the stalls ----------------------------------------------------------------------------------------
STORY.skiv = {
  safe: true,
  greet: () => (Math.random() < 0.5 ? undefined : 'Screws by the dozen! Wire by the arm! My arm, if you please.'),
  topics: (a) => {
    const say = by(a), s = st(), out = [shop('skiv')];
    if (!s.skivBet) out.push({ t: 'How good are those screws?', tag: 'talk', run: async () => {
      await say('Find one bad screw in this bucket and I’ll pay you twenty credits. Can’t find one, you pay me. Shake on it?');
      await pick([
        { t: 'Take the bet · 20 credits', tag: 'coin', off: cash(20), run: async () => { s.skivBet = 1; if (Math.random() < 0.5) { await tell('The third screw you pull out has a root on it. It’s a tooth.'); G.gain('credits', 20); G.award('screws', 12); await say('That’s a perfectly good tooth. Fine! Twenty credits and a dozen screws, and you keep your discovery to yourself.', 46); } else { pay(20); await tell('You try screw after screw. Every one fits its little brass nut perfectly.'); await say('My mum tests every last one. I’ll tell her you looked impressed.', 44); rel(CITADEL, 'skiv', 8); } } },
        { t: 'I’ll take your word for it', tag: 'heart', run: async () => { s.skivBet = 1; rel(CITADEL, 'skiv', 14); await say('You’ll take my word? Without proof? Oh. Nobody’s ever done that. Here, have some wire. Mind the sharp end.', 45); G.award('copper', 4); } },
      ]);
    } });
    return out;
  },
};
/** Everybody eats, and everybody talks while they do it. Sometimes there is a number in it. */
const odd = (say: (t: string, emote?: number) => Promise<void>): Topic[] => {
  const far = hearsay(G.save), odder: Topic[] = far ? [{ t: 'Know anywhere really strange?', tag: 'ask', run: async () => { await say(far.t); G.save.story['heard:' + far.kind] = 1; mark(far.seed, 'Ladle says it’s an odd one.'); log(`Overheard at the counter: “${far.t}”`); } }] : [];
  const q = rumour(G.save); if (!q) return odder;
  return [...odder, { t: 'Heard anything odd lately?', tag: 'ask', run: async () => { await say(q.t); follow(G.save, q); log(`Overheard at the counter: “${q.t}”`); } }];
};
STORY.ladle = {
  safe: true,
  greet: () => (Math.random() < 0.5 ? 'Sit where I can see your face. It’s how I know what your food needs.' : undefined),
  topics: (a) => {
    const s = G.save, say = by(a), today = S.day(s);
    return [shop('ladle', 'What’s cooking?'), ...odd(say), { t: 'Eat here · 6 credits', tag: 'heart', off: cash(6), run: async () => {
      pay(6); G.player.hp = G.player.maxHp; s.energy = S.maxEnergy(s); G.buffs.stew = 30; G.sfx('heal');
      const people = Object.entries(s.worlds).flatMap(([k, w]) => Object.entries(w.people).filter(([, m]) => m.met && !m.dead && m.rel >= 30).map(([id, m]) => ({ seed: Number(k), id, m })));
      const q = people[(today * 7) % Math.max(1, people.length)], card = q?.m.card ? (JSON.parse(q.m.card) as { n: string }).n : null;
      await say(card ? `One of my regulars tells me ${card} has a story about you. I charge half price for hearing it a second time. So far I’ve made a fortune.` : 'Your left eyebrow went up at the first spoonful. That means more salt. Thank you for your help.', 44);
      if (st().ladleDay !== today) { st().ladleDay = today; rel(CITADEL, 'ladle', 3); }
    } }];
  },
};
STORY.magda = {
  safe: true,
  greet: () => (num('magdaMet') ? undefined : ((st().magdaMet = 1), 'Your thumb’s loose. If your knuckles only go white once you’ve started swinging, you’ll drop the thing.')),
  topics: (a) => {
    const say = by(a), s = st(), out = [shop('magda'), ...swordMagda(a)];
    out.push({ t: 'How do I take on the big ones?', tag: 'ask', run: async () => { await say(['Watch the ground. You can see where a blow will land before it does. Be somewhere else, then make them pay for hitting dirt.', 'Raise your forcefield just before the hit. A bullet bounces back. A fist goes numb.', 'If they take their time winding up, hit them with a heavy blow while they’re busy. Give them something to think about.', 'And always leave yourself a way out. I’ve sold weapons to nineteen heroes, and I’m the one still here.'][num('magdaTip') % 4]!); s.magdaTip = num('magdaTip') + 1; } });
    if (M(CITADEL, 'magda').rel >= 30 && !s.magdaGift) out.push({ t: 'What happened between you and Ott?', tag: 'heart', run: async () => { await say('My brother Ott pays out bounties. I used to sell the blades for them. One day he came home with a bounty that had a name on it I loved.', 45); await say('I made this baton for that same person. Take it. I’m tired of moving it around so I can dust under it.'); s.magdaGift = 1; if (!S.addWeapon(G.save, 'baton')) G.award('alloy', 4); else G.toast('Shock Baton in your case', 56); } });
    return out;
  },
};
STORY.kesh = {
  safe: true,
  greet: () => (Math.random() < 0.5 ? 'See that wear on the handle? It costs extra. Somebody loved it enough to keep reaching for it.' : undefined),
  topics: (a) => {
    const say = by(a), s = st(), n = num('keshSeeds'), price = 30 + n * 12;
    return [shop('kesh'), ...(M(CITADEL, 'ladle').dead ? odd(say) : []), { t: `Buy a world tip · ${price} credits`, tag: 'coin', off: cash(price), run: async () => {
      pay(price);
      const r = new Rng(hash32(G.save.born, 900 + n)), d = Math.min(9, S.renown(G.save) + 2), b = BIOMES[(n * 5 + G.save.born) % BIOMES.length]!;
      const Q = [{ minRich: 1.4, maxDanger: d }, { poi: 'vault' as const, maxDanger: d }, { biome: b, maxDanger: d }, { state: 'thriving' as const }, { res: 'rift', maxDanger: d }, { echo: 'loved' as const, maxDanger: d }], q = Q[n % Q.length]!;
      const seed = findSeed(r, q), p = G.profile(seed), why = ['Rich ground. Take an empty bag.', 'There’s a vault. Wake all three pylons.', `${BIOME_INFO[p.biome].label}. Even the dust is worth a look.`, 'A thriving town full of possible dinner invitations.', 'There’s rift crystal. Listen for the hum.', 'Somebody there did your face a good turn.'][n % 6]!;
      s.keshSeeds = n + 1; G.save.marks[seed] = `${p.name} · ${why}`; if (!G.save.dialled.includes(seed)) G.save.dialled.push(seed);
      await say(`${seed}. ${p.name}. ${why}`); log(`Kesh sold me world ${seed}, ${p.name}. “${why}”`); G.toast('Saved to your dial', 62);
    } }];
  },
};
STORY.ott = {
  safe: true,
  greet: () => (G.save.heat > 2 ? 'There’s a bounty on your name. It’s small today. It might be bigger tomorrow.' : undefined),
  topics: (a) => {
    const say = by(a), s = G.save, k = 30 + s.heat * 25, out: Topic[] = [{ t: 'Show me the bounties', tag: 'quest', run: async () => { await G.ui.open('board', { bounty: true }); } }];
    out.push({ t: `Call off the hunters · ${k} credits`, tag: 'coin', off: s.heat > 0 ? cash(k) : 'No hunters on your trail', run: async () => { pay(k); s.heat = 0; await say('What file? Never seen you in my life. Next!'); G.toast('Nobody’s on your trail', 55); } });
    out.push(...swordOtt(a));
    out.push({ t: 'Who pays for these?', tag: 'ask', run: async () => { await say(G.save.act >= 4 ? 'A man in grey bought up every bounty on the voiceless things for a whole year. Always a day late to where they were first seen.' : 'People who’d like to sleep with a window open again, and people who’d like their neighbours gone. Sometimes it’s the same handwriting.'); } });
    return out;
  },
};
propHooks.push(async (p) => { if (G.kind !== 'citadel' || p.tag !== 'statue') return false; await tell('TO THE FIRST PERSON WHO PICKED UP. FROM THE SECOND.'); return true; });

export function goalCitadel(): { text: string; seed?: number; at?: () => Spot } {
  const s = st(), here = G.kind === 'citadel';
  if (!s.nine) return { text: here ? 'Speak to Registrar Nine' : 'Dial the Citadel and find the registrar', at: () => (here ? whereIs('nine') : undefined) };
  if (!s.vial) return { text: here ? 'Take the vial north to Ixi' : 'Find Ixi at the Citadel', at: () => (here ? whereIs('ixi') : undefined) };
  return { text: here ? 'Ask Ixi for the result' : 'Return to Ixi at the Citadel', at: () => (here ? whereIs('ixi') : undefined) };
}

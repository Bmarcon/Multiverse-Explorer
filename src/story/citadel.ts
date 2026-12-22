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
    cast('wendel', 'Wendel', 'sailor', 'drifter', ['joker', 'warm'], 2, { x: 26 * T, y: 28 * T }, -1, { likes: ['whisky', 'bread'], ties: [{ to: 'prill', kind: 'friend' }], greet: ['Lost my ship. Found four others. None of them mine.', 'You look like somebody with a door.'] }),
    cast('prill', 'Prill', 'imp', 'child', ['curious', 'joker'], 1, { x: 34 * T, y: 28 * T }, -1, { likes: ['toy', 'bread', 'record'], pitch: 1.8, ties: [{ to: 'wendel', kind: 'friend' }], greet: ['I have been to eleven numbers. How many have you been to?', 'Is that your real hair?'] }),
    cast('teodor', 'Teodor', 'scholar', 'scholar', ['curious', 'timid'], 2, { x: 33 * T, y: 18.6 * T }, -1, { likes: ['book', 'tea'], ties: [{ to: 'yun', kind: 'friend' }], greet: ['I am writing down every world that has bread. It is a long list. It is a good list.'] }),
    cast('yun', 'Yun', 'moth2', 'healer', ['warm', 'timid'], 2, { x: 25 * T, y: 20 * T }, -1, { likes: ['scarf', 'tea'], pitch: 1.25, ties: [{ to: 'teodor', kind: 'friend' }], greet: ['The lamps here do not burn you. I still forget and flinch.'] }),
  ];
}

// ---- stock --------------------------------------------------------------------------------------
const line = (id: string, n: number, k = 1): StockLine => ({ id, n, price: Math.round(ITEMS[id]!.price * k) });
const STOCK: Record<string, (r: Rng) => StockLine[]> = {
  skiv: (r) => [line('screws', 30), line('scrap', 14), line('copper', 12), line('circuit', r.int(2, 5)), line('battery', r.int(3, 6)), line('lens', r.int(2, 5)), line('cloth', 10), line('resin', 8), line(r.pick(['ember', 'frost', 'gel', 'chitin']), 4), ...(G.save.act >= 2 ? [line('alloy', r.int(1, 4), 1.15), line('rift', r.int(1, 3), 1.2)] : []), ...(G.save.act >= 4 ? [line('null', 1, 1.6)] : [])],
  ladle: (r) => [line('stew', 6), line('bread', 8), line('tea', 3), line('herb', 8), line(r.pick(['medgel', 'antitoxin']), 3)],
  magda: (r) => [line('medgel', 4), line('cell', 3), line('smoke', 4), line('bang', 4), line('stim', 3), line('chitin', r.int(3, 6)), line('alloy', r.int(1, 3), 1.1), ...(G.save.weapons.some((w) => w.id === 'nailer') ? [] : [{ id: 'nailer', n: 1, price: 90, weapon: true }]), ...(G.save.act >= 3 && !G.save.weapons.some((w) => w.id === 'hammer') ? [{ id: 'hammer', n: 1, price: 420, weapon: true }] : [])],
  kesh: (r) => [...r.sample(['tea', 'record', 'toy', 'book', 'whisky', 'scarf', 'watch', 'bread'], 5).map((i) => line(i, r.int(1, 2))), line('venom', r.int(1, 3)), line('ichor', r.int(1, 3)), line('ink', r.int(1, 2), 1.2), line('lure', 3)],
};
const shop = (who: string, t = 'Show me what you have'): Topic => ({ t, tag: 'coin', run: async () => { const p = G.people.find((q) => q.id === who)!, r = new Rng(hash32(S.day(G.save), who.length * 77 + who.charCodeAt(1))); await G.ui.open('shop', { stock: STOCK[who]!(r), factor: S.priceFactor(M(CITADEL, who)), who: p.name, buys: true, portrait: p.portrait, seed: CITADEL, id: who }); } });

// ---- arriving -----------------------------------------------------------------------------------
export async function enterCitadelScene(): Promise<void> {
  const s = st();
  if (!s.citSeen) {
    s.citSeen = 1;
    await scene(async () => {
      await G.ui.picture('c_citadel', ['It hangs between the numbers, where a number would be if it had been left out.', 'Everyone here is from somewhere else. There is a smell of onions and hot copper. Nobody looks twice at you.', 'Then somebody does.']);
      const n = G.person('nine');
      if (n) { n.face(G.player.x, G.player.y); G.cam.focus = n; await wait(0.7); await by(n)('Traveller. You did not sign out last time.', 47); }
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
    await say('Good evening. Welcome back. Your previous visit was one hundred and four days ago and lasted nine minutes.');
    await hero('I have never been here before.');
    await say('You have been here four hundred and eleven times. You always say that you will not be staying.');
    await say('I would normally ask for a palm. Yours is already on file.', 60);
    await hero('Show me who signed.');
    await say('That would be a breach of a traveller\'s privacy. However, the traveller is you. I find no rule for this. How stimulating.', 50);
    await say('He gives different names. He is not good at names. He uses the names of dogs in films. But the gate remembers where people go from here, and he goes to three places more than once.');
    await tell('Registrar Nine prints a slip. It is warm. Three numbers: 47, 112 and 808.');
    s.names = 1;
    G.save.marks[47] = 'Cinder Key. He goes there on business.'; G.save.marks[112] = 'Moss Choir. They built him a statue.'; G.save.marks[808] = 'Halden. He never stays the night.';
    for (const n of [47, 112, 808]) if (!G.save.dialled.includes(n)) G.save.dialled.push(n);
    log('The man in grey has been through the Citadel 411 times. He keeps going back to three worlds: 47, 112 and 808. The gate thinks he and I are the same person.');
    G.sfx('quest'); G.toast('Three seeds are marked on your dial', 62);
    await say('A word of advice. The lens-reader at the north end can read a blood sample. You have one in your left pocket. I count pockets. It passes the time.');
    return 'menu';
  },
  greet: () => (G.save.act >= 6 ? 'Good evening. Welcome back. Visit logged under a new name: yours.' : `Good evening. Visit ${412 + num('visits')}, by one way of counting.`),
  topics: (a) => {
    const s = st(), say = by(a), out: Topic[] = [];
    out.push({ t: 'Tell me the three numbers again', tag: 'ask', run: async () => { await say(`47, Cinder Key. ${s.digit2 ? 'You have been.' : 'He sold them something the size of a door.'} 112, Moss Choir. ${s.digit3 ? 'You have been.' : 'They pray to him. It embarrassed him.'} 808, Halden. ${s.digit4 ? 'You have been.' : 'He comes back from that one and sits on the fountain, and does not speak.'}`); } });
    out.push({ t: 'What is this place?', tag: 'talk', run: async () => { await say(['A rounding error. The numbers do not quite add up, and we live in the difference.', 'It was a customs house. Then it was a prison. Then somebody opened a soup stall and it became a town. It is always the soup.', 'There is only one Citadel. Every other place has copies. I find that either very lonely or very important.'][num('nineTalk') % 3]!); s.nineTalk = num('nineTalk') + 1; } });
    if (G.save.act >= 4) out.push({ t: 'What happens to a world when nobody signs for it?', tag: 'ask', run: async () => { await say('It stops ringing. I keep a list of the bells that have stopped. I used to read it aloud on Sundays. Now it takes until Wednesday.', 45); await say('There are fewer on it this week than I predicted. I am not used to being wrong in that direction.'); } });
    return out;
  },
};

// ---- Ixi: the blood -----------------------------------------------------------------------------------
STORY.ixi = {
  safe: true,
  before: async (a) => {
    const s = st(), say = by(a);
    if (!s.ixi) {
      s.ixi = 1; a.mem!.met = true;
      await say('Do not lean on that. Do not breathe on that. What is that in your pocket, and why is it looking at me?');
      if (S.count(G.save, 'vial')) {
        await tell('You hold up the vial. All four of Ixi\'s eyes go to it at slightly different speeds.');
        await say('Oh, that is interesting. That has been through a great many doors. It is all... shuffled. Leave it with me. It will take as long as it takes.');
        S.take(G.save, 'vial', 1); s.vial = 1;
        await say('Go and look at the places he has been. Bring me something to compare it with. A reading is only a question until you have a second one.');
        log('Left the blood with Ixi, the lens-reader. It will take a while.');
      }
      return 'menu';
    }
    if (G.save.act === 2 && ['digit2', 'digit3', 'digit4'].every((k) => s[k])) { await reveal(a); return 'end'; }
    return;
  },
  greet: () => (G.save.act >= 3 ? 'You. Both of you. All of you. Sit down.' : st().vial ? 'Not yet. It keeps rearranging itself. I respect that in a fluid.' : 'Still not leaning on things? Good.'),
  topics: (a) => {
    const say = by(a), s = st();
    return [
      { t: 'What would make the gun see further?', tag: 'ask', run: async () => { const L = S.scanLevel(G.save); await say(['Two lenses and some copper, and it will tell you the weather before you stand in it. Start there. People always start with weapons, and then they arrive somewhere in a jumper.', 'It sees weather. Next it should see people. A census coil. It is only rude if they notice.', 'Teeth next. A threat lattice counts teeth for you.', 'An assay prism. Then you will know which worlds are rich. You will still go to the poor ones. The people are better.', 'An echo reader. It tells you who you are over there. I would not. I did, and I am a dentist nearly everywhere.', 'It sees everything I know how to see. The rest you will have to ask people about.'][L]!); } },
      { t: 'Can I dial something at random?', tag: 'ask', run: async () => { await say('You can dial anything. Nine digits. There are a thousand million worlds on that dial and I have met perhaps forty of them.'); await say('Somewhere in there is one where you are a very good dentist.'); } },
      ...(s.vial && G.save.act < 3 ? [{ t: 'Anything from the blood?', tag: 'quest', run: async () => { const n = ['digit2', 'digit3', 'digit4'].filter((k) => s[k]).length; if (n === 3) { await reveal(a); return 'end' as const; } await say(n ? `You have been to ${n} of his three. I can see its edges now. Bring me ${3 - n === 1 ? 'the last one' : 'the others'}.` : 'I need something to compare it with. Go where he has been.'); } }] : []),
    ];
  },
};
async function reveal(a: import('../game/actor.ts').Actor): Promise<void> {
  const say = by(a), s = st();
  await scene(async () => {
    await say('Close the curtain. There is no curtain. Stand so that you are a curtain.');
    await say('I have read it nine times. I was going to tell you it was a mistake. I do not make them, so I tried to make one, and I could not.', 45);
    await say('Give me your thumb. A drop. There. Now look in the eyepiece.');
    await tell('Two smears of red, side by side. Somebody has drawn a line between them, and then rubbed it out, because there was nothing to divide.');
    await say('It is yours. The vial. It is not like yours. It is not a brother, it is not a father. It is your blood with twenty years and four hundred doors on it.');
    evidence('blood');
    await hero('No.');
    await hero('He knew where the third shelf was. He knew it was loose.', 'sad');
    await hero('Biscuit wagged at him. She only ever did that for me.', 'sad');
    await say('I am sorry. I know that people say that. I do not usually. I have four eyes and I cannot find a good place to put any of them.', 45);
    G.save.act = 3; s.blood = 1;
    log('The blood is mine. The man in grey is me, older, from somewhere it went wrong.');
    message('self');
    G.sfx('quiet');
    await say('One more thing. While you were looking at that, my gate bell rang. Somebody has just stepped into the number you came from.', 47);
    await hero('My garage.', 'angry');
  });
  G.toast('Go home', 62);
}

// ---- the stalls ----------------------------------------------------------------------------------------
STORY.skiv = {
  safe: true,
  greet: () => (Math.random() < 0.5 ? undefined : 'Screws, plates, wire, regrets. Regrets are two for one.'),
  topics: (a) => {
    const say = by(a), s = st(), out = [shop('skiv')];
    if (!s.skivBet) out.push({ t: 'Is this stuff any good?', tag: 'talk', run: async () => {
      await say('Any good? ANY GOOD? I will bet you twenty credits that you cannot find one bad screw in this bucket.');
      await pick([
        { t: 'Take the bet', tag: 'coin', off: cash(20), run: async () => { s.skivBet = 1; if (Math.random() < 0.5) { await tell('You find one immediately. It is not even a screw. It is a tooth.'); G.gain('credits', 20); G.award('screws', 12); await say('That is a VERY good tooth. Fine. FINE. Here is your twenty, and take the bucket.', 46); } else { pay(20); await tell('Every one of them is perfect. Somebody has polished them.'); await say('My mother did those. Say thank you to my mother.', 44); rel(CITADEL, 'skiv', 8); } } },
        { t: 'Say that you believe him', tag: 'heart', run: async () => { s.skivBet = 1; rel(CITADEL, 'skiv', 14); await say('... You do? Nobody ever... Have some copper. Get out of here. Come back tomorrow.', 45); G.award('copper', 4); } },
      ]);
    } });
    return out;
  },
};
STORY.ladle = {
  safe: true,
  greet: () => (G.save.crew.length ? 'You brought company. Good. I had begun to cook for one, which is not cooking.' : undefined),
  topics: (a) => {
    const s = G.save, say = by(a), today = S.day(s);
    return [shop('ladle', 'What is on the stove?'), { t: 'Sit down and eat (6 credits)', tag: 'heart', off: cash(6), run: async () => {
      pay(6); G.player.hp = G.player.maxHp; s.energy = S.maxEnergy(s); G.buffs.stew = 30; G.sfx('heal');
      const people = Object.entries(s.worlds).flatMap(([k, w]) => Object.entries(w.people).filter(([, m]) => m.met && !m.dead && m.rel >= 30).map(([id, m]) => ({ seed: Number(k), id, m })));
      const q = people[(today * 7) % Math.max(1, people.length)], card = q?.m.card ? (JSON.parse(q.m.card) as { n: string }).n : null;
      await say(card ? `I heard about you from a trader. She had been through ${G.profile(Math.max(0, q!.seed)).name}. She says ${card} still talks about you, and that it is becoming tiresome.` : 'I cannot taste it, you know. I go by faces. Yours says more salt.', 44);
      if (st().ladleDay !== today) { st().ladleDay = today; rel(CITADEL, 'ladle', 3); }
    } }];
  },
};
STORY.magda = {
  safe: true,
  greet: () => (num('magdaMet') ? undefined : ((st().magdaMet = 1), 'You are holding that wrench like it is a bunch of flowers. Come here. Thumb there. There.')),
  topics: (a) => {
    const say = by(a), s = st(), out = [shop('magda')];
    out.push({ t: 'How do I fight something bigger than me?', tag: 'ask', run: async () => { await say(['Everything big shows you what it is about to do. It cannot help it. Watch the ground. Then do not be there.', 'That field of yours. Everybody holds it up like a door. It is a drum. Raise it at the last moment and whatever hits it will wish it had not.', 'Heavy blows break a wind-up. Light ones do not. If it is thinking about hitting you, interrupt it.', 'And run. Nobody ever tells you to run. I have outlived nineteen heroes by running.'][num('magdaTip') % 4]!); s.magdaTip = num('magdaTip') + 1; } });
    if (M(CITADEL, 'magda').rel >= 30 && !s.magdaGift) out.push({ t: 'You and Ott do not speak', tag: 'heart', run: async () => { await say('He is my brother. He thinks a bounty is a kind of justice. I sold a man a knife once, and Ott brought me back the knife.', 45); await say('Tell him... no. Do not tell him anything. Take this. I made it for somebody who did not come back for it.'); s.magdaGift = 1; if (!S.addWeapon(G.save, 'baton')) G.award('alloy', 4); else G.toast('Shock Baton added to your case', 56); } });
    return out;
  },
};
STORY.kesh = {
  safe: true,
  greet: () => (Math.random() < 0.5 ? 'Everything here has been loved by somebody. That is what makes it expensive.' : undefined),
  topics: (a) => {
    const say = by(a), s = st(), n = num('keshSeeds'), price = 30 + n * 12;
    return [shop('kesh'), { t: `Sell me a good number (${price} credits)`, tag: 'coin', off: cash(price), run: async () => {
      pay(price);
      const r = new Rng(hash32(G.save.born, 900 + n)), d = Math.min(9, S.renown(G.save) + 2), b = BIOMES[(n * 5 + G.save.born) % BIOMES.length]!;
      const Q = [{ minRich: 1.4, maxDanger: d }, { poi: 'vault' as const, maxDanger: d }, { biome: b, maxDanger: d }, { state: 'thriving' as const }, { res: 'rift', maxDanger: d }, { echo: 'loved' as const, maxDanger: d }], q = Q[n % Q.length]!;
      const seed = findSeed(r, q), p = G.profile(seed), why = ['The ground there is generous.', 'There is a vault, and nobody left who knows what the three towers are for.', `${BIOME_INFO[p.biome].label}, and very pretty about it.`, 'A big friendly town. You look as if you could use one.', 'It hums. You will feel it in your fillings.', 'They will be pleased to see you. I cannot tell you why, it would spoil it.'][n % 6]!;
      s.keshSeeds = n + 1; G.save.marks[seed] = `${p.name}. ${why}`; if (!G.save.dialled.includes(seed)) G.save.dialled.push(seed);
      await say(`${seed}. ${p.name}. ${why}`); log(`Madam Kesh sold me a number: ${seed}, ${p.name}. "${why}"`); G.toast('Marked on your dial', 62);
    } }];
  },
};
STORY.ott = {
  safe: true,
  greet: () => (G.save.heat > 2 ? 'There is paper out on you. Small paper. I would settle it before it is big paper.' : undefined),
  topics: (a) => {
    const say = by(a), s = G.save, k = 30 + s.heat * 25, out: Topic[] = [{ t: 'Show me the work', tag: 'quest', run: async () => { await G.ui.open('board', { bounty: true }); } }];
    if (s.heat > 0) out.push({ t: `Make the hunters lose my name (${k} credits)`, tag: 'coin', off: cash(k), run: async () => { pay(k); s.heat = 0; await say('What hunters. What name. Who are you. See? I am very good.'); G.toast('Nobody is looking for you', 55); } });
    out.push({ t: 'Who puts up the money?', tag: 'ask', run: async () => { await say(G.save.act >= 4 ? 'For a year, one man paid for all of it. Shades, hounds, anything with no voice. Cash. Grey coat. He was cleaning up after something and he did not know it was him.' : 'People who want a thing gone and do not want to be the one who did it. There are a great many of them. They are very polite.'); } });
    return out;
  },
};
propHooks.push(async (p) => { if (G.kind !== 'citadel' || p.tag !== 'statue') return false; await tell('A bronze plate: "Raised by people who picked up."'); return true; });

export function goalCitadel(): { text: string; seed?: number; at?: () => Spot } {
  const s = st(), here = G.kind === 'citadel';
  if (!s.nine) return { text: here ? 'Speak to the registrar' : 'Dial the Citadel. Somebody there may know him', at: () => (here ? whereIs('nine') : undefined) };
  if (!s.ixi) return { text: here ? 'Take the blood vial to Ixi, at the north end' : 'Take the blood vial to Ixi at the Citadel', at: () => (here ? whereIs('ixi') : undefined) };
  return { text: here ? 'Ixi has finished reading the blood' : 'Go back to Ixi at the Citadel. The blood should be ready', at: () => (here ? whereIs('ixi') : undefined) };
}

// Act II. The three worlds he keeps going back to. They can be done in any order.
import { Rng } from '../engine/rng.ts';
import { G } from '../game/game.ts';
import { makeFoe } from '../game/foes.ts';
import { clearBubbles, makeDog } from '../game/folk.ts';
import { propHooks } from '../game/interact.ts';
import { refreshCrew, wait } from '../game/places.ts';
import { STORY, join, type Topic } from '../game/talk.ts';
import * as S from '../game/state.ts';
import { findSeed } from '../world/profile.ts';
import type { Building, GameMap, Prop } from '../world/map.ts';
import type { Person } from '../world/people.ts';
import { M, W, as, by, cash, cast, digit, door, evidence, exit, extra, has, hero, log, look, near, num, pay, pick, place, prop, rel, room, scene, st, tell, whereIs, type Spot } from './lib.ts';

export const CINDER = 47, CHOIR = 112, HALDEN = 808;

// ================================ 47: CINDER KEY ==========================================================
export function peopleCinder(m: GameMap): Person[] {
  const s = st(), c = m.centre, free = !!s.vanceDead;
  return [
    cast('vance', 'Marrow Vance', 'suit', 'guard', ['proud', 'greedy'], 7, door(m, 0), 0, { story: 'vance', still: true, indoors: true, title: 'The owner', likes: ['whisky', 'watch'], pitch: 0.75, ties: [{ to: 'ruk', kind: 'owes' }] }),
    cast('sable', 'Sable Quin', 'sable', 'drifter', ['bitter', 'loyal'], 5, near(m, c.x + 120, c.y + 70), 4, { story: 'sable', title: 'Smuggler', likes: ['whisky', 'record', 'scarf'], pitch: 1.12, ties: [{ to: 'wick', kind: 'friend' }, { to: 'vance', kind: 'owes' }], greet: free ? ['Hear that? Just water.', 'Went a whole block without checking behind me.'] : ['Walk with me. They count stops.'] }),
    cast('ruk', 'Ruk', 'saurian1', 'guard', ['loyal', 'timid'], 5, door(m, 0, 60, 40), 0, { story: 'ruk', still: !free, title: free ? 'Harbour watch' : 'Door', likes: ['stew', 'toy'], pitch: 0.72, ties: [{ to: 'vance', kind: 'owes' }, { to: 'mirela', kind: 'sweet' }], dispute: { id: 'debt', side: 'a', other: 'mirela' } }),
    cast('mirela', 'Mirela', 'mechanic', 'tinker', ['proud', 'warm'], 3, door(m, 2, 40, 44), 2, { likes: ['record', 'tea', 'whisky'], pitch: 1.1, ties: [{ to: 'ruk', kind: 'rival' }, { to: 'wick', kind: 'family' }], trades: true, dispute: { id: 'debt', side: 'b', other: 'ruk' }, quest: { kind: 'fetch', item: 'alloy', n: 2 }, tip: { kind: 'poi', poi: 'poi2', text: 'poi:vault', need: 14, price: 25 } }),
    cast('wick', 'Old Wick', 'oldman', 'fisher', ['joker', 'bitter'], 2, door(m, 1, -50, 44), 1, { likes: ['whisky', 'bread'], pitch: 0.95, ties: [{ to: 'mirela', kind: 'family' }, { to: 'sable', kind: 'friend' }], quest: { kind: 'hunt', enemy: 'slagbeetle', n: 4 }, tip: { kind: 'seed', seed: findSeed(new Rng(470), { biome: 'drowned', maxDanger: 5, minRich: 1.2 }), text: 'Used to sail a sea you could see the bottom of. Still know the number by heart.', need: 16, price: 30 } }),
    cast('daro', 'Daro', 'punk', 'smith', ['joker', 'greedy'], 4, door(m, 4, 30, 44), 4, { likes: ['record', 'whisky'], pitch: 1.0, ties: [{ to: 'wick', kind: 'friend' }], trades: true, quest: { kind: 'clear', poi: 'poi0' } }),
  ];
}
export async function enterCinder(): Promise<void> {
  const s = st();
  if (s.cinder) return;
  s.cinder = 1;
  await scene(async () => {
    await hero('Ash on my tongue. Great place to sell a door out.');
    const g = extra('gunner', G.player.x + 90, G.player.y - 60, G.player), b = extra('gunner', G.player.x + 120, G.player.y - 34, G.player);
    look(g); await wait(0.5);
    const A = as('Gunman', 'gunner', 0.85, g), B = as('Other gunman', 'gunner', 1, b);
    await A('Nobody past the— Sorry, sir.', 47);
    await B('Look at him. He’s twenty years younger.');
    await A('Rested, you mean. Been sleeping better, sir?');
    await tell('The second man slowly takes his finger off the trigger.');
    const i = await pick([
      { t: 'Play along. “Like a baby.”', tag: 'side' },
      { t: '“We’ve never met.”', tag: 'talk' },
      { t: '“Who am I?”', tag: 'ask' },
    ]);
    if (i === 0) { s.bluff = 1; await A('Good news, sir. Mr. Vance is in the warehouse. Your room in the storehouse is untouched. I’ll swear to it.'); await B('I’ll swear he said so.', 50); }
    if (i === 1) { await A('Understood, sir. We’ve never met either.', 50); await B('And nobody told you about Mr. Vance in the warehouse.'); }
    if (i === 2) { await A('You sold Mr. Vance the gate. Took a locked room in trade. Am I supposed to say the name out loud?', 50); }
    for (const q of [g, b]) { void import('./lib.ts').then((l) => l.walkTo(q, q.x + 260, q.y - 150, 80)).then(() => (q.gone = true)); }
    await wait(0.6);
    await hero(i === 0 ? 'He recognised me. I could get a long way on that.' : 'They had a clear shot. Then they saw my face.');
    log('Vance runs Cinder Key from the warehouse. His men mistook me for a customer. Check the storehouse too.');
  });
}
STORY.ruk = {
  greet: () => (st().vanceDead ? 'Planted beans by the gate. Someone’s got to use the land.' : st().bluff ? 'Room’s safe, sir. Haven’t so much as sniffed the keyhole.' : 'He’s expecting somebody who looks like you. Close enough.'),
};
STORY.sable = {
  before: async (a) => {
    const s = st(), say = by(a);
    if (s.sable || a.ally || a.tag === 'crew') return;
    s.sable = 1; a.mem!.met = true;
    await say('You’re the wrong one.');
    await say('He walks past a dog like he’s trying not to wake a baby. You look for one round every corner.');
    await hero('That obvious?', 'sad');
    await say('To a smuggler? Painfully.', 45);
    if (s.digit2 || s.vanceDead) { await say('Sable Quin. Vance took my boat, charged me mooring while he used it. You’ve seen what comes of giving a man a pen and a whole island.'); return 'menu'; }
    await say('Sable Quin. Used to run freight through that gate. Vance took my boat for fees. Now every day I’m ashore he charges me mooring.');
    await say('His warehouse desk holds a ledger. I want my page gone. His customer rented a room in the separate storehouse. I’d look in there first.');
    log('Sable wants her debt page torn out. Vance keeps the ledger in the warehouse. Check the storehouse for leverage.');
    return 'menu';
  },
  greet: (a) => (a.ally || a.tag === 'crew' ? (['Slept in an eel crate once. This is palatial.', 'Which end needs lifting?', 'You talk to that bed. I used to talk to a boat. She creaked in the right places.'][S.day(G.save) % 3]!) : undefined),
  topics: (a) => {
    const s = st(), m = a.mem!, say = by(a), out: Topic[] = [];
    if (a.ally || a.tag === 'crew') return [{ t: 'Why come with me?', tag: 'talk', run: async () => { await say(num('sableTalk') ? 'You asked. Then you stood there and let me think. I don’t get much of that.' : 'Travel. Hazard pay. Still negotiating the pay.', num('sableTalk') ? 45 : undefined); s.sableTalk = 1; } }];
    if (!s.digit2 && !s.vanceDead) out.push({ t: 'How do I get the ledger?', tag: 'ask', run: async () => {
      await say('Coin. A reputation big enough to scare him. Or pass for the man who sold him the gate.');
      await say(has('collars') ? 'You’ve seen the goods. Make him think you’ve counted them.' : 'He’ll ask what’s in storage. Find out before you try it.');
      await say('If all else fails, he likes a fight outside. Less glass to replace.');
    } });
    if (s.digit2 || s.vanceDead || s.sablePage) out.push({ t: 'Come with me', tag: 'join', off: m.rel >= 12 ? undefined : 'Earn Sable’s trust', run: async () => { await say(s.sablePage ? 'You tore out the page. I’ve never heard a sound worth so much money.' : s.vanceDead ? 'Vance is dead. Think I’ll put some water between me and whoever gets the desk.' : 'He’s got my name. Doesn’t mean he gets to keep the rest of me.'); await say('I’ll take a berth. No uniforms, no saluting, and I steer if it floats.', 44); join(a); refreshCrew(); return 'end' as const; } });
    return out;
  },
};
const ledger = async (how: string): Promise<void> => {
  const s = st();
  s.digit2 = 1; s.vance = how;
  await tell('GATE, USED. Paid in storage. Five squares for the return address. Four carefully blotted out. The second has bled through the paper.');
  digit(1);
  await tell('QUIN, S. A daily fee for the boat. A second fee for keeping the account open.');
  await pick([
    { t: 'Tear out Sable’s page', tag: 'heart', run: async () => { s.sablePage = 1; rel(CINDER, 'sable', 30); await tell('The thread gives. The next page is blank.'); if (how !== 'dead') rel(CINDER, 'vance', -15); } },
    { t: 'Leave her account intact', tag: 'bye', run: () => { rel(CINDER, 'sable', -12); } },
  ]);
  log(`Vance’s ledger gave me digit two. ${{ paid: 'I paid his price.', fear: 'I scared him into handing it over.', bluff: 'I passed for his customer.', dead: 'I took it from his desk after killing him.' }[how] ?? ''}`);
};
STORY.vance = {
  safe: true,
  before: async (a) => {
    const s = st(), say = by(a);
    if (s.digit2) { await say(s.vance === 'fear' ? 'You’ve got your entry. Let that be the end of it.' : 'I preferred you in grey. Suited the climate.'); return 'end'; }
    if (!s.vanceMet) {
      s.vanceMet = 1; a.mem!.met = true;
      await say('My favourite creditor. Come in. I’m having a drink on you.');
      await say(s.bluff ? 'The boys say you’re sleeping well. You must give me the address of your chemist.' : 'They say you’ve forgotten us. That usually means a gentleman wants his money.');
      await tell('His hand rests on a ledger. His other hand is below the desk.');
    } else await say('Have we found a price?');
    const known = has('collars');
    const i = await pick([
      { t: known ? '“Has anyone touched my collars?”' : 'Pass for the man in grey. Ask for his account.', tag: 'side', run: async () => {
        await say('Of course. One routine check, for your protection.');
        await say('What am I keeping for you? I’d like an exact inventory.', 60);
        if (known) {
          await hero('Four hundred and eleven red dog collars. All marked Biscuit. One with a bell.', 'angry');
          await tell('His hand comes up from under the desk, empty.');
          await say('I beg your pardon. Sign anywhere you please.', 50);
          await ledger('bluff'); G.fame(8);
        } else {
          await pick([{ t: '“Cash.”', tag: 'coin' }, { t: '“A body.”', tag: 'fear' }, { t: '“You tell me.”', tag: 'talk' }]);
          await say('That answer would cost the real owner a small fortune.', 46);
          await say('Try the storehouse, if you’re determined to be clever. Or come back with cash.');
          rel(CINDER, 'vance', -10);
        }
      } },
      { t: 'Buy the ledger · 220 credits', tag: 'coin', off: cash(220), run: async () => { pay(220); await say('Genuine money. What a relief after all these questions of identity.'); await ledger('paid'); } },
      { t: 'Frighten Vance · danger 7', tag: 'fear', run: async () => {
        if (S.canFrighten(G.save, 7)) { await hero('You know my name too. Think about where you heard it.', 'angry'); await tell('His eyes go to the window, then to the distance between you and the door.'); await say('I’ll put you down as paid. You’ll remember how helpful I was?', 50); s.vance = 'fear'; await ledger('fear'); for (const p of ['mirela', 'wick', 'daro']) rel(CINDER, p, 10); }
        else { await say(`Your renown’s ${S.renown(G.save)}. Come back at seven and I’ll tremble.`, 44); await say('Try it on a mirror first.'); }
      } },
      { t: 'Take it from him by force', tag: 'fear', run: async () => { await fightVance(); } },
      { t: 'Not yet', tag: 'bye' },
    ]);
    void i;
    return 'end';
  },
};
async function fightVance(): Promise<void> {
  const a = G.person('vance')!, say = by(a), b = G.inside!.building;
  await say('Outside. This desk is older than both of us.', 46);
  await G.ui.fade(true);
  const { leaveRoom } = await import('../game/places.ts');
  G.busy--; leaveRoom(); G.busy++;
  const v = makeFoe('vance', b.doorX, b.doorY + 60, { tag: 'vance', name: 'Marrow Vance', danger: 5 });
  v.aggro = true; v.cd = 1.2;
  for (const dx of [-110, 110]) { const q = near(G.map, b.doorX + dx, b.doorY + 70), f = makeFoe('gunner', q.x, q.y, { tag: 'vance', danger: 4 }); f.aggro = true; f.cd = 2; }
  const q = near(G.map, b.doorX, b.doorY + 170); G.player.x = q.x; G.player.y = q.y; G.snapCam();
  const w = G.person('vance'); if (w) w.gone = true;
  await G.ui.fade(false);
  G.ui.banner('Marrow Vance', 'Proprietor of everything in sight');
  const s = G.person('sable');
  if (s && !st().sableAlly) { s.say('There goes the deposit!', 2.6, 56); }
}
propHooks.push(async (p) => {
  const s = st();
  if (G.seed !== CINDER) return false;
  if (p.tag === 'collars') {
    if (has('collars')) { await tell('You find the one with the bell without having to count.'); return true; }
    await G.ui.picture('c_collars', ['The hinges lift clean off their pins.', 'Inside, red collars arranged in rows. Paper slips between the rows, each with a different number.', 'You know the little tooth marks round the buckle. You turn over a tag.']);
    evidence('collars');
    await hero('Biscuit. Every one of them. Four hundred and eleven.', 'sad');
    await hero('There’s one with a bell. Mine hated bells.', 'sad');
    log('411 collars. Same name. Different teeth, different repairs. Mine is still in my pocket.');
    G.sfx('quiet');
    return true;
  }
  if (p.tag === 'ledger') { if (s.digit2) await tell('A clean rectangle in the dust.'); else if (s.vanceDead) await ledger('dead'); else await tell('His fingers cover the clasp.'); return true; }
  return false;
});
export function roomCinder(b: Building, m: GameMap): void {
  if (b.role === 'store') { place(m, 'pr_common_0', 150, 122, { tag: 'collars', label: 'Padlocked crate', bw: 30, bh: 14, light: { r: 90, c: '#ff8a6a', dy: -20 } }); }
  if (b.role === 'base' && st().vanceDead) place(m, 'pr_common_13', 230, 128, { tag: 'ledger', label: 'Vance’s ledger', light: { r: 40, c: '#ffc36b', dy: -6 } });
}

// ================================ 112: MOSS CHOIR ===========================================================
export function peopleChoir(m: GameMap): Person[] {
  const s = st(), c = m.centre, away = s.choir === 'oom';
  const quiet = (n: number) => (s.choir ? away : n < 2);
  return [
    cast('oom', 'Prior Oom', 'oom', 'priest', ['devout', 'warm'], 3, door(m, 0, -40, 40), 0, { story: 'oom', title: 'Prior', likes: ['tea', 'bread', 'record'], pitch: 0.7, ties: [{ to: 'thessaly', kind: 'rival' }, { to: 'sporrel', kind: 'family' }] }),
    cast('thessaly', 'Thessaly', 'thessaly', 'scholar', ['curious', 'bitter'], 4, door(m, 0, 70, 60), 2, { story: 'thessaly', title: 'Tuner', likes: ['record', 'lens', 'book'], pitch: 1.3, ties: [{ to: 'oom', kind: 'rival' }, { to: 'ivy', kind: 'sweet' }] }),
    cast('sporrel', 'Sporrel', 'myco2', 'child', ['curious', 'warm'], 1, near(m, c.x + 90, c.y + 40), 0, { quiet: quiet(0), likes: ['toy', 'bread'], pitch: 1.4, ties: [{ to: 'oom', kind: 'family' }], greet: s.choir === 'third' || s.choir === 'thessaly' ? ['I’ve got a top note! Stand back!'] : undefined }),
    cast('bolete', 'Bolete', 'myco3', 'farmer', ['joker', 'proud'], 2, door(m, 1, 40, 44), 1, { quiet: quiet(1), likes: ['stew', 'whisky'], pitch: 0.8, trades: true, ties: [{ to: 'sporrel', kind: 'friend' }] }),
    cast('ivy', 'Ivorine', 'moth2', 'healer', ['timid', 'loyal'], 3, door(m, 3, -40, 44), 3, { quiet: quiet(2), likes: ['scarf', 'tea'], pitch: 1.35, trades: true, ties: [{ to: 'thessaly', kind: 'sweet' }], quest: { kind: 'fetch', item: 'gel', n: 4 }, tip: { kind: 'grey', text: 'grey:5', need: 12, price: 18 } }),
    cast('morel', 'Brother Morel', 'myco2', 'elder', ['devout', 'bitter'], 2, door(m, 4, 50, 44), 4, { quiet: quiet(3), likes: ['book', 'tea'], pitch: 0.75, ties: [{ to: 'oom', kind: 'friend' }], hue: 40, quest: { kind: 'hunt', enemy: 'slime', n: 4 }, tip: { kind: 'poi', poi: 'poi1', text: 'poi:grotto', need: 10, price: 16 } }),
    cast('vell', 'Vell', 'moth2', 'trader', ['greedy', 'curious'], 3, near(m, c.x - 100, c.y + 80), 2, { quiet: quiet(4), likes: ['watch', 'lens'], pitch: 1.2, hue: 60, trades: true, ties: [{ to: 'ivy', kind: 'friend' }], tip: { kind: 'seed', seed: findSeed(new Rng(1120), { poi: 'vault', maxDanger: 5 }), text: 'A gust blew my aunt past a vault with three pylons. She wrote the seed on a wing before she landed.', need: 14, price: 28 } }),
  ];
}
export function dressChoir(m: GameMap): void {
  const b = m.buildings[0]!, q = near(m, b.x - 130, b.y + 20);
  place(m, 'lm_saint', q.x, q.y, { bw: 44, bh: 18, tag: 'saint', label: 'The saint’s statue', light: { r: 80, c: '#c69bff', dy: -40 } });
}
export async function enterChoir(): Promise<void> {
  const s = st();
  if (s.choirIn) return;
  s.choirIn = 1;
  await scene(async () => {
    await hero('Wait. I know that tune. There’s a part that goes under it.');
    await wait(0.5);
    await tell('Twelve voices threading a chord together. One draws breath and never comes back in.');
    await hero('Eleven.', 'sad');
    log('I heard a voice drop out at Moss Choir. The others left space for it.');
  });
}
propHooks.push(async (p) => {
  const s = st();
  if (G.seed !== CHOIR) return false;
  if (p.tag === 'saint') {
    await tell('A man with a box, carved from a single mushroom stalk. Children have worn one outstretched hand smooth.');
    if (!s.saintSeen) { s.saintSeen = 1; await hero('They’ve given him a halo.', 'angry'); }
    return true;
  }
  if (p.tag === 'device') { await device(); return true; }
  return false;
});
export function roomChoir(b: Building, m: GameMap): void {
  if (b.role === 'temple') place(m, st().choir === 'thessaly' ? 'pr_common_12' : 'pr_common_15', 150, 108, { tag: 'device', label: st().choir ? 'Choir box' : 'The saint’s box', bw: 22, bh: 12, light: st().choir === 'thessaly' ? undefined : { r: 100, c: st().choir === 'third' ? '#ffcf75' : '#4fe8d0', dy: -14, flicker: !st().choir } });
}
const thessalyDead = () => !!W(CHOIR).people.thessaly?.dead;
async function device(): Promise<void> {
  const s = st(), gone = thessalyDead();
  if (s.choir) { await tell(s.choir === 'third' ? 'It returns the note a little warmer.' : s.choir === 'oom' ? 'The light gets brighter when you try to speak.' : 'A bent coil. Somebody’s threaded flowers through it.'); return; }
  if (!s.device) {
    s.device = 1;
    await tell('Three lenses, a coil and a bead of solder just where your thumb always slips.');
    await hero('I know this circuit. It’s my gun with the leads reversed.');
    await hero('It takes in the sound. Where’s the return wire?', 'angry');
    evidence('saint');
    log('The temple box draws voices in. I could fit a return path. Hear both sides before trying it.');
    G.sfx('quiet');
  }
  const parts = S.count(G.save, 'rift') >= 1 && S.count(G.save, 'copper') >= 3, heard = !!s.oom && (!!s.thessaly || gone);
  const i = await pick([
    { t: 'Leave it on, as Oom asks', tag: 'side', off: s.oom ? undefined : 'Talk to Oom', run: () => settle('oom') },
    { t: 'Smash it for Thessaly', tag: 'side', off: s.thessaly || gone ? undefined : 'Talk to Thessaly', run: () => settle('thessaly') },
    { t: 'Turn it round · 1 rift crystal, 3 copper wire', tag: 'heart', off: !heard ? 'Hear both of them' : parts ? undefined : 'Carry the parts in your bag', run: () => settle('third') },
    { t: 'Step away for now', tag: 'bye' },
  ], 'The saint’s box');
  if (!s.choir && i === 3) await tell('The box gives a tiny cough in somebody else’s voice.');
}
async function settle(how: 'oom' | 'thessaly' | 'third'): Promise<void> {
  const s = st(), oom = as('Prior Oom', 'oom', 0.7), th = as('Thessaly', 'thessaly', 1.3), gone = thessalyDead();
  s.choir = how;
  const o = M(CHOIR, 'oom'), t = M(CHOIR, 'thessaly');
  const plate = async () => { await tell('Underneath, a scratched-out signature. One square of the return address is still legible. The third.'); s.digit3 = 1; digit(2); };
  if (how === 'oom') {
    o.sided = 'with'; t.sided = 'against'; S.addRel(o, 30); S.addRel(t, -40); t.grudge = true;
    await plate();
    await oom('I shall have to learn to conduct with my hands. My wife always said I waved them about enough.', 44);
    if (gone) await tell('The tuning stand is empty. A page lifts in the draught from the box.'); else await th('Look at me. I want you to remember which voice was mine.', 46);
    await tell('On the way out you count nine. Before you reach the door, eight.');
    log('I left the box running. The Choirmother sleeps. We’re still losing singers.');
  } else if (how === 'thessaly') {
    t.sided = 'with'; o.sided = 'against'; S.addRel(t, 32); S.addRel(o, -30);
    await tell('Your wrench goes through the coil. A crowd of voices rushes past your ears, each one trying to finish a different word.');
    G.sfx('boom'); G.shake(8); await plate();
    await oom('Hush! For pity’s sake, she’ll hear us!', 50);
    if (gone) await tell('A child takes a breath and holds the highest note you’ve ever heard.'); else await th('Sporrel, darling. Top note. Now.', 46);
    // Before 1.1 she could be met and killed in her den first. She does not get up twice.
    if (s.mother === 0) { await tell('You all wait for the ground to answer. A little dust comes down. That’s all.'); log('The box is broken. The singers have their voices back. Nothing under the moss is left to hear them.'); }
    else { await tell('The ground draws a breath big enough to lift a house.'); s.mother = 1; log('The box is broken. The singers have their voices back. The Choirmother heard.'); }
  } else {
    S.take(G.save, 'rift', 1); S.take(G.save, 'copper', 3);
    for (const q of [o, t]) { q.sided = 'both'; S.addRel(q, 30); q.grudge = false; }
    await tell(gone ? 'Oom holds the lamp. You prop the wire on an empty tuning stand.' : 'Oom holds the lamp. Thessaly feeds the copper. When your hand begins to shake, one of them puts a hand under your wrist.');
    G.sfx('upgrade'); await plate();
    await tell('The switch clicks. A child sings a very high note. Stops. Tries a higher one.');
    await oom('My granddaughter. Oh, I’d forgotten how flat she is.', 45);
    if (gone) await tell('On the stand a pencil mark in Thessaly’s hand. “Comes in early. Let her.”'); else await th('She’s singing the next bar, Oom. Catch up.', 44);
    await tell('Deep below, something rolls over, finds the bass part and settles.');
    G.fame(12); G.save.helped++; S.addWeapon(G.save, 'hive') ? G.toast('A Swarm Hive from the choir', 56) : G.award('rift', 2);
    log('I wired in a return. The choir can sing again. Something under the moss sings with them.');
  }
  for (const p of ['sporrel', 'bolete', 'ivy', 'morel', 'vell']) rel(CHOIR, p, how === 'oom' ? -6 : 18);
  for (const p of G.people) if (['sporrel', 'bolete', 'ivy', 'morel', 'vell'].includes(p.id)) p.quiet = how === 'oom';
  clearBubbles();
  G.sfx('quest');
  G.persist();
}
STORY.oom = {
  safe: true,
  before: async (a) => {
    const s = st(), say = by(a);
    if (s.oom) return;
    s.oom = 1; a.mem!.met = true;
    if (s.choir === 'thessaly') { await say('You brought our voices back. I was going to ask if you knew what lived under us. I think you do now.', 45); return 'menu'; }
    await say('You’ve come back so young! Did we keep you waiting that long?', 47);
    await hero('I’m looking for the man on the statue.');
    await say('Ah. So was he, towards the end.', 44);
    await say('The cough took hold in the caves. He sat up all night with my wife. When she asked for the same story a fourth time, he began again at the beginning.');
    await say('He built us a box to keep the Choirmother asleep. Once she heard us singing through the rock. There are houses down there still.', 45);
    if (thessalyDead()) { await say('Yes, we lose a voice now and then. I call that mercy. Thessaly once made me say it in front of the whole choir.'); await say('See the box in the temple. Judge for yourself.'); }
    else await say('Yes, we lose a voice now and then. I call that mercy. Thessaly has another word for it. See the box in the temple. Judge for yourself.');
    log('Oom fears waking the Choirmother. The stranger built the temple box to hide the choir.');
    return 'menu';
  },
  greet: () => { const c = st().choir; return c === 'third' ? 'Bass this morning. First time since our wedding.' : c === 'thessaly' ? 'I’m still cross. I’m also learning the second verse.' : c === 'oom' ? 'Good… There was another half to that.' : undefined; },
};
STORY.thessaly = {
  before: async (a) => {
    const s = st(), say = by(a);
    if (s.thessaly || a.ally || a.tag === 'crew') return;
    s.thessaly = 1; a.mem!.met = true;
    if (s.choir === 'oom') { await say('You made a decision about my voice before you’d heard it. I’m Thessaly. I used to tune forty of us.', 46); return 'menu'; }
    await say('Turn sideways. Thank you. Harder to see him that way.', 46);
    await say('I tune forty voices. I keep forty places on the page. Today I can put a tick by eleven.');
    await say('Sporrel opens her mouth and I can see her tongue making the shapes. I take her part so she can still come in on time.', 45);
    if (W(CHOIR).people.ivy?.dead) { await say('Ivorine made me write down the first thing she ever said to me. “You’re stood on my foot.”'); await say('Some days I can still get the sound of it right.', 45); }
    else { await say('Yesterday Ivorine asked me to write down the first thing she ever said to me.'); await say('I said, “You’re stood on my foot.” She said, “Good. Now we’ve got a copy.”', 45); }
    await say('I want that box smashed. Oom wants the old thing underneath us asleep. I want her to hear what we sound like when we’re angry.');
    log('Thessaly can account for eleven voices out of forty. She wants the box broken.');
    return 'menu';
  },
  greet: (a) => (a.ally || a.tag === 'crew' ? 'Your motor’s in B flat. A little sharp when you lean on it.' : st().choir === 'oom' ? 'I’m saving my breath. It’s getting scarce here.' : undefined),
  topics: (a) => {
    const s = st(), say = by(a), m = a.mem!;
    if (a.ally || a.tag === 'crew') return [{ t: 'What do you hear out there?', tag: 'talk', run: async () => { await say('Every world’s got an interval. At your place there’s a little space after the second beat. I keep wanting to come in there.', 45); } }];
    if (s.choir === 'third' || s.choir === 'thessaly' && !s.mother) return [{ t: 'Come with me', tag: 'join', off: m.rel >= 25 ? undefined : 'Get to know Thessaly better', run: async () => { await say('They’ve started tuning to each other. Yesterday they sent me outside to see how far the sound went.'); await say('I’d like to find out. I choose the music.', 44); join(a); refreshCrew(); return 'end' as const; } }];
    return [];
  },
};

// ================================ 808: HALDEN ==================================================================
export function dressHalden(m: GameMap): void {
  const s = st(), b = m.buildings.find((q) => q.role === 'garage');
  if (b && !G.save.dog && s.crumbAway !== 1) { const d = makeDog('crumb', b.doorX + 40, b.doorY + 16); d.pet = false; d.still = true; d.tag = 'crumb'; d.team = 'folk'; G.actors.push(d); m.add({ sprite: '', x: b.doorX + 40, y: b.doorY + 16, bw: 0, bh: 0, kind: 'use', tag: 'crumb', label: 'Dog at the door' }); }
}
export async function enterHalden(): Promise<void> {
  const s = st();
  if (s.halden) return;
  s.halden = 1;
  await scene(async () => {
    await hero('Anybody in?');
    await wait(1);
    await tell('Somewhere a shop sign swings. You watch it strike the wall. You wait for the sound.');
    await hero('I know that slope. That’s the shop that sells pears hard enough to drive nails.', 'sad');
    await hero('We live up the road.');
    log('Halden has my street. My garage should be at the top of it. No sign of anyone yet.');
  });
}
/** Crumb comes home. The same handler serves the garage door and any later visit. */
async function adopt(): Promise<void> {
  const s = st();
  if (G.save.dog) return;
  G.save.dog = true; s.walkies = 1; G.sfx('bark');
  await tell('She checks the road. Then she takes the cuff of your sleeve between her teeth and pulls you outside.');
  await hero('All right. You show me which way.', 'smile');
  G.toast('Crumb has joined you', 63); log('I told the voice on the tape I’d take care of Crumb. I think she has plans for me too.');
  const w = G.outside ?? G, q = w.map.byTag.get('crumb');
  w.actors = w.actors.filter((a) => a.tag !== 'crumb'); if (q) w.map.removeProp(q);
  refreshCrew(); G.persist();
}
propHooks.push(async (p) => {
  const s = st();
  if (G.seed !== HALDEN) return false;
  if (p.tag === 'crumb') {
    if (s.tape && !G.save.dog) {
      s.crumb = 1;
      if (s.crumbFed) await tell('Crumb rests her full weight against your shin.');
      else { s.crumbFed = 1; await tell('Crumb noses the empty saucepan across the step to you. Then she sits on your boots.'); }
      await pick([
        { t: '“Come on home, Crumb.”', tag: 'heart', run: adopt },
        { t: 'Refill the bowl and let her stay', tag: 'bye', run: () => tell('She waits until you’ve put the pan down before she lifts her chin from your boot.') },
      ]);
    } else if (!s.crumb) {
      s.crumb = 1;
      await tell('A grey dog sits squarely outside the garage. Her tail has swept a fan in the dirt.');
      await hero('Hey. Are you on duty?', 'sad');
      await tell('She turns just far enough for you to read the tag. CRUMB. One eye stays on the road.');
      await hero('Well, Crumb. Where’s everybody else?');
      await tell('She sniffs your sleeve and makes a little room beside her.');
      log('Crumb is alive outside the Halden garage. She’s keeping watch.');
    } else await tell('Her tail sweeps the dirt once. Back to work.');
    return true;
  }
  if (p.tag === 'tapes') { await tapes(); return true; }
  return false;
});
export function roomHalden(b: Building, m: GameMap): void {
  if (b.role !== 'garage') return;
  place(m, 'pr_common_6', 150, 132, { tag: 'tapes', label: 'Tape recorder', light: { r: 40, c: '#ff8a5a', dy: -8 } });
}
const relayOn = () => { const d = W(HALDEN), q = (G.outside?.map ?? G.map).pois.find((z) => z.kind === 'relay'); return !!q && !!d.opened[q.tag]; };
async function tapes(): Promise<void> {
  const s = st(), me = as('Your own voice', 'radio', 1.02);
  if (s.tape) { await me('…good biscuits on the third shelf. She knows which tin. Don’t let her tell you otherwise.'); return; }
  if (!relayOn()) {
    await tell('A cassette in your handwriting. IN CASE HE COMES BACK. You push Play. The key won’t stay down.');
    await hero('This street runs off the relay tower. I’ll need to start it up.');
    if (!s.relayAsk) { s.relayAsk = 1; log('Get the relay working, then play the cassette in the garage.'); const q = G.outside?.map.pois.find((z) => z.kind === 'relay'); if (q && !W(HALDEN).found.includes(q.tag)) W(HALDEN).found.push(q.tag); G.toast('Relay marked on the map', 43); }
    return;
  }
  s.tape = 1; s.digit4 = 1;
  await tell('The strip light blinks on. The tape’s already running. It’s your voice, halfway through a sentence.');
  await me('…can hear this, it’s day nine. My name’s {n}. I live here with a grey dog called Crumb.');
  await me('First night, a man came through the ring. He knew how to turn off the alarm. He gave me a little speech about what had to happen to my dog.');
  await me('Then she sat on his boots. For an hour he stood there with his arm out. Finally he sat down too. She washed his face.');
  await me('He left her with me. He went into town. I followed him as far as the fruit shop.');
  await me('He bought a pear. Told the man behind the counter to keep the change. Yesterday that man couldn’t say his own name. Today it’s the whole street.');
  await me('Crumb’s fine. She’s just eaten the heel off my slipper. If you come back here looking for the first case, start at the pear shop.', 47);
  await me('I tried to call you. I’m four digits into your address. Fourth one’s on the wall, there, in case my voice—');
  digit(3);
  evidence('tape');
  G.award('tape', 1);
  await me('Would somebody please look after my dog?');
  await tell('A chair scrapes. Two taps against the recorder. One bark, so close it rattles the little speaker.');
  log('Grey spared Crumb. By the ninth day Halden had lost its voices. The first person to fall silent spoke to Grey in the fruit shop.');
  G.fame(6);
  await scene(async () => {
    await hero('If he comes back to an empty town, he’ll think it’s because he let her live.', 'sad');
    await wait(0.5);
    await tell('One scratch at the door. A grey muzzle presses through the gap.');
    await pick([
      { t: '“Come on home, Crumb.”', tag: 'heart', run: adopt },
      { t: 'Leave food and let her keep watch', tag: 'bye', run: async () => { await tell('You fill the bowl, then a saucepan. She keeps an eye on the road while you work.'); log('I left food for Crumb. She’s still on watch outside the garage at 808.'); } },
    ]);
  });
}

// ================================ shared ==========================================================================
G.hooks.kill.push((a) => {
  const s = st();
  if (G.seed === CINDER && a.def?.id === 'vance') {
    s.vanceDead = 1; M(CINDER, 'vance').dead = true;
    for (const p of ['sable', 'mirela', 'wick', 'daro']) rel(CINDER, p, 22);
    rel(CINDER, 'ruk', 8); G.save.helped++;
    log('Vance is dead. For the first time the gate belongs to whoever turns up to open it.');
    if (!s.digit2) G.toast('Search the ledger on Vance’s desk', 43);
    const r = G.person('ruk'); if (r) { r.say('Who do I ask for a day off?', 3, 50); r.still = false; }
  }
  // The one the box was holding down, and nothing else that happens to share her shape.
  if (G.seed === CHOIR && a.tag === 'mother') { s.mother = 0; log('The Choirmother’s dead. They’re arguing about who gets to start the next song.'); for (const p of ['oom', 'thessaly', 'ivy', 'bolete']) rel(CHOIR, p, 10); }
});
let mother = 0;
G.hooks.end.push(() => { mother = 0; });
export function tickNames(dt: number): void {
  const s = st();
  if (G.seed === CHOIR && G.kind === 'world' && s.mother && !G.busy) {
    mother -= dt;
    if (mother < 0 && !G.actors.some((a) => a.def?.id === 'choirmother' && !a.dead)) {
      mother = 5;
      const q = near(G.map, G.map.centre.x, G.map.centre.y + 130), f = makeFoe('choirmother', q.x, q.y, { tag: 'mother', name: 'The Choirmother', danger: 4 });
      f.aggro = true; f.cd = 1.5; G.shake(8); G.sfx('boom'); G.ui.banner('The Choirmother', 'A century of sleep, interrupted');
    }
  }
}

export function goalNames(): { text: string; seed?: number; at?: () => Spot } | null {
  const s = st(), here = G.kind === 'world' || G.kind === 'interior' ? G.seed : -9;
  if (here === CINDER && !s.digit2) return s.vanceDead ? { text: 'Get the ledger from his desk', at: () => (G.inside?.building.role === 'base' ? prop('ledger') : room('base')) } : !s.vanceMet ? { text: 'Find Vance in the warehouse', at: () => whereIs('vance') } : !has('collars') ? { text: 'Get the ledger · search the storehouse for leverage', at: () => (G.inside?.building.role === 'store' ? prop('collars') : room('store')) } : { text: 'Get Vance’s ledger', at: () => whereIs('vance') };
  if (here === CHOIR && !s.digit3) return !s.oom ? { text: 'Meet Prior Oom', at: () => whereIs('oom') } : !s.thessaly && !thessalyDead() ? { text: 'Speak to Thessaly', at: () => whereIs('thessaly') } : { text: 'Decide the fate of the temple box', at: () => (G.inside?.building.role === 'temple' ? prop('device') : room('temple')) };
  if (here === HALDEN && !s.digit4) return s.relayAsk && !relayOn() ? { text: G.hostiles().some((a) => a.tag === 'relay') ? 'Defeat the Warden and start the relay' : 'Start the relay tower', at: () => (G.kind === 'interior' ? exit() : G.map.pois.find((p) => p.kind === 'relay')) } : { text: s.relayAsk ? 'Play the garage tape' : 'Find the garage', at: () => (G.inside?.building.role === 'garage' ? prop('tapes') : room('garage')) };
  const left = [[CINDER, 'digit2', 'Cinder Key'], [CHOIR, 'digit3', 'Moss Choir'], [HALDEN, 'digit4', 'Halden']].filter((q) => !s[q[1] as string]);
  if (!left.length) return null;
  return { text: `Check his trail · ${left.map((q) => `${q[0]} ${q[2]}`).join(', ')}`, seed: left[0]![0] as number };
}
export type { Prop };

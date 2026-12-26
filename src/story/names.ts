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
    cast('sable', 'Sable Quin', 'sable', 'drifter', ['bitter', 'loyal'], 5, near(m, c.x + 120, c.y + 70), 4, { story: 'sable', title: 'Smuggler', likes: ['whisky', 'record', 'scarf'], pitch: 1.12, ties: [{ to: 'wick', kind: 'friend' }, { to: 'vance', kind: 'owes' }], greet: free ? ['Hear that? Just water.', 'No one following me!'] : ['Walk with me. Quick.'] }),
    cast('ruk', 'Ruk', 'saurian1', 'guard', ['loyal', 'timid'], 5, door(m, 0, 60, 40), 0, { story: 'ruk', still: !free, title: free ? 'Harbour watch' : 'Door', likes: ['stew', 'toy'], pitch: 0.72, ties: [{ to: 'vance', kind: 'owes' }, { to: 'mirela', kind: 'sweet' }], dispute: { id: 'debt', side: 'a', other: 'mirela' } }),
    cast('mirela', 'Mirela', 'mechanic', 'tinker', ['proud', 'warm'], 3, door(m, 2, 40, 44), 2, { likes: ['record', 'tea', 'whisky'], pitch: 1.1, ties: [{ to: 'ruk', kind: 'rival' }, { to: 'wick', kind: 'family' }], trades: true, dispute: { id: 'debt', side: 'b', other: 'ruk' }, quest: { kind: 'fetch', item: 'alloy', n: 2 }, tip: { kind: 'poi', poi: 'poi2', text: 'poi:vault', need: 14, price: 25 } }),
    cast('wick', 'Old Wick', 'oldman', 'fisher', ['joker', 'bitter'], 2, door(m, 1, -50, 44), 1, { likes: ['whisky', 'bread'], pitch: 0.95, ties: [{ to: 'mirela', kind: 'family' }, { to: 'sable', kind: 'friend' }], quest: { kind: 'hunt', enemy: 'slagbeetle', n: 4 }, tip: { kind: 'seed', seed: findSeed(new Rng(470), { biome: 'drowned', maxDanger: 5, minRich: 1.2 }), text: 'I used to sail a sea so clear you could see the bottom. I still know that world’s number by heart.', need: 16, price: 30 } }),
    cast('daro', 'Daro', 'punk', 'smith', ['joker', 'greedy'], 4, door(m, 4, 30, 44), 4, { likes: ['record', 'whisky'], pitch: 1.0, ties: [{ to: 'wick', kind: 'friend' }], trades: true, quest: { kind: 'clear', poi: 'poi0' } }),
  ];
}
export async function enterCinder(): Promise<void> {
  const s = st();
  if (s.cinder) return;
  s.cinder = 1;
  await scene(async () => {
    await G.ui.picture('c_cinder', ['Ash is falling on a harbour town, soft and slow, like warm snow.', 'On the quay stands a stone gate, taller than any of the houses. The air inside it hums.']);
    await hero('There’s ash on my tongue already. What a lovely place to sell somebody a doorway.');
    const g = extra('gunner', G.player.x + 90, G.player.y - 60, G.player), b = extra('gunner', G.player.x + 120, G.player.y - 34, G.player);
    look(g); await wait(0.5);
    const A = as('Gunman', 'gunner', 0.85, g), B = as('Other gunman', 'gunner', 1, b);
    await A('Nobody goes past the— oh! Sorry, sir.', 47);
    await B('Look at him. He looks twenty years younger.');
    await A('You mean well rested. Been sleeping better, have we, sir?');
    await tell('The second man slowly takes his finger off the trigger. They think you’re the man in grey.');
    const i = await pick([
      { t: 'Play along. “Like a baby.”', tag: 'side' },
      { t: '“We’ve never met.”', tag: 'talk' },
      { t: '“Who am I?”', tag: 'ask' },
    ]);
    if (i === 0) { s.bluff = 1; await A('Very good, sir. Mr. Vance is in the warehouse. Your room in the storehouse hasn’t been touched. I swear it.'); await B('And I’ll swear to that too.', 50); }
    if (i === 1) { await A('Understood, sir. We’ve never met you either.', 50); await B('And nobody told you that Mr. Vance is in the warehouse.'); }
    if (i === 2) { await A('You sold Mr. Vance the gate, sir, and took a locked room as payment. Am I meant to say your name out loud?', 50); }
    for (const q of [g, b]) { void import('./lib.ts').then((l) => l.walkTo(q, q.x + 260, q.y - 150, 80)).then(() => (q.gone = true)); }
    await wait(0.6);
    await hero(i === 0 ? 'They think I’m him. I could get a long way with that.' : 'They had a clear shot. Then they saw my face and lost their nerve.');
    log('Vance runs Cinder Key from the warehouse. His men mistook me for the man who sold him the gate. The storehouse is worth a look too.');
  });
}
STORY.ruk = {
  greet: () => (st().vanceDead ? 'I planted beans by the gate. Someone ought to use the land.' : st().bluff ? 'Your room’s safe, sir. I haven’t so much as sniffed the keyhole.' : 'Boss is expecting someone who looks like you. You’re close enough.'),
};
STORY.sable = {
  before: async (a) => {
    const s = st(), say = by(a);
    if (s.sable || a.ally || a.tag === 'crew') return;
    s.sable = 1; a.mem!.met = true;
    await say('You’re the wrong one.');
    await say('The other one walks past dogs carefully, like he’s scared of waking a baby. You’re looking for yours round every corner.');
    await hero('Is it that obvious?', 'sad');
    await say('To a smuggler? Painfully.', 45);
    if (s.digit2 || s.vanceDead) { await say('I’m Sable Quin. Vance took my boat, then charged me mooring fees while he used it. That’s what happens when one man owns an island.'); return 'menu'; }
    await say('I’m Sable Quin. I ran freight through that gate until Vance took my boat for unpaid fees. Now he charges me mooring every day I’m on land.');
    await say('He keeps a ledger in the warehouse, and I want my page out of it. His gate seller rented a room in the storehouse. I’d look there first.');
    log('Sable wants her debt page torn out of Vance’s ledger, which is in the warehouse. The storehouse may give me something to use on him.');
    return 'menu';
  },
  greet: (a) => (a.ally || a.tag === 'crew' ? (['I once slept in an eel crate. This is a palace.', 'Which end needs lifting?', 'You talk to your bed. I used to talk to my boat. She creaked in all the right places.'][S.day(G.save) % 3]!) : undefined),
  topics: (a) => {
    const s = st(), m = a.mem!, say = by(a), out: Topic[] = [];
    if (a.ally || a.tag === 'crew') return [{ t: 'Why come with me?', tag: 'talk', run: async () => { await say(num('sableTalk') ? 'You asked me that before. Then you just stood there and let me think. I don’t get much of that.' : 'To travel. Also for the hazard pay, which we’re still negotiating.', num('sableTalk') ? 45 : undefined); s.sableTalk = 1; } }];
    if (!s.digit2 && !s.vanceDead) out.push({ t: 'How do I get the ledger?', tag: 'ask', run: async () => {
      await say('Buy it. Or build a big enough reputation to scare him. Or pass yourself off as the man who sold him the gate.');
      await say(has('collars') ? 'You’ve seen what’s in that crate. Make him think you’ve counted every one.' : 'He’ll ask what you’ve got stored with him. Find out before you try it.');
      await say('And if all else fails, he likes to settle things outside. Less glass to replace.');
    } });
    if (s.digit2 || s.vanceDead || s.sablePage) out.push({ t: 'Come with me', tag: 'join', off: m.rel >= 12 ? undefined : 'Earn Sable’s trust', run: async () => { await say(s.sablePage ? 'You tore out my page. I’ve never heard a sound worth so much money.' : s.vanceDead ? 'Vance is dead. I’d like to put some water between me and whoever takes over his desk.' : 'He may still have my name on file. That doesn’t mean he gets to keep the rest of me.'); await say('I’ll take a berth with you. No uniforms, no saluting, and if it floats, I steer.', 44); join(a); refreshCrew(); return 'end' as const; } });
    return out;
  },
};
const ledger = async (how: string): Promise<void> => {
  const s = st();
  s.digit2 = 1; s.vance = how;
  await tell('The entry reads: GATE, USED. PAID IN STORAGE. There are five boxes for the buyer’s home number. Four are blotted out. The second bled through.');
  digit(1);
  await tell('Another page reads: QUIN, S. A daily fee for the boat, and a second fee for keeping her account open.');
  await pick([
    { t: 'Tear out Sable’s page', tag: 'heart', run: async () => { s.sablePage = 1; rel(CINDER, 'sable', 30); await tell('The stitching gives way and the page comes out. You pocket it.'); if (how !== 'dead') rel(CINDER, 'vance', -15); } },
    { t: 'Leave her account intact', tag: 'bye', run: () => { rel(CINDER, 'sable', -12); } },
  ]);
  log(`Vance’s ledger gave me the second digit of the grey man’s home number. ${{ paid: 'I paid his price.', fear: 'I scared him into handing it over.', bluff: 'I passed myself off as his customer.', dead: 'I took it from his desk after killing him.' }[how] ?? ''}`);
};
STORY.vance = {
  safe: true,
  before: async (a) => {
    const s = st(), say = by(a);
    if (s.digit2) { await say(s.vance === 'fear' ? 'You’ve had what you wanted. Let that be the end of it.' : 'I liked you better in grey. It suited the climate.'); return 'end'; }
    if (!s.vanceMet) {
      s.vanceMet = 1; a.mem!.met = true;
      await say('My favourite creditor! Come in. I’m having a drink in your honour.');
      await say(s.bluff ? 'My boys say you’ve been sleeping well. You must give me the name of your chemist.' : 'My boys say you don’t remember us. That usually means a gentleman wants his money.');
      await tell('One of his hands rests on a ledger. The other is out of sight under the desk.');
    } else await say('Have we settled on a price?');
    const known = has('collars');
    const i = await pick([
      { t: known ? '“Has anyone touched my collars?”' : 'Pretend to be the man in grey', tag: 'side', run: async () => {
        await say('Of course not. But first, one routine check, for your own protection.');
        await say('What exactly am I keeping in storage for you? I’d like a full inventory.', 60);
        if (known) {
          await hero('Four hundred and eleven red dog collars. Every one marked Biscuit. One has a bell on it.', 'angry');
          await tell('His hand comes up from under the desk, empty.');
          await say('I beg your pardon. Look through whatever you like.', 50);
          await ledger('bluff'); G.fame(8);
        } else {
          await pick([{ t: '“Cash.”', tag: 'coin' }, { t: '“A body.”', tag: 'fear' }, { t: '“You tell me.”', tag: 'talk' }]);
          await say('The real owner of that room would never give such an answer.', 46);
          await say('If you’re set on being clever, take a look in the storehouse first. Or come back with cash.');
          rel(CINDER, 'vance', -10);
        }
      } },
      { t: 'Buy the ledger · 220 credits', tag: 'coin', off: cash(220), run: async () => { pay(220); await say('Real money! What a relief after all this trouble over who’s who.'); await ledger('paid'); } },
      { t: 'Frighten Vance · danger 7', tag: 'fear', run: async () => {
        if (S.canFrighten(G.save, 7)) { await hero('You know my name. Think about where else you’ve heard it.', 'angry'); await tell('His eyes go to the window, then measure the distance between you and the door.'); await say('I’ll put you down as paid in full. You will remember how helpful I was?', 50); s.vance = 'fear'; await ledger('fear'); for (const p of ['mirela', 'wick', 'daro']) rel(CINDER, p, 10); }
        else { await say(`Your renown’s ${S.renown(G.save)}. Come back at seven and I’ll tremble.`, 44); await say('Try that look on a mirror first.'); }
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
  if (s && !st().sableAlly) { s.say('There goes my deposit!', 2.6, 56); }
}
propHooks.push(async (p) => {
  const s = st();
  if (G.seed !== CINDER) return false;
  if (p.tag === 'collars') {
    if (has('collars')) { await tell('You find the collar with the bell without having to count.'); return true; }
    await G.ui.picture('c_collars', ['You lift the lid clean off its hinges.', 'Inside, red dog collars lie in neat rows. Paper slips separate them, each slip marked with a different world number.', 'You know those little tooth marks around the buckle. You turn over a name tag.']);
    evidence('collars');
    await hero('Biscuit. Every single one says Biscuit. Four hundred and eleven of them.', 'sad');
    await hero('This one has a bell on it. My Biscuit hated bells.', 'sad');
    log('A crate of 411 collars, all named Biscuit, one from each world he visited. My Biscuit’s collar is still in my pocket.');
    G.sfx('quiet');
    return true;
  }
  if (p.tag === 'ledger') { if (s.digit2) await tell('There’s only a clean rectangle in the dust where the ledger used to be.'); else if (s.vanceDead) await ledger('dead'); else await tell('Vance’s fingers cover the clasp of the ledger. He isn’t letting go.'); return true; }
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
    cast('sporrel', 'Sporrel', 'myco2', 'child', ['curious', 'warm'], 1, near(m, c.x + 90, c.y + 40), 0, { quiet: quiet(0), likes: ['toy', 'bread'], pitch: 1.4, ties: [{ to: 'oom', kind: 'family' }], greet: s.choir === 'third' || s.choir === 'thessaly' ? ['I’ve got a top note!'] : undefined }),
    cast('bolete', 'Bolete', 'myco3', 'farmer', ['joker', 'proud'], 2, door(m, 1, 40, 44), 1, { quiet: quiet(1), likes: ['stew', 'whisky'], pitch: 0.8, trades: true, ties: [{ to: 'sporrel', kind: 'friend' }] }),
    cast('ivy', 'Ivorine', 'moth2', 'healer', ['timid', 'loyal'], 3, door(m, 3, -40, 44), 3, { quiet: quiet(2), likes: ['scarf', 'tea'], pitch: 1.35, trades: true, ties: [{ to: 'thessaly', kind: 'sweet' }], quest: { kind: 'fetch', item: 'gel', n: 4 }, tip: { kind: 'grey', text: 'grey:5', need: 12, price: 18 } }),
    cast('morel', 'Brother Morel', 'myco2', 'elder', ['devout', 'bitter'], 2, door(m, 4, 50, 44), 4, { quiet: quiet(3), likes: ['book', 'tea'], pitch: 0.75, ties: [{ to: 'oom', kind: 'friend' }], hue: 40, quest: { kind: 'hunt', enemy: 'slime', n: 4 }, tip: { kind: 'poi', poi: 'poi1', text: 'poi:grotto', need: 10, price: 16 } }),
    cast('vell', 'Vell', 'moth2', 'trader', ['greedy', 'curious'], 3, near(m, c.x - 100, c.y + 80), 2, { quiet: quiet(4), likes: ['watch', 'lens'], pitch: 1.2, hue: 60, trades: true, ties: [{ to: 'ivy', kind: 'friend' }], tip: { kind: 'seed', seed: findSeed(new Rng(1120), { poi: 'vault', maxDanger: 5 }), text: 'A gust once blew my aunt past a vault with three pylons. She wrote its world number on her wing before she landed.', need: 14, price: 28 } }),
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
    await G.ui.picture('c_choir', ['The ground’s so soft that your boots don’t make a sound. Everything here is moss or mushroom, and some of the mushrooms have windows.', 'In the clearing, people are standing in a ring, singing. There’s a gap in it, just wide enough for one more.']);
    await hero('Wait. I know that tune. There’s meant to be a harmony underneath.', 'smile');
    await wait(0.5);
    await tell('Twelve voices are weaving one chord. Then one takes a breath and never comes back in.');
    await hero('Now there are only eleven.', 'sad');
    log('I heard a voice drop out of the choir at Moss Choir. The other singers left a space where it should have been.');
  });
}
propHooks.push(async (p) => {
  const s = st();
  if (G.seed !== CHOIR) return false;
  if (p.tag === 'saint') {
    await tell('A statue of a man holding a box, carved from a single giant mushroom stalk. Children have worn one outstretched hand smooth.');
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
  if (s.choir) { await tell(s.choir === 'third' ? 'It hums the note back to you, a little warmer than you sang it.' : s.choir === 'oom' ? 'The box’s light grows brighter whenever you try to speak.' : 'A bent coil. Someone has threaded flowers through it.'); return; }
  if (!s.device) {
    s.device = 1;
    await tell('Inside are three lenses, a coil, and a blob of solder right where your thumb always slips.');
    await hero('I know this circuit. It’s my portal gun with the wires reversed.', 'shock');
    await hero('It pulls their voices in. Where’s the wire to send them back?', 'angry');
    evidence('saint');
    log('The box in the temple draws the singers’ voices in. I could add a return wire. I should hear from both sides before I try.');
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
  const plate = async () => { await tell('Under the box is a scratched-out signature, and part of a return address. Only one box of the number is readable: the third digit.'); s.digit3 = 1; digit(2); };
  if (how === 'oom') {
    o.sided = 'with'; t.sided = 'against'; S.addRel(o, 30); S.addRel(t, -40); t.grudge = true;
    await plate();
    await oom('I shall have to learn to conduct with my hands, then. My wife always said I waved them about enough.', 44);
    if (gone) await tell('Her tuning stand is empty. A page lifts in the draught from the box.'); else await th('Look at me. I want you to remember which voice was mine.', 46);
    await tell('On your way out you count nine voices. Before you reach the door, there are eight.');
    log('I left the box running. The Choirmother stays asleep, but the singers are still losing their voices.');
  } else if (how === 'thessaly') {
    t.sided = 'with'; o.sided = 'against'; S.addRel(t, 32); S.addRel(o, -30);
    await tell('Your wrench goes through the coil. A crowd of voices rushes past your ears, each one trying to finish a different word.');
    G.sfx('boom'); G.shake(8); await plate();
    await oom('Hush! For pity’s sake, she’ll hear us!', 50);
    if (gone) await tell('A child takes a breath and sings the highest note you’ve ever heard.'); else await th('Sporrel, darling. Top note. Now.', 46);
    // Before 1.1 she could be met and killed in her den first. She does not get up twice.
    if (s.mother === 0) { await tell('You all wait for the ground to answer. A little dust trickles down, and that’s all.'); log('I broke the box, and the singers have their voices back. There’s nothing left under the moss to hear them.'); }
    else { await tell('Beneath you, something draws a breath big enough to lift a house.'); s.mother = 1; log('I broke the box, and the singers have their voices back. But the Choirmother heard them, and she’s awake.'); }
  } else {
    S.take(G.save, 'rift', 1); S.take(G.save, 'copper', 3);
    for (const q of [o, t]) { q.sided = 'both'; S.addRel(q, 30); q.grudge = false; }
    await tell(gone ? 'Oom holds the lamp. You prop the return wire on an empty tuning stand.' : 'Oom holds the lamp and Thessaly feeds you the copper wire. When your hand starts to shake, one of them steadies your wrist.');
    G.sfx('upgrade'); await plate();
    await tell('The switch clicks. A child sings a very high note, stops, then tries an even higher one.');
    await oom('That’s my granddaughter. Oh, I’d forgotten how flat she is.', 45);
    if (gone) await tell('On the empty stand is a pencil note in Thessaly’s hand: “Sporrel comes in early. Let her.”'); else await th('She’s already singing the next bar, Oom. Keep up.', 44);
    await tell('Deep underground, something rolls over, finds the bass line, and settles back to sleep.');
    G.fame(12); G.save.helped++; S.addWeapon(G.save, 'hive') ? G.toast('A Swarm Hive from the choir', 56) : G.award('rift', 2);
    log('I added a return wire. The choir can sing again, and the thing under the moss sings along with them.');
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
    await say('You’ve come back, and looking so young! Did we keep you waiting that long?', 47);
    await hero('I’m looking for the man your statue shows.');
    await say('Ah. By the end, he was looking for himself too.', 44);
    await say('When the voice sickness took hold, he sat up all night with my wife. She asked for the same story four times, and he told it four times.');
    await say('He built that box to keep the Choirmother asleep. She once heard us singing through the rock. There are still houses buried down there.', 45);
    if (thessalyDead()) { await say('Yes, we still lose a voice now and then. I call that mercy. Thessaly once made me say it in front of the whole choir.'); await say('Go and see the box in the temple. Judge for yourself.'); }
    else await say('Yes, we still lose a voice now and then. I call that mercy; Thessaly calls it something else. See the box in the temple and judge for yourself.');
    log('Oom is afraid of waking the Choirmother. The grey man built the box in the temple to hide the choir from her.');
    return 'menu';
  },
  greet: () => { const c = st().choir; return c === 'third' ? 'I sang bass this morning. First time since our wedding.' : c === 'thessaly' ? 'I’m still cross with you. I’m also learning the second verse.' : c === 'oom' ? 'Good… There was more of that word.' : undefined; },
};
STORY.thessaly = {
  before: async (a) => {
    const s = st(), say = by(a);
    if (s.thessaly || a.ally || a.tag === 'crew') return;
    s.thessaly = 1; a.mem!.met = true;
    if (s.choir === 'oom') { await say('You decided what happens to my voice before you’d even heard it. I’m Thessaly. I used to tune forty singers.', 46); return 'menu'; }
    await say('Turn sideways. Thank you. It’s harder to see him in you that way.', 46);
    await say('I tune a choir of forty, and I have forty names on my page. Today I can only tick eleven.');
    await say('Sporrel opens her mouth and I see her tongue shaping the words, with no sound. I sing her part so she can still come in on time.', 45);
    if (W(CHOIR).people.ivy?.dead) { await say('Ivorine made me write down the first thing she ever said to me. “You’re standing on my foot.”'); await say('Some days I can still hear exactly how she said it.', 45); }
    else { await say('Yesterday Ivorine asked me to write down the first thing she ever said to me.'); await say('It was, “You’re standing on my foot.” She said, “Good. Now we’ve got a spare copy.”', 45); }
    await say('I want that box smashed. Oom wants the thing under us to stay asleep. I want her to hear exactly how angry we sound.');
    log('Only eleven of the forty singers still have a voice. Thessaly wants the box in the temple broken.');
    return 'menu';
  },
  greet: (a) => (a.ally || a.tag === 'crew' ? 'Your gun hums in B flat. It goes a little sharp when you lean on it.' : st().choir === 'oom' ? 'I’m saving my breath. It’s getting scarce around here.' : undefined),
  topics: (a) => {
    const s = st(), say = by(a), m = a.mem!;
    if (a.ally || a.tag === 'crew') return [{ t: 'What do you hear out there?', tag: 'talk', run: async () => { await say('Every world has a rhythm. Yours has a little gap after the second knock. I keep wanting to come in there.', 45); } }];
    if (s.choir === 'third' || s.choir === 'thessaly' && !s.mother) return [{ t: 'Come with me', tag: 'join', off: m.rel >= 25 ? undefined : 'Get to know Thessaly better', run: async () => { await say('The choir have started tuning each other. Yesterday they sent me outside to hear how far the sound carried.'); await say('I’d like to find out how far. And I choose the music.', 44); join(a); refreshCrew(); return 'end' as const; } }];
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
    await G.ui.picture('c_halden', ['You come out at the bottom of a street. Weeds are growing through the cars. There’s a bicycle on its side, and a football in the gutter.', 'Every door’s shut, and there’s nobody walking anywhere.']);
    await hero('Hello? Anybody home?');
    await wait(1);
    await tell('Somewhere a shop sign swings and hits the wall. You wait for the sound. It never comes.');
    await hero('I know that hill. That’s the shop that sells pears hard enough to hammer in nails.', 'sad');
    await hero('We live just up this road.');
    log('Halden has a copy of my own street. My garage should be at the top of it. No sign of anyone yet.');
  });
}
/** Crumb comes home. The same handler serves the garage door and any later visit. */
async function adopt(): Promise<void> {
  const s = st();
  if (G.save.dog) return;
  G.save.dog = true; s.walkies = 1; G.sfx('bark');
  await tell('She checks the road one last time. Then she takes your sleeve in her teeth and tugs you out into it.');
  await hero('All right. You show me which way.', 'smile');
  G.toast('Crumb has joined you', 63); log('I told the voice on the tape I’d take care of Crumb. I think she has plans to take care of me, too.');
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
      if (s.crumbFed) await tell('Crumb leans her whole weight against your shin.');
      else { s.crumbFed = 1; await tell('Crumb noses her empty saucepan across the step to you. Then she sits on your boots.'); }
      await pick([
        { t: '“Come on home, Crumb.”', tag: 'heart', run: adopt },
        { t: 'Refill the bowl and let her stay', tag: 'bye', run: () => tell('She waits until you’ve put the pan down before she lifts her chin from your boot.') },
      ]);
    } else if (!s.crumb) {
      s.crumb = 1;
      await tell('A grey dog sits bolt upright outside the garage. Her tail has swept a little fan in the dirt.');
      await hero('Hey there. Are you on guard duty?', 'sad');
      await tell('She turns just enough for you to read her name tag: CRUMB. One eye stays on the road.');
      await hero('Well, Crumb, where is everybody?');
      await tell('She sniffs your sleeve and shuffles over to make room for you beside her.');
      log('A dog called Crumb is alive outside the garage in Halden. She’s keeping watch for someone.');
    } else await tell('Her tail sweeps the dirt once. Then she goes back to watching the road.');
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
  if (s.tape) { await me('…the good biscuits are on the third shelf. She knows which tin. Don’t let her tell you otherwise.'); return; }
  if (!relayOn()) {
    await tell('A cassette labelled in your own handwriting: IN CASE HE COMES BACK. You press Play, but the key won’t stay down. There’s no power.');
    await hero('The power for this street comes from the relay tower. I’ll have to get it running.');
    if (!s.relayAsk) { s.relayAsk = 1; log('Get the relay tower working, then play the cassette in the garage.'); const q = G.outside?.map.pois.find((z) => z.kind === 'relay'); if (q && !W(HALDEN).found.includes(q.tag)) W(HALDEN).found.push(q.tag); G.toast('Relay marked on the map', 43); }
    return;
  }
  s.tape = 1; s.digit4 = 1;
  await tell('The strip light blinks on and the tape starts playing. It’s your own voice, halfway through a sentence.');
  await me('…if you can hear this, it’s day nine. My name’s {n}. I live here with a grey dog called Crumb.');
  await me('On the first night, a man came through the ring. He knew how to switch off my alarm. He made a little speech about why my dog had to die.');
  await me('Then she sat on his boots. He stood there with his arm raised for an hour. At last he sat down too, and she washed his face.');
  await me('He couldn’t do it. He left her with me and walked into town. I followed him as far as the fruit shop.');
  await me('He bought a pear and told the man to keep the change. The next day that man couldn’t say his own name. Today the whole street can’t.');
  await me('Crumb’s fine. She’s just eaten the heel off my slipper. If you’re here to find where it started, try the pear shop.', 47);
  await me('I tried to ring you. I got four digits into your number. I’ve written the fourth on the wall, in case my voice goes before I—');
  digit(3);
  evidence('tape');
  G.award('tape', 1);
  await me('Would somebody please look after my dog?');
  await tell('A chair scrapes. Two knocks against the recorder. Then a bark, so close it rattles the little speaker.');
  log('Grey spared Crumb, and within nine days Halden had lost its voices. The first to fall silent was the man who spoke to Grey in the fruit shop.');
  G.fame(6);
  await scene(async () => {
    await hero('If he comes back and finds this town empty, he’ll think it’s because he let her live.', 'sad');
    await wait(0.5);
    await tell('Something scratches at the door. A grey muzzle pushes through the gap.');
    await pick([
      { t: '“Come on home, Crumb.”', tag: 'heart', run: adopt },
      { t: 'Leave food and let her keep watch', tag: 'bye', run: async () => { await tell('You fill her bowl, and then a saucepan too. She keeps one eye on the road while you work.'); log('I left plenty of food for Crumb. She’s still keeping watch outside the garage in world 808.'); } },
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
    log('Vance is dead. The gate now belongs to whoever turns up to open it.');
    if (!s.digit2) G.toast('Search the ledger on Vance’s desk', 43);
    const r = G.person('ruk'); if (r) { r.say('Who do I ask for a day off now?', 3, 50); r.still = false; }
  }
  // The one the box was holding down, and nothing else that happens to share her shape.
  if (G.seed === CHOIR && a.tag === 'mother') { s.mother = 0; log('The Choirmother’s dead. The singers are already arguing about who gets to start the next song.'); for (const p of ['oom', 'thessaly', 'ivy', 'bolete']) rel(CHOIR, p, 10); }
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
      f.aggro = true; f.cd = 1.5; G.shake(8); G.sfx('boom'); G.ui.banner('The Choirmother', 'Woken from a century’s sleep');
    }
  }
}

export function goalNames(): { text: string; seed?: number; at?: () => Spot } | null {
  const s = st(), here = G.kind === 'world' || G.kind === 'interior' ? G.seed : -9;
  if (here === CINDER && !s.digit2) return s.vanceDead ? { text: 'Get the ledger from his desk', at: () => (G.inside?.building.role === 'base' ? prop('ledger') : room('base')) } : !s.vanceMet ? { text: 'Find Vance in the warehouse', at: () => whereIs('vance') } : !has('collars') ? { text: 'Get the ledger · search the storehouse for leverage', at: () => (G.inside?.building.role === 'store' ? prop('collars') : room('store')) } : { text: 'Get Vance’s ledger', at: () => whereIs('vance') };
  if (here === CHOIR && !s.digit3) return !s.oom ? { text: 'Meet Prior Oom', at: () => whereIs('oom') } : !s.thessaly && !thessalyDead() ? { text: 'Speak to Thessaly', at: () => whereIs('thessaly') } : { text: 'Decide what to do about the box in the temple', at: () => (G.inside?.building.role === 'temple' ? prop('device') : room('temple')) };
  if (here === HALDEN && !s.digit4) return s.relayAsk && !relayOn() ? { text: G.hostiles().some((a) => a.tag === 'relay') ? 'Defeat the Warden and start the relay' : 'Start the relay tower', at: () => (G.kind === 'interior' ? exit() : G.map.pois.find((p) => p.kind === 'relay')) } : { text: s.relayAsk ? 'Play the garage tape' : 'Find the garage', at: () => (G.inside?.building.role === 'garage' ? prop('tapes') : room('garage')) };
  const left = [[CINDER, 'digit2', 'Cinder Key'], [CHOIR, 'digit3', 'Moss Choir'], [HALDEN, 'digit4', 'Halden']].filter((q) => !s[q[1] as string]);
  if (!left.length) return null;
  return { text: `Check his trail · ${left.map((q) => `${q[0]} ${q[2]}`).join(', ')}`, seed: left[0]![0] as number };
}
export type { Prop };

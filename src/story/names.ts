// Act II. The three worlds he keeps going back to. They can be done in any order.
import { Rng } from '../engine/rng.ts';
import { G } from '../game/game.ts';
import { makeFoe } from '../game/foes.ts';
import { makeDog } from '../game/folk.ts';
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
    cast('sable', 'Sable Quin', 'sable', 'drifter', ['bitter', 'loyal'], 5, near(m, c.x + 120, c.y + 70), 4, { story: 'sable', title: 'Smuggler', likes: ['whisky', 'record', 'scarf'], pitch: 1.12, ties: [{ to: 'wick', kind: 'friend' }, { to: 'vance', kind: 'owes' }], greet: free ? ['Quiet, is it not? The good sort.', 'I keep checking over my shoulder. There is nobody there. It is wonderful.'] : ['Keep walking. They are counting who I talk to.'] }),
    cast('ruk', 'Ruk', 'saurian1', 'guard', ['loyal', 'timid'], 5, door(m, 0, 60, 40), 0, { story: 'ruk', still: !free, title: free ? 'Harbour watch' : 'Door', likes: ['stew', 'toy'], pitch: 0.72, ties: [{ to: 'vance', kind: 'owes' }, { to: 'mirela', kind: 'sweet' }], dispute: { id: 'debt', side: 'a', other: 'mirela' } }),
    cast('mirela', 'Mirela', 'mechanic', 'tinker', ['proud', 'warm'], 3, door(m, 2, 40, 44), 2, { likes: ['record', 'tea', 'whisky'], pitch: 1.1, ties: [{ to: 'ruk', kind: 'rival' }, { to: 'wick', kind: 'family' }], trades: true, dispute: { id: 'debt', side: 'b', other: 'ruk' }, quest: { kind: 'fetch', item: 'alloy', n: 2 }, tip: { kind: 'poi', poi: 'poi2', text: 'poi:vault', need: 14, price: 25 } }),
    cast('wick', 'Old Wick', 'oldman', 'fisher', ['joker', 'bitter'], 2, door(m, 1, -50, 44), 1, { likes: ['whisky', 'bread'], pitch: 0.95, ties: [{ to: 'mirela', kind: 'family' }, { to: 'sable', kind: 'friend' }], quest: { kind: 'hunt', enemy: 'slagbeetle', n: 4 }, tip: { kind: 'seed', seed: findSeed(new Rng(470), { biome: 'drowned', maxDanger: 5, minRich: 1.2 }), text: 'I had a boat once in a place with an honest sea. I still remember the number. A sailor does.', need: 16, price: 30 } }),
    cast('daro', 'Daro', 'punk', 'smith', ['joker', 'greedy'], 4, door(m, 4, 30, 44), 4, { likes: ['record', 'whisky'], pitch: 1.0, ties: [{ to: 'wick', kind: 'friend' }], trades: true, quest: { kind: 'clear', poi: 'poi0' } }),
  ];
}
export async function enterCinder(): Promise<void> {
  const s = st();
  if (s.cinder) return;
  s.cinder = 1;
  await scene(async () => {
    await hero('Ash. It tastes like a struck match. So this is where he goes on business.');
    const g = extra('gunner', G.player.x + 90, G.player.y - 60, G.player), b = extra('gunner', G.player.x + 120, G.player.y - 34, G.player);
    look(g); await wait(0.5);
    const A = as('Gunman', 'gunner', 0.85, g), B = as('Other gunman', 'gunner', 1, b);
    await A('Hold it. Oh. It is you, sir.', 47);
    await B('Is it? He looks younger.');
    await A('He looks well. You look very well, sir. Have you been sleeping?');
    await tell('They are both looking at your face. They are frightened of it.');
    const i = await pick([
      { t: 'Play along: "I have been sleeping"', tag: 'side' },
      { t: '"I have never seen you before in my life"', tag: 'talk' },
      { t: '"Who do you think I am?"', tag: 'ask' },
    ]);
    if (i === 0) { s.bluff = 1; await A('Good. Good for you, sir. Mr. Vance is in the warehouse. He kept your room exactly how you left it. Nobody has opened it. I would swear to that.'); await B('I would also swear to that.', 50); }
    if (i === 1) { await A('No, sir. Of course not. We have never seen you either.', 50); await A('Mr. Vance is in the warehouse, which you do not know about.'); }
    if (i === 2) { await A('You are the man who sold Mr. Vance a door, sir. For a room. Is this a test?', 50); }
    for (const q of [g, b]) { void import('./lib.ts').then((l) => l.walkTo(q, q.x + 260, q.y - 150, 80)).then(() => (q.gone = true)); }
    await wait(0.6);
    await hero(i === 0 ? 'He looks well, they said. They think I am him. Why would they think that?' : 'They were scared of my face. Why would anybody be scared of my face?');
    log('Cinder Key belongs to a man called Marrow Vance. His people took one look at me and called me sir. The man in grey sold them a rift gate in exchange for a locked room.');
  });
}
STORY.ruk = {
  greet: () => (st().vanceDead ? 'You did not kill me. I keep thinking about that. I have started a garden.' : st().bluff ? 'Sir. The door is open, sir. I did not look in the room, sir.' : 'State your... no. Go in. He is expecting your face.'),
};
STORY.sable = {
  before: async (a) => {
    const s = st(), say = by(a);
    if (s.sable || a.ally || a.tag === 'crew') return;
    s.sable = 1; a.mem!.met = true;
    await say('You are not him.');
    await say('Everybody on this rock is seeing the coat and not the person in it. He stands like he is waiting to be hit. You stand like you are looking for a dog.');
    await hero('... I am, in a way.', 'sad');
    await say('Huh.', 45);
    await say('Sable Quin. I used to run cargo through his gate. Now Vance owns the gate, and he owns my boat, and he has got a page in a ledger that says he owns me until spring.');
    await say('You want something out of that warehouse. So do I. The ledger is in his desk. The room is at the back of the store, over there. He put a padlock on it and then he put a man on the padlock.');
    log('Sable Quin, a smuggler, says the ledger is in Vance\'s desk and the locked room is in the store house. She wants her page torn out.');
    return 'menu';
  },
  greet: (a) => (a.ally || a.tag === 'crew' ? (['I have slept in a crate of eels. Your sofa is fine.', 'Point me at something.', 'You talk to that empty dog bed when you think I am asleep. I am not judging. I talk to my boat.'][S.day(G.save) % 3]!) : undefined),
  topics: (a) => {
    const s = st(), m = a.mem!, say = by(a), out: Topic[] = [];
    if (a.ally || a.tag === 'crew') return [{ t: 'Why did you come?', tag: 'talk', run: async () => { await say(num('sableTalk') ? 'Because you asked, and then you waited for the answer. You would be amazed how rare the second part is.' : 'I told you. The work. The view. The complete lack of a pension.', num('sableTalk') ? 45 : undefined); s.sableTalk = 1; } }];
    if (!s.digit2) out.push({ t: 'How would you get the ledger?', tag: 'ask', run: async () => {
      await say('Three ways. Pay him, and he will respect you for a week. Frighten him, if your name is big enough. Or be the man he thinks you are, and hope he does not ask you a question.');
      await say(has('collars') ? 'You have seen the room. So now you know what the question is.' : 'He would ask what is in the room. I do not know what is in the room. I would find out first.');
      await say('Or there is the loud way. I am good at the loud way.');
    } });
    if (s.digit2 || s.vanceDead || s.sablePage) out.push({ t: 'Come with me', tag: 'join', off: m.rel >= 12 ? undefined : 'She does not trust you yet', run: async () => { await say(s.sablePage || s.vanceDead ? 'You tore the page out. I had a whole speech ready about how I do not owe anybody anything.' : 'Things here are about to get worse before they get better, and I am tired of being here for both.'); await say('I am not your sidekick. I am a professional who happens to be going the same way. For a while.', 44); join(a); refreshCrew(); return 'end' as const; } });
    return out;
  },
};
const ledger = async (how: string): Promise<void> => {
  const s = st();
  s.digit2 = 1; s.vance = how;
  await tell('The ledger. Neat columns. Under "Gate, one, second hand" there is a delivery address: five boxes for five numbers, four of them inked out by a careful thumb. He missed one.');
  digit(1);
  await tell('Two pages on there is a heading in red: QUIN, S. Everything she owes, and everything she is.');
  await pick([
    { t: 'Tear out Sable\'s page', tag: 'heart', run: async () => { s.sablePage = 1; rel(CINDER, 'sable', 30); await tell('It comes out with a small, satisfying sound.'); if (how !== 'dead') rel(CINDER, 'vance', -15); } },
    { t: 'Leave it. It is not your page.', tag: 'bye', run: () => { rel(CINDER, 'sable', -12); } },
  ]);
  log(`Got the ledger from Marrow Vance${{ paid: ' by paying for it', fear: ' by letting him hear my name', bluff: ' by being the man he thought I was', dead: '. He will not be needing it' }[how] ?? ''}.`);
};
STORY.vance = {
  safe: true,
  before: async (a) => {
    const s = st(), say = by(a);
    if (s.digit2) { await say(s.vance === 'fear' ? 'You have what you wanted. Please go.' : 'Always a pleasure. Bring the other coat next time. I liked it.'); return 'end'; }
    if (!s.vanceMet) {
      s.vanceMet = 1; a.mem!.met = true;
      await say('There he is. Four hundred doors, and he comes back to mine. Drink?');
      await say(s.bluff ? 'My boys say you are sleeping now. I said, impossible.' : 'My boys say you are pretending not to know us. I said, let him. Rich men have hobbies.');
      await tell('He is smiling. The bruiser by the door is not. On the desk, under his hand, is a ledger.');
    } else await say('Back again. Have you remembered your manners, or your money?');
    const known = has('collars');
    const i = await pick([
      { t: known ? '"I want to see that nobody has touched my collars."' : 'Pretend to be him, and ask for the ledger', tag: 'side', run: async () => {
        await say('Your ledger. Your room. Your prices. And yet.');
        await say('A careful man asks a question. So. What have I been keeping for you, all this time?', 60);
        if (known) {
          await hero('Four hundred and eleven dog collars. Red. All with the same name on the tag. And I would like you to stop smiling.', 'angry');
          await tell('He stops smiling. It takes a second to get all of it.');
          await say('Nobody could have... no. Quite right. My apologies, sir. The ledger. Take it. Take the pen.', 50);
          await ledger('bluff'); G.fame(8);
        } else {
          await pick([{ t: '"Money"', tag: 'coin' }, { t: '"A body"', tag: 'fear' }, { t: '"You know perfectly well"', tag: 'talk' }]);
          await say('Wrong. How disappointing. You really are not him, are you? Then I do not have to be polite.', 46);
          await say('Go away and find a better answer, or come back with money. I am giving you the length of this drink.');
          rel(CINDER, 'vance', -10);
        }
      } },
      { t: 'Buy the ledger (220 credits)', tag: 'coin', off: cash(220), run: async () => { pay(220); await say('Now that, I respect. Everything has a price. It is the only thing that is the same in every world.'); await ledger('paid'); } },
      { t: 'Frighten him (danger 7)', tag: 'fear', run: async () => {
        if (S.canFrighten(G.save, 7)) { await hero('You have heard of me. Not of him. Of me.', 'angry'); await tell('You watch him go through the names he has heard this year, and arrive at yours.'); await say('... Take it. Take it, and tell people I was helpful.', 50); s.vance = 'fear'; await ledger('fear'); for (const p of ['mirela', 'wick', 'daro']) rel(CINDER, p, 10); }
        else { await say(`Your name is at about a ${S.renown(G.save)}. I start listening at seven.`, 44); await say('But I do admire the effort. Ruk, he is being brave. Is it not sweet?'); }
      } },
      { t: 'Take it from him', tag: 'fear', run: async () => { await fightVance(); } },
      { t: 'Not yet', tag: 'bye' },
    ]);
    void i;
    return 'end';
  },
};
async function fightVance(): Promise<void> {
  const a = G.person('vance')!, say = by(a), b = G.inside!.building;
  await say('In my own office. With my own whisky on the table. All right. OUTSIDE.', 46);
  await G.ui.fade(true);
  const { leaveRoom } = await import('../game/places.ts');
  G.busy--; leaveRoom(); G.busy++;
  const v = makeFoe('vance', b.doorX, b.doorY + 60, { tag: 'vance', name: 'Marrow Vance', danger: 5 });
  v.aggro = true; v.cd = 1.2;
  for (const dx of [-110, 110]) { const q = near(G.map, b.doorX + dx, b.doorY + 70), f = makeFoe('gunner', q.x, q.y, { tag: 'vance', danger: 4 }); f.aggro = true; f.cd = 2; }
  const q = near(G.map, b.doorX, b.doorY + 170); G.player.x = q.x; G.player.y = q.y; G.snapCam();
  const w = G.person('vance'); if (w) w.gone = true;
  await G.ui.fade(false);
  G.ui.banner('Marrow Vance', 'The owner');
  const s = G.person('sable');
  if (s && !st().sableAlly) { s.say('About time. Loud way it is.', 2.6, 56); }
}
propHooks.push(async (p) => {
  const s = st();
  if (G.seed !== CINDER) return false;
  if (p.tag === 'collars') {
    if (has('collars')) { await tell('Four hundred and eleven. You do not count them again.'); return true; }
    await G.ui.picture('c_collars', ['The padlock is good. The hinges are not.', 'Inside there is one crate, one lamp, and nothing else. The crate is full of red dog collars.', 'Every tag has the same name on it. You have the four hundred and twelfth in your pocket.']);
    evidence('collars');
    await hero('Biscuit. Biscuit. Biscuit. He did this four hundred and eleven times.', 'sad');
    await hero('He kept them. Why would you keep them, if you did not...', 'sad');
    log('The locked room on Cinder Key holds 411 dog collars, all marked BISCUIT. He has done this in every world. And he kept every one.');
    G.sfx('quiet');
    return true;
  }
  if (p.tag === 'ledger') { if (s.digit2) await tell('An empty square in the dust.'); else if (s.vanceDead) await ledger('dead'); else await tell('His hand is on it.'); return true; }
  return false;
});
export function roomCinder(b: Building, m: GameMap): void {
  if (b.role === 'store') { place(m, 'pr_common_0', 150, 122, { tag: 'collars', label: 'The locked crate', bw: 30, bh: 14, light: { r: 90, c: '#ff8a6a', dy: -20 } }); }
  if (b.role === 'base' && st().vanceDead) place(m, 'pr_common_13', 230, 128, { tag: 'ledger', label: 'The ledger', light: { r: 40, c: '#ffc36b', dy: -6 } });
}

// ================================ 112: MOSS CHOIR ===========================================================
export function peopleChoir(m: GameMap): Person[] {
  const s = st(), c = m.centre, away = s.choir === 'oom';
  const quiet = (n: number) => (s.choir ? away : n < 2);
  return [
    cast('oom', 'Prior Oom', 'oom', 'priest', ['devout', 'warm'], 3, door(m, 0, -40, 40), 0, { story: 'oom', title: 'Prior', likes: ['tea', 'bread', 'record'], pitch: 0.7, ties: [{ to: 'thessaly', kind: 'rival' }, { to: 'sporrel', kind: 'family' }] }),
    cast('thessaly', 'Thessaly', 'thessaly', 'scholar', ['curious', 'bitter'], 4, door(m, 0, 70, 60), 2, { story: 'thessaly', title: 'Tuner', likes: ['record', 'lens', 'book'], pitch: 1.3, ties: [{ to: 'oom', kind: 'rival' }, { to: 'ivy', kind: 'sweet' }] }),
    cast('sporrel', 'Sporrel', 'myco2', 'child', ['curious', 'warm'], 1, near(m, c.x + 90, c.y + 40), 0, { quiet: quiet(0), likes: ['toy', 'bread'], pitch: 1.4, ties: [{ to: 'oom', kind: 'family' }], greet: s.choir === 'third' || s.choir === 'thessaly' ? ['LISTEN! I can do a high one! LISTEN!'] : undefined }),
    cast('bolete', 'Bolete', 'myco3', 'farmer', ['joker', 'proud'], 2, door(m, 1, 40, 44), 1, { quiet: quiet(1), likes: ['stew', 'whisky'], pitch: 0.8, trades: true, ties: [{ to: 'sporrel', kind: 'friend' }] }),
    cast('ivy', 'Ivorine', 'moth2', 'healer', ['timid', 'loyal'], 3, door(m, 3, -40, 44), 3, { quiet: quiet(2), likes: ['scarf', 'tea'], pitch: 1.35, trades: true, ties: [{ to: 'thessaly', kind: 'sweet' }], quest: { kind: 'fetch', item: 'gel', n: 4 }, tip: { kind: 'grey', text: 'grey:5', need: 12, price: 18 } }),
    cast('morel', 'Brother Morel', 'myco2', 'elder', ['devout', 'bitter'], 2, door(m, 4, 50, 44), 4, { quiet: quiet(3), likes: ['book', 'tea'], pitch: 0.75, ties: [{ to: 'oom', kind: 'friend' }], hue: 40, quest: { kind: 'hunt', enemy: 'slime', n: 4 }, tip: { kind: 'poi', poi: 'poi1', text: 'poi:grotto', need: 10, price: 16 } }),
    cast('vell', 'Vell', 'moth2', 'trader', ['greedy', 'curious'], 3, near(m, c.x - 100, c.y + 80), 2, { quiet: quiet(4), likes: ['watch', 'lens'], pitch: 1.2, hue: 60, trades: true, ties: [{ to: 'ivy', kind: 'friend' }], tip: { kind: 'seed', seed: findSeed(new Rng(1120), { poi: 'vault', maxDanger: 5 }), text: 'We are blown about a great deal, my people. One of us was blown past a door with three towers, and wrote the number on her wing.', need: 14, price: 28 } }),
  ];
}
export function dressChoir(m: GameMap): void {
  const b = m.buildings[0]!, q = near(m, b.x - 130, b.y + 20);
  place(m, 'lm_saint', q.x, q.y, { bw: 44, bh: 18, tag: 'saint', label: 'Statue of the saint', light: { r: 80, c: '#c69bff', dy: -40 } });
}
export async function enterChoir(): Promise<void> {
  const s = st();
  if (s.choirIn) return;
  s.choirIn = 1;
  await scene(async () => {
    await hero('Music. I can hear... no. I can hear the end of some music.');
    await wait(0.5);
    await tell('Twelve voices are singing somewhere ahead, in parts. While you listen, it becomes eleven.');
    await hero('That is not a rest. Somebody just stopped.', 'sad');
    log('Moss Choir sings all day. While I listened, one of the voices stopped.');
  });
}
propHooks.push(async (p) => {
  const s = st();
  if (G.seed !== CHOIR) return false;
  if (p.tag === 'saint') {
    await tell('Carved from one enormous mushroom stalk: a gaunt man in a long coat, holding out a box. At his feet somebody has carved the space where a dog would be.');
    if (!s.saintSeen) { s.saintSeen = 1; await hero('A saint. They made him a saint.', 'angry'); }
    return true;
  }
  if (p.tag === 'device') { await device(); return true; }
  return false;
});
export function roomChoir(b: Building, m: GameMap): void {
  if (b.role === 'temple') place(m, st().choir === 'thessaly' ? 'pr_common_12' : 'pr_common_15', 150, 108, { tag: 'device', label: st().choir ? 'What is left of the box' : 'The saint\'s box', bw: 22, bh: 12, light: st().choir === 'thessaly' ? undefined : { r: 100, c: st().choir === 'third' ? '#ffcf75' : '#4fe8d0', dy: -14, flicker: !st().choir } });
}
async function device(): Promise<void> {
  const s = st();
  if (s.choir) { await tell(s.choir === 'third' ? 'It hums quietly along with whoever is nearest.' : s.choir === 'oom' ? 'It is very bright now. It is the only thing in the room making a sound.' : 'Bent, and dark. Somebody has put flowers in it.'); return; }
  if (!s.device) {
    s.device = 1;
    await tell('A box the size of a loaf. A coil, a trigger, three lenses. You know every part of it. You know the wrong way he does his solder, because it is the wrong way you do yours.');
    await hero('This is my gun. It is my gun, turned round, so that it pulls.');
    await hero('It is not guarding them. It is feeding on them. Or something is feeding through it.', 'angry');
    evidence('saint');
    log('The saint\'s box is built like my portal gun, wired backwards. It draws voices out of the choir. Prior Oom thinks it protects them. Thessaly wants it smashed. I might be able to rewire it.');
    G.sfx('quiet');
  }
  const parts = S.count(G.save, 'rift') >= 1 && S.count(G.save, 'copper') >= 3, heard = !!s.oom && !!s.thessaly;
  await pick([
    { t: 'Leave it on, as Prior Oom asks', tag: 'side', off: s.oom ? undefined : 'Hear him out first', run: () => settle('oom') },
    { t: 'Smash it, as Thessaly asks', tag: 'side', off: s.thessaly ? undefined : 'Hear her out first', run: () => settle('thessaly') },
    { t: 'Turn it round, so that it gives the voices back (1 rift crystal, 3 copper wire)', tag: 'heart', off: !heard ? 'Hear both of them first' : parts ? undefined : 'You are missing parts', run: () => settle('third') },
    { t: 'Think about it', tag: 'bye' },
  ], 'The box hums. It knows a great many songs by now.');
}
async function settle(how: 'oom' | 'thessaly' | 'third'): Promise<void> {
  const s = st(), oom = as('Prior Oom', 'oom', 0.7), th = as('Thessaly', 'thessaly', 1.3);
  s.choir = how;
  const o = M(CHOIR, 'oom'), t = M(CHOIR, 'thessaly');
  const plate = async () => { await tell('There is a maker\'s plate on the underside. A name you know, scratched out. Under it, a return address, most of it gone.'); s.digit3 = 1; digit(2); };
  if (how === 'oom') {
    o.sided = 'with'; t.sided = 'against'; S.addRel(o, 30); S.addRel(t, -40); t.grudge = true;
    await plate();
    await oom('Bless you. You have his face, and you have his kindness. It will be quieter now. Quiet is not such a bad thing, at my age.', 44);
    await th('You read the wiring. I saw you read it. You know what that is, and you are leaving it switched on because he asked nicely.', 46);
    await tell('As you leave, there are nine voices. Then there are eight.');
    log('Left the box running at Moss Choir, because Prior Oom asked. It is very quiet there now.');
  } else if (how === 'thessaly') {
    t.sided = 'with'; o.sided = 'against'; S.addRel(t, 32); S.addRel(o, -30);
    await tell('You put the wrench through the coil. The box screams in twelve voices, and then all of them go home at once.');
    G.sfx('boom'); G.shake(8); await plate();
    await oom('What have you done? He said, if ever it stopped, SHE would hear us. He said she would wake.', 50);
    await th('Then let her hear us! I would rather be heard and be eaten!', 46);
    await tell('Outside, something the size of a church takes its first breath in a hundred years.');
    s.mother = 1;
    log('Smashed the box at Moss Choir. The voices came back, and they woke the Choirmother.');
  } else {
    S.take(G.save, 'rift', 1); S.take(G.save, 'copper', 3);
    for (const q of [o, t]) { q.sided = 'both'; S.addRel(q, 30); q.grudge = false; }
    await tell('It takes an hour. You solder it the right way, for once. The two of them hold the lamp, and do not look at each other, and hand you things.');
    G.sfx('upgrade'); await plate();
    await tell('You throw the switch. Somewhere outside a child sings one note, surprised, very high. Then she finds out that she can do it again.');
    await oom('Oh. Oh, that is my granddaughter. I had forgotten that she was flat.', 45);
    await th('She is not flat. She is EARLY.', 44);
    await tell('Under the moss, something huge turns over in its sleep and hums along.');
    G.fame(12); G.save.helped++; S.addWeapon(G.save, 'hive') ? G.toast('The choir gives you a Swarm Hive', 56) : G.award('rift', 2);
    log('Rewired the box at Moss Choir so that it gives the voices back. Oom and Thessaly both held the lamp.');
  }
  for (const p of ['sporrel', 'bolete', 'ivy', 'morel', 'vell']) rel(CHOIR, p, how === 'oom' ? -6 : 18);
  for (const p of G.people) if (['sporrel', 'bolete', 'ivy', 'morel', 'vell'].includes(p.id)) p.quiet = how === 'oom';
  G.sfx('quest');
  G.persist();
}
STORY.oom = {
  safe: true,
  before: async (a) => {
    const s = st(), say = by(a);
    if (s.oom) return;
    s.oom = 1; a.mem!.met = true;
    await say('Oh! It is you. You have come back younger. They do say that about saints.', 47);
    await hero('I am not him.');
    await say('No. He said that as well.', 44);
    await say('He came when the cough was in the caves. We were dying loudly. He sat with my wife. He gave us a box, and he said: leave it on, and keep your dogs away, and it will not find you. We have never had a dog. We did not like to say.');
    await say('And it has not found us. One of us goes quiet, now and then. They do not suffer. They simply have nothing more to say. I have come to think of it as grace.', 45);
    await say('Thessaly thinks otherwise. Thessaly thinks a great deal. The box is in the temple. Look at it with your own hands. You will see how kindly it is made.');
    log('Prior Oom of Moss Choir says the man in grey is a saint, whose box protects them. People there keep going quiet. He calls it grace.');
    return 'menu';
  },
  greet: () => { const c = st().choir; return c === 'third' ? 'I sang bass this morning. I had not sung bass since my wedding.' : c === 'thessaly' ? 'I am still angry with you. Sporrel sang me awake at five in the morning, and I am still angry with you.' : c === 'oom' ? 'Good... morning. I had another word. It has gone.' : undefined; },
};
STORY.thessaly = {
  before: async (a) => {
    const s = st(), say = by(a);
    if (s.thessaly || a.ally || a.tag === 'crew') return;
    s.thessaly = 1; a.mem!.met = true;
    await say('No. No, you do not get to walk in here with that face.', 46);
    await say('I tune the choir. I hear every one of them. There were forty voices the day your saint came. There are eleven now, and Oom says grace, grace, grace, like a man putting a rug over a hole.');
    await say('They do not die. They stand in their doorways with their mouths open. Ivorine told me she loved me, and on the next day she told me nothing.', 45);
    await say('That box in the temple is the only thing he touched. I would smash it myself, but I am the size of a coat, and Oom has asked me not to, and I am a coward about being hated.');
    log('Thessaly, who tunes the choir, counted 40 voices when the box came. There are 11 now. She wants it smashed.');
    return 'menu';
  },
  greet: (a) => (a.ally || a.tag === 'crew' ? 'Your refrigerator is in B flat. It is the only restful thing in the building.' : st().choir === 'oom' ? 'I have nothing to say to you. I am saying it while I still can.' : undefined),
  topics: (a) => {
    const s = st(), say = by(a), m = a.mem!;
    if (a.ally || a.tag === 'crew') return [{ t: 'What do you hear, when we travel?', tag: 'talk', run: async () => { await say('Each number has a chord. Yours has a gap in it, about knee high. I thought you would rather know.', 45); } }];
    if (s.choir === 'third' || s.choir === 'thessaly' && !s.mother) return [{ t: 'Come with me', tag: 'join', off: m.rel >= 25 ? undefined : 'She is not sure of you', run: async () => { await say('And who will tune them? ... They do not need tuning, do they. They need somebody to listen, and there is a whole village of that now.'); await say('Yes. But I choose the music.', 44); join(a); refreshCrew(); return 'end' as const; } }];
    return [];
  },
};

// ================================ 808: HALDEN ==================================================================
export function dressHalden(m: GameMap): void {
  const s = st(), b = m.buildings.find((q) => q.role === 'garage');
  if (b && !G.save.dog && s.crumbAway !== 1) { const d = makeDog('crumb', b.doorX + 40, b.doorY + 16); d.pet = false; d.still = true; d.tag = 'crumb'; d.team = 'folk'; G.actors.push(d); m.add({ sprite: '', x: b.doorX + 40, y: b.doorY + 16, bw: 0, bh: 0, kind: 'use', tag: 'crumb', label: 'The dog' }); }
}
export async function enterHalden(): Promise<void> {
  const s = st();
  if (s.halden) return;
  s.halden = 1;
  await scene(async () => {
    await hero('Hello?');
    await wait(1);
    await tell('Nothing. Not even the kind of nothing that has birds in it.');
    await hero('This is my town. That is my street, there, with the slope. There is the shop with the bad pears.', 'sad');
    await hero('Where is everybody?');
    log('Seed 808 is my own town, or it was. There is nobody here. Somewhere up the road there should be a garage.');
  });
}
propHooks.push(async (p) => {
  const s = st();
  if (G.seed !== HALDEN) return false;
  if (p.tag === 'crumb') {
    if (!s.crumb) {
      s.crumb = 1;
      await tell('A scruffy grey dog, sitting very straight outside the garage door, the way you sit when you have been told to. There is a groove in the ground where her tail goes.');
      await hero('Hello. Hello, you. How long have you been here?', 'sad');
      await tell('She looks past you, up the road. She has looked up that road every day. The tag says CRUMB.');
      await hero('Not Biscuit. So I called her something else, here. He came here, and the dog is alive. Why is she alive?');
      if (S.count(G.save, 'bread') || S.count(G.save, 'stew')) await tell('She accepts something from your bag, politely, and goes on waiting.');
      log('There is a dog outside the garage in Halden, alive and well. Every other world he visited lost its dog. Why not this one?');
    } else await tell(s.tape ? 'Crumb leans on your leg with her whole weight.' : 'She thumps her tail once in its groove. She is still waiting for somebody.');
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
  if (s.tape) { await me('...if you are me, then you know which shelf the good biscuits are on. She likes the good ones.'); return; }
  if (!relayOn()) {
    await tell('A tape recorder, with a tape in it, labelled in your handwriting: FOR WHOEVER HE IS. You press play. Nothing. The power is out.');
    await hero('The whole town ran off the relay tower. If I can get that going, this will play.');
    if (!s.relayAsk) { s.relayAsk = 1; log('There is a tape in the Halden garage, labelled FOR WHOEVER HE IS. It needs power. The relay tower feeds the town.'); const q = G.outside?.map.pois.find((z) => z.kind === 'relay'); if (q && !W(HALDEN).found.includes(q.tag)) W(HALDEN).found.push(q.tag); G.toast('The relay tower is on your map', 43); }
    return;
  }
  s.tape = 1; s.digit4 = 1;
  await tell('The strip light flickers on. The tape turns.');
  await me('Is it going? All right. My name is {n}, and it is the ninth day.');
  await me('He came through on the first night. I thought he was my father, and then I saw his hands. He told me what he was going to do, and why. He was very clear. He had obviously said it a lot of times.');
  await me('Then Crumb went and sat on his feet. And he stood there, with the thing pointed at her, for an hour. I counted. And then he sat down on the floor and she washed his face. And he went away.');
  await hero('He could not do it. This one time, he could not do it.', 'sad');
  await me('Today is day nine. Mrs. Abara has stopped talking. Then the school. It starts with the people he spoke to. He bought a pear. He said thank you to the man in the shop, and that was the first one.');
  await me('It is not the dog. If you are listening: Crumb is FINE. She has eaten a slipper. It is not the dogs. It never was. He carries it in with him, like snow on his boots.', 47);
  await me('I tried to call him back to say so. I got as far as four digits of where he lives. The fourth is... I will write it on the wall. I am going to stop talking now, before it stops me. I would rather choose.');
  digit(3);
  evidence('tape');
  G.award('tape', 1);
  await me('Somebody look after my dog.');
  await tell('The tape runs on for a long time. At the end of it there is a bark.');
  log('Halden went quiet nine days after he spared its dog. So he thinks sparing her is what killed it. But the dog is fine. It started with the people he spoke to. He brings it with him.');
  G.fame(6);
  await scene(async () => {
    await hero('He does not know. He thinks that this proves he was right.');
    await wait(0.5);
    await tell('There is a scratch at the door. One scratch, the way you do when you have been told to stay, and have stayed, and stayed, and would now like to discuss it.');
    await pick([
      { t: '"Come on, then. Come on home."', tag: 'heart', run: async () => { G.save.dog = true; s.walkies = 1; G.sfx('bark'); await tell('Crumb looks up the road, one last time. Then she looks at you.'); await hero('I am not going to be a replacement for them. You are not going to be a replacement for her. All right? All right.', 'smile'); G.toast('Crumb has decided to come with you', 63); log('Crumb is coming home with me.'); } },
      { t: 'Leave food, and let her wait', tag: 'bye', run: async () => { await tell('You fill the bowl to the top, and then you fill everything else that could be a bowl.'); } },
    ]);
  });
  if (G.save.dog && G.outside) { G.outside.actors = G.outside.actors.filter((a) => a.tag !== 'crumb'); const q = G.outside.map.byTag.get('crumb'); if (q) G.outside.map.removeProp(q); refreshCrew(); }
}

// ================================ shared ==========================================================================
G.hooks.kill.push((a) => {
  const s = st();
  if (G.seed === CINDER && a.def?.id === 'vance') {
    s.vanceDead = 1; M(CINDER, 'vance').dead = true;
    for (const p of ['sable', 'mirela', 'wick', 'daro']) rel(CINDER, p, 22);
    rel(CINDER, 'ruk', 8); G.save.helped++;
    log('Marrow Vance is dead. Cinder Key belongs to the people who live on it.');
    G.toast('The ledger is still on his desk', 43);
    const b = G.map.buildings[0]; void b;
    const r = G.person('ruk'); if (r) { r.say('... Is it my turn to be in charge? I do not want to be in charge.', 3, 50); r.still = false; }
  }
  if (G.seed === CHOIR && a.def?.id === 'choirmother') { s.mother = 0; log('The Choirmother is dead. It is not quiet at Moss Choir. Everyone there is shouting.'); for (const p of ['oom', 'thessaly', 'ivy', 'bolete']) rel(CHOIR, p, 10); }
});
let mother = 0;
export function tickNames(dt: number): void {
  const s = st();
  if (G.seed === CHOIR && G.kind === 'world' && s.mother && !G.busy) {
    mother -= dt;
    if (mother < 0 && !G.actors.some((a) => a.def?.id === 'choirmother' && !a.dead)) {
      mother = 5;
      const q = near(G.map, G.map.centre.x, G.map.centre.y + 130), f = makeFoe('choirmother', q.x, q.y, { tag: 'mother', name: 'The Choirmother', danger: 4 });
      f.aggro = true; f.cd = 1.5; G.shake(8); G.sfx('boom'); G.ui.banner('The Choirmother', 'Awake for the first time in a hundred years');
    }
  }
}

export function goalNames(): { text: string; seed?: number; at?: () => Spot } | null {
  const s = st(), here = G.kind === 'world' || G.kind === 'interior' ? G.seed : -9;
  if (here === CINDER && !s.digit2) return !s.vanceMet ? { text: 'Find Marrow Vance in the big warehouse', at: () => whereIs('vance') } : s.vanceDead ? { text: 'Take the ledger from Vance\'s desk', at: () => (G.inside?.building.role === 'base' ? prop('ledger') : room('base')) } : !has('collars') ? { text: 'Get the ledger. The locked room in the store house may help', at: () => (G.inside?.building.role === 'store' ? prop('collars') : room('store')) } : { text: 'Get Vance\'s ledger', at: () => whereIs('vance') };
  if (here === CHOIR && !s.digit3) return !s.oom ? { text: 'Speak to Prior Oom', at: () => whereIs('oom') } : !s.thessaly ? { text: 'Hear Thessaly out', at: () => whereIs('thessaly') } : { text: 'Decide what to do about the saint\'s box, in the temple', at: () => (G.inside?.building.role === 'temple' ? prop('device') : room('temple')) };
  if (here === HALDEN && !s.digit4) return s.relayAsk && !relayOn() ? { text: G.hostiles().some((a) => a.tag === 'relay') ? 'Get past the Warden and wake the relay tower' : 'Wake the relay tower', at: () => (G.kind === 'interior' ? exit() : G.map.pois.find((p) => p.kind === 'relay')) } : { text: s.relayAsk ? 'Play the tape in the garage' : 'Find the garage', at: () => (G.inside?.building.role === 'garage' ? prop('tapes') : room('garage')) };
  const left = [[CINDER, 'digit2', 'Cinder Key'], [CHOIR, 'digit3', 'Moss Choir'], [HALDEN, 'digit4', 'Halden']].filter((q) => !s[q[1] as string]);
  if (!left.length) return null;
  return { text: `Follow the names he used: ${left.map((q) => `${q[0]} ${q[2]}`).join(', ')}`, seed: left[0]![0] as number };
}
export type { Prop };

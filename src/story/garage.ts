// Home. The prologue happens here, and so does everything you come back to.
import { G } from '../game/game.ts';
import { makeDog } from '../game/folk.ts';
import { story } from '../game/places.ts';
import { dial, propHooks } from '../game/interact.ts';
import { STORY } from '../game/talk.ts';
import * as S from '../game/state.ts';
import type { GameMap, Prop } from '../world/map.ts';
import type { Person } from '../world/people.ts';
import { as, by, cast, extra, hero, hint, key, log, look, message, music, num, pick, rel, scene, st, tell, wait, walkTo, stroll } from './lib.ts';

const RING = { x: 359, y: 150 };

export async function newGame(): Promise<void> {
  const s = G.save;
  s.story.intro = 1;
  await scene(async () => {
    await G.ui.picture('c_night', ['The garage used to hold a car. Now it holds everything you ever meant to finish.', 'It is a Tuesday. It is raining. You are one part away from proving something nobody asked you to prove.', 'Biscuit is asleep on your foot.']);
    music('garage');
    await G.ui.fade(false);
    await wait(0.4);
    await hero('Right. The coil. It wants a length of copper wire, and I had a length of copper wire.');
    await hero('Biscuit. Did you eat the copper wire?');
    const b = G.actors.find((a) => a.sprite === 'biscuit');
    if (b) { b.face(G.player.x, G.player.y); b.emote(49, 1.8); G.sfx('bark'); }
    await tell('She looks at the shelves. She looks at you. She is a very honest dog.');
  });
  hint('move', G.save && key('interact') ? `Move with ${{ keyboard: 'WASD or the arrow keys', pad: 'the left stick', touch: 'your left thumb, anywhere on that side' }[(await import('../engine/input.ts')).input.source]}` : '', 47);
  hint('use', `Use things with ${key('interact')}`, 47);
}

/** What is standing in the garage depends on how far things have gone. */
export function dressGarage(m: GameMap): void {
  const s = st();
  if (!s.dead) { const d = makeDog('biscuit', 262, 262); G.actors.push(d); m.byTag.get('ring')!.label = 'Dead ring'; }
  if (G.save.act === 3 && s.blood && !s.benchTalk) { const g = extra('greyopen', 226, 142); g.tag = 'grey'; g.fx = 0; g.fy = -1; }
}
export function peopleGarage(): Person[] {
  const s = st(), out: Person[] = [];
  if (s.dotHere && !s.dotAway) out.push(cast('dot', 'Dot', 'dot', 'farmer', ['warm', 'joker'], 1, { x: 300, y: 318 }, 0, { story: 'dot', still: true, title: 'Next door', likes: ['tea', 'record', 'bread'], pitch: 1.12 }));
  if (s.greyHome) out.push(cast('greyman', 'The man on the sofa', 'greyopen', 'tinker', ['bitter', 'loyal'], 9, { x: 150, y: 312 }, 0, { story: 'greyman', still: true, title: 'Seed Zero', likes: ['tea', 'record', 'book'], pitch: 0.72 }));
  return out;
}

async function arrival(): Promise<void> {
  const s = st(), p = G.player, dog = G.actors.find((a) => a.sprite === 'biscuit');
  await scene(async () => {
    G.sfx('craft');
    await hero('Copper. Solder. One turn, two turns. If this hums, I am buying us both a steak.');
    await wait(0.5);
    s.coil = 1; G.sfx('portalOpen'); G.shake(5); G.ringOpen = true;
    look(RING);
    await wait(0.9);
    await hero('It hums.');
    if (dog) { dog.mode = 'script'; void walkTo(dog, 330, 176, 120); G.sfx('bark'); }
    await hero('Biscuit, stay. Stay. It is only light, it is not...', undefined);
    G.sfx('portal'); G.shake(8); music('quiet');
    const g = extra('grey', 359, 140); g.fy = 1;
    G.addFx({ sprite: 'fx_3', x: 359, y: 112, dur: 0.6, scale: 1.6, grow: 1.4 });
    await wait(0.8);
    await G.ui.picture('c_arrive', ['A man steps out of the ring as if it were a kitchen door.', 'Grey coat. One bright eye. He looks at the shelves, the sofa, the mug with the broken handle. He knows where everything is.', 'He looks at the dog last.']);
    const grey = as('???', 'grey', 0.72, g);
    await grey('You did it a day early.');
    await hero('Who are you? How did you... that is my ring. That is my coil!');
    await grey('Four hundred and twelve. I thought it would get easier to look at the sofa.');
    if (dog) { dog.x = 326; dog.y = 178; dog.face(g.x, g.y); }
    await tell('Biscuit does not growl. She walks up to him with her whole back half wagging. She has never done that for a stranger.');
    await grey('Hello, girl.', 45);
    await grey('I am sorry. It has to be before. It is always her that goes first.');
    await hero('Get away from her!', 'angry');
    void stroll(300, 176, 130);
    await G.ui.picture('c_flash', ['There is a light with no sound in it.']);
    if (dog) dog.gone = true;
    g.gone = true;
    s.dead = 1; s.coil = 0; G.ringOpen = false;
    G.map.byTag.get('bed')!.label = 'Empty bed';
    await G.ui.fade(true);
    p.x = 372; p.y = 300;
    await G.ui.picture('c_empty', ['When you can see again, the ring is dark and the rain is very loud.', 'He is gone. Biscuit is lying by the ring like she is asleep. He took off his glove to close her eyes. It is still on the floor.', 'He said he was sorry. The worst part is that you believed him.']);
    await G.ui.picture('c_build', ['You do not sleep much after that.', 'There is a residue where he stood: teal, cold, and humming. It bends a compass. It bends a spoon. On the ninth day it opens a hole the size of a coin.', 'On the nineteenth day you build a trigger for it.']);
    s.gun = 1;
    G.save.clock = 19 * 1440 + 19 * 60;
    S.addWeapon(G.save, 'wrench');
    G.save.credits += 25;
    S.give(G.save, 'medgel', 2); S.give(G.save, 'bread', 1); S.give(G.save, 'collar', 1);
    log('The man in grey killed Biscuit. He said it had to be before. Before what? He called me four hundred and twelve.');
    log('The residue has a number burned into it: 3. That is where he came from, or where he went.');
    message('dot1');
    const { enterGarage } = await import('../game/places.ts');
    enterGarage(280, 190);
    music('garage');
    await G.ui.fade(false);
    G.ui.banner('Nineteen days later', 'The gun works');
    await wait(0.6);
    await hero('Numbers. That is all it wants. You dial a number and there is a world there, and it is the same world every time.');
    await hero('The residue only ever sings on one note. Three.');
    await hero('Seed Three, then. I am going to find him. I am going to ask him why. Then we will see.', 'angry');
  });
  hint('dial', 'Use the ring to dial a world', 62);
}

// ---- the furniture ---------------------------------------------------------------------------
propHooks.push(async (p: Prop) => {
  if (G.kind !== 'garage') return false;
  const s = st(), sv = G.save;
  if (!s.gun) {
    if (p.tag === 'locker') { if (!s.wire) { s.wire = 1; G.sfx('pickup'); await tell('Behind the paint tins: one length of copper wire, slightly chewed.'); await hero('I take it back. Half of it back.', 'smile'); } else await tell('Paint tins. A jar of screws that fit nothing.'); return true; }
    if (p.tag === 'bench') { if (!s.wire) await tell('The coil sits there with a gap in it, exactly the size of a length of copper wire.'); else await arrival(); return true; }
    if (p.tag === 'ring') { await tell('Fourteen months of work, and so far it is a very good place to hang a coat.'); return true; }
    if (p.tag === 'bed') { await tell('Fur, crumbs, one of your socks.'); return true; }
  }
  switch (p.tag) {
    case 'ring': await dial(); return true;
    case 'bench': await G.ui.open('bench'); return true;
    case 'locker': await G.ui.open('locker'); return true;
    case 'case': if (!s.gun) await tell('A case for tools. You have never needed another kind.'); else await G.ui.open('case'); return true;
    case 'machine': await machine(); return true;
    case 'sofa': await rest(); return true;
    case 'bed': await tell(sv.dog ? 'Crumb has turned it round twice and lies in it the wrong way. It smells of two dogs now.' : 'You have not moved it. You have moved everything else.'); return true;
    case 'door':
      if (!s.gun) { await tell('Rain. You can hear Dot next door, singing over her washing up.'); return true; }
      await tell(s.dotHere ? 'The street. A bin on its side. Dot has put a chair out for you, facing the garage.' : 'You stand in the doorway for a bit. Nobody walks past with a dog. Everybody seems to have one.');
      return true;
  }
  return false;
});
async function rest(): Promise<void> {
  const sv = G.save, h = Math.floor(sv.clock / 60) % 24;
  await pick([
    { t: 'Sleep until morning', tag: 'heart', run: async () => {
      await G.ui.fade(true);
      const to = h < 7 ? 7 : 31;
      sv.clock = Math.floor(sv.clock / 1440) * 1440 + to * 60;
      G.player.hp = G.player.maxHp = S.maxHp(sv); sv.energy = S.maxEnergy(sv);
      if (sv.heat > 0 && Math.random() < 0.5) sv.heat--;
      G.persist();
      await G.ui.fade(false);
      const D = !st().gun ? [] : sv.act < 2 ? ['You dream about a number. It is cold there.', 'You reach down to scratch an ear that is not there.'] : sv.act < 4 ? ['You dream that you are standing at your own bench, looking at the back of your own head.', 'You dream of a bark, two rooms away. You wake up smiling, and then you remember.'] : ['You dream about a kitchen where everyone is talking at once. You do not want to wake up.', 'Nobody dies in it. That is the whole dream.'];
      if (D.length) await tell(D[S.day(sv) % D.length]!);
      G.toast(`Day ${S.day(sv) + 1}. Rested.`, 44);
    } },
    { t: 'Sit for an hour', tag: 'talk', run: () => { sv.clock += 60; G.player.hp = Math.min(G.player.maxHp, G.player.hp + 30); G.toast('A little better', 44); } },
    { t: 'No time', tag: 'bye' },
  ]);
}

// ---- messages ------------------------------------------------------------------------------------
const MSG: Record<string, { from: string; p: string; pitch: number; t: string[] }> = {
  dot1: { from: 'Dot, next door', p: 'dot', pitch: 1.12, t: ['Hello love, it is Dot. It is only that I have not heard Biscuit in a while. I had got used to her telling me when the post came.', 'I have made too much soup. That is a lie. I made the right amount of soup and some of it is yours. Ring me back.'] },
  blank: { from: 'No number', p: 'machine', pitch: 0.6, t: ['...', '(Eleven seconds of a room with somebody in it. No breathing. No hum. Then a click, very gently, like a person being polite.)'] },
  dot2: { from: 'Dot, next door', p: 'dot', pitch: 1.12, t: ['Your lights went green last night. The whole street went green. Mr. Abara says it is the council.', 'I do not think it is the council. I am coming round. You do not have to tidy.'] },
  self: { from: 'Your own number', p: 'machine', pitch: 0.72, t: ['You will have found the collars by now. I wanted to... no. There is no way to say it so that it is not what it is.', 'Stop looking for me. Put the coil in the river. She was fine with me. They were all fine, they came right up to me, every one.', 'That is all. The third shelf is loose. You always mean to fix it.'] },
  pip: { from: 'A radio, badly tuned', p: 'pip_scared', pitch: 1.5, t: ['Hello? Is this the... Doctor Ilse said to turn it till it whistles. Hello?', 'Nobody is talking. I said good morning to Bram and he only opened his mouth. I sang the loud song in the square. Nobody told me to stop.', 'There is a dog by the clinic. It is not a dog. Please come. I am going to keep talking so you can find me. My name is Pip. My name is Pip. My name is'] },
  juno: { from: 'Relay, seed 2600', p: 'juno', pitch: 1, t: ['It is Azar. I ran it again. Six points, spread as wide as you can, and somebody holding each one who will pick up when you call.', 'Not machines. I tried machines. It has to be somebody who would be sorry if you did not ring.', 'Funny thing to put in a paper. I have been alone out here a long time, and I had to cross it out twice before I believed it.'] },
  after2: { from: 'Registrar Nine', p: 'nine', pitch: 0.94, t: ['A clerical matter. You rang a dead number, and it picked up. I have checked this eleven times.', 'There are others that only went quiet. I have put an anchor kit in your bag. Take it to a silent town, stand it up in the middle, and stay beside it until somebody answers.', 'I would do it myself, but I am told that I am not loud.'] },
  after1: { from: 'Dot, next door', p: 'dot', pitch: 1.12, t: ['There is a lady in my kitchen who says she is a doctor from the snow. She has fixed my radiator. Is this one of yours?', 'I like her. Bring more.'] },
};
async function machine(): Promise<void> {
  const s = st(), l = String(s.inbox ?? '').split(',').filter(Boolean);
  if (!l.length) {
    const old = String(s.heard ?? '').split(',').filter(Boolean);
    if (!old.length) { await tell('No new messages. The old one is your own voice, and a bark at the end of it. You have not recorded over it.'); return; }
    await pick([...old.map((id) => ({ t: MSG[id]!.from, tag: 'talk', run: () => play(id) })), { t: 'Leave it', tag: 'bye' }], 'Old messages');
    return;
  }
  for (const id of l) await play(id);
  s.heard = [...String(s.heard ?? '').split(',').filter(Boolean), ...l].join(','); s.inbox = ''; s.message = 0;
  const q = G.map.byTag.get('machine'); if (q) q.light = undefined;
  if (l.includes('dot2') && !s.dotHere) s.dotHere = 1;
}
const play = async (id: string) => { const m = MSG[id]!, v = as(m.from, m.p, m.pitch); G.sfx('dial'); for (const t of m.t) await v(t); };

// ---- Dot ---------------------------------------------------------------------------------------------
STORY.dot = {
  safe: true,
  greet: () => (G.save.act >= 6 ? 'There you are. All in one piece? Turn round. All right, all in one piece.' : num('dotSoup') ? undefined : 'Do not get up. I have a key. You gave it to me when you locked yourself out in your socks.'),
  topics: (a) => {
    const say = by(a), s = st(), out = [];
    if (!s.dotSoup) out.push({ t: 'What is in the pot?', tag: 'gift', run: async () => { s.dotSoup = 1; await say('Soup. You are the colour of the inside of a potato. Sit.'); G.award('stew', 3); rel(-1, 'dot', 12); } });
    else if (Number(s.soupDay ?? -1) !== S.day(G.save)) out.push({ t: 'Is there any soup?', tag: 'gift', run: async () => { s.soupDay = S.day(G.save); await say('Is there any soup, they say. As if I came here with my hands empty.', 44); G.award('stew', 1); rel(-1, 'dot', 2); } });
    out.push({ t: 'Can I tell you what happened?', tag: 'heart', run: async () => {
      const n = num('dotTalk');
      s.dotTalk = Math.min(n + 1, 3);
      if (n === 0) { await hero('Somebody came here. He came for Biscuit. I do not know why.', 'sad'); await say('Oh, love.', 45); await say('I am not going to say she was only a dog. My husband said that once about mine. Once.'); rel(-1, 'dot', 10); }
      else if (n === 1) { await hero('I have been to other worlds, Dot. There are people in them.'); await say('Of course there are. There are people everywhere, that is what makes the bins such a problem.'); await say('Are they nice? Do they look after you? Take them something. Nobody ever shuts a door on bread.'); rel(-1, 'dot', 8); }
      else if (G.save.act >= 4) { await hero('The man who did it. He is me. A different me, from somewhere it went wrong.', 'sad'); await say('Hm.'); await say('Then he had a neighbour. I wonder if she knocked.', 45); await say('Go and knock, love. Shout at him after, if you need to. But knock first.'); rel(-1, 'dot', 10); }
      else await say('You tell me when there is more of it. I am not going anywhere. My knees will not allow it.');
    } });
    return out;
  },
};
STORY.greyman = {
  safe: true, plain: true,
  greet: () => ['I fixed the third shelf again. It was fine. I just like doing it.', 'Your neighbour brought me soup. She did not ask me anything. I had to go and stand in the street for a bit.', 'I gave back eleven collars today. One of them asked me in.', 'She sat on my feet, the grey one. I did not move for two hours.'][S.day(G.save) % 4],
  topics: (a) => { const say = by(a); return [
    { t: 'Do you want to talk about it?', tag: 'heart', run: async () => { await say(['No. Thank you. Ask me again tomorrow.', 'I had a dog, once. I would like to tell you about her. Not about the end. She used to steal socks, but only left ones.', 'I keep thinking somebody will come and tell me what I have to do now. Then I think that perhaps this is it. The shelf, and the collars, and the soup.'][Math.min(2, num('greyTalk'))]!, 45); st().greyTalk = num('greyTalk') + 1; rel(-1, 'greyman', 6); } },
    { t: 'I have not forgiven you', tag: 'side', run: async () => { await say('Good. I would worry about you if you had.'); await say('Pass me that bracket?'); } },
  ]; },
};
story.mark ??= undefined;

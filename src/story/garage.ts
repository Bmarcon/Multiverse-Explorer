// Home. The prologue happens here, and so does everything you come back to.
import { G } from '../game/game.ts';
import { call } from '../game/echoes.ts';
import { enterAgain } from '../game/home.ts';
import { makeDog, makeFolk } from '../game/folk.ts';
import { story } from '../game/places.ts';
import { dial, propHooks } from '../game/interact.ts';
import { STORY } from '../game/talk.ts';
import * as S from '../game/state.ts';
import type { GameMap, Prop } from '../world/map.ts';
import type { Person } from '../world/people.ts';
import { as, by, calls, cast, extra, hero, hint, key, log, look, message, music, num, pick, rel, scene, st, tell, wait, walkTo, stroll, onCall } from './lib.ts';
import { input } from '../engine/input.ts';
import { walkName } from '../engine/keys.ts';

const RING = { x: 359, y: 150 };

export async function newGame(): Promise<void> {
  const s = G.save;
  s.story.intro = 1;
  await scene(async () => {
    await G.ui.picture('c_night', ['Tuesday night. Rain drums on the garage roof. Under your workbench, your dog Biscuit is cheating at your favourite game.', 'You knock twice on the bench. It’s your secret signal. It means, “Where are you?”', 'Biscuit is meant to answer with one thump of her tail. She always thumps before you’ve finished the second knock.']);
    music('garage');
    await G.ui.fade(false);
    await wait(0.4);
    await hero('Last few turns of wire on the coil. Then we find out if fourteen months of work can open a door into another universe.');
    await hero('If my assistant hasn’t run off with the copper wire, that is.', 'smile');
    const b = G.actors.find((a) => a.sprite === 'biscuit');
    if (b) { b.face(G.player.x, G.player.y); b.emote(49, 1.8); G.sfx('bark'); }
    await tell('At the word “assistant”, one of Biscuit’s ears goes up. At “wire”, she turns and points her nose at the shelves.');
  });
  hint('move', `Move with ${{ keyboard: `${walkName()} or the arrow keys`, pad: 'the left stick', touch: `your ${G.set.left ? 'right' : 'left'} thumb, anywhere on that side` }[input.source]}`, 47);
  hint('use', `Walk up to something and press ${key('interact')} to use it or look at it`, 47);
}

/** What is standing in the garage depends on how far things have gone. */
export function dressGarage(m: GameMap): void {
  const s = st();
  if (!s.dead) { const d = makeDog('biscuit', 262, 262); G.actors.push(d); m.byTag.get('ring')!.label = 'Unpowered ring'; }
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
    await hero('Copper’s on. Solder’s set. If that bulb lights up, assistant, we’re both walking to the butcher’s to celebrate.', 'smile');
    await wait(0.5);
    s.coil = 1; G.sfx('portalOpen'); G.shake(5); G.ringOpen = true;
    look(RING);
    await wait(0.9);
    await hero('Oh. That is a LOT more than a light bulb.', 'shock');
    if (dog) { dog.mode = 'script'; void walkTo(dog, 330, 176, 120); G.sfx('bark'); }
    await hero('Biscuit! Come back here. It’s hot, love. Hot!', 'shock');
    G.sfx('portal'); G.shake(8); music('quiet');
    const g = extra('grey', 359, 140); g.fy = 1;
    G.addFx({ sprite: 'fx_3', x: 359, y: 112, dur: 0.6, scale: 1.6, grow: 1.4 });
    await wait(0.8);
    await G.ui.picture('c_arrive', ['A man in a grey coat steps out through the ring. One of his eyes glows like a pilot light.', 'He ducks under your crooked shelf without looking up, as if he’s done it a thousand times.', 'He’s holding something in his hand, and he’s pointing it down at the floor.']);
    const grey = as('???', 'grey', 0.72, g);
    await grey('Tuesday? You finished the coil a day early.');
    await hero('Stop right there. Who are you? How did you open my ring from the other side?', 'shock');
    await grey('Four hundred and twelve.');
    if (dog) { dog.x = 326; dog.y = 178; dog.face(g.x, g.y); }
    await tell('He taps his leg twice. Your signal. Biscuit’s tail thumps early, just like it does for you, and she wags all over.');
    await grey('There you are, girl.', 45);
    await grey('I’m so sorry. I have to stop it here, before she ever goes through that ring.');
    await hero('Don’t you touch her!', 'angry');
    void stroll(300, 176, 130);
    await G.ui.picture('c_flash', ['A white flash. For a second you can see the bones of your own hand.']);
    if (dog) dog.gone = true;
    g.gone = true;
    s.dead = 1; s.coil = 0; G.ringOpen = false;
    G.map.byTag.get('bed')!.label = 'Empty bed';
    await G.ui.fade(true);
    p.x = 372; p.y = 300;
    await G.ui.picture('c_empty', ['First you hear the rain again. Then you see the work light, swinging on its cord.', 'The man is gone. Biscuit is lying beside the ring. You get down on the concrete with her.', 'Long after you know she’s dead, you’re still holding her, rubbing the cold out of her ears.']);
    await G.ui.picture('c_build', ['In the morning you find a trail of blue-green grit where his boots crossed the floor.', 'Day nine. You run a current through the grit and a hole opens, no bigger than a coin. Snow blows through it.', 'Day nineteen. You fit the coil to a handle, add a dial and a trigger, and you have a portal gun.']);
    s.gun = 1;
    G.save.clock = 19 * 1440 + 19 * 60;
    S.addWeapon(G.save, 'wrench');
    G.save.credits += 25;
    S.give(G.save, 'medgel', 2); S.give(G.save, 'bread', 1); S.give(G.save, 'collar', 1);
    log('A man stepped out of my ring and killed Biscuit. He knew our two-knock game. What did he mean by “four hundred and twelve”?');
    log('His boots left a blue-green grit behind. When I power it, the dial always settles on world number 3.');
    message('dot1');
    const { enterGarage } = await import('../game/places.ts');
    enterGarage(280, 190);
    music('garage');
    await G.ui.fade(false);
    G.ui.banner('Nineteen days later', 'First field test');
    await wait(0.6);
    await hero('Every number on this dial is a different world. Dial the same number twice and you get the same world, same trees and all.');
    await hero('And whenever I let go of the dial, it swings back to 3. That’s the trail he left.');
    await hero('All right. World Three. Let’s see where you went.', 'angry');
  });
  hint('dial', 'Use the ring to dial a world', 62);
}

// ---- the furniture ---------------------------------------------------------------------------
propHooks.push(async (p: Prop) => {
  if (G.kind !== 'garage') return false;
  const s = st(), sv = G.save;
  if (!s.gun) {
    if (p.tag === 'locker') { if (!s.wire) { s.wire = 1; G.sfx('pickup'); await tell('Behind the paint tins you find the loop of copper wire. There are two small tooth marks in it.'); await hero('Very neatly hidden. These look a lot like teeth marks, assistant.', 'smile'); } else await tell('Tins of old paint. Three are labelled MISC. A fourth is labelled GOOD MISC.'); return true; }
    if (p.tag === 'bench') { if (!s.wire) await tell('The coil is still a length of wire short. The copper wire should be on the shelves.'); else await arrival(); return true; }
    if (p.tag === 'ring') { await tell('You moved your car out of the garage to make room for this ring. The car actually works.'); return true; }
    if (p.tag === 'bed') { await tell('Biscuit’s bed. She has tucked your missing sock into it and made it a little hollow to sleep in.'); return true; }
  }
  switch (p.tag) {
    case 'ring': await dial(); return true;
    case 'bench': { const had = Object.keys(sv.up).length; await G.ui.open('bench'); if (Object.keys(sv.up).length !== had) enterAgain(); return true; }
    case 'locker': await G.ui.open('locker'); return true;
    case 'case': if (!s.gun) await tell('A socket set that belonged to Dot’s late husband. Every socket has its outline drawn around it in pen.'); else await G.ui.open('case'); return true;
    case 'machine': await machine(); return true;
    case 'sofa': await rest(); return true;
    case 'bed': await tell(sv.dog ? 'Crumb sleeps diagonally. You didn’t think one dog could take up so much of one bed.' : 'You lift a corner of Biscuit’s bed to sweep. There’s still a little curl of her red fur caught in the seam.'); return true;
    case 'door':
      if (!s.gun) { await tell('Dot is singing next door while she washes up. Whenever she forgets a word, you hear a plate squeak instead.'); return true; }
      await tell(s.dotHere ? 'Dot has put a chair out on your step for herself, facing the ring so she can keep an eye on you.' : 'A dog lead jingles two gardens over. Before you can stop yourself, you’ve reached out for yours.');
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
      const D = !st().gun ? [] : sv.act < 2 ? ['You dream that it’s snowing indoors, and you spend all night looking for a boot small enough to fit a paw.', 'You dream Biscuit is asleep on your foot. You wake up and lie still, so you won’t disturb her.'] : sv.act < 4 ? ['You dream someone’s sitting at your bench. You ask for the pliers, and your own hand passes them to you.', 'You dream a shopkeeper asks if you want a bag. You say yes. He just keeps on asking.'] : ['You dream of a room full of people who all want to tell you what they had for dinner. You listen to every one.', 'You dream you take a dog for a walk. When you get home, she wants to go again. That’s the whole dream.'];
      if (D.length) await tell(D[S.day(sv) % D.length]!);
      G.toast(`Day ${S.day(sv) + 1} · Rested`, 44);
    } },
    { t: 'Rest an hour · +30 health', tag: 'talk', run: () => { sv.clock += 60; G.player.hp = Math.min(G.player.maxHp, G.player.hp + 30); G.toast('Caught your breath', 44); } },
    { t: 'Get up', tag: 'bye' },
  ]);
}

// ---- messages ------------------------------------------------------------------------------------
/** Pip's call, heard once as it happens and kept on the machine afterwards. */
export const PIP_CALL = ['Doctor Ilse said to turn the knob till it whistles. Can you hear me? I sang the rude song in the square and nobody told me off.', 'There’s a dog outside the clinic. When it opens its mouth I hear my own voice inside. Please come. I’ll count so you can find us. One. Two. Three. Four—'];
const MSG: Record<string, { from: string; p: string; pitch: number; t: string[] }> = {
  dot1: { from: 'Dot, next door', p: 'dot', pitch: 1.12, t: ['Hello, love, it’s Dot. The postman got all the way to your step today and nobody barked at him. That’s when I realised I haven’t heard her in weeks.', 'I’ve left soup on your step, in the bowl with the blue rim. Keep it as long as you like, but I’m coming back for the spoon.'] },
  blank: { from: 'Unlisted', p: 'machine', pitch: 0.6, t: ['(Two knocks. Your own secret signal.)', '(Then eleven seconds of silence on an open line, while your little answering machine whirs away.)'] },
  dot2: { from: 'Dot, about the lights', p: 'dot', pitch: 1.12, t: ['Mr. Abara from across the road has a petition about the green light from your garage. I’ve signed it. Thought you’d like to know.', 'It says, “Please warn us next time, so we can get the children up to see it.” I’ll bring it round.'] },
  self: { from: 'Your own number', p: 'machine', pitch: 0.72, t: ['I’ve been trying to leave you a warning. But every time I hear her bark at the end of your greeting, I have to hang up.', 'If you’ve already built the portal gun, take the coil out. Flatten it. Throw the two ends into different rivers.', 'You should know she came straight to me when I called. You probably wish I hadn’t told you that.'] },
  pip: { from: 'Pip, radio', p: 'pip_scared', pitch: 1.5, t: PIP_CALL },
  juno: { from: 'Juno, 2600', p: 'juno', pitch: 1, t: ['It’s Juno Azar. A correction to my notes. Six lines from the same world only count as one. I wasted a lot of wire proving that.', 'What you need is a promise. Someone can be very fond of you and still have no idea you’re going to call.', 'And for the record, you can ask me too.'] },
  after2: { from: 'Registrar Nine', p: 'nine', pitch: 0.94, t: ['Registrar Nine here. A world on my list of silent worlds has started ringing. I have set aside an anchor kit for you. Check your bag or your garage shelves.', 'Dial that world’s number and plant the kit outdoors in the middle of town. Stay close, and keep the dark shadows off it until somebody answers.', 'I have already put up a hook for that town’s bell. I should be very pleased to use it.'] },
  ines1: { from: 'Ines', p: 'ines', pitch: 1.65, t: ['Hello, is that the radio man? The lady on the phone says you’re not a number yet. She said to try again later. This is later.', 'I’m Ines. I’m seven. My gran’s radio has gone wrong. All it plays is the sound of the sea.', 'I’m not allowed to say where I live. But there are numbers on our door, and they start with sixty-one. That’s not telling. It’s only the start.'] },
  ines2: { from: 'Ines, again', p: 'ines', pitch: 1.65, t: ['It’s Ines again. The phone lady still says you’re not a number yet. I said, then who am I ringing?', 'You can’t find us, can you? I checked our door. The number after sixty-one has fallen off. There’s only a mark in the paint. It’s round, like an open mouth.', 'Is that your dog I can hear? Hello, dog.'] },
  ines3: { from: 'Ines, whispering', p: 'ines', pitch: 1.65, t: ['It’s me. I’m whispering. Gran’s asleep, and she’s sad, and it’s because of the radio.', 'I’ll tell you the last number, but it’s a secret. It’s the same as how old I am.', 'I only rang you because your number is written on the back of the radio, in pencil. So you must’ve been here before. Why can’t you come again?'] },
  ines4: { from: 'Ines, the good bit', p: 'ines', pitch: 1.65, t: ['(Music is playing, and someone’s gran is joining in on the last word of every line.)', '…Is it still on? Hello, dog! Did you hear the good bit?'] },
  after1: { from: 'Dot, about a visitor', p: 'dot', pitch: 1.12, t: ['A doctor from somewhere snowy came to look at my radiator. She’s listening to it through a little trumpet.', 'It’s going knock, knock, bang. She says that’s a very good sign. Do send her round again.'] },
};
const KIT_WAITING = 'A world on my list of silent worlds has started ringing. I have reserved an anchor kit for you. Make room in your bag and come back to your garage.';
async function machine(): Promise<void> {
  const s = st(), l = String(s.inbox ?? '').split(',').filter(Boolean);
  if (!l.length) {
    if (!s.gun) { await tell('No messages. You play your own greeting: “Leave your name after the tone.” Then Biscuit barks, and you hear yourself say, “That goes for you too.”'); return; }
    const old = String(s.heard ?? '').split(',').filter((id) => msg(id));
    if (!old.length || !s.greeting) { s.greeting = 1; await tell('No new calls. Your greeting still ends with Biscuit barking over the tone. You play it again, just to hear her.'); }
    if (old.length) await pick([...old.map((id) => ({ t: msg(id)!.from, tag: 'talk', run: () => play(id) })), { t: 'Put the receiver down', tag: 'bye' }], 'Saved calls');
    return;
  }
  for (const id of l) if (msg(id)) await play(id);
  // The tape has room for the ones that matter and the last few that only said hello.
  const kept = [...new Set([...String(s.heard ?? '').split(',').filter(Boolean), ...l])], news = ['w|', 'l|', 'n|'].flatMap((k) => kept.filter((id) => id.startsWith(k)).slice(-5));
  s.heard = kept.filter((id) => !/^\w\|/.test(id) || news.includes(id)).join(','); s.inbox = ''; s.message = 0;
  const q = G.map.byTag.get('machine'); if (q) q.light = undefined;
  if (l.includes('dot2') && !s.dotHere) { s.dotHere = 1; dotComesIn(); }
}
/** She said she would come round, so she does, while you are still standing there. */
function dotComesIn(): void {
  const p = peopleGarage().find((q) => q.id === 'dot');
  if (G.kind !== 'garage' || !p || G.person('dot')) return;
  if (!G.people.some((q) => q.id === 'dot')) G.people.push(p);
  G.actors.push(makeFolk(p)); G.sfx('door');
}
/** Some calls were written down in advance. The rest are from places that changed while you were out. */
const msg = (id: string) => MSG[id] ?? call(id) ?? calls.map((f) => f(id)).find(Boolean);
const play = async (id: string) => { const m = msg(id)!, v = as(m.from, m.p, m.pitch), t = id === 'after2' && S.owed(G.save, 'anchor') ? [KIT_WAITING, ...m.t.slice(1)] : m.t; G.sfx('dial'); for (const x of t) await v(x); for (const f of onCall) f(id); };

// ---- Dot ---------------------------------------------------------------------------------------------
STORY.dot = {
  safe: true,
  greet: () => (G.save.act >= 6 ? 'Turn round, let me have a good look at you. Oh, it’s lovely to have a real live person to fuss over.' : num('dotSoup') ? undefined : 'Don’t get up. I’ve still got your spare key from the time you locked yourself out in your socks.'),
  topics: (a) => {
    const say = by(a), s = st(), out = [];
    if (!s.dotSoup) out.push({ t: 'What’s in the pot?', tag: 'gift', run: async () => { s.dotSoup = 1; await say('Soup. Three helpings: one for now, one for later, and one because I know what you mean by “later”.'); G.award('stew', 3); rel(-1, 'dot', 12); } });
    else if (Number(s.soupDay ?? -1) !== S.day(G.save)) out.push({ t: 'Any soup today?', tag: 'gift', run: async () => { s.soupDay = S.day(G.save); await say('Lift the lid and help yourself. If you can see the bottom of the pot, bring it straight back.', 44); G.award('stew', 1); rel(-1, 'dot', 2); } });
    out.push({ t: 'Can I tell you something?', tag: 'heart', run: async () => {
      const n = num('dotTalk');
      if (n === 0) {
        s.dotTalk = 1;
        await hero(s.blood ? 'When he came for Biscuit, he called her with our secret knock. Now I know how he knew it. It still keeps me up at night.' : 'A man came into my garage and killed Biscuit. He knew our secret signal, so she went right up to him. I can’t get past that part.', 'sad');
        await say('Oh, my love. I’m so sorry.', 45); await say('Start a bit earlier. Tell me what the two of you got up to that morning.'); rel(-1, 'dot', 10);
      } else if (n === 1) {
        s.dotTalk = 2;
        await hero('There are people on the other side of that ring, Dot. They’re busy with their own lives, and I keep barging into the middle of them.');
        await say('That’s when most visitors turn up, love.'); await say('Take bread with you. If they ask you in, you’ve brought something. If they don’t, you’ve got lunch.'); rel(-1, 'dot', 8);
      } else if (s.dotThird) await say('You can dry these dishes while we talk. It’s my turn to tell you about my day, for once.');
      else if (G.save.act >= 4) {
        s.dotTalk = 3; s.dotThird = 1;
        await hero('The man who killed her is me, Dot. Another me, from another world. He went two years with nobody to talk to.', 'sad');
        await say('Two whole years?'); await say('And then he came through a door next to his own. A neighbour, same as you have.', 45);
        await say(s.ending ? 'I keep thinking about the woman next door to him. I wonder how long she stood there with her hand up, too frightened to knock.' : 'Knock before you go in to him, love. Give him a chance to put down whatever he’s holding.'); rel(-1, 'dot', 10);
      } else await say('You don’t have to tell me the next part yet. Eat your soup while it’s hot.');
    } });
    return out;
  },
};
STORY.greyman = {
  safe: true, plain: true,
  greet: () => ['The shelf’s still level. I checked it with a marble. Then I lost the marble.', 'Dot gave me soup and a list of everything wrong with her sink. I think I needed the list.', 'Eleven letters today. One asked if I remembered the colour of her dog’s lead. I did.', 'I’ve started asking before I fix things. Apparently some of them are meant to lean.'][S.day(G.save) % 4],
  topics: (a) => { const say = by(a); return [
    ...(G.save.myst?.other?.done ? [{ t: 'Was there a house with nobody in?', tag: 'ask' as const, run: async () => {
      await say('There was one. The light was on, and there was a wet water bowl on the floor.', 45); await say('I stood there with my tin of dog treats open. I waited an hour for them to come home. Then I found I didn’t want to be there when they did.');
      await say('The shelf was straight. I remember that, because I didn’t hit my head on it.'); if (!st().greyout) { st().greyout = 1; await hero('The dog in that house lived another nine years.'); await say('Did she?', 47); await tell('He takes down his tin and finds her card without having to look. He doesn’t cross it out. He writes NINE YEARS on it and puts it at the front.'); } } }] : []),
    { t: 'Do you want to talk today?', tag: 'heart', run: async () => { await say(['I’d like to say no, and still have you ask me again tomorrow.', 'My Biscuit used to steal socks, only left ones. I spent a month sorting socks before I realised there’s no such thing as a left sock. I just missed her.', 'Someone wrote asking me never to write to them again. It took me all morning not to write back and say I wouldn’t.'][Math.min(2, num('greyTalk'))]!, 45); st().greyTalk = num('greyTalk') + 1; rel(-1, 'greyman', 6); } },
    { t: 'I still haven’t forgiven you', tag: 'side', run: async () => { await say('I know. You don’t have to decide it again every morning.'); await say('Would you like some time with the room to yourself?'); } },
  ]; },
};
story.mark ??= undefined;

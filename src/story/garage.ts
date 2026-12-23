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

const RING = { x: 359, y: 150 };

export async function newGame(): Promise<void> {
  const s = G.save;
  s.story.intro = 1;
  await scene(async () => {
    await G.ui.picture('c_night', ['Tuesday night. Rain on the garage roof. Under the bench, a dog is cheating at a game.', 'You tap twice on the wood. It means, “Where are you?”', 'Biscuit is supposed to thump her tail once. She starts before the second tap. Sometimes before the first.']);
    music('garage');
    await G.ui.fade(false);
    await wait(0.4);
    await hero('Last turn on the coil. Then we find out if fourteen months of my life will light a bulb in another universe.');
    await hero('Assuming my assistant filed the copper wire.');
    const b = G.actors.find((a) => a.sprite === 'biscuit');
    if (b) { b.face(G.player.x, G.player.y); b.emote(49, 1.8); G.sfx('bark'); }
    await tell('At “assistant” one ear goes up. At “wire” both ears point at the shelves.');
  });
  hint('move', `Move with ${{ keyboard: 'WASD or the arrow keys', pad: 'the left stick', touch: 'your left thumb, anywhere on that side' }[input.source]}`, 47);
  hint('use', `Press ${key('interact')} to use or inspect`, 47);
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
    await hero('Copper on. Solder set. Assistant, if that bulb lights up, we’re walking to the butcher’s.');
    await wait(0.5);
    s.coil = 1; G.sfx('portalOpen'); G.shake(5); G.ringOpen = true;
    look(RING);
    await wait(0.9);
    await hero('Oh. That’s a lot more than a bulb.');
    if (dog) { dog.mode = 'script'; void walkTo(dog, 330, 176, 120); G.sfx('bark'); }
    await hero('Biscuit! Back here. Hot, love. Hot!');
    G.sfx('portal'); G.shake(8); music('quiet');
    const g = extra('grey', 359, 140); g.fy = 1;
    G.addFx({ sprite: 'fx_3', x: 359, y: 112, dur: 0.6, scale: 1.6, grow: 1.4 });
    await wait(0.8);
    await G.ui.picture('c_arrive', ['A man in a grey coat steps over the lip of the ring. One eye shines like a pilot light.', 'He ducks under the crooked shelf without looking up.', 'He has something in his hand. He’s pointing it at the floor.']);
    const grey = as('???', 'grey', 0.72, g);
    await grey('Tuesday? You wound it a day early.');
    await hero('Stop there. How did you get the other end to open?');
    await grey('Four hundred and twelve.');
    if (dog) { dog.x = 326; dog.y = 178; dog.face(g.x, g.y); }
    await tell('He taps his leg. Biscuit’s tail hits the floor just ahead of the second tap. Her whole back end goes with it.');
    await grey('There you are.', 45);
    await grey('I’m sorry. I have to get here before she goes through.');
    await hero('Don’t touch her!', 'angry');
    void stroll(300, 176, 130);
    await G.ui.picture('c_flash', ['You see the bones of your hand through your hand.']);
    if (dog) dog.gone = true;
    g.gone = true;
    s.dead = 1; s.coil = 0; G.ringOpen = false;
    G.map.byTag.get('bed')!.label = 'Empty bed';
    await G.ui.fade(true);
    p.x = 372; p.y = 300;
    await G.ui.picture('c_empty', ['First the rain comes back. Then the work light, swinging on its cord.', 'The man is gone. Biscuit lies beside the ring. You get down on the concrete with her.', 'Long after you know she’s dead, you’re still rubbing the cold out of her ears.']);
    await G.ui.picture('c_build', ['In the morning you find a line of blue-green grit where his boots crossed the floor.', 'Day nine. Run a current through it and a hole opens. The size of a coin. Snow blows through.', 'Day nineteen. You fit the coil to a grip. You give it a dial and a trigger.']);
    s.gun = 1;
    G.save.clock = 19 * 1440 + 19 * 60;
    S.addWeapon(G.save, 'wrench');
    G.save.credits += 25;
    S.give(G.save, 'medgel', 2); S.give(G.save, 'bread', 1); S.give(G.save, 'collar', 1);
    log('A man came through my ring and killed Biscuit. He knew our game. What did he mean by four hundred and twelve?');
    log('His boots left a trace. The dial settles on 3.');
    message('dot1');
    const { enterGarage } = await import('../game/places.ts');
    enterGarage(280, 190);
    music('garage');
    await G.ui.fade(false);
    G.ui.banner('Nineteen days later', 'First field test');
    await wait(0.6);
    await hero('A number for each world. Change the number, change the view. Dial the same one twice, there’s the same tree.');
    await hero('And if I let go of the dial it turns itself back to three.');
    await hero('All right. Show me where he went.', 'angry');
  });
  hint('dial', 'Use the ring to dial a seed', 62);
}

// ---- the furniture ---------------------------------------------------------------------------
propHooks.push(async (p: Prop) => {
  if (G.kind !== 'garage') return false;
  const s = st(), sv = G.save;
  if (!s.gun) {
    if (p.tag === 'locker') { if (!s.wire) { s.wire = 1; G.sfx('pickup'); await tell('Behind the paint tins, a loop of copper. Two small dents in the insulation.'); await hero('Very neat. Almost looks like teeth.', 'smile'); } else await tell('Old paint. Three identical tins labelled MISC. One labelled GOOD MISC.'); return true; }
    if (p.tag === 'bench') { if (!s.wire) await tell('One turn short. The copper wire should be on the shelves.'); else await arrival(); return true; }
    if (p.tag === 'ring') { await tell('You took the car out to make room for this. The car works.'); return true; }
    if (p.tag === 'bed') { await tell('Biscuit has put your missing sock to bed. It has its own little hollow.'); return true; }
  }
  switch (p.tag) {
    case 'ring': await dial(); return true;
    case 'bench': { const had = Object.keys(sv.up).length; await G.ui.open('bench'); if (Object.keys(sv.up).length !== had) enterAgain(); return true; }
    case 'locker': await G.ui.open('locker'); return true;
    case 'case': if (!s.gun) await tell('A socket set from Dot’s husband. Each socket sits in its own outline, drawn in pen.'); else await G.ui.open('case'); return true;
    case 'machine': await machine(); return true;
    case 'sofa': await rest(); return true;
    case 'bed': await tell(sv.dog ? 'Crumb sleeps diagonally. You hadn’t thought it possible to get less than one dog into that bed.' : 'You lift a corner to sweep underneath. Still a little crescent of red hair in the seam.'); return true;
    case 'door':
      if (!s.gun) { await tell('Dot is singing next door. Every time she has to think of a word, a plate squeaks.'); return true; }
      await tell(s.dotHere ? 'Dot’s put a chair on the step. It faces the ring.' : 'A lead rattles two gardens over. For a moment you’ve got your hand out.');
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
      const D = !st().gun ? [] : sv.act < 2 ? ['It snows indoors. You spend the night looking for a boot small enough for a paw.', 'You dream she’s asleep on your foot. You wake up careful not to move it.'] : sv.act < 4 ? ['Someone’s at the bench. When you ask for the pliers, your own hand passes them back.', 'A shopkeeper asks if you want a bag. You say yes. He keeps asking.'] : ['A room full of people all want to tell you what they had for tea. You listen to every one.', 'You take a dog for a walk. When you get back, she wants another. That’s the whole dream.'];
      if (D.length) await tell(D[S.day(sv) % D.length]!);
      G.toast(`Day ${S.day(sv) + 1} · Rested`, 44);
    } },
    { t: 'Rest an hour · +30 health', tag: 'talk', run: () => { sv.clock += 60; G.player.hp = Math.min(G.player.maxHp, G.player.hp + 30); G.toast('Caught your breath', 44); } },
    { t: 'Get up', tag: 'bye' },
  ]);
}

// ---- messages ------------------------------------------------------------------------------------
/** Pip's call, heard once as it happens and kept on the machine afterwards. */
export const PIP_CALL = ['Doctor Ilse said turn it till it whistles. Can you hear? I sang the rude song in the square and nobody told me off.', 'There’s a dog outside the clinic. It opens its mouth and I can hear myself inside it. Please come. I’ll count so you can find us. One. Two. Three. Four—'];
const MSG: Record<string, { from: string; p: string; pitch: number; t: string[] }> = {
  dot1: { from: 'Dot, next door', p: 'dot', pitch: 1.12, t: ['Hello, love. Dot. Postman made it to the step today without anybody reporting him. That’s when I realised how long it’s been since I heard her.', 'There’s soup on the step. The bowl with the blue rim is yours. Keep it as long as you like. I’m coming back for the spoon.'] },
  blank: { from: 'Unlisted', p: 'machine', pitch: 0.6, t: ['(Two taps.)', '(Eleven seconds of open line. The little motor in your machine works very hard to record them.)'] },
  dot2: { from: 'Dot, about the lights', p: 'dot', pitch: 1.12, t: ['Mr. Abara’s been round with a petition about that green light. I’ve signed it. I thought you’d like to know who’s on your side.', 'It says, “Please warn us next time so we can get the children up to see it.” I’ll bring it over.'] },
  self: { from: 'Your own number', p: 'machine', pitch: 0.72, t: ['I’ve been trying to leave you a warning. The minute I hear her bark at the end of your greeting I have to put the phone down.', 'If you’ve got as far as the gun, take the coil out. Flatten it. Throw the two ends in different rivers.', 'I should tell you she came straight to me. You probably wish I hadn’t told you that.'] },
  pip: { from: 'Pip, radio', p: 'pip_scared', pitch: 1.5, t: PIP_CALL },
  juno: { from: 'Juno, 2600', p: 'juno', pitch: 1, t: ['Azar. One correction to my notes. Six lines to the same address still make one point. I went through quite a lot of wire proving that.', 'Listen for a promise. Someone can be very fond of you and still have no idea you’re going to call.', 'For the record, you can ask me too.'] },
  after2: { from: 'Registrar Nine', p: 'nine', pitch: 0.94, t: ['An address on my silent list has begun to ring. I have issued one anchor kit. Check your bag or the garage shelves.', 'Take it to the town centre at the number on your dial. Plant it outdoors. Stay close and keep the shades off until somebody answers.', 'I’ve put a hook up for a bell. I should be very pleased to use it.'] },
  ines1: { from: 'Ines', p: 'ines', pitch: 1.65, t: ['Hello, is that the radio man? The lady on the phone says you’re not a number yet. She said to try again later. This is later.', 'I’m Ines. I’m seven. Gran’s radio’s gone wrong. It only does the sea.', 'I’m not allowed to say where I live. But it’s got numbers on the door, and it starts with a sixty-one. That’s not telling. That’s only the start.'] },
  ines2: { from: 'Ines, again', p: 'ines', pitch: 1.65, t: ['It’s Ines again. She still says you’re not a number yet. I said, well, who’s this I’m ringing, then?', 'You can’t find us, can you? I went and looked. The next one’s come off the door, after the sixty-one. There’s just the paint where it was. It’s a round one. Like a mouth.', 'Is that your dog? Hello, dog.'] },
  ines3: { from: 'Ines, whispering', p: 'ines', pitch: 1.65, t: ['It’s me. I’m whispering. Gran’s asleep, and she’s sad, and it’s because of the radio.', 'I’ll tell you the last one, but it’s a secret. It’s the same as me.', 'I only rang you because it says to. It’s on the back. It’s your number, in pencil. So you must’ve been here before. So why can’t you come again?'] },
  ines4: { from: 'Ines, the good bit', p: 'ines', pitch: 1.65, t: ['(Music, and somebody’s gran, joining in on the ends of the lines.)', '…is it still on? Hello, dog. Did you hear the good bit?'] },
  after1: { from: 'Dot, about a visitor', p: 'dot', pitch: 1.12, t: ['A doctor from somewhere snowy came to see my radiator. She’s listening to it through a little trumpet.', 'It’s doing two knocks and a bang. She says that’s a very good sign. Send her round again.'] },
};
const KIT_WAITING = 'An address on my silent list has begun to ring. I’ve reserved a kit for you. Make room and return to the garage.';
async function machine(): Promise<void> {
  const s = st(), l = String(s.inbox ?? '').split(',').filter(Boolean);
  if (!l.length) {
    if (!s.gun) { await tell('No messages. You check the greeting. “Leave your name after the tone.” A bark. “That goes for you too.”'); return; }
    const old = String(s.heard ?? '').split(',').filter((id) => msg(id));
    if (!old.length || !s.greeting) { s.greeting = 1; await tell('No new calls. At the end of your greeting a dog barks right over the tone. You let it play again.'); }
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
  greet: () => (G.save.act >= 6 ? 'Turn round. Let me have a good look at you. Oh, it’s lovely to have an actual person to fuss at.' : num('dotSoup') ? undefined : 'Don’t get up. I’ve still got the key from the time you locked yourself out in your socks.'),
  topics: (a) => {
    const say = by(a), s = st(), out = [];
    if (!s.dotSoup) out.push({ t: 'What’s in the pot?', tag: 'gift', run: async () => { s.dotSoup = 1; await say('Three helpings. One for now, one for later and one because I know what you mean by later.'); G.award('stew', 3); rel(-1, 'dot', 12); } });
    else if (Number(s.soupDay ?? -1) !== S.day(G.save)) out.push({ t: 'Any soup today?', tag: 'gift', run: async () => { s.soupDay = S.day(G.save); await say('Lift the lid. If you see the bottom, bring the pot straight back.', 44); G.award('stew', 1); rel(-1, 'dot', 2); } });
    out.push({ t: 'Can I tell you something?', tag: 'heart', run: async () => {
      const n = num('dotTalk');
      if (n === 0) {
        s.dotTalk = 1;
        await hero(s.blood ? 'When he came for Biscuit he called her over the way I do. I know why now. It still wakes me up.' : 'A man came in here and killed Biscuit. He knew just how to call her over. I can’t get past that bit.', 'sad');
        await say('Oh, my love.', 45); await say('Go on. Start earlier. What did the two of you do that morning?'); rel(-1, 'dot', 10);
      } else if (n === 1) {
        s.dotTalk = 2;
        await hero('There are people on the other side of that ring. All going about their day. I keep turning up in the middle of it.');
        await say('That’s when most visitors turn up.'); await say('Take bread. If they ask you in, you’ve brought something. If they don’t, you’ve got lunch.'); rel(-1, 'dot', 8);
      } else if (s.dotThird) await say('When we’ve finished here you can dry up. I’d like to tell you about my day for once.');
      else if (G.save.act >= 4) {
        s.dotTalk = 3; s.dotThird = 1;
        await hero('He’s me, Dot. In his street he went two years without anyone to talk to.', 'sad');
        await say('Two years?'); await say('Then there was a door next to his. Same as yours.', 45);
        await say(s.ending ? 'I keep thinking about the woman next door. I wonder how long she stood there with her hand up.' : 'Knock before you go in, love. Give him a chance to put something down.'); rel(-1, 'dot', 10);
      } else await say('You don’t owe me the next bit yet. Eat while it’s hot.');
    } });
    return out;
  },
};
STORY.greyman = {
  safe: true, plain: true,
  greet: () => ['Shelf’s still level. I checked it with a marble. Lost the marble.', 'Dot gave me soup and a list of things wrong with her sink. I needed that list.', 'Eleven letters today. One asked if I remembered the colour of the lead. I did.', 'I’ve started asking before I fix things. Some of them are meant to lean.'][S.day(G.save) % 4],
  topics: (a) => { const say = by(a); return [
    ...(G.save.myst?.other?.done ? [{ t: 'Was there a house with nobody in?', tag: 'ask' as const, run: async () => {
      await say('There was one. The light was on. There was a wet bowl on the floor.', 45); await say('I stood there with the tin open. I waited an hour. I thought, they’ll be back. And I found I didn’t want to be there when they were.');
      await say('The shelf was straight. I remember that. I didn’t hit my head.'); if (!st().greyout) { st().greyout = 1; await hero('She lived nine more years.'); await say('Did she?', 47); await tell('He gets the tin down. He finds the card without looking for it. He doesn’t cross it out. He writes NINE YEARS on it, and puts it at the front.'); } } }] : []),
    { t: 'Do you want to talk today?', tag: 'heart', run: async () => { await say(['I’d like to say no and still have you ask me tomorrow.', 'She used to nick the left sock. I spent a month sorting them before I realised there’s no such thing as a left sock. I just missed her.', 'I got a letter asking me never to write again. It took all morning to stop myself writing back to say I wouldn’t.'][Math.min(2, num('greyTalk'))]!, 45); st().greyTalk = num('greyTalk') + 1; rel(-1, 'greyman', 6); } },
    { t: 'I still haven’t forgiven you', tag: 'side', run: async () => { await say('I know. You don’t have to decide it again every morning.'); await say('Would you like the room to yourself for a bit?'); } },
  ]; },
};
story.mark ??= undefined;

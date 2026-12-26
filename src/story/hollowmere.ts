// Act I. Seed Three: a frozen village built around a clinic.
import { Rng } from '../engine/rng.ts';
import { G } from '../game/game.ts';
import { refreshCrew, story, wait } from '../game/places.ts';
import { since } from '../game/deeds.ts';
import { propHooks } from '../game/interact.ts';
import { STORY, join } from '../game/talk.ts';
import * as S from '../game/state.ts';
import { findSeed } from '../world/profile.ts';
import type { Actor } from '../game/actor.ts';
import type { GameMap } from '../world/map.ts';
import type { Person } from '../world/people.ts';
import { M, as, by, cash, cast, digit, doneQuest, door, evidence, extra, hero, hint, key, lives, log, look, near, num, pay, pick, place, prop, rel, room, scene, st, tell, walkTo, whereIs, type Say, type Spot } from './lib.ts';

export const HOLLOW = 3;
export function peopleHollow(m: GameMap): Person[] {
  const c = m.centre, s = st(), prey = m.groups.filter((g) => !g.tag).map((g) => g.enemy)[0] ?? 'frostcrab';
  const first = G.save.act < 1, hush = !!s.call && !s.quietDone, up = !hush && since(G.save, HOLLOW, 'boiler') >= 2;
  return [
    cast('ilse', 'Dr. Ilse Maren', 'ilse', 'healer', ['warm', 'loyal'], 2, door(m, 0), 0, { story: 'ilse', still: true, indoors: !s.quietDone || G.save.act < 6, title: 'Doctor', likes: ['tea', 'book', 'medgel'], ties: [{ to: 'pip', kind: 'family' }, { to: 'bram', kind: 'rival' }] }),
    cast('pip', 'Pip', 'pip', 'child', ['curious', 'timid'], 1, first ? near(m, m.spawn.x + 84, m.spawn.y - 62) : near(m, c.x + 60, c.y + 50), hush ? 0 : 2, { story: 'pip', still: first || hush, indoors: hush, likes: ['toy', 'bread', 'record'], pitch: 1.55, ties: [{ to: 'osk', kind: 'family' }, { to: 'ilse', kind: 'family' }], greet: ['Is that foreign snow?', 'Bet I can walk backwards!', 'Watch me! No, start over.'] }),
    cast('bram', 'Bram Holt', 'bram', 'fisher', ['bitter', 'loyal'], 3, door(m, 3, 50, 44), 3, { story: 'bram', likes: ['whisky', 'scarf', 'stew'], pitch: 0.82, ties: [{ to: 'edda', kind: 'family' }, { to: 'ilse', kind: 'rival' }], trades: true, greet: ['Ice is cracking. No boats.', 'Mind my fishing lines.'] }),
    cast('edda', 'Edda Holt', 'farmerw', 'farmer', ['warm', 'proud'], 2, door(m, 3, -60, 40), 3, { likes: ['tea', 'scarf'], ties: [{ to: 'bram', kind: 'family' }, { to: 'osk', kind: 'friend' }], quest: { kind: 'fetch', item: 'herb', n: 4 }, trades: true, tip: { kind: 'poi', poi: 'poi3', text: 'poi:shrine', need: 8, price: 14 } }),
    cast('runa', 'Runa Sel', 'hunter', 'hunter', ['proud', 'loyal'], 5, door(m, 4, 40, 50), 4, { story: 'runa', likes: ['whisky', 'scarf', 'lure'], pitch: 0.95, ties: [{ to: 'warrick', kind: 'friend' }], dispute: { id: 'bell', side: 'b', other: 'linnea' }, quest: { kind: 'hunt', enemy: prey, n: 3 }, tip: { kind: 'poi', poi: 'poi2', text: 'poi:grotto', need: 10, price: 20 }, greet: ['Your left heel drags.', 'Something crossed my tracks.'] }),
    cast('osk', 'Granny Osk', 'granny', 'elder', ['joker', 'warm'], 1, door(m, 2, -44, 40), 2, { likes: ['tea', 'whisky', 'scarf'], pitch: 1.1, ties: [{ to: 'pip', kind: 'family' }, { to: 'edda', kind: 'friend' }], quest: { kind: 'deliver', to: 'linnea' }, trades: true, tip: { kind: 'grey', text: 'grey:0', need: 14, price: 20 } }),
    cast('linnea', 'Sister Linnea', 'priest', 'priest', ['devout', 'warm'], 2, door(m, 1, 40, 44), 1, { likes: ['book', 'bread'], pitch: 1.08, ties: [{ to: 'osk', kind: 'friend' }, { to: 'runa', kind: 'rival' }], dispute: { id: 'bell', side: 'a', other: 'runa' }, trades: true, tip: { kind: 'grey', text: 'grey:3', need: 16, price: 26 } }),
    cast('warrick', 'Warrick', 'guard', 'guard', ['paranoid', 'loyal'], 4, near(m, c.x - 110, c.y + 60), 1, { likes: ['stew', 'record'], pitch: 0.9, ties: [{ to: 'runa', kind: 'friend' }], tip: { kind: 'seed', seed: findSeed(new Rng(311), { biome: 'crystal', minRich: 1.2, maxDanger: 4 }), text: 'A trader once paid us with pencil rubbings off a crystal. The marks on it glow so you can read them at night. He left its world number, too.', need: 18, price: 35 } }),
    // Two days in the warm and there is no keeping him in bed.
    ...(up ? [cast('tam', 'Tam', 'pip', 'child', ['joker', 'curious'], 1, door(m, 0, 40, 30), 0, { story: 'tam', hue: 205, likes: ['toy', 'bread', 'scarf'], pitch: 1.42, ties: [{ to: 'pip', kind: 'friend' }, { to: 'ilse', kind: 'family' }], greet: ['Only one coat! Look!', 'Knock on something!'] })] : []),
  ];
}
export function dressHollow(m: GameMap): void {
  const b = m.buildings[0], s = st();
  if (!b) return;
  const q = near(m, b.x + 126, b.y + 6);
  place(m, 'lm_boiler', q.x, q.y, { bw: 40, bh: 18, tag: 'boiler', label: 'Clinic boiler', light: s.boiler ? { r: 130, c: '#ff9a4a', dy: -30, flicker: true } : undefined });
}
let smoke = 0, brew = 0;
G.hooks.end.push(() => { smoke = brew = 0; });
export function tickHollow(dt: number): void {
  if (G.seed !== HOLLOW || G.kind !== 'world') { brew = 0; return; }
  const s = st(), b = G.map.byTag.get('boiler');
  if (s.boiler && b && (smoke -= dt) < 0) { smoke = 0.35; G.addFx({ sprite: 'fx_13', x: b.x + 4, y: b.y - 60, vx: 8, vy: -20, dur: 1.8, scale: 0.2, grow: 0.5 }); }
  // It starts when you have a moment. If you are already talking to somebody, or gone, it keeps.
  if (!s.boiler || s.argued || G.busy || G.inCombat()) brew = 0;
  else if ((brew += dt) > 0.8) { brew = 0; s.argued = 1; void argument(); }
}

export async function enterHollow(): Promise<void> {
  const s = st();
  if (G.save.act > 0) return;
  G.save.act = 1;
  await scene(async () => {
    await G.ui.picture('c_hollowmere', ['For a second the snow seems to fall upward. Then the doorway closes behind you, and it falls normally again, straight into your boots.', 'Below you is a village. Smoke rises from every chimney except one: the clinic’s, under its big red cross.']);
    await hero('Look at that, Biscuit! Snow all the way to the—', 'smile');
    await hero('…Sorry, girl. I keep forgetting you’re not here.', 'sad');
    const p = G.person('pip');
    if (p) { p.face(G.player.x, G.player.y); p.mem!.saw = 1; look(p); await wait(0.5); await by(p)('Do it again! I only saw the end!', 47); await tell('A boy has let go of his sledge in surprise. It’s making excellent time down the hill without him.'); }
  });
  hint('talk', `Press ${key('interact')} to talk. People remember you.`, 48);
}

// ---- Pip ------------------------------------------------------------------------------------------
STORY.pip = {
  safe: true,
  before: async (a) => {
    const s = st(), m = a.mem!, say = by(a);
    if (s.pip) return snow(a, say);
    // The village may have got on with things before anybody introduced you.
    const late = s.quietDone ? 'You’re the one who heard me counting! I’m Pip. I’d shake your hand, but I’m busy showing Granny what number I got to.' : s.call ? 'I’m Pip! I’m the one who called you on the radio. Doctor Ilse is in here. I’m still counting, so you could find us.' : s.boiler ? 'I saw you step out of the air. I was going to tell everyone, but then the clinic’s chimney stopped smoking. So I can keep your secret.' : '';
    s.pip = 1; m.met = true; m.asked = true;
    if (late) { m.silenced = true; await say(late); return 'end'; }
    await say('Can you do it again with just your head? I want to poke just my head through at Granny’s window.');
    await tell('He saw you come through the ring. He’s already tracing its shape in the air to show someone at a window.');
    await pick([
      { t: 'Share your bread so he’ll keep the secret', tag: 'gift', off: S.count(G.save, 'bread') ? undefined : 'No bread in your bag', run: async () => { S.take(G.save, 'bread', 1); m.silenced = true; S.addRel(m, 24); await say('I can keep bread and a secret in the same place. Watch.', 44); await say('See? I ate it and I haven’t told anyone. Can I have the crust end too?'); s.pipHow = 'bread'; } },
      { t: 'Buy his silence · 10 credits', tag: 'coin', off: cash(10), run: async () => { pay(10); m.silenced = true; S.addRel(m, 8); await say('Ten whole credits! For that, I didn’t see you even twice.'); s.pipHow = 'paid'; } },
      { t: 'Tell him the truth', tag: 'heart', run: async () => { await hero('I came here looking for a man. He killed my dog. I don’t know yet what I’ll do when I find him.', 'sad'); m.silenced = true; S.addRel(m, 18); await say('What was your dog’s name?'); await hero('Biscuit.'); await say('Then I’ll say you came by the road. You can tell me about Biscuit when you’ve worked out what to do.', 45); s.pipHow = 'truth'; } },
      { t: 'Frighten him into silence', tag: 'fear', run: async () => { m.silenced = true; m.fear = 80; S.addRel(m, -26); a.sprite = 'pip'; await as('Pip', 'pip_scared', 1.55, a)('I didn’t see anything! Look, I’m shutting my eyes. See?', 50); await tell('He covers his whole face with his mittens. One of them has a thumb coming loose.'); s.pipHow = 'fear'; } },
      { t: 'Walk past him', tag: 'bye', run: async () => { for (const p of G.people) if (p.id !== 'pip') rel(HOLLOW, p.id, -5); G.save.heat++; await say('GRANNY! THERE’S A DOOR IN THE AIR!', 47); s.pipHow = 'none'; } },
    ]);
    if (s.pipHow === 'none') { await tell('A curtain twitches in a nearby window. Then another, further down the hill.'); return 'end'; }
    if (s.pipHow === 'fear') await as('Pip', 'pip_scared', 1.55, a)('A grey man came out of a door like yours, with blood on his sleeve. Please can I go now?', 50);
    else await say('A man came through a door like that last autumn. He had a grey coat and blood down to his fingers. He kept asking if he’d scared our dog.', 45);
    await hero('Did he have one bright, glowing eye?');
    await say('Yes! Doctor Ilse stitched him up. Her clinic has a red cross on the roof. It’s so cold in there today you can see your breath.');
    log('Pip saw a man in a grey coat arrive last autumn, bleeding. Doctor Maren treated him at the clinic.');
    return 'end';
  },
  greet: (a) => (st().call && !st().quietDone ? 'Seventy-two thousand and eleven. Go and talk to Ilse. Seventy-two thousand and twelve. See? I didn’t lose my place.' : st().pipSorry ? 'This time I’ll keep both eyes open.' : a.mem!.fear > 50 ? 'My eyes were shut. Remember?' : G.save.act >= 4 ? 'Want to hear how far I can count? Have you got all day?' : undefined),
};

/** Once there is somebody to play with, he settles up with you. It depends what the two of you did the first time. */
async function snow(a: Actor, say: Say): Promise<'end' | 'menu' | void> {
  const s = st(), m = a.mem!;
  if (s.pipSnow || s.call && !s.quietDone || since(G.save, HOLLOW, 'boiler') < 5) return;
  if (s.pipHow === 'fear' && !s.pipSorry) {
    await as('Pip', 'pip_scared', 1.55, a)('I’m a snowman now. You can’t ask a snowman any questions.', 50);
    const i = await pick([{ t: 'Stand quite still and wait', tag: 'heart' }, { t: 'Leave him be', tag: 'bye' }]);
    if (i) return 'end';
    s.pipSnow = 1; m.fear = Math.min(m.fear, 30); S.addRel(m, 14); G.sfx('hit');
    await tell('You stand perfectly still. Something cold and badly made hits you behind the ear.');
    await say('That’s one! I’ve decided I get to hit you nine times, and then we’re friends again.', 44);
    return 'end';
  }
  s.pipSnow = 1;
  if (s.pipHow === 'bread') { await say('I saved you the crust from that bread. It’s only a little bit fluffy from my pocket.', 44); G.gain('bread', 1); S.addRel(m, 4); }
  else if (s.pipHow === 'paid') { await say('It costs ten credits to watch me build a snowman. You can use the same ten as before.'); await tell('He counts ten credits into your hand, then holds out his own hand for them. One of the coins has been licked.'); S.addRel(m, 4); }
  else if (s.pipHow === 'truth') { await say('We built your dog out of snow too. I didn’t know which way her ears went, though.'); await hero('One ear up, one ear down.', 'smile'); await say('I KNEW it! Tam! One up and one down!', 44); S.addRel(m, 10); }
  else if (s.pipHow === 'none') { await say('I’ve got a hoop. You climb through it and pretend you’re somewhere else. It’s my own door in the air.'); await hero('That’s pretty much how the big ones work, too.', 'smile'); S.addRel(m, 6); }
  else return;
  return 'menu';
}
STORY.tam = {
  safe: true,
  before: async (a) => {
    const s = st(), say = by(a);
    if (s.tam) return;
    s.tam = 1; a.mem!.met = true;
    await say('Are you the one who brought the hot stones? There’s a man who lives in our pipes, and he says thank you.');
    await say('He talks by knocking. I’ve been doing the answering for both of us.');
    await hero('What should I say back to him?');
    await say('Knock twice. Not too loud, he’s shy.');
    await tell('You knock twice on the clinic step. From somewhere far below, a pipe knocks twice in reply.');
    await say('See? He likes you!', 44); S.addRel(a.mem!, 12);
    return 'menu';
  },
  greet: () => (st().quietDone ? 'Now everybody says they’ve got a man in their pipes. Mine was the first.' : 'I’m down to just one coat. None at all if I run!'),
};

// ---- Ilse ------------------------------------------------------------------------------------------
STORY.ilse = {
  safe: true,
  before: async (a) => {
    const s = st(), say = by(a), tin = lives(HOLLOW, 'bram');
    if (!s.ilse) {
      s.ilse = 1; a.mem!.met = true;
      await say('Shut the door, please. You can introduce yourself once it’s closed.');
      await tell('There’s frost on the inside of the windows. In the far bed, a small boy is breathing through his mouth under four coats.');
      await hero('Did you stitch up a man in a grey coat last autumn?');
      await say('I did, and I’d love to talk about how that wound healed. But first I’d love to be able to feel my fingers.', 46);
      await say('That’s Tam. He has lung fever. I can keep him breathing if I can keep him warm, but the boiler outside has three empty sockets.');
      await say('Three ember crystals would fill them. A crab the size of a cart, called Rimeback, is sitting on a whole seam of them out on the north ice.');
      await say(tin ? 'Bram Holt has three in a tin at home. I made rather a mess of asking him for them. You might do better.' : 'Bram used to keep three crystals in a flour tin. His family may need them, though. I’d try the north ice first.');
      log(tin ? 'Doctor Maren needs three ember crystals for the clinic boiler. Ask Bram Holt, or raid Rimeback’s den on the north ice.' : 'Bring Doctor Maren three ember crystals. Rimeback guards a seam of them on the north ice.');
      hint('embers', 'Any three ember crystals will work', 48);
      return 'menu';
    }
    return;
  },
  greet: () => { const s = st(); return !s.boiler ? 'Hands out. Let’s see what you’ve brought me.' : s.quietDone ? ['Hear that? A full waiting room. I never thought I’d be so pleased about it.', 'I keep a spoon by the boiler now, to tap the pipes. Just in case.'][S.day(G.save) % 2] : 'Shut the door and take your coat off. I’ve been wanting to say both of those together for weeks.'; },
  topics: (a) => {
    const s = st(), say = by(a), n = S.count(G.save, 'ember'), out = [];
    if (!s.boiler) {
      out.push({ t: `Give her three ember crystals · carrying ${n}`, tag: 'quest', off: n >= 3 ? undefined : 'Bring three in your bag', run: async () => { S.take(G.save, 'ember', 3); await boiler(a.person!.id); return 'end' as const; } });
      out.push({ t: 'Mark the north ice for me', tag: 'ask', run: async () => { const q = G.outside?.map.pois.find((p) => p.kind === 'den'); await say('Head out past the last lamp. Watch his claws. He’s slow to turn around, so let him waste his time turning before you get close.'); if (q && G.d && !G.d.found.includes(q.tag)) { G.d.found.push(q.tag); G.toast('Marked on your map', 43); } } });
      out.push({ t: 'Will you treat me?', tag: 'heart', run: async () => { G.player.hp = G.player.maxHp; G.sfx('heal'); await say('There, all patched up. Next time, wash the grit out of a wound first.'); if (!s.ilseGel) { s.ilseGel = 1; G.award('medgel', 2); await say('And here are two tubes of medgel. One for you, and one for the good sense I hope you’ll develop.'); } } });
    } else {
      out.push({ t: 'What else do you remember about him?', tag: 'ask', run: async () => { await say('A dog bite on his right forearm, shallow on one side. That’s what you get from picking up an animal that’s in pain.'); await say('He had the same little burn scar as you, too, inside the thumb. Where you’d feed solder onto a wire.', 45); } });
      out.push({ t: 'Could I get patched up?', tag: 'heart', run: async () => { G.player.hp = G.player.maxHp; G.save.energy = S.maxEnergy(G.save); G.sfx('heal'); await say('Roll up your sleeve. You know we take visitors here as well? Even perfectly healthy ones.'); } });
    }
    return out;
  },
};
async function boiler(who: string): Promise<void> {
  const s = st(), a = G.person(who)!, say = by(a), smile = as('Dr. Ilse Maren', 'ilse_smile', 1, a);
  s.boiler = 1;
  await say('Hold this end. Higher. Now let go before it takes your thumb off!');
  await G.ui.fade(true); G.sfx('burn'); await wait(0.7); G.sfx('boom'); await wait(0.6); G.sfx('heal');
  const b = (G.outside?.map ?? G.map).byTag.get('boiler'); if (b) b.light = { r: 130, c: '#ff9a4a', dy: -30, flicker: true };
  await G.ui.fade(false);
  await tell('Two knocks sound in the pipe. From the far bed comes a small knock on the rail, and Tam pushes one of his coats off.');
  await smile('That’s his game. He thinks there’s a little man living in the pipes.', 44);
  await smile('Right. You kept your end of the bargain, so here’s mine.');
  await say('Your man came in after dark with a dog bite. I had to cut his sleeve off. He asked if I had a dog. When I said no, he asked me again.');
  await say('Twenty-two stitches, and he cried through every one. Afterwards he paid me extra to leave his name out of my records.', 45);
  await say('In his fever he kept repeating five digits, like a child reciting a home address. I wrote down the first before he caught me.');
  digit(0);
  await say('I kept a drop of his blood. It dries in little spokes, like a wheel. Now look where you nicked your thumb on the boiler. See it?', 47);
  G.award('vial', 1); evidence('bite');
  await hero('Have you ever seen blood do that in anyone else?');
  await say('Only in the two of you. He dropped this keycard. It opens a route to a place called the Citadel. Ask for a lens-reader there.');
  G.award('card', 1);
  s.citadel = 1; G.save.act = 2;
  log('His blood and mine dry in the same wheel pattern. I have a sample and his keycard. I need a lens-reader at the Citadel to compare them.');
  G.fame(12); rel(HOLLOW, 'ilse', 32); for (const p of ['pip', 'osk', 'edda', 'linnea', 'warrick', 'runa']) rel(HOLLOW, p, 7);
  G.award('medgel', 2); G.gain('credits', 40);
  await say('If you find out why he cried, come back and tell me. I’d like to know if I could have done more for him.');
  G.toast('Citadel channel unlocked', 62);
}

/** The first disagreement. It decides who stands beside you when Hollowmere goes dark. */
async function argument(): Promise<void> {
  const s = st(), how = String(s.bramEmber ?? 'no'), b = G.person('bram');
  if (!b || b.dead || b.mem!.dead) return;
  await scene(async () => {
    const D = room('clinic')!, il = extra('ilse', D.x + 12, D.y + 4);
    b.x = D.x + 74; b.y = D.y + 34; b.mode = 'script'; b.hidden = false; b.face(il.x, il.y);
    await walkTo(il, D.x + 28, D.y + 30, 60); il.face(b.x, b.y); b.face(il.x, il.y);
    G.player.face(b.x, b.y);
    const I = as('Dr. Ilse Maren', 'ilse', 1, il), B = by(b);
    await B(how === 'theft' ? 'My tin’s empty, and your chimney’s smoking. I reckon I know where my three crystals went.' : how === 'no' ? 'You been sending strangers round to count what’s in my cupboard?' : 'There go my three crystals. Straight up your chimney.', 46);
    await I('A boy was turning blue under four coats. You knew that, Bram.');
    await B('Aye. And when my girl was turning blue, all I had left was one chair leg. How long would that have burned in your boiler?');
    await I('Then we keep one shared store of fuel. I’ll hold the key, and anyone who’s cold can come to me.');
    await B('And if you’re the one that’s ill? Do we all queue up outside your bedroom?');
    await tell('They both turn to look at you. Up in the gutter, the first drop of meltwater falls.');
    const crab = !!s.rime;
    await pick([
      { t: 'Side with Ilse: share one fuel store', tag: 'side', run: async () => { s.fuel = 'store'; M(HOLLOW, 'ilse').sided = 'with'; M(HOLLOW, 'bram').sided = 'against'; rel(HOLLOW, 'ilse', 18); rel(HOLLOW, 'bram', -22); M(HOLLOW, 'bram').grudge = true; rel(HOLLOW, 'linnea', 6); rel(HOLLOW, 'edda', -6); await I('I’ll write down everything that goes in and out. You can read the book whenever you like.'); await B('I’d sooner hold the key.', 46); } },
      { t: 'Side with Bram: every house keeps its own', tag: 'side', run: async () => { s.fuel = 'own'; M(HOLLOW, 'bram').sided = 'with'; M(HOLLOW, 'ilse').sided = 'against'; rel(HOLLOW, 'bram', 26); rel(HOLLOW, 'ilse', -14); rel(HOLLOW, 'edda', 10); await B('Didn’t expect you to say that. Much obliged.', 47); await I('Very well. I’ll go and tell Tam what a lucky boy he’s been.'); } },
      { t: crab ? 'The ice is safe now. You can go together.' : 'Find a fresh supply for everyone', tag: 'heart', off: crab ? undefined : 'Clear the north ice first', run: async () => { s.fuel = 'ice'; for (const w of ['ilse', 'bram']) { M(HOLLOW, w).sided = 'both'; rel(HOLLOW, w, 24); M(HOLLOW, w).grudge = false; } await B('You killed that brute? Then we can get two boats out there. Three at a pinch.', 47); await I('You’ll want someone aboard who can stitch up a hand in a moving boat.'); await B('Doctor, last time you stitched me, we had to stop the boat moving.', 50); await tell('He’s already scratching a map in the snow to show her the way.'); G.fame(4); } },
    ]);
    G.save.helped++; G.sfx('quest');
    log(`The village voted on winter fuel. I backed ${{ store: 'one shared store at the clinic', own: 'each house keeping its own', ice: 'a joint trip to the north ice' }[String(s.fuel)]}.`);
    await walkTo(il, D.x, D.y, 70); il.gone = true; b.mode = 'idle';
    await hero('I’ll be gone by the time winter comes back. They’ll still be here, living with what I picked.');
  });
  G.persist();
  hint('recall', `Press ${key('recall')} outside to go home or dial another world`, 62);
}

// ---- Bram's tin --------------------------------------------------------------------------------------
STORY.bram = {
  greet: (a) => (a.mem!.grudge ? undefined : st().fuel === 'own' ? 'Get in out of the cold. Bring your wet things with you.' : undefined),
  topics: (a) => {
    const s = st(), m = a.mem!, say = by(a), out = [];
    const give = async (how: string) => { s.bramEmber = how; G.award('ember', 3); };
    if (!s.boiler && !s.bramEmber && s.ilse) out.push({ t: 'Will you spare the crystals for Tam?', tag: 'side', run: async () => {
      await say('So she’s had you come counting my crystals.', 46);
      await say('The winter my girl was born, we burned the chairs, then the door. You can’t warm a house with no door. That tin is how I sleep at night.');
      await pick([
        { t: 'Buy all three · 60 credits', tag: 'coin', off: cash(60), run: async () => { pay(60); S.addRel(m, 4); await say('Sixty’ll buy us a load of wood, if the boats come in. There. Go on, while I still think they will.'); await give('paid'); } },
        { t: 'What would you have wanted a stranger to do for your girl?', tag: 'heart', off: m.rel >= 10 || doneQuest(`${HOLLOW}:edda`) ? undefined : 'Get to know Bram or help Edda', run: async () => { await say('Come in out of the cold with a tin of crystals under his arm.', 45); await say('My wife asked me that, too. I didn’t like my answer then either. Here, take them.'); S.addRel(m, 10); await give('gift'); } },
        { t: 'Rimeback’s dead. The boats can go out.', tag: 'quest', off: s.rime ? undefined : 'Rimeback still holds the ice', run: async () => { await say('You’ve seen it dead? With your own eyes?', 47); await say(lives(HOLLOW, 'edda') ? 'Edda! Get my boots! Take all three, friend. I can fetch more now.' : 'Where did I put my boots? Take all three, friend. I can fetch more now.', 44); S.addRel(m, 24); await give('crab'); } },
        { t: `Threaten Bram · danger ${a.person!.danger}`, tag: 'fear', run: async () => { if (S.canFrighten(G.save, a.person!.danger)) { m.fear = 80; S.addRel(m, -34); m.grudge = true; await say('Take them. And don’t you come up to my house. My girl’s there.', 50); await give('fear'); } else { S.addRel(m, -10); await say('I pull fishhooks out of my own hands with my teeth. You’ll have to try harder than that.', 46); } } },
        { t: 'I’ll look elsewhere', tag: 'bye' },
      ]);
    } });
    return out;
  },
};
propHooks.push(async (p) => {
  const s = st();
  if (G.seed !== HOLLOW || !p.tag) return false;
  if (p.tag === 'boiler') { await tell(s.boiler ? 'The boiler gives a steady little tick. You can feel its warmth through the soles of your boots.' : 'A big iron boiler with three empty sockets in its belly. It’s so cold your skin would stick to it.'); return true; }
  if (p.tag.startsWith('search:') && G.inside?.building.i === 3 && s.ilse && !s.boiler && !s.bramEmber) {
    await tell('A flour tin hidden inside a bigger flour tin. In it are three ember crystals, wrapped in a child’s scarf.');
    await pick([
      { t: 'Steal the crystals', tag: 'fear', run: async () => { s.bramEmber = 'theft'; G.award('ember', 3); const m = M(HOLLOW, 'bram'); S.addRel(m, -20); m.grudge = true; await tell('The empty scarf still holds the shape of all three crystals for a moment.'); } },
      { t: 'Put the tin back', tag: 'heart', run: async () => { await tell('You tuck the scarf’s fringe back in so the lid will close properly.'); } },
    ]);
    return true;
  }
  return false;
});

// ---- Runa: the first person who might come with you ------------------------------------------------------
STORY.runa = {
  greet: (a) => (a.tag === 'crew' || a.ally ? (Math.random() < 0.5 ? 'Smell that? Hot metal. Your garage leaves a long scent trail.' : 'Oil that hinge. It tells the whole forest you’re coming.') : undefined),
  topics: (a) => {
    const m = a.mem!, s = st(), say = by(a);
    if (a.ally || a.tag === 'crew') return [{ t: 'What do the tracks tell you?', tag: 'talk', run: async () => { await say(G.save.act >= 5 ? 'You can hear a friend from a long way off, if you know how they walk.' : s.quietDone ? 'I can find my way across that square in the dark just by the sound of my boots. For a while, I couldn’t even hear that.' : s.blood ? 'If we stop, listen behind us. I want to hear what stops when we do.' : 'Your man keeps doubling back. A hunter follows somebody else’s trail. He’s following his own.'); } }];
    if (G.kind !== 'world' || !s.boiler) return [];
    return [{ t: 'Come with me', tag: 'join', off: m.rel >= 30 || s.rime && m.rel >= 12 ? undefined : `Trust ${Math.max(0, Math.round(m.rel))}/${s.rime ? 12 : 30}`, run: async () => { await say('Through that ring? Do you know what fresh snow looks like before anything has put a foot in it? I’d like to see that somewhere new.'); await say('My father walked the same nine miles all his life. I’ll take the tenth. Give me a minute to fetch my knife.', 44); join(a); refreshCrew(); return 'end' as const; } }];
  },
};

G.hooks.kill.push((a) => {
  if (G.seed !== HOLLOW || a.def?.id !== 'rimeback') return;
  const s = st(); s.rime = 1;
  log('Rimeback is dead. There’s ember under the north ice, and the boats can reach it again.');
  for (const p of ['bram', 'edda', 'runa', 'warrick']) rel(HOLLOW, p, 8);
  G.toast('North ice clear', 53);
});

export function goalHollow(): { text: string; at?: () => Spot } {
  const s = st();
  const n = S.count(G.save, 'ember'), bram = lives(HOLLOW, 'bram');
  if (!s.pip && !s.ilse) return { text: 'Speak to the boy by the landing spot', at: () => whereIs('pip') };
  if (!s.ilse) return { text: 'Find Doctor Maren in the clinic', at: () => whereIs('ilse') };
  if (n >= 3) return { text: 'Bring three ember crystals to Doctor Maren', at: () => whereIs('ilse') };
  return { text: `Ember crystals ${n}/3 · ${bram ? 'Bram Holt or the north ice' : 'north ice or your own supply'}`, at: () => { const q = G.kind === 'world' ? G.map.pois.find((p) => p.kind === 'den') : undefined; return G.kind === 'interior' ? prop('exit') : !bram || s.bramEmber || G.d?.found.includes(q?.tag ?? '') ? q : whereIs('bram'); } };
}
void story;

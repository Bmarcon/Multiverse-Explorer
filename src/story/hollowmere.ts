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
    cast('pip', 'Pip', 'pip', 'child', ['curious', 'timid'], 1, first ? near(m, m.spawn.x + 84, m.spawn.y - 62) : near(m, c.x + 60, c.y + 50), hush ? 0 : 2, { story: 'pip', still: first || hush, indoors: hush, likes: ['toy', 'bread', 'record'], pitch: 1.55, ties: [{ to: 'osk', kind: 'family' }, { to: 'ilse', kind: 'family' }], greet: ['Got any foreign snow?', 'Bet I can get there backwards.', 'Watch! No, from the beginning.'] }),
    cast('bram', 'Bram Holt', 'bram', 'fisher', ['bitter', 'loyal'], 3, door(m, 3, 50, 44), 3, { story: 'bram', likes: ['whisky', 'scarf', 'stew'], pitch: 0.82, ties: [{ to: 'edda', kind: 'family' }, { to: 'ilse', kind: 'rival' }], trades: true, greet: ['Hear the ice? Boat stays in.', 'Step over the lines.'] }),
    cast('edda', 'Edda Holt', 'farmerw', 'farmer', ['warm', 'proud'], 2, door(m, 3, -60, 40), 3, { likes: ['tea', 'scarf'], ties: [{ to: 'bram', kind: 'family' }, { to: 'osk', kind: 'friend' }], quest: { kind: 'fetch', item: 'herb', n: 4 }, trades: true, tip: { kind: 'poi', poi: 'poi3', text: 'poi:shrine', need: 8, price: 14 } }),
    cast('runa', 'Runa Sel', 'hunter', 'hunter', ['proud', 'loyal'], 5, door(m, 4, 40, 50), 4, { story: 'runa', likes: ['whisky', 'scarf', 'lure'], pitch: 0.95, ties: [{ to: 'warrick', kind: 'friend' }], dispute: { id: 'bell', side: 'b', other: 'linnea' }, quest: { kind: 'hunt', enemy: prey, n: 3 }, tip: { kind: 'poi', poi: 'poi2', text: 'poi:grotto', need: 10, price: 20 }, greet: ['Left heel drags.', 'Something crossed my tracks.'] }),
    cast('osk', 'Granny Osk', 'granny', 'elder', ['joker', 'warm'], 1, door(m, 2, -44, 40), 2, { likes: ['tea', 'whisky', 'scarf'], pitch: 1.1, ties: [{ to: 'pip', kind: 'family' }, { to: 'edda', kind: 'friend' }], quest: { kind: 'deliver', to: 'linnea' }, trades: true, tip: { kind: 'grey', text: 'grey:0', need: 14, price: 20 } }),
    cast('linnea', 'Sister Linnea', 'priest', 'priest', ['devout', 'warm'], 2, door(m, 1, 40, 44), 1, { likes: ['book', 'bread'], pitch: 1.08, ties: [{ to: 'osk', kind: 'friend' }, { to: 'runa', kind: 'rival' }], dispute: { id: 'bell', side: 'a', other: 'runa' }, trades: true, tip: { kind: 'grey', text: 'grey:3', need: 16, price: 26 } }),
    cast('warrick', 'Warrick', 'guard', 'guard', ['paranoid', 'loyal'], 4, near(m, c.x - 110, c.y + 60), 1, { likes: ['stew', 'record'], pitch: 0.9, ties: [{ to: 'runa', kind: 'friend' }], tip: { kind: 'seed', seed: findSeed(new Rng(311), { biome: 'crystal', minRich: 1.2, maxDanger: 4 }), text: 'A trader paid us in pencil rubbings. Ever seen a crystal leave a mark you can read in the dark? He sent the number too.', need: 18, price: 35 } }),
    // Two days in the warm and there is no keeping him in bed.
    ...(up ? [cast('tam', 'Tam', 'pip', 'child', ['joker', 'curious'], 1, door(m, 0, 40, 30), 0, { story: 'tam', hue: 205, likes: ['toy', 'bread', 'scarf'], pitch: 1.42, ties: [{ to: 'pip', kind: 'friend' }, { to: 'ilse', kind: 'family' }], greet: ['One coat! Look! One!', 'Knock on something. Go on.'] })] : []),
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
    await G.ui.picture('c_hollowmere', ['For a second the snow goes up. Then the door closes behind you and it falls quite normally into your boots.', 'A village below. Smoke from every chimney except the one above the red cross.']);
    await hero('Look at that, Biscuit. Snow all the way to the—', 'smile');
    await hero('Sorry. Habit.', 'sad');
    const p = G.person('pip');
    if (p) { p.face(G.player.x, G.player.y); p.mem!.saw = 1; look(p); await wait(0.5); await by(p)('Do it again. I only saw the end.', 47); await tell('A boy has let go of his sledge. It’s making excellent time down the hill.'); }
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
    const late = s.quietDone ? 'You’re the one who heard me counting. I’m Pip. I’d shake hands but I’m showing Granny how far I got.' : s.call ? 'I’m Pip! I called you. Doctor Ilse is in here. I’m still counting.' : s.boiler ? 'I saw you come through the air. I thought I’d tell everyone. Then I saw the smoke coming out of the clinic. I can keep a secret too.' : '';
    s.pip = 1; m.met = true; m.asked = true;
    if (late) { m.silenced = true; await say(late); return 'end'; }
    await say('Can you do just your head? I want to do just my head at Granny’s window.');
    await tell('He’s seen the ring open. He’s drawing its shape in the air for somebody at a window.');
    await pick([
      { t: 'Share your bread for a secret', tag: 'gift', off: S.count(G.save, 'bread') ? undefined : 'No bread in your bag', run: async () => { S.take(G.save, 'bread', 1); m.silenced = true; S.addRel(m, 24); await say('I can keep bread and a secret in the same place. Watch.', 44); await say('There. Haven’t told. Can I have the heel?'); s.pipHow = 'bread'; } },
      { t: 'Buy his silence · 10 credits', tag: 'coin', off: cash(10), run: async () => { pay(10); m.silenced = true; S.addRel(m, 8); await say('Ten! For that I didn’t see you twice.'); s.pipHow = 'paid'; } },
      { t: 'Tell him the truth', tag: 'heart', run: async () => { await hero('I came looking for a man. He killed my dog. I don’t know what to do about it yet.', 'sad'); m.silenced = true; S.addRel(m, 18); await say('What did you call her?'); await hero('Biscuit.'); await say('I’ll say you came by the road. You can tell me about Biscuit when you know what to do.', 45); s.pipHow = 'truth'; } },
      { t: 'Frighten him into silence', tag: 'fear', run: async () => { m.silenced = true; m.fear = 80; S.addRel(m, -26); a.sprite = 'pip'; await as('Pip', 'pip_scared', 1.55, a)('I didn’t see! Look, I can shut my eyes. See?', 50); await tell('He puts both mittens over his face. One has a thumb coming loose.'); s.pipHow = 'fear'; } },
      { t: 'Walk past him', tag: 'bye', run: async () => { for (const p of G.people) if (p.id !== 'pip') rel(HOLLOW, p.id, -5); G.save.heat++; await say('GRANNY! THE AIR’S GOT A DOOR!', 47); s.pipHow = 'none'; } },
    ]);
    if (s.pipHow === 'none') { await tell('A curtain lifts. Then another, further down the hill.'); return 'end'; }
    if (s.pipHow === 'fear') await as('Pip', 'pip_scared', 1.55, a)('Grey man. Same door. Blood on his sleeve. Please can I go?', 50);
    else await say('There was another one last autumn. Grey coat. Blood right down to his fingers. He kept asking if he’d frightened the dog.', 45);
    await hero('One bright eye?');
    await say('Yes. Dr. Ilse sewed him up. Red cross on the roof. You can see your breath in there today, even with your mouth shut.');
    log('Pip saw a bleeding man in grey come through last autumn. Dr. Maren treated him at the clinic.');
    return 'end';
  },
  greet: (a) => (st().call && !st().quietDone ? 'Seventy-two thousand and eleven. Talk to Ilse. Twelve. Didn’t lose my place.' : st().pipSorry ? 'I’ll keep both eyes open this time.' : a.mem!.fear > 50 ? 'My eyes were shut. Remember?' : G.save.act >= 4 ? 'Want to know how far I can count? Have you got all day?' : undefined),
};

/** Once there is somebody to play with, he settles up with you. It depends what the two of you did the first time. */
async function snow(a: Actor, say: Say): Promise<'end' | 'menu' | void> {
  const s = st(), m = a.mem!;
  if (s.pipSnow || s.call && !s.quietDone || since(G.save, HOLLOW, 'boiler') < 5) return;
  if (s.pipHow === 'fear' && !s.pipSorry) {
    await as('Pip', 'pip_scared', 1.55, a)('I’m a snowman. You can’t ask a snowman things.', 50);
    const i = await pick([{ t: 'Stand quite still and wait', tag: 'heart' }, { t: 'Leave him be', tag: 'bye' }]);
    if (i) return 'end';
    s.pipSnow = 1; m.fear = Math.min(m.fear, 30); S.addRel(m, 14); G.sfx('hit');
    await tell('You stand there. Something cold and badly made hits you behind the ear.');
    await say('That’s one. I’ve decided I get nine.', 44);
    return 'end';
  }
  s.pipSnow = 1;
  if (s.pipHow === 'bread') { await say('I saved you the heel. It’s got a bit of pocket on it.', 44); G.gain('bread', 1); S.addRel(m, 4); }
  else if (s.pipHow === 'paid') { await say('It’s ten to watch. You can use the same ten.'); await tell('He counts ten credits into your hand, then holds his own hand out. One of them has been licked.'); S.addRel(m, 4); }
  else if (s.pipHow === 'truth') { await say('We did her as well. I didn’t know which way up her ears went.'); await hero('One up. One down.', 'smile'); await say('I KNEW it. Tam! One up, one down!', 44); S.addRel(m, 10); }
  else if (s.pipHow === 'none') { await say('It’s a door in the air. You go through it and you’re somewhere else. It’s mostly just the other side of the hoop.'); await hero('That’s how the big ones work, too.', 'smile'); S.addRel(m, 6); }
  else return;
  return 'menu';
}
STORY.tam = {
  safe: true,
  before: async (a) => {
    const s = st(), say = by(a);
    if (s.tam) return;
    s.tam = 1; a.mem!.met = true;
    await say('Are you the one who brought the hot stones? There’s a fellow in our wall who says thank you.');
    await say('He says it in knocks. I’ve been doing the talking for both of us.');
    await hero('What do I say back?');
    await say('Two. Not too loud. He’s shy.');
    await tell('You knock twice on the clinic step. A long way down, a pipe knocks twice.');
    await say('See? He likes you.', 44); S.addRel(a.mem!, 12);
    return 'menu';
  },
  greet: () => (st().quietDone ? 'Everybody’s got a fellow in the wall now. Mine was first.' : 'I’m down to one coat. None if I run.'),
};

// ---- Ilse ------------------------------------------------------------------------------------------
STORY.ilse = {
  safe: true,
  before: async (a) => {
    const s = st(), say = by(a), tin = lives(HOLLOW, 'bram');
    if (!s.ilse) {
      s.ilse = 1; a.mem!.met = true;
      await say('Door. Please. You can introduce yourself with it shut.');
      await tell('Frost on the inside of the glass. A small boy in the far bed breathes through his mouth under four coats.');
      await hero('Did you stitch up a man in a grey coat last autumn?');
      await say('I did. I’d like to know how that wound healed. I’d also like to feel my fingers.', 46);
      await say('That’s Tam. Lung fever. I can keep him breathing if I can keep him warm. There are three empty sockets in the boiler outside.');
      await say('Three ember crystals will do it. Rimeback’s sitting on a seam out on the north ice. Crab the size of a cart.');
      await say(tin ? 'Bram Holt has three in a tin at home. I’ve made rather a mess of asking him. You might do better.' : 'Bram kept three in a flour tin. If they’re still there his family might need them. I’d try the ice first.');
      log(tin ? 'Dr. Maren needs three ember crystals for the clinic. Try Bram Holt or Rimeback’s den on the north ice.' : 'Bring Ilse three ember crystals. Rimeback guards a seam on the north ice.');
      hint('embers', 'Any three ember crystals will work', 48);
      return 'menu';
    }
    return;
  },
  greet: () => { const s = st(); return !s.boiler ? 'Hands out. Let’s see what you’ve brought me.' : s.quietDone ? ['Hear that? A full waiting room. Never thought I’d be pleased.', 'I keep a spoon by the boiler now. Just in case.'][S.day(G.save) % 2] : 'Shut the door. Take your coat off. I’ve wanted to say those two things together for weeks.'; },
  topics: (a) => {
    const s = st(), say = by(a), n = S.count(G.save, 'ember'), out = [];
    if (!s.boiler) {
      out.push({ t: `Give her three ember crystals · carrying ${n}`, tag: 'quest', off: n >= 3 ? undefined : 'Bring three in your bag', run: async () => { S.take(G.save, 'ember', 3); await boiler(a.person!.id); return 'end' as const; } });
      out.push({ t: 'Mark the north ice for me', tag: 'ask', run: async () => { const q = G.outside?.map.pois.find((p) => p.kind === 'den'); await say('Past the last lamp. Watch the claws. Let him spend the effort of turning round before you get close.'); if (q && G.d && !G.d.found.includes(q.tag)) { G.d.found.push(q.tag); G.toast('Marked on your map', 43); } } });
      out.push({ t: 'Will you treat me?', tag: 'heart', run: async () => { G.player.hp = G.player.maxHp; G.sfx('heal'); await say('There. Next time, wash the grit out first.'); if (!s.ilseGel) { s.ilseGel = 1; G.award('medgel', 2); await say('Two tubes of medgel. One for you, one for the excellent judgement I hope you’ll develop.'); } } });
    } else {
      out.push({ t: 'What else do you remember about him?', tag: 'ask', run: async () => { await say('Right forearm. A dog bite, shallow on one side. I see it when people lift an animal that’s in pain.'); await say('Same little burn as yours, too. Inside the thumb where you feed the solder.', 45); } });
      out.push({ t: 'Could I get patched up?', tag: 'heart', run: async () => { G.player.hp = G.player.maxHp; G.save.energy = S.maxEnergy(G.save); G.sfx('heal'); await say('Roll up your sleeve. You do know we take visitors here? Perfectly healthy ones, even.'); } });
    }
    return out;
  },
};
async function boiler(who: string): Promise<void> {
  const s = st(), a = G.person(who)!, say = by(a), smile = as('Dr. Ilse Maren', 'ilse_smile', 1, a);
  s.boiler = 1;
  await say('Hold this end. Higher. Now let go before it takes your thumb off.');
  await G.ui.fade(true); G.sfx('burn'); await wait(0.7); G.sfx('boom'); await wait(0.6); G.sfx('heal');
  const b = (G.outside?.map ?? G.map).byTag.get('boiler'); if (b) b.light = { r: 130, c: '#ff9a4a', dy: -30, flicker: true };
  await G.ui.fade(false);
  await tell('Two knocks in the pipe. From the far bed, one small knock on the rail. Tam pushes a coat off.');
  await smile('That’s his trick. He thinks there’s a fellow in the wall.', 44);
  await smile('Right. My end of the bargain.');
  await say('Your man came in after dark. Dog bite. I had to cut the sleeve off. He asked if I had a dog. When I said no he asked me again.');
  await say('Twenty-two stitches. He cried through the lot. Afterwards he paid me extra to leave his name off the book.', 45);
  await say('Fever made him repeat five digits. Like a child reciting a home address. I got the first down before he caught me writing.');
  digit(0);
  await say('I kept a sample. His blood makes little spokes on the glass. Look where you nicked your thumb on the boiler. See the wheel?', 47);
  G.award('vial', 1); evidence('bite');
  await hero('Have you seen it in anyone else?');
  await say('Just you two. He dropped this keycard. It opens a channel to the Citadel. Ask for a lens-reader there.');
  G.award('card', 1);
  s.citadel = 1; G.save.act = 2;
  log('His blood and mine dry in the same pattern. I have a sample and his keycard. Find a lens-reader at the Citadel.');
  G.fame(12); rel(HOLLOW, 'ilse', 32); for (const p of ['pip', 'osk', 'edda', 'linnea', 'warrick', 'runa']) rel(HOLLOW, p, 7);
  G.award('medgel', 2); G.gain('credits', 40);
  await say('Come back if you find out why he cried. I’d like to know if I could have done anything for him.');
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
    await B(how === 'theft' ? 'My tin’s empty and your chimney’s smoking. Reckon I know where to look for my three.' : how === 'no' ? 'You been sending folk to count what’s in my cupboard?' : 'There go my three. Straight up the chimney.', 46);
    await I('A boy was going blue under four coats. You knew that, Bram.');
    await B('Aye. And when mine went blue, I had the leg of a chair left. How long would that burn in your boiler?');
    await I('Then we keep one store. I hold the key. Anyone gets cold, they come to me.');
    await B('Suppose it’s you who’s ill. Do we queue outside your bed?');
    await tell('Both of them turn to you. In the gutter, the first drop of meltwater falls.');
    const crab = !!s.rime;
    await pick([
      { t: 'Side with Ilse. Pool the fuel.', tag: 'side', run: async () => { s.fuel = 'store'; M(HOLLOW, 'ilse').sided = 'with'; M(HOLLOW, 'bram').sided = 'against'; rel(HOLLOW, 'ilse', 18); rel(HOLLOW, 'bram', -22); M(HOLLOW, 'bram').grudge = true; rel(HOLLOW, 'linnea', 6); rel(HOLLOW, 'edda', -6); await I('I’ll write down what goes in. You can see the book whenever you like.'); await B('I’d sooner see the key.', 46); } },
      { t: 'Side with Bram. Let each house keep its own.', tag: 'side', run: async () => { s.fuel = 'own'; M(HOLLOW, 'bram').sided = 'with'; M(HOLLOW, 'ilse').sided = 'against'; rel(HOLLOW, 'bram', 26); rel(HOLLOW, 'ilse', -14); rel(HOLLOW, 'edda', 10); await B('Didn’t expect you to say that. Much obliged.', 47); await I('Very well. I’ll go and tell Tam what a lucky boy he’s been.'); } },
      { t: crab ? 'The ice is clear. You can go together.' : 'Find a fresh supply', tag: 'heart', off: crab ? undefined : 'Clear the north ice first', run: async () => { s.fuel = 'ice'; for (const w of ['ilse', 'bram']) { M(HOLLOW, w).sided = 'both'; rel(HOLLOW, w, 24); M(HOLLOW, w).grudge = false; } await B('You killed that brute? We can get two boats in there. Three at a pinch.', 47); await I('You’ll want someone who can stitch a hand in a moving boat.'); await B('Last time, Doctor, we had to stop moving the boat.', 50); await tell('He’s already drawing her a route in the snow.'); G.fame(4); } },
    ]);
    G.save.helped++; G.sfx('quest');
    log(`The winter fuel vote. I backed ${{ store: 'one store at the clinic', own: 'household reserves', ice: 'a joint run to the north ice' }[String(s.fuel)]}.`);
    await walkTo(il, D.x, D.y, 70); il.gone = true; b.mode = 'idle';
    await hero('I’ll be somewhere else when winter comes. They’ll still be here.');
  });
  G.persist();
  hint('recall', `Press ${key('recall')} outside to go home or dial another seed`, 62);
}

// ---- Bram's tin --------------------------------------------------------------------------------------
STORY.bram = {
  greet: (a) => (a.mem!.grudge ? undefined : st().fuel === 'own' ? 'Get in out of it. Bring your wet things.' : undefined),
  topics: (a) => {
    const s = st(), m = a.mem!, say = by(a), out = [];
    const give = async (how: string) => { s.bramEmber = how; G.award('ember', 3); };
    if (!s.boiler && !s.bramEmber && s.ilse) out.push({ t: 'Will you spare the crystals for Tam?', tag: 'side', run: async () => {
      await say('So she’s counted ’em.', 46);
      await say('Winter my girl was born, we burned the chairs. Then the door. Try keeping a room warm once you’ve burned the door. That tin lets me sleep.');
      await pick([
        { t: 'Buy all three · 60 credits', tag: 'coin', off: cash(60), run: async () => { pay(60); S.addRel(m, 4); await say('Sixty’ll get us a load of wood if the boats come in. There. You’d better go while I still think they will.'); await give('paid'); } },
        { t: 'What would you have wanted a stranger to do?', tag: 'heart', off: m.rel >= 10 || doneQuest(`${HOLLOW}:edda`) ? undefined : 'Get to know Bram or help Edda', run: async () => { await say('Come in out of the cold with a tin under his arm.', 45); await say('Edda asked me that too. Didn’t like my answer then either. Here.'); S.addRel(m, 10); await give('gift'); } },
        { t: 'Rimeback’s dead. The boats can go out.', tag: 'quest', off: s.rime ? undefined : 'Rimeback still holds the ice', run: async () => { await say('You’ve seen it dead? With your own eyes?', 47); await say(lives(HOLLOW, 'edda') ? 'Edda! Get my boots! Take the lot, friend. I can fetch more.' : 'Where’d I put my boots? Take the lot, friend. I can fetch more.', 44); S.addRel(m, 24); await give('crab'); } },
        { t: `Threaten Bram · danger ${a.person!.danger}`, tag: 'fear', run: async () => { if (S.canFrighten(G.save, a.person!.danger)) { m.fear = 80; S.addRel(m, -34); m.grudge = true; await say('Take it. Don’t come up to the house. She’s there.', 50); await give('fear'); } else { S.addRel(m, -10); await say('I pull hooks out of my hands with my teeth. Try again.', 46); } } },
        { t: 'I’ll look elsewhere', tag: 'bye' },
      ]);
    } });
    return out;
  },
};
propHooks.push(async (p) => {
  const s = st();
  if (G.seed !== HOLLOW || !p.tag) return false;
  if (p.tag === 'boiler') { await tell(s.boiler ? 'A steady little tick. You can feel it in the soles of your boots.' : 'Three sockets in a cast-iron belly. Cold enough to stick to your skin.'); return true; }
  if (p.tag.startsWith('search:') && G.inside?.building.i === 3 && s.ilse && !s.boiler && !s.bramEmber) {
    await tell('A flour tin inside a flour tin. Three ember crystals in a child’s scarf.');
    await pick([
      { t: 'Steal the crystals', tag: 'fear', run: async () => { s.bramEmber = 'theft'; G.award('ember', 3); const m = M(HOLLOW, 'bram'); S.addRel(m, -20); m.grudge = true; await tell('The scarf keeps the shape of all three for a moment.'); } },
      { t: 'Put the tin back', tag: 'heart', run: async () => { await tell('You tuck the fringe in so the lid will close.'); } },
    ]);
    return true;
  }
  return false;
});

// ---- Runa: the first person who might come with you ------------------------------------------------------
STORY.runa = {
  greet: (a) => (a.tag === 'crew' || a.ally ? (Math.random() < 0.5 ? 'Smell that? Hot metal. Your place has a long trail.' : 'Fix that hinge. It tells the whole wood you’re coming.') : undefined),
  topics: (a) => {
    const m = a.mem!, s = st(), say = by(a);
    if (a.ally || a.tag === 'crew') return [{ t: 'What do the tracks tell you?', tag: 'talk', run: async () => { await say(G.save.act >= 5 ? 'You can hear a friend a long way off if you know how they walk.' : s.quietDone ? 'I know that square in the dark by the sound of my boots. For a while even that was gone.' : s.blood ? 'If we stop, listen behind us. I want to hear what stops when we do.' : 'Your man doubles back a lot. A hunter follows a trail. He’s checking his own.'); } }];
    if (G.kind !== 'world' || !s.boiler) return [];
    return [{ t: 'Come with me', tag: 'join', off: m.rel >= 30 || s.rime && m.rel >= 12 ? undefined : `Trust ${Math.max(0, Math.round(m.rel))}/${s.rime ? 12 : 30}`, run: async () => { await say('Through there? You know what a fresh fall of snow looks like before anything’s put a foot in it?'); await say('My father could walk the same nine miles for a lifetime. I’ll take the tenth. Give me a minute for my knife.', 44); join(a); refreshCrew(); return 'end' as const; } }];
  },
};

G.hooks.kill.push((a) => {
  if (G.seed !== HOLLOW || a.def?.id !== 'rimeback') return;
  const s = st(); s.rime = 1;
  log('Rimeback’s dead. There’s ember under the north ice and room for a boat again.');
  for (const p of ['bram', 'edda', 'runa', 'warrick']) rel(HOLLOW, p, 8);
  G.toast('North ice clear', 53);
});

export function goalHollow(): { text: string; at?: () => Spot } {
  const s = st();
  const n = S.count(G.save, 'ember'), bram = lives(HOLLOW, 'bram');
  if (!s.pip && !s.ilse) return { text: 'Speak to the boy by the landing', at: () => whereIs('pip') };
  if (!s.ilse) return { text: 'Find Dr. Maren in the clinic', at: () => whereIs('ilse') };
  if (n >= 3) return { text: 'Bring three ember crystals to Dr. Maren', at: () => whereIs('ilse') };
  return { text: `Ember crystals ${n}/3 · ${bram ? 'Bram Holt or the north ice' : 'north ice or your own supply'}`, at: () => { const q = G.kind === 'world' ? G.map.pois.find((p) => p.kind === 'den') : undefined; return G.kind === 'interior' ? prop('exit') : !bram || s.bramEmber || G.d?.found.includes(q?.tag ?? '') ? q : whereIs('bram'); } };
}
void story;

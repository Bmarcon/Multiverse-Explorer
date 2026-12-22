// Act I. Seed Three: a frozen village built around a clinic.
import { Rng } from '../engine/rng.ts';
import { G } from '../game/game.ts';
import { refreshCrew, story, wait } from '../game/places.ts';
import { propHooks } from '../game/interact.ts';
import { STORY, join } from '../game/talk.ts';
import * as S from '../game/state.ts';
import { findSeed } from '../world/profile.ts';
import type { GameMap } from '../world/map.ts';
import type { Person } from '../world/people.ts';
import { M, as, by, cash, cast, digit, doneQuest, door, evidence, extra, hero, hint, key, log, look, near, num, pay, pick, place, prop, rel, room, scene, st, tell, walkTo, whereIs, type Spot } from './lib.ts';

export const HOLLOW = 3;
export function peopleHollow(m: GameMap): Person[] {
  const c = m.centre, s = st(), prey = m.groups.filter((g) => !g.tag).map((g) => g.enemy)[0] ?? 'frostcrab';
  const first = G.save.act < 1, hush = !!s.call && !s.quietDone;
  return [
    cast('ilse', 'Dr. Ilse Maren', 'ilse', 'healer', ['warm', 'loyal'], 2, door(m, 0), 0, { story: 'ilse', still: true, indoors: !s.quietDone || G.save.act < 6, title: 'Doctor', likes: ['tea', 'book', 'medgel'], ties: [{ to: 'pip', kind: 'family' }, { to: 'bram', kind: 'rival' }] }),
    cast('pip', 'Pip', 'pip', 'child', ['curious', 'timid'], 1, first ? near(m, m.spawn.x + 84, m.spawn.y - 62) : near(m, c.x + 60, c.y + 50), hush ? 0 : 2, { story: 'pip', still: first || hush, indoors: hush, likes: ['toy', 'bread', 'record'], pitch: 1.55, ties: [{ to: 'osk', kind: 'family' }, { to: 'ilse', kind: 'family' }], greet: ['Did you bring anything from anywhere?', 'I can walk backwards all the way to the well.', 'Watch this. Did you watch?'] }),
    cast('bram', 'Bram Holt', 'bram', 'fisher', ['bitter', 'loyal'], 3, door(m, 3, 50, 44), 3, { story: 'bram', likes: ['whisky', 'scarf', 'stew'], pitch: 0.82, ties: [{ to: 'edda', kind: 'family' }, { to: 'ilse', kind: 'rival' }], trades: true, greet: ['Ice is singing. I do not like it.', 'Mind the nets.'] }),
    cast('edda', 'Edda Holt', 'farmerw', 'farmer', ['warm', 'proud'], 2, door(m, 3, -60, 40), 3, { likes: ['tea', 'scarf'], ties: [{ to: 'bram', kind: 'family' }, { to: 'osk', kind: 'friend' }], quest: { kind: 'fetch', item: 'herb', n: 4 }, trades: true, tip: { kind: 'poi', poi: 'poi3', text: 'poi:shrine', need: 8, price: 14 } }),
    cast('runa', 'Runa Sel', 'hunter', 'hunter', ['proud', 'loyal'], 5, door(m, 4, 40, 50), 4, { story: 'runa', likes: ['whisky', 'scarf', 'lure'], pitch: 0.95, ties: [{ to: 'warrick', kind: 'friend' }], dispute: { id: 'bell', side: 'b', other: 'linnea' }, quest: { kind: 'hunt', enemy: prey, n: 3 }, tip: { kind: 'poi', poi: 'poi2', text: 'poi:grotto', need: 10, price: 20 }, greet: ['You walk loudly.', 'Tracks on the ridge. Not ours.'] }),
    cast('osk', 'Granny Osk', 'granny', 'elder', ['joker', 'warm'], 1, door(m, 2, -44, 40), 2, { likes: ['tea', 'whisky', 'scarf'], pitch: 1.1, ties: [{ to: 'pip', kind: 'family' }, { to: 'edda', kind: 'friend' }], quest: { kind: 'deliver', to: 'linnea' }, trades: true, tip: { kind: 'grey', text: 'grey:0', need: 14, price: 20 } }),
    cast('linnea', 'Sister Linnea', 'priest', 'priest', ['devout', 'warm'], 2, door(m, 1, 40, 44), 1, { likes: ['book', 'bread'], pitch: 1.08, ties: [{ to: 'osk', kind: 'friend' }, { to: 'runa', kind: 'rival' }], dispute: { id: 'bell', side: 'a', other: 'runa' }, trades: true, tip: { kind: 'grey', text: 'grey:3', need: 16, price: 26 } }),
    cast('warrick', 'Warrick', 'guard', 'guard', ['paranoid', 'loyal'], 4, near(m, c.x - 110, c.y + 60), 1, { likes: ['stew', 'record'], pitch: 0.9, ties: [{ to: 'runa', kind: 'friend' }], tip: { kind: 'seed', seed: findSeed(new Rng(311), { biome: 'crystal', minRich: 1.2, maxDanger: 4 }), text: 'A trader came through once, by the other sort of road. He said there is a place where the ground glows, and he said the number twice.', need: 18, price: 35 } }),
  ];
}
export function dressHollow(m: GameMap): void {
  const b = m.buildings[0], s = st();
  if (!b) return;
  const q = near(m, b.x + 126, b.y + 6);
  place(m, 'lm_boiler', q.x, q.y, { bw: 40, bh: 18, tag: 'boiler', label: 'Clinic boiler', light: s.boiler ? { r: 130, c: '#ff9a4a', dy: -30, flicker: true } : undefined });
}
let smoke = 0;
export function tickHollow(dt: number): void {
  if (G.seed !== HOLLOW || G.kind !== 'world') return;
  const s = st(), b = G.map.byTag.get('boiler');
  if (s.boiler && b && (smoke -= dt) < 0) { smoke = 0.35; G.addFx({ sprite: 'fx_13', x: b.x + 4, y: b.y - 60, vx: 8, vy: -20, dur: 1.8, scale: 0.2, grow: 0.5 }); }
  if (s.boiler && !s.argued && !G.busy && !G.inCombat()) { s.argued = 1; void argument(); }
}

export async function enterHollow(): Promise<void> {
  const s = st();
  if (G.save.act > 0) return;
  G.save.act = 1;
  await scene(async () => {
    await G.ui.picture('c_hollowmere', ['Snow. Real snow, falling upward for a moment before it remembers how.', 'Below you there is a village with its lamps lit at noon. At the middle of it, a clinic. Nobody there has ever heard of you.']);
    await hero('It worked. It actually worked. Biscuit, look at... ', 'smile');
    await hero('Right.', 'sad');
    const p = G.person('pip');
    if (p) { p.face(G.player.x, G.player.y); p.mem!.saw = 1; look(p); await wait(0.5); await by(p)('You were not there. And then you were there.', 47); await tell('A boy with a hat much too big for him. He has dropped his sledge.'); }
  });
  hint('talk', `Talk to people with ${key('interact')}. They remember what you say.`, 48);
}

// ---- Pip ------------------------------------------------------------------------------------------
STORY.pip = {
  safe: true,
  before: async (a) => {
    const s = st(), m = a.mem!, say = by(a);
    if (s.pip) return;
    s.pip = 1; m.met = true; m.asked = true;
    await say('Are you a ghost? You do not look like a ghost. Ghosts have better boots.');
    await tell('He saw you arrive. In a village this size, everybody will know by supper, unless you do something about it.');
    await pick([
      { t: 'Give him your bread, and ask him to keep a secret', tag: 'gift', off: S.count(G.save, 'bread') ? undefined : 'You have none', run: async () => { S.take(G.save, 'bread', 1); m.silenced = true; S.addRel(m, 24); await say('Is it a big secret? I have never had a big one. I had one about a frog.', 44); await say('I will not tell. Not even Doctor Ilse. Not even if she does the eyebrows.'); s.pipHow = 'bread'; } },
      { t: 'Pay him 10 credits', tag: 'coin', off: cash(10), run: async () => { pay(10); m.silenced = true; S.addRel(m, 8); await say('What are these? They are very shiny. For this I did not see two ghosts.'); s.pipHow = 'paid'; } },
      { t: 'Tell him the truth', tag: 'heart', run: async () => { await hero('I am not a ghost. I am from somewhere else. I had a dog, and a man took her from me, and I think he came here.', 'sad'); m.silenced = true; S.addRel(m, 18); await say('What was she called?'); await hero('Biscuit.'); await say('That is a good name. I will not tell. I will say you came on the road.', 45); s.pipHow = 'truth'; } },
      { t: 'Frighten him', tag: 'fear', run: async () => { m.silenced = true; m.fear = 80; S.addRel(m, -26); a.sprite = 'pip'; await as('Pip', 'pip_scared', 1.55, a)('I did not see anything! I did not see anything! Please do not tell the ghosts!', 50); await tell('That was easy. It does not feel like winning.'); s.pipHow = 'fear'; } },
      { t: 'Say nothing and walk on', tag: 'bye', run: async () => { for (const p of G.people) if (p.id !== 'pip') rel(HOLLOW, p.id, -5); G.save.heat++; await say('I am going to tell EVERYBODY.', 47); s.pipHow = 'none'; } },
    ]);
    if (s.pipHow === 'none') { await tell('He is already running. By the time you reach the square, three curtains have moved.'); return 'end'; }
    await say('The other man came out of nothing too. The grey one. In the autumn. He had blood all down his arm, and he was crying, and he said sorry to our dog.', 45);
    await hero('A grey coat? One bright eye?');
    await say('Doctor Ilse sewed him up. She is in the clinic, the one with the red cross. She is cross as well today, because it is cold inside.');
    log('A boy in Hollowmere saw the man in grey last autumn, bitten and crying. Dr. Maren stitched him up.');
    return 'end';
  },
  greet: (a) => (st().call && !st().quietDone ? 'Seventy two thousand and eleven. I can talk to you and count. Seventy two thousand and twelve. Doctor Ilse is over there.' : a.mem!.fear > 50 ? 'I still did not see anything.' : G.save.act >= 4 ? 'I kept talking the whole time. I ran out of words, so I did the numbers.' : undefined),
};

// ---- Ilse ------------------------------------------------------------------------------------------
STORY.ilse = {
  safe: true,
  before: async (a) => {
    const s = st(), say = by(a);
    if (!s.ilse) {
      s.ilse = 1; a.mem!.met = true;
      await say('Shut the door. Shut it. I am losing half a degree every time somebody has a feeling.');
      await tell('You can see your breath in here. There is a child asleep in the far bed under four coats.');
      await hero('I am looking for a man. Grey coat. Somebody said you treated him.');
      await say('Somebody is eight years old and will be hearing from me.', 46);
      await say('I will tell you about him. I will tell you anything you like. But that boiler has six hours in it, and Tam over there has the lung fever, so just now I can only think about one thing.');
      await say('Ember crystal. Three of them. The seam under the grotto is worked out. There were always more on the north ice, but something has moved in on top of them the size of a cart.');
      await say('And Bram Holt has three in a tin. He thinks I do not know. I have been trying to find a way of asking him that is not shouting.');
      log('The clinic boiler is dying. Dr. Maren needs three ember crystals: either from under the thing on the north ice, or from Bram Holt\'s tin.');
      hint('embers', 'There is more than one way to get three crystals', 48);
      return 'menu';
    }
    return;
  },
  greet: () => { const s = st(); return !s.boiler ? 'Any luck? No, do not tell me. Hands first, then talk.' : G.save.act >= 4 && !s.ilseAfter ? undefined : 'It is warm in here. I keep noticing. Come and notice it with me.'; },
  topics: (a) => {
    const s = st(), say = by(a), n = S.count(G.save, 'ember'), out = [];
    if (!s.boiler) {
      out.push({ t: `Here are three ember crystals (you have ${n})`, tag: 'quest', off: n >= 3 ? undefined : 'You need three', run: async () => { S.take(G.save, 'ember', 3); await boiler(a.person!.id); return 'end' as const; } });
      out.push({ t: 'Where exactly is the north ice?', tag: 'ask', run: async () => { const q = G.outside?.map.pois.find((p) => p.kind === 'den'); await say('Out past the last lamp. You will see bones, and then you will see why there are bones. Hit it when it has just finished being clever. It is slow to turn round.'); if (q && G.d && !G.d.found.includes(q.tag)) { G.d.found.push(q.tag); G.toast('Marked on your map', 43); } } });
      out.push({ t: 'Can you patch me up?', tag: 'heart', run: async () => { G.player.hp = G.player.maxHp; G.sfx('heal'); await say('There. Try not to do that again before lunch.'); if (!s.ilseGel) { s.ilseGel = 1; G.award('medgel', 2); await say('And take these. I would rather hand them out than use them on you.'); } } });
    } else {
      out.push({ t: 'Tell me about him again', tag: 'ask', run: async () => { await say('Late forties, by the teeth. Not eating. A dog bite, right forearm, not a fighting bite. The kind you get when you pick up something that loves you and is frightened.'); await say('He had your hands. I did not say so at the time. I am saying so now.', 45); } });
      out.push({ t: 'Can you patch me up?', tag: 'heart', run: async () => { G.player.hp = G.player.maxHp; G.save.energy = S.maxEnergy(G.save); G.sfx('heal'); await say('Sit. Arm. Other arm. You are allowed to come here when you are not bleeding, you know.'); } });
    }
    return out;
  },
};
async function boiler(who: string): Promise<void> {
  const s = st(), a = G.person(who)!, say = by(a), smile = as('Dr. Ilse Maren', 'ilse_smile', 1, a);
  s.boiler = 1;
  await say('You found... all right. All right. Hold this. No, by the other end.');
  await G.ui.fade(true); G.sfx('burn'); await wait(0.7); G.sfx('boom'); await wait(0.6); G.sfx('heal');
  const b = (G.outside?.map ?? G.map).byTag.get('boiler'); if (b) b.light = { r: 130, c: '#ff9a4a', dy: -30, flicker: true };
  await G.ui.fade(false);
  await tell('The pipes knock twice, like somebody at a door. Then the whole room lets go of its shoulders. In the far bed, Tam pushes one of the coats off.');
  await smile('Listen to that. That is the best noise in the world. I would marry that noise.', 44);
  await smile('Sit down. I pay what I owe.');
  await say('He came in the autumn, at night. Bitten, badly. He would not say by what. He asked if I kept a dog. When I said no he put his face in his hands. I took it for relief.');
  await say('Twenty two stitches and he wept through every one, and it was not the stitches. He paid in a coin I have never seen before. He asked me not to say he had been.', 45);
  await say('He had a fever the first night. He counted. The same five numbers, over and over, the way you would say your own address if you were lost. I only caught the first. I wrote it on the chart.');
  digit(0);
  await say('And I kept this. It is not ethical. I just had a feeling about his blood. It clots like nobody\'s I have ever met. Until about ten minutes ago, when you cut your thumb on my boiler.', 47);
  G.award('vial', 1); evidence('bite');
  await hero('What does that mean?');
  await say('I am a village doctor. It means find somebody with a better microscope. He dropped a card. It has an address on it, but not for anywhere with a road.');
  G.award('card', 1);
  s.citadel = 1; G.save.act = 2;
  log('Dr. Maren gave me a vial of his blood and a keycard. The card opens a channel to a place called the Citadel. The blood needs somebody with a better microscope.');
  G.fame(12); rel(HOLLOW, 'ilse', 32); for (const p of ['pip', 'osk', 'edda', 'linnea', 'warrick', 'runa']) rel(HOLLOW, p, 7);
  G.award('medgel', 2); G.gain('credits', 40);
  await say('Go and find him. And then come back here and tell me why a man cries like that. I would like to know, professionally.');
  G.toast('The Citadel is on your dial', 62);
}

/** The first disagreement. It decides who stands beside you when Hollowmere goes dark. */
async function argument(): Promise<void> {
  const s = st(), how = String(s.bramEmber ?? 'no'), b = G.person('bram');
  await wait(0.8);
  if (!b || b.dead || b.mem!.dead) return;
  await scene(async () => {
    const D = room('clinic')!, il = extra('ilse', D.x + 12, D.y + 4);
    b.x = D.x + 74; b.y = D.y + 34; b.mode = 'script'; b.hidden = false; b.face(il.x, il.y);
    await walkTo(il, D.x + 28, D.y + 30, 60); il.face(b.x, b.y); b.face(il.x, il.y);
    G.player.face(b.x, b.y);
    const I = as('Dr. Ilse Maren', 'ilse', 1, il), B = by(b);
    await B(how === 'theft' ? 'Three crystals, doctor. Gone out of my tin, and your chimney is smoking. I am not a clever man but I can add.' : how === 'no' ? 'I hear you are telling people about my tin.' : 'So that is my crystals up your chimney.', 46);
    await I('A child was dying, Bram. You had them on a shelf.');
    await B('I had them on a shelf for my child. In the bad winter nobody came round with a list and a kind voice. We burned the chairs.');
    await I('Then let us have a list. One store, everybody\'s fuel, doctor holds the key. Nobody burns a chair again.');
    await B('And who holds the doctor? No. A family keeps its own. That is what a family is.');
    await tell('They both look at you. It is very quiet for a public square.');
    const crab = !!s.rime;
    await pick([
      { t: 'Side with Ilse: one store for everyone', tag: 'side', run: async () => { s.fuel = 'store'; M(HOLLOW, 'ilse').sided = 'with'; M(HOLLOW, 'bram').sided = 'against'; rel(HOLLOW, 'ilse', 18); rel(HOLLOW, 'bram', -22); M(HOLLOW, 'bram').grudge = true; rel(HOLLOW, 'linnea', 6); rel(HOLLOW, 'edda', -6); await I('Thank you.'); await B('A stranger. A stranger walks out of the snow and gives my winter away. I will remember your face.', 46); } },
      { t: 'Side with Bram: a family keeps its own', tag: 'side', run: async () => { s.fuel = 'own'; M(HOLLOW, 'bram').sided = 'with'; M(HOLLOW, 'ilse').sided = 'against'; rel(HOLLOW, 'bram', 26); rel(HOLLOW, 'ilse', -14); rel(HOLLOW, 'edda', 10); await B('... Well. I did not expect that.', 47); await I('I see. Then I hope it is a mild winter. I will go and check on Tam.'); } },
      { t: crab ? 'The thing on the ice is dead. There is ember for everybody, if you go together.' : 'There must be more ember out there', tag: 'heart', off: crab ? undefined : 'Not while the north ice is held', run: async () => { s.fuel = 'ice'; for (const w of ['ilse', 'bram']) { M(HOLLOW, w).sided = 'both'; rel(HOLLOW, w, 24); M(HOLLOW, w).grudge = false; } await B('Dead? You killed it? I have been rowing round that thing for two years.', 47); await I('You will need somebody along who can sew.'); await B('Doctor, I have seen you in a boat.', 50); await tell('Neither of them is smiling. It is close, though.'); G.fame(4); } },
    ]);
    G.save.helped++; G.sfx('quest');
    log(`Ilse and Bram, on who should hold the fuel. I said: ${{ store: 'one store for everyone', own: 'each family keeps its own', ice: 'the north ice is free now, go together' }[String(s.fuel)]}.`);
    await walkTo(il, D.x, D.y, 70); il.gone = true; b.mode = 'idle';
    await hero('That is the thing about arguments. They are still having it when you go home.');
  });
  G.persist();
  hint('recall', `Hold on to where you are and press ${key('recall')} to go home from any world`, 62);
}

// ---- Bram's tin --------------------------------------------------------------------------------------
STORY.bram = {
  greet: (a) => (a.mem!.grudge ? undefined : st().fuel === 'own' ? 'You. Come in out of it. I do not say that to people.' : undefined),
  topics: (a) => {
    const s = st(), m = a.mem!, say = by(a), out = [];
    const give = async (how: string) => { s.bramEmber = how; G.award('ember', 3); };
    if (!s.boiler && !s.bramEmber && s.ilse) out.push({ t: 'The clinic needs the crystals in your tin', tag: 'side', run: async () => {
      await say('Does it. And who told you about my tin.', 46);
      await say('My girl was born in the bad winter. We burned the chairs and then we burned the door. Nobody came. Now I have three, and I sleep at night because I have three.');
      await pick([
        { t: 'Buy them (60 credits)', tag: 'coin', off: cash(60), run: async () => { pay(60); S.addRel(m, 4); await say('Money does not burn as well. But it burns. Take them, before I think.'); await give('paid'); } },
        { t: 'That boy in there is somebody\'s girl', tag: 'heart', off: m.rel >= 10 || doneQuest(`${HOLLOW}:edda`) ? undefined : 'He does not know you well enough to hear it', run: async () => { await say('...', 45); await say('Edda said you would say something like that. Edda said I should let you.'); S.addRel(m, 10); await give('gift'); } },
        { t: 'The thing on the north ice is dead. Your boats can go out.', tag: 'quest', off: s.rime ? undefined : 'It is still very much alive', run: async () => { await say('Say that again.', 47); await say('Two years I have fished off the rocks like a boy. Take them. Take the tin.', 44); S.addRel(m, 24); await give('crab'); } },
        { t: `Frighten him (danger ${a.person!.danger})`, tag: 'fear', run: async () => { if (S.canFrighten(G.save, a.person!.danger)) { m.fear = 80; S.addRel(m, -34); m.grudge = true; await say('All right. All right. Put it away. My daughter is in the house.', 50); await give('fear'); } else { S.addRel(m, -10); await say('I gut things for a living, friend. Try somebody softer.', 46); } } },
        { t: 'Forget I asked', tag: 'bye' },
      ]);
    } });
    return out;
  },
};
propHooks.push(async (p) => {
  const s = st();
  if (G.seed !== HOLLOW || !p.tag) return false;
  if (p.tag === 'boiler') { await tell(s.boiler ? 'It ticks and grumbles like something happy.' : 'A cast iron boiler, older than anyone here. Three empty sockets, black with soot.'); return true; }
  if (p.tag.startsWith('search:') && G.inside?.building.i === 3 && s.ilse && !s.boiler && !s.bramEmber) {
    await tell('Behind the flour: a tin. Inside it, three ember crystals, wrapped in a very small scarf.');
    await pick([
      { t: 'Take them', tag: 'fear', run: async () => { s.bramEmber = 'theft'; G.award('ember', 3); const m = M(HOLLOW, 'bram'); S.addRel(m, -20); m.grudge = true; await tell('You leave the scarf. It does not help as much as you thought it would.'); } },
      { t: 'Put it back', tag: 'heart', run: async () => { await tell('You put it back exactly as it was, and then you check that it is exactly as it was.'); } },
    ]);
    return true;
  }
  return false;
});

// ---- Runa: the first person who might come with you ------------------------------------------------------
STORY.runa = {
  greet: (a) => (a.tag === 'crew' || a.ally ? (Math.random() < 0.5 ? 'This room smells of solder. I have slept in worse.' : 'Your door has three hinges and one of them is lying to you.') : undefined),
  topics: (a) => {
    const m = a.mem!, s = st(), say = by(a);
    if (a.ally || a.tag === 'crew') return [{ t: 'What do you make of all this?', tag: 'talk', run: async () => { await say(G.save.act < 3 ? 'I have hunted things that hunt. Your grey man walks like one of the others. Like something that is being followed and does not know it.' : G.save.act < 5 ? 'When it went quiet at home I could not hear my own boots. I have been afraid of bears. That was not like bears.' : 'You asked people to answer. I would have asked them to come. But I see it.'); } }];
    if (G.kind !== 'world' || !s.boiler) return [];
    return [{ t: 'Come with me', tag: 'join', off: m.rel >= 30 || s.rime && m.rel >= 12 ? undefined : `She wants to know you better (${Math.round(m.rel)} of 30)`, run: async () => { await say('Through that? Into somewhere nobody has tracked?'); await say('My father walked the same nine miles all his life and was very proud of it. Give me one minute. I am bringing the good knife.', 44); join(a); refreshCrew(); return 'end' as const; } }];
  },
};

G.hooks.kill.push((a) => {
  if (G.seed !== HOLLOW || a.def?.id !== 'rimeback') return;
  const s = st(); s.rime = 1;
  log('Killed the great crab on Hollowmere\'s north ice. It had been sitting on the last of the ember.');
  for (const p of ['bram', 'edda', 'runa', 'warrick']) rel(HOLLOW, p, 8);
  G.toast('The north ice is open again', 53);
});

export function goalHollow(): { text: string; at?: () => Spot } {
  const s = st();
  if (!s.pip) return { text: 'Talk to the boy who saw you arrive', at: () => whereIs('pip') };
  if (!s.ilse) return { text: 'Find Dr. Maren in the clinic', at: () => whereIs('ilse') };
  if (S.count(G.save, 'ember') >= 3) return { text: 'Take the three ember crystals to Dr. Maren', at: () => whereIs('ilse') };
  const n = S.count(G.save, 'ember');
  return { text: `Find three ember crystals: the north ice, or Bram Holt${n ? ` (${n}/3)` : ''}`, at: () => { const q = G.kind === 'world' ? G.map.pois.find((p) => p.kind === 'den') : undefined, br = whereIs('bram'); return G.kind === 'interior' ? prop('exit') : G.d?.found.includes(q?.tag ?? '') ? q : br; } };
}
void story;

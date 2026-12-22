// Acts III to V. He is sitting at your bench, then the first place that was kind to you goes quiet.
import { TAU, dist } from '../engine/math.ts';
import { G } from '../game/game.ts';
import { alert, makeFoe } from '../game/foes.ts';
import { kill, later } from '../game/combat.ts';
import { makeCompanion } from '../game/folk.ts';
import { propHooks } from '../game/interact.ts';
import { GARAGE, enterGarage, leaveRoom, refreshCrew, wait } from '../game/places.ts';
import { STORY, join, type Topic } from '../game/talk.ts';
import * as S from '../game/state.ts';
import type { Actor } from '../game/actor.ts';
import type { Building, GameMap } from '../world/map.ts';
import type { Person } from '../world/people.ts';
import { EV, M, W, as, by, cast, digit, door, evidence, exit, extra, has, hero, log, look, message, music, near, num, pick, place, prop, rel, room, scene, st, stroll, tell, walkTo, whereIs, type Spot } from './lib.ts';
import { HOLLOW } from './hollowmere.ts';

export const ARCHIVE = 2600;
const GREY = (a?: Actor) => as('The man in grey', 'greyopen', 0.72, a), CRY = (a?: Actor) => as('The man in grey', 'greycry', 0.72, a);

// ================================ III: at your bench ============================================================
export async function benchScene(): Promise<void> {
  const s = st(), again = !!s.greyFight;
  await scene(async () => {
    let g = G.actors.find((a) => a.tag === 'grey');
    if (!g) { g = extra('greyopen', 226, 142); g.tag = 'grey'; }
    g.fx = 0; g.fy = -1;
    G.player.x = 330; G.player.y = 210; G.player.face(g.x, g.y); G.snapCam();
    music('quiet');
    const say = GREY(g);
    if (!again) {
      await G.ui.picture('c_bench', ['The light over the bench is on. You did not leave it on.', 'There is a grey coat in your chair. He has fixed the third shelf.']);
      await say('It was the bracket. All those years I thought it was the wall.');
      await hero('Get up.', 'angry');
      g.face(G.player.x, G.player.y);
      await say('You are the first one who has ever come after me. The others... I used to hope they would. Then I would remember what I had left them with, and I would hope that they did not.');
      await hero('You are me.');
      await say('I was. I had the same Tuesday. Same coil, same wire. She ran through the ring before I could get up. I laughed. I thought: first dog in history.');
      await say('She was gone for a week. Then she came home. I was so glad that I did not look at her properly.', 45);
      await say('It was wearing her. It sat in the kitchen and it did not bark. Nobody who spoke to it ever spoke again. My street. Then my town. I was the last voice in my world for two years, {n}. I used to read tins aloud.');
      await hero('So you kill the dogs.', 'sad');
      await say('It is always her that goes first. Every number. If she never goes through, it never comes back. I get there the night before, and she comes to me, because she knows me, and it is quick.');
      const talk = async () => {
        if (has('tape')) { await hero('I have been to Halden. You could not do it there. Crumb is alive. She is FINE. It was not the dog!', 'angry'); await say('Nine days. I went back on the tenth with flowers for the pair of them. You have seen what I found. Do not tell me that she was fine.', 45); await hero('She was the only thing there that WAS fine. Think about it. Who else had been through that door?'); await tell('For a moment there is nothing behind his face at all. Then something shuts, gently, like a man closing the door of a room with somebody asleep in it.'); await say('No. If that were true, then I... No.'); }
      };
      await pick([
        { t: '"You are wrong. It is not the dogs."', tag: 'heart', run: talk },
        { t: '"She trusted you."', tag: 'side', run: async () => { await say('Yes. That is what makes it possible.', 45); await talk(); } },
        { t: 'Say nothing. Pick up the wrench.', tag: 'fear', run: async () => { await say('Yes. I would have.'); } },
      ]);
      await say('You are building something in here to follow me with. I know, because I would. I cannot have two of us walking about. Stand still. It is only the gun I want.');
    } else await say('Again, then. I am sorry. You always were stubborn.');
    g.gone = true;
    s.greyFight = 1; G.d!.flags.retry = 1;
    const b = makeFoe('grey', 226, 158, { tag: 'greyboss', name: 'The Man in Grey', danger: 4 });
    b.face(G.player.x, G.player.y); alert(b); b.cd = 1;
    G.ui.banner('The Man in Grey', 'Four hundred and eleven worlds of practice');
    music('boss');
  });
}
async function benchEnd(b: Actor): Promise<void> {
  const s = st();
  s.greyFight = 0; s.benchTalk = 1; delete G.d!.flags.retry;
  G.shots = []; G.teles = []; G.waves = []; G.zones = [];
  b.gone = true;
  await scene(async () => {
    const g = extra('greyopen', b.x, b.y, G.player), say = GREY(g);
    music('quiet');
    await say('You are better than I was. You fight like somebody who expects to come home.', 50);
    G.sfx('dial');
    await tell('Behind you, the answering machine clicks on. Nobody has touched it.');
    const pip = as('A radio, badly tuned', 'pip_scared', 1.5);
    await pip('Hello? Doctor Ilse said to turn it till it whistles. Is anybody... Nobody is talking. I said good morning to Bram and he only opened his mouth.', 50);
    await pip('I sang the loud song in the square and nobody told me to stop. There is a dog by the clinic, and it is not a dog. Please come. I am going to keep talking so that you can find me. My name is Pip. My name is Pip. My name is');
    await wait(0.6);
    await say('That is Hollowmere. That is not possible. There is no dog in Hollowmere. I checked. I have not been there since the autumn.', 47);
    await hero('You bled in their clinic. You slept in their bed.', 'angry');
    await tell('He looks at his hands. He puts them in his pockets, as if somebody might see.');
    await say('I will not... I cannot watch another one.', 45);
    G.sfx('portalOpen'); G.ringOpen = true;
    await walkTo(g, 359, 150, 90);
    G.sfx('portal'); g.gone = true; G.ringOpen = false;
    s.call = 1; G.save.act = 3;
    W(HOLLOW).flags.quiet = 1;
    log('He was sitting at my bench. He is me: his dog came home wrong, and it took everyone\'s voice. He thinks that killing the dogs stops it. Then Pip called. Hollowmere is going quiet.');
    G.gain('credits', 60); G.award('medgel', 3); G.award('cell', 2);
    await hero('Three. Hold on, Pip. Keep talking.', 'angry');
    music('garage');
  });
  G.persist();
}

// ================================ III: hold the clinic ===========================================================
let wave = 0, warmth = 100, waveT = 0, told = false;
const alliesHere = () => G.actors.filter((a) => a.tag === 'guest');
export async function enterQuietHollow(): Promise<void> {
  const s = st(), d = G.d!, first = !s.quietSeen;
  s.quietSeen = 1;
  G.actors = G.actors.filter((a) => a.team !== 'foe' && a.tag !== 'guest');
  wave = 0; warmth = 100;
  if (!first) { for (const a of G.actors) if (a.person && a.mode === 'inside' && a.tag !== 'in') { a.mode = 'idle'; a.hidden = false; } s.siege = 0; delete d.flags.retry; G.ui.toast('The clinic is still holding', 55); return; }
  await scene(async () => {
    await G.ui.picture('c_quiet', ['The lamps are lit. The people are standing in their doorways. Nobody is doing anything.', 'Snow falls on their open mouths and they do not close them.', 'One small voice is coming from the clinic, going very fast.']);
    await hero('Pip!');
    await tell('"Seventy one thousand and four. Seventy one thousand and five. Seventy one thousand and SIX, I can hear boots, Doctor Ilse, I can hear boots!"');
  });
}
export const quietIlse = async (a: Actor): Promise<'end' | 'menu' | void> => {
  const s = st(), say = by(a);
  if (!s.call || s.quietDone) return;
  if (!s.ilsePlan) {
    s.ilsePlan = 1;
    await say('You came. Pip said you would. He has said it about nine thousand times, bless him.', 45);
    await say('It started with the bed. The one your friend slept in, in the autumn. The boy in the next bed. Then his mother. Then everybody she had said goodnight to. It goes along voices, the way fever goes along hands.');
    await say('But it will not come in here. I have been trying to work out why. Then I noticed that it stays exactly as far away as the noise of the boiler.');
    await hero('It does not like being answered.');
    await say('Then let us be unbearable. I can run this boiler until the rivets sing. If they can hear it all over the village, I think they might remember how it goes.');
    await say('It will not like that. It will send everything it has. You would have to hold the door until I get the pressure up. Tell me when you are ready. Get yourself some soup first, if you know where there is soup.');
    log('Dr. Maren thinks that the Quiet cannot bear to be answered. If she runs the boiler hot enough, the whole village will hear it. I have to hold the clinic door until then.');
  } else await say('Pressure is steady. Pip is on seventy two thousand. Are you ready?');
  const i = await pick([{ t: 'Light it. I will hold the door.', tag: 'fear' }, { t: 'I need to get ready', tag: 'bye' }]);
  if (i === 0) { await say('Good. And... mind yourself. I would rather not have to sew that up twice.', 44); await startSiege(); }
  return 'end';
};
async function startSiege(): Promise<void> {
  const s = st(), d = W(HOLLOW), fuel = String(s.fuel ?? '');
  if (G.kind === 'interior') { await G.ui.fade(true); G.busy--; leaveRoom(); G.busy++; await G.ui.fade(false); }
  s.siege = 1; d.flags.retry = 1; wave = 0; warmth = 100; waveT = 3; told = false;
  for (const a of G.actors) if (a.person && a.team === 'folk') { a.mode = 'inside'; a.hidden = true; }
  const b = G.map.buildings[0]!, come: string[] = [];
  const invite = (id: string, ok: boolean) => { const m = d.people[id], p = G.people.find((q) => q.id === id); if (!ok || !p || m?.dead || m?.away || m?.moved) return; const q = near(G.map, b.doorX + (come.length % 2 ? 60 : -60) * (1 + (come.length >> 1)), b.doorY + 50), c = makeCompanion({ seed: HOLLOW, id: p.id, name: p.name, sprite: p.sprite, portrait: p.portrait, danger: Math.max(4, p.danger), species: p.species, traits: p.traits, job: p.job, mood: 60, story: p.story, pitch: p.pitch }, q.x, q.y); c.tag = 'guest'; G.actors.push(c); come.push(p.name); };
  const R = (id: string) => d.people[id]?.rel ?? 0;
  invite('bram', fuel === 'own' || fuel === 'ice' || R('bram') >= 20);
  invite('runa', R('runa') >= 15);
  invite('warrick', R('warrick') >= 25);
  invite('edda', fuel === 'own' && R('edda') >= 10);
  await scene(async () => {
    G.sfx('boom'); G.shake(6);
    await tell('Under the snow, the boiler clears its throat. Every window in the clinic goes orange.');
    if (come.includes('Bram Holt')) await as('Bram Holt', 'bram', 0.82)(fuel === 'own' ? 'You stood up for my house. I am standing in front of yours.' : 'The doctor said, bring the whole tin. I brought the whole tin.', 56);
    if (come.length) await tell(come.length === 1 ? `${come[0]} is standing next to you, mouth moving, making no sound. It takes you a moment to see that it is singing.` : `${come.slice(0, -1).join(', ')} and ${come[come.length - 1]} are standing next to you. The sound comes and goes in their throats, like a bad radio. They have come anyway.`);
    else await tell('Nobody comes out to stand with you. You did not give them much reason to. You take a better grip on what you are holding.');
    if (fuel === 'store' || fuel === 'ice') await tell('The fuel is all in one place, because you said that it should be. The boiler does not have to be careful. It roars.');
  });
  G.ui.banner('Hold the clinic', 'Keep them away from the door');
  music('boss');
}
function siegeWave(n: number): void {
  const b = G.map.buildings[0]!, sets: [string, number, boolean?][][] = [[['shadeling', 5]], [['shade', 2], ['shadeling', 4]], [['hollow', 3], ['hushhound', 1]], [['shade', 2], ['hushhound', 2], ['shadeling', 3]]];
  let k = 0;
  for (const [id, c] of sets[n]!) for (let i = 0; i < c; i++, k++) {
    const a = 0.15 * Math.PI + (k / 8) * 0.8 * Math.PI + Math.random() * 0.2, q = G.map.nearestFree(b.doorX + Math.cos(a) * 330, b.doorY + Math.sin(a) * 260, 9);
    const f = makeFoe(id, q.x, q.y, { tag: 'siege', danger: 3 });
    G.addFx({ sprite: 'fx_6', x: q.x, y: q.y - 14, dur: 0.6, scale: 0.9, grow: 0.5 });
    if (k % 2) { f.aggro = true; f.cd = 1 + Math.random(); } else { f.guardX = b.doorX + (Math.random() - 0.5) * 50; f.guardY = b.doorY + 6; f.lostT = 999; }
  }
  if (n === 3) { const q = G.map.nearestFree(b.doorX, b.doorY + 300, 9), f = makeFoe('hushhound', q.x, q.y, { tag: 'siege', danger: 4, elite: true, name: 'The dog that is not a dog' }); f.aggro = true; f.cd = 2; }
  G.sfx('quiet');
  G.ui.banner(`Wave ${n + 1} of 4`, ['They come out of the gaps between the houses', 'They have noticed the noise', 'Some of them used to be travellers', 'There is a dog by the clinic. It is not a dog.'][n]);
}
export const siegeLine = () => `Hold the clinic. Wave ${Math.max(1, wave)} of 4. Warmth ${Math.ceil(warmth)}%`;
function tickSiege(dt: number): void {
  const s = st();
  if (!s.siege || G.busy || G.dead || G.kind !== 'world' || G.seed !== HOLLOW) return;
  const b = G.map.buildings[0]!, foes = G.hostiles().filter((a) => a.tag === 'siege');
  let at = 0;
  for (const f of foes) if (dist(f.x, f.y, b.doorX, b.doorY) < 62) at++;
  if (at) { warmth -= dt * at * (s.fuel === 'store' || s.fuel === 'ice' ? 1.6 : 2.8); if (Math.random() < dt * 5) G.addFx({ sprite: 'fx_6', x: b.doorX + (Math.random() - 0.5) * 50, y: b.doorY - 20, dur: 0.5, scale: 0.5, grow: 0.4 }); if (!told) { told = true; G.toast('They are at the door. Drive them off!', 47); } }
  if (warmth <= 0) { warmth = 100; void lostDoor(); return; }
  if (foes.length === 0) {
    waveT -= dt;
    if (waveT <= 0) {
      if (wave >= 4) { s.siege = 0; void siegeWon(); return; }
      siegeWave(wave); wave++; waveT = 3.2; told = false;
      if (wave > 1) { G.player.hp = Math.min(G.player.maxHp, G.player.hp + 20); G.float(G.player.x, G.player.y - 50, 'Warmth from the clinic', '#ffc36b'); }
    }
  }
}
async function lostDoor(): Promise<void> {
  const s = st();
  s.siege = 0;
  await scene(async () => {
    await G.ui.fade(true);
    G.actors = G.actors.filter((a) => a.tag !== 'siege' && a.tag !== 'guest');
    for (const a of G.actors) if (a.person && a.mode === 'inside' && a.tag !== 'in') { a.mode = 'idle'; a.hidden = false; }
    G.player.hp = G.player.maxHp;
    await G.ui.fade(false);
    await as('Dr. Ilse Maren', 'ilse', 1)('It is out. I am lighting it again. I have done this in worse rooms than this one. Come and tell me when you have your breath back.');
  });
  delete W(HOLLOW).flags.retry; music('quiet');
}
async function siegeWon(): Promise<void> {
  const s = st(), d = W(HOLLOW);
  delete d.flags.retry; delete d.flags.quiet;
  s.quietDone = 1; G.save.act = 4; G.save.helped += 3;
  await scene(async () => {
    G.sfx('boom'); G.shake(6); await wait(0.4);
    await tell('The boiler hits its note. It is not a nice note. It goes through the ground and the walls and the soles of your feet, and it goes on, and on.');
    await tell('Across the square, somebody coughs. Then somebody swears. It is Bram. It is the most beautiful word you have ever heard.');
    music('frost');
    for (const a of G.actors) if (a.person && a.team === 'folk' && !a.mem?.dead) { if (a.tag !== 'in') { a.hidden = false; a.mode = 'idle'; } }
    G.actors = G.actors.filter((a) => a.tag !== 'guest');
    const b = G.map.buildings[0]!, il = extra('ilse', b.doorX, b.doorY + 4, G.player), pp = extra('pip', b.doorX + 26, b.doorY + 12, G.player), P = as('Pip', 'pip', 1.55, pp), I = as('Dr. Ilse Maren', 'ilse_smile', 1, il);
    look(il);
    await P('Seventy three thousand, two hundred and nine! That is how many I did! Did you hear me? Did you hear me the whole time?', 44);
    await hero('The whole time. I heard you the whole time.', 'smile');
    await I('He has not drawn breath in a day and a half. I have never in my life been so grateful to anyone, and I would like him to be quiet for five minutes.', 44);
    await as('Dr. Ilse Maren', 'ilse', 1, il)('It followed him. Your grey man. It was in the mattress, and in the cup he drank from. He does not know that he is carrying it, does he? Oh, that poor stupid man.', 45);
    await as('Dr. Ilse Maren', 'ilse', 1, il)('He left something under that mattress. A letter he did not send. "Juno. You were right to go. You should have gone sooner. Do not let me in if I come back." And a number on the back: 2600.');
    G.save.marks[ARCHIVE] = 'The Long Archive. Somebody called Juno used to travel with him.'; if (!G.save.dialled.includes(ARCHIVE)) G.save.dialled.push(ARCHIVE);
    s.page = 1;
    log('Hollowmere has its voices back. The Quiet came in with the man in grey and grew in the bed he slept in. He has no idea. He left an unsent letter to somebody called Juno, at seed 2600.');
    G.fame(40); G.gain('credits', 120); G.award('ink', 2); G.award('alloy', 3);
    for (const p of G.people) rel(HOLLOW, p.id, 18);
    il.gone = pp.gone = true;
  });
  message('dot2');
  G.toast('Seed 2600 is marked on your dial', 62);
  G.persist();
}

// ================================ IV: the witness =================================================================
export function peopleArchive(m: GameMap): Person[] {
  return [
    cast('juno', 'Juno Azar', 'juno', 'scholar', ['paranoid', 'loyal'], 6, door(m, 0, 50, 46), 0, { story: 'juno', still: true, title: 'Archivist', likes: ['tea', 'book', 'record'], pitch: 1.02, ties: [{ to: 'index', kind: 'friend' }] }),
    cast('index', 'Index', 'auto1', 'scholar', ['loyal', 'proud'], 4, door(m, 1, -40, 46), 1, { likes: ['book', 'record'], pitch: 0.85, trades: true, ties: [{ to: 'juno', kind: 'friend' }], quest: { kind: 'fetch', item: 'lens', n: 3 }, greet: ['I have filed you under "Him", with a pencilled question mark.', 'She does not sleep. I have started doing it for her.'] }),
    cast('tamsin', 'Tamsin', 'nomad', 'trader', ['joker', 'greedy'], 5, near(m, m.centre.x - 90, m.centre.y + 70), 1, { likes: ['whisky', 'watch'], trades: true, ties: [{ to: 'index', kind: 'friend' }], tip: { kind: 'poi', poi: 'poi3', text: 'poi:vault', need: 12, price: 26 }, quest: { kind: 'hunt', enemy: 'scorpion', n: 4 } }),
  ];
}
export function dressArchive(m: GameMap): void { const h = m.buildings[0]; void h; }
STORY.juno = {
  before: async (a) => {
    const s = st(), say = by(a), good = G.save.evidence.length >= 5 || S.renown(G.save) >= 5 || !!s.wyrm;
    if (a.ally || a.tag === 'crew' || s.route) return;
    if (!s.juno) {
      s.juno = 1; a.mem!.met = true;
      await tell('A rifle, very long and very steady. Behind it, a woman in goggles who has gone completely white.');
      await say('Hands. Show me your hands. Which arm did she bite?', 47);
      await hero('Neither. That was the other one. I am the one he took her from.');
      await say('...', 45);
      await say('You are number four hundred and twelve. He did it, then. I hoped that he would stop at a round number.');
      await say('I travelled with him. Forty worlds. He got me out of a silent one when I was nineteen, and he carried me through the door like a cat. It was six years before I thought to ask why it had gone silent.');
      log('Juno Azar keeps an archive at seed 2600. She travelled with the man in grey for forty worlds. She is afraid of my face.');
    } else await say('Still you. Good. I check.');
    if (!good) { await say('I want to believe you. I believed him. Show me something. Proof, or a name people say kindly, or that wyrm out in the glass with its mouth shut. Then I will open the door.'); s.junoWait = 1; if (!s.wyrmAsk) wyrmAsk(); return 'menu'; }
    if (!s.junoOpen) {
      s.junoOpen = 1;
      if (!s.wyrm) {
        await say(G.save.evidence.length >= 5 ? 'You wrote it all down. He never wrote anything down. He said it was so that he would not have to carry it.' : 'I have heard of you. Not of him: of you. People say it differently. All right.');
        await say('Four hundred worlds, and I have a tape from every one of them. If you lay them all out in order you can see it. I could see it, and he would not look.');
        await say('But I cannot show you. The reading lens is gone. Something out in the glass ate it, along with the wall it was in.');
        wyrmAsk();
        return 'menu';
      }
    }
    if (s.wyrm) { await route(a); return 'end'; }
    return 'menu';
  },
  greet: (a) => (a.ally || a.tag === 'crew' ? 'I keep reaching for the light switch on the wrong side. His garage was the other way round.' : st().route ? 'You are allowed in without the rifle now. I have told the rifle.' : undefined),
  topics: (a) => {
    const s = st(), say = by(a), out: Topic[] = [];
    if (a.ally || a.tag === 'crew') return [{ t: 'What was he like?', tag: 'talk', run: async () => { await say('Funny. You would not think it. He used to do voices for the instruments. Then one day he stopped, and I did not ask him why. That is the one I go back to.', 45); } }];
    if (!s.wyrm) out.push({ t: 'Tell me about the wyrm', tag: 'ask', run: async () => { await say('Glass, all through. You can see its breakfast. It throws light in a straight line, so do not stand in a straight line. When it rears up, get in close and get rude.'); } });
    if (s.route) out.push({ t: 'How do I close his door for good?', tag: 'ask', run: async () => { await say('The stabilizer will hold a door open where there is not a world any more. Then somebody has to be on the end of the line and not let go. One person, from the inside, for good. Or six people outside, who will pick up when you ring.'); await say('I know which one he would choose. I know which one is better. They have to like you, though. There is no trick to that part. I looked for one.'); } });
    if (s.route) out.push({ t: 'Come with me', tag: 'join', off: a.mem!.rel >= 20 ? undefined : 'Not yet', run: async () => { await say('To him?'); await say('I have been writing him letters for nine years. I suppose that I could just read them out.', 44); join(a); refreshCrew(); return 'end' as const; } });
    return out;
  },
};
function wyrmAsk(): void { const s = st(); s.wyrmAsk = 1; const q = (G.outside?.map ?? G.map).pois.find((z) => z.kind === 'den'); if (q && !G.d!.found.includes(q.tag)) { G.d!.found.push(q.tag); G.toast('The wyrm\'s den is on your map', 43); } log('The Glass Wyrm has swallowed Juno\'s reading lens. She cannot show me the archive without it.'); }
async function route(a: Actor): Promise<void> {
  const s = st(), say = by(a);
  s.route = 1;
  await say('That is it. That is my lens. It is a bit... digested. Come in. Mind the tapes. Mind ALL the tapes.');
  await G.ui.picture('c_archive', ['Four hundred tapes, one for each world. She puts the lens in front of the lamp, and the wall fills up with small lights.', 'The dark ones are silent. There are a great many. They make a line, and the line has a beginning.', 'She lays a second sheet over the first. On it is every step he ever took. It is the same line.']);
  evidence('route');
  await say('I showed him this. Every silent world, he had been there first. Never the other way round. The ones he never reached still sing.');
  await say('He said that it was coincidence. Then he said it was my arithmetic. Then he broke my good lamp, and he sat on the floor, and said sorry to the lamp.', 45);
  await hero('He is not chasing it. He is carrying it. He has been carrying it the whole time.', 'sad');
  await say('He was in that kitchen with it for two years. The last voice in the world. Of course it learned to ride on him. It had nobody else.');
  digit(4);
  await say(`And that is the last number. All five. ${String(G.save.zero).split('').join(', ')}. His own front door. He has gone home. It is where he goes when one of them goes wrong.`);
  s.design = 1; s.anchors = 1; G.save.act = 5 - 1;
  G.award('null', 1);
  await say('There is no world there now, so your gun will not find a floor. You need this. A Null Stabilizer. I drew it for him. He said that he would build it when he was finished.');
  await say('And listen. I ran the other sum as well. It cannot hold on to anything that gets an answer. If six people in six different worlds all pick up at once, nobody has to stay behind and hold the door.');
  await say('It has to be people who would be sorry if you did not ring. I do not know anyone like that. But I think that perhaps you do.', 44);
  message('juno'); G.fame(20); rel(ARCHIVE, 'juno', 25);
  log(`Every silent world lies along his route. He carries it. His home is seed ${G.save.zero}. I need a Null Stabilizer to stand there. And if six people in six worlds promise to answer when I call, nobody has to be left behind.`);
  G.toast('New design at the bench: Null Stabilizer', 19);
  G.persist();
}

// ================================ V: Seed Zero ======================================================================
let ally: Actor | null = null;
export async function enterZero(): Promise<void> {
  const s = st(), d = G.d!;
  if (s.ending) return;
  d.flags.norecall = 1; d.flags.retry = 1; G.save.act = 5;
  if (s.zeroStage === 'quiet') { await quietRises(true); return; }
  if (s.zeroStage === 'grey') { s.zeroStage = 'met'; }
  if (s.zeroIn) return;
  s.zeroIn = 1;
  await scene(async () => {
    await G.ui.picture('c_zero', ['The gun shows five digits, and then it shows nothing, and then you are standing in the nothing.', 'It was a street. You know every stone in it. The light in the garage is still on.']);
    await hero('Hello?');
    await wait(1.1);
    await tell('Your own voice does not come back.');
    const c = G.actors.find((q) => q.ally);
    if (c) await by(c)({ sable: 'I do not like how loud my boots are.', runa: 'No tracks. Not old ones. None.', juno: 'It is smaller than I remember.', thessaly: 'There is no note here at all. I did not know that there could be none.' }[c.person?.id ?? ''] ?? 'I am still here. I am only saying it so that somebody has.', 45);
    log('Seed Zero. His home, or what is left of it. The gun will not open again until this is finished.');
  });
}
export function roomZero(b: Building, m: GameMap): void {
  const s = st();
  if (b.role !== 'garage' || G.save.act >= 6) return;
  if (s.zeroStage && s.zeroStage !== 'met') return;
  const g = extra('greyopen', 158, 134); g.tag = 'grey'; g.fx = 0; g.fy = -1;
  place(m, '', 158, 140, { tag: 'him', label: 'Him', light: { r: 60, c: '#9fd8ff', dy: -20 } });
}
propHooks.push(async (p) => {
  const s = st(), zero = G.seed === G.save.zero;
  if (zero && p.tag === 'him') { await confront(); return true; }
  if (zero && p.tag && G.map.pois.find((q) => q.tag === p.tag)?.kind === 'grave') { await tell(s.ending ? 'BISCUIT. Somebody has planted something here. It is only small.' : 'BISCUIT. "Good dog." The stone has been washed. Everything else here is grey with dust, and the stone has been washed.'); return true; }
  if (zero && s.ending && p.tag === 'poi0') { await tell('The light is off. It is allowed to be off.'); return true; }
  return false;
});
async function confront(): Promise<void> {
  const s = st(), g = G.actors.find((a) => a.tag === 'grey'), say = GREY(g), cry = CRY(g);
  if (g) { g.face(G.player.x, G.player.y); G.player.face(g.x, g.y); }
  if (!s.zeroMet) {
    s.zeroMet = 1; s.zeroStage = 'met';
    await say('You found the shelf bracket, then. And the way here. I did wonder which of us would be the clever one.');
    await say('Keep your voice down. It is asleep. It sleeps outside the kitchen, where she used to.');
    await hero('I did not come to fight you.');
    await say('No? I would have.');
  } else await say('Still here? So am I.');
  let points = num('points'), broke = false;
  const said = (k: string) => String(s.said ?? '').includes(k), mark = (k: string, n: number) => { s.said = String(s.said ?? '') + k; points += n; s.points = points; };
  while (!broke) {
    await pick([
      has('bite') && !said('b') && { t: '"You wept while Dr. Maren stitched you."', tag: 'heart', run: async () => { mark('b', 1); await say('It hurt.'); await hero('She says it was not the stitches.'); await say('... She had a kind way of lying about how much there was left to do. I remember that.', 45); } },
      has('collars') && !said('c') && { t: '"You kept the collars. All of them."', tag: 'heart', run: async () => { mark('c', 1); await say('Somebody should. It would not be right if there was nobody who knew how many.'); await say('I say them, sometimes. It is the same name every time. It still takes twenty minutes.', 45); } },
      has('saint') && !said('s') && { t: '"The box you gave the Moss Choir is eating them."', tag: 'side', run: async () => { mark('s', 1); await say('It hides them. I built it the night after Juno left. I soldered it myself.'); await hero('You soldered it backwards. You always do. So do I.'); await tell('He opens his mouth. He looks at his thumb, where there is a small old burn, in the same place as yours.'); } },
      has('blood') && !said('l') && { t: '"I know who you are. I have read your blood."', tag: 'talk', run: async () => { mark('l', 1); await say('Then you know why I could do it. They were all me. I was not hurting anybody else. That was what I used to say, on the way home. I was only ever hurting myself.', 45); await hero('I was somebody else. I was somebody else the whole time.', 'sad'); } },
      has('tape') && !said('t') && { t: 'Play him the tape from Halden', tag: 'heart', run: async () => { mark('t', 2); await tell('You put it on the bench and press the button. Neither of you speaks. "It is not the dog," says your voice. "He carries it in with him, like snow on his boots."'); await say('That is... he does not know what he is...'); await tell('At the end of the tape, there is a bark. He puts out his hand as if there might be a head under it.'); } },
      has('route') && !said('r') && { t: 'Lay Juno\'s map over his own', tag: 'side', run: async () => { mark('r', 2); await say('She showed me this. I told her that her arithmetic was wrong.'); await hero('Show me where. Show me one world that went quiet before you got there.'); await tell('He looks for a long time. He is very thorough. You watch him look at the same place three times.'); } },
      { t: '"Enough. You killed my dog."', tag: 'fear', run: async () => { broke = true; } },
      { t: 'Step back for a moment', tag: 'bye', run: () => { lastWasStep = true; } },
    ], points >= 5 ? 'He is holding on to the edge of the bench' : undefined);
    if (broke) { await say('Yes. Not in here. She will hear. Come outside.'); await duel(); return; }
    if (points >= 5 && said('r') && said('t')) break;
    if (lastWasStep) { lastWasStep = false; return; }
  }
  await tell('It is not loud, when it happens. He simply stops holding himself up.');
  await cry('It was me.', 45);
  await cry('I washed my hands. I washed my hands every time. I said good morning to them. I bought a pear.', 45);
  await cry('She was all right. They were all of them all right. Every one. Four hundred and... and they came right up to me.', 45);
  await hero('I know.', 'sad');
  await tell('You do not forgive him. You sit down next to him on the floor anyway. It takes both of you a while to notice that the kitchen has gone very quiet.');
  s.greyAlly = 1; s.mercy = 1;
  log('I showed him. All of it. He believed me.');
  await say('It has woken up. It does not like it when I am not alone.', 47);
  await toQuiet();
}
let lastWasStep = false;
async function duel(): Promise<void> {
  const s = st(), b = G.inside!.building;
  s.zeroStage = 'grey';
  await G.ui.fade(true); G.busy--; leaveRoom(); G.busy++;
  const f = makeFoe('grey', b.doorX, b.doorY + 50, { tag: 'greylast', name: 'The Man in Grey', danger: 6 }), q = near(G.map, b.doorX, b.doorY + 150);
  G.player.x = q.x; G.player.y = q.y; G.player.face(f.x, f.y); alert(f); f.cd = 1.4; G.snapCam();
  await G.ui.fade(false); music('boss');
}
async function duelEnd(b: Actor): Promise<void> {
  const s = st();
  b.gone = true; G.shots = []; G.teles = []; G.waves = []; G.zones = [];
  await scene(async () => {
    const g = extra('greyopen', b.x, b.y, G.player), say = GREY(g), cry = CRY(g);
    music('quiet');
    await say('Go on, then. I would like it to be you. I would like it to be somebody who knew her.', 50);
    const i = await pick([
      { t: 'Put the wrench down. Tell him the truth.', tag: 'heart' },
      { t: 'Finish it', tag: 'fear' },
    ]);
    if (i === 0) {
      await hero('It was not the dogs. It rides on you. Every silent world is one you had been to. Juno has the map. Halden has the tape. I have been to all of them. I am the only person in the world who has been to all of them, except you.', 'sad');
      await cry('No. No, I washed my hands.', 45);
      await cry('... I bought a pear.', 45);
      s.greyAlly = 1; s.mercy = 1; g.gone = true;
      log('I beat him, and then I told him. He believed me.');
    } else {
      G.sfx('hitHeavy'); await G.ui.fade(true); await wait(0.6);
      await tell('It is quick. He taught you that, in a way.');
      g.gone = true; s.greyDead = 1;
      await G.ui.fade(false);
      await hero('That was for...', 'sad');
      await tell('It was not for anybody. It is only finished. You look around for somebody to say so to.');
      log('I killed him. I thought there would be more to it.');
    }
    await tell('Behind the garage, something very big gets to its feet.');
  });
  await toQuiet();
}
async function toQuiet(): Promise<void> {
  const s = st();
  s.zeroStage = 'quiet';
  if (G.kind === 'interior') { await G.ui.fade(true); G.busy--; leaveRoom(); G.busy++; await G.ui.fade(false); }
  G.persist();
  await quietRises(false);
}
let calls = 0, heard: string[] = [], spare = 0;
async function quietRises(again: boolean): Promise<void> {
  const s = st();
  calls = 0; heard = []; spare = 0;
  await scene(async () => {
    G.actors = G.actors.filter((a) => a.team !== 'foe' && a.tag !== 'greyally' && a.tag !== 'grey');
    const c = G.map.pois.find((q) => q.kind === 'garage')!, Q = near(G.map, c.x, c.y + 150), P = near(G.map, c.x, c.y + 300);
    if (!again) await G.ui.picture('c_shape', ['It has her ears. It has her red collar. It got the eyes wrong. It never understood what they were for.', 'It is not angry. It has been alone since before there were numbers, and it has only ever learned one trick: be the thing that somebody is calling for.']);
    G.player.x = P.x; G.player.y = P.y; G.player.hp = G.player.maxHp; G.save.energy = S.maxEnergy(G.save); G.snapCam();
    if (s.greyAlly) { const q = near(G.map, P.x - 40, P.y); ally = makeCompanion({ seed: G.save.zero, id: 'grey', name: G.save.name, sprite: 'greyopen', portrait: 'greyopen', danger: 9, species: 'human', traits: ['bitter', 'loyal'], job: 'smith', mood: 60, pitch: 0.72 }, q.x, q.y); ally.tag = 'greyally'; G.actors.push(ally); if (!again) await GREY(ally)('Hello, old girl. No. You are not, are you? You never were.', 45); }
    const f = makeFoe('quiet', Q.x, Q.y, { tag: 'final', name: 'The Quiet', danger: 6 });
    f.face(G.player.x, G.player.y); alert(f); f.cd = 1.6;
    music('boss');
  });
}
/** Everyone who would be sorry if you did not ring. */
function callers(): { name: string; line: string }[] {
  const out: { name: string; line: string; rel: number; seed: string }[] = [], L = ['I am here.', 'Picking up. I am here.', 'You rang. What do you need?', 'Yes. Yes! I have got you.', 'I was hoping it would be you.', 'Say something. Anything. I am listening.', 'Hello? Hello, love.', 'Took you long enough.'];
  for (const [seed, w] of Object.entries(G.save.worlds)) { let best: S.PersonMem | null = null; for (const m of Object.values(w.people)) if (!m.dead && m.card && (m.anchor || m.rel >= 40) && (!best || Number(!!m.anchor) * 100 + m.rel > Number(!!best.anchor) * 100 + best.rel)) best = m; if (best) out.push({ name: (JSON.parse(best.card!) as { n: string }).n, line: '', rel: best.rel, seed }); }
  return out.sort((a, b) => b.rel - a.rel).slice(0, 8).map((q, i) => ({ name: q.name, line: q.name === 'Dot' ? 'Hello, love. I have got the kettle on.' : q.name === 'Pip' ? 'HELLO! It is me! I am still talking!' : L[i % L.length]! }));
}
function tickZero(dt: number): void {
  const s = st();
  if (G.seed !== G.save.zero || G.kind !== 'world' || G.busy || G.dead) return;
  const g = G.actors.find((a) => a.tag === 'greylast');
  if (g && g.hp < g.maxHp * 0.22) { void duelEnd(g); return; }
  const f = G.actors.find((a) => a.tag === 'final');
  if (!f) return;
  const k = f.hp / f.maxHp;
  if (spare === 0 && k < 0.7) { spare = 1; G.ui.banner('It tries on other voices', undefined); G.sfx('quiet'); for (let i = 0; i < 3; i++) { const a = Math.random() * TAU, q = near(G.map, f.x + Math.cos(a) * 90, f.y + Math.sin(a) * 80), h = makeFoe(i ? 'shadeling' : 'hollow', q.x, q.y, { tag: 'final2', danger: 4 }); h.aggro = true; h.cd = 1.5; } }
  if (k < 0.5) {
    const C = callers();
    calls += dt;
    if (calls > 2.4 && heard.length < C.length) {
      calls = 0;
      if (!heard.length) G.ui.banner('The gun is ringing', 'Somebody is answering');
      const c = C[heard.length]!; heard.push(c.name);
      G.ui.toast(`${c.name}: "${c.line}"`, 44); G.sfx('perfect');
      const a = Math.random() * TAU;
      for (let i = 0; i < 26; i++) G.addFx({ x: f.x + Math.cos(a) * i * 13, y: f.y - 24 + Math.sin(a) * i * 13, dur: 0.3 + Math.random() * 0.4, size: 7, color: '#9ffcf0', vx: (Math.random() - 0.5) * 20, vy: (Math.random() - 0.5) * 20 });
      f.hp = Math.max(1, f.hp - f.maxHp * 0.055); f.flash = 0.2; f.start('stun', 0.8); G.shake(5); G.player.hp = Math.min(G.player.maxHp, G.player.hp + 14);
      G.float(f.x, f.y - 90, 'answered', '#9ffcf0', true);
    }
  }
  if (k < 0.07) { f.mode = 'script'; void finale(f); }
}

// ---- endings --------------------------------------------------------------------------------------------------------
async function finale(f: Actor): Promise<void> {
  const s = st(), P = G.save, six = !!s.six, alive = !!s.greyAlly;
  f.tag = 'done'; G.shots = []; G.teles = []; G.waves = []; G.zones = [];
  for (const a of G.actors) if (a.team === 'foe' && a !== f) a.gone = true;
  let end = '';
  await scene(async () => {
    music('quiet');
    await tell('It lies down, the way she used to: all at once, with a sigh. It does not die. There is not enough of it to die.');
    await tell('Behind it there is a door, standing in the air with no wall, and wind coming through it. While that door is open it will get up again.');
    const G1 = GREY(ally ?? undefined);
    if (alive) await G1('Somebody has to hold it shut from the other side. I have been practising being alone for a very long time. It would be a shame to waste it.', 45);
    else await hero('Somebody has to hold it shut. From the other side.', 'sad');
    if (six) await hero('Or nobody does.');
    const o = await pick([
      six && { t: 'Call them. All six.', tag: 'heart' },
      alive && { t: 'Let him hold the door', tag: 'side' },
      { t: 'Hold the door yourself', tag: 'fear' },
    ]);
    end = ['answered', 'walk', 'stay'][o]!;
    if (end === 'answered') await endAnswered(alive); else if (end === 'walk') await endWalk(); else await endStay(alive);
  });
  s.ending = end; s.zeroStage = 'over'; P.act = 6;
  const d = W(P.zero); delete d.flags.norecall; delete d.flags.retry;
  log({ answered: 'Six people picked up. The door is shut, and nobody is behind it.', walk: 'He held the door. He looked almost young.', stay: 'I held the door. Then somebody knocked on it.' }[end]!);
  await epilogue(end);
}
async function endAnswered(alive: boolean): Promise<void> {
  G.sfx('dial');
  await hero('Hello? It is me. You said that you would pick up.');
  await G.ui.picture('c_six', ['A kitchen in the snow. A boat. A cave full of singing. Six lights, in six worlds, and a hand on every one.', '"I am here," somebody says. "I am here." "Go on, love, I am listening." "HELLO!"', 'It lifts its head. Nobody has ever answered it before. It had not known that it was a question.', 'It takes off the collar, very carefully, and puts it down at your feet. Then it goes out of the door like any dog that has been let into a garden, and the door shuts after it, and there is a wall there.']);
  if (alive) { await CRY(ally ?? undefined)('Is that all? All that time. Is that all it wanted?', 45); await hero('I think that it is all anybody wants.', 'smile'); await tell('He does not ask to come with you. You tell him that there is a sofa, and that you are not ready to talk to him, and that there is a sofa.'); st().greyHome = 1; }
}
async function endWalk(): Promise<void> {
  const g = GREY(ally ?? undefined);
  await g('Do not make a speech. I would only know what was coming.', 44);
  await g('There is a tin on the second shelf. It has all their names in it. It is just the one name. Would you...?', 45);
  await hero('I will read it out. Every one.', 'sad');
  await g('Twenty minutes. Put the kettle on first.');
  await G.ui.picture('c_hold', ['He goes through, and he turns round, and he puts his shoulder to it from the other side.', 'Through the gap, just before it closes, you see something large and dark come and sit on his feet.', 'He looks down at it. He looks as if he is about to say hello.']);
}
async function endStay(alive: boolean): Promise<void> {
  if (alive) await GREY(ally ?? undefined)('No. No, you have a street full of people. You cannot...', 47);
  await hero('You have done enough doors.');
  await G.ui.picture('c_stay', ['You take the handle. It is quite an ordinary handle.', 'You pull it shut from the inside, and there is no more wind.', 'Something leans on your leg in the dark. It is heavy, and it does not understand, and it is not alone. Neither are you, if you think about it.', 'You start to tell it about a dog you knew.']);
}
async function epilogue(end: string): Promise<void> {
  const s = st(), P = G.save;
  await scene(async () => {
    await G.ui.fade(true);
    music('ending');
    const W1 = (seed: number, id: string) => P.worlds[seed]?.people[id], alive = (seed: number, id: string) => { const m = W1(seed, id); return !!m && !m.dead; };
    const card = (name: string, p: string, t: string) => G.ui.say({ name, portrait: p, pitch: 1 }, t.replaceAll('{n}', P.name));
    if (end === 'stay') await tell('Four hundred and thirteen days go by. You count them. It passes the time.');
    await card('Dr. Ilse Maren', 'ilse_smile', 'The clinic in Hollowmere is warm. There is a second boiler now, and nobody knows what for. She says that it is in case the first one gets lonely.');
    await card('Pip', 'pip', s.pipHow === 'fear' ? 'Pip counted to a hundred thousand in the end. He still hides when he hears boots, but only for a moment.' : 'Pip counted to a hundred thousand in the end. When people ask him why, he says that somebody was listening.');
    if (alive(HOLLOW, 'bram')) await card('Bram Holt', 'bram', s.fuel === 'store' ? 'Bram Holt has the key to the fuel store. The doctor gave it to him. They both pretend that this is an insult.' : s.fuel === 'ice' ? 'Bram Holt takes a boat out on the north ice every week. The doctor goes along to sew. She is terrible at boats.' : 'Bram Holt kept his tin. Last winter he took it round to the Selbys, and left it on the step, and denied it.');
    if (W1(47, 'sable')) await card('Sable Quin', 'sable', s.vanceDead ? 'Cinder Key elected nobody. It is going very well. Sable Quin bought her boat back and named it after a page in a ledger.' : 'Marrow Vance still owns Cinder Key. He is short of one page, one smuggler, and, lately, most of his sleep.');
    if (s.choir) await card(s.choir === 'thessaly' ? 'Thessaly' : 'Prior Oom', s.choir === 'thessaly' ? 'thessaly' : 'oom', s.choir === 'third' ? 'There are forty one voices in the Moss Choir. The new one is very small, and flat, or early. There is some debate.' : s.choir === 'oom' ? 'You went back to Moss Choir and switched off the box. It took a long time for the first one to sing. It was Oom. He sang the wrong song, and nobody has ever corrected him.' : 'Moss Choir is the loudest village in any world. Oom complains about it every morning, at five, in tune.');
    if (s.route) await card('Juno Azar', 'juno', 'Juno Azar has started a new shelf. It is for worlds where nothing happened. She says it is the best one.');
    if (s.greyHome) await card('The man on the sofa', 'greyopen', 'He fixes things. He does not talk much. On Tuesdays he goes round the numbers with a sack, and gives back the collars.');
    const extraPeople = Object.values(P.worlds).flatMap((w) => Object.entries(w.people).filter(([id, m]) => m.card && !m.dead && m.rel >= 45 && !['ilse', 'pip', 'bram', 'sable', 'oom', 'thessaly', 'juno', 'dot'].includes(id)).map(([, m]) => m)).sort((a, b) => b.rel - a.rel).slice(0, 4);
    const L = ['still sets an extra place. Nobody at the table asks who it is for.', 'tells the story of the hole in the air. In this version you were taller.', 'learned to whistle, badly, and does it at the door every evening, in case.', 'kept what you gave them. It is on the shelf with the good cups.'];
    for (const [i, m] of extraPeople.entries()) { const c = JSON.parse(m.card!) as { n: string; p: string }; await card(c.n, c.p, `${c.n} ${L[i % L.length]}`); }
    await card('Dot', 'dot', 'Dot knew all along. She did not know what she knew, but she knew it. She has bought a bigger pot.');
    if (P.dog) await card('Crumb', 'crumb', 'Crumb no longer looks up the road. She looks at the ring, and she thumps her tail, because that is where people come from.');
    if (end === 'stay') { await tell('On the four hundred and thirteenth day, somebody knocks.'); await tell(`It is not a polite knock. "${P.name}! Your lights have been on for a YEAR!" Behind Dot, there are quite a lot of people. One of them has brought a crowbar. One of them has brought soup.`); await tell('It turns out that a door can be held shut from both sides at once. It only needs enough hands. You are so stiff that they have to help you up.'); P.clock += 413 * S.DAY; }
    await G.ui.picture(P.dog ? 'c_home' : 'c_empty', P.dog ? ['It is a Tuesday. It is not raining.', 'You take the long way home.', 'There are nine hundred and ninety-nine million, nine hundred and ninety-nine thousand, nine hundred and ninety-nine numbers left. You have promised to ring them.'] : ['It is a Tuesday. It is not raining.', 'You wash the bed, and you put it back where it goes. Somewhere there is a dog who has been told to stay.', 'There are nine hundred and ninety-nine million, nine hundred and ninety-nine thousand, nine hundred and ninety-nine numbers left. You have promised to ring them.']);
    await G.ui.picture('title', ['MULTIVERSE EXPLORER', { answered: 'Ending: The Answered', walk: 'Ending: The Long Walk Home', stay: 'Ending: Four Hundred and Thirteen' }[end]!, `Worlds visited: ${Object.keys(P.worlds).filter((k) => Number(k) >= 0).length}. People helped: ${P.helped}. Friends: ${S.friends(P)}.`, 'For Biscuit. Good dog.']);
    s.dotHere = 1; message('after1'); message('after2'); s.relight = 1; S.give(P, 'anchor', 1);
    enterGarage(280, 230); music('garage');
    G.persist();
    await G.ui.fade(false);
  });
  G.ui.banner('Home', 'The dial still works');
  log('It is over, and the dial still works. Some of the quiet worlds are only waiting to be answered.');
}

// ---- hooks -----------------------------------------------------------------------------------------------------------
G.hooks.kill.push((a) => {
  const s = st();
  if (a.def?.id === 'wyrm' && G.seed === ARCHIVE) { s.wyrm = 1; log('Killed the Glass Wyrm. Juno\'s reading lens was still in it.'); G.toast('You found Juno\'s reading lens', 5); }
  // These three do not die from a blow. What happens to them is decided in words.
  if (a.tag === 'final' || a.tag === 'greyboss' || a.tag === 'greylast') { a.dead = false; a.gone = false; a.hp = 1; a.act = 'idle'; }
});
void kill; void later; void EV; void dist;
export function tickAfter(dt: number): void {
  const s = st();
  if (G.kind === 'garage' && s.greyFight && !G.busy && !G.dead) { const b = G.actors.find((a) => a.tag === 'greyboss'); if (b && b.hp < b.maxHp * 0.4) { void benchEnd(b); return; } }
  tickSiege(dt); tickZero(dt);
}
export function goalAfter(): { text: string; seed?: number; at?: () => Spot } | null {
  const s = st(), A = G.save.act;
  if (A === 3) {
    if (!s.benchTalk) return s.greyFight ? { text: 'Beat the man in grey' } : { text: 'Somebody is in your garage. Go home.' };
    if (s.siege && G.seed === HOLLOW) return { text: siegeLine(), at: () => room('clinic') };
    return { text: G.seed === HOLLOW ? 'Find Dr. Maren in the clinic' : 'Pip needs you. Dial seed 3', seed: 3, at: () => (G.seed === HOLLOW ? whereIs('ilse') : undefined) };
  }
  if (A === 4) {
    if (!s.route) {
      if (G.seed !== ARCHIVE) return { text: 'Find Juno Azar at seed 2600', seed: ARCHIVE };
      if (!s.juno) return { text: 'Find Juno Azar', at: () => whereIs('juno') };
      return s.wyrm ? { text: 'Take the lens back to Juno', at: () => whereIs('juno') } : { text: 'Kill the Glass Wyrm and get the reading lens', at: () => (G.kind === 'world' ? G.map.pois.find((p) => p.kind === 'den') : exit()) };
    }
    const n = Object.values(G.save.worlds).filter((w) => Object.values(w.people).some((q) => q.anchor && !q.dead)).length, side = s.six ? 'Six worlds will answer.' : `Friends who will answer: ${n} of 6 worlds.`;
    return G.save.up.null ? { text: `Dial his home: ${G.save.zero}. ${side}`, seed: G.save.zero } : { text: `Build the Null Stabilizer at your bench. ${side}` };
  }
  if (A === 5 && !s.ending && G.seed !== G.save.zero) return { text: `Go back to his home: ${G.save.zero}`, seed: G.save.zero };
  if (A === 5 && !s.ending) return s.zeroStage === 'grey' ? { text: 'Beat him' } : s.zeroStage === 'quiet' ? { text: 'Answer it' } : { text: 'Find him', at: () => (G.kind === 'interior' ? prop('him') : room('garage')) };
  return null;
}
export { GARAGE, stroll };

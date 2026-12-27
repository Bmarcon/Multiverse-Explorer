// The other four: something that drinks light, Ott's old partner, a man with somebody's rain, and two people under two clocks.
import { G } from '../../game/game.ts';
import * as S from '../../game/state.ts';
import { STORY, type Topic } from '../../game/talk.ts';
import { Actor } from '../../game/actor.ts';
import { CITADEL } from '../../game/places.ts';
import type { Prop } from '../../world/map.ts';
import type { Person } from '../../world/people.ts';
import { isAuthored, profile, type Weather, type WorldProfile } from '../../world/profile.ts';
import { M, by, cast, hero, log, look, pick, scene, tell, wait } from '../lib.ts';
import { by2, foot, lay, onWay, site, stand } from '../mysteries/lib.ts';
import { LAMP, begin, fighting, shine } from './foes.ts';
import { akin, close, find, five, five_, jot, knows, live, n, number, page, plain, rec, target, town, turn, wrong, type Hunt, type Rec } from './lib.ts';

type P2 = { x: number; y: number };
const still = { still: true } as const;
const nook = (k = 0.45, gap = 60): P2 => onWay(k, gap);

// ---- Lights Out ----------------------------------------------------------------------------------------------------------------
let lamps: Prop[] = [], field: P2 | null = null, dusk = 0;
/** Bright, with nobody in it to mind. */
export const bright = (p: WorldProfile): boolean => p.people === 0 && !p.hush && (p.biome === 'crystal' || p.law === 'noon');
let behind: Actor | null = null;
export const lamp: Hunt = {
  id: 'lamp', title: 'Lights Out', who: 'the Lamp-Eater', art: 128, pay: 360, by: 'The lamplighters',
  poster: 'THE LAMP-EATER. Nine streets so far. It isn’t after you, or anyone else. It’s after the lights. Bring matches.',
  fits: (s) => S.renown(s) >= 2,
  plan: (r) => { r.d.a = number('lamp', 0, (p) => p.law === 'night' && town(p)); jot([n(r, 'a')], 'The lamps are going out.'); },
  town: (r) => n(r, 'a'), about: 'the Lamp-Eater',
  said: () => [
    { k: 'drank', t: ['It sat down on the one outside ours, as gentle as anything. It put its feet round it.', 'And then the light drained away, like a drink going down. The oil was all still there. I checked.'] },
    { k: 'lane', t: ['It’s had every lamp in our lane as well. I saw it. It had all four. Horrible, it was.', 'You couldn’t have stopped it. Nobody could have.'], lie: { by: 'thumb', ask: '“There’s a thumbprint on the wick.”', t: ['…How big?', 'I put them out. All four. I thought, if there aren’t any lights, it’ll go somewhere else.', 'And it did. It went to my nan’s. She had a candle in.'], k: 'snuffed' } },
    { k: 'dust', t: ['I hit it with a broom. The broom went straight in, up to here, and came out grey.', 'It’s all dust, until it settles. It only settles when it’s feeding.'] },
  ],
  none: ['I keep mine under a bucket. It’s a good lamp. It’s a very well lit bucket.', 'We’ve all been going to bed early. There’s only so much sleeping you can do.'],
  notes: {
    drank: 'It doesn’t take the oil. It takes the light.', dust: 'It’s all dust, until it settles on something bright.', furred: 'A lamp it’s been at. It’s full of oil, and the glass is furred up with grey dust.', thumb: 'One of the lamps in the lane was pinched out. There’s a thumbprint. There’s no dust on it.',
    lane: 'Somebody saw it take the four lamps in the lane.', snuffed: 'It never took the ones in the lane. It goes where there’s light, so somebody put them out, and it went round to their nan’s.', follow: 'It follows me, if I’m carrying a lamp. It wants somewhere bright, with nobody in it to mind.', hintc: 'Crystal country lights itself, all night, for nobody.',
  },
  goal: (r) => (n(r, 'lead') ? 'Lead it somewhere bright, with nobody in it' : knows(r, 'drank') || knows(r, 'furred') || knows(r, 'dust') ? 'Light the four lamps in the field, and wait' : 'Ask about the lamps'),
  at: (r) => (n(r, 'lead') ? (r.d.hint ? n(r, 'hint') : undefined) : n(r, 'a')),
  spot: (r) => (n(r, 'lead') ? undefined : lamps.find((q) => !q.n) ?? field ?? undefined),
  lay: (r, h) => {
    lamps = []; field = null; dusk = 0; behind = null; if (r.done) return;
    if (n(r, 'lead')) {
      const p = G.prof!; behind = new Actor('folk', 'bigmoth', G.player.x - 60, G.player.y + 30); behind.mode = 'script'; behind.hover = 26; behind.r = 20; behind.maxHp = behind.hp = 100; G.actors.push(behind);
      if (h !== n(r, 'a') && !bright(p) && !r.been?.includes(h)) { r.been = [...(r.been ?? []), h].slice(-S.BEEN_MAX); r.d.tries = n(r, 'tries') + 1; G.toast(p.people ? 'Too many people. It stays close to your lamp' : 'Not bright enough. It stays close to your lamp', 128); if (n(r, 'tries') >= 2 && !r.d.hint) { const q = number('lamp', 5, (w) => bright(w) && w.biome === 'crystal' && !w.law, []); r.d.hint = q; find(r, 'hintc'); jot([q], 'Crystal country, with nobody in it.'); } }
      return;
    }
    if (h !== n(r, 'a')) return;
    const c = site(300, 220, 0.62); field = c;
    for (const [dx, dy] of [[-110, -56], [110, -56], [-110, 60], [110, 60]] as const) { const q: Prop = lay(LAMP, by2(c, dx, dy), { bw: 10, bh: 8, kind: 'use' }, async () => { if (q.n) { await tell('It’s lit. You can hear it hiss.'); return; } G.sfx('burn', q.x, q.y); shine(q, true); }); shine(q, false); lamps.push(q); }
    const d = nook(0.3); lay(LAMP, d, { label: 'A dead lamp', bw: 10, bh: 8, alpha: 0.7 }, async () => { await tell('It’s full of oil. The wick’s hardly been used. The glass is furred all over with something grey, and when you touch it your fingers sparkle.'); find(r, 'furred'); });
    const e = by2(d, 76, 26); lay(LAMP, foot(e.x, e.y), { label: 'Another dead lamp', bw: 10, bh: 8, alpha: 0.7 }, async () => { await tell('This one’s clean. The wick’s been pinched. There’s a thumbprint in the soot, a small one, and a bit of jam.'); find(r, 'thumb'); });
  },
  tick: (r, dt) => {
    if (r.done || G.kind !== 'world') return;
    if (behind && n(r, 'lead')) {
      const p = G.player, d = Math.hypot(p.x - behind.x, p.y - behind.y); behind.t += dt; behind.hover = 26 + Math.sin(behind.t * 2) * 5; if (d > 64) { const v = Math.min(170, d); behind.x += ((p.x - behind.x) / d) * v * dt; behind.y += ((p.y - behind.y) / d) * v * dt; behind.fx = Math.sign(p.x - behind.x) || 1; } behind.moving = true; behind.moveT += dt;
      if (bright(G.prof!) && !G.busy && !G.inCombat() && Math.hypot(p.x - G.map.spawn.x, p.y - G.map.spawn.y) > 130) { void settle(r); }
      return;
    }
    if (field && !fighting() && lamps.length && lamps.every((q) => q.n === 1)) { if ((dusk += dt) > 1.6) { dusk = 0; G.toast('Something’s in front of the stars', 128); G.sfx('hollow'); begin('bigmoth', field.x, field.y - 150, { lamps }); } } else dusk = 0;
  },
  held: async (r, a) => {
    a.mode = 'script'; await scene(async () => {
      look(a); await tell('It comes down in the middle of the four lamps and folds itself up. It’s about the size of a cart. It’s looking at the nearest light the way you’d look at a fire, on a cold night, through somebody’s window.');
      const c = await pick([{ t: 'Pick up a lamp, and hold it out', tag: 'heart' }, { t: 'Finish it', tag: 'fight' }]);
      if (c === 0) { await tell('It gets up. It’s very careful. It puts one foot on your sleeve, and it doesn’t weigh anything at all.'); await hero('Come on, then. Let’s find you somewhere.'); r.d.lead = 1; find(r, 'follow'); a.gone = true; lamps = []; field = null; behind = new Actor('folk', 'bigmoth', a.x, a.y); Object.assign(behind, { mode: 'script', hover: 26, r: 20, maxHp: 100, hp: 100 }); G.actors.push(behind); log('I’m being followed by a very large moth. It only wants somewhere with the lights on.'); G.persist(); }
      else { G.sfx('kill'); await tell('It goes out. There’s no other way to put it. All the light it ever swallowed pours out at once, and for a second you can see the whole country to its edges.'); await tell('Then it’s only four lamps in a field.'); a.gone = true; G.save.kills++; close(r, 'dead'); log('The Lamp-Eater’s dead. There was nine streets’ worth of light in it. You could see for miles.'); }
    });
  },
  report: { led: ['You LED it? Where to?', 'I’ll put “moved on”. I’ve got a box for “moved on”. I’ve never used it before.'], dead: ['Good. That’s nine streets that’ll sleep tonight.', 'My cleaner says please wipe your sleeves. The dust won’t come out. It’s quite pretty.'] },
  ends: { led: 'It’s somewhere with the lights on all night and nobody to mind.', dead: 'The lamps are lit. There’s nothing in front of the stars.' },
  after: { led: { card: 'LAMPS LIT, all nine streets. If you see something big and soft go over, very high up, that’s nothing to do with us. Wave if you like.', say: ['We’ve got our lamps back! I’ve put a spare one on the roof. In case it’s passing.', 'It had its feet on my windowsill once. I didn’t say. It was sort of polite.'] }, dead: { card: 'LAMPS LIT, all nine streets. Anybody whose washing has gone sparkly, it’s that. Sorry.', say: ['The lamps are lit. There’s dust on everything, and it glitters. My nan won’t have it swept up.', 'It’s gone, then. I’ve taken the bucket off my lamp. It looks very bright.'] } },
};
async function settle(r: Rec): Promise<void> {
  if (G.busy || r.done || !behind) return; const a = behind; behind = null;
  await scene(async () => {
    look(a); await tell(G.prof!.biome === 'crystal' ? 'It stops. All round you the ground’s glowing by itself, pink and blue, right out to the horizon, and nobody’s ever asked it to.' : 'It stops. The sun’s straight overhead. It’s been straight overhead since there was a sun.');
    await tell('It lets go of your sleeve, one foot at a time.'); G.sfx('level'); for (let i = 0; i < 26; i++) G.addFx({ x: a.x + (Math.random() - 0.5) * 60, y: a.y - 30, vx: (Math.random() - 0.5) * 60, vy: -30 - Math.random() * 40, dur: 1.4, size: 2, color: '#ffe9a8' });
    await tell('You blow your lamp out. It doesn’t even look round.'); a.gone = true; r.d.home = G.seed; close(r, 'led'); log(`I left the Lamp-Eater in ${G.prof!.name}. It’s bright there, and there’s nobody to mind.`);
  });
}

// ---- The Marshal -----------------------------------------------------------------------------------------------------------------
const teagueP = (x = 0, y = 0): Person => cast('teague', 'Marshal Teague', 'teague', 'guard', ['warm', 'loyal'], 7, { x, y }, -1, { ...still, story: 'teague', title: 'Marshal, retired', likes: ['whisky', 'watch', 'scarf'], pitch: 0.74 });
const VIEW: Record<WorldProfile['landform'], string> = { island: 'an island, one island, where he could see all of it from his bed', valley: 'a valley, and he’d want the bottom of it, out of the wind', river: 'a river. He’d fish it, and he’d put them all back', ring: 'a lake with an island in it, or an island with a lake in it. He could never remember which way round he liked it', archipelago: 'a lot of little islands, and a boat that leaked', plain: 'somewhere flat, so he’d see folk coming and get the kettle on', spiral: 'water that goes round and round. He said it’d be company', delta: 'where a river comes apart. He said it was the only thing he’d ever seen retire gracefully', lakes: 'lakes. More than one. He said one lake was showing off', causeway: 'stepping stones. He’d a bad hip, and he still wanted stepping stones' };
export const marshal: Hunt = {
  id: 'teague', title: 'The Marshal', who: 'Marshal Teague', art: 53, pay: 300, by: 'The county',
  poster: '(This one’s pinned up with its face to the wall.) MARSHAL E. TEAGUE. Walked out of the county lock-up, and took the door with him.',
  fits: (s) => !!s.story.nine && S.renown(s) >= 4 && Object.values(s.hunts ?? {}).filter((q) => q.done).length >= 2,
  plan: (r) => { five(r, 'teague', (p) => p.people < 5 || town(p), { first: (p) => p.biome === 'frost' }); },
  ask: (r, a, say) => {
    const id = a.person?.id, out: Topic[] = [], done = !!r.done; if (G.kind !== 'citadel' || done) return out; const magda = !M(CITADEL, 'magda').dead;
    const photo = async () => { await tell('It’s a photograph. Two men, up to their knees in snow, with one pair of gloves between them. One of them’s Ott. He’s laughing. You’ve never seen him do that. It changes his whole face.'); await tell('On the back it says, “Best week of my life. E.T.”'); find(r, 'photo'); };
    if (id === 'ott') {
      if (!knows(r, 'list')) out.push({ t: 'Who’s this, facing the wall?', tag: 'quest', run: async () => { await say('Leave that.'); await say('Emmett Teague. He was the marshal. I was the one who held his coat. Nineteen years.', 45); await say('The county sends me sightings. There’s five this year. I’ve filed them. I haven’t read them.'); find(r, 'list'); jot(five_(r), 'A sighting of Marshal Teague.'); await say('He hated the cold. Don’t bother with anywhere cold.'); find(r, 'cold'); } });
      else if (knows(r, 'photo') && !knows(r, 'told')) out.push({ t: '“That’s snow. In the photograph.”', tag: 'heart', run: async () => { await say('Who gave you that?'); await tell('He holds it by the edges.'); await say('He loved the cold. He’d stand in it with his hat off. I told you wrong, and I did it on purpose.', 45); await say('If you find him, you’ll have to bring him in. And I’ll have to write it down. I’ve been putting it off.'); await say('Go on. You’d better. Ask him why he took the door.'); find(r, 'told'); } });
      else out.push({ t: 'About Marshal Teague', tag: 'ask', run: async () => { await say(knows(r, 'told') ? 'Somewhere cold. He’ll have his hat off.' : 'Nowhere cold. I said.'); } });
    }
    if (id === 'magda' && knows(r, 'list')) out.push({ t: 'Did you know Marshal Teague?', tag: 'ask', run: async () => { if (knows(r, 'photo')) { await say('He used to eat at our house. He washed up. Ott’s never washed up in his life.'); return; } await say('Emmett? He ate at ours every Sunday. He washed up. What’s my brother told you?'); await hero('That he hated the cold.'); await say('Did he.'); await tell('She goes to the back, and she’s gone for a bit.'); await photo(); await say('I took that. You ask him about that.'); } });
    if (id === 'nine' && knows(r, 'list')) { out.push({ t: 'Did you ever register a Marshal Teague?', tag: 'ask', run: async () => { await say('Teague, E. Forty-one arrivals. Under “Reason for visit” he has always written “Nosiness”.'); await say(`Under “Where do you hope to settle?” he has written: ${VIEW[target(r).landform]}.`); find(r, 'view'); await say('It is a very small box. He has gone round the edge.'); if (!magda && !knows(r, 'photo')) { await say('He also left this, in lieu of a passport.'); await photo(); } } }); }
    return out;
  },
  notes: { list: (r) => page(r), cold: 'Ott says he hated the cold.', photo: 'A photograph of the two of them in the snow. “Best week of my life.”', told: 'Ott told me wrong on purpose. He loved the cold.', view: (r) => `Where he always meant to settle: ${VIEW[target(r).landform]}.`, door: 'He took the door off so nobody could be shut behind it. Half the people in there had been sold to the county by contract, and the paperwork was Ott’s.' },
  goal: (r) => (knows(r, 'door') ? 'Decide about Marshal Teague' : !knows(r, 'list') ? 'Ask Ott about the poster facing the wall' : knows(r, 'told') && knows(r, 'view') ? 'Work out which sighting was him' : 'Ask about Teague at the Citadel. Somebody’s got it wrong'),
  at: (r) => (knows(r, 'door') || r.d.met ? n(r, 't') : knows(r, 'told') && knows(r, 'view') ? undefined : CITADEL),
  spot: (r) => (G.kind === 'citadel' ? (!knows(r, 'list') || knows(r, 'photo') && !knows(r, 'told') ? G.person('ott') : !knows(r, 'view') ? G.person('nine') : G.person('magda')) : G.person('teague')),
  lay: (r, h) => {
    if (r.done === 'left' && h === n(r, 't') || !r.done && h === n(r, 't')) { const c = site(300, 220, 0.6); lay('lm_tent', by2(c, -100, -56), { kind: 'landmark', bw: 60, bh: 24 }); lay('pr_myst_15', by2(c, 96, -40), { label: 'A cell door', bw: 34, bh: 10 }, 'It’s standing up by itself in the snow. He’s put a hook on it, and there’s a coat on the hook. It’s the only door for miles, and it isn’t shut.'); lay('pr_common_4', by2(c, 0, -50), { bw: 20, bh: 10, light: { r: 90, c: '#ffb45e', dy: -10, flicker: true } }); stand(teagueP(), foot(c.x + 24, c.y + 10)); }
    else wrong(r, h, 'It wasn’t him they saw here');
  },
  held: async (r, foe) => {
    const a = turn(foe, teagueP()), say = by(a);
    await scene(async () => {
      look(a); await say('That’ll do. That’ll do! My hip’s gone.'); await tell('He sits down on a box, and puts his hat back on, and then he takes it off again.'); await say('You’re from Ott. How is he? Is he eating?');
      await hero('He said to ask you why you took the door.'); await say('He knows why.', 45); await say('Half the people in that lock-up hadn’t done anything. Someone had bought a contract on them, someone had collected them, and it all had the right stamp. I looked at the stamp. It was Ott’s.'); await say('He didn’t know. He’d stopped reading the contracts. You do, after a while. So I took the door off. I thought that would be quicker than arguing.'); find(r, 'door'); r.d.met = 1; await judge(r, a);
    });
  },
  report: { ott: ['He’s eating my lunch.', 'I read them all now. Every one, before I pin it up. It takes me half the night. He does the washing up.', 'Here. It’s the county’s money. Don’t tell them what it’s for.'], left: ['That’s his star.', 'He’s not coming back for it, then.', '…Was his hat off?', 'Yes. It would be.'], in: ['He came quietly. He’s in the end cell. He asked me where the door was.', 'I said you’ve got it, Emmett. He laughed. I went and stood in the yard for a while.'] },
  ends: { ott: 'He’s at the Citadel. Ott reads everything twice now, once out loud.', left: 'He’s somewhere cold with his hat off, and his star’s in Ott’s drawer.', in: 'He’s in the end cell. Ott leaves it on the latch.' },
  after: { ott: { card: 'BOUNTY OFFICE. All contracts will now be READ before posting. This may take a day or two. — O. Kroll. (He means it. — E. Teague)', say: [] }, left: { card: 'The county’s withdrawn the matter of the door. They’ve bought a curtain.', say: [] }, in: { card: 'COUNTY LOCK-UP: new door wanted. Anybody tendering, please see Mr Kroll, who will talk you out of it.', say: [] } },
  people: (r) => (r.done === 'ott' ? [teagueP()] : []),
};
async function judge(r: Rec, a: Actor): Promise<void> {
  const say = by(a), c = await pick([{ t: '“Come back and tell him that.”', tag: 'heart' }, { t: '“I didn’t find you.”', tag: 'talk' }, { t: '“I’ve still got to bring you in.”', tag: 'fight' }], 'What happens to Marshal Teague?');
  if (c === 0) { await say('To his face? He’ll only file it.'); await hero('He’s kept a photograph.'); await say('The one with the gloves?', 47); await tell('He looks at the snow for a while.'); await say('I’ll get my door.'); G.ui.endTalk(); await G.ui.fade(true); a.gone = true; await tell('Ott looks up, and says there’s a queue. Then he sees the hat.'); await tell('Neither of them says anything that you’d want to write down. After a bit, Ott gets a second chair out from behind the board. It’s got a cushion on it. It’s been there the whole time.'); await G.ui.fade(false); close(r, 'ott'); log('Emmett Teague’s come in, by himself, carrying a door. Ott had kept his chair.'); }
  else if (c === 1) { await say('You’re a worse liar than he is.', 44); await say('Give him this. He’ll say he doesn’t want it. Put it down somewhere he’ll find it.'); await tell('It’s a star. The points have all been worn round.'); close(r, 'left'); log('I didn’t find Marshal Teague. He sent his star.'); }
  else { await say('Course you have. That’s what I’d have said.'); await say('Would you carry the door? It’s my hip.'); G.ui.endTalk(); await G.ui.fade(true); a.gone = true; await tell('You carry the door. He tells you about a fish the whole way.'); await G.ui.fade(false); close(r, 'in'); log('I brought Marshal Teague in. He’d told me the truth, and I brought him in.'); }
}
STORY.teague = {
  safe: true, plain: true,
  before: async (a) => {
    const r = live('teague'), say = by(a); if (!r) return undefined;
    await scene(async () => {
      look(a); if (knows(r, 'door')) { await say('Made your mind up? I’ve got soup on.'); await judge(r, a); return; }
      await say(r.d.fought ? 'Back for another go? Good. It’s been dull.' : 'Mind the door. There isn’t a wall round it. I just like people to knock.'); const c = await pick([{ t: '“Marshal Teague? I’ve got a poster.”', tag: 'fight' }, { t: '“Just passing.”', tag: 'bye' }]); if (c) { await say('Nobody’s just passing. There’s nothing on the other side of my door. Have some soup.'); return; }
      await say('Then we’d better do it properly. I’ll tell you where I’m going to shoot, and you be somewhere else. I’ve never seen the point of surprising people.'); r.d.fought = 1; begin('teague', a.x, a.y, { from: a });
    });
    return 'end';
  },
  greet: () => (rec('teague')?.done === 'left' ? ['You’ve still not found me, then. Sit down. I’ve got soup.'] : ['He’s read me nine contracts this morning. Two of them turned out to be shopping lists.', 'I hung the door up. It’s between his desk and mine. We leave it open.', 'We’re going to the snow in the spring. He’s said he’ll bring his own gloves.'])[S.day(G.save) % (rec('teague')?.done === 'left' ? 1 : 3)],
  topics: (a) => [{ t: 'What was the best week?', tag: 'talk', run: async () => { await by(a)('We were after a man who’d stolen a sledge. We never caught him. We had to walk back.'); await by(a)('One pair of gloves. We took turns. He’ll tell you it was a disaster.', 44); } }],
};

// ---- Fair Weather ------------------------------------------------------------------------------------------------------------------
const galeP = (x = 0, y = 0): Person => cast('gale', 'Professor Gale', 'gale', 'scholar', ['curious', 'proud'], 4, { x, y }, -1, { ...still, story: 'gale', title: 'Collector', likes: ['tea', 'book', 'lens'], pitch: 1.12 });
const WX: Partial<Record<Weather, string>> = { rain: 'rain', snow: 'snow', fog: 'fog', leaves: 'leaves', petals: 'petals', embers: 'embers', bubbles: 'bubbles', motes: 'lights' };
const RARE: Weather[] = ['petals', 'bubbles', 'leaves', 'embers', 'motes'], NEXT: Partial<Record<Weather, string>> = { petals: 'Petals, falling. (For the kitchen window.)', bubbles: 'Bubbles, rising. (Will need a longer tube.)', leaves: 'Leaves, falling, assorted. (Mother says red.)', embers: 'Embers. (ASBESTOS JAR.)', motes: 'Little lights that don’t land. (Don’t shake.)' };
const HILL: Record<WorldProfile['landform'], string> = { island: 'one island, with a shore all the way round it', valley: 'a good deep valley', river: 'one big river, with two sides to it', ring: 'a lake in a ring', archipelago: 'islands, a lot of little ones', plain: 'flat country', spiral: 'water going round in a spiral', delta: 'a river that ends in a lot of fingers', lakes: 'lakes. Plenty of lakes', causeway: 'stepping stones, all the way across' };
const wx = (r: Rec): string => WX[profile(n(r, 'a'), G.save.zero).weather] ?? 'weather';
export const gale: Hunt = {
  id: 'gale', title: 'Fair Weather', who: 'Professor Gale', art: 56, pay: 340, by: 'A whole town, with their hats on for nothing',
  poster: 'STOLEN: one (1) weather. It was here on Tuesday. The thief had a coat full of jars.',
  fits: (s) => S.renown(s) >= 2,
  plan: (r) => { five(r, 'gale', (p) => RARE.includes(p.weather) && (p.people < 4 || town(p)), { of: (p) => p.weather, kin: (a, b) => a === b }); r.d.a = number('gale', 9, (p) => town(p) && ['rain', 'snow', 'fog'].includes(p.weather), five_(r)); jot([n(r, 'a')], 'Their weather’s been stolen.'); },
  town: (r) => n(r, 'a'), about: 'the weather',
  said: (r) => [
    { k: 'hill', t: [`He asked me the way to somewhere. Not here. He wanted ${HILL[target(r).landform]}.`, 'I said we haven’t got that here. He said no, he knew, he only wanted to say it to somebody.'] },
    { k: 'cork', t: ['I saw him do it. He got the cork in his teeth, and he held the jar up, and he stood there.', 'I could’ve knocked him over with a turnip. He can’t do a thing while he’s got that cork in his teeth.'] },
    { k: 'mother', t: ['He was ever so polite. He asked if anybody’d miss it.', 'I said miss what? And he said it was for his mother.'] },
  ],
  none: ['I’ve had my umbrella up since Tuesday. I don’t like to take it down.', 'It’s the ducks I feel sorry for.'],
  notes: { hill: (r) => `He was asking the way to ${HILL[target(r).landform]}.`, cork: 'He can’t do anything while he’s got a cork in his teeth.', mother: 'He says it’s for his mother.', shop: (r) => `His shopping list. Everything’s crossed off but one: “${NEXT[target(r).weather]}”`, list: (r) => page(r), jar: (r) => `I’ve got the ${wx(r)} from ${n(r, 'a')}, in a jar. It’s heavier than you’d think.` },
  goal: (r) => (n(r, 'jar') ? 'Take the jar back, and take the cork out' : knows(r, 'list') ? 'Work out where he’s gone for the last one' : 'Look at what he left, and ask who saw him'),
  at: (r) => (n(r, 'jar') ? n(r, 'a') : r.d.met ? n(r, 't') : knows(r, 'list') ? undefined : n(r, 'a')),
  lay: (r, h) => {
    if (h === n(r, 'a') && !r.done) {
      G.prof = { ...G.prof!, weather: 'clear' };
      const at = nook(0.5); lay(n(r, 'jar') ? 'pr_myst_16' : 'pr_extra_4', at, n(r, 'jar') ? { label: 'A good place to take a cork out', floor: true } : { label: 'What he left behind', bw: 40, bh: 14 }, async () => {
        if (n(r, 'jar')) { await uncork(r); return; }
        await tell('Straw, and string, and about forty corks. There’s a list. SNOW, crossed off. FOG, crossed off. THUNDER, crossed off twice. RAIN, crossed off, and underlined, and “at last!!” There’s only one left on it.'); await tell(`“${NEXT[target(r).weather]}” On the back there are five numbers, and a sum that’s gone wrong.`); if (find(r, 'shop')) { find(r, 'list'); jot(five_(r), 'From the weather thief’s shopping list.'); }
      });
    } else if (h === n(r, 't') && !n(r, 'jar') && !r.done) { const c = site(280, 200, 0.6); stand(galeP(), foot(c.x, c.y)); } else if (h !== n(r, 'a')) wrong(r, h, 'The weather’s all still here');
  },
  tick: (r) => { if (G.seed === n(r, 'a') && !r.done && G.prof && G.prof.weather !== 'clear') G.prof = { ...G.prof, weather: 'clear' }; },
  held: async (r, foe) => {
    const a = turn(foe, galeP()), say = by(a);
    await scene(async () => {
      look(a); await tell('He sits down in the middle of a lot of corks. It rains on him, only on him, for about four seconds.'); await say('I was so CAREFUL with that one.'); await hero('It isn’t yours.'); await say('No. No, I know. It’s just that we haven’t got any.', 45);
      await say('Where I’m from it’s fourteen degrees. It’s been fourteen degrees since before I was born. It’s never done anything. My mother’s ninety. She asked me what it sounds like, rain on a roof, and I started to tell her, and I thought, I could just fetch it.'); r.d.met = 1;
      const c = await pick([{ t: '“All of it goes back. Today.”', tag: 'fight' }, { t: '“Is there one nobody’d miss?”', tag: 'heart' }]);
      if (c === 0) { await say('Yes. Yes, of course it does.'); await tell('He puts the labels on properly. He’s got lovely handwriting. It takes him an hour, and he tells you what every one of them sounds like.'); r.d.how = 'back'; }
      else { await tell('He goes through his pockets, and holds up a very small jar, with something grey going round in it.'); await say('This one was over a car park. It was half past four on a Sunday. Nobody was even in it.'); await hero('Take her that one.'); await say('It’s only drizzle.'); await hero('Has she ever had drizzle?'); await tell('He puts it in his top pocket, and buttons the pocket.'); r.d.how = 'one'; }
      r.d.jar = 1; find(r, 'jar'); await say(`That’s theirs. ${profile(n(r, 'a'), G.save.zero).name}. You hold it over your head and you pull. Don’t use your teeth. I’ve lost two.`); G.ui.endTalk(); await tell('He bows, picks up his corks, and goes.'); a.gone = true; G.persist();
    });
  },
  report: { back: ['The weather’s back on. They’ve sent the money, and it’s soaking wet.', 'I’m told the Professor’s posting the rest back himself. There’s a sandstorm in my in-tray. Watch your eyes.'], one: ['It’s back, they say. All of it?', 'You look like you’ve got something to tell me. No, I didn’t ask. It’s drizzle. Who’d report a missing drizzle?'] },
  ends: { back: 'Everybody’s got their own weather back. He sent each one with a note, saying what he’d liked about it.', one: 'Everybody’s got their weather back, except for one car park. He says she had the window open all night.' },
  after: { back: { card: 'To whoever sent back our fog: thank you. We’d stopped looking at it.', say: ['It’s back! Everybody went out and stood in it. The vicar took his shoes off.', 'I’d never have thought I’d miss it. I’ve left a bucket out, just for the noise.'] }, one: { card: 'LOST, from above a car park, one drizzle. Not wanted back. Just wondered where it went.', say: ['It’s back! Everybody went out and stood in it. The vicar took his shoes off.', 'He sent us a card. It’s from his mother. It says, “So THAT’S what it’s for.”'] } },
  people: (r) => (r.done === 'one' ? [galeP()] : []),
};
async function uncork(r: Rec): Promise<void> {
  await tell(`You hold the jar over your head, and you pull. For a moment nothing happens. Somebody’s stopped to look. Somebody else has stopped to look at them.`); G.sfx('catch'); G.prof = G.profile(G.seed); await wait(0.8); G.sfx('level');
  await tell(`Then it’s everywhere. All the ${wx(r)} there ever was. All along the street the doors are opening, and nobody’s got a hat on.`); for (const a of G.actors) if (a.person && !a.dead && !a.gone) a.emote(44, 2.4);
  close(r, String(r.d.how ?? 'back')); log(`I let the ${wx(r)} out in ${G.prof!.name}. It went up like it knew where it lived.`);
}
STORY.gale = {
  safe: true, plain: true,
  before: async (a) => {
    const r = live('gale'), say = by(a); if (!r) return undefined;
    await scene(async () => {
      look(a); await say(r.d.fought ? 'Oh, it’s you. Mind the thunder, it’s only just settled.' : 'Shh! You’ll frighten it.'); if (!r.d.fought) await tell('He’s holding up an empty jar, and looking at the sky with his head on one side.');
      const c = await pick([{ t: `“There’s a town wants its ${wx(r)} back.”`, tag: 'fight' }, { t: 'Leave him to it', tag: 'bye' }]); if (c) return; r.d.fought = 1; await say('It’s going to a very good home!'); await tell('He backs away. He’s got a great many pockets, and they’re all rumbling.'); begin('gale', a.x, a.y, { from: a });
    });
    return 'end';
  },
  greet: () => ['She had it on again last night, the drizzle. She likes it with the radio on.', 'I don’t collect any more. I just stand in it, like everybody else. It’s marvellous. It’s free!', 'Do you know what mother said? She said, “It’s smaller than I thought, and there’s more of it.”'][S.day(G.save) % 3],
  topics: (a) => [{ t: 'What’s the best one?', tag: 'talk', run: async () => { await by(a)('The moment just before. When it all goes quiet and somebody says, “Here it comes.” I never managed to get that one in a jar.', 44); } }],
};

// ---- Two of a Kind -----------------------------------------------------------------------------------------------------------------
const dorritP = (x = 0, y = 0): Person => cast('dorrit', 'Dorrit Vane', 'farmerw', 'baker', ['proud', 'warm'], 2, { x, y }, -1, { ...still, story: 'dorrit', title: 'Waiting', likes: ['tea', 'scarf', 'bread'], pitch: 1.08 });
const hobP = (x = 0, y = 0): Person => cast('hob', 'Hob Vane', 'farmerm', 'tinker', ['timid', 'warm'], 2, { x, y }, -1, { ...still, story: 'hob', title: 'Waiting', likes: ['tea', 'watch', 'stew'], pitch: 0.88 });
/** Two towns whose numbers are the same but for one digit. */
const twin = (p: WorldProfile): number | undefined => { for (let i = 1; i < 4; i++) for (let d = 0; d < 10; d++) { const v = Number(String(p.seed).slice(0, i) + d + String(p.seed).slice(i + 1)); if (v !== p.seed && !isAuthored(v) && !G.save.worlds[v]) { const q = profile(v, G.save.zero); if (town(q) && plain(q) && q.danger <= 8 && !akin(q.biome, p.biome)) return v; } } return undefined; };
const both = (r: Rec): boolean => knows(r, 'stubA') && knows(r, 'stubB') && knows(r, 'dorrit') && knows(r, 'hob');
export const vane: Hunt = {
  id: 'vane', title: 'Two of a Kind', who: 'the Vanes', art: 44, pay: 150, by: 'Each other',
  poster: 'MISSING, or possibly WANTED: Hob Vane. Has my ring. D. Vane. — And under it, in different ink: MISSING, or possibly WANTED: Dorrit Vane. Has my ring. H. Vane.',
  fits: (s) => !!s.story.wait && S.renown(s) >= 1,
  plan: (r) => { r.d.a = number('vane', 0, (p) => town(p) && twin(p) !== undefined); r.d.b = twin(profile(n(r, 'a'), G.save.zero))!; jot([n(r, 'a'), n(r, 'b')], 'One of the Vanes is here.'); },
  notes: {
    dorrit: (r) => `Dorrit Vane’s in ${n(r, 'a')}. She says he took her ring and went. She’s been under that clock every day at half past four.`, hob: (r) => `Hob Vane’s in ${n(r, 'b')}. He says she took his ring and went. He’s been under that clock every day at half past four.`,
    swap: 'He says they swapped rings that morning, for luck. She never mentioned it.', stubA: (r) => `Her ticket: ${n(r, 'a')}, one way. Under the clock, half past four.`, stubB: (r) => `His ticket: ${n(r, 'b')}, one way. Under the clock, half past four.`, owned: 'She’s owned up. Nobody took anything. They swapped.',
  },
  goal: (r) => (both(r) ? 'Tell one of the Vanes' : !knows(r, 'dorrit') && !knows(r, 'hob') ? 'Talk to Dorrit Vane, and to Hob Vane' : 'Hear both sides, and look at both tickets'),
  at: (r) => (!knows(r, 'dorrit') || !knows(r, 'stubA') ? n(r, 'a') : !knows(r, 'hob') || !knows(r, 'stubB') ? n(r, 'b') : G.seed === n(r, 'b') ? n(r, 'b') : n(r, 'a')),
  spot: () => G.person('dorrit') ?? G.person('hob'),
  lay: (r, h) => {
    const A = n(r, 'a'), B = n(r, 'b'); if (h !== A && h !== B) return; const her = h === A, c = nook(0.5), gone = !!r.done;
    lay('pr_life_3', c, { label: 'The clock', bw: 22, bh: 12 }, async () => { await tell('It says half past four. It’s said half past four since it was built, by the look of it.'); if (gone) await tell(r.done === 'met' ? (her ? 'Somebody’s put a bench under it. It’s got room for two.' : 'There’s a card stuck in the glass. “GONE TO THE OTHER ONE. H.”') : 'There’s nobody under it.'); });
    if (gone) { if (r.done === 'met' && her) { stand(dorritP(), foot(c.x + 30, c.y + 26)); stand(hobP(), foot(c.x - 30, c.y + 26)); } return; }
    lay('pr_city_5', by2(c, her ? 50 : -50, 10), { label: 'A ticket stub', bw: 0, bh: 0, floor: true }, async () => { await tell(`It’s been folded and unfolded until it’s gone soft. “ONE WAY. ${her ? A : B}.” In pencil: “under the clock, half past 4, don’t be late, I love you.”`); find(r, her ? 'stubA' : 'stubB'); });
    stand(her ? dorritP() : hobP(), foot(c.x, c.y + 32));
  },
  ends: { met: 'They were both there, and both on time. Their tickets were one number out.', rings: 'They’ve each got their own ring back. They’ve each got a number, on a bit of paper, that they haven’t thrown away.' },
  after: { met: { card: 'NO LONGER MISSING: Hob Vane. NO LONGER MISSING: Dorrit Vane. (Both of these are in the same handwriting. There’s an argument about whose.)', say: ['She’s found him! Or he’s found her. They’re telling it two different ways.', 'They still go and stand under that clock. Half past four. I think they like being on time.'] }, rings: { card: 'FOUND: one ring. FOUND: one ring. Thank you. We won’t be needing anything else.', say: ['She’s stopped waiting under the clock. I set my watch by her. I don’t know what time it is.', 'The clock’s got nobody under it. It’s a nice clock. It looks a bit silly.'] } },
};
async function solve(r: Rec, a: Actor): Promise<void> {
  const say = by(a), her = a.person!.id === 'dorrit', he = her ? 'he' : 'she', him = her ? 'him' : 'her', other = her ? n(r, 'b') : n(r, 'a');
  await tell('You put the two tickets next to each other, on your hand. They’re the same, down to the pencil. All but one digit.'); await tell(`${her ? 'She' : 'He'} looks at them for a long time.`); await say(`${He(he)} was there.`, 45); await hero('Half past four. Every day.'); await say('Under the WRONG CLOCK?', 47);
  const c = await pick([{ t: '“Well? It’s one digit.”', tag: 'heart' }, { t: `“I can take ${him} the ring, if you’d rather.”`, tag: 'talk' }], `What do you tell ${her ? 'her' : 'him'}?`);
  if (c === 0) { await say('What’ll I say?'); await hero(`Say ${he}’s late.`); await tell(her ? 'She laughs, and then she’s got to hold on to the clock.' : 'He laughs. He’s got to take his glasses off, and he hasn’t got any glasses on. He just wipes his face for a bit.'); G.ui.endTalk(); await G.ui.fade(true); await tell(`It’s half past four when you get there. It would be. ${her ? 'He’s' : 'She’s'} got ${her ? 'his' : 'her'} back to you.`); await tell(`“You’re late,” says ${her ? 'Dorrit' : 'Hob'}.`); await tell('They swap the rings back. Then they look at them, and they swap them again.'); a.gone = true; await G.ui.fade(false); close(r, 'met'); log('Hob and Dorrit Vane have stopped being missing. It was one digit. It was only ever one digit.'); }
  else { await say(`Yes. That’s… It’s been a long time. ${He(he)}’ll have got used to it.`, 45); await hero('Have you?'); await say(`You’ll tell ${him} I was on time?`); await tell(`You take the one ring to ${other}, and you bring the other one back. Neither of them says much. They both ask what the other one was wearing.`); close(r, 'rings'); log('I’ve taken the Vanes their own rings back. They both asked me the same three questions.'); }
  G.gain('credits', vane.pay * 2); r.d.paid = 1; G.persist();
}
const He = (t: string): string => t[0]!.toUpperCase() + t.slice(1);
STORY.dorrit = {
  safe: true, plain: true,
  before: async (a) => {
    const r = live('vane'), say = by(a); if (!r) return undefined;
    await scene(async () => {
      look(a);
      if (!knows(r, 'dorrit')) { await say('Are you here about the card? Good. Hob Vane. Brown hat. He took my ring, and he went.'); await say('We were starting again somewhere new. We had our tickets. We travelled separately, so we wouldn’t have to say goodbye twice, and we’d meet under the clock at half past four. I’ve been here every day since. It isn’t that he’s late. He just never came.', 45); find(r, 'dorrit'); await tell('She’s got something on a bit of string round her neck. She sees you looking, and she puts it inside her collar.'); return; }
      if (both(r)) { await solve(r, a); return; }
      if (knows(r, 'swap') && !knows(r, 'owned')) { await hero('He says you swapped them.'); await say('…He told you that.'); await tell('She gets the string out from her collar. There’s a man’s ring on the end of it.'); await say('That morning. For luck. It was my idea. I tell people he took it, because it’s easier to have been robbed.', 45); find(r, 'owned'); return; }
      await say('Have you found him? You can tell him I’m not cross. No. Tell him I’m cross.');
    });
    return 'end';
  },
  greet: () => ['He was four hundred miles away, under the right clock. I’m never going to let him forget it.', 'It’s nearly half past. We like to be here for it.'][S.day(G.save) % 2], topics: () => [],
};
STORY.hob = {
  safe: true, plain: true,
  before: async (a) => {
    const r = live('vane'), say = by(a); if (!r) return undefined;
    await scene(async () => {
      look(a);
      if (!knows(r, 'hob')) { await say('Is it about the card? I didn’t like to put “wanted”. The man said you get more answers with “wanted”.'); await say('Dorrit. Dorrit Vane. She’s got my ring on her. I’ve got hers. We swapped, that morning, for luck.', 45); await tell('It’s on his little finger. It doesn’t go past the first joint.'); await say('Under the clock, half past four. I got here at two, to be sure. I expect she thought better of it. I would have.'); find(r, 'hob'); find(r, 'swap'); return; }
      if (both(r)) { await solve(r, a); return; }
      await say(knows(r, 'dorrit') ? 'You’ve SEEN her? Is she all right? Is she cross?' : 'I’ll just stay till half past.');
    });
    return 'end';
  },
  greet: () => ['I was early. I’d like that written down somewhere. I was at the wrong clock, and I was early.', 'She says I hum. I was under a clock on my own for a very long time. You start to hum.'][S.day(G.save) % 2], topics: () => [],
};
export const forget = (): void => { lamps = []; field = null; dusk = 0; behind = null; };

// The Other You.
import type { Actor } from '../../game/actor.ts';
import { G } from '../../game/game.ts';
import { grantLegend } from '../../game/legends.ts';

import * as S from '../../game/state.ts';
import { STORY } from '../../game/talk.ts';
import { by, cast, hero, log, look, pick, scene, tell } from '../lib.ts';
import { by2, find, finish, foot, knows, lay, mark, rec, site, stand, town, trail, type Mystery, type Rec } from './lib.ts';

const ID = 'other', first = (r: Rec) => r.seed ?? -9;
/** Four stops, and at the last of them somebody is still there. */
export const stop = (r: Rec, k: number): number => (k === 0 ? first(r) : trail(ID, k, (p) => p.danger <= 5 && !p.hush && p.state !== 'cartel' && (k === 3 ? ['meadow', 'autumn', 'verdant'].includes(p.biome) : k === 2 ? ['drowned', 'reef', 'sky'].includes(p.biome) : town(p, 5)), Array.from({ length: k }, (_, i) => stop(r, i))));
const CAMP = 'pr_myst_5', NOTE = 'pr_myst_18', LEAD = 'pr_myst_22';
const you = () => cast('otheryou', G.save.name, G.save.look, 'drifter', ['warm', 'loyal'], 4, { x: 0, y: 0 }, -1, { story: 'otheryou', still: true, title: 'You', likes: ['tea', 'toy', 'bread'], pitch: 0.96 });

async function meeting(a: Actor, r: Rec): Promise<void> {
  const say = by(a);
  if (!knows(r, 'met')) {
    await tell('They’re throwing a tennis ball. It isn’t going very far. They walk over, pick it up, and walk back.');
    await say('Oh. Hello.'); await tell('It’s your voice, with more miles on it. It’s your coat, with the elbows done.');
    await say('You’ll be one of the ones he got to. You’ve all got that look. I’m sorry.', 45); find(r, 'met', 4);
  } else await say('Did you work it out? Go on. You’re nearly as clever as I am.');
  const c = await pick([
    { t: '“You’re looking for her.”', tag: 'talk' }, { t: '“You’re looking for him.”', tag: 'talk' }, { t: '“You’re finishing her walk.”', tag: 'heart' }, { t: '“I don’t know what you’re doing.”', tag: 'talk' },
  ], 'What are they doing out here?');
  if (c === 0) { await say('No. I know where she is. She’s under the pear tree. It’s a very good tree.'); await say('Have another look at that lead. You don’t wear a lead out by losing a dog.'); return; }
  if (c === 1) { await say('Who? Oh, the grey fellow. No. I never met him. We were out.'); await say('It’s all in the notes. I wrote them so I’d understand them.'); return; }
  if (c === 3) { await say('No. Well. It looks a bit odd from outside.'); await say('Start with the bowl. Who fills a bowl for a dog that isn’t coming?'); return; }
  find(r, 'walk');
  await tell('They look at the ball for a while.');
  await say('That Tuesday she bit through the wire. Right through. Two nights’ work. I was so cross.'); await say('So there wasn’t any coil to wind. I put the shelf straight instead, and we walked to the butcher’s before it shut.', 44);
  await hero('And he came to the garage.'); await say('I suppose he did. There was grit on the floor. I thought it was the cat from number nine.');
  await tell('Neither of you says anything. It’s about as long as it takes to walk to the butcher’s.');
  await hero('How long did you have?'); await say('Nine years. She went deaf. It didn’t stop her barking, she just did it at the wrong things. She went on the rug, in the afternoon, with the radio on.', 45);
  await say('I built the gun after. We’d done every street there was. I thought, there’s a few more she’d have liked.');
  await pick([
    { t: '“Does it help?”', tag: 'ask', run: async () => { await say('It’s not for helping. I’m not poorly. I had a dog.', 45); } },
    { t: '“I’d have given anything for that.”', tag: 'heart', run: async () => { await say('I know. I’ve got nothing to say to you that isn’t rotten.', 45); await say('She’d have liked you. She’d have thought you were me.'); } },
    { t: '“You were just lucky.”', tag: 'talk', run: async () => { await say('Yes. It was a bit of wire. I think about that. I kept it.'); } },
  ]);
  if (G.save.dog) await tell('Crumb’s sitting on their boots. She’s been there for a while. They haven’t moved their feet.');
  await say('This is the last one, as it goes. I’ve got one throw left in this arm.');
  const w = await pick([{ t: 'Throw it with them', tag: 'heart' }, { t: 'Leave them to it', tag: 'bye' }], 'How does the walk finish?');
  if (w === 0) { await tell('You get it a good long way, between you. You both wait. Then you both go and get it.'); await say('That’ll do. That’ll do, girl.', 44); }
  else { await say('No, that’s right. That’s manners.'); await tell('You’re nearly back at the path when you hear it bounce. They laugh. It must’ve gone in the water.'); }
  await say('Here. I’ve carried it nine years and it’s only ever done one job. It was for the shelf.'); await grantLegend('yesterday');
  await say('Yours’ll be out by about that much, on the left. You’ve been looking at it for ages.');
  finish(r, w === 0 ? 'together' : 'alone'); G.save.helped++; G.fame(8); G.persist(); log('Met somebody who went to the butcher’s. They’ve finished their walk.');
}
STORY.otheryou = {
  plain: true, safe: true,
  before: async (a) => { const r = rec(ID); if (r && !r.done) { await scene(async () => { look(a); await meeting(a, r); }); return 'end'; } return undefined; },
  greet: () => ['I thought I’d sit. I’ve never sat anywhere without somebody pulling.', 'I keep holding the door for a second longer than you need to.', 'I’m off home tomorrow. I said that yesterday.'][S.day(G.save) % 3],
  topics: (a) => { const say = by(a), s = G.save.story; return [
    { t: 'What was she like, old?', tag: 'heart', run: async () => { await say('Grey round the face. Very dignified. She’d walk all the way to a lamp post, forget why, and look at me as though it’d been my idea.', 44); } },
    { t: 'What’ll you do now?', tag: 'ask', run: async () => { await say(G.save.dog ? 'I might knock on a few doors. You’ve got another one. I hadn’t thought you were allowed.' : 'There’s a woman next door who’s been leaving soup. I’ve been taking the bowl back empty and running away. I might stop running.'); } },
    ...(s.greyHome ? [{ t: 'He lives with me now. The grey one', tag: 'talk' as const, run: async () => { await say('Does he?', 47); await say('Is he any good at shelves?'); } }] : []),
  ]; },
};
/** Your writing, on your sort of paper, about somewhere you have never been. */
const PAGE: ((r: Rec) => string[])[] = [
  (r) => ['It’s your handwriting. It’s got your sevens.', `“No sign of the sun. She’d have been in that pond before I’d got the lead off. Bowl’s full. Ground’s too hard for her to dig, she’d have minded that. Next one: ${stop(r, 1)}.”`],
  (r) => ['Your handwriting again. The pencil’s been chewed, and it wasn’t you.', `“Smells of rain. She’d have had her nose under every door in the place. Told a man about her at the well. He asked if I’d lost her. I said not exactly. On to ${stop(r, 2)}.”`],
  (r) => ['Two pages. The first is a drawing of your garage. It’s good. Everything’s where it should be, except that the shelf over the bench is level.', `“Still can’t draw her sitting down. She never did it for long enough. She’d have barked at the sea here till it stopped. Last one’s ${stop(r, 3)}. I’ve been saving it.”`],
];
export const other: Mystery = {
  id: ID, title: 'The Other You', fits: (p) => town(p, 5),
  rumour: 'I had to look twice at you, just now. There was somebody through on their way to {s} with your walk. They’d got a dog’s lead round their wrist, and there wasn’t a dog.',
  notes: {
    one: (r) => `A camp in ${first(r)}, with a note in my handwriting. I didn’t write it. The next one’s ${stop(r, 1)}.`,
    prints: 'There’s only one set of footprints, and there’s a dog’s bowl.',
    two: (r) => `Another camp, in ${stop(r, 1)}. “He asked if I’d lost her. I said not exactly.” Then ${stop(r, 2)}.`,
    ball: 'A tennis ball with no fuzz left. You’d have to throw that every day for years.',
    three: (r) => `A drawing of my garage, in ${stop(r, 2)}. The shelf’s level. The last number’s ${stop(r, 3)}.`,
    lead: 'The lead’s been mended four times. Each bit of thread’s more faded than the last.',
    met: (r) => `They’re in ${stop(r, 3)}. They’re me.`,
    walk: 'They aren’t looking for anybody.',
  },
  nudge: (r) => (r.at >= 4 ? 'The bowl, the ball and the lead. None of them belong to a dog that got lost.' : r.at === 0 ? undefined : `The last note said ${stop(r, Math.min(3, r.at))}.`),
  ends: { together: 'It went a good long way, between the two of us.', alone: 'I heard it bounce.' },
  lay: (_m, r, here) => {
    const k = [0, 1, 2, 3].find((i) => i <= r.at && stop(r, i) === here); if (k === undefined) return;
    const c = site(170, 130, k === 3 ? 0.6 : 0.5), page = ['one', 'two', 'three'][k];
    if (k < 3) {
      lay(CAMP, by2(c, 0, -8), { label: 'A camp', bw: 40, bh: 12 }, async () => { await tell('A bedroll, a lantern, and a bowl with D O G on it. The bowl’s full, and it’s clean. Somebody changes it.'); await tell('One set of footprints comes in. The same set goes out. They’re your size.'); await tell('There’s a bit of paper under the bowl. It’s your handwriting. “1, 2, 3, 4, 3, 2, 1. Not with them, either. I stopped two days. They all walked me to the gate.”'); find(r, 'prints', 0); });
      lay(NOTE, by2(c, 48, 14), { label: 'A note' }, async () => { for (const t of PAGE[k]!(r)) await tell(t); if (find(r, page!, k + 1)) { mark(stop(r, k + 1), 'It was in my own handwriting.'); if (k === 0) await hero('I didn’t write that.'); } });
      if (k === 1) lay(LEAD, by2(c, -52, 12), { label: 'A ball', bw: 6, bh: 4 }, async () => { await tell('The ball’s completely bald. It’s been through a dog’s mouth about ten thousand times. There’s a tooth mark in it that you’d know anywhere.'); find(r, 'ball'); });
      if (k === 2) lay(LEAD, by2(c, -52, 12), { label: 'A dog’s lead', bw: 6, bh: 4 }, async () => { await tell('It’s been mended four times, in four colours of thread. The first mend’s nearly white. The last one isn’t.'); await tell('You bought this lead. You bought it in the spring. Yours has hardly been out.'); find(r, 'lead'); });
    } else {
      lay('pr_myst_12', by2(c, 0, -8), { bw: 40, bh: 14 });
      if (r.done && S.day(G.save) > r.day + 2) lay(LEAD, by2(c, 34, 10), { label: 'A post, with a lead on it', bw: 6, bh: 4 }, 'They’ve left it here. There’s a note tied on. “If you’ve got a dog, borrow it. It’s been all over.”');
      else { const q = foot(c.x + 32, c.y + 16), a = stand(you(), q); a.hue = 18; }
    }
  },
};

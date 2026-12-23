// Return to Sender.
import type { Actor } from '../../game/actor.ts';
import { G } from '../../game/game.ts';
import { CITADEL } from '../../game/places.ts';
import * as S from '../../game/state.ts';
import { STORY } from '../../game/talk.ts';
import type { Person } from '../../world/people.ts';
import { by, cast, hero, log, look, M, pick, rel, scene, tell } from '../lib.ts';
import { by2, find, finish, foot, knows, lay, mark, rec, site, stand, town, trail, type Mystery, type Rec } from './lib.ts';

const ID = 'post', T = 32, first = (r: Rec) => r.seed ?? -9;
export const herSeed = (r: Rec): number => trail(ID, 1, (p) => town(p, 5), [first(r)]);
type Side = 'aurel' | 'bettany';
const aurel = (x = 0, y = 0): Person => cast('aurel', 'Aurel Pym', 'aurel', 'scholar', ['warm', 'timid'], 2, { x, y }, -1, { story: 'aurel', still: true, title: 'Letter-writer', likes: ['tea', 'letter', 'book'], pitch: 0.9 });
const bettany = (x = 0, y = 0): Person => cast('bettany', 'Bettany Pym', 'bettany', 'scholar', ['proud', 'warm'], 2, { x, y }, -1, { story: 'bettany', still: true, title: 'Letter-writer', likes: ['tea', 'letter', 'scarf'], pitch: 1.05 });
/** What each of them has said, and what each of them has been told: 1 met, 2 has your letter, 3 knows. */
const has = (r: Rec, k: string): number => Number(r.d[k] ?? 0);

async function told(a: Actor, r: Rec, me: Side): Promise<void> {
  const say = by(a), him = me === 'aurel';
  const c = await pick([{ t: '“It’s somebody playing a trick.”', tag: 'talk' }, { t: `“It’s ${him ? 'her' : 'his'} ghost.”`, tag: 'talk' }, { t: `“It’s ${him ? 'a Bettany who lost her Aurel' : 'an Aurel who lost his Bettany'}.”`, tag: 'heart' }, { t: '“I’m still thinking.”', tag: 'bye' }], 'Who’s writing the letters?');
  if (c === 0) { await say(him ? 'That’s what I thought. Then I thought, who’d go on being cruel for six years, and ask about my chest every time?' : 'If it is, he’s spent a fortune on stamps.'); return; }
  if (c === 1) { await say(him ? 'She didn’t believe in them. She’d be livid.' : 'Aurel couldn’t find the bathroom in the dark. He’d never find me.'); await say('And there’s the little things. A ghost’d get the little things right.'); return; }
  if (c !== 2) { await say('Yes. Well. So am I.'); return; }
  r.d[me] = 3; find(r, 'both');
  await tell(him ? 'He sits down on the kerb. He does it in stages.' : 'She puts a hand out for the gatepost, and it’s there.');
  if (him) { await say('So hers died.'); await hero('Six years ago. She thought you were somebody being cruel.'); await say('And I’d stopped answering. I nailed it up.', 45); await say('She’d have sat there. She’d have gone out every morning in that scarf and looked in the box.'); }
  else { await say('Then he’s been on his own as well. All this time. Buying himself haddock.', 45); await hero('He nailed up his end. He thought you were a trick.'); await say('So did I. We’ve both been very stupid, then. That sounds like us.'); }
  if (has(r, me === 'aurel' ? 'bettany' : 'aurel') >= 3) await choose(a, r); else { await say(him ? 'Does she know? About me?' : 'Has anybody told him?'); await say(him ? `Would you? I’d only get it wrong. It’s ${herSeed(r)}.` : `You’d better go and tell him. ${first(r)}. Tell him to sit down first.`); }
}
async function choose(a: Actor, r: Rec): Promise<void> {
  const say = by(a), him = a.person!.id === 'aurel';
  await say(him ? 'So she knows, and I know.' : 'So that’s both of us told.'); await say('What do people do?', 47);
  const i = await pick([
    { t: '“Have a cup of tea. I know a place.”', tag: 'heart' }, { t: '“Take the nails out, and write back.”', tag: 'heart' }, { t: '“There’s no hurry.”', tag: 'bye', run: () => say('No. There’s never been any hurry. That’s been the whole trouble.') },
  ], 'What should happen to them?'); if (i !== 0 && i !== 1) return;
  if (i === 0) {
    await say(him ? 'Face to face? She’ll have all the wrong… I’ll have all the wrong…' : 'He’ll be the wrong height. I’ll say something. I know I will.'); await hero('Probably.'); await say(him ? 'I’ll get my hat.' : 'I’ll get my good scarf. This is my good scarf. I’ll get the other one.', 44);
    G.ui.endTalk(); await G.ui.fade(true); await tell('It’s a table for two at the Citadel. Ladle’s given them the wobbly one, so they’ve got something to talk about.'); await tell('“You’re taller,” she says. “You’re not,” he says. Then nobody says anything, and then they both reach over and put the sugar where the other one can’t have it.'); a.gone = true; await G.ui.fade(false);
  } else {
    await say('Is that enough?'); await hero('It’s been enough for six years. You just didn’t know who it was.'); await tell(him ? 'He gets the claw hammer. He’s kept the nails straight. He puts them in his pocket, one at a time.' : 'She’s got the nails out before you’ve found the hammer.');
    await say(him ? '“Dear Bettany. We haven’t met.” Oh, that’s good. That’s a good start.' : '“Dear Aurel. You don’t know me.” No. He does, though. That’s what’s so annoying.', 44);
  }
  await say(him ? 'You have these. They’re the ones I sent back. I’d like somebody to have read them.' : 'Take these. They’re the ones I wouldn’t open. I’ve opened them now. They’re mostly about haddock.');
  finish(r, i === 0 ? 'met' : 'letters'); for (const k of ['aurel', 'bettany'] as const) { const p = k === 'aurel' ? aurel() : bettany(), m = M(CITADEL, k); m.met = true; m.card ??= JSON.stringify({ n: p.name, p: p.portrait, d: p.danger, j: p.title, t: [] }); rel(CITADEL, k, 40); }
  G.toast('A bundle of letters · on your shelves', 60); G.save.helped++; G.fame(10); G.persist(); log(i === 0 ? 'Aurel Pym and Bettany Pym have met. They’d both like it known that they’re not married.' : 'The box is open at both ends. There was a letter in it before I’d got to the corner.');
}
const LETTER: Record<Side, string[]> = {
  // Each is right about everything that matters and wrong about one thing that does not.
  aurel: ['“My dear Bettany. The gutter’s come down again. I put my blue jumper on to fix it. You always said I looked like a post box in the red one.”', '“I keep doing two eggs.”'],
  bettany: ['“Aurel, my love. I’ve found your blue jumper. I never could get you out of it. I’ve let the piano go, nobody played it but you.”', '“I still leave the hall light on. It’s a waste. I’m doing it anyway.”'],
};
STORY.aurel = {
  plain: true, safe: true,
  before: async (a) => {
    const r = rec(ID), say = by(a); if (!r || r.done) return undefined;
    await scene(async () => {
      look(a);
      if (has(r, 'aurel') === 3) { if (has(r, 'bettany') === 3) await choose(a, r); else await say(`I’ve started nine letters to her. They all start “I’m sorry about your husband.” You’ll tell her, won’t you? It’s ${herSeed(r)}.`); return; }
      if (!has(r, 'aurel')) {
        r.d.aurel = 1; await say('Leave that. Please. It’s nailed up for a reason.');
        await say('My wife died six years ago. I kept on writing to her. It’s a habit, you don’t just stop. I posted them. I didn’t think.'); await say('And she wrote back.', 45);
        await pick([{ t: '“What did she say?”', tag: 'ask', run: () => say('All the right things! That’s what’s so horrible. She knew about the eggs. Then she’d say a thing about a piano. I’ve never owned a piano.') }, { t: '“I’m so sorry.”', tag: 'heart', run: () => say('Thank you. I’m not cross. I was very cross, and then I bought some nails.') }]);
        await say(`They’re postmarked ${herSeed(r)}. If you find whoever it is, you can give them this back. I haven’t read it.`); find(r, 'aurel', 1); find(r, 'hisletter'); mark(herSeed(r), 'The postmark on Aurel’s letters.'); return;
      }
      if (knows(r, 'bettany')) { if (has(r, 'aurel') < 2) { r.d.aurel = 2; await hero('I’ve got one for you. She asked me to bring it.'); for (const t of LETTER.bettany) await tell(t); await say('It was a red jumper. It was always the red one. She’d never have said blue.'); find(r, 'wrongA'); } else await say('She’d never have said blue.'); await told(a, r, 'aurel'); return; }
      await say('Did you find them? I don’t want them to get into trouble. I’d just like them to stop.');
    });
    return 'end';
  },
  greet: () => (rec(ID)?.done === 'met' ? ['She’s very like her. She isn’t her at all. It’s exhausting. I’m having a lovely time.', 'We don’t hold hands. We did the crossword.', 'She talks about him and I talk about her. It’s the only table in the place where nobody changes the subject.'] : ['Two this morning! She’s cross about something I said about gravy.', 'I told her about the red jumper. She sent me a drawing of the blue one.', 'I still do two eggs. She said to eat them both.'])[S.day(G.save) % 3],
  topics: (a) => [{ t: 'Is it like having her back?', tag: 'heart', run: async () => { await by(a)('No.', 45); await by(a)('It’s like having somebody who misses her as much as I do. I didn’t know you could get those.', 44); } }],
};
STORY.bettany = {
  plain: true, safe: true,
  before: async (a) => {
    const r = rec(ID), say = by(a); if (!r || r.done) return undefined;
    await scene(async () => {
      look(a);
      if (has(r, 'bettany') === 3) { if (has(r, 'aurel') === 3) await choose(a, r); else await say(`Well? Have you told him? He’ll be in. He’s always in. ${first(r)}.`); return; }
      if (!has(r, 'bettany')) {
        r.d.bettany = 1; await say('If you’re from the post, you can go away again.');
        await hero('Somebody asked me to give this back.'); await tell('She looks at the handwriting. She goes white, and then she goes pink.');
        await say('That’s not funny. He’s been dead six years. He’s just there, look, by the wall. I put him there.'); await say('Somebody writes to me. In his hand. I answered them! I answered them for years. I thought I was going off my head, and I thought, well, it’s company.', 45);
        for (const t of LETTER.aurel) await tell(t);
        await say('He never wore red in his life. He said it made him look like a post box. You see? They can’t even get that right.'); find(r, 'bettany', 2); find(r, 'wrongB');
        await say('And I’ll tell you something else. That’s his writing. That isn’t like his writing. I’ve got forty years of shopping lists.'); await say(`Here. That’s the last one I did. I couldn’t post it. If you’re going back to ${first(r)}, you can put it in his hand, whoever he is.`); find(r, 'herletter'); return;
      }
      await say('You’re back. Well? Who is he?'); await told(a, r, 'bettany');
    });
    return 'end';
  },
  greet: () => (rec(ID)?.done === 'met' ? ['He’s let himself go. I’ve told him. He’s delighted.', 'He hums. Mine never hummed. I’ve stopped wanting to throw something at him.', 'I had the red jumper out of the drawer to show him. It’s blue. We’ve agreed to leave it there.'] : ['He’s sent me a pressed leaf. There’s a bill on the back of it.', 'I’ve told him what I think of his gravy. He wrote four pages.', 'I leave the hall light on. I told him, and he’s started doing it as well.'])[S.day(G.save) % 3],
  topics: (a) => [{ t: 'Is it like having him back?', tag: 'heart', run: async () => { await by(a)('Don’t be daft. He’s by the wall.', 45); await by(a)('This one’s somebody else. He just happens to know what I take in my tea.', 44); } }],
};

function corner(r: Rec, side: Side): void {
  const c = site(230, 180, 0.5), his = side === 'aurel', open = r.done === 'letters', away = r.done === 'met';
  lay(open || away ? 'pr_myst_1' : 'pr_myst_29', by2(c, 0, 10), { label: open || away ? 'Post box' : 'Post box, nailed shut', bw: 18, bh: 10 }, async () => {
    if (open) { await tell('Warm to the touch, somehow. If you put your ear to it there’s a shuffling, and then something drops, a very long way down.'); return; }
    if (away) { await tell('The nails are out. There’s a card in the slot. “Gone to tea.”'); return; }
    await tell(his ? 'An old post box, with planks across it, and eleven nails. There’s one letter still stuck in the slot, half in and half out. “MRS. B. PYM, THE CORNER HOUSE.” Then a stamp. RETURN TO SENDER.' : 'The same post box. The same dent. The planks are neater. “MR. A. PYM, THE CORNER HOUSE. RETURN TO SENDER,” in red ink.');
    if (his) find(r, 'box'); else find(r, 'box2');
  });
  lay('pr_myst_6', by2(c, his ? 72 : -72, -14), { label: 'A stone by the wall', bw: 18, bh: 8 }, async () => { await tell(his ? 'BETTANY PYM. SHE LEFT THE HALL LIGHT ON.' : 'AUREL PYM. HE DID TWO EGGS.'); await tell('Fresh flowers. It’s been six years, and they’re fresh.'); find(r, his ? 'stoneA' : 'stoneB'); });
  if (!away) { const q = foot(c.x + (his ? 34 : -34), c.y + 18); stand(his ? aurel() : bettany(), q); }
}
export const post: Mystery = {
  id: ID, title: 'Return to Sender', fits: (p) => town(p, 5),
  rumour: 'You know what’s sad? A nailed-up post box. A carter told me about one in {s}. He says he heard something drop into it while he was having his lunch.',
  notes: {
    box: (r) => `A post box in ${first(r)}, nailed shut. The letter in it’s for a Mrs. B. Pym.`,
    aurel: (r) => `Aurel Pym’s wife died six years ago. He kept writing to her, and somebody wrote back. The postmark’s ${herSeed(r)}.`,
    hisletter: 'I’ve got a letter of his to give back.',
    stoneA: 'A stone in his world, with Bettany’s name on it.',
    bettany: (r) => `Bettany Pym’s alive, in ${herSeed(r)}. It’s her husband who died six years ago.`,
    box2: 'It’s the same post box at both ends. It’s nailed shut at both ends.',
    stoneB: 'A stone in her world, with Aurel’s name on it.',
    wrongB: 'She says it’s his handwriting. It isn’t like it, it’s his. Only he’s got his jumpers wrong.',
    herletter: (r) => `She’s given me one to take to ${first(r)}.`,
    wrongA: 'He says hers are right about everything that matters and wrong about the jumper.',
    both: 'Neither of them’s being tricked. Nobody’s writing to the wrong person, either. Not quite.',
  },
  nudge: (r) => (!knows(r, 'aurel') ? `There was somebody standing by that post box in ${first(r)}.` : !knows(r, 'bettany') ? `Aurel’s letters were postmarked ${herSeed(r)}.` : has(r, 'aurel') < 3 ? `I’m still carrying a letter for ${first(r)}. There’s a stone in each of those places.` : `Bettany ought to hear it as well, in ${herSeed(r)}.`),
  ends: { met: 'They have tea at the Citadel. They argue about sugar.', letters: 'The box is open at both ends, and it’s never empty.' },
  people: (r) => (r.done === 'met' ? [aurel(18.6 * T, 30.4 * T), bettany(20 * T, 30.4 * T)] : []),
  lay: (_m, r, here) => { if (here === first(r)) corner(r, 'aurel'); else if (r.at >= 1 && here === herSeed(r)) corner(r, 'bettany'); },
};

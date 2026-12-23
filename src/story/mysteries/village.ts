// The Impossible Village.
import type { Actor } from '../../game/actor.ts';
import { G } from '../../game/game.ts';
import { CITADEL } from '../../game/places.ts';
import { giveRelic } from '../../game/relics.ts';
import * as S from '../../game/state.ts';
import { STORY } from '../../game/talk.ts';
import type { Person } from '../../world/people.ts';
import { by, cast, hero, log, look, pick, rel, scene, tell, type Opt } from '../lib.ts';
import { by2, find, finish, foot, known, knows, lay, mark, rec, site, stand, town, trail, type Mystery, type Rec } from './lib.ts';

const ID = 'village';
type Who = 'odile' | 'oake' | 'finch' | 'tansy' | 'wren';
const first = (r: Rec) => r.seed ?? -9;
/** Little Amble, in four sorts of country. */
export const amble = (r: Rec, k: number): number => (k === 0 ? first(r) : trail(ID, k, (p) => town(p, 5) && p.biome !== G.profile(first(r)).biome && !Array.from({ length: k - 1 }, (_, i) => G.profile(amble(r, i + 1)).biome).includes(p.biome), Array.from({ length: k }, (_, i) => amble(r, i))));
const which = (r: Rec, here: number): number => { for (let k = 0; k <= Math.min(3, r.at); k++) if (amble(r, k) === here) return k; return -1; };
/** The one in each of them who is really there. */
const REAL: Who[] = ['odile', 'oake', 'finch', 'wren'];
const NAME: Record<Who, string> = { odile: 'Odile', oake: 'Mr. Oake', finch: 'Mr. Finch', tansy: 'Tansy', wren: 'Wren' };
const person = (w: Who, real: boolean, grown = false): Person => cast(real ? w : w + '-', NAME[w], w === 'wren' && !grown ? 'wrenkid' : w, w === 'wren' && !grown ? 'child' : w === 'oake' ? 'farmer' : w === 'finch' ? 'scholar' : 'keeper', ['warm', 'curious'], 2, { x: 0, y: 0 }, -1, { story: 'amble', still: true, title: { odile: 'Post', oake: 'Baker', finch: 'Teacher', tansy: 'Gatekeeper', wren: grown ? 'Gatekeeper' : 'Page forty' }[w], likes: ['bread', 'tea', 'letter'], pitch: { odile: 1.05, oake: 0.8, finch: 0.92, tansy: 1.15, wren: grown ? 1.2 : 1.7 }[w] });

/** Word for word, everywhere, every time. */
const SAME: Record<Who, [string, string]> = {
  odile: ['Nothing for you today. Try again tomorrow.', 'Lovely weather for it.'],
  oake: ['Mind the step. It’s always been that step.', 'Take one while they’re hot.'],
  finch: ['Quiet, please. We’re on page forty.', 'From the top, Wren.'],
  tansy: ['You go on. I’ll get the gate.', 'Go on. I’m right behind you.'],
  wren: ['Bet you can’t catch me!', 'Is it dinner yet?'],
};
async function copy(a: Actor, w: Who, k: number, r: Rec): Promise<void> {
  const say = by(a); for (const t of SAME[w]) await say(t);
  const n = (r.d['c' + k + w] = Number(r.d['c' + k + w] ?? 0) + 1);
  if (k > 0 && w !== REAL[k]) find(r, 'same');
  if (n === 2) { await tell('You ask something else. You get the same two things, in the same order, with the same breath in between.'); if (k > 0) { await tell('You look at the ground by their feet. There’s your shadow. There’s only yours.'); find(r, 'shade'); } }
}
// ---- the ones who answer ---------------------------------------------------------------------------------------------
async function odile(a: Actor, r: Rec): Promise<void> {
  const say = by(a);
  if (!knows(r, 'odile')) {
    await say(SAME.odile[0]); await say('Sorry. Habit. Have you come far?');
    await pick([{ t: '“Quite far.”', tag: 'talk', run: () => say('People do. They look at the step and they go again. Nobody’s ever asked for a stamp.') }, { t: '“Do I know this place?”', tag: 'ask', run: () => say('I shouldn’t think so. I hardly do, some mornings.', 45) }]);
    await say('There’s letters keep coming for Little Amble that aren’t for us. Right street, right names. Wrong number on the postmark.');
    await say(`${amble(r, 1)}, that one. I’ve been sending them back for eleven years. If you’re ever over that way, would you tell them?`);
    find(r, 'odile', 1); mark(amble(r, 1), 'The postmark on Little Amble’s wrong letters.');
  } else await say(r.done ? 'There you are.' : ['The others don’t finish their tea. I’ve never liked to say anything.', 'I know everybody’s handwriting here. It’s all quite like mine.', 'Do you ever hear a gate? At night?'][S.day(G.save) % 3]!);
}
async function oake(a: Actor, r: Rec): Promise<void> {
  const say = by(a);
  if (!knows(r, 'oake')) {
    await say(SAME.oake[0]);
    await say('You stepped over it. You looked down, and stepped over. Who told you about the step?');
    await pick([{ t: '“I’ve been to Little Amble before.”', tag: 'talk', run: () => say('No you haven’t. I’d have given you a roll.') }, { t: '“What’s wrong with the step?”', tag: 'ask', run: () => say('Nothing. It’s only that everybody else goes over it without looking. Every time. Same foot.', 47) }]);
    await say('I put out five loaves. They all say thank you. I take four of them back in at night, and they’re not touched.');
    await tell('His thumb’s bandaged. It’s a fresh one. Somebody’s made a bad job of it, one-handed.');
    await say(`The flour’s from ${amble(r, 2)}. It says so on the sack. LITTLE AMBLE MILL. We’ve never had a mill. I thought it was somebody being funny.`);
    find(r, 'oake', 2); mark(amble(r, 2), 'It was on Mr. Oake’s flour sack.');
  } else await say(r.done ? 'Mind the… Oh, you know about the step.' : ['Four again last night. Not touched.', 'You’ll have one, won’t you? Go on. I’d like to see somebody have one.', 'I burned this in the week. Do you know, nobody winced?'][S.day(G.save) % 3]!);
}
async function finch(a: Actor, r: Rec): Promise<void> {
  const say = by(a);
  if (!knows(r, 'finch')) {
    await say(SAME.finch[0]);
    await say('Do you want to hear something dreadful? We’ve been on page forty since the day I got here. She reads it beautifully.');
    await pick([{ t: '“What’s on page forty-one?”', tag: 'ask', run: async () => { await say('I turned over, once. She just stopped. They all did. I turned it back again.', 45); } }, { t: '“How long have you been here?”', tag: 'talk', run: () => say('Eleven years. Look at the state of my cuffs. Look at hers.') }]);
    await say(`Then I got this. Somebody’s idea of a joke. It’s postmarked ${amble(r, 3)}.`);
    await tell('It’s a postcard of a gate. “Dear Mr. Finch, it was a fox. The fox did it. I read to the end. W.”');
    await say('The end of what, though?'); find(r, 'finch', 3); mark(amble(r, 3), 'Mr. Finch’s postcard came from there.');
  } else await say(r.done ? 'Page a hundred and six. It isn’t very good, is it? I’m having a marvellous time.' : ['She never asks what a word means. They all used to ask what a word means.', 'Would you like to sit in? You’d be the first new face since the autumn we got here.'][S.day(G.save) % 2]!);
}
/** She was eight. She has not been eight for a long time. */
async function wren(a: Actor, r: Rec): Promise<void> {
  const say = by(a);
  if (r.done) { await say(r.done === 'together' ? ['Mr. Finch wants to start a new book. Odile’s got it in the post.', 'Tansy’s still at it. I go and stand with her when it gets dark. I tell her we’re all through.', 'Mr. Oake cried over a crust. Somebody’d left one.'][S.day(G.save) % 3]! : ['I had a letter from Odile. She’s asked me if I know anybody called Wren.', 'I sent Mr. Finch the next bit of the fox one. I’m going to send him all of it. A page at a time.', 'It’s all right, this. I know where they are.'][S.day(G.save) % 3]!, 44); return; }
  if (!knows(r, 'wren')) {
    await say('You’re new. We don’t get new.'); await hero('You’re Wren.'); await say('How d’you know that?');
    await hero('I’ve met you. You were about eight.'); await tell('She sits down on the wall.');
    await say('Where?', 47); find(r, 'wren');
  } else await say('Back again. Well? Did you look?');
  await say('Every morning they come out and say it. I was so glad, the first morning. I’d been on my own for a month, and there was the step, and there was everybody.');
  await say('I’m nineteen. I’m not daft. So you tell me. You’ve seen the other ones.');
  const ask = async (k: number): Promise<boolean> => { const w = REAL[k]!, L: Who[] = ['odile', 'oake', 'finch', 'tansy'], i = await pick([...L.map((x): Opt => ({ t: `“${NAME[x]}.”`, tag: 'talk' })), { t: '“I’d have to look again.”', tag: 'bye' }], `Who’s really there, in ${G.profile(amble(r, k)).name}?`); if (L[i] === w) return true; if (i < 4) await say(L[i] === 'tansy' ? 'Tansy says the same thing here. Did she say anything else to you, there? Anywhere?' : `${NAME[L[i]!]} asked you something? Something that wasn’t about ${{ odile: 'the post', oake: 'the step', finch: 'page forty', tansy: 'the gate', wren: '' }[L[i]!]}?`); await say('Have another look at them. I’ll be here. I’m always here.', 45); return false; };
  for (const k of [0, 1, 2]) { if (r.d['q' + k]) continue; if (!await ask(k)) return; r.d['q' + k] = 1; await say(['Odile. She’d still be sorting. She’d think it was important.', 'Mr. Oake! Has he still got both his eyebrows?', 'So he did get it. The postcard. I didn’t know what to put.'][k]!, 44); }
  const c = await pick([{ t: '“She got out as well.”', tag: 'talk' }, { t: '“She’s the only one who’s the same everywhere.”', tag: 'talk' }, { t: '“I haven’t found her yet.”', tag: 'talk' }], 'And Tansy?');
  if (c !== 1) { await say(c === 0 ? 'Did she? Which one was she? Which one asked you anything?' : 'You’ve found her four times. What did she say?'); await say('Think about it. I’d like it to be somebody else who says it.', 45); return; }
  find(r, 'truth', 4); await truth(a, r);
}
async function truth(a: Actor, r: Rec): Promise<void> {
  const say = by(a);
  await say('Yeah.');
  await say('It went quiet from the far end of the road. You couldn’t hear the mill, and then there wasn’t a mill. And she’d got the gate, and every time it swung it was somewhere different on the other side.');
  await say('She pushed Odile through. Then Mr. Oake. Then Mr. Finch, and he’d still got his book. Then me. “Go on. I’m right behind you.”', 45);
  await hero('And you all missed each other.');
  await say('I missed them so hard I got them wrong. They all did it. There’s four of us, and we’ve each got the other four, and none of them’ll eat a bun.');
  const i = await pick([
    { t: '“Let’s go and get the real ones.”', tag: 'heart' }, { t: '“Would you want them to know?”', tag: 'ask' },
  ], 'What should happen to Little Amble?');
  if (i === 0) {
    await say('They’ll go. If we all know, they’ll stop coming out in the mornings.'); await say('All right. Yes. Go on. Quick, before I think.');
    G.ui.endTalk(); await G.ui.fade(true); await tell('It takes most of a day. Odile won’t come without the post. Mr. Oake brings five loaves. Mr. Finch asks if he’s been silly, and nobody knows what to say to him.'); G.save.clock += 420;
    for (const q of G.actors) if (q.person?.story === 'amble' && q !== a && !q.person.id.startsWith('tansy')) q.gone = true;
    (['odile', 'oake', 'finch'] as const).forEach((w, n) => { const p = foot(a.x + 34 + n * 30, a.y + 16 + (n % 2) * 14), q = stand(person(w, true), p, a); rel(CITADEL, w, 25); q.face(a.x, a.y); }); await G.ui.fade(false);
    const [o, k, f] = (['odile', 'oake', 'finch'] as const).map((w) => by(G.person(w)!)) as [ReturnType<typeof by>, ReturnType<typeof by>, ReturnType<typeof by>];
    await o('You’ve got tall.'); await say('You’ve got old!', 44); await k('Is there somebody here who’ll eat a loaf of bread?'); await f('What did it do? The fox?'); await say('I told you. It was the fox. The fox did it.'); await f('No, but what did it do?', 44);
    look(G.person('tansy-') ?? a); await tell('Tansy’s still at the gate. “You go on,” she says. “I’m right behind you.” None of them has told her. Odile goes and stands with her for a bit.'); look(a);
  } else {
    await say('Odile’d be sorting for nobody. He’d be baking for nobody. They’d look up one morning and it’d be a field.', 45);
    await say('Leave them that. I’ll write to them. I’ll do it properly, with stamps. They don’t have to know why there’s suddenly post.');
    await tell('She’s already looking for a pencil.');
  }
  await say('Have this. It’s off the gate. She gave it me to hold while she did the hinge.'); await giveRelic('fourway');
  finish(r, i === 0 ? 'together' : 'apart'); rel(CITADEL, 'wren', 40); REAL.forEach((w, k) => known(person(w, true, w === 'wren'), amble(r, i === 0 ? 3 : k))); G.save.helped++; G.fame(10); G.persist();
  log(i === 0 ? 'There’s one Little Amble now, and four people in it, and somebody at the gate.' : 'Four Little Ambles. The post’s got very good all of a sudden.');
}
STORY.amble = {
  plain: true, safe: true,
  before: async (a) => {
    const r = rec(ID), id = a.person!.id, w = id.replace('-', '') as Who; if (!r) return undefined; const k = which(r, G.seed);
    await scene(async () => { look(a); if (id.endsWith('-')) await copy(a, w, Math.max(0, k), r); else await { odile, oake, finch, wren, tansy: async () => {} }[w](a, r); });
    return 'end';
  },
};
/** The same everywhere, down to the washing. */
function build(k: number, r: Rec): void {
  const c = site(400, 250, 0.55), p = (dx: number, dy: number) => by2(c, dx, dy), all = r.done === 'together', empty = all && k < 3;
  lay('bd_meadow_0', p(-128, -34), { label: 'Cottage', bw: 170, bh: 60, light: { r: 90, c: '#ffbd66', dy: -34 } }, empty ? 'Nobody in. The beds have been made. There’s a note on the step. “Moved. Ask for the real one.”' : 'Through the window there’s a table laid for five. The tea in one of the cups is steaming.');
  lay('bd_meadow_2', p(128, -34), { label: 'Bakery', bw: 170, bh: 60, light: { r: 90, c: '#ffbd66', dy: -34 } }, empty ? 'The oven’s cold. He’s taken the tins.' : 'It smells of bread, and it’s the same bread. You could draw the crack in the third loaf.');
  lay('pr_myst_19', p(-70, 92), { label: 'Signpost', bw: 8, bh: 6 }, async () => { await tell(k ? 'LITTLE AMBLE. PLEASE SHUT THE GATE. There’s a chip out of the second L. It’s the same chip.' : 'LITTLE AMBLE. PLEASE SHUT THE GATE. There’s a chip out of the second L.'); });
  lay('pr_myst_15', p(0, 98), { label: 'Gate', bw: 40, bh: 8 }, async () => { await tell('One gate, and no fence either side of it. The hinge has been mended with wire. The key’s gone from the lock.'); find(r, 'gate'); });
  lay('pr_myst_21', p(6, -40), { bw: 40, bh: 6 }); lay('pr_myst_24', p(18, 14), { bw: 26, bh: 10 }); lay('pr_myst_1', p(-104, 22), { bw: 16, bh: 8 });
  if (!empty) lay('pr_myst_13', p(98, 22), { bw: 10, bh: 6 });
  const at: Record<Who, [number, number]> = { odile: [-76, 26], oake: [128, 14], finch: [-10, 12], tansy: [34, 104], wren: [46, 38] };
  for (const w of Object.keys(at) as Who[]) {
    const real = REAL[k] === w || all && w !== 'tansy'; if (empty) continue;
    const q = foot(c.x + at[w][0], c.y + at[w][1]), a = stand(person(w, real, real && w === 'wren'), q, { x: q.x, y: q.y + 20 }); a.pale = !real;
  }
}
export const village: Mystery = {
  id: ID, title: 'The Impossible Village', fits: (p) => town(p, 5),
  rumour: 'I’ve had four people tell me about a place called Little Amble, and they’ve each put it somewhere different. The last one swore it was {s}. I’d go and count it.',
  notes: {
    one: (r) => `Little Amble, in ${first(r)}. Two cottages, one gate, five people: Odile, Mr. Oake, Mr. Finch, Tansy, and a little girl called Wren.`,
    odile: (r) => `Odile gets letters meant for another Little Amble. They’re postmarked ${amble(r, 1)}.`,
    two: (r) => `Little Amble again, in ${amble(r, 1)}. Same step, same gate, same chip out of the sign, same five people.`,
    same: 'Most of them say the same two things, word for word, wherever they are.',
    shade: 'Some of them haven’t got shadows. I didn’t like to mention it.',
    gate: 'The gate’s been mended in a hurry. There’s a key missing.',
    oake: (r) => `Mr. Oake asked me about the step. His flour comes from ${amble(r, 2)}.`,
    three: (r) => `Little Amble, in ${amble(r, 2)}.`,
    finch: (r) => `Mr. Finch has been on page forty for eleven years. Somebody called W. sent him a postcard from ${amble(r, 3)}.`,
    four: (r) => `Little Amble, in ${amble(r, 3)}. There’s no little girl in this one.`,
    wren: 'Wren’s nineteen. She wants to know who’s really where.',
    truth: 'Tansy’s in all four, and she says the same thing in all four.',
  },
  nudge: (r) => (r.at >= 3 ? 'One person in each village asked me a question. I should be able to say who.' : r.at === 2 ? `Mr. Oake’s flour came from ${amble(r, 2)}.` : r.at === 1 ? `Those letters were postmarked ${amble(r, 1)}.` : `I didn’t talk to everybody in ${first(r)}. One of them might have more to say than the others.`),
  ends: { together: 'They all live in the one Little Amble now. Somebody’s eating the bread.', apart: 'They’re still in four places. They write to each other all the time. Only Wren knows why it’s nice.' },
  lay: (_m, r, here) => { const k = which(r, here); if (k < 0) return; build(k, r); },
  tick: (_dt, r) => { if (G.kind !== 'world') return; const k = which(r, G.seed), key = ['one', 'two', 'three', 'four'][k]; if (!key || knows(r, key)) return; const g = G.map.props.find((p) => p.label === 'Gate' && p.sprite === 'pr_myst_15'); if (g && Math.hypot(g.x - G.player.x, g.y - 60 - G.player.y) < 230) find(r, key); },
};

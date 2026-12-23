// What they remember of the quiet. None of them remembers all of it.
import { G } from '../../game/game.ts';
import * as S from '../../game/state.ts';
import { profile, type Biome } from '../../world/profile.ts';
import { by, hero, pick, scene, tell, walkTo } from '../lib.ts';
import { link, local, number } from '../../game/lines.ts';
import { abroad, parts, type Cx, type Life } from './lib.ts';

/** Three people each have one line of the same conversation. */
export const half: Life = {
  id: 'half', title: 'Half a Conversation', kind: 'memory',
  cast: (l, _s, r) => parts(l, r, ['a', 'b', 'c']),
  call: () => ['I’ve got a sentence I can’t put down. “I only came over to say.” That’s the whole of it. It turns up when I’m doing the washing up.', 'I think it’s got another half. Come and ask around, would you? If I do it they’ll say I’ve gone funny.'],
  start: async (x, _a, say) => { await say('“I only came over to say.” Then there’s years of nothing, and then I’m in the square and there’s a light on.'); await say('Somebody was stood across from me. I can still feel how far away they were. About a doormat.'); x.set('ga'); },
  goal: (x) => (x.f('gb') && x.f('gc') ? `Put it in order with ${x.n('a')}` : 'Ask round town for the rest of a sentence'),
  aim: (x) => (x.f('gb') && x.f('gc') ? x.who('a') : undefined),
  topics: (x, a, say) => {
    if (x.is(a, 'a') && x.f('gb') && x.f('gc')) return [{ t: 'I think I know how it went', tag: 'quest', run: () => order(x) }];
    if (x.is(a, 'a')) return [{ t: 'Say the sentence again', tag: 'ask', run: async () => { await say('“I only came over to say.” I’m not doing it with feeling. I don’t know what the feeling was.'); } }];
    if (x.is(a, 'b') && !x.f('gb')) return [{ t: 'Is there a sentence stuck in your head?', tag: 'ask', run: async () => { await say('Who told you? “If it’s about the ladder, keep it.”'); await say('I’m not cross when I say it. I’ve got my hand on the door. I don’t own a ladder.'); x.set('gb'); G.sfx('quest'); } }];
    if (x.is(a, 'c') && !x.f('gc')) return [{ t: 'Is there a sentence stuck in your head?', tag: 'ask', run: async () => { await say('Not a sentence. It’s a noise, through the wall. Somebody breathes in, like you do before you say the real thing.'); await say('Then nothing. I kept waiting for a door to shut. It didn’t.'); x.set('gc'); G.sfx('quest'); } }];
    if (x.is(a, 'b') || x.is(a, 'c') || !local(a)) return [];
    return [{ t: 'Is there a sentence stuck in your head?', tag: 'ask', run: async () => { await say(['“Is that the time?” It wasn’t, as it turned out.', 'Mine’s “back in a minute.” I’ve stopped saying it.', '“Pass the salt.” They’ve since passed it.'][number(a) % 3]!); } }];
  },
  lay: (x) => {
    const q = x.by('a', 52, 4); x.lay('pr_life_2', q, { bw: 26, bh: 8, label: 'A ladder' }, () => tell(x.r.end ? `It’s back where it was. There’s a label on it now, in two sorts of handwriting. The first says ${x.n('b')}. The second says no it isn’t.` : `Leaning against ${x.n('a')}’s wall. There’s a name burnt into the top rung. ${x.n('b')}.`));
    if (x.r.end) { const d = x.door('b'), A = x.seat('a', { x: d.x - 20, y: d.y + 8 }, 1, 0), B = x.seat('b', { x: d.x + 20, y: d.y + 8 }, -1, 0); if (A && B && !x.f('hushed')) { A.modeT = B.modeT = 6; } }
  },
  ends: {
    own: (x) => `In ${x.town}, ${x.n('a')} went round to ${x.n('b')}’s to finish a sentence. Neither of them knew how it ended. The kettle was on by the time I left.`,
    said: (x) => `${x.n('a')} went round to ${x.n('b')}’s in ${x.town} because it was quiet at home. It only took them the end of the world to say so.`,
  },
  now: (x, a) => (x.is(a, 'a') ? ['I still go over most evenings. We’re trying to work out what I came to say.', 'I took the ladder back. I was told to keep it. So that’s that bit settled.'] : x.is(a, 'b') ? ['They’ll be over about seven. I put two cups out at five.', 'I do own a ladder, it turns out.'] : x.is(a, 'c') ? ['I can hear them through the wall. The door shuts now, very late.'] : [`Those two are at it again. Talking.`]),
};
async function order(x: Cx): Promise<'end'> {
  const a = x.who('a')!, b = x.who('b'), say = by(a);
  const L = ['“I only came over to say.”', '“If it’s about the ladder, keep it.”', '(Somebody breathes in.)'], got: number[] = [];
  while (got.length < 2) { const c = await pick(L.map((t, i) => !got.includes(i) && ({ t, tag: 'talk' as const })), got.length ? 'And then?' : 'What came first?'); got.push(c); }
  if (got[0] !== 0 || got[1] !== 1) { await say(got[0] === 2 ? 'So I breathe in, and then I start? I’d have been stood there gasping at somebody’s door.' : got[0] === 1 ? 'They tell me to keep it before I’ve opened my mouth? That’s an argument. This was nicer than an argument.' : 'I say it, I breathe in, and they start on about a ladder. Then what was the breath for?'); await say('That’s not it. Give me another go tomorrow. Or now. Now’s fine.'); return 'end'; }
  await say('I came over. They thought it was the ladder. It wasn’t the ladder.', 47); await say('And then I breathed in.');
  if (!b) { await say('I know whose door it is. I’ll go when they’re up.'); x.end('own'); return 'end'; }
  await scene(async () => {
    const d = x.door('b'), A = G.map.nearestFree(d.x - 20, d.y + 10, 8), B = G.map.nearestFree(d.x + 20, d.y + 10, 8);
    G.cam.focus = d; b.hidden = false; b.mode = 'script'; a.mode = 'script'; await Promise.all([walkTo(a, A.x, A.y, 110), walkTo(b, B.x, B.y, 110)]); a.face(b.x, b.y); b.face(a.x, a.y);
    const B1 = by(b);
    await say('I only came over to say.'); await B1('If it’s about the ladder, keep it.'); await tell(`${x.n('a')} breathes in.`); await say('It wasn’t the ladder.'); await B1('Well, what was it?'); await say('I’ve no idea.', 50);
    const c = await pick([{ t: 'Leave them to it', tag: 'bye' }, { t: 'Say why you go round to people’s', tag: 'heart' }]);
    if (c === 1) { await hero('When I go round to somebody’s with nothing to say, it’s usually that I didn’t want to be in my house.'); await say('Oh. Yes. It was that.', 45); await B1('You daft thing. I’d have put the kettle on.'); }
    else { await B1('Come in anyway. You’re letting the heat out.'); }
    a.mode = b.mode = 'idle'; x.end(c === 1 ? 'said' : 'own');
  });
  return 'end';
}

/** Every clock stopped at a different time, and somebody went round. */
const TIMES = ['ten past nine', 'twenty to ten', 'twenty-five past ten'];
export const clocks: Life = {
  id: 'clocks', title: 'Who Was Up Last', kind: 'memory',
  cast: (l, _s, r) => parts(l, r, ['a', 'b', 'c', 'd']),
  call: () => ['Every clock in town stopped at a different time. We’re having a disagreement about who was up last. It’s friendly. There’s a cake in it.', 'You weren’t here, so you’re fair. Come and look at some clocks.'],
  start: async (x, _a, say) => { await say('We’ve left them how they stopped. Everybody’s put theirs out on the step. There’s four that matter.'); await say('Latest clock wins. I’m not saying mine’s the latest. I’m saying I’m a night person.'); void x; },
  goal: (x) => (x.f('seen') === 15 ? (x.f('spoke') ? `Give ${x.n('a')} your verdict` : `Talk to ${x.n('d')}`) : 'Look at the four stopped clocks'),
  aim: (x) => { const i = ['b', 'c', 'a', 'd'].findIndex((_, k) => !(x.f('seen') & (1 << k))); return i >= 0 ? x.by(['b', 'c', 'a', 'd'][i]!, 34, 6) : x.who(x.f('spoke') ? 'a' : 'd'); },
  lay: (x) => {
    if (x.r.end === 'told') { x.lay(['pr_life_4', 'pr_home_13', 'pr_life_4'][x.s.lit.length % 3]!, x.by('d', 34, 6), { label: 'A folded blanket', hue: (S.day(x.s) * 67) % 360 }, () => tell(`It wasn’t this one last time. There’s a rota in the fold. Everybody in ${x.town} is on it, and ${x.n('d')}’s name has been crossed off and written back in and crossed off.`)); return; }
    if (x.r.at < 1 || x.r.end) return;
    ['b', 'c', 'a', 'd'].forEach((k, i) => { const at = x.by(k, 34, 6), last = k === 'd'; x.lay('pr_life_3', at, { bw: 14, bh: 6, label: `${x.n(k)}’s clock` }, async () => {
      if (!last) await tell(`Stopped at ${TIMES[i]}. There’s a blanket on the step beside it, folded back. ${['It isn’t theirs. It’s got somebody else’s laundry mark.', 'Same laundry mark as the last one.', 'It’s been tucked under at one side, the way you’d do it for a child.'][i]}`);
      else { await tell('Stopped at eight minutes to midnight.'); await tell('There’s no blanket here. There’s a candle burnt down to the saucer, and a chair by the window that you could see everybody’s door from.'); }
      if (!(x.f('seen') & (1 << i))) { x.set('seen', x.f('seen') | (1 << i)); G.sfx('quest'); if (x.f('seen') === 15) await hero(`Somebody covered the others up. Nobody covered up ${x.n('d')}.`); }
    }); });
  },
  topics: (x, a, say) => {
    if (x.is(a, 'd') && x.f('seen') === 15 && !x.f('spoke')) return [{ t: 'You were up last', tag: 'heart', run: async () => { await say('I wasn’t in a competition.'); await say('They were sitting down where they were. On the stairs. One of them in the bath. It was getting cold, so I went round. You do, don’t you?', 45); await hero('Who came round to you?'); await say('Well. There wasn’t anybody up.'); await say('Tell them it was a draw. They’ve made a cake.'); x.set('spoke'); } }];
    if (x.is(a, 'a') && x.f('spoke')) return [{ t: 'I’ve looked at the clocks', tag: 'quest', run: async () => {
      const c = await pick([{ t: `It was ${x.n('d')}, and here’s why`, tag: 'heart' }, { t: 'It was a draw', tag: 'bye' }, { t: 'Let me look again', tag: 'bye' }]);
      if (c === 0) { await say('That was my blanket? I thought I’d done that.', 47); await say(`I’ve been going on about being a night person. In front of ${x.n('d')}.`, 45); await say('We’ll sort it out. Don’t say anything. We’ll be casual.'); x.end('told'); }
      if (c === 1) { await say('A draw. Between who?'); await hero('All of you. It was very close.'); await say('That’s going to be a lot of small slices. Except one, for some reason. I’ve just decided. One big one.'); await say(`Take it to ${x.n('d')}, will you? No, I’ll do it. I’ve got an idea I owe them something.`); x.end('draw'); }
    } }];
    return [];
  },
  ends: { told: (x) => `The night ${x.town} went quiet, ${x.n('d')} went round and covered everybody up. Now they know. They’re pretending it’s nothing, with a rota.`, draw: (x) => `Officially it was a draw. ${x.n('d')} of ${x.town} got the biggest slice and nobody could say why.` },
  now: (x, a) => (x.r.end === 'told' ? (x.is(a, 'd') ? ['Somebody keeps leaving blankets. I’ve got nine. I’m not saying a word.', 'I slept right through last night. First time.'] : [`It’s my turn to do ${x.n('d')}’s blanket. There’s a rota. Don’t say.`, 'All the clocks are right now. We set them by whose light goes out.']) : x.is(a, 'd') ? ['They gave me the big slice. I expect that was you.', 'I still go round, last thing. Just to look.'] : ['We’re having another cake. To settle who won the last one.']),
};

/** Somebody else was doing the evens. */
const BEHIND: Record<Biome, string> = {
  frost: 'like snow coming off a roof', ash: 'like something big, cooling down', verdant: 'rain on very large leaves', fungal: 'dripping, but soft, like it was landing on a hat', glass: 'wind, and a sort of ringing in it', drowned: 'water, slapping about under a floor', meadow: 'wind in a lot of grass', crystal: 'a hum, all on one note', city: 'a loose sign, banging', neon: 'buzzing, like a sign with one letter gone', reef: 'bubbles', autumn: 'dry leaves going past a door', sky: 'ropes creaking, and no ground', bloom: 'bees. A great many bees', bone: 'something clicking, very politely',
};
export const counting: Life = {
  id: 'counting', title: 'Somebody Counting', kind: 'memory', anywhere: true,
  cast: (l, seed, r) => { const q = parts(l, r, ['a']), o = q && abroad(seed, r); return q && o ? { ...q, ...o, n: 30001 + 2 * r.int(500, 9000) } : null; },
  call: () => ['When it was dark, I counted. I only did the odd numbers. Somebody else was doing the evens.', 'I’ve asked everybody here and it wasn’t any of them. I’d like to know who it was. I’d got used to them.'],
  start: async (x, _a, say) => { await say(`I’d got to ${x.f('n').toLocaleString('en-GB')}. Then your light came on and I lost my place.`); await say('They never missed one. If I went quiet, they’d say theirs again, a bit louder.', 45); await say(`I don’t know where they were. There was a noise behind them, some nights. ${cap(BEHIND[profile(x.to, x.s.zero).biome] ?? 'Weather, maybe')}.`); await say('Another town that’s got its light back, I should think. Or we’d still be going.'); },
  goal: (x) => (x.f('met') ? `Tell ${x.n('a')} the next number` : 'Find who was counting the evens, in another town you lit'),
  seed: (x) => (x.f('met') ? x.seed : undefined),
  aim: (x) => (x.f('met') ? x.who('a') : undefined),
  topics: (x, a, say) => {
    if (!x.here && x.s.lit.includes(G.seed) && !x.f('met') && local(a)) return [{ t: 'Did you count, in the dark?', tag: 'ask', run: async () => {
      if (!x.is(a, 'b2')) { await say(['Count what? I hummed. Ask anybody. They’d rather I’d counted.', 'I did the names of everybody’s dogs. Then I made some up.', 'No. I think I was on the stairs.'][(G.seed + number(a)) % 3]!); return; }
      await say('Evens. Who wants to know?', 47); await hero(`Somebody in ${x.town}. They did the odds.`); await say('They’re real.', 45); await say(`I’d got ${(x.f('n') + 1).toLocaleString('en-GB')} all ready. I was breathing in to say it, and there was a light, and everybody was shouting.`); await say('Tell them it from me. Then tell them to have a sit down.'); x.set('met'); G.sfx('quest');
    } }];
    if (x.here && x.is(a, 'a') && x.f('met')) return [{ t: 'I found your evens', tag: 'heart', run: async () => {
      const n = x.f('n'), f = (k: number) => k.toLocaleString('en-GB'); await say(`Go on, then. ${f(n)}.`);
      const c = await pick([{ t: f(n - 1), tag: 'talk' }, { t: f(n + 1), tag: 'talk' }, { t: f(n + 2), tag: 'talk' }]);
      if (c !== 1) { await say(c === 0 ? 'We’ve had that one.' : 'That’s one of mine.'); await say('It’s all right. Have a think. I waited longer than this.'); return; }
      await say(f(n + 2) + '.', 45); await tell('They don’t say anything for a bit. They’re smiling at a wall.'); await say(`Where are they? ${x.there}? Is that far? It never sounded far.`); link(x.seed, x.to); x.end('met'); return 'end';
    } }];
    return [];
  },
  ends: { met: (x) => `All the time it was dark, somebody in ${x.town} did the odd numbers and somebody in ${x.there} did the evens. They’ve got each other’s number now. It’s a different sort.` },
  now: (x, a) => (x.is(a, 'a') ? [`${x.n('b2')} rang. We did a few, for old times’ sake.`, 'We’ve gone past fifty thousand. There’s no hurry now.'] : [`${x.n('a')} says a number out loud at bedtime and then listens. Then goes in.`]),
};
const cap = (t: string) => t[0]!.toUpperCase() + t.slice(1);

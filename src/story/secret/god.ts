// Four hundred years ago somebody with your face mended the pump here, and said they'd be back in a minute.
import { put, seat } from '../../game/echoes.ts';
import { G } from '../../game/game.ts';
import * as S from '../../game/state.ts';
import { STORY, type Topic } from '../../game/talk.ts';
import type { Actor } from '../../game/actor.ts';
import type { Prop } from '../../world/map.ts';
import type { Person } from '../../world/people.ts';
import { by, cast, hero, log, look, pick, scene, tell, wait } from '../lib.ts';
import { foot, lay } from '../mysteries/lib.ts';
import { crowd, deco, finished, flag, mow, setFlag, type Place } from './lib.ts';

let pump: Prop | null = null, met = false;
const verger = () => G.person('stoop'), kid = () => G.person('tock');
const free = () => flag('bye') === 2;
async function hail(a: Actor): Promise<void> {
  met = true; setFlag('hail'); const say = by(a);
  await scene(async () => {
    look(a); a.face(G.player.x, G.player.y); await say('It’s you.'); await say('It’s YOU. You said. You SAID, and here you are!', 47);
    for (const q of G.actors) if (q.person && q.team === 'folk' && !q.hidden) { q.face(G.player.x, G.player.y); q.emote(47, 2); } G.sfx('perfect', undefined, undefined, 0.6);
    await tell('Everybody in the street ducks. They do it all together, very neatly, as if there was a beam.');
    await hero('What did I say?'); await say('“Back in a minute.”'); await say('That was four hundred years ago. We don’t mind. It’s been a lovely minute.');
    await pick([{ t: '“I’m not who you’re waiting for.”', tag: 'talk', run: () => say('You said you’d say that. Well. You didn’t. But you would have.') }, { t: '“Sorry I’m late.”', tag: 'joke', run: async () => { await say('…Oh, I’ve got to write that down.', 44); setFlag('late'); } }, { t: 'Duck', tag: 'ask', run: async () => { await tell('You duck. There’s a gasp. An old man has to be sat down.'); } }]);
    await say('You’ll want to see the pump. It’s stopped again.'); look(null);
  });
  G.toast('See what’s the matter with the pump', 60);
}
async function atPump(): Promise<void> {
  if (flag('pump')) { await tell(flag('pump') === 2 ? 'It’s going. There’s a rota tied to the handle. There are eleven names on it, and none of them’s yours.' : 'It’s going. They’ve put a rope round it, and another candle.'); return; }
  if (!flag('seen')) { setFlag('seen'); await tell('It’s a pump. It’s got ribbons on it, and candles, and a small brass plate that says THIS WAS TOUCHED.'); await tell('It’s been dry for twelve years. They’ve been walking to the river. Nobody’s liked to say.'); await tell('It’s only the nut. It’s worked loose. It wants a ten-millimetre spanner.'); }
  if (flag('spanner')) { await mend(); return; }
  await hero('Has anybody got a ten-mil?'); await tell('Everybody stops. Somebody drops a basket.'); await tell('“That’s IT,” says somebody. “Those are the words.”'); setFlag('asked'); G.toast('Ask Verger Stoop about the spanner', 60);
}
async function mend(): Promise<void> {
  await pick([
    { t: 'Do it yourself', tag: 'ask', run: async () => { G.ui.endTalk(); for (let i = 0; i < 3; i++) { G.sfx('clank'); await wait(0.5); } await tell('It’s half a turn. The handle goes stiff, and then it coughs, and then there’s water everywhere.'); await tell('Nobody makes a sound. Then all of them do. Somebody’s holding up a baby, so that it’ll be able to say it was there.'); mended(1); } },
    { t: '“Tock. Come here. Hold this.”', tag: 'heart', run: async () => {
      const a = kid(), say = a ? by(a) : tell; await say('Me? I’m not allowed. I’m not even allowed to look at it on Thursdays.'); await hero('Righty tighty. Go on. It won’t bite.'); G.ui.endTalk(); for (let i = 0; i < 4; i++) { G.sfx('clank', undefined, undefined, 1.2); await wait(0.45); }
      await tell('The handle goes stiff, and then it coughs, and then there’s water everywhere, and most of it’s on Tock.'); await say('I DID it! It’s just a NUT!', 44); await tell('Nobody ducks. They’ve all come in close to see. An old woman says, “Is that all it is?”, and she’s laughing, and then she isn’t, and then she is.'); mended(2);
    } },
    { t: 'Not yet', tag: 'bye' },
  ], 'It’s the pump, and it’s the spanner.');
}
function mended(how: number): void { setFlag('pump', how); G.sfx('level'); if (pump) { pump.light = { r: 60, c: '#9fe0ff', dy: -20 }; G.sparks(pump.x, pump.y - 30, 30, '#9fe0ff', 120); } G.persist(); G.toast('Talk to Verger Stoop before you go', 60); }

STORY['sec.stoop'] = {
  plain: true, safe: true, before: async (a) => { if (!flag('hail')) { await hail(a); return 'end'; } return 'menu'; },
  greet: () => (free() ? ['I sat down. This morning. I just sat down, in a chair, and nothing happened.', 'I’ve taken the bell off my hat. I keep turning round to see where I’ve gone.'][S.day(G.save) % 2] : flag('bye') ? 'Forty-one seconds to go. By our reckoning.' : flag('pump') ? 'Water! On a Tuesday!' : 'Mind your head. That’s the second commandment.'),
  topics: (a): Topic[] => {
    const say = by(a), l: Topic[] = [];
    if (flag('asked') && !flag('spanner')) l.push({ t: 'Has anybody got a ten-mil?', tag: 'quest', run: async () => {
      await say('We’ve got eleven. There’s one in every house. None of them’s a ten. They’re just for holding.'); await say('But there’s the First Spanner. It’s in your hand. Up there. We only dust it.');
      await hero('Can I borrow it?'); await say('It’s YOURS. You left it.'); await tell('Verger Stoop goes up the ladder himself. He’s wearing gloves. He says sorry to the statue.'); setFlag('spanner'); G.sfx('quest'); G.toast('The First Spanner. It’s a ten', 60);
    } });
    if (flag('pump') && !flag('bye')) l.push({ t: '“I’ll be off, then.”', tag: 'heart', run: () => goodbye(a) });
    l.push({ t: 'What were the words, exactly?', tag: 'ask', run: async () => { await say('Three things. “Mind your head.” “Has anybody got a ten-mil?” And, “Back in a minute.”'); await say('There’s a fourth. It’s in the small book. Children aren’t told. You’d hit your thumb.', 45); } });
    l.push({ t: 'What have you been doing for four hundred years?', tag: 'talk', run: async () => { await say(free() ? 'Waiting. I was ever so good at it.' : 'Keeping your tea warm.'); if (!free()) await tell('He isn’t joking. There’s a cup. It’s on the hundred and ninth candle.'); } });
    return l;
  },
};
async function goodbye(a: Actor): Promise<void> {
  const say = by(a); await tell('It’s gone quiet. They’ve all found something to do that’s near enough to hear.'); await say('What shall I tell them?');
  await pick([
    { t: '“Back in a minute.”', tag: 'joke', run: async () => { await tell('There’s a sort of sigh, all down the street. It’s a happy one. Somebody starts the clock again.'); await say('We’ll be here.'); setFlag('bye', 1); log('I told them I’d be back in a minute. They were so pleased. I’ve thought about it since.'); } },
    { t: '“I’m not coming back. Thank you for the tea.”', tag: 'heart', run: async () => {
      await say('Oh.'); await say('So it’s… finished? The minute?'); await hero('You kept a cup of tea warm for four hundred years. I’d be mortified. I AM mortified. You can stop.'); await tell('He looks at the bell on the end of his stick. He looks at the pump. He’s got the look of a man who’s remembered that he likes swimming.');
      await say(flag('pump') === 2 ? 'Tock’s got the spanner. I suppose that’s all right, then.' : 'Who’ll see to the pump?', 44); if (flag('pump') !== 2) { await hero('It’s a nut. It goes to the right.'); setFlag('pump', 2); } setFlag('bye', 2); log('I told them the minute was up. The Verger asked if he could go for a swim.');
    } },
    { t: 'Stay a bit longer', tag: 'bye' },
  ]);
  if (!flag('bye')) return;
  G.award('rift', 2); finished();
}
STORY['sec.tock'] = {
  plain: true, safe: true, greet: () => (flag('pump') === 2 ? ['It’s MY day. I’m doing the pump, and then I’m doing it again.', 'I’ve taken it to bits. It’s all right. I know where most of them go.'][S.day(G.save) % 2] : 'Is it really you? You’ve got mud on.'),
  topics: (a): Topic[] => { const say = by(a); return [{ t: 'What do you think I was like?', tag: 'ask', run: async () => { await say('They say you were nine feet tall and you shone.'); await say('I think you were somebody who was passing. I think you had cold hands.', 60); } }, { t: 'What do you want to be?', tag: 'talk', run: () => say(flag('pump') === 2 ? 'A plumber. It’s like a verger, but it works.' : 'You’re only allowed to be a verger.') }]; },
};
const SAYS: [when: () => boolean, t: string[]][] = [
  [free, ['I didn’t duck, just then. Did you see? I didn’t even think about it.', 'We’ve got all these candles.', 'My gran waited her whole life. I told her stone. I said, it’s happened, Gran. Ever so nice. A bit short.']],
  [() => flag('bye') === 1, ['Any second now.', 'You said it again! The SAME words!', 'I was HERE. My children’ll tell their children that I was here.']],
  [() => flag('pump') > 0, ['It’s wet. It’s actually wet.', 'Twelve years I’ve been carrying that bucket.']],
  [() => true, ['Mind your head.', 'Has anybody got a ten-mil? (And also with you.)', 'You’re not as tall as you are on the statue.', 'We say it at bedtime. “Back in a minute.” And then you blow the candle out.']],
];
/** Everybody else has got their own lives, and a small spanner over the door. */
export const says = (n = 0): string => { const l = SAYS.find(([f]) => f())![1]; return l[n % l.length]!; };
let turn = 0;
/** What anybody else here has to say about it. */
export const godTopics = (a: Actor, say: (t: string) => Promise<void>): Topic[] => (G.kind === 'world' && G.prof?.secret === 'god' && a.person && !a.person.story && !a.ally ? [{ t: 'Why’s everybody ducking?', tag: 'talk', run: () => say(says(turn++)) }] : []);

export const god: Place = {
  id: 'god', log: 'There’s a statue in the square. It’s got a spanner. I’d know that nose anywhere.',
  aside: { runa: 'You never said you were a god. I’d have carried less.', sable: 'If there’s a collection plate, I saw it first.', thessaly: 'They’re singing something. The words are “has anybody got a ten-mil”.', juno: 'For the record, I’m not calling you that.', '*': 'I’m going to need you to explain the statue.' },
  build: (m, p): Person[] => {
    m.groups = m.groups.filter((g) => Math.hypot(g.x - m.centre.x, g.y - m.centre.y) > 700); const C = m.centre; mow(m, C.x, C.y - 20, 150, 100);
    m.add({ sprite: 'lm_godstatue', x: C.x, y: C.y - 30, bw: 60, bh: 26, kind: 'landmark', scale: 1.2, light: { r: 90, c: '#ffd98a', dy: -20 } }); for (const s of [-1, 1]) { deco(m, 'pr_autumn_12', C.x + s * 74, C.y - 26, { bw: 18, bh: 10, kind: 'light', light: { r: 70, c: '#ffd98a', dy: -24 } }); deco(m, 'pr_autumn_5', C.x + s * 44, C.y + 2); }
    m.rebuildSolid(); const a = m.nearestFree(C.x + 60, C.y + 46, 8), b = m.nearestFree(C.x - 96, C.y + 60, 8);
    return [cast('stoop', 'Verger Stoop', 'priest', 'priest', ['devout', 'warm'], 2, a, 0, { story: 'sec.stoop', still: true, title: 'Keeper of the Minute' }), cast('tock', 'Tock', 'imp2', 'child', ['curious', 'joker'], 1, b, 1, { story: 'sec.tock', still: true, title: 'Bell child', pitch: 1.35 }), ...crowd(p, m)];
  },
  lay: () => {
    const C = G.map.centre, at = (x: number, y: number) => foot(C.x + x, C.y + y); met = flag('hail') > 0;
    pump = lay('pr_life_24', at(-130, 34), { bw: 30, bh: 14, label: 'The pump', ...(flag('pump') ? { light: { r: 60, c: '#9fe0ff', dy: -20 } } : {}) }, atPump);
    put('', { x: C.x, y: C.y - 18 }, { label: 'The statue' }, () => tell(free() ? 'Somebody’s hung a coat on it. It’s quite a good place for a coat.' : flag('spanner') ? 'It’s you, in black stone, twice as big and a good deal braver. The hand’s empty. They’ve put a flower in it.' : 'It’s you, in black stone, twice as big and a good deal braver. The nose has been kissed flat. It’s holding a spanner up to the light, as if it couldn’t read the number.'));
    lay('pr_life_15', at(46, -4), { bw: 26, bh: 10, label: 'Offerings' }, async () => { await tell(free() ? 'There’s bread out, and a sign. “Help yourself.”' : 'Bread, candles, and a very small spanner that somebody’s made out of a spoon.'); if (!flag('ate') && !free()) await pick([{ t: 'Have some of the bread', tag: 'heart', run: async () => { setFlag('ate'); G.player.hp = G.player.maxHp; await tell('It’s good bread. When you look up there’s an old man in tears. “The bread,” he says. “It’s being EATEN.”'); } }, { t: 'Leave it', tag: 'bye' }]); });
    lay('pr_tale_11', at(150, 40), { bw: 22, bh: 10, label: 'The large book' }, async () => { await tell('It’s got gold on the edges. There are nine hundred pages, and they’re all about the pump.'); await tell(flag('late') ? 'The ink’s still wet on the last one. “And the Visitor said, Sorry I’m late. And there was great rejoicing, and some discussion.”' : 'Chapter one. “And the Visitor looked upon the pump, and sucked the Visitor’s teeth.”'); });
    if (flag('pump') === 2) { const q = at(-100, 60); seat('tock', q.x, q.y, -1, 0); }
  },
  tick: () => { if (met || G.kind !== 'world' || G.busy || G.dead) return; const a = verger(); if (a && !a.hidden && Math.hypot(a.x - G.player.x, a.y - G.player.y) < 150) void hail(a); },
  bark: (id) => (!flag('hail') ? undefined : id === 'tock' ? (flag('pump') === 2 ? ['It’s still going!', 'I oiled it.'] : ['Did you SEE?', 'Is that mud?']) : free() ? ['I’m sitting down.', 'Mind your… no. You’re all right.'] : ['Mind your head.', 'And also with you.']),
  task: () => { const t = (goal: string, f: () => { x: number; y: number } | undefined) => ({ title: 'Minute', icon: 60, goal, at: f }); if (flag('bye') || !flag('hail')) return undefined; return flag('pump') ? t('Say goodbye to Verger Stoop', verger) : flag('spanner') || !flag('asked') ? t('See to the pump', () => pump ?? undefined) : t('Ask about the spanner', verger); },
  end: () => { pump = null; met = false; },
};

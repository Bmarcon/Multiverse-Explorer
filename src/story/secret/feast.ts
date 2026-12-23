// They keep the day of something you did. You haven't done it yet. They've got most of the details wrong.
import { put, roam } from '../../game/echoes.ts';
import { G } from '../../game/game.ts';
import * as S from '../../game/state.ts';
import { STORY, type Topic } from '../../game/talk.ts';
import type { Actor } from '../../game/actor.ts';
import type { Person } from '../../world/people.ts';
import { hash32 } from '../../engine/rng.ts';
import { by, cast, hero, log, look, pick, scene, tell, wait, walkTo } from '../lib.ts';
import { foot, lay } from '../mysteries/lib.ts';
import { crowd, deco, finished, flag, hound, mow, setFlag, type P2, type Place } from './lib.ts';

const ORD = ['', 'First', 'Second', 'Third', 'Fourth', 'Fifth', 'Sixth', 'Seventh', 'Eighth', 'Ninth', 'Tenth', 'Eleventh', 'Twelfth', 'Thirteenth', 'Fourteenth', 'Fifteenth', 'Sixteenth', 'Seventeenth', 'Eighteenth', 'Nineteenth', 'Twentieth'];
const nth = (n: number): string => ORD[n] ?? `${n}${n % 100 > 10 && n % 100 < 14 ? 'th' : ['th', 'st', 'nd', 'rd'][n % 10] ?? 'th'}`;
type Kind = 'light' | 'line' | 'friend' | 'worlds';
interface Day { can: (s: S.Save) => boolean; now: (s: S.Save) => number; step: number; name: (n: number) => string; for: (n: number) => string; act: string[]; wrong: string; right: string; ask: string }
/** Everything they could be keeping. Each has to be something you already know how to do, and none of them says how it went. */
const DAYS: Record<Kind, Day> = {
  light: {
    can: (s) => s.lit.length > 0, now: (s) => s.lit.length, step: 1, name: (n) => `the Feast of the ${nth(n)} Lamp`, for: (n) => (n === 1 ? 'It’s for when you lit your first town.' : `It’s for when you lit your ${nth(n).toLowerCase()} town. All of it. The whole street at once.`),
    act: ['“Oh, how dark it is!” says a small boy, with a bucket on his head. He’s the town.', '“I have brought a candle,” says the horse. It’s the front half that says it.', 'Somebody whips the bucket off. Everybody shouts “LIGHT!” The boy waves at his mum.'], wrong: 'There wasn’t a horse', right: 'the horse’s been let go. He’s doing the teas', ask: 'It was dark, and I was cold, and somebody opened a door.',
  },
  line: {
    can: (s) => s.lit.length > 2 && !!s.links?.length, now: (s) => s.links?.length ?? 0, step: 1, name: (n) => `the Feast of the ${nth(n)} Wire`, for: () => 'It’s for when you joined up two more towns. They’d never spoken before. Then they never stopped.',
    act: ['Two old men sit back to back. They’re towns. One of them’s Tuesday, for some reason.', 'You come on with a very long piece of string. You’re a girl of about nine, with a moustache.', '“Hello?” says one town. “Hello,” says the other. There’s not a dry eye. One of them’s the prompter.'], wrong: 'I haven’t got a moustache', right: 'she’s still got the moustache. She wouldn’t give it back. But we’ve put in the programme that it’s hers', ask: 'They said hello. Then neither of them could think of anything. Then neither of them would hang up.',
  },
  friend: {
    can: (s) => s.lit.length > 0 || S.friends(s) > 1, now: (s) => S.friends(s), step: 1, name: () => 'the Feast of the New Friend', for: () => 'It’s for when you made a friend. You haven’t met them yet, I don’t suppose. Oh, you’ll LIKE them.',
    act: ['Somebody comes on with a paper bag over their head. There’s a question mark on the bag.', '“Do you like soup?” you say. You’re being played by a tall lady with a ladle.', '“I DO like soup,” says the bag. Everybody cheers for quite a long time.'], wrong: 'Nobody asked about soup', right: 'we’ve cut the soup. It ran short, so there’s a song about a hat', ask: 'I said something daft, and they laughed. That was about all of it.',
  },
  worlds: {
    can: () => true, now: (s) => Object.values(s.worlds).filter((w) => w.seed >= 0 && w.visits > 0).length, step: 6, name: (n) => `the Feast of the ${nth(n)} Door`, for: (n) => `It’s for when you’d been to ${n} worlds. You sat down for a bit, after, and you had a biscuit. We do the biscuit as well.`,
    act: ['There’s a door frame on wheels. You go through it. You go through it again. They’re doing all of them.', 'After eleven, somebody in the front row starts to count out loud, to help.', '“And then,” says the narrator, “a BISCUIT.” It’s brought in on a cushion. It gets a standing ovation.'], wrong: 'It wasn’t on a cushion', right: 'the biscuit’s on a plate now. There were letters', ask: 'I didn’t feel any different. Then I sat down, and I did.',
  },
};
const KINDS = Object.keys(DAYS) as Kind[];
const today = (): Day | undefined => DAYS[String(G.d?.flags.hol ?? '') as Kind];
const due = (): boolean => { const d = today(); return !!d && d.now(G.save) >= flag('holN'); };
/** Picked the first time you turn up, and kept until you've done it. The same dice for the same save. */
export function choose(s = G.save, k = flag('holK')): { hol: Kind; n: number } {
  const last = G.d?.flags.hol, l = KINDS.filter((q) => DAYS[q].can(s) && q !== 'worlds' && q !== last), hol = l.length ? l[hash32(hash32(s.born | 0, 0xfea57), k) % l.length]! : 'worlds', d = DAYS[hol];
  return { hol, n: hol === 'worlds' ? Math.ceil((d.now(s) + d.step) / 5) * 5 : d.now(s) + d.step };
}
function announce(k: number): void { const q = choose(G.save, k); setFlag('hol', q.hol); setFlag('holN', q.n); setFlag('holK', k); setFlag('seen', 0); }
const title = (): string => today()?.name(flag('holN')) ?? 'the Feast';
const marshal = () => G.person('blythe');

let cast3: Actor[] = [], met = false;
const boards = (): P2 => ({ x: G.map.centre.x, y: G.map.centre.y - 6 });
async function hail(a: Actor): Promise<void> {
  met = true; setFlag('hail'); const say = by(a), d = today()!;
  await scene(async () => {
    look(a); a.face(G.player.x, G.player.y); await say('You CAME! In person! And on the day!', 47); await say(`Happy ${title().replace(/^the /, '')}!`);
    await hero('Happy what?'); await say(d.for(flag('holN'))); await hero('I haven’t done that.'); await say('No, no. Not YET.'); await tell('Somebody’s putting paper hats on a row of rabbits. It’s all been going on for some time.');
    await say('We do it every year. There’s a play. We’ve never had anybody in it who was there.', 44); look(null);
  });
}
async function play(a: Actor): Promise<void> {
  const say = by(a), d = today()!; let part = 0;
  await say('We’re a body short. Mr Oddy’s got a foot.');
  const k = await pick([{ t: 'Play yourself', tag: 'heart', run: () => { part = 1; } }, { t: 'Play the dog', tag: 'joke', run: () => { part = 2; } }, { t: 'Sit and watch', tag: 'talk', run: () => { part = 3; } }, { t: '“Later, perhaps.”', tag: 'bye' }], 'Who will you be?'); if (k === 3 || !part) return;
  if (part === 1) await say('Oh, you’re not really the TYPE. But have a go.'); if (part === 2) await say('Oh, would you? The last one kept wandering off.'); if (part === 3) await say('Front row. Mind the rabbits.');
  G.ui.endTalk(); await G.ui.fade(true); const b = boards(), at = part === 3 ? { x: b.x, y: b.y + 84 } : { x: b.x + 34, y: b.y + 18 }, q = G.map.nearestFree(at.x, at.y, 7); G.player.x = q.x; G.player.y = q.y; G.player.face(b.x, b.y + (part === 3 ? 0 : 90)); G.snapCam(); await wait(0.3); await G.ui.fade(false);
  await scene(async () => {
    look(b); for (const p of G.actors) if (p.person && p.team === 'folk' && !p.hidden) p.face(b.x, b.y); G.sfx('perfect'); await tell(d.act[0]!); const c = cast3[0]; G.ui.endTalk(); if (c) await walkTo(c, b.x - 20, b.y + 26, 60); await tell(d.act[1]!);
    if (part === 1) { await tell('It’s your line. Everybody’s mouthing it.'); await pick([{ t: 'Say what you’d really say', tag: 'talk', run: async () => { await hero(d.ask); await tell('There’s a silence. Somebody coughs. “That isn’t in it,” says a voice at the back. “No,” says somebody else. “Ssh. It’s better.”'); setFlag('ad'); } }, { t: 'Say it like they’re all saying it', tag: 'joke', run: async () => { await hero('BEHOLD!'); await tell('It brings the house down. An old lady throws a carnation. It’s still in the pot.'); } }]); }
    if (part === 2) { await hero('Woof.'); await tell('You get a round of applause. You do it again. You get a biscuit. You can see how it happens.'); }
    await tell(d.act[2]!); G.sfx('level'); for (let i = 0; i < 40; i++) G.addFx({ x: b.x + (Math.random() - 0.5) * 300, y: b.y - 120 - Math.random() * 40, dur: 1.6 + Math.random(), size: 4, color: ['#ff9ad0', '#ffd98a', '#9fe0ff', '#b8ff9a'][i % 4]!, vx: (Math.random() - 0.5) * 30, vy: 60 + Math.random() * 30 });
    await tell(part === 3 ? 'You clap till your hands hurt. You’ve got something in your eye. It’s probably a hat.' : 'You all hold hands and bow. The hand on your left’s about eight years old, and it’s sticky, and it doesn’t let go straight away.');
  });
  look(null); const first = !flag('sdone'); setFlag('seen'); setFlag('part', part); if (first) { log(`In Nearly Morrow it’s ${title()}. It’s for something I haven’t done. They’ve got a play about it, and there’s a biscuit.`); finished(); G.award('rift', 2); } G.persist();
}
/** You've done it now. They want to know if they got it right. */
async function dayAfter(a: Actor): Promise<void> {
  const say = by(a), d = today()!, n = flag('holK');
  await scene(async () => {
    look(a); await say('You’ve done it! It’s in your FACE. Sit down. Somebody get a chair.', 47); await say(`So it’s not ${title()} any more. It’s only a thing that happened. We’ve never had one of those before.`); await say('What was it like? Really?');
    await pick([
      { t: `“${d.wrong}.”`, tag: 'joke', run: async () => { await say('Oh, no.'); await say('…Are you sure?'); await tell('It goes round the square in a whisper. A man takes his hat off.'); await say(`Right. We’ll put it right for next year. By tomorrow, ${d.right}.`); setFlag('fix', 1); } },
      { t: `“${d.ask}”`, tag: 'heart', run: async () => { await tell('Nobody says anything. Somebody’s writing it down. They’ve got their tongue out.'); await say('That’s much better than ours.', 44); await say('We’ll do both.'); setFlag('fix', 2); } },
      { t: '“It was just how you do it.”', tag: 'talk', run: async () => { await say('Even the rabbits?'); await hero('Especially the rabbits.'); await tell('It’s the best thing that anybody’s ever said to them. You can see it going from face to face like a lamp being carried through a house.'); setFlag('fix', 3); } },
    ]); look(null);
  });
  announce(n + 1); setFlag('done', flag('done') + 1); G.fame(4); if (flag('done') <= 3) G.award('rift', 2);
  await say(`Now then. Next is ${title()}. We’ve had the bunting up since Thursday.`); await hero('What’s that one for?'); await say(today()!.for(flag('holN'))); if (flag('done') === 1) log('I went back to Nearly Morrow and told them how it really went. They’d got it wrong. They’d got it better, in places.'); G.persist();
}
STORY['sec.blythe'] = {
  plain: true, safe: true, before: async (a) => { if (!flag('hail')) { await hail(a); return 'menu'; } if (due()) { await dayAfter(a); return 'menu'; } return 'menu'; },
  greet: () => (flag('seen') ? ['Same time tomorrow! It’s always tomorrow.', 'They’re still talking about your bow.', 'No hurry. You’ll do it when you do it. We’ll be here. We’ve got a lot of cake.'][S.day(G.save) % 3] : flag('done') ? `It’s ${title()}! Are you stopping for the play?` : 'It’s nearly curtain up. It’s been nearly curtain up all day.'),
  topics: (a): Topic[] => {
    const say = by(a), l: Topic[] = []; if (flag('hail')) l.push({ t: flag('seen') ? 'Do the play again' : 'What’s this about a play?', tag: 'quest', run: () => play(a) });
    l.push({ t: 'How do you know I’m going to do it?', tag: 'ask', run: async () => { await say('Well, it’s in the calendar.'); await say('Somebody has to be looking forward to it. You’re always so busy with what’s gone wrong.', 60); } });
    l.push({ t: 'What if I don’t?', tag: 'fear', run: async () => { await say('Then it’ll be tomorrow a bit longer. We don’t mind. It’s not a bill.'); } }); return l;
  },
};
const SAYS: [() => boolean, string[]][] = [
  [() => flag('fix') === 2 && flag('done') > 0, ['We do your bit first, now. The quiet one. Then we do the one with the rabbits.', 'My girl says your line. She does it to the wall, for practice.']],
  [() => flag('fix') === 1 && flag('done') > 0, ['We’ve had to change it. There was a vote. It went to a second ballot.', 'It’s all accurate now. It’s eleven minutes shorter.']],
  [() => flag('fix') === 3 && flag('done') > 0, ['You said it was just like that. Just like that! I was the back of something.']],
  [() => flag('seen') > 0, ['You were very good. You weren’t very like you.', 'I cried at the end. I cry at the start as well.']],
  [() => true, ['Happy day! Oh, you don’t know yet. I won’t say a word.', 'I’ve been doing the bunting since I was six.', 'Is it true about the biscuit? No. Don’t tell me.']],
];
const says = (n: number): string => { const l = SAYS.find(([f]) => f())![1]; return l[n % l.length]!; };
let turn = 0;
/** What anybody else here has to say about it. */
export const feastTopics = (a: Actor, say: (t: string) => Promise<void>): Topic[] => (G.kind === 'world' && G.prof?.secret === 'feast' && a.person && !a.person.story && !a.ally ? [{ t: 'What’s the party for?', tag: 'talk', run: () => say(says(turn++)) }] : []);

export const feast: Place = {
  id: 'feast', log: 'There’s bunting. There’s my name on some of it.',
  aside: { runa: 'They’re celebrating before the hunt? That’s how you lose the hunt.', sable: 'Free cake. I’m not asking any questions.', thessaly: 'They’re all so happy about something. You can hear that they don’t know what.', juno: 'You can’t have an anniversary BEFORE. I need to sit down.', '*': 'Is it your birthday? You should’ve said.' },
  build: (m, p): Person[] => {
    m.groups = m.groups.filter((g) => Math.hypot(g.x - m.centre.x, g.y - m.centre.y) > 700); const C = m.centre; mow(m, C.x, C.y, 190, 130);
    for (const s of [-1, 1]) for (const k of [0, 1]) deco(m, 'pr_life_22', C.x + s * (70 + k * 78), C.y - 66 + k * 24, { scale: 1.6 });
    deco(m, 'pr_life_23', C.x - 118, C.y + 18, { bw: 34, bh: 14 }); m.rebuildSolid(); const a = m.nearestFree(C.x + 62, C.y + 48, 8);
    return [cast('blythe', 'Marshal Blythe', 'flor1', 'elder', ['warm', 'proud'], 2, a, 0, { story: 'sec.blythe', still: true, title: 'Keeper of the Calendar' }), ...crowd(p, m)];
  },
  lay: () => {
    if (!today()) announce(0); met = flag('hail') > 0; const C = G.map.centre, at = (x: number, y: number) => foot(C.x + x, C.y + y), b = boards();
    lay('pr_life_16', at(128, 20), { bw: 36, bh: 14, label: 'A cake' }, async () => {
      const w = S.day(G.save) + 1; if (flag('ate') === w) { await tell('There’s still most of it left. There always is.'); return; } await tell(`It says HAPPY ${title().replace(/^the /, '').toUpperCase()}, in icing. There’s more icing than cake. There had to be.`);
      await pick([{ t: 'Have a piece', tag: 'heart', run: async () => { setFlag('ate', w); G.player.hp = G.player.maxHp; G.sfx('heal'); await tell('It’s lemon. It’s the best cake you’ve ever had for something you haven’t done.'); } }, { t: 'You haven’t earned it yet', tag: 'bye' }]);
    });
    lay('pr_tale_11', at(-150, 40), { bw: 22, bh: 10, label: 'The calendar' }, async () => { await tell(`It’s got three hundred and sixty-six days on it. Today’s got a ring round it. ${title().replace(/^t/, 'T')}.`); await tell('Tomorrow’s got a ring round it as well. So have all the others. They haven’t been written in yet. Somebody’s sharpened the pencil.'); });
    cast3 = []; [['imp', -60, 34, 0], ['oldman', -30, -14, 0]].forEach(([s, x, y]) => { const q = at(x as number, y as number), a = hound(s as string, q); a.human = true; a.r = 9; cast3.push(a); }); for (let i = 0; i < 3; i++) { const q = at(40 + i * 26, 78), h = hound('rabbit', q); roam(h, q, 40, 40); }
    put('', b, { label: 'A stage, in chalk' }, 'It’s a square, in chalk. There’s an X, and a name by the X. It’s yours. It’s spelled the way a child would spell it.');
  },
  tick: () => { if (met || G.kind !== 'world' || G.busy || G.dead) return; const a = marshal(); if (a && !a.hidden && Math.hypot(a.x - G.player.x, a.y - G.player.y) < 140) void hail(a); },
  bark: () => (flag('hail') ? (due() ? ['Oh, look at your FACE.'] : ['Happy day!', 'Mind the bunting.', 'Nearly curtain up.']) : undefined),
  task: () => (!flag('hail') || flag('seen') && !due() ? undefined : { title: 'Nearly Morrow', icon: 53, goal: due() ? 'Tell Marshal Blythe how it really went' : 'See the play', at: marshal }),
  end: () => { cast3 = []; met = false; },
};

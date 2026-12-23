// People who come back, and what has happened to their chair.
import { fill } from '../../game/folk.ts';
import { roam } from '../../game/echoes.ts';
import { G } from '../../game/game.ts';
import * as S from '../../game/state.ts';
import { STORY } from '../../game/talk.ts';
import type { Person } from '../../world/people.ts';
import { clear, foot } from '../mysteries/lib.ts';
import { by, cast, hero, pick, scene, tell, walkTo } from '../lib.ts';
import { known, parts, type Cx, type Life } from './lib.ts';

const some = (id: string, name: string, sprite: string, job: string, traits: Person['traits'], o: Partial<Person> = {}): Person => cast(id, name, sprite, job, traits, 2, { x: 0, y: 0 }, 0, { story: id, ...o });
const day = (n: number) => (S.day(G.save) + G.seed) % n;

/** A house with two sets of keys. */
const orrin = (x: Cx): Person => some('lf_orrin', 'Orrin', 'sailor', 'drifter', ['proud', 'warm'], { hue: 200, title: x.r.end ? `Lives in ${x.town}` : 'Has a key' });
export const taken: Life = {
  id: 'taken', title: 'Somebody Else’s Curtains', kind: 'return',
  cast: (l, _s, r) => { const q = parts(l, r, ['a', 'b']); return q && l.find((p) => p.id === q.b)!.home !== l.find((p) => p.id === q.a)!.home ? q : null; },
  call: () => ['There’s somebody on my step. They’ve got a key. It fits.', 'We’re being very polite about it. I’d like somebody to come and stand near us while we’re being polite.'],
  start: async (_x, _a, say) => { await say('They say it’s their house. I woke up in the square with everybody else and it was empty. I needed somewhere. I’ve put shelves up.'); await say('They haven’t raised their voice. I’d find it easier if they did.', 50); },
  goal: (x) => (x.f('spoke') ? 'Decide whose house it is, or look round the back' : 'Talk to whoever’s on the step'),
  aim: (x) => (x.f('spoke') ? x.who('a') : G.person('lf_orrin')),
  lay: (x) => {
    const e = x.r.end, o = orrin(x), d = x.door('a');
    if (e === 'theirs') { const n = x.at('off', () => clear(d.x + 190, d.y + 50, 40)); x.lay('lm_tent', n, { bw: 60, bh: 20 }); x.stand(o, foot(n.x, n.y + 30)); return; }
    x.stand(o, e ? foot(d.x + 40, d.y + 22) : foot(d.x + 26, d.y + 6)); if (e) return;
    x.lay('pr_home_6', x.by('a', 74, -8), { bw: 20, bh: 6, label: 'The back window' }, async () => {
      if (x.r.at < 1) { await tell('A back window. It isn’t your house. You leave it alone.'); return; }
      await tell('It’s a small room. The bed’s made. There’s a coat on the hook, and it’s been brushed.'); await tell(`Everything else in the house is ${x.n('a')}’s. Nobody’s moved a thing in here, and there isn’t any dust.`); if (!x.f('saw')) { x.set('saw'); G.sfx('quest'); }
    });
  },
  topics: (x, a, say) => {
    if (!x.is(a, 'a') || x.r.at < 1) return [];
    return [
      ...(x.f('saw') && !x.f('told') ? [{ t: 'Ask about the back room', tag: 'ask' as const, run: async () => { await say('I do it on Sundays. I don’t know whose it is. It felt rude to let it go.'); await say('It’s a good coat. I thought somebody’d be cross if the moths got it.', 45); x.set('told'); } }] : []),
      { t: 'About the house', tag: 'quest', off: x.f('spoke') ? undefined : 'Talk to both of them', run: async () => {
        const c = await pick([{ t: 'Show Orrin the back room', tag: 'heart', off: x.f('told') ? undefined : 'You’d need a reason' }, { t: 'It’s Orrin’s house', tag: 'side' }, { t: 'It’s yours now', tag: 'side' }, { t: 'I’m still thinking', tag: 'bye' }]);
        if (c === 0) { await together(x); return 'end'; }
        if (c === 1) { await say('Yes. I know. I’ve known since the key.', 45); await say(`${x.n('b')}’s got a room. I’ll leave the shelves. They’re good shelves.`); x.end('orrin'); return 'end'; }
        if (c === 2) { await say('I thought I’d feel better than this if you said that.'); await say('I’ll ask if they want the coat.'); x.end('theirs'); return 'end'; }
      } }];
  },
  ends: {
    both: (x) => `Orrin came home to ${x.town} and found ${x.n('a')} living there. ${x.n('a')} had been brushing Orrin’s coat every Sunday without knowing whose it was. There’s two names on the door now.`,
    orrin: (x) => `Orrin got the house back in ${x.town}. ${x.n('a')} left the shelves.`,
    theirs: (x) => `${x.n('a')} kept the house in ${x.town}. Orrin’s got a tent round the side, and a coat. I said it. I don’t know if I was right.`,
  },
  now: (x, a) => (x.r.end === 'both' ? (x.is(a, 'a') ? ['Orrin does Sundays now. I’m not allowed near the coat.', 'We had a row about the curtains. It was lovely.'] : ['There’s two of them in that house, and one opinion each about the shelves.']) : x.r.end === 'orrin' ? (x.is(a, 'a') ? [`I’m at ${x.n('b')}’s. I go round and look at my shelves.`] : [`${x.n('a')} still knocks on that door by mistake. Orrin’s started leaving it open.`]) : x.is(a, 'a') ? ['I take Orrin a plate out. They bring it back clean. We’re getting somewhere.'] : ['Orrin’s tent has got a doormat now.']),
};
async function together(x: Cx): Promise<void> {
  const a = x.who('a')!, o = G.person('lf_orrin')!, say = by(a), O = by(o);
  await scene(async () => {
    G.cam.focus = { x: (a.x + o.x) / 2, y: (a.y + o.y) / 2 }; a.face(o.x, o.y); o.face(a.x, a.y);
    await say('There’s a room at the back I don’t use. I think you’d better see it.'); await tell('They’re gone about as long as it takes to look at a small room.');
    await O('That’s my coat.', 45); await O('Somebody’s sewn the button back on.'); await say('It was driving me mad.');
    await O('I’m not giving up the front bedroom.'); await say('It’s got my shelves in it.'); await O('They’re not level.'); await tell('They’re still at it when you leave. The door’s open, and there are two coats on the hook.');
  });
  x.end('both');
}
STORY.lf_orrin = { plain: true, safe: true,
  greet: () => { const x = cx('taken'); return !x ? 'Evening.' : x.r.end === 'both' ? ['They’ve put another shelf up. I said nothing. I moved it a bit.', 'Come in. Mind the paint. We couldn’t agree, so it’s two colours.'][day(2)] : x.r.end === 'orrin' ? 'It’s very quiet, with it all to myself. I’d thought I wanted that.' : x.r.end ? 'It’s a good tent. I can see my window from here.' : 'I went to see about some work, two towns over. It took a while.'; },
  topics: () => { const x = cx('taken'); if (!x || x.r.end || x.r.at < 1) return []; return [{ t: 'Is this your house?', tag: 'ask', run: async () => { const say = by(G.person('lf_orrin')!); known(orrin(x), x.seed); await say('I put that step in. There’s a fossil in it. People always stand on it.'); await say('I’ve been stood here looking at a chair I don’t know, in my own window.', 45); await say('I’m not angry. I’d been practising what I’d say when I got in, that’s all. There was going to be a kettle.'); x.set('spoke'); } }]; } };

/** She only went for bread. */
const tam = (x: Cx): Person => some('lf_tam', 'Tam', 'wrenkid', 'child', ['loyal', 'proud'], { hue: 150, title: x.r.end ? `The big sister, ${x.town}` : 'Has some bread' });
export const hour: Life = {
  id: 'hour', title: 'Gone an Hour', kind: 'return',
  cast: (l, _s, r) => parts(l, r, ['a', 'b']),
  call: () => ['My big sister went out for bread when I was six. She’s just come up the road with it.', 'She’s nine. She’s looking for somebody small. I don’t know how to be the one who tells her.'],
  start: async (x, _a, say) => { await say('She walked straight past me. She said excuse me.', 45); if (x.p('a')!.species !== 'human') await say('Yes, I know. Different mothers. Same dinner table. Nobody ever thought it was interesting but you.'); await say('She’s down by the road, waiting for me to come out and be told off. We used to get measured on that doorpost. I haven’t been able to look at it.'); },
  goal: (x) => (x.f('met') ? `Help ${x.n('a')} tell Tam` : 'Find Tam, near where you came in'),
  aim: (x) => (x.f('met') ? x.who('a') : G.person('lf_tam')),
  lay: (x) => {
    const e = x.r.end, m = G.map, d = x.door('a'), post = x.by('a', -44, -2, 26), q = e ? foot(d.x + 50, d.y + 40) : x.at('road', () => { const k = clear(m.spawn.x + (m.centre.x - m.spawn.x) * 0.3, m.spawn.y + (m.centre.y - m.spawn.y) * 0.3, 40); return foot(k.x, k.y); });
    const t = x.stand(tam(x), q); t.scale = 0.86; if (e) roam(t, q, 60, 90);
    x.lay('pr_life_5', post, { bw: 12, bh: 6, label: 'Marks on the doorpost' }, async () => {
      await tell(`Height marks, in pencil. TAM is about level with your elbow. ${x.n('a')} is at your hip.`); await tell(`TAM stops there. ${x.n('a')} goes on, alone, all the way up.`);
      if (e) await tell('There’s a new one. TAM, a finger’s width above the last, and the date.'); else if (x.r.at >= 1 && !x.f('post')) { x.set('post'); G.sfx('quest'); }
    });
  },
  topics: (x, a, say) => (x.is(a, 'a') && x.f('met') ? [{ t: 'About Tam', tag: 'heart', run: async () => {
    const c = await pick([{ t: 'Show her the doorpost', tag: 'heart', off: x.f('post') ? undefined : 'If only she could see it for herself' }, { t: 'I’ll tell her with you', tag: 'talk' }, { t: 'Give it a minute', tag: 'bye' }]);
    if (c === 2) { await say('She’s good at waiting. She must get that from somewhere.'); return; }
    await meetTam(x, c === 0); return 'end';
  } }] : []),
  ends: {
    post: (x) => `Tam went out for bread and was gone an hour. ${x.n('a')} was six when she left ${x.town}. We measured them against the doorpost, and then we had the bread. It was still warm.`,
    told: (x) => `Tam’s back in ${x.town} after an hour. She’s nine. Her little brother or sister is ${x.n('a')}, who’s a good deal more than nine. She’s cross about it, mostly on ${x.n('a')}’s behalf.`,
  },
  now: (x, a) => (x.is(a, 'a') ? ['I’m not allowed out after dark. She was very clear.', 'She checked behind my ears. In front of everybody.', 'She still cuts the crusts off mine. I’ve never said.'] : ['The little one’s the eldest. You get used to it.', `Tam told ${x.n('a')} to stand up straight yesterday, and the whole street did.`]),
};
async function meetTam(x: Cx, post: boolean): Promise<void> {
  const a = x.who('a')!, t = G.person('lf_tam')!, say = by(a), T = by(t);
  await scene(async () => {
    const d = post ? x.by('a', -44, -2, 26) : { x: t.x, y: t.y }, A = foot(d.x + 24, d.y + 22), B = foot(d.x - 14, d.y + 22);
    G.cam.focus = d; a.mode = t.mode = 'script'; t.x = B.x; t.y = B.y; await walkTo(a, A.x, A.y, 110); a.face(t.x, t.y); t.face(a.x, a.y);
    if (post) {
      await T('That’s our post. That’s me. I did that one on tiptoe.'); await T(`Who’s drawn all these on top? ${x.n('a')}’s not that tall. ${x.n('a')}’s about here.`); await say('Stand against it, Tam.');
      await tell(`She does. The pencil’s still level with her head. Then ${x.n('a')} stands next to her, heels to the wood, against the top one.`); await T('…', 45); await T('You got old.'); await say('You said an hour.', 45); await T('There was a queue!');
    } else {
      await say('Tam. It’s me.'); await T('No, you’re not. You’re a grown-up.'); await say('You told me not to touch the stove. I didn’t touch the stove.', 45); await tell('She looks for a long time.'); await T('Did you cry?'); await say('A bit.'); await T('I said an hour! Who’s been doing your tea?');
    }
    await T('Well, it’s still warm. Sit down. You have to have the end bit. You like the end bit.'); known(tam(x), x.seed);
    await hero('I’ll leave you to it.'); await T('You can have a middle bit.'); G.player.hp = G.player.maxHp; G.sfx('heal');
  });
  x.end(post ? 'post' : 'told');
}
STORY.lf_tam = { plain: true, safe: true,
  greet: () => { const x = cx('hour'); return !x ? 'Hello.' : x.r.end ? [`I’m the big one. It’s just that I’m shorter.`, `${x.n('a')} snores now. That’s new.`, 'I’m going for bread. Somebody’s got to come with me. That’s the rule now.'][day(3)] : 'Have you seen a little one? About so high. Cries if you’re late.'; },
  topics: () => { const x = cx('hour'); if (!x || x.r.end || x.r.at < 1 || x.f('met')) return []; return [{ t: 'How long have you been gone?', tag: 'ask', run: async () => { const say = by(G.person('lf_tam')!); await say('An hour. I said an hour, and it’s been an hour. There was a queue.'); await say(`${x.n('a')}’ll be in a state. I had to do the bow on the shoes twice before I went. Somebody’s painted our door.`, 47); await say('You could tell them I’m here. If you see them first. Don’t say I ran.'); x.set('met'); G.sfx('quest'); } }]; } };

/** Past the last fence, and no closer. */
const wick = (x: Cx): Person => some('lf_wick', 'Wick', 'miner', 'drifter', ['timid', 'loyal'], { hue: 40, title: x.r.end === 'in' ? `Back in ${x.town}` : 'Past the last fence' });
const STEP = [['Do they know I went?', 'No. I won’t say it for you, either', 'They know. They don’t mind', 'I don’t know. Let’s find out'], ['What if they’d have lived, if I’d said?', 'It wasn’t the sort of thing you could shout about', 'Then they’d be cross. Let’s go and see', 'Did you know what it was?'], ['What do I say first?', 'Hello', 'The truth, and then hello', 'Ask about the soup']] as const;
const BACK = [['That’s fair. I’d want to do it myself.', 'You don’t know that. But it’s kind.', 'All right. You go in front.'], ['No. I had a feeling. You can’t ring a bell for a feeling.', 'I could stand cross. I’m used to cross.', 'No. My ears hurt, and all the birds went one way. So I went the same way.'], ['That’s quite good, isn’t it? Hello.', 'In that order? You’re harder than you look.', 'What soup? There’s soup?']] as const;
export const edge: Life = {
  id: 'edge', title: 'The Far Side of the Fence', kind: 'return',
  cast: (l, _s, r) => parts(l, r, ['a', 'b']),
  call: () => ['There’s somebody out past the last fence. Been there three nights. We wave. They wave. Then they look at their shoes.', 'We think it’s Wick, who used to live here. You’re good with people who won’t come in.'],
  start: async (_x, _a, say) => { await say('Wick went off the day before it all stopped. Bag packed. Didn’t say a word to anybody. We only worked it out after.'); await say('I’m not after a reason. I’ve put a bowl by. It’s soup. It’s on its third day of being soup.'); },
  goal: (x) => (x.f('walk') ? 'Walk Wick into town' : 'Talk to Wick, out past the fence'),
  aim: () => G.person('lf_wick'),
  lay: (x) => {
    const m = G.map, k = x.r.end === 'in' ? 0 : 1, out = x.at('fence', () => { const a = Math.atan2(m.spawn.y - m.centre.y, m.spawn.x - m.centre.x); return clear(m.centre.x + Math.cos(a) * Math.min(620, Math.hypot(m.spawn.x - m.centre.x, m.spawn.y - m.centre.y) * 0.8), m.centre.y + Math.sin(a) * 420, 50); });
    if (k) { x.lay('pr_myst_15', { x: out.x + 40, y: out.y - 6 }, { bw: 30, bh: 6 }); if (x.r.end) { x.lay('lm_tent', { x: out.x - 54, y: out.y - 8 }, { bw: 60, bh: 20 }); x.lay('pr_life_8', { x: out.x + 20, y: out.y + 10 }, { label: 'A bowl and a lamp', light: { r: 80, c: '#ffc36b', dy: -14, flicker: true } }, () => tell('Soup, with a plate on top to keep the heat in. It’s fresh. There’s another bowl underneath, washed, waiting to go back.')); } }
    const w = x.stand(wick(x), k ? foot(out.x, out.y + 20) : foot(m.centre.x - 70, m.centre.y + 70)); if (!x.r.end) w.face(m.centre.x, m.centre.y);
  },
  ends: {
    in: (x) => `Wick left ${x.town} the day before it went quiet, and never forgave Wick for it. ${x.n('a')} had soup on.`,
    lamp: (x) => `Wick’s still past the last fence in ${x.town}. There’s a lamp out there now, and somebody takes a bowl.`,
  },
  now: (x, a) => (x.r.end === 'in' ? (x.is(a, 'a') ? ['Wick’s had three bowls. It’s mostly the one onion by now.'] : ['Wick gets a feeling about the weather most days. We’ve started writing them down. Two out of nine.', 'If Wick packs a bag, we’re all packing a bag. That’s the agreement.']) : ['It’s my night to take the soup out. We don’t say anything. It’s nice.', 'Wick came as far as the fence on Thursday. Leant on it.']),
};
STORY.lf_wick = { plain: true, safe: true,
  greet: () => { const x = cx('edge'); return !x ? 'Hello.' : x.r.end === 'in' ? ['I’ve got a feeling about today. Probably just a feeling.', 'I say good morning to everybody. In case.'][day(2)] : x.r.end ? 'You get a good view of all their windows from here. They leave the curtains open.' : 'I’m not stopping. I’m only looking at the lights.'; },
  topics: () => {
    const x = cx('edge'); if (!x || x.r.at < 1 || x.r.end === 'in') return []; const w = G.person('lf_wick')!, say = by(w);
    return [...(x.f('spoke') ? [] : [{ t: 'Why don’t you come in?', tag: 'ask' as const, run: async () => { known(wick(x), x.seed); await say('I went the day before. I had a feeling, so I packed a bag, and I didn’t tell anybody.'); await say('I got as far as the next valley. I looked back and all the lights had gone out at once.', 45); await say('I’ve been walking back ever since. I thought it’d take longer.'); x.set('spoke'); } }]),
      ...(x.f('spoke') ? [{ t: 'Walk in with me', tag: 'heart' as const, run: async (): Promise<'end'> => { await walkIn(x); return 'end'; } }] : []),
      ...(x.f('spoke') && !x.r.end ? [{ t: 'You don’t have to come in', tag: 'talk' as const, run: async (): Promise<'end'> => { await say('No?'); await hero(`I’ll tell ${x.n('a')} you’re all right here. They’ve got soup. Somebody could bring it out.`); await say('They’d do that? All this way?', 45); x.end('lamp'); return 'end'; } }] : [])];
  } };
async function walkIn(x: Cx): Promise<void> {
  const w = G.person('lf_wick')!, say = by(w), a = x.who('a'), m = G.map, to = foot(m.centre.x - 70, m.centre.y + 70), from = { x: w.x, y: w.y };
  await scene(async () => {
    w.still = false; w.mode = 'script'; await say('Not fast.');
    for (let i = 0; i < 3; i++) {
      const k = (i + 1) / 3.4, q = m.nearestFree(from.x + (to.x - from.x) * k, from.y + (to.y - from.y) * k, 9), p = m.nearestFree(q.x + 34, q.y + 6, 9);
      G.cam.focus = w; await Promise.all([walkTo(w, q.x, q.y, 70), walkTo(G.player, p.x, p.y, 72)]); w.face(G.player.x, G.player.y); G.player.face(w.x, w.y);
      const [ask, ...o] = STEP[i]!; await say(ask, 50); const c = await pick(o.map((t) => ({ t, tag: 'talk' as const }))); await say(BACK[i]![c]!);
    }
    const q = m.nearestFree(to.x + 34, to.y + 6, 9); await Promise.all([walkTo(w, to.x, to.y, 70), walkTo(G.player, q.x, q.y + 20, 72)]);
    if (a) { a.hidden = false; a.mode = 'script'; await walkTo(a, q.x, q.y, 120); a.face(w.x, w.y); w.face(a.x, a.y); const A = by(a); await say('I knew. I had a feeling, and I went, and I didn’t say.', 45); await A('We all had the feeling, Wick. I had it in the bath. You were the only one with a bag.'); await A('It’s soup. Technically.'); await say('Hello.', 45); a.mode = 'idle'; }
    else { await say('Hello.'); await tell('Somebody opens a window and says it back.'); }
  });
  x.end('in');
}
/** The record for a story, if it is going on where you are standing. */
export function cx(id: string): Cx | undefined { return HERE.f().find((x) => x.r.id === id); }
export const HERE = { f: (): Cx[] => [] };
export { fill };

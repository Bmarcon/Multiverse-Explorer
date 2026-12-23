// Things that go up where something came down.
import { audio } from '../../engine/audio.ts';
import { daytime, roam } from '../../game/echoes.ts';
import { G } from '../../game/game.ts';
import * as S from '../../game/state.ts';
import { site } from '../mysteries/lib.ts';
import { by, hero, pick, scene, tell, wait } from '../lib.ts';
import { bring, grown, parts, type Cx, type Life, type P2 } from './lib.ts';

const today = (n: number) => (S.day(G.save) + G.seed) % n;
/** Whatever has grown on a plot since last time is out of the way again. */
function ground(at: P2, w: number, h: number): void {
  const m = G.map; for (const q of m.props) if (!q.gone && q.kind !== 'building' && !q.label && Math.abs(q.x - at.x) < w / 2 + 16 && q.y > at.y - h * 0.6 && q.y < at.y + h * 0.4 + (q.sprite.startsWith('tr_') ? 100 : 16)) q.gone = true;
  m.groups = m.groups.filter((g) => Math.hypot(g.x - at.x, g.y - at.y) > w / 2 + g.r + 50); m.rebuildSolid();
}

type Use = 'kitchen' | 'school' | 'dance';
const FOR: Record<Use, { t: string; tag: 'gift' | 'ask' | 'heart'; yes: string; names: string[]; open: string[] }> = {
  kitchen: { t: 'Somewhere to eat', tag: 'gift', yes: 'One big table. I said that. I said that first, before anybody. I’ll let the others know it was your idea.', names: ['The Long Table', 'Seconds', 'Mind the Step'], open: ['There’s one table and it goes the whole length of the room. Nobody can get out until everybody’s finished.', 'Somebody’s laid one place too many. Nobody moves it.'] },
  school: { t: 'Somewhere to learn things', tag: 'ask', yes: 'A school. We’ve all forgotten something different, so everybody can teach and everybody’ll have to sit at the little desks.', names: ['The Little Desks', 'Tell Me Again', 'Room One'], open: ['Everybody in town sits down at a desk that’s too small for them.', 'First lesson is what day it is. It takes most of the morning, and it gets quite heated.'] },
  dance: { t: 'Somewhere to dance', tag: 'heart', yes: 'With the roof the way it is? Yes. Good. Somebody had to say it, and I’ve got a reputation.', names: ['The Loose Board', 'Till Late', 'Both Left Feet'], open: ['There’s a floor, a lamp, and one person who can play one thing.', 'They play it eleven times.'] },
};
const NEED: [string, number][][] = [[['scrap', 10], ['screws', 8]], [['cloth', 4], ['copper', 5]], [['alloy', 1], ['screws', 8]]];
const shown = (x: Cx) => (x.r.end ? 3 : x.f('n') - (x.f('n') && S.day(x.s) <= x.f('put') ? 1 : 0));
const plot = (x: Cx) => x.site('p', () => site(150, 120, 0.7));
const CHALK = ['TODAY: how to tell if it’s going to rain. (Look up.)', 'TODAY: long division, with a real one.', 'TODAY: everybody’s name, again, from the back.', 'TODAY: what to do if the lights go out. 1. Knock. 2. Keep knocking.', 'TODAY: maps. Bring what you remember. Somebody bring the river.', 'TODAY: spelling. The word is “necessary”. It was necessary.', 'TODAY: no lesson. The teacher’s learning to swim.'];
export const hall: Life = {
  id: 'hall', title: 'What It’s For', kind: 'rebuild',
  cast: (l, _s, r) => parts(l, r, ['a', 'b']),
  call: () => ['There’s a square of ground here with nothing on it and four opinions about it. You haven’t got one yet. That’s why we’d like yours.', 'It used to be something. Nobody can remember what, only that it was always warm in there.'],
  start: async (x, _a, say) => { await say(`It’s that bit there. We could put anything on it. ${x.n('b')} wants a statue. We’re not having a statue.`); },
  goal: (x) => (!x.r.d.use ? `Tell ${x.n('a')} what to build` : x.f('n') < 3 ? (shown(x) < x.f('n') ? `${x.n('a')} is building. Come back tomorrow` : `Bring ${x.n('a')} what the next stage needs`) : shown(x) < 3 ? 'It’ll be done tomorrow' : 'Go to the opening'),
  aim: (x) => x.who('a') ?? plot(x),
  lay: (x) => {
    if (x.r.at < 1) return; const at = plot(x), n = shown(x), u = x.r.d.use as Use | undefined; ground(at, 150, 120);
    if (!u) { x.lay('pr_myst_16', at, { floor: true, label: 'A square of ground' }, 'Somebody’s walked round it enough times to make a path. There’s a peg at each corner, and one in the middle marked “statue?”'); return; }
    if (n < x.f('n')) x.lay('pr_echo_15', { x: at.x + 96, y: at.y + 14 }, { bw: 50, bh: 14 });
    if (!n) { x.lay('pr_myst_16', at, { floor: true, label: 'A square of ground' }, `Pegged out, with string. The middle peg’s been changed. It says “${u === 'dance' ? 'dancing' : u}”.`); return; }
    x.lay(`lm_hall${n - 1}`, at, { bw: 128, bh: 44, label: n < 3 ? 'The new building' : String(x.r.d.name ?? 'The new building'), ...(n === 3 ? { light: { r: 150, c: '#ffb866', dy: -40 } } : {}) }, () => inside(x, n, u));
    if (!x.r.end) return;
    if (u === 'kitchen') x.lay('pr_echo_0', { x: at.x + 104, y: at.y + 34 }, { bw: 44, bh: 12 });
    if (u === 'school') x.lay('pr_echo_4', { x: at.x + 92, y: at.y + 24 }, { bw: 20, bh: 8, label: 'The board outside' }, () => tell(CHALK[today(CHALK.length)]!));
    if (u === 'dance') { x.lay('pr_home_9', { x: at.x + 96, y: at.y + 24 }, { bw: 14, bh: 6 }); if (daytime()) x.seat('b', { x: at.x + 96, y: at.y + 44 }, -0.4, 1); }
  },
  topics: (x, a, say) => {
    if (!x.is(a, 'a') || x.r.at < 1) return []; const u = x.r.d.use as Use | undefined;
    if (!u) return [{ t: 'I’ve got an opinion', tag: 'quest', run: async () => {
      const k = Object.keys(FOR) as Use[], c = await pick([...k.map((q) => ({ t: FOR[q].t, tag: FOR[q].tag })), { t: 'A statue', tag: 'talk' as const }, { t: 'Let me look at it again', tag: 'bye' as const }]);
      if (c === 3) { await say('Has somebody been talking to you?', 47); return; } if (c > 3) return;
      x.set('use', k[c]!); await say(FOR[k[c]!].yes); await say('I can do the building. It’s the stuff I haven’t got. A bit at a time, there’s no rush. It’s been empty for years.'); x.redo();
    } }];
    const n = x.f('n');
    if (n < 3 && shown(x) === n) return [bring(['For the frame', 'For the walls', 'For the roof'][n]!, NEED[n]!, async () => { x.set('n', n + 1); x.set('put', S.day(x.s)); await say(['That’s the frame. Come back tomorrow and it’ll have corners.', `That’s the walls. ${x.n('b')} wants a window. ${x.n('b')} can have a window.`, 'That’s the roof. That’s the last of it. You’ll come to the opening? It won’t be much. It’ll be a door, opening.'][n]!, 44); x.redo(); })];
    if (n === 3 && shown(x) === 3) return [{ t: 'Is it ready?', tag: 'heart', run: async () => { await open(x, u); return 'end'; } }];
    return [{ t: 'How’s it going up?', tag: 'talk', run: async () => { await say(['I’ve only hit my thumb twice.', 'It’s straight. I’ve checked it against the horizon. I think the horizon’s out.', 'It’s drying. You can’t hurry it. I’ve tried shouting.'][n - 1] ?? 'Slowly.'); } }];
  },
  ends: {
    kitchen: (x) => `${x.town} built a kitchen where something used to be. It’s called ${x.r.d.name}. There’s always one place laid too many.`,
    school: (x) => `${x.town} built a school where something used to be. It’s called ${x.r.d.name}. Everybody’s in it, including the teachers.`,
    dance: (x) => `${x.town} built somewhere to dance where something used to be. It’s called ${x.r.d.name}. One person can play one tune.`,
  },
  now: (x) => (x.r.end === 'kitchen' ? [`Are you coming to ${x.r.d.name}? It’s soup. It’s a different soup.`, 'The spare place got used last week. Somebody walked in off the road. We laid another.'] : x.r.end === 'school' ? ['I got a gold star. I’m a grown adult. I’ve put it on my coat.', 'I’m teaching knots on Friday. I know two.'] : ['We’ve learned a second tune. It’s the first one, slower.', 'My feet hurt. It’s wonderful.']),
};
async function inside(x: Cx, n: number, u: Use): Promise<void> {
  if (n < 3) { await tell(n === 1 ? 'Posts, beams and a great deal of pencil. You can already tell where the door’s going to be. People are using it.' : 'Walls. There’s a window that wasn’t in the plan, with somebody’s elbow prints already in the paint.'); return; }
  if (!x.r.end) { await tell(`It’s finished. The door’s got a ribbon on it. ${x.n('a')} would like you to be here for this.`); return; }
  const k = 'hall:use', d = G.d!, done = d.opened[k] && d.opened[k]! > S.day(x.s);
  if (u === 'kitchen') { if (done) { await tell('They’re washing up. Somebody hands you a cloth.'); return; } await tell(['You’re sat down before you’ve said anything. It’s stew, and somebody’s aunt’s opinion of your coat.', 'They were saving you the spare place. Somebody’s warmed the plate.', 'It’s very good. Nobody will tell you what it is.'][today(3)]!); d.opened[k] = S.day(x.s) + 1; G.player.hp = G.player.maxHp; x.s.energy = S.maxEnergy(x.s); G.sfx('heal'); }
  else if (u === 'school') { await tell(['There’s a desk with your name on it. You can get one knee under.', 'Somebody’s drawn you on the wall. You’re much taller than the building.', 'They’re doing a sum on the board that’s got away from them. You leave them to it.'][today(3)]!); if (!done) { d.opened[k] = S.day(x.s) + 1; for (const p of G.people) { const m = d.people[p.id]; if (m && !m.dead) S.addRel(m, 1); } } }
  else { await tell(['It’s the tune. You know all of it by now. Somebody takes your hand and puts you where you’re supposed to be.', 'You step on three people, and one of them thanks you.', 'Somebody’s moved the lamp so there are more shadows dancing than people.'][today(3)]!); if (!done) { d.opened[k] = S.day(x.s) + 1; audio.sfx('quest', 0.6, 1.2); G.buffs.dash = Math.max(G.buffs.dash, 60); G.player.hp = Math.min(G.player.maxHp, G.player.hp + 40); } }
}
async function open(x: Cx, u: Use): Promise<void> {
  const a = x.who('a')!, say = by(a), F = FOR[u], at = plot(x);
  await scene(async () => {
    G.cam.focus = at; await say('We’ve done a ribbon. It’s a bandage. It wants a name first.');
    const c = await pick([...F.names.map((t) => ({ t, tag: 'talk' as const })), { t: 'You name it', tag: 'bye' as const }]); x.set('name', F.names[c] ?? F.names[0]!);
    await say(c < 3 ? `${F.names[c]}. That’s awful. I love it.` : `${F.names[0]}. I’d thought of it already. I was hoping you’d say that.`, 44); G.sfx('open'); await wait(0.6); for (const t of F.open) await tell(t);
    await hero('What did it used to be?'); await say('No idea. It’s this now.');
  });
  x.end(u);
}

/** Four signatures, two of them the same. */
export const swing: Life = {
  id: 'swing', title: 'The Petition', kind: 'rebuild',
  cast: (l, _s, r) => { const kid = l.find((p) => p.job === 'child'), q = parts(l, r, ['b'], (p) => grown(p) && p.home !== kid?.home); return kid && q ? { a: kid.id, ...q } : null; },
  call: () => ['Is this the one with the light? We had a vote. It was four to nothing. There’s two of us.', 'We want a swing. We’ve asked everybody and they all say “where?” like that’s an answer.'],
  start: async (x, _a, say) => { await say('There’s only one good flat bit, and it’s outside '+ x.n('b') + '’s, and ' + x.n('b') + ' says no because of the noise.'); await say('We’d be quiet. We’d swing quiet.'); },
  goal: (x) => (x.r.d.where ? (x.f('built') ? 'See if anybody’s using the swing' : `Bring ${x.n('a')} the parts for a swing`) : x.f('asked') ? `Tell ${x.n('a')} where it’s going` : `Ask ${x.n('b')} about the noise`),
  aim: (x) => (x.r.d.where || x.f('asked') ? x.who('a') : x.who('b')),
  lay: (x) => {
    if (x.r.at >= 1 && !x.r.end) x.lay('pr_echo_4', x.by('a', 40, 10), { bw: 20, bh: 8, label: 'A petition' }, `WE WANT A SWING. Signed, ${x.n('a')}. Signed, ${x.n('a')} (left hand). There are two more names under that, and a paw print.`);
    if (!x.f('built')) return; const at = place(x); ground(at, 70, 50); const up = S.day(x.s) > x.f('built');
    x.lay('pr_life_0', at, { bw: 50, bh: 12, label: 'The swing' }, async () => {
      if (!x.r.end) { if (!up) { await tell('The paint’s wet. There’s a small handprint in it already.'); return; } await caught(x); return; }
      await tell(x.r.end === 'wall' ? ['The seat’s warm. The grown-up-sized one.', 'There’s a cushion on it. It isn’t a child’s cushion.'][today(2)]! : ['The rope’s been let down a notch. Somebody’s growing.', 'You have a go. It creaks in two places, and then it’s fine.'][today(2)]!); });
    const kid = x.r.end && daytime() ? x.who('a') : undefined; if (kid) { kid.x = at.x + 30; kid.y = at.y + 20; roam(kid, at, 50, 96); }
  },
  topics: (x, a, say) => {
    if (x.r.at < 1) return [];
    if (x.is(a, 'b') && !x.f('asked')) return [{ t: 'About this swing', tag: 'ask', run: async () => { await say('I’m not against swings.'); await say('It’s been so quiet. You’d think I’d want the noise. But I’ve only just got used to hearing my own clock, and I like it. If they’re out there I’ll be listening for them to stop.', 45); await hero('That’s why you don’t want it?'); await say('When they stop, I’ll think it’s happened again. Every time. So. Put it where you like.'); x.set('asked'); } }];
    if (x.is(a, 'a') && x.f('asked') && !x.r.d.where) return [{ t: 'I know where it could go', tag: 'quest', run: async () => {
      const b = x.n('b'), c = await pick([{ t: `Outside ${b}’s, and shout when you go in for tea`, tag: 'heart' }, { t: 'Out by the road, where it’s loud anyway', tag: 'talk' }, { t: 'Still thinking', tag: 'bye' }]);
      if (c === 0) { await say(`So ${b} knows we’ve only gone in? We can do that. We can shout GONE IN FOR TEA. We can shout what tea it is.`, 44); x.set('where', 'wall'); } if (c === 1) { await say('You can see everything from there. You could be a lookout.'); x.set('where', 'road'); }
      if (c < 2) await say('It needs a rope and a plank and a lot of screws. We did a drawing. The plank’s the one with a face.');
    } }];
    if (x.is(a, 'a') && x.r.d.where && !x.f('built')) return [bring('For the swing', [['cloth', 3], ['screws', 10], ['scrap', 4]], async () => { x.set('built', S.day(x.s)); await say('It has to dry. That’s the worst bit of anything.'); x.redo(); })];
    return [];
  },
  ends: {
    wall: (x) => `There’s a swing outside ${x.n('b')}’s in ${x.town}. When they stop, they shout GONE IN FOR TEA, so that ${x.n('b')} knows. I went back at the wrong moment and ${x.n('b')} was on it.`,
    road: (x) => `There’s a swing by the road in ${x.town}. I went back at the wrong moment and ${x.n('b')} was on it.`,
  },
  now: (x, a) => (x.is(a, 'b') ? (x.r.end === 'wall' ? ['GONE IN FOR TEA. It was eggs. I heard them from the back room.', 'I was testing it. Somebody has to.'] : ['I go out there of an evening. It’s on the way to nowhere, so nobody asks.']) : x.is(a, 'a') ? [`${x.n('b')} goes higher than us. Don’t say I said.`] : ['There’s a queue for the swing. I’m not in it. I’m just standing near it.']),
};
const place = (x: Cx): P2 => x.site('p', () => { if (x.r.d.where === 'wall') return x.by('b', 90, 40, 50); const m = G.map; return x.at('road', () => m.nearestFree(m.spawn.x + (m.centre.x - m.spawn.x) * 0.25 + 60, m.spawn.y + (m.centre.y - m.spawn.y) * 0.25, 20)); });
async function caught(x: Cx): Promise<void> {
  const b = x.who('b'), at = place(x); if (!b) { await tell('It creaks when you push it. Somebody’s been oiling it.'); x.end(String(x.r.d.where)); return; }
  await scene(async () => {
    G.cam.focus = at; b.hidden = false; b.mode = 'idle'; b.still = false; b.x = at.x; b.y = at.y + 6; b.face(at.x, at.y + 40); b.hop = 0.6; const say = by(b);
    await tell(`${x.n('b')} is on it. ${x.n('b')} is going quite high.`); await say('I was testing it.', 47); await hero('And?'); await say('It wants testing more.');
  });
  x.end(String(x.r.d.where));
}

/** High enough to hear somebody. */
const HEAR = ['Rain, on a roof that isn’t here. Then a cough. Then more rain.', 'Somebody a long way off says “hello?” and then says it again, as if they’d been saying it a while and had stopped expecting much.', 'Your own voice, a second late. You sound tired.'];
export const mast: Life = {
  id: 'mast', title: 'A Very Tall Wire', kind: 'rebuild',
  cast: (l, _s, r) => parts(l, r, ['a']),
  call: () => ['I want to put up a wire. A tall one. I get voices on the kettle, and I think if I had a tall wire I’d get them on the wire.', 'Everybody’s been very kind about the kettle.'],
  start: async (_x, _a, say) => { await say('It isn’t the kettle. It’s what the kettle’s picking up. There’s people out there with their lights on, and they’re talking, and I’m getting one word in ten.'); await say('One of the words was “hello”. So that’s worth going up a pole for.'); },
  goal: (x) => (x.f('up') ? (S.day(x.s) > x.f('up') ? 'Turn the wire until somebody answers' : 'The mast’ll be up tomorrow') : `Bring ${x.n('a')} what a tall wire needs`),
  aim: (x) => (x.f('up') ? stem(x) : x.who('a')),
  lay: (x) => {
    if (!x.f('up')) return; const at = stem(x), up = x.r.end || S.day(x.s) > x.f('up'); ground(at, 60, 40);
    if (!up) { x.lay('pr_echo_15', at, { bw: 50, bh: 14, label: 'Poles and wire' }, 'Laid out in order of length. Each one has been given a number and, further down, a name.'); return; }
    x.lay('lm_mast', at, { bw: 26, bh: 12, label: 'The tall wire', light: { r: 70, c: '#4fe8d0', dy: -90, flicker: true } }, () => turn(x));
  },
  topics: (x, a, say) => (x.is(a, 'a') && x.r.at >= 1 && !x.f('up') ? [bring('For the wire', [['copper', 10], ['circuit', 2], ['battery', 1]], async () => { x.set('up', S.day(x.s)); await say('I’m going up tomorrow. I’ve told everybody not to watch. They’ve all got chairs.', 44); x.redo(); })] : []),
  ends: { heard: (x) => `${x.n('a')} of ${x.town} put up a wire so tall it hears other people’s kettles. It turned out somebody had been saying hello for quite a while. ${x.town} can hold more lines than most now.` },
  now: (x, a) => (x.is(a, 'a') ? ['I said good morning to nine towns. Seven said it back. One was asleep. One was a kettle.', 'If you’re joining lines up at home, we’ve got room for a couple more than most.'] : [`${x.n('a')} was right about the kettle. We’ve all said sorry.`, 'You can hear the weather in four other places if you stand by the wire. It’s raining in three.']),
};
const stem = (x: Cx): P2 => x.site('p', () => site(70, 60, 0.85));
async function turn(x: Cx): Promise<void> {
  if (x.r.end) { await tell(['Somebody’s reading out a recipe. Somebody else, further off, is correcting it.', 'Two people are saying goodnight. They’ve been at it for some time.', 'A dog, a door, and somebody laughing with their mouth full.'][today(3)]!); return; }
  const a = x.who('a'); await tell('There’s a handle at the bottom, off a mangle. Three places where it clicks.');
  for (;;) {
    const c = await pick([{ t: 'Turn it to the first click', tag: 'ask' }, { t: 'Turn it to the second click', tag: 'ask' }, { t: 'Turn it to the third click', tag: 'ask' }, { t: 'Leave it', tag: 'bye' }]); if (c > 2) return;
    G.sfx('dial'); await tell(HEAR[(c + x.seed) % 3]!); if ((c + x.seed) % 3 !== 1) continue;
    const q = await pick([{ t: 'Say hello back', tag: 'heart' }, { t: a ? `Get ${x.n('a')}` : 'Call into town', tag: 'talk' }, { t: 'Keep turning', tag: 'bye' }]); if (q === 2) continue;
    if (q === 0) await hero('Hello. We can hear you.'); else await tell(`“HELLO?” says ${x.n('a')}, much too loud, from about an inch behind you. You hadn’t heard them come up.`);
    await tell('Nothing. Then a chair goes over, a long way away, and somebody shouts for somebody else to come and listen to this.'); G.sfx('quest'); x.end('heard'); return;
  }
}

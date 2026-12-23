// Things that go between one town and another, and things that come in from outside.
import { TAU, dist } from '../../engine/math.ts';
import { ENEMIES } from '../../content/enemies.ts';
import { Actor } from '../../game/actor.ts';
import { later } from '../../game/combat.ts';
import { stranger } from '../../game/echoes.ts';
import { makeFoe } from '../../game/foes.ts';
import { G } from '../../game/game.ts';
import { link } from '../../game/lines.ts';
import * as S from '../../game/state.ts';
import { STORY } from '../../game/talk.ts';
import type { Person } from '../../world/people.ts';
import type { Biome } from '../../world/profile.ts';
import { clear, foot } from '../mysteries/lib.ts';
import { as, by, cast, hero, pick, scene, tell, wait, walkTo } from '../lib.ts';
import { cx } from './back.ts';
import { abroad, known, parts, type Cx, type Life } from './lib.ts';

/** To whoever it may concern. */
export const letter: Life = {
  id: 'letter', title: 'To Whoever Has the Other Light', kind: 'contact',
  cast: (l, seed, r) => { const q = parts(l, r, ['a']), o = q && abroad(seed, r); return q && o ? { ...q, ...o } : null; },
  call: () => ['I’ve written to somebody. I don’t know who. You can see a light from our hill that wasn’t there before, and I think it’s a town.', 'Would you take it? It isn’t long. I’ve done nine of them, and that’s the shortest.'],
  start: async (x, _a, say) => { await say(`It’s that one, low down. You’d know its name. ${x.there}? That’s a good name. I’d been calling it Kevin.`); await say('Don’t read it. You can read it. Don’t tell me if you’ve read it.', 50); x.set('has'); },
  goal: (x) => (x.f('back') ? `Take the answer to ${x.n('a')}` : `Take the letter to ${x.there}`),
  seed: (x) => (x.f('back') ? x.seed : x.to),
  aim: (x) => (x.f('back') ? x.who('a') : x.who('b2')),
  topics: (x, a, say) => {
    if (x.here && x.is(a, 'a') && x.f('has') && !x.f('back')) return [{ t: 'Read the letter first', tag: 'ask', off: x.f('open') ? 'You’ve read it' : undefined, run: async () => { await tell('“We can see your light from the hill. At least, we think it’s yours. If it’s a star, disregard.”'); await tell('“We’re all right. Are you all right? There’s no need to write back. I’ll look out for it anyway.”'); x.set('open'); } }];
    if (x.away && x.is(a, 'b2') && x.f('has') && !x.f('back')) return [{ t: 'There’s a letter for you', tag: 'gift', run: async () => {
      await say('For me? Who’s it from?'); await hero('They don’t know. They don’t know who you are, either.'); await tell(`${x.n('b2')} reads it standing up. Then sitting down.`); await say('“If it’s a star, disregard.”', 45); if (x.f('open')) await say('Somebody’s had this open. You read it, didn’t you? It’s all right. I’d have read it.');
      await say('It isn’t a star. It’s the lamp outside ours. I leave it on because I don’t like the stairs.'); await say('Tell them that. No, wait. I’ll write it down. What’s their name? Don’t tell me. I’ll ask.'); x.set('back'); G.sfx('quest');
    } }];
    if (x.here && x.is(a, 'a') && x.f('back')) return [{ t: 'You’ve got an answer', tag: 'gift', run: async () => {
      await say('Already? I’ve only just stopped regretting it.'); await tell('“Dear Hill. It isn’t a star. It’s outside our house. I’ve been leaving it on because of the stairs. Now I’m leaving it on because of you.”'); await tell('“We’re all right. What’s your name? What’s the hill like?”'); await say('They’ve asked a question. Two questions. You have to answer a question.', 44); await say('How long’s the wire need to be, from here to there? Never mind. We’ll use yours.'); link(x.seed, x.to); x.end('sent'); return 'end';
    } }];
    return [];
  },
  ends: { sent: (x) => `${x.n('a')} of ${x.town} wrote to a light on a hill. It was the lamp ${x.n('b2')} of ${x.there} leaves on because of the stairs.` },
  now: (x, a) => (x.is(a, 'a') ? [`${x.n('b2')} says it’s eleven stairs, and the ninth one’s the trouble.`, 'We put a lamp on the hill as well. So they’d have one to look at.'] : [`If the lamp’s late going on, ${x.n('a')} stands on the hill until it does.`]),
};

/** It has been your move for eleven days. */
export const game: Life = {
  id: 'game', title: 'Your Move', kind: 'contact',
  cast: (l, seed, r) => { const q = parts(l, r, ['a']), o = q && abroad(seed, r); return q && o ? { ...q, ...o } : null; },
  call: (x) => [`I play ${x.n('b2')} over the radio. They’re in ${x.there}. Counters on a board, one move a night, nine o’clock. We’ve never met.`, `It’s been ${x.n('b2')}’s move for eleven days. I don’t like to ask. Would you ask?`],
  start: async (x, _a, say) => { await say(`They’re there. I can hear them breathing. I say “your move, ${x.n('b2')}”, and they say “I’m thinking.” Eleven nights.`); await say('That’s the board. Have a look, if you know the game. You don’t have to know the game.'); },
  goal: (x) => (x.f('why') ? `Tell ${x.n('a')} what’s going on` : `Ask ${x.n('b2')} in ${x.there} why they won’t move`),
  seed: (x) => (x.f('why') ? x.seed : x.to),
  aim: (x) => (x.f('why') ? x.who('a') : x.who('b2')),
  lay: (x) => {
    if (x.away && x.r.end) return void x.lay('pr_life_6', x.by('b2', 48, 10), { bw: 24, bh: 10, label: 'A board, mid-game' }, () => tell('There’s a cup on each side of it. One’s for show.'));
    if (!x.here || x.r.at < 1) return;
    x.lay('pr_life_6', x.by('a', 48, 10), { bw: 24, bh: 10, label: x.r.end ? 'Two boards' : 'A board, mid-game' }, async () => {
      if (x.r.end) { await tell(x.r.end === 'won' ? 'The old game’s been left set out, with a flower on it. The new one’s got four moves on it already.' : 'It’s the same game. There are more counters on it than there were. Somebody’s been making some.'); return; }
      await tell(`You don’t know the rules, but there’s one gap, and it’s the other side’s turn, and every line on the board leads to it. ${x.n('b2')} wins next move.`); if (x.f('why') && !x.f('knew')) { await tell('There’s something else. The dust round that gap’s been wiped. Somebody’s moved a counter out of the way, and then sat and looked at it.'); x.set('knew'); }
    });
  },
  topics: (x, a, say) => {
    if (x.away && x.is(a, 'b2') && x.r.at >= 1 && !x.f('why')) return [{ t: `${x.n('a')} says it’s your move`, tag: 'ask', run: async () => {
      await say('I know it’s my move.'); await say('I win. I’ve seen it for a week. I put the counter down and it’s over, and well done, and then what do we do at nine o’clock?', 45); await say(`I don’t know what ${x.n('a')} looks like. I know they hum when they’re losing. They’ve been humming since the Tuesday.`); x.set('why'); G.sfx('quest');
    } }];
    if (x.here && x.is(a, 'a') && x.f('why')) return [{ t: 'They’ve seen how to win', tag: 'heart', run: async () => {
      if (x.f('knew')) await hero('So have you. You left it open for them.'); await say(x.f('knew') ? 'You’re not supposed to notice that. I thought they could do with a win.' : 'Oh, good. I left it open for them a fortnight ago. I thought they’d never see it.', 47);
      await hero('They have seen it. They don’t want it to stop.'); await say('Oh.', 45);
      const c = await pick([{ t: 'Get a second board', tag: 'heart' }, { t: 'Change the rules so it can’t end', tag: 'talk' }]);
      if (c === 0) { await say('I’ve got one under the bed. I’ve had it a month. I didn’t like to assume.'); await tell(`At nine o’clock ${x.n('a')} says, “Put your counter down, you great lump, and set them up again.” There’s a click. Then a lot of clicks.`); } else { await say('We could make the board bigger. Every time it’s nearly over. We could just keep adding a bit.'); await tell(`At nine o’clock ${x.n('a')} explains this to the radio. The radio says, “That’s cheating.” Then it says, “How much bigger?”`); }
      link(x.seed, x.to); x.end(c === 0 ? 'won' : 'on'); return 'end';
    } }];
    return [];
  },
  ends: { won: (x) => `${x.n('b2')} of ${x.there} finally beat ${x.n('a')} of ${x.town}. They’d both known for a fortnight. They’ve set the board up again.`, on: (x) => `${x.n('a')} of ${x.town} and ${x.n('b2')} of ${x.there} have changed the rules so that nobody can win. It’s nine o’clock every night, and it’s still somebody’s move.` },
  now: (x, a) => (x.is(a, 'a') ? (x.r.end === 'won' ? ['It’s one all. I let them have the first. They let me have the second. Nobody’s said anything.'] : ['The board’s in two rooms now. I’ve had to move the bed.']) : [`Don’t knock at nine. It’s ${x.n('a')}’s move.`]),
};

const nearTown = (x: Cx, k: string, r: number): { x: number; y: number } => x.at(k, () => { const c = G.map.centre, s = G.map.spawn, a = Math.atan2(c.y - s.y, c.x - s.x) + (x.seed % 2 ? 0.8 : -0.8); return clear(c.x + Math.cos(a) * r, c.y + Math.sin(a) * r * 0.8, 60); });

/** Which of the big ones would want an egg kept warm. Some of them are lamps. */
const NESTS: Record<Biome, string> = { frost: 'rimeback', ash: 'anchorcrab', verdant: 'colossus', fungal: 'colossus', glass: 'anchorcrab', drowned: 'anchorcrab', meadow: 'colossus', crystal: 'rimeback', city: 'stormroc', neon: 'stormroc', reef: 'leviathan', autumn: 'stormroc', sky: 'stormroc', bloom: 'honeyqueen', bone: 'stormroc' };
/** It has got the bucket. */
export const nest: Life = {
  id: 'nest', title: 'It’s Got the Bucket', kind: 'enemy',
  cast: (l, seed, r) => (G.profile(seed).danger <= 9 ? parts(l, r, ['a', 'b']) : null),
  call: () => ['Something’s moved in at the edge of town. It’s big, and it’s building. We threw a bucket at it.', 'It’s got the bucket now.'],
  start: async (x, _a, say) => { await say(`${x.n('b')} says it’s one of the old ones, from before. They used to come right up to the houses when there was nobody in.`); await say('It hasn’t hurt anybody. But it’s between us and the well, and it doesn’t sleep, and neither do we.'); },
  goal: (x) => (x.f('left') ? `Tell ${x.n('a')} how it went` : 'See what’s building at the edge of town'),
  aim: (x) => (x.f('left') ? x.who('a') : nearTown(x, 'nest', 430)),
  lay: (x) => {
    const e = x.r.end; if (x.r.at < 1 && !e) return; const at = nearTown(x, 'nest', 430), id = NESTS[G.profile(x.seed).biome];
    if (e !== 'dead' && !x.f('dead')) x.lay('pr_extra_5', at, { bw: 44, bh: 16, label: e ? 'A nest, with a bucket' : 'A nest', scale: 1.2 }, () => tell(e || x.f('left') ? ['One egg, and it’s warm. The bucket’s been put over it the right way up for keeping rain off.', 'Somebody from town has left a second bucket. It’s in the wall already.'][S.day(x.s) % 2]! : 'Fence posts, half a cart and a good deal of somebody’s washing line, all woven in. Down in the middle there’s one egg, and there’s a bucket over it.'));
    else x.lay('pr_echo_13', at, { label: 'A nest, empty', light: { r: 40, c: '#ffb45e', dy: -10, flicker: true } }, 'Somebody’s taken it apart and put the fence back up. They’ve left flowers. They’ve left the bucket.');
    if (e === 'left' || x.f('left') && !x.f('dead')) { const q = foot(at.x + 80, at.y + 20), a = new Actor('wild', ENEMIES[id]!.sprite, q.x, q.y); a.human = false; a.mode = 'script'; a.tag = 'lifebeast'; a.face(at.x, at.y); G.actors.push(a); beasts.push({ a, of: x.seed }); }
  },
  tick: (x) => {
    if (!x.here || G.kind !== 'world' || x.r.at !== 1 || x.f('left') || x.f('dead')) return;
    const at = nearTown(x, 'nest', 430), P = G.player; if (dist(P.x, P.y, at.x, at.y) > 210 || G.actors.some((a) => a.tag === 'lifefoe' && !a.gone)) return;
    const q = G.map.nearestFree(at.x + 60, at.y - 30, 14), id = NESTS[G.prof!.biome], f = makeFoe(id, q.x, q.y, { tag: 'lifefoe', danger: Math.min(7, G.prof!.danger) }); f.stop = 0.35; f.aggro = true; f.cd = 1.4; G.sfx('growl'); G.shake(4); G.toast('It stands in front of the nest', 52);
  },
  held: async (x, a) => {
    await scene(async () => {
      const at = nearTown(x, 'nest', 430); G.cam.focus = at; a.mode = 'script'; a.team = 'wild'; a.moving = false;
      await tell('It’s stopped. It could get past you, and it doesn’t. It backs up until it’s got the nest behind it, and it lies down on top.'); await tell('It’s looking at you over the edge of a bucket.');
      const c = await pick([{ t: 'Lower the wrench and step back', tag: 'heart' }, { t: 'Finish it', tag: 'fight' }]);
      if (c === 1) { x.set('dead'); a.gone = true; G.addFx({ sprite: 'fx_6', x: a.x, y: a.y - 20, dur: 0.8, scale: 1.6, grow: 0.6 }); G.sfx('kill'); await tell('It doesn’t get up. After a while you put the bucket down somewhere it won’t be trodden on.'); }
      else { x.set('left'); a.gone = true; await tell('You go backwards. It watches every step. After the fifth, it pushes something towards you with its nose. It’s a boot. It isn’t yours. You take it, to be polite.'); G.award('boot', 1); }
      x.redo();
    });
  },
  topics: (x, a, say) => (x.is(a, 'a') && (x.f('left') || x.f('dead')) ? [{ t: 'About the thing with the bucket', tag: 'quest', run: async () => {
    if (x.f('dead')) { await say('It’s done? Right. Good. That’s what we asked for.'); await say('What was it building?', 45); await hero('A nest.'); await say('Oh.'); x.end('dead'); return 'end'; }
    await hero('It’s got an egg. It wants somewhere with people to keep the others off.'); await say('It picked us? On purpose?', 47); await say('We’ll go round to the well the other way. It isn’t far. It’s barely far.'); await say('Has it still got the bucket? It can keep the bucket.', 44); x.end('left'); return 'end';
  } }] : []),
  ends: { left: (x) => `Something enormous is nesting on the edge of ${x.town}, with a bucket. Raiders have stopped calling. ${x.n('a')} takes the long way to the well.`, dead: (x) => `I killed the thing that was nesting outside ${x.town}. They’d asked me to. Nobody said well done.` },
  now: (x) => (x.r.end === 'left' ? ['It snores. We’ve all started sleeping again. You wouldn’t think it’d work like that.', 'Raiders came. They got as far as the nest. They apologised to it.', 'We take it our leftovers. It leaves us boots.'] : ['It’s quiet out that side now. I keep listening for it.', 'We put the fence back.']),
};
let beasts: { a: Actor; of: number }[] = [];
export const dropBeasts = (of?: number): void => { for (const x of beasts) if (of === undefined || x.of === of) x.a.gone = true; beasts = beasts.filter((x) => !x.a.gone); };

/** One of them wiped their feet. */
const fitch = (x: Cx): Person => cast('lf_fitch', 'Fitch', 'punk', 'guard', ['bitter', 'loyal'], 5, { x: 0, y: 0 }, 0, { story: 'lf_fitch', hue: 300, title: x.r.end ? `Night watch, ${x.town}` : 'With the raiders' });
export const raiders: Life = {
  id: 'raiders', title: 'The Good Pans', kind: 'enemy',
  cast: (l, seed, r) => (G.profile(seed).danger <= 9 ? parts(l, r, ['a', 'b']) : null),
  call: () => ['We’ve had raiders. They took the good pans. One of them wiped their feet.', 'They said they’d be back. Would you be here for it? We’ve hidden the bad pans.'],
  start: async (_x, _a, say) => { await say('Six of them, scarves up. They had a cart. They knew which cupboard.', 46); await say('We’ve all agreed not to think about that. How they knew which cupboard.'); },
  goal: (x) => (x.f('sent') ? `Talk to ${x.n('a')}` : `Tell ${x.n('a')} you’re ready for the raiders`),
  aim: (x) => x.who('a'),
  lay: (x) => {
    if (!x.r.end) return; const c = G.map.centre;
    if (x.r.end === 'stay') { const q = x.at('watch', () => clear(c.x + 130, c.y + 60, 50)); x.lay('pr_tale_1', q, { bw: 50, bh: 10, label: 'The good pans' }, `All of them, hung up in the square, where anybody can see they’re back. One’s got a dent the shape of a wrench.`); x.stand(fitch(x), foot(q.x - 50, q.y + 24)); } else { const q = x.by('a', 40, 10); x.lay('pr_life_11', q, { bw: 20, bh: 8, label: 'A pan on the step' }, 'One good pan, polished. There’s one of these every so often, they say. Nobody’s ever seen it arrive.'); }
  },
  topics: (x, a, say) => (x.is(a, 'a') && x.r.at >= 1 && !x.r.end ? [{ t: 'I’m ready. Ring the bell', tag: 'fight', run: async () => { await say('We’ll ring it, and then we’ll be indoors. We’ll be right behind you, indoors.'); later(0.4, () => attack(x)); return 'end'; } }] : []),
  tick: (x) => { if (band && (G.dead || !x.here || G.kind !== 'world')) { for (const f of band) f.gone = true; band = null; } },
  held: async (x, a) => {
    for (const f of band ?? []) if (f !== a && !f.dead) { f.gone = true; G.addFx({ sprite: 'fx_6', x: f.x, y: f.y - 14, dur: 0.6, scale: 1, grow: 0.5 }); } band = null;
    const p = fitch(x), F = as('Fitch', p.portrait, p.pitch, a), q = x.who('a');
    await scene(async () => {
      a.mode = 'script'; a.team = 'folk'; a.moving = false; G.cam.focus = a; await tell('The rest of them run for it. This one can’t. The scarf’s come down.');
      if (q) { q.hidden = false; q.mode = 'script'; const t = G.map.nearestFree(a.x + 40, a.y + 10, 8); await walkTo(q, t.x, t.y, 130); q.face(a.x, a.y); a.face(q.x, q.y); }
      const A = q ? by(q) : as(x.n('a'), x.p('a')!.portrait, x.p('a')!.pitch); await A('Fitch.', 45); await F('…Hello.'); await A('You wiped your feet.'); await F('It’s a clean floor.');
      await F('I was away when it happened. I came back and there wasn’t anybody. I knocked on every door here. I had to eat something, so I went with them.', 45); await F('Then they said there was a town with its lights on, and it was this one.'); known(p, x.seed);
      const c = await pick([{ t: 'There’s a door you could knock on now', tag: 'heart' }, { t: 'Go. Don’t come back with them', tag: 'bye' }]);
      if (c === 0) { await A('You can bring the pans back first.'); await F('They’re in the cart. I packed them in straw. I wasn’t going to let that lot chip them.'); } else { await F('That’s fair.'); await A('That’s Fitch. That’s Fitch, going.', 45); }
      if (q) q.mode = 'idle'; a.gone = true; G.save.helped++; x.end(c === 0 ? 'stay' : 'go');
    });
  },
  ends: { stay: (x) => `One of the raiders at ${x.town} was Fitch, who used to live there, and had knocked on every door. This time somebody answered.`, go: (x) => `One of the raiders at ${x.town} used to live there. I let Fitch go. Now and then there’s a clean pan on the step.` },
  now: (x) => (x.r.end === 'stay' ? ['Fitch does nights. Nobody’s better at knowing which cupboard.', 'The pans came back cleaner than they went.'] : ['There was another pan on the step this morning. We’ve started leaving the porch light on.', 'We could’ve asked Fitch to stay. We all just stood there.']),
};
let band: Actor[] | null = null;
export const dropBand = (): void => { band = null; };
function attack(x: Cx): void {
  if (G.kind !== 'world' || !x.here || G.dead || band || x.r.end) return;
  const c = G.map.centre, L: Actor[] = [], n = 3 + Math.min(2, Math.floor(G.danger / 4)); G.sfx('alert'); G.ui.banner('Scarves up', 'One of them hangs back');
  for (let i = 0; i <= n; i++) { const a = (i / (n + 1)) * TAU, q = G.map.nearestFree(c.x + Math.cos(a) * 200, c.y + 30 + Math.sin(a) * 140, 9), f = makeFoe(i === 0 ? 'bruiser' : i === 1 ? 'gunner' : 'raider', q.x, q.y, { tag: 'lifefoe', ...(i ? {} : { name: 'The one at the back' }) }); f.aggro = true; f.cd = 1 + i * 0.2; if (!i) { f.stop = 0.3; f.sprite = 'punk'; f.hue = 300; f.cd = 5; } L.push(f); }
  band = L; for (const a of G.actors) if (a.person && a.team === 'folk' && !a.still && !a.ally) { a.mode = 'flee'; a.modeT = 5; }
}
STORY.lf_fitch = { plain: true, safe: true, greet: () => ['All quiet. I knocked on every door this morning, just to have them answered.', 'I know how I’d get in, if I was them. So I stand there.', 'They gave me the good pan. For my own. I didn’t know what to do with my face.'][S.day(G.save) % 3]! };

/** You cannot hit it. You can sit down. */
const DARK = ['I’m all right.', 'I’m just having a quiet week.', 'You go on. I expect you’ve got things to do.'];
export const step: Life = {
  id: 'step', title: 'No Answer at One House', kind: 'enemy',
  cast: (l, _s, r) => { const q = parts(l, r, ['b', 'a', 'c']); return q && l.find((p) => p.id === q.a)!.home !== l.find((p) => p.id === q.b)!.home ? q : null; },
  call: (x) => [`${x.n('b')}’s not come out since Sunday. There’s dark round the house in the middle of the day.`, 'We’ve knocked. We’ve been polite about it. I think polite might be the wrong thing.'],
  start: async (x, _a, say) => { await say(`It’s the same stuff. The same dark. It’s only little, and it’s only the one house. ${x.n('c')} threw a stone at it and it didn’t mind.`, 50); await say(`${x.n('b')} says they’re all right. You say it like that when you’re not.`); },
  goal: (x) => (x.f('sat') ? `Get ${x.n('a')} and ${x.n('c')} to come and sit too` : `Go to ${x.n('b')}’s door`),
  aim: (x) => (x.f('sat') ? (!x.f('ca') ? x.who('a') : !x.f('cc') ? x.who('c') : x.door('b')) : x.door('b')),
  lay: (x) => {
    const d = x.door('b');
    if (x.r.end) { x.lay('pr_tale_3', { x: d.x + 56, y: d.y + 6 }, { bw: 50, bh: 10, label: 'Three stools' }, `They live here now. The middle one’s got ${x.n('b')}’s cushion on it.`); return; }
    const b = x.who('b'); if (b) { b.hidden = true; b.mode = 'inside'; b.still = true; b.tag = 'in'; } const n = 4 - x.f('ca') - x.f('cc') - x.f('sat');
    for (let i = 0; i < n; i++) { const a = stranger('shadeling', { x: d.x + Math.cos((i / n) * 3 + 0.2) * 52, y: d.y + 10 + Math.sin((i / n) * 3 + 0.2) * 26 }, { alpha: 0.75, human: false }); a.tag = 'lifedark'; beasts.push({ a, of: x.seed }); }
    x.lay('', { x: d.x, y: d.y - 2 }, { label: 'A door nobody’s opened', bw: 0, bh: 0, light: { r: 60, c: '#1a1030', dy: -10 } }, () => sit(x));
  },
  topics: (x, a, say) => {
    if (!x.f('sat') || x.r.end) return [];
    if (x.is(a, 'a') && !x.f('ca')) return [{ t: `Come and sit outside ${x.n('b')}’s`, tag: 'heart', run: async () => { await say('And say what?'); await hero('Nothing much. That’s the idea.'); await say('I can do nothing much. I’ll bring a stool. I’ll complain about the stool.', 44); x.set('ca'); x.redo(); } }];
    if (x.is(a, 'c') && !x.f('cc')) return [{ t: `Come and sit outside ${x.n('b')}’s`, tag: 'heart', run: async () => { await say(`I owe ${x.n('b')} a cup of sugar. I’ve been putting it off. Since before.`); await say('I’ll bring it. It’s gone a bit solid. It’s the thought.', 45); x.set('cc'); x.redo(); } }];
    return [];
  },
  ends: { out: (x) => `The dark got round one house in ${x.town}. You can’t hit it. ${x.n('a')} and ${x.n('c')} came and sat on the step with me and talked about sugar until ${x.n('b')} came out to tell us to keep it down.` },
  now: (x, a) => (x.is(a, 'b') ? ['If I say I’m all right, ask me again. That’s the rule now. I made it.', 'They still come and sit. I’ve told them it’s fixed. They say they like the step.'] : [`We don’t knock at ${x.n('b')}’s. We just sit down and start talking. They come out in the end, to correct us.`]),
};
async function sit(x: Cx): Promise<void> {
  const b = x.p('b')!, B = as(`${b.name}, through the door`, b.portrait, b.pitch);
  if (x.r.at < 1) { await tell('It’s colder here than it is a step away.'); return; }
  if (!x.f('sat')) {
    await tell('It doesn’t come at you. It just stands about, like people waiting for somebody to leave.');
    const c = await pick([{ t: 'Knock', tag: 'talk' }, { t: 'Swing at it', tag: 'fight' }, { t: 'Leave it', tag: 'bye' }]); if (c === 2) return;
    if (c === 1) { G.sfx('swingHeavy'); await tell('The wrench goes through it as if it were smoke. It closes up again. It hasn’t even noticed.'); return; }
    G.sfx('door'); await B(DARK[0]!);
    const q = await pick([{ t: 'All right. I’ll leave you be', tag: 'bye' }, { t: 'Sit down on the step', tag: 'heart' }]);
    if (q === 0) { await B('Thank you. I expect you’re busy.'); await tell('It gets a very little bit darker.'); return; }
    await tell('You sit down. The step’s freezing.'); await B(DARK[1]!); await hero('That’s all right. I’m having a sit.'); await wait(0.8); await tell('One of them isn’t there any more. You didn’t see it go.'); x.set('sat'); x.redo(); await hero('This would go quicker with more people.'); return;
  }
  if (!x.f('ca') || !x.f('cc')) { await B(DARK[2]!); await hero('Not really.'); await tell(`It’s holding. It’ll take more than you. ${!x.f('ca') ? x.n('a') : x.n('c')} might come.`); return; }
  const A = x.who('a'), C = x.who('c'), d = x.door('b'), me = x.who('b'), a = as(x.n('a'), x.p('a')!.portrait, x.p('a')!.pitch, A), c = as(x.n('c'), x.p('c')!.portrait, x.p('c')!.pitch, C);
  await scene(async () => {
    G.cam.focus = d; for (const [q, dx] of [[A, -40], [C, 40]] as const) if (q) { const t = G.map.nearestFree(d.x + dx, d.y + 22, 8); q.hidden = false; q.mode = 'script'; await walkTo(q, t.x, t.y, 130); q.face(d.x, d.y); }
    await a('This stool’s got a leg missing.'); await c('That’s a milking stool. It’s supposed to have three.'); await a('Three what?'); await c('LEGS.');
    dropBeasts(x.seed); G.sfx('quiet'); await tell('There’s nothing round the house now but an ordinary afternoon.');
    if (me) { me.hidden = false; me.mode = 'script'; me.x = d.x; me.y = d.y + 4; me.face(d.x, d.y + 40); } G.sfx('door');
    const o = as(b.name, b.portrait, b.pitch, me); await o('Will you two keep it DOWN?', 46); await c('I’ve brought your sugar.'); await o('That’s a brick.', 45); await o('I wasn’t all right.'); await a('We know. Shove up.');
    for (const q of [A, C, me]) if (q) { q.mode = 'idle'; q.modeT = 6; } if (me) { me.still = false; me.tag = undefined; }
  });
  x.end('out');
}

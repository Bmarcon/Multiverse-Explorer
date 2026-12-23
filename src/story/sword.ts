// The Unfinished Sword. It takes two people to forge anything: somebody to hold it, and somebody to hit it.
import { fold, WEAPONS } from '../content/weapons.ts';
import type { Actor } from '../game/actor.ts';
import { G } from '../game/game.ts';
import { grantLegend } from '../game/legends.ts';
import { CITADEL } from '../game/places.ts';
import * as S from '../game/state.ts';
import { word, type Topic } from '../game/talk.ts';
import { M, by, hero, log, look, num, pick, rel, scene, st, tell, wait, walkTo } from './lib.ts';
import { lay, mark, onWay, town, trail } from './mysteries/lib.ts';

/** 0 nothing, 1 given, 2 to 4 each cold forge, 5 home again. */
const at = (): number => num('sword');
const held = (): boolean => G.save.weapons.some((w) => w.id === 'unfinished');
const LAND = ['frost', 'reef', 'bone'] as const;
export const forgeSeed = (k: number): number => trail('sword', k, (p) => town(p, 4 + k) && p.biome === LAND[k], Array.from({ length: k }, (_, i) => forgeSeed(i)));
/** Which of the three is here, if it is the next one. */
const here = (): number => { const n = at(); if (!held() || n < 1 || G.kind !== 'world') return -1; for (let k = 0; k < Math.min(3, n); k++) if (forgeSeed(k) === G.seed) return k; return -1; };
export const refold = (): void => fold(Math.max(0, at() - 1));

const PLACE = [
  { look: 'A forge, with snow in it. There’s a hook for an apron and no apron.', cool: 'You put it in the drift behind the anvil. It doesn’t hiss. It sings, one note, and then there’s a white line all the way down it.', log: 'It’s got an edge on it now, and the edge is ice.' },
  { look: 'A forge below the tide mark. There are limpets on the anvil. Somebody used to have to be quick.', cool: 'The sea comes in and does it for you. When it goes out again the blade’s gone pink, and it leans very slightly towards the shore.', log: 'It pulls, at high tide. I’ve started checking.' },
  { look: 'The anvil’s one bone of something’s back. There are nineteen more, going off up the hill.', cool: 'It cools by itself, and it creaks while it does, like a house at night. It’s longer. You check twice.', log: 'It’s grown.' },
];
const LINES = ['Is it meant to be that colour? It’s a good colour.', 'Don’t look at me. Look at the hot bit.', 'I’ve lived next to this all my life. I thought it was a table.', 'That’s us, is it? We did that?', 'My arms are going to be useless tomorrow. Worth it.', 'Again. Go on. I’ve got it.'];
/** Whoever is with you, or whoever you asked. */
async function forge(k: number, a: Actor | null): Promise<void> {
  const say = a ? by(a) : tell, q = G.map.props.find((p) => p.tag?.startsWith('echo') && p.label === 'Cold forge'); if (!q) return;
  await scene(async () => {
    await G.ui.fade(true); const p = G.player, me = G.map.nearestFree(q.x - 34, q.y + 14, 8); p.x = me.x; p.y = me.y; p.face(q.x, q.y); if (a) { const o = G.map.nearestFree(q.x + 36, q.y + 14, 8); a.x = o.x; a.y = o.y; a.face(q.x, q.y); } q.light = { r: 130, c: '#ff9a4a', dy: -20, flicker: true }; look(q); G.snapCam(); await G.ui.fade(false);
    let i = 0;
    if (a) i = await pick([{ t: '“You hold it. I’ll hit it.”', tag: 'talk' }, { t: '“I’ll hold it. You hit it.”', tag: 'heart' }]);
    else await tell('There’s nobody left to hold the other end. You wedge it in the gate, and go round, and hit it, and go round again. It takes all day.');
    for (let n = 0; n < 6; n++) { G.sfx('clank', q.x, q.y, 0.9 + (n % 3) * 0.08); G.sfx('hitHeavy', q.x, q.y, 1.2); G.sparks(q.x, q.y - 26, 9, '#ffc36b', 130); G.shake(3); if (a && n === 2) { G.look = null; await say(LINES[(k * 2 + (G.seed % 2) + (i ? 1 : 0)) % LINES.length]!, 44); } await wait(0.42); }
    if (!a) G.save.clock += 360;
    await tell(PLACE[k]!.cool);
    st().sword = k + 2; refold(); G.sfx('level'); G.addFx({ sprite: `weapons_${WEAPONS.unfinished!.icon}`, x: q.x, y: q.y - 50, vy: -10, dur: 2.4, scale: 1 }); G.ui.banner(WEAPONS.unfinished!.name, WEAPONS.unfinished!.desc);
    if (a?.person) { await say(k === 1 ? 'Which bit’s mine? I want to be able to say which bit’s mine.' : k === 0 ? 'So the marks go both ways. Yours, and then mine.' : 'It’s a daft thing to be proud of. I’m going to tell everybody.', 44); rel(a.from?.seed ?? G.seed, a.from?.id ?? a.person.id, 12); }
    if (k < 2) { await tell(`There’s still some red in the middle of it. It’s in the shape of a number. ${forgeSeed(k + 1)}.`); mark(forgeSeed(k + 1), 'It was in the steel, while it was hot.'); }
    else { await tell('There’s still some red in the middle of it. It isn’t a number, this time. It’s a K, and it’s been done left-handed.'); }
    log(`Worked on the sword in ${G.prof!.name}. ${PLACE[k]!.log}`); G.save.helped++; G.persist();
  });
}
const mate = (): Actor | undefined => G.actors.find((a) => a.ally && a.person && !a.pet && a.downT <= 0 && !a.hidden);
const anybody = (): boolean => G.actors.some((a) => a.person && a.team === 'folk' && !a.dead && a.tag !== 'echo');
function lit(k: number): void {
  const q = lay('pr_myst_2', onWay(0.5, 54), { label: 'Cold forge', bw: 44, bh: 16 }, async () => {
    if (at() !== k + 1) { await tell('It’s gone cold again. There are two sets of footprints in front of it.'); return; }
    await tell(PLACE[k]!.look); const a = mate();
    if (a) { await pick([{ t: `“${a.person!.name}, have you got a minute?”`, tag: 'talk', run: () => { later(() => forge(k, a)); } }, { t: 'Leave it cold', tag: 'bye' }]); return; }
    if (anybody()) { await hero('One to hold it, and one to hit it. I’ve only got the one of me.'); if (!G.d!.flags.forgeAsk) { G.d!.flags.forgeAsk = 1; G.toast('Somebody here might lend a hand', 48); } return; }
    await pick([{ t: 'Manage on your own', tag: 'talk', run: () => { later(() => forge(k, null)); } }, { t: 'Leave it cold', tag: 'bye' }]);
  });
  if (at() > k + 1) q.light = undefined;
}
/** Starts once the talking that led to it has closed. */
const later = (f: () => Promise<void>): void => { next = f; };
let next: (() => Promise<void>) | null = null, was = -1;

// ---- the two of them ---------------------------------------------------------------------------------------------------------
export function swordMagda(a: Actor): Topic[] {
  const say = by(a), n = at();
  if (!n) return [{ t: 'What’s that under the counter?', tag: 'ask', run: async () => {
    await say('Nothing.');
    await say('It’s a sword. It was going to be a sword. Ott held it and I hit it, and then I held it and he hit it. You can see. The marks go one way, and then they go the other. He’s left-handed.');
    await hero('And then they stop.');
    await say('And then they stop.', 45);
    await pick([{ t: '“How much?”', tag: 'coin', run: () => say('For that? It isn’t worth anything. Take it. It’s been tripping me up for nine years.') }, { t: '“Why not finish it?”', tag: 'heart', run: async () => { await say('With what? It takes two.'); await say('Take it off my hands. Go on.'); } }]);
    st().sword = 1; refold(); await grantLegend('unfinished', 1);
    await say('This fire’s no good for it. It’s only ever been in this one. Hold on.');
    await tell('She puts the end of it in the coals, and looks, and doesn’t say anything for a bit.');
    await say(`See that? In the red. That wasn’t us. ${forgeSeed(0)}. It must want to go somewhere.`); mark(forgeSeed(0), 'It was in the steel, while it was hot.');
    log(`Magda gave me the sword that lives under her counter. There’s a number in it when it’s hot. ${forgeSeed(0)}.`);
  } }];
  if (n < 4) return held() ? [{ t: 'Have a look at the sword', tag: 'ask', run: async () => { await say(n === 1 ? 'Same as it was. Did you think it’d do it by itself?' : n === 2 ? 'Who did this? That’s somebody else’s hammer. That’s two people’s hammers. They’re neat.' : 'It’s pulling. It never used to pull. Give it here. No, have it back.'); if (n < 4) await say(`Put it in the fire a second. ${forgeSeed(n - 1)}. It’s still on about it.`); mark(forgeSeed(n - 1), 'It was in the steel, while it was hot.'); } }] : [];
  if (n === 4) return [{ t: 'It’s come home', tag: 'heart', run: async () => { later(() => home(a)); return 'end'; } }];
  return st().swordTalk === S.day(G.save) ? [] : [{ t: 'It’s got a rough corner', tag: 'ask', run: async () => { st().swordTalk = S.day(G.save); await say(M(CITADEL, 'ott').dead ? 'That one’s his. I’m not touching it.' : 'He wanted to file it down. I said leave it. If it’s finished he’s got no reason to come round.', 44); } }];
}
/** If only one of them is left, that one will still do it. */
export function swordOtt(a: Actor): Topic[] { return at() === 4 && M(CITADEL, 'magda').dead ? [{ t: 'Your sister’s sword', tag: 'heart', run: async () => { later(() => home(a)); return 'end'; } }] : []; }
async function home(a: Actor): Promise<void> {
  const say = by(a), other = G.person(a.person!.id === 'magda' ? 'ott' : 'magda');
  await scene(async () => {
    look(a);
    if (a.person!.id === 'magda') {
      await say('Give it here.'); await tell('She turns it over, and counts the marks with her thumb. It takes her a while.');
      await say('That’s us, there. And then that’s somebody else. It goes on for ages, after us.'); await say('There’s one side left to do. It’s a left-hander’s side.');
    } else { await tell('He looks at it for a long time without taking it.'); await say('She kept it. She told me she’d sold it.', 45); await say('There’s one side left. It’s mine. I’d have to have somebody to hold it.'); }
    if (other) {
      const ott = by(other);
      await hero('I’ll get him.'); await say('I didn’t say that.'); G.ui.endTalk(); await G.ui.fade(true);
      const o = { x: other.x, y: other.y }, q = G.map.nearestFree(a.x + 34, a.y + 22, 8), me = G.map.nearestFree(a.x - 40, a.y + 30, 8); other.x = q.x; other.y = q.y; other.face(a.x, a.y); a.face(q.x, q.y); G.player.x = me.x; G.player.y = me.y; G.player.face(a.x, a.y); G.snapCam(); await G.ui.fade(false);
      await ott('I’ve got a queue.'); await say('Then hurry up.'); await tell('He sees what’s on the anvil.'); await ott('You said you’d sold it.'); await say('Nobody’d have it. Hold that end.', 45); await ott('You’re holding. I’m hitting. It’s my side.'); await say('It’s your side.');
      await strikes(a); await tell('It’s seven blows. Neither of them counts out loud. They both stop at the same one.');
      await ott('That corner’s rough.'); await say('Leave it.'); await ott('It’d only take a minute.'); await say('Leave it, Ott. You can do it next week.', 44); await tell('He thinks about that. He puts the file back in her drawer, where it used to go.');
      rel(CITADEL, 'magda', 20); rel(CITADEL, 'ott', 20); st().swordKin = 1; void walkTo(other, o.x, o.y, 70);
    } else {
      await say(a.person!.id === 'magda' ? 'You’ll have to be him. Use your left.' : 'You’ll have to be her. Hold it as if you’re cross with it.'); await strikes(a);
      await tell('It’s seven blows. You’re not very good at it. You’re told so, after every one.'); await say('That corner’s rough.'); await hero('Shall I…?'); await say('No. Leave it. That’s where somebody else would’ve been.', 45); rel(CITADEL, a.person!.id, 25);
    }
    st().sword = 5; refold(); G.sfx('level'); G.addFx({ sprite: `weapons_${WEAPONS.unfinished!.icon}`, x: G.player.x, y: G.player.y - 60, vy: -10, dur: 2.4, scale: 1 }); G.ui.banner(WEAPONS.unfinished!.name, WEAPONS.unfinished!.desc);
    log('Everybody who’s ever worked on that sword has left a mark on it, and it’s got a corner that isn’t done. I’m told that’s on purpose.'); G.persist();
  });
}
async function strikes(a: Actor): Promise<void> { for (let n = 0; n < 7; n++) { G.sfx('clank', a.x, a.y, 0.9 + (n % 3) * 0.08); G.sfx('hitHeavy', a.x, a.y, 1.2); G.sparks(a.x + 16, a.y - 14, 9, '#ffc36b', 130); G.shake(3); await wait(0.36); } }

export function initSword(): void {
  G.hooks.enter.push(() => {
    next = null; refold(); if (G.kind !== 'world' || G.d?.flags.quiet) return; const k = here(); if (k >= 0) lit(k);
  });
  G.hooks.end.push(() => { next = null; was = -1; fold(0); });
  G.hooks.tick.push(() => { if (at() !== was) { was = at(); refold(); } if (next && !G.busy && !G.dead) { const f = next; next = null; void f(); } });
  const topics = word.topics;
  word.topics = (a, say) => {
    const k = here(), can = k >= 0 && at() === k + 1 && a.person && !a.person.story && !a.ally && G.kind === 'world' && G.d?.flags.forgeAsk;
    return [...(can ? [{ t: 'Could you hold one end of something?', tag: 'quest' as const, run: async () => { await say(a.person!.traits.includes('warm') ? 'Course I can. What is it?' : a.person!.traits.includes('timid') ? 'Is it hot? It’s hot, isn’t it. All right.' : a.person!.traits.includes('greedy') ? 'What do I get?' : 'Nobody’s asked me to do anything in ages.'); if (a.person!.traits.includes('greedy')) { await hero('You get to have done it.'); await say('Hm. Go on, then.'); } later(() => forge(k, a)); return 'end' as const; } }] : []), ...topics(a, say)];
  };
}

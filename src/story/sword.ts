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
  { look: 'A smithy, half full of snow. There’s a hook for an apron, but the apron is gone.', cool: 'You plunge the hot blade into the snowdrift behind the anvil. It doesn’t hiss. It sings one clear note, and a white line runs all the way down it.', log: 'The sword has an edge on it now, and the edge is made of ice.' },
  { look: 'A smithy below the high-tide line. Limpets cling to the anvil. Whoever worked here had to be quick.', cool: 'The sea comes in and cools the blade for you. When it goes out again, the steel has turned pink and leans very slightly towards the shore.', log: 'At high tide, the sword tugs towards the water. I’ve started checking.' },
  { look: 'The anvil here is a single bone from some enormous backbone. Nineteen more of them march off up the hill.', cool: 'It cools all by itself, creaking like a house at night. When it’s done it’s longer. You check twice.', log: 'The sword has grown.' },
];
const LINES = ['Is it meant to be that colour? It’s a lovely colour.', 'Don’t look at me! Look at the hot bit.', 'I’ve walked past this anvil all my life. I thought it was a table.', 'Did we do that? Us?', 'My arms will be useless tomorrow. Worth it.', 'Again! Go on, I’ve got it.'];
/** Whoever is with you, or whoever you asked. */
async function forge(k: number, a: Actor | null): Promise<void> {
  const say = a ? by(a) : tell, q = G.map.props.find((p) => p.tag?.startsWith('echo') && p.label === 'Cold forge'); if (!q) return;
  await scene(async () => {
    await G.ui.fade(true); const p = G.player, me = G.map.nearestFree(q.x - 34, q.y + 14, 8); p.x = me.x; p.y = me.y; p.face(q.x, q.y); if (a) { const o = G.map.nearestFree(q.x + 36, q.y + 14, 8); a.x = o.x; a.y = o.y; a.face(q.x, q.y); } q.light = { r: 130, c: '#ff9a4a', dy: -20, flicker: true }; look(q); G.snapCam(); await G.ui.fade(false);
    let i = 0;
    if (a) i = await pick([{ t: '“You hold it. I’ll hit it.”', tag: 'talk' }, { t: '“I’ll hold it. You hit it.”', tag: 'heart' }]);
    else await tell('There’s nobody to hold the other end. You wedge the blade in the gate, walk round, strike it, and walk back again. It takes all day.');
    for (let n = 0; n < 6; n++) { G.sfx('clank', q.x, q.y, 0.9 + (n % 3) * 0.08); G.sfx('hitHeavy', q.x, q.y, 1.2); G.sparks(q.x, q.y - 26, 9, '#ffc36b', 130); G.shake(3); if (a && n === 2) { G.look = null; await say(LINES[(k * 2 + (G.seed % 2) + (i ? 1 : 0)) % LINES.length]!, 44); } await wait(0.42); }
    if (!a) G.save.clock += 360;
    await tell(PLACE[k]!.cool);
    st().sword = k + 2; refold(); G.sfx('level'); G.addFx({ sprite: `weapons_${WEAPONS.unfinished!.icon}`, x: q.x, y: q.y - 50, vy: -10, dur: 2.4, scale: 1 }); G.ui.banner(WEAPONS.unfinished!.name, WEAPONS.unfinished!.desc);
    if (a?.person) { await say(k === 1 ? 'Which mark is mine? I want to be able to point at it.' : k === 0 ? 'So the marks run both ways now. Yours, and then mine.' : 'It’s a silly thing to be proud of. I’m going to tell everybody.', 44); rel(a.from?.seed ?? G.seed, a.from?.id ?? a.person.id, 12); }
    if (k < 2) { await tell(`A red glow lingers in the middle of the blade, in the shape of a number: ${forgeSeed(k + 1)}.`); mark(forgeSeed(k + 1), 'The number showed in the hot steel.'); }
    else { await tell('A red glow lingers in the middle of the blade. It isn’t a number this time. It’s the letter K, stamped by a left hand.'); }
    log(`I worked on the unfinished sword in ${G.prof!.name}. ${PLACE[k]!.log}`); G.save.helped++; G.persist();
  });
}
const mate = (): Actor | undefined => G.actors.find((a) => a.ally && a.person && !a.pet && a.downT <= 0 && !a.hidden);
const anybody = (): boolean => G.actors.some((a) => a.person && a.team === 'folk' && !a.dead && a.tag !== 'echo');
function lit(k: number): void {
  const q = lay('pr_myst_2', onWay(0.5, 54), { label: 'Cold forge', bw: 44, bh: 16 }, async () => {
    if (at() !== k + 1) { await tell('The forge has gone cold again. There are two sets of footprints in front of it.'); return; }
    await tell(PLACE[k]!.look); const a = mate();
    if (a) { await pick([{ t: `“${a.person!.name}, have you got a minute?”`, tag: 'talk', run: () => { later(() => forge(k, a)); } }, { t: 'Leave it cold', tag: 'bye' }]); return; }
    if (anybody()) { await hero('It needs one person to hold it and one to hit it, and there’s only one of me.'); if (!G.d!.flags.forgeAsk) { G.d!.flags.forgeAsk = 1; G.toast('Somebody here might lend a hand', 48); } return; }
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
    await say('It’s a sword. It was going to be, anyway. Ott held it while I hit it, then we swapped. See how the marks change direction? He’s left-handed.');
    await hero('And then the marks just stop.');
    await say('And then they stop.', 45);
    await pick([{ t: '“How much?”', tag: 'coin', run: () => say('For that? It isn’t worth anything. Take it. I’ve been tripping over it for nine years.') }, { t: '“Why not finish it?”', tag: 'heart', run: async () => { await say('With what? It takes two people.'); await say('Just take it off my hands. Go on.'); } }]);
    st().sword = 1; refold(); await grantLegend('unfinished', 1);
    await say('My fire’s no good for it. It only wakes up in this one. Hold on.');
    await tell('She pushes the tip into the coals, watches it, and says nothing for a while.');
    await say(`See that, in the red? We never put that there. It’s a number: ${forgeSeed(0)}. It must want to go somewhere.`); mark(forgeSeed(0), 'The number showed in the hot steel.');
    log(`Magda gave me the unfinished sword from under her counter. When it’s hot, a number shows in it: ${forgeSeed(0)}.`);
  } }];
  if (n < 4) return held() ? [{ t: 'Have a look at the sword', tag: 'ask', run: async () => { await say(n === 1 ? 'Same as it was. Did you think it would finish itself?' : n === 2 ? 'Who did this? That’s not my hammering, or Ott’s. That’s two other people’s work. Nice and neat.' : 'It’s pulling. It never used to pull. Give it here. No, on second thoughts, have it back.'); if (n < 4) await say(`Put it in the fire a moment. There: ${forgeSeed(n - 1)}. It’s still on about it.`); mark(forgeSeed(n - 1), 'The number showed in the hot steel.'); } }] : [];
  if (n === 4) return [{ t: 'It’s come home', tag: 'heart', run: async () => { later(() => home(a)); return 'end'; } }];
  return st().swordTalk === S.day(G.save) ? [] : [{ t: 'It’s got a rough corner', tag: 'ask', run: async () => { st().swordTalk = S.day(G.save); await say(M(CITADEL, 'ott').dead ? 'That was his side. I’m not touching it.' : 'He wanted to file that corner down. I told him to leave it. If it’s finished, he’s got no reason to come round.', 44); } }];
}
/** If only one of them is left, that one will still do it. */
export function swordOtt(a: Actor): Topic[] { return at() === 4 && M(CITADEL, 'magda').dead ? [{ t: 'Your sister’s sword', tag: 'heart', run: async () => { later(() => home(a)); return 'end'; } }] : []; }
async function home(a: Actor): Promise<void> {
  const say = by(a), other = G.person(a.person!.id === 'magda' ? 'ott' : 'magda');
  await scene(async () => {
    look(a);
    if (a.person!.id === 'magda') {
      await say('Give it here.'); await tell('She turns the sword over and counts the hammer marks with her thumb. It takes a long while.');
      await say('That’s Ott and me, there. After us it’s other people, on and on, for ages.'); await say('There’s one side left to do, and it needs a left-hander.');
    } else { await tell('He looks at it for a long time without taking it.'); await say('She kept it. She told me she’d sold it.', 45); await say('There’s one side left, and it’s mine. I’d need somebody to hold it for me.'); }
    if (other) {
      const ott = by(other);
      await hero('I’ll go and get your brother.'); await say('I didn’t say I wanted him.'); G.ui.endTalk(); await G.ui.fade(true);
      const o = { x: other.x, y: other.y }, q = G.map.nearestFree(a.x + 34, a.y + 22, 8), me = G.map.nearestFree(a.x - 40, a.y + 30, 8); other.x = q.x; other.y = q.y; other.face(a.x, a.y); a.face(q.x, q.y); G.player.x = me.x; G.player.y = me.y; G.player.face(a.x, a.y); G.snapCam(); await G.ui.fade(false);
      await ott('I’ve got a queue.'); await say('Then hurry up.'); await tell('He sees what’s on the anvil.'); await ott('You told me you’d sold that.'); await say('Nobody would have it. Hold that end.', 45); await ott('No, you hold. I’ll hit. It’s my side.'); await say('Fine. It’s your side.');
      await strikes(a); await tell('Seven blows. Neither of them counts out loud, and they both stop on the same one.');
      await ott('That corner’s rough.'); await say('Leave it.'); await ott('It’d only take a minute.'); await say('Leave it, Ott. You can do it next week.', 44); await tell('He thinks about that. Then he puts the file back in her drawer, where he used to keep it.');
      rel(CITADEL, 'magda', 20); rel(CITADEL, 'ott', 20); st().swordKin = 1; void walkTo(other, o.x, o.y, 70);
    } else {
      await say(a.person!.id === 'magda' ? 'You’ll have to stand in for him. Use your left hand.' : 'You’ll have to stand in for her. Hold it like you’re cross with it.'); await strikes(a);
      await tell('Seven blows. You’re not very good at this, and you’re told so after every one.'); await say('That corner’s rough.'); await hero('Should I fix it?'); await say('No. Leave it. That’s where somebody else would have been.', 45); rel(CITADEL, a.person!.id, 25);
    }
    st().sword = 5; refold(); G.sfx('level'); G.addFx({ sprite: `weapons_${WEAPONS.unfinished!.icon}`, x: G.player.x, y: G.player.y - 60, vy: -10, dur: 2.4, scale: 1 }); G.ui.banner(WEAPONS.unfinished!.name, WEAPONS.unfinished!.desc);
    log('Everyone who has ever worked on that sword has left a mark on it. One corner isn’t finished, and I’m told that’s on purpose.'); G.persist();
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
    return [...(can ? [{ t: 'Could you hold one end of something?', tag: 'quest' as const, run: async () => { await say(a.person!.traits.includes('warm') ? 'Course I can. What is it?' : a.person!.traits.includes('timid') ? 'Is it hot? It’s hot, isn’t it? All right, then.' : a.person!.traits.includes('greedy') ? 'What do I get out of it?' : 'Nobody’s asked me to help with anything in ages.'); if (a.person!.traits.includes('greedy')) { await hero('You get to say you did it.'); await say('Hm. Go on, then.'); } later(() => forge(k, a)); return 'end' as const; } }] : []), ...topics(a, say)];
  };
}

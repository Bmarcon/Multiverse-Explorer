// The Man Who Keeps Dying.
import { TAU, dist } from '../../engine/math.ts';
import type { Actor } from '../../game/actor.ts';
import { stranger } from '../../game/echoes.ts';
import { makeFoe } from '../../game/foes.ts';
import { G } from '../../game/game.ts';
import { CITADEL, songOf } from '../../game/places.ts';
import { giveRelic } from '../../game/relics.ts';
import * as S from '../../game/state.ts';
import { STORY } from '../../game/talk.ts';
import { M, by, cast, hero, log, look, music, pick, rel, scene, tell, wait, walkTo } from '../lib.ts';
import { clear, find, finish, knows, lay, mark, onWay, rec, stand, town, trail, type Mystery, type Rec } from './lib.ts';

const T = 32, ID = 'corin';
const him = (x = 14.4 * T, y = 30.6 * T) => cast(ID, 'Corin Hask', ID, 'tinker', ['timid', 'warm'], 2, { x, y }, -1, { story: ID, still: true, title: 'Table by the window', likes: ['tea', 'stew', 'bread'], pitch: 0.96 });
const first = (r: Rec) => r.seed ?? -9;
const B = (r: Rec) => trail(ID, 1, (p) => town(p, 4), [first(r)]), C = (r: Rec) => trail(ID, 2, (p) => town(p, 5), [first(r), B(r)]), D = (r: Rec) => trail(ID, 3, (p) => p.danger <= 5 && p.people > 0 && p.people <= 6 && p.state !== 'cartel' && !p.hush, [first(r), B(r), C(r)]);
const LIE = 'pr_myst_0', RING = 'pr_myst_16', GRAVE = 'pr_myst_17', BOOK = 'pr_myst_18', CUPS = 'pr_myst_25';

// ---- the minute ---------------------------------------------------------------------------------------------------
const REACH = 88, LONG = 42;
let hold: { a: Actor; q: Actor; x: number; y: number; t: number; n: number; out: number } | null = null, met = false;
const near = (x: number, y: number) => G.actors.some((a) => (a === G.player || (a.ally || a.pet) && a.downT <= 0) && !a.gone && dist(a.x, a.y, x, y) < REACH);
function startHold(a: Actor): void {
  const q = stranger('quiet', { x: a.x + 190, y: a.y - 60 }, { alpha: 0, scale: 0.55, human: false, hover: 0.01, tag: 'myst' });
  hold = { a, q, x: a.x, y: a.y, t: 0, n: 0, out: 0 }; music('quiet'); G.ui.banner('Eleven minutes past four', 'Stay inside the chalk');
}
function tickHold(dt: number, r: Rec): void {
  const h = hold!; if (G.kind !== 'world' || !G.actors.includes(h.a)) { hold = null; G.meter = null; return; }
  const safe = near(h.x, h.y), an = G.time * 0.5, tx = h.x + Math.cos(an) * 138, ty = h.y + Math.sin(an) * 104;
  h.q.alpha = Math.min(0.85, h.q.alpha + dt * 0.4);
  if (safe) { h.t += dt; h.out = 0; h.q.x += (tx - h.q.x) * Math.min(1, dt * 1.6); h.q.y += (ty - h.q.y) * Math.min(1, dt * 1.6); }
  else { const d = dist(h.q.x, h.q.y, h.x, h.y) || 1; h.q.x += ((h.x - h.q.x) / d) * 62 * dt; h.q.y += ((h.y - h.q.y) / d) * 62 * dt; if (h.out === 0) h.a.say('Don’t go far!', 1.8, 50); h.out += dt; if (d < 18) return taken(r); }
  h.q.face(h.x, h.y); h.a.face(safe ? G.player.x : h.q.x, safe ? G.player.y : h.q.y);
  G.meter = { label: h.t < LONG / 2 ? '4:11' : '4:12', v: h.t / LONG, bad: !safe };
  const waves = [7, 17, 27];
  if (h.n < waves.length && h.t > waves[h.n]!) { h.n++; for (let i = 0; i < 1 + h.n; i++) { const b = (i / (1 + h.n)) * TAU + h.n, at = G.map.nearestFree(h.x + Math.cos(b) * 220, h.y + Math.sin(b) * 170, 9), f = makeFoe(i % 3 === 2 ? 'hushhound' : 'shadeling', at.x, at.y, { tag: 'minute' }); f.aggro = true; f.cd = 0.8; G.addFx({ sprite: 'fx_6', x: at.x, y: at.y - 16, dur: 0.6, scale: 1, grow: 0.5 }); } h.a.say(['It’s brought friends. I never had any to bring.', 'That’s the hand moving. I’ve never seen that hand move.', 'Keep talking to me. Anything. What did you have for breakfast?'][h.n - 1]!, 3.4); }
  if (h.t >= LONG) { hold = null; G.meter = null; for (const f of G.hostiles()) if (f.tag === 'minute') { f.gone = true; G.addFx({ sprite: 'fx_6', x: f.x, y: f.y - 14, dur: 0.5, scale: 0.9, grow: 0.4 }); } void quarterPast(h.a, h.q, r); }
}
/** It got to him. He is put back where he was, because this time there was somebody to be put back with. */
function taken(r: Rec): void {
  const h = hold!; G.sfx('quiet'); G.shake(4); G.addFx({ sprite: 'fx_12', x: h.x, y: h.y - 14, dur: 0.6, scale: 1.2, grow: 0.6 });
  h.t = 0; h.n = 0; h.out = 0; h.q.alpha = 0; h.q.x = h.x + 190; h.q.y = h.y - 60; r.d.fell = Number(r.d.fell ?? 0) + 1;
  h.a.say('Same place. It’s never put me back in the same place!', 3.6, 47);
}
async function quarterPast(a: Actor, q: Actor, r: Rec): Promise<void> {
  const say = by(a);
  await scene(async () => {
    a.face(G.player.x, G.player.y); look(a);
    await wait(0.6);
    await say('Thirteen minutes past.');
    await say('I’ve never seen it say that. Look at it. It’s such an ordinary little number.', 45);
    look(q); await tell('Outside the chalk something small sits down. It looks at the two of you for a while. Then it isn’t there.');
    q.gone = true; look(a);
    await hero('It only ever wanted somebody who was on their own.');
    await say('I sent them all away. Every door in every street. I was so careful about it.');
    await say('Here. I won’t be needing this. It doesn’t stop anything. It gives you a minute, that’s all. Don’t spend it by yourself.');
    await giveRelic('minute');
    await say('Where do you go? When you’re not running at people?');
    await pick([
      { t: '“There’s a city. The cook won’t let you eat alone.”', tag: 'heart', run: () => say('Is she strict about that?', 44) },
      { t: '“Home, mostly. You could come as far as the Citadel.”', tag: 'talk', run: () => say('Is there somewhere to sit? By a window. With people going past it.', 44) },
    ]);
    find(r, 'past'); finish(r, 'saved'); rel(CITADEL, ID, 45); S.delta(G.save, CITADEL).people[ID]!.met = true;
    log('Quarter past four, and Corin Hask is still alive. He keeps telling me the time.');
    await walkTo(a, a.x + (G.map.spawn.x > a.x ? 90 : -90), a.y + 40, 60);
    G.sfx('portal', a.x, a.y); G.addFx({ sprite: 'fx_12', x: a.x, y: a.y - 14, dur: 0.7, scale: 1.3, grow: 0.6 }); a.gone = true;
  });
  songOf();
}

// ---- meeting him --------------------------------------------------------------------------------------------------------
async function alive(a: Actor, r: Rec): Promise<void> {
  const say = by(a);
  await scene(async () => {
    look(a); a.face(G.player.x, G.player.y); a.emote(47, 1.2); await wait(0.7);
    await say('No.');
    await say('No, no. Not you. Not already.', 50);
    await hero('You’re alive.');
    await say('Till twelve minutes past four. It’s usually a rush.');
    await pick([
      { t: '“I found your body.”', tag: 'talk', run: async () => { await say('Which one?'); } },
      { t: '“I’m not going to hurt you.”', tag: 'heart', run: async () => { await say('You never say anything. This is worse.'); } },
      { t: '“What happens at twelve minutes past?”', tag: 'ask', run: async () => { await say('I made a watch. It gives me my last minute back. It just doesn’t give it to me in the same place.'); } },
    ]);
    await say('I’m on the ground, every time, and somebody’s running at me. Same coat. Same face. Then I’m in another number with the hands going round again.');
    await say('It’s you. I don’t know why you do it. Please stop following me.', 45);
    await pick([
      { t: '“Let me stay with you.”', tag: 'heart', run: () => say('No! Whatever it is, it’d get you as well. I’ve cleared the whole street. I’m clearing you.', 50) },
      { t: '“I’ll go.”', tag: 'bye', run: () => say('Thank you. Go indoors. Don’t look out till quarter past.') },
    ]);
    find(r, 'alive', 2); music('quiet');
    const x = a.x + (a.x > G.player.x ? 1 : -1) * 330, q = G.map.nearestFree(x, a.y - 60, 8);
    look(null); void walkTo(a, q.x, q.y, 150).then(() => { a.gone = true; }); await wait(1.4);
    await hero('He left his fire going.');
  });
  songOf();
}
async function askHim(a: Actor, r: Rec): Promise<'end' | void> {
  const say = by(a);
  if (r.d.right) { await pick([{ t: '“Budge up.”', tag: 'heart', run: async () => { await say('Eleven minutes past. Oh, I don’t like this bit.'); startHold(a); } }, { t: '“I’ll be back.”', tag: 'bye', run: () => say('Mind the time, won’t you?') }]); return 'end'; }
  if (!r.d.sat) { r.d.sat = 1; await say('You found it, then. I left the book out so that you’d know I knew.'); await say('Nine minutes past. I’ve stopped running. I don’t think it was ever helping.', 45); await say('Go on. Do whatever it is you do.'); } else await say('Still nine minutes past. It drags, when you’re waiting. Well?');
  const c = await pick([
    { t: '“It’s me. I must bring it with me.”', tag: 'talk' }, { t: '“It’s the watch. Take it off.”', tag: 'talk' }, { t: '“It only comes when you’re alone.”', tag: 'talk' }, { t: '“It’s the time. Be somewhere else.”', tag: 'talk' }, { t: '“I’m still working it out.”', tag: 'bye' },
  ], 'What keeps killing him?');
  if (c === 0) { await say('That’s what I’ve got written down. Then I think about how fast you were running, and I’m not so sure.'); await say('Go home. If it’s not you, it’ll only get you as well.'); }
  if (c === 1) { await say('I took it off in the fourth one. I was exactly as dead. It was in my other hand.'); await say('Off you go. It’s nearly ten past. I don’t want anybody here.'); }
  if (c === 3) { await say('Eight was somewhere else. Eight was a very long way up a hill.'); await say('You should be somewhere else. Please. Nobody ought to be stood here.'); }
  if (c === 4) await say('There’s no rush. Well. There is.');
  if (c === 2) {
    find(r, 'alone'); r.d.right = 1;
    await say('No. No, I send people away so that it…');
    await tell('He looks at the chalk. It’s been drawn for one.');
    if (knows(r, 'book')) { await hero('The woman with the geese wouldn’t go.'); await say('Eleven geese. She told me all of their names.'); await hero('And it never came.'); } else { await hero('Has it ever come when there was anybody with you?'); await say('There’s never anybody with me. I see to that.'); }
    await say('Then what were you doing there? Every time?');
    await hero('Running. I kept being late.');
    await say('You’re not late now.', 44);
    await say('It’s eleven minutes past. You don’t have to. I’d understand.');
    await pick([{ t: '“Budge up.”', tag: 'heart', run: () => { startHold(a); } }, { t: '“Let me get ready first.”', tag: 'bye', run: () => say('Yes. Good. I’ll be here. I’m always here.') }]);
  }
  return 'end';
}
STORY[ID] = {
  plain: true, safe: true,
  before: async (a) => { const r = rec(ID); if (r && !r.done) return askHim(a, r); return undefined; },
  greet: () => ['It’s twenty to three. I just like saying it.', 'Sit down. No, sit down. I’ve saved it. I save two, in case.', 'Quarter past. Any quarter past. They’re all good.', 'Somebody at that table’s got the hiccups. I’ve been here all morning. I wouldn’t miss it.'][S.day(G.save) % 4],
  topics: (a) => { const say = by(a), r = rec(ID)!; return [
    { t: 'What was it?', tag: 'ask', run: async () => { await say('Small. Quiet. I don’t think it was cruel. It went where there was nobody, and I kept making sure there was nobody.'); if (G.save.act >= 4) await say('They tell me there are bigger ones. Then they’ll be lonelier.', 45); } },
    { t: 'How’s the food?', tag: 'heart', run: async () => { await say(M(CITADEL, 'ladle').dead ? 'Quiet, that end of the square. I still sit there. Somebody ought to.' : 'She won’t serve me till somebody’s in the other chair. It’s been a different somebody every day. I’m running out of forks.', 44); if (!r.d.ate) { r.d.ate = 1; rel(CITADEL, ID, 6); } } },
    { t: 'Do you ever go back?', tag: 'talk', run: async () => { await say('I’ve been round them all. It takes an afternoon. You take your hat off, and then you remember which of you it belonged to.'); await say('Somebody’d already left flowers at three of them. That was nice of you.'); } },
  ]; },
};

// ---- where things are -------------------------------------------------------------------------------------------------------
const flowers = (at: { x: number; y: number }) => lay(GRAVE, at, { label: 'A small grave', light: { r: 40, c: '#ffd98a', dy: -8 } }, () => tell(rec(ID)?.done ? 'He’s tied his scarf to it. There’s a note in the jar. “This one was cold. Thank you for coming.”' : 'Somebody here has buried him. They didn’t have a name to put, so they’ve put the time.'));
const crate = (r: Rec, at: { x: number; y: number }) => lay('pr_common_0', at, { label: 'Marked crate' }, async () => { await tell(`Numbers, cut into the lid with a screwdriver. They’ve all been crossed out except the last. ${C(r)}.`); await tell('“If it happens here,” he’s written, “I’ll be there next.”'); if (find(r, 'crate')) mark(C(r), 'The last number on Corin’s crate.'); });
export const corin: Mystery = {
  id: ID, title: 'The Man Who Keeps Dying',
  fits: (p) => town(p, 6),
  rumour: 'There’s a man goes about with a watch, knocking on doors and telling people to stay in. He was at {s}. Nobody’s seen him come out of it.',
  notes: {
    body: (r) => `In ${r.seed} there’s a man lying in a chalk circle. His watch has stopped at 4:12. The card in his hand says “Again. Next: ${B(r)}.”`,
    doors: 'He’d knocked on every door and told people to stay in till quarter past four.',
    alive: (r) => `In ${B(r)} the same man’s alive. He knows my face. He thinks I’m what kills him.`,
    cups: 'Two cups at his fire. One’s never been used.',
    crate: (r) => `Numbers cut into his crate, all crossed out. The last one’s ${C(r)}.`,
    again: (r) => `In ${C(r)} he’s dead again. Same circle, same time.`,
    book: (r) => `His notebook. “Got the family out in time. 4:12.” “Sent the ferryman across. 4:12.” “Woman with eleven geese. Wouldn’t go. Talked till gone five. It never came. Watch must have stopped.” “Nobody for miles. 4:12.” “Ran. 4:12.” Then the next number, ${D(r)}.`,
    alone: 'It only comes when there’s nobody with him. He’s been sending everybody away.',
    past: 'Thirteen minutes past four.',
  },
  nudge: (r) => r.at >= 3 ? (r.d.right ? `He’s still in the circle in ${D(r)}, waiting for eleven minutes past.` : 'One of the days in that notebook isn’t like the others.') : r.at === 2 ? (knows(r, 'crate') ? `He expected to be in ${C(r)} next.` : `He left in a hurry. There might be something at his fire in ${B(r)}.`) : `The card had a number on it. ${B(r)}.`,
  ends: { saved: 'He lives at the Citadel now. He’s never by himself at a table, and he tells everybody the time.' },
  people: (r) => (r.done ? [him()] : []),
  ask: (a, r, say) => (G.seed !== first(r) && G.seed !== C(r) || !r.at || r.done || r.d['asked' + G.seed] ? [] : [{ t: 'Did anybody see what happened to him?', tag: 'ask', run: async () => { r.d['asked' + G.seed] = 1; await say('He knocked at every door in the street. “Stay in till quarter past four. Don’t look out.” So we stayed in.'); await say(a.person!.traits.includes('warm') ? 'I put the kettle on for him. He wouldn’t have it. He said I had to be on the other side of a door.' : 'We could hear him out there, afterwards. Talking away. There wasn’t anybody with him.', 45); find(r, 'doors'); } }]),
  lay: (_m, r, here) => {
    met = false; hold = null;
    if (here === first(r)) {
      const at = onWay(0.45, 60);
      if (r.d.day1 !== undefined && S.day(G.save) > Number(r.d.day1)) { flowers(at); return; }
      lay(RING, at, { floor: true, scale: 1.5 });
      lay(LIE, { x: at.x, y: at.y - 6 }, { label: 'Somebody lying down' }, async () => {
        if (knows(r, 'body')) { await tell('4:12. Again.'); return; }
        await tell('He’s been dead a few hours. Brown coat. No mark on him. He’s lying in the middle of a chalk circle that’s only big enough for one.');
        await tell(`His watch stopped at twelve minutes past four. There’s a card in his hand. “Again,” it says. “Next: ${B(r)}.”`);
        find(r, 'body', 1); r.d.day1 = S.day(G.save); mark(B(r), 'It was on a card in a dead man’s hand.');
        await hero('Again?');
      });
    }
    if (here === B(r) && r.at >= 1) {
      const at = onWay(0.5, 60);
      if (r.at < 3) lay('pr_common_4', at, { light: { r: 90, c: '#ff9a4a', dy: -8, flicker: true } }); else lay('pr_myst_30', at);
      const cups = clear(at.x + 52, at.y + 6, 26);
      lay(CUPS, cups, { label: 'Two cups' }, async () => { await tell('Two cups. One’s got tea in it. The other’s never been used. He’s carried it a long way not to use it.'); find(r, 'cups'); });
      if (r.at === 1) { const q = clear(at.x - 48, at.y + 4, 26); met = true; stand(him(q.x, q.y), q); }
      else { crate(r, clear(at.x - 44, at.y + 10, 26)); if (knows(r, 'again')) flowers(clear(at.x + 10, at.y - 60, 30)); }
    }
    if (here === C(r) && r.at >= 2 && knows(r, 'crate')) {
      const at = onWay(0.5, 60);
      if (r.d.day3 !== undefined && S.day(G.save) > Number(r.d.day3)) flowers(at);
      else { lay(RING, at, { floor: true, scale: 1.5 }); lay(LIE, { x: at.x, y: at.y - 6 }, { label: 'The man in the brown coat' }, async () => { await tell('It’s him. It’s the same coat, with the same button missing. The watch says 4:12.'); if (find(r, 'again')) { r.d.day3 = S.day(G.save); await hero('I spoke to you. You were fine.', 'sad'); } }); }
      lay(BOOK, clear(at.x + 60, at.y + 8, 28), { label: 'Notebook' }, async () => {
        await tell('One line for each. “Three. A mill. Got the family out in time. 4:12.” “Five. Sent the ferryman across and watched till he was over. 4:12.”');
        await tell('“Six. A woman with eleven geese. Wouldn’t go. Told me about her sister until gone five. It never came. Watch must have stopped.”');
        await tell('“Seven. Nobody for miles. Thought that’d be safest. 4:12.” “Eight. Ran. 4:12.”');
        await tell(`“It’s always the same face that comes running. It must be them.” Then a number. ${D(r)}.`);
        if (find(r, 'book', 3)) mark(D(r), 'The last page of Corin’s notebook.');
      });
    }
    if (here === D(r) && r.at >= 3 && !r.done) { const at = onWay(0.55, 90); lay(RING, at, { floor: true, scale: 2 }); stand(him(at.x, at.y), { x: at.x, y: at.y - 2 }); }
    if (here === D(r) && r.done) lay(RING, onWay(0.55, 90), { floor: true, scale: 2, label: 'Chalk circle' }, 'It’s mostly rained off. You can still see where somebody’s drawn round it again to make it bigger.');
  },
  tick: (dt, r) => {
    if (hold) { tickHold(dt, r); return; }
    if (met && r.at === 1 && G.kind === 'world' && G.seed === B(r)) { const a = G.person(ID); if (a && dist(a.x, a.y, G.player.x, G.player.y) < 130 && !G.inCombat()) { met = false; void alive(a, r).then(() => crate(r, clear(a.homeX, a.homeY + 12, 20))); } }
  },
};
export const trailOf = (r: Rec) => ({ a: first(r), b: B(r), c: C(r), d: D(r) });

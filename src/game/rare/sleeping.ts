// Sleeping. Everybody is asleep, and so is something else.
import { dist } from '../../engine/math.ts';
import type { Prop } from '../../world/map.ts';
import type { Actor } from '../actor.ts';
import { blast, playerState } from '../combat.ts';
import { G } from '../game.ts';
import { giveRelic } from '../relics.ts';
import * as S from '../state.ts';
import { STORY } from '../talk.ts';
import { by, cast, hero, hint, log, look, pick, scene, tell, wait } from '../../story/lib.ts';
import { clear, lay, onWay, stand } from '../../story/mysteries/lib.ts';
import { songOf } from '../places.ts';
import { flag, keepIn, locals, setFlag, theirs, type RareDef } from './lib.ts';
import { rule } from './rules.ts';

/** How much each sound carries. Walking and talking are not on the list. */
const LOUD: Record<string, number> = { swing: 5, swingHeavy: 9, hit: 7, hitHeavy: 16, clank: 11, whirr: 9, hollow: 4, shoot: 13, boom: 30, rail: 26, zap: 12, burn: 8, acid: 6, throw: 5, break: 18, block: 14, perfect: 14, dodge: 9, blink: 12, foldShot: 12, fold: 7, unfold: 9, portalOpen: 14, kill: 8, bark: 24, alert: 14, growl: 12, freeze: 8, shieldUp: 4, finish: 9, open: 4 };
export const BIG = { speed: 152, wake: 100, dive: 74 };
interface Hunt { x: number; y: number; tx: number; ty: number; h: number; t: number; idle: number; st: 'rouse' | 'come' | 'circle' | 'dive' | 'rise' | 'go' }
let noise = 0, hunt: Hunt | null = null, nest: { q: Prop; x: number; y: number } | null = null, beds: Prop[] = [], room: unknown = null, told = false, breath = 0;
export const noisy = () => noise; export const hunted = () => hunt;
const hobb = (x: number, y: number) => cast('hobb', 'Hobb', 'hobb', 'guard', ['timid', 'loyal'], 2, { x, y }, -1, { story: 'hobb', still: true, title: 'Night watchman', likes: ['tea', 'cloth', 'bread'], pitch: 0.9 });
const over = () => flag('woke') > 0;

const LINES = [
  'Fast asleep, with a boot for a pillow. The boot’s been polished.', 'There’s a gap left beside them, for somebody.', 'Smiling at something. You don’t find out what.', 'There’s a note pinned to the blanket. “Shh.” It’s been underlined twice.',
  'One eye opens. It finds you, and then it finds the sky. Then it closes again, on purpose.', 'Somebody’s stuffed a sock into the end of their bugle.', 'They’ve taken their boots off and stood them in a row, very gently. You can tell it was gently.', 'Every few breaths they stop, and listen, and carry on.',
];
/** Lying where they lay down. The people art lies down for people. Everybody else gets a bedroll of their own. */
function bed(a: Actor, i: number, x: number, y: number): void {
  const p = a.person!, say = LINES[(i * 3 + G.seed) % LINES.length]!;
  if (p.species === 'human') { beds.push(lay(p.job === 'child' ? 'pr_myst_28' : p.sprite === 'oldman' || p.traits.includes('bitter') ? 'pr_myst_27' : 'pr_myst_26', { x, y }, { label: 'Somebody asleep' }, say)); return; }
  beds.push(lay('pr_myst_5', { x, y }, { floor: true }), lay(`ch_${p.sprite}_e`, { x: x - 14, y: y - 2 }, { rot: 1.5, hue: a.hue, scale: 0.92, label: 'Somebody asleep' }, say));
}
function tuckIn(): void {
  const L = locals(); beds = [];
  L.forEach((a, i) => { const b = G.map.buildings[a.person!.home], q = clear(b ? b.doorX + (i % 2 ? 40 : -40) : a.x, b ? b.doorY + 36 + (i % 3) * 10 : a.y, 30); keepIn(a); bed(a, i, q.x, q.y); });
}
/** Noise carries. If there is enough of it, something comes to see. */
function heard(name: string, v: number): void {
  let n = LOUD[name] ?? 0; if (name === 'step' && playerState.sprint) n = 3.4;
  if (!n || G.busy || G.dead || G.kind !== 'world' || over()) return;
  noise = Math.min(130, noise + n * v);
  if (hunt && n * v > 2) { hunt.tx = G.player.x; hunt.ty = G.player.y; hunt.idle = 0; }
  if (noise > 55 && !told) { told = true; hint('noise', 'Something’s stirring. Walk, or stand still, until it settles', 128 + 19); }
  if (noise >= BIG.wake && !hunt && nest) { const e = nest; hunt = { x: e.x, y: e.y, tx: G.player.x, ty: G.player.y, h: 0, t: 0, idle: 0, st: 'rouse' }; G.sfx('growl', undefined, undefined, 0.35); G.shake(6); G.toast('It heard that', 47); }
}
function tickHunt(dt: number): void {
  const h = hunt!, p = G.player; h.t += dt; h.idle += dt;
  const to = (x: number, y: number, v: number) => { const d = dist(h.x, h.y, x, y) || 1; if (d > 6) { h.x += ((x - h.x) / d) * Math.min(d, v * dt); h.y += ((y - h.y) / d) * Math.min(d, v * dt); } return d; };
  const next = (st: Hunt['st']) => { h.st = st; h.t = 0; };
  switch (h.st) {
    case 'rouse': h.h = Math.min(150, h.t * 80); if (h.t > 1.9) { const d = dist(h.x, h.y, p.x, p.y); if (d > 560) { h.x = p.x + ((h.x - p.x) / d) * 520; h.y = p.y + ((h.y - p.y) / d) * 520; } next('come'); } break;
    case 'come': h.h += (150 - h.h) * Math.min(1, dt * 3); if (to(h.tx, h.ty, BIG.speed) < 26) next('circle'); break;
    case 'circle': { const a = h.t * 2.4; to(h.tx + Math.cos(a) * 34, h.ty + Math.sin(a) * 24, 170); if (dist(h.x, h.y, h.tx, h.ty) > 90) next('come'); else if (h.t > 0.7) { next('dive'); G.teles.push({ shape: 'circle', x: h.tx, y: h.ty, r: BIG.dive, ang: 0, w: 0, t: 0, dur: 1.25, foe: true }); h.x = h.tx; h.y = h.ty; G.sfx('swingHeavy', h.x, h.y, 0.5); } break; }
    case 'dive': h.h = h.t < 0.9 ? 150 + h.t * 30 : Math.max(0, 177 * (1 - (h.t - 0.9) / 0.35)); if (h.t >= 1.25) { blast(h.x, h.y, BIG.dive, p.maxHp * 0.42, { team: 'foe', push: 420 }); G.sfx('boom', h.x, h.y, 0.5); G.shake(10); for (let i = 0; i < 10; i++) G.addFx({ sprite: 'fx_13', x: h.x + (Math.random() - 0.5) * 120, y: h.y + (Math.random() - 0.5) * 60, dur: 0.6, scale: 0.8, grow: 0.8, ground: true }); next('rise'); } break;
    case 'rise': h.h = Math.min(150, h.t * 110); if (h.t > 1.5) { if (h.idle > 3) next('go'); else next('come'); } break;
    case 'go': if (h.idle < 0.2) { next('come'); break; } h.h = 150; if (to(nest!.x, nest!.y, 190) < 30 || h.t > 7) { hunt = null; noise = 0; G.toast('It’s gone back to sleep', 128 + 19); } break;
  }
}

// ---- Hobb ------------------------------------------------------------------------------------------------------------------------
async function awake(a: Actor): Promise<void> {
  const say = by(a);
  await scene(async () => {
    look(a); a.face(G.player.x, G.player.y); a.emote(47, 1);
    await say('Shh.');
    await say('You’re up. Why are you up? Nobody’s up. I’m up.');
    await hero('What happened to everybody?');
    await say('They’re asleep. Well. They were pretending. If you do it long enough it takes.');
    await pick([
      { t: '“Why?”', tag: 'ask', run: async () => { await say('Look behind the houses. Look quietly. It’s got a sheet of mine on it.'); } },
      { t: '“Are you all right?”', tag: 'heart', run: async () => { await say('I’m the night watchman. It’s been one night for eleven years. I’ve had one biscuit.', 45); } },
    ]);
    await say('Walk. Don’t run. Don’t swing anything. If it hears you, go somewhere else and be quiet there.');
    setFlag('hobb');
  });
}
async function watchman(a: Actor): Promise<'end' | void> {
  const say = by(a); if (over()) return undefined;
  if (flag('sat')) { await tell('He’s asleep in the chair. You put the blanket back up.'); return 'end'; }
  if (hunt) { await say('Shh!', 50); return 'end'; }
  if (!flag('nest')) { await say('Behind the houses. Go on. It won’t mind being looked at. It minds being heard.'); return 'end'; }
  if (!flag('knows')) {
    await say('You’ve seen it.');
    await say('It came down in the square, in the middle of market. Its wing was all… It screamed, and everybody screamed, and every time somebody screamed it tried to get up.');
    await say('I ran. I had the only shield in the town, and I ran up the road with it on my back.', 45);
    await say('When I came back it was quiet. The baker had lain down in the road. She’d just lain down and shut her eyes. So it lay down as well. And then the next person did.');
    await hero('And you?');
    await say('Somebody has to be awake. In case. I thought, well, I’ve had my run.');
    setFlag('knows');
  }
  await say('I do its sheets, Tuesdays. I think it’s Tuesdays.');
  await hero('Its wing’s better.');
  await say('I know. I’ve known for a bit. I didn’t want to say. If it was better, I’d have to do something.', 45);
  await decide(a); return 'end';
}
async function decide(a: Actor): Promise<void> {
  const say = by(a);
  await pick([
    { t: 'Ring the bell together', tag: 'talk', run: () => ring(a) },
    { t: '“Go to sleep, Hobb. I’ll sit up.”', tag: 'heart', run: () => sitUp(a) },
    { t: '“Give me a minute.”', tag: 'bye', run: () => say('Have two. Nobody’s waiting.') },
  ], 'What should happen here?');
}
async function shield(say: (t: string, e?: number) => Promise<void>): Promise<void> {
  if (theirs('sleeping')) { await say('Have this. I don’t want it. It’s only dented on the back.'); await giveRelic('coward'); }
}
async function ring(a: Actor | null): Promise<void> {
  const say = a ? by(a) : null, b = bellAt;
  if (a) { await say!('I tied the rope up with my scarf. So it wouldn’t.'); await tell('It takes both of you to get the knot out.'); }
  G.ui.endTalk(); look(b); for (let i = 0; i < 3; i++) { G.sfx('perfect', undefined, undefined, 0.45); G.sfx('hollow', undefined, undefined, 0.8); G.shake(3); await wait(0.7); }
  const n = nest!; look(n); n.q.alpha = 0; rule.big = { x: n.x, y: n.y, h: 0, a: 1, flip: false, s: 1 }; for (let i = 0; i < 40; i++) { rule.big.h = i * 2.6; await wait(0.035); }
  await tell('It gets up. It’s got wings all the way to both ends of the street, and they’re both working.');
  await tell('It looks at the town for a while. It’s how you’d look at a bed you’d slept well in.');
  for (let i = 0; i < 46; i++) { rule.big.x += 9; rule.big.h += 7; rule.big.a = Math.max(0, 1 - i / 46); await wait(0.03); } rule.big = null; n.q.gone = true;
  setFlag('woke', S.day(G.save) + 1); hunt = null; noise = 0; G.meter = null;
  rouse(); look(a ?? G.player); await wait(0.6);
  const o = locals().filter((q) => !q.hidden).sort((x, y) => dist(x.x, x.y, G.player.x, G.player.y) - dist(y.x, y.y, G.player.x, G.player.y))[0];
  if (o) { await by(o)('What time is it? Is the bread all right?'); if (a) { await say!('Somebody else be awake now. Please.'); await by(o)('Go to bed, Hobb.', 44); } } else await tell('All down the street, people sit up and ask each other about the bread.');
  if (say) await shield(say);
  log(`Rang the bell in ${G.prof!.name}. It got up and went, and it was careful about the chimneys.`); done();
}
async function sitUp(a: Actor): Promise<void> {
  const say = by(a);
  await say('I can’t. Somebody’s got to.'); await hero('I know. I’ve got it.'); await say('You’d have to look round every so often. You don’t have to do anything. You’ve just got to look round.');
  await shield(say);
  await tell('He’s asleep before he’s finished sitting down.'); G.ui.endTalk(); await G.ui.fade(true); G.save.clock += 300; await wait(0.4); await G.ui.fade(false);
  await tell('You sit up. You look round every so often. Twice it lifts its head, and looks at you looking, and puts it down again.');
  setFlag('sat', S.day(G.save) + 1); log(`Sat up in ${G.prof!.name}, so that Hobb could lie down. It’ll go when it’s ready.`); done();
}
function done(): void { G.save.helped++; G.fame(10); if (!theirs('sleeping')) { G.gain('credits', 140 + G.danger * 20); G.award('rift', 3); } G.persist(); songOf(); }
/** Everybody gets up, stiffly, where they were. */
function rouse(): void { for (const q of beds) q.gone = true; const L = locals(); L.forEach((a, i) => { const q = beds[Math.min(beds.length - 1, i)] ?? a, at = G.map.nearestFree(q.x, q.y + 8, 8); a.x = a.homeX = at.x; a.y = a.homeY = at.y; a.hidden = false; a.mode = 'idle'; a.modeT = 5 + i; a.still = false; a.tag = undefined; }); beds = []; }
STORY.hobb = {
  plain: true, safe: true,
  before: async (a) => { if (!over() && !flag('hobb')) { await awake(a); return 'end'; } return watchman(a); },
  greet: () => ['I slept in! I slept all the way in!', 'I’m on days now. Days is wonderful. You can see what everything is.', 'Somebody dropped a tray this morning. We all just stood there and enjoyed it.'][S.day(G.save) % 3],
  topics: (a) => { const say = by(a); return [{ t: 'Has it been back?', tag: 'ask', run: () => say(flag('sat') ? 'It went by itself. Nobody saw. We all sort of noticed there was more sky.' : 'It goes over, some nights. Very high up. It doesn’t make a sound. I think that’s manners.') }, { t: 'Do you miss the shield?', tag: 'heart', run: () => say('I keep thinking there’s something on my back. Then I remember there isn’t.', 44) }]; },
};
let bellAt = { x: 0, y: 0 };

export const sleeping: RareDef = {
  id: 'sleeping', name: 'Sleeping', sub: 'Mind the noise',
  log: 'Everybody’s asleep. They’re out in the road, in rows. I took my hand off my boots and put them down more quietly.',
  page: 'The whole town’s lying down. Walking’s all right. Anything louder than that, and something comes to see what it was.', after: 'You found out why, and somebody else got to lie down.',
  song: 'sleeping', sound: 'hollow', pitch: 0.7,
  hearsay: 'You know how I can tell when a place is in trouble? Nobody wants breakfast. {s}. It’s a whole town, and there’s not one of them wants breakfast.',
  aside: { runa: 'Softly. Put your feet down like you’re sorry.', sable: 'I know how to walk past people who’re asleep. Heel first.', thessaly: 'They’re all breathing at different times. One of them’s much bigger than the others.', juno: 'Nobody say anything. Whatever that is, it’s asleep as well.', '*': '…I’m whispering. This is me whispering.' },
  over,
  lay: () => {
    noise = 0; hunt = null; nest = null; beds = []; room = null; told = false;
    if (flag('sat') && !over() && S.day(G.save) >= flag('sat') + 3) setFlag('woke', S.day(G.save) + 1);
    const m = G.map, own = theirs('sleeping'), at = onWay(0.42, 46), b = clear(at.x + 46, at.y - 14, 34); bellAt = b;
    lay('pr_myst_10', b, { label: over() ? 'Town bell' : 'Town bell, tied up', bw: 34, bh: 10 }, async () => {
      if (over()) { await tell('Somebody’s polished it. There’s a sign. “Please ring.”'); return; }
      await tell(`The rope’s been tied up with ${own ? 'a scarf' : 'somebody’s belt'} so that it can’t swing.`);
      if (own) { await hero(flag('nest') ? 'I ought to talk to whoever tied that.' : 'Somebody went to a lot of trouble.'); return; }
      if (!flag('nest')) return;
      await pick([{ t: 'Untie it and ring', tag: 'talk', run: () => ring(null) }, { t: 'Leave them to it', tag: 'bye' }]);
    });
    if (own) { lay('pr_myst_9', at, { bw: 20, bh: 6 }); const q = m.nearestFree(at.x - 26, at.y + 8, 8); stand(hobb(q.x, q.y), q); } else lay('pr_myst_9', at, { label: 'Empty chair', bw: 20, bh: 6 }, 'There’s a blanket folded on it, still warm. A note says, “My turn next. Go and look at its wing.”');
    if (over()) return;
    tuckIn();
    const far = Math.atan2(m.centre.y - m.spawn.y, m.centre.x - m.spawn.x), n = clear(m.centre.x + Math.cos(far) * 420, m.centre.y + Math.sin(far) * 330, 120);
    const q = lay('lm_sleeper', n, { label: 'Something asleep', bw: 150, bh: 44, scale: 0.9 }, async () => {
      if (!flag('nest')) { await tell('It’s about the size of a church. It’s furry, and it’s got its wings folded round itself like a coat.'); await tell('One wing’s been bandaged. It’s been done with bedsheets, all different patterns, and they’re clean on.'); }
      await tell('You lift the edge of the last one. There’s new fur underneath. There’s been new fur for a while.'); setFlag('nest'); if (own && !flag('hobb')) await hero('Somebody’s been looking after it.');
    });
    nest = { q, x: n.x, y: n.y };
  },
  tick: (dt) => {
    room = null; if (over()) { if (!G.busy) rule.big = null; return; }
    const quiet = noise < 45; rule.strange = true; rule.sight = quiet ? 0 : 0.8; rule.noise = heard; rule.dark = { a: 0.56, c: '30,24,62' };
    breath += dt; if (nest && !hunt) nest.q.scale = 0.9 + Math.sin(breath * 1.1) * 0.012;
    if (G.busy || G.dead) return;
    noise = Math.max(0, noise - dt * (hunt ? 14 : 9));
    if (hunt) tickHunt(dt);
    const h = hunt; if (nest) { nest.q.alpha = h ? 0 : 1; nest.q.label = h ? undefined : 'Something asleep'; }
    rule.big = h ? { x: h.x, y: h.y, h: h.h, a: 1, flip: h.tx < h.x, s: 0.9 } : null;
    G.meter = noise > 4 || h ? { label: h ? 'It’s listening' : 'Noise', v: Math.min(1, noise / BIG.wake), bad: !!h || noise > 60 } : null;
  },
  /** They are asleep indoors as well, and it will not come in after you. */
  indoors: () => {
    hunt = null; noise = 0; if (over() || room === G.map) return; room = G.map;
    G.actors.filter((a) => a.person && a.team === 'folk' && !a.ally).forEach((a, i) => { a.hidden = true; lay('pr_myst_26', { x: a.x, y: a.y }, { label: 'Somebody asleep' }, LINES[(i + 2) % LINES.length]!); });
  },
  end: () => { hunt = null; nest = null; beds = []; noise = 0; room = null; },
};

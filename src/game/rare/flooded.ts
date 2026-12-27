// Flooded. The sea goes out, and it comes back, and everybody knows when. Hardly anybody’s ever wondered who does it.
import { clamp, dist } from '../../engine/math.ts';
import { CELL, FlowField, type Prop } from '../../world/map.ts';
import { hash32 } from '../../engine/rng.ts';
import { Tide } from '../../world/tide.ts';
import type { Actor } from '../actor.ts';
import { walkTo } from '../folk.ts';
import { G } from '../game.ts';
import * as S from '../state.ts';
import { caught, dryland, floats } from '../swept.ts';
import { STORY } from '../talk.ts';
import { songOf } from '../places.ts';
import { by, cast, hero, hint, log, look, pick, scene, tell, wait } from '../../story/lib.ts';
import { lay, stand } from '../../story/mysteries/lib.ts';
import { earn, flag, setFlag, theirs, type RareDef } from './lib.ts';
import { rule } from './rules.ts';

type P2 = { x: number; y: number };
/** How long the water’s in, how long it takes to go, how long it’s out, and how long it takes to come back. */
export const TIMES = { high: 16, out: 8, low: 27, in: 9 };
const ALL = TIMES.high + TIMES.out + TIMES.low + TIMES.in, WARN = 4.6;
let sea: Tide | null = null, clock = 0, of = -1, rung = -1, quay: P2 = { x: 0, y: 0 }, way: P2 = quay, boat: P2 = quay, bell: Prop | null = null, hers = false, ding = 0, mine = false;
const done = (): boolean => flag('won') > 0;
const T0 = TIMES.high, T1 = T0 + TIMES.out, T2 = T1 + TIMES.low;
const ease = (k: number): number => k * k * (3 - 2 * k);
/** Where the water is at this point in its round. */
export const levelAt = (t: number): number => { const k = ((t % ALL) + ALL) % ALL; return k < T0 ? 1 : k < T1 ? 1 - ease((k - T0) / TIMES.out) : k < T2 ? 0 : ease((k - T2) / TIMES.in); };
type Phase = 'in' | 'going' | 'out' | 'coming';
const phase = (): Phase => { const k = clock % ALL; return k < T0 ? 'in' : k < T1 ? 'going' : k < T2 ? 'out' : 'coming'; };
/** How long till it turns. */
const till = (): number => { const k = clock % ALL; return k < T0 ? T0 - k : k < T1 ? T2 - k : k < T2 ? T2 - k : ALL + T0 - k; };
/** What the tests need to get at. */
export const shore = () => ({ sea, quay, way, boat, phase: phase(), till: till(), get clock() { return clock; }, set clock(v: number) { clock = v; } });

// ---- Miss Penhallow, and whoever’s responsible -------------------------------------------------------------------------------
const hester = (at: P2) => cast('fl_hester', 'Hester Penhallow', 'guardw', 'guard', ['proud', 'warm'], 2, at, -1, { story: 'fl_hester', still: true, title: 'Harbourmaster', likes: ['tea', 'watch', 'letter'], pitch: 1.05 });
const wyn = (at: P2) => cast('fl_wyn', 'Wyn', 'tide1', 'keeper', ['warm', 'timid'], 2, at, -1, { story: 'fl_wyn', still: true, title: 'Does the tide', likes: ['tea', 'letter', 'bread'], pitch: 1.14 });
const find = (id: string): Actor | undefined => G.actors.find((a) => a.person?.id === id && !a.gone);
const WAYS = ['east', 'south-east', 'south', 'south-west', 'west', 'north-west', 'north', 'north-east'];
const toward = (a: P2, b: P2): string => WAYS[(Math.round(Math.atan2(b.y - a.y, b.x - a.x) / (Math.PI / 4)) + 8) % 8]!;
/** A bell carries. However far off it is, you hear it, and you can tell which way it came from. */
function toll(at: P2, pitch = 1): void { const p = G.player, k = Math.min(1, 210 / Math.max(1, dist(p.x, p.y, at.x, at.y))); G.sfx('toll', p.x + (at.x - p.x) * k, p.y + (at.y - p.y) * k, pitch); ding = 1; }

async function atQuay(a: Actor): Promise<'end' | void> {
  const say = by(a); if (done()) return undefined;
  if (!flag('letter')) {
    await scene(async () => {
      look({ x: (a.x + quay.x) / 2, y: a.y - 14 });
      await say('Behind the line, please. It’s due.'); await hero('What is?'); await say('The sea.');
      await pick([
        { t: '“It does this a lot?”', tag: 'ask', run: async () => { await say('In, and out. All day, every day. What does yours do?'); await hero('It sort of stays where it is.'); await say('How horrible.', 48); } },
        { t: '“Is it ever late?”', tag: 'ask', run: async () => { await say('Never. Four times. I’ve been harbourmaster eleven years and it’s been late four times.'); await say('It was nine seconds late on Thursday. I’ve written to it.'); } },
      ]);
      await say('You’ve got the boots for it. If you’re going out on the bottom, you can save me a cork.');
      await tell('She gives you a letter. It says “The Sea” on the front. Underneath, in smaller writing, it says “For the attention of whoever’s responsible.”');
      await hero('Do you ever get an answer?'); await say('I’ve never had one sent back.');
      await say(`They all drift the same way. ${toward(quay, way).replace(/^./, (c) => c.toUpperCase())} of here, past the red buoy. I ring the bell before it turns. When you hear that, wherever you are, come up.`);
      setFlag('letter'); G.sfx('pickup'); G.toast('A letter to the sea', 38);
    });
    log(`The harbourmaster in ${G.prof!.name} has given me a letter for the sea. It’s a complaint. They all drift ${toward(quay, way)}, past the red buoy.`); G.persist(); return 'end';
  }
  if (!flag('asked')) { await say(phase() === 'out' ? 'It’s out. You can go and look for that buoy. Don’t dawdle, and don’t pick anything up that’s looking at you.' : 'You can’t go out in that. Give it a minute. It’s only ever a minute.'); return 'end'; }
  await say('Did it go? The letter?'); await scene(() => pick([
    { t: '“Somebody read it.”', tag: 'heart', run: async () => { await say('Somebody?'); await tell('She looks at the sea. She straightens her hat.'); await say('Well. I should hope so.', 45); } },
    { t: '“It went.”', tag: 'talk', run: () => say('Good. I was quite firm, in that one.') },
  ])); return 'end';
}
/** She’s got as long as it takes for the bell to go. She comes up, and you’d think nobody had ever knocked. */
async function up(): Promise<Actor> { const at = { x: way.x + 4, y: way.y + 13 }, a = find('fl_wyn') ?? stand(wyn(at), at); a.x = a.homeX = at.x; a.y = a.homeY = at.y; a.hidden = false; G.sfx('door', way.x, way.y, 0.8); a.face(G.player.x, G.player.y); look({ x: way.x, y: way.y - 10 }); await wait(0.45); return a; }
function down(a: Actor): void { a.gone = true; G.sfx('door', way.x, way.y, 0.6); }
async function atDoor(): Promise<void> {
  if (!hers) { await parcel(); return; }
  if (done()) { await tell(flag('rota') ? 'There’s a list on the door, with all the names on it. Whoever’s in there now is singing.' : 'It’s not locked. The wheel’s in there, not doing anything. Somebody’s hung a tea towel on it.'); return; }
  if (!flag('letter')) { await tell('A door, at the bottom of the sea. There’s a letterbox in it. Somebody’s polished it.'); await pick([{ t: 'Knock', tag: 'talk', run: async () => { G.sfx('hollow', way.x, way.y); await tell('“Is it about Thursday?” says the door.'); await hero('No.'); await tell('“Then it’ll have to wait,” says the door. “I’m ever so sorry. I’m in the middle of it.”'); } }, { t: 'Leave it', tag: 'bye' }]); return; }
  if (!flag('asked')) { await post(); return; }
  if (!flag('handle')) { const a = await up(), say = by(a); await say('Have you got it? No. That’s all right. It’s a long way.'); await say(`It’s ${toward(way, boat)} of here. It’s got PULL HARDER on the front.`); down(a); return; }
  await turn();
}
async function post(): Promise<void> {
  await tell('A door, at the bottom of the sea. There’s a letterbox in it, and somebody’s polished it.'); const c = await pick([{ t: 'Post the letter', tag: 'heart' }, { t: 'Leave it', tag: 'bye' }]); if (c !== 0) return;
  G.sfx('hollow', way.x, way.y, 1.3); await tell('It lands on a mat. There’s a noise like somebody running down a lot of stairs.');
  const a = await up(), say = by(a); await say('Quick! I’ve got till the bell.'); await tell('She’s already opened it.');
  await say('Nine seconds. She’s right, you know. It slipped.'); await hero('What did?'); await say('The handle. It’s split, look. I’m holding it on with a sock.');
  await hero('…You do the tide?'); await say('Well, it doesn’t do itself.');
  await pick([
    { t: '“Isn’t that the moon?”', tag: 'ask', run: async () => { await say('We had a moon. It went off.'); await say('Gran always said it went off with a better sea.', 45); } },
    { t: '“All by yourself?”', tag: 'heart', run: async () => { await say('Sixty turns out, and sixty turns in. Gran put the wheel in when the moon went. Then it was Mum. Then me.'); await say('You get used to it. You get one very big arm.'); } },
  ]);
  await say(`There’s a good handle on Gran’s old boat. It’s ${toward(way, boat)} of here. I can see it out of my window, when it isn’t under.`);
  await say('I can get there, or I can get back. I’ve never been able to make it do both.', 45); await hero('I’ll go.'); await say('Would you?', 44);
  setFlag('asked'); toll(quay); await wait(0.5); await say('That’s the bell. Mind your toes.'); down(a);
  log(`There’s somebody under ${G.prof!.name} who does the tide. By hand. Her handle’s split, and there’s a good one on a boat called Pull Harder, ${toward(way, boat)} of her door.`); G.persist();
}
async function aboard(): Promise<void> {
  if (flag('handle') || done()) { await tell('PULL HARDER, it says on the front. There’s a square hole in the deck where you did.'); return; }
  await tell('It’s a fishing boat, on its side. PULL HARDER, it says on the front. That’s either its name or some advice.');
  if (hers ? !flag('asked') : !flag('note')) return;
  await pick([{ t: 'Take the handle off the winch', tag: 'loot', run: async () => { await tell('It’s been there since your friend’s gran. You put your foot on the deck, and you pull.'.replace('your friend’s gran', hers ? 'somebody’s gran' : 'before you were born')); G.sfx('groan', boat.x, boat.y); await tell('Nothing. You look at the front of the boat.'); await tell('You pull harder.'); G.sfx('clank', boat.x, boat.y); G.shake(4); setFlag('handle'); G.toast('A good handle', 172); G.persist(); } }, { t: 'Leave it', tag: 'bye' }]);
}
async function turn(): Promise<void> {
  const a = await up(), say = by(a); await say('Is that it? Is that really it? Come in, quick. Wipe your feet. I don’t know why I said that.');
  await tell('It’s a small round room, and most of it’s wheel. The rest of it’s letters. They go up one wall and all the way over the ceiling.'); await hero('Are those all from her?'); await say('Five hundred and six. They’re the only post I get.');
  await tell('Most of them are about seconds. She’s underlined her favourite bits.'); await say('That’s the first one. I’m not supposed to have a favourite.');
  await tell('It’s gone soft along the folds. “Sir or Madam,” it says. “At ten past four today the tide stopped halfway, for one minute and four seconds. It’s my first day, but I’m told that isn’t like you. I hope everything’s all right.”');
  await say('That was when Mum died.', 45); await say('It took me a minute and four seconds to get my coat on.', 45);
  await tell('She fits the new handle. She’s got her back to you while she does it, and it takes her a bit longer than it needs to.');
  await say('What’s it like?'); await hero('What’s what like?'); await say('The tide. When it’s in. I’ve only got the one window, and it’s under.');
  await pick([{ t: '“It’s lovely.”', tag: 'heart', run: () => say('Is it? I always hoped it was.', 44) }, { t: '“It’s very punctual.”', tag: 'joke', run: async () => { await tell('She doesn’t say anything. You’ve never seen anybody look so pleased.'); } }]);
  await tell('Somewhere up above you, very small, there’s a bell.'); await say('That’s me. Sixty turns.');
  await pick([
    { t: 'Take the handle. “Go and look.”', tag: 'heart', run: () => rota(a) },
    { t: '“What if you stopped?”', tag: 'heart', run: () => stop(a) },
  ], 'She’s got hold of the wheel');
}
/** Moves the sea while somebody’s talking, for everybody to look at. */
async function swell(from: number, to: number, secs: number): Promise<void> { for (let i = 1, n = Math.ceil(secs * 20); i <= n; i++) { sea?.to(from + (to - from) * ease(i / n)); await wait(1 / 20); } }
const crowd = (): Actor[] => G.actors.filter((a) => a === G.player || a.ally || a.pet);
/** You, and whoever’s with you, on the harbour wall. */
function ashore(): void { const p = G.player; for (const [i, a] of crowd().entries()) { const q = dryland(quay.x - 46 - i * 20, quay.y + 26 + (i % 2) * 10, 8); a.x = q.x; a.y = q.y; a.vx = a.vy = 0; a.hidden = false; if (a.person) { a.homeX = q.x; a.homeY = q.y; } } p.face(quay.x, quay.y); G.snapCam(); }
async function rota(a: Actor): Promise<void> {
  const say = by(a); await say('You can’t stop at fifty-nine.'); await hero('I can count.'); await say('Nobody’s ever said that. “Go and look.” Nobody’s ever said it.', 45);
  await tell('She puts her hood up. It takes her a good deal less than a minute and four seconds.'); G.ui.endTalk(); await G.ui.fade(true);
  const h = find('fl_hester'); for (const q of crowd()) q.hidden = true; sea?.to(0.12); const at = dryland(quay.x + 26, quay.y + 24, 8); a.x = a.homeX = at.x; a.y = a.homeY = at.y; look({ x: quay.x + 8, y: quay.y + 6 }); G.player.x = quay.x; G.player.y = quay.y; G.snapCam();
  if (h) { h.face(way.x, way.y); a.face(way.x, way.y); } await G.ui.fade(false); G.sfx('splash', quay.x, quay.y, 0.4); await swell(0.12, 1, 4.2);
  const hes = h ? by(h) : say; await hes('Four seconds early.'); await say('It’s their first go.'); await hes('I beg your pardon?', 48); if (h) { h.face(a.x, a.y); a.face(h.x, h.y); }
  await say('You’ve got very nice handwriting. It goes a bit small when you’re worried.'); await tell('The harbourmaster opens her mouth. She looks at the coat. She looks at the sea. She shuts it again.');
  await hes('You were all right, then.', 45); await say('I was, after a bit.', 45); if (h) h.face(way.x, way.y); a.face(way.x, way.y); await wait(0.6);
  await say('It does come up nicely, doesn’t it?'); await hes('It’s never once come up badly.', 44);
  G.ui.endTalk(); await G.ui.fade(true); ashore(); clock = T0 - 9; sea?.to(1); setFlag('rota', S.day(G.save) + 1); await G.ui.fade(false);
  await tell('You come up at low water with arms like string. There’s already a list on the harbour wall. It’s got thirty names on it, and the baker’s put himself down twice.');
  log(`I did one tide in ${G.prof!.name}, so that Wyn could go and look at it. There’s a list now. The baker’s put himself down twice.`); finish();
}
async function stop(a: Actor): Promise<void> {
  const say = by(a); await say('I don’t know. Nobody’s ever stopped.'); await hero('It might find its own level.'); await say('By itself?');
  await tell('She looks at the wheel for a long time. Then she takes her hands off it, one finger after another.'); G.sfx('groan', way.x, way.y, 0.6); await tell('It goes round once more without her. Then it doesn’t.');
  G.ui.endTalk(); await G.ui.fade(true); sea?.to(0.1); ashore(); const h = find('fl_hester'), hes = h ? by(h) : say; a.hidden = true; look({ x: quay.x + 4, y: quay.y + 8 }); if (h) h.face(way.x, way.y); await G.ui.fade(false); await swell(0.1, 0.5, 3.4); G.sfx('quiet', quay.x, quay.y, 1.3); await wait(0.8);
  await hes('It’s stopped.', 48); await tell('She’s got her watch out, and a pencil. She isn’t writing anything.'); await hes('One minute.'); await hes('One minute and four.'); await hes('One minute and five.', 45);
  const s = dryland(quay.x + 150, quay.y + 30, 8), at = dryland(quay.x + 28, quay.y + 24, 8); a.x = s.x; a.y = s.y; a.hidden = false; G.ui.endTalk(); void walkTo(a, at.x, at.y, 64); await wait(2.1); a.homeX = at.x; a.homeY = at.y; if (h) { h.face(a.x, a.y); a.face(h.x, h.y); }
  await say('It’s all right.'); await say('I thought I’d better say, this time. Everything’s all right.', 44); await tell('The harbourmaster looks at the yellow coat, for quite a long time.');
  await hes('It isn’t like you.', 45); await say('No.'); await say('I’ve put my feet up.'); await hes('Well.'); await hes('You’d better come and sit down.', 44);
  setFlag('stopped', S.day(G.save) + 1); log(`Wyn’s let go of the wheel. The sea in ${G.prof!.name} is where it wanted to be, which is about halfway. She’s gone for a sit down.`); finish(); songOf();
}
function finish(): void { G.meter = null; earn('Flooded'); G.sfx('level'); G.persist(); }

STORY.fl_hester = {
  plain: true, safe: true, before: atQuay,
  greet: () => flag('stopped') ? ['I’ve got nothing to write down. I’ve started on the clouds. They’re all over the place.', 'It’s been just there since you went. I look at it anyway. It’s a nice bit of sea.', 'I still ring it, at four. For the tea.'][S.day(G.save) % 3]! : ['Eleven seconds late. That’s the schoolchildren. I’ve given them a star.', 'It’s the vicar’s turn. You can tell. It pauses for effect.', 'Early! Early, on a Monday! I’ve written to say well done.'][S.day(G.save) % 3]!,
  topics: (a) => { const say = by(a); return [{ t: 'Do you still write to the sea?', tag: 'heart' as const, run: async () => { await say('I write to Wyn. She’s only over there. I like the walk to the box.'); await say('She writes back. She’s got terrible handwriting. It’s all one arm.', 44); } }]; },
};
STORY.fl_wyn = {
  plain: true, safe: true,
  greet: () => flag('stopped') ? ['I slept till Thursday. I didn’t know there was that much of it.', 'It did a little one by itself this morning. Only a ripple. I never touched it.', 'I’ve sat on that wall, and that wall, and that wall. I like that one.'][S.day(G.save) % 3]! : ['I’ve got Tuesdays. I like Tuesdays. The rest of the time I come and watch.', 'Can you tell whose go it is? That’s the baker. It’s a bit doughy in the middle.', 'I had my tea sitting down. All of it. Nobody rang.'][S.day(G.save) % 3]!,
  topics: (a) => { const say = by(a); return [{ t: 'What did you do with the letters?', tag: 'heart' as const, run: async () => { await say('They’re still up. I’ve told everybody they can read them, while they’re turning.'); await say('Except the first one. That’s in my coat.', 45); } }]; },
};
// ---- anywhere else like it. There’s nobody home but the job still wants doing --------------------------------------------------------
async function parcel(): Promise<void> {
  if (done()) { await tell('“Lovely bit of handle, that,” says the door.'); return; }
  if (!flag('note')) { setFlag('note'); await tell('A door, at the bottom of the sea. There’s a note pinned to it. “HANDLE’S GONE AGAIN,” it says. “If you’re passing the old boat, there’s one on the winch. Post it through. It’ll fit if you turn it. Sorry about the wait.”'); return; }
  if (!flag('handle')) { await tell('“HANDLE’S GONE AGAIN,” it says on the door. You can hear somebody in there, going round and round, being very patient about it.'); return; }
  await pick([{ t: 'Post it through the letterbox', tag: 'heart', run: async () => { await tell('It’ll fit if you turn it. You turn it.'); G.sfx('clank', way.x, way.y); await tell('“Oh, you LOVE,” says the door.'); log(`Posted a handle through a door at the bottom of the sea in ${G.prof!.name}. The door was very pleased.`); finish(); } }, { t: 'Hang on to it', tag: 'bye' }]);
}

// ---- putting it all down ------------------------------------------------------------------------------------------------------------------
const LETTERS = ['There’s a letter in it. “Dear Sea,” it says. “Three seconds early on Sunday. I was still in my slippers.”', 'There’s a letter in it. “To whom it may concern. Somebody’s whelks have come up on the bandstand AGAIN.”', 'There’s a letter in it. “Dear Sea. Nothing to report. I hope you’re keeping well. H. Penhallow (Miss).”'];
/** Somewhere on the bottom you can walk to while it’s out, and with a bit of room round it. The nearest thing to what was asked for. */
function onBottom(f: FlowField, score: (p: P2) => number, gap = 16, taken: P2[] = []): P2 | null {
  const m = G.map, t = sea!, W = m.w * 2; let best: P2 | null = null, k = 1e9;
  for (const i of t.order) {
    const h = t.h[i]!; if (h < 0.05 || h > 0.42) continue; const x = (i % W) * CELL + 8, y = Math.floor(i / W) * CELL + 8; if (m.blocked(x, y, gap) || [24, 36, 48].some((d) => m.solidAt(x, y + d) !== 0 || m.solidAt(x - 10, y + d) !== 0 || m.solidAt(x + 10, y + d) !== 0) || f.reach(x, y) === 65535 || f.reach(x, y + 34) === 65535 || taken.some((q) => dist(q.x, q.y, x, y) < 170)) continue;
    const v = score({ x, y }); if (v < k) { k = v; best = { x, y }; }
  }
  return best;
}
function place(): void {
  const m = G.map, t = sea!, W = m.w * 2, f = new FlowField(m); f.compute(m.spawn.x, m.spawn.y, 60000);
  // The harbour: dry, near the middle of things, and as close to the water as you’d want to stand.
  let best: P2 | null = null, k = 1e9; const about = m.props.filter((o) => !o.gone && !o.wild && !o.floor);
  for (let i = 0; i < t.h.length; i++) {
    if (t.h[i]! < 1) continue; const x = (i % W) * CELL + 8, y = Math.floor(i / W) * CELL + 8, d = dist(x, y, m.centre.x, m.centre.y); if (d >= k || d < 70 || m.blocked(x, y, 14) || m.blocked(x - 44, y, 9) || f.reach(x, y) === 65535) continue;
    let near = false; for (let b = -4; b <= 5 && !near; b++) for (let a = -4; a <= 4; a++) { const q = t.h[i + b * W + a]; if (q !== undefined && q > 0.4 && q < 0.95) { near = true; break; } }
    if (near && !m.buildings.some((b) => dist(b.doorX, b.doorY, x, y) < 66) && !about.some((o) => Math.abs(o.x - x + 8) < 46 + o.bw / 2 && Math.abs(o.y - y - 12) < 44)) { k = d; best = { x, y }; }
  }
  quay = best ?? dryland(m.centre.x, m.centre.y + 60, 12);
  way = onBottom(f, (p) => Math.abs(dist(p.x, p.y, quay.x, quay.y) - 600) + (dist(p.x, p.y, m.spawn.x, m.spawn.y) < 260 ? 500 : 0)) ?? dryland(quay.x + 200, quay.y, 12);
  boat = onBottom(f, (p) => Math.abs(dist(p.x, p.y, way.x, way.y) - 520) + Math.abs(dist(p.x, p.y, quay.x, quay.y) - 640) * 0.3, 26, [way]) ?? dryland(way.x + 260, way.y + 60, 20);
}
/** Grass doesn’t last long down there. What does is weed, and stones, and things people have dropped. */
const WEED = ['pr_reef_3', 'pr_reef_4', 'pr_drowned_2', 'pr_drowned_8', 'pr_reef_5', 'pr_reef_1', 'pr_drowned_5', 'pr_drowned_1', 'pr_reef_3', 'pr_drowned_9'], ROCK = ['pr_reef_0', 'pr_drowned_0', 'pr_drowned_6', 'pr_reef_2'];
const LOST: [string, number, string][] = [['pr_reef_6', 1, 'An anchor. Somebody’s chained a bicycle to it. There’s no bicycle.'], ['pr_drowned_12', 1, 'A lamp post, still lit. They must send somebody out.'], ['pr_drowned_14', 1.15, 'A rowing boat. There’s a note under the seat that says “Back in five minutes.”'], ['pr_reef_12', 1, 'It’s got a jellyfish on it. The jellyfish looks as if it’s waiting for a bus.'], ['pr_drowned_10', 1.1, 'It was a pier, by the look of it. Somebody’s kept the bit that says NO DIVING.'], ['pr_reef_15', 1, 'A statue of a seahorse. It says it was put up by public subscription. It doesn’t say which public.'], ['pr_reef_10', 1, 'A diver’s helmet. You knock on it, in case.']];
function dress(): void {
  const m = G.map, t = sea!, s = G.seed & 0xffff; let n = 0;
  for (const p of m.props) {
    if (p.gone || !p.wild || t.at(p.x, p.y) > 0.9) continue; const h = hash32(s + 9, hash32(Math.round(p.x), Math.round(p.y))), k = (h >>> 8) % 100; if (p.kind === 'node') continue;
    if (p.kind === 'tree' ? k > 34 : k > 66) { p.gone = true; continue; } const rock = p.kind === 'rock' || p.kind === 'tree' && k < 14; p.sprite = rock ? ROCK[h % ROCK.length]! : WEED[h % WEED.length]!; p.kind = rock ? 'rock' : 'deco'; p.bw = rock ? 34 : 0; p.bh = rock ? 16 : 0; p.scale = 0.86 + ((h >>> 16) % 30) / 100; p.flip = (h & 1) > 0;
  }
  m.rebuildSolid(); const f = new FlowField(m); f.compute(m.spawn.x, m.spawn.y, 60000); const W = m.w * 2, at: P2[] = []; for (let i = 0; i < 900 && n < LOST.length; i++) { const q = t.order[hash32(s + 11, i) % t.order.length]!; if (t.h[q]! < 0.08 || t.h[q]! > 0.62) continue; const x = (q % W) * CELL + 8, y = Math.floor(q / W) * CELL + 8; if (m.blocked(x, y, 20) || f.reach(x, y) === 65535 || f.reach(x, y + 24) === 65535 || at.some((o) => dist(o.x, o.y, x, y) < 330) || dist(x, y, m.centre.x, m.centre.y) > 1150) continue; at.push({ x, y }); const [sprite, scale, says] = LOST[n++]!; lay(sprite, { x, y }, { label: 'Look', bw: 30, bh: 12, scale, ...(sprite === 'pr_drowned_12' ? { light: { r: 74, c: '#ffd98a', dy: -40 } } : {}) }, () => tell(says)); }
  m.rebuildSolid();
}
function furnish(): void {
  const m = G.map, t = sea!, f = new FlowField(m); f.compute(m.spawn.x, m.spawn.y, 60000); m.groups = m.groups.filter((g) => dist(g.x, g.y, way.x, way.y) > g.r + 130 && dist(g.x, g.y, quay.x, quay.y) > g.r + 200 && dist(g.x, g.y, boat.x, boat.y) > g.r + 90);
  for (const q of [way, boat]) for (const o of m.props) if (!o.gone && o.wild && (dist(o.x, o.y, q.x, q.y) < 54 || o.kind === 'tree' && Math.abs(o.x - q.x) < 80 && o.y > q.y && o.y < q.y + 140)) m.removeProp(o);
  bell = lay('pr_tide_2', { x: quay.x - 40, y: quay.y - 4 }, { label: hers ? 'A bell' : 'A bell, and a sign', bw: 44, bh: 8 }, hers ? () => tell('It’s green from top to bottom. The rope’s new.') : () => tell('“PLEASE RING BEFORE IT TURNS,” says the sign. Somebody has been. The rope’s still swinging.'));
  // A post to read it off, down where it gets wet.
  let post: P2 | null = null, k = 1e9; for (const i of t.order) { const h = t.h[i]!; if (h < 0.45 || h > 0.9) continue; const x = (i % (m.w * 2)) * CELL + 8, y = Math.floor(i / (m.w * 2)) * CELL + 8, d = dist(x, y, quay.x + 20, quay.y + 20); if (d < k && d > 24 && !m.blocked(x, y, 8)) { k = d; post = { x, y }; } } if (post) lay('pr_tide_1', post, { label: 'A tide post', bw: 14, bh: 8 }, () => tell('It’s got numbers up the side. The paint’s worn off all of them except the top one and the bottom one.'));
  lay('pr_tide_5', way, { label: 'A door', bw: 40, bh: 16, light: { r: 46, c: '#ffd98a', dy: -26 } }, () => scene(atDoor)); const red = m.nearestFree(way.x + 58, way.y + 12, 10); lay('pr_tide_6', red, { bw: 26, bh: 10 });
  lay('pr_tide_7', boat, { label: 'A boat', bw: 62, bh: 22 }, () => scene(aboard));
  // And what the sea’s been keeping.
  const had: P2[] = [way, boat, quay], mid = (p: P2) => dist(p.x, p.y, m.centre.x, m.centre.y);
  for (let i = 0; i < 5; i++) { const at = onBottom(f, (p) => Math.abs(mid(p) - 260 - i * 130), 12, had); if (!at) break; had.push(at); if (i % 2) { const tag = `tide${i}`, was = !!G.d!.opened[tag]; lay(was ? 'pr_common_3' : 'pr_common_2', at, { kind: 'chest', tag, bw: 34, bh: 16, n: 2, ...(was ? {} : { label: 'Open' }) }); } else if (hers) lay('keep_30', at, { label: 'A bottle', scale: 0.7 }, () => tell(LETTERS[(i / 2) % 3]!)); }
}
const HELLO: Record<Phase, string[]> = {
  out: ['It’s out. You’ve got half a minute. You haven’t got a whole one.', 'Lovely low water. I found my other glove.', 'Hello! Don’t stand on anything that’s got a hole in it.'], in: ['It’s in. It’ll go out. It always does.', 'We don’t go to that end of the garden just now.', 'Hello! Dry feet? Good.'],
  coming: ['Here it comes. Shoes up.', 'That’s it turned. I’ve got time to say hello, and that was it.', 'Up you come, up you come.'], going: ['There it goes. There’s always a crab.', 'Give it a second. It’s slippery till it’s thought about it.', 'Hello! I’m just waiting for my doorstep.'],
};
export const seaside = (a: Actor): string | undefined => (sea && !flag('stopped') ? HELLO[phase()][(a.id + S.day(G.save)) % 3] : undefined);
export const flooded: RareDef = {
  id: 'flooded', name: 'Flooded', sub: 'It’s due',
  log: 'The sea went out while I was looking at it. Nobody else turned round.',
  page: 'The sea goes out, and then it comes in, and everybody’s home for it. It’s never late. Well, four times.', after: 'It’s never once come up badly.',
  song: 'flooded', sound: 'splash', pitch: 0.42,
  hearsay: 'Had one in with wet trousers, up to here, both legs, dead level. {s}, he said. He kept looking at the clock and lifting his feet up.',
  aside: { runa: 'The whole shore’s moving. That’s not weather. That’s somebody’s job.', sable: 'Everybody’s looking at their watch and nobody’s looking at the sea. I’d be looking at the sea.', thessaly: 'It’s keeping time. Listen. In, and hold it, and out.', juno: 'There are doors down there. I’m going to need a dry pencil.', '*': 'It’s going out. Is it meant to do that? Why’s it doing that?' },
  over: () => flag('stopped') > 0,
  lay: () => {
    sea = null; bell = null; ding = 0; mine = false; rung = -1; hers = theirs('flooded'); const m = G.map; if (of !== G.seed) { of = G.seed; clock = T0 - 8; }
    if (flag('stopped')) {
      quay = { x: flag('qx'), y: flag('qy') }; bell = lay('pr_tide_2', { x: quay.x - 40, y: quay.y - 4 }, { label: 'A bell', bw: 44, bh: 8 }, () => tell('It’s been polished, right down to the metal. She’s got the time.'));
    } else {
      sea = new Tide(m, []); m.rebuildSolid(); dress(); place(); setFlag('qx', Math.round(quay.x)); setFlag('qy', Math.round(quay.y)); furnish(); sea.to(levelAt(clock)); for (const a of G.actors) if (a !== G.player) caught(a, undefined, true);
    }
    if (hers) { const at = m.nearestFree(quay.x + 4, quay.y + 16, 8), h = stand(hester(at), at, { x: quay.x + 60, y: quay.y + 60 }); h.face(quay.x, quay.y + 80); if (done()) { const q = m.nearestFree(quay.x + 30, quay.y + 22, 8); stand(wyn(q), q, h); } }
  },
  tick: (dt) => {
    rule.strange = true; if (bell && ding > 0) { ding = Math.max(0, ding - dt * 0.7); bell.rot = Math.sin(G.time * 13) * 0.05 * ding; } if (!sea || flag('stopped')) return;
    if (!G.busy && !G.dead) {
      // With a list, it’s whoever’s turn it is. Some of them are quicker than others.
      const k = flag('rota') ? 1 + (((Math.floor(clock / ALL) * 7 + G.seed) % 5) - 2) * 0.05 : 1, was = phase(); clock += dt * k; const now = phase(), left = till() / k;
      const due = left < WARN ? Math.floor((WARN - left) / 0.9) : -1; if (due !== rung) { if (due >= 0 && due < 3) { toll(quay); if (due === 0) hint('tide', 'That’s the bell. The water’s about to turn', 90); } rung = due; }
      if (now !== was && (now === 'coming' || now === 'going')) G.sfx('splash', G.player.x, G.player.y, now === 'coming' ? 0.4 : 0.55);
      const up = sea.lv, to = levelAt(clock), moved = to !== up ? sea.to(to) : []; if (moved.length) { G.flowT = Math.min(G.flowT, 0.2); if (to > up) { for (const a of [...G.actors]) caught(a); floats(); } }
      if (now === 'coming' || now === 'going') { G.meter = { label: now === 'coming' ? 'The water’s coming in' : 'The water’s going out', v: clamp(to, 0, 1), bad: now === 'coming' }; mine = true; } else if (mine) { G.meter = null; mine = false; }
    }
  },
  end: () => { sea = null; bell = null; mine = false; },
};

// Endless Road. You walk off one end and you come in at the other, and something’s different. The street’s laid in world/road.ts. This is what’s going on in it.
import { dist } from '../../engine/math.ts';
import { Rng, hash32 } from '../../engine/rng.ts';
import type { Prop } from '../../world/map.ts';
import { along, CAFE, copies, COTTAGE, MIDDLE, ROUND, SPARE } from '../../world/road.ts';
import type { Actor } from '../actor.ts';
import { prints, trail } from '../ambient.ts';
import { walkTo } from '../folk.ts';
import { G } from '../game.ts';
import { enterWorld } from '../places.ts';
import * as S from '../state.ts';
import { STORY } from '../talk.ts';
import { by, cast, hero, log, look, pick, scene, tell, wait } from '../../story/lib.ts';
import { foot, lay, stand } from '../../story/mysteries/lib.ts';
import { earn, flag, setFlag, theirs, type RareDef } from './lib.ts';
import { rule } from './rules.ts';

type P2 = { x: number; y: number };
type Id = 'door' | 'chair' | 'prints' | 'lamp' | 'scarf' | 'letter' | 'flowers' | 'crow';
interface Change { u: number; y: number; put: (on: boolean) => void; /** What you find when it’s changed, on their road and on any other. */ theirs: string[]; mine: string[]; /** Whoever’s with you, when you walk straight past it. */ psst: string }
const TABLE = CAFE + 24, BENCH = 1208, DOOR = 608, LAMP = 1040, BOX = 448, SIGN = 64, CROW = 178;
let hers = false, total = 0, mark = 0, last = 0, due = 0, shown = false, passed = false, misses = 0, said = false, twig = 0, glint = 0, list: Id[] = [], thing: Partial<Record<Id, Change>> = {}, him: Actor | null = null, going: Actor[] = [], leaving = false;
const n = (): number => flag('n'), done = (): boolean => flag('won') > 0, onRoad = (): boolean => !!G.map.loop && G.prof?.rare === 'endless';
/** The nearest of all the places this comes up. */
const near = (u: number, x = G.player.x): number => { let b = 0, k = 1e9; for (const q of copies(u, G.map)) if (Math.abs(q - x) < k) { k = Math.abs(q - x); b = q; } return b; };
const hidden = (u: number, more = 70): boolean => Math.abs(near(u, G.cam.x) - G.cam.x) > G.view.w / 2 + more;
/** What it’s about to be, or what it is. */
const now = (): Id | undefined => list[n()];

// ---- the things in the street ------------------------------------------------------------------------------------------------------------
/** The same thing, everywhere it comes up. */
const all = (sprite: string, u: number, y: number, o: Partial<Prop> = {}, does?: string | (() => Promise<void> | void)): Prop[] => copies(u, G.map).map((x) => lay(sprite, { x, y }, o, does));
const show = (l: Prop[], on: boolean): void => { for (const p of l) p.gone = !on; };
/** What it says when there’s nothing the matter with it, unless there is. */
const thingy = (id: Id, was: string | (() => string)) => async (): Promise<void> => { if (shown && now() === id) await noticed(id); else { const k = list.indexOf(id), t = k >= 0 && k < n() ? (hers ? thing[id]!.theirs : thing[id]!.mine)[0]! : typeof was === 'string' ? was : was(); await tell(t); } };
/** As much of the name as you’ve earned. The rest of it hasn’t been painted yet. */
function painted(): string { const t = G.profile(G.seed).name, k = done() ? 1 : n() / list.length, l = [...t].map((_, i) => i), r = new Rng(hash32(G.seed, 0x51e)).shuffle(l).slice(0, Math.round(t.length * k)); return [...t].map((c, i) => (c === ' ' || r.includes(i) ? c : '_')).join(done() ? '' : ' '); }

function furnish(): void {
  const board = (): Promise<void> => tell(done() ? '“NOW OPEN,” it says. Somebody’s drawn a cup.' : '“BACK IN 5 MINUTES,” it says. The five’s been rubbed out and written in again, a great many times.');
  all('pr_road_2', SIGN, 482, { bw: 14, bh: 8, label: 'A signpost' }, () => tell(done() ? `“${painted()},” it says. It’s pointing along the road. It’s still wet.` : n() ? `“${painted()},” it says. There was less of it the last time you came past.` : 'It’s a signpost. There’s nothing written on it.'));
  all('pr_echo_13', COTTAGE + 62, 466, { bw: 30, bh: 8 }); all('', COTTAGE, 466, { label: 'A cottage' }, () => tell(hers && flag('queenie') ? 'It’s locked. There are two coat hooks by the door, and there’s only one coat.' : 'It’s locked. There’s a plant on the windowsill, doing very well. Somebody waters it.'));
  all('pr_echo_4', CAFE - 84, 478, { bw: 24, bh: 8, label: 'A board' }, board);
  all('pr_myst_7', 1376, 480, { bw: 26, bh: 12, label: 'A phone box' }, async () => { await tell(misses > 1 && shown ? 'You pick it up. “Have a proper look round,” somebody says. “You’ve only got to do it once.” It sounds like you.' : 'You pick it up. There’s somebody breathing at the other end. You stop, and so do they.'); });
  // Shut, and then open.
  const shut = all('pr_road_3', DOOR, 474, { bw: 36, bh: 8, label: 'A blue door' }, thingy('door', 'It’s a blue door, in a frame, in the grass. It hasn’t got a house. It’s shut. You try it, and it’s locked.')), open = all('pr_road_4', DOOR, 474, { label: 'A blue door' }, thingy('door', ''));
  // Two chairs, and then three.
  all('pr_myst_25', TABLE, 510, { bw: 34, bh: 12, label: 'A table' }, () => tell(done() ? 'There are three cups. One of them’s yours.' : 'There’s a table, with two cups on it. The tea’s still hot. There’s nobody here.')); all('pr_road_1', TABLE - 34, 508); all('pr_road_1', TABLE + 34, 508, { flip: true });
  const third = all('pr_road_1', TABLE + 74, 514, { flip: true, label: 'A chair' }, thingy('chair', '')); const seats = all('', TABLE - 34, 514, { label: 'The chairs' }, thingy('chair', 'Two chairs. They’ve been pulled out a bit, as if somebody’s just got up.'));
  const jar = all('pr_myst_13', TABLE, 497, { scale: 0.7, lift: 14, label: 'Flowers' }, thingy('flowers', ''));
  // The lamp. It’s daylight.
  const off = all('pr_myst_3', LAMP, 478, { bw: 10, bh: 8, label: 'A street lamp' }, thingy('lamp', 'It isn’t lit. It’s ten to four. Why would it be?')), lit = all('pr_myst_4', LAMP, 478, { bw: 10, bh: 8, label: 'A street lamp', light: { r: 96, c: '#ffd98a', dy: -48 } }, thingy('lamp', ''));
  all('pr_meadow_14', BENCH, 484, { bw: 44, bh: 10, label: 'A bench' }, async () => { if (shown && now() === 'prints') await noticed('prints'); else if (shown && now() === 'scarf') await noticed('scarf'); else await tell('There’s a little brass plate on it. “FOR ANYBODY WHO’S EARLY,” it says.'); });
  const feet = all('', BENCH - 36, 522, { label: 'Footprints' }, thingy('prints', ''));
  const scarf = all('icons_34', BENCH + 8, 487, { scale: 0.72, lift: 20, label: 'A scarf' }, thingy('scarf', ''));
  const post = all('pr_myst_1', BOX, 482, { bw: 18, bh: 10, label: 'A pillar box' }, thingy('letter', 'It’s a pillar box. The next collection’s at four.'));
  const crow = all('pr_echo_11', CROW, 470, { label: 'A scarecrow' }, thingy('crow', 'There’s a scarecrow up by the hedge. He’s got a very good view of the road.')), stood = crow.map((p) => p.x);
  thing = {
    door: { u: DOOR, y: 474, put: (on) => { show(shut, !on); show(open, on); }, psst: 'Was that open before?',
      theirs: ['It’s open. It was shut, and it was locked, and now it’s open.', 'There’s nothing through it but the other side of the grass. There’s a note pinned to the back. “Gone to look for you. Stay there. Q.”'], mine: ['It’s open. It was shut, and it was locked, and now it’s open.', 'There’s a note pinned to the back. “I’ve left this open for you,” it says. It’s your handwriting.'] },
    chair: { u: TABLE + 74, y: 514, put: (on) => show(third, on), psst: 'Weren’t there two chairs?',
      theirs: ['There were two chairs. Now there are three.', 'This one’s been wiped, and turned a bit, so that whoever’s in it can see up the road.'], mine: ['There were two chairs. Now there are three.', 'This one’s got a cushion on it. You’d know that cushion anywhere. It’s from your garage.'] },
    prints: { u: BENCH - 36, y: 522, put: (on) => { show(feet, on && !list.slice(0, n()).includes('prints')); trail.length = 0; if (on) for (const x of copies(BENCH - 70, G.map)) for (let i = 0; i < 9; i++) { const k = i / 8, a = Math.atan2(-50, 78); trail.push({ x: x + k * 78 - Math.sin(a) * (i % 2 ? 4 : -4), y: MIDDLE - 2 - k * 50 + Math.cos(a) * (i % 2 ? 3 : -3), t: 0, paw: false, a, on: 'mud' }); } }, psst: 'Somebody’s been over to that bench.',
      theirs: ['Somebody’s left the road just here, and walked over to the bench, and stopped.', 'You put your foot in one. It fits. They’re your boots. You don’t remember doing that.'], mine: ['Somebody’s left the road just here, and walked over to the bench, and stopped.', 'You put your foot in one. It fits. They’re your boots, and they’re deeper than yours. Whoever it was stood here for a long time.'] },
    lamp: { u: LAMP, y: 478, put: (on) => { show(off, !on); show(lit, on); }, psst: 'Who’s lit that? It’s broad daylight.',
      theirs: ['It’s lit. It’s ten to four in the afternoon.', 'There’s a spent match on the ground. Somebody didn’t want somebody else walking home in the dark.'], mine: ['It’s lit. It’s ten to four in the afternoon.', 'There’s a spent match on the ground, and one more in the box. The box has got your thumb print on it.'] },
    scarf: { u: BENCH + 8, y: 484, put: (on) => show(scarf, on), psst: 'That’s a nice scarf. Whose is it?',
      theirs: ['There’s a red scarf on the bench. It’s been folded up, and put down very carefully.', 'It smells of peppermints. There’s a bit of paper tucked in it. “So you’ll know it’s me. Q.”'], mine: ['There’s a red scarf on the bench. It’s been folded up, and put down very carefully.', 'It’s still warm.'] },
    letter: { u: BOX, y: 482, put: (on) => { for (const p of post) p.over = on ? [{ s: 'icons_38', dx: 1, dy: -26, k: 0.55 }] : undefined; }, psst: 'There’s something sticking out of that post box.',
      theirs: ['There’s a letter sticking out of it. It won’t go in any further. It’s full.', '“Dear Arthur,” it says. “I’ve been all the way round, and you’re not there. I expect you’re out looking for me. Would you PLEASE stand still. Q.”'], mine: ['There’s a letter sticking out of it. It won’t go in any further. It’s full.', 'It’s addressed to you. “Nearly there,” it says.'] },
    flowers: { u: TABLE, y: 510, put: (on) => show(jar, on), psst: 'Ooh. Were those there?', theirs: ['Somebody’s put flowers on the table. They’re out of the field.'], mine: ['Somebody’s put flowers on the table. They’re out of the field.', 'They’re the ones you’d have picked.'] },
    crow: { u: CROW, y: 480, put: (on) => { crow.forEach((p, i) => { p.x = stood[i]! + (on ? 40 : 0); p.y = on ? 500 : 470; p.flip = on; }); }, psst: 'I don’t like that scarecrow. Was he always that close?', theirs: ['He was up by the hedge. Now he’s down by the road.'], mine: ['He was up by the hedge. Now he’s down by the road.', 'Nobody’s been over here. The grass isn’t even bent.'] },
  };
  show(open, false); show(third, false); show(jar, false); show(lit, false); show(scarf, false); show(feet, false); void seats;
  list = hers ? ['door', 'chair', 'prints', 'lamp', 'scarf', 'letter'] : new Rng(hash32(G.seed, 0xe4d)).shuffle(['chair', 'prints', 'lamp', 'scarf', 'letter', 'flowers', 'crow'] as Id[]).slice(0, 4); if (!hers) list.unshift('door');
  list.slice(0, n()).forEach((id) => thing[id]!.put(true));
}
async function noticed(id: Id): Promise<void> {
  const c = thing[id]!; shown = false; misses = 0; said = false; mark = total; due = ROUND * 0.6; setFlag('n', n() + 1); /* They’re still there, and there’s nothing more to see in them. */ if (id === 'prints') c.put(true); G.sfx('perfect', undefined, undefined, 0.7); G.shake(1.5); for (const t of hers ? c.theirs : c.mine) await tell(t);
  G.worked(2); G.persist(); if (n() === 1) G.toast('Something’s been painted on the signpost', 48);
}

// ---- who’s ahead of you, and who’s behind ------------------------------------------------------------------------------------------------------
const arthur = (at: P2) => cast('er_arthur', 'Arthur', 'oldman', 'elder', ['warm', 'timid'], 1, at, -1, { story: 'er_arthur', still: true, title: 'Usually late', likes: ['tea', 'bread', 'watch'], pitch: 0.86 });
const queenie = (at: P2) => cast('er_queenie', 'Queenie', 'granny', 'elder', ['warm', 'proud'], 1, at, -1, { story: 'er_queenie', still: true, title: 'Usually early', likes: ['tea', 'cake', 'letter'], pitch: 1.12 });
const you = (at: P2) => cast('er_you', G.save.name, G.save.look, 'drifter', ['curious', 'warm'], 1, at, -1, { story: 'er_you', still: true, title: 'A bit ahead', pitch: 1 });
const at = (u: number, y: number): P2 => ({ x: near(u), y });
/** Off they go, up the road, and once you can’t see them they’re not there. */
function off(a: Actor): void { const d = a.x > G.player.x ? 1 : -1; a.tag = 'off'; going.push(a); him = null; void walkTo(a, a.x + d * 900, MIDDLE - 6, 74); }
async function meetHim(a: Actor): Promise<void> {
  const say = by(a); await say('There you— oh. You’re not her.'); await say('I’ve been following your feet. I thought they were hers. I did think, they’ve got big.');
  await hero('Who are you looking for?'); await say('Queenie. We have our tea here at four, every day. She gets here at ten to, and I get here at quarter past.');
  await say('Forty-one years, she’s sat on that chair by herself for twenty-five minutes. I thought, just this once, I’ll be here first. I’ll have it wiped.', 45);
  await say('So I got here at half past three. And it got to ten to, and she wasn’t here. She’s never not here.'); await say('So I’ve just popped round the corner to meet her.');
  await hero('When was that?'); await say('Ten to four.'); await tell('There’s a clock over the café door. You both look at it. It’s ten to four.'); await say('I put an extra chair out. I don’t know why I did that.');
  await say('Well, I can’t stand about here, or I’ll miss her. If you see her, tell her I won’t be a minute.');
  setFlag('arthur'); log('I met a man called Arthur on the road. He’s looking for Queenie, and he’s only popped round the corner.'); mark = total; due = ROUND * 0.6; G.persist(); G.ui.endTalk(); off(a);
}
async function meetHer(a: Actor): Promise<void> {
  const say = by(a);
  if (!flag('queenie')) {
    await say('You’ve not passed a man, have you? A cap, and a beard. He’ll look as if he’s forgotten something.'); await hero('Arthur?'); await say('That’s him. What’s he forgotten?'); await hero('Nothing. He’s looking for you.');
    await say('He can’t be. I’m looking for him.'); await say('He turns up at quarter past with his laces undone, saying sorry. Every day. I thought, just this once, I’ll go and fetch him, and then he won’t have to.', 45);
    await say('I’ve left the door open, in case. I’ve lit the lamp. I’ve WRITTEN to him. I don’t know what else you can do.'); await hero('He’s put a chair out for you.'); await say('Has he?'); await say('Did he wipe it?'); await hero('He wiped it.'); await say('Oh, the daft old thing.', 44);
    setFlag('queenie'); G.persist();
  } else await say('You’re still here. I keep telling everybody to stand still, and nobody does.');
  await tell('She looks up the road, and then down it. She’s got her bag over her arm, ready to go. So has he, somewhere. They’re both very good walkers.');
  const k = await pick([
    { t: '“One of you’s got to stop. Go and sit down.”', tag: 'heart' }, { t: '“You wait here. I’ll go and sit HIM down.”', tag: 'heart' }, { t: '“There’s a third chair. I’ll sit in it.”', tag: 'heart' }, { t: '“Let me think about it.”', tag: 'bye' },
  ], 'Somebody’s got to stand still');
  if (k === 3) { await say('Don’t be long. It’s ten to.'); return; }
  G.ui.endTalk(); await together(k + 1);
}
/** Four o’clock, at last. */
async function strikes(): Promise<void> { for (let i = 0; i < 4; i++) { G.sfx('toll', undefined, undefined, 0.8); await wait(0.75); } }
async function together(k: number): Promise<void> {
  await scene(async () => {
    await G.ui.fade(true); for (const q of going) q.gone = true; going = []; for (const q of G.actors) if (q.person && ['er_arthur', 'er_queenie'].includes(q.person.id)) q.gone = true; him = null;
    const X = near(TABLE), p = G.player, side = (dx: number, y = 524): P2 => ({ x: X + dx, y }), a = stand(arthur(side(k === 1 ? 330 : -36)), side(k === 1 ? 330 : -36, k === 1 ? MIDDLE : 524), side(300)), q = stand(queenie(side(38)), side(k === 1 ? 38 : k === 2 ? 330 : 400, k === 1 ? 524 : MIDDLE), side(300));
    const A = by(a), Q = by(q), come = async (w: Actor, dx: number): Promise<void> => { G.ui.endTalk(); await walkTo(w, X + dx, 526, 70); w.homeX = w.x; w.homeY = w.y; };
    if (k === 3) { const s = side(-330, MIDDLE); a.x = s.x; a.y = s.y; } const y = k === 3 ? side(78, 520) : side(-92, 548); p.x = y.x; p.y = y.y; p.vx = p.vy = 0; p.face(X + 300, MIDDLE); for (const [i, f] of G.actors.filter((o) => o.ally || o.pet).entries()) { f.x = y.x - 26 - i * 18; f.y = y.y + 26; }
    look({ x: X + 20, y: 516 }); G.cam.x = X + 20; G.cam.y = 516; await wait(0.2); await G.ui.fade(false); await wait(0.5);
    if (k === 1) {
      await Q('I’m always the one sitting down.', 45); await hero('Once more.'); await Q('Go on, then. Once more.'); await tell('She sits with her bag on her knee, and she looks up the road. She’s had a lot of practice.'); await tell('It takes twenty-five minutes. It’s ten to four the whole time.');
      a.face(X, MIDDLE); await come(a, -36); a.face(X + 40, 524); await A('You’re early.'); await Q('YOU’RE early.'); await A('I wiped it.', 45); await Q('I can see that, love.', 44);
      G.ui.endTalk(); await strikes(); await A('Is that four? Am I on TIME?'); await Q('You are.'); await A('I’ve never been on time. What do we do now?'); await Q('Sit down, Arthur.');
    } else if (k === 2) {
      await A('So I just sit here?'); await hero('You just sit there.'); await A('And then what?'); await hero('And then she comes.'); await A('How do you know?'); await hero('You don’t.');
      await tell('He sits on his hands. He looks up the road, and he looks down it. He stands up, and you look at him, and he sits down.'); await A('Is this what it’s like? Every day? Twenty-five minutes of THIS?', 45);
      q.face(X, MIDDLE); await come(q, 38); q.face(X - 36, 524); await Q('You’re sitting down.'); await A('I’ve been here for hours. It was horrible.'); await Q('I know.'); await A('Forty-one YEARS.', 45); await Q('It’s not so bad. You get the bit when you see them coming.', 44);
      G.ui.endTalk(); await strikes(); await A('I did like that bit.'); await Q('I know you did. I could see you. I was coming.');
    } else {
      await tell('You sit in the third chair. You don’t do anything. It’s harder than it looks.'); a.face(X, MIDDLE); await come(a, -36); a.face(X + 78, 520); await A('Is anybody sitting there?'); await hero('I’m waiting for somebody.'); await A('Oh, yes? Who?'); await hero('You.');
      await A('Well, I can stop for a minute. I can’t leave you sitting here by yourself.'); q.face(X, MIDDLE); await come(q, 34); q.face(X - 36, 524); await Q('Arthur! You’re sitting down!'); await A('I was only keeping somebody company.'); await Q('So was I. I saw there was somebody on their own.', 44);
      await A('So THAT’S who it’s for. I did wonder why I’d put it out.'); G.ui.endTalk(); await strikes(); await Q('Four o’clock. Budge up.');
    }
    await tell('Somebody inside the café puts a light on, and starts banging cups about. You can smell toast.'); await tell('The fog’s going back across the field. There’s a good deal more road than there was.');
    setFlag('met', k); log(['', 'I got Queenie to sit down once more. Arthur was on time. Neither of them knew what to do about it.', 'I got Arthur to sit down and wait. He says it’s horrible, and that you get the bit when you see them coming.', 'I sat in the third chair, and they both stopped to keep me company.'][k]! + ' It’s four o’clock on the road.');
    a.still = q.still = true; finish();
  });
}
function finish(): void { earn('the Endless Road'); G.sfx('level'); G.persist(); later2(); }
const later2 = (): void => G.toast(`The signpost says “${painted()}” now. It’s pointing along the road`, 62);

// ---- any other road. There’s nobody on it but you -------------------------------------------------------------------------------------------------
async function meetYou(a: Actor): Promise<void> {
  const say = by(a); await tell('There’s somebody sitting on the bench. They’ve got your coat on.'); await say('You took your time.'); await hero('You’re me.'); await say('I’m about one lap ahead of you. I’ve been leaving things out. I thought, if it was me, I’d notice.');
  await hero('How do we get off this road?'); await say('One of us sits here, so that the other one’s got somebody to walk away from. That’s all it ever was.');
  await pick([
    { t: '“You go. I’ll sit here for a bit.”', tag: 'heart', run: async () => { await say('That’s what I said, when it was me.', 44); G.ui.endTalk(); await G.ui.fade(true); a.gone = true; him = null; await wait(0.6); await G.ui.fade(false); await tell('You sit. You watch yourself walk off up the road, and the fog moves over to let you by.'); await tell('You’re the one on the bench. You’re fairly sure you’re the one on the bench. Then you stand up, and there’s nobody there, and it’s four o’clock.'); setFlag('met', 1); } },
    { t: '“There’s room on the road for two.”', tag: 'heart', run: async () => { await say('There’s only ever been one of us, though.'); await say('Go on, then. I’ll walk with you as far as the sign.', 44); G.ui.endTalk(); await G.ui.fade(true); a.gone = true; him = null; const x = near(SIGN + 90); for (const q of [G.player, ...G.actors.filter((o) => o.ally || o.pet)]) { q.x = x; q.y = MIDDLE; } G.snapCam(); await wait(0.6); await G.ui.fade(false); await tell('You don’t say much. You don’t need to. You both know how it goes.'); await tell('At the signpost you turn round to say goodbye. There’s one set of footprints. It’s four o’clock.'); setFlag('met', 2); } },
    { t: '“Not yet.”', tag: 'bye', run: () => say('I’ve got all day. It’s ten to four.') },
  ], 'You look a bit tired');
  if (flag('met')) { log(`Met myself on the road to ${G.profile(G.seed).name}. One of us sat down. I think it was the other one.`); finish(); }
}

STORY.er_arthur = {
  plain: true, safe: true, before: async (a) => { if (!onRoad() || flag('met') || flag('arthur')) return 'menu'; await meetHim(a); return 'end'; },
  greet: () => (onRoad() ? ['Four o’clock! Four o’clock, and I’m sitting down!', 'Have a bit of toast. There’s jam.'][S.day(G.save) % 2]! : ['I got here at five to. She was here already. She’d got up early to be earlier.', 'We walked round the block this morning. It stopped when we got to the end. It was lovely.', 'I’ve got new laces. They don’t come undone. I miss it a bit.'][S.day(G.save) % 3]!),
  topics: (a) => { const say = by(a); return [{ t: 'Who’s the third chair for?', tag: 'heart' as const, run: async () => { await say('Whoever’s on their own.'); await say('It’s nearly always somebody. You’d be surprised.', 44); } }]; },
};
STORY.er_queenie = {
  plain: true, safe: true, before: async (a) => { if (!onRoad() || flag('met')) return 'menu'; await meetHer(a); return 'end'; },
  greet: () => (onRoad() ? ['Sit down a minute. You’ve been on your feet since ten to.', 'He’s had three slices. He’s been walking a long time.'][S.day(G.save) % 2]! : ['He was early again. I was still doing my hair. I had to run.', 'We leave a light on for anybody who’s still going round.', 'He waits for me on Tuesdays. I come round the corner very slowly, so he gets the good bit.'][S.day(G.save) % 3]!),
  topics: (a) => { const say = by(a); return [{ t: 'How long were you walking?', tag: 'heart' as const, run: async () => { await say('No time at all. It was ten to four.'); await say('I’ve been through two pairs of shoes, though.', 45); } }]; },
};
STORY.er_you = { plain: true, safe: true, before: async (a) => { await meetYou(a); return 'end'; }, greet: () => 'You took your time.', topics: () => [] };

// ---- going round --------------------------------------------------------------------------------------------------------------------------------------
/** You walk off one end and you’re at the other, and the picture hasn’t moved. Everything that isn’t nailed down is wherever it’s nearest to you. */
function wrap(): void {
  const p = G.player; let by = 0; if (p.x < SPARE) by = ROUND; else if (p.x >= SPARE + ROUND) by = -ROUND;
  if (by) { p.x += by; last += by; G.cam.x += by; if (p.homeX) p.homeX += by; G.flowT = 0; }
  const to = (q: { x: number }): number => { const d = q.x - p.x; return d > ROUND / 2 ? -ROUND : d < -ROUND / 2 ? ROUND : 0; };
  for (const a of G.actors) { if (a === p) continue; const d = to(a); if (!d) continue; a.x += d; a.homeX += d; if (a.goal) a.goal.x += d; if (a.script) a.script.x += d; }
  if (!by) return; for (const l of [G.shots, G.zones, G.teles, G.waves, G.fx, G.pickups, G.texts, prints, trail]) for (const q of l as { x: number }[]) q.x += to(q);
  for (const q of [G.portal, G.door]) if (q) q.x += to(q); for (const w of G.ajar) { const d = to(w); if (!d) continue; w.x += d; for (const c of w.cells) { c.x += d; c.i += d / 16; } }
}
function out(): void {
  leaving = true; const s = G.seed; void scene(async () => {
    G.sfx('quiet', undefined, undefined, 1.2); await G.ui.fade(true); setFlag('out', S.day(G.save) + 1); await wait(0.4); enterWorld(s, undefined, true); await G.ui.fade(false);
    G.ui.banner(G.prof!.name, 'You’ve got here'); log(`The road came to an end. It was ${G.prof!.name}, all along.`); G.persist();
  }).finally(() => { leaving = false; });
}
function tick(dt: number): void {
  if (!onRoad()) return; rule.strange = true; const p = G.player; { const d = p.x - last; if (Math.abs(d) < 200) total += d; last = p.x; } wrap(); if (G.busy || G.dead || leaving) return;
  for (const a of going) if (Math.abs(a.x - G.cam.x) > G.view.w / 2 + 40) a.gone = true; going = going.filter((a) => !a.gone);
  if (flag('met')) { const u = along(p.x); if (u < 26 || u > ROUND - 26) out(); return; }
  const gone = Math.abs(total - mark), id = now();
  if (!flag('been') && Math.abs(total) > ROUND * 0.98) { setFlag('been'); G.toast('You’ve been past here already', 62); const a = G.actors.find((o) => o.ally && o.person && !o.hidden); if (a) a.say('Haven’t we been past that café?', 3.4, 48); else p.say('I’ve been past that café.', 3); }
  // Somebody’s wherever you’ve just looked away from.
  if (hers && n() === 3 && !flag('arthur')) { if (!him && gone > due && hidden(TABLE)) him = stand(arthur(at(TABLE - 36, 526)), at(TABLE - 36, 526)); return; }
  if (!id) { const u = hers ? BENCH - 30 : BENCH; if (!him && gone > due && hidden(u)) { him = stand(hers ? queenie(at(u, 502)) : you(at(u, 494)), at(u, 502)); if (!hers) him.still = true; } return; }
  const c = thing[id]!;
  if (!shown) { if (gone > due && hidden(c.u)) { c.put(true); shown = true; passed = false; said = false; mark = total; } return; }
  const d = Math.abs(near(c.u) - p.x); if (d < 130) passed = true;
  // Miss it, and it goes back to how it was. It’ll be different again the time after.
  if (passed && gone > ROUND * 0.95 && hidden(c.u)) { c.put(false); shown = false; misses++; mark = total; due = ROUND * 0.95; return; }
  if (d < 105 && misses > 0 && !said) { said = true; const a = G.actors.find((o) => o.ally && o.person && !o.hidden); if (a) a.say(c.psst, 3.2, 48); else if (misses > 1) twig = 5; }
  if (twig > 0) { twig -= dt; if ((glint -= dt) < 0) { glint = 0.28; const x = near(c.u); G.addFx({ x: x + (Math.random() - 0.5) * 30, y: c.y - 8 - Math.random() * 30, vx: 0, vy: -14, dur: 0.6, size: 2, color: '#fff3c0' }); } }
}
/** For the tests, and for nobody else. */
export const roadway = () => ({ now: now(), shown, total, misses, due, him, list, at: (id: Id) => ({ x: near(thing[id]!.u), y: thing[id]!.y }), near });

export const endless: RareDef = {
  id: 'endless', name: 'Endless Road', sub: 'You’ve been this way before',
  log: 'I walked off the end of the road, and I came in at the beginning.',
  page: 'You walk off one end and you come in at the other. It’s the same road, except for one thing. There’s always one thing.', after: 'It ends when somebody stops.',
  song: 'endless', sound: 'unfold', pitch: 1.35,
  hearsay: 'Chap came in this morning. {s}, he said. Then he went out for some air, and he came in this morning. He says one of my chairs has moved.',
  aside: { runa: 'I’ve cut a mark in that fence. I’ll know if we come back to it.', sable: 'I can’t find an edge. There’s always an edge. I don’t like it.', thessaly: 'It’s the same eight bars, over and over. No. One of them’s different.', juno: 'I’ve started a map. It’s got a café on it. I’ve got a feeling about that café.', '*': 'It’s very quiet, isn’t it? Is anybody in?' },
  over: () => flag('out') > 0,
  lay: () => {
    hers = theirs('endless'); him = null; going = []; total = mark = 0; shown = passed = said = false; misses = 0; twig = glint = 0; trail.length = 0; last = G.player.x; due = n() ? ROUND * 0.4 : ROUND * 0.98;
    if (G.map.loop) { furnish(); G.map.rebuildSolid(); if (flag('met') && hers) { const X = near(TABLE); stand(arthur({ x: X - 36, y: 526 }), { x: X - 36, y: 526 }, { x: X, y: 540 }); stand(queenie({ x: X + 38, y: 526 }), { x: X + 38, y: 526 }, { x: X, y: 540 }); } return; }
    if (!hers) return; const c = G.map.centre, o = foot(c.x - 84, c.y + 70); lay('pr_myst_25', { x: o.x, y: o.y }, { bw: 34, bh: 12, label: 'A table' }, 'Three cups. One of them’s got your name on a bit of tape.'); for (const [dx, f] of [[-34, false], [34, true]] as const) lay('pr_road_1', { x: o.x + dx, y: o.y - 2 }, { flip: f }); lay('pr_road_1', { x: o.x + 72, y: o.y + 4 }, { flip: true, label: 'A chair' }, 'It’s been wiped.');
    for (const [who, dx] of [[arthur, -36], [queenie, 38]] as const) { const q = foot(o.x + dx, o.y + 18); stand(who(q), q, { x: o.x, y: o.y + 40 }); }
  },
  tick,
  end: () => { him = null; going = []; trail.length = 0; },
};
void dist;

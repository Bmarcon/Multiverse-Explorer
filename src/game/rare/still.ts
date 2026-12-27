// Still. It’s four minutes to four, and nobody’s getting any further with it unless you are.
import { audio } from '../../engine/audio.ts';
import { TAU, clamp, dist } from '../../engine/math.ts';
import type { Prop } from '../../world/map.ts';
import type { Actor } from '../actor.ts';
import { blast, later, shoot } from '../combat.ts';
import { walkTo } from '../folk.ts';
import { makeFoe } from '../foes.ts';
import { G, type Tele } from '../game.ts';
import { doer, letRun, rate, stuck, world } from '../pace.ts';
import { songOf } from '../places.ts';
import * as S from '../state.ts';
import { STORY } from '../talk.ts';
import { by, cast, hero, log, look, pick, scene, tell, wait, type Say } from '../../story/lib.ts';
import { clear, lay, stand } from '../../story/mysteries/lib.ts';
import { earn, flag, locals, setFlag, theirs, type RareDef } from './lib.ts';
import { rule, type Hung } from './rules.ts';

const PARTS = [{ name: 'A clock hand', art: 'icons_234' }, { name: 'A brass cog', art: 'icons_152' }, { name: 'A clock key', art: 'icons_131' }] as const;
export const partsFound = (): number => PARTS.filter((_, i) => flag('part:' + i)).length;
/** The clock’s going again, so everything is. */
const ran = (): boolean => flag('ran') > 0;
/** How close you have to be before one of these remembers what it was in the middle of. */
const NEAR = 190;
type P2 = { x: number; y: number };
let clock: P2 = { x: 0, y: 0 }, guns: Actor[] = [], table: P2 | null = null, birds: Hung[] = [], hush = false;
let fall: { x: number; y: number; t: number; kid: Actor | null; out: boolean; mark: Tele } | null = null, leap: { all: Actor[]; lead: Actor; who: Actor; at: P2; on: boolean } | null = null, key: Prop | null = null;
/** How long the piano takes, once anything’s allowed to take any time at all. */
export const DROP = 4.4;
export const moments = () => ({ table, guns, fall, leap, key, clock });

function got(i: number): void {
  if (flag('part:' + i)) return; setFlag('part:' + i); const n = partsFound();
  G.sfx('catch'); G.toast(`Bits of a clock · ${n}/3`, 152); G.persist();
  if (n === 3) log(`That’s a hand, a cog and a key. They’re all off the same clock, and it’s the one in the middle of ${G.prof!.name}.`);
}
const thing = (i: number, at: P2): Prop => lay(PARTS[i]!.art, at, { label: PARTS[i]!.name, light: { r: 34, c: '#ffe2a0', dy: -8 } }, () => { const q = G.map.byTag.get(mine[i]!); if (q) { q.gone = true; } got(i); });
const mine: string[] = [];
function leave(i: number, at: P2): Prop { const q = thing(i, at); mine[i] = q.tag!; return q; }
/** Nothing else hunts where one of these is going on. */
const quietly = (at: P2, r = 260): void => { G.map.groups = G.map.groups.filter((g) => dist(g.x, g.y, at.x, at.y) > g.r + r); };

// ---- four people and a table --------------------------------------------------------------------------------------------------------
function cards(at: P2): void {
  lay('pr_myst_25', at, { label: 'A card table', bw: 34, bh: 10 }, async () => {
    if (flag('part:0')) { await tell('Four hands of cards. There’s five aces.'); return; }
    await tell('Four hands of cards, face up. There’s five aces. In the middle, where the money ought to be, somebody’s bet the minute hand off a clock.'); got(0);
  });
  if (flag('part:0')) return; table = at; quietly(at);
  for (let i = 0; i < 4; i++) {
    const an = TAU * (i / 4 + 0.125), q = G.map.nearestFree(at.x + Math.cos(an) * 128, at.y + Math.sin(an) * 92, 9), f = makeFoe('gunner', q.x, q.y, { tag: 'moment', danger: Math.min(4, G.danger) });
    f.face(at.x, at.y); f.start('strike', 0.4); f.cd = 0.5 + i * 0.45; stuck.add(f); guns.push(f);
    // Everybody’s fired, and nobody’s been hit. Not yet.
    const to = Math.atan2(at.y - q.y, at.x - q.x), far = dist(q.x, q.y, at.x, at.y) * 2; doer.a = f;
    for (const k of [0.17, 0.38, 0.62]) shoot({ x: q.x + Math.cos(to + (i - 1.5) * 0.07) * far * k, y: q.y + Math.sin(to + (i - 1.5) * 0.07) * far * k, ang: to + (i - 1.5) * 0.07, speed: 52, life: 9, dmg: 7 + Math.min(4, G.danger) * 1.6, team: 'foe', sprite: 9, from: f });
    doer.a = undefined;
  }
}
// ---- somebody small, and something that isn’t ----------------------------------------------------------------------------------------
const PIANO = 'pr_extra_13';
function piano(at: P2): void {
  if (flag('part:1')) { wreck(at); return; }
  quietly(at); lay('pr_myst_16', at, { floor: true, scale: 1.1 });
  const kid = stand(cast('st_ida', 'Ida', 'wrenkid', 'child', ['curious', 'joker'], 1, at, -1, { story: 'st_ida', still: true, pitch: 1.5 }), { x: at.x, y: at.y + 2 }, { x: at.x, y: at.y + 60 }); kid.scale = 0.86; stuck.add(kid);
  const mark: Tele = { shape: 'circle', x: at.x, y: at.y, r: 38, ang: 0, w: 0, t: 0, dur: DROP, foe: true }; G.teles.push(mark); fall = { ...at, t: 0, kid, out: false, mark };
}
function wreck(at: P2): void {
  lay(PIANO, at, { rot: 0.13, label: 'Most of a piano', bw: 50, bh: 14 }, async () => { if (!flag('part:1')) { await tell('The strings are still going. In with them, there’s a brass cog that never came out of a piano.'); got(1); } else await tell('You press a key. It’s a B flat, and then it’s a B flatter.'); });
}
function clearOf(f: NonNullable<typeof fall>, saved: boolean): void {
  const k = f.kid; if (!k || f.out) return; f.out = true; stuck.delete(k); const p = G.player, a = Math.atan2(k.y - p.y, k.x - p.x) || 0, q = [a, a + 0.9, a - 0.9, a + Math.PI].map((n) => ({ x: f.x + Math.cos(n) * 74, y: f.y + Math.sin(n) * 58 })).find((n) => !G.map.blocked(n.x, n.y, 8)) ?? G.map.nearestFree(f.x + 74, f.y, 8);
  if (saved) { setFlag('cone'); G.sfx('dodge', k.x, k.y); k.homeX = q.x; k.homeY = q.y; void walkTo(k, q.x, q.y, 210).then(() => { k.face(f.x, f.y); }); }
}
function tickFall(dt: number): void {
  const f = fall; if (!f) return; const p = G.player, d = dist(p.x, p.y, f.x, f.y);
  // It waits till you’re near enough to do something about it, and it’ll wait again if you go away.
  if (d < (f.t ? 320 : 250)) f.t += dt * world();
  const u = clamp(f.t / DROP, 0, 1), h = 104 * (1 - u * u); f.mark.t = Math.min(f.t, DROP - 0.01); rule.hang.push({ s: PIANO, x: f.x, y: f.y, h: h + 6, rot: 0.05 + Math.sin(f.t * 1.4) * 0.05 });
  if (f.kid && !f.out && dist(p.x, p.y, f.kid.x, f.kid.y) < 22) clearOf(f, true);
  if (f.t < DROP) return;
  const kid = f.kid, saved = f.out; if (!saved && kid) { clearOf(f, false); const q = G.map.nearestFree(f.x + 62, f.y + 10, 8); kid.x = kid.homeX = q.x; kid.y = kid.homeY = q.y; kid.face(f.x, f.y); }
  fall = null; G.teles = G.teles.filter((t) => t !== f.mark); G.sfx('boom', f.x, f.y); G.sfx('break', f.x, f.y, 0.7); G.shake(9); blast(f.x, f.y, 40, 16 + G.danger * 2, { team: 'foe', push: 240, force: true }); G.sparks(f.x, f.y - 16, 22, '#c98a5a', 170); wreck(f);
  later(0.9, () => { if (kid && !G.busy) kid.say(saved ? 'I’ve still got my ice cream!' : 'My ice cream was under there.', 3.6, saved ? 44 : 45); });
}
// ---- three of them, all in the air at once ---------------------------------------------------------------------------------------------
function pounce(at: P2): void {
  if (flag('part:2')) return; quietly(at);
  const who = stand(cast('st_gus', 'Gus', 'oldman', 'farmer', ['timid', 'warm'], 2, at, -1, { story: 'st_gus', still: true, pitch: 0.9 }), at, { x: at.x, y: at.y + 40 }); stuck.add(who); who.hurtT = 0;
  const all = [0, 1, 2].map((i) => { const an = TAU * (i / 3) + 0.5, q = G.map.nearestFree(at.x + Math.cos(an) * 66, at.y + Math.sin(an) * 50, 9), f = makeFoe('wolf', q.x, q.y, { tag: 'moment', elite: i === 0, danger: Math.min(5, G.danger) }); f.hover = 20 + i * 5; f.face(at.x, at.y); f.start('strike', 0.5); f.cd = 0.8 + i * 0.5; stuck.add(f); return f; });
  leap = { all, lead: all[0]!, who, at, on: false };
}
function tickLeap(dt: number): void {
  const l = leap; if (!l) return; const p = G.player;
  if (!l.on && (dist(p.x, p.y, l.at.x, l.at.y) < NEAR || l.all.some((f) => f.hp < f.maxHp))) {
    l.on = true; for (const f of l.all) { stuck.delete(f); f.aggro = true; } stuck.delete(l.who);
    const q = G.map.nearestFree(l.at.x + (l.at.x > p.x ? 120 : -120), l.at.y - 30, 8); l.who.homeX = q.x; l.who.homeY = q.y; void walkTo(l.who, q.x, q.y, 120).then(() => { l.who.face(p.x, p.y); if (!G.busy) l.who.say('They were all coming down! Were they all coming down?', 3.6, 47); });
  }
  if (l.on) for (const f of l.all) f.hover = Math.max(0, f.hover - dt * world() * 46);
  // The biggest of them had something round its neck that it hadn’t put there.
  if (l.lead.dead || l.lead.gone) { if (!key) key = leave(2, G.map.nearestFree(l.lead.x, l.lead.y + 6, 8)); } else rule.hang.push({ s: PARTS[2].art, x: l.lead.x + (l.lead.fx < 0 ? -10 : 10), y: l.lead.y + 1, h: 10 + l.lead.hover, k: 0.6 });
}

// ---- Winnie, and Nettie ------------------------------------------------------------------------------------------------------------------
const winnie = (at: P2) => cast('st_winnie', 'Winnie', 'granny', 'keeper', ['loyal', 'warm'], 2, at, -1, { story: 'st_winnie', still: true, title: 'Clock keeper', likes: ['tea', 'watch', 'scarf'], pitch: 0.95 });
const nettie = (at: P2) => cast('st_nettie', 'Nettie', 'mechanic', 'tinker', ['curious', 'warm'], 3, at, -1, { story: 'st_nettie', still: true, pitch: 1.12 });
const find = (id: string): Actor | undefined => G.actors.find((a) => a.person?.id === id && !a.gone);
async function first(a: Actor): Promise<void> {
  const say = by(a);
  await scene(async () => {
    look(a);
    await say('Mind where you’re walking. No, sorry. Mind walking.');
    await hero('Was it like this when you got here?');
    await say('It used to go when I did. So I sat down.');
    await say('Now it’s you. I felt it change over. It was like somebody else picking up the end of a table.');
    const n = find('st_nettie'); if (n) look(n);
    await say('That’s my Nettie. She’s off at four. There’s a place wants her, over the mountains, mending engines.', 44);
    look(a);
    await say('She’s all packed. She’s been on her way out of that gate since the spring.');
    await pick([
      { t: '“What did you do?”', tag: 'ask', run: async () => { await say('I only wanted five minutes. I opened up the clock, and I took some bits out, and I threw them.'); await say('She could mend it with a spoon, that’s the trouble. So I threw them a long way.'); } },
      { t: '“Has she said goodbye?”', tag: 'heart', run: async () => { await say('She’s started. She’s got as far as “Mum, I”.', 45); await say('I took the bits out of the clock and I threw them. I’m not proud of it. It was a good throw, though.'); } },
    ]);
    await say('Only they didn’t land anywhere nice. There’s a piano coming down, that way. There’s some lads who’ve fallen out over cards.');
    await say('I went for them, the first day. Every step I took, that piano took one as well. So I came back, and I’ve sat very still.');
    setFlag('winnie');
  });
  log(`Winnie keeps the clock in ${G.prof!.name}. She’s sat so still that her daughter hasn’t left yet. There’s three bits of it lying about.`);
}
/** It goes back in. It takes her no time at all, which is how long she’s been dreading it. */
async function goOn(say: Say | null): Promise<void> {
  const n = find('st_nettie'), a = find('st_winnie');
  await tell(say ? 'You hold the lid. She puts the cog in, and then the hand, and then the key, and she winds it quickly, like getting a plaster off.' : 'The cog goes in, and then the hand, and then the key. You wind it until it won’t.');
  setFlag('ran', S.day(G.save) + 1); G.sfx('tick', clock.x, clock.y); await wait(0.7); G.sfx('tick', clock.x, clock.y, 0.8); await wait(0.5); stuck.clear(); songOf();
  if (say && n && a) {
    look(n); n.face(a.x, a.y); const net = by(n);
    await net('—forgot my scarf.', 48);
    await say('What?');
    await net('My scarf. Have you seen it? I’ve only just had it.');
    await say('I’m sat on it.');
    await net('You’ve only just sat down.');
    await say('Yes. That’s right. I’ve only just sat down.', 45);
    await tell('She gives her the scarf. It’s the warmest scarf there’s ever been.');
    await net('Are you all right, Mum? You’re holding my sleeve.'); await say('I’m letting go of it. Watch.', 44);
    await tell('It’s four minutes. They use every one of them. You look at the clock, so as not to look at anything else.');
    G.sfx('hollow', clock.x, clock.y, 1.5); await tell('Four o’clock’s very loud, from close to.');
    const s = G.map.spawn, ang = Math.atan2(s.y - n.y, s.x - n.x), q = G.map.nearestFree(n.x + Math.cos(ang) * 260, n.y + Math.sin(ang) * 200, 9); void walkTo(n, q.x, q.y, 66).then(() => { n.gone = true; }); await wait(1.6); look(a);
    await say('There she goes. Look at her go.', 45); await say('Do you know, it does it by itself, if you let it.');
    log(`Put the clock in ${G.prof!.name} right. It turned out she’d only forgotten her scarf.`);
  } else { await tell('All the way down the street, people finish what they were saying.'); log(`Put the clock in ${G.prof!.name} right. Everybody finished what they were saying.`); }
  earn('Still'); G.sfx('level'); G.persist();
}
/** Nobody has to go anywhere. You walk round and round, and they have as long as you can keep it up. */
async function goRound(say: Say): Promise<void> {
  const again = flag('tea') > 0;
  await hero(again ? 'Put the kettle on. I’ll do some laps.' : 'It goes when I do. So I could go for a walk.'); await say(again ? 'You’re a good soul. You’ve got good knees.' : 'Round the square? …You’d have to go slowly.', again ? 44 : undefined);
  const n = find('st_nettie'); if (n) stuck.delete(n); G.ui.endTalk(); await G.ui.fade(true); await wait(0.6);
  if (!again) {
    await tell('You walk round the square. You take it slowly. Each time you come past, they’ve got a bit further down the pot.');
    await tell('Round nineteen, they’re laughing at something. Round thirty, nobody’s saying anything. Round forty-one, Winnie looks up, and nods.');
  } else await tell('Twenty-six times round, this time. You’re starting to know the cobbles.');
  if (n) { const at = G.map.nearestFree(clock.x + 92, clock.y + 22, 8); n.x = n.homeX = at.x; n.y = n.homeY = at.y; n.act = 'idle'; stuck.add(n); }
  await G.ui.fade(false);
  await say(again ? 'She told me about the girl with the magnets again. I didn’t say I’d heard it.' : 'She’s frightened of the food. She’s got a list. And there’s a girl she’s written to who knows about magnets.', 44);
  if (!again) { await say('I didn’t know any of that. I’d have been stood at that gate waving, and not known any of that.'); await say('Leave it stopped, for now. I’ll keep the bits in my apron. I know what they’re for.'); log(`Walked round the square in ${G.prof!.name} forty-one times, so that two people could have a pot of tea.`); }
  setFlag('tea', S.day(G.save) + 1); earn('Still'); G.persist();
}
async function talk(a: Actor): Promise<'end' | void> {
  const say = by(a), n = partsFound(); if (ran()) return undefined;
  if (n < 3) { await say(n === 0 ? 'No rush. I mean that. Please don’t rush.' : n === 1 ? 'One! You’ve got one! Don’t run, though.' : 'Two. I can hear it thinking about it.'); return 'end'; }
  if (!flag('tea')) { await say('That’s all of it. You’ve got all of it. You’ve got a splinter as well, look.'); await say('It goes in there. I ought to… it only takes a minute. That’s what’s wrong with it.', 45); } else await say('She’s been ever so good about it. She thinks it’s still Thursday. Well. It is still Thursday.', 44);
  await scene(() => pick([
    { t: 'Put the clock right', tag: 'talk', run: () => goOn(say) },
    { t: flag('tea') ? 'Walk round a bit more' : 'Leave it, and walk round the square', tag: 'heart', run: () => goRound(say) },
    { t: 'Not just yet', tag: 'bye', run: () => say('No. No, not just yet.') },
  ], 'Four minutes to four'));
  return 'end';
}
const post = (): boolean => ran() && S.day(G.save) >= flag('ran') + 1;
STORY.st_winnie = {
  plain: true, safe: true,
  before: async (a) => { if (!flag('winnie') && !ran()) { await first(a); return partsFound() === 3 ? talk(a) : 'end'; } return talk(a); },
  greet: () => post() ? ['I’ve had a postcard! It’s got a mountain on it. She’s put an arrow. “Me”, it says.', 'Ten past. Don’t you love ten past?', 'She’s made friends with the magnets girl. She’s fixed their kettle. It didn’t want fixing.', 'It’s been a quarter to all sorts of things today.'][S.day(G.save) % 4]! : 'It’s five past. I’ve never seen five past look so big.',
  topics: (a) => { const say = by(a); return ran() ? [{ t: 'Are you all right?', tag: 'heart' as const, run: async () => { await say('I keep putting out two cups.'); await say('It’s all right. Somebody generally turns up.', 44); } }] : []; },
};
STORY.st_nettie = { plain: true, safe: true, before: async () => { await tell(flag('tea') ? 'She’s got a biscuit halfway to her mouth, and she’s smiling at the other half.' : 'She’s got one hand on the gate. She’s got as far as “Mum, I”.'); return 'end'; } };
STORY.st_ida = { plain: true, safe: true, before: async (a) => { const f = fall; if (f && !f.out) { G.ui.endTalk(); clearOf(f, true); return 'end'; } await by(a)(flag('cone') ? 'It’s raspberry. You can’t have any. You can have a bit.' : 'It was raspberry.', flag('cone') ? 44 : 45); return 'end'; } };
STORY.st_gus = { plain: true, safe: true, before: async (a) => { const say = by(a); if (stuck.has(a)) { await tell('He’s got both arms over his head, and his eyes shut. There’s a sandwich in one hand.'); return 'end'; } await say('I only came out for a sandwich. I thought, it’s four minutes to, I’ll just have a sandwich.'); return 'end'; } };

/** They stay up there. They’ve no reason not to. */
function flock(): void {
  const r = (k: number) => ((G.seed * (k + 3) * 7919) % 1000) / 1000, m = G.map; birds = [];
  for (let i = 0; i < 9; i++) { const c = i < 4 ? m.spawn : m.centre; birds.push({ s: '', wing: i, x: c.x + (r(i) - 0.5) * 420, y: c.y + (r(i + 20) - 0.4) * 300, h: 62 + r(i + 40) * 34, flip: r(i + 60) < 0.5 }); }
}
export const still: RareDef = {
  id: 'still', name: 'Still', sub: 'Four minutes to four',
  log: 'There’s a bird up there, and it isn’t going anywhere.',
  page: 'Everybody’s in the middle of something, and nobody’s getting any further with it. It’s four minutes to four.', after: 'It went when you did. You found somewhere for it to go.',
  song: 'still', sound: 'tick', pitch: 0.5,
  hearsay: 'A fellow came in with half a haircut. Says the barber stopped, and the street stopped, and the clock stopped, until he got up to see what the matter was. {s}. He’s asked me if I’ll do the other side.',
  aside: { runa: 'Nothing’s breathing. Stand still and listen. No, don’t. That’s worse.', sable: 'I could empty every pocket in this street. It wouldn’t be any fun at all.', thessaly: 'There’s a moth up there by that lamp. It’s nearly there. Oh, it’s ever so nearly there.', juno: 'My watch has stopped. No, it’s going. No.', '*': 'Is it just me, or… no, keep walking a second. Huh.' },
  over: ran,
  lay: () => {
    guns = []; table = null; fall = null; leap = null; key = null; birds = []; mine.length = 0; stuck.clear(); hush = false;
    const m = G.map, own = theirs('still'), c = m.centre, base = Math.atan2(m.spawn.y - c.y, m.spawn.x - c.x);
    clock = clear(c.x, c.y - 30, 62); lay('lm_clock', clock, { label: ran() ? 'Town clock' : 'A clock, open', bw: 40, bh: 14, ...(ran() ? { light: { r: 90, c: '#ffe0a0', dy: -80 } } : {}) }, async () => {
      if (ran()) { await tell('It’s going. It’s a little bit fast, if anything.'); return; }
      const n = partsFound(), one = n < 3 ? `There’s ${['a hand, a cog and a key', 'two bits', 'one bit'][n]!} missing.` : '';
      if (own) { await tell(n < 3 ? `Four minutes to four. The front’s open. ${one}` : 'Four minutes to four. It only wants putting back.'); if (n === 3) await hero('That’s not mine to do.'); return; }
      if (n < 3) { await tell(`Four minutes to four. The front’s open. ${one} There’s a note in there. “I threw them as far as I could. I’m sorry about where they landed.”`); return; }
      await scene(() => pick([{ t: 'Put the clock right', tag: 'talk', run: () => goOn(null) }, { t: 'Not just yet', tag: 'bye' }], 'Four minutes to four'));
    });
    if (own) {
      const w = G.map.nearestFree(clock.x + 58, clock.y + 20, 8); lay('pr_myst_9', { x: w.x, y: w.y - 4 }, { bw: 0, bh: 0 }); const a = stand(winnie(w), w); a.face(w.x + 40, w.y + 8);
      if (!ran()) { const q = m.nearestFree(clock.x + (flag('tea') ? 92 : 128), clock.y + (flag('tea') ? 22 : 30), 8), n = stand(nettie(q), q); n.face(w.x, w.y); stuck.add(n); if (!flag('tea')) lay('icons_169', m.nearestFree(q.x + 20, q.y + 8, 6), { label: 'A bag, packed' }, 'Two jumpers, a set of spanners, and a list that starts “Things I will probably be able to eat”.'); }
    }
    if (ran()) return;
    flock(); letRun(1.7);
    cards(clear(c.x + Math.cos(base + 1.35) * 400, c.y + Math.sin(base + 1.35) * 330, 70)); piano(clear(c.x + Math.cos(base + 2.9) * 380, c.y + Math.sin(base + 2.9) * 310, 60)); pounce(clear(c.x + Math.cos(base - 1.4) * 400, c.y + Math.sin(base - 1.4) * 330, 64));
    // Everybody’s in the middle of something.
    locals().forEach((a, i) => { a.moveT = i * 0.37; });
  },
  tick: (dt) => {
    // Once they’re let go of, they’ve somewhere to be.
    if (birds.length && ran()) { for (const b of birds) { b.x += (b.flip ? -1 : 1) * dt * 90; b.h += dt * 22; } birds = birds.filter((b) => b.h < 260); }
    const gone = ran(); for (const b of birds) b.wing = b.x + (gone ? G.time : moved) * 10; rule.hang = [...birds];
    if (ran()) { if (hush) { hush = false; audio.duck(0); } return; }
    // A bit of flap gets you a bit further, and no more.
    rule.strange = true; rule.still = true; const w = dt * world(); moved += w; for (const b of birds) { b.x += (b.flip ? -1 : 1) * w * 46; if (Math.abs(b.x - G.player.x) > 520) b.x = G.player.x - Math.sign(b.x - G.player.x) * 510; }
    // The song’s still there. It’s holding its breath.
    const q = rate() < 0.15; if (q !== hush && !G.busy) { hush = q; audio.duck(q ? 0.5 : 0); }
    if (G.busy || G.dead) return;
    if (table && guns.length) { const p = G.player; if (dist(p.x, p.y, table.x, table.y) < NEAR || guns.some((f) => f.hp < f.maxHp)) { for (const f of guns) { stuck.delete(f); f.aggro = true; } guns = []; } }
    tickFall(dt); tickLeap(dt);
  },
  end: () => { guns = []; table = null; fall = null; leap = null; key = null; birds = []; stuck.clear(); if (hush) { hush = false; audio.duck(0); } },
};
let moved = 0;

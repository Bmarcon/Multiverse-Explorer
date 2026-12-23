// It's your garage. It's the same garage. It's a very long time from now, and the bulb over the door has gone.
import { put } from '../../game/echoes.ts';
import { G } from '../../game/game.ts';
import { album, called, mementoes, souvenirs } from '../../game/home.ts';
import * as S from '../../game/state.ts';
import type { Memento } from '../../content/home.ts';
import type { Building, GameMap, Prop } from '../../world/map.ts';
import { as, hero, log, look, pick, scene, tell, wait } from '../lib.ts';
import { foot, lay } from '../mysteries/lib.ts';
import { deco, finished, flag, flat, house, mow, setFlag, still, type P2, type Place } from './lib.ts';

/** What four hundred years does to each of them. */
const OLD: Record<string, string> = {
  pip: 'It’s behind glass now. The crayon’s gone brown. You can still tell which one’s the dog.', rime: 'It’s stopped dripping. There’s a ring under it, worn right into the wood.', tam: 'Somebody’s kept it polished. It still works. You wish you hadn’t tried it in here.',
  clinic: 'It’s rusted to the hook. There’s a label. “The door’s gone. We kept the key, in case it comes back.”', vance: 'You can’t read a word of it. Somebody’s copied it out underneath, very carefully, blots and all.', quin: 'The thread’s gone out of the holes. The name hasn’t.',
  choir: 'You put your ear to it, out of habit. It’s only the once, and it’s very faint. It’s still in tune.', blood: 'The slide’s cracked across. Both names are on the same half.', halden: 'It’s got a new dent. Somebody’s dog’s been at it. Somebody’s had a dog.',
  slipper: 'It’s mostly toothmarks now. It’s been mended, and chewed again, and mended. There are at least three kinds of teeth.', juno: 'The pencil’s down to nothing. The card’s full, both sides, in a lot of different hands. They’ve all been checked.', button: 'Four holes. It’s the only thing in here with no dust on it.',
  tin: 'The lid’s gone soft with being opened. There are new ones at the back. They go up a long way past where you stopped.', corin: 'There’s another chip in it. There’s a tea ring underneath, and it isn’t old.', village: 'It’s faded right out. There’s a gate, if you know that there was a gate.', light: 'It’s been drawn over. Every few years, by the look of it, by somebody about the same age. The lamp’s on in all of them.',
  other: 'It’s gone hard as wood. There’s a second one next to it, nearly new. It’s wet.', post: 'The ribbon’s fallen to bits. They’ve been tied up again with string. There’s a note. “Mostly haddock. Lovely, though.”', nail: 'It’s still in the wall. Somebody’s started a new row of marks under yours. They’ve got as far as nine.',
};
const WORN = ['It’s gone the colour of tea. The label’s been written out again, four times, one over the other.', 'There’s a clean ring round it in the dust. Somebody picks it up.', 'It’s cracked, and it’s been glued, and the glue’s gone yellow too.', 'You nearly don’t know it. It’s lighter than you remember. Things dry out.', 'There’s a card by it. “Not sure what this was. Theirs. Don’t move.”'];
const BENCH: P2[] = [{ x: 112, y: 148 }, { x: 140, y: 140 }, { x: 170, y: 140 }, { x: 198, y: 142 }, { x: 96, y: 170 }, { x: 212, y: 172 }];
/** The six you'd look for first. */
const yours = (s = G.save): (Memento & { t: string })[] => [...mementoes(s), ...souvenirs(s)].slice(0, BENCH.length).map((q, i) => ({ ...q, t: OLD[q.id] ?? WORN[i % WORN.length]! }));

/** Somebody who's alive now, and would have rung. */
const ringer = (s = G.save) => album(s).find((q) => !q.dead && q.seed !== 412412 && (s.worlds[q.seed]?.people[q.key.slice(q.key.indexOf(':') + 1)]?.rel ?? 0) >= 40);
async function machine(): Promise<void> {
  if (flag('played')) { await tell('“You have no new messages.” It sounds pleased for you.'); return; }
  await tell('It’s your answering machine. The light’s still going. The button’s worn down to a dip.'); await tell('“You have four hundred and twelve messages.”'); G.sfx('dial'); await tell('“Message four hundred and twelve.”');
  const p = ringer(), v = p ? as(p.name, p.portrait, 0.94) : as('You', G.save.look, 0.9);
  if (p) { await v('It’s only me. I know nobody’s there.'); await v('I ring on the day. I always do. It goes click, and then it’s your voice, and you say you’re not in.'); await v(p.seed >= 0 ? `They’re all right in ${called(p.seed)}. The lights are on. I just thought somebody should tell you.` : 'We’re all right here. The lights are on. I just thought somebody should tell you.'); await v('Right. Same time next year.'); }
  else { await v('Is this on? Testing. Testing.'); await v('I don’t know who’s going to get this. If it’s me: hello. You need to get out more.'); await v('And go and knock on somebody’s door. I never did, and I’ve got a very tidy garage.'); }
  await tell('Click. “End of messages.”'); setFlag('played'); G.sfx('perfect', undefined, undefined, 0.6);
}
async function book(): Promise<void> {
  const s = G.save, l = s.lit.slice(-3).map(called); await tell('It’s a visitors’ book. It goes back a long way. It’s one line a year, and it’s never the same handwriting.');
  await tell(l.length ? `“Swept. ${l[0]}.” ${l.length > 1 ? `“Swept, and did the windows. ${l[1]}.” ` : ''}${l.length > 2 ? `“Swept. The dog came. ${l[2]}.” ` : ''}It goes on like that for pages.` : '“Swept.” “Swept.” “Swept. Rained.” None of them have put where they came from. They’ve all left a gap for it.');
  if (flag('signed')) { await tell(['You’re the last line but one. Underneath, in felt tip: “Swept. WHO’S THIS??”', 'You’re still the last line but one. Somebody’s stuck a gold star next to you.', 'Somebody’s ruled a new page. They’ve put “Visitors”, and they’ve left the top line for you.'][S.day(s) % 3]!); return; }
  if (!flag('bulb')) { await tell('There’s a pencil. There’s an empty line. It’s too dark to write.'); return; }
  await pick([
    { t: 'Write: “Changed the bulb.”', tag: 'talk', run: () => sign(1, 'You write it on the line, in your best handwriting. It looks just like all the others. That’s the nicest thing about it.') },
    { t: 'Write: “Thank you for having me.”', tag: 'heart', run: () => sign(2, 'You write it on the line. It’s your own garage. It still seems like the right thing to put.') },
    { t: 'Write your name', tag: 'ask', run: () => sign(3, 'You write your name. You turn back to the first page, to see. It’s there as well. It’s the same pen.') },
    { t: 'Not yet', tag: 'bye' },
  ]);
}
async function sign(n: number, t: string): Promise<void> { setFlag('signed', n); await tell(t); if (flag('played')) await hero('They kept coming. All of them. I thought this was going to be the sad one.'); log('My garage, a very long time from now. Somebody’s been in to sweep, every single year. I changed the bulb.'); G.award('rift', 4); finished(); }
async function crates(): Promise<void> { if (flag('gotbulb')) { await tell('Flex, fuses, and a tin that says TIN.'); return; } await tell('There’s a box in here that says SPARE BULBS, in your handwriting. There’s one left. It’s wrapped in newspaper. The news is all things you haven’t heard yet, so you fold it up without looking.'); setFlag('gotbulb'); G.sfx('pickup'); G.toast('A spare bulb', 60); }

let lamp: Prop | null = null, stars: { q: Prop; t: number }[] = [], clock = -1;
const HUE = ['#ffd98a', '#ffc98a', '#ffe9b8', '#ffb45e', '#cfe4ff'];
/** One for everywhere you've ever left a light on. If you haven't, there's one anyway. */
const count = (): number => Math.min(24, Math.max(1, G.save.lit.length));
function scatter(on: boolean): void {
  const b = G.map.buildings[0]!, n = count(); stars = [];
  for (let i = 0; i < n; i++) { const f = n === 1 ? 0.22 : i / (n - 1), a = Math.PI * (1.12 + f * 0.76) + (i % 2 ? 0.05 : -0.05), r = 250 + (i % 4) * 44, q = put('pr_myst_3', { x: b.doorX + Math.cos(a) * r * 1.05, y: b.doorY - 26 + Math.sin(a) * r * 0.62 }, { kind: 'deco', scale: 0.8 }); if (on) shine(q, i); else stars.push({ q, t: 0.9 + i * Math.max(0.16, 0.7 - n * 0.03) }); }
}
function shine(q: Prop, i: number): void { q.light = { r: 58, c: HUE[i % HUE.length]!, dy: -34, flicker: i % 3 === 0 }; q.sprite = 'pr_myst_4'; }
async function porch(): Promise<void> {
  if (flag('bulb')) { await tell(G.save.lit.length ? 'It’s on. You stand under it for a bit. One of the ones on the hill goes off, and on again, twice. That’s somebody saying goodnight.' : 'It’s on. So’s the one on the hill.'); return; }
  if (!flag('gotbulb')) { await tell('The bulb over the door’s gone. There’s a moth sitting on it, waiting.'); return; }
  setFlag('bulb'); G.sfx('ui');
  await scene(async () => {
    await tell('You stand on a crate, the way you always do. It’s a quarter-turn and a push.'); G.ui.endTalk(); await wait(0.5); if (lamp) lamp.light = { r: 150, c: '#ffd98a', dy: -56 }; G.sfx('perfect', undefined, undefined, 0.7); await wait(1); await hero('There.'); G.ui.endTalk();
    const b = G.map.buildings[0]!; look({ x: b.doorX, y: b.doorY - 110 }); clock = 0; await wait(stars.length ? stars[stars.length - 1]!.t + 1.3 : 1.2); clock = -1; stars.forEach((s, i) => { if (s.t) { s.t = 0; shine(s.q, i); } });
    const n = G.save.lit.length; await tell(n ? n === 1 ? 'There’s a light on, up on the hill. It’s come on because yours did.' : 'They’ve come on because yours did. All of them. All the way along.' : 'There’s a light on, up on the hill. It’s come on because yours did. You didn’t think there was anybody.');
    if (n) { await tell(`You’d know that flicker anywhere. It’s ${called(G.save.lit[0]!)}.${n > 1 ? ' You count them. You needn’t have. It’s one for each.' : ''}`); await hero('They’ve been waiting up.'); } else await hero('…Hello?');
  }); look(null); G.persist();
}

export const after: Place = {
  id: 'after', log: 'I know that door. I know where it sticks.',
  aside: { runa: 'Nobody’s fought here in a very long time. It’s a good sort of quiet.', sable: 'Somebody’s oiled those hinges. I notice hinges.', thessaly: 'It’s not silent. It’s only holding its breath.', juno: 'Carbon dating says… no. I’m not going to tell you what it says.', '*': 'Isn’t that… that’s OUR garage.' },
  build: (m: GameMap) => {
    still(m); const C = m.centre; mow(m, C.x, C.y - 40, 270, 210); flat(m, C.x, C.y, 240, 150);
    const b = house(m, 'bd_city_2', C.x, C.y - 30, 'garage412', 'garage0'); m.byTag.get(b ? 'house' + b.i : '')!.light = undefined;
    for (const [s, x, y] of [['pr_verdant_2', -120, -20], ['pr_verdant_2', 128, -34], ['pr_verdant_5', -62, 30], ['pr_verdant_5', 84, 40], ['pr_verdant_5', 20, 96], ['pr_verdant_2', -190, 60]] as const) deco(m, s, C.x + x, C.y + y);
    m.rebuildSolid(); return [];
  },
  lay: () => {
    const b = G.map.buildings[0]!, on = flag('bulb') > 0; clock = -1;
    lamp = lay('', { x: b.doorX + 46, y: b.doorY + 14 }, { label: 'The porch light', ...(on ? { light: { r: 150, c: '#ffd98a', dy: -56 } } : {}) }, porch); scatter(on);
    lay('pr_life_17', foot(b.doorX + 112, b.doorY + 12), { bw: 34, bh: 12, label: 'Bins' }, 'They’ve been put out. It’s four hundred years on, and there’s nobody here, and it’s a Tuesday, and somebody’s put them out.');
    lay('pr_life_14', foot(b.doorX - 88, b.doorY + 26), { bw: 36, bh: 14, label: 'A kennel' }, G.save.story.dead ? 'BISCUIT, it says. The paint’s fresh. It’s been painted a good many times, and always by somebody who’d been told what her ears were like.' : 'There’s a name on it, under a great deal of paint. It’s a good warm kennel. Nobody’s in.');
  },
  tick: (dt) => { if (clock < 0) return; clock += dt; stars.forEach((s, i) => { if (s.t && clock >= s.t) { s.t = 0; shine(s.q, i); G.sfx('perfect', undefined, undefined, 0.5 + (i % 8) * 0.07); } }); },
  room: (b: Building) => {
    if (b.role !== 'garage412') return; const l = yours();
    l.forEach((q, i) => { lay(`keep_${q.art}`, BENCH[i]!, { label: q.name, alpha: 0.8, hue: 20, scale: 0.72 }, () => tell(q.t)); });
    if (!l.length) lay('', BENCH[1]!, { label: 'Marks in the dust' }, 'There’s a row of clean circles in the dust, where things ought to be. They’re all different sizes. There’s nothing in any of them. You haven’t got them yet.');
    lay('', { x: 184, y: 124 }, { label: 'Answering machine', light: { r: flag('played') ? 0 : 26, c: '#ff5a4a', dy: -30, flicker: true } }, machine); lay('', { x: 100, y: 188 }, { label: 'A box, taped shut' }, crates);
    lay('pr_tale_11', { x: 222, y: 194 }, { scale: 0.8, bw: 16, bh: 8, label: 'Visitors’ book' }, book);
    lay('', { x: 82, y: 160 }, { label: 'The basket' }, 'It’s been slept in. There’s a hollow. You put your hand in it. It’s only that the sun’s been on it. There isn’t any sun.');
    lay('', { x: 246, y: 146 }, { label: 'What’s left of the ring' }, 'It’s come down on one side. It’s stone now, or it always was. It isn’t broken. It’s only finished.');
  },
  task: () => { const b = G.map.buildings[0], at = () => (b && G.kind === 'world' ? { x: b.doorX, y: b.doorY } : undefined); if (flag('signed') || !flag('gotbulb') && !flag('played')) return undefined; return { title: 'After', icon: 60, goal: flag('bulb') ? 'Sign the visitors’ book' : flag('gotbulb') ? 'Change the bulb over the door' : 'Find a spare bulb', at }; },
  end: () => { lamp = null; stars = []; clock = -1; },
};

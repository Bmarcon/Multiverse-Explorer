// Midnight. It is twelve o’clock, and it has been for some time.
import { TAU, dist } from '../../engine/math.ts';
import type { Prop } from '../../world/map.ts';
import type { Actor } from '../actor.ts';
import { playerState } from '../combat.ts';
import { makeFoe } from '../foes.ts';
import { G } from '../game.ts';
import { giveRelic } from '../relics.ts';
import * as S from '../state.ts';
import { STORY } from '../talk.ts';
import { by, cast, hero, hint, log, look, pick, scene, tell, wait } from '../../story/lib.ts';
import { clear, lay, onWay, stand } from '../../story/mysteries/lib.ts';
import { flag, keepIn, letOut, locals, setFlag, theirs, type RareDef } from './lib.ts';
import { rule } from './rules.ts';

const OFF = 'pr_myst_3', ON = 'pr_myst_4', N = 8, SHINE = 104;
export const COUNT = 2.6;
interface Lamp { i: number; q: Prop }
let lamps: Lamp[] = [], nine: Prop | null = null, lighting: { l: Lamp; t: number } | null = null, up = 1, dark = 5, made = 0;
export const lampsLit = (): number => { let n = 0; for (let i = 0; i < N; i++) if (flag('lamp:' + i)) n++; return n; };
export const lampAt = (i: number) => lamps[i]?.q;
export const ninth = () => nine;
const posy = (x: number, y: number) => cast('posy', 'Posy', 'posy', 'keeper', ['curious', 'loyal'], 2, { x, y }, -1, { story: 'posy', still: true, title: 'Lamplighter', likes: ['tea', 'watch', 'cell'], pitch: 1.18 });

function shine(q: Prop): void { q.sprite = ON; q.label = undefined; q.kind = 'deco'; q.light = { r: 150, c: '#ffd48a', dy: -44 }; }
const OUT = ['Is that on? Is that actually on?', 'I’d forgotten that door was green.', 'Evening. Is it evening?', 'I’ve been sat by the wrong window.', 'You’re taller than you sounded.', 'Don’t let anybody tell you a lamp’s a small thing.', 'I heard somebody counting to three. I counted as well.', 'There’s my hat.'];
/** People come out as far as the light goes. */
function crowd(i: number, now = false): void {
  const l = lamps[i]; if (!l || G.d!.flags.quiet) return;
  const each = Math.max(1, Math.round(locals().length / N)), L = locals().filter((a) => a.hidden).slice(0, each);
  L.forEach((a, k) => { letOut(a, l.q.x + (k % 2 ? -34 : 34), l.q.y + 14 + k * 10); a.face(l.q.x, l.q.y); if (now) a.say(OUT[(i + k * 3 + G.seed) % OUT.length]!, 3.6); });
}
function lightUp(l: Lamp): void {
  setFlag('lamp:' + l.i); shine(l.q); lighting = null; G.meter = null;
  G.sfx('level'); G.addFx({ sprite: 'fx_3', x: l.q.x, y: l.q.y - 44, dur: 0.5, scale: 1.2, grow: 1.4 });
  for (const a of G.hostiles()) if (a.tag === 'dark' && dist(a.x, a.y, l.q.x, l.q.y) < 260) { a.gone = true; G.addFx({ sprite: 'fx_6', x: a.x, y: a.y - 14, dur: 0.6, scale: 0.9, grow: 0.6 }); }
  crowd(l.i, true);
  const n = lampsLit(); G.toast(`Lamps lit · ${n}/${N}`, 128); G.persist();
  if (n === N) { log(`All eight lamps in ${G.prof!.name} are lit. You can see from one end of the street to the other.`); if (!theirs('midnight')) alone(); }
}
/** A second midnight has no lamplighter in it, only a street that would like one. */
function alone(): void { setFlag('dawn', S.day(G.save) + 1); G.ui.banner('The street’s lit', 'Doors are opening all the way down'); G.gain('credits', 120 + G.danger * 20); G.award('rift', 3); G.save.helped++; G.fame(8); }
function start(l: Lamp): void {
  if (flag('lamp:' + l.i)) return;
  lighting = { l, t: 0 }; G.sfx('tick'); hint('lamp', 'Stay close until it catches', 128); shadows(2);
}
function shadows(n: number): void {
  const p = G.player;
  for (let k = 0; k < n && made < 20; k++) for (let i = 0; i < 9; i++) {
    const a = Math.random() * TAU, x = p.x + Math.cos(a) * 240, y = p.y + Math.sin(a) * 190; if (G.map.blocked(x, y, 9) || rule.lights.some((l) => dist(x, y, l.x, l.y) < l.r + 30)) continue;
    made++; const f = makeFoe(made % 4 === 0 ? 'hushhound' : 'shadeling', x, y, { tag: 'dark', danger: Math.min(6, G.danger) }); f.aggro = true; f.cd = 1; G.addFx({ sprite: 'fx_6', x, y: y - 14, dur: 0.6, scale: 0.8, grow: 0.5 }); break;
  }
}

// ---- Posy -------------------------------------------------------------------------------------------------------------------
async function first(a: Actor): Promise<void> {
  const say = by(a);
  await scene(async () => {
    look(a); a.face(G.player.x, G.player.y);
    await say('Stay in the light. No, properly in. Feet as well.');
    await hero('What time is it?');
    await say('Twelve.');
    await say('It’s been twelve for six years. You get used to it. Lunch is hard.');
    await pick([
      { t: '“Where’s the sun?”', tag: 'ask', run: () => say('It went down on a Thursday. We’ve been giving it a chance.') },
      { t: '“Are you out here by yourself?”', tag: 'heart', run: () => say('I’m the lamplighter. It’s not a two-person pole.', 45) },
    ]);
    await say('There’s eight on the round. They all blew out together, the other night. I got this one back. Then my matches got wet and I got frightened, in that order.');
    await say('They won’t cross a light, whatever they are. They’ll wait for you to put it down, though. You can’t hold a lamp up and swing something.');
    await say('Hold the pole to the glass and count to three. It always feels like more.');
    setFlag('posy');
  });
}
async function round(a: Actor): Promise<'end' | void> {
  const say = by(a), n = lampsLit();
  if (flag('dawn')) return undefined;
  if (n < N) { await say(n === 1 ? 'Seven to go. I’d come with you. I would. My legs have said no.' : n < 5 ? `That’s ${n}. I can see a door from here. I’d forgotten there was a door.` : `${n}! There’s people out. I don’t know what to do with my face.`, n > 4 ? 44 : undefined); return 'end'; }
  await say('That’s eight. That’s the round. That’s all of them.');
  if (!flag('nine')) { await tell('She looks along to the end of the street. Then she looks at her boots.'); return 'end'; }
  const c = await pick([{ t: '“There’s a ninth one.”', tag: 'talk' }, { t: '“Well done.”', tag: 'bye', run: () => say('You did it. I held the matches.') }]); if (c !== 0) return 'end';
  await say('That one’s not on the round.');
  await hero('The glass is clean.');
  await say('I do the glass. I don’t do the light. It’s outside mine, and there’s nobody in.');
  await say('Mum went to see where the sun had got to. My brother went with her. I said I’d keep the lamps lit, so they’d be able to find us.');
  await say('A lamp outside a house means somebody’s home. I’d come back, and it’d be lit, and they weren’t. I didn’t like it telling lies.', 45);
  await pick([{ t: '“You’re home, though.”', tag: 'heart', run: async () => { await say('That’s not…'); await say('Huh.'); } }, { t: '“Come and light it with me.”', tag: 'talk', run: () => say('It’s only a lamp. It’s only one more lamp.') }]);
  await say('You hold the pole. I’ll count.');
  G.ui.endTalk(); await G.ui.fade(true);
  const q = nine!, p = G.player, at = G.map.nearestFree(q.x - 26, q.y + 16, 8), me = G.map.nearestFree(q.x + 24, q.y + 18, 8); a.x = a.homeX = at.x; a.y = a.homeY = at.y; p.x = me.x; p.y = me.y; a.face(q.x, q.y); p.face(q.x, q.y); for (const f of G.hostiles()) if (dist(f.x, f.y, q.x, q.y) < 420) f.gone = true; G.snapCam(); look(q);
  await G.ui.fade(false);
  await say('One. Two.'); await tell('She’s stopped. You wait.'); await say('Three.');
  shine(q); setFlag('dawn', S.day(G.save) + 1); G.sfx('level'); G.addFx({ sprite: 'fx_3', x: q.x, y: q.y - 44, dur: 0.6, scale: 1.4, grow: 1.6 }); await wait(0.8);
  const L = locals().slice(0, 3); L.forEach((o, i) => { letOut(o, q.x + 60 + i * 26, q.y + 34 - i * 12); o.face(a.x, a.y); });
  const o1 = L[0], o2 = L[1];
  if (o1) { await by(o1)('You’re in!'); await by(o1)('We’ve been going past for six years. It was always dark, so we didn’t like to knock.'); if (o2) await by(o2)('We thought you’d gone with them.'); await say('I’ve been in the whole time.', 45); await by(o2 ?? o1)('I’ve got soup. I’ve got far too much soup.', 44); await say('I’ve got nothing. I’ve got a lot of string.'); }
  else { await tell('A window opens across the way, and then the one beside it. “She’s in,” somebody says. “All this time.”'); await say('I’ve been in the whole time.', 45); }
  await say('Here. This is mine. My brother had the good one, so this was always the other one. It’s better. Don’t tell him.');
  await giveRelic('lantern');
  await tell('The sun doesn’t come up. Nobody’s looking at the sky, so it’s a while before anybody minds.');
  log(`Nine lamps in ${G.prof!.name}. It’s still midnight. Posy’s got visitors.`); G.save.helped++; G.fame(10); G.persist();
  return 'end';
}
STORY.posy = {
  plain: true, safe: true,
  before: async (a) => { if (!flag('posy')) { await first(a); return 'end'; } return round(a); },
  greet: () => ['Somebody knocked. I was in!', 'It’s twelve. Nearly time for tea.', 'I did the round with four people yesterday. We only needed the one pole. We took turns.', 'I’ve had soup every day. I don’t know how to make it stop.'][S.day(G.save) % 4],
  topics: (a) => { const say = by(a); return [
    { t: 'Any sign of the sun?', tag: 'ask', run: () => say('Mr. Peake says it’s a bit less dark over the hill. Mr. Peake’s been saying that since Thursday.') },
    ...(home() ? [{ t: 'Who’s that at your gate?', tag: 'heart' as const, run: async () => { await say('That’s my brother. Mum’s inside. She’s seen the string.', 44); await say('They’ve been able to see a town the whole time, from the hill. Only it had eight lamps. Ours has got nine. So they’d kept on looking.'); } }] : []),
  ]; },
};
const home = (): boolean => flag('dawn') > 0 && S.day(G.save) >= flag('dawn') + 2;

export const midnight: RareDef = {
  id: 'midnight', name: 'Midnight', sub: 'It’s twelve o’clock',
  log: 'It’s midnight here. It isn’t late. It’s just midnight.',
  page: 'Always twelve o’clock. Things out in the dark won’t cross a light, and they’ll wait for you to put yours down.', after: 'It’s still midnight. The street’s lit from one end to the other.',
  song: 'midnight', sound: 'hollow', pitch: 0.5,
  hearsay: 'A pedlar came through with frost on the inside of his hat. Says there’s a number where it’s always twelve o’clock, and not the one with lunch in it. {s}. He’d walked through it with his eyes shut, because it was the same.',
  aside: { runa: 'That’s not night. Night’s got an end on it.', sable: 'I’ve done my best work in the dark. I’d like to be able to see my hands, though.', thessaly: 'Oh, look. Lamps. They’ve put lamps, and nobody’s lit them.', juno: 'Twelve exactly. It was twelve exactly a minute ago.', '*': 'Stay close to that lamp, would you?' },
  over: () => false,
  lay: () => {
    lamps = []; nine = null; lighting = null; up = 1; dark = 6; made = 0;
    const m = G.map, own = theirs('midnight');
    // There are eight on the round. Whatever else once shone here has gone out, and does not get counted.
    for (const q of m.props) if (q.kind === 'light') q.gone = true; else if (q.light && q.kind !== 'building' && !flag('dawn')) q.light = undefined;
    m.rebuildSolid();
    for (const a of locals()) if (m.buildings[a.person!.home]) keepIn(a);
    const base = Math.atan2(m.spawn.y - m.centre.y, m.spawn.x - m.centre.x);
    for (let i = 0; i < N; i++) {
      const at = i === 0 ? onWay(0.16, 40) : clear(m.centre.x + Math.cos(base + i * 0.86) * (i % 2 ? 190 : 330), m.centre.y + Math.sin(base + i * 0.86) * (i % 2 ? 150 : 260), 44);
      if (i === 0) setFlag('lamp:0');
      const l: Lamp = { i, q: null as unknown as Prop }; l.q = lay(OFF, at, { label: 'Unlit lamp', bw: 12, bh: 8 }, () => start(l)); lamps.push(l); if (flag('lamp:' + i)) shine(l.q);
    }
    for (const l of lamps) if (flag('lamp:' + l.i)) crowd(l.i);
    const one = lamps[0]!.q;
    if (own) {
      const b = [...m.buildings].sort((x, y) => dist(y.x, y.y, m.spawn.x, m.spawn.y) - dist(x.x, x.y, m.spawn.x, m.spawn.y))[0], at = b ? clear(b.doorX + 44, b.doorY + 34, 26) : clear(m.centre.x, m.centre.y - 60, 40);
      nine = lay(OFF, at, { label: 'Another lamp', bw: 12, bh: 8 }, async () => {
        if (flag('dawn')) return;
        await tell(flag('nine') ? 'Dark, and very clean.' : 'A ninth lamp, outside a house with the curtains shut. The glass has been polished. Nobody’s lit it. There’s no soot on it at all.'); setFlag('nine');
        if (lampsLit() < N) await hero('I’ll finish the others first.');
      });
      if (flag('dawn')) shine(nine);
      const by9 = flag('dawn') > 0, spot = by9 ? { x: at.x - 30, y: at.y + 18 } : { x: one.x + 30, y: one.y + 14 }, q = m.nearestFree(spot.x, spot.y, 8); stand(posy(q.x, q.y), q);
      if (home()) { const h = m.nearestFree(at.x + 44, at.y + 20, 8); const a = stand(cast('posybro', 'Wilf', 'nomad', 'keeper', ['warm', 'joker'], 2, h, -1, { story: 'posybro', still: true, pitch: 0.95 }), h); a.face(at.x, at.y); }
    } else lay('pr_myst_19', clear(one.x + 34, one.y + 8, 22), { label: 'A pole, and a note' }, 'A long pole with a wick on the end, leaning on the sign. “Seven left,” says the note. “Hold it to the glass and count to three. I did the ones where I live.” It’s signed with a drawing of a top hat.');
  },
  tick: (dt) => {
    const p = G.player, n = lampsLit(), done = flag('dawn') > 0, wide = G.wears('lantern');
    rule.strange = true;
    rule.shut = !done; rule.dark = { a: done ? 0.78 : 0.93 - n * 0.008, c: '4,5,18' };
    // It takes a hand to hold a lamp up, and it takes a hand to do anything else.
    const busy = p.act !== 'idle' || playerState.shield || playerState.charge > 0; if (!G.busy) up = busy ? Math.max(0, up - dt * 5) : Math.min(1, up + dt * 0.95);
    rule.lamp = (66 + up * 54) * (wide ? 1.25 : 1);
    rule.lights = [...lamps.filter((l) => flag('lamp:' + l.i)).map((l) => ({ x: l.q.x, y: l.q.y, r: SHINE })), ...(done && nine ? [{ x: nine.x, y: nine.y, r: SHINE }] : []), ...(up > 0.55 ? [{ x: p.x, y: p.y, r: wide ? 92 : 74 }] : [])];
    if (G.busy || G.dead) { if (lighting) { lighting = null; G.meter = null; } return; }
    if (lighting) {
      const l = lighting, far = dist(p.x, p.y, l.l.q.x, l.l.q.y);
      if (far > 58 || p.hurtT > 0) { lighting = null; G.meter = null; G.sfx('hollow'); G.float(l.l.q.x, l.l.q.y - 56, 'It went out', '#c9c3dc'); }
      else { l.t += dt; G.meter = { label: ['One', 'Two', 'Three'][Math.min(2, Math.floor((l.t / COUNT) * 3))]!, v: l.t / COUNT, bad: false }; if (Math.random() < 0.5) G.sparks(l.l.q.x, l.l.q.y - 46, 1, '#ffd48a', 40, -30); if (l.t >= COUNT) lightUp(l.l); }
    }
    // Out where nobody has lit anything, it does not leave you alone for long.
    if (done || rule.lights.some((l) => l.r === SHINE && dist(p.x, p.y, l.x, l.y) < SHINE + 60)) { dark = Math.max(dark, 4); return; }
    dark -= dt; if (dark <= 0) { dark = 7 + Math.random() * 5; if (G.hostiles().filter((f) => f.tag === 'dark').length < 3) shadows(1); }
  },
  end: () => { lamps = []; nine = null; lighting = null; },
};
STORY.posybro = { plain: true, safe: true, greet: () => 'We walked all the way to the edge of it. There’s an edge. It’s got a bench.', topics: (a) => [{ t: 'Did you find the sun?', tag: 'ask', run: async () => { const say = by(a); await say('We found where it’d been. It was still warm. Mum’s got a stone from there in her pocket.'); await say('Then we saw nine lamps, and that seemed more important.'); } }] };

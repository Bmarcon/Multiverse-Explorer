// The Lighthouse.
import { dist } from '../../engine/math.ts';
import { audio } from '../../engine/audio.ts';
import type { Actor } from '../../game/actor.ts';
import { G } from '../../game/game.ts';
import { CITADEL, songOf } from '../../game/places.ts';
import { giveRelic } from '../../game/relics.ts';
import * as S from '../../game/state.ts';
import { STORY } from '../../game/talk.ts';
import type { Prop } from '../../world/map.ts';
import { by, cast, hero, log, look, pick, rel, scene, tell, wait } from '../lib.ts';
import { by2, clear, find, finish, foot, known, knows, lay, rec, site, stand, trail, type Mystery, type Rec } from './lib.ts';

const ID = 'light', first = (r: Rec) => r.seed ?? -9;
export const shipSeed = (r: Rec): number => trail(ID, 1, (p) => (p.biome === 'reef' || p.biome === 'drowned') && p.danger <= 5 && !p.hush && p.state !== 'cartel', [first(r)]);
const nela = () => cast('nela', 'Nela Tolland', 'nela', 'keeper', ['loyal', 'proud'], 3, { x: 0, y: 0 }, -1, { story: 'nela', still: true, title: 'Lighthouse keeper', likes: ['tea', 'scarf', 'lens'], pitch: 0.98 });
const cap = () => cast('tolland', 'Captain Tolland', 'tolland', 'sailor', ['loyal', 'timid'], 3, { x: 0, y: 0 }, -1, { story: 'tolland', still: true, title: 'Captain', likes: ['whisky', 'tea', 'record'], pitch: 0.8 });

// ---- the lamp --------------------------------------------------------------------------------------------------------------
const SHORT = 0.34, GAP = 0.36, LONG = 1.5, NEXT = 1.7, REST = 5;
export interface Flash { t: number; d: number; long: boolean }
/** One short flash for each, a long one for nought, and a rest at the end so that you know where it starts. */
export function signal(n: number): { on: Flash[]; len: number } {
  const on: Flash[] = []; let t = 0.6;
  for (const c of String(n)) { if (c === '0') { on.push({ t, d: LONG, long: true }); t += LONG; } else for (let i = 0; i < Number(c); i++) { on.push({ t, d: SHORT, long: false }); t += SHORT + GAP; } t += NEXT; }
  return { on, len: t + REST };
}
const WORD = ['an empty peg', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine'];
export const flags = (n: number): string => { const w = [...String(n)].map((c) => WORD[Number(c)]!); return w.map((x) => x[0]!.toUpperCase() + x.slice(1)).join('. ') + '.'; };
let tower: Prop | null = null, clock = 0, was = -1, code: ReturnType<typeof signal> | null = null;
function flash(dt: number): void {
  const q = tower; if (!q || !code || G.kind !== 'world') return; clock += dt; const t = clock % code.len, i = code.on.findIndex((f) => t >= f.t && t < f.t + f.d), f = code.on[i];
  q.light = f ? { r: f.long ? 300 : 230, c: '#fff6d8', dy: -196 } : { r: 40, c: '#ffd98a', dy: -196 };
  if (i !== was) { was = i; if (f) { G.addFx({ sprite: 'fx_3', x: q.x, y: q.y - 196, dur: f.d, scale: f.long ? 3 : 1.8, grow: 0.04 }); const d = dist(G.player.x, G.player.y, q.x, q.y); if (d < 420) G.sfx(f.long ? 'hollow' : 'tick', undefined, undefined, 1); } }
}

// ---- Nela ---------------------------------------------------------------------------------------------------------------------
async function meetNela(a: Actor, r: Rec): Promise<void> {
  const say = by(a);
  if (!knows(r, 'nela')) {
    await say('Mind the quay. People fall off it. It’s only a foot down, these days, but they weren’t expecting it.');
    await hero('It’s a desert.'); await say('It’s a harbour. The tide’s out.');
    await pick([{ t: '“How long’s it been out?”', tag: 'ask', run: () => say('Thirty-one years, on the ninth.') }, { t: '“Who’s the light for?”', tag: 'heart', run: () => say('My brother. He went out on the evening one and he’ll want to come in.', 45) }]);
    await say('He won’t come in without a light. He’s very sensible. I’ve only got to keep it lit, and he’s only got to look.'); find(r, 'nela');
  }
  if (r.at < 2) {
    await pick([
      { t: '“Why does it flash like that?”', tag: 'ask', run: async () => { await say('It’s what the tide gauge said, the last time it said anything. The needle went right round and stopped there. I thought, well, that’s where the sea’s got to.'); await say('So I send it that. Short ones to count, and one long one for nothing at all. In case the sea’s forgotten where it is.'); find(r, 'gauge'); } },
      { t: '“Does anybody help you?”', tag: 'heart', run: () => say('They used to bring sandwiches. Then they started bringing leaflets about somewhere with a lift.') },
      { t: '“I’ll keep an eye out.”', tag: 'bye', run: () => say('It’s the eyes that go. The arm’s all right. It’s only a handle.') },
    ]); return;
  }
  await say('You’ve got wet boots.'); await hero('I’ve met your brother.');
  await tell('She doesn’t let go of the handle. She holds on to it with the other hand as well.');
  await say('Is he eating?'); if (knows(r, 'log')) await hero('He’s written it down every night. “No light.”');
  await say('But it’s been lit.'); await say('It’s been lit every single night.', 45); await hero('It’s been lit here.');
  const c = await pick([
    { t: 'Shine it through a doorway', tag: 'heart', run: () => bring(a, r) }, { t: '“Come with me. I’ll take you to him.”', tag: 'heart', run: () => take(a, r) }, { t: '“Give me a day.”', tag: 'bye', run: () => say('I’ve got plenty of those.') },
  ], 'How does he get home?'); void c;
}
async function bring(a: Actor, r: Rec): Promise<void> {
  const say = by(a), q = tower ?? a, p = G.player;
  await say('Through that? With the lamp? Will it go?'); await hero('It’s only got to go as far as he can see.'); G.ui.endTalk();
  tower = null; look({ x: q.x, y: q.y - 90 }); G.sfx('portalOpen'); G.shake(4); G.addFx({ sprite: 'fx_12', x: q.x, y: q.y - 170, dur: 1.4, scale: 2.6, grow: 0.6 }); await wait(1.2);
  await tell('You hold the gun up against the glass. She turns the handle. The light goes in, and it doesn’t come out anywhere you can see.');
  for (const s of [0.5, 0.5, 0.9]) { G.addFx({ sprite: 'fx_3', x: q.x, y: q.y - 196, dur: s, scale: 2.6 }); G.sfx('tick'); await wait(s + 0.35); }
  await tell('Nothing.'); await say('Again.'); G.addFx({ sprite: 'fx_3', x: q.x, y: q.y - 196, dur: 1.5, scale: 3.4 }); await wait(1.5);
  await tell('A long way off, over the dunes, somebody rings a ship’s bell.');
  const to = clear(q.x + 210, q.y + 90, 90), s = lay('lm_ship', { x: to.x + 260, y: to.y - 20 }, { bw: 0, bh: 0, scale: 0.9, alpha: 0 }); look(to); G.sfx('portal'); audio.play('drowned');
  for (let i = 0; i <= 50; i++) { s.x = to.x + 260 * (1 - i / 50) ** 1.6; s.y = to.y - 20 * (1 - i / 50) + Math.sin(i * 0.4) * 1.5; s.alpha = Math.min(1, i / 16); if (i % 6 === 0) G.addFx({ sprite: 'fx_13', x: s.x - 70, y: s.y, dur: 0.7, scale: 0.9, grow: 0.7, ground: true }); await wait(0.045); }
  G.shake(5); G.sfx('hitHeavy'); await tell('He comes in over the sand at the top of the tide. There isn’t a tide. He comes in anyway, and ties up, and checks the knot.');
  const at = foot(a.x + 34, a.y + 12), c = stand(cap(), at, a); a.face(c.x, c.y); look(a); const he = by(c);
  await he('I’m late.'); await say('You’re thirty-one years late.'); await he('There wasn’t a light.'); await say('There was a light.', 45); await tell('They both look up at it.');
  await he('It’s a good light.'); await say('It wants a clean.'); await he('I’ll do the outside.', 44);
  p.face(c.x, c.y); await glass(he, r); done(r, 'home'); songOf();
}
async function take(a: Actor, r: Rec): Promise<void> {
  const say = by(a);
  await say('I can’t. Who’d do the lamp?'); await hero('He’s the only one it’s for.');
  await tell('She thinks about that for so long that the lamp runs down. It ticks, and slows, and stops. It’s the first time it’s been dark up there in thirty-one years.'); if (tower) tower.light = undefined; tower = null;
  await say('Isn’t it quiet, off.'); await say('I’ll want my good coat.', 44); G.ui.endTalk(); await G.ui.fade(true); await tell('She goes through first. You can hear her on the other side, telling somebody he’s got thin.'); a.gone = true; await G.ui.fade(false);
  r.d.owed = 1; done(r, 'away');
}
async function glass(say: (t: string, e?: number) => Promise<void>, r: Rec): Promise<void> { r.d.owed = 0; if (G.save.relics.includes('spyglass')) return; await say('You have this. I’ve looked through it every night, and I’ve found what I was looking for.'); await giveRelic('spyglass'); }
function done(r: Rec, how: string): void { finish(r, how); rel(CITADEL, 'nela', 40); rel(CITADEL, 'tolland', 40); for (const p of [nela(), cap()]) known(p, how === 'home' ? first(r) : shipSeed(r)); G.save.helped++; G.fame(10); G.persist(); log(how === 'home' ? `There’s a ship in the desert in ${G.prof!.name}. It’s where it’s supposed to be.` : 'Nela Tolland’s gone to sea. The lamp’s off. She said to leave it off.'); }
STORY.nela = {
  plain: true, safe: true,
  before: async (a) => { const r = rec(ID); if (r && !r.done) { await scene(async () => { look(a); await meetNela(a, r); }); return 'end'; } return undefined; },
  greet: () => (rec(ID)?.done === 'home' ? ['He’s asleep. He sleeps like somebody who’s been up for thirty-one years.', 'We put the lamp on for an hour, evenings. There’s nobody out. It’s just nice.', 'He’s painted the quay. He says you can’t be too careful.'] : ['I’ve never been on a boat. I’ve told a great many of them what to do.', 'I look for the light, evenings. Then I remember who’s got the handle.', 'He snores. I could’ve found him without the lamp.'])[S.day(G.save) % 3],
  topics: (a) => [{ t: 'Do you miss the sea?', tag: 'ask', run: () => by(a)(rec(ID)?.done === 'home' ? 'I miss being cross with it. I’ve got him for that now.' : 'It’s right there! Look at it! It’s got no idea how much trouble it’s caused.', 44) }],
};
// ---- the captain ----------------------------------------------------------------------------------------------------------------
STORY.tolland = {
  plain: true, safe: true,
  before: async (a) => {
    const r = rec(ID), say = by(a); if (!r) return undefined;
    if (r.done) { if (r.d.owed) { await glass(say, r); return 'end'; } return undefined; }
    await scene(async () => {
      look(a);
      if (!knows(r, 'captain')) {
        await say('Don’t stand there, you’re in the channel.'); await tell('You’re on a beach.');
        await say('There’s a harbour just in front of us. It was there on the ninth. I went out on the evening tide and I turned her round, and I thought, hello, they’ve put the light out.');
        await hero('How long ago was that?'); await say('Eleven thousand, three hundred and twenty-two nights. I’ve been keeping a log.');
        await pick([{ t: '“You could just go ashore.”', tag: 'talk', run: () => say('Without a light? You’d never get a berth again. My sister’d never speak to me.') }, { t: '“What if nobody lights it?”', tag: 'heart', run: async () => { await say('She’ll light it. It’ll be something simple. She’ll have run out of matches.'); await say('She’ll be ever so worried.', 45); } }]);
        find(r, 'captain', 2);
      } else await say('Nothing yet. It’s early.');
      await hero('Her light’s lit. I’ve seen it.'); await say('Then she’s got it pointing the wrong way. You tell her. Tell her I’m just here.');
    });
    return 'end';
  },
  greet: () => (rec(ID)?.done === 'home' ? ['She’s let me do the outside of the glass.', 'It’s a very dry harbour. I’m not complaining. You can walk to the boat.', 'I still look up, every night, about nine. And there it is.'] : ['She’s re-stowed everything. I can’t find a cup. It’s wonderful.', 'She’s got the log. She’s putting in what she had for tea.', 'We thought we’d go and find out where the edge is. There’s no hurry.'])[S.day(G.save) % 3],
  topics: (a) => [{ t: 'What do you do about the log?', tag: 'ask', run: () => by(a)('I’ve ruled a line under it. Then I wrote “Light.” It looked a bit bare, so I put a full stop.', 44) }],
};

export const light: Mystery = {
  id: ID, title: 'The Lighthouse', fits: (p) => (p.biome === 'glass' || p.biome === 'bone') && p.danger <= 6 && !p.hush && p.state !== 'cartel',
  rumour: 'Fellow who sells rope says he’s sold some to a lighthouse. I said, that’s not much of a story. He said, it was in {s}, and he’d had to go by camel.',
  notes: {
    lamp: (r) => `A lighthouse in the middle of a desert, in ${first(r)}. The lamp’s going. It flashes in bunches, and then it rests, and then it does it again.`,
    flags: 'There’s a line of flags by the door. They’re in bunches as well.',
    nela: 'Nela Tolland’s kept it lit for thirty-one years, so that her brother can get in.',
    quay: 'There are mooring rings in the sand, worn on the side where a boat would pull.',
    table: 'The tide table’s all noughts from the evening of the ninth.',
    gauge: 'She’s sending what the tide gauge said when the sea went. Short ones to count, and a long one for nought.',
    ship: (r) => `A ship at anchor in ${shipSeed(r)}, pointing at nothing.`,
    captain: 'Captain Tolland won’t come in without a light. He went out on the evening of the ninth.',
    log: 'Every page of his log says the same thing. “No light.”',
  },
  nudge: (r) => (r.at >= 2 ? `Somebody ought to tell her, in ${first(r)}.` : knows(r, 'gauge') || knows(r, 'flags') ? 'Four bunches. It’d fit on the dial.' : 'I didn’t have a proper look round that lighthouse. It was trying to tell somebody something.'),
  ends: { home: 'He came in. The ship’s on the sand by the lighthouse, tied up properly.', away: 'She went out to him. The lighthouse is dark, and nobody’s waiting for it.' },
  lay: (_m, r, here) => {
    tower = null; was = -1; clock = 0;
    if (here === first(r)) {
      const c = site(300, 250, 0.6), q = lay('lm_lighthouse', by2(c, -40, -20), { label: 'Lighthouse', bw: 86, bh: 34 }, async () => { await tell(r.done === 'away' ? 'The door’s on the latch. It’s dark at the top. Somebody’s left a note for the milk.' : 'It’s a proper one. There’s a hundred and six steps, and sand on every one of them.'); if (!r.done) { await tell('Beside the door there’s a line with flags on it, pegged up in bunches. ' + flags(shipSeed(r))); find(r, 'flags', 1); } });
      lay('pr_myst_12', by2(c, 58, 24), { label: 'Stone quay', bw: 40, bh: 14 }, async () => { await tell('A mooring ring, set in good stone, with sand up to it. It’s worn thin on one side. Something heavy used to pull on it.'); find(r, 'quay'); });
      lay('pr_myst_20', by2(c, 104, -22), { label: 'Harbour notices', bw: 34, bh: 8 }, async () => { await tell('TIDE TABLE. High, low, high, low, in very neat pencil, up to the ninth. Then it’s all noughts. Somebody’s gone on filling them in. There are thirty-one years of noughts.'); await tell('Under it there’s an old bill. GRAND REGATTA. It gives the date as three hundred and sixty-six. “Come the day after everything else,” it says. “There’ll be cake.”'); find(r, 'table'); });
      if (r.done !== 'away') { const n = foot(c.x + 24, c.y + 18); stand(nela(), n); }
      if (r.done === 'home') { const s = clear(c.x + 170, c.y + 70, 90); lay('lm_ship', s, { label: 'A ship', bw: 170, bh: 34, scale: 0.9 }, 'Tied up at both ends. He’s put a fender out, against the sand.'); const n = foot(c.x + 62, c.y + 40); stand(cap(), n); }
      if (!r.done) { tower = q; code = signal(shipSeed(r)); } else if (r.done === 'home') q.light = { r: 220, c: '#fff6d8', dy: -196 };
    }
    if (here === shipSeed(r) && r.at >= 1) {
      if (r.done === 'home') { lay('pr_myst_18', site(120, 90, 0.5), { label: 'A page' }, 'The last page of the log, under a stone. “Light.”'); return; }
      const c = site(270, 210, 0.5); lay('lm_ship', by2(c, 0, -14), { label: 'A ship', bw: 180, bh: 36 }, async () => { await tell(r.done ? 'There are two mugs on the rail, and a scarf drying on the anchor.' : 'She’s been looked after. Everything’s coiled. The brass has been polished until the letters have gone.'); if (!r.done) find(r, 'ship'); });
      const book = by2(c, -84, 40); if (!r.done) lay('pr_myst_18', book, { label: 'Ship’s log' }, async () => { await tell('“The 9th. Evening. Harbour gone. Expect fog. Will wait for light.” Then a page for every night after that. “No light.” “No light.” “No light. Had the last of the jam.” “No light.”'); find(r, 'log'); });
      const n = foot(c.x + 40, c.y + 48), a = stand(cap(), n, r.done ? G.player : { x: n.x, y: n.y + 40 }); if (r.done === 'away') { const w = foot(a.x + 34, a.y); stand(nela(), w, a); }
    }
  },
  tick: (dt, r) => { flash(dt); if (tower && !r.at && dist(tower.x, tower.y, G.player.x, G.player.y) < 300) find(r, 'lamp', 1); },
};
